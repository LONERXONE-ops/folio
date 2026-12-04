"use client";

import { useState } from "react";
import { getCloudinaryPdfThumbnailUrl } from "@/lib/media-url";
import { formatBytes } from "@/lib/media/kinds";
import type { MediaViewerProps } from "./types";
import { Download, Eye, EyeOff, FileText, Maximize2 } from "lucide-react";

/**
 * Extended PDF viewer: page-1 thumbnail preview, page count badge,
 * expandable inline PDF viewer, and download action.
 */
export function PdfViewer({
  item,
  palette,
  accent,
  accentInk,
  cardStyle,
  inLightbox = false,
  onOpenLightbox,
}: MediaViewerProps) {
  const [expanded, setExpanded] = useState(inLightbox);
  const pageCount =
    typeof item.metadata?.page_count === "number" && item.metadata.page_count > 0
      ? item.metadata.page_count
      : null;
  const thumbUrl =
    (typeof item.metadata?.thumbnail_url === "string" && item.metadata.thumbnail_url) ||
    item.poster_url ||
    getCloudinaryPdfThumbnailUrl(item.url);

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
      <div className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-3.5 min-w-0">
          {thumbUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbUrl}
              alt={`Page 1 preview of ${item.alt_text || "PDF document"}`}
              loading="lazy"
              className="h-16 w-12 shrink-0 rounded-xl border-2 object-cover"
              style={{ borderColor: palette.border }}
            />
          ) : (
            <div
              className="flex h-16 w-12 shrink-0 flex-col items-center justify-center rounded-xl border-2"
              style={{
                backgroundColor: palette.surfaceAlt,
                borderColor: palette.border,
                color: palette.ink,
              }}
            >
              <FileText className="h-5 w-5" />
              <span className="mt-0.5 font-mono text-[9px] font-extrabold">PDF</span>
            </div>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm sm:text-base font-extrabold">
                {item.alt_text || "PDF Document"}
              </p>
              {pageCount && (
                <span
                  className="rounded-full border px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums"
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    borderColor: palette.border,
                    color: palette.ink,
                  }}
                >
                  {pageCount} {pageCount === 1 ? "page" : "pages"}
                </span>
              )}
              {item.size_bytes ? (
                <span
                  className="font-mono text-[11px] font-bold tabular-nums"
                  style={{ color: palette.muted }}
                >
                  {formatBytes(item.size_bytes)}
                </span>
              ) : null}
            </div>
            {item.caption && (
              <p className="mt-0.5 text-xs" style={{ color: palette.muted }}>
                {item.caption}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!inLightbox && (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              aria-expanded={expanded}
              className="folio-press inline-flex items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold cursor-pointer"
              style={{
                backgroundColor: accent,
                color: accentInk,
                borderColor: palette.border,
              }}
            >
              {expanded ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  Hide PDF
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  View PDF inline
                </>
              )}
            </button>
          )}

          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            download
            className="inline-flex items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-bold"
            style={{
              backgroundColor: palette.surfaceAlt,
              color: palette.ink,
              borderColor: palette.border,
            }}
          >
            <Download className="h-3.5 w-3.5" />
            Download
          </a>

          {!inLightbox && onOpenLightbox && (
            <button
              type="button"
              onClick={onOpenLightbox}
              aria-label="Open PDF in lightbox"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 cursor-pointer"
              style={{
                backgroundColor: palette.surfaceAlt,
                color: palette.ink,
                borderColor: palette.border,
              }}
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="border-t-2" style={{ borderColor: palette.border }}>
          <iframe
            src={`${item.url}#view=FitH`}
            title={item.alt_text || "Inline PDF preview"}
            referrerPolicy="strict-origin-when-cross-origin"
            className={inLightbox ? "h-[66vh] w-full bg-white" : "h-[540px] w-full bg-white"}
          />
        </div>
      )}
    </div>
  );
}
