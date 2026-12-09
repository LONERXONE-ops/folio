import type { Metadata } from "next";
import Link from "next/link";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Plain-language terms for using Folio to host and share your freelance portfolio.",
};

const SECTIONS = [
  {
    title: "1. What Folio is",
    body: "Folio is a hosted portfolio platform for independent freelancers and studios. You can publish projects, share one link with prospective buyers, receive inquiries by email, and manage your portfolio through the dashboard or your personal MCP token.",
  },
  {
    title: "2. Your content stays yours",
    body: "You retain 100% ownership and copyright of every image, case study, PDF, CV, and text block you upload to Folio. You grant Folio only the limited technical license needed to host, optimize, and display your portfolio to visitors you share it with.",
  },
  {
    title: "3. Acceptable use",
    body: "Publish only work you have the right to show (use password-protected NDA projects when a client requires privacy). Do not use Folio for spam, phishing, malware distribution, impersonation, or unlawful content. We may suspend accounts that abuse contact forms or API rate limits.",
  },
  {
    title: "4. Account security & MCP tokens",
    body: "Keep your password and personal MCP API tokens private. Any action taken using an active token tied to your account is logged in your Activity feed, and you can revoke tokens at any time from your dashboard.",
  },
  {
    title: "5. Availability & deletion",
    body: "We work hard to keep your portfolio fast and online, though Folio is provided as-is without uninterrupted uptime guarantees. You may permanently delete your account, projects, messages, and uploaded media at any time from Settings.",
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-20 border-b-2 border-ink bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" aria-label="Folio home">
            <FolioLogo size={36} />
          </Link>
          <Link href="/">
            <Button variant="secondary" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Back home
            </Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <Card className="space-y-8 p-6 sm:p-10">
          <div className="border-b-2 border-ink/15 pb-6">
            <p className="font-mono text-xs font-extrabold uppercase tracking-widest text-muted">
              Legal · Last updated December 2026
            </p>
            <h1 className="mt-2 font-heading text-3xl sm:text-4xl font-extrabold text-ink">
              Terms of Service
            </h1>
            <p className="mt-2 text-sm text-muted leading-relaxed">
              Short, readable rules for hosting your freelance portfolio on Folio.
            </p>
          </div>

          <div className="space-y-6">
            {SECTIONS.map((sec) => (
              <section key={sec.title} className="space-y-2">
                <h2 className="font-heading text-lg font-extrabold text-ink">
                  {sec.title}
                </h2>
                <p className="text-sm leading-relaxed text-muted">{sec.body}</p>
              </section>
            ))}
          </div>
        </Card>
      </main>

      <footer className="border-t-2 border-ink bg-surface py-6 px-4">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 text-xs font-bold text-muted">
          <span>© {new Date().getFullYear()} Folio</span>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="text-ink hover:underline">
              Privacy Policy
            </Link>
            <Link href="/demo" className="text-ink hover:underline">
              Demo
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
