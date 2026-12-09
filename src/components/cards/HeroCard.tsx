import { getCloudinaryUrl } from "@/lib/media-url";
import {
  buildHeroGradientCss,
  getHeroBackgroundReadability,
  type HeroGradientId,
} from "@/lib/design-config";
import type {
  Experience,
  HeroVariant,
  Profile,
  Service,
  Skill,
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
  skills?: Skill[];
  variant?: HeroVariant;
  coverUrl?: string | null;
  coverFocal?: string;
  coverMode?: "image" | "gradient" | "solid" | "pattern";
  coverGradient?: HeroGradientId;
  coverColor?: string | null;
  palette: CardPalette;
  accent: string;
  accentInk: string;
  headingFontStyle: React.CSSProperties;
  ctaLabel?: string;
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
  return first.length > 24 ? `${first.slice(0, 22)}…` : first;
}

/**
 * Shared Studio Block Freelancer Hero Card:
 * - Rich tactile Studio Block composition matching the landing page & dashboard
 * - Framed cover with light bottom scrim (no muddy dark wash) + sticker avatar
 * - Real-data stat blocks (never shows 0 counts), skills chip row, platform pills
 * - Max two CTAs: pill "Get in touch" with circular arrow + "View work" if projects exist
 * - Share lives ONLY in the floating header (never duplicated here)
 */
