import Link from "next/link";
import {
  DEFAULT_SECTIONS,
  FONT_PAIRINGS,
  STUDIO_THEME,
} from "@/lib/constants";
import {
  designToStyleTokens,
  ensureAccessibleAccent,
  getCustomSectionTitle,
  resolveDesignConfig,
} from "@/lib/design-config";
import { getSiteUrl } from "@/lib/utils";
import { getCloudinaryUrl } from "@/lib/media-url";
import type {
  ExtraContact,
  FontPairingId,
  PortfolioBundle,
  Section,
  SkillLevel,
  WorkGridLayout,
} from "@/types/folio";
import { ContactForm } from "./ContactForm";
import { WorkGridSection } from "./WorkGridSection";
import { MobileHireBar } from "./MobileHireBar";
import { PortfolioHeader, type PortfolioNavItem } from "./PortfolioHeader";
import { ScrollReveal } from "./ScrollReveal";
import { HeroCard } from "@/components/cards/HeroCard";
import { FeaturedProjectCard } from "@/components/cards/FeaturedProjectCard";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { SmileMotif } from "@/components/brand/SmileMotif";
import {
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Clock,
  Eye,
  FolderPlus,
  Mail,
  MapPin,
  Quote,
  Sparkles,
} from "lucide-react";

interface PortfolioViewProps {
  bundle: PortfolioBundle;
  previewMode?: boolean;
  demoMode?: boolean;
  shareSlot?: React.ReactNode;
}

const SKILL_LEVEL_SEGMENTS: Record<SkillLevel, number> = {
  beginner: 1,
  intermediate: 2,
  proficient: 3,
  expert: 4,
};

function SectionHeading({
  number,
  eyebrow,
  title,
  id,
  palette,
  accent,
  accentInk,
  headingFontStyle,
}: {
  number: string;
  eyebrow: string;
  title: string;
  id: string;
  palette: { ink: string; muted: string; border: string; surface: string };
  accent: string;
  accentInk: string;
  headingFontStyle: React.CSSProperties;
}) {
  return (
    <div className="mb-7 sm:mb-8 flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-start gap-3.5">
        <span
          className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 font-mono text-xs font-extrabold tabular-nums"
          style={{
            backgroundColor: accent,
            color: accentInk,
            borderColor: palette.border,
            boxShadow: `3px 3px 0 ${palette.border}`,
          }}
        >
          {number}
        </span>
        <div className="space-y-1">
          <p
            className="font-mono text-[11px] font-extrabold uppercase tracking-[0.14em]"
            style={{ color: palette.muted }}
          >
            {eyebrow}
          </p>
          <h2
            id={id}
            className="text-[clamp(1.3rem,1.05rem+1.2vw,2rem)] font-extrabold leading-[1.2]"
            style={{ ...headingFontStyle, color: palette.ink }}
          >
            {title}
          </h2>
        </div>
      </div>
    </div>
  );
}

