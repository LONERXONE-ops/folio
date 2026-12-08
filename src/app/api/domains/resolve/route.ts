import { NextResponse } from "next/server";
import { getOptionalDb } from "@/lib/db";
import { normalizeCustomDomain } from "@/lib/plans";

/**
 * Lightweight host -> username lookup for custom domain middleware rewrites.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawHost = searchParams.get("host") ?? "";
  const normalized = normalizeCustomDomain(rawHost);
  if (normalized.error || !normalized.domain) {
    return NextResponse.json({ username: null }, { status: 400 });
  }

  const db = getOptionalDb();
  if (!db) {
    return NextResponse.json({ username: null });
  }

  try {
    const row = await db
      .selectFrom("profiles")
      .select(["username", "plan", "custom_domain_verified"])
      .where("custom_domain", "=", normalized.domain)
      .where("onboarding_completed", "=", true)
      .executeTakeFirst();

    if (!row || !row.username || row.plan !== "pro" || !row.custom_domain_verified) {
      return NextResponse.json({ username: null });
    }

    return NextResponse.json(
      { username: row.username },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch {
    return NextResponse.json({ username: null });
  }
}
