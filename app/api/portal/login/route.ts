import { NextResponse } from "next/server";
import { config } from "@/app/lib/config";
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  createSessionToken,
  passwordMatches,
} from "@/app/lib/session";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!config.portalPassword || !config.sessionSecret) {
    return NextResponse.json(
      { error: "PORTAL_PASSWORD and SESSION_SECRET must be set on the server." },
      { status: 500 }
    );
  }
  const { password } = await req.json().catch(() => ({ password: "" }));
  if (!(await passwordMatches(String(password || ""), config.portalPassword))) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return NextResponse.json({ error: "Wrong password" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await createSessionToken(config.sessionSecret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return res;
}
