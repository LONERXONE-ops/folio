"use client";

import { useState } from "react";
import Link from "next/link";
import { STUDIO_THEME } from "@/lib/constants";
import { DEMO_PORTFOLIO } from "@/lib/demo-portfolio";
import { cn, getContrastInk } from "@/lib/utils";
import { HeroCard } from "@/components/cards/HeroCard";
import { FeaturedProjectCard } from "@/components/cards/FeaturedProjectCard";
import type { HeroVariant, ThemeMode } from "@/types/folio";
import {
  ArrowUpRight,
  Eye,
  EyeOff,
  FolderKanban,
  Layers,
  Moon,
  Sun,
} from "lucide-react";

const HEADING_STYLE: React.CSSProperties = {
  fontFamily: "var(--font-bricolage), system-ui, sans-serif",
};

export function PortfolioShowcase() {
  const [mode, setMode] = useState<ThemeMode>("light");
  const [heroVariant, setHeroVariant] = useState<HeroVariant>("light");
  const [showViews, setShowViews] = useState(true);

  const palette = mode === "dark" ? STUDIO_THEME.dark : STUDIO_THEME.light;
  const accent = STUDIO_THEME.defaultAccent;
  const accentInk = getContrastInk(accent);

  const featuredProject =
    DEMO_PORTFOLIO.projects.find((p) => p.featured) ?? DEMO_PORTFOLIO.projects[0];
  const heroSection = DEMO_PORTFOLIO.sections.find((s) => s.type === "hero");

  return (
    <div className="space-y-4">
      {/* Interactive controls: Light/Dark + Hero Card Variant + Public Views */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(["light", "dark"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn(
                "inline-flex min-h-[44px] items-center gap-2 rounded-[14px] border-2 border-ink px-3.5 py-2 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                mode === m
                  ? "bg-ink text-surface shadow-[3px_3px_0_#FF5A36]"
                  : "bg-surface text-ink hover:bg-surface-alt"
              )}
            >
              {m === "light" ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
              {m === "light" ? "Light Studio" : "Dark Studio"}
            </button>
          ))}

          <button
            type="button"
            onClick={() =>
              setHeroVariant((v) => (v === "light" ? "full-bleed" : "light"))
            }
            aria-pressed={heroVariant === "full-bleed"}
            className={cn(
              "inline-flex min-h-[44px] items-center gap-2 rounded-[14px] border-2 border-ink px-3.5 py-2 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
              heroVariant === "full-bleed"
                ? "bg-ink text-surface shadow-[3px_3px_0_#FF5A36]"
                : "bg-surface text-ink hover:bg-surface-alt"
            )}
          >
            <Layers className="h-3.5 w-3.5" />
            Hero: {heroVariant === "full-bleed" ? "Full-bleed" : "Light card"}
          </button>

          <button
            type="button"
            onClick={() => setShowViews((v) => !v)}
            aria-pressed={showViews}
            className={cn(
              "inline-flex min-h-[44px] items-center gap-2 rounded-[14px] border-2 border-ink px-3.5 py-2 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
              showViews
                ? "bg-accent text-accent-ink shadow-[3px_3px_0_#0A0A0A]"
                : "bg-surface text-ink hover:bg-surface-alt"
            )}
          >
            {showViews ? (
              <Eye className="h-3.5 w-3.5" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" />
            )}
            Public views: {showViews ? "On" : "Off"}
          </button>
        </div>

        <Link
          href={`/demo?mode=${mode}&views=${showViews ? "on" : "off"}&hero=${heroVariant}`}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs sm:text-sm font-extrabold text-ink whitespace-nowrap underline decoration-2 underline-offset-4 hover:opacity-75"
        >
          Open full interactive demo
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Live Studio Block Portfolio Preview */}
      <div className="folio-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink bg-surface-alt px-4 py-2.5 text-xs font-bold">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full border border-ink bg-accent" />
              <span className="h-2.5 w-2.5 rounded-full border border-ink bg-surface" />
              <span className="h-2.5 w-2.5 rounded-full border border-ink bg-ink" />
            </span>
            <span className="ml-1 font-mono text-ink">folio.site/maya-lin</span>
          </div>
          <span className="rounded-full border border-ink bg-surface px-2.5 py-0.5 text-[11px] font-bold text-ink">
            Studio Block · {mode}
          </span>
        </div>

        <div
          className="p-5 sm:p-7 space-y-5 transition-colors duration-200"
          style={{
            backgroundColor: palette.bg,
            color: palette.ink,
          }}
        >
          <div className="grid gap-5 lg:grid-cols-12 items-start">
            <div className="lg:col-span-7">
              <HeroCard
                profile={DEMO_PORTFOLIO.profile}
                projectsCount={DEMO_PORTFOLIO.projects.length}
                experiences={DEMO_PORTFOLIO.experiences}
                services={DEMO_PORTFOLIO.services}
                variant={heroVariant}
                coverUrl={heroSection?.config?.heroCoverUrl ?? null}
                palette={palette}
                accent={accent}
                accentInk={accentInk}
                headingFontStyle={HEADING_STYLE}
                contactHref={`/demo?mode=${mode}&views=${showViews ? "on" : "off"}&hero=${heroVariant}#contact`}
                compact
              />
            </div>

            {featuredProject && (
              <div className="lg:col-span-5">
                <FeaturedProjectCard
                  project={featuredProject}
                  href={`/demo/${featuredProject.slug}`}
                  palette={palette}
                  accent={accent}
                  accentInk={accentInk}
                  headingFontStyle={HEADING_STYLE}
                />
              </div>
            )}
          </div>

          {/* Toggleable Public Views Bar Preview */}
          {showViews && (
            <div
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
              style={{
                backgroundColor: mode === "dark" ? palette.surface : "#0A0A0A",
                color: "#F5F5F2",
                border: `2px solid ${palette.border}`,
                borderRadius: "16px",
                boxShadow: `4px 4px 0 ${accent}`,
              }}
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-black"
                  style={{ backgroundColor: accent, color: accentInk }}
                >
                  <Eye className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-surface/75">
                    Portfolio Views
                  </p>
                  <p className="font-heading text-lg font-extrabold tabular-nums text-surface">
                    1,248{" "}
                    <span className="text-xs font-semibold text-surface/80">
                      visits
                    </span>
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-surface/25 bg-white/10 px-3 py-1 text-xs font-bold text-surface tabular-nums">
                <FolderKanban className="h-3.5 w-3.5" />
                {DEMO_PORTFOLIO.projects.length} showcased works
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
