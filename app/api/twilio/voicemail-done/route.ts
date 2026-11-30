// Twilio calls this when the caller finishes recording a voicemail.
// The staff alert itself is sent from /api/twilio/transcription once the
// transcript is ready, so staff get a single text with everything in it.
import { config } from "@/app/lib/config";
import {
  VoiceResponse,
  forbidden,
  readTwilioWebhook,
  twilioClient,
  twiml,
} from "@/app/lib/twilio";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const params = await readTwilioWebhook(req);
  if (!params) return forbidden();

  const from = params.From;
  if (config.autoReplyAfterVoicemail && from && from.startsWith("+")) {
    // Fails harmlessly for landlines; Twilio rejects non-mobile numbers.
    await twilioClient()
      .messages.create({
        to: from,
        from: config.shopNumber,
        body: config.autoReplyAfterVoicemail,
      })
      .catch((err) => console.warn(`Auto-reply to ${from} failed:`, err?.message));
  }

  const response = new VoiceResponse();
  response.say({ voice: "Polly.Joanna" }, "Thanks, we got your message. Goodbye!");
  response.hangup();
  return twiml(response);
}
