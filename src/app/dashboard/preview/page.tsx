import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { getPortfolioBundleByProfileId } from "@/lib/services/portfolio";
import { VisitorPreviewFrame } from "@/components/dashboard/VisitorPreviewFrame";

export const metadata: Metadata = {
  title: "Visitor Preview",
};

export default async function DashboardPreviewPage() {
  const auth = await requireAuth({ requireOnboarding: true });
  if (!auth) return null;

  const bundle = await getPortfolioBundleByProfileId(getDb(), auth.profile.id, {
    publishedOnly: true,
    existingProfile: auth.profile,
  });
  if (!bundle) return null;

  return <VisitorPreviewFrame bundle={bundle} />;
}
