<?php
// Incoming text. Set as the Twilio number's "A message comes in" webhook:
//   https://coffeeeverafter.com/inbox/hooks/sms.php  (HTTP POST)
require __DIR__ . '/../lib/core.php';
require __DIR__ . '/../lib/hidden.php';
require __DIR__ . '/../lib/names.php';

$params = read_twilio_webhook();
$from = isset($params['From']) ? $params['From'] : '';

if (is_staff($from)) {
    // A staff member replied to an alert. Point them to the inbox so the
    // customer gets the reply from the shop number.
    twiml('<Message>' . x('To reply to a customer, use the inbox: ' . portal_link()) . '</Message>');
}

if (is_blocked($from)) {
    twiml(''); // blocked number: no alert, no reply
}

$media = (int) (isset($params['NumMedia']) ? $params['NumMedia'] : 0);
$attachment = $media ? "\n[$media photo/attachment" . ($media > 1 ? 's' : '') . ']' : '';
$body = mb_substr(trim(isset($params['Body']) ? $params['Body'] : ''), 0, 900);

notify_staff("💬 New text from " . customer_label($from) . ":\n\"$body\"$attachment\n\nReply: " . portal_link($from));

twiml(''); // no automatic reply to the customer
