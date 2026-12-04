import Link from "next/link";
import { SmileMotif } from "@/components/brand/SmileMotif";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ArrowLeft, Sparkles } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas px-4 py-12">
      <Card className="w-full max-w-md text-center">
        <div className="mx-auto mb-5 flex justify-center">
          <SmileMotif size={84} mood="curious" />
        </div>
        <p className="font-mono text-xs font-extrabold uppercase tracking-widest text-muted">
          Error 404
        </p>
        <h1 className="mt-2 font-heading text-3xl font-extrabold text-ink">
          This Folio page isn&apos;t here yet.
        </h1>
        <p className="mt-2 text-sm text-muted">
          Double-check the username or project link — or claim it for your own portfolio
          if it&apos;s still free.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/signup">
            <Button variant="accent">
              <Sparkles className="h-4 w-4" />
              Claim a username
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
