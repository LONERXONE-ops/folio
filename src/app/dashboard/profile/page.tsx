import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { getProfileEditorBundle } from "@/lib/services/portfolio";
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
  const [auth, params] = await Promise.all([
    requireAuth({ requireOnboarding: true }),
    searchParams,
  ]);
  if (!auth) return null;

  const bundle = await getProfileEditorBundle(getDb(), auth.profile);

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
