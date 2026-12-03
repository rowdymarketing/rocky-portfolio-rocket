# Shop Inbox: voicemail + texting for Coffee Ever After

One phone number for the shop. Customers call or text it. Staff get a text
alert on their own phones and reply from a private web page at
**coffeeeverafter.com/inbox**, so every reply comes from the shop number,
never a personal cell.

```
Customer calls ──► Twilio number ──► greeting ──► voicemail (Twilio writes a transcript)
                                                          │
       Staff phones get: "📞 New voicemail from (512) 555-0147 (0:38):
                          'Hi, can you reset my loyalty account?…'
                          Reply: https://coffeeeverafter.com/inbox/?c=…"

Customer texts ──► Twilio number ──► text alert to staff ──► tap link ──► reply in the inbox
                                                                              │
Customer ◄──────────────────────── text from the shop number ◄────────────────┘
```

It's a plain PHP folder, like your other folders on GreenGeeks. There's no
database: all history (texts, calls, recordings, transcripts) is read from
Twilio.

## What's in the folder

| File | What it does |
|---|---|
| `index.php` | The inbox page staff use (password protected) |
| `api.php` | Loads conversations, sends texts, plays voicemails |
| `hooks/voice.php` | Answers calls: greeting, then voicemail with transcript |
| `hooks/transcription.php` | Texts staff the voicemail transcript |
| `hooks/call-status.php` | Texts staff about hang-ups with no voicemail |
| `hooks/sms.php` | Texts staff when a customer texts in (photos too) |
| `config.sample.php` | Settings template. You copy it to `config.php` |
| `lib/`, `assets/` | Shared code, styles and page script |

If a staff member replies to an alert by text, they get a link to the inbox
back, so customers never see a personal number.

## Setup

Start steps 1–3 first: the texting registration (step 3) takes the longest.

### 1. Create a Twilio account and buy a number

1. Sign up at twilio.com and upgrade out of trial (add a payment method).
   Trial accounts can only text numbers you've verified.
2. Console → **Phone Numbers → Buy a number**. Search your area code and
   pick a number with **Voice** and **SMS** checked.
3. Note the **Account SID** and **Auth Token** from the Console home page.

You can skip anything about "domain verification" or "SSO/SAML" under
Organization settings. That's for large companies and isn't needed here.

### 2. Upload the texting pages to the website

Carriers check these during registration (step 3). Upload the three files in
the `website/` folder to `public_html` (next to the `inbox` folder, not
inside it), then make sure each one opens:

- https://coffeeeverafter.com/text-us.html shows the number and exactly what
  callers hear (reviewers use this as proof of how customers opt in)
- https://coffeeeverafter.com/sms-terms.html
- https://coffeeeverafter.com/sms-privacy.html

Link them from the WordPress homepage or footer too.

### How callers agree to texts, and calling customers back

The shop prefers texting. The voicemail greeting asks callers to **press 1 or
say "yes"** if it's OK to reply by text (and covers rates, HELP/STOP, and where
the terms are). Everyone can leave a message either way, and callers who didn't
agree are told they can ask for a text back in their message. Alerts and the
inbox show "✅ Agreed to texts on the call", "💬 Sounds like they asked for a
text back" (listen to confirm, then tap **They said yes**), or "☎️ Didn't agree
to texts, call them back". People who text the number first have already
agreed. If a customer says yes on a call back or in person, tap **They said
yes** in the inbox.
Consent is saved in `inbox/data/consent.json` (blocked from the web).

To name a customer, tap the number at the top of their conversation and type
a first, last or full name (leave it empty to remove it). Names show in the
list, work in search, and appear in staff alerts. They're saved in
`inbox/data/names.json` (blocked from the web).

To get rid of spam, tap **🗑 Delete** in the conversation. **Delete** hides
it (it comes back if that number contacts you again); **Delete & block** also
rejects their calls with a busy signal and stops alerts from them. Blocked
numbers are listed under "🚫 Blocked numbers" at the bottom of the list, where
you can unblock them. Twilio's records are never erased. Saved in
`inbox/data/hidden.json` (blocked from the web).

To have shop calls ring staff cells first, list them in `forward_to_numbers`.
Cells show the shop number as the caller ID (save it as a contact with its own
ringtone). When you pick up you hear "<shop> call from <name or number>.
Press 1, or say yes, to answer." Decline, ignore, or let your own voicemail
pick up, and the caller goes to the shop greeting and voicemail instead.
Answered calls show in the inbox and send no alert. Settings:
`ring_seconds`, `forward_caller_id` ('shop' or 'caller'),
`announce_forwarded_calls` (true/false).

To call a customer, tap **📞 Call** in their conversation. Twilio rings the
staff member's cell; answer and press 1 or say "yes", and it connects the
customer, who sees the shop number. Calls appear in the conversation.

### 3. Register for business texting (A2P 10DLC)

US carriers require this for any business texting from a local number,
including replies, so it's needed even though you don't send marketing.
Console → **Messaging → Regulatory Compliance → A2P 10DLC**:

- **Brand:** "Low-volume standard" if the business has an EIN, otherwise
  "Sole proprietor".
- **Campaign use case:** **Customer Care**. Despite the name, a "campaign"
  here is only a description of how you text.
- **Description:** "Customers call or text Coffee Ever After with questions
  about orders, hours, and their loyalty account. Staff reply by text to
  answer. We only text customers who contacted us first. No marketing."
