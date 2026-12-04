import * as React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: "default" | "accent" | "success" | "muted" | "inverted";
}

export function Badge({ className, tone = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-ink px-3 py-0.5 text-xs font-bold",
        tone === "default" && "bg-surface text-ink",
        tone === "accent" && "bg-accent text-accent-ink",
        tone === "success" && "bg-emerald-300 text-ink",
        tone === "muted" && "bg-surface-alt text-muted border-ink/50",
        tone === "inverted" && "bg-ink text-surface",
        className
      )}
      {...props}
    />
  );
}
