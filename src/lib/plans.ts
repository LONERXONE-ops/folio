export type PlanTier = "free" | "pro";

export interface PlanEntitlements {
  id: PlanTier;
  name: string;
  priceMonthlyUsd: number;
  tagline: string;
  customDomain: boolean;
  canHideBadge: boolean;
  analyticsRetentionDays: number;
  maxUploadMb: number;
  ndaRooms: boolean;
  highlights: readonly string[];
}

export const PLANS: Record<PlanTier, PlanEntitlements> = {
  free: {
    id: "free",
    name: "Free",
    priceMonthlyUsd: 0,
    tagline: "Everything you need to ship a sharp freelance portfolio.",
    customDomain: false,
    canHideBadge: false,
    analyticsRetentionDays: 30,
    maxUploadMb: 50,
    ndaRooms: true,
    highlights: [
      "Studio Block portfolio on your /username link",
      "Unlimited projects + all 10 media viewers (video, audio, PDF, 3D, code)",
      "Email-first buyer contact form + inbox quick replies",
      "21-tool personal MCP server for Claude & Cursor",
      "30-day real-viewer analytics (bots & self-views filtered)",
      "GitHub & resume quick importer",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceMonthlyUsd: 10,
    tagline: "For established freelancers who want their own domain and brand.",
    customDomain: true,
    canHideBadge: true,
    analyticsRetentionDays: 365,
    maxUploadMb: 200,
    ndaRooms: true,
    highlights: [
      "Everything in Free",
      "Connect your own custom domain (e.g. yourname.com) with free SSL",
      'Remove the "Made with Folio" footer badge',
      "365-day real-viewer traffic history & weekly email digest",
      "Higher upload allowance (up to 200 MB for HD video & 3D assets)",
      "Priority email support & early access to new Studio Block controls",
    ],
  },
};

export function resolvePlanTier(raw: unknown): PlanTier {
  return raw === "pro" ? "pro" : "free";
}

export function getPlanEntitlements(raw: unknown): PlanEntitlements {
  return PLANS[resolvePlanTier(raw)];
}

export function isProPlan(profile: { plan?: unknown } | null | undefined): boolean {
  return resolvePlanTier(profile?.plan) === "pro";
}

const DOMAIN_RE =
  /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;

/**
 * Validates and normalizes a freelancer custom domain (e.g. "maya.design").
 * Rejects protocols, paths, ports, IP addresses, localhost, and reserved hosts.
 */
export function normalizeCustomDomain(
  raw: string
): { domain?: string; error?: string } {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/\.$/, "");

  if (!cleaned) return { domain: "" };
  if (cleaned.includes(":") || cleaned.includes("@") || cleaned.includes(" ")) {
    return { error: "Enter a bare domain like maya.design (no paths or ports)." };
  }
  if (
    cleaned === "localhost" ||
    cleaned.endsWith(".local") ||
    cleaned.endsWith(".vercel.app") ||
    /^\d{1,3}(?:\.\d{1,3}){3}$/.test(cleaned)
  ) {
    return { error: "Please enter a real custom domain you own (e.g. yourname.com)." };
  }
  if (!DOMAIN_RE.test(cleaned)) {
    return { error: "Enter a valid domain name such as studio.example.com." };
  }
  return { domain: cleaned };
}
