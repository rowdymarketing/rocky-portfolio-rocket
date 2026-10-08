import { shop } from "@/app/coffee-shop-config";
import { VoiceResponse, forbidden, readTwilioWebhook, twiml } from "@/app/twilio";

export const runtime = "nodejs";

// Twilio calls this when someone dials the shop number.
export async function POST(request: Request) {
  if (!(await readTwilioWebhook(request))) return forbidden();

  const response = new VoiceResponse();
  const gather = response.gather({
    numDigits: 1,
    action: "/api/twilio/voice/menu",
    timeout: 6,
  });
  gather.say(
    `Thanks for calling ${shop.name}! ` +
      "For our hours, press 1. " +
      "If you're calling about jobs, press 2. " +
      "For help with your loyalty account or anything else, press 3 to leave a message."
  );
  // No key pressed: go straight to voicemail.
  response.redirect("/api/twilio/voice/menu?Digits=3");
  return twiml(response);
}
