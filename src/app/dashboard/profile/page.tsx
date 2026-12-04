import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { getPortfolioBundleByProfileId } from "@/lib/services/portfolio";
import { ProfileEditor } from "@/components/dashboard/ProfileEditor";

export const metadata: Metadata = {
  title: "Profile",
};

export default async function DashboardProfilePage() {
  const auth = await requireAuth({ requireOnboarding: true });
  if (!auth) return null;

  const bundle = await getPortfolioBundleByProfileId(getDb(), auth.profile.id);
  if (!bundle) return null;

  return <ProfileEditor bundle={bundle} />;
}
