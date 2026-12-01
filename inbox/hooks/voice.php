<?php
// Incoming call. Set as the Twilio number's "A call comes in" webhook:
//   https://coffeeeverafter.com/inbox/hooks/voice.php  (HTTP POST)
//
// Flow: (optional: ring staff phones) -> greeting that explains texting and
// asks the caller to press 1 to agree -> voicemail with transcript.
require __DIR__ . '/../lib/core.php';
require __DIR__ . '/../lib/consent.php';

$params = read_twilio_webhook();
$hooks = rtrim(cfg('inbox_path', '/inbox'), '/') . '/hooks';
$step = isset($_GET['step']) ? $_GET['step'] : '';
$shop = cfg('shop_name', 'us');

function consent_greeting()
{
    $shop = cfg('shop_name', 'us');
    return cfg('consent_greeting_text') ?: "Thanks for calling $shop. We can't pick up right now, but we'll get back to you. "
        . "We can reply to your question by text message at this number. "
        . "Message and data rates may apply. You can reply HELP for help or STOP to opt out at any time. "
        . "Our texting terms and privacy policy are on our website, coffee ever after dot com. "
        . "To agree to receive text replies from $shop about your question, press 1 now. "
        . "Otherwise, stay on the line to leave a message, and we'll call you back.";
}

// Step 1: greeting + "press 1". If nothing is pressed, Twilio continues to
// the <Redirect>, which records the call as "no text consent".
function greeting_twiml($hooks)
{
    $greeting = cfg('greeting_audio_url')
        ? '<Play>' . x(cfg('greeting_audio_url')) . '</Play>'
        : say(consent_greeting());
    return '<Gather numDigits="1" timeout="5" action="' . x("$hooks/voice.php?step=consent") . '" method="POST">'
        . $greeting . '</Gather>'
        . '<Redirect method="POST">' . x("$hooks/voice.php?step=consent") . '</Redirect>';
}

if ($step === 'consent') {
    $agreed = isset($params['Digits']) && $params['Digits'] === '1';
    $from = isset($params['From']) ? $params['From'] : '';
    consent_record($from, isset($params['CallSid']) ? $params['CallSid'] : '', $agreed);

    $intro = $agreed
        ? "Thank you. You've agreed to receive text replies from $shop about your question. Please leave your name and message after the beep."
        : "Please leave your name and message after the beep, and we'll call you back.";
    $flag = $agreed ? '1' : '0';

    twiml(say($intro)
        . '<Record action="' . x("$hooks/voicemail-done.php?consent=$flag") . '" method="POST"'
        . ' maxLength="' . (int) cfg('voicemail_max_seconds', 120) . '"'
        . ' playBeep="true" finishOnKey="#" timeout="5" trim="trim-silence"'
        . ' transcribe="true" transcribeCallback="' . x("$hooks/transcription.php?consent=$flag") . '"/>'
        // Only reached if the caller stayed silent and nothing was recorded.
        . say("We didn't catch a message. Goodbye!")
        . '<Hangup/>');
}

if ($step === 'after-dial') {
    // We rang staff phones first. If someone answered, the call is done.
    $answered = isset($params['DialCallStatus']) && $params['DialCallStatus'] === 'completed';
    twiml($answered ? '<Hangup/>' : greeting_twiml($hooks));
}

$forward = (array) cfg('forward_to_numbers', []);
if ($forward) {
    $numbers = '';
    foreach ($forward as $n) {
        $numbers .= '<Number>' . x($n) . '</Number>';
    }
    $callerId = isset($params['From']) ? ' callerId="' . x($params['From']) . '"' : '';
    twiml('<Dial timeout="' . (int) cfg('ring_seconds', 15) . '"' . $callerId
        . ' action="' . x("$hooks/voice.php?step=after-dial") . '" method="POST">'
        . $numbers . '</Dial>');
}

twiml(greeting_twiml($hooks));
