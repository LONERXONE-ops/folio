import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth-guard";
import { IntegrationsManager } from "@/components/dashboard/IntegrationsManager";
import { getSiteUrl } from "@/lib/utils";
import type { ApiToken } from "@/types/folio";

export const metadata: Metadata = {
  title: "MCP & AI Integrations",
};

export default async function DashboardIntegrationsPage() {
  const auth = await requireAuth({ requireOnboarding: true });
  if (!auth || !auth.profile) return null;

  const { data } = await auth.supabase
    .from("api_tokens")
    .select("id, profile_id, name, token_prefix, last_used_at, revoked, created_at")
    .eq("profile_id", auth.user.id)
    .order("created_at", { ascending: false });

  const siteUrl = getSiteUrl();

  return (
    <IntegrationsManager
      initialTokens={(data ?? []) as ApiToken[]}
      mcpEndpoint={`${siteUrl}/api/mcp`}
      llmsTxtUrl={`${siteUrl}/${auth.profile.username}/llms.txt`}
    />
  );
}
