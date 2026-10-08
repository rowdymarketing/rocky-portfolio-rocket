import { twilioClient } from "@/app/twilio";

export const runtime = "nodejs";

// Deletes a voicemail from Twilio once it's been handled.
export async function DELETE(_request: Request, { params: { recordingSid } }) {
  if (!/^RE[0-9a-f]{32}$/.test(recordingSid)) {
    return new Response("Bad recording id", { status: 400 });
  }
  await twilioClient().recordings(recordingSid).remove();
  return new Response(null, { status: 204 });
}
