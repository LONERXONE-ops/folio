import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { listMessages } from "@/lib/services/portfolio";
import { InboxManager } from "@/components/dashboard/InboxManager";

export const metadata: Metadata = {
  title: "Inbox",
};

export default async function DashboardInboxPage() {
  const auth = await requireAuth({ requireOnboarding: true });
  if (!auth) return null;

  const messages = await listMessages(getDb(), auth.profile.id);
  return <InboxManager initialMessages={messages} />;
}
