import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth-guard";
import {
  ensureDefaultSections,
  getPortfolioBundleByProfileId,
} from "@/lib/services/portfolio";
import { DesignStudio } from "@/components/dashboard/DesignStudio";

export const metadata: Metadata = {
  title: "Design",
};

export default async function DashboardDesignPage() {
  const auth = await requireAuth({ requireOnboarding: true });
  if (!auth) return null;

  await ensureDefaultSections(auth.supabase, auth.user.id);
  const bundle = await getPortfolioBundleByProfileId(auth.supabase, auth.user.id);
  if (!bundle) return null;

  return <DesignStudio bundle={bundle} />;
}
