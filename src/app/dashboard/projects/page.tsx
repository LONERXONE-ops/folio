import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { listProjectsWithMedia } from "@/lib/services/portfolio";
import { ProjectsManager } from "@/components/dashboard/ProjectsManager";

export const metadata: Metadata = {
  title: "Projects",
};

export default async function DashboardProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const [auth, params] = await Promise.all([
    requireAuth({ requireOnboarding: true }),
    searchParams,
  ]);
  if (!auth) return null;

  const projects = await listProjectsWithMedia(getDb(), auth.profile.id);
  return (
    <ProjectsManager
      username={auth.profile.username ?? ""}
      initialProjects={projects}
      startNew={params.new === "1"}
    />
  );
}
