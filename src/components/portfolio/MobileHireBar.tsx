"use client";

import { CheckCircle2, Clock, Download, Mail } from "lucide-react";
import type { AvailabilityStatus } from "@/types/folio";

interface MobileHireBarProps {
  displayName: string;
  availability: AvailabilityStatus;
  contactHref?: string;
  cvUrl?: string | null;
  accent: string;
  accentInk: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  border: string;
}

/**
 * Sticky thumb-reachable mobile CTA bar (< md) with safe-area padding.
 */
export function MobileHireBar({
  displayName,
  availability,
  contactHref = "#contact",
  cvUrl,
  accent,
  accentInk,
  surface,
  surfaceAlt,
  ink,
  border,
}: MobileHireBarProps) {
  return (
    <div
      role="region"
      aria-label={`Quick hire actions for ${displayName}`}
      className="fixed bottom-0 left-0 right-0 z-30 border-t-2 px-3.5 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
      style={{
        backgroundColor: surface,
        borderColor: border,
        color: ink,
      }}
    >
      <div className="mx-auto flex max-w-md items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-extrabold leading-tight">
            {displayName}
          </p>
          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold opacity-80">
            {availability === "open" ? (
              <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
            ) : (
              <Clock className="h-3 w-3 text-amber-600 shrink-0" />
            )}
            <span>
              {availability === "open" ? "Open to work" : "Currently booked"}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 pb-0.5 pr-0.5">
          {cvUrl && (
            <a
              href={cvUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Download CV"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border-2 px-3 text-xs font-extrabold whitespace-nowrap"
              style={{
                backgroundColor: surfaceAlt,
                color: ink,
                borderColor: border,
              }}
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              CV
            </a>
          )}
          <a
            href={contactHref}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border-2 px-3.5 text-xs font-extrabold whitespace-nowrap transition-transform active:translate-y-0.5"
            style={{
              backgroundColor: accent,
              color: accentInk,
              borderColor: border,
              boxShadow: `2px 2px 0 ${border}`,
            }}
          >
            <Mail className="h-3.5 w-3.5 shrink-0" />
            Hire me
          </a>
        </div>
      </div>
    </div>
  );
}
