"use client";

import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ComboboxOption<T extends string = string> {
  value: T;
  label: string;
  keywords?: string;
}

export interface ComboboxProps<T extends string = string> {
  id?: string;
  value: T;
  onValueChange: (value: T) => void;
  options: readonly ComboboxOption<T>[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Searchable Studio Block Combobox built on Radix UI Popover.
 * Supports keyboard filtering, arrow-key navigation, Enter selection, and collision-safe positioning.
 */
export function Combobox<T extends string = string>({
  id,
  value,
  onValueChange,
  options,
  placeholder = "Choose...",
  searchPlaceholder = "Search...",
  emptyText = "No matching options",
  ariaLabel,
  disabled = false,
  className,
}: ComboboxProps<T>) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [activeIdx, setActiveIdx] = React.useState(0);
  const listboxId = React.useId();

  const selected = options.find((o) => o.value === value);
  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q) ||
        (o.keywords && o.keywords.toLowerCase().includes(q))
    );
  }, [options, query]);

  React.useEffect(() => {
    setActiveIdx(0);
  }, [query, open]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && filtered[activeIdx]) {
      e.preventDefault();
      onValueChange(filtered[activeIdx]!.value);
      setOpen(false);
      setQuery("");
    }
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-label={ariaLabel}
          disabled={disabled}
          className={cn(
            "flex w-full min-h-[44px] items-center justify-between gap-2 rounded-[14px] border-2 border-ink bg-surface px-4 py-2.5 text-left text-sm font-bold text-ink shadow-[2px_2px_0_var(--folio-shadow)] transition-all cursor-pointer hover:bg-surface-alt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50",
            className
          )}
        >
          <span className="truncate">{selected?.label ?? placeholder}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-ink" />
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-[90] w-[var(--radix-popover-trigger-width)] min-w-[220px] max-w-[calc(100vw-24px)] overflow-hidden rounded-[16px] border-2 border-ink bg-surface text-ink shadow-[6px_6px_0_var(--folio-shadow)]"
        >
          <div className="flex items-center gap-2 border-b-2 border-ink bg-surface-alt px-3 py-2">
            <Search className="h-4 w-4 shrink-0 text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              autoFocus
              className="w-full min-w-0 bg-transparent text-sm font-semibold text-ink placeholder:text-muted focus:outline-none"
            />
          </div>

          <ul
            id={listboxId}
            role="listbox"
            className="max-h-[260px] overflow-y-auto p-1.5 space-y-1"
          >
            {filtered.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs font-semibold text-muted">
                {emptyText}
              </li>
            ) : (
              filtered.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === activeIdx;
                return (
                  <li key={opt.value} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => {
                        onValueChange(opt.value);
                        setOpen(false);
                        setQuery("");
                      }}
                      className={cn(
                        "flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-left text-sm font-bold cursor-pointer transition-colors",
                        isSelected
                          ? "bg-accent text-accent-ink"
                          : isHighlighted
                            ? "bg-ink text-surface"
                            : "text-ink hover:bg-surface-alt"
                      )}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
