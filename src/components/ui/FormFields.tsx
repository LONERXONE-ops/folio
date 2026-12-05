import * as React from "react";
import { cn } from "@/lib/utils";

const fieldBase =
  "w-full min-h-[44px] rounded-[14px] border-2 border-ink bg-white px-4 py-2.5 text-sm leading-normal text-ink placeholder:text-[#595954] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 transition-shadow";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(fieldBase, className)} {...props} />
));
Input.displayName = "Input";

export interface PrefixedInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  prefix?: string;
  suffix?: string;
  wrapperClassName?: string;
}

/**
 * Studio Block input with a non-wrapping prefix/suffix addon.
 * - Never wraps prefix text onto multiple lines (whitespace-nowrap + shrink-0).
 * - Stacks cleanly on narrow viewports (<420px) so the input keeps comfortable room.
 * - Truncates overly long hosts with ellipsis and exposes the full host via title.
 */
export const PrefixedInput = React.forwardRef<
  HTMLInputElement,
  PrefixedInputProps
>(({ prefix, suffix, className, wrapperClassName, ...props }, ref) => (
  <div
    className={cn(
      "flex flex-col min-[420px]:flex-row min-[420px]:items-stretch w-full rounded-[14px] border-2 border-ink bg-white overflow-hidden focus-within:ring-2 focus-within:ring-ink focus-within:ring-offset-2 transition-shadow",
      wrapperClassName
    )}
  >
    {prefix && (
      <span
        title={prefix}
        className="inline-flex min-h-[40px] min-[420px]:min-h-[44px] shrink-0 items-center bg-surface-alt px-4 py-2 text-sm font-bold text-muted whitespace-nowrap border-b-2 min-[420px]:border-b-0 min-[420px]:border-r-2 border-ink min-[420px]:max-w-[52%] truncate"
      >
        {prefix}
      </span>
    )}
    <input
      ref={ref}
      className={cn(
        "min-h-[44px] flex-1 min-w-0 bg-white px-4 py-2.5 text-sm leading-normal text-ink placeholder:text-[#595954] focus:outline-none",
        className
      )}
      {...props}
    />
    {suffix && (
      <span
        title={suffix}
        className="inline-flex min-h-[40px] min-[420px]:min-h-[44px] shrink-0 items-center bg-surface-alt px-4 py-2 text-sm font-bold text-muted whitespace-nowrap border-t-2 min-[420px]:border-t-0 min-[420px]:border-l-2 border-ink truncate"
      >
        {suffix}
      </span>
    )}
  </div>
));
PrefixedInput.displayName = "PrefixedInput";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(fieldBase, "min-h-[104px] resize-y leading-relaxed", className)}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(fieldBase, "cursor-pointer pr-9", className)}
    {...props}
  />
));
Select.displayName = "Select";

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(
        "block text-xs font-bold uppercase tracking-wider leading-snug text-ink mb-2",
        className
      )}
      {...props}
    />
  );
}
