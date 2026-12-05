import { getCloudinaryUrl } from "@/lib/media-url";
import type {
  Experience,
  HeroVariant,
  Profile,
  Service,
  SocialLink,
} from "@/types/folio";
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  Download,
  FolderKanban,
  Globe,
  Layers,
  MapPin,
  Palette,
  Sparkles,
  Tag,
} from "lucide-react";

export interface CardPalette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  muted: string;
  border: string;
}

export interface HeroCardProps {
  profile: Profile;
  projectsCount: number;
  experiences: Experience[];
  services: Service[];
  variant?: HeroVariant;
  coverUrl?: string | null;
  palette: CardPalette;
  accent: string;
  accentInk: string;
  headingFontStyle: React.CSSProperties;
  shareSlot?: React.ReactNode;
  contactHref?: string;
  compact?: boolean;
}

function computeExperienceYears(experiences: Experience[]): string | null {
  if (!experiences.length) return null;
  const currentYear = new Date().getFullYear();
  let earliest = currentYear;
  let found = false;
  for (const ex of experiences) {
    const match = ex.start_date.match(/\b(19|20)\d{2}\b/);
    if (match) {
      const y = Number(match[0]);
      if (y >= 1970 && y <= currentYear) {
        earliest = Math.min(earliest, y);
        found = true;
      }
    }
  }
  if (!found) return null;
  const diff = Math.max(1, currentYear - earliest);
  return `${diff}+ yrs`;
}

function pickPlatformIcon(label: string, url: string) {
  const hay = `${label} ${url}`.toLowerCase();
  if (hay.includes("github") || hay.includes("gitlab") || hay.includes("code")) {
    return Code2;
  }
  if (hay.includes("dribbble") || hay.includes("behance") || hay.includes("figma")) {
    return Palette;
  }
  if (hay.includes("linkedin")) return Briefcase;
  if (hay.includes("x.com") || hay.includes("twitter")) return Compass;
  return Globe;
}

function formatShortLocation(loc: string): string {
  const first = loc.split("·")[0]?.trim() || loc.trim();
  return first.length > 22 ? `${first.slice(0, 20)}…` : first;
}

/**
 * Shared Studio Block Freelancer Hero Card used on public portfolios,
 * Design Studio preview, and Profile live preview.
 * Supports "light" (cover banner + overlapping avatar) and "full-bleed"
 * (full-bleed cover behind dark scrim), strictly using real fields only.
 */
