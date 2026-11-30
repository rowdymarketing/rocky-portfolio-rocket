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

### 1. Get the number

**Option A — keep your current Spectrum number (recommended).** Port it to
Twilio (Console → Phone Numbers → Port & Host). Customers and Google already
know it, so nothing needs to change on Google Business. You'll need a recent
Spectrum bill and your account PIN; porting usually takes 1–3 weeks. Don't
cancel Spectrum until the port finishes.

**Option B — new number.** Buy a local number in the Twilio Console
(Phone Numbers → Buy a number, with Voice + SMS), then update Google Business,
your website, and signage.

### 2. Register for business texting (required in the US)

Carriers block texts from unregistered business numbers. In the Twilio
Console go to **Messaging → Regulatory Compliance → A2P 10DLC** and register
your brand and a campaign ("Customer care" fits). A small shop can usually use
the low-volume / sole-proprietor option. Approval takes a few days to a few
weeks; calls and voicemail work in the meantime, texts may not.

### 3. Deploy this app

Deploy to Vercel (or any Node host) and set the environment variables listed
in `.env.example` under "Shop inbox". `PUBLIC_BASE_URL` must match the
deployed address exactly (e.g. `https://inbox.yourshop.com`).

### 4. Point the Twilio number at the app

Console → Phone Numbers → Active numbers → your number:

| Setting | Value |
|---|---|
| Voice: *A call comes in* | Webhook, `https://YOUR-APP/api/twilio/voice`, HTTP POST |
| Voice: *Call status changes* | `https://YOUR-APP/api/twilio/call-status` (optional, missed-call alerts) |
| Messaging: *A message comes in* | Webhook, `https://YOUR-APP/api/twilio/sms`, HTTP POST |

### 5. Test

1. Call the number from a cell, leave a voicemail. Within a minute or two
   the staff phones get a text with the transcript and a link.
2. Text the number from a cell. Staff get an alert.
3. Open the link, sign in, reply. The reply arrives from the shop number.

Tip: on each staff phone, save the shop number as a contact ("Shop Inbox"),
and add `/portal` to the home screen (Share → Add to Home Screen) so it
opens like an app.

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

Twilio local number about $1.15/month; incoming calls about $0.0085/min;
transcription $0.05/min; texts about $0.008 each way plus carrier fees;
A2P registration is a small one-time fee plus a few dollars a month.
Vercel's free tier is plenty for a single shop.

## Good to know

- Twilio only transcribes voicemails up to 2 minutes and in English.
- "Read/unread" dots are remembered per device/browser.
- Customers who text STOP are opted out automatically by Twilio; the portal
  shows a clear error if you try to text them.
- Calling customers back still happens from a phone. A later addition could
  be calling out through Twilio so callbacks also show the shop number.
