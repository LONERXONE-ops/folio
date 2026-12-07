import { SmileMotif } from "@/components/brand/SmileMotif";

interface DashboardSkeletonProps {
  label?: string;
  variant?: "overview" | "cards" | "editor" | "split" | "list";
}

export function DashboardSkeleton({
  label = "Loading workspace...",
  variant = "overview",
}: DashboardSkeletonProps) {
  return (
    <div
      className="space-y-6"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="flex items-center gap-3">
        <SmileMotif size={34} mood="loading" />
        <p className="font-heading text-sm font-extrabold text-muted">
          {label}
        </p>
      </div>

      {variant === "overview" && (
        <>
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
        </>
      )}

      {variant === "cards" && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="folio-card-sm h-56 animate-pulse motion-reduce:animate-none bg-surface p-5 space-y-3"
            >
              <div className="h-28 w-full rounded-[14px] bg-ink/10" />
              <div className="h-4 w-3/4 rounded-lg bg-ink/15" />
              <div className="h-3 w-1/2 rounded-full bg-ink/10" />
            </div>
          ))}
        </div>
      )}

      {variant === "split" && (
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="folio-card xl:col-span-5 h-[520px] animate-pulse motion-reduce:animate-none p-6 space-y-4">
            <div className="flex gap-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-11 flex-1 rounded-xl bg-ink/12" />
              ))}
            </div>
            <div className="h-16 w-full rounded-[14px] bg-ink/10" />
            <div className="h-28 w-full rounded-[14px] bg-ink/10" />
            <div className="h-28 w-full rounded-[14px] bg-ink/10" />
          </div>
          <div className="folio-card xl:col-span-7 h-[520px] animate-pulse motion-reduce:animate-none p-6 space-y-4">
            <div className="h-10 w-64 rounded-xl bg-ink/12" />
            <div className="h-[420px] w-full rounded-[18px] bg-ink/10" />
          </div>
        </div>
      )}

      {variant === "editor" && (
        <div className="folio-card p-6 space-y-5 animate-pulse motion-reduce:animate-none">
          <div className="flex flex-wrap gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-11 w-28 rounded-xl bg-ink/12" />
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 w-full rounded-[14px] bg-ink/10" />
            ))}
          </div>
          <div className="h-32 w-full rounded-[14px] bg-ink/10" />
        </div>
      )}

      {variant === "list" && (
        <div className="folio-card p-6 space-y-3 animate-pulse motion-reduce:animate-none">
          <div className="h-6 w-52 rounded-lg bg-ink/15" />
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 w-full rounded-[14px] bg-ink/10" />
          ))}
        </div>
      )}
    </div>
  );
}
