import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "accent" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

/**
 * VIXEN-verified button hierarchy (5/5 contrast in idle AND loading states):
 * - Enforces min 44px tap target and single-line non-wrapping labels across all sizes.
 * - accent: #0A0A0A ink on #FF5A36 coral (6.38:1 AA+ PASS)
 * - primary: #F5F5F2 ink on #0A0A0A block (18.13:1 AAA PASS)
 * - secondary: #0A0A0A ink on #F5F5F2 surface (18.13:1 AAA PASS)
 * - danger: #FFFFFF ink on #B91C1C deep red (6.47:1 AA+ PASS)
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      type = "button",
      loading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = Boolean(disabled || loading);
    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={cn(
          "inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 font-heading font-bold tracking-tight whitespace-nowrap cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
          loading ? "opacity-100" : "disabled:opacity-65",
          size === "sm" && "px-3.5 py-2 text-sm rounded-[14px]",
          size === "md" && "px-5 py-2.5 text-sm rounded-[16px]",
          size === "lg" && "px-6 py-3 text-base rounded-[18px]",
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
      >
        {loading && (
          <Loader2
            className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        )}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