export function HeroCard({
  profile,
  projectsCount,
  experiences,
  services,
  variant = "light",
  coverUrl,
  palette,
  accent,
  accentInk,
  headingFontStyle,
  shareSlot,
  contactHref = "#contact",
  compact = false,
}: HeroCardProps) {
  const isFullBleed = variant === "full-bleed";
  const resolvedCover = coverUrl
    ? getCloudinaryUrl(coverUrl, "gallery") ?? coverUrl
    : null;

  // Real-only stats (2 to 4 items; omit any empty field)
  const yearsExp = computeExperienceYears(experiences);
  const startingPrice =
    services.find((s) => s.starting_price.trim().length > 0)?.starting_price.trim() ??
    null;

  const stats: Array<{
    icon: React.ComponentType<{ className?: string }>;
    value: string;
    label: string;
  }> = [];

  if (projectsCount > 0) {
    stats.push({
      icon: FolderKanban,
      value: String(projectsCount),
      label: projectsCount === 1 ? "Project" : "Projects",
    });
  }
  if (yearsExp) {
    stats.push({
      icon: Briefcase,
      value: yearsExp,
      label: "Experience",
    });
  }
  if (startingPrice) {
    stats.push({
      icon: Tag,
      value: startingPrice,
      label: "Starting at",
    });
  }
  if (profile.location.trim()) {
    stats.push({
      icon: MapPin,
      value: formatShortLocation(profile.location),
      label: "Location",
    });
  }

  const links: SocialLink[] = Array.isArray(profile.links)
    ? profile.links.filter((l) => l.label.trim() && l.url.trim()).slice(0, 4)
    : [];

  const primaryLink = links[0] ?? null;
  const PrimaryLinkIcon = primaryLink
    ? pickPlatformIcon(primaryLink.label, primaryLink.url)
    : Layers;

  const avatarNode = profile.avatar_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={getCloudinaryUrl(profile.avatar_url, "avatar") ?? profile.avatar_url}
      alt={profile.display_name}
      className={
        compact
          ? "h-16 w-16 rounded-[18px] object-cover border-[3px]"
          : "h-20 w-20 sm:h-24 sm:w-24 rounded-[22px] object-cover border-[3px]"
      }
      style={{
        borderColor: isFullBleed ? "#F5F5F2" : palette.border,
        backgroundColor: palette.surface,
        boxShadow: `3px 3px 0 ${palette.border}`,
      }}
    />
  ) : (
    <div
      className={
        compact
          ? "flex h-16 w-16 items-center justify-center rounded-[18px] border-[3px] text-2xl font-extrabold"
          : "flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-[22px] border-[3px] text-3xl sm:text-4xl font-extrabold"
      }
      style={{
        backgroundColor: accent,
        color: accentInk,
        borderColor: isFullBleed ? "#F5F5F2" : palette.border,
        boxShadow: `3px 3px 0 ${palette.border}`,
      }}
    >
      {(profile.display_name || "F").slice(0, 1).toUpperCase()}
    </div>
  );

  const generatedPatternStyle: React.CSSProperties = {
    backgroundColor: isFullBleed ? "#141412" : palette.surfaceAlt,
    backgroundImage: isFullBleed
      ? `radial-gradient(${accent}55 1.5px, transparent 1.5px), linear-gradient(135deg, #0A0A0A 0%, #1F1F1C 60%, #2A2420 100%)`
      : `radial-gradient(${palette.border}26 1.25px, transparent 1.25px)`,
    backgroundSize: isFullBleed ? "22px 22px, 100% 100%" : "18px 18px",
  };

  if (isFullBleed) {
    return (
      <div
        className="relative overflow-hidden"
        style={{
          border: `2px solid ${palette.border}`,
          borderRadius: "24px",
          boxShadow: `6px 6px 0 ${palette.border}`,
          color: "#F5F5F2",
          ...generatedPatternStyle,
        }}
      >
        {/* Full-bleed cover image */}
        {resolvedCover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolvedCover}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}

        {/* High-contrast dark scrim ensuring AAA contrast over any cover */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: resolvedCover
              ? "linear-gradient(180deg, rgba(10,10,10,0.58) 0%, rgba(10,10,10,0.88) 42%, rgba(10,10,10,0.97) 100%)"
              : "linear-gradient(180deg, rgba(10,10,10,0.28) 0%, rgba(10,10,10,0.92) 100%)",
          }}
        />

        <div
          className={
            compact
              ? "relative z-10 p-5 space-y-5"
              : "relative z-10 p-6 sm:p-10 space-y-6"
          }
        >
          {/* Top row: Avatar + availability + share / platform badge */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              {avatarNode}
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-black/55 backdrop-blur-md px-3 py-1 text-xs font-extrabold text-white">
                  {profile.availability === "open" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <Clock className="h-3.5 w-3.5 text-amber-300" />
                  )}
                  {profile.availability === "open"
                    ? "Open to work"
                    : "Currently booked"}
                </span>

                {primaryLink && (
                  <div>
                    <a
                      href={primaryLink.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/30 bg-black/45 backdrop-blur-md px-3.5 py-2 text-xs font-bold whitespace-nowrap text-white/95 hover:bg-black/70 transition-colors"
                    >
                      <PrimaryLinkIcon className="h-3.5 w-3.5 shrink-0" />
                      <span>{primaryLink.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
                    </a>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {profile.cv_url && (
                <a
                  href={profile.cv_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-white/40 bg-black/55 backdrop-blur-md px-3.5 text-xs font-extrabold text-white hover:bg-black/75 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  CV
                </a>
              )}
              {shareSlot}
            </div>
          </div>

          {/* Identity */}
          <div>
            <h1
              className={
                compact
                  ? "text-2xl font-extrabold leading-[1.15] tracking-tight text-white"
                  : "text-3xl sm:text-5xl font-extrabold leading-[1.12] tracking-tight text-white"
              }
              style={headingFontStyle}
            >
              {profile.display_name}
            </h1>
            {profile.headline && (
              <p
                className={
                  compact
                    ? "mt-1.5 text-sm leading-relaxed text-white/85"
                    : "mt-3 max-w-2xl text-base sm:text-xl leading-relaxed text-white/85"
                }
              >
                {profile.headline}
              </p>
            )}
          </div>

          {/* Real Stats Row (only populated fields) */}
          {stats.length > 0 && (
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-y border-white/20 py-4">
              {stats.slice(0, 4).map((st) => {
                const Icon = st.icon;
                return (
                  <div key={st.label} className="min-w-0">
                    <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/75">
                      <Icon className="h-3.5 w-3.5 shrink-0 text-accent" />
                      <span title={st.label} className="truncate">{st.label}</span>
                    </dt>
                    <dd title={st.value} className="mt-1 truncate font-heading text-lg sm:text-xl font-extrabold tabular-nums text-white">
                      {st.value}
                    </dd>
                  </div>
                );
              })}
            </dl>
          )}

          {/* Additional platform pills from real links */}
          {links.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {links.slice(1).map((link) => {
                const Icon = pickPlatformIcon(link.label, link.url);
                return (
                  <a
                    key={link.label + link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/30 bg-black/45 backdrop-blur-md px-3.5 py-2 text-xs font-bold whitespace-nowrap text-white/95 hover:bg-black/70 transition-colors"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    {link.label}
                  </a>
                );
              })}
            </div>
          )}

          {/* Full-width Pill CTA "Get in touch" with circular left arrow */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={contactHref}
              className="folio-press group inline-flex w-full sm:w-auto sm:min-w-[270px] items-center justify-between gap-4 rounded-full border-2 border-ink bg-surface p-1.5 pr-6 text-sm font-extrabold text-ink shadow-[4px_4px_0_#0A0A0A]"
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-ink transition-transform group-hover:translate-x-0.5"
                style={{ backgroundColor: accent, color: accentInk }}
              >
                <ArrowRight className="h-4 w-4" />
              </span>
              <span className="flex-1 text-center">Get in touch</span>
            </a>

            {projectsCount > 0 && !compact && (
              <a
                href="#work"
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border-2 border-white/40 bg-black/50 backdrop-blur-md px-5 text-sm font-extrabold text-white hover:bg-black/75 transition-colors"
              >
                See selected work
                <ArrowUpRight className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Default: "Light card" Studio Block variant (cover header + overlapping avatar)
  return (
    <div
      className="overflow-hidden"
      style={{
        backgroundColor: palette.surface,
        border: `2px solid ${palette.border}`,
        borderRadius: "24px",
        boxShadow: `6px 6px 0 ${palette.border}`,
        color: palette.ink,
      }}
    >
      {/* Inset Studio Block Cover Banner */}
      <div className={compact ? "p-3 pb-0" : "p-3.5 sm:p-4 pb-0"}>
        <div
          className={
            compact
              ? "relative h-24 w-full overflow-hidden rounded-[16px] border-2"
              : "relative h-36 sm:h-48 w-full overflow-hidden rounded-[18px] border-2"
          }
          style={{
            borderColor: palette.border,
            ...generatedPatternStyle,
          }}
        >
          {resolvedCover ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolvedCover}
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15"
              />
            </>
          ) : (
            <>
              {/* Geometric Studio Block accent strip inside generated cover */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-3"
                style={{ backgroundColor: accent }}
              />
              <div
                aria-hidden="true"
                className="absolute right-5 bottom-4 hidden sm:flex items-center gap-2 rounded-full border-2 px-3 py-1 text-[11px] font-extrabold"
                style={{
                  backgroundColor: palette.surface,
                  color: palette.ink,
                  borderColor: palette.border,
                  boxShadow: `2px 2px 0 ${palette.border}`,
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Studio Block
              </div>
            </>
          )}

          {/* Availability pill pinned cleanly at top-right of cover */}
          <span
            className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs font-extrabold"
            style={{
              backgroundColor: palette.surface,
              color: palette.ink,
              borderColor: palette.border,
              boxShadow: `2px 2px 0 ${palette.border}`,
            }}
          >
            {profile.availability === "open" ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
            ) : (
              <Clock className="h-3.5 w-3.5 text-amber-700" />
            )}
            {profile.availability === "open" ? "Open to work" : "Currently booked"}
          </span>
        </div>
      </div>

      {/* Card Body with Overlapping Avatar */}
      <div className={compact ? "px-5 pb-5" : "px-6 pb-7 sm:px-9 sm:pb-9"}>
        <div
          className={
            compact
              ? "-mt-8 flex items-end justify-between gap-3"
              : "-mt-10 sm:-mt-12 flex flex-wrap items-end justify-between gap-4"
          }
        >
          <div className="relative z-10">{avatarNode}</div>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            {links.slice(0, compact ? 1 : 3).map((link) => {
              const Icon = pickPlatformIcon(link.label, link.url);
              return (
                <a
                  key={link.label + link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-transform hover:-translate-y-0.5"
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    color: palette.ink,
                    borderColor: palette.border,
                  }}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{link.label}</span>
                </a>
              );
            })}
            {profile.cv_url && (
              <a
                href={profile.cv_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold whitespace-nowrap transition-transform hover:-translate-y-0.5"
                style={{
                  backgroundColor: palette.surfaceAlt,
                  color: palette.ink,
                  borderColor: palette.border,
                }}
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                Download CV
              </a>
            )}
            {shareSlot}
          </div>
        </div>

        {/* Name & Headline */}
        <div className="mt-5">
          <h1
            className={
              compact
                ? "text-2xl font-extrabold leading-[1.15] tracking-tight"
                : "text-3xl sm:text-5xl font-extrabold leading-[1.12] tracking-tight"
            }
            style={headingFontStyle}
          >
            {profile.display_name}
          </h1>
          {profile.headline && (
            <p
              className={
                compact
                  ? "mt-1.5 text-sm leading-relaxed"
                  : "mt-3 max-w-2xl text-base sm:text-xl leading-relaxed"
              }
              style={{ color: palette.muted }}
            >
              {profile.headline}
            </p>
          )}
        </div>

        {/* Real-data Stats Row (hidden completely if no stats exist) */}
        {stats.length > 0 && (
          <dl
            className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3.5 border-y-2 py-4"
            style={{ borderColor: `${palette.border}22` }}
          >
            {stats.slice(0, 4).map((st) => {
              const Icon = st.icon;
              return (
                <div key={st.label} className="min-w-0">
                  <dt
                    className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider"
                    style={{ color: palette.muted }}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span title={st.label} className="truncate">{st.label}</span>
                  </dt>
                  <dd title={st.value} className="mt-1 truncate font-heading text-lg sm:text-xl font-extrabold tabular-nums">
                    {st.value}
                  </dd>
                </div>
              );
            })}
          </dl>
        )}

        {/* Dominant Pill CTA "Get in touch" with circular left arrow + secondary Work anchor */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href={contactHref}
            className="folio-press group inline-flex w-full sm:w-auto sm:min-w-[270px] items-center justify-between gap-4 rounded-full border-2 p-1.5 pr-6 text-sm font-extrabold"
            style={{
              backgroundColor: accent,
              color: accentInk,
              borderColor: palette.border,
              boxShadow: `4px 4px 0 ${palette.border}`,
            }}
          >
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-transform group-hover:translate-x-0.5"
              style={{
                backgroundColor: palette.surface,
                color: palette.ink,
                borderColor: palette.border,
              }}
            >
              <ArrowRight className="h-4 w-4" />
            </span>
            <span className="flex-1 text-center">Get in touch</span>
          </a>

          {projectsCount > 0 && !compact && (
            <a
              href="#work"
              className="folio-press inline-flex min-h-[48px] items-center gap-1.5 rounded-full border-2 px-5 text-sm font-bold"
              style={{
                backgroundColor: palette.surfaceAlt,
                color: palette.ink,
                borderColor: palette.border,
              }}
            >
              See selected work
              <ArrowUpRight className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
