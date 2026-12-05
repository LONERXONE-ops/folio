import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Computes WCAG relative luminance and returns contrast-safe foreground ink
 * (#0A0A0A or #FFFFFF) for any user-selected hex accent color.
 */
export function getContrastInk(hexColor: string): "#0A0A0A" | "#FFFFFF" {
  const clean = hexColor.replace("#", "").trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return "#0A0A0A";
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const linear = [r, g, b].map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  const L = 0.2126 * (linear[0] ?? 0) + 0.7152 * (linear[1] ?? 0) + 0.0722 * (linear[2] ?? 0);
  const contrastBlack = (L + 0.05) / 0.052;
  const contrastWhite = 1.05 / (L + 0.05);
  return contrastBlack >= contrastWhite ? "#0A0A0A" : "#FFFFFF";
}

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}

/**
 * Display host prefix derived from NEXT_PUBLIC_SITE_URL (e.g. "localhost:3000/"
 * in dev or "folio.site/" in production), never hardcoded.
 */
export function getSiteHost(): string {
  const url = getSiteUrl();
  try {
    const parsed = new URL(url);
    return `${parsed.host}/`;
  } catch {
    return `${url.replace(/^https?:\/\//, "").replace(/\/+$/, "")}/`;
  }
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const sec = Math.floor(diffMs / 1000);
  if (sec < 60) return "just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function extractHostname(referrer: string): string {
  if (!referrer || referrer === "direct") return "Direct";
  try {
    const u = new URL(referrer);
    return u.hostname.replace(/^www\./, "");
  } catch {
    return referrer.slice(0, 40) || "Direct";
  }
}

export function getEmbedVideoUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = parsed.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (parsed.pathname.startsWith("/shorts/")) {
        const id = parsed.pathname.split("/")[2];
        if (id) return `https://www.youtube.com/embed/${id}`;
      }
    }
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1);
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (host === "vimeo.com") {
      const id = parsed.pathname.replace(/^\//, "").split("/")[0];
      if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    }
    if (host === "loom.com" && parsed.pathname.startsWith("/share/")) {
      const id = parsed.pathname.split("/")[2];
      if (id) return `https://www.loom.com/embed/${id}`;
    }
    return null;
  } catch {
    return null;
  }
}
