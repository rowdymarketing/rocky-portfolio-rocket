<?php
// Optional. Set as the Twilio number's "Call status changes" URL.
// Texts staff when a caller hangs up without leaving a voicemail.
require __DIR__ . '/../lib/core.php';

$params = read_twilio_webhook();
if (!cfg('notify_missed_calls', true) || (isset($params['CallStatus']) ? $params['CallStatus'] : '') !== 'completed') {
    http_response_code(204);
    exit;
}

$callSid = isset($params['CallSid']) ? $params['CallSid'] : '';
// A recording cut off by a hang-up can take a moment to show up.
sleep(4);

try {
    $recordings = twilio_api('GET', '/Recordings.json', ['CallSid' => $callSid, 'PageSize' => 1]);
    $answered = cfg('forward_to_numbers')
        ? twilio_api('GET', '/Calls.json', ['ParentCallSid' => $callSid, 'Status' => 'completed', 'PageSize' => 1])
        : ['calls' => []];

    // Voicemails get their own alert, and answered calls need none.
    if (empty($recordings['recordings']) && empty($answered['calls'])) {
        $from = isset($params['From']) ? $params['From'] : '';
        notify_staff("📵 Missed call from " . pretty_phone($from) . ", no voicemail left.\n\nText them: " . portal_link($from));
    }
} catch (Exception $e) {
    error_log('Shop Inbox: missed-call check failed: ' . $e->getMessage());
}

http_response_code(204);