export function PortfolioView({
  bundle,
  previewMode = false,
  demoMode = false,
  shareSlot,
}: PortfolioViewProps) {
  const { profile, projects, skills, experiences, services, testimonials } = bundle;

  const orderedSections: Section[] =
    bundle.sections.length > 0
      ? [...bundle.sections].sort((a, b) => a.position - b.position)
      : DEFAULT_SECTIONS.map((s, idx) => ({
          id: `fallback-${s.type}`,
          profile_id: profile.id,
          type: s.type,
          position: idx,
          visible: s.defaultVisible,
          config: s.type === "work_grid" ? { layout: "grid" } : {},
          created_at: "",
        }));

  const heroSec = orderedSections.find((s) => s.type === "hero") ?? null;
  const design = resolveDesignConfig(profile, heroSec);

  const themeSpec = STUDIO_THEME;
  const effectiveMode = design.appearance === "dark" ? "dark" : "light";
  const palette = effectiveMode === "dark" ? themeSpec.dark : themeSpec.light;
  const accessibleAccent = ensureAccessibleAccent(design.accent);
  const accent = accessibleAccent.accent;
  const accentInk = accessibleAccent.ink;
  const designTokens = designToStyleTokens(design, palette.border);

  const fontKey = (
    design.fontPairing in FONT_PAIRINGS ? design.fontPairing : themeSpec.defaultFont
  ) as FontPairingId;
  const fontSpec = FONT_PAIRINGS[fontKey];

  const featuredProject = projects.find((p) => p.featured) ?? projects[0] ?? null;
  // Views counter: strict freelancer opt-in, rendered subtly in the footer ONLY
  const showViews = design.showViews === true;
  const totalViews = bundle.totalViews ?? 0;
  const contactFormEnabled = profile.contact_form_enabled !== false;
  const extraContacts: ExtraContact[] = Array.isArray(profile.extra_contacts)
    ? profile.extra_contacts
    : [];
  const profileLinks = Array.isArray(profile.links)
    ? profile.links.filter((l) => l.label.trim() && l.url.trim())
    : [];

  const ctaLabel = design.ctaLabel || "Get in touch";
  const ctaHref =
    design.ctaTarget === "calendar" && design.ctaUrl
      ? design.ctaUrl
      : design.ctaTarget === "email" && profile.contact_email
        ? `mailto:${profile.contact_email}`
        : "#contact";

  // Hide empty sections completely from visitors (no "nothing here" blocks, no 0 counts)
  const renderableSections = orderedSections.filter((s) => {
    if (!s.visible) return false;
    if (s.type === "about") return Boolean(profile.bio.trim() || profileLinks.length > 0);
    if (s.type === "featured_project") return Boolean(featuredProject);
    if (s.type === "work_grid") return projects.length > 0;
    if (s.type === "skills") return skills.length > 0;
    if (s.type === "experience") return experiences.length > 0;
    if (s.type === "services") return services.length > 0;
    if (s.type === "testimonials") return testimonials.length > 0;
    if (s.type === "contact") {
      return Boolean(
        contactFormEnabled || profile.contact_email.trim() || extraContacts.length > 0
      );
    }
    return true;
  });

  // Compute sequential numbered badges ("01", "02"...) over visible non-hero sections
  const sectionNumbers = new Map<string, string>();
  let numCounter = 0;
  for (const sec of renderableSections) {
    if (sec.type === "hero") continue;
    numCounter += 1;
    sectionNumbers.set(sec.id, String(numCounter).padStart(2, "0"));
  }

  // Build header anchor links ONLY for sections with content (header hides nav if <=1)
  const navItems: PortfolioNavItem[] = [];
  const navSeen = new Set<string>();
  const addNav = (id: string, label: string) => {
    if (navSeen.has(id)) return;
    navSeen.add(id);
    navItems.push({ id, label });
  };
  for (const sec of renderableSections) {
    if (sec.type === "featured_project" || sec.type === "work_grid") addNav("work", "Work");
    else if (sec.type === "about") addNav("about", "About");
    else if (sec.type === "skills") addNav("skills", "Skills");
    else if (sec.type === "experience") addNav("experience", "Experience");
    else if (sec.type === "services") addNav("services", "Services");
    else if (sec.type === "contact") addNav("contact", "Contact");
  }

  const cardStyle: React.CSSProperties = {
    backgroundColor: palette.surface,
    border: `${designTokens.borderWidth} solid ${palette.border}`,
    borderRadius: designTokens.radius,
    boxShadow: designTokens.shadow,
  };

  const projectHref = (slug: string) => {
    if (previewMode) return "#";
    if (demoMode) return `/demo/${slug}`;
    return `/${profile.username}/${slug}`;
  };

  const headingFontStyle: React.CSSProperties = {
    fontFamily: `${fontSpec.headingVar}, ui-sans-serif, system-ui, sans-serif`,
  };

  // Tactile Studio Block dot-grid canvas texture (light & dark parity)
  const dotColor =
    profile.mode === "dark" ? "rgba(245,245,242,0.08)" : "rgba(10,10,10,0.09)";

  // Quick facts for the two-column About composition (real data only)
  const quickFacts = [
    profile.location.trim()
      ? { icon: MapPin, label: "Based in", value: profile.location.trim() }
      : null,
    {
      icon: profile.availability === "open" ? CheckCircle2 : Clock,
      label: "Status",
      value: profile.availability === "open" ? "Open to new projects" : "Currently booked",
    },
    profile.profession
      ? {
          icon: Sparkles,
          label: "Specialty",
          value: profile.profession.replace("-", " "),
        }
      : null,
    experiences.length > 0
      ? {
          icon: Briefcase,
          label: "Recent role",
          value: experiences[0]!.role,
        }
      : null,
  ].filter(Boolean) as Array<{
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    value: string;
  }>;

  // JSON-LD Person structured data (real public pages & demo only)
  const siteUrl = getSiteUrl();
  const personJsonLd = !previewMode
    ? {
        "@context": "https://schema.org",
        "@type": "Person",
        name: profile.display_name,
        description: profile.headline || profile.bio.slice(0, 200),
        url: demoMode
          ? `${siteUrl}/demo`
          : `${siteUrl}/${profile.username ?? ""}`,
        ...(profile.avatar_url ? { image: profile.avatar_url } : {}),
        ...(profile.location
          ? { homeLocation: { "@type": "Place", name: profile.location } }
          : {}),
        ...(profileLinks.length > 0
          ? { sameAs: profileLinks.map((l) => l.url) }
          : {}),
        ...(skills.length > 0 ? { knowsAbout: skills.map((s) => s.name) } : {}),
      }
    : null;

  return (
    <div
      id="top"
      className={
        previewMode
          ? "w-full transition-colors duration-200"
          : "min-h-screen w-full transition-colors duration-200"
      }
      style={{
        ...designTokens.cssVars,
        backgroundColor: palette.bg,
        backgroundImage: `radial-gradient(${dotColor} 1.2px, transparent 1.2px)`,
        backgroundSize: "24px 24px",
        color: palette.ink,
        fontFamily: `${fontSpec.bodyVar}, ui-sans-serif, system-ui, sans-serif`,
      }}
    >
      {!previewMode && (
        <a href="#main-content" className="folio-skip-link">
          Skip to main content
        </a>
      )}

      {personJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
      )}

      {/* Floating Studio Block Header (Share lives ONLY here) */}
      <PortfolioHeader
        displayName={profile.display_name}
        avatarUrl={profile.avatar_url}
        availability={profile.availability}
        navItems={navItems}
        palette={palette}
        accent={accent}
        accentInk={accentInk}
        headingFontStyle={headingFontStyle}
        shareSlot={shareSlot}
        ctaLabel={ctaLabel}
        ctaHref={ctaHref}
        headerStyle={design.headerStyle}
        previewMode={previewMode}
      />

      <main
        id="main-content"
        className={
          previewMode
            ? `mx-auto w-full max-w-[1120px] px-5 py-7 sm:px-7 sm:py-9 ${designTokens.sectionGapClass}`
            : `folio-container py-[clamp(1.75rem,4.5vw,3.5rem)] ${designTokens.sectionGapClass}`
        }
      >
        {renderableSections.map((section) => {
          const secNum = sectionNumbers.get(section.id) ?? "01";

          if (section.type === "hero") {
            return (
              <section key={section.id} aria-label="Introduction" className="space-y-5">
                <HeroCard
                  profile={profile}
                  projectsCount={projects.length}
                  experiences={experiences}
                  services={services}
                  skills={skills}
                  variant={design.heroVariant}
                  coverUrl={design.coverUrl ?? null}
                  coverFocal={design.coverFocal}
                  coverMode={design.coverMode}
                  coverGradient={design.coverGradient}
                  coverColor={design.coverColor}
                  palette={palette}
                  accent={accent}
                  accentInk={accentInk}
                  headingFontStyle={headingFontStyle}
                  ctaLabel={ctaLabel}
                  contactHref={ctaHref}
                />

                {/* Owner-only preview nudge when account has no published projects yet */}
                {previewMode && projects.length === 0 && (
                  <div
                    className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6"
                    style={cardStyle}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <SmileMotif size={44} mood="curious" className="shrink-0" />
                      <div className="min-w-0">
                        <p className="font-heading text-base font-extrabold">
                          Publish your first project
                        </p>
                        <p className="text-xs sm:text-sm" style={{ color: palette.muted }}>
                          Only you see this nudge in preview — visitors won&apos;t see empty
                          work slots.
                        </p>
                      </div>
                    </div>
                    <Link
                      href="/dashboard/projects?new=1"
                      className="folio-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-4 py-2 text-xs font-extrabold whitespace-nowrap"
                      style={{
                        backgroundColor: accent,
                        color: accentInk,
                        borderColor: palette.border,
                        boxShadow: `3px 3px 0 ${palette.border}`,
                      }}
                    >
                      <FolderPlus className="h-4 w-4 shrink-0" />
                      Add project
                    </Link>
                  </div>
                )}
              </section>
            );
          }

          if (section.type === "featured_project") {
            if (!featuredProject) return null;
            return (
              <ScrollReveal key={section.id}>
                <section
                  id={renderableSections.some((s) => s.type === "work_grid") ? undefined : "work"}
                  aria-labelledby="heading-featured"
                  className="scroll-mt-28"
                >
                  <SectionHeading
                    number={secNum}
                    eyebrow="Spotlight Case Study"
                    title={getCustomSectionTitle(design, "featured_project", "Featured Work")}
                    id="heading-featured"
                    palette={palette}
                    accent={accent}
                    accentInk={accentInk}
                    headingFontStyle={headingFontStyle}
                  />

                  <FeaturedProjectCard
                    project={featuredProject}
                    href={projectHref(featuredProject.slug)}
                    palette={palette}
                    accent={accent}
                    accentInk={accentInk}
                    headingFontStyle={headingFontStyle}
                  />
                </section>
              </ScrollReveal>
            );
          }

          if (section.type === "work_grid") {
            if (projects.length === 0) return null;
            const layout: WorkGridLayout = section.config?.layout ?? "grid";
            const hrefPrefix = previewMode
              ? null
              : demoMode
                ? "/demo"
                : `/${profile.username}`;
            return (
              <ScrollReveal key={section.id}>
                <WorkGridSection
                  projects={projects}
                  layout={layout}
                  gridLayout={design.gridLayout}
                  projectCardStyle={design.cardStyle}
                  palette={palette}
                  accent={accent}
                  accentInk={accentInk}
                  cardStyle={cardStyle}
                  headingFontStyle={headingFontStyle}
                  hrefPrefix={hrefPrefix}
                  sectionNumber={secNum}
                  sectionTitle={getCustomSectionTitle(design, "work_grid", "Selected Work")}
                />
              </ScrollReveal>
            );
          }

          if (section.type === "about") {
            return (
              <ScrollReveal key={section.id}>
                <section
                  id="about"
                  aria-labelledby="heading-about"
                  className="scroll-mt-28"
                >
                  <SectionHeading
                    number={secNum}
                    eyebrow="About"
                    title={getCustomSectionTitle(
                      design,
                      "about",
                      `Working with ${profile.display_name}`
                    )}
                    id="heading-about"
                    palette={palette}
                    accent={accent}
                    accentInk={accentInk}
                    headingFontStyle={headingFontStyle}
                  />

                  {/* Two-column Studio Block composition: photo sticker + quick facts | bio + links */}
                  <div className="grid gap-5 lg:grid-cols-12 items-start">
                    <div className="lg:col-span-5 space-y-4">
                      {/* Photo / Studio Monogram Sticker Card */}
                      <div className="p-5 flex items-center gap-4" style={cardStyle}>
                        {profile.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={
                              getCloudinaryUrl(profile.avatar_url, "avatar") ??
                              profile.avatar_url
                            }
                            alt={profile.display_name}
                            loading="lazy"
                            className="h-20 w-20 shrink-0 rounded-[18px] border-2 object-cover"
                            style={{
                              borderColor: palette.border,
                              boxShadow: `3px 3px 0 ${palette.border}`,
                            }}
                          />
                        ) : (
                          <div
                            className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[18px] border-2 font-heading text-3xl font-extrabold"
                            style={{
                              backgroundColor: accent,
                              color: accentInk,
                              borderColor: palette.border,
                              boxShadow: `3px 3px 0 ${palette.border}`,
                            }}
                          >
                            {(profile.display_name || "F").slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p
                            className="font-heading text-lg font-extrabold truncate"
                            style={headingFontStyle}
                          >
                            {profile.display_name}
                          </p>
                          <p
                            className="mt-0.5 text-xs font-semibold capitalize"
                            style={{ color: palette.muted }}
                          >
                            {profile.profession
                              ? profile.profession.replace("-", " ")
                              : "Independent Creator"}
                          </p>
                        </div>
                      </div>

                      {/* Quick Facts Block Grid */}
                      {quickFacts.length > 0 && (
                        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                          {quickFacts.slice(0, 3).map((fact) => {
                            const Icon = fact.icon;
                            return (
                              <div
                                key={fact.label}
                                className="flex items-center gap-3 px-4 py-3.5"
                                style={{
                                  backgroundColor: palette.surface,
                                  border: `2px solid ${palette.border}`,
                                  borderRadius: "16px",
                                  boxShadow: `4px 4px 0 ${palette.border}`,
                                }}
                              >
                                <span
                                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2"
                                  style={{
                                    backgroundColor: palette.surfaceAlt,
                                    color: palette.ink,
                                    borderColor: palette.border,
                                  }}
                                >
                                  <Icon className="h-4 w-4" />
                                </span>
                                <div className="min-w-0">
                                  <dt
                                    className="font-mono text-[10px] font-extrabold uppercase tracking-wider"
                                    style={{ color: palette.muted }}
                                  >
                                    {fact.label}
                                  </dt>
                                  <dd className="text-sm font-extrabold capitalize truncate">
                                    {fact.value}
                                  </dd>
                                </div>
                              </div>
                            );
                          })}
                        </dl>
                      )}
                    </div>

                    <div className="lg:col-span-7 p-6 sm:p-8 space-y-5" style={cardStyle}>
                      {profile.bio && (
                        <p
                          className="whitespace-pre-line text-base sm:text-[17px] leading-[1.68] max-w-[65ch]"
                          style={{ color: palette.ink }}
                        >
                          {profile.bio}
                        </p>
                      )}

                      {profileLinks.length > 0 && (
                        <div
                          className="flex flex-wrap gap-2.5 pt-4 border-t-2"
                          style={{ borderColor: `${palette.border}1F` }}
                        >
                          {profileLinks.map((l, idx) => (
                            <a
                              key={idx}
                              href={l.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="folio-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold whitespace-nowrap"
                              style={{
                                backgroundColor: palette.surfaceAlt,
                                color: palette.ink,
                                border: `2px solid ${palette.border}`,
                                boxShadow: `2px 2px 0 ${palette.border}`,
                              }}
                            >
                              <span>{l.label}</span>
                              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              </ScrollReveal>
            );
          }

          if (section.type === "skills") {
            return (
              <ScrollReveal key={section.id}>
                <section
                  id="skills"
                  aria-labelledby="heading-skills"
                  className="scroll-mt-28"
                >
                  <SectionHeading
                    number={secNum}
                    eyebrow="Capabilities"
                    title={getCustomSectionTitle(design, "skills", "Skills & Tools")}
                    id="heading-skills"
                    palette={palette}
                    accent={accent}
                    accentInk={accentInk}
                    headingFontStyle={headingFontStyle}
                  />

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {skills.map((s) => {
                      const filled = SKILL_LEVEL_SEGMENTS[s.level] ?? 3;
                      return (
                        <div
                          key={s.id}
                          className="folio-card-hover flex flex-col justify-between gap-3.5 px-5 py-4"
                          style={cardStyle}
                        >
                          <div className="flex items-start justify-between gap-3 min-w-0">
                            <div className="min-w-0">
                              <p
                                title={s.name}
                                className="text-sm font-extrabold truncate"
                              >
                                {s.name}
                              </p>
                              <p
                                className="text-xs font-semibold"
                                style={{ color: palette.muted }}
                              >
                                {s.category}
                              </p>
                            </div>
                            <span
                              className="shrink-0 rounded-full border-2 px-2.5 py-0.5 text-[11px] font-extrabold capitalize whitespace-nowrap"
                              style={{
                                backgroundColor: palette.surfaceAlt,
                                color: palette.ink,
                                borderColor: palette.border,
                              }}
                            >
                              {s.level}
                            </span>
                          </div>

                          <div
                            aria-hidden="true"
                            className="grid grid-cols-4 gap-1.5"
                          >
                            {[1, 2, 3, 4].map((step) => (
                              <span
                                key={step}
                                className="h-2.5 rounded-full border-2"
                                style={{
                                  borderColor: palette.border,
                                  backgroundColor:
                                    step <= filled ? accent : palette.surfaceAlt,
                                }}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </ScrollReveal>
            );
          }

          if (section.type === "experience") {
            return (
              <ScrollReveal key={section.id}>
                <section
                  id="experience"
                  aria-labelledby="heading-experience"
                  className="scroll-mt-28"
                >
                  <SectionHeading
                    number={secNum}
                    eyebrow="Career"
                    title={getCustomSectionTitle(design, "experience", "Experience Timeline")}
                    id="heading-experience"
                    palette={palette}
                    accent={accent}
                    accentInk={accentInk}
                    headingFontStyle={headingFontStyle}
                  />

                  <ol className="relative space-y-5 pl-7 sm:pl-9">
                    <span
                      aria-hidden="true"
                      className="absolute left-2.5 sm:left-3 top-4 bottom-4 w-[3px] rounded-full"
                      style={{ backgroundColor: palette.border }}
                    />
                    {experiences.map((ex) => (
                      <li key={ex.id} className="relative">
                        <span
                          aria-hidden="true"
                          className="absolute -left-[26px] sm:-left-[34px] top-6 h-5 w-5 rounded-full border-2"
                          style={{
                            backgroundColor: ex.current ? accent : palette.surface,
                            borderColor: palette.border,
                            boxShadow: `2px 2px 0 ${palette.border}`,
                          }}
                        />

                        <div className="p-5 sm:p-7" style={cardStyle}>
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3
                                className="text-lg sm:text-xl font-extrabold"
                                style={headingFontStyle}
                              >
                                {ex.role}
                              </h3>
                              <p
                                className="mt-1 flex flex-wrap items-center gap-1.5 text-sm font-semibold"
                                style={{ color: palette.muted }}
                              >
                                <Briefcase className="h-3.5 w-3.5 shrink-0" />
                                <span>{ex.company}</span>
                                {ex.location ? <span>· {ex.location}</span> : null}
                              </p>
                            </div>
                            <span
                              className="shrink-0 rounded-full border-2 px-3.5 py-1 text-xs font-extrabold whitespace-nowrap tabular-nums"
                              style={{
                                backgroundColor: ex.current
                                  ? accent
                                  : palette.surfaceAlt,
                                color: ex.current ? accentInk : palette.ink,
                                borderColor: palette.border,
                                boxShadow: `2px 2px 0 ${palette.border}`,
                              }}
                            >
                              {ex.start_date} —{" "}
                              {ex.current ? "Present" : ex.end_date || "Present"}
                            </span>
                          </div>

                          {ex.description && (
                            <p
                              className="mt-3.5 text-sm leading-relaxed max-w-[65ch]"
                              style={{ color: palette.muted }}
                            >
                              {ex.description}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              </ScrollReveal>
            );
          }

          if (section.type === "services") {
            return (
              <ScrollReveal key={section.id}>
                <section
                  id="services"
                  aria-labelledby="heading-services"
                  className="scroll-mt-28"
                >
                  <SectionHeading
                    number={secNum}
                    eyebrow="Engagements"
                    title={getCustomSectionTitle(
                      design,
                      "services",
                      "Services & Starting Rates"
                    )}
                    id="heading-services"
                    palette={palette}
                    accent={accent}
                    accentInk={accentInk}
                    headingFontStyle={headingFontStyle}
                  />

                  <div className="grid gap-5 sm:grid-cols-2">
                    {services.map((sv) => (
                      <div
                        key={sv.id}
                        className="folio-card-hover overflow-hidden flex flex-col justify-between"
                        style={cardStyle}
                      >
                        {/* Pricing-style header band */}
                        <div>
                          <div
                            className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3.5 sm:px-6 sm:py-4 border-b-2"
                            style={{
                              backgroundColor: palette.surfaceAlt,
                              borderColor: palette.border,
                            }}
                          >
                            <h3
                              className="text-lg sm:text-xl font-extrabold"
                              style={headingFontStyle}
                            >
                              {sv.title}
                            </h3>
                            {sv.starting_price && (
                              <span
                                className="shrink-0 rounded-full border-2 px-3.5 py-1 text-xs font-extrabold whitespace-nowrap tabular-nums"
                                style={{
                                  backgroundColor: accent,
                                  color: accentInk,
                                  borderColor: palette.border,
                                  boxShadow: `2px 2px 0 ${palette.border}`,
                                }}
                              >
                                From {sv.starting_price}
                              </span>
                            )}
                          </div>

                          <div className="p-4 sm:p-6 space-y-3">
                            {sv.delivery_time && (
                              <p
                                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold"
                                style={{
                                  backgroundColor: palette.surfaceAlt,
                                  color: palette.ink,
                                  borderColor: palette.border,
                                }}
                              >
                                <Clock className="h-3.5 w-3.5 shrink-0" />
                                Typical delivery: {sv.delivery_time}
                              </p>
                            )}

                            {sv.description && (
                              <p
                                className="text-sm leading-relaxed max-w-[60ch]"
                                style={{ color: palette.muted }}
                              >
                                {sv.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div
                          className="px-4 py-3.5 sm:px-6 sm:py-4 border-t-2"
                          style={{ borderColor: `${palette.border}1F` }}
                        >
                          <a
                            href="#contact"
                            className="folio-press inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border-2 px-4 py-2 text-xs font-extrabold whitespace-nowrap"
                            style={{
                              backgroundColor: palette.ink,
                              color: palette.surface,
                              borderColor: palette.border,
                              boxShadow: `3px 3px 0 ${accent}`,
                            }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            <span>Inquire by email</span>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </ScrollReveal>
            );
          }

          if (section.type === "testimonials") {
            return (
              <ScrollReveal key={section.id}>
                <section
                  id="testimonials"
                  aria-labelledby="heading-testimonials"
                  className="scroll-mt-28"
                >
                  <SectionHeading
                    number={secNum}
                    eyebrow="Proof"
                    title={getCustomSectionTitle(design, "testimonials", "Client Testimonials")}
                    id="heading-testimonials"
                    palette={palette}
                    accent={accent}
                    accentInk={accentInk}
                    headingFontStyle={headingFontStyle}
                  />

                  <div className="grid gap-5 sm:grid-cols-2">
                    {testimonials.map((t) => (
                      <blockquote
                        key={t.id}
                        className="flex flex-col justify-between gap-5 p-6 sm:p-7"
                        style={cardStyle}
                      >
                        <div className="space-y-4">
                          <span
                            aria-hidden="true"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2"
                            style={{
                              backgroundColor: accent,
                              color: accentInk,
                              borderColor: palette.border,
                              boxShadow: `3px 3px 0 ${palette.border}`,
                            }}
                          >
                            <Quote className="h-5 w-5" />
                          </span>
                          <p className="text-sm sm:text-base font-medium leading-relaxed">
                            &ldquo;{t.quote}&rdquo;
                          </p>
                        </div>
                        <footer
                          className="pt-4 border-t-2"
                          style={{ borderColor: `${palette.border}22` }}
                        >
                          <p className="text-sm font-extrabold">{t.author_name}</p>
                          <p
                            className="text-xs font-semibold"
                            style={{ color: palette.muted }}
                          >
                            {[t.author_role, t.company].filter(Boolean).join(" · ")}
                          </p>
                        </footer>
                      </blockquote>
                    ))}
                  </div>
                </section>
              </ScrollReveal>
            );
          }

          if (section.type === "contact") {
            return (
              <ScrollReveal key={section.id}>
                <section
                  id="contact"
                  aria-labelledby="heading-contact"
                  className="scroll-mt-28"
                >
                  <SectionHeading
                    number={secNum}
                    eyebrow="Contact"
                    title={getCustomSectionTitle(design, "contact", "Start a conversation")}
                    id="heading-contact"
                    palette={palette}
                    accent={accent}
                    accentInk={accentInk}
                    headingFontStyle={headingFontStyle}
                  />

                  {/* Big Bold Accent-Color Studio Block CTA Card */}
                  <div
                    className="p-6 sm:p-9 space-y-6"
                    style={{
                      backgroundColor: accent,
                      color: accentInk,
                      border: `2px solid ${palette.border}`,
                      borderRadius: "24px",
                      boxShadow: `7px 7px 0 ${palette.border}`,
                    }}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h3
                          className="text-2xl sm:text-3xl font-extrabold leading-tight"
                          style={headingFontStyle}
                        >
                          Have a project in mind? Let&apos;s talk.
                        </h3>
                        <p className="mt-1.5 text-sm font-semibold opacity-90">
                          Send a direct note by email — no account or login needed.
                        </p>
                      </div>

                      {profile.contact_email && (
                        <a
                          href={`mailto:${profile.contact_email}`}
                          className="folio-press inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-xl border-2 px-4 py-2.5 text-xs font-extrabold"
                          style={{
                            backgroundColor: palette.surface,
                            color: palette.ink,
                            borderColor: palette.border,
                            boxShadow: `3px 3px 0 ${palette.border}`,
                          }}
                        >
                          <Mail className="h-4 w-4 shrink-0" />
                          <span className="break-all text-left">
                            {profile.contact_email}
                          </span>
                        </a>
                      )}
                    </div>

                    {contactFormEnabled && (
                      <div
                        className="p-5 sm:p-7"
                        style={{
                          backgroundColor: palette.surface,
                          color: palette.ink,
                          border: `2px solid ${palette.border}`,
                          borderRadius: "18px",
                          boxShadow: `4px 4px 0 ${palette.border}`,
                        }}
                      >
                        <ContactForm
                          username={profile.username ?? ""}
                          accent={accent}
                          accentInk={accentInk}
                          surface={palette.surfaceAlt}
                          ink={palette.ink}
                          muted={palette.muted}
                          border={palette.border}
                          radius={themeSpec.radius}
                          demoMode={demoMode || previewMode}
                        />
                      </div>
                    )}

                    {extraContacts.length > 0 && (
                      <div className="pt-2 space-y-3">
                        <p className="text-xs font-extrabold uppercase tracking-wider opacity-90">
                          Other ways to reach {profile.display_name}
                        </p>
                        <div className="flex flex-wrap gap-2.5">
                          {extraContacts.map((ch, idx) =>
                            ch.url ? (
                              <a
                                key={idx}
                                href={ch.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="folio-press inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-xl border-2 px-4 py-2 text-xs font-bold"
                                style={{
                                  backgroundColor: palette.surface,
                                  color: palette.ink,
                                  borderColor: palette.border,
                                  boxShadow: `3px 3px 0 ${palette.border}`,
                                }}
                              >
                                <span className="font-extrabold shrink-0">
                                  {ch.label}:
                                </span>
                                <span className="break-all">{ch.value}</span>
                                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                              </a>
                            ) : (
                              <span
                                key={idx}
                                className="inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-xl border-2 px-4 py-2 text-xs font-bold"
                                style={{
                                  backgroundColor: palette.surface,
                                  color: palette.ink,
                                  borderColor: palette.border,
                                }}
                              >
                                <span className="font-extrabold shrink-0">
                                  {ch.label}:
                                </span>
                                <span className="break-all">{ch.value}</span>
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              </ScrollReveal>
            );
          }

          return null;
        })}
      </main>

      {/* Tasteful Studio Block Footer (Views opt-in appears as a subtle line here) */}
      <footer
        className={`mt-10 py-8 ${previewMode ? "px-5 sm:px-7" : "pb-28 md:pb-10"}`}
      >
        <div
          className={
            previewMode
              ? "mx-auto max-w-[1120px] flex flex-wrap items-center justify-between gap-4 px-5 py-4 text-xs"
              : "folio-container"
          }
        >
          <div
            className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 text-xs"
            style={{
              backgroundColor: palette.surface,
              border: `2px solid ${palette.border}`,
              borderRadius: "20px",
              boxShadow: `4px 4px 0 ${palette.border}`,
            }}
          >
            <div className="flex flex-wrap items-center gap-3">
              <SmileMotif size={24} className="shrink-0" />
              <span style={{ color: palette.muted }} className="font-bold">
                © {new Date().getFullYear()} {profile.display_name}
              </span>
              {showViews && totalViews > 0 && (
                <span
                  aria-label="Portfolio views"
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tabular-nums"
                  style={{ color: palette.muted }}
                >
                  <span aria-hidden="true">·</span>
                  <Eye className="h-3.5 w-3.5 shrink-0" />
                  {totalViews.toLocaleString()}{" "}
                  {totalViews === 1 ? "visit" : "visits"}
                </span>
              )}
            </div>

            {design.showMadeWithFolio !== false && (
              <Link
                href="/"
                className="folio-press inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 px-4 py-2 font-extrabold whitespace-nowrap"
                style={{
                  backgroundColor: palette.surfaceAlt,
                  color: palette.ink,
                  borderColor: palette.border,
                }}
              >
                <FolioLogo size={18} showWordmark={false} />
                Made with Folio
              </Link>
            )}
          </div>
        </div>
      </footer>

      {!previewMode && (
        <MobileHireBar
          displayName={profile.display_name}
          availability={profile.availability}
          contactHref="#contact"
          cvUrl={profile.cv_url}
          accent={accent}
          accentInk={accentInk}
          surface={palette.surface}
          surfaceAlt={palette.surfaceAlt}
          ink={palette.ink}
          border={palette.border}
        />
      )}
    </div>
  );
}
