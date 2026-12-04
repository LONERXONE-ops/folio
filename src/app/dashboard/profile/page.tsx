import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { getPortfolioBundleByProfileId } from "@/lib/services/portfolio";
import { ProfileEditor } from "@/components/dashboard/ProfileEditor";

export const metadata: Metadata = {
  title: "Profile",
};

const VALID_TABS = new Set([
  "basics",
  "skills",
  "experience",
  "services",
  "testimonials",
]);

export default async function DashboardProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const auth = await requireAuth({ requireOnboarding: true });
  if (!auth) return null;

  const bundle = await getPortfolioBundleByProfileId(getDb(), auth.profile.id);
  if (!bundle) return null;

  const params = await searchParams;
  const initialTab =
    params.tab && VALID_TABS.has(params.tab)
      ? (params.tab as
          | "basics"
          | "skills"
          | "experience"
          | "services"
          | "testimonials")
      : "basics";

  return <ProfileEditor bundle={bundle} initialTab={initialTab} />;
}
