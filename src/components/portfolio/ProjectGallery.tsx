"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { getCloudinaryUrl } from "@/lib/media-url";
import { getEmbedVideoUrl } from "@/lib/utils";
import type { ProjectMedia } from "@/types/folio";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FileText,
  Maximize2,
  X,
} from "lucide-react";

interface Palette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  muted: string;
  border: string;
}

interface LightboxSlide {
  src: string;
  alt: string;
  caption?: string;
}

interface ProjectGalleryProps {
  projectTitle: string;
  coverUrl: string | null;
  coverAlt: string;
  media: ProjectMedia[];
  palette: Palette;
  accent: string;
  accentInk: string;
  cardStyle: React.CSSProperties;
}

export function ProjectGallery({
  projectTitle,
  coverUrl,
  coverAlt,
  media,
  palette,
  accent,
  accentInk,
  cardStyle,
}: ProjectGalleryProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [expandedPdfs, setExpandedPdfs] = useState<Record<string, boolean>>({});

  // Build unified list of zoomable images (cover + image gallery items)
  const slides = useMemo<LightboxSlide[]>(() => {
    const list: LightboxSlide[] = [];
    if (coverUrl) {
      list.push({
        src: getCloudinaryUrl(coverUrl, "gallery") ?? coverUrl,
        alt: coverAlt || projectTitle,
      });
    }
    for (const item of media) {
      if (item.type === "image") {
        list.push({
          src: getCloudinaryUrl(item.url, "gallery") ?? item.url,
          alt: item.alt_text || projectTitle,
          caption: item.caption || undefined,
        });
      }
    }
    return list;
  }, [coverUrl, coverAlt, projectTitle, media]);

  const slideIndexForMedia = (mediaUrl: string): number => {
    const resolved = getCloudinaryUrl(mediaUrl, "gallery") ?? mediaUrl;
    const idx = slides.findIndex((s, i) => !(coverUrl && i === 0) && s.src === resolved);
    return idx >= 0 ? idx : 0;
  };

  useEffect(() => {
    if (lightboxIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % slides.length
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + slides.length) % slides.length
        );
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, slides.length]);

  const activeSlide = lightboxIndex !== null ? slides[lightboxIndex] ?? null : null;

  return (
    <>
      {/* Zoomable Cover Image */}
      {coverUrl && (
        <div className="group relative overflow-hidden" style={cardStyle}>
          <button
            type="button"
            onClick={() => setLightboxIndex(0)}
            aria-label={`Zoom cover image: ${coverAlt || projectTitle}`}
            className="relative block w-full cursor-zoom-in text-left focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getCloudinaryUrl(coverUrl, "gallery") ?? coverUrl}
              alt={coverAlt || projectTitle}
              className="w-full max-h-[560px] object-cover transition-transform duration-300 group-hover:scale-[1.015]"
            />
            <span
              className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold opacity-90 transition-opacity group-hover:opacity-100"
              style={{
                backgroundColor: palette.surface,
                color: palette.ink,
                borderColor: palette.border,
                boxShadow: `2px 2px 0 ${palette.border}`,
              }}
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Zoom
            </span>
          </button>
        </div>
      )}

      {/* Media Gallery */}
      {media.length > 0 && (
        <div className="space-y-6">
          <h2
            className="text-xs font-extrabold uppercase tracking-widest"
            style={{ color: palette.muted }}
          >
            Project Gallery
          </h2>

          {media.map((item) => {
            if (item.type === "image") {
              const resolved = getCloudinaryUrl(item.url, "gallery") ?? item.url;
              return (
                <figure
                  key={item.id}
                  className="group relative overflow-hidden"
                  style={cardStyle}
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(slideIndexForMedia(item.url))}
                    aria-label={`Open image in lightbox: ${item.alt_text || projectTitle}`}
                    className="relative block w-full cursor-zoom-in text-left focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolved}
                      alt={item.alt_text || projectTitle}
                      loading="lazy"
                      className="w-full object-cover transition-transform duration-300 group-hover:scale-[1.015]"
                    />
                    <span
                      className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold opacity-90 transition-opacity group-hover:opacity-100"
                      style={{
                        backgroundColor: palette.surface,
                        color: palette.ink,
                        borderColor: palette.border,
                        boxShadow: `2px 2px 0 ${palette.border}`,
                      }}
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                      Expand
                    </span>
                  </button>
                  {item.caption && (
                    <figcaption
                      className="border-t-2 px-5 py-3 text-xs font-medium"
                      style={{
                        color: palette.muted,
                        borderColor: `${palette.border}22`,
                      }}
                    >
                      {item.caption}
                    </figcaption>
                  )}
                </figure>
              );
            }

            if (item.type === "video") {
              const embed = getEmbedVideoUrl(item.url);
              return (
                <div key={item.id} className="overflow-hidden" style={cardStyle}>
                  {embed ? (
                    <div className="aspect-video w-full">
                      <iframe
                        src={embed}
                        title={item.alt_text || "Embedded project video"}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-5 text-sm font-bold"
                    >
                      <span>{item.alt_text || "Watch video"}</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  )}
                  {item.caption && (
                    <p
                      className="px-5 py-3 text-xs font-medium"
                      style={{ color: palette.muted }}
                    >
                      {item.caption}
                    </p>
                  )}
                </div>
              );
            }

            if (item.type === "pdf") {
              const isExpanded = Boolean(expandedPdfs[item.id]);
              return (
                <div key={item.id} className="overflow-hidden" style={cardStyle}>
                  <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2"
                        style={{
                          backgroundColor: palette.surfaceAlt,
                          borderColor: palette.border,
                          color: palette.ink,
                        }}
                      >
                        <FileText className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold">
                          {item.alt_text || "Project PDF Document"}
                        </p>
                        {item.caption && (
                          <p
                            className="text-xs truncate"
                            style={{ color: palette.muted }}
                          >
                            {item.caption}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedPdfs((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                          }))
                        }
                        aria-expanded={isExpanded}
                        className="inline-flex items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold cursor-pointer"
                        style={{
                          backgroundColor: accent,
                          color: accentInk,
                          borderColor: palette.border,
                        }}
                      >
                        {isExpanded ? (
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

                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-bold"
                        style={{
                          backgroundColor: palette.surfaceAlt,
                          color: palette.ink,
                          borderColor: palette.border,
                        }}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Open PDF
                      </a>
                    </div>
                  </div>

                  {isExpanded && (
                    <div
                      className="border-t-2"
                      style={{ borderColor: palette.border }}
                    >
                      <iframe
                        src={`${item.url}#view=FitH`}
                        title={item.alt_text || "Inline PDF preview"}
                        className="h-[540px] w-full bg-white"
                      />
                    </div>
                  )}
                </div>
              );
            }

            return (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="folio-card-hover flex items-center justify-between gap-3 p-5"
                style={cardStyle}
              >
                <div>
                  <p className="text-sm font-extrabold">
                    {item.alt_text || item.url}
                  </p>
                  {item.caption && (
                    <p className="text-xs" style={{ color: palette.muted }}>
                      {item.caption}
                    </p>
                  )}
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0" />
              </a>
            );
          })}
        </div>
      )}

      {/* Portal-mounted Keyboard-Accessible Gallery Lightbox */}
      {activeSlide &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Image preview: ${activeSlide.alt}`}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4 sm:p-8"
            onClick={() => setLightboxIndex(null)}
          >
            <div
              className="flex w-full max-w-5xl items-center justify-between gap-3 pb-3 text-surface"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="font-mono text-xs font-bold text-surface/85 tabular-nums">
                {(lightboxIndex ?? 0) + 1} / {slides.length} · {activeSlide.alt}
              </span>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close lightbox"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-surface bg-ink text-surface hover:bg-surface hover:text-ink transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div
              className="relative flex w-full max-w-5xl flex-1 items-center justify-center min-h-0"
              onClick={(e) => e.stopPropagation()}
            >
              {slides.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === null
                        ? 0
                        : (prev - 1 + slides.length) % slides.length
                    )
                  }
                  aria-label="Previous image"
                  className="absolute left-2 z-10 flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-surface text-ink shadow-[3px_3px_0_#0A0A0A] hover:bg-accent hover:text-accent-ink cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeSlide.src}
                alt={activeSlide.alt}
                className="max-h-[78vh] max-w-full rounded-[18px] border-2 border-surface object-contain bg-surface"
              />

              {slides.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === null ? 0 : (prev + 1) % slides.length
                    )
                  }
                  aria-label="Next image"
                  className="absolute right-2 z-10 flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-surface text-ink shadow-[3px_3px_0_#0A0A0A] hover:bg-accent hover:text-accent-ink cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            {activeSlide.caption && (
              <p
                className="mt-3 max-w-2xl text-center text-xs font-semibold text-surface/85"
                onClick={(e) => e.stopPropagation()}
              >
                {activeSlide.caption}
              </p>
            )}
          </div>,
          document.body
        )}
    </>
  );
}
