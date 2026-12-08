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
  const bookingLink =
    auth.profile.extra_contacts.find((c) =>
      /cal\.com|calendly|book|call|schedule/i.test(`${c.label} ${c.url ?? c.value}`)
    )?.url ??
    auth.profile.links.find((l) =>
      /cal\.com|calendly|book|schedule/i.test(`${l.label} ${l.url}`)
    )?.url ??
    "";

  return (
    <InboxManager
      initialMessages={messages}
      freelancerName={auth.profile.display_name}
      bookingUrl={bookingLink}
    />
  );
}
