import Link from "next/link";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { SmileMotif } from "@/components/brand/SmileMotif";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
import { ScaledPreviewFrame } from "@/components/dashboard/ScaledPreviewFrame";
import { PortfolioShowcase } from "@/components/landing/PortfolioShowcase";
import { McpDemo } from "@/components/landing/McpDemo";
import { DEMO_PORTFOLIO } from "@/lib/demo-portfolio";
import { PLANS } from "@/lib/plans";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Bot,
  Box,
  CheckCircle2,
  ChevronDown,
  Code2,
  FileDown,
  FileText,
  Globe,
  ImageIcon,
  Mail,
  Play,
  QrCode,
  Send,
  Smartphone,
  Sparkles,
  Tv,
  Upload,
} from "lucide-react";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Add your best work",
    body: "Claim your username and drop in projects with covers, galleries, videos, PDFs, 3D models, code, or a downloadable CV.",
    icon: Upload,
  },
  {
    step: "02",
    title: "Share one confident link",
    body: "Send clients one Studio Block URL, QR code, or OG share card. Buyers browse smoothly on any phone and email you directly.",
    icon: Send,
  },
  {
    step: "03",
    title: "Let your AI keep it fresh",
    body: "Connect Claude or Cursor with a scoped MCP token to publish new projects, tweak style controls, or update availability in one prompt.",
    icon: Bot,
  },
];

const MEDIA_FORMATS = [
  { label: "Images & Before/After", icon: ImageIcon, note: "Responsive + drag slider" },
  { label: "Video Clips", icon: Play, note: "Poster-first + transcripts" },
  { label: "Audio Notes", icon: AudioLines, note: "Waveform player" },
  { label: "PDF Decks", icon: FileText, note: "Inline viewer + download" },
  { label: "3D Models", icon: Box, note: "GLB / glTF orbit viewer" },
  { label: "Lottie Motion", icon: Sparkles, note: "Reduced-motion aware" },
  { label: "Rich Embeds", icon: Tv, note: "YouTube, Figma, Loom" },
  { label: "Syntax Code", icon: Code2, note: "Shiki highlighted blocks" },
  { label: "Link Previews", icon: Globe, note: "Auto OG metadata cards" },
  { label: "Downloadable Files", icon: FileDown, note: "Decks, ZIPs, CVs" },
];

const BUYER_BENEFITS = [
  {
    icon: Smartphone,
    title: "Built for phones first",
    body: "Most clients open your link from an email or DM on their phone. Every card, gallery, and CTA is 44px thumb-ready with zero clutter.",
  },
  {
    icon: Mail,
    title: "Zero login walls to hire you",
    body: "Buyers message you straight through your email-first contact form or mailto link — plus optional booking calendar links you configure in Settings.",
  },
  {
    icon: QrCode,
    title: "Instant share cards & QR codes",
    body: "Every portfolio and case study generates crisp Open Graph cards for X and email, plus a built-in QR code dialog ready for events and decks.",
  },
  {
    icon: Bot,
    title: "AI-readable via public llms.txt",
    body: "Each published portfolio serves a clean /[username]/llms.txt summary so client AI assistants accurately cite your real work and rates.",
  },
];

const FAQS = [
  {
    q: "Is Folio free to start?",
    a: "Yes. You can claim your link, publish projects with all 10 media viewers, customize Studio Block style controls, receive buyer emails, and connect your personal MCP token for free.",
  },
  {
    q: "Why one Studio Block system instead of 50 themes?",
    a: "Template marketplaces waste hours and often break contrast or mobile spacing. Folio gives you one unmistakable Studio Block foundation with structured style controls (Light/Dark, WCAG-checked accents, 5 font pairings, shape, density, and hero layouts) so your page always looks cohesive.",
  },
  {
    q: "How do buyers contact me?",
    a: "Email-first by default: visitors submit the built-in contact form or tap your public email address without creating an account. You can also add a booking calendar, LinkedIn, or X handle in Settings.",
  },
  {
    q: "What can my AI assistant edit through MCP?",
    a: "Using a hashed personal API token from your dashboard, Claude or Cursor can create or publish projects, attach media, update your bio or availability, change style controls (get_design / set_design), and read analytics — all scoped strictly to your account and logged in Activity.",
  },
  {
    q: "Are portfolio view counts public?",
    a: "Off by default. You can opt in anytime from Design or Settings to display a subtle visit count in your portfolio footer.",
  },
];

