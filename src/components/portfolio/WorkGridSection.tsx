"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { getCloudinaryUrl } from "@/lib/media-url";
import { SmileMotif } from "@/components/brand/SmileMotif";
import { MediaKindBadge } from "@/components/media/MediaRegistry";
import type { MediaKind, Project, WorkGridLayout } from "@/types/folio";
import { ArrowUpRight, Lock } from "lucide-react";

interface Palette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  muted: string;
  border: string;
}

interface WorkGridSectionProps {
  projects: Project[];
  layout: WorkGridLayout;
  palette: Palette;
  accent: string;
  accentInk: string;
  cardStyle: React.CSSProperties;
  headingFontStyle: React.CSSProperties;
  hrefPrefix: string | null;
}

export function WorkGridSection({
  projects,
  layout,
  palette,
  accent,
  accentInk,
  cardStyle,
  headingFontStyle,
  hrefPrefix,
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
    <section id="work" aria-labelledby="heading-work" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="heading-work"
            className="text-xs font-extrabold uppercase tracking-widest"
            style={{ color: palette.muted }}
          >
            Selected Work ({filtered.length})
          </h2>
        </div>

        {/* Interactive tag filter bar */}
        {tagsWithCounts.length > 0 && (
          <div
            role="group"
            aria-label="Filter projects by tag"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              aria-pressed={selectedTag === "All"}
              onClick={() => setSelectedTag("All")}
              className="rounded-full border-2 px-3.5 py-1 text-xs font-extrabold transition-transform active:translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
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
                  className="rounded-full border-2 px-3.5 py-1 text-xs font-bold transition-transform active:translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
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
            className="mt-4 rounded-xl border-2 px-4 py-2 text-xs font-extrabold cursor-pointer"
            style={{
              backgroundColor: accent,
              color: accentInk,
              borderColor: palette.border,
            }}
          >
            Show all work
          </button>
        </div>
      ) : layout === "list" ? (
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
            layout === "masonry"
              ? "columns-1 sm:columns-2 gap-6 space-y-6"
              : "grid gap-6 sm:grid-cols-2"
          }
        >
          {filtered.map((p) => (
            <Link
              key={p.id}
              href={projectHref(p.slug)}
              className="group folio-card-hover block break-inside-avoid overflow-hidden"
              style={cardStyle}
            >
              <div
                className="relative aspect-[16/10] w-full overflow-hidden border-b-2"
                style={{
                  backgroundColor: palette.surfaceAlt,
                  borderColor: palette.border,
                }}
              >
                {p.cover_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={getCloudinaryUrl(p.cover_url, "thumb") ?? p.cover_url}
                    alt={p.cover_alt || p.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                    <span
                      className="rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider"
                      style={{
                        backgroundColor: palette.surface,
                        color: palette.muted,
                        borderColor: palette.border,
                      }}
                    >
                      {p.role || p.year || "Project"}
                    </span>
                    <p
                      className="mt-2 text-xl font-extrabold"
                      style={headingFontStyle}
                    >
                      {p.title}
                    </p>
                  </div>
                )}
                {p.media && p.media.length > 0 && (() => {
                  const special = p.media.find(
                    (m) => (m.kind || m.type) !== "image"
                  );
                  if (!special) return null;
                  return (
                    <div className="absolute left-3 top-3">
                      <MediaKindBadge
                        kind={(special.kind || special.type) as MediaKind}
                      />
                    </div>
                  );
                })()}
              </div>
              <div className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    {(p.client || p.year) && (
                      <p
                        className="text-[11px] font-extrabold uppercase tracking-wider tabular-nums"
                        style={{ color: palette.muted }}
                      >
                        {[p.client, p.year].filter(Boolean).join(" · ")}
                      </p>
                    )}
                    <h3
                      className="mt-0.5 text-xl font-extrabold leading-snug"
                      style={headingFontStyle}
                    >
                      {p.title}
                    </h3>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 mt-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                {p.description && (
                  <p
                    className="mt-2 text-sm line-clamp-2 leading-relaxed"
                    style={{ color: palette.muted }}
                  >
                    {p.description}
                  </p>
                )}
                {p.outcome && (
                  <p
                    className="mt-3 text-xs font-extrabold"
                    style={{ color: palette.ink }}
                  >
                    {p.outcome}
                  </p>
                )}
                {p.tags.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {p.tags.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: palette.surfaceAlt,
                          color: palette.ink,
                          borderColor: palette.border,
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
