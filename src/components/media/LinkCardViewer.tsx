"use client";

import type { MediaViewerProps } from "./types";
import { ArrowUpRight, Globe, Maximize2 } from "lucide-react";

/**
 * Rich Link Preview Card displaying server-fetched OG title, description,
 * image (via <img>), and domain.
 */
export function LinkCardViewer({
  item,
  palette,
  cardStyle,
  inLightbox = false,
  onOpenLightbox,
}: MediaViewerProps) {
  const ogTitle =
    (typeof item.metadata?.og_title === "string" && item.metadata.og_title.trim()) ||
    item.alt_text ||
    item.url;
  const ogDesc =
    (typeof item.metadata?.og_description === "string" &&
      item.metadata.og_description.trim()) ||
    item.caption ||
    "";
  const ogImage =
    (typeof item.metadata?.og_image === "string" && item.metadata.og_image.trim()) ||
    item.poster_url ||
    null;

  let domain =
    typeof item.metadata?.domain === "string" ? item.metadata.domain : "";
  if (!domain) {
    try {
      domain = new URL(item.url).hostname.replace(/^www\./, "");
    } catch {
      domain = "Link";
    }
  }

  return (
    <div
      className="group relative overflow-hidden folio-card-hover"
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
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="grid sm:grid-cols-12 items-stretch"
      >
        {ogImage && (
          <div
            className="sm:col-span-4 aspect-[16/10] sm:aspect-auto overflow-hidden border-b-2 sm:border-b-0 sm:border-r-2"
            style={{
              backgroundColor: palette.surfaceAlt,
              borderColor: palette.border,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ogImage}
              alt={ogTitle}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </div>
        )}

        <div
          className={`flex flex-col justify-between gap-2 p-5 ${
            ogImage ? "sm:col-span-8" : "sm:col-span-12"
          }`}
        >
          <div>
            <p
              className="inline-flex items-center gap-1.5 font-mono text-[11px] font-extrabold uppercase tracking-wider"
              style={{ color: palette.muted }}
            >
              <Globe className="h-3.5 w-3.5" />
              {domain}
            </p>
            <h3 className="mt-1.5 text-base sm:text-lg font-extrabold leading-snug">
              {ogTitle}
            </h3>
            {ogDesc && (
              <p
                className="mt-1.5 text-xs sm:text-sm line-clamp-2 leading-relaxed"
                style={{ color: palette.muted }}
              >
                {ogDesc}
              </p>
            )}
          </div>

          <span className="mt-2 inline-flex items-center gap-1 text-xs font-extrabold">
            Visit link
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </a>

      {!inLightbox && onOpenLightbox && (
        <div
          className="flex items-center justify-end border-t-2 px-5 py-2.5"
          style={{
            borderColor: `${palette.border}22`,
            backgroundColor: palette.surface,
          }}
        >
          <button
            type="button"
            onClick={onOpenLightbox}
            aria-label="Open link card in lightbox"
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
        </div>
      )}
    </div>
  );
}
