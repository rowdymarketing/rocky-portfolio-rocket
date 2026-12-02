<?php
// Optional customer names staff type in the inbox (first, last or full name,
// whatever is handy). Saved to data/names.json, which is blocked from the web.

function names_file()
{
    return dirname(__DIR__) . '/data/names.json';
}

function names_read()
{
    $file = names_file();
    $data = is_file($file) ? json_decode((string) @file_get_contents($file), true) : null;
    return is_array($data) ? $data : [];
}

/** Save or clear ('' ) a name; returns the saved name. */
function name_set($phone, $name)
{
    $name = trim(preg_replace('/\s+/u', ' ', mb_substr((string) $name, 0, 60)));
    $dir = dirname(names_file());
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    $fp = @fopen(names_file(), 'c+');
    if (!$fp) {
        throw new Exception('Could not save the name (is the inbox/data folder writable?)');
    }
    flock($fp, LOCK_EX);
    $data = json_decode((string) stream_get_contents($fp), true);
    if (!is_array($data)) {
        $data = [];
    }
    if ($name === '') {
        unset($data[$phone]);
    } else {
        $data[$phone] = $name;
    }
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    return $name;
}

/** "Maria G, (512) 555-0147", or just the number when there's no name. */
function customer_label($phone)
{
    $names = names_read();
    $pretty = pretty_phone($phone);
    return isset($names[$phone]) ? $names[$phone] . ', ' . $pretty : $pretty;
}
