<?php
// Twilio posts the voicemail transcript here, usually a minute or two after
// the call. This is what texts staff about a new voicemail.
require __DIR__ . '/../lib/core.php';
require __DIR__ . '/../lib/hidden.php';
require __DIR__ . '/../lib/names.php';
require __DIR__ . '/../lib/consent.php';

$params = read_twilio_webhook();
$from = isset($params['From']) ? $params['From'] : '';
if (is_blocked($from)) {
    http_response_code(204);
    exit;
}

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

$agreed = isset($_GET['consent']) && $_GET['consent'] === '1';
$asked = !$agreed && transcript_asks_for_text(isset($params['TranscriptionText']) ? $params['TranscriptionText'] : '');
if ($agreed) {
    $next = "✅ Agreed to texts on the call, OK to text back: " . portal_link($from);
} elseif ($asked) {
    $next = "💬 Sounds like they asked for a text back in the message. Listen to make sure, then tap \"They said yes\": " . portal_link($from);
} else {
    $next = "☎️ Didn't agree to texts. Call them back from the inbox: " . portal_link($from);
}

notify_staff("📞 New voicemail from " . customer_label($from) . "$duration:\n$text\n\n$next");

http_response_code(204);
