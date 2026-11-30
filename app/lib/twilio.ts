import twilio from "twilio";
import { config } from "./config";

let client: ReturnType<typeof twilio> | null = null;

export function twilioClient() {
  if (!config.accountSid || !config.authToken) {
    throw new Error("TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN must be set");
  }
  if (!client) client = twilio(config.accountSid, config.authToken);
  return client;
}

export const VoiceResponse = twilio.twiml.VoiceResponse;
export const MessagingResponse = twilio.twiml.MessagingResponse;

export function twiml(body: { toString(): string } | string) {
  return new Response(body.toString(), {
    headers: { "Content-Type": "text/xml" },
  });
}

/**
 * Reads a Twilio webhook's form body and checks its X-Twilio-Signature so
 * nobody else can post fake voicemails/texts to these endpoints.
 * Returns the params, or null if the request isn't really from Twilio.
 */
export async function readTwilioWebhook(
  req: Request
): Promise<Record<string, string> | null> {
  const form = await req.formData();
  const params: Record<string, string> = {};
  form.forEach((value, key) => {
    params[key] = String(value);
  });

  if (config.skipSignatureCheck) return params;

  const signature = req.headers.get("x-twilio-signature") || "";
  const incoming = new URL(req.url);
  // Behind a proxy/host like Vercel, req.url may not match the public URL
  // Twilio signed, so rebuild it from PUBLIC_BASE_URL when available.
  const url = config.publicBaseUrl
    ? `${config.publicBaseUrl}${incoming.pathname}${incoming.search}`
    : req.url;

  const ok = twilio.validateRequest(config.authToken, signature, url, params);
  if (!ok) {
    console.warn(`Rejected webhook with bad Twilio signature: ${url}`);
    return null;
  }
  return params;
}

export function forbidden() {
  return new Response("Forbidden", { status: 403 });
}

/** Normalize user-typed phone numbers to E.164 (assumes US if no country code). */
export function toE164(input: string): string | null {
  const trimmed = (input || "").trim();
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+") && digits.length >= 8 && digits.length <= 15) {
    return `+${digits}`;
  }
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return null;
}

export function prettyPhone(e164: string): string {
  const m = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(e164 || "");
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : e164 || "Unknown caller";
}

export function isStaff(phone: string) {
  return config.staffNumbers.includes(phone);
}

/** Text every staff phone. Failures are logged, never thrown, so a bad staff
 * number can't break the caller's experience. */
export async function notifyStaff(body: string) {
  if (!config.staffNumbers.length) {
    console.warn("STAFF_NOTIFY_NUMBERS is empty; skipping notification");
    return;
  }
  const client = twilioClient();
  await Promise.all(
    config.staffNumbers.map((to) =>
      client.messages
        .create({ to, from: config.shopNumber, body: body.slice(0, 1500) })
        .catch((err) => console.error(`Notify ${to} failed:`, err?.message))
    )
  );
}

export function formatDuration(seconds: number | string | undefined) {
  const s = Number(seconds || 0);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
