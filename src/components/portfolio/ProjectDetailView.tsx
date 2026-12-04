import Link from "next/link";
import { FONT_PAIRINGS, STUDIO_THEME } from "@/lib/constants";
import { getContrastInk, getEmbedVideoUrl } from "@/lib/utils";
import { getCloudinaryUrl } from "@/lib/media-url";
import type { FontPairingId, Profile, Project } from "@/types/folio";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { ShareMenu } from "./ShareMenu";
import { PasswordGate } from "./PasswordGate";
import {
  ArrowLeft,
  ArrowUpRight,
  FileText,
  Mail,
} from "lucide-react";

interface ProjectDetailViewProps {
  profile: Profile;
  project: Project;
  backHref: string;
  shareUrl: string;
  locked?: boolean;
}

export function ProjectDetailView({
  profile,
  project,
  backHref,
  shareUrl,
  locked = false,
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
    boxShadow:
      themeSpec.shadowStyle !== "none"
        ? `${themeSpec.shadowStyle} ${palette.border}`
        : undefined,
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
          backgroundColor: `${palette.bg}E6`,
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 text-sm font-bold hover:underline underline-offset-4"
          >
            <ArrowLeft className="h-4 w-4" />
            {profile.display_name}
          </Link>
          <div className="flex items-center gap-2">
            <ShareMenu
              url={shareUrl}
              title={`${project.title} by ${profile.display_name}`}
            />
            <Link
              href={`${backHref}#contact`}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold"
              style={{ backgroundColor: accent, color: accentInk }}
            >
              <Mail className="h-3.5 w-3.5" />
              Hire me
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 space-y-10">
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
            {/* Header & metadata */}
            <article className="space-y-8">
              <div>
                <div
                  className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider"
                  style={{ color: palette.muted }}
                >
                  {project.role && <span>{project.role}</span>}
                  {project.client && <span>· {project.client}</span>}
                  {project.year && <span className="tabular-nums">· {project.year}</span>}
                </div>

                <h1
                  className="mt-3 text-3xl sm:text-5xl font-extrabold leading-[1.06]"
                  style={headingStyle}
                >
                  {project.title}
                </h1>

                {project.description && (
                  <p
                    className="mt-4 text-base sm:text-lg leading-relaxed"
                    style={{ color: palette.muted }}
                  >
                    {project.description}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full px-3 py-1 text-xs font-bold"
                      style={{
                        backgroundColor: palette.surfaceAlt,
                        color: palette.ink,
                        border: `1px solid ${palette.border}`,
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
                      className="ml-auto inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
                      style={{ backgroundColor: accent, color: accentInk }}
                    >
                      Visit live project
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {project.outcome && (
                <div
                  className="p-5"
                  style={{
                    ...cardStyle,
                    borderLeft: `5px solid ${accent}`,
                  }}
                >
                  <p
                    className="text-xs font-extrabold uppercase tracking-wider"
                    style={{ color: palette.muted }}
                  >
                    Outcome
                  </p>
                  <p className="mt-1 text-base font-extrabold">{project.outcome}</p>
                </div>
              )}

              {project.cover_url && (
                <div className="overflow-hidden" style={cardStyle}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getCloudinaryUrl(project.cover_url, "gallery") ?? project.cover_url}
                    alt={project.cover_alt || project.title}
                    className="w-full max-h-[560px] object-cover"
                  />
                </div>
              )}

              {/* Optional structured Case Study */}
              {showCaseStudy && (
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
                        <h2
                          className="text-xs font-extrabold uppercase tracking-widest"
                          style={{ color: palette.muted }}
                        >
                          {block.label}
                        </h2>
                        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">
                          {block.body}
                        </p>
                      </div>
                    ))}
                </div>
              )}

              {/* Media Gallery */}
              {project.media && project.media.length > 0 && (
                <div className="space-y-6">
                  <h2
                    className="text-xs font-extrabold uppercase tracking-widest"
                    style={{ color: palette.muted }}
                  >
                    Project Gallery
                  </h2>
                  {project.media.map((item) => {
                    if (item.type === "image") {
                      return (
                        <figure key={item.id} className="overflow-hidden" style={cardStyle}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={getCloudinaryUrl(item.url, "gallery") ?? item.url}
                            alt={item.alt_text || project.title}
                            loading="lazy"
                            className="w-full object-cover"
                          />
                          {item.caption && (
                            <figcaption
                              className="px-5 py-3 text-xs"
                              style={{ color: palette.muted }}
                            >
                              {item.caption}
                            </figcaption>
                          )}
                        </figure>
                      );
                    }
                    if (item.type === "video") {
                      const embed = getEmbedVideoUrl(item.url);
                      return (
                        <div key={item.id} className="overflow-hidden" style={cardStyle}>
                          {embed ? (
                            <div className="aspect-video w-full">
                              <iframe
                                src={embed}
                                title={item.alt_text || "Embedded project video"}
                                className="h-full w-full"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            </div>
                          ) : (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between p-5 text-sm font-bold"
                            >
                              <span>{item.alt_text || "Watch video"}</span>
                              <ArrowUpRight className="h-4 w-4" />
                            </a>
                          )}
                          {item.caption && (
                            <p className="px-5 py-3 text-xs" style={{ color: palette.muted }}>
                              {item.caption}
                            </p>
                          )}
                        </div>
                      );
                    }
                    if (item.type === "pdf") {
                      return (
                        <a
                          key={item.id}
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-3 p-5 transition-opacity hover:opacity-85"
                          style={cardStyle}
                        >
                          <div className="flex items-center gap-3">
                            <FileText className="h-5 w-5" style={{ color: palette.ink }} />
                            <div>
                              <p className="text-sm font-extrabold">
                                {item.alt_text || "View PDF document"}
                              </p>
                              {item.caption && (
                                <p className="text-xs" style={{ color: palette.muted }}>
                                  {item.caption}
                                </p>
                              )}
                            </div>
                          </div>
                          <ArrowUpRight className="h-4 w-4 shrink-0" />
                        </a>
                      );
                    }
                    return (
                      <a
                        key={item.id}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-3 p-5 transition-opacity hover:opacity-85"
                        style={cardStyle}
                      >
                        <div>
                          <p className="text-sm font-extrabold">
                            {item.alt_text || item.url}
                          </p>
                          {item.caption && (
                            <p className="text-xs" style={{ color: palette.muted }}>
                              {item.caption}
                            </p>
                          )}
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0" />
                      </a>
                    );
                  })}
                </div>
              )}
            </article>

            {/* Bottom hire CTA */}
            <div
              className="flex flex-wrap items-center justify-between gap-4 p-6"
              style={cardStyle}
            >
              <div>
                <p className="text-base font-extrabold" style={headingStyle}>
                  Need something like this for your team?
                </p>
                <p className="text-xs mt-0.5" style={{ color: palette.muted }}>
                  Reach out directly to {profile.display_name}.
                </p>
              </div>
              <Link
                href={`${backHref}#contact`}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-extrabold"
                style={{ backgroundColor: accent, color: accentInk }}
              >
                <Mail className="h-4 w-4" />
                Start a conversation
              </Link>
            </div>
          </>
        )}
      </main>

      <footer
        className="mt-10 border-t py-8 px-4"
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
    </div>
  );
}
