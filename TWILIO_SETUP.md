# Twilio setup: customer texts & phone line

This adds three things to the app:

| What | Where |
| --- | --- |
| **Phone menu.** Callers hear your hours, whether you're open right now, and hiring info, then can leave a voicemail. | `/api/twilio/voice` |
| **Text auto-replies.** Customers who text HOURS, JOBS, LOYALTY, etc. get an instant answer. Every text also shows up for staff. | `/api/twilio/sms` |
| **Staff dashboard.** Listen to and read voicemails, sorted by topic (Hiring / Hours / Loyalty / Other). Text customers back with one-click templates like "Loyalty reset done". | `/staff` |

Your shop's name, hours, hiring status, and text templates live in
[`app/coffee-shop-config.ts`](app/coffee-shop-config.ts). **Edit that file first.**

## 1. Create a Twilio account and buy a number

1. Sign up at <https://www.twilio.com/try-twilio> and upgrade from trial
   (trial accounts can only text and call verified numbers).
2. **Phone Numbers → Manage → Buy a number.** Pick a local number with
   **Voice** and **SMS** capability (about $1.15/month).
3. From the Console dashboard, copy your **Account SID** and **Auth Token**.

## 2. Register for business texting (required in the US)

US carriers block texts from unregistered business numbers. Before texting
customers, complete **Messaging → Regulatory Compliance → A2P 10DLC**:

- Register as a **Sole Proprietor** (no EIN) or **Standard/Low-Volume
  Standard** brand (with EIN).
- Create a campaign with use case **Customer Care**. For sample messages, use
  the templates from `coffee-shop-config.ts`. For opt-in, describe how
  customers give you their number (for example, "customer texts our number
  first or asks staff to text them about their loyalty account").

Approval usually takes a few days. Calls and voicemail work right away.
Twilio handles STOP/HELP replies for you automatically.

## 3. Set environment variables

Add these wherever the app runs (in Vercel: **Project → Settings →
Environment Variables**; locally: `.env`). See `.env.example`.

| Variable | Value |
| --- | --- |
| `TWILIO_ACCOUNT_SID` | `AC...` from the Console |
| `TWILIO_AUTH_TOKEN` | from the Console |
| `TWILIO_PHONE_NUMBER` | your Twilio number, e.g. `+15551234567` |
| `PUBLIC_BASE_URL` | your deployed URL, e.g. `https://your-app.vercel.app` |
| `STAFF_PASSWORD` | the password staff use to open `/staff` |

Redeploy after adding them.

## 4. Point your Twilio number at the app

In **Phone Numbers → Manage → Active numbers →** (your number):

- **Voice Configuration → A call comes in:** Webhook,
  `https://your-app.vercel.app/api/twilio/voice`, HTTP **POST**
- **Messaging Configuration → A message comes in:** Webhook,
  `https://your-app.vercel.app/api/twilio/sms`, HTTP **POST**

Save. If you already have a shop phone number you want to keep, set your phone
carrier to forward unanswered or after-hours calls to the Twilio number, or
port it into Twilio.

## 5. Try it

- Call the number and press 1, 2, and 3.
- Text "hours" to the number.
- Open `https://your-app.vercel.app/staff`, enter any username and your
  `STAFF_PASSWORD`, and check that the voicemail and text show up. Transcripts
  can take a minute to appear.

## Testing locally

Twilio has to reach your computer, so use a tunnel like
[ngrok](https://ngrok.com): run `npm run dev`, then `ngrok http 3000`. Set
`PUBLIC_BASE_URL` to the `https://....ngrok-free.app` URL ngrok prints, and
temporarily point the number's webhooks there.

## Notes

- **Security.** Webhooks reject any request without a valid Twilio signature.
  If calls fail with "an application error has occurred", check that
  `PUBLIC_BASE_URL` exactly matches the URL in the Twilio webhook settings.
  `/staff` is behind `STAFF_PASSWORD`, so share that password only with staff.
- **Storage.** Voicemails and texts stay in your Twilio account. There is no
  separate database. Use **Delete** on a voicemail after you've handled it.
- **Transcripts.** Transcripts come from Twilio's built-in transcription
  (English, up to 2 minutes, about $0.05/minute). If a transcript fails, the
  audio still plays.
- **Topic tags.** Voicemail topics come from simple keyword matching in
  `app/api/staff/voicemails/route.ts`. Add words there if messages are being
  mis-sorted.
