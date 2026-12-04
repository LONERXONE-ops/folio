import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { listApiTokens } from "@/lib/services/portfolio";
import { IntegrationsManager } from "@/components/dashboard/IntegrationsManager";
import { getSiteUrl } from "@/lib/utils";

export const metadata: Metadata = {
  title: "MCP & AI Integrations",
};

export default async function DashboardIntegrationsPage() {
  const auth = await requireAuth({ requireOnboarding: true });
  if (!auth) return null;

  const tokens = await listApiTokens(getDb(), auth.profile.id);
  const siteUrl = getSiteUrl();

  return (
    <IntegrationsManager
      initialTokens={tokens}
      mcpEndpoint={`${siteUrl}/api/mcp`}
      llmsTxtUrl={`${siteUrl}/${auth.profile.username}/llms.txt`}
    />
  );
}
