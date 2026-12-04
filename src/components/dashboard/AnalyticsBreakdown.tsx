import Link from "next/link";
import { Card } from "@/components/ui/Card";
import type { AnalyticsSummary } from "@/types/folio";
import { FolderKanban, Globe, Link2 } from "lucide-react";

interface AnalyticsBreakdownProps {
  analytics: AnalyticsSummary;
  username: string;
}

export function AnalyticsBreakdown({
  analytics,
  username,
}: AnalyticsBreakdownProps) {
  const maxProj = Math.max(1, ...analytics.topProjects.map((p) => p.views));
  const maxRef = Math.max(1, ...analytics.topReferrers.map((r) => r.views));
  const maxCountry = Math.max(1, ...analytics.topCountries.map((c) => c.views));

  return (
    <section
      aria-label="Detailed portfolio analytics"
      className="grid gap-5 md:grid-cols-3"
    >
      {/* Top projects */}
      <Card compact>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-heading text-base font-extrabold text-ink">
            Top projects
          </h3>
          <FolderKanban className="h-4 w-4 text-ink" />
        </div>
        {analytics.topProjects.length === 0 ? (
          <p className="text-xs text-muted">
            Project views will appear here once buyers open your case studies.
          </p>
        ) : (
          <ul className="space-y-3">
            {analytics.topProjects.map((proj) => (
              <li key={proj.projectId}>
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <Link
                    href={`/${username}/${proj.slug}`}
                    target="_blank"
                    className="truncate text-ink hover:underline"
                  >
                    {proj.title}
                  </Link>
                  <span className="tabular-nums shrink-0 text-ink">
                    {proj.views}
                  </span>
                </div>
                <div className="mt-1 h-2 w-full rounded-full bg-canvas overflow-hidden">
                  <div
                    className="h-full rounded-full bg-accent border-r border-ink"
                    style={{ width: `${Math.round((proj.views / maxProj) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Top referrers */}
      <Card compact>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-heading text-base font-extrabold text-ink">
            Top referrers
          </h3>
          <Link2 className="h-4 w-4 text-ink" />
        </div>
        {analytics.topReferrers.length === 0 ? (
          <p className="text-xs text-muted">
            Share your link on WhatsApp, X, or LinkedIn to see where buyers come from.
          </p>
        ) : (
          <ul className="space-y-3">
            {analytics.topReferrers.map((ref) => (
              <li key={ref.referrer}>
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <span className="truncate text-ink">{ref.referrer}</span>
                  <span className="tabular-nums shrink-0 text-ink">
                    {ref.views}
                  </span>
                </div>
                <div className="mt-1 h-2 w-full rounded-full bg-canvas overflow-hidden">
                  <div
                    className="h-full rounded-full bg-ink"
                    style={{ width: `${Math.round((ref.views / maxRef) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Top countries */}
      <Card compact>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-heading text-base font-extrabold text-ink">
            Countries
          </h3>
          <Globe className="h-4 w-4 text-ink" />
        </div>
        {analytics.topCountries.length === 0 ? (
          <p className="text-xs text-muted">
            Country insights are derived from request headers with zero third-party
            trackers.
          </p>
        ) : (
          <ul className="space-y-3">
            {analytics.topCountries.map((c) => (
              <li key={c.country}>
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <span className="truncate text-ink">{c.country}</span>
                  <span className="tabular-nums shrink-0 text-ink">
                    {c.views}
                  </span>
                </div>
                <div className="mt-1 h-2 w-full rounded-full bg-canvas overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 border-r border-ink"
                    style={{
                      width: `${Math.round((c.views / maxCountry) * 100)}%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}
