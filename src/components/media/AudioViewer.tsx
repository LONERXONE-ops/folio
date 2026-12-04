"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatDuration } from "@/lib/media/kinds";
import type { MediaViewerProps } from "./types";
import {
  ChevronDown,
  ChevronUp,
  Maximize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";

const DEFAULT_WAVEFORM = [
  24, 42, 65, 38, 80, 92, 54, 70, 88, 45, 62, 95, 76, 40, 58, 84, 68, 50, 90,
  72, 46, 60, 78, 52, 34, 66, 82, 48, 36, 54, 74, 42,
];

/**
 * Styled Studio Block audio player for MP3, WAV, M4A, and OGG.
 * Keyboard-operable play/pause, scrubber, interactive waveform bars, volume,
 * and optional transcript panel.
 */
export function AudioViewer({
  item,
  projectTitle = "Audio",
  palette,
  accent,
  accentInk,
  cardStyle,
  inLightbox = false,
  onOpenLightbox,
}: MediaViewerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState<number>(item.duration_seconds ?? 0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);

  const waveformBars = useMemo<number[]>(() => {
    const raw = item.metadata?.waveform;
    if (Array.isArray(raw) && raw.length >= 8) {
      return raw
        .slice(0, 48)
        .map((n) => Math.max(15, Math.min(100, Number(n) || 30)));
    }
    return DEFAULT_WAVEFORM;
  }, [item.metadata?.waveform]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const onTime = () => setCurrentTime(el.currentTime || 0);
    const onMeta = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) {
        setDuration(el.duration);
      }
    };
    const onEnded = () => setPlaying(false);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("ended", onEnded);
    return () => {
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("ended", onEnded);
    };
  }, []);

  async function togglePlay() {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      try {
        await el.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  }

  function seekTo(nextSec: number) {
    const el = audioRef.current;
    if (!el || !duration) return;
    const clamped = Math.max(0, Math.min(duration, nextSec));
    el.currentTime = clamped;
    setCurrentTime(clamped);
  }

  const progressRatio = duration > 0 ? currentTime / duration : 0;

  return (
    <div
      className="p-5 sm:p-6 space-y-4"
      style={{
        ...(inLightbox
          ? {
              backgroundColor: palette.surface,
              color: palette.ink,
              border: `2px solid ${palette.border}`,
              borderRadius: "22px",
            }
          : cardStyle),
      }}
    >
      <audio ref={audioRef} src={item.url} preload="metadata" />

      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? "Pause audio" : "Play audio"}
            className="folio-press flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 cursor-pointer"
            style={{
              backgroundColor: accent,
              color: accentInk,
              borderColor: palette.border,
              boxShadow: `3px 3px 0 ${palette.border}`,
            }}
          >
            {playing ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : (
              <Play className="h-5 w-5 fill-current ml-0.5" />
            )}
          </button>

          <div className="min-w-0">
            <p className="truncate text-base font-extrabold">
              {item.alt_text || `${projectTitle} — Audio`}
            </p>
            {item.caption && (
              <p className="truncate text-xs mt-0.5" style={{ color: palette.muted }}>
                {item.caption}
              </p>
            )}
          </div>
        </div>

        {!inLightbox && onOpenLightbox && (
          <button
            type="button"
            onClick={onOpenLightbox}
            aria-label="Open audio player in lightbox"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 cursor-pointer"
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

      {/* Interactive waveform bars */}
      <div
        className="flex h-12 items-end gap-1 rounded-[14px] border-2 px-3 py-2"
        style={{
          backgroundColor: palette.surfaceAlt,
          borderColor: palette.border,
        }}
        aria-hidden="true"
      >
        {waveformBars.map((heightPct, idx) => {
          const barRatio = idx / waveformBars.length;
          const active = barRatio <= progressRatio;
          return (
            <button
              key={idx}
              type="button"
              tabIndex={-1}
              onClick={() => seekTo((idx / waveformBars.length) * (duration || 1))}
              className="flex-1 rounded-full transition-colors cursor-pointer"
              style={{
                height: `${heightPct}%`,
                backgroundColor: active ? accent : palette.muted,
                opacity: active ? 1 : 0.45,
              }}
            />
          );
        })}
      </div>

      {/* Accessible scrubber + time + volume controls */}
      <div className="flex flex-wrap items-center gap-3">
        <span
          className="font-mono text-xs font-bold tabular-nums min-w-[40px]"
          style={{ color: palette.muted }}
        >
          {formatDuration(currentTime)}
        </span>

        <input
          type="range"
          min={0}
          max={duration || 100}
          step={0.5}
          value={Math.min(currentTime, duration || 100)}
          onChange={(e) => seekTo(Number(e.target.value))}
          aria-label="Audio playback position"
          className="flex-1 min-w-[120px] accent-ink cursor-pointer"
        />

        <span
          className="font-mono text-xs font-bold tabular-nums min-w-[40px] text-right"
          style={{ color: palette.muted }}
        >
          {formatDuration(duration)}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const next = !muted;
              setMuted(next);
              if (audioRef.current) audioRef.current.muted = next;
            }}
            aria-label={muted ? "Unmute audio" : "Mute audio"}
            className="flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer"
            style={{
              backgroundColor: palette.surfaceAlt,
              borderColor: palette.border,
              color: palette.ink,
            }}
          >
            {muted || volume === 0 ? (
              <VolumeX className="h-3.5 w-3.5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              setMuted(v === 0);
              if (audioRef.current) {
                audioRef.current.volume = v;
                audioRef.current.muted = v === 0;
              }
            }}
            aria-label="Audio volume"
            className="w-16 accent-ink cursor-pointer"
          />
        </div>
      </div>

      {item.transcript && (
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            aria-expanded={showTranscript}
            className="inline-flex items-center gap-1 text-xs font-extrabold underline underline-offset-4 cursor-pointer"
            style={{ color: palette.ink }}
          >
            Transcript &amp; notes
            {showTranscript ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
          {showTranscript && (
            <p
              className="mt-2 rounded-xl border p-3 text-xs leading-relaxed whitespace-pre-line"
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
