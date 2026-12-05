"use client";

import { useState } from "react";
import {
  buildEmbedUrlFromParts,
  parseEmbedUrl,
  PROVIDER_LABELS,
} from "@/lib/media/kinds";
import type { MediaViewerProps } from "./types";
import { ArrowUpRight, Maximize2, Play, ShieldCheck } from "lucide-react";

/**
 * Click-to-load embed facade for speed and visitor privacy.
 * Reconstructs the iframe URL strictly from (provider, embed_id) via our
 * allowlist — never accepts raw HTML or arbitrary iframe URLs.
 */
export function EmbedViewer({
  item,
  projectTitle = "Embed",
  palette,
  accent,
  accentInk,
  cardStyle,
  inLightbox = false,
  onOpenLightbox,
}: MediaViewerProps) {
  const [loaded, setLoaded] = useState(false);

  const parsed =
    buildEmbedUrlFromParts(item.provider, item.embed_id) ??
    parseEmbedUrl(item.url);

  if (!parsed) {
    return (
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-between gap-3 p-5"
        style={cardStyle}
      >
        <span className="text-sm font-extrabold">{item.alt_text || item.url}</span>
        <ArrowUpRight className="h-4 w-4 shrink-0" />
      </a>
    );
  }

  const providerLabel = PROVIDER_LABELS[parsed.provider] ?? "Embed";
  const poster = item.poster_url || parsed.posterUrl || null;
  const isAudioEmbed = parsed.aspectRatio === "audio";
  const containerClass = isAudioEmbed
    ? "min-h-[180px]"
    : parsed.aspectRatio === "tall"
      ? "aspect-[4/3] min-h-[360px]"
      : "aspect-video";

  return (
    <div
      className="overflow-hidden"
      style={
        inLightbox
          ? {
              backgroundColor: palette.surface,
              color: palette.ink,
              border: `2px solid ${palette.border}`,
              borderRadius: "22px",
            }
          : cardStyle
      }
    >
      <div
        className={`relative w-full overflow-hidden ${containerClass}`}
        style={{ backgroundColor: "#0A0A0A" }}
      >
        {!loaded ? (
          <button
            type="button"
            onClick={() => setLoaded(true)}
            aria-label={`Load ${providerLabel} embed: ${item.alt_text || projectTitle}`}
            className="group relative flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {poster ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={poster}
                alt={item.alt_text || `${providerLabel} preview`}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-55 transition-opacity group-hover:opacity-75"
              />
            ) : null}

            <div
              className="relative z-10 flex flex-col items-center gap-2.5 rounded-2xl border-2 px-6 py-4 max-w-md"
              style={{
                backgroundColor: palette.surface,
                color: palette.ink,
                borderColor: palette.border,
                boxShadow: `4px 4px 0 ${palette.border}`,
              }}
            >
              <span
                className="folio-press flex h-12 w-12 items-center justify-center rounded-xl border-2"
                style={{
                  backgroundColor: accent,
                  color: accentInk,
                  borderColor: palette.border,
                }}
              >
                <Play className="h-5 w-5 fill-current ml-0.5" />
              </span>
              <span className="font-mono text-[11px] font-extrabold uppercase tracking-wider">
                {providerLabel}
              </span>
              <span className="text-sm font-extrabold leading-snug">
                {item.alt_text || `Load interactive ${providerLabel} preview`}
              </span>
              <span
                className="inline-flex items-center gap-1 text-[11px] font-semibold"
                style={{ color: palette.muted }}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Click to load · Sandboxed embed
              </span>
            </div>
          </button>
        ) : (
          <iframe
            src={parsed.embedUrl}
            title={item.alt_text || `${providerLabel} embed`}
            loading="lazy"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            className="h-full w-full border-0 bg-black"
          />
        )}
      </div>

      {!inLightbox && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-t-2 px-5 py-3 text-xs"
          style={{
            borderColor: `${palette.border}22`,
            backgroundColor: palette.surface,
          }}
        >
          <span style={{ color: palette.muted }} className="font-medium leading-relaxed">
            {item.caption || `${providerLabel} interactive embed`}
          </span>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenLightbox && (
              <button
                type="button"
                onClick={onOpenLightbox}
                aria-label={`Open ${providerLabel} embed in lightbox`}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3 text-xs font-extrabold whitespace-nowrap cursor-pointer"
                style={{
                  backgroundColor: palette.surfaceAlt,
                  color: palette.ink,
                  borderColor: palette.border,
                }}
              >
                <Maximize2 className="h-3.5 w-3.5 shrink-0" />
                Expand
              </button>
            )}
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1 px-2 font-extrabold whitespace-nowrap hover:underline"
              style={{ color: palette.ink }}
            >
              Open on {providerLabel}
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
