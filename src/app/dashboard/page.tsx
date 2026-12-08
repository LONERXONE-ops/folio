import type { Metadata } from "next";
import Link from "next/link";
import { getCachedUnreadMessages, requireAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { getDashboardOverviewData } from "@/lib/services/portfolio";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ShareWidget } from "@/components/dashboard/ShareWidget";
import { AnalyticsBreakdown } from "@/components/dashboard/AnalyticsBreakdown";
import { GuidedTour } from "@/components/dashboard/GuidedTour";
import { getSiteUrl } from "@/lib/utils";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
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
  const [overview, unreadCount] = await Promise.all([
    getDashboardOverviewData(db, auth.profile.id),
    getCachedUnreadMessages(auth.profile.id),
  ]);
  const { analytics } = overview;

  const checklist = [
    {
      id: "profile",
      label: "Write a sharp bio & headline",
      hint: "Tell buyers what you build in 10 seconds.",
      done: Boolean(
        auth.profile.bio.trim().length >= 20 && auth.profile.headline.trim().length >= 8
      ),
      href: "/dashboard/profile",
      cta: "Edit profile",
    },
    {
      id: "avatar",
      label: "Add a profile photo or avatar",
      hint: "Builds instant trust on your hero card.",
      done: Boolean(auth.profile.avatar_url),
      href: "/dashboard/profile",
      cta: "Upload photo",
    },
    {
      id: "skills",
      label: "List 2+ core skills or tools",
      hint: "Appears as scannable chips under your headline.",
      done: overview.skillsCount >= 2,
      href: "/dashboard/profile?tab=skills",
      cta: "Add skills",
    },
    {
      id: "project",
      label: "Publish your first project",
      hint: "Show real outcomes with rich media viewers.",
      done: overview.publishedProjects > 0,
      href: "/dashboard/projects?new=1",
      cta: "Add project",
    },
    {
      id: "contact",
      label: "Confirm buyer contact email",
      hint: "Ensures client inquiries land in your inbox.",
      done: Boolean(auth.profile.contact_email.trim().includes("@")),
      href: "/dashboard/settings",
      cta: "Check email",
    },
    {
      id: "mcp",
      label: "Connect AI assistant (MCP)",
      hint: "Optional: manage your Folio from Claude or Cursor.",
      done: overview.activeTokensCount > 0,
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
        isNewUser={overview.publishedProjects === 0}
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
            {overview.publishedProjects}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            {overview.totalProjects - overview.publishedProjects} draft(s) saved
          </p>
        </Card>

        <Card compact className="flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
            <span>Buyer inbox</span>
            <Inbox className="h-4 w-4 text-ink" />
          </div>
          <p className="mt-3 font-heading text-4xl font-extrabold tabular-nums text-ink">
            {unreadCount}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            {overview.totalMessages} total inquiry(s)
          </p>
        </Card>
      </section>

      <div className="grid gap-6 lg:grid-cols-12 min-w-0">
        <Card className="lg:col-span-7 min-w-0 space-y-5">
          {/* Header + Chunky Studio Block Percentage Pill */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-muted">
                Launch checklist
              </p>
              <h2 className="mt-0.5 font-heading text-xl sm:text-2xl font-extrabold text-ink">
                Profile completeness
              </h2>
              <p className="mt-1 text-sm text-muted">
                {completenessPct === 100
                  ? "Every milestone unlocked — your portfolio is ready to share with buyers."
                  : `${completedSteps} of ${checklist.length} milestones complete · ${checklist.length - completedSteps} left`}
              </p>
            </div>
            <div
              className={
                completenessPct === 100
                  ? "inline-flex items-center gap-1.5 rounded-[14px] border-2 border-ink bg-emerald-300 px-3.5 py-2 font-heading text-lg font-extrabold tabular-nums text-[#0A0A0A] shadow-[3px_3px_0_#0A0A0A]"
                  : "inline-flex items-center gap-1.5 rounded-[14px] border-2 border-ink bg-ink px-3.5 py-2 font-heading text-lg font-extrabold tabular-nums text-surface shadow-[3px_3px_0_var(--folio-accent)]"
              }
            >
              {completenessPct}%
            </div>
          </div>

          {/* 6-Segment Tactile Studio Block Progress Track */}
          <div
            role="progressbar"
            aria-valuenow={completenessPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Profile completeness"
            className="grid grid-cols-6 gap-1.5"
          >
            {checklist.map((item, idx) => {
              const isNext = nextStep?.id === item.id;
              return (
                <div
                  key={item.id}
                  title={`${idx + 1}. ${item.label}`}
                  className={
                    item.done
                      ? completenessPct === 100
                        ? "h-3 rounded-full border-2 border-ink bg-emerald-400 transition-colors"
                        : "h-3 rounded-full border-2 border-ink bg-accent transition-colors"
                      : isNext
                        ? "h-3 rounded-full border-2 border-ink bg-ink/25 transition-colors"
                        : "h-3 rounded-full border-2 border-ink/40 bg-canvas transition-colors"
                  }
                />
              );
            })}
          </div>

          {/* Next-Step Focal Spotlight Banner */}
          {nextStep ? (
            <div className="rounded-[18px] border-2 border-ink bg-ink p-4 text-surface shadow-[4px_4px_0_var(--folio-accent)] flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-accent-ink">
                  <Sparkles className="h-3 w-3 shrink-0" />
                  Next recommended step
                </span>
                <p className="mt-2 font-heading text-base font-extrabold text-surface">
                  {nextStep.label}
                </p>
                <p className="mt-0.5 text-xs text-surface/80">{nextStep.hint}</p>
              </div>
              <Link href={nextStep.href} className="shrink-0">
                <Button variant="accent" size="sm">
                  {nextStep.cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          ) : (
            <div className="rounded-[16px] border-2 border-ink bg-emerald-100 p-4 text-[#0A0A0A] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-emerald-400 text-[#0A0A0A]">
                  <Check className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-heading text-sm font-extrabold">
                    Portfolio is 100% buyer-ready
                  </p>
                  <p className="text-xs text-[#2B2B28]">
                    Share your link or open your live portfolio to inspect it as a client.
                  </p>
                </div>
              </div>
              <Link href={`/${auth.profile.username ?? ""}`} target="_blank">
                <Button variant="primary" size="sm">
                  View live
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          )}

          {/* Clean 2-Column Tactile Milestone Grid */}
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {checklist.map((item, idx) => {
              const isNext = nextStep?.id === item.id;
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className={
                      item.done
                        ? "group flex h-full items-start gap-3 rounded-[14px] border-2 border-ink/35 bg-surface-alt/70 p-3.5 transition-all hover:border-ink hover:bg-surface"
                        : isNext
                          ? "group flex h-full items-start gap-3 rounded-[14px] border-2 border-ink bg-white p-3.5 shadow-[3px_3px_0_var(--folio-accent)] transition-transform hover:-translate-y-0.5"
                          : "group flex h-full items-start gap-3 rounded-[14px] border-2 border-ink bg-white p-3.5 transition-transform hover:-translate-y-0.5"
                    }
                  >
                    <span
                      className={
                        item.done
                          ? "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-emerald-300 text-[#0A0A0A]"
                          : isNext
                            ? "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-accent font-mono text-xs font-extrabold text-accent-ink"
                            : "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-ink/60 bg-canvas font-mono text-xs font-extrabold text-ink"
                      }
                    >
                      {item.done ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        String(idx + 1).padStart(2, "0")
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={
                            item.done
                              ? "text-sm font-bold text-muted"
                              : "text-sm font-extrabold text-ink"
                          }
                        >
                          {item.label}
                        </p>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
                      </div>
                      <p className="mt-1 text-xs leading-snug text-muted">
                        {item.done ? "Completed · Click to review" : item.hint}
                      </p>
                    </div>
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
