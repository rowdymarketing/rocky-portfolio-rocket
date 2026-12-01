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
