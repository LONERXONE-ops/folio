import type { Metadata } from "next";
import Link from "next/link";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Folio handles freelancer accounts, cookie-free view analytics, and buyer contact messages.",
};

const SECTIONS = [
  {
    title: "1. What we collect",
    body: "When you create a Folio account, we store your name, email address, hashed password, and the portfolio content you choose to publish (bio, projects, media, skills, services, and optional CV). When a buyer sends an inquiry through your contact form, we store their name, email, and message so you can read and reply to it.",
  },
  {
    title: "2. Cookie-free portfolio analytics",
    body: "Folio counts portfolio views without advertising trackers or third-party visitor cookies. Visitor hashes are salted daily and discarded after aggregation, and freelancers can turn off their public views strip at any time in Settings.",
  },
  {
    title: "3. Third-party infrastructure",
    body: "We rely on trusted infrastructure providers strictly to run Folio: Neon Postgres for database storage, Cloudinary for uploaded images and PDFs, Resend for transactional emails (contact notifications, verification, and password resets), and Vercel for hosting.",
  },
  {
    title: "4. AI & llms.txt transparency",
    body: "Public portfolios optionally publish a plain-text summary at /[username]/llms.txt so buyer AI assistants can read your public work accurately. You can disable this anytime in Settings. Personal MCP tokens are stored as SHA-256 hashes and scoped exclusively to your own profile.",
  },
  {
    title: "5. Your controls & permanent deletion",
    body: "You can update your email, password, visibility toggles, or delete your entire account at any time in Dashboard → Settings. Deleting your account removes your database records and uploaded Cloudinary media assets permanently.",
  },
];

export default function PrivacyPage() {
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
              Privacy · Last updated December 2026
            </p>
            <h1 className="mt-2 font-heading text-3xl sm:text-4xl font-extrabold text-ink">
              Privacy Policy
            </h1>
            <p className="mt-2 text-sm text-muted leading-relaxed">
              We never sell your data, run ad networks, or track buyers across sites.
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
            <Link href="/terms" className="text-ink hover:underline">
              Terms of Service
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
