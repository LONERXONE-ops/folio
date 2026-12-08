import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { getAnalyticsSummary } from "@/lib/services/portfolio";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { AnalyticsBreakdown } from "@/components/dashboard/AnalyticsBreakdown";
import { Eye, ShieldCheck, TrendingUp, Users } from "lucide-react";

export const metadata: Metadata = {
  title: "Analytics",
};

export default async function DashboardAnalyticsPage() {
  const auth = await requireAuth({ requireOnboarding: true });
  if (!auth) return null;

  const analytics = await getAnalyticsSummary(getDb(), auth.profile.id);
  const maxDaily = Math.max(1, ...analytics.dailySeries.map((d) => d.views));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted">
            Privacy-first buyer traffic for the last 30 days — automatically filters out your
            own visits, bots, prefetch hits, and repeat refreshes within 30 minutes.
          </p>
        </div>
        <Badge tone="default">
          <ShieldCheck className="h-3.5 w-3.5" />
          Public views: {auth.profile.show_views ? "Visible" : "Private"}
        </Badge>
      </div>

      <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-3">
        <div className="folio-anchor p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-surface/80">
            <span>Total views (30d)</span>
            <Eye className="h-4 w-4 text-accent" />
          </div>
          <p className="mt-3 font-heading text-4xl font-extrabold tabular-nums text-surface">
            {analytics.viewsLast30Days.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-surface/80">All portfolio &amp; project pages</p>
        </div>

        <Card compact>
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
            <span>Unique visitors</span>
            <Users className="h-4 w-4 text-ink" />
          </div>
          <p className="mt-3 font-heading text-4xl font-extrabold tabular-nums text-ink">
            {analytics.uniqueVisitors.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-muted">Daily salted hash, no raw IPs</p>
        </Card>

        <Card compact>
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
            <span>Last 7 days</span>
            <TrendingUp className="h-4 w-4 text-ink" />
          </div>
          <p className="mt-3 font-heading text-4xl font-extrabold tabular-nums text-ink">
            {analytics.viewsLast7Days.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-muted">Recent weekly momentum</p>
        </Card>
      </section>

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-lg font-extrabold text-ink">
              Daily views (last 14 days)
            </h2>
            <p className="text-xs text-muted">
              Hover any bar to inspect exact daily view totals.
            </p>
          </div>
          <Badge tone="default" className="tabular-nums">
            Peak: {maxDaily} / day
          </Badge>
        </div>

        <div
          className="flex items-end gap-2 h-44 pt-4"
          aria-label="14-day portfolio traffic bar chart"
        >
          {analytics.dailySeries.map((day) => {
            const pct = Math.max(6, Math.round((day.views / maxDaily) * 100));
            return (
              <div
                key={day.date}
                className="group flex-1 flex flex-col items-center justify-end h-full gap-1.5"
                title={`${day.date}: ${day.views} views`}
              >
                <span className="text-[10px] font-bold tabular-nums text-muted opacity-0 group-hover:opacity-100 transition-opacity">
                  {day.views}
                </span>
                <div
                  className="w-full rounded-t-lg border-2 border-ink bg-accent transition-colors group-hover:bg-ink"
                  style={{ height: `${pct}%` }}
                />
                <span className="text-[10px] font-mono font-bold text-muted">
                  {day.date.slice(8)}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      <AnalyticsBreakdown
        analytics={analytics}
        username={auth.profile.username ?? ""}
      />
    </div>
  );
}
