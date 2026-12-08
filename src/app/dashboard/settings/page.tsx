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
      emailVerified={auth.user.emailVerified}
      initialContactEmail={auth.profile.contact_email ?? ""}
      initialContactFormEnabled={auth.profile.contact_form_enabled !== false}
      initialExtraContacts={
        Array.isArray(auth.profile.extra_contacts)
          ? auth.profile.extra_contacts
          : []
      }
      initialShowViews={auth.profile.show_views !== false}
      initialPublicMcp={auth.profile.public_mcp_enabled}
      initialPlan={auth.profile.plan === "pro" ? "pro" : "free"}
      initialCustomDomain={auth.profile.custom_domain ?? ""}
      initialCustomDomainVerified={Boolean(auth.profile.custom_domain_verified)}
    />
  );
}
