<?php
// Incoming call. Set as the Twilio number's "A call comes in" webhook:
//   https://coffeeeverafter.com/inbox/hooks/voice.php  (HTTP POST)
require __DIR__ . '/../lib/core.php';

$params = read_twilio_webhook();
$hooks = rtrim(cfg('inbox_path', '/inbox'), '/') . '/hooks';

function voicemail_twiml($hooks)
{
    $greeting = cfg('greeting_audio_url')
        ? '<Play>' . x(cfg('greeting_audio_url')) . '</Play>'
        : say(cfg('greeting_text') ?: 'Please leave a message after the beep.');

    return $greeting
        . '<Record action="' . x("$hooks/voicemail-done.php") . '" method="POST"'
        . ' maxLength="' . (int) cfg('voicemail_max_seconds', 120) . '"'
        . ' playBeep="true" finishOnKey="#" timeout="5" trim="trim-silence"'
        . ' transcribe="true" transcribeCallback="' . x("$hooks/transcription.php") . '"/>'
        // Only reached if the caller stayed silent and nothing was recorded.
        . say("We didn't catch a message. Goodbye!")
        . '<Hangup/>';
}

if (isset($_GET['step']) && $_GET['step'] === 'after-dial') {
    // We rang staff phones first. If someone answered, the call is done.
    $answered = isset($params['DialCallStatus']) && $params['DialCallStatus'] === 'completed';
    twiml($answered ? '<Hangup/>' : voicemail_twiml($hooks));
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

twiml(voicemail_twiml($hooks));
