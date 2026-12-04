import type { Metadata } from "next";
import Link from "next/link";
import { requireAuth } from "@/lib/auth-guard";
import {
  getAnalyticsSummary,
  getPortfolioBundleByProfileId,
  listMessages,
} from "@/lib/services/portfolio";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ShareWidget } from "@/components/dashboard/ShareWidget";
import { AnalyticsBreakdown } from "@/components/dashboard/AnalyticsBreakdown";
import { getSiteUrl } from "@/lib/utils";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Eye,
  FolderKanban,
  Inbox,
  Plug,
  Sparkles,
  Users,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardOverviewPage() {
  const auth = await requireAuth({ requireOnboarding: true });
  if (!auth || !auth.profile) return null;

  const [bundle, analytics, messages] = await Promise.all([
    getPortfolioBundleByProfileId(auth.supabase, auth.user.id),
    getAnalyticsSummary(auth.supabase, auth.user.id),
    listMessages(auth.supabase, auth.user.id),
  ]);

  const publishedProjects = (bundle?.projects ?? []).filter(
    (p) => p.status === "published"
  );
  const unreadMessages = messages.filter((m) => !m.read);

  const checklist = [
    {
      id: "profile",
      label: "Write your bio and headline",
      done: Boolean(auth.profile.bio.trim().length >= 20),
      href: "/dashboard/profile",
      cta: "Edit profile",
    },
    {
      id: "project",
      label: "Publish your first project",
      done: publishedProjects.length > 0,
      href: "/dashboard/projects",
      cta: "Add project",
    },
    {
      id: "design",
      label: "Arrange sections, layout & views toggle",
      done: Boolean(bundle && bundle.sections.length > 0),
      href: "/dashboard/design",
      cta: "Open design",
    },
    {
      id: "mcp",
      label: "Connect your AI assistant via MCP",
      done: false,
      href: "/dashboard/integrations",
      cta: "Get token",
    },
  ];

  const completedSteps = checklist.filter((c) => c.done).length;
  const nextStep = checklist.find((c) => !c.done);

  return (
    <div className="space-y-6">
      {/* Top 4-card KPI strip with VIXEN single polarity-inverted focal anchor */}
      <section aria-label="Portfolio summary stats" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="folio-anchor p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-surface/80">
            <span>Views (30d)</span>
            <Eye className="h-4 w-4 text-accent" />
          </div>
          <p className="mt-3 font-heading text-4xl font-extrabold tabular-nums text-surface">
            {analytics.viewsLast30Days.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-surface/80 tabular-nums">
            {analytics.viewsLast7Days.toLocaleString()} in the last 7 days
          </p>
        </div>

        <Card compact className="flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
            <span>Unique visitors</span>
            <Users className="h-4 w-4 text-ink" />
          </div>
          <p className="mt-3 font-heading text-4xl font-extrabold tabular-nums text-ink">
            {analytics.uniqueVisitors.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-muted">Privacy-first, cookie-free</p>
        </Card>

        <Card compact className="flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
            <span>Published work</span>
            <FolderKanban className="h-4 w-4 text-ink" />
          </div>
          <p className="mt-3 font-heading text-4xl font-extrabold tabular-nums text-ink">
            {publishedProjects.length}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            {(bundle?.projects.length ?? 0) - publishedProjects.length} draft(s) saved
          </p>
        </Card>

        <Card compact className="flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
            <span>Buyer inbox</span>
            <Inbox className="h-4 w-4 text-ink" />
          </div>
          <p className="mt-3 font-heading text-4xl font-extrabold tabular-nums text-ink">
            {unreadMessages.length}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            {messages.length} total inquiry(s)
          </p>
        </Card>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Launch checklist — spotlights ONLY the single next recommended step (VIXEN 103) */}
        <Card className="lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-heading text-xl font-extrabold text-ink">
                Make your Folio shine
              </h2>
              <p className="text-sm text-muted">
                {completedSteps} of {checklist.length} milestones complete
              </p>
            </div>
            <Badge tone="default" className="tabular-nums">
              {Math.round((completedSteps / checklist.length) * 100)}%
            </Badge>
          </div>

          <ul className="space-y-2.5">
            {checklist.map((item) => {
              const isNext = nextStep?.id === item.id;
              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border-2 border-ink bg-white px-4 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.done ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
                    ) : (
                      <Circle
                        className={`h-5 w-5 shrink-0 ${isNext ? "text-ink fill-accent" : "text-muted"}`}
                      />
                    )}
                    <span
                      className={`text-sm ${
                        item.done
                          ? "line-through text-muted"
                          : isNext
                            ? "font-bold text-ink"
                            : "font-medium text-ink"
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  <Link href={item.href}>
                    <Button
                      variant={isNext ? "accent" : "ghost"}
                      size="sm"
                    >
                      {item.done ? "Review" : item.cta}
                      {isNext && <ArrowRight className="h-3.5 w-3.5" />}
                    </Button>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>

        {/* Quick actions & daily views mini chart */}
        <div className="space-y-6 lg:col-span-5">
          <ShareWidget
            username={auth.profile.username ?? ""}
            displayName={auth.profile.display_name || "Freelancer"}
            siteUrl={getSiteUrl()}
          />
          <Card compact>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-heading text-base font-extrabold text-ink">
                14-day traffic
              </h2>
              <Badge tone="muted" className="tabular-nums">
                {analytics.totalViews} views
              </Badge>
            </div>
            <div className="flex items-end gap-1.5 h-28 pt-3" aria-label="14 day views bar chart">
              {analytics.dailySeries.map((day) => {
                const maxVal = Math.max(
                  1,
                  ...analytics.dailySeries.map((d) => d.views)
                );
                const pct = Math.max(8, Math.round((day.views / maxVal) * 100));
                return (
                  <div
                    key={day.date}
                    className="group relative flex-1 flex flex-col items-center justify-end h-full"
                    title={`${day.date}: ${day.views} views`}
                  >
                    <div
                      className="w-full rounded-t-md border-[1.5px] border-ink bg-accent/85 transition-colors group-hover:bg-ink"
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 border-t-2 border-ink/15 pt-3 text-xs">
              <div>
                <p className="font-bold uppercase tracking-wider text-muted">Top referrer</p>
                <p className="mt-0.5 font-bold text-ink truncate">
                  {analytics.topReferrers[0]?.referrer ?? "Direct"}
                </p>
              </div>
              <div>
                <p className="font-bold uppercase tracking-wider text-muted">Top country</p>
                <p className="mt-0.5 font-bold text-ink truncate">
                  {analytics.topCountries[0]?.country ?? "—"}
                </p>
              </div>
            </div>
          </Card>

          <Card compact>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-accent text-accent-ink">
                <Plug className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-heading text-base font-extrabold text-ink">
                  Update via Claude or Cursor
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Generate a scoped MCP token so your AI assistant can publish projects,
                  reorder sections, and read inbox messages.
                </p>
                <Link href="/dashboard/integrations" className="mt-3 inline-block">
                  <Button variant="secondary" size="sm">
                    <Sparkles className="h-3.5 w-3.5" />
                    Configure MCP
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <AnalyticsBreakdown
        analytics={analytics}
        username={auth.profile.username ?? ""}
      />
    </div>
  );
}
