"use client";

import { useState } from "react";
import Link from "next/link";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
import { ScaledPreviewFrame } from "@/components/dashboard/ScaledPreviewFrame";
import { Button } from "@/components/ui/Button";
import type { PortfolioBundle } from "@/types/folio";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  ExternalLink,
  Eye,
  Monitor,
  Smartphone,
} from "lucide-react";

interface VisitorPreviewFrameProps {
  bundle: PortfolioBundle;
}

/**
 * Dashboard Visitor Preview Frame:
 * - Owns ONE clean border radius with overflow-hidden so no double corners or
 *   background bleed ever appear.
 * - Portfolio renders edge-to-edge inside the frame without nested rounded wrappers.
 */
export function VisitorPreviewFrame({ bundle }: VisitorPreviewFrameProps) {
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const username = bundle.profile.username ?? "";

  return (
    <div className="space-y-5">
      <div className="folio-card-sm flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-ink bg-accent px-3.5 py-1 text-xs font-extrabold whitespace-nowrap text-accent-ink">
            <Eye className="h-3.5 w-3.5 shrink-0" />
            Visitor preview
          </span>
          <span
            title={`Showing published projects exactly as buyers see /${username}`}
            className="hidden sm:inline text-xs font-semibold text-muted truncate"
          >
            Showing published projects exactly as buyers see /{username}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-[14px] border-2 border-ink bg-canvas p-1 gap-1">
            <button
              type="button"
              onClick={() => setViewport("desktop")}
              aria-pressed={viewport === "desktop"}
              className={cn(
                "inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-3 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors",
                viewport === "desktop"
                  ? "bg-ink text-surface"
                  : "text-ink hover:bg-surface"
              )}
            >
              <Monitor className="h-3.5 w-3.5 shrink-0" />
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setViewport("mobile")}
              aria-pressed={viewport === "mobile"}
              className={cn(
                "inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-3 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors",
                viewport === "mobile"
                  ? "bg-ink text-surface"
                  : "text-ink hover:bg-surface"
              )}
            >
              <Smartphone className="h-3.5 w-3.5 shrink-0" />
              375px
            </button>
          </div>

          <Link href="/dashboard">
            <Button variant="secondary" size="sm">
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              Dashboard
            </Button>
          </Link>
          <Link href={`/${username}`} target="_blank">
            <Button variant="accent" size="sm">
              Open live
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Proportionally scaled preview frame (1280px desktop or 375px phone bezel) */}
      <div className="folio-card overflow-hidden isolate">
        <ScaledPreviewFrame
          mode={viewport}
          maxHeightClass="max-h-[78vh]"
          deviceLabel={
            viewport === "mobile"
              ? `/${username} · Mobile 375px`
              : `/${username} · Desktop 1280px`
          }
        >
          <PortfolioView bundle={bundle} previewMode />
        </ScaledPreviewFrame>
      </div>
    </div>
  );
}
