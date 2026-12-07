import { getCachedUnreadMessages, requireAuth } from "@/lib/auth-guard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SetupRequiredBanner } from "@/components/dashboard/SetupRequiredBanner";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await requireAuth({ requireOnboarding: true });
  if (!auth) {
    return <SetupRequiredBanner />;
  }

  const unreadCount = await getCachedUnreadMessages(auth.profile.id);

  return (
    <DashboardShell
      username={auth.profile.username ?? ""}
      displayName={auth.profile.display_name || "Freelancer"}
      email={auth.user.email}
      emailVerified={auth.user.emailVerified}
      unreadMessages={unreadCount}
    >
      {children}
    </DashboardShell>
  );
}
