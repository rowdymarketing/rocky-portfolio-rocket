<?php
// Message templates staff pick from in the inbox. Edited in the inbox itself
// and saved to data/templates.json (blocked from the web). "{shop}" is
// replaced with shop_name when a template is used.

function default_templates()
{
    return [
        ['title' => 'First reply', 'body' => "Hi, this is {shop} replying to your message! \n\nMsg & data rates may apply. Reply HELP for help, STOP to opt out."],
        ['title' => 'Loyalty account reset', 'body' => "Your loyalty account has been reset, so you can sign in again now. You may need to verify your email first: look for a verification email from us, and check your spam folder too."],
        ['title' => 'Ask for loyalty email', 'body' => "Happy to help with your loyalty account! What email address is the account under?"],
        ['title' => 'Looking into it', 'body' => "Thanks for your message! We're looking into it and will text you back shortly."],
        ['title' => 'Missed your call', 'body' => "Sorry we missed your call! How can we help?"],
        ['title' => 'Problem with an order', 'body' => "So sorry about that! Can you tell us the name on the order and about when you placed it? We'll make it right."],
        ['title' => 'Mobile app help', 'body' => "Sorry the app is giving you trouble! Can you tell us what you're seeing, or send a screenshot? We'll help you sort it out."],
        ['title' => 'Wrap up', 'body' => "Glad we could help! Thanks for choosing {shop}. ☕"],
    ];
}

function templates_file()
{
    $dir = dirname(__DIR__) . '/data';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    return "$dir/templates.json";
}

function templates_read()
{
    $file = templates_file();
    $list = is_file($file) ? json_decode((string) @file_get_contents($file), true) : null;
    return is_array($list) ? $list : default_templates();
}

/** Validate and save; returns the cleaned list. */
function templates_save($list)
{
    $clean = [];
    foreach (array_slice((array) $list, 0, 50) as $t) {
        $title = trim(mb_substr((string) (isset($t['title']) ? $t['title'] : ''), 0, 60));
        $body = trim(mb_substr((string) (isset($t['body']) ? $t['body'] : ''), 0, 1600));
        if ($body !== '') {
            $clean[] = ['title' => $title !== '' ? $title : mb_substr($body, 0, 30), 'body' => $body];
        }
    }
    if (@file_put_contents(templates_file(), json_encode($clean, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX) === false) {
        throw new Exception('Could not save templates (is the inbox/data folder writable?)');
    }
    return $clean;
}
