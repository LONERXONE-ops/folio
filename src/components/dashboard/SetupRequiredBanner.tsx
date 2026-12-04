import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { SmileMotif } from "@/components/brand/SmileMotif";
import { ArrowRight, Database } from "lucide-react";

export function SetupRequiredBanner() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <Card className="max-w-lg text-center">
        <div className="mx-auto mb-4 flex justify-center">
          <SmileMotif size={64} />
        </div>
        <h1 className="font-heading text-2xl font-extrabold text-ink">
          Connect Neon Postgres to unlock your dashboard
        </h1>
        <p className="mt-2 text-sm text-muted">
          Copy <code className="font-mono font-semibold text-ink">.env.example</code> to{" "}
          <code className="font-mono font-semibold text-ink">.env.local</code>, add your
          Neon <code className="font-mono font-semibold text-ink">DATABASE_URL</code> and{" "}
          <code className="font-mono font-semibold text-ink">DATABASE_URL_UNPOOLED</code>,
          then run{" "}
          <code className="font-mono font-semibold text-ink">
            node --env-file=.env.local scripts/migrate.mjs
          </code>
          .
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/demo">
            <Button variant="accent">
              View live demo portfolio
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/">
            <Button variant="secondary">
              <Database className="h-4 w-4" />
              Back home
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
