import { notFound } from "next/navigation";
import { DEMO_PORTFOLIO } from "@/lib/demo-portfolio";
import { ProjectDetailView } from "@/components/portfolio/ProjectDetailView";
import { getSiteUrl } from "@/lib/utils";

export default async function DemoProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = DEMO_PORTFOLIO.projects.find((p) => p.slug === slug);
  if (!project) notFound();

  return (
    <ProjectDetailView
      profile={DEMO_PORTFOLIO.profile}
      project={project}
      backHref="/demo"
      shareUrl={`${getSiteUrl()}/demo/${slug}`}
    />
  );
}
