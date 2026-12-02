<?php
// Click-to-call from the inbox. api.php asks Twilio to ring the staff
// member's cell; when they answer, Twilio requests this page, which asks them
// to press 1 or say "yes" and then connects the customer. The customer sees
// the shop number as caller ID, never the staff member's number.
require __DIR__ . '/../lib/core.php';

$params = read_twilio_webhook();
$hooks = rtrim(cfg('inbox_path', '/inbox'), '/') . '/hooks';
$to = isset($_GET['to']) ? e164($_GET['to']) : null;
if (!$to) {
    twiml(say('Sorry, that phone number is not valid.') . '<Hangup/>');
}
$spoken = implode(' ', str_split(substr($to, -10))); // read digits one by one
$self = x("$hooks/bridge.php?step=connect&to=" . rawurlencode($to));

if ((isset($_GET['step']) ? $_GET['step'] : '') === 'connect') {
    $speech = strtolower(isset($params['SpeechResult']) ? $params['SpeechResult'] : '');
    $go = (isset($params['Digits']) && $params['Digits'] === '1')
        || preg_match('/\b(yes|yeah|yep|connect|call|ok|okay|sure|go)\b/', $speech);
    if (!$go) {
        twiml(say('Call canceled.') . '<Hangup/>');
    }
    twiml(say('Connecting.')
        . '<Dial callerId="' . x(cfg('twilio_phone_number')) . '" timeout="30" answerOnBridge="true">'
        . '<Number>' . x($to) . '</Number></Dial>'
        . say('The call has ended.') . '<Hangup/>');
}

// Asking first means that if this call goes to the staff member's own
// voicemail, the customer is never dialed.
twiml('<Gather input="dtmf speech" numDigits="1" timeout="6" speechTimeout="auto" hints="yes, connect, okay"'
    . ' action="' . $self . '" method="POST">'
    . say("Shop inbox call to $spoken. Press 1, or say yes, to connect.")
    . '</Gather>'
    . say('No answer. Call canceled.') . '<Hangup/>');
