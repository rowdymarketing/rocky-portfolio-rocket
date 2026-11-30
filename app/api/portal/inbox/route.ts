import { NextResponse } from "next/server";
import { config } from "@/app/lib/config";
import { loadInbox } from "@/app/lib/inbox";
import { toE164 } from "@/app/lib/twilio";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("customer");
  const customer = raw ? toE164(raw) : undefined;
  try {
    const items = await loadInbox(customer || undefined);
    return NextResponse.json({
      items,
      shopName: config.shopName,
      shopNumber: config.shopNumber,
      quickReplies: config.quickReplies,
    });
  } catch (err: any) {
    console.error("Inbox load failed:", err);
    return NextResponse.json(
      { error: err?.message || "Could not load messages from Twilio" },
      { status: 500 }
    );
  }
}
