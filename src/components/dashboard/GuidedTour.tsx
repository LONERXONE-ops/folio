"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { SmileMotif } from "@/components/brand/SmileMotif";
import {
  ArrowRight,
  Compass,
  FolderKanban,
  Palette,
  Plug,
  User,
  X,
} from "lucide-react";

const STORAGE_KEY = "folio_guided_tour_v1_done";

const STEPS = [
  {
    title: "1. Introduce yourself & attach a CV",
    body: "Fill in your bio, availability badge, and optional PDF CV in Profile. You can see a live preview right beside the form as you type.",
    href: "/dashboard/profile",
    cta: "Open Profile",
    icon: User,
  },
  {
    title: "2. Publish your best work",
    body: "Add projects with crisp covers, case study blocks, galleries, video embeds, or PDF decks. Duplicate existing projects anytime to move faster.",
    href: "/dashboard/projects",
    cta: "Open Projects",
    icon: FolderKanban,
  },
  {
    title: "3. Dial in your Studio Block layout",
    body: "Switch between Light and Dark mode, pick your accent color, reorder sections, and choose whether to display your public views counter.",
    href: "/dashboard/design",
    cta: "Open Design",
    icon: Palette,
  },
  {
    title: "4. Share one link & connect your AI",
    body: "Send buyers your clean Folio link or QR code. Want Claude or Cursor to publish updates for you? Generate a scoped MCP token in Integrations.",
    href: "/dashboard/integrations",
    cta: "Set up MCP",
    icon: Plug,
  },
];

interface GuidedTourProps {
  username: string;
  isNewUser: boolean;
}

export function GuidedTour({ username, isNewUser }: GuidedTourProps) {
  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
    try {
      const done = window.localStorage.getItem(STORAGE_KEY);
      if (!done && isNewUser) {
        setOpen(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, [isNewUser]);

  function closeTour() {
    setOpen(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore
    }
  }

  function startTour() {
    setStepIndex(0);
    setOpen(true);
  }

  if (!hydrated) return null;

  if (!open) {
    return (
      <div className="flex justify-end">
        <button
          type="button"
          onClick={startTour}
          className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-surface px-3.5 py-1.5 text-xs font-extrabold text-ink shadow-[2px_2px_0_#0A0A0A] transition-transform hover:-translate-y-0.5 cursor-pointer"
        >
          <Compass className="h-3.5 w-3.5" />
          Quick tour
        </button>
      </div>
    );
  }

  const current = STEPS[stepIndex] ?? STEPS[0]!;
  const Icon = current.icon;
  const isLast = stepIndex === STEPS.length - 1;

  return (
    <Card
      className="relative border-2 border-ink bg-surface folio-fade-up"
      aria-label="First-run guided tour"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="hidden sm:flex shrink-0">
            <SmileMotif size={52} />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-ink bg-accent px-2.5 py-0.5 text-[11px] font-extrabold text-accent-ink">
                <Icon className="h-3 w-3" />
                Step {stepIndex + 1} of {STEPS.length}
              </span>
              <span className="font-mono text-xs font-bold text-muted">
                /{username}
              </span>
            </div>
            <h2 className="font-heading text-lg sm:text-xl font-extrabold text-ink">
              {current.title}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-muted">
              {current.body}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={closeTour}
          aria-label="Dismiss tour"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-canvas text-ink hover:bg-surface-alt cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Step progress dots + actions */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink/10 pt-4">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {STEPS.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              onClick={() => setStepIndex(idx)}
              aria-label={`Go to step ${idx + 1}`}
              className={`h-2.5 rounded-full border border-ink transition-all cursor-pointer ${
                idx === stepIndex ? "w-7 bg-accent" : "w-2.5 bg-canvas"
              }`}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={closeTour}>
            Not now
          </Button>
          {stepIndex > 0 && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            >
              Back
            </Button>
          )}
          <Link href={current.href} onClick={closeTour}>
            <Button type="button" variant="secondary" size="sm">
              {current.cta}
            </Button>
          </Link>
          {isLast ? (
            <Button type="button" variant="accent" size="sm" onClick={closeTour}>
              Finish tour
            </Button>
          ) : (
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={() => setStepIndex((i) => Math.min(STEPS.length - 1, i + 1))}
            >
              Next
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
