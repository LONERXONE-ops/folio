import Link from "next/link";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { SmileMotif } from "@/components/brand/SmileMotif";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ThemeShowcase } from "@/components/landing/ThemeShowcase";
import { McpDemo } from "@/components/landing/McpDemo";
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  Palette,
  Share2,
  Sparkles,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Persistent Top Nav */}
      <header className="sticky top-0 z-30 border-b-2 border-ink bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/" aria-label="Folio home">
            <FolioLogo size={38} />
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-bold text-ink">
            <a href="#themes" className="hover:underline underline-offset-4">
              Themes
            </a>
            <a href="#mcp" className="hover:underline underline-offset-4">
              MCP for AI
            </a>
            <Link href="/demo" className="hover:underline underline-offset-4">
              Live demo
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Log in
              </Button>
            </Link>
            <Link href="/signup">
              <Button variant="accent" size="sm">
                Claim link
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-16 space-y-20">
        {/* HERO — clear offer, ONE dominant primary CTA, polarity-inverted proof anchor (VIXEN Law 1 & 2) */}
        <section aria-label="Hero" className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-6">
            <Badge tone="default">
              <Sparkles className="h-3.5 w-3.5 text-ink" />
              Free customization · Built-in MCP
            </Badge>

            <h1 className="font-heading text-4xl sm:text-6xl font-extrabold leading-[1.02] tracking-tight text-ink">
              The best place to show your freelance work.
            </h1>

            <p className="max-w-xl text-base sm:text-lg leading-relaxed text-muted">
              Sign up, add your best projects, pick a theme that fits your craft, and
              share one fast link on WhatsApp or X. No social feed, no job-board noise —
              plus a real MCP server so Claude or Cursor can keep it fresh.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/signup">
                <Button variant="accent" size="lg">
                  Build your Folio free
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/demo">
                <Button variant="secondary" size="lg">
                  Explore live demo
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold text-muted">
              <span className="inline-flex items-center gap-1.5 text-ink">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                Live in under 5 minutes
              </span>
              <span className="inline-flex items-center gap-1.5 text-ink">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                All 8 themes &amp; fonts free
              </span>
              <span className="inline-flex items-center gap-1.5 text-ink">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                Cookie-free analytics
              </span>
            </div>
          </div>

          {/* Polarity-inverted focal proof card showing WhatsApp/X share card preview */}
          <div className="lg:col-span-5">
            <div className="folio-anchor p-6 space-y-5">
              <div className="flex items-center justify-between text-xs font-bold text-surface/80">
                <span>How your link looks on WhatsApp &amp; X</span>
                <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-extrabold text-accent-ink">
                  Auto OG card
                </span>
              </div>

              <div className="rounded-[18px] border-2 border-surface/25 bg-surface p-5 text-ink">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-ink bg-emerald-300 px-2.5 py-0.5 text-[11px] font-extrabold text-ink">
                    Open to work
                  </span>
                  <FolioLogo size={24} showWordmark={false} />
                </div>
                <p className="mt-3 font-heading text-2xl font-extrabold leading-tight text-ink">
                  Maya Lin
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Product &amp; Brand Designer · Kora Mobile Checkout (+34% conversion)
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-ink/15 pt-2.5 font-mono text-[11px] font-bold text-muted">
                  <span>folio.site/maya-lin</span>
                  <span>3 projects</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-surface/20 bg-white/5 p-3">
                  <p className="font-heading text-xl font-extrabold tabular-nums text-surface">
                    8
                  </p>
                  <p className="text-[11px] font-semibold text-surface/80">Free themes</p>
                </div>
                <div className="rounded-xl border border-surface/20 bg-white/5 p-3">
                  <p className="font-heading text-xl font-extrabold tabular-nums text-surface">
                    19
                  </p>
                  <p className="text-[11px] font-semibold text-surface/80">MCP tools</p>
                </div>
                <div className="rounded-xl border border-surface/20 bg-white/5 p-3">
                  <p className="font-heading text-xl font-extrabold tabular-nums text-surface">
                    $0
                  </p>
                  <p className="text-[11px] font-semibold text-surface/80">To customize</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* INTERACTIVE THEME SHOWCASE */}
        <section id="themes" aria-labelledby="themes-heading" className="space-y-6">
          <div className="max-w-2xl">
            <h2
              id="themes-heading"
              className="font-heading text-3xl sm:text-4xl font-extrabold text-ink"
            >
              Free customization, never locked behind a paywall.
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted">
              Switch starter themes tuned for designers, developers, writers,
              photographers, and video editors. Reorder sections, pick any accent color,
              and preview mobile 375px live.
            </p>
          </div>
          <ThemeShowcase />
        </section>

        {/* 2x2 DISCIPLINED FEATURE BENTO (VIXEN 112) */}
        <section aria-labelledby="features-heading" className="space-y-6">
          <h2
            id="features-heading"
            className="font-heading text-3xl sm:text-4xl font-extrabold text-ink"
          >
            Everything a freelancer needs. Nothing they don&apos;t.
          </h2>
          <div className="grid gap-5 md:grid-cols-2">
            {[
              {
                icon: Palette,
                title: "Section-based layout builder",
                body: "Drag to reorder Hero, About, Featured Project, Work Grid (masonry, grid, or list), Skills, Experience, Services, Testimonials, and Contact.",
              },
              {
                icon: Share2,
                title: "Built for WhatsApp, X & mobile buyers",
                body: "Every portfolio and project automatically generates a crisp 1200×630 Open Graph card, scannable QR code, and optional WhatsApp chat button.",
              },
              {
                icon: BarChart3,
                title: "Direct buyer inbox & cookie-free stats",
                body: "Buyers message you without creating an account. Track views, unique visitors, top projects, referrers, and countries with zero third-party trackers.",
              },
              {
                icon: Bot,
                title: "Owner MCP + public llms.txt ready",
                body: "Generate a hashed API token to manage projects from Claude or Cursor, and expose /[username]/llms.txt so client AI agents cite your real work.",
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <Card key={feat.title} compact className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border-2 border-ink bg-accent text-accent-ink">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-heading text-lg font-extrabold text-ink">
                      {feat.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">
                      {feat.body}
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        {/* INTERACTIVE MCP DEMO */}
        <section id="mcp" aria-labelledby="mcp-heading" className="space-y-6">
          <div className="max-w-2xl">
            <h2
              id="mcp-heading"
              className="font-heading text-3xl sm:text-4xl font-extrabold text-ink"
            >
              An MCP server that actually edits your portfolio.
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted">
              Just shipped a project? Tell your AI assistant to publish it, upload its
              cover, update your bio, or read your buyer inbox. Every MCP action is
              scoped, rate-limited, and logged.
            </p>
          </div>
          <McpDemo />
        </section>

        {/* FINAL CTA */}
        <section aria-label="Get started">
          <Card className="flex flex-col items-center text-center py-12 px-6">
            <SmileMotif size={72} className="mb-4" />
            <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-ink max-w-xl">
              Your work deserves a sharper home.
            </h2>
            <p className="mt-2 max-w-md text-sm sm:text-base text-muted">
              Claim your username now and go from signup to a live, share-ready portfolio
              in under 5 minutes.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/signup">
                <Button variant="accent" size="lg">
                  Claim your Folio free
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/demo">
                <Button variant="secondary" size="lg">
                  See live demo
                </Button>
              </Link>
            </div>
          </Card>
        </section>
      </main>

      <footer className="mt-16 border-t-2 border-ink bg-surface py-8 px-4">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 text-xs font-bold text-muted">
          <div className="flex items-center gap-3">
            <FolioLogo size={26} />
            <span>Built by LONERXONE</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/demo" className="text-ink hover:underline">
              Demo
            </Link>
            <Link href="/login" className="text-ink hover:underline">
              Log in
            </Link>
            <Link href="/signup" className="text-ink hover:underline">
              Sign up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
