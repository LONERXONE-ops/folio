import { SmileMotif } from "@/components/brand/SmileMotif";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  mood?: "happy" | "curious";
}

export function EmptyState({
  title,
  description,
  action,
  mood = "happy",
}: EmptyStateProps) {
  return (
    <div className="folio-card-sm flex flex-col items-center justify-center px-6 py-12 text-center">
      <SmileMotif size={64} mood={mood} className="mb-4" />
      <h3 className="font-heading text-xl font-bold text-ink">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
