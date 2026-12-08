"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  badge?: string | number;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  /** Visual emphasis for the selected option */
  tone?: "ink" | "accent";
  /**
   * "grid" uses CSS auto-fit minmax so options share equal width and automatically
   * drop to fewer columns before any label can clip.
   * "wrap" uses flexible equal-height wrapping pills for variable-length tab/filter sets.
   */
  layout?: "grid" | "wrap";
  /** Minimum column width (px) in grid mode before auto-wrapping onto additional rows */
  minItemWidth?: number;
  /** Render inside a framed Studio Block pill tray */
  framed?: boolean;
  /** Use "tablist" for view tabs, "group" (default) for toggle option groups */
  roleMode?: "group" | "tablist";
  size?: "sm" | "md";
  className?: string;
}

/**
 * Shared Studio Block SegmentedControl / OptionGroup:
 * - Labels NEVER clip or truncate (auto-fit grid + multi-line wrapping fallback)
 * - Minimum 44px tap target on every option
 * - Equal visual weight across all options
 * - Works cleanly at 320px, Light & Dark themes, and up to 200% browser zoom
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  tone = "ink",
  layout = "grid",
  minItemWidth = 96,
  framed = false,
  roleMode = "group",
  size = "md",
  className,
}: SegmentedControlProps<T>) {
  const isTablist = roleMode === "tablist";

  // Guarantee the grid column minimum can hold the longest whole word without mid-word splitting
  const longestWordLen = Math.max(
    0,
    ...options.flatMap((o) =>
      o.label
        .trim()
        .split(/\s+/)
        .map((w) => w.length)
    )
  );
  const hasIcon = options.some((o) => Boolean(o.icon));
  const hasBadge = options.some((o) => o.badge !== undefined);
  const autoMinWidth = Math.max(
    minItemWidth,
    longestWordLen * 8 + 30 + (hasIcon ? 20 : 0) + (hasBadge ? 26 : 0)
  );

  const containerStyle: React.CSSProperties | undefined =
    layout === "grid"
      ? {
          gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${autoMinWidth}px), 1fr))`,
        }
      : undefined;

  return (
    <div
      role={isTablist ? "tablist" : "group"}
      aria-label={ariaLabel}
      data-folio-control="segmented"
      style={containerStyle}
      className={cn(
        layout === "grid" ? "grid gap-2" : "flex flex-wrap gap-2",
        framed &&
          "rounded-[18px] border-2 border-ink bg-surface p-1.5 shadow-[4px_4px_0_var(--folio-shadow)]",
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            disabled={opt.disabled}
            role={isTablist ? "tab" : undefined}
            aria-selected={isTablist ? active : undefined}
            aria-pressed={!isTablist ? active : undefined}
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-[12px] border-2 px-2.5 py-2 text-center font-extrabold leading-snug whitespace-normal break-normal transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
              size === "sm" ? "text-xs" : "text-xs sm:text-[13px]",
              layout === "wrap" && "flex-1 basis-auto",
              active
                ? tone === "accent"
                  ? "border-ink bg-accent text-accent-ink shadow-[2px_2px_0_var(--folio-shadow)]"
                  : "border-ink bg-ink text-surface shadow-[2px_2px_0_var(--folio-accent)]"
                : framed
                  ? "border-transparent bg-transparent text-ink hover:border-ink/30 hover:bg-surface-alt"
                  : "border-ink bg-surface text-ink hover:bg-surface-alt"
            )}
          >
            {opt.icon && (
              <span className="shrink-0 inline-flex items-center" aria-hidden="true">
                {opt.icon}
              </span>
            )}
            <span className="min-w-0 break-normal">{opt.label}</span>
            {opt.badge !== undefined && (
              <span
                className={cn(
                  "shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums leading-none",
                  active
                    ? "border-current/30 bg-white/15"
                    : "border-ink/25 bg-surface-alt text-ink"
                )}
              >
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export const OptionGroup = SegmentedControl;
