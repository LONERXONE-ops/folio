import Link from "next/link";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ArrowRight, Sparkles } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 border-b-2 border-ink bg-canvas/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/">
            <FolioLogo size={36} />
          </Link>
          <div className="flex items-center gap-2.5">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Log in
              </Button>
            </Link>
            <Link href="/signup">
              <Button variant="accent" size="sm">
                Start free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-14 sm:px-6">
        <Card className="max-w-3xl">
          <Badge tone="accent" className="mb-4">
            <Sparkles className="h-3.5 w-3.5" />
            Built for freelancers
          </Badge>
          <h1 className="font-heading text-4xl sm:text-6xl font-extrabold leading-[1.03] text-ink">
            One confident link to show your best freelance work.
          </h1>
          <p className="mt-4 max-w-xl text-base sm:text-lg text-muted">
            Free themes & customization, crisp WhatsApp and X previews, and a real MCP
            connection so your AI assistant can keep your portfolio updated.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/signup">
              <Button variant="accent" size="lg">
                Build your Folio free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="secondary" size="lg">
                Sign in
              </Button>
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}
