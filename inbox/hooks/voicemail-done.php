<?php
// Twilio calls this when a caller finishes recording. The staff alert is sent
// from transcription.php once the transcript is ready, so staff get one text
// with everything in it. The optional automatic text only goes to callers who
// pressed 1 to agree to text replies.
require __DIR__ . '/../lib/core.php';

$params = read_twilio_webhook();
$from = isset($params['From']) ? $params['From'] : '';

$agreed = isset($_GET['consent']) && $_GET['consent'] === '1';
if ($agreed && cfg('auto_reply_after_voicemail') && strpos($from, '+') === 0) {
    try {
        send_sms($from, cfg('auto_reply_after_voicemail'));
    } catch (Exception $e) {
        // Normal for landlines, which can't receive texts.
        error_log("Shop Inbox: auto-reply to $from failed: " . $e->getMessage());
    }
}

twiml(say('Thanks, we got your message. Goodbye!') . '<Hangup/>');
