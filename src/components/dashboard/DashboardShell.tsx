"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import {
  Activity,
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  MoreHorizontal,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Settings,
  User,
  X,
} from "lucide-react";

interface DashboardShellProps {
  username: string;
  displayName: string;
  unreadMessages: number;
  children: React.ReactNode;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  group: "core" | "tools" | "account";
}

export function DashboardShell({
  username,
  displayName,
  unreadMessages,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const navItems: NavItem[] = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard, group: "core" },
    { href: "/dashboard/projects", label: "Projects", icon: FolderKanban, group: "core" },
    { href: "/dashboard/profile", label: "Profile", icon: User, group: "core" },
    { href: "/dashboard/design", label: "Design", icon: Palette, group: "core" },
    {
      href: "/dashboard/inbox",
      label: "Inbox",
      icon: Inbox,
      badge: unreadMessages > 0 ? unreadMessages : undefined,
      group: "tools",
    },
    { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3, group: "tools" },
    { href: "/dashboard/integrations", label: "MCP & AI", icon: Plug, group: "tools" },
    { href: "/dashboard/activity", label: "Activity", icon: Activity, group: "tools" },
    { href: "/dashboard/settings", label: "Settings", icon: Settings, group: "account" },
  ];

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

  const activeItem = navItems.find((item) => isActive(item.href)) ?? navItems[0]!;

  async function handleCopyLink() {
    const url = `${window.location.origin}/${username}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-canvas text-ink">
      {/* Desktop Collapsible Sidebar (VIXEN Navigation Standard: persistent labels, tooltips + preserved badges when collapsed, 2-channel active cue) */}
      <aside
        className={cn(
          "hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen border-r-2 border-ink bg-surface transition-[width] duration-200 shrink-0",
          collapsed ? "w-[82px]" : "w-[252px]"
        )}
        aria-label="Dashboard navigation"
      >
        <div className="flex items-center justify-between border-b-2 border-ink px-4 py-4">
          <Link href="/dashboard" className="min-w-0">
            <FolioLogo size={34} showWordmark={!collapsed} />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-ink bg-canvas text-ink hover:bg-surface-alt focus-visible:outline-2 focus-visible:outline-ink cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {(["core", "tools", "account"] as const).map((group) => {
            const items = navItems.filter((n) => n.group === group);
            const heading =
              group === "core" ? "Portfolio" : group === "tools" ? "Growth & AI" : "Account";
            return (
              <div key={group}>
                {!collapsed && (
                  <p className="mb-2 px-3 text-[11px] font-extrabold uppercase tracking-wider text-muted">
                    {heading}
                  </p>
                )}
                <ul className="space-y-1">
                  {items.map((item) => {
                    const active = isActive(item.href);
                    const Icon = item.icon;
                    return (
                      <li key={item.href} className="relative group">
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          title={collapsed ? item.label : undefined}
                          className={cn(
                            "relative flex items-center gap-3 rounded-[14px] px-3 py-2.5 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                            collapsed && "justify-center px-2",
                            active
                              ? "bg-ink text-surface border-2 border-ink shadow-[3px_3px_0_#FF5A36]"
                              : "text-ink hover:bg-surface-alt border-2 border-transparent"
                          )}
                        >
                          {active && !collapsed && (
                            <span
                              aria-hidden="true"
                              className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-accent"
                            />
                          )}
                          <Icon className="h-4 w-4 shrink-0" />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                          {item.badge !== undefined && (
                            <span
                              className={cn(
                                "tabular-nums inline-flex items-center justify-center rounded-full border border-ink bg-accent text-[11px] font-extrabold text-accent-ink",
                                collapsed
                                  ? "absolute -right-1 -top-1 h-5 min-w-5 px-1"
                                  : "ml-auto h-5 min-w-5 px-1.5"
                              )}
                            >
                              {item.badge}
                            </span>
                          )}
                        </Link>
                        {/* Collapsed hover/focus tooltip */}
                        {collapsed && (
                          <span
                            role="tooltip"
                            className="pointer-events-none absolute left-full top-1/2 z-40 ml-2.5 -translate-y-1/2 whitespace-nowrap rounded-xl border-2 border-ink bg-ink px-2.5 py-1 text-xs font-bold text-surface opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
                          >
                            {item.label}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        <div className="border-t-2 border-ink p-3 space-y-2">
          {!collapsed ? (
            <>
              <div className="rounded-[14px] border-2 border-ink bg-canvas px-3 py-2">
                <p className="truncate text-xs font-extrabold text-ink">
                  {displayName}
                </p>
                <p className="truncate font-mono text-[11px] text-muted">
                  /{username}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={handleCopyLink}
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </Button>
                <Link href={`/${username}`} target="_blank" className="flex-1">
                  <Button variant="primary" size="sm" className="w-full">
                    Live
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </>
          ) : (
            <Link
              href={`/${username}`}
              target="_blank"
              title={`Open /${username}`}
              aria-label={`Open /${username}`}
              className="flex h-10 w-full items-center justify-center rounded-[14px] border-2 border-ink bg-ink text-surface"
            >
              <ExternalLink className="h-4 w-4" />
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar (matches active nav label via system.links) */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b-2 border-ink bg-surface/95 px-4 py-3 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/dashboard" className="lg:hidden">
              <FolioLogo size={32} showWordmark={false} />
            </Link>
            <h1 className="font-heading text-lg sm:text-xl font-extrabold truncate text-ink">
              {activeItem.label}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopyLink}
              className="hidden sm:inline-flex"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Link copied" : `/${username}`}
            </Button>
            <Link href={`/${username}`} target="_blank">
              <Button variant="accent" size="sm">
                View Folio
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar — spatially stable 5 slots + persistent labels + safe-area clearance (VIXEN 069) */}
      <nav
        aria-label="Mobile dashboard navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t-2 border-ink bg-surface px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        <div className="grid grid-cols-5 gap-1">
          {[
            { href: "/dashboard", label: "Home", icon: LayoutDashboard },
            { href: "/dashboard/projects", label: "Work", icon: FolderKanban },
            { href: "/dashboard/design", label: "Design", icon: Palette },
            {
              href: "/dashboard/inbox",
              label: "Inbox",
              icon: Inbox,
              badge: unreadMessages > 0 ? unreadMessages : undefined,
            },
          ].map((tab) => {
            const active = isActive(tab.href);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition-colors",
                  active
                    ? "bg-ink text-surface"
                    : "text-ink hover:bg-surface-alt"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span className="tabular-nums absolute right-2 top-1 flex h-4 min-w-4 items-center justify-center rounded-full border border-ink bg-accent px-1 text-[10px] font-extrabold text-accent-ink">
                    {tab.badge}
                  </span>
                )}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMoreOpen(true)}
            aria-expanded={mobileMoreOpen}
            className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold text-ink hover:bg-surface-alt cursor-pointer"
          >
            <MoreHorizontal className="h-4 w-4" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Drawer */}
      {mobileMoreOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-black/50 lg:hidden"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="More dashboard sections"
            className="w-full rounded-t-[24px] border-t-2 border-x-2 border-ink bg-surface p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="font-heading text-base font-extrabold">More</span>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                aria-label="Close menu"
                className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-ink bg-canvas cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { href: "/dashboard/profile", label: "Profile", icon: User },
                { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
                { href: "/dashboard/integrations", label: "MCP & AI", icon: Plug },
                { href: "/dashboard/activity", label: "Activity", icon: Activity },
                { href: "/dashboard/settings", label: "Settings", icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMoreOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-[14px] border-2 border-ink px-3.5 py-3 text-sm font-bold",
                      active ? "bg-ink text-surface" : "bg-white text-ink"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
