# Shop Inbox — Twilio voicemail + texting

One phone number for the shop. Customers call or text it; staff get a text
alert on their own phones and reply from a private web portal, so every reply
comes from the shop number (never a personal cell).

```
Customer calls ──► Twilio number ──► (optional: ring staff phones) ──► voicemail greeting
                                                                      │
                                    recording + transcript ◄──────────┘
                                                │
                     SMS alert to staff phones ◄┘  "📞 New voicemail from (512) 555-0147 (0:38):
                                                     "Hi, this is Maria…"  Reply: https://…/portal?c=…"

Customer texts ──► Twilio number ──► SMS alert to staff phones ──► staff open link ──► reply in portal
                                                                                         │
Customer ◄──────────────────────── text from the shop number ◄───────────────────────────┘
```

All history (texts, calls, recordings, transcripts) is read straight from
Twilio, so there's no database to run or back up.

## What's included

| Piece | Where |
|---|---|
| Incoming call → greeting → voicemail with transcription | `app/api/twilio/voice` |
| Text alert to staff with the transcript | `app/api/twilio/transcription` |
| Text alert for hang-ups with no voicemail (optional) | `app/api/twilio/call-status` |
| Text alert for incoming customer texts (incl. photos) | `app/api/twilio/sms` |
| Staff portal: inbox, playback, transcripts, reply, new text, quick replies | `/portal` |

Staff who reply to an alert by text get a link to the portal back, so
customers never see a staff member's personal number.

## Setup

The whole setup takes about an hour of hands-on time. Most of the wait is
Twilio approving the texting registration (step 3), so start that early.

| | Where | What |
|---|---|---|
| Phone number | Twilio | New local number customers call and text |
| The app | Netlify (free) | Runs the inbox and talks to Twilio |
| Web address | GreenGeeks cPanel | `inbox.coffeeeverafter.com` points to Netlify |
| Staff link | WordPress page | Link to the inbox next to the other employee links |

### 1. Create a Twilio account and buy a number

1. Sign up at twilio.com and upgrade out of trial (add a payment method).
   Trial accounts can only text verified numbers.
2. Console → **Phone Numbers → Buy a number**. Search your area code and
   pick a number with **Voice** and **SMS** checked.
3. Note the **Account SID** and **Auth Token** from the Console home page.

### 2. Add a texting privacy line to the website

Carriers check this during registration (step 3). Add it to any public page
on coffeeeverafter.com, such as the WordPress page or the footer of one of
the HTML pages:

> **Text messages:** If you call or text us at (XXX) XXX-XXXX, we may reply
> by text to answer your question. We only text customers who contact us
> first, we never send marketing texts, and we don't share your number.
> Message and data rates may apply. Reply STOP to opt out or HELP for help.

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

### 4. Put the app on Netlify

1. Sign up at netlify.com (the free plan allows business use) and choose
   **Add new site → Import an existing project → GitHub**, then pick this
   repository and branch. Netlify detects Next.js automatically.
2. Site configuration → **Environment variables**: add the "Shop inbox"
   values from `.env.example`. Set `PUBLIC_BASE_URL` to
   `https://inbox.coffeeeverafter.com`. To make `SESSION_SECRET`, use any
   long random string (for example, mash 40+ random letters and numbers).
3. Deploy. Netlify gives the site an address like
   `something.netlify.app`; check that `/portal` loads there.

### 5. Point inbox.coffeeeverafter.com at Netlify

1. In Netlify: **Domain management → Add a domain** →
   `inbox.coffeeeverafter.com`. Netlify shows the DNS record it needs.
2. In GreenGeeks: log in → cPanel → **Zone Editor** → coffeeeverafter.com →
   **+ CNAME Record**. Name: `inbox`, Record: your `something.netlify.app`
   address. Save.
3. Back in Netlify, wait for the domain to verify (minutes to a few hours).
   Netlify adds the HTTPS certificate automatically.

This only adds the `inbox.` address; the WordPress site and HTML pages are
untouched. (If the domain's DNS isn't managed at GreenGeeks, add the same
CNAME wherever the domain is registered.)

### 6. Point the Twilio number at the app

Console → Phone Numbers → Active numbers → your number:

| Setting | Value |
|---|---|
| Voice: *A call comes in* | Webhook, `https://inbox.coffeeeverafter.com/api/twilio/voice`, HTTP POST |
| Voice: *Call status changes* | `https://inbox.coffeeeverafter.com/api/twilio/call-status` (missed-call alerts) |
| Messaging: *A message comes in* | Webhook, `https://inbox.coffeeeverafter.com/api/twilio/sms`, HTTP POST |

### 7. Test

1. Call the number from a cell, leave a voicemail. Within a minute or two
   the staff phones get a text with the transcript and a link.
2. Text the number from a cell. Staff get an alert.
3. Open the link, sign in, reply. The reply arrives from the shop number.

### 8. Go live

- Add a link to `https://inbox.coffeeeverafter.com/portal` on the WordPress
  employee page.
- On each staff phone, save the shop number as a contact ("Shop Inbox") and
  add the inbox to the home screen (Share → Add to Home Screen) so it opens
  like an app.
- Update the phone number on **Google Business**, the website, and any
  signs, menus or receipts.
- Keep the Spectrum line for a while and change its voicemail greeting to
  say "We have a new number: …" so regulars find you.

## Running locally

```bash
cp .env.example .env    # fill in the Shop inbox values
npm install
npm run dev
```

To receive real Twilio webhooks locally, expose port 3000 with a tunnel
(e.g. `ngrok http 3000`), set `PUBLIC_BASE_URL` to the tunnel address, and
point the number's webhooks at it.

## Costs (approximate, US)

- Twilio local number: about $1.15/month
- Incoming calls: about $0.0085/min; voicemail transcription: $0.05/min
- Texts: about $0.008 each way, plus small carrier fees
- Texting registration: a small one-time fee plus a few dollars a month
  (Twilio shows exact amounts when you register)
- Netlify: free plan
- GreenGeeks: nothing extra; the `inbox.` address uses your existing domain

## Good to know

- Twilio only transcribes voicemails up to 2 minutes and in English.
- "Read/unread" dots are remembered per device/browser.
- Customers who text STOP are opted out automatically by Twilio; the portal
  shows a clear error if you try to text them.
- Calling customers back still happens from a phone. A later addition could
  be calling out through Twilio so callbacks also show the shop number.
