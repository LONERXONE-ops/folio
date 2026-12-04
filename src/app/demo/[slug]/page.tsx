import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DEMO_PORTFOLIO } from "@/lib/demo-portfolio";
import { ProjectDetailView } from "@/components/portfolio/ProjectDetailView";
import { getSiteUrl } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = DEMO_PORTFOLIO.projects.find((p) => p.slug === slug);
  if (!project) return { title: "Project not found" };

  const siteUrl = getSiteUrl();
  const ogUrl = `${siteUrl}/api/og/demo?project=${encodeURIComponent(slug)}`;
  return {
    title: `${project.title} — ${DEMO_PORTFOLIO.profile.display_name}`,
    description: project.outcome || project.description,
    openGraph: {
      title: `${project.title} — ${DEMO_PORTFOLIO.profile.display_name}`,
      description: project.outcome || project.description,
      url: `${siteUrl}/demo/${slug}`,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: project.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${project.title} — ${DEMO_PORTFOLIO.profile.display_name}`,
      description: project.outcome || project.description,
      images: [ogUrl],
    },
  };
}

export default async function DemoProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const projects = DEMO_PORTFOLIO.projects;
  const idx = projects.findIndex((p) => p.slug === slug);
  if (idx < 0) notFound();

  const project = projects[idx]!;
  const prev = idx > 0 ? projects[idx - 1]! : null;
  const next = idx < projects.length - 1 ? projects[idx + 1]! : null;

  return (
    <ProjectDetailView
      profile={DEMO_PORTFOLIO.profile}
      project={project}
      backHref="/demo"
      shareUrl={`${getSiteUrl()}/demo/${slug}`}
      prevProject={prev ? { slug: prev.slug, title: prev.title, year: prev.year } : null}
      nextProject={next ? { slug: next.slug, title: next.title, year: next.year } : null}
    />
  );
}
