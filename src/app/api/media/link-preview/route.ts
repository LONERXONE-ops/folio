import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiAuth } from "@/lib/auth-guard";
import { checkRateLimit } from "@/lib/security";
import {
  detectKindFromUrl,
  parseEmbedUrl,
  sanitizeMediaText,
} from "@/lib/media/kinds";
import { safeFetchPublicUrl } from "@/lib/media/security";

const linkPreviewSchema = z.object({
  url: z
    .string()
    .trim()
    .url("Enter a valid https:// URL")
    .refine((v) => v.startsWith("https://"), "Only https:// URLs are allowed")
    .refine((v) => !v.includes("<") && !v.includes(">"), "Invalid URL characters"),
});

function extractMetaTag(html: string, keys: string[]): string {
  for (const key of keys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const patterns = [
      new RegExp(
        `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
        "i"
      ),
      new RegExp(
        `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`,
        "i"
      ),
    ];
    for (const rx of patterns) {
      const m = html.match(rx);
      if (m?.[1]) {
        return decodeHtmlEntities(m[1]).trim();
      }
    }
  }
  return "";
}

function extractTitle(html: string): string {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m?.[1] ? decodeHtmlEntities(m[1]).replace(/\s+/g, " ").trim() : "";
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'");
}

function parseGithubRepo(urlObj: URL): { owner: string; name: string } | null {
  if (urlObj.hostname.replace(/^www\./, "").toLowerCase() !== "github.com") {
    return null;
  }
  const segs = urlObj.pathname.split("/").filter(Boolean);
  if (segs.length === 2 && /^[a-zA-Z0-9._-]+$/.test(segs[0]!) && /^[a-zA-Z0-9._-]+$/.test(segs[1]!)) {
    return { owner: segs[0]!, name: segs[1]! };
  }
  return null;
}

export async function POST(request: Request) {
  const auth = await getApiAuth();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Per-profile rate limit: 20 link previews per 5 minutes
  const rate = checkRateLimit(
    `media:preview:${auth.profile.id}`,
    20,
    5 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Too many link preview requests. Retry in ${rate.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = linkPreviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Enter a valid https:// URL." },
      { status: 400 }
    );
  }

  const rawUrl = parsed.data.url;
  const embed = parseEmbedUrl(rawUrl);
  if (embed) {
    return NextResponse.json({
      kind: "embed",
      provider: embed.provider,
      embed_id: embed.embedId,
      poster_url: embed.posterUrl ?? null,
      domain: new URL(rawUrl).hostname.replace(/^www\./, ""),
    });
  }

  const detected = detectKindFromUrl(rawUrl);
  const urlObj = new URL(rawUrl);
  const domain = urlObj.hostname.replace(/^www\./, "");

  // Direct media file URLs don't need HTML OG scraping
  if (detected.kind !== "link") {
    return NextResponse.json({
      kind: detected.kind,
      provider: detected.provider,
      domain,
    });
  }

  const ghRepo = parseGithubRepo(urlObj);

  try {
    const fetched = await safeFetchPublicUrl(rawUrl, {
      timeoutMs: 5000,
      maxBytes: 1024 * 1024, // 1 MB cap for HTML pages
      accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
    });

    if (!fetched.contentType.includes("text/html")) {
      return NextResponse.json({
        kind: "link",
        provider: "other",
        domain,
        og_title: domain,
        og_description: "",
        og_image: null,
      });
    }

    const html = new TextDecoder("utf-8", { fatal: false }).decode(
      fetched.buffer.subarray(0, 128 * 1024)
    );

    const ogTitle = sanitizeMediaText(
      extractMetaTag(html, ["og:title", "twitter:title"]) ||
        extractTitle(html) ||
        domain,
      160
    );
    const ogDescription = sanitizeMediaText(
      extractMetaTag(html, ["og:description", "twitter:description", "description"]),
      320
    );
    const rawOgImage = extractMetaTag(html, ["og:image", "twitter:image"]);
    let ogImage: string | null = null;
    if (rawOgImage) {
      try {
        const resolvedImg = new URL(rawOgImage, fetched.url);
        if (resolvedImg.protocol === "https:") {
          ogImage = resolvedImg.toString();
        }
      } catch {
        ogImage = null;
      }
    }

    return NextResponse.json({
      kind: "link",
      provider: "other",
      domain,
      og_title: ogTitle,
      og_description: ogDescription,
      og_image: ogImage,
      github_repo: ghRepo
        ? {
            owner: ghRepo.owner,
            name: ghRepo.name,
            description: ogDescription,
            url: rawUrl,
          }
        : undefined,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not fetch link preview metadata.",
      },
      { status: 400 }
    );
  }
}
