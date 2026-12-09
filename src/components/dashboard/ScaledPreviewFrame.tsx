"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface ScaledPreviewFrameProps {
  children: React.ReactNode;
  /** Optional max height (scrollable mode) or fixed viewport height (static landing embed) */
  maxHeightClass?: string;
  /**
   * When false (landing page embeds), disables inner scrolling so touch/wheel
   * never gets trapped inside the preview, clips cleanly to maxHeightClass, and
   * optionally shows a crisp bottom fade + link to the full demo.
   */
  interactiveScroll?: boolean;
  overlayHref?: string;
  overlayLabel?: string;
  className?: string;
}

const DESKTOP_TARGET_WIDTH = 1280;

/**
 * Renders a real 1280px desktop portfolio viewport and scales it proportionally
 * with CSS transform: scale() via ResizeObserver so the entire page width fits
 * cleanly inside the preview pane without native scrollbars or horizontal overflow.
 */
export function ScaledPreviewFrame({
  children,
  maxHeightClass = "max-h-[76vh]",
  interactiveScroll = true,
  overlayHref,
  overlayLabel = "Explore full live demo",
  className,
}: ScaledPreviewFrameProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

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
  }, []);

  useEffect(() => {
    if (!interactiveScroll) return;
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
  }, [children, interactiveScroll]);

  const availableWidth = Math.max(220, stageWidth || DESKTOP_TARGET_WIDTH);
  const scale =
    stageWidth > 0
      ? Math.min(1, Number((availableWidth / DESKTOP_TARGET_WIDTH).toFixed(4)))
      : 1;
  const scaledWidth = Math.round(DESKTOP_TARGET_WIDTH * scale);
  const scaledHeight = interactiveScroll
    ? Math.max(360, Math.ceil(contentHeight * scale))
    : undefined;

  return (
    <div
      ref={stageRef}
      data-preview-scale={Math.round(scale * 100)}
      className={cn(
        "folio-no-scrollbar relative w-full overflow-x-hidden bg-canvas/80",
        interactiveScroll ? "overflow-y-auto" : "overflow-hidden",
        maxHeightClass,
        className
      )}
    >
      <div className={cn("flex justify-center", !interactiveScroll && "h-full")}>
        <div
          className={cn(
            "relative overflow-hidden bg-canvas isolate",
            !interactiveScroll && "pointer-events-none select-none h-full"
          )}
          style={{
            width: `${scaledWidth}px`,
            ...(scaledHeight ? { height: `${scaledHeight}px` } : {}),
          }}
        >
          <div
            ref={contentRef}
            style={{
              width: `${DESKTOP_TARGET_WIDTH}px`,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          >
            {children}
          </div>
        </div>
      </div>

      {!interactiveScroll && overlayHref && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-center bg-gradient-to-t from-canvas via-canvas/70 to-transparent pt-14 pb-3.5 px-3">
          <Link
            href={overlayHref}
            className="pointer-events-auto folio-press inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-ink bg-surface px-4 py-1.5 text-xs font-extrabold text-ink shadow-[3px_3px_0_#0A0A0A] hover:bg-accent hover:text-accent-ink whitespace-nowrap"
          >
            {overlayLabel}
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        </div>
      )}
    </div>
  );
}