- **How customers opt in:** "The customer contacts us first by calling or
  texting our business number, which is listed on Google Business and our
  website (link to the page with the privacy line)."
- **Sample messages:**
  - "Hi! Your loyalty account has been reset. You can sign in again now. – Coffee Ever After"
  - "Thanks for reaching out! Yes, we're open 7am–3pm today. – Coffee Ever After"
- Add the new phone number to the campaign once it's approved.

Approval usually takes a few days to two weeks. Calls and voicemail work
before then; texts may be blocked until it's approved.

### 4. Upload the folder to GreenGeeks

1. Log in to GreenGeeks → **cPanel → File Manager** → open `public_html`
   (the same place your other folders are).
2. Click **Upload**, choose `inbox.zip`, then back in File Manager
   right-click it → **Extract**. You should now have `public_html/inbox/`.
   Delete `inbox.zip` afterward.
3. Open the `inbox` folder. Right-click `config.sample.php` → **Copy**,
   and name the copy `config.php`.
4. Right-click `config.php` → **Edit** and fill in:
   - `twilio_account_sid`, `twilio_auth_token` (from step 1)
   - `twilio_phone_number`: the new number, like `+15125550100`
   - `staff_notify_numbers`: the cell phones that should get alerts
   - `portal_password`: the password staff will use to sign in
   - Check `site_url` matches how your site loads (with or without `www.`)

   Save. `config.php` holds your Twilio secret, so don't share it or email it.
5. In cPanel, open **Select PHP Version** (or **MultiPHP Manager**) and make
   sure the site uses PHP 7.4 or newer (8.x is best). The `curl` extension
   must be on; it is by default.

### 5. Check it's working

- Visit **https://coffeeeverafter.com/inbox/**: you should see the
  Coffee Ever After sign-in page. Sign in with your password.
- Visit **https://coffeeeverafter.com/inbox/config.php**: it should say
  **Forbidden** or show a blank page. It must never show your settings.

If the inbox shows "Setup needed", `config.php` is missing or misnamed.

### 6. Point the Twilio number at the inbox

Console → **Phone Numbers → Active numbers** → your number:

| Setting | Value |
|---|---|
| Voice: *A call comes in* | Webhook, `https://coffeeeverafter.com/inbox/hooks/voice.php`, HTTP POST |
| Voice: *Call status changes* | `https://coffeeeverafter.com/inbox/hooks/call-status.php` (missed-call alerts) |
| Messaging: *A message comes in* | Webhook, `https://coffeeeverafter.com/inbox/hooks/sms.php`, HTTP POST |

Use the same form of the address that works in your browser (with or
without `www.`). Twilio checks each request against it.

### 7. Test

1. Call the number from a cell and leave a voicemail. Within a minute or
   two the staff phones get a text with the transcript and a link.
2. Text the number from a cell. Staff get an alert.
3. Tap the link, sign in, reply. The reply arrives from the shop number.

**If nothing arrives:** Twilio Console → **Monitor → Logs → Errors** shows
what went wrong. "11200" means Twilio couldn't reach the page: check the
address in step 6 and that the folder is at `public_html/inbox`. If you see
"403", the address in step 6 doesn't exactly match `site_url`, or a security
setting at GreenGeeks blocked the request (their support can whitelist
Twilio).

### 8. Go live

- Add a link to `https://coffeeeverafter.com/inbox/` on the WordPress
  employee page.
- On each staff phone, save the shop number as a contact ("Shop Inbox"),
  open the inbox in the browser and add it to the home screen
  (Share → Add to Home Screen) so it opens like an app. Sign-in lasts 30 days.
- Update the phone number on **Google Business**, the website, and any
  signs, menus or receipts.
- Keep the Spectrum line for a while with a greeting that says "We have a
  new number: …" so regulars find you.

## Optional settings (in config.php)

| Setting | What it does |
|---|---|
| `forward_to_numbers`, `ring_seconds` | Ring these phones first, then voicemail |
| `greeting_audio_url` | Use a recording of your own voice (an MP3 link, e.g. uploaded to the inbox folder) |
| `greeting_text` | The greeting read by a computer voice if no MP3 is set |
| `auto_reply_after_voicemail` | Automatic text to callers after they leave a message |
| `notify_missed_calls` | Alerts for hang-ups with no voicemail (on by default) |
| (templates) | Edited in the inbox: 📋 Templates → ✏️ Edit templates. Saved to `inbox/data/templates.json` |

To change the staff password, edit `portal_password`. Everyone is signed out
and signs in again with the new one.

## Updating later

Upload the changed files over the old ones in File Manager. Never overwrite
`config.php`, which isn't included in the zip.

## Costs (approximate, US)

- Twilio local number: about $1.15/month
- Incoming calls: about $0.0085/min; voicemail transcription: $0.05/min
- Texts: about $0.008 each way, plus small carrier fees
- Texting registration: a small one-time fee plus a few dollars a month
  (Twilio shows exact amounts when you register)
- GreenGeeks: nothing extra

## Good to know

- Twilio only transcribes voicemails up to 2 minutes, in English.
- Read/unread dots are remembered per device.
- Customers who text STOP are opted out automatically by Twilio; the inbox
  shows a clear message if you try to text them.
- Calling customers back still happens from a phone. A later addition could
  be calling out through Twilio so callbacks also show the shop number.
