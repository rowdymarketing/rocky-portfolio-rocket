<?php
// Incoming call. Set as the Twilio number's "A call comes in" webhook:
//   https://coffeeeverafter.com/inbox/hooks/voice.php  (HTTP POST)
//
// Flow: (optional: ring staff phones, which show the shop number and hear who's
// calling before they connect) -> greeting that offers text replies
// ("press 1 or say yes if it's OK to text you") -> voicemail with transcript. Everyone can
// leave a message; only callers who pressed 1 are marked OK to text. Others
// get a call back from the inbox's Call button.
require __DIR__ . '/../lib/core.php';
require __DIR__ . '/../lib/hidden.php';
require __DIR__ . '/../lib/consent.php';
require __DIR__ . '/../lib/answered.php';

$params = read_twilio_webhook();
$hooks = rtrim(cfg('inbox_path', '/inbox'), '/') . '/hooks';
$step = isset($_GET['step']) ? $_GET['step'] : '';
$shop = cfg('shop_name', 'us');

// Numbers staff blocked in the inbox get a busy signal (no charge, no alert).
if (is_blocked(isset($params['From']) ? $params['From'] : '')) {
    twiml('<Reject reason="busy"/>');
}

function voicemail_greeting()
{
    $shop = cfg('shop_name', 'us');
    $site = cfg('website_spoken', 'coffee ever after dot com');
    // The texting part covers what carriers require: what the texts are for,
    // rates, HELP/STOP, where the terms are, and a clear "press 1" to agree.
    return cfg('voicemail_greeting_text') ?: "Thanks for calling $shop. We can't pick up right now, but we'll get back to you soon. "
        . "If it's OK for us to reply to your question by text message at this number, press 1, or say yes. "
        . "Message and data rates may apply, and you can reply HELP for help or STOP to opt out at any time. "
        . "Our texting terms and privacy policy are at $site. "
        . "Or, just stay on the line to leave a message.";
}

function record_twiml($hooks, $agreed)
{
    $flag = $agreed ? '1' : '0';
    return '<Record action="' . x("$hooks/voicemail-done.php?consent=$flag") . '" method="POST"'
        . ' maxLength="' . (int) cfg('voicemail_max_seconds', 120) . '"'
        . ' playBeep="true" finishOnKey="#" timeout="5" trim="trim-silence"'
        . ' transcribe="true" transcribeCallback="' . x("$hooks/transcription.php?consent=$flag") . '"/>'
        // Only reached if the caller stayed silent and nothing was recorded.
        . say("We didn't catch a message. Goodbye!")
        . '<Hangup/>';
}

// Step 1: greeting. Pressing 1 (even mid-greeting) jumps to step 2; otherwise
// the <Redirect> continues to step 2 with no keypress.
function greeting_twiml($hooks)
{
    $greeting = cfg('greeting_audio_url')
        ? '<Play>' . x(cfg('greeting_audio_url')) . '</Play>'
        : say(voicemail_greeting());
    // Callers can press 1 or say "yes" (hands-free for drivers).
    return '<Gather input="dtmf speech" numDigits="1" timeout="4" speechTimeout="auto"'
        . ' hints="yes, yeah, yes please, sure, okay, text me" language="en-US" action="' . x("$hooks/voice.php?step=consent") . '" method="POST">'
        . $greeting . '</Gather>'
        . '<Redirect method="POST">' . x("$hooks/voice.php?step=consent") . '</Redirect>';
}

// Step 2: record whether they agreed, then take the message either way.
if ($step === 'consent') {
    $pressed = isset($params['Digits']) && $params['Digits'] === '1';
    $saidYes = !$pressed && isset($params['SpeechResult']) && speech_said_yes($params['SpeechResult']);
    $agreed = $pressed || $saidYes;
    consent_record(
        isset($params['From']) ? $params['From'] : '',
        isset($params['CallSid']) ? $params['CallSid'] : '',
        $agreed,
        $saidYes ? 'said yes on a call' : 'pressed 1 on a call'
    );
    $intro = $agreed
        ? (cfg('consent_confirmed_text') ?: "Thank you. You've agreed to receive text replies from $shop about your question. Please leave your name and message after the beep.")
        : (cfg('no_press_text') ?: "Please leave your name and message after the beep. If you'd like us to text you back, just say so in your message.");
    twiml(say($intro) . record_twiml($hooks, $agreed));
}

if ($step === 'after-dial') {
    // We rang staff phones first. If someone answered, the call is done.
    $answered = call_was_answered(
        isset($params['CallSid']) ? $params['CallSid'] : '',
        isset($params['DialCallStatus']) ? $params['DialCallStatus'] : ''
    );
    twiml($answered ? '<Hangup/>' : greeting_twiml($hooks));
}

$forward = (array) cfg('forward_to_numbers', []);
if ($forward) {
    $numbers = '';
    $from = isset($params['From']) ? $params['From'] : '';
    // The announcement ("Shop call from Maria. Press 1 to answer") plays to
    // whoever picks up, so a cell's own voicemail never takes the message.
    $whisper = announce_forwarded_calls()
        ? ' url="' . x("$hooks/whisper.php?caller=" . rawurlencode($from)) . '" method="POST"'
        : '';
    foreach ($forward as $n) {
        $numbers .= '<Number' . $whisper . '>' . x($n) . '</Number>';
    }
    // Staff phones show the shop number, so a shop call is easy to spot (save
    // it as a contact with its own ringtone). 'caller' shows the customer's.
    $showCaller = cfg('forward_caller_id', 'shop') === 'caller' && $from !== '';
    $callerId = ' callerId="' . x($showCaller ? $from : cfg('twilio_phone_number')) . '"';
    twiml('<Dial timeout="' . (int) cfg('ring_seconds', 15) . '"' . $callerId
        . ' action="' . x("$hooks/voice.php?step=after-dial") . '" method="POST">'
        . $numbers . '</Dial>');
}

twiml(greeting_twiml($hooks));
