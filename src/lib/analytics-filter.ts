/**
 * Viewer vs Non-Viewer classification for privacy-first portfolio analytics.
 * Filters out search crawlers, AI scrapers, social link unfurlers, headless browsers,
 * CLI HTTP clients, prefetch/prerender hits, cross-origin spoofs, and sub-second bounces.
 */

const NON_VIEWER_UA_RE =
  /bot\b|crawl|spider|slurp|headless|playwright|puppeteer|selenium|webdriver|lighthouse|pagespeed|gtmetrix|curl\/|wget\/|python-requests|python-urllib|httpx|aiohttp|axios|node-fetch|undici|go-http-client|java\/|okhttp|facebookexternalhit|facebot|twitterbot|linkedinbot|slackbot|discordbot|telegrambot|whatsapp|pinterest|embedly|quora link preview|applebot|gptbot|claudebot|anthropic-ai|perplexitybot|bytespider|ccbot|ahrefs|semrush|mj12bot|dotbot|uptimerobot|pingdom|datadog|statuscake|vercel-screenshot|check_http/i;

export interface ViewerClassificationInput {
  userAgent: string;
  secPurpose?: string | null;
  purpose?: string | null;
  nextPrefetch?: string | null;
  origin?: string | null;
  host?: string | null;
  engagedMs?: number;
}

export type ViewerClassificationResult =
  | { isViewer: true; reason: "ok" }
  | {
      isViewer: false;
      reason: "prefetch" | "missing_ua" | "bot" | "cross_origin" | "too_fast";
    };

export function classifyViewerRequest(
  input: ViewerClassificationInput
): ViewerClassificationResult {
  // 1. Reject browser / Next.js prefetch & prerender requests
  const secPurpose = (input.secPurpose ?? "").toLowerCase();
  const purpose = (input.purpose ?? "").toLowerCase();
  if (
    secPurpose.includes("prefetch") ||
    secPurpose.includes("prerender") ||
    purpose.includes("prefetch") ||
    purpose.includes("preview") ||
    Boolean(input.nextPrefetch)
  ) {
    return { isViewer: false, reason: "prefetch" };
  }

  // 2. Reject missing or suspiciously short User-Agents
  const ua = (input.userAgent ?? "").trim();
  if (ua.length < 12) {
    return { isViewer: false, reason: "missing_ua" };
  }

  // 3. Reject bots, crawlers, AI scrapers, link unfurlers, headless & CLI clients
  if (NON_VIEWER_UA_RE.test(ua)) {
    return { isViewer: false, reason: "bot" };
  }

  // 4. Reject spoofed cross-origin beacons when Origin & Host headers are both present
  if (input.origin && input.host) {
    try {
      const originHost = new URL(input.origin).host.toLowerCase();
      const requestHost = input.host.toLowerCase();
      if (originHost && requestHost && originHost !== requestHost) {
        return { isViewer: false, reason: "cross_origin" };
      }
    } catch {
      return { isViewer: false, reason: "cross_origin" };
    }
  }

  // 5. Reject unengaged instant bounces (< 800ms visible dwell)
  if (typeof input.engagedMs === "number" && input.engagedMs < 800) {
    return { isViewer: false, reason: "too_fast" };
  }

  return { isViewer: true, reason: "ok" };
}
