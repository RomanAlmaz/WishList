import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Soft gate: require Django session cookie presence for /dashboard/**.
 * Hard check happens in dashboard layout via GET /api/auth/me.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/dashboard")) {
    return NextResponse.next();
  }

  const session = request.cookies.get("sessionid");
  if (!session?.value) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
