import { SmileMotif } from "@/components/brand/SmileMotif";

export default function PublicPortfolioLoading() {
  return (
    <div
      className="min-h-screen bg-canvas px-4 py-12 sm:px-6"
      role="status"
      aria-label="Loading portfolio"
    >
      <div className="mx-auto max-w-5xl space-y-10">
        <div className="flex items-center gap-3">
          <SmileMotif size={36} mood="loading" />
          <p className="font-heading text-sm font-extrabold text-muted">
            Opening portfolio...
          </p>
        </div>

        <div className="folio-card animate-pulse motion-reduce:animate-none p-8 space-y-5">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-[18px] bg-ink/15" />
            <div className="space-y-2">
              <div className="h-5 w-28 rounded-full bg-ink/15" />
              <div className="h-3.5 w-36 rounded-full bg-ink/10" />
            </div>
          </div>
          <div className="h-10 w-64 rounded-xl bg-ink/20" />
          <div className="h-5 w-full max-w-lg rounded-lg bg-ink/10" />
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="folio-card animate-pulse motion-reduce:animate-none overflow-hidden"
            >
              <div className="aspect-[16/10] w-full bg-ink/10" />
              <div className="p-6 space-y-3">
                <div className="h-5 w-44 rounded-lg bg-ink/15" />
                <div className="h-4 w-full rounded-lg bg-ink/10" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
