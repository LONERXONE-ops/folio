"use client";

import { useState } from "react";
import Link from "next/link";
import { STUDIO_THEME } from "@/lib/constants";
import { cn, getContrastInk } from "@/lib/utils";
import type { ThemeMode } from "@/types/folio";
import {
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderKanban,
  Mail,
  Moon,
  Sun,
} from "lucide-react";

export function PortfolioShowcase() {
  const [mode, setMode] = useState<ThemeMode>("light");
  const [showViews, setShowViews] = useState(true);

  const palette = mode === "dark" ? STUDIO_THEME.dark : STUDIO_THEME.light;
  const accent = STUDIO_THEME.defaultAccent;
  const accentInk = getContrastInk(accent);

  return (
    <div className="space-y-4">
      {/* Interactive controls: Studio Block Light/Dark + Public Views On/Off */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(["light", "dark"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn(
                "inline-flex items-center gap-2 rounded-[14px] border-2 border-ink px-3.5 py-2 text-xs sm:text-sm font-bold cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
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
            onClick={() => setShowViews((v) => !v)}
            aria-pressed={showViews}
            className={cn(
              "inline-flex items-center gap-2 rounded-[14px] border-2 border-ink px-3.5 py-2 text-xs sm:text-sm font-bold cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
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
          href={`/demo?mode=${mode}&views=${showViews ? "on" : "off"}`}
          className="inline-flex items-center gap-1 text-xs sm:text-sm font-extrabold text-ink underline decoration-2 underline-offset-4 hover:opacity-75"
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
          className="p-5 sm:p-8 space-y-5 transition-colors duration-200"
          style={{
            backgroundColor: palette.bg,
            color: palette.ink,
          }}
        >
          <div className="grid gap-5 lg:grid-cols-12 items-start">
            {/* Hero block */}
            <div
              className="p-6 lg:col-span-7"
              style={{
                backgroundColor: palette.surface,
                border: `2px solid ${palette.border}`,
                borderRadius: "22px",
                boxShadow: `5px 5px 0 ${palette.border}`,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    color: palette.ink,
                    border: `1.5px solid ${palette.border}`,
                  }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Open to work
                </span>
                <span className="text-xs font-semibold" style={{ color: palette.muted }}>
                  London · Remote
                </span>
              </div>

              <h3 className="mt-4 font-heading text-2xl sm:text-3xl font-extrabold leading-tight">
                Maya Lin
              </h3>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: palette.muted }}>
                Product &amp; Brand Designer helping seed-stage teams ship clear software.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <span
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 px-4 py-2 text-xs font-extrabold"
                  style={{
                    backgroundColor: accent,
                    color: accentInk,
                    borderColor: palette.border,
                    boxShadow: `3px 3px 0 ${palette.border}`,
                  }}
                >
                  <Mail className="h-3.5 w-3.5" />
                  Contact via email
                </span>
                <span
                  className="inline-flex items-center rounded-xl border-2 px-3.5 py-2 text-xs font-bold"
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    color: palette.ink,
                    borderColor: palette.border,
                  }}
                >
                  3 showcased works
                </span>
              </div>
            </div>

            {/* Featured project + Work stack */}
            <div className="grid gap-3.5 lg:col-span-5">
              {[
                {
                  badge: "Featured",
                  title: "Kora Mobile Checkout",
                  meta: "+34% mobile conversion · 2026",
                },
                {
                  badge: "Case Study",
                  title: "Northstar Identity & Web",
                  meta: "14,200 launch visitors · 2025",
                },
              ].map((proj) => (
                <div
                  key={proj.title}
                  className="p-4"
                  style={{
                    backgroundColor: palette.surface,
                    border: `2px solid ${palette.border}`,
                    borderRadius: "18px",
                    boxShadow: `4px 4px 0 ${palette.border}`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
                      style={{
                        backgroundColor:
                          proj.badge === "Featured" ? accent : palette.surfaceAlt,
                        color:
                          proj.badge === "Featured" ? accentInk : palette.ink,
                        borderColor: palette.border,
                      }}
                    >
                      {proj.badge}
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" />
                  </div>
                  <p className="mt-2 font-heading text-base font-extrabold">
                    {proj.title}
                  </p>
                  <p className="mt-0.5 text-xs" style={{ color: palette.muted }}>
                    {proj.meta}
                  </p>
                </div>
              ))}
            </div>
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
                    <span className="text-xs font-semibold text-surface/80">visits</span>
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-surface/25 bg-white/10 px-3 py-1 text-xs font-bold text-surface tabular-nums">
                <FolderKanban className="h-3.5 w-3.5" />3 showcased works
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
