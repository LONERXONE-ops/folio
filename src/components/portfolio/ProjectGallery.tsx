"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getCloudinaryUrl } from "@/lib/media-url";
import { KIND_LABELS, PROVIDER_LABELS } from "@/lib/media/kinds";
import { MediaKindBadge, MediaViewer } from "@/components/media/MediaRegistry";
import type { MediaPalette } from "@/components/media/types";
import type { MediaKind, ProjectMedia } from "@/types/folio";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

interface ProjectGalleryProps {
  projectTitle: string;
  coverUrl: string | null;
  coverAlt: string;
  media: ProjectMedia[];
  palette: MediaPalette;
  accent: string;
  accentInk: string;
  cardStyle: React.CSSProperties;
}

/**
 * Unified Gallery & All-Kinds Lightbox:
 * - Renders cover image + every media kind through MEDIA_VIEWER_REGISTRY
 * - Displays compact mixed-media thumbnail strip with kind badges
 * - Lightbox handles EVERY kind with keyboard arrows, Escape, focus trap,
 *   mobile touch swipe, and caption display.
 */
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
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  // Unified ordered items for the all-kinds Lightbox (cover + all media)
  const lightboxItems = useMemo<ProjectMedia[]>(() => {
    const items: ProjectMedia[] = [];
    if (coverUrl) {
      items.push({
        id: "__cover__",
        project_id: media[0]?.project_id ?? "cover",
        kind: "image",
        type: "image",
        provider: coverUrl.includes("res.cloudinary.com") ? "cloudinary" : "other",
        url: coverUrl,
        position: -1,
        alt_text: coverAlt || projectTitle,
        caption: "",
        created_at: "",
      });
    }
    for (const m of media) {
      items.push({
        ...m,
        kind: (m.kind || m.type || "image") as MediaKind,
      });
    }
    return items;
  }, [coverUrl, coverAlt, projectTitle, media]);

  const openLightboxAt = useCallback((idx: number) => {
    if (typeof document !== "undefined") {
      lastTriggerRef.current = document.activeElement as HTMLElement | null;
    }
    setLightboxIndex(idx);
  }, []);

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
    setTimeout(() => {
      lastTriggerRef.current?.focus();
    }, 0);
  }, []);

  const goPrev = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null ? null : (prev - 1 + lightboxItems.length) % lightboxItems.length
    );
  }, [lightboxItems.length]);

  const goNext = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null ? null : (prev + 1) % lightboxItems.length
    );
  }, [lightboxItems.length]);

  // Keyboard nav (Escape, ArrowLeft, ArrowRight) + Focus Trap inside Lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;

    // Move focus into dialog on open
    const focusTimer = setTimeout(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      const closeBtn = dialog.querySelector<HTMLElement>("[data-lightbox-close]");
      closeBtn?.focus();
    }, 10);

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
        return;
      }
      if (e.key === "ArrowRight" && lightboxItems.length > 1) {
        // Don't hijack arrow keys when operating sliders or inputs inside viewers
        const tag = (document.activeElement?.tagName ?? "").toLowerCase();
        const role = document.activeElement?.getAttribute("role");
        if (tag === "input" || tag === "textarea" || role === "slider") return;
        e.preventDefault();
        goNext();
        return;
      }
      if (e.key === "ArrowLeft" && lightboxItems.length > 1) {
        const tag = (document.activeElement?.tagName ?? "").toLowerCase();
        const role = document.activeElement?.getAttribute("role");
        if (tag === "input" || tag === "textarea" || role === "slider") return;
        e.preventDefault();
        goPrev();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex, lightboxItems.length, closeLightbox, goNext, goPrev]);

  const activeItem =
    lightboxIndex !== null ? lightboxItems[lightboxIndex] ?? null : null;
  const coverOffset = coverUrl ? 1 : 0;

  return (
    <>
      {/* Cover image (click to open unified lightbox at index 0) */}
      {coverUrl && (
        <MediaViewer
          item={lightboxItems[0]!}
          projectTitle={projectTitle}
          palette={palette}
          accent={accent}
          accentInk={accentInk}
          cardStyle={cardStyle}
          onOpenLightbox={() => openLightboxAt(0)}
        />
      )}

      {/* Mixed-Media Gallery */}
      {media.length > 0 && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              className="text-xs font-extrabold uppercase tracking-widest"
              style={{ color: palette.muted }}
            >
              Project Media ({media.length})
            </h2>
          </div>

          {/* Mixed-media quick-jump thumbnail strip with kind badges */}
          {media.length >= 2 && (
            <div
              aria-label="Gallery quick thumbnails"
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3"
            >
              {media.map((item, idx) => {
                const kind = (item.kind || item.type || "image") as MediaKind;
                const thumbSrc =
                  kind === "image"
                    ? getCloudinaryUrl(item.url, "thumb") ?? item.url
                    : item.poster_url ||
                      (typeof item.metadata?.og_image === "string"
                        ? item.metadata.og_image
                        : null);
                const badgeLabel =
                  kind === "embed" && item.provider && item.provider !== "other"
                    ? PROVIDER_LABELS[item.provider]
                    : KIND_LABELS[kind];
                return (
                  <button
                    key={`thumb-${item.id}`}
                    type="button"
                    onClick={() => openLightboxAt(coverOffset + idx)}
                    aria-label={`Open ${badgeLabel}: ${item.alt_text || projectTitle}`}
                    className="group folio-card-hover relative aspect-[16/10] overflow-hidden text-left cursor-pointer"
                    style={{
                      backgroundColor: palette.surfaceAlt,
                      border: `2px solid ${palette.border}`,
                      borderRadius: "14px",
                      boxShadow: `3px 3px 0 ${palette.border}`,
                    }}
                  >
                    {thumbSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumbSrc}
                        alt={item.alt_text || badgeLabel}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col justify-end p-2.5">
                        <p
                          title={item.alt_text || badgeLabel}
                          className="truncate text-xs font-extrabold leading-relaxed"
                          style={{ color: palette.ink }}
                        >
                          {item.alt_text || badgeLabel}
                        </p>
                      </div>
                    )}
                    <div className="absolute left-2 top-2">
                      <MediaKindBadge kind={kind} labelOverride={badgeLabel} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Full inline Studio Block viewers for every item */}
          <div className="space-y-6">
            {media.map((item, idx) => (
              <MediaViewer
                key={item.id}
                item={item}
                projectTitle={projectTitle}
                palette={palette}
                accent={accent}
                accentInk={accentInk}
                cardStyle={cardStyle}
                onOpenLightbox={() => openLightboxAt(coverOffset + idx)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Portal-mounted Universal All-Kinds Lightbox with Focus Trap & Swipe */}
      {activeItem &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Media lightbox: ${activeItem.alt_text || projectTitle}`}
            className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-black/92 p-3 sm:p-6"
            onClick={closeLightbox}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null || lightboxItems.length <= 1) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
              const delta = endX - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(delta) >= 50) {
                if (delta < 0) goNext();
                else goPrev();
              }
            }}
          >
            {/* Top Lightbox Header */}
            <div
              className="flex w-full max-w-5xl items-center justify-between gap-3 pb-3 text-surface"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <MediaKindBadge
                  kind={(activeItem.kind || activeItem.type || "image") as MediaKind}
                  labelOverride={
                    activeItem.kind === "embed" &&
                    activeItem.provider &&
                    activeItem.provider !== "other"
                      ? PROVIDER_LABELS[activeItem.provider]
                      : undefined
                  }
                />
                <span className="truncate font-mono text-xs font-bold text-surface/90 tabular-nums">
                  {(lightboxIndex ?? 0) + 1} / {lightboxItems.length} ·{" "}
                  {activeItem.alt_text || projectTitle}
                </span>
              </div>

              <button
                type="button"
                data-lightbox-close
                onClick={closeLightbox}
                aria-label="Close lightbox"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-surface bg-ink text-surface hover:bg-surface hover:text-ink transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Center Stage */}
            <div
              className="relative flex w-full max-w-5xl flex-1 items-center justify-center min-h-0"
              onClick={(e) => e.stopPropagation()}
            >
              {lightboxItems.length > 1 && (
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous media item"
                  className="absolute left-1 sm:left-2 z-20 flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-surface text-ink shadow-[3px_3px_0_#0A0A0A] hover:bg-accent hover:text-accent-ink cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              <div className="w-full max-w-4xl max-h-[78vh] overflow-y-auto px-1 sm:px-14">
                <MediaViewer
                  key={`lb-${activeItem.id}`}
                  item={activeItem}
                  projectTitle={projectTitle}
                  palette={palette}
                  accent={accent}
                  accentInk={accentInk}
                  cardStyle={cardStyle}
                  inLightbox
                />
              </div>

              {lightboxItems.length > 1 && (
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next media item"
                  className="absolute right-1 sm:right-2 z-20 flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-surface text-ink shadow-[3px_3px_0_#0A0A0A] hover:bg-accent hover:text-accent-ink cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* Bottom Caption */}
            <div
              className="w-full max-w-3xl pt-3 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              {activeItem.caption ? (
                <p className="text-xs sm:text-sm font-semibold text-surface/90">
                  {activeItem.caption}
                </p>
              ) : (
                <p className="font-mono text-[11px] text-surface/60">
                  Use arrow keys or swipe to browse · Esc to close
                </p>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
