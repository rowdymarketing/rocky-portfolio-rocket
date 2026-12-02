<?php
// Shared helpers for the Shop Inbox: settings, Twilio API, sign-in, phone
// number formatting. Every page and webhook includes this file first.

error_reporting(E_ALL);
ini_set('display_errors', '0');

function cfg($key, $default = null)
{
    static $config = null;
    if ($config === null) {
        $file = dirname(__DIR__) . '/config.php';
        if (!is_file($file)) {
            http_response_code(500);
            header('Content-Type: text/plain');
            exit("Setup needed: copy config.sample.php to config.php and fill it in.\n");
        }
        $config = require $file;
    }
    return array_key_exists($key, $config) ? $config[$key] : $default;
}

function inbox_url($path = '')
{
    return rtrim(cfg('site_url'), '/') . rtrim(cfg('inbox_path', '/inbox'), '/') . '/' . ltrim($path, '/');
}

function portal_link($phone = null)
{
    return $phone ? inbox_url('?c=' . rawurlencode($phone)) : inbox_url();
}

function x($text)
{
    return htmlspecialchars((string) $text, ENT_QUOTES | ENT_XML1, 'UTF-8');
}

// ---------------------------------------------------------------- Twilio API

class TwilioError extends Exception
{
    public $twilioCode = 0;
}

function twilio_base()
{
    return rtrim(cfg('twilio_api_base', 'https://api.twilio.com'), '/')
        . '/2010-04-01/Accounts/' . cfg('twilio_account_sid');
}

function twilio_curl($url, $method = 'GET', $post = null)
{
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_USERPWD        => cfg('twilio_account_sid') . ':' . cfg('twilio_auth_token'),
        CURLOPT_TIMEOUT        => 20,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_CUSTOMREQUEST  => $method,
        CURLOPT_HEADER         => false,
    ]);
    if ($post !== null) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($post));
    }
    $body = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    $type = curl_getinfo($ch, CURLINFO_CONTENT_TYPE);
    $error = curl_error($ch);
    curl_close($ch);
    if ($body === false) {
        throw new TwilioError('Could not reach Twilio: ' . $error);
    }
    return [$status, $body, $type];
}

/** Call the Twilio REST API, e.g. twilio_api('GET', '/Messages.json', ['To' => ...]). */
function twilio_api($method, $path, $params = [])
{
    $url = twilio_base() . $path;
    if ($method === 'GET' && $params) {
        $url .= '?' . http_build_query($params);
    }
    list($status, $body) = twilio_curl($url, $method, $method === 'GET' ? null : $params);
    $data = json_decode($body, true);
    if ($status >= 400) {
        $e = new TwilioError(isset($data['message']) ? $data['message'] : "Twilio error $status");
        $e->twilioCode = isset($data['code']) ? (int) $data['code'] : 0;
        throw $e;
    }
    return $data ?: [];
}

function send_sms($to, $body)
{
    return twilio_api('POST', '/Messages.json', [
        'To'   => $to,
        'From' => cfg('twilio_phone_number'),
        'Body' => $body,
    ]);
}

/** Text every staff phone. Errors are logged, never shown to the caller. */
function notify_staff($body)
{
    foreach ((array) cfg('staff_notify_numbers', []) as $to) {
        try {
            send_sms($to, mb_substr($body, 0, 1500));
        } catch (Exception $e) {
            error_log("Shop Inbox: notifying $to failed: " . $e->getMessage());
        }
    }
}

// ---------------------------------------------------------------- Webhooks

/**
 * Returns the POSTed webhook fields after checking the X-Twilio-Signature
 * header, so nobody but Twilio can post fake voicemails or texts.
 * Ends the request with 403 if the signature is wrong.
 */
