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

    // Voicemail greeting. By default a computer voice explains that we reply
    // by text only and asks callers to press 1 to leave a message and agree to
    // text replies (carriers require this). Callers who don't press 1 are asked
    // once more, then invited to text us instead. To change the wording, set
    // consent_greeting_text (in double quotes), and keep the parts about
    // texting, rates, HELP/STOP, the website, and "press 1".
    'consent_greeting_text' => '',

    // What callers hear next (leave '' to use the built-in wording):
    // after pressing 1 (keep "you've agreed to receive text replies"),
    'consent_confirmed_text' => '',
    // if they didn't press 1 the first time (asked once more),
    'consent_reprompt_text' => '',
    // and if they still didn't press 1 (no message is taken).
    'consent_declined_text' => '',
    // Or a link to an MP3 of your own voice saying the same things.
    'greeting_audio_url' => '',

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
