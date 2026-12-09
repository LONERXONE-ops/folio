"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CURATED_ACCENTS,
  ensureAccessibleAccent,
} from "@/lib/design-config";
import { DEMO_PORTFOLIO } from "@/lib/demo-portfolio";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
import { ScaledPreviewFrame } from "@/components/dashboard/ScaledPreviewFrame";
import type { HeroVariant, PortfolioBundle, ThemeMode } from "@/types/folio";
import { ArrowUpRight, Check, Layers, Moon, Sun } from "lucide-react";

const SHOWCASE_ACCENTS = CURATED_ACCENTS.slice(0, 6);

/**
 * Interactive Studio Block Style Controls Showcase:
 * Renders the EXACT real Folio portfolio format (PortfolioView inside ScaledPreviewFrame)
 * so Appearance, Accent, Hero layout, and Corners transform the actual site live.
 */
export function PortfolioShowcase() {
  const [mode, setMode] = useState<ThemeMode>("light");
  const [heroVariant, setHeroVariant] = useState<HeroVariant>("full-bleed");
  const [accentHex, setAccentHex] = useState<string>("#FF5A36");
  const [corners, setCorners] = useState<"sharp" | "soft" | "round">("soft");

  const accentCheck = ensureAccessibleAccent(accentHex);

  const liveBundle: PortfolioBundle = useMemo(
    () => ({
      ...DEMO_PORTFOLIO,
      sections: DEMO_PORTFOLIO.sections.filter(
        (s) => s.type === "hero" || s.type === "featured_project"
      ),
      profile: {
        ...DEMO_PORTFOLIO.profile,
        mode,
        accent: accentCheck.accent,
        design: {
          appearance: mode,
          accent: accentCheck.accent,
          heroVariant,
          coverMode: "gradient",
          coverGradient:
            heroVariant === "full-bleed" ? "emerald-silk" : "accent-mesh",
          corners,
          showViews: false,
        },
      },
    }),
    [mode, accentCheck.accent, heroVariant, corners]
  );

  return (
    <div className="space-y-4">
      {/* Interactive Studio Block Style Controls Bar */}
      <div className="folio-card-sm p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedControl
            ariaLabel="Appearance mode"
            layout="wrap"
            size="sm"
            value={mode}
            onChange={setMode}
            options={[
              { value: "light", label: "Light", icon: <Sun className="h-3.5 w-3.5" /> },
              { value: "dark", label: "Dark", icon: <Moon className="h-3.5 w-3.5" /> },
            ]}
          />

          <SegmentedControl
            ariaLabel="Hero layout"
            layout="wrap"
            size="sm"
            value={heroVariant === "full-bleed" ? "full-bleed" : "light"}
            onChange={(v) => setHeroVariant(v)}
            options={[
              { value: "full-bleed", label: "Full-bleed", icon: <Layers className="h-3.5 w-3.5" /> },
              { value: "light", label: "Light card", icon: <Layers className="h-3.5 w-3.5" /> },
            ]}
          />

          <SegmentedControl
            ariaLabel="Corner style"
            layout="wrap"
            size="sm"
            value={corners}
            onChange={setCorners}
            options={[
              { value: "sharp", label: "Sharp" },
              { value: "soft", label: "Soft" },
              { value: "round", label: "Round" },
            ]}
          />
        </div>

        {/* Curated WCAG-safe Accent Swatches */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="Accent color presets">
            {SHOWCASE_ACCENTS.map((sw) => {
              const selected = accentHex.toLowerCase() === sw.hex.toLowerCase();
              const swInk = ensureAccessibleAccent(sw.hex).ink;
              return (
                <button
                  key={sw.hex}
                  type="button"
                  title={sw.name}
                  aria-label={`Accent ${sw.name}`}
                  aria-pressed={selected}
                  onClick={() => setAccentHex(sw.hex)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink cursor-pointer"
                  style={{ backgroundColor: sw.hex }}
                >
                  {selected && <Check className="h-4 w-4" style={{ color: swInk }} />}
                </button>
              );
            })}
          </div>

          <Link
            href={`/demo?mode=${mode}&hero=${heroVariant}`}
            className="inline-flex min-h-[44px] items-center gap-1 text-xs font-extrabold underline underline-offset-4 hover:opacity-75 whitespace-nowrap px-2"
          >
            Open full demo
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        </div>
      </div>

      {/* Live Preview Window — renders the EXACT real Folio site (PortfolioView) scaled cleanly */}
      <div className="folio-card overflow-hidden isolate">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink bg-surface-alt px-4 py-2.5 text-xs font-semibold text-muted">
          <div className="flex items-center gap-2">
            <span className="inline-flex gap-1.5" aria-hidden="true">
              <span
                className="h-2.5 w-2.5 rounded-full border border-ink"
                style={{ backgroundColor: accentCheck.accent }}
              />
              <span className="h-2.5 w-2.5 rounded-full border border-ink bg-surface" />
              <span className="h-2.5 w-2.5 rounded-full border border-ink bg-ink" />
            </span>
            <span className="ml-1 font-mono text-ink">folio / maya-lin</span>
          </div>
          <span className="rounded-full border border-ink bg-surface px-2.5 py-0.5 text-[11px] font-bold text-ink">
            Studio Block · {mode} · WCAG {accentCheck.ratio.toFixed(1)}:1
          </span>
        </div>

        <ScaledPreviewFrame
          interactiveScroll={false}
          maxHeightClass="h-[260px] sm:h-[400px] lg:h-[500px]"
          overlayHref={`/demo?mode=${mode}&hero=${heroVariant}`}
          overlayLabel="Open interactive demo"
        >
          <PortfolioView bundle={liveBundle} previewMode demoMode />
        </ScaledPreviewFrame>
      </div>
    </div>
  );
}
