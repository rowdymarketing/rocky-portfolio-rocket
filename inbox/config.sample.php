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
    // Doubles as the texting consent disclosure carriers look for, so keep the
    // parts about texting, rates, HELP/STOP and the website if you change it.
    'greeting_text'      => "Thanks for calling Coffee Ever After. We can't pick up right now. Please leave your name and a short message after the beep, and we'll reply by text message to this number, only about your question. Message and data rates may apply. You can reply HELP for help or STOP to opt out at any time. Our texting terms and privacy policy are on our website, coffee ever after dot com. If you'd rather we call you back, just say so in your message.",

    // Keep at 120 or less: Twilio only transcribes voicemails up to 2 minutes.
    'voicemail_max_seconds' => 120,

    // Automatic text to callers after they leave a voicemail ('' = off).
    'auto_reply_after_voicemail' => '',

    // Text staff when someone hangs up without leaving a voicemail.
    'notify_missed_calls' => true,

    // One-tap replies shown in the inbox.
    'quick_replies' => [
        // First text to a new caller: confirms who we are and how to opt out.
        "Hi, this is Coffee Ever After replying to your message! \n\nMsg & data rates may apply. Reply HELP for help, STOP to opt out.",
        'Your loyalty account has been reset. You can sign in again now!',
        'Your order is ready for pickup! ☕',
    ],
];
