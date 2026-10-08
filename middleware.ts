import { NextResponse, type NextRequest } from "next/server";

// Password-protects the staff dashboard and its APIs (they expose customer
// phone numbers and voicemails, and can send texts from the shop's number).
export function middleware(request: NextRequest) {
  const password = process.env.STAFF_PASSWORD;
  if (!password) {
    return new NextResponse("Set STAFF_PASSWORD to enable the staff dashboard.", {
      status: 503,
    });
  }

  const header = request.headers.get("authorization") || "";
  const [scheme, encoded] = header.split(" ");
  if (scheme === "Basic" && encoded) {
    const decoded = atob(encoded);
    const supplied = decoded.slice(decoded.indexOf(":") + 1);
    if (supplied === password) return NextResponse.next();
  }

  return new NextResponse("Staff login required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Staff", charset="UTF-8"' },
  });
}

export const config = {
  matcher: ["/staff/:path*", "/api/staff/:path*"],
};
