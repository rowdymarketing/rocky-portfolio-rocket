<?php
// Twilio posts the voicemail transcript here, usually a minute or two after
// the call. This is what texts staff about a new voicemail.
require __DIR__ . '/../lib/core.php';

$params = read_twilio_webhook();
$from = isset($params['From']) ? $params['From'] : '';

$duration = '';
if (!empty($params['RecordingSid'])) {
    try {
        $rec = twilio_api('GET', '/Recordings/' . rawurlencode($params['RecordingSid']) . '.json');
        $duration = ' (' . fmt_duration($rec['duration']) . ')';
    } catch (Exception $e) {
        // Not important enough to skip the alert.
    }
}

$text = (isset($params['TranscriptionStatus']) && $params['TranscriptionStatus'] === 'completed'
    && trim(isset($params['TranscriptionText']) ? $params['TranscriptionText'] : '') !== '')
    ? '"' . mb_substr(trim($params['TranscriptionText']), 0, 900) . '"'
    : '(No transcript available. Listen in the inbox.)';

notify_staff("📞 New voicemail from " . pretty_phone($from) . "$duration:\n$text\n\nReply: " . portal_link($from));

http_response_code(204);
