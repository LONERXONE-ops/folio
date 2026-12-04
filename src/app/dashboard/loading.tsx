import { SmileMotif } from "@/components/brand/SmileMotif";

export default function DashboardLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading dashboard">
      <div className="flex items-center gap-3">
        <SmileMotif size={36} mood="loading" />
        <p className="font-heading text-sm font-extrabold text-muted">
          Warming up your workspace...
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="folio-card-sm h-28 animate-pulse motion-reduce:animate-none bg-surface p-5"
          >
            <div className="h-3 w-24 rounded-full bg-ink/15" />
            <div className="mt-5 h-8 w-16 rounded-lg bg-ink/20" />
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="folio-card lg:col-span-7 h-72 animate-pulse motion-reduce:animate-none p-6 space-y-4">
          <div className="h-5 w-48 rounded-lg bg-ink/15" />
          <div className="h-3.5 w-full rounded-full bg-ink/10" />
          <div className="space-y-2.5 pt-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 w-full rounded-[14px] bg-ink/10" />
            ))}
          </div>
        </div>
        <div className="folio-card lg:col-span-5 h-72 animate-pulse motion-reduce:animate-none p-6 space-y-4">
          <div className="h-5 w-40 rounded-lg bg-ink/15" />
          <div className="h-28 w-full rounded-[16px] bg-ink/10" />
        </div>
      </div>
    </div>
  );
}
