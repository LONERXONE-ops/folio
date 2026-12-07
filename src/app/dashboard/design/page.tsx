import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { getDesignStudioBundle } from "@/lib/services/portfolio";
import { DesignStudio } from "@/components/dashboard/DesignStudio";

export const metadata: Metadata = {
  title: "Design",
};

export default async function DashboardDesignPage() {
  const auth = await requireAuth({ requireOnboarding: true });
  if (!auth) return null;

  const bundle = await getDesignStudioBundle(getDb(), auth.profile);
  return <DesignStudio bundle={bundle} />;
}