export function HeroCard({
  profile,
  projectsCount,
  experiences,
  services,
  skills = [],
  variant = "light",
  coverUrl,
  coverFocal = "center",
  coverMode = "image",
  coverGradient = "accent-mesh",
  coverColor = null,
  palette,
  accent,
  accentInk,
  headingFontStyle,
  ctaLabel = "Get in touch",
  contactHref = "#contact",
  compact = false,
}: HeroCardProps) {
  const isFullBleed = variant === "full-bleed";
  const isSplit = variant === "split";
  const isTextOnly = variant === "text-only";

  const resolvedCover =
    coverMode === "image" && coverUrl
      ? getCloudinaryUrl(coverUrl, "gallery") ?? coverUrl
      : null;

  // Real-only stats (omit empty fields; NEVER show 0 projects)
  const yearsExp = computeExperienceYears(experiences);
  const startingPrice =
    services.find((s) => s.starting_price.trim().length > 0)?.starting_price.trim() ??
    null;

  const stats: Array<{
    icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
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

  const topSkills = skills.slice(0, compact ? 3 : 6);

  const isExternalCta =
    contactHref.startsWith("http://") ||
    contactHref.startsWith("https://") ||
    contactHref.startsWith("mailto:");

  const avatarNode = profile.avatar_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={getCloudinaryUrl(profile.avatar_url, "avatar") ?? profile.avatar_url}
      alt={profile.display_name}
      className={
        compact
          ? "h-16 w-16 rounded-[18px] object-cover border-[3px]"
          : "h-16 w-16 sm:h-24 sm:w-24 rounded-[18px] sm:rounded-[22px] object-cover border-[3px]"
      }
      style={{
        borderColor: isFullBleed ? "#F5F5F2" : palette.border,
        backgroundColor: palette.surface,
        boxShadow: `4px 4px 0 ${palette.border}`,
      }}
    />
  ) : (
    <div
      className={
        compact
          ? "flex h-16 w-16 items-center justify-center rounded-[18px] border-[3px] text-2xl font-extrabold"
          : "flex h-16 w-16 sm:h-24 sm:w-24 items-center justify-center rounded-[18px] sm:rounded-[22px] border-[3px] text-2xl sm:text-4xl font-extrabold"
      }
      style={{
        backgroundColor: accent,
        color: accentInk,
        borderColor: isFullBleed ? "#F5F5F2" : palette.border,
        boxShadow: `4px 4px 0 ${palette.border}`,
      }}
    >
      {(profile.display_name || "F").slice(0, 1).toUpperCase()}
    </div>
  );

  const readability = getHeroBackgroundReadability({
    coverMode,
    coverGradient,
    coverColor,
    accent,
    hasCoverImage: Boolean(resolvedCover),
  });
  const fbLight = isFullBleed && readability.isLightSurface;

  const generatedPatternStyle: React.CSSProperties =
    coverMode === "solid" && coverColor
      ? { backgroundColor: coverColor }
      : coverMode === "gradient"
        ? {
            backgroundColor: readability.isLightSurface ? "#F5F5F2" : "#141412",
            backgroundImage: buildHeroGradientCss(coverGradient, accent),
          }
        : {
            backgroundColor: isFullBleed ? "#141412" : palette.surfaceAlt,
            backgroundImage: isFullBleed
              ? buildHeroGradientCss("accent-mesh", accent)
              : `radial-gradient(${palette.border}24 1.25px, transparent 1.25px)`,
            backgroundSize: isFullBleed ? "100% 100%" : "18px 18px",
          };

  const cardDotOverlay: React.CSSProperties = {
    backgroundImage: `radial-gradient(${palette.border}14 1px, transparent 1px)`,
    backgroundSize: "20px 20px",
  };

  // ── VARIANT: Full-bleed background (entire HeroCard filled by image/gradient/solid; auto light/dark text)
  if (isFullBleed) {
    const scrimBackground = resolvedCover
      ? "linear-gradient(180deg, rgba(10,10,10,0.06) 0%, rgba(10,10,10,0.22) 34%, rgba(10,10,10,0.80) 66%, rgba(10,10,10,0.94) 100%)"
      : readability.needsScrim
        ? fbLight
          ? "linear-gradient(180deg, rgba(245,245,242,0.08) 0%, rgba(245,245,242,0.72) 100%)"
          : "linear-gradient(180deg, rgba(10,10,10,0.04) 0%, rgba(10,10,10,0.52) 100%)"
        : "none";

    return (
      <div
        className="relative overflow-hidden"
        style={{
          border: `2px solid ${palette.border}`,
          borderRadius: "var(--folio-card-radius, 24px)",
          boxShadow: `var(--folio-card-shadow, 6px 6px 0) ${palette.border}`,
          color: readability.textColor,
          ...generatedPatternStyle,
        }}
      >
        {resolvedCover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolvedCover}
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: coverFocal }}
          />
        )}

        {/* Protective gradient scrim ONLY where needed for WCAG AA readability */}
        {scrimBackground !== "none" && (
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{ background: scrimBackground }}
          />
        )}

        <div
          className={
            compact
              ? "relative z-10 p-5 pt-20 space-y-5"
              : "relative z-10 p-4 pt-10 sm:p-10 sm:pt-32 space-y-4 sm:space-y-6"
          }
        >
          {/* Sticker avatar + availability + location */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3.5">
              {avatarNode}
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={
                    fbLight
                      ? "inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-white/90 backdrop-blur-md px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap text-ink"
                      : "inline-flex items-center gap-1.5 rounded-full border-2 border-white/85 bg-black/75 backdrop-blur-md px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap text-white"
                  }
                  style={{ boxShadow: "3px 3px 0 #0A0A0A" }}
                >
                  {profile.availability === "open" ? (
                    <CheckCircle2 className={fbLight ? "h-3.5 w-3.5 shrink-0 text-emerald-700" : "h-3.5 w-3.5 shrink-0 text-emerald-300"} />
                  ) : (
                    <Clock className={fbLight ? "h-3.5 w-3.5 shrink-0 text-amber-700" : "h-3.5 w-3.5 shrink-0 text-amber-300"} />
                  )}
                  {profile.availability === "open"
                    ? "Open to work"
                    : "Currently booked"}
                </span>

                {profile.location.trim() && (
                  <span
                    className={
                      fbLight
                        ? "inline-flex items-center gap-1.5 rounded-full border border-ink/25 bg-white/80 backdrop-blur-md px-3 py-1.5 text-xs font-bold whitespace-nowrap text-ink"
                        : "inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-black/65 backdrop-blur-md px-3 py-1.5 text-xs font-bold whitespace-nowrap text-white/95"
                    }
                  >
                    <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
                    {formatShortLocation(profile.location)}
                  </span>
                )}
              </div>
            </div>

            {profile.cv_url && (
              <a
                href={profile.cv_url}
                target="_blank"
                rel="noopener noreferrer"
                className={
                  fbLight
                    ? "folio-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-ink bg-white/90 backdrop-blur-md px-4 text-xs font-extrabold whitespace-nowrap text-ink hover:bg-white transition-colors"
                    : "folio-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-white/75 bg-black/70 backdrop-blur-md px-4 text-xs font-extrabold whitespace-nowrap text-white hover:bg-black/85 transition-colors"
                }
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                Download CV
              </a>
            )}
          </div>

          {/* Identity */}
          <div>
            <h1
              className={
                compact
                  ? "text-xl sm:text-2xl font-extrabold leading-[1.12] tracking-tight"
                  : "text-[clamp(1.65rem,1.1rem+2.5vw,3.35rem)] font-extrabold leading-[1.08] tracking-tight"
              }
              style={{ ...headingFontStyle, color: readability.textColor }}
            >
              {profile.display_name}
            </h1>
            {profile.headline && (
              <p
                className={
                  compact
                    ? "mt-2 text-sm leading-relaxed"
                    : "mt-3 max-w-[60ch] text-base sm:text-xl leading-relaxed"
                }
                style={{ color: readability.mutedColor }}
              >
                {profile.headline}
              </p>
            )}
          </div>

          {/* Real Stat Block Tiles */}
          {stats.length > 0 && (
            <dl
              className={
                compact
                  ? "grid grid-cols-2 gap-2.5"
                  : "grid grid-cols-2 sm:grid-cols-4 gap-3"
              }
            >
              {stats.slice(0, 4).map((st) => {
                const Icon = st.icon;
                return (
                  <div
                    key={st.label}
                    className={
                      fbLight
                        ? "min-w-0 rounded-2xl border-2 border-ink/25 bg-white/80 backdrop-blur-md px-3.5 py-3"
                        : "min-w-0 rounded-2xl border-2 border-white/25 bg-black/50 backdrop-blur-md px-3.5 py-3"
                    }
                  >
                    <dt
                      className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider"
                      style={{ color: readability.mutedColor }}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
                      <span title={st.label} className="truncate">
                        {st.label}
                      </span>
                    </dt>
                    <dd
                      title={st.value}
                      className="mt-1 truncate font-heading text-lg sm:text-xl font-extrabold tabular-nums"
                      style={{ color: readability.textColor }}
                    >
                      {st.value}
                    </dd>
                  </div>
                );
              })}
            </dl>
          )}

          {/* Real Skills Chip Row */}
          {topSkills.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {topSkills.map((sk) => (
                <span
                  key={sk.id}
                  className={
                    fbLight
                      ? "inline-flex items-center rounded-full border-2 border-ink/30 bg-white/80 px-3 py-1 text-xs font-bold whitespace-nowrap text-ink"
                      : "inline-flex items-center rounded-full border border-white/35 bg-white/15 backdrop-blur-sm px-3 py-1 text-xs font-bold whitespace-nowrap text-white"
                  }
                >
                  {sk.name}
                </span>
              ))}
            </div>
          )}

          {/* Platform Link Pills */}
          {links.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {links.map((link) => {
                const Icon = pickPlatformIcon(link.label, link.url);
                return (
                  <a
                    key={link.label + link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={
                      fbLight
                        ? "inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 border-ink bg-white/90 backdrop-blur-md px-3.5 py-2 text-xs font-bold whitespace-nowrap text-ink hover:bg-white transition-colors"
                        : "inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 border-white/35 bg-black/55 backdrop-blur-md px-3.5 py-2 text-xs font-bold whitespace-nowrap text-white hover:bg-black/80 transition-colors"
                    }
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{link.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
                  </a>
                );
              })}
            </div>
          )}

          {/* Max 2 CTAs: Crisp white pill CTA with circular arrow (matches reference!) */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={contactHref}
              target={isExternalCta && contactHref.startsWith("http") ? "_blank" : undefined}
              rel={
                isExternalCta && contactHref.startsWith("http")
                  ? "noopener noreferrer"
                  : undefined
              }
              className={
                fbLight
                  ? "folio-press group inline-flex min-h-[52px] w-full sm:w-auto sm:min-w-[220px] items-center justify-between gap-4 rounded-full border-2 border-ink bg-ink p-1.5 pr-6 text-sm font-extrabold whitespace-nowrap text-surface shadow-[4px_4px_0_#0A0A0A]"
                  : "folio-press group inline-flex min-h-[52px] w-full sm:w-auto sm:min-w-[220px] items-center justify-between gap-4 rounded-full border-2 border-ink bg-[#F5F5F2] p-1.5 pr-6 text-sm font-extrabold whitespace-nowrap text-[#0A0A0A] shadow-[4px_4px_0_#0A0A0A]"
              }
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-ink transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                style={{
                  backgroundColor: fbLight ? accent : "#0A0A0A",
                  color: fbLight ? accentInk : "#F5F5F2",
                }}
              >
                <ArrowRight className="h-4 w-4" />
              </span>
              <span className="flex-1 text-center">{ctaLabel}</span>
            </a>

            {projectsCount > 0 && !compact && (
              <a
                href="#work"
                className={
                  fbLight
                    ? "folio-press inline-flex min-h-[48px] sm:min-h-[52px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-full border-2 border-ink bg-white/90 backdrop-blur-md px-5 text-sm font-extrabold whitespace-nowrap text-ink hover:bg-white transition-colors"
                    : "folio-press inline-flex min-h-[48px] sm:min-h-[52px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-full border-2 border-white/60 bg-black/60 backdrop-blur-md px-5 text-sm font-extrabold whitespace-nowrap text-white hover:bg-black/80 transition-colors"
                }
              >
                View work
                <ArrowUpRight className="h-4 w-4 shrink-0" />
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── VARIANT: Split 2-column Studio Block hero
  if (isSplit && !compact) {
    return (
      <div
        className="overflow-hidden p-4 sm:p-9 grid gap-5 sm:gap-7 lg:grid-cols-12 items-center"
        style={{
          backgroundColor: palette.surface,
          border: `2px solid ${palette.border}`,
          borderRadius: "var(--folio-card-radius, 24px)",
          boxShadow: `var(--folio-card-shadow, 6px 6px 0) ${palette.border}`,
          color: palette.ink,
          ...cardDotOverlay,
        }}
      >
        <div className="lg:col-span-7 space-y-5 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            {avatarNode}
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap"
                style={{
                  backgroundColor: palette.surface,
                  color: palette.ink,
                  borderColor: palette.border,
                  boxShadow: `2px 2px 0 ${palette.border}`,
                }}
              >
                {profile.availability === "open" ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                ) : (
                  <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                )}
                {profile.availability === "open" ? "Open to work" : "Currently booked"}
              </span>
              {profile.location.trim() && (
                <span
                  className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold whitespace-nowrap"
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    color: palette.ink,
                    borderColor: palette.border,
                  }}
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {formatShortLocation(profile.location)}
                </span>
              )}
            </div>
          </div>

          <h1
            className="text-[clamp(2rem,1.4rem+2.5vw,3.35rem)] font-extrabold leading-[1.08] tracking-tight"
            style={headingFontStyle}
          >
            {profile.display_name}
          </h1>

          {profile.headline && (
            <p
              className="max-w-[58ch] text-base sm:text-xl leading-relaxed"
              style={{ color: palette.muted }}
            >
              {profile.headline}
            </p>
          )}

          {stats.length > 0 && (
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {stats.slice(0, 3).map((st) => {
                const Icon = st.icon;
                return (
                  <div
                    key={st.label}
                    className="min-w-0 rounded-2xl border-2 px-3.5 py-2.5"
                    style={{
                      backgroundColor: palette.surface,
                      borderColor: palette.border,
                      boxShadow: `3px 3px 0 ${palette.border}`,
                    }}
                  >
                    <dt
                      className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider"
                      style={{ color: palette.muted }}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span title={st.label} className="truncate">
                        {st.label}
                      </span>
                    </dt>
                    <dd
                      title={st.value}
                      className="mt-0.5 truncate font-heading text-lg font-extrabold tabular-nums"
                    >
                      {st.value}
                    </dd>
                  </div>
                );
              })}
            </dl>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={contactHref}
              className="folio-press group inline-flex min-h-[52px] w-full sm:w-auto sm:min-w-[240px] items-center justify-between gap-4 rounded-full border-2 p-1.5 pr-6 text-sm font-extrabold whitespace-nowrap"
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
              <span className="flex-1 text-center">{ctaLabel}</span>
            </a>

            {projectsCount > 0 && (
              <a
                href="#work"
                className="folio-press inline-flex min-h-[48px] sm:min-h-[52px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-full border-2 px-5 text-sm font-extrabold whitespace-nowrap"
                style={{
                  backgroundColor: palette.surface,
                  color: palette.ink,
                  borderColor: palette.border,
                  boxShadow: `3px 3px 0 ${palette.border}`,
                }}
              >
                View work
                <ArrowUpRight className="h-4 w-4 shrink-0" />
              </a>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div
            className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] border-2"
            style={{
              borderColor: palette.border,
              boxShadow: `5px 5px 0 ${palette.border}`,
              ...generatedPatternStyle,
            }}
          >
            {resolvedCover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolvedCover}
                alt={`${profile.display_name} showcase cover`}
                className="h-full w-full object-cover"
                style={{ objectPosition: coverFocal }}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-6 text-center gap-3">
                <span
                  className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2"
                  style={{
                    backgroundColor: accent,
                    color: accentInk,
                    borderColor: palette.border,
                    boxShadow: `3px 3px 0 ${palette.border}`,
                  }}
                >
                  <Sparkles className="h-7 w-7" />
                </span>
                <p className="font-heading text-lg font-extrabold" style={headingFontStyle}>
                  {profile.display_name}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── DEFAULT: "Light card" (or "text-only") Studio Block Signature Hero
  return (
    <div
      className="overflow-hidden"
      style={{
        backgroundColor: palette.surface,
        border: `2px solid ${palette.border}`,
        borderRadius: "var(--folio-card-radius, 24px)",
        boxShadow: `var(--folio-card-shadow, 6px 6px 0) ${palette.border}`,
        color: palette.ink,
        ...cardDotOverlay,
      }}
    >
      {/* Top Framed Cover Stage (omitted for text-only) */}
      {!isTextOnly && (
        <div className={compact ? "p-3.5 pb-0" : "p-3 sm:p-5 pb-0"}>
          <div
            className={
              compact
                ? "relative h-28 w-full overflow-hidden rounded-[16px] border-2"
                : "relative h-36 sm:h-56 w-full overflow-hidden rounded-[16px] sm:rounded-[20px] border-2"
            }
            style={{
              borderColor: palette.border,
              boxShadow: `4px 4px 0 ${palette.border}`,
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
                  fetchPriority="high"
                  decoding="async"
                  className="h-full w-full object-cover"
                  style={{ objectPosition: coverFocal }}
                />
                {/* Whisper-light bottom edge scrim only so artwork shines clearly */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/30 to-transparent"
                />
              </>
            ) : coverMode === "gradient" || coverMode === "solid" ? (
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/20 to-transparent"
              />
            ) : (
              <>
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-3.5"
                  style={{ backgroundColor: accent }}
                />
                <div
                  aria-hidden="true"
                  className="absolute right-5 bottom-4 hidden sm:flex items-center gap-2 rounded-full border-2 px-3.5 py-1 text-[11px] font-extrabold"
                  style={{
                    backgroundColor: palette.surface,
                    color: palette.ink,
                    borderColor: palette.border,
                    boxShadow: `3px 3px 0 ${palette.border}`,
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {profile.profession ? profile.profession.replace("-", " ") : "Studio"}
                </div>
              </>
            )}

            {/* Availability pill pinned cleanly at top-right of cover */}
            <span
              className="absolute right-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1 text-xs font-extrabold whitespace-nowrap"
              style={{
                backgroundColor: palette.surface,
                color: palette.ink,
                borderColor: palette.border,
                boxShadow: `3px 3px 0 ${palette.border}`,
              }}
            >
              {profile.availability === "open" ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              ) : (
                <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              )}
              {profile.availability === "open" ? "Open to work" : "Currently booked"}
            </span>
          </div>
        </div>
      )}

      {/* Card Body with Overlapping Sticker Avatar */}
      <div className={compact ? "px-5 pb-5" : "px-4 pb-6 sm:px-9 sm:pb-10"}>
        <div
          className={
            isTextOnly
              ? "pt-5 sm:pt-6 flex flex-wrap items-center justify-between gap-3 sm:gap-4"
              : compact
                ? "flex flex-wrap items-end justify-between gap-3 pt-3"
                : "flex flex-wrap items-end justify-between gap-3 sm:gap-4 pt-3 sm:pt-4"
          }
        >
          <div
            className={
              isTextOnly
                ? "relative z-10 flex items-end gap-3"
                : compact
                  ? "relative z-10 -mt-11 flex items-end gap-3"
                  : "relative z-10 -mt-11 sm:-mt-16 flex items-end gap-3"
            }
          >
            {avatarNode}
            {isTextOnly && (
              <span
                className="inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1 text-xs font-extrabold whitespace-nowrap"
                style={{
                  backgroundColor: palette.surfaceAlt,
                  color: palette.ink,
                  borderColor: palette.border,
                }}
              >
                {profile.availability === "open" ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                ) : (
                  <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                )}
                {profile.availability === "open" ? "Open to work" : "Currently booked"}
              </span>
            )}
          </div>

          {/* On desktop (sm+), show links/CV beside avatar; on mobile, render below headline so name breathes first */}
          <div className="hidden sm:flex flex-wrap items-center gap-2">
            {links.slice(0, compact ? 2 : 3).map((link) => {
              const Icon = pickPlatformIcon(link.label, link.url);
              return (
                <a
                  key={link.label + link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="folio-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 px-3.5 py-2 text-xs font-extrabold whitespace-nowrap"
                  style={{
                    backgroundColor: palette.surface,
                    color: palette.ink,
                    borderColor: palette.border,
                    boxShadow: `2px 2px 0 ${palette.border}`,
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
                className="folio-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold whitespace-nowrap"
                style={{
                  backgroundColor: palette.surfaceAlt,
                  color: palette.ink,
                  borderColor: palette.border,
                  boxShadow: `2px 2px 0 ${palette.border}`,
                }}
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                Download CV
              </a>
            )}
          </div>
        </div>

        {/* Name, Location & Headline (generous mobile breathing room) */}
        <div className="mt-5 sm:mt-6 space-y-2.5">
          {profile.location.trim() && (
            <p
              className="inline-flex items-center gap-1.5 font-mono text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.12em]"
              style={{ color: palette.muted }}
            >
              <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
              {profile.location}
            </p>
          )}
          <h1
            className={
              compact
                ? "text-xl sm:text-2xl font-extrabold leading-[1.18]"
                : "text-[clamp(1.6rem,1.15rem+2.3vw,3.2rem)] font-extrabold leading-[1.16]"
            }
            style={headingFontStyle}
          >
            {profile.display_name}
          </h1>
          {profile.headline && (
            <p
              className={
                compact
                  ? "text-sm leading-relaxed"
                  : "max-w-[58ch] text-[15px] sm:text-lg leading-[1.6]"
              }
              style={{ color: palette.muted }}
            >
              {profile.headline}
            </p>
          )}
        </div>

        {/* Mobile-only compact swipeable links & CV row (placed below headline so identity breathes) */}
        {(links.length > 0 || profile.cv_url) && (
          <div className="mt-5 flex sm:hidden flex-nowrap items-center gap-2 overflow-x-auto folio-no-scrollbar pb-1.5 pr-1">
            {links.slice(0, compact ? 2 : 3).map((link) => {
              const Icon = pickPlatformIcon(link.label, link.url);
              return (
                <a
                  key={`m-${link.label}-${link.url}`}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-xs font-extrabold whitespace-nowrap"
                  style={{
                    backgroundColor: palette.surface,
                    color: palette.ink,
                    borderColor: palette.border,
                    boxShadow: `2px 2px 0 ${palette.border}`,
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
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-xs font-extrabold whitespace-nowrap"
                style={{
                  backgroundColor: palette.surfaceAlt,
                  color: palette.ink,
                  borderColor: palette.border,
                  boxShadow: `2px 2px 0 ${palette.border}`,
                }}
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                CV
              </a>
            )}
          </div>
        )}

        {/* Real-data Studio Block Stat Tiles (hidden completely if empty) */}
        {stats.length > 0 && (
          <dl
            className={
              compact
                ? "mt-5 grid grid-cols-2 gap-2.5"
                : "mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3"
            }
          >
            {stats.slice(0, 4).map((st) => {
              const Icon = st.icon;
              return (
                <div
                  key={st.label}
                  className="min-w-0 rounded-2xl border-2 px-4 py-3"
                  style={{
                    backgroundColor: palette.surface,
                    borderColor: palette.border,
                    boxShadow: `3px 3px 0 ${palette.border}`,
                  }}
                >
                  <dt
                    className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider"
                    style={{ color: palette.muted }}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span title={st.label} className="truncate">
                      {st.label}
                    </span>
                  </dt>
                  <dd
                    title={st.value}
                    className="mt-1 truncate font-heading text-lg sm:text-xl font-extrabold tabular-nums"
                  >
                    {st.value}
                  </dd>
                </div>
              );
            })}
          </dl>
        )}

        {/* Real Skills Chip Row (hidden if empty) */}
        {topSkills.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {topSkills.map((sk) => (
              <span
                key={sk.id}
                className="inline-flex items-center rounded-full border-2 px-3 py-1 text-xs font-extrabold whitespace-nowrap"
                style={{
                  backgroundColor: palette.surfaceAlt,
                  color: palette.ink,
                  borderColor: palette.border,
                }}
              >
                {sk.name}
              </span>
            ))}
          </div>
        )}

        {/* Max 2 CTAs: Dominant Pill "Get in touch" + optional "View work" */}
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <a
            href={contactHref}
            target={isExternalCta && contactHref.startsWith("http") ? "_blank" : undefined}
            rel={
              isExternalCta && contactHref.startsWith("http")
                ? "noopener noreferrer"
                : undefined
            }
            className="folio-press group inline-flex min-h-[48px] sm:min-h-[52px] w-full sm:w-auto sm:min-w-[220px] items-center justify-between gap-3 sm:gap-4 rounded-full border-2 p-1.5 pr-5 sm:pr-6 text-sm font-extrabold whitespace-nowrap"
            style={{
              backgroundColor: accent,
              color: accentInk,
              borderColor: palette.border,
              boxShadow: `4px 4px 0 ${palette.border}`,
            }}
          >
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
              style={{
                backgroundColor: palette.surface,
                color: palette.ink,
                borderColor: palette.border,
              }}
            >
              <ArrowRight className="h-4 w-4" />
            </span>
            <span className="flex-1 text-center">{ctaLabel}</span>
          </a>

          {projectsCount > 0 && !compact && (
            <a
              href="#work"
              className="folio-press inline-flex min-h-[48px] sm:min-h-[52px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-full border-2 px-5 text-sm font-extrabold whitespace-nowrap"
              style={{
                backgroundColor: palette.surface,
                color: palette.ink,
                borderColor: palette.border,
                boxShadow: `3px 3px 0 ${palette.border}`,
              }}
            >
              View work
              <ArrowUpRight className="h-4 w-4 shrink-0" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
