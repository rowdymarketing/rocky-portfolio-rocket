import twilio from "twilio";

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
export const shopPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

export const twilioClient = () => {
  if (!accountSid || !authToken) {
    throw new Error("TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN must be set");
  }
  return twilio(accountSid, authToken);
};

export const { VoiceResponse, MessagingResponse } = twilio.twiml;

// Parses a Twilio webhook and checks its X-Twilio-Signature so nobody else can
// hit these endpoints. Returns the form params, or null if the request is not
// from Twilio.
export async function readTwilioWebhook(request: Request) {
  const form = await request.formData();
  const params: Record<string, string> = {};
  form.forEach((value, key) => {
    params[key] = String(value);
  });

  const signature = request.headers.get("x-twilio-signature");
  if (!signature || !authToken) return null;

  // Twilio signs the public URL it called, which can differ from request.url
  // behind a proxy or tunnel, so rebuild it from PUBLIC_BASE_URL.
  const { pathname, search } = new URL(request.url);
  const base =
    process.env.PUBLIC_BASE_URL ||
    `${request.headers.get("x-forwarded-proto") || "https"}://${request.headers.get("x-forwarded-host") || request.headers.get("host")}`;
  const url = `${base.replace(/\/$/, "")}${pathname}${search}`;

  return twilio.validateRequest(authToken, signature, url, params) ? params : null;
}

export const twiml = (response: { toString(): string }) =>
  new Response(response.toString(), {
    headers: { "Content-Type": "text/xml" },
  });

export const forbidden = () => new Response("Forbidden", { status: 403 });

// Accepts "(555) 123-4567", "555-123-4567", "+15551234567", etc.
// Bare 10-digit numbers are assumed to be US/Canada.
export function normalizePhone(input: string) {
  const digits = input.replace(/[^\d+]/g, "");
  if (/^\+\d{8,15}$/.test(digits)) return digits;
  if (/^\d{10}$/.test(digits)) return `+1${digits}`;
  if (/^1\d{10}$/.test(digits)) return `+${digits}`;
  return null;
}
