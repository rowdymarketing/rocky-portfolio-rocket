<?php
require __DIR__ . '/lib/core.php';
require __DIR__ . '/lib/templates.php';

$signedIn = is_signed_in();
$shopName = cfg('shop_name', 'Shop Inbox');
// The logo from the ordering page on the same website; '' to show the name.
$logo = cfg('logo_url', '/coffeeordering/logo.png');
// Shows the logo, or the shop name if the logo can't load.
$brand = function ($class = 'logo') use ($logo, $shopName) {
    $name = '<span class="brand-name"' . ($logo ? ' hidden' : '') . '>☕ ' . x($shopName) . '</span>';
    return ($logo ? '<img class="' . $class . '" src="' . x($logo) . '" alt="' . x($shopName) . '"'
        . ' onerror="this.hidden=true;this.nextElementSibling.hidden=false">' : '') . $name;
};
$asset = function ($file) {
    return 'assets/' . $file . '?v=' . @filemtime(__DIR__ . '/assets/' . $file);
};
$boot = [
    'shopName'     => $shopName,
    'shopNumber'   => cfg('twilio_phone_number'),
    'templates'    => templates_read(),
    'callPhones'   => array_values(staff_call_numbers()),
];
?><!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#1f5a66">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="Inbox">
  <title>Shop Inbox</title>
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>☕</text></svg>">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&display=swap">
  <link rel="stylesheet" href="<?= x($asset('inbox.css')) ?>">
</head>
<body>
<?php if (!$signedIn): ?>
  <div class="page">
    <form class="login" id="login">
      <h1><?= $brand('logo logo-big') ?></h1>
      <div class="caption">Shop Inbox</div>
      <p>Voicemails and texts for the shop number.</p>
      <input class="input" type="password" id="password" placeholder="Staff password" autofocus autocomplete="current-password">
      <div class="error" id="loginError" hidden></div>
      <button class="primary" id="loginButton">Sign in</button>
    </form>
  </div>
<?php else: ?>
  <div class="app" id="app">
    <aside class="sidebar">
      <header class="sidebar-header">
        <div>
          <button class="brand" id="brandHome" title="Home"><?= $brand() ?></button>
          <div class="caption">Shop Inbox</div>
          <div class="caption phone"><?= x(pretty_phone(cfg('twilio_phone_number'))) ?></div>
        </div>
        <div class="header-actions">
          <button class="primary small" id="newText">New text</button>
          <button class="ghost" id="logout">Sign out</button>
        </div>
      </header>
      <input class="input search" id="search" placeholder="Search name, number or message" type="search">
      <div class="error-banner" id="loadError" hidden></div>
      <ul class="list" id="list"><li class="empty">Loading…</li></ul>
    </aside>

    <main class="thread">
      <div class="placeholder" id="placeholder">
        <?= $brand('logo logo-big') ?>
        <p>Pick a conversation, or start a new text.</p>
      </div>
      <div class="thread-view" id="threadView" hidden>
        <header class="thread-header">
          <button class="home" id="back" title="Back to all conversations">⌂ Home</button>
          <div id="threadInfo">
            <button class="thread-title" id="threadTitle" title="Add or change name"></button>
            <div class="subtle" id="consentStatus"></div>
          </div>
          <input class="input" id="newNumber" placeholder="Customer's phone number" inputmode="tel" hidden>
          <div class="call-controls" id="callControls" hidden>
            <select class="input call-from" id="callFrom" title="Phone to ring" hidden></select>
            <button class="primary small" id="callButton">📞 Call</button>
          </div>
          <button class="ghost delete-btn" id="deleteButton" title="Delete conversation" aria-label="Delete conversation">🗑<span class="label"> Delete</span></button>
          <button class="ghost" id="unblockButton" hidden>Unblock</button>
        </header>
        <div class="call-status" id="callStatus" hidden></div>
        <div class="messages" id="messages"></div>
        <footer class="composer">
          <div class="consent-warning" id="consentWarning" hidden>
            <span>This customer hasn't agreed to texts yet. Call them (📞 above) and ask: <em>"Is it OK if we text you at this number about your question?"</em> If they say yes, on the call or in person, record it here.</span>
            <button class="primary small" id="markConsent">They said yes</button>
          </div>
          <details class="templates" id="templates">
            <summary>📋 Templates</summary>
            <div class="tpl-pick" id="tplPick"></div>
            <div class="tpl-edit" id="tplEdit" hidden></div>
          </details>
          <div class="error" id="sendError" hidden></div>
          <div class="compose-row">
            <textarea class="input textarea" id="draft" rows="2" placeholder="Type a text message"></textarea>
            <button class="primary" id="send" disabled>Send</button>
          </div>
          <div class="subtle" id="counter">Enter to send, Shift+Enter for a new line</div>
        </footer>
      </div>
    </main>
  </div>
  <dialog class="dialog" id="deleteDialog">
    <form method="dialog">
      <h2>Delete this conversation?</h2>
      <p><strong>Delete</strong> hides it. If this number texts or calls again, it shows up as new.</p>
      <p><strong>Delete &amp; block</strong> is for spam: calls from this number are rejected and you won't get alerts from it. You can unblock it later.</p>
      <p class="subtle">Your Twilio records are kept either way.</p>
      <div class="dialog-actions">
        <button class="ghost" value="cancel">Cancel</button>
        <button class="primary small" value="delete">Delete</button>
        <button class="primary small danger" value="block">Delete &amp; block</button>
      </div>
    </form>
  </dialog>
  <script>window.INBOX = <?= json_encode($boot, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) ?>;</script>
<?php endif; ?>
  <script src="<?= x($asset('inbox.js')) ?>"></script>
</body>
</html>
