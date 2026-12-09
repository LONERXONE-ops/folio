"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { SmileMotif } from "@/components/brand/SmileMotif";
import { ProjectCard } from "@/components/cards/ProjectCard";
import type { CardPalette } from "@/components/cards/HeroCard";
import type { Project, WorkGridLayout } from "@/types/folio";
import { ArrowUpRight, Lock } from "lucide-react";

interface WorkGridSectionProps {
  projects: Project[];
  layout: WorkGridLayout;
  gridLayout?: "2-col" | "3-col" | "masonry" | "list";
  projectCardStyle?: "expandable" | "classic" | "minimal";
  palette: CardPalette;
  accent: string;
  accentInk: string;
  cardStyle: React.CSSProperties;
  headingFontStyle: React.CSSProperties;
  hrefPrefix: string | null;
  sectionNumber?: string;
  sectionTitle?: string;
}

export function WorkGridSection({
  projects,
  layout,
  gridLayout,
  projectCardStyle = "expandable",
  palette,
  accent,
  accentInk,
  cardStyle,
  headingFontStyle,
  hrefPrefix,
  sectionNumber,
  sectionTitle = "Selected Work",
}: WorkGridSectionProps) {
  const [selectedTag, setSelectedTag] = useState<string>("All");

  const tagsWithCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of projects) {
      for (const raw of p.tags) {
        const tag = raw.trim();
        if (!tag) continue;
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 12);
  }, [projects]);

  const filtered = useMemo(() => {
    if (selectedTag === "All") return projects;
    return projects.filter((p) => p.tags.includes(selectedTag));
  }, [projects, selectedTag]);

  const projectHref = (slug: string) =>
    hrefPrefix ? `${hrefPrefix}/${slug}` : "#";

  return (
    <section
      id="work"
      aria-labelledby="heading-work"
      className="scroll-mt-28 space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-start gap-3.5">
          {sectionNumber && (
            <span
              className="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 font-mono text-xs font-extrabold tabular-nums"
              style={{
                backgroundColor: accent,
                color: accentInk,
                borderColor: palette.border,
                boxShadow: `3px 3px 0 ${palette.border}`,
              }}
            >
              {sectionNumber}
            </span>
          )}
          <div>
            <p
              className="font-mono text-[11px] font-extrabold uppercase tracking-widest"
              style={{ color: palette.muted }}
            >
              Portfolio
            </p>
            <h2
              id="heading-work"
              className="mt-0.5 text-2xl sm:text-3xl font-extrabold tracking-tight"
              style={headingFontStyle}
            >
              {sectionTitle}{" "}
              <span
                className="text-lg font-bold tabular-nums"
                style={{ color: palette.muted }}
              >
                ({filtered.length})
              </span>
            </h2>
          </div>
        </div>

        {/* Interactive tag filter bar (single-row swipe on mobile, wraps cleanly on sm+) */}
        {tagsWithCounts.length > 0 && (
          <div
            role="group"
            aria-label="Filter projects by tag"
            className="folio-no-scrollbar flex w-full sm:w-auto flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto sm:overflow-visible pb-1.5 pr-1 sm:pb-0"
          >
            <button
              type="button"
              aria-pressed={selectedTag === "All"}
              onClick={() => setSelectedTag("All")}
              className="inline-flex min-h-[44px] items-center rounded-full border-2 px-4 py-2 text-xs font-extrabold whitespace-nowrap transition-transform active:translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
              style={
                selectedTag === "All"
                  ? {
                      backgroundColor: accent,
                      color: accentInk,
                      borderColor: palette.border,
                      boxShadow: `2px 2px 0 ${palette.border}`,
                    }
                  : {
                      backgroundColor: palette.surface,
                      color: palette.ink,
                      borderColor: palette.border,
                    }
              }
            >
              All ({projects.length})
            </button>

            {tagsWithCounts.map(([tag, count]) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedTag(active ? "All" : tag)}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-full border-2 px-4 py-2 text-xs font-bold whitespace-nowrap transition-transform active:translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={
                    active
                      ? {
                          backgroundColor: accent,
                          color: accentInk,
                          borderColor: palette.border,
                          boxShadow: `2px 2px 0 ${palette.border}`,
                        }
                      : {
                          backgroundColor: palette.surface,
                          color: palette.ink,
                          borderColor: palette.border,
                        }
                  }
                >
                  {tag}{" "}
                  <span className="opacity-75 tabular-nums">({count})</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center p-10 text-center"
          style={cardStyle}
        >
          <SmileMotif size={56} mood="curious" />
          <p className="mt-3 text-base font-extrabold" style={headingFontStyle}>
            No projects tagged &ldquo;{selectedTag}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setSelectedTag("All")}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-xl border-2 px-4 py-2 text-xs font-extrabold whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: accent,
              color: accentInk,
              borderColor: palette.border,
            }}
          >
            Show all work
          </button>
        </div>
      ) : gridLayout === "list" || layout === "list" ? (
        <div className="space-y-3.5">
          {filtered.map((p) => (
            <Link
              key={p.id}
              href={projectHref(p.slug)}
              className="group folio-card-hover flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6"
              style={cardStyle}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3
                    title={p.title}
                    className="text-lg sm:text-xl font-extrabold truncate"
                    style={headingFontStyle}
                  >
                    {p.title}
                  </h3>
                  {p.visibility === "password" && (
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                  )}
                </div>
                <p
                  className="mt-1.5 text-sm line-clamp-2 leading-relaxed"
                  style={{ color: palette.muted }}
                >
                  {p.description}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span
                  className="text-xs font-bold tabular-nums"
                  style={{ color: palette.muted }}
                >
                  {p.year}
                </span>
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-xl border-2"
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    color: palette.ink,
                    borderColor: palette.border,
                  }}
                >
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div
          className={
            gridLayout === "masonry" || layout === "masonry"
              ? "columns-1 sm:columns-2 gap-6 space-y-6"
              : gridLayout === "3-col"
                ? "grid gap-6 sm:grid-cols-2 lg:grid-cols-3 items-start"
                : "grid gap-6 sm:grid-cols-2 items-start"
          }
        >
          {filtered.map((p) => (
            <div key={p.id} className="break-inside-avoid">
              <ProjectCard
                project={p}
                href={projectHref(p.slug)}
                palette={palette}
                accent={accent}
                accentInk={accentInk}
                headingFontStyle={headingFontStyle}
                mode="public"
                cardStyle={projectCardStyle}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
