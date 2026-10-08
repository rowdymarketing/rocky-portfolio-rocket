export const runtime = "nodejs";

// Streams a voicemail's audio. Twilio requires credentials to download
// recordings, so the browser fetches through here instead of from Twilio.
export async function GET(_request: Request, { params: { recordingSid } }) {
  if (!/^RE[0-9a-f]{32}$/.test(recordingSid)) {
    return new Response("Bad recording id", { status: 400 });
  }
  const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: token } = process.env;
  const upstream = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${sid}/Recordings/${recordingSid}.mp3`,
    { headers: { Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}` } }
  );
  if (!upstream.ok) return new Response("Recording not found", { status: upstream.status });

  return new Response(upstream.body, {
    headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, no-store" },
  });
}
