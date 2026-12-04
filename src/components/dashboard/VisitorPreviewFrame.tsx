"use client";

import { useState } from "react";
import Link from "next/link";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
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

export function VisitorPreviewFrame({ bundle }: VisitorPreviewFrameProps) {
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const username = bundle.profile.username ?? "";

  return (
    <div className="space-y-4">
      <div className="folio-card-sm flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-accent px-3 py-1 text-xs font-extrabold text-accent-ink">
            <Eye className="h-3.5 w-3.5" />
            Visitor preview
          </span>
          <span className="hidden sm:inline text-xs font-semibold text-muted truncate">
            Showing published projects exactly as buyers see /{username}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-[12px] border-2 border-ink bg-canvas p-0.5">
            <button
              type="button"
              onClick={() => setViewport("desktop")}
              className={cn(
                "inline-flex items-center gap-1 rounded-[9px] px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors",
                viewport === "desktop"
                  ? "bg-ink text-surface"
                  : "text-ink hover:bg-surface"
              )}
            >
              <Monitor className="h-3.5 w-3.5" />
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setViewport("mobile")}
              className={cn(
                "inline-flex items-center gap-1 rounded-[9px] px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors",
                viewport === "mobile"
                  ? "bg-ink text-surface"
                  : "text-ink hover:bg-surface"
              )}
            >
              <Smartphone className="h-3.5 w-3.5" />
              375px
            </button>
          </div>

          <Link href="/dashboard">
            <Button variant="secondary" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              Dashboard
            </Button>
          </Link>
          <Link href={`/${username}`} target="_blank">
            <Button variant="accent" size="sm">
              Open live
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex justify-center rounded-[24px] border-2 border-ink bg-canvas/80 p-3 sm:p-4">
        <div
          className={cn(
            "w-full overflow-hidden rounded-[20px] border-2 border-ink shadow-[6px_6px_0_#0A0A0A] transition-all",
            viewport === "mobile" ? "max-w-[375px]" : "max-w-full"
          )}
        >
          <PortfolioView bundle={bundle} previewMode />
        </div>
      </div>
    </div>
  );
}
