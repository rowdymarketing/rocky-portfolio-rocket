<?php
// Conversations staff deleted (hidden up to a point in time; anything newer
// shows again) and numbers they blocked (calls rejected, no alerts). Twilio's
// own records are never deleted. Saved to data/hidden.json, blocked from the web.

function hidden_file()
{
    return dirname(__DIR__) . '/data/hidden.json';
}

function hidden_read()
{
    $file = hidden_file();
    $data = is_file($file) ? json_decode((string) @file_get_contents($file), true) : null;
    $data = is_array($data) ? $data : [];
    return [
        'deleted' => isset($data['deleted']) && is_array($data['deleted']) ? $data['deleted'] : [],
        'blocked' => isset($data['blocked']) && is_array($data['blocked']) ? $data['blocked'] : [],
    ];
}

function is_blocked($phone)
{
    return $phone !== '' && isset(hidden_read()['blocked'][$phone]);
}

/** $mode: 'delete' (hide up to $through), 'block', or 'unblock'. Returns the new lists. */
function hidden_update($phone, $mode, $through = '')
{
    $dir = dirname(hidden_file());
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    $fp = @fopen(hidden_file(), 'c+');
    if (!$fp) {
        throw new Exception('Could not save (is the inbox/data folder writable?)');
    }
    flock($fp, LOCK_EX);
    $data = json_decode((string) stream_get_contents($fp), true);
    if (!is_array($data)) {
        $data = [];
    }
    $data += ['deleted' => [], 'blocked' => []];
    $now = gmdate('c');
    if ($mode === 'delete' || $mode === 'block') {
        $time = strtotime($through) ? gmdate('c', strtotime($through)) : $now;
        $data['deleted'][$phone] = $time;
    }
    if ($mode === 'block') {
        $data['blocked'][$phone] = $now;
    }
    if ($mode === 'unblock') {
        // Unblocking usually means "that was a mistake", so bring the
        // conversation back too.
        unset($data['blocked'][$phone], $data['deleted'][$phone]);
    }
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode(['deleted' => (object) $data['deleted'], 'blocked' => (object) $data['blocked']], JSON_PRETTY_PRINT));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    return ['deleted' => (object) $data['deleted'], 'blocked' => (object) $data['blocked']];
}