function read_twilio_webhook()
{
    $params = $_POST;
    if (cfg('skip_signature_check', false)) {
        return $params;
    }
    $signature = isset($_SERVER['HTTP_X_TWILIO_SIGNATURE']) ? $_SERVER['HTTP_X_TWILIO_SIGNATURE'] : '';
    $uri = isset($_SERVER['REQUEST_URI']) ? $_SERVER['REQUEST_URI'] : '';
    $host = isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : '';

    // Twilio signs the exact URL it was given. Try the URL as requested, and
    // the configured site_url in case the host header differs (e.g. www.).
    $candidates = array_unique([
        'https://' . $host . $uri,
        rtrim(cfg('site_url'), '/') . $uri,
    ]);

    ksort($params, SORT_STRING);
    $payload = '';
    foreach ($params as $key => $value) {
        $payload .= $key . $value;
    }
    foreach ($candidates as $url) {
        $expected = base64_encode(hash_hmac('sha1', $url . $payload, cfg('twilio_auth_token'), true));
        if ($signature !== '' && hash_equals($expected, $signature)) {
            return $params;
        }
    }
    error_log('Shop Inbox: rejected webhook with a bad Twilio signature: ' . $uri);
    http_response_code(403);
    exit('Forbidden');
}

function twiml($inner)
{
    header('Content-Type: text/xml; charset=utf-8');
    echo '<?xml version="1.0" encoding="UTF-8"?><Response>' . $inner . '</Response>';
    exit;
}

function say($text)
{
    return '<Say voice="Polly.Joanna">' . x($text) . '</Say>';
}

// ---------------------------------------------------------------- Phones

/** Normalize a typed phone number to +1XXXXXXXXXX (assumes US). */
function e164($input)
{
    $input = trim((string) $input);
    $digits = preg_replace('/\D/', '', $input);
    if (strpos($input, '+') === 0 && strlen($digits) >= 8 && strlen($digits) <= 15) {
        return '+' . $digits;
    }
    if (strlen($digits) === 10) {
        return '+1' . $digits;
    }
    if (strlen($digits) === 11 && $digits[0] === '1') {
        return '+' . $digits;
    }
    return null;
}

function pretty_phone($e164)
{
    if (preg_match('/^\+1(\d{3})(\d{3})(\d{4})$/', (string) $e164, $m)) {
        return "($m[1]) $m[2]-$m[3]";
    }
    return $e164 ?: 'Unknown caller';
}

function is_staff($phone)
{
    return in_array($phone, (array) cfg('staff_notify_numbers', []), true);
}

/** Staff phones the inbox's Call button can ring (defaults to the alert phones). */
function staff_call_numbers()
{
    $list = (array) cfg('call_from_numbers', []);
    return $list ?: (array) cfg('staff_notify_numbers', []);
}

function fmt_duration($seconds)
{
    $s = (int) $seconds;
    return sprintf('%d:%02d', intdiv($s, 60), $s % 60);
}

// ---------------------------------------------------------------- Sign-in

const SESSION_COOKIE = 'shop_inbox_session';
const SESSION_DAYS = 30;

function session_secret()
{
    // Changing the password or Twilio token signs everyone out.
    return hash('sha256', 'shop-inbox|' . cfg('twilio_auth_token') . '|' . cfg('portal_password'));
}

function start_session()
{
    $expires = time() + SESSION_DAYS * 86400;
    $token = $expires . '.' . hash_hmac('sha256', (string) $expires, session_secret());
    setcookie(SESSION_COOKIE, $token, [
        'expires'  => $expires,
        'path'     => rtrim(cfg('inbox_path', '/inbox'), '/') . '/',
        'secure'   => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function end_session()
{
    setcookie(SESSION_COOKIE, '', [
        'expires' => time() - 3600,
        'path'    => rtrim(cfg('inbox_path', '/inbox'), '/') . '/',
    ]);
}

function is_signed_in()
{
    $token = isset($_COOKIE[SESSION_COOKIE]) ? $_COOKIE[SESSION_COOKIE] : '';
    $parts = explode('.', $token);
    if (count($parts) !== 2 || (int) $parts[0] < time()) {
        return false;
    }
    return hash_equals(hash_hmac('sha256', $parts[0], session_secret()), $parts[1]);
}

function json_out($data, $status = 200)
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
