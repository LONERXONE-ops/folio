"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface ScaledPreviewFrameProps {
  children: React.ReactNode;
  /** Optional max height of the scrollable preview stage */
  maxHeightClass?: string;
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
  }, [children]);

  const availableWidth = Math.max(220, stageWidth || DESKTOP_TARGET_WIDTH);
  const scale =
    stageWidth > 0
      ? Math.min(1, Number((availableWidth / DESKTOP_TARGET_WIDTH).toFixed(4)))
      : 1;
  const scaledWidth = Math.round(DESKTOP_TARGET_WIDTH * scale);
  const scaledHeight = Math.max(360, Math.ceil(contentHeight * scale));

  return (
    <div
      ref={stageRef}
      data-preview-scale={Math.round(scale * 100)}
      className={cn(
        "folio-no-scrollbar relative w-full overflow-y-auto overflow-x-hidden bg-canvas/80",
        maxHeightClass,
        className
      )}
    >
      <div className="flex justify-center">
        <div
          className="relative overflow-hidden bg-canvas isolate"
          style={{
            width: `${scaledWidth}px`,
            height: `${scaledHeight}px`,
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
    </div>
  );
}
