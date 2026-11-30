// Optional: set as the phone number's "Call status changes" URL.
// Texts staff about callers who hung up without leaving a voicemail.
import { config, portalLink } from "@/app/lib/config";
import {
  forbidden,
  notifyStaff,
  prettyPhone,
  readTwilioWebhook,
  twilioClient,
} from "@/app/lib/twilio";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const params = await readTwilioWebhook(req);
  if (!params) return forbidden();
  if (!config.notifyMissedCalls || params.CallStatus !== "completed") {
    return new Response(null, { status: 204 });
  }

  const callSid = params.CallSid;
  // A recording that was cut off by a hang-up can take a moment to appear.
  await new Promise((r) => setTimeout(r, 4000));

  const client = twilioClient();
  const [recordings, answeredLegs] = await Promise.all([
    client.recordings.list({ callSid, limit: 1 }),
    client.calls.list({ parentCallSid: callSid, status: "completed", limit: 1 }),
  ]);

  // Voicemails get their own alert; answered calls need no alert.
  if (recordings.length === 0 && answeredLegs.length === 0) {
    const from = params.From || "";
    await notifyStaff(
      `📵 Missed call from ${prettyPhone(from)} — no voicemail left.\n\nText them: ${portalLink(from)}`
    );
  }
  return new Response(null, { status: 204 });
}
