<?php
// JSON endpoints used by the inbox page.
require __DIR__ . '/lib/core.php';
require __DIR__ . '/lib/inbox.php';
require __DIR__ . '/lib/consent.php';
require __DIR__ . '/lib/templates.php';
require __DIR__ . '/lib/names.php';
require __DIR__ . '/lib/hidden.php';
require __DIR__ . '/lib/answered.php';

$action = isset($_GET['action']) ? $_GET['action'] : '';
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    // Browsers only send this header from our own page, which blocks other
    // websites from submitting to these endpoints on a signed-in user's behalf.
    if (!isset($_SERVER['HTTP_X_SHOP_INBOX'])) {
        json_out(['error' => 'Bad request'], 400);
    }
    $input = json_decode(file_get_contents('php://input'), true) ?: [];
}

if ($action === 'login' && $method === 'POST') {
    $expected = (string) cfg('portal_password', '');
    if ($expected === '' || $expected === 'choose-a-strong-password' || strlen($expected) < 8) {
        json_out(['error' => 'Set portal_password in config.php first (at least 8 characters).'], 400);
    }
    $given = isset($input['password']) ? (string) $input['password'] : '';
    if ($expected === '' || !hash_equals(hash('sha256', $expected), hash('sha256', $given))) {
        sleep(1); // slow down guessing
        json_out(['error' => 'Wrong password'], 401);
    }
    start_session();
    json_out(['ok' => true]);
}

if ($action === 'logout' && $method === 'POST') {
    end_session();
    json_out(['ok' => true]);
}

if (!is_signed_in()) {
    json_out(['error' => 'Not signed in'], 401);
}

try {
    if ($action === 'inbox' && $method === 'GET') {
        $customer = isset($_GET['customer']) ? e164($_GET['customer']) : null;
        json_out([
            'items'     => load_inbox($customer),
            'consented' => (object) consent_read()['numbers'],
            'names'     => (object) names_read(),
            'deleted'   => (object) hidden_read()['deleted'],
            'blocked'   => (object) hidden_read()['blocked'],
        ]);
    }

    if ($action === 'consent' && $method === 'POST') {
        // Staff record that a customer agreed in person to receive texts.
        $phone = e164(isset($input['phone']) ? $input['phone'] : '');
        if (!$phone) {
            json_out(['error' => "That phone number doesn't look right."], 400);
        }
        consent_record($phone, '', true, 'agreed on a call or in person');
        json_out(['ok' => true, 'consent' => consent_read()['numbers'][$phone]]);
    }

    if ($action === 'hide' && $method === 'POST') {
        // Delete (hide) a conversation, block a number, or unblock it.
        $phone = e164(isset($input['phone']) ? $input['phone'] : '');
        $mode = isset($input['mode']) ? $input['mode'] : '';
        if (!$phone || !in_array($mode, ['delete', 'block', 'unblock'], true)) {
            json_out(['error' => 'Invalid request'], 400);
        }
        try {
            json_out(hidden_update($phone, $mode, isset($input['through']) ? (string) $input['through'] : ''));
        } catch (Exception $e) {
            json_out(['error' => $e->getMessage()], 500);
        }
    }

    if ($action === 'name' && $method === 'POST') {
        $phone = e164(isset($input['phone']) ? $input['phone'] : '');
        if (!$phone) {
            json_out(['error' => 'Invalid phone number'], 400);
        }
        try {
            json_out(['name' => name_set($phone, isset($input['name']) ? $input['name'] : '')]);
        } catch (Exception $e) {
            json_out(['error' => $e->getMessage()], 500);
        }
    }

    if ($action === 'templates' && $method === 'POST') {
        try {
            json_out(['templates' => templates_save(isset($input['templates']) ? $input['templates'] : [])]);
        } catch (Exception $e) {
            json_out(['error' => $e->getMessage()], 500);
        }
    }

    if ($action === 'call' && $method === 'POST') {
        // Ring the staff member's cell; bridge.php connects the customer once
        // they answer. The customer sees the shop number.
        $to = e164(isset($input['to']) ? $input['to'] : '');
        $staff = isset($input['staff']) ? (string) $input['staff'] : '';
        if (!$to) {
            json_out(['error' => "That phone number doesn't look right."], 400);
        }
        if (!in_array($staff, staff_call_numbers(), true)) {
            json_out(['error' => 'Pick which phone to ring.'], 400);
        }
        try {
            twilio_api('POST', '/Calls.json', [
                'To'     => $staff,
                'From'   => cfg('twilio_phone_number'),
                'Url'    => inbox_url('hooks/bridge.php?to=' . rawurlencode($to)),
                'Method' => 'POST',
            ]);
        } catch (TwilioError $e) {
            json_out(['error' => 'Twilio: ' . $e->getMessage()], 400);
        }
        json_out(['ok' => true]);
    }

    if ($action === 'send' && $method === 'POST') {
        $to = e164(isset($input['to']) ? $input['to'] : '');
        $body = trim(isset($input['body']) ? (string) $input['body'] : '');
        if (!$to) {
            json_out(['error' => "That phone number doesn't look right."], 400);
        }
        if ($body === '') {
            json_out(['error' => 'Message is empty.'], 400);
        }
        if (mb_strlen($body) > 1600) {
            json_out(['error' => 'Message is too long (1600 characters max).'], 400);
        }
        try {
            $m = send_sms($to, $body);
        } catch (TwilioError $e) {
            $friendly = [
                21610 => 'This customer has opted out of texts (they replied STOP).',
                21614 => "That number can't receive texts (probably a landline). Try calling them.",
                21211 => "That phone number isn't valid.",
            ];
            $msg = isset($friendly[$e->twilioCode]) ? $friendly[$e->twilioCode] : $e->getMessage();
            json_out(['error' => $msg], 400);
        }
        json_out(['item' => message_item($m, 'out')]);
    }

    if (($action === 'recording' || $action === 'media') && $method === 'GET') {
        // Stream recordings and photos through here so the browser never
        // needs the Twilio password.
        if ($action === 'recording') {
            $sid = isset($_GET['sid']) ? $_GET['sid'] : '';
            if (!preg_match('/^RE[0-9a-f]{32}$/', $sid)) {
                json_out(['error' => 'Bad id'], 400);
            }
            $url = twilio_base() . "/Recordings/$sid.mp3";
        } else {
            $msg = isset($_GET['message']) ? $_GET['message'] : '';
            $media = isset($_GET['media']) ? $_GET['media'] : '';
            if (!preg_match('/^MM[0-9a-f]{32}$/', $msg) || !preg_match('/^ME[0-9a-f]{32}$/', $media)) {
                json_out(['error' => 'Bad id'], 400);
            }
            $url = twilio_base() . "/Messages/$msg/Media/$media";
        }
        list($status, $body, $type) = twilio_curl($url);
        if ($status >= 400) {
            json_out(['error' => 'Not found'], 404);
        }
        header('Content-Type: ' . ($action === 'recording' ? 'audio/mpeg' : ($type ?: 'application/octet-stream')));
        header('Content-Length: ' . strlen($body));
        header('Cache-Control: private, max-age=86400');
        echo $body;
        exit;
    }
} catch (Exception $e) {
    error_log('Shop Inbox: ' . $e->getMessage());
    json_out(['error' => 'Twilio: ' . $e->getMessage()], 502);
}

json_out(['error' => 'Unknown action'], 404);
