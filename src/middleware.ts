import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PREFIXES = ["/dashboard", "/onboarding"];
const RESERVED_ROOT_PREFIXES = [
  "/_next",
  "/api",
  "/dashboard",
  "/onboarding",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/demo",
  "/terms",
  "/privacy",
  "/dev",
];

function isPrimaryFolioHost(host: string): boolean {
  const clean = host.toLowerCase().replace(/:\d+$/, "");
  if (
    !clean ||
    clean === "localhost" ||
    clean === "127.0.0.1" ||
    clean.endsWith(".vercel.app")
  ) {
    return true;
  }
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (siteUrl) {
    try {
      const siteHost = new URL(siteUrl).hostname.toLowerCase();
      if (clean === siteHost || clean === `www.${siteHost}`) return true;
    } catch {
      // Ignore malformed NEXT_PUBLIC_SITE_URL
    }
  }
  return false;
}

/**
 * Lightweight Edge middleware protecting /dashboard/* and /onboarding
 * via Better Auth session cookie presence, blocking /dev/* in production,
 * and routing verified Pro custom domains to /<username>.
 */
export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Strictly block dev-only routes in production with a hard HTTP 404
  if (
    process.env.NODE_ENV === "production" &&
    (pathname === "/dev" || pathname.startsWith("/dev/"))
  ) {
    return new NextResponse("Not Found", { status: 404 });
  }

  // CSRF Origin verification for cookie-authenticated mutating API calls
  const method = request.method.toUpperCase();
  const isMutating =
    method === "POST" || method === "PATCH" || method === "PUT" || method === "DELETE";
  if (
    isMutating &&
    pathname.startsWith("/api/") &&
    !pathname.startsWith("/api/auth/") &&
    !pathname.startsWith("/api/mcp") &&
    !pathname.startsWith("/api/cron/")
  ) {
    const originHeader = request.headers.get("origin");
    if (originHeader) {
      try {
        const originHost = new URL(originHeader).host.toLowerCase();
        const reqHost = (request.headers.get("host") ?? "").toLowerCase();
        if (reqHost && originHost !== reqHost) {
          return NextResponse.json(
            { error: "Cross-origin request blocked." },
            { status: 403 }
          );
        }
      } catch {
        return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
      }
    }
  }

  // Custom domain host routing for Pro portfolios (e.g. maya.design -> /maya-lin)
  const hostHeader = request.headers.get("host") ?? "";
  const isStaticAsset = /\.[a-z0-9]{2,6}$/i.test(pathname);
  const isReserved = RESERVED_ROOT_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (!isPrimaryFolioHost(hostHeader) && !isStaticAsset && !isReserved) {
    try {
      const resolveUrl = new URL("/api/domains/resolve", request.nextUrl.origin);
      resolveUrl.searchParams.set("host", hostHeader);
      const res = await fetch(resolveUrl.toString(), {
        headers: { accept: "application/json" },
      });
      if (res.ok) {
        const data = (await res.json()) as { username?: string | null };
        if (data.username) {
          const rewriteUrl = request.nextUrl.clone();
          rewriteUrl.pathname =
            pathname === "/"
              ? `/${data.username}`
              : `/${data.username}${pathname}`;
          return NextResponse.rewrite(rewriteUrl);
        }
      }
    } catch {
      // Fall through gracefully on lookup error
    }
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
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
};
