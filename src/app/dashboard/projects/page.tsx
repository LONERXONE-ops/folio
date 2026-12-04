import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth-guard";
import { getPortfolioBundleByProfileId } from "@/lib/services/portfolio";
import { ProjectsManager } from "@/components/dashboard/ProjectsManager";

export const metadata: Metadata = {
  title: "Projects",
};

export default async function DashboardProjectsPage() {
  const auth = await requireAuth({ requireOnboarding: true });
  if (!auth || !auth.profile) return null;

  const bundle = await getPortfolioBundleByProfileId(auth.supabase, auth.user.id);
  return (
    <ProjectsManager
      username={auth.profile.username ?? ""}
      initialProjects={bundle?.projects ?? []}
    />
  );
}
