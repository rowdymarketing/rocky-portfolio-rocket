<?php
// Plays to the staff member who picks up a forwarded call, before the
// customer is connected: "Brevity call from Maria Gonzalez. Press 1, or say
// yes, to answer." No answer (or a cell's own voicemail) hangs up this leg, so
// the customer goes to the shop greeting and voicemail instead.
require __DIR__ . '/../lib/core.php';
require __DIR__ . '/../lib/names.php';
require __DIR__ . '/../lib/consent.php';
require __DIR__ . '/../lib/answered.php';

$params = read_twilio_webhook();
$hooks = rtrim(cfg('inbox_path', '/inbox'), '/') . '/hooks';
$caller = isset($_GET['caller']) ? $_GET['caller'] : '';

if (isset($_GET['step']) && $_GET['step'] === 'answer') {
    $speech = isset($params['SpeechResult']) ? $params['SpeechResult'] : '';
    $yes = (isset($params['Digits']) && $params['Digits'] === '1')
        || speech_said_yes($speech)
        || preg_match('/\banswer\b/i', $speech);
    if ($yes) {
        answered_mark(isset($params['ParentCallSid']) ? $params['ParentCallSid'] : '');
        twiml(''); // ends the announcement and connects the customer
    }
    twiml('<Hangup/>');
}

// Who's calling: the name saved in the inbox, or the number digit by digit.
$names = names_read();
if (isset($names[$caller])) {
    $who = $names[$caller];
} else {
    $digits = preg_replace('/\D/', '', $caller);
    $digits = strlen($digits) === 11 && $digits[0] === '1' ? substr($digits, 1) : $digits;
    $who = strlen($digits) === 10
        ? implode(' ', str_split(substr($digits, 0, 3))) . ', ' . implode(' ', str_split(substr($digits, 3, 3)))
            . ', ' . implode(' ', str_split(substr($digits, 6)))
        : 'an unknown number';
}
$prompt = cfg('shop_name', 'Shop') . " call from $who. Press 1, or say yes, to answer.";
$action = x("$hooks/whisper.php?step=answer&caller=" . rawurlencode($caller));

twiml('<Gather input="dtmf speech" numDigits="1" timeout="5" speechTimeout="auto" hints="yes, answer"'
    . ' language="en-US" action="' . $action . '" method="POST">' . say($prompt) . '</Gather>'
    . '<Gather input="dtmf speech" numDigits="1" timeout="5" speechTimeout="auto" hints="yes, answer"'
    . ' language="en-US" action="' . $action . '" method="POST">' . say("Press 1, or say yes, to answer.") . '</Gather>'
    . '<Hangup/>');
