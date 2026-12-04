import Link from "next/link";
import {
  DEFAULT_SECTIONS,
  FONT_PAIRINGS,
  PORTFOLIO_THEMES,
} from "@/lib/constants";
import { formatWhatsAppUrl, getContrastInk } from "@/lib/utils";
import type {
  FontPairingId,
  PortfolioBundle,
  Section,
  ThemeId,
  WorkGridLayout,
} from "@/types/folio";
import { ContactForm } from "./ContactForm";
import { FolioLogo } from "@/components/brand/FolioLogo";
import {
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Clock,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Quote,
  Sparkles,
} from "lucide-react";

interface PortfolioViewProps {
  bundle: PortfolioBundle;
  previewMode?: boolean;
  demoMode?: boolean;
  shareSlot?: React.ReactNode;
}

export function PortfolioView({
  bundle,
  previewMode = false,
  demoMode = false,
  shareSlot,
}: PortfolioViewProps) {
  const { profile, projects, skills, experiences, services, testimonials } = bundle;

  const themeKey = (
    profile.theme in PORTFOLIO_THEMES ? profile.theme : "studio"
  ) as ThemeId;
  const themeSpec = PORTFOLIO_THEMES[themeKey];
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

  const visibleSections = orderedSections.filter((s) => s.visible);
  const featuredProject = projects.find((p) => p.featured) ?? projects[0] ?? null;
  const whatsappUrl = formatWhatsAppUrl(
    profile.whatsapp,
    `Hi ${profile.display_name}, I saw your portfolio on Folio and would love to discuss a project.`
  );

  const cardStyle: React.CSSProperties = {
    backgroundColor: palette.surface,
    border: `${themeSpec.borderStyle} ${palette.border}`,
    borderRadius: themeSpec.radius,
    boxShadow:
      themeSpec.shadowStyle !== "none"
        ? `${themeSpec.shadowStyle} ${palette.border}`
        : undefined,
  };

  const projectHref = (slug: string) => {
    if (previewMode) return "#";
    if (demoMode) return `/demo/${slug}`;
    return `/${profile.username}/${slug}`;
  };

  const headingFontStyle: React.CSSProperties = {
    fontFamily: `${fontSpec.headingVar}, ui-sans-serif, system-ui, sans-serif`,
  };

  return (
    <div
      className="min-h-screen transition-colors duration-200"
      style={{
        backgroundColor: palette.bg,
        color: palette.ink,
        fontFamily: `${fontSpec.bodyVar}, ui-sans-serif, system-ui, sans-serif`,
      }}
    >
      {/* Top sticky portfolio bar */}
      <header
        className="sticky top-0 z-20 backdrop-blur-md"
        style={{
          backgroundColor: `${palette.bg}E6`,
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatar_url}
                alt={profile.display_name}
                className="h-8 w-8 rounded-full object-cover border"
                style={{ borderColor: palette.border }}
              />
            ) : (
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold"
                style={{ backgroundColor: accent, color: accentInk }}
              >
                {(profile.display_name || "F").slice(0, 1).toUpperCase()}
              </span>
            )}
            <span
              className="truncate text-sm font-extrabold"
              style={headingFontStyle}
            >
              {profile.display_name}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {shareSlot}
            <a
              href="#contact"
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-transform active:translate-y-0.5"
              style={{ backgroundColor: accent, color: accentInk }}
            >
              <Mail className="h-3.5 w-3.5" />
              Hire me
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14 space-y-14">
        {visibleSections.map((section) => {
          if (section.type === "hero") {
            return (
              <section key={section.id} aria-label="Introduction" className="pt-2">
                <div className="p-6 sm:p-10" style={cardStyle}>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      {profile.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={profile.avatar_url}
                          alt={profile.display_name}
                          className="h-16 w-16 sm:h-20 sm:w-20 object-cover"
                          style={{
                            borderRadius: themeSpec.radius,
                            border: `2px solid ${palette.border}`,
                          }}
                        />
                      ) : (
                        <div
                          className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center text-2xl sm:text-3xl font-extrabold"
                          style={{
                            backgroundColor: accent,
                            color: accentInk,
                            borderRadius: themeSpec.radius,
                          }}
                        >
                          {(profile.display_name || "F").slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div>
                        {/* Non-color + color availability cue (VIXEN Law 3) */}
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
                          style={{
                            backgroundColor: palette.surfaceAlt,
                            color: palette.ink,
                            border: `1px solid ${palette.border}`,
                          }}
                        >
                          {profile.availability === "open" ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Clock className="h-3.5 w-3.5 text-amber-600" />
                          )}
                          {profile.availability === "open"
                            ? "Open to work"
                            : "Currently booked"}
                        </span>
                        {profile.location && (
                          <p
                            className="mt-1.5 flex items-center gap-1 text-xs font-medium"
                            style={{ color: palette.muted }}
                          >
                            <MapPin className="h-3.5 w-3.5" />
                            {profile.location}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <h1
                    className="mt-6 text-3xl sm:text-5xl font-extrabold leading-[1.06] tracking-tight"
                    style={headingFontStyle}
                  >
                    {profile.display_name}
                  </h1>

                  {profile.headline && (
                    <p
                      className="mt-3 max-w-2xl text-base sm:text-xl leading-relaxed"
                      style={{ color: palette.muted }}
                    >
                      {profile.headline}
                    </p>
                  )}

                  {/* One dominant CTA + visibly quieter secondary options (VIXEN Law 2) */}
                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <a
                      href="#contact"
                      className="inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-extrabold transition-transform active:translate-y-0.5"
                      style={{ backgroundColor: accent, color: accentInk }}
                    >
                      <Mail className="h-4 w-4" />
                      Hire me
                    </a>

                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold"
                        style={{
                          backgroundColor: palette.surfaceAlt,
                          color: palette.ink,
                          border: `1.5px solid ${palette.border}`,
                        }}
                      >
                        <MessageCircle className="h-4 w-4" />
                        WhatsApp
                      </a>
                    )}

                    {projects.length > 0 && (
                      <a
                        href="#work"
                        className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-3 text-sm font-bold underline-offset-4 hover:underline"
                        style={{ color: palette.ink }}
                      >
                        See selected work
                        <ArrowUpRight className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </div>
              </section>
            );
          }

          if (section.type === "about") {
            const links = Array.isArray(profile.links) ? profile.links : [];
            if (!profile.bio && links.length === 0) return null;
            return (
              <section key={section.id} id="about" aria-labelledby="heading-about">
                <h2
                  id="heading-about"
                  className="mb-4 text-xs font-extrabold uppercase tracking-widest"
                  style={{ color: palette.muted }}
                >
                  About
                </h2>
                <div className="p-6 sm:p-8" style={cardStyle}>
                  {profile.bio && (
                    <p
                      className="whitespace-pre-line text-base leading-relaxed"
                      style={{ color: palette.ink }}
                    >
                      {profile.bio}
                    </p>
                  )}
                  {links.length > 0 && (
                    <div className="mt-5 flex flex-wrap gap-2">
                      {links.map((l, idx) => (
                        <a
                          key={idx}
                          href={l.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-opacity hover:opacity-80"
                          style={{
                            backgroundColor: palette.surfaceAlt,
                            color: palette.ink,
                            border: `1px solid ${palette.border}`,
                          }}
                        >
                          {l.label}
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            );
          }

          if (section.type === "featured_project") {
            if (!featuredProject) return null;
            return (
              <section
                key={section.id}
                aria-labelledby="heading-featured"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h2
                    id="heading-featured"
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest"
                    style={{ color: palette.muted }}
                  >
                    <Sparkles className="h-3.5 w-3.5" style={{ color: palette.ink }} />
                    Featured Project
                  </h2>
                </div>

                <Link
                  href={projectHref(featuredProject.slug)}
                  className="group block overflow-hidden transition-transform hover:-translate-y-0.5"
                  style={cardStyle}
                >
                  <div className="grid md:grid-cols-12">
                    <div
                      className="relative aspect-[16/10] md:aspect-auto md:col-span-6 overflow-hidden"
                      style={{ backgroundColor: palette.surfaceAlt }}
                    >
                      {featuredProject.cover_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={featuredProject.cover_url}
                          alt={featuredProject.cover_alt || featuredProject.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full min-h-[220px] flex-col items-center justify-center p-6 text-center">
                          <span
                            className="rounded-xl px-3 py-1 text-xs font-extrabold"
                            style={{ backgroundColor: accent, color: accentInk }}
                          >
                            {featuredProject.year || "Case Study"}
                          </span>
                          <p
                            className="mt-3 text-xl font-extrabold"
                            style={headingFontStyle}
                          >
                            {featuredProject.title}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-6">
                      <div>
                        <div
                          className="flex flex-wrap items-center gap-2 text-xs font-bold"
                          style={{ color: palette.muted }}
                        >
                          {featuredProject.role && <span>{featuredProject.role}</span>}
                          {featuredProject.client && (
                            <span>· {featuredProject.client}</span>
                          )}
                          {featuredProject.year && <span>· {featuredProject.year}</span>}
                        </div>
                        <h3
                          className="mt-2 text-2xl sm:text-3xl font-extrabold leading-tight"
                          style={headingFontStyle}
                        >
                          {featuredProject.title}
                        </h3>
                        <p
                          className="mt-3 text-sm leading-relaxed"
                          style={{ color: palette.muted }}
                        >
                          {featuredProject.description}
                        </p>
                        {featuredProject.outcome && (
                          <div
                            className="mt-4 rounded-xl px-3.5 py-2.5 text-xs font-bold"
                            style={{
                              backgroundColor: palette.surfaceAlt,
                              color: palette.ink,
                              borderLeft: `3px solid ${accent}`,
                            }}
                          >
                            Outcome: {featuredProject.outcome}
                          </div>
                        )}
                      </div>

                      <div className="mt-6 flex items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {featuredProject.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                              style={{
                                backgroundColor: palette.surfaceAlt,
                                color: palette.ink,
                              }}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                        <span
                          className="inline-flex items-center gap-1 text-xs font-extrabold shrink-0"
                          style={{ color: palette.ink }}
                        >
                          Read more
                          <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              </section>
            );
          }

          if (section.type === "work_grid") {
            if (projects.length === 0) return null;
            const layout: WorkGridLayout = section.config?.layout ?? "grid";
            return (
              <section key={section.id} id="work" aria-labelledby="heading-work">
                <div className="mb-4 flex items-center justify-between">
                  <h2
                    id="heading-work"
                    className="text-xs font-extrabold uppercase tracking-widest"
                    style={{ color: palette.muted }}
                  >
                    Selected Work ({projects.length})
                  </h2>
                </div>

                {layout === "list" ? (
                  <div className="space-y-3">
                    {projects.map((p) => (
                      <Link
                        key={p.id}
                        href={projectHref(p.slug)}
                        className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 transition-transform hover:-translate-y-0.5"
                        style={cardStyle}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h3
                              className="text-lg font-extrabold truncate"
                              style={headingFontStyle}
                            >
                              {p.title}
                            </h3>
                            {p.visibility === "password" && (
                              <Lock className="h-3.5 w-3.5 shrink-0" />
                            )}
                          </div>
                          <p
                            className="mt-1 text-sm line-clamp-2"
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
                            className="flex h-9 w-9 items-center justify-center rounded-xl"
                            style={{
                              backgroundColor: palette.surfaceAlt,
                              color: palette.ink,
                            }}
                          >
                            <ArrowUpRight className="h-4 w-4" />
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div
                    className={
                      layout === "masonry"
                        ? "columns-1 sm:columns-2 gap-5 space-y-5"
                        : "grid gap-5 sm:grid-cols-2"
                    }
                  >
                    {projects.map((p) => (
                      <Link
                        key={p.id}
                        href={projectHref(p.slug)}
                        className="group block break-inside-avoid overflow-hidden transition-transform hover:-translate-y-0.5"
                        style={cardStyle}
                      >
                        <div
                          className="relative aspect-[16/10] w-full overflow-hidden"
                          style={{ backgroundColor: palette.surfaceAlt }}
                        >
                          {p.cover_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={p.cover_url}
                              alt={p.cover_alt || p.title}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          ) : (
                            <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                              <span
                                className="text-xs font-bold uppercase tracking-wider"
                                style={{ color: palette.muted }}
                              >
                                {p.role || p.year || "Project"}
                              </span>
                              <p
                                className="mt-1 text-lg font-extrabold"
                                style={headingFontStyle}
                              >
                                {p.title}
                              </p>
                            </div>
                          )}
                        </div>
                        <div className="p-5">
                          <div className="flex items-start justify-between gap-2">
                            <h3
                              className="text-lg font-extrabold leading-snug"
                              style={headingFontStyle}
                            >
                              {p.title}
                            </h3>
                            <ArrowUpRight className="h-4 w-4 shrink-0 mt-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          </div>
                          {p.description && (
                            <p
                              className="mt-2 text-sm line-clamp-2"
                              style={{ color: palette.muted }}
                            >
                              {p.description}
                            </p>
                          )}
                          {p.outcome && (
                            <p
                              className="mt-2.5 text-xs font-bold"
                              style={{ color: palette.ink }}
                            >
                              {p.outcome}
                            </p>
                          )}
                          {p.tags.length > 0 && (
                            <div className="mt-3.5 flex flex-wrap gap-1.5">
                              {p.tags.slice(0, 4).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                                  style={{
                                    backgroundColor: palette.surfaceAlt,
                                    color: palette.ink,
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

          if (section.type === "skills") {
            if (skills.length === 0) return null;
            return (
              <section key={section.id} id="skills" aria-labelledby="heading-skills">
                <h2
                  id="heading-skills"
                  className="mb-4 text-xs font-extrabold uppercase tracking-widest"
                  style={{ color: palette.muted }}
                >
                  Skills & Tools
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {skills.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-3 px-4 py-3.5"
                      style={cardStyle}
                    >
                      <div>
                        <p className="text-sm font-extrabold">{s.name}</p>
                        <p className="text-xs" style={{ color: palette.muted }}>
                          {s.category}
                        </p>
                      </div>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize"
                        style={{
                          backgroundColor: palette.surfaceAlt,
                          color: palette.ink,
                        }}
                      >
                        {s.level}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (section.type === "experience") {
            if (experiences.length === 0) return null;
            return (
              <section
                key={section.id}
                id="experience"
                aria-labelledby="heading-experience"
              >
                <h2
                  id="heading-experience"
                  className="mb-4 text-xs font-extrabold uppercase tracking-widest"
                  style={{ color: palette.muted }}
                >
                  Experience
                </h2>
                <div className="space-y-4">
                  {experiences.map((ex) => (
                    <div key={ex.id} className="p-5 sm:p-6" style={cardStyle}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3
                            className="text-lg font-extrabold"
                            style={headingFontStyle}
                          >
                            {ex.role}
                          </h3>
                          <p
                            className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold"
                            style={{ color: palette.muted }}
                          >
                            <Briefcase className="h-3.5 w-3.5" />
                            {ex.company}
                            {ex.location ? ` · ${ex.location}` : ""}
                          </p>
                        </div>
                        <span
                          className="rounded-full px-3 py-1 text-xs font-bold tabular-nums"
                          style={{
                            backgroundColor: palette.surfaceAlt,
                            color: palette.ink,
                          }}
                        >
                          {ex.start_date} — {ex.current ? "Present" : ex.end_date || "Present"}
                        </span>
                      </div>
                      {ex.description && (
                        <p
                          className="mt-3 text-sm leading-relaxed"
                          style={{ color: palette.muted }}
                        >
                          {ex.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (section.type === "services") {
            if (services.length === 0) return null;
            return (
              <section
                key={section.id}
                id="services"
                aria-labelledby="heading-services"
              >
                <h2
                  id="heading-services"
                  className="mb-4 text-xs font-extrabold uppercase tracking-widest"
                  style={{ color: palette.muted }}
                >
                  Services & Starting Prices
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {services.map((sv) => (
                    <div
                      key={sv.id}
                      className="flex flex-col justify-between p-6"
                      style={cardStyle}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <h3
                            className="text-lg font-extrabold"
                            style={headingFontStyle}
                          >
                            {sv.title}
                          </h3>
                          {sv.starting_price && (
                            <span
                              className="shrink-0 rounded-full px-3 py-1 text-xs font-extrabold tabular-nums"
                              style={{ backgroundColor: accent, color: accentInk }}
                            >
                              From {sv.starting_price}
                            </span>
                          )}
                        </div>
                        {sv.delivery_time && (
                          <p
                            className="mt-1 text-xs font-semibold"
                            style={{ color: palette.muted }}
                          >
                            Typical timeline: {sv.delivery_time}
                          </p>
                        )}
                        {sv.description && (
                          <p
                            className="mt-3 text-sm leading-relaxed"
                            style={{ color: palette.muted }}
                          >
                            {sv.description}
                          </p>
                        )}
                      </div>
                      <a
                        href="#contact"
                        className="mt-5 inline-flex items-center gap-1 text-xs font-extrabold underline underline-offset-4"
                        style={{ color: palette.ink }}
                      >
                        Inquire about this package
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (section.type === "testimonials") {
            if (testimonials.length === 0) return null;
            return (
              <section
                key={section.id}
                id="testimonials"
                aria-labelledby="heading-testimonials"
              >
                <h2
                  id="heading-testimonials"
                  className="mb-4 text-xs font-extrabold uppercase tracking-widest"
                  style={{ color: palette.muted }}
                >
                  Client Testimonials
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {testimonials.map((t) => (
                    <blockquote
                      key={t.id}
                      className="flex flex-col justify-between p-6"
                      style={cardStyle}
                    >
                      <div>
                        <Quote
                          className="h-5 w-5 mb-3"
                          style={{ color: palette.ink }}
                          aria-hidden="true"
                        />
                        <p className="text-sm leading-relaxed">
                          &ldquo;{t.quote}&rdquo;
                        </p>
                      </div>
                      <footer className="mt-4 pt-3 border-t" style={{ borderColor: palette.border }}>
                        <p className="text-sm font-extrabold">{t.author_name}</p>
                        <p className="text-xs" style={{ color: palette.muted }}>
                          {[t.author_role, t.company].filter(Boolean).join(" · ")}
                        </p>
                      </footer>
                    </blockquote>
                  ))}
                </div>
              </section>
            );
          }

          if (section.type === "contact") {
            return (
              <section key={section.id} id="contact" aria-labelledby="heading-contact">
                <div className="p-6 sm:p-9" style={cardStyle}>
                  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <h2
                        id="heading-contact"
                        className="text-2xl sm:text-3xl font-extrabold"
                        style={headingFontStyle}
                      >
                        Let&apos;s work together
                      </h2>
                      <p className="mt-1.5 text-sm" style={{ color: palette.muted }}>
                        Send a quick note about your project — no account needed.
                      </p>
                    </div>
                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
                        style={{
                          backgroundColor: palette.surfaceAlt,
                          color: palette.ink,
                          border: `1.5px solid ${palette.border}`,
                        }}
                      >
                        <MessageCircle className="h-4 w-4" />
                        Chat on WhatsApp
                      </a>
                    )}
                  </div>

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
              </section>
            );
          }

          return null;
        })}
      </main>

      {/* Footer badge "Made with Folio" (Section 6.2) */}
      <footer
        className="mt-10 border-t py-8 px-4"
        style={{ borderColor: palette.border }}
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 text-xs">
          <span style={{ color: palette.muted }}>
            © {new Date().getFullYear()} {profile.display_name}
          </span>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-bold transition-opacity hover:opacity-85"
            style={{
              backgroundColor: palette.surface,
              color: palette.ink,
              border: `1.5px solid ${palette.border}`,
            }}
          >
            <FolioLogo size={18} showWordmark={false} />
            Made with Folio
          </Link>
        </div>
      </footer>
    </div>
  );
}
