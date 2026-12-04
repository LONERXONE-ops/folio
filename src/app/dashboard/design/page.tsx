import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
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

  const db = getDb();
  await ensureDefaultSections(db, auth.profile.id);
  const bundle = await getPortfolioBundleByProfileId(db, auth.profile.id);
  if (!bundle) return null;

  return <DesignStudio bundle={bundle} />;
}
