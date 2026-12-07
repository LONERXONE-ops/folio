import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PREFIXES = ["/dashboard", "/onboarding"];

/**
 * Lightweight Edge middleware protecting /dashboard/* and /onboarding
 * via Better Auth session cookie presence. Full DB session validation
 * runs inside Server Components and API route guards via getSession().
 */
export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Strictly block dev-only routes in production with a hard HTTP 404
  if (
    process.env.NODE_ENV === "production" &&
    (pathname === "/dev" || pathname.startsWith("/dev/"))
  ) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const hasSessionCookie = Boolean(
    request.cookies.get("better-auth.session_token")?.value ||
      request.cookies.get("__Secure-better-auth.session_token")?.value
  );

  if (!hasSessionCookie) {
    // Allow graceful setup banner when DATABASE_URL is not configured locally
    const dbConfigured =
      Boolean(process.env.DATABASE_URL?.trim()) &&
      !process.env.DATABASE_URL?.includes("ep-example-pooler");
    if (!dbConfigured) {
      return NextResponse.next();
    }

    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/onboarding/:path*", "/dev/:path*"],
};
