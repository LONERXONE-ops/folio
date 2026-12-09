import { NextResponse } from "next/server";
import { sql } from "kysely";
import { getOptionalDb } from "@/lib/db";
import { sendWeeklyDigestEmail } from "@/lib/email";
import { timingSafeEqualStrings } from "@/lib/security";

/**
 * Weekly Portfolio Analytics Digest Cron Endpoint.
 * Triggered weekly via Vercel Cron / Schedules with `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqualStrings(authHeader, `Bearer ${secret}`)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getOptionalDb();
  if (!db) {
    return NextResponse.json({ ok: true, skipped: "db_unconfigured", sent: 0 });
  }

  const sevenDaysAgo = new Date(Date.now() - 7 * 86400_000);

  const profiles = await db
    .selectFrom("profiles")
    .innerJoin("user", "user.id", "profiles.user_id")
    .select([
      "profiles.id",
      "profiles.username",
      "profiles.display_name",
      "profiles.contact_email",
      "user.email as account_email",
    ])
    .where("profiles.onboarding_completed", "=", true)
    .where("profiles.username", "is not", null)
    .execute();

  let sent = 0;
  for (const prof of profiles) {
    const [viewRow, msgRow] = await Promise.all([
      db
        .selectFrom("page_views")
        .select([
          sql<number>`count(*)::int`.as("views"),
          sql<number>`count(distinct visitor_hash)::int`.as("uniques"),
        ])
        .where("profile_id", "=", prof.id)
        .where("created_at", ">=", sevenDaysAgo)
        .executeTakeFirst(),
      db
        .selectFrom("messages")
        .select(sql<number>`count(*)::int`.as("cnt"))
        .where("profile_id", "=", prof.id)
        .where("created_at", ">=", sevenDaysAgo)
        .executeTakeFirst(),
    ]);

    const views7d = viewRow?.views ?? 0;
    const unique7d = viewRow?.uniques ?? 0;
    const inquiries7d = msgRow?.cnt ?? 0;

    if (views7d === 0 && inquiries7d === 0) continue;

    const toEmail = prof.contact_email?.trim() || prof.account_email;
    if (!toEmail) continue;

    await sendWeeklyDigestEmail({
      toEmail,
      freelancerName: prof.display_name || "there",
      username: prof.username ?? "",
      views7d,
      unique7d,
      inquiries7d,
    });
    sent++;
  }

  return NextResponse.json({ ok: true, evaluated: profiles.length, sent });
}
