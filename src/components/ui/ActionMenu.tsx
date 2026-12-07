"use client";

import * as React from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { cn } from "@/lib/utils";

export interface ActionMenuItem {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

export interface ActionMenuProps {
  trigger: React.ReactNode;
  items: readonly ActionMenuItem[];
  align?: "start" | "center" | "end";
  ariaLabel?: string;
}

/**
 * Accessible Studio Block Dropdown Action Menu built on Radix UI DropdownMenu.
 */
export function ActionMenu({
  trigger,
  items,
  align = "end",
  ariaLabel,
}: ActionMenuProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align={align}
          sideOffset={8}
          collisionPadding={12}
          aria-label={ariaLabel}
          className="z-[90] min-w-[210px] max-w-[calc(100vw-24px)] rounded-[16px] border-2 border-ink bg-surface p-1.5 text-ink shadow-[6px_6px_0_var(--folio-shadow)]"
        >
          {items.map((item) => (
            <DropdownMenu.Item
              key={item.id}
              disabled={item.disabled}
              onSelect={item.onSelect}
              className={cn(
                "flex min-h-[44px] w-full select-none items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-sm font-bold outline-none cursor-pointer transition-colors data-[disabled]:opacity-40 data-[disabled]:pointer-events-none",
                item.danger
                  ? "text-red-700 data-[highlighted]:bg-red-700 data-[highlighted]:text-white"
                  : "text-ink data-[highlighted]:bg-ink data-[highlighted]:text-surface"
              )}
            >
              {item.icon && <span className="shrink-0">{item.icon}</span>}
              <span className="min-w-0 flex-1">
                <span className="block leading-tight">{item.label}</span>
                {item.description && (
                  <span className="mt-0.5 block text-[11px] font-medium opacity-75">
                    {item.description}
                  </span>
                )}
              </span>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
