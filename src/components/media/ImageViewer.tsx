"use client";

import { useCallback, useRef, useState } from "react";
import { getCloudinaryUrl } from "@/lib/media-url";
import type { MediaViewerProps } from "./types";
import { Maximize2, MoveHorizontal } from "lucide-react";

/**
 * Image viewer supporting responsive Cloudinary URLs, blur placeholder backdrop,
 * animated GIF/WebP, safe <img>-only SVG rendering (never inlined), and
 * interactive Before/After draggable comparison slider when metadata.compare_url is set.
 */
export function ImageViewer({
  item,
  projectTitle = "Project",
  palette,
  accent,
  accentInk,
  cardStyle,
  inLightbox = false,
  onOpenLightbox,
}: MediaViewerProps) {
  const [loaded, setLoaded] = useState(false);
  const [sliderPos, setSliderPos] = useState(50);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const resolvedUrl = getCloudinaryUrl(item.url, "gallery") ?? item.url;
  const blurUrl = getCloudinaryUrl(item.url, "blur");
  const compareUrl =
    typeof item.metadata?.compare_url === "string" && item.metadata.compare_url.trim()
      ? getCloudinaryUrl(item.metadata.compare_url, "gallery") ?? item.metadata.compare_url
      : null;

  const beforeLabel =
    typeof item.metadata?.before_label === "string" && item.metadata.before_label.trim()
      ? item.metadata.before_label
      : "Before";
  const afterLabel =
    typeof item.metadata?.after_label === "string" && item.metadata.after_label.trim()
      ? item.metadata.after_label
      : "After";

  const updateSliderFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPos(Math.max(2, Math.min(98, Math.round(pct))));
  }, []);

  const aspectStyle: React.CSSProperties | undefined =
    item.width && item.height && !inLightbox
      ? { aspectRatio: `${item.width} / ${item.height}` }
      : undefined;

  // Before / After Draggable Comparison Slider
  if (compareUrl) {
    return (
      <figure className="overflow-hidden" style={inLightbox ? undefined : cardStyle}>
        <div
          ref={containerRef}
          className="relative select-none overflow-hidden touch-none"
          style={{
            backgroundColor: palette.surfaceAlt,
            ...(aspectStyle ?? { aspectRatio: "16 / 10" }),
          }}
          onPointerDown={(e) => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateSliderFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            updateSliderFromClientX(e.clientX);
          }}
          onPointerUp={() => {
            draggingRef.current = false;
          }}
        >
          {/* After image (base layer) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={compareUrl}
            alt={
              typeof item.metadata?.compare_alt === "string" && item.metadata.compare_alt
                ? item.metadata.compare_alt
                : `${afterLabel} — ${item.alt_text || projectTitle}`
            }
            loading={inLightbox ? "eager" : "lazy"}
            draggable={false}
            className="h-full w-full object-cover"
          />

          {/* Before image (clipped overlay) */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolvedUrl}
              alt={`${beforeLabel} — ${item.alt_text || projectTitle}`}
              loading={inLightbox ? "eager" : "lazy"}
              draggable={false}
              className="h-full w-full object-cover"
            />
          </div>

          {/* Labels */}
          <span
            className="pointer-events-none absolute left-3 top-3 rounded-full border-2 px-2.5 py-0.5 text-[11px] font-extrabold"
            style={{
              backgroundColor: palette.surface,
              color: palette.ink,
              borderColor: palette.border,
            }}
          >
            {beforeLabel}
          </span>
          <span
            className="pointer-events-none absolute right-3 top-3 rounded-full border-2 px-2.5 py-0.5 text-[11px] font-extrabold"
            style={{
              backgroundColor: accent,
              color: accentInk,
              borderColor: palette.border,
            }}
          >
            {afterLabel}
          </span>

          {/* Vertical divider + keyboard-operable handle */}
          <div
            className="pointer-events-none absolute inset-y-0 w-0.5"
            style={{
              left: `${sliderPos}%`,
              backgroundColor: palette.border,
            }}
          />
          <div
            role="slider"
            tabIndex={0}
            aria-label={`Compare ${beforeLabel} and ${afterLabel}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={sliderPos}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") {
                e.preventDefault();
                setSliderPos((p) => Math.max(0, p - 5));
              } else if (e.key === "ArrowRight") {
                e.preventDefault();
                setSliderPos((p) => Math.min(100, p + 5));
              }
            }}
            style={{
              left: `${sliderPos}%`,
              backgroundColor: accent,
              color: accentInk,
              borderColor: palette.border,
              boxShadow: `2px 2px 0 ${palette.border}`,
            }}
            className="absolute top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border-2 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <MoveHorizontal className="h-4 w-4" />
          </div>

          {!inLightbox && onOpenLightbox && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenLightbox();
              }}
              aria-label="Open comparison in lightbox"
              className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold cursor-pointer"
              style={{
                backgroundColor: palette.surface,
                color: palette.ink,
                borderColor: palette.border,
                boxShadow: `2px 2px 0 ${palette.border}`,
              }}
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Expand
            </button>
          )}
        </div>

        {item.caption && !inLightbox && (
          <figcaption
            className="border-t-2 px-5 py-3 text-xs font-medium"
            style={{ color: palette.muted, borderColor: `${palette.border}22` }}
          >
            {item.caption}
          </figcaption>
        )}
      </figure>
    );
  }

  // Standard responsive image (JPG, PNG, WebP, AVIF, animated GIF, or safe <img> SVG)
  const imageNode = (
    <div
      className="relative overflow-hidden"
      style={{
        backgroundColor: palette.surfaceAlt,
        ...(aspectStyle ?? {}),
        ...(blurUrl && !loaded && blurUrl !== resolvedUrl
          ? {
              backgroundImage: `url(${blurUrl})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
          : {}),
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={resolvedUrl}
        alt={item.alt_text || projectTitle}
        width={item.width ?? undefined}
        height={item.height ?? undefined}
        loading={inLightbox ? "eager" : "lazy"}
        onLoad={() => setLoaded(true)}
        className={
          inLightbox
            ? "max-h-[74vh] w-auto max-w-full mx-auto object-contain"
            : "w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.015]"
        }
      />
    </div>
  );

  if (inLightbox) {
    return (
      <div className="flex items-center justify-center rounded-[18px] border-2 border-surface overflow-hidden bg-surface">
        {imageNode}
      </div>
    );
  }

  return (
    <figure className="group relative overflow-hidden" style={cardStyle}>
      {onOpenLightbox ? (
        <button
          type="button"
          onClick={onOpenLightbox}
          aria-label={`Open image in lightbox: ${item.alt_text || projectTitle}`}
          className="relative block w-full cursor-zoom-in text-left focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {imageNode}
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
      ) : (
        imageNode
      )}

      {item.caption && (
        <figcaption
          className="border-t-2 px-5 py-3 text-xs font-medium"
          style={{ color: palette.muted, borderColor: `${palette.border}22` }}
        >
          {item.caption}
        </figcaption>
      )}
    </figure>
  );
}
