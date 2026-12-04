import { SmileMotif } from "@/components/brand/SmileMotif";

export default function Loading() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4">
      <SmileMotif size={56} mood="loading" />
      <p className="font-heading text-sm font-bold text-muted">
        Warming up your Folio...
      </p>
    </div>
  );
}
