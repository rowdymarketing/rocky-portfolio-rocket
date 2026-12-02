<?php
// Remembers which customers agreed to text replies: by pressing 1 on a call,
// or in person (recorded by staff in the inbox). Stored in
// data/consent.json (blocked from the web by data/.htaccess). Twilio keeps
// track of STOP on its own, so this only records the "yes".

function consent_file()
{
    $dir = dirname(__DIR__) . '/data';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    if (!is_file("$dir/.htaccess")) {
        @file_put_contents("$dir/.htaccess", "Require all denied\n");
    }
    return "$dir/consent.json";
}

function consent_read()
{
    $file = consent_file();
    $data = is_file($file) ? json_decode((string) @file_get_contents($file), true) : null;
    if (!is_array($data)) {
        $data = [];
    }
    return $data + ['numbers' => [], 'calls' => []];
}

/** Record whether the caller on this call pressed 1. A later call where they
 * don't press 1 never removes an earlier "yes". */
function consent_record($phone, $callSid, $agreed, $method = 'pressed 1 on a call')
{
    $file = consent_file();
    $fp = @fopen($file, 'c+');
    if (!$fp) {
        error_log('Shop Inbox: cannot write ' . $file);
        return;
    }
    flock($fp, LOCK_EX);
    $data = json_decode((string) stream_get_contents($fp), true);
    if (!is_array($data)) {
        $data = [];
    }
    $data += ['numbers' => [], 'calls' => []];

    if ($callSid !== '') {
        $data['calls'][$callSid] = (bool) $agreed;
    }
    if ($agreed && $phone && !isset($data['numbers'][$phone])) {
        $data['numbers'][$phone] = ['agreed_at' => gmdate('c'), 'call_sid' => $callSid, 'method' => $method];
    }

    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($data, JSON_PRETTY_PRINT));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
}

function consent_for_number($phone)
{
    $data = consent_read();
    return isset($data['numbers'][$phone]);
}

function consent_for_call($callSid)
{
    $data = consent_read();
    return isset($data['calls'][$callSid]) ? $data['calls'][$callSid] : null;
}

/** True if a short spoken answer to the greeting means "yes, text me". */
function speech_said_yes($speech)
{
    $s = trim(preg_replace('/[^a-z\' ]+/', ' ', strtolower((string) $speech)));
    if ($s === '' || str_word_count($s) > 6 || preg_match("/\b(no|nope|not|don't|dont)\b/", $s)) {
        return false;
    }
    return (bool) preg_match("/\b(yes|yeah|yep|yup|sure|ok|okay|text me|texting is fine|that's fine|go ahead)\b/", $s);
}

/**
 * True if a voicemail transcript looks like the caller asked for a text reply
 * ("text me back", "you can text me"...). Staff confirm by listening, since
 * transcripts can be wrong, then tap "They said yes".
 */
function transcript_asks_for_text($text)
{
    $t = ' ' . strtolower((string) $text) . ' ';
    if (preg_match("/\b(don't|dont|do not|please don't|can't|cannot|can not|no)\s+(text|texts|texting)\b/", $t)) {
        return false;
    }
    return (bool) preg_match('/\btext me\b|\btext (me )?back\b|\b(send|shoot|drop|give) me a text\b'
        . '|\b(you can|you could|feel free to|just|please|ok to|okay to|fine to|better to|easier to) text\b'
        . '|\btext(ing)? (is|would be|works) (fine|ok|okay|good|great|better|best|easier)\b'
        . '|\b(reply|respond|answer|contact|reach|get back to) (me |us )?(by|via|over|through|with a) text\b|\btext message me\b/', $t);
}
