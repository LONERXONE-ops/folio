"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface CustomSelectProps<T extends string = string> {
  id?: string;
  value: T;
  onValueChange: (value: T) => void;
  options: readonly SelectOption<T>[];
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Accessible Studio Block Select built on Radix UI Select.
 * Keyboard navigation, type-ahead, viewport collision handling, Light & Dark tokens, 44px tap targets.
 */
export function CustomSelect<T extends string = string>({
  id,
  value,
  onValueChange,
  options,
  placeholder = "Select an option...",
  ariaLabel,
  disabled = false,
  className,
}: CustomSelectProps<T>) {
  return (
    <SelectPrimitive.Root
      value={value}
      onValueChange={(v) => onValueChange(v as T)}
      disabled={disabled}
    >
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        className={cn(
          "flex w-full min-h-[44px] items-center justify-between gap-2 rounded-[14px] border-2 border-ink bg-surface px-4 py-2.5 text-left text-sm font-bold text-ink shadow-[2px_2px_0_var(--folio-shadow)] transition-all cursor-pointer hover:bg-surface-alt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50 disabled:cursor-not-allowed",
          className
        )}
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon asChild>
          <ChevronDown className="h-4 w-4 shrink-0 text-ink" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          className="z-[90] max-h-[min(320px,60vh)] min-w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-24px)] overflow-hidden rounded-[16px] border-2 border-ink bg-surface text-ink shadow-[6px_6px_0_var(--folio-shadow)]"
        >
          <SelectPrimitive.ScrollUpButton className="flex h-7 items-center justify-center border-b border-ink/15 bg-surface-alt text-ink">
            <ChevronUp className="h-4 w-4" />
          </SelectPrimitive.ScrollUpButton>

          <SelectPrimitive.Viewport className="p-1.5 space-y-1">
            {options.map((opt) => (
              <SelectPrimitive.Item
                key={opt.value}
                value={opt.value}
                disabled={opt.disabled}
                className="relative flex min-h-[44px] w-full select-none items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-sm font-bold text-ink outline-none cursor-pointer data-[highlighted]:bg-ink data-[highlighted]:text-surface data-[state=checked]:bg-accent data-[state=checked]:text-accent-ink data-[disabled]:opacity-40 data-[disabled]:pointer-events-none"
              >
                <div className="min-w-0 flex-1">
                  <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                  {opt.description && (
                    <span className="mt-0.5 block text-[11px] font-medium opacity-80">
                      {opt.description}
                    </span>
                  )}
                </div>
                <SelectPrimitive.ItemIndicator className="shrink-0">
                  <Check className="h-4 w-4" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>

          <SelectPrimitive.ScrollDownButton className="flex h-7 items-center justify-center border-t border-ink/15 bg-surface-alt text-ink">
            <ChevronDown className="h-4 w-4" />
          </SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
