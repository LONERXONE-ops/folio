import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "accent" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

/**
 * VIXEN-verified button hierarchy:
 * - accent: #0A0A0A ink on #FF5A36 coral (5.55:1 AA PASS, never white-on-orange)
 * - primary: #F5F5F2 ink on #0A0A0A block (18.2:1 AAA PASS)
 * - secondary: #0A0A0A ink on #F5F5F2 surface (18.2:1 AAA PASS)
 * - danger: #FFFFFF ink on #B91C1C deep red (6.47:1 AA+ PASS)
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-heading font-bold tracking-tight cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
          size === "sm" && "px-3.5 py-2 text-sm rounded-[14px]",
          size === "md" && "px-5 py-2.5 text-sm rounded-[16px]",
          size === "lg" && "px-6 py-3.5 text-base rounded-[18px]",
          variant === "primary" &&
            "bg-ink text-surface border-2 border-ink shadow-[4px_4px_0_#FF5A36] folio-press",
          variant === "accent" &&
            "bg-accent text-accent-ink border-2 border-ink shadow-[4px_4px_0_#0A0A0A] folio-press",
          variant === "secondary" &&
            "bg-surface text-ink border-2 border-ink shadow-[4px_4px_0_#0A0A0A] folio-press",
          variant === "danger" &&
            "bg-red-700 text-white border-2 border-ink shadow-[4px_4px_0_#0A0A0A] folio-press",
          variant === "ghost" &&
            "bg-transparent text-ink hover:bg-black/8 rounded-[14px] transition-colors",
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
