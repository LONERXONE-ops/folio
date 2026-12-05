import type { Metadata } from "next";
import Link from "next/link";
import { requireAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import {
  getAnalyticsSummary,
  getPortfolioBundleByProfileId,
  listApiTokens,
  listMessages,
} from "@/lib/services/portfolio";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ShareWidget } from "@/components/dashboard/ShareWidget";
import { AnalyticsBreakdown } from "@/components/dashboard/AnalyticsBreakdown";
import { GuidedTour } from "@/components/dashboard/GuidedTour";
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
  if (!auth) return null;

  const db = getDb();
  const [bundle, analytics, messages, tokens] = await Promise.all([
    getPortfolioBundleByProfileId(db, auth.profile.id),
    getAnalyticsSummary(db, auth.profile.id),
    listMessages(db, auth.profile.id),
    listApiTokens(db, auth.profile.id),
  ]);

  const publishedProjects = (bundle?.projects ?? []).filter(
    (p) => p.status === "published"
  );
  const unreadMessages = messages.filter((m) => !m.read);
  const activeTokens = tokens.filter((t) => !t.revoked);

  const checklist = [
    {
      id: "profile",
      label: "Write a sharp bio and headline",
      done: Boolean(
        auth.profile.bio.trim().length >= 20 && auth.profile.headline.trim().length >= 8
      ),
      href: "/dashboard/profile",
      cta: "Edit profile",
    },
    {
      id: "avatar",
      label: "Add a profile photo or studio avatar",
      done: Boolean(auth.profile.avatar_url),
      href: "/dashboard/profile",
      cta: "Upload photo",
    },
    {
      id: "skills",
      label: "List at least 2 skills or tools",
      done: (bundle?.skills.length ?? 0) >= 2,
      href: "/dashboard/profile?tab=skills",
      cta: "Add skills",
    },
    {
      id: "project",
      label: "Publish your first showcase project",
      done: publishedProjects.length > 0,
      href: "/dashboard/projects?new=1",
      cta: "Add project",
    },
    {
      id: "contact",
      label: "Confirm your buyer contact email",
      done: Boolean(auth.profile.contact_email.trim().includes("@")),
      href: "/dashboard/settings",
      cta: "Check contact",
    },
    {
      id: "mcp",
      label: "Connect your AI assistant via MCP (optional)",
      done: activeTokens.length > 0,
      href: "/dashboard/integrations",
      cta: "Get token",
    },
  ];

  const completedSteps = checklist.filter((c) => c.done).length;
  const completenessPct = Math.round((completedSteps / checklist.length) * 100);
  const nextStep = checklist.find((c) => !c.done);

  return (
    <div className="space-y-6">
      <GuidedTour
        username={auth.profile.username ?? ""}
        isNewUser={publishedProjects.length === 0}
      />

      <section
        aria-label="Portfolio summary stats"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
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

      <div className="grid gap-6 lg:grid-cols-12 min-w-0">
        <Card className="lg:col-span-7 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-heading text-xl font-extrabold text-ink">
                Profile completeness
              </h2>
              <p className="text-sm text-muted">
                {completenessPct === 100
                  ? "Your portfolio is buyer-ready and firing on all cylinders!"
                  : `${completedSteps} of ${checklist.length} milestones complete`}
              </p>
            </div>
            <Badge
              tone={completenessPct === 100 ? "success" : "accent"}
              className="tabular-nums"
            >
              {completenessPct}%
            </Badge>
          </div>

          {/* Visual completeness meter */}
          <div
            role="progressbar"
            aria-valuenow={completenessPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Profile completeness"
            className="mb-5 h-3.5 w-full overflow-hidden rounded-full border-2 border-ink bg-canvas"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300"
              style={{ width: `${Math.max(completenessPct, 4)}%` }}
            />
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
                        className={`h-5 w-5 shrink-0 ${
                          isNext ? "text-ink fill-accent" : "text-muted"
                        }`}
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
                    <Button variant={isNext ? "accent" : "ghost"} size="sm">
                      {item.done ? "Review" : item.cta}
                      {isNext && <ArrowRight className="h-3.5 w-3.5" />}
                    </Button>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="space-y-6 lg:col-span-5 min-w-0">
          <ShareWidget
            username={auth.profile.username ?? ""}
            displayName={auth.profile.display_name || "Freelancer"}
            siteUrl={getSiteUrl()}
          />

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
                  reorder sections, and check buyer inquiries.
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
