import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth-guard";
import { SettingsManager } from "@/components/dashboard/SettingsManager";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function DashboardSettingsPage() {
  const auth = await requireAuth({ requireOnboarding: true });
  if (!auth || !auth.profile) return null;

  return (
    <SettingsManager
      initialUsername={auth.profile.username ?? ""}
      email={auth.user.email ?? ""}
      initialPublicMcp={auth.profile.public_mcp_enabled}
    />
  );
}
