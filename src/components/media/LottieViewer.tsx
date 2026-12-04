"use client";

import { useEffect, useRef, useState } from "react";
import type { MediaViewerProps } from "./types";
import { Maximize2, Pause, Play, Sparkles } from "lucide-react";

/**
 * Lottie animation viewer backed by lottie-web (dynamically imported client-side).
 * Supports play/pause and strictly respects prefers-reduced-motion (starts paused on frame 0).
 */
export function LottieViewer({
  item,
  projectTitle = "Animation",
  palette,
  accent,
  accentInk,
  cardStyle,
  inLightbox = false,
  onOpenLightbox,
}: MediaViewerProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<{
    play: () => void;
    pause: () => void;
    destroy: () => void;
  } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadLottie() {
      const container = hostRef.current;
      if (!container) return;
      setError(null);

      try {
        const [lottieModule, res] = await Promise.all([
          import("lottie-web"),
          fetch(item.url),
        ]);
        if (!res.ok) throw new Error("Could not fetch Lottie animation.");
        const animationData = (await res.json()) as Record<string, unknown>;
        if (cancelled || !hostRef.current) return;

        const reduced =
          typeof window !== "undefined" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        const lottie = lottieModule.default ?? lottieModule;
        container.innerHTML = "";
        const anim = lottie.loadAnimation({
          container,
          renderer: "svg",
          loop: true,
          autoplay: !reduced,
          animationData,
        });
        animRef.current = anim;
        setPlaying(!reduced);
      } catch {
        if (!cancelled) {
          setError("Could not load Lottie JSON animation.");
        }
      }
    }

    void loadLottie();

    return () => {
      cancelled = true;
      animRef.current?.destroy();
      animRef.current = null;
    };
  }, [item.url]);

  function togglePlay() {
    const anim = animRef.current;
    if (!anim) return;
    if (playing) {
      anim.pause();
      setPlaying(false);
    } else {
      anim.play();
      setPlaying(true);
    }
  }

  return (
    <div className="overflow-hidden" style={inLightbox ? undefined : cardStyle}>
      <div
        className="relative flex aspect-[16/10] w-full items-center justify-center p-6"
        style={{
          backgroundColor: palette.surfaceAlt,
          minHeight: inLightbox ? "58vh" : "260px",
        }}
      >
        <div
          ref={hostRef}
          role="img"
          aria-label={item.alt_text || `${projectTitle} Lottie animation`}
          className="h-full w-full max-h-[420px] max-w-[420px]"
        />

        {error && (
          <p
            className="absolute rounded-xl border-2 px-4 py-2 text-xs font-bold"
            style={{
              backgroundColor: palette.surface,
              color: palette.ink,
              borderColor: palette.border,
            }}
          >
            {error}
          </p>
        )}

        <div className="absolute left-3 bottom-3 flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? "Pause animation" : "Play animation"}
            className="folio-press inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold cursor-pointer"
            style={{
              backgroundColor: accent,
              color: accentInk,
              borderColor: palette.border,
              boxShadow: `2px 2px 0 ${palette.border}`,
            }}
          >
            {playing ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                Play
              </>
            )}
          </button>

          <span
            className="inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-extrabold"
            style={{
              backgroundColor: palette.surface,
              color: palette.ink,
              borderColor: palette.border,
            }}
          >
            <Sparkles className="h-3 w-3" />
            Lottie
          </span>
        </div>

        {!inLightbox && onOpenLightbox && (
          <button
            type="button"
            onClick={onOpenLightbox}
            aria-label="Open animation in lightbox"
            className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold cursor-pointer"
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
        <p
          className="border-t-2 px-5 py-3 text-xs font-medium"
          style={{ color: palette.muted, borderColor: `${palette.border}22` }}
        >
          {item.caption}
        </p>
      )}
    </div>
  );
}
