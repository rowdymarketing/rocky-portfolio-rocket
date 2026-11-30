// Twilio posts the voicemail transcript here (usually within a minute or two
// of the call). This is what texts the staff phones about a new voicemail.
import { portalLink } from "@/app/lib/config";
import {
  forbidden,
  formatDuration,
  notifyStaff,
  prettyPhone,
  readTwilioWebhook,
  twilioClient,
} from "@/app/lib/twilio";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const params = await readTwilioWebhook(req);
  if (!params) return forbidden();

  const from = params.From || "";
  let duration = "";
  if (params.RecordingSid) {
    const rec = await twilioClient()
      .recordings(params.RecordingSid)
      .fetch()
      .catch(() => null);
    if (rec) duration = ` (${formatDuration(rec.duration)})`;
  }

  const text =
    params.TranscriptionStatus === "completed" && params.TranscriptionText
      ? `"${params.TranscriptionText.trim().slice(0, 900)}"`
      : "(No transcript available — listen in the portal.)";

  await notifyStaff(
    `📞 New voicemail from ${prettyPhone(from)}${duration}:\n${text}\n\nReply: ${portalLink(from)}`
  );

  return new Response(null, { status: 204 });
}