const HERO_DEMO_BUNDLE = {
  ...DEMO_PORTFOLIO,
  sections: DEMO_PORTFOLIO.sections.filter(
    (s) => s.type === "hero" || s.type === "featured_project"
  ),
  profile: {
    ...DEMO_PORTFOLIO.profile,
    design: {
      appearance: "light",
      heroVariant: "full-bleed",
      coverMode: "gradient",
      coverGradient: "emerald-silk",
      showViews: false,
    },
  },
};

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <a href="#main-content" className="folio-skip-link">
        Skip to content
      </a>

      {/* Persistent Top Nav */}
      <header className="sticky top-0 z-30 border-b-2 border-ink bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-3 px-3.5 py-2 sm:px-6 lg:px-10">
          <Link
            href="/"
            aria-label="Folio home"
            className="inline-flex min-h-[44px] items-center shrink-0"
          >
            <FolioLogo size={34} />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-5 text-sm font-bold text-ink"
          >
            <a
              href="#how-it-works"
              className="inline-flex min-h-[44px] items-center px-1.5 whitespace-nowrap hover:underline underline-offset-4"
            >
              How it works
            </a>
            <a
              href="#formats"
              className="inline-flex min-h-[44px] items-center px-1.5 whitespace-nowrap hover:underline underline-offset-4"
            >
              Formats
            </a>
            <a
              href="#customize"
              className="inline-flex min-h-[44px] items-center px-1.5 whitespace-nowrap hover:underline underline-offset-4"
            >
              Style controls
            </a>
            <a
              href="#mcp"
              className="inline-flex min-h-[44px] items-center px-1.5 whitespace-nowrap hover:underline underline-offset-4"
            >
              MCP for AI
            </a>
            <a
              href="#faq"
              className="inline-flex min-h-[44px] items-center px-1.5 whitespace-nowrap hover:underline underline-offset-4"
            >
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link href="/login" className="inline-flex">
              <Button variant="ghost" size="sm" className="px-2.5 sm:px-3.5">
                Log in
              </Button>
            </Link>
            <Link href="/signup" className="inline-flex">
              <Button variant="accent" size="sm" className="px-3 sm:px-4">
                <span className="sm:hidden">Start free</span>
                <span className="hidden sm:inline">Create your Folio</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-3.5 py-6 sm:px-6 lg:px-10 sm:py-14 space-y-14 sm:space-y-24"
      >
        {/* HERO — clear promise + Create your Folio / See a live demo + Live HeroCard Demo */}
        <section
          aria-label="Hero"
          className="folio-dot-grid folio-fade-up rounded-[22px] sm:rounded-[28px] border-2 border-ink bg-surface/65 p-4 sm:p-8 lg:p-10 grid gap-6 sm:gap-8 lg:grid-cols-12 lg:items-center shadow-[5px_5px_0_#0A0A0A] sm:shadow-[6px_6px_0_#0A0A0A]"
        >
          <div className="lg:col-span-6 space-y-5 sm:space-y-6 min-w-0">
            <Badge tone="default" className="whitespace-normal max-w-full">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-ink" />
              Hosted portfolio · One share link · AI MCP server
            </Badge>

            <h1 className="font-heading text-[clamp(1.75rem,1.25rem+2.5vw,3.45rem)] font-extrabold leading-[1.16] text-ink">
              Your freelance work. One sharp link. Managed with your AI.
            </h1>

            <p className="max-w-[54ch] text-[15px] sm:text-lg leading-[1.62] text-muted">
              Folio is the Studio Block portfolio built to show real work — from
              case studies and video clips to 3D models and PDFs — with email-first
              buyer contact and a personal MCP server for Claude and Cursor.
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <Link href="/signup" className="w-full sm:w-auto">
                <Button variant="accent" size="lg" className="w-full sm:w-auto">
                  Create your Folio
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Button>
              </Link>
              <Link href="/demo" className="w-full sm:w-auto">
                <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                  See a live demo
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold text-ink">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                Free to start
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                Email-first buyer contact
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                21-tool MCP included
              </span>
            </div>
          </div>

          {/* Live Folio Site Preview — exact PortfolioView format scaled cleanly */}
          <div className="lg:col-span-6 min-w-0">
            <div className="folio-card overflow-hidden isolate">
              <div className="flex items-center justify-between gap-2 border-b-2 border-ink bg-surface-alt px-3.5 py-2 text-xs font-semibold">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex gap-1.5 shrink-0" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full border border-ink bg-accent" />
                    <span className="h-2.5 w-2.5 rounded-full border border-ink bg-surface" />
                    <span className="h-2.5 w-2.5 rounded-full border border-ink bg-ink" />
                  </span>
                  <span className="truncate font-mono text-ink">folio / maya-lin</span>
                </div>
                <Link
                  href="/demo?hero=full-bleed"
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-ink bg-surface px-2.5 py-0.5 text-[11px] font-extrabold text-ink hover:bg-canvas"
                >
                  Open demo
                  <ArrowUpRight className="h-3 w-3 shrink-0" />
                </Link>
              </div>
              <ScaledPreviewFrame
                interactiveScroll={false}
                maxHeightClass="h-[250px] sm:h-[360px] lg:h-[420px]"
                overlayHref="/demo?hero=full-bleed"
                overlayLabel="Explore full demo"
              >
                <PortfolioView bundle={HERO_DEMO_BUNDLE} previewMode demoMode />
              </ScaledPreviewFrame>
            </div>
          </div>
        </section>

        {/* 01 · HOW IT WORKS */}
        <section
          id="how-it-works"
          aria-labelledby="how-heading"
          className="scroll-mt-24 space-y-6"
        >
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-extrabold uppercase tracking-widest text-muted">
              01 · How it works
            </p>
            <h2
              id="how-heading"
              className="mt-2.5 font-heading text-[clamp(1.4rem,1.1rem+1.4vw,2.25rem)] font-extrabold leading-[1.2] text-ink"
            >
              From blank page to booked work in three steps.
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <Card
                  key={item.step}
                  className="folio-card-hover flex flex-col justify-between gap-4"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] border-2 border-ink bg-accent text-accent-ink shadow-[3px_3px_0_#0A0A0A]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-sm font-extrabold text-muted tabular-nums">
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="font-heading text-xl font-extrabold text-ink">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted">{item.body}</p>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        {/* 02 · WHAT YOU CAN SHOW (10 Media Formats Strip) */}
        <section
          id="formats"
          aria-labelledby="formats-heading"
          className="scroll-mt-24 space-y-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-extrabold uppercase tracking-widest text-muted">
                02 · What you can show
              </p>
              <h2
                id="formats-heading"
                className="mt-1.5 font-heading text-3xl sm:text-4xl font-extrabold text-ink"
              >
                Ten native media viewers. Zero broken embeds.
              </h2>
              <p className="mt-2 text-sm sm:text-base text-muted">
                Whether you design apps, cut video reels, write technical docs, or
                build 3D scenes, every format opens inside one crisp Studio Block
                lightbox.
              </p>
            </div>
            <Link
              href="/demo/kora-pay-checkout"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-extrabold text-ink underline decoration-2 underline-offset-4 hover:opacity-75 whitespace-nowrap"
            >
              Inspect all 10 viewers in demo
              <ArrowUpRight className="h-4 w-4 shrink-0" />
            </Link>
          </div>

          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
            {MEDIA_FORMATS.map((fmt) => {
              const Icon = fmt.icon;
              return (
                <div
                  key={fmt.label}
                  className="folio-card-sm folio-card-hover p-4 flex flex-col justify-between gap-2.5"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-surface-alt text-ink">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-heading text-sm font-extrabold text-ink leading-snug">
                      {fmt.label}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">{fmt.note}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 03 · CUSTOMIZATION STORY (Interactive Style Controls — NOT a theme grid) */}
        <section
          id="customize"
          aria-labelledby="customize-heading"
          className="scroll-mt-24 space-y-6"
        >
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-extrabold uppercase tracking-widest text-muted">
              03 · Style controls
            </p>
            <h2
              id="customize-heading"
              className="mt-1.5 font-heading text-3xl sm:text-4xl font-extrabold text-ink"
            >
              Make Studio Block yours — without breaking readability.
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted">
              Switch Light or Dark, pick from 12 WCAG-checked accents or your own hex,
              choose your hero layout, corners, outlines, and font pairing. Try it live
              below.
            </p>
          </div>
          <PortfolioShowcase />
        </section>

        {/* 04 · MCP FOR AI ASSISTANTS */}
        <section
          id="mcp"
          aria-labelledby="mcp-heading"
          className="scroll-mt-24 space-y-6"
        >
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-extrabold uppercase tracking-widest text-muted">
              04 · Built-in MCP server
            </p>
            <h2
              id="mcp-heading"
              className="mt-1.5 font-heading text-3xl sm:text-4xl font-extrabold text-ink"
            >
              Update your portfolio straight from Claude or Cursor.
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted">
              Just shipped a project? Tell your AI assistant to publish it, tweak your
              style controls, or check weekly views. Every call uses a hashed personal
              token scoped strictly to your account.
            </p>
          </div>
          <McpDemo />
        </section>

        {/* 05 · BUYER-SIDE BENEFITS */}
        <section
          id="buyers"
          aria-labelledby="buyers-heading"
          className="scroll-mt-24 space-y-6"
        >
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-extrabold uppercase tracking-widest text-muted">
              05 · Built for buyers
            </p>
            <h2
              id="buyers-heading"
              className="mt-1.5 font-heading text-3xl sm:text-4xl font-extrabold text-ink"
            >
              Designed so clients can say yes in 60 seconds.
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {BUYER_BENEFITS.map((feat) => {
              const Icon = feat.icon;
              return (
                <Card
                  key={feat.title}
                  compact
                  className="folio-card-hover flex items-start gap-4"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border-2 border-ink bg-accent text-accent-ink shadow-[3px_3px_0_#0A0A0A]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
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

        {/* 06 · PRICING (Free $0 + Pro $10/mo) */}
        <section
          id="pricing"
          aria-labelledby="pricing-heading"
          className="scroll-mt-24 space-y-6"
        >
          <div className="folio-anchor p-4 sm:p-8 lg:p-10 space-y-6 sm:space-y-8">
            <div className="max-w-2xl space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-surface/30 bg-white/10 px-3 py-1 font-mono text-xs font-extrabold uppercase tracking-wider text-surface">
                06 · Pricing
              </span>
              <h2
                id="pricing-heading"
                className="font-heading text-2xl sm:text-4xl font-extrabold text-surface leading-tight"
              >
                Free to start. Pro when you want your own domain.
              </h2>
              <p className="text-sm sm:text-base text-surface/85 leading-relaxed">
                Zero paywalled basics: every Studio Block control, all 10 media viewers,
                email-first buyer contact, and your personal MCP server are free forever.
              </p>
            </div>

            <div className="grid gap-5 sm:gap-6 lg:grid-cols-2 items-stretch">
              {/* Free Plan */}
              <div className="flex flex-col justify-between rounded-[20px] sm:rounded-[22px] border-2 border-surface/30 bg-surface p-4 sm:p-7 text-ink shadow-[4px_4px_0_#0A0A0A] sm:shadow-[5px_5px_0_#0A0A0A] space-y-5">
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-heading text-2xl font-extrabold text-ink whitespace-nowrap">
                        {PLANS.free.name}
                      </span>
                      <span className="font-heading text-3xl sm:text-4xl font-extrabold tabular-nums text-ink shrink-0 whitespace-nowrap">
                        ${PLANS.free.priceMonthlyUsd}
                        <span className="text-xs font-bold text-muted">/mo</span>
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-muted leading-relaxed">
                      {PLANS.free.tagline}
                    </p>
                  </div>
                  <ul className="space-y-2.5 text-xs sm:text-sm font-semibold text-ink">
                    {PLANS.free.highlights.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link href="/signup" className="block pt-2">
                  <Button variant="secondary" size="lg" className="w-full">
                    Start free
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </Button>
                </Link>
              </div>

              {/* Pro Plan */}
              <div className="flex flex-col justify-between rounded-[20px] sm:rounded-[22px] border-2 border-accent bg-surface p-4 sm:p-7 text-ink shadow-[5px_5px_0_#FF5A36] sm:shadow-[6px_6px_0_#FF5A36] space-y-5">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-heading text-2xl font-extrabold text-ink whitespace-nowrap">
                        {PLANS.pro.name}
                      </span>
                      <span className="font-heading text-3xl sm:text-4xl font-extrabold tabular-nums text-ink shrink-0 whitespace-nowrap">
                        ${PLANS.pro.priceMonthlyUsd}
                        <span className="text-xs font-bold text-muted">/mo</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="accent">Best for studios</Badge>
                    </div>
                    <p className="text-xs sm:text-sm text-muted leading-relaxed">
                      {PLANS.pro.tagline}
                    </p>
                  </div>
                  <ul className="space-y-2.5 text-xs sm:text-sm font-semibold text-ink">
                    {PLANS.pro.highlights.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-accent" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link href="/signup?plan=pro" className="block pt-2">
                  <Button variant="accent" size="lg" className="w-full">
                    Get started with Pro
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 07 · FAQ */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="scroll-mt-24 space-y-6"
        >
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-extrabold uppercase tracking-widest text-muted">
              07 · Questions
            </p>
            <h2
              id="faq-heading"
              className="mt-1.5 font-heading text-2xl sm:text-4xl font-extrabold text-ink"
            >
              Frequently asked questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item) => (
              <details
                key={item.q}
                className="group folio-card-sm overflow-hidden"
              >
                <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4 font-heading text-sm sm:text-base font-extrabold text-ink [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" />
                </summary>
                <div className="border-t-2 border-ink/15 px-4 py-3.5 sm:px-5 sm:py-4 text-sm leading-relaxed text-muted">
                  {item.a}
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* FINAL CTA */}
        <section aria-label="Get started">
          <Card className="flex flex-col items-center text-center py-9 px-4 sm:py-12 sm:px-6">
            <SmileMotif size={68} className="mb-4" />
            <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-ink max-w-xl">
              Your work deserves a sharper home.
            </h2>
            <p className="mt-2 max-w-md text-sm sm:text-base text-muted">
              Claim your username and publish a phone-ready Studio Block portfolio in
              minutes.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row sm:flex-wrap justify-center gap-3 w-full sm:w-auto">
              <Link href="/signup" className="w-full sm:w-auto">
                <Button variant="accent" size="lg" className="w-full sm:w-auto">
                  Create your Folio
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Button>
              </Link>
              <Link href="/demo" className="w-full sm:w-auto">
                <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                  See a live demo
                </Button>
              </Link>
            </div>
          </Card>
        </section>
      </main>

      <footer className="mt-14 sm:mt-16 border-t-2 border-ink bg-surface py-8 px-4 sm:px-6 lg:px-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 text-xs font-bold text-muted">
          <div className="flex items-center gap-3">
            <FolioLogo size={26} />
            <span>© {new Date().getFullYear()} Folio</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <Link
              href="/demo"
              className="inline-flex min-h-[44px] items-center px-1.5 text-ink whitespace-nowrap hover:underline"
            >
              Demo
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-[44px] items-center px-1.5 text-ink whitespace-nowrap hover:underline"
            >
              Terms
            </Link>
            <Link
              href="/privacy"
              className="inline-flex min-h-[44px] items-center px-1.5 text-ink whitespace-nowrap hover:underline"
            >
              Privacy
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center px-1.5 text-ink whitespace-nowrap hover:underline"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="inline-flex min-h-[44px] items-center px-1.5 text-ink whitespace-nowrap hover:underline"
            >
              Sign up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
