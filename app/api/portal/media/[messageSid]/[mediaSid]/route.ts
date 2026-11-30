// Streams a photo a customer texted in (MMS) through the app.
import { config } from "@/app/lib/config";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { messageSid: string; mediaSid: string } }
) {
  const { messageSid, mediaSid } = params;
  if (!/^MM[0-9a-f]{32}$/.test(messageSid) || !/^ME[0-9a-f]{32}$/.test(mediaSid)) {
    return new Response("Bad id", { status: 400 });
  }
  const url = `https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}/Messages/${messageSid}/Media/${mediaSid}`;
  const upstream = await fetch(url, {
    headers: {
      Authorization: "Basic " + Buffer.from(`${config.accountSid}:${config.authToken}`).toString("base64"),
    },
  });
  if (!upstream.ok) return new Response("Not found", { status: 404 });
  return new Response(upstream.body, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") || "application/octet-stream",
      "Cache-Control": "private, max-age=86400",
    },
  });
}
