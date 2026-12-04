import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth-guard";
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";
import { SetupRequiredBanner } from "@/components/dashboard/SetupRequiredBanner";

export const metadata: Metadata = {
  title: "Onboarding",
};

export default async function OnboardingPage() {
  const auth = await requireAuth();
  if (!auth) {
    return <SetupRequiredBanner />;
  }

  if (auth.profile?.onboarding_completed && auth.profile.username) {
    redirect("/dashboard");
  }

  const fallbackName =
    auth.profile?.display_name ||
    (auth.user.user_metadata?.full_name as string | undefined) ||
    auth.user.email?.split("@")[0] ||
    "";

  const suggestedUsername = fallbackName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);

  return (
    <OnboardingFlow
      initialName={fallbackName}
      initialUsername={auth.profile?.username ?? suggestedUsername}
    />
  );
}
