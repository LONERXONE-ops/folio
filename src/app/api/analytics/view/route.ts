import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { buildVisitorHash, checkRateLimit } from "@/lib/security";
import { extractHostname } from "@/lib/utils";

const viewSchema = z.object({
  username: z.string().trim().min(2).max(40),
  project_id: z.string().uuid().nullable().optional(),
  referrer: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = viewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const ua = request.headers.get("user-agent") ?? "";
  // Skip obvious bots/crawlers
  if (/bot|crawl|spider|slurp|facebookexternalhit|whatsapp/i.test(ua)) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "0.0.0.0";

  const visitorHash = buildVisitorHash(ip, ua);
  const rate = checkRateLimit(
    `view:${visitorHash}:${parsed.data.username}:${parsed.data.project_id ?? "home"}`,
    3,
    60_000
  );
  if (!rate.allowed) {
    return NextResponse.json({ ok: true, deduped: true });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ ok: true, local: true });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", parsed.data.username.toLowerCase())
    .eq("onboarding_completed", true)
    .single();

  if (!profile) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }

  const country =
    request.headers.get("x-vercel-ip-country") ||
    request.headers.get("cf-ipcountry") ||
    "Unknown";

  const cleanReferrer = parsed.data.referrer
    ? extractHostname(parsed.data.referrer)
    : "Direct";

  await supabase.from("page_views").insert({
    profile_id: profile.id,
    project_id: parsed.data.project_id ?? null,
    visitor_hash: visitorHash,
    referrer: cleanReferrer,
    country,
  });

  return NextResponse.json({ ok: true });
}
