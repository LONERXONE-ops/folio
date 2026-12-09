"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { getCloudinaryUrl } from "@/lib/media-url";
import type { CardPalette } from "./HeroCard";
import type { Project } from "@/types/folio";
import { ArrowUpRight, ChevronDown, Sparkles } from "lucide-react";

export interface FeaturedProjectCardProps {
  project: Project;
  href: string;
  palette: CardPalette;
  accent: string;
  accentInk: string;
  headingFontStyle: React.CSSProperties;
}

/**
 * Shared Studio Block FeaturedProjectCard (borrowed structure/interaction from trail card):
 * - Full-bleed cover image with bottom dark scrim
 * - Overlaid title + client/subtitle on left, subtle frosted "View case study" pill on right
 * - Centered Studio Block chevron bar smoothly expands role, year, outcome, and summary.
 */
export function FeaturedProjectCard({
  project,
  href,
  palette,
  accent,
  accentInk,
  headingFontStyle,
}: FeaturedProjectCardProps) {
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();

  const coverSrc = project.cover_url
    ? getCloudinaryUrl(project.cover_url, "gallery") ?? project.cover_url
    : null;

  return (
    <div
      className="overflow-hidden"
      style={{
        backgroundColor: palette.surface,
        border: `2px solid ${palette.border}`,
        borderRadius: "var(--folio-card-radius, 24px)",
        boxShadow: `var(--folio-card-shadow, 6px 6px 0) ${palette.border}`,
        color: palette.ink,
      }}
    >
      {/* Inset Full-Bleed Image Stage */}
      <div className="p-2.5 sm:p-3.5 pb-0">
        <div
          className="relative aspect-[16/10] min-h-[215px] sm:min-h-[250px] w-full overflow-hidden rounded-[16px] sm:rounded-[18px] border-2"
          style={{
            backgroundColor: "#141412",
            borderColor: palette.border,
          }}
        >
          {coverSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverSrc}
              alt={project.cover_alt || project.title}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div
              className="h-full w-full"
              style={{
                backgroundImage: `radial-gradient(${accent}55 1.5px, transparent 1.5px), linear-gradient(135deg, #0A0A0A 0%, #242420 100%)`,
                backgroundSize: "24px 24px, 100% 100%",
              }}
            />
          )}

          {/* High-contrast dark bottom scrim for crisp overlaid title */}
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(10,10,10,0.06) 0%, rgba(10,10,10,0.34) 45%, rgba(10,10,10,0.94) 100%)",
            }}
          />

          {/* Top-left Featured badge */}
          <span
            className="absolute left-3 top-3 sm:left-3.5 sm:top-3.5 inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-extrabold"
            style={{
              backgroundColor: accent,
              color: accentInk,
              boxShadow: "2px 2px 0 #0A0A0A",
            }}
          >
            <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            Featured Case Study
          </span>

          {/* Bottom overlay bar: Title + frosted "View case study" pill */}
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2.5 sm:gap-3 p-3.5 sm:p-5">
            <div className="min-w-0">
              {(project.client || project.year) && (
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/80 tabular-nums">
                  {[project.client, project.year].filter(Boolean).join(" · ")}
                </p>
              )}
              <h3
                className="mt-1 text-lg sm:text-2xl font-extrabold leading-tight text-white"
                style={headingFontStyle}
              >
                {project.title}
              </h3>
            </div>

            <div>
              <Link
                href={href}
                className="folio-press inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl border-2 border-white/85 bg-black/65 backdrop-blur-md px-4 py-2 text-xs sm:text-sm font-extrabold whitespace-nowrap text-white hover:bg-black/85 transition-colors"
              >
                View case study
                <ArrowUpRight className="h-4 w-4 shrink-0" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Smooth Expandable Details Drawer (Role, Year, Outcome, Summary) */}
      <div
        id={panelId}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
          expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="px-4 pt-4 pb-5 sm:px-7 sm:pt-5 space-y-4">
            <dl
              className="grid grid-cols-2 sm:grid-cols-3 gap-3 border-b-2 pb-4"
              style={{ borderColor: `${palette.border}1F` }}
            >
              {project.role && (
                <div>
                  <dt
                    className="text-[11px] font-extrabold uppercase tracking-wider"
                    style={{ color: palette.muted }}
                  >
                    Role
                  </dt>
                  <dd className="mt-0.5 text-sm font-extrabold">{project.role}</dd>
                </div>
              )}
              {project.year && (
                <div>
                  <dt
                    className="text-[11px] font-extrabold uppercase tracking-wider"
                    style={{ color: palette.muted }}
                  >
                    Year
                  </dt>
                  <dd className="mt-0.5 text-sm font-extrabold tabular-nums">
                    {project.year}
                  </dd>
                </div>
              )}
              {project.outcome && (
                <div className="col-span-2 sm:col-span-1">
                  <dt
                    className="text-[11px] font-extrabold uppercase tracking-wider"
                    style={{ color: palette.muted }}
                  >
                    Outcome
                  </dt>
                  <dd className="mt-0.5 text-sm font-extrabold">{project.outcome}</dd>
                </div>
              )}
            </dl>

            {project.description && (
              <p
                className="text-sm leading-relaxed"
                style={{ color: palette.muted }}
              >
                {project.description}
              </p>
            )}

            {project.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {project.tags.map((tag) => (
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
        </div>
      </div>

      {/* Centered Bottom Chevron Toggle Bar (44px hit area) */}
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        aria-label={
          expanded
            ? `Collapse ${project.title} details`
            : `Expand ${project.title} details`
        }
        onClick={() => setExpanded((v) => !v)}
        className={`flex min-h-[44px] w-full items-center justify-center gap-2 px-4 py-2 text-xs font-extrabold cursor-pointer transition-colors hover:opacity-80 ${
          expanded ? "border-t-2" : ""
        }`}
        style={{
          color: palette.muted,
          borderColor: expanded ? `${palette.border}1F` : undefined,
        }}
      >
        <span>{expanded ? "Hide overview" : "Role, year & outcome"}</span>
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200 motion-reduce:transition-none ${
            expanded ? "rotate-180" : ""
          }`}
        />
      </button>
    </div>
  );
}
