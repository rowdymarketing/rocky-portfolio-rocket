<?php
// Incoming call. Set as the Twilio number's "A call comes in" webhook:
//   https://coffeeeverafter.com/inbox/hooks/voice.php  (HTTP POST)
//
// Flow: (optional: ring staff phones) -> greeting that explains we reply by
// text and asks the caller to press 1 to agree -> (asked once more if they
// don't) -> voicemail with transcript. Callers who don't agree are invited to
// text us instead; we never call back.
require __DIR__ . '/../lib/core.php';
require __DIR__ . '/../lib/consent.php';

$params = read_twilio_webhook();
$hooks = rtrim(cfg('inbox_path', '/inbox'), '/') . '/hooks';
$step = isset($_GET['step']) ? $_GET['step'] : '';
$shop = cfg('shop_name', 'us');

function consent_greeting()
{
    $shop = cfg('shop_name', 'us');
    return cfg('consent_greeting_text') ?: "Thanks for calling $shop. We can't pick up right now. "
        . "We reply to all messages by text message at this number. "
        . "Message and data rates may apply. You can reply HELP for help or STOP to opt out at any time. "
        . "Our texting terms and privacy policy are on our website, coffee ever after dot com. "
        . "To leave a message and agree to receive text replies from $shop about your question, press 1 now.";
}

function gather($hooks, $attempt, $inner)
{
    return '<Gather numDigits="1" timeout="5" action="' . x("$hooks/voice.php?step=consent&attempt=$attempt") . '" method="POST">'
        . $inner . '</Gather>'
        . '<Redirect method="POST">' . x("$hooks/voice.php?step=consent&attempt=$attempt") . '</Redirect>';
}

// Step 1: greeting + "press 1 to leave a message and get a text reply".
function greeting_twiml($hooks)
{
    $greeting = cfg('greeting_audio_url')
        ? '<Play>' . x(cfg('greeting_audio_url')) . '</Play>'
        : say(consent_greeting());
    return gather($hooks, 1, $greeting);
}

// Step 2: only callers who press 1 can leave a message. We reply by text only
// and never call back, so we don't take messages we can't answer.
if ($step === 'consent') {
    $agreed = isset($params['Digits']) && $params['Digits'] === '1';
    $attempt = isset($_GET['attempt']) ? (int) $_GET['attempt'] : 1;
    $from = isset($params['From']) ? $params['From'] : '';
    $callSid = isset($params['CallSid']) ? $params['CallSid'] : '';

    if (!$agreed && $attempt < 2) {
        // One more chance: many callers miss the first prompt.
        twiml(gather($hooks, 2, say(cfg('consent_reprompt_text')
            ?: "We reply to messages by text only. To leave a message and get a text reply, press 1 now.")));
    }

    consent_record($from, $callSid, $agreed);

    if (!$agreed) {
        twiml(say(cfg('consent_declined_text')
            ?: "No problem. You're welcome to text us anytime at this number, or visit us at the shop. Thanks for calling, goodbye!")
            . '<Hangup/>');
    }

    twiml(say(cfg('consent_confirmed_text')
            ?: "Thank you. You've agreed to receive text replies from $shop about your question. Please leave your name and message after the beep.")
        . '<Record action="' . x("$hooks/voicemail-done.php?consent=1") . '" method="POST"'
        . ' maxLength="' . (int) cfg('voicemail_max_seconds', 120) . '"'
        . ' playBeep="true" finishOnKey="#" timeout="5" trim="trim-silence"'
        . ' transcribe="true" transcribeCallback="' . x("$hooks/transcription.php?consent=1") . '"/>'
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
