import { VoiceResponse, forbidden, readTwilioWebhook, twiml } from "@/app/twilio";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!(await readTwilioWebhook(request))) return forbidden();

  const response = new VoiceResponse();
  response.say("Thanks! We got your message and will get back to you soon. Goodbye!");
  response.hangup();
  return twiml(response);
}
