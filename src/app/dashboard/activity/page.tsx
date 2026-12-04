import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { listActivity } from "@/lib/services/portfolio";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatRelativeTime } from "@/lib/utils";
import { Bot, LayoutDashboard } from "lucide-react";

export const metadata: Metadata = {
  title: "Activity Log",
};

export default async function DashboardActivityPage() {
  const auth = await requireAuth({ requireOnboarding: true });
  if (!auth) return null;

  const entries = await listActivity(getDb(), auth.profile.id, 80);

  if (entries.length === 0) {
    return (
      <EmptyState
        title="No activity logged yet"
        description="Every change you make in the dashboard or through your AI assistant via MCP appears here with timestamps."
      />
    );
  }

  return (
    <Card>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-xl font-extrabold text-ink">
            Audit &amp; Activity Log
          </h2>
          <p className="text-sm text-muted">
            Full transparency across every dashboard edit and MCP tool call.
          </p>
        </div>
        <Badge tone="default" className="tabular-nums">
          Last {entries.length} events
        </Badge>
      </div>

      <ul className="divide-y-2 divide-ink/10">
        {entries.map((entry) => {
          const isMcp = entry.source === "mcp";
          const metaKeys = Object.entries(entry.meta ?? {});
          return (
            <li
              key={entry.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3.5"
            >
              <div className="flex items-start gap-3 min-w-0">
                <Badge tone={isMcp ? "accent" : "default"} className="shrink-0 mt-0.5">
                  {isMcp ? (
                    <Bot className="h-3.5 w-3.5" />
                  ) : (
                    <LayoutDashboard className="h-3.5 w-3.5" />
                  )}
                  {isMcp ? "MCP" : "Dashboard"}
                </Badge>
                <div className="min-w-0">
                  <p className="font-mono text-xs font-extrabold text-ink">
                    {entry.action}
                  </p>
                  {metaKeys.length > 0 && (
                    <p className="mt-0.5 text-xs text-muted truncate">
                      {metaKeys
                        .map(
                          ([k, v]) =>
                            `${k}: ${typeof v === "string" ? v : JSON.stringify(v)}`
                        )
                        .join(" · ")}
                    </p>
                  )}
                </div>
              </div>
              <span className="text-xs font-bold text-muted shrink-0 tabular-nums">
                {formatRelativeTime(entry.created_at)}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
