import { describeHours, openNowSentence, shop } from "@/app/coffee-shop-config";
import { VoiceResponse, forbidden, readTwilioWebhook, twiml } from "@/app/twilio";

export const runtime = "nodejs";

// Handles the key the caller pressed on the main menu.
export async function POST(request: Request) {
  const params = await readTwilioWebhook(request);
  if (!params) return forbidden();

  const digit = params.Digits || new URL(request.url).searchParams.get("Digits");
  const response = new VoiceResponse();

  if (digit === "1") {
    response.say(`${openNowSentence()} Our hours are: ${describeHours()}`);
    offerVoicemail(response);
  } else if (digit === "2") {
    response.say(shop.hiring.open ? shop.hiring.message : shop.hiring.closedMessage);
    offerVoicemail(response);
  } else if (digit === "3") {
    recordVoicemail(response);
  } else {
    response.say("Sorry, I didn't catch that.");
    response.redirect("/api/twilio/voice");
  }

  return twiml(response);
}

function offerVoicemail(response: InstanceType<typeof VoiceResponse>) {
  const gather = response.gather({
    numDigits: 1,
    action: "/api/twilio/voice/menu",
    timeout: 5,
  });
  gather.say("To leave a message, press 3. Otherwise, you can hang up. Thanks for calling!");
  response.hangup();
}

function recordVoicemail(response: InstanceType<typeof VoiceResponse>) {
  response.say(
    "Please leave your name, number, and what you're calling about after the beep. " +
      "Press pound when you're done."
  );
  response.record({
    maxLength: 120,
    finishOnKey: "#",
    playBeep: true,
    transcribe: true, // shows up as text on the staff dashboard
    action: "/api/twilio/voice/voicemail-saved",
  });
  // Only reached if the caller says nothing.
  response.say("We didn't get a message. Goodbye!");
  response.hangup();
}
