<?php
// ---------------------------------------------------------------------------
// Shop Inbox settings.
// Copy this file to "config.php" (same folder) and fill in the values.
// config.php holds your Twilio secret: never share it or post it anywhere.
// ---------------------------------------------------------------------------
return [

    'shop_name' => 'Coffee Ever After',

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
    'ring_seconds'       => 15,

    // Voicemail greeting: link to an MP3 of your own voice, or leave empty to
    // have this text read by a computer voice.
    'greeting_audio_url' => '',
    'greeting_text'      => "Thanks for calling Coffee Ever After. We can't pick up right now. Please leave your name, number, and a short message after the beep, and we'll text you back as soon as we can.",

    // Keep at 120 or less: Twilio only transcribes voicemails up to 2 minutes.
    'voicemail_max_seconds' => 120,

    // Automatic text to callers after they leave a voicemail ('' = off).
    'auto_reply_after_voicemail' => '',

    // Text staff when someone hangs up without leaving a voicemail.
    'notify_missed_calls' => true,

    // One-tap replies shown in the inbox.
    'quick_replies' => [
        'Your loyalty account has been reset. You can sign in again now!',
        'Your order is ready for pickup! ☕',
        'Sorry we missed your call! How can we help?',
    ],
];
