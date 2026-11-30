// Streams a voicemail recording through the app so the browser never needs
// Twilio credentials.
import { config } from "@/app/lib/config";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { sid: string } }) {
  if (!/^RE[0-9a-f]{32}$/.test(params.sid)) return new Response("Bad id", { status: 400 });
  const url = `https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}/Recordings/${params.sid}.mp3`;
  const upstream = await fetch(url, {
    headers: {
      Authorization: "Basic " + Buffer.from(`${config.accountSid}:${config.authToken}`).toString("base64"),
    },
  });
  if (!upstream.ok) return new Response("Recording not found", { status: 404 });
  return new Response(upstream.body, {
    headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=86400" },
  });
}
