"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { getCloudinaryUrl } from "@/lib/media-url";
import { MediaKindBadge } from "@/components/media/MediaRegistry";
import type { CardPalette } from "./HeroCard";
import type { MediaKind, Project } from "@/types/folio";
import {
  ArrowUpRight,
  ChevronDown,
  Code2,
  Cpu,
  Layers,
  Lock,
  Palette,
  Smartphone,
  Sparkles,
} from "lucide-react";

export interface ProjectCardProps {
  project: Project;
  href?: string | null;
  palette: CardPalette;
  accent: string;
  accentInk: string;
  headingFontStyle: React.CSSProperties;
  mode?: "public" | "dashboard";
  cardStyle?: "expandable" | "classic" | "minimal";
  /** Optional quick actions rendered in dashboard mode */
  dashboardActions?: React.ReactNode;
  /** Optional drag props for dashboard reorder */
  draggable?: boolean;
  onDragStart?: () => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: () => void;
}

function pickTagIcon(tag: string) {
  const t = tag.toLowerCase();
  if (t.includes("design") || t.includes("brand") || t.includes("ui") || t.includes("ux")) {
    return Palette;
  }
  if (t.includes("next") || t.includes("react") || t.includes("dev") || t.includes("code")) {
    return Code2;
  }
  if (t.includes("ios") || t.includes("mobile") || t.includes("app")) {
    return Smartphone;
  }
  if (t.includes("ai") || t.includes("mcp") || t.includes("fintech")) {
    return Cpu;
  }
  if (t.includes("system") || t.includes("access")) {
    return Layers;
  }
  return Sparkles;
}

/**
 * Shared Studio Block ProjectCard (borrowed structure/interaction from workflow card):
 * - Image header with notched bottom-right corner holding a compact badge button
 * - Meta line ("2026 · Published"), bold title, tag/tool chips
 * - Smooth hover (pointer-fine) or tap/keyboard expand revealing description, role,
 *   outcome, and "View case study" button (or dashboard quick actions).
 */
