import Link from "next/link";
import { FONT_PAIRINGS, STUDIO_THEME } from "@/lib/constants";
import { getContrastInk } from "@/lib/utils";
import { getCloudinaryUrl } from "@/lib/media-url";
import type { FontPairingId, Profile, Project } from "@/types/folio";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { SmileMotif } from "@/components/brand/SmileMotif";
import { ShareMenu } from "./ShareMenu";
import { PasswordGate } from "./PasswordGate";
import { ProjectGallery } from "./ProjectGallery";
import { MobileHireBar } from "./MobileHireBar";
import { RichMarkdown } from "@/components/ui/RichMarkdown";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Mail,
  Sparkles,
} from "lucide-react";

interface ProjectNavRef {
  slug: string;
  title: string;
  year: string;
}

interface ProjectDetailViewProps {
  profile: Profile;
  project: Project;
  backHref: string;
  shareUrl: string;
  locked?: boolean;
  prevProject?: ProjectNavRef | null;
  nextProject?: ProjectNavRef | null;
}

export function ProjectDetailView({
  profile,
  project,
  backHref,
  shareUrl,
  locked = false,
  prevProject = null,
  nextProject = null,
}: ProjectDetailViewProps) {
  const themeSpec = STUDIO_THEME;
  const palette = profile.mode === "dark" ? themeSpec.dark : themeSpec.light;
  const accent = profile.accent || themeSpec.defaultAccent;
  const accentInk = getContrastInk(accent);

  const fontKey = (
    profile.font in FONT_PAIRINGS ? profile.font : themeSpec.defaultFont
  ) as FontPairingId;
  const fontSpec = FONT_PAIRINGS[fontKey];

  const headingStyle: React.CSSProperties = {
    fontFamily: `${fontSpec.headingVar}, ui-sans-serif, system-ui, sans-serif`,
  };

  const cardStyle: React.CSSProperties = {
    backgroundColor: palette.surface,
    border: `${themeSpec.borderStyle} ${palette.border}`,
    borderRadius: themeSpec.radius,
    boxShadow: `${themeSpec.shadowStyle} ${palette.border}`,
  };

  const dotColor =
    profile.mode === "dark" ? "rgba(245,245,242,0.08)" : "rgba(10,10,10,0.09)";

  const cs = project.case_study;
  const caseStudyBlocks = cs?.enabled
    ? [
        { num: "01", label: "Problem", body: cs.problem },
        { num: "02", label: "Process", body: cs.process },
        { num: "03", label: "Solution", body: cs.solution },
        { num: "04", label: "Result", body: cs.result },
      ].filter((b) => Boolean(b.body && b.body.trim()))
    : [];

  const summaryItems = [
    project.role ? { label: "Role", value: project.role } : null,
    project.year ? { label: "Year", value: project.year } : null,
    project.client ? { label: "Client", value: project.client } : null,
    project.tags.length > 0
      ? { label: "Tools & Scope", value: project.tags.slice(0, 4).join(", ") }
      : null,
  ].filter((x): x is { label: string; value: string } => Boolean(x));

  const heroCoverSrc = project.cover_url
    ? getCloudinaryUrl(project.cover_url, "gallery") ?? project.cover_url
    : null;

  const creativeWorkJsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    description: project.description || project.outcome,
    url: shareUrl,
    ...(project.cover_url ? { image: project.cover_url } : {}),
    author: {
      "@type": "Person",
      name: profile.display_name,
    },
    ...(project.year ? { dateCreated: project.year } : {}),
    ...(project.tags.length > 0 ? { keywords: project.tags.join(", ") } : {}),
  };

  return (
    <div
      className="min-h-screen w-full"
      style={{
        backgroundColor: palette.bg,
        backgroundImage: `radial-gradient(${dotColor} 1.2px, transparent 1.2px)`,
        backgroundSize: "24px 24px",
        color: palette.ink,
        fontFamily: `${fontSpec.bodyVar}, ui-sans-serif, system-ui, sans-serif`,
      }}
    >
      <a href="#main-content" className="folio-skip-link">
        Skip to case study
      </a>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(creativeWorkJsonLd) }}
      />

      {/* Floating Studio Block Case Study Header (matches PortfolioHeader) */}
      <header className="sticky top-2.5 sm:top-3 z-30 w-full px-3 sm:px-6 lg:px-10">
        <div
          className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-2.5 sm:gap-3 px-3 py-2 sm:px-5 sm:py-2.5"
          style={{
            backgroundColor: palette.surface,
            border: `2px solid ${palette.border}`,
            borderRadius: "18px",
            boxShadow: `4px 4px 0 ${palette.border}`,
          }}
        >
          <Link
            href={backHref}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-extrabold hover:underline underline-offset-4 min-w-0"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span title={profile.display_name} className="truncate">
              {profile.display_name}
            </span>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <ShareMenu
              url={shareUrl}
              title={`${project.title} by ${profile.display_name}`}
              iconOnly
              borderColor={palette.border}
              surfaceColor={palette.surfaceAlt}
              inkColor={palette.ink}
            />
            <Link
              href={`${backHref}#contact`}
              className="hidden md:inline-flex folio-press min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-4 py-2 text-xs sm:text-sm font-extrabold whitespace-nowrap"
              style={{
                backgroundColor: accent,
                color: accentInk,
                borderColor: palette.border,
                boxShadow: `3px 3px 0 ${palette.border}`,
              }}
            >
              <Mail className="h-3.5 w-3.5 shrink-0" />
              Hire me
            </Link>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="folio-container py-[clamp(1.75rem,4.5vw,3.5rem)] space-y-10 sm:space-y-12"
      >
        {locked ? (
          <PasswordGate
            projectId={project.id}
            projectTitle={project.title}
            accent={accent}
            accentInk={accentInk}
            surface={palette.surface}
            ink={palette.ink}
            muted={palette.muted}
            border={palette.border}
            radius={themeSpec.radius}
          />
        ) : (
          <>
            <article className="space-y-10 sm:space-y-12">
              <header className="space-y-6">
                <div className="p-5 sm:p-9 space-y-5" style={cardStyle}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1 font-mono text-xs font-extrabold uppercase tracking-wider whitespace-nowrap"
                      style={{
                        backgroundColor: accent,
                        color: accentInk,
                        borderColor: palette.border,
                        boxShadow: `2px 2px 0 ${palette.border}`,
                      }}
                    >
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      Case Study{project.year ? ` · ${project.year}` : ""}
                    </span>

                    {project.external_url && (
                      <a
                        href={project.external_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="folio-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-4 py-2 text-xs font-extrabold whitespace-nowrap"
                        style={{
                          backgroundColor: palette.ink,
                          color: palette.surface,
                          borderColor: palette.border,
                          boxShadow: `3px 3px 0 ${accent}`,
                        }}
                      >
                        Visit live project
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    )}
                  </div>

                  <h1
                    className="text-[clamp(1.6rem,1.2rem+2.1vw,3.15rem)] font-extrabold leading-[1.18]"
                    style={headingStyle}
                  >
                    {project.title}
                  </h1>

                  {project.description && (
                    <p
                      className="text-base sm:text-lg leading-relaxed max-w-[65ch]"
                      style={{ color: palette.muted }}
                    >
                      {project.description}
                    </p>
                  )}

                  {project.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {project.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border-2 px-3 py-1 text-xs font-bold whitespace-nowrap"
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

                {/* Full-Width Hero Media */}
                {heroCoverSrc && (
                  <div className="overflow-hidden" style={cardStyle}>
                    <div
                      className="relative aspect-[16/9] w-full overflow-hidden"
                      style={{ backgroundColor: palette.surfaceAlt }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={heroCoverSrc}
                        alt={project.cover_alt || project.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                )}

                {/* Summary Strip (Role, Year, Client, Tools, Outcome) */}
                {(summaryItems.length > 0 || project.outcome) && (
                  <div className="overflow-hidden" style={cardStyle}>
                    {summaryItems.length > 0 && (
                      <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 p-5 sm:p-6">
                        {summaryItems.map((item) => (
                          <div key={item.label} className="min-w-0">
                            <dt
                              className="font-mono text-[11px] font-extrabold uppercase tracking-wider"
                              style={{ color: palette.muted }}
                            >
                              {item.label}
                            </dt>
                            <dd className="mt-1 text-sm font-extrabold leading-snug">
                              {item.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}

                    {project.outcome && (
                      <div
                        className="border-t-2 px-5 py-4 sm:px-6 flex flex-wrap items-center justify-between gap-2"
                        style={{
                          backgroundColor: accent,
                          color: accentInk,
                          borderColor: palette.border,
                        }}
                      >
                        <span className="font-mono text-[11px] font-extrabold uppercase tracking-wider">
                          Measured Outcome
                        </span>
                        <p className="text-sm sm:text-base font-extrabold">
                          {project.outcome}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </header>

              {/* Structured Case Study Breakdown */}
              {caseStudyBlocks.length > 0 && (
                <section aria-labelledby="case-study-heading" className="space-y-5">
                  <div>
                    <p
                      className="font-mono text-xs font-extrabold uppercase tracking-widest"
                      style={{ color: palette.muted }}
                    >
                      Deep Dive
                    </p>
                    <h2
                      id="case-study-heading"
                      className="mt-1 text-2xl sm:text-3xl font-extrabold"
                      style={headingStyle}
                    >
                      Case Study Breakdown
                    </h2>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    {caseStudyBlocks.map((block) => (
                      <div
                        key={block.label}
                        className="p-6 sm:p-7 space-y-3"
                        style={cardStyle}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 font-mono text-xs font-extrabold tabular-nums"
                            style={{
                              backgroundColor: accent,
                              color: accentInk,
                              borderColor: palette.border,
                              boxShadow: `2px 2px 0 ${palette.border}`,
                            }}
                          >
                            {block.num}
                          </span>
                          <h3 className="text-lg font-extrabold" style={headingStyle}>
                            {block.label}
                          </h3>
                        </div>
                        <RichMarkdown
                          content={block.body ?? ""}
                          inkColor={palette.ink}
                          mutedColor={palette.muted}
                          accentColor={accent}
                          borderColor={palette.border}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Unified Multi-Format Media Gallery & Lightbox */}
              {(project.media?.length ?? 0) > 0 && (
                <section aria-label="Project media gallery" className="space-y-4">
                  <ProjectGallery
                    projectTitle={project.title}
                    coverUrl={null}
                    coverAlt={project.cover_alt}
                    media={project.media ?? []}
                    palette={palette}
                    accent={accent}
                    accentInk={accentInk}
                    cardStyle={cardStyle}
                  />
                </section>
              )}
            </article>

            {/* Previous / Next Project Navigation */}
            {(prevProject || nextProject) && (
              <nav aria-label="More projects" className="grid gap-4 sm:grid-cols-2">
                {prevProject ? (
                  <Link
                    href={`${backHref}/${prevProject.slug}`}
                    className="group folio-card-hover flex min-h-[110px] flex-col justify-between p-5 sm:p-6"
                    style={cardStyle}
                  >
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider"
                      style={{ color: palette.muted }}
                    >
                      <ArrowLeft className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:-translate-x-0.5" />
                      Previous project
                    </span>
                    <p
                      className="mt-2 text-lg font-extrabold leading-snug"
                      style={headingStyle}
                    >
                      {prevProject.title}
                    </p>
                    {prevProject.year && (
                      <span
                        className="mt-1 text-xs font-bold tabular-nums"
                        style={{ color: palette.muted }}
                      >
                        {prevProject.year}
                      </span>
                    )}
                  </Link>
                ) : (
                  <div className="hidden sm:block" />
                )}

                {nextProject && (
                  <Link
                    href={`${backHref}/${nextProject.slug}`}
                    className="group folio-card-hover flex min-h-[110px] flex-col justify-between p-5 sm:p-6 sm:text-right sm:items-end"
                    style={cardStyle}
                  >
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider"
                      style={{ color: palette.muted }}
                    >
                      Next project
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </span>
                    <p
                      className="mt-2 text-lg font-extrabold leading-snug"
                      style={headingStyle}
                    >
                      {nextProject.title}
                    </p>
                    {nextProject.year && (
                      <span
                        className="mt-1 text-xs font-bold tabular-nums"
                        style={{ color: palette.muted }}
                      >
                        {nextProject.year}
                      </span>
                    )}
                  </Link>
                )}
              </nav>
            )}

            {/* Big Accent-Color Bottom Hire CTA */}
            <div
              className="flex flex-wrap items-center justify-between gap-4 p-6 sm:p-8"
              style={{
                backgroundColor: accent,
                color: accentInk,
                border: `2px solid ${palette.border}`,
                borderRadius: "24px",
                boxShadow: `6px 6px 0 ${palette.border}`,
              }}
            >
              <div>
                <p className="text-xl sm:text-2xl font-extrabold" style={headingStyle}>
                  Need something like this for your team?
                </p>
                <p className="text-sm font-semibold mt-1 opacity-90">
                  Reach out directly to {profile.display_name} by email.
                </p>
              </div>
              <Link
                href={`${backHref}#contact`}
                className="folio-press inline-flex min-h-[48px] items-center gap-2 rounded-xl border-2 px-5 py-2.5 text-sm font-extrabold whitespace-nowrap"
                style={{
                  backgroundColor: palette.surface,
                  color: palette.ink,
                  borderColor: palette.border,
                  boxShadow: `3px 3px 0 ${palette.border}`,
                }}
              >
                <Mail className="h-4 w-4 shrink-0" />
                Start a conversation
              </Link>
            </div>
          </>
        )}
      </main>

      <footer className="mt-10 py-8 pb-28 md:pb-10">
        <div className="folio-container">
          <div
            className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 text-xs"
            style={{
              backgroundColor: palette.surface,
              border: `2px solid ${palette.border}`,
              borderRadius: "20px",
              boxShadow: `4px 4px 0 ${palette.border}`,
            }}
          >
            <Link
              href={backHref}
              className="inline-flex min-h-[44px] items-center gap-2 font-bold hover:underline"
            >
              <SmileMotif size={22} className="shrink-0" />
              <span>← Back to {profile.display_name}</span>
            </Link>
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
          </div>
        </div>
      </footer>

      <MobileHireBar
        displayName={profile.display_name}
        availability={profile.availability}
        contactHref={`${backHref}#contact`}
        cvUrl={profile.cv_url}
        accent={accent}
        accentInk={accentInk}
        surface={palette.surface}
        surfaceAlt={palette.surfaceAlt}
        ink={palette.ink}
        border={palette.border}
      />
    </div>
  );
}
