"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface ScaledPreviewFrameProps {
  mode: "desktop" | "mobile";
  children: React.ReactNode;
  /** Optional max height of the scrollable preview stage */
  maxHeightClass?: string;
  /** Optional URL/label displayed in the device chrome bar */
  deviceLabel?: string;
  className?: string;
}

const DESKTOP_TARGET_WIDTH = 1280;
const MOBILE_TARGET_WIDTH = 375;

/**
 * Renders a real 1280px (desktop) or 375px (mobile) portfolio viewport and scales it
 * proportionally with CSS transform: scale() via ResizeObserver so the full width fits
 * cleanly inside any container without horizontal scrolling or native scrollbars.
 * All interactive elements inside the frame remain clickable and keyboard accessible.
 */
export function ScaledPreviewFrame({
  mode,
  children,
  maxHeightClass = "max-h-[76vh]",
  deviceLabel,
  className,
}: ScaledPreviewFrameProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const targetWidth = mode === "mobile" ? MOBILE_TARGET_WIDTH : DESKTOP_TARGET_WIDTH;
  const horizontalPadding = mode === "mobile" ? 28 : 16;

  const [stageWidth, setStageWidth] = useState<number>(0);
  const [contentHeight, setContentHeight] = useState<number>(820);

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const updateStage = () => {
      const rect = stageEl.getBoundingClientRect();
      if (rect.width > 0) setStageWidth(rect.width);
    };
    updateStage();

    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width && width > 0) setStageWidth(width);
    });
    ro.observe(stageEl);
    return () => ro.disconnect();
  }, [mode]);

  useEffect(() => {
    const contentEl = contentRef.current;
    if (!contentEl) return;

    const updateHeight = () => {
      const h = contentEl.scrollHeight;
      if (h > 0) setContentHeight(h);
    };
    updateHeight();

    const ro = new ResizeObserver(() => updateHeight());
    ro.observe(contentEl);
    return () => ro.disconnect();
  }, [mode, children]);

  const availableWidth = Math.max(220, (stageWidth || targetWidth) - horizontalPadding);
  const scale =
    stageWidth > 0 ? Math.min(1, Number((availableWidth / targetWidth).toFixed(4))) : 1;
  const scaledWidth = Math.round(targetWidth * scale);
  const scaledHeight = Math.max(360, Math.ceil(contentHeight * scale));
  const scalePct = Math.round(scale * 100);

  return (
    <div
      ref={stageRef}
      data-preview-mode={mode}
      data-preview-scale={scalePct}
      className={cn(
        "folio-no-scrollbar relative w-full overflow-y-auto overflow-x-hidden bg-canvas/80",
        mode === "mobile" ? "px-3.5 py-4" : "p-2",
        maxHeightClass,
        className
      )}
    >
      <div className="mb-2 flex items-center justify-between gap-2 px-1 text-[11px] font-bold text-muted">
        <span className="truncate font-mono">
          {deviceLabel ?? (mode === "mobile" ? "Mobile device · 375px" : "Desktop · 1280px")}
        </span>
        <span className="shrink-0 rounded-full border border-ink/25 bg-surface px-2 py-0.5 font-mono text-[10px] font-extrabold tabular-nums text-ink">
          {targetWidth}px · {scalePct}%
        </span>
      </div>

      <div className="flex justify-center">
        {mode === "mobile" ? (
          <div
            className="overflow-hidden rounded-[28px] border-[3px] border-ink bg-ink p-1.5 shadow-[5px_5px_0_#0A0A0A] isolate"
            style={{ width: `${scaledWidth + 18}px` }}
          >
            {/* Subtle phone speaker/pill bezel */}
            <div
              aria-hidden="true"
              className="mx-auto mb-1.5 h-1.5 w-14 rounded-full bg-surface/35"
            />
            <div
              className="relative overflow-hidden rounded-[20px] bg-canvas"
              style={{
                width: `${scaledWidth}px`,
                height: `${scaledHeight}px`,
              }}
            >
              <div
                ref={contentRef}
                style={{
                  width: `${targetWidth}px`,
                  transform: `scale(${scale})`,
                  transformOrigin: "top left",
                }}
              >
                {children}
              </div>
            </div>
          </div>
        ) : (
          <div
            className="relative overflow-hidden rounded-[18px] border-2 border-ink bg-canvas shadow-[4px_4px_0_#0A0A0A] isolate"
            style={{
              width: `${scaledWidth}px`,
              height: `${scaledHeight}px`,
            }}
          >
            <div
              ref={contentRef}
              style={{
                width: `${targetWidth}px`,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
            >
              {children}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
