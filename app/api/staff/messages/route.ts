import { normalizePhone, shopPhoneNumber, twilioClient } from "@/app/twilio";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Recent texts to and from the shop number, newest first.
export async function GET() {
  const client = twilioClient();
  const [inbound, outbound] = await Promise.all([
    client.messages.list({ to: shopPhoneNumber, limit: 50 }),
    client.messages.list({ from: shopPhoneNumber, limit: 50 }),
  ]);

  const messages = [...inbound, ...outbound]
    .map((m) => ({
      sid: m.sid,
      direction: m.from === shopPhoneNumber ? "outbound" : "inbound",
      customer: m.from === shopPhoneNumber ? m.to : m.from,
      body: m.body,
      status: m.status,
      sentAt: m.dateCreated,
    }))
    .sort((a, b) => +new Date(b.sentAt) - +new Date(a.sentAt));

  return Response.json({ messages });
}

// Sends a text to a customer from the shop number.
export async function POST(request: Request) {
  const { to, body } = await request.json();
  const phone = normalizePhone(String(to || ""));
  if (!phone) return Response.json({ error: "Enter a valid phone number." }, { status: 400 });
  if (!body?.trim()) return Response.json({ error: "Message can't be empty." }, { status: 400 });

  try {
    const message = await twilioClient().messages.create({
      from: shopPhoneNumber,
      to: phone,
      body: body.trim(),
    });
    return Response.json({ sid: message.sid, status: message.status });
  } catch (error) {
    // e.g. the customer replied STOP, or the number can't receive texts.
    return Response.json({ error: error.message }, { status: 502 });
  }
}
