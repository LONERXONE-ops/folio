import Link from "next/link";
import { FONT_PAIRINGS, STUDIO_THEME } from "@/lib/constants";
import { getContrastInk } from "@/lib/utils";
import type { FontPairingId, Profile, Project } from "@/types/folio";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { ShareMenu } from "./ShareMenu";
import { PasswordGate } from "./PasswordGate";
import { ProjectGallery } from "./ProjectGallery";
import { MobileHireBar } from "./MobileHireBar";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Mail,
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

  const cs = project.case_study;
  const showCaseStudy =
    cs?.enabled && (cs.problem || cs.process || cs.solution || cs.result);

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundColor: palette.bg,
        color: palette.ink,
        fontFamily: `${fontSpec.bodyVar}, ui-sans-serif, system-ui, sans-serif`,
      }}
    >
      <header
        className="sticky top-0 z-20 backdrop-blur-md"
        style={{
          backgroundColor: `${palette.bg}EB`,
          borderBottom: `2px solid ${palette.border}`,
        }}
      >
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 text-sm font-extrabold hover:underline underline-offset-4 min-w-0 truncate"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="truncate">{profile.display_name}</span>
          </Link>
          <div className="flex items-center gap-2 shrink-0">
            <ShareMenu
              url={shareUrl}
              title={`${project.title} by ${profile.display_name}`}
            />
            <Link
              href={`${backHref}#contact`}
              className="folio-press inline-flex items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold"
              style={{
                backgroundColor: accent,
                color: accentInk,
                borderColor: palette.border,
              }}
            >
              <Mail className="h-3.5 w-3.5" />
              Hire me
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16 space-y-12">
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
            <article className="space-y-10">
              {/* Project Hero Header */}
              <div className="p-6 sm:p-9 space-y-5" style={cardStyle}>
                <div
                  className="flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-wider"
                  style={{ color: palette.muted }}
                >
                  {project.role && <span>{project.role}</span>}
                  {project.client && <span>· {project.client}</span>}
                  {project.year && (
                    <span className="tabular-nums">· {project.year}</span>
                  )}
                </div>

                <h1
                  className="text-3xl sm:text-5xl font-extrabold leading-[1.04] tracking-tight"
                  style={headingStyle}
                >
                  {project.title}
                </h1>

                {project.description && (
                  <p
                    className="text-base sm:text-lg leading-relaxed"
                    style={{ color: palette.muted }}
                  >
                    {project.description}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border px-3 py-1 text-xs font-bold"
                      style={{
                        backgroundColor: palette.surfaceAlt,
                        color: palette.ink,
                        borderColor: palette.border,
                      }}
                    >
                      {tag}
                    </span>
                  ))}
                  {project.external_url && (
                    <a
                      href={project.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="folio-press ml-auto inline-flex items-center gap-1.5 rounded-xl border-2 px-4 py-2 text-xs font-extrabold"
                      style={{
                        backgroundColor: accent,
                        color: accentInk,
                        borderColor: palette.border,
                      }}
                    >
                      Visit live project
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {project.outcome && (
                <div
                  className="p-6"
                  style={{
                    ...cardStyle,
                    borderLeft: `6px solid ${accent}`,
                  }}
                >
                  <p
                    className="text-xs font-extrabold uppercase tracking-wider"
                    style={{ color: palette.muted }}
                  >
                    Measured Outcome
                  </p>
                  <p className="mt-1.5 text-lg font-extrabold">{project.outcome}</p>
                </div>
              )}

              {/* Cover + Gallery with Lightbox, Inline PDF Viewer, Video Embeds */}
              <ProjectGallery
                projectTitle={project.title}
                coverUrl={project.cover_url}
                coverAlt={project.cover_alt}
                media={project.media ?? []}
                palette={palette}
                accent={accent}
                accentInk={accentInk}
                cardStyle={cardStyle}
              />

              {/* Structured Case Study */}
              {showCaseStudy && (
                <div className="space-y-4">
                  <h2
                    className="text-xs font-extrabold uppercase tracking-widest"
                    style={{ color: palette.muted }}
                  >
                    Case Study Breakdown
                  </h2>
                  <div className="grid gap-5 sm:grid-cols-2">
                    {[
                      { label: "01 · Problem", body: cs.problem },
                      { label: "02 · Process", body: cs.process },
                      { label: "03 · Solution", body: cs.solution },
                      { label: "04 · Result", body: cs.result },
                    ]
                      .filter((block) => Boolean(block.body))
                      .map((block) => (
                        <div key={block.label} className="p-6" style={cardStyle}>
                          <h3
                            className="text-xs font-extrabold uppercase tracking-widest"
                            style={{ color: palette.muted }}
                          >
                            {block.label}
                          </h3>
                          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">
                            {block.body}
                          </p>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </article>

            {/* Previous / Next Project Navigation */}
            {(prevProject || nextProject) && (
              <nav
                aria-label="More projects"
                className="grid gap-4 sm:grid-cols-2"
              >
                {prevProject ? (
                  <Link
                    href={`${backHref}/${prevProject.slug}`}
                    className="group folio-card-hover flex flex-col justify-between p-5"
                    style={cardStyle}
                  >
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider"
                      style={{ color: palette.muted }}
                    >
                      <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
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
                    className="group folio-card-hover flex flex-col justify-between p-5 sm:text-right sm:items-end"
                    style={cardStyle}
                  >
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider"
                      style={{ color: palette.muted }}
                    >
                      Next project
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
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

            {/* Bottom hire CTA */}
            <div
              className="flex flex-wrap items-center justify-between gap-4 p-6 sm:p-7"
              style={cardStyle}
            >
              <div>
                <p className="text-lg font-extrabold" style={headingStyle}>
                  Need something like this for your team?
                </p>
                <p className="text-xs mt-1" style={{ color: palette.muted }}>
                  Reach out directly to {profile.display_name} by email.
                </p>
              </div>
              <Link
                href={`${backHref}#contact`}
                className="folio-press inline-flex items-center gap-2 rounded-xl border-2 px-5 py-2.5 text-sm font-extrabold"
                style={{
                  backgroundColor: accent,
                  color: accentInk,
                  borderColor: palette.border,
                  boxShadow: `3px 3px 0 ${palette.border}`,
                }}
              >
                <Mail className="h-4 w-4" />
                Start a conversation
              </Link>
            </div>
          </>
        )}
      </main>

      <footer
        className="mt-10 border-t-2 py-8 pb-24 md:pb-8 px-4"
        style={{ borderColor: palette.border }}
      >
        <div className="mx-auto flex max-w-4xl items-center justify-between text-xs">
          <Link href={backHref} className="font-bold hover:underline">
            ← Back to {profile.display_name}
          </Link>
          <Link href="/" className="inline-flex items-center gap-2 font-bold">
            <FolioLogo size={18} showWordmark={false} />
            Made with Folio
          </Link>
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
