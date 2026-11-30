// Incoming call webhook. Set this as the phone number's
// "A call comes in" URL (HTTP POST): https://YOUR-APP/api/twilio/voice
import { config } from "@/app/lib/config";
import { VoiceResponse, forbidden, readTwilioWebhook, twiml } from "@/app/lib/twilio";

export const dynamic = "force-dynamic";

function voicemail(response: InstanceType<typeof VoiceResponse>) {
  if (config.greetingAudioUrl) {
    response.play(config.greetingAudioUrl);
  } else {
    response.say({ voice: "Polly.Joanna" }, config.greetingText);
  }
  response.record({
    action: "/api/twilio/voicemail-done",
    method: "POST",
    maxLength: config.maxRecordingSeconds,
    playBeep: true,
    finishOnKey: "#",
    timeout: 5,
    trim: "trim-silence",
    transcribe: true,
    transcribeCallback: "/api/twilio/transcription",
  });
  // Reached only if the caller stayed silent and nothing was recorded.
  response.say({ voice: "Polly.Joanna" }, "We didn't catch a message. Goodbye!");
  response.hangup();
}

export async function POST(req: Request) {
  const params = await readTwilioWebhook(req);
  if (!params) return forbidden();

  const step = new URL(req.url).searchParams.get("step");
  const response = new VoiceResponse();

  if (step === "after-dial") {
    // We tried ringing staff phones first. If someone answered, we're done.
    if (params.DialCallStatus === "completed") {
      response.hangup();
    } else {
      voicemail(response);
    }
    return twiml(response);
  }

  if (config.forwardNumbers.length) {
    const dial = response.dial({
      timeout: config.ringSeconds,
      action: "/api/twilio/voice?step=after-dial",
      method: "POST",
      callerId: params.From || undefined,
    });
    config.forwardNumbers.forEach((n) => dial.number(n));
  } else {
    voicemail(response);
  }
  return twiml(response);
}
