import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "./app/lib/session";

// Everything under /portal and /api/portal requires the staff login,
// except the login page and login endpoint themselves.
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/portal/login" || pathname === "/api/portal/login") {
    return NextResponse.next();
  }

  const ok = await verifySessionToken(
    process.env.SESSION_SECRET || "",
    req.cookies.get(SESSION_COOKIE)?.value
  );
  if (ok) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const login = new URL("/portal/login", req.url);
  login.searchParams.set("next", pathname + req.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/portal/:path*", "/api/portal/:path*"],
};
