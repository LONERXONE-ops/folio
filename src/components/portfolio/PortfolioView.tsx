import Link from "next/link";
import {
  DEFAULT_SECTIONS,
  FONT_PAIRINGS,
  STUDIO_THEME,
} from "@/lib/constants";
import { getContrastInk, getSiteUrl } from "@/lib/utils";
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
import {
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Clock,
  Eye,
  FolderKanban,
  Mail,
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
  headingFontStyle,
}: {
  number: string;
  eyebrow: string;
  title: string;
  id: string;
  palette: { ink: string; muted: string; border: string };
  headingFontStyle: React.CSSProperties;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p
          className="font-mono text-xs font-extrabold uppercase tracking-widest tabular-nums"
          style={{ color: palette.muted }}
        >
          {number} · {eyebrow}
        </p>
        <h2
          id={id}
          className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight"
          style={{ ...headingFontStyle, color: palette.ink }}
        >
          {title}
        </h2>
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

  const themeSpec = STUDIO_THEME;
  const palette = profile.mode === "dark" ? themeSpec.dark : themeSpec.light;
  const accent = profile.accent || themeSpec.defaultAccent;
  const accentInk = getContrastInk(accent);

  const fontKey = (
    profile.font in FONT_PAIRINGS ? profile.font : themeSpec.defaultFont
  ) as FontPairingId;
  const fontSpec = FONT_PAIRINGS[fontKey];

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

  const featuredProject = projects.find((p) => p.featured) ?? projects[0] ?? null;
  const showViews = profile.show_views !== false;
  const totalViews = bundle.totalViews ?? 0;
  const contactFormEnabled = profile.contact_form_enabled !== false;
  const extraContacts: ExtraContact[] = Array.isArray(profile.extra_contacts)
    ? profile.extra_contacts
    : [];
  const profileLinks = Array.isArray(profile.links)
    ? profile.links.filter((l) => l.label.trim() && l.url.trim())
    : [];

  // Hide empty sections completely from visitors (no "nothing here" placeholders)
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

  // Compute dynamic sequential numbers ("01", "02"...) for non-hero visible sections
  const sectionNumbers = new Map<string, string>();
  let numCounter = 0;
  for (const sec of renderableSections) {
    if (sec.type === "hero") continue;
    numCounter += 1;
    sectionNumbers.set(sec.id, String(numCounter).padStart(2, "0"));
  }

  // Build header anchor nav strictly for sections present on this portfolio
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
    border: `${themeSpec.borderStyle} ${palette.border}`,
    borderRadius: themeSpec.radius,
    boxShadow: `${themeSpec.shadowStyle} ${palette.border}`,
  };

  const projectHref = (slug: string) => {
    if (previewMode) return "#";
    if (demoMode) return `/demo/${slug}`;
    return `/${profile.username}/${slug}`;
  };

  const headingFontStyle: React.CSSProperties = {
    fontFamily: `${fontSpec.headingVar}, ui-sans-serif, system-ui, sans-serif`,
  };

  // JSON-LD Person structured data (real public pages & demo only)
  const siteUrl = getSiteUrl();
  const personJsonLd =
    !previewMode
      ? {
          "@context": "https://schema.org",
          "@type": "Person",
          name: profile.display_name,
          description: profile.headline || profile.bio.slice(0, 200),
          url: demoMode
            ? `${siteUrl}/demo`
            : `${siteUrl}/${profile.username ?? ""}`,
          ...(profile.avatar_url ? { image: profile.avatar_url } : {}),
          ...(profile.location ? { homeLocation: { "@type": "Place", name: profile.location } } : {}),
          ...(profileLinks.length > 0
            ? { sameAs: profileLinks.map((l) => l.url) }
            : {}),
          ...(skills.length > 0
            ? { knowsAbout: skills.map((s) => s.name) }
            : {}),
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
        backgroundColor: palette.bg,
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

      <PortfolioHeader
        displayName={profile.display_name}
        avatarUrl={profile.avatar_url}
        navItems={navItems}
        palette={palette}
        accent={accent}
        accentInk={accentInk}
        headingFontStyle={headingFontStyle}
        shareSlot={shareSlot}
        previewMode={previewMode}
      />

      <main
        id="main-content"
        className={
          previewMode
            ? "mx-auto w-full max-w-[1120px] px-5 py-7 sm:px-7 sm:py-10 space-y-12"
            : "folio-container py-[clamp(2rem,5vw,4rem)] space-y-[clamp(3rem,6vw,5.25rem)]"
        }
      >
        {renderableSections.map((section) => {
          const secNum = sectionNumbers.get(section.id) ?? "01";

          if (section.type === "hero") {
            const heroVariant =
              section.config?.heroVariant === "full-bleed" ? "full-bleed" : "light";
            const heroCoverUrl = section.config?.heroCoverUrl ?? null;
            return (
              <section key={section.id} aria-label="Introduction" className="space-y-4">
                <HeroCard
                  profile={profile}
                  projectsCount={projects.length}
                  experiences={experiences}
                  services={services}
                  variant={heroVariant}
                  coverUrl={heroCoverUrl}
                  palette={palette}
                  accent={accent}
                  accentInk={accentInk}
                  headingFontStyle={headingFontStyle}
                  shareSlot={shareSlot}
                  contactHref="#contact"
                />

                {showViews && (
                  <div
                    aria-label="Portfolio views"
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                    style={{
                      backgroundColor:
                        profile.mode === "dark" ? palette.surface : "#0A0A0A",
                      color: "#F5F5F2",
                      border: `2px solid ${palette.border}`,
                      borderRadius: "18px",
                      boxShadow: `4px 4px 0 ${accent}`,
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-black"
                        style={{ backgroundColor: accent, color: accentInk }}
                      >
                        <Eye className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-surface/80">
                          Portfolio Views
                        </p>
                        <p className="font-heading text-xl font-extrabold tabular-nums text-surface">
                          {totalViews.toLocaleString()}{" "}
                          <span className="text-sm font-semibold text-surface/80">
                            {totalViews === 1 ? "visit" : "visits"}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-xs font-bold text-surface/85 tabular-nums">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-surface/25 bg-white/10 px-3 py-1 whitespace-nowrap">
                        <FolderKanban className="h-3.5 w-3.5 shrink-0" />
                        {projects.length}{" "}
                        {projects.length === 1 ? "showcased work" : "showcased works"}
                      </span>
                    </div>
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
                  className="scroll-mt-24"
                >
                  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-extrabold uppercase tracking-widest tabular-nums"
                        style={{ color: palette.muted }}
                      >
                        <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: palette.ink }} />
                        {secNum} · Featured Case Study
                      </p>
                      <h2
                        id="heading-featured"
                        className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight"
                        style={headingFontStyle}
                      >
                        Spotlight Work
                      </h2>
                    </div>
                  </div>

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
                  palette={palette}
                  accent={accent}
                  accentInk={accentInk}
                  cardStyle={cardStyle}
                  headingFontStyle={headingFontStyle}
                  hrefPrefix={hrefPrefix}
                  sectionNumber={secNum}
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
                  className="scroll-mt-24"
                >
                  <SectionHeading
                    number={secNum}
                    eyebrow="About"
                    title={`Working with ${profile.display_name}`}
                    id="heading-about"
                    palette={palette}
                    headingFontStyle={headingFontStyle}
                  />

                  <div
                    className="grid gap-6 md:grid-cols-12 items-start p-6 sm:p-9"
                    style={cardStyle}
                  >
                    {profile.avatar_url && (
                      <div className="md:col-span-4">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={
                            getCloudinaryUrl(profile.avatar_url, "gallery") ??
                            profile.avatar_url
                          }
                          alt={profile.display_name}
                          loading="lazy"
                          className="aspect-square w-full max-w-[260px] rounded-[18px] border-2 object-cover"
                          style={{
                            borderColor: palette.border,
                            boxShadow: `4px 4px 0 ${palette.border}`,
                          }}
                        />
                      </div>
                    )}

                    <div
                      className={
                        profile.avatar_url
                          ? "md:col-span-8 space-y-5 min-w-0"
                          : "md:col-span-12 space-y-5 min-w-0"
                      }
                    >
                      {profile.bio && (
                        <p
                          className="whitespace-pre-line text-base sm:text-[17px] leading-[1.65] max-w-[65ch]"
                          style={{ color: palette.ink }}
                        >
                          {profile.bio}
                        </p>
                      )}

                      {profileLinks.length > 0 && (
                        <div className="flex flex-wrap gap-2.5 pt-1">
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
                  className="scroll-mt-24"
                >
                  <SectionHeading
                    number={secNum}
                    eyebrow="Capabilities"
                    title="Skills &amp; Tools"
                    id="heading-skills"
                    palette={palette}
                    headingFontStyle={headingFontStyle}
                  />

                  <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    {skills.map((s) => {
                      const filled = SKILL_LEVEL_SEGMENTS[s.level] ?? 3;
                      return (
                        <div
                          key={s.id}
                          className="flex flex-col justify-between gap-3 px-5 py-4"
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
                                className="text-xs font-medium"
                                style={{ color: palette.muted }}
                              >
                                {s.category}
                              </p>
                            </div>
                            <span
                              className="shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold capitalize whitespace-nowrap"
                              style={{
                                backgroundColor: palette.surfaceAlt,
                                color: palette.ink,
                                borderColor: palette.border,
                              }}
                            >
                              {s.level}
                            </span>
                          </div>

                          {/* 4-segment Studio Block proficiency bar */}
                          <div
                            aria-hidden="true"
                            className="grid grid-cols-4 gap-1.5"
                          >
                            {[1, 2, 3, 4].map((step) => (
                              <span
                                key={step}
                                className="h-2 rounded-full border"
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
                  className="scroll-mt-24"
                >
                  <SectionHeading
                    number={secNum}
                    eyebrow="Career"
                    title="Experience Timeline"
                    id="heading-experience"
                    palette={palette}
                    headingFontStyle={headingFontStyle}
                  />

                  <ol className="relative space-y-5 pl-6 sm:pl-8">
                    {/* Vertical timeline rail */}
                    <span
                      aria-hidden="true"
                      className="absolute left-2 sm:left-2.5 top-3 bottom-3 w-[2px]"
                      style={{ backgroundColor: palette.border }}
                    />
                    {experiences.map((ex) => (
                      <li key={ex.id} className="relative">
                        {/* Timeline node dot */}
                        <span
                          aria-hidden="true"
                          className="absolute -left-[22px] sm:-left-[30px] top-6 h-4 w-4 rounded-full border-2"
                          style={{
                            backgroundColor: ex.current ? accent : palette.surface,
                            borderColor: palette.border,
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
                              className="shrink-0 rounded-full border-2 px-3 py-1 text-xs font-extrabold whitespace-nowrap tabular-nums"
                              style={{
                                backgroundColor: ex.current
                                  ? accent
                                  : palette.surfaceAlt,
                                color: ex.current ? accentInk : palette.ink,
                                borderColor: palette.border,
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
                  className="scroll-mt-24"
                >
                  <SectionHeading
                    number={secNum}
                    eyebrow="Engagements"
                    title="Services &amp; Starting Rates"
                    id="heading-services"
                    palette={palette}
                    headingFontStyle={headingFontStyle}
                  />

                  <div className="grid gap-5 sm:grid-cols-2">
                    {services.map((sv) => (
                      <div
                        key={sv.id}
                        className="flex flex-col justify-between gap-6 p-6 sm:p-7"
                        style={cardStyle}
                      >
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <h3
                              className="text-xl font-extrabold"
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

                          {sv.delivery_time && (
                            <p
                              className="inline-flex items-center gap-1.5 text-xs font-bold"
                              style={{ color: palette.muted }}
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

                        <div
                          className="border-t-2 pt-4"
                          style={{ borderColor: `${palette.border}1F` }}
                        >
                          <a
                            href="#contact"
                            className="folio-press inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 px-4 py-2 text-xs font-extrabold whitespace-nowrap"
                            style={{
                              backgroundColor: palette.surfaceAlt,
                              color: palette.ink,
                              borderColor: palette.border,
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
                  className="scroll-mt-24"
                >
                  <SectionHeading
                    number={secNum}
                    eyebrow="Proof"
                    title="Client Testimonials"
                    id="heading-testimonials"
                    palette={palette}
                    headingFontStyle={headingFontStyle}
                  />

                  <div className="grid gap-5 sm:grid-cols-2">
                    {testimonials.map((t) => (
                      <blockquote
                        key={t.id}
                        className="flex flex-col justify-between gap-5 p-6 sm:p-7"
                        style={cardStyle}
                      >
                        <div>
                          <Quote
                            className="h-6 w-6 mb-3"
                            style={{ color: accent }}
                            aria-hidden="true"
                          />
                          <p className="text-sm sm:text-base leading-relaxed">
                            &ldquo;{t.quote}&rdquo;
                          </p>
                        </div>
                        <footer
                          className="pt-4 border-t-2"
                          style={{ borderColor: `${palette.border}22` }}
                        >
                          <p className="text-sm font-extrabold">{t.author_name}</p>
                          <p className="text-xs font-semibold" style={{ color: palette.muted }}>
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
                  className="scroll-mt-24"
                >
                  <SectionHeading
                    number={secNum}
                    eyebrow="Contact"
                    title="Start a conversation"
                    id="heading-contact"
                    palette={palette}
                    headingFontStyle={headingFontStyle}
                  />

                  <div className="p-6 sm:p-9 space-y-6" style={cardStyle}>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h3
                          className="text-xl sm:text-2xl font-extrabold"
                          style={headingFontStyle}
                        >
                          Get in touch by email
                        </h3>
                        <p className="mt-1.5 text-sm" style={{ color: palette.muted }}>
                          Send a quick note about your project — no account needed.
                        </p>
                      </div>

                      {profile.contact_email && (
                        <a
                          href={`mailto:${profile.contact_email}`}
                          className="folio-press inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-xl border-2 px-4 py-2.5 text-xs font-extrabold"
                          style={{
                            backgroundColor: palette.surfaceAlt,
                            color: palette.ink,
                            borderColor: palette.border,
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
                    )}

                    {extraContacts.length > 0 && (
                      <div
                        className="pt-5 border-t-2 space-y-3"
                        style={{ borderColor: `${palette.border}26` }}
                      >
                        <p
                          className="text-xs font-extrabold uppercase tracking-wider"
                          style={{ color: palette.muted }}
                        >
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
                                className="inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-xl border-2 px-4 py-2 text-xs font-bold transition-opacity hover:opacity-80"
                                style={{
                                  backgroundColor: palette.surfaceAlt,
                                  color: palette.ink,
                                  borderColor: palette.border,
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
                                  backgroundColor: palette.surfaceAlt,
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

      <footer
        className={`mt-12 border-t-2 py-8 ${previewMode ? "px-5 sm:px-7" : "pb-24 md:pb-10"}`}
        style={{ borderColor: palette.border }}
      >
        <div
          className={
            previewMode
              ? "mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-4 text-xs"
              : "folio-container flex flex-wrap items-center justify-between gap-4 text-xs"
          }
        >
          <span style={{ color: palette.muted }} className="font-semibold">
            © {new Date().getFullYear()} {profile.display_name}
          </span>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 px-4 py-2 font-bold whitespace-nowrap transition-opacity hover:opacity-85"
            style={{
              backgroundColor: palette.surface,
              color: palette.ink,
              borderColor: palette.border,
            }}
          >
            <FolioLogo size={18} showWordmark={false} />
            Made with Folio
          </Link>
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
