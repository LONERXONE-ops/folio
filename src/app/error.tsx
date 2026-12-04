"use client";

import Link from "next/link";
import { SmileMotif } from "@/components/brand/SmileMotif";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ArrowLeft, RotateCcw } from "lucide-react";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas px-4 py-12">
      <Card className="w-full max-w-md text-center">
        <div className="mx-auto mb-5 flex justify-center">
          <SmileMotif size={84} mood="curious" />
        </div>
        <p className="font-mono text-xs font-extrabold uppercase tracking-widest text-muted">
          Something tripped
        </p>
        <h1 className="mt-2 font-heading text-3xl font-extrabold text-ink">
          Well, that wasn&apos;t supposed to happen.
        </h1>
        <p className="mt-2 text-sm text-muted leading-relaxed">
          Give it another quick try — your portfolio data is safe and sound.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button type="button" variant="accent" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Try again
          </Button>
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
