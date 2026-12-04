import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { getPortfolioBundleByProfileId } from "@/lib/services/portfolio";
import { ProjectsManager } from "@/components/dashboard/ProjectsManager";

export const metadata: Metadata = {
  title: "Projects",
};

export default async function DashboardProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const auth = await requireAuth({ requireOnboarding: true });
  if (!auth) return null;

  const bundle = await getPortfolioBundleByProfileId(getDb(), auth.profile.id);
  const params = await searchParams;
  return (
    <ProjectsManager
      username={auth.profile.username ?? ""}
      initialProjects={bundle?.projects ?? []}
      startNew={params.new === "1"}
    />
  );
}
