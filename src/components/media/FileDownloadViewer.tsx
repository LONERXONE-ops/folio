"use client";

import { formatBytes, getFileExtension } from "@/lib/media/kinds";
import type { MediaViewerProps } from "./types";
import {
  Archive,
  Download,
  FileCode,
  FileSpreadsheet,
  FileText,
  Layers,
  Maximize2,
} from "lucide-react";

function pickFileIcon(ext: string) {
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) return Archive;
  if (["psd", "ai", "fig", "sketch", "xd"].includes(ext)) return Layers;
  if (["xlsx", "xls", "csv"].includes(ext)) return FileSpreadsheet;
  if (["json", "ts", "js", "css", "html"].includes(ext)) return FileCode;
  return FileText;
}

/**
 * File download card for ZIP, PSD, AI, FIG, DOCX, PPTX, XLSX, and other
 * deliverable source files (download-only, no unsafe inline rendering).
 */
export function FileDownloadViewer({
  item,
  palette,
  accent,
  accentInk,
  cardStyle,
  inLightbox = false,
  onOpenLightbox,
}: MediaViewerProps) {
  const filename =
    (typeof item.metadata?.filename === "string" && item.metadata.filename.trim()) ||
    item.alt_text ||
    item.url.split("/").pop()?.split("?")[0] ||
    "Project file";
  const ext = (
    (typeof item.metadata?.extension === "string" && item.metadata.extension) ||
    getFileExtension(filename) ||
    getFileExtension(item.url) ||
    "file"
  ).toLowerCase();

  const Icon = pickFileIcon(ext);
  const sizeLabel = formatBytes(item.size_bytes);

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-4 p-5"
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
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl border-2"
          style={{
            backgroundColor: palette.surfaceAlt,
            borderColor: palette.border,
            color: palette.ink,
          }}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm sm:text-base font-extrabold">{filename}</p>
            <span
              className="rounded-full border px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider"
              style={{
                backgroundColor: palette.surfaceAlt,
                borderColor: palette.border,
                color: palette.ink,
              }}
            >
              .{ext}
            </span>
            {sizeLabel && (
              <span
                className="font-mono text-xs font-bold tabular-nums"
                style={{ color: palette.muted }}
              >
                {sizeLabel}
              </span>
            )}
          </div>
          {item.caption && (
            <p className="mt-0.5 text-xs" style={{ color: palette.muted }}>
              {item.caption}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <a
          href={item.url}
          download
          target="_blank"
          rel="noopener noreferrer"
          className="folio-press inline-flex items-center gap-1.5 rounded-xl border-2 px-4 py-2 text-xs font-extrabold"
          style={{
            backgroundColor: accent,
            color: accentInk,
            borderColor: palette.border,
            boxShadow: `3px 3px 0 ${palette.border}`,
          }}
        >
          <Download className="h-3.5 w-3.5" />
          Download {ext.toUpperCase()}
        </a>

        {!inLightbox && onOpenLightbox && (
          <button
            type="button"
            onClick={onOpenLightbox}
            aria-label="Inspect file details in lightbox"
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
  );
}
