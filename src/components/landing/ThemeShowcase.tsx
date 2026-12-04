"use client";

import { useState } from "react";
import Link from "next/link";
import { FONT_PAIRINGS, PORTFOLIO_THEMES } from "@/lib/constants";
import { cn, getContrastInk } from "@/lib/utils";
import type { ThemeId } from "@/types/folio";
import { ArrowUpRight, CheckCircle2, Mail } from "lucide-react";

const SHOWCASE_IDS: ThemeId[] = [
  "studio",
  "terminal",
  "editorial",
  "gallery",
  "cinema",
  "minimal",
];

export function ThemeShowcase() {
  const [activeId, setActiveId] = useState<ThemeId>("studio");
  const spec = PORTFOLIO_THEMES[activeId];
  const palette = spec.defaultMode === "dark" ? spec.dark : spec.light;
  const accentInk = getContrastInk(spec.defaultAccent);
  const font = FONT_PAIRINGS[spec.defaultFont];

  return (
    <div className="space-y-5">
      {/* Theme selector pills — high contrast active vs inactive */}
      <div
        role="tablist"
        aria-label="Preview portfolio themes"
        className="flex flex-wrap gap-2"
      >
        {SHOWCASE_IDS.map((id) => {
          const item = PORTFOLIO_THEMES[id];
          const active = id === activeId;
          return (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setActiveId(id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-[14px] border-2 border-ink px-3.5 py-2 text-xs sm:text-sm font-bold cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                active
                  ? "bg-ink text-surface shadow-[3px_3px_0_#FF5A36]"
                  : "bg-surface text-ink hover:bg-surface-alt"
              )}
            >
              <span
                className="h-3 w-3 rounded-full border border-ink/50"
                style={{ backgroundColor: item.defaultAccent }}
                aria-hidden="true"
              />
              <span>{item.name}</span>
              <span
                className={cn(
                  "hidden sm:inline text-[11px] font-semibold",
                  active ? "text-surface/80" : "text-muted"
                )}
              >
                · {item.bestFor}
              </span>
            </button>
          );
        })}
      </div>

      {/* Live themed portfolio card */}
      <div className="folio-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink bg-surface-alt px-4 py-2.5 text-xs font-bold">
          <div className="flex items-center gap-2">
            <span className="font-mono text-ink">folio.site/maya-lin</span>
            <span className="rounded-full border border-ink bg-surface px-2.5 py-0.5 text-[11px] text-ink">
              {spec.name} · {spec.defaultMode}
            </span>
          </div>
          <Link
            href={`/demo?theme=${activeId}`}
            className="inline-flex items-center gap-1 font-extrabold text-ink underline underline-offset-4 hover:text-accent"
          >
            Open full demo
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div
          className="p-6 sm:p-9 transition-colors duration-200"
          style={{
            backgroundColor: palette.bg,
            color: palette.ink,
            fontFamily: `${font.bodyVar}, ui-sans-serif, system-ui, sans-serif`,
          }}
        >
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <div
              className="p-6 lg:col-span-7"
              style={{
                backgroundColor: palette.surface,
                border: `${spec.borderStyle} ${palette.border}`,
                borderRadius: spec.radius,
                boxShadow:
                  spec.shadowStyle !== "none"
                    ? `${spec.shadowStyle} ${palette.border}`
                    : undefined,
              }}
            >
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
                style={{
                  backgroundColor: palette.surfaceAlt,
                  color: palette.ink,
                  border: `1px solid ${palette.border}`,
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Open to work
              </span>
              <h3
                className="mt-4 text-2xl sm:text-3xl font-extrabold leading-tight"
                style={{
                  fontFamily: `${font.headingVar}, ui-sans-serif, system-ui, sans-serif`,
                }}
              >
                Maya Lin
              </h3>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: palette.muted }}>
                Product &amp; Brand Designer helping seed-stage teams ship clear software.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <span
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
                  style={{ backgroundColor: spec.defaultAccent, color: accentInk }}
                >
                  <Mail className="h-3.5 w-3.5" />
                  Hire me
                </span>
                <span
                  className="inline-flex items-center rounded-xl px-3.5 py-2 text-xs font-bold"
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    color: palette.ink,
                    border: `1px solid ${palette.border}`,
                  }}
                >
                  London · Remote
                </span>
              </div>
            </div>

            <div className="grid gap-3 lg:col-span-5">
              {[
                {
                  title: "Kora Mobile Checkout",
                  meta: "+34% mobile conversion · 2026",
                },
                {
                  title: "Northstar Identity & Web",
                  meta: "14,200 launch visitors · 2025",
                },
              ].map((proj) => (
                <div
                  key={proj.title}
                  className="p-4"
                  style={{
                    backgroundColor: palette.surface,
                    border: `${spec.borderStyle} ${palette.border}`,
                    borderRadius: spec.radius,
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className="text-sm font-extrabold"
                      style={{
                        fontFamily: `${font.headingVar}, ui-sans-serif, system-ui, sans-serif`,
                      }}
                    >
                      {proj.title}
                    </p>
                    <ArrowUpRight className="h-4 w-4 shrink-0" />
                  </div>
                  <p className="mt-1 text-xs" style={{ color: palette.muted }}>
                    {proj.meta}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
