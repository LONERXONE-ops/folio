"use client";

import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import { Check, Pipette } from "lucide-react";
import { contrastRatio, CURATED_ACCENTS, ensureAccessibleAccent } from "@/lib/design-config";
import { cn } from "@/lib/utils";

const EXTENDED_SWATCHES = [
  ...CURATED_ACCENTS.map((c) => ({ hex: c.hex, name: c.name })),
  { hex: "#141412", name: "Charcoal" },
  { hex: "#1E293B", name: "Slate Night" },
  { hex: "#064E3B", name: "Deep Forest" },
  { hex: "#3B0764", name: "Deep Plum" },
  { hex: "#F5F5F2", name: "Warm Ivory" },
  { hex: "#FEF3C7", name: "Buttercream" },
] as const;

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

export interface ColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
  ariaLabel: string;
  presets?: ReadonlyArray<{ hex: string; name: string }>;
  showContrast?: boolean;
  className?: string;
}

/**
 * Custom Studio Block Color Picker built on Radix UI Popover.
 * Replaces native browser color inputs with preset swatches, hex input, and WCAG AA contrast readout.
 */
export function ColorPicker({
  value,
  onChange,
  ariaLabel,
  presets = EXTENDED_SWATCHES,
  showContrast = true,
  className,
}: ColorPickerProps) {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(value);

  React.useEffect(() => {
    setDraft(value);
  }, [value]);

  const validHex = HEX_RE.test(value.trim()) ? value.trim().toUpperCase() : "#0A0A0A";
  const blackRatio = contrastRatio(validHex, "#0A0A0A");
  const whiteRatio = contrastRatio(validHex, "#FFFFFF");
  const bestRatio = Math.max(blackRatio, whiteRatio);
  const bestInk = blackRatio >= whiteRatio ? "#0A0A0A" : "#FFFFFF";
  const passesAA = bestRatio >= 4.5;

  function handleHexInput(raw: string) {
    const cleaned = raw.startsWith("#") ? raw : `#${raw}`;
    setDraft(cleaned);
    if (HEX_RE.test(cleaned)) {
      onChange(cleaned.toUpperCase());
    }
  }

  return (
    <div className={cn("flex items-center gap-2 min-w-0", className)}>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button
            type="button"
            aria-label={ariaLabel}
            className="flex h-11 w-12 shrink-0 items-center justify-center rounded-[12px] border-2 border-ink shadow-[2px_2px_0_var(--folio-shadow)] cursor-pointer transition-transform active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            style={{ backgroundColor: validHex, color: bestInk }}
          >
            <Pipette className="h-4 w-4" />
          </button>
        </Popover.Trigger>

        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={8}
            collisionPadding={12}
            className="z-[90] w-[min(300px,calc(100vw-24px))] rounded-[18px] border-2 border-ink bg-surface p-4 text-ink shadow-[6px_6px_0_var(--folio-shadow)] space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-muted">
                Pick a color
              </span>
              {showContrast && (
                <span
                  className="rounded-full border border-ink px-2 py-0.5 text-[11px] font-extrabold tabular-nums"
                  style={{ backgroundColor: validHex, color: bestInk }}
                >
                  {bestRatio.toFixed(1)}:1 {passesAA ? "AA" : "Low"}
                </span>
              )}
            </div>

            <div className="grid grid-cols-6 gap-2">
              {presets.map((sw) => {
                const selected = validHex === sw.hex.toUpperCase();
                const swInk = ensureAccessibleAccent(sw.hex).ink;
                return (
                  <button
                    key={sw.hex}
                    type="button"
                    title={`${sw.name} (${sw.hex})`}
                    aria-label={`Choose ${sw.name}`}
                    onClick={() => {
                      onChange(sw.hex.toUpperCase());
                      setDraft(sw.hex.toUpperCase());
                    }}
                    className="flex h-10 w-full items-center justify-center rounded-xl border-2 border-ink cursor-pointer transition-transform hover:-translate-y-0.5"
                    style={{ backgroundColor: sw.hex }}
                  >
                    {selected && <Check className="h-4 w-4" style={{ color: swInk }} />}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5 pt-2 border-t-2 border-ink/15">
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-muted">
                Custom HEX
              </label>
              <input
                type="text"
                value={draft}
                onChange={(e) => handleHexInput(e.target.value)}
                maxLength={7}
                placeholder="#FF5A36"
                className="w-full min-h-[44px] rounded-[12px] border-2 border-ink bg-white px-3 py-2 font-mono text-sm font-bold text-[#0A0A0A] focus-visible:outline-2 focus-visible:outline-ink"
              />
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      <input
        type="text"
        aria-label={`${ariaLabel} hex value`}
        value={draft}
        onChange={(e) => handleHexInput(e.target.value)}
        maxLength={7}
        placeholder="#FF5A36"
        className="w-full min-h-[44px] min-w-0 flex-1 rounded-[14px] border-2 border-ink bg-white px-3.5 py-2 font-mono text-sm font-bold text-[#0A0A0A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      />
    </div>
  );
}
