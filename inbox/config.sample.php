<?php
// ---------------------------------------------------------------------------
// Shop Inbox settings.
// Copy this file to "config.php" (same folder) and fill in the values.
// config.php holds your Twilio secret: never share it or post it anywhere.
// ---------------------------------------------------------------------------
return [

    'shop_name' => 'Coffee Ever After',

    // Logo shown in the inbox. By default it uses the ordering page's logo on
    // this same website. Set to '' to show the shop name instead.
    // 'logo_url' => '/coffeeordering/logo.png',

    // Your website address (no trailing slash) and the folder this lives in.
    'site_url'   => 'https://coffeeeverafter.com',
    'inbox_path' => '/inbox',

    // From console.twilio.com (Account Info box on the home page).
    'twilio_account_sid'  => 'AC...',
    'twilio_auth_token'   => '...',
    // The shop's Twilio number, in +1XXXXXXXXXX format.
    'twilio_phone_number' => '+1XXXXXXXXXX',

    // Staff cell phones that get a text for every voicemail / customer text.
    'staff_notify_numbers' => [
        '+1XXXXXXXXXX',
        // '+1XXXXXXXXXX',
    ],

    // Password staff use to sign in to the inbox.
    'portal_password' => 'choose-a-strong-password',

    // ----- Optional -----------------------------------------------------------

    // Ring these phones first, then go to voicemail. Leave empty to go
    // straight to voicemail.
    'forward_to_numbers' => [],
    'ring_seconds'       => 20,
    // Forwarded calls show the shop number on your cell ('shop'), so save it as
    // a contact with its own ringtone. 'caller' shows the customer's number.
    'forward_caller_id' => 'shop',
    // When you pick up, you hear "Shop call from Maria. Press 1, or say yes,
    // to answer." Calls you don't accept (or that your own voicemail picks up)
    // go to the shop voicemail. Set to false to connect as soon as you answer
    // (then keep ring_seconds at 15 or less).
    'announce_forwarded_calls' => true,

    // Voicemail greeting. Leave these '' to use the built-in wording, which
    // uses shop_name and covers what carriers require: callers press 1 if it's
    // OK to reply by text, or say "yes" (rates, HELP/STOP, where the terms
    // are), and everyone can leave a message either way. If you write your own
    // greeting, use double quotes and keep the texting parts and "press 1, or
    // say yes".
    'voicemail_greeting_text' => '',
    // How the website is read aloud in the greeting.
    'website_spoken' => 'coffee ever after dot com',
    // What callers hear after pressing 1 (keep "you've agreed to receive text
    // replies"), and what they hear if they don't press 1.
    'consent_confirmed_text' => '',
    'no_press_text' => '',
    // Or a link to an MP3 of your own voice saying the greeting.
    'greeting_audio_url' => '',

    // Phones the inbox's Call button can ring. Leave empty to use the
    // staff_notify_numbers above.
    'call_from_numbers' => [],

    // Keep at 120 or less: Twilio only transcribes voicemails up to 2 minutes.
    'voicemail_max_seconds' => 120,

    // Automatic text to callers after they leave a voicemail ('' = off).
    'auto_reply_after_voicemail' => '',

    // Text staff when someone hangs up without leaving a voicemail.
    'notify_missed_calls' => true,

    // Message templates are edited in the inbox itself (📋 Templates, then
    // ✏️ Edit templates), so there's nothing to set here.
];
