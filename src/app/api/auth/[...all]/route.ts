import { NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";
import { checkRateLimit } from "@/lib/security";

function getClientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function GET(request: Request) {
  const auth = getAuth();
  if (!auth) {
    return NextResponse.json(
      { error: "Database is not configured. Add DATABASE_URL to .env.local." },
      { status: 503 }
    );
  }
  const handler = toNextJsHandler(auth);
  return handler.GET(request);
}

export async function POST(request: Request) {
  const auth = getAuth();
  if (!auth) {
    return NextResponse.json(
      { error: "Database is not configured. Add DATABASE_URL to .env.local." },
      { status: 503 }
    );
  }

  const { pathname } = new URL(request.url);
  const ip = getClientIp(request);

  // Rate limit auth-sensitive POST endpoints
  if (pathname.includes("/sign-up")) {
    const rate = checkRateLimit(`auth:signup:${ip}`, 8, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many signup attempts. Please wait ${rate.retryAfterSeconds}s and try again.`,
        },
        { status: 429 }
      );
    }
  } else if (pathname.includes("/sign-in")) {
    const rate = checkRateLimit(`auth:login:${ip}`, 15, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many login attempts. Please wait ${rate.retryAfterSeconds}s and try again.`,
        },
        { status: 429 }
      );
    }
  } else if (pathname.includes("/change-password")) {
    const rate = checkRateLimit(`auth:pw:${ip}`, 6, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many password change attempts. Please wait ${rate.retryAfterSeconds}s.`,
        },
        { status: 429 }
      );
    }
  } else if (
    pathname.includes("/request-password-reset") ||
    pathname.includes("/reset-password") ||
    pathname.includes("/send-verification-email") ||
    pathname.includes("/change-email")
  ) {
    const rate = checkRateLimit(`auth:recovery:${ip}`, 6, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many requests. Please wait ${rate.retryAfterSeconds}s and try again.`,
        },
        { status: 429 }
      );
    }
  }

  const handler = toNextJsHandler(auth);
  return handler.POST(request);
}
