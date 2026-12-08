import { after, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth-guard";
import { getOptionalDb } from "@/lib/db";
import { recordPageView } from "@/lib/services/portfolio";
import { classifyViewerRequest } from "@/lib/analytics-filter";
import { buildVisitorHash, checkRateLimit } from "@/lib/security";
import { extractHostname } from "@/lib/utils";

const viewSchema = z.object({
  username: z.string().trim().min(2).max(40),
  project_id: z.string().uuid().nullable().optional(),
  referrer: z.string().max(500).optional(),
  engaged_ms: z.number().int().min(0).max(3_600_000).optional(),
});

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = viewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const ua = request.headers.get("user-agent") ?? "";
  const classification = classifyViewerRequest({
    userAgent: ua,
    secPurpose: request.headers.get("sec-purpose"),
    purpose: request.headers.get("purpose"),
    nextPrefetch:
      request.headers.get("next-router-prefetch") ||
      request.headers.get("x-middleware-prefetch"),
    origin: request.headers.get("origin"),
    host: request.headers.get("host"),
    engagedMs: parsed.data.engaged_ms,
  });

  if (!classification.isViewer) {
    return NextResponse.json({
      ok: true,
      counted: false,
      reason: classification.reason,
    });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "0.0.0.0";

  const visitorHash = buildVisitorHash(ip, ua);
  // Fast in-memory dedupe (1 hit per 5 minutes per visitor + route)
  const rate = checkRateLimit(
    `view:${visitorHash}:${parsed.data.username.toLowerCase()}:${parsed.data.project_id ?? "home"}`,
    1,
    5 * 60_000
  );
  if (!rate.allowed) {
    return NextResponse.json({ ok: true, counted: false, reason: "deduped" });
  }

  const db = getOptionalDb();
  if (!db) {
    return NextResponse.json({ ok: true, counted: false, local: true });
  }

  // Check if the request comes from the signed-in owner so self-views are excluded
  const session = await getSession();
  const viewerUserId = session?.user.id ?? null;

  const country =
    request.headers.get("x-vercel-ip-country") ||
    request.headers.get("cf-ipcountry") ||
    "Unknown";

  const cleanReferrer = parsed.data.referrer
    ? extractHostname(parsed.data.referrer)
    : "Direct";

  // Non-blocking write via Next.js after() so analytics never adds latency to the beacon response
  after(async () => {
    try {
      await recordPageView(db, {
        username: parsed.data.username,
        project_id: parsed.data.project_id ?? null,
        visitor_hash: visitorHash,
        referrer: cleanReferrer,
        country,
        viewer_user_id: viewerUserId,
      });
    } catch {
      // Non-fatal analytics failure
    }
  });

  return NextResponse.json({ ok: true, counted: true });
}
