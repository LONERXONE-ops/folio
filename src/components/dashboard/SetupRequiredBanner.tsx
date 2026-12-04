import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { SmileMotif } from "@/components/brand/SmileMotif";
import { ArrowLeft, ArrowRight } from "lucide-react";

export function SetupRequiredBanner() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <Card className="max-w-lg text-center">
        <div className="mx-auto mb-4 flex justify-center">
          <SmileMotif size={64} />
        </div>
        <h1 className="font-heading text-2xl font-extrabold text-ink">
          Dashboard is resting in preview mode
        </h1>
        <p className="mt-2 text-sm text-muted leading-relaxed">
          Your live workspace opens as soon as account storage is connected. In the
          meantime, explore a full live Studio Block portfolio.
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
              <ArrowLeft className="h-4 w-4" />
              Back home
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
