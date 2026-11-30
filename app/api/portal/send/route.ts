import { NextResponse } from "next/server";
import { config } from "@/app/lib/config";
import { toE164, twilioClient } from "@/app/lib/twilio";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { to, body } = await req.json().catch(() => ({}));
  const number = toE164(String(to || ""));
  const text = String(body || "").trim();
  if (!number) return NextResponse.json({ error: "That phone number doesn't look right." }, { status: 400 });
  if (!text) return NextResponse.json({ error: "Message is empty." }, { status: 400 });
  if (text.length > 1600) return NextResponse.json({ error: "Message is too long (1600 characters max)." }, { status: 400 });

  try {
    const m = await twilioClient().messages.create({
      to: number,
      from: config.shopNumber,
      body: text,
    });
    return NextResponse.json({
      item: {
        id: m.sid,
        kind: "sms",
        direction: "out",
        customer: number,
        body: m.body,
        at: (m.dateCreated || new Date()).toISOString(),
        status: m.status,
      },
    });
  } catch (err: any) {
    // Common: 21610 (customer texted STOP), 21614 (not a mobile number).
    const friendly: Record<number, string> = {
      21610: "This customer has opted out of texts (they replied STOP).",
      21614: "That number can't receive texts (probably a landline). Try calling them.",
      21211: "That phone number isn't valid.",
    };
    return NextResponse.json(
      { error: friendly[err?.code] || err?.message || "Sending failed" },
      { status: 400 }
    );
  }
}
