import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import dns from "node:dns/promises";
import { z } from "zod";
import { getApiAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { isProPlan, normalizeCustomDomain } from "@/lib/plans";

const domainSchema = z.object({
  action: z.enum(["save", "verify", "remove"]),
  domain: z.string().max(255).optional(),
});

async function checkVercelDns(domain: string): Promise<{
  verified: boolean;
  detail: string;
}> {
  try {
    const cnames = await dns.resolveCname(domain).catch(() => [] as string[]);
    if (
      cnames.some((c) => {
        const low = c.toLowerCase().replace(/\.$/, "");
        return low === "cname.vercel-dns.com" || low.endsWith(".vercel-dns.com");
      })
    ) {
      return { verified: true, detail: `CNAME verified (${cnames[0]})` };
    }
    const ipv4 = await dns.resolve4(domain).catch(() => [] as string[]);
    if (ipv4.includes("76.76.21.21")) {
      return { verified: true, detail: "Apex A record verified (76.76.21.21)" };
    }
    return {
      verified: false,
      detail:
        "DNS record not detected yet. Point a CNAME to cname.vercel-dns.com (or apex A record to 76.76.21.21).",
    };
  } catch {
    return {
      verified: false,
      detail: "Could not resolve DNS for this domain yet. Allow up to 15 minutes after updating records.",
    };
  }
}

export async function POST(request: Request) {
  const auth = await getApiAuth();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = domainSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid domain request." }, { status: 400 });
  }

  if (!isProPlan(auth.profile)) {
    return NextResponse.json(
      {
        error: "Custom domains are part of Folio Pro.",
        upgradeRequired: true,
      },
      { status: 403 }
    );
  }

  const db = getDb();
  const profileId = auth.profile.id;

  if (parsed.data.action === "remove") {
    try {
      await db
        .updateTable("profiles")
        .set({ custom_domain: null, custom_domain_verified: false })
        .where("id", "=", profileId)
        .execute();
    } catch {
      return NextResponse.json(
        { error: "Run migration 0007_plans_and_domains.sql before managing custom domains." },
        { status: 500 }
      );
    }
    revalidatePath("/dashboard/settings");
    return NextResponse.json({ ok: true, domain: null, verified: false });
  }

  const normalized = normalizeCustomDomain(parsed.data.domain ?? "");
  if (normalized.error || !normalized.domain) {
    return NextResponse.json(
      { error: normalized.error ?? "Enter a valid custom domain." },
      { status: 400 }
    );
  }

  const domain = normalized.domain;

  if (parsed.data.action === "verify") {
    const dnsResult = await checkVercelDns(domain);
    try {
      await db
        .updateTable("profiles")
        .set({
          custom_domain: domain,
          custom_domain_verified: dnsResult.verified,
        })
        .where("id", "=", profileId)
        .execute();
    } catch {
      return NextResponse.json(
        { error: "Run migration 0007_plans_and_domains.sql first." },
        { status: 500 }
      );
    }
    revalidatePath("/dashboard/settings");
    return NextResponse.json({
      ok: true,
      domain,
      verified: dnsResult.verified,
      detail: dnsResult.detail,
    });
  }

  // Save custom domain (checking uniqueness)
  try {
    const taken = await db
      .selectFrom("profiles")
      .select("id")
      .where("custom_domain", "=", domain)
      .where("id", "!=", profileId)
      .executeTakeFirst();

    if (taken) {
      return NextResponse.json(
        { error: "That domain is already connected to another Folio." },
        { status: 409 }
      );
    }

    await db
      .updateTable("profiles")
      .set({ custom_domain: domain, custom_domain_verified: false })
      .where("id", "=", profileId)
      .execute();
  } catch {
    return NextResponse.json(
      { error: "Run migration 0007_plans_and_domains.sql first." },
      { status: 500 }
    );
  }

  revalidatePath("/dashboard/settings");
  return NextResponse.json({ ok: true, domain, verified: false });
}
