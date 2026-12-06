"use client";

import { useState } from "react";
import Link from "next/link";
import { STUDIO_THEME } from "@/lib/constants";
import {
  CURATED_ACCENTS,
  ensureAccessibleAccent,
} from "@/lib/design-config";
import { DEMO_PORTFOLIO } from "@/lib/demo-portfolio";
import { cn } from "@/lib/utils";
import { HeroCard } from "@/components/cards/HeroCard";
import { FeaturedProjectCard } from "@/components/cards/FeaturedProjectCard";
import type { HeroVariant, ThemeMode } from "@/types/folio";
import {
  ArrowUpRight,
  Check,
  Layers,
  Moon,
  Sun,
} from "lucide-react";

const HEADING_STYLE: React.CSSProperties = {
  fontFamily: "var(--font-bricolage), system-ui, sans-serif",
};

const SHOWCASE_ACCENTS = CURATED_ACCENTS.slice(0, 6);

/**
 * Interactive Studio Block Style Controls Showcase (NOT a multi-theme grid):
 * Demonstrates Appearance, WCAG-safe Accent, Hero layout, and Corner radius
 * transforming the exact shared HeroCard + FeaturedProjectCard live.
 */
export function PortfolioShowcase() {
  const [mode, setMode] = useState<ThemeMode>("light");
  const [heroVariant, setHeroVariant] = useState<HeroVariant>("light");
  const [accentHex, setAccentHex] = useState<string>("#FF5A36");
  const [corners, setCorners] = useState<"sharp" | "soft" | "round">("soft");

  const palette = mode === "dark" ? STUDIO_THEME.dark : STUDIO_THEME.light;
  const accentCheck = ensureAccessibleAccent(accentHex);

  const featuredProject =
    DEMO_PORTFOLIO.projects.find((p) => p.featured) ?? DEMO_PORTFOLIO.projects[0];
  const heroSection = DEMO_PORTFOLIO.sections.find((s) => s.type === "hero");

  const radiusVal =
    corners === "sharp" ? "8px" : corners === "round" ? "30px" : "22px";

  const dotColor =
    mode === "dark" ? "rgba(245,245,242,0.08)" : "rgba(10,10,10,0.09)";

  return (
    <div className="space-y-4">
      {/* Interactive Studio Block Style Controls Bar */}
      <div className="folio-card-sm p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Light / Dark */}
          {(["light", "dark"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={cn(
                "inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border-2 border-ink px-3.5 text-xs font-extrabold whitespace-nowrap cursor-pointer transition-all",
                mode === m
                  ? "bg-ink text-surface shadow-[3px_3px_0_#FF5A36]"
                  : "bg-white text-ink hover:bg-surface-alt"
              )}
            >
              {m === "light" ? (
                <Sun className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Moon className="h-3.5 w-3.5 shrink-0" />
              )}
              {m === "light" ? "Light" : "Dark"}
            </button>
          ))}

          {/* Hero layout */}
          {(
            [
              { id: "light", label: "Light card" },
              { id: "full-bleed", label: "Full-bleed" },
            ] as const
          ).map((hv) => (
            <button
              key={hv.id}
              type="button"
              aria-pressed={heroVariant === hv.id}
              onClick={() => setHeroVariant(hv.id)}
              className={cn(
                "inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border-2 border-ink px-3.5 text-xs font-extrabold whitespace-nowrap cursor-pointer transition-all",
                heroVariant === hv.id
                  ? "bg-ink text-surface shadow-[3px_3px_0_#FF5A36]"
                  : "bg-white text-ink hover:bg-surface-alt"
              )}
            >
              <Layers className="h-3.5 w-3.5 shrink-0" />
              {hv.label}
            </button>
          ))}

          {/* Corners */}
          <div className="inline-flex rounded-[12px] border-2 border-ink bg-canvas p-0.5 gap-0.5">
            {(["sharp", "soft", "round"] as const).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={corners === c}
                onClick={() => setCorners(c)}
                className={cn(
                  "min-h-[40px] rounded-[9px] px-2.5 text-xs font-extrabold capitalize whitespace-nowrap cursor-pointer",
                  corners === c ? "bg-ink text-surface" : "text-ink hover:bg-surface"
                )}
              >
                {c}
              </button>
            ))}
          </div>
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
            className="inline-flex min-h-[44px] items-center gap-1 px-2 text-xs sm:text-sm font-extrabold text-ink whitespace-nowrap underline decoration-2 underline-offset-4 hover:opacity-75"
          >
            Open full demo
            <ArrowUpRight className="h-4 w-4 shrink-0" />
          </Link>
        </div>
      </div>

      {/* Live Studio Block Portfolio Preview */}
      <div className="folio-card overflow-hidden isolate">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink bg-surface-alt px-4 py-2.5 text-xs font-bold">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5" aria-hidden="true">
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

        <div
          className="p-5 sm:p-7 transition-colors duration-200"
          style={
            {
              "--folio-card-radius": radiusVal,
              backgroundColor: palette.bg,
              backgroundImage: `radial-gradient(${dotColor} 1.2px, transparent 1.2px)`,
              backgroundSize: "22px 22px",
              color: palette.ink,
            } as React.CSSProperties
          }
        >
          <div className="grid gap-5 lg:grid-cols-12 items-start">
            <div className="lg:col-span-7 min-w-0">
              <HeroCard
                profile={DEMO_PORTFOLIO.profile}
                projectsCount={DEMO_PORTFOLIO.projects.length}
                experiences={DEMO_PORTFOLIO.experiences}
                services={DEMO_PORTFOLIO.services}
                skills={DEMO_PORTFOLIO.skills}
                variant={heroVariant}
                coverUrl={
                  heroVariant === "full-bleed"
                    ? "/demo/northstar-identity.svg"
                    : heroSection?.config?.heroCoverUrl ?? null
                }
                palette={palette}
                accent={accentCheck.accent}
                accentInk={accentCheck.ink}
                headingFontStyle={HEADING_STYLE}
                contactHref={`/demo?mode=${mode}&hero=${heroVariant}#contact`}
                compact
              />
            </div>

            {featuredProject && (
              <div className="lg:col-span-5 min-w-0">
                <FeaturedProjectCard
                  project={featuredProject}
                  href={`/demo/${featuredProject.slug}`}
                  palette={palette}
                  accent={accentCheck.accent}
                  accentInk={accentCheck.ink}
                  headingFontStyle={HEADING_STYLE}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
