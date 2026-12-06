import Link from "next/link";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { SmileMotif } from "@/components/brand/SmileMotif";
import { CheckCircle2, Mail, Sparkles } from "lucide-react";

interface AuthLayoutProps {
  children: React.ReactNode;
}

/**
 * Two-column Studio Block Auth Layout:
 * - Desktop (lg+): Left inverted brand panel (logo smile, value prop, sample portfolio card) + Right form
 * - Mobile (<lg): Compact Studio Block brand strip on top + form card
 */
export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-canvas text-ink folio-dot-grid flex flex-col justify-between px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      {/* Mobile compact brand strip */}
      <div className="mx-auto w-full max-w-md lg:hidden mb-5">
        <div className="folio-card-sm flex items-center justify-between gap-3 px-4 py-3">
          <Link href="/" aria-label="Folio home" className="inline-flex items-center">
            <FolioLogo size={34} />
          </Link>
          <span className="text-xs font-extrabold text-muted whitespace-nowrap">
            One link · Email-first · AI MCP
          </span>
        </div>
      </div>

      {/* Main two-column auth stage */}
      <main className="mx-auto w-full max-w-5xl flex-1 flex items-center justify-center">
        <div className="w-full grid gap-6 lg:grid-cols-12 items-stretch">
          {/* Desktop Left Brand Panel */}
          <aside className="hidden lg:flex lg:col-span-5 folio-anchor p-8 flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <Link href="/" aria-label="Folio home" className="inline-flex items-center gap-2.5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-surface/30 bg-surface">
                    <FolioLogo size={26} showWordmark={false} />
                  </span>
                  <span className="font-heading text-2xl font-extrabold text-surface">
                    folio
                  </span>
                </Link>
                <SmileMotif size={36} />
              </div>

              <div className="space-y-2.5">
                <p className="inline-flex items-center gap-1.5 rounded-full border border-surface/25 bg-white/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-surface">
                  <Sparkles className="h-3.5 w-3.5 text-accent" />
                  Studio Block Portfolios
                </p>
                <h2 className="font-heading text-3xl font-extrabold leading-[1.12] text-surface">
                  Show your best freelance work with one sharp link.
                </h2>
                <p className="text-sm text-surface/80 leading-relaxed">
                  Direct email inquiries, crisp case studies, and an MCP server your AI
                  assistant can update for you.
                </p>
              </div>
            </div>

            {/* Sample Studio Block Portfolio Mini Card */}
            <div className="rounded-[20px] border-2 border-surface/25 bg-surface p-5 text-ink shadow-[4px_4px_0_#FF5A36] space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-accent font-heading text-sm font-extrabold text-accent-ink">
                    M
                  </span>
                  <div className="min-w-0">
                    <p className="font-heading text-sm font-extrabold truncate text-ink">
                      Maya Lin
                    </p>
                    <p className="text-[11px] font-semibold text-muted truncate">
                      Product &amp; Brand Designer
                    </p>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-ink bg-emerald-300 px-2.5 py-0.5 text-[10px] font-extrabold text-ink whitespace-nowrap">
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  Open
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl border border-ink/20 bg-surface-alt px-3 py-2">
                  <p className="font-mono text-[10px] font-bold uppercase text-muted">
                    Featured
                  </p>
                  <p className="mt-0.5 font-extrabold truncate text-ink">
                    Kora Checkout
                  </p>
                </div>
                <div className="rounded-xl border border-ink/20 bg-surface-alt px-3 py-2">
                  <p className="font-mono text-[10px] font-bold uppercase text-muted">
                    Outcome
                  </p>
                  <p className="mt-0.5 font-extrabold truncate text-ink">
                    +34% mobile lift
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-ink/15 pt-2.5 text-[11px] font-bold text-muted">
                <span className="font-mono">folio / maya-lin</span>
                <span className="inline-flex items-center gap-1 text-ink">
                  <Mail className="h-3 w-3" />
                  Direct email
                </span>
              </div>
            </div>
          </aside>

          {/* Right Form Column */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center">
            <div className="w-full max-w-md">{children}</div>
          </div>
        </div>
      </main>

      <footer className="mx-auto mt-6 flex w-full max-w-5xl flex-wrap items-center justify-center lg:justify-end gap-4 text-xs font-bold text-muted">
        <Link href="/terms" className="inline-flex min-h-[44px] items-center px-1.5 hover:text-ink hover:underline">
          Terms
        </Link>
        <Link href="/privacy" className="inline-flex min-h-[44px] items-center px-1.5 hover:text-ink hover:underline">
          Privacy
        </Link>
        <Link href="/demo" className="inline-flex min-h-[44px] items-center px-1.5 hover:text-ink hover:underline">
          Live demo
        </Link>
      </footer>
    </div>
  );
}