export function ProjectCard({
  project,
  href,
  palette,
  accent,
  accentInk,
  headingFontStyle,
  mode = "public",
  cardStyle = "expandable",
  dashboardActions,
  draggable,
  onDragStart,
  onDragOver,
  onDrop,
}: ProjectCardProps) {
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const detailsId = useId();

  const expanded =
    cardStyle === "classic" ? true : cardStyle === "minimal" ? false : pinnedOpen || hovered;
  const isDashboard = mode === "dashboard";
  const allowExpand = cardStyle === "expandable";

  const specialMedia = project.media?.find(
    (m) => (m.kind || m.type) !== "image"
  );
  const badgeKind: MediaKind = specialMedia
    ? ((specialMedia.kind || specialMedia.type) as MediaKind)
    : "image";

  const statusText =
    project.visibility === "password"
      ? "Protected"
      : project.visibility === "unlisted"
        ? "Unlisted"
        : project.status === "published"
          ? "Published"
          : "Draft";

  const metaLine = [project.year || null, statusText].filter(Boolean).join(" · ");

  function togglePinned() {
    setPinnedOpen((prev) => !prev);
  }

  return (
    <article
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onMouseEnter={() => {
        if (
          allowExpand &&
          typeof window !== "undefined" &&
          window.matchMedia("(hover: hover) and (pointer: fine)").matches
        ) {
          setHovered(true);
        }
      }}
      onMouseLeave={() => setHovered(false)}
      className="group relative flex flex-col overflow-hidden transition-shadow duration-200"
      style={{
        backgroundColor: palette.surface,
        border: `var(--folio-border-width, 2px) solid ${palette.border}`,
        borderRadius: "var(--folio-card-radius, 22px)",
        boxShadow: expanded
          ? `7px 7px 0 ${palette.border}`
          : `var(--folio-card-shadow, 5px 5px 0) ${palette.border}`,
        color: palette.ink,
      }}
    >
      {/* Image Header with Notched Bottom-Right Corner */}
      <div
        className={`relative w-full overflow-hidden border-b-2 transition-all duration-300 motion-reduce:transition-none ${
          expanded ? "aspect-[16/9] max-h-[168px]" : "aspect-[16/10] max-h-[210px]"
        }`}
        style={{
          backgroundColor: palette.surfaceAlt,
          borderColor: palette.border,
        }}
      >
        {project.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={getCloudinaryUrl(project.cover_url, "thumb") ?? project.cover_url}
            alt={project.cover_alt || project.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-5 text-center">
            <span
              className="rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider"
              style={{
                backgroundColor: palette.surface,
                color: palette.muted,
                borderColor: palette.border,
              }}
            >
              {project.role || project.year || "Project"}
            </span>
            <p
              className="mt-2 line-clamp-2 text-lg font-extrabold"
              style={headingFontStyle}
            >
              {project.title}
            </p>
          </div>
        )}

        {/* Featured badge top-left when featured */}
        {project.featured && (
          <span
            className="absolute left-3 top-3 rounded-full border-2 px-2.5 py-0.5 text-[11px] font-extrabold"
            style={{
              backgroundColor: accent,
              color: accentInk,
              borderColor: palette.border,
              boxShadow: `2px 2px 0 ${palette.border}`,
            }}
          >
            Featured
          </span>
        )}

        {/* Notched bottom-right corner holding compact badge/toggle button */}
        <div
          className="absolute right-0 bottom-0 flex items-center gap-1.5 rounded-tl-[18px] border-t-2 border-l-2 pl-2.5 pr-2.5 pt-2 pb-1.5"
          style={{
            backgroundColor: palette.surface,
            borderColor: palette.border,
          }}
        >
          {isDashboard ? (
            <span
              className="inline-flex items-center gap-1 rounded-full border border-ink px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
              style={{
                backgroundColor:
                  project.status === "published" ? "#A7F3D0" : palette.surfaceAlt,
                color: "#0A0A0A",
              }}
            >
              {project.visibility === "password" && <Lock className="h-2.5 w-2.5" />}
              {statusText}
            </span>
          ) : (
            <MediaKindBadge kind={badgeKind} />
          )}
        </div>
      </div>

      {/* Main Content Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p
              className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider tabular-nums"
              style={{ color: palette.muted }}
            >
              <span>{metaLine}</span>
              {project.client && (
                <span title={project.client} className="truncate">
                  · {project.client}
                </span>
              )}
            </p>
            <h3
              className="mt-1 text-lg sm:text-xl font-extrabold leading-snug"
              style={headingFontStyle}
            >
              {href && !isDashboard ? (
                <Link
                  href={href}
                  className="hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {project.title}
                </Link>
              ) : (
                project.title
              )}
            </h3>
          </div>

          {/* 44px touch/keyboard expand chevron button (only in expandable cardStyle) */}
          {allowExpand && (
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={detailsId}
              aria-label={
                expanded
                  ? `Collapse details for ${project.title}`
                  : `Expand details for ${project.title}`
              }
              onClick={togglePinned}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 cursor-pointer transition-colors"
              style={{
                backgroundColor: expanded ? accent : palette.surfaceAlt,
                color: expanded ? accentInk : palette.ink,
                borderColor: palette.border,
              }}
            >
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 motion-reduce:transition-none ${
                  expanded ? "rotate-180" : ""
                }`}
              />
            </button>
          )}
        </div>

        {/* Smooth Grid-Row Expandable Drawer (zero layout jump) */}
        <div
          id={detailsId}
          className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
            expanded ? "grid-rows-[1fr] opacity-100 mt-3" : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="min-h-0 overflow-hidden">
            <div
              className="space-y-3 border-t-2 pt-3 pb-2 pr-1.5"
              style={{ borderColor: `${palette.border}1F` }}
            >
              {project.description && (
                <p
                  className="text-sm leading-relaxed line-clamp-3"
                  style={{ color: palette.muted }}
                >
                  {project.description}
                </p>
              )}

              {(project.role || project.outcome) && (
                <div className="space-y-2 text-xs">
                  {project.role && (
                    <p className="font-bold" style={{ color: palette.muted }}>
                      Role:{" "}
                      <span style={{ color: palette.ink }}>{project.role}</span>
                    </p>
                  )}
                  {project.outcome && (
                    <div
                      className="flex items-start gap-2.5 rounded-xl border-2 px-3 py-2 font-extrabold leading-snug"
                      style={{
                        backgroundColor: palette.surfaceAlt,
                        color: palette.ink,
                        borderColor: `${palette.border}2E`,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="mt-1 h-2.5 w-2.5 shrink-0 rounded-sm border"
                        style={{
                          backgroundColor: accent,
                          borderColor: palette.border,
                        }}
                      />
                      <span>{project.outcome}</span>
                    </div>
                  )}
                </div>
              )}

              {!isDashboard && href && (
                <div className="pt-1 pb-1">
                  <Link
                    href={href}
                    tabIndex={expanded ? 0 : -1}
                    className="folio-press inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl border-2 px-4 py-2 text-xs font-extrabold whitespace-nowrap"
                    style={{
                      backgroundColor: accent,
                      color: accentInk,
                      borderColor: palette.border,
                      boxShadow: `3px 3px 0 ${palette.border}`,
                    }}
                  >
                    View case study
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Tool/Skill Chips & Dashboard Actions */}
        <div
          className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t-2 pt-3.5"
          style={{ borderColor: `${palette.border}1A` }}
        >
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {project.tags.slice(0, 3).map((tag) => {
              const Icon = pickTagIcon(tag);
              return (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    color: palette.ink,
                    borderColor: palette.border,
                  }}
                >
                  <Icon className="h-3 w-3 shrink-0" />
                  <span title={tag} className="truncate max-w-[120px]">{tag}</span>
                </span>
              );
            })}
          </div>

          {!isDashboard && href && !expanded && (
            <Link
              href={href}
              aria-label={`Open ${project.title}`}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2"
              style={{
                backgroundColor: palette.surfaceAlt,
                color: palette.ink,
                borderColor: palette.border,
              }}
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        {isDashboard && dashboardActions && (
          <div
            className="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t-2 pt-3"
            style={{ borderColor: `${palette.border}1A` }}
          >
            {dashboardActions}
          </div>
        )}
      </div>
    </article>
  );
}
