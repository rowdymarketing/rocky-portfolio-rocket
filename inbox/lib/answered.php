<?php
// Calls a staff member picked up on their cell (they heard the announcement
// and pressed 1 or said yes). Keyed by the customer's call. This is how we
// tell a real answer from a cell phone's own voicemail picking up.
// Stored in data/answered.json, blocked from the web.

function answered_file()
{
    return dirname(__DIR__) . '/data/answered.json';
}

function answered_read()
{
    $file = answered_file();
    $data = is_file($file) ? json_decode((string) @file_get_contents($file), true) : null;
    return is_array($data) ? $data : [];
}

function answered_mark($callSid)
{
    if ($callSid === '') {
        return;
    }
    $dir = dirname(answered_file());
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    $fp = @fopen(answered_file(), 'c+');
    if (!$fp) {
        error_log('Shop Inbox: cannot write ' . answered_file());
        return;
    }
    flock($fp, LOCK_EX);
    $data = json_decode((string) stream_get_contents($fp), true);
    $data = is_array($data) ? $data : [];
    $data[$callSid] = gmdate('c');
    // Keep a year; older calls are past the inbox's history anyway.
    $cutoff = time() - 366 * 86400;
    $data = array_filter($data, function ($at) use ($cutoff) {
        return strtotime($at) > $cutoff;
    });
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($data, JSON_PRETTY_PRINT));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
}

/** Whether forwarded calls play the "press 1 to answer" announcement. */
function announce_forwarded_calls()
{
    return (bool) cfg('announce_forwarded_calls', true);
}

/**
 * Was this customer call answered on a staff cell? With the announcement on,
 * only a press 1 / yes counts; without it, any completed forwarded leg does
 * (which a cell's own voicemail can also cause).
 */
function call_was_answered($callSid, $dialStatus = null)
{
    if (announce_forwarded_calls()) {
        return isset(answered_read()[$callSid]);
    }
    if ($dialStatus !== null) {
        return $dialStatus === 'completed';
    }
    $legs = twilio_api('GET', '/Calls.json', ['ParentCallSid' => $callSid, 'Status' => 'completed', 'PageSize' => 1]);
    return !empty($legs['calls']);
}
