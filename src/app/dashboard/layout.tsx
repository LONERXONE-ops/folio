import { requireAuth } from "@/lib/auth-guard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SetupRequiredBanner } from "@/components/dashboard/SetupRequiredBanner";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await requireAuth({ requireOnboarding: true });
  if (!auth || !auth.profile) {
    return <SetupRequiredBanner />;
  }

  const { count: unreadCount } = await auth.supabase
    .from("messages")
    .select("*", { count: "exact", head: true })
    .eq("profile_id", auth.user.id)
    .eq("read", false);

  return (
    <DashboardShell
      username={auth.profile.username ?? ""}
      displayName={auth.profile.display_name || "Freelancer"}
      unreadMessages={unreadCount ?? 0}
    >
      {children}
    </DashboardShell>
  );
}
