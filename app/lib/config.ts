// Central place for every setting the phone system reads from the environment.
// See .env.example for what each one means.

function list(value: string | undefined): string[] {
  return (value || "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}

export const config = {
  shopName: process.env.SHOP_NAME || "our coffee shop",

  // Twilio account + the one public number customers call and text.
  accountSid: process.env.TWILIO_ACCOUNT_SID || "",
  authToken: process.env.TWILIO_AUTH_TOKEN || "",
  shopNumber: process.env.TWILIO_PHONE_NUMBER || "",

  // Staff cell phones that get SMS alerts (E.164, comma separated).
  staffNumbers: list(process.env.STAFF_NOTIFY_NUMBERS),

  // Optional: ring these phones first before going to voicemail.
  forwardNumbers: list(process.env.FORWARD_TO_NUMBERS),
  ringSeconds: Number(process.env.RING_SECONDS || 15),

  // Voicemail greeting: either a recorded audio file URL or text read aloud.
  greetingAudioUrl: process.env.VOICEMAIL_GREETING_URL || "",
  greetingText:
    process.env.VOICEMAIL_GREETING_TEXT ||
    `Thanks for calling ${process.env.SHOP_NAME || "us"}. We can't pick up right now. Please leave your name, number, and a short message after the beep, and we'll text you back as soon as we can.`,
  maxRecordingSeconds: Number(process.env.VOICEMAIL_MAX_SECONDS || 120),

  // Optional automatic text to the caller after they leave a voicemail.
  autoReplyAfterVoicemail: process.env.AUTO_REPLY_AFTER_VOICEMAIL || "",
  notifyMissedCalls: process.env.NOTIFY_MISSED_CALLS !== "false",

  // Public URL of this app, e.g. https://inbox.example.com (no trailing slash).
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, ""),
  skipSignatureCheck: process.env.TWILIO_SKIP_SIGNATURE_CHECK === "true",

  // Canned replies shown as one-tap buttons in the portal, separated by "|".
  quickReplies: (
    process.env.QUICK_REPLIES ||
    "Hi! Thanks for reaching out to us. |Your order is ready for pickup! ☕|Sorry we missed your call! How can we help?"
  )
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean),

  portalPassword: process.env.PORTAL_PASSWORD || "",
  sessionSecret: process.env.SESSION_SECRET || "",
};

export function portalLink(phone?: string) {
  const base = config.publicBaseUrl || "";
  return phone ? `${base}/portal?c=${encodeURIComponent(phone)}` : `${base}/portal`;
}
