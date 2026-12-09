"use client";

import { useEffect, useRef, useState } from "react";
import {
  getCloudinaryVideoPosterUrl,
  getCloudinaryVideoUrl,
} from "@/lib/media-url";
import { formatDuration } from "@/lib/media/kinds";
import type { MediaViewerProps } from "./types";
import {
  ChevronDown,
  ChevronUp,
  Maximize2,
  Play,
  Repeat,
  Volume2,
  VolumeX,
} from "lucide-react";

/**
 * Video viewer for uploaded MP4/WebM clips (transcoded via Cloudinary).
 * Poster-first facade before playback; never autoplays with sound.
 * Supports optional muted loop clips while respecting prefers-reduced-motion.
 */
export function VideoViewer({
  item,
  projectTitle = "Project",
  palette,
  accent,
  accentInk,
  cardStyle,
  inLightbox = false,
  onOpenLightbox,
}: MediaViewerProps) {
  const mutedLoop = Boolean(item.metadata?.muted_loop);
  const [activated, setActivated] = useState(inLightbox);
  const [userClickedPlay, setUserClickedPlay] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [isMuted, setIsMuted] = useState(mutedLoop);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    if (mutedLoop && !mq.matches) {
      setActivated(true);
    }
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [mutedLoop]);

  const videoSrc = getCloudinaryVideoUrl(item.url) ?? item.url;
  const posterSrc =
    item.poster_url || getCloudinaryVideoPosterUrl(item.url) || undefined;
  const allowMutedAutoplay = mutedLoop && !reducedMotion;

  return (
    <div className="overflow-hidden" style={inLightbox ? undefined : cardStyle}>
      <div
        className="relative aspect-video w-full overflow-hidden"
        style={{ backgroundColor: "#0A0A0A" }}
      >
        {!activated ? (
          <button
            type="button"
            onClick={() => {
              setUserClickedPlay(true);
              setVideoError(false);
              setActivated(true);
            }}
            aria-label={`Play video: ${item.alt_text || projectTitle}`}
            className="group relative flex h-full w-full items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {posterSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={posterSrc}
                alt={item.alt_text || `${projectTitle} video poster`}
                loading="lazy"
                className="h-full w-full object-cover opacity-85 transition-opacity group-hover:opacity-100"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-surface/80">
                <span className="font-mono text-xs font-extrabold uppercase tracking-widest">
                  VIDEO CLIP
                </span>
                <span className="text-sm font-bold text-surface">
                  {item.alt_text || projectTitle}
                </span>
              </div>
            )}

            <span
              className="folio-press absolute flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-ink"
              style={{
                backgroundColor: accent,
                color: accentInk,
                boxShadow: "4px 4px 0 #0A0A0A",
              }}
            >
              <Play className="h-7 w-7 fill-current ml-0.5" />
            </span>

            {item.duration_seconds ? (
              <span className="absolute right-3 bottom-3 rounded-lg border border-surface/30 bg-black/80 px-2.5 py-1 font-mono text-xs font-bold text-surface tabular-nums">
                {formatDuration(item.duration_seconds)}
              </span>
            ) : null}
          </button>
        ) : videoError ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-surface">
            <p className="text-sm font-extrabold">Video preview unavailable</p>
            <a
              href={videoSrc}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border-2 border-surface/50 px-3.5 py-2 text-xs font-bold hover:bg-white/10"
            >
              Open video file directly
            </a>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              src={videoSrc}
              poster={posterSrc}
              controls
              playsInline
              preload="auto"
              muted={allowMutedAutoplay || isMuted}
              autoPlay={allowMutedAutoplay || userClickedPlay}
              loop={mutedLoop}
              onError={() => setVideoError(true)}
              aria-label={item.alt_text || `${projectTitle} video`}
              className="h-full w-full object-contain bg-black"
            />
            {mutedLoop && (
              <div className="absolute left-3 top-3 flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-surface/30 bg-black/80 px-2.5 py-1 text-[11px] font-bold text-surface">
                  <Repeat className="h-3 w-3" />
                  Loop
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const next = !isMuted;
                    setIsMuted(next);
                    if (videoRef.current) videoRef.current.muted = next;
                  }}
                  aria-label={isMuted ? "Unmute video" : "Mute video"}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-surface/30 bg-black/80 text-surface cursor-pointer"
                >
                  {isMuted ? (
                    <VolumeX className="h-3.5 w-3.5" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {(item.caption || item.transcript || (!inLightbox && onOpenLightbox)) && !inLightbox && (
        <div
          className="border-t-2 px-5 py-3 space-y-2"
          style={{
            borderColor: `${palette.border}22`,
            backgroundColor: palette.surface,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            {item.caption ? (
              <p className="text-xs font-medium" style={{ color: palette.muted }}>
                {item.caption}
              </p>
            ) : (
              <span />
            )}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {item.transcript && (
                <button
                  type="button"
                  onClick={() => setShowTranscript((v) => !v)}
                  aria-expanded={showTranscript}
                  className="inline-flex min-h-[44px] items-center gap-1 px-2 text-xs font-extrabold whitespace-nowrap underline underline-offset-4 cursor-pointer"
                  style={{ color: palette.ink }}
                >
                  Transcript
                  {showTranscript ? (
                    <ChevronUp className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                  )}
                </button>
              )}
              {onOpenLightbox && (
                <button
                  type="button"
                  onClick={onOpenLightbox}
                  aria-label="Open video in lightbox"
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
            </div>
          </div>
          {showTranscript && item.transcript && (
            <p
              className="rounded-xl border p-3 text-xs leading-relaxed whitespace-pre-line"
              style={{
                backgroundColor: palette.surfaceAlt,
                borderColor: `${palette.border}33`,
                color: palette.ink,
              }}
            >
              {item.transcript}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
