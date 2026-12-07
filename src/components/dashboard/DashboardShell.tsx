"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { Button } from "@/components/ui/Button";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { useToast } from "@/components/ui/ToastProvider";
import { cn } from "@/lib/utils";
import {
  Activity,
  BarChart3,
  Briefcase,
  Check,
  ChevronRight,
  Command,
  Copy,
  ExternalLink,
  Eye,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  MailWarning,
  Menu,
  MoreHorizontal,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Plus,
  Send,
  Settings,
  Sparkles,
  User,
  X,
} from "lucide-react";

interface DashboardShellProps {
  username: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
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

interface FloatingTooltip {
  label: string;
  top: number;
  left: number;
}

const SIDEBAR_STORAGE_KEY = "folio_sidebar_collapsed_v1";

const CommandPalette = dynamic(
  () => import("./CommandPalette").then((m) => m.CommandPalette),
  { ssr: false }
);

/**
 * Shared Dashboard Shell (Studio Block Architecture):
 * - Sidebar header & main top bar share the EXACT h-[68px] height token + 2px border-ink
 *   so horizontal and vertical borders form a pixel-perfect connected '+' junction.
 * - Collapsed icon rail: 76px wide, 44x44 uniform icon targets, thin group dividers,
 *   zero native scrollbars, and fixed-position tooltips that never clip or trigger overflow.
 * - Remembered expand/collapse state + accessible mobile drawer.
 */
export function DashboardShell({
  username,
  displayName,
  email,
  emailVerified,
  unreadMessages,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [verifyBannerDismissed, setVerifyBannerDismissed] = useState(false);
  const [resendingVerify, setResendingVerify] = useState(false);
  const [railTooltip, setRailTooltip] = useState<FloatingTooltip | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === "1") setCollapsed(true);
    } catch {
      // Ignore storage failures
    }
  }, []);

  function toggleSidebar() {
    setRailTooltip(null);
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage failures
      }
      return next;
    });
  }

  function showTooltipFor(el: HTMLElement, label: string) {
    const rect = el.getBoundingClientRect();
    setRailTooltip({
      label,
      top: Math.round(rect.top + rect.height / 2),
      left: Math.round(rect.right + 10),
    });
  }

  useEffect(() => {
    function onGlobalKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === "Escape" && mobileMoreOpen) {
        setMobileMoreOpen(false);
      }
    }
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, [mobileMoreOpen]);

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

  const activeItem =
    pathname.startsWith("/dashboard/preview")
      ? { label: "Visitor Preview" }
      : navItems.find((item) => isActive(item.href)) ?? navItems[0]!;

  async function handleCopyLink() {
    const url = `${window.location.origin}/${username}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Portfolio link copied to clipboard!");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy link.");
    }
  }

  async function handleResendVerify() {
    setResendingVerify(true);
    try {
      const { error } = await authClient.sendVerificationEmail({
        email,
        callbackURL: `${window.location.origin}/dashboard`,
      });
      if (error) {
        toast.error(error.message ?? "Could not send verification email.");
        return;
      }
      toast.success("Verification email sent! Check your inbox.");
      setVerifyBannerDismissed(true);
    } catch {
      toast.error("Network error sending verification email.");
    } finally {
      setResendingVerify(false);
    }
  }

  const quickActions = [
    {
      id: "new-project",
      label: "New project",
      description: "Publish a case study or piece of work",
      icon: <FolderKanban className="h-4 w-4" />,
      onSelect: () => router.push("/dashboard/projects?new=1"),
    },
    {
      id: "add-skill",
      label: "Add skill",
      description: "List a tool or core specialty",
      icon: <Sparkles className="h-4 w-4" />,
      onSelect: () => router.push("/dashboard/profile?tab=skills"),
    },
    {
      id: "add-service",
      label: "Add service",
      description: "Offer a package with a starting price",
      icon: <Briefcase className="h-4 w-4" />,
      onSelect: () => router.push("/dashboard/profile?tab=services"),
    },
    {
      id: "new-mcp",
      label: "New MCP token",
      description: "Connect Claude or Cursor to your Folio",
      icon: <Plug className="h-4 w-4" />,
      onSelect: () => router.push("/dashboard/integrations"),
    },
  ];

  const initials = (displayName || username || "F").trim().slice(0, 1).toUpperCase();

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-canvas text-ink">
      {/* Desktop Collapsible Sidebar — border-r-2 drawn once on aside for seamless junction */}
      <aside
        data-sidebar-state={collapsed ? "collapsed" : "expanded"}
        className={cn(
          "hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen border-r-2 border-ink bg-surface transition-[width] duration-200 ease-out motion-reduce:transition-none shrink-0 overflow-x-hidden",
          collapsed ? "w-[76px]" : "w-[252px]"
        )}
        aria-label="Dashboard navigation"
      >
        {/* Sidebar Header Row: EXACT h-[68px] matches main topbar h-[68px] for unbroken '+' line */}
        <div
          data-junction="sidebar-header"
          className={cn(
            "h-[68px] shrink-0 border-b-2 border-ink flex items-center",
            collapsed ? "justify-center px-2" : "justify-between gap-2 px-4"
          )}
        >
          <Link
            href="/dashboard"
            aria-label="Folio dashboard"
            className="min-w-0 flex items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <FolioLogo size={34} showWordmark={!collapsed} />
          </Link>

          {!collapsed && (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-expanded={true}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-canvas text-ink hover:bg-surface-alt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink cursor-pointer transition-colors"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Dedicated clearly separated Expand control at top of collapsed icon rail */}
        {collapsed && (
          <div className="shrink-0 flex flex-col items-center pt-2.5 pb-1">
            <button
              type="button"
              onClick={toggleSidebar}
              aria-expanded={false}
              aria-label="Expand sidebar"
              onMouseEnter={(e) => showTooltipFor(e.currentTarget, "Expand sidebar")}
              onMouseLeave={() => setRailTooltip(null)}
              onFocus={(e) => showTooltipFor(e.currentTarget, "Expand sidebar")}
              onBlur={() => setRailTooltip(null)}
              className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-canvas text-ink hover:bg-surface-alt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink cursor-pointer transition-colors"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
            <div aria-hidden="true" className="mt-2.5 h-[2px] w-7 rounded-full bg-ink/15" />
          </div>
        )}

        {/* Navigation Rail / Expanded Groups — no visible scrollbar, zero horizontal overflow */}
        <nav
          className={cn(
            "folio-no-scrollbar flex-1 overflow-y-auto overflow-x-hidden",
            collapsed ? "px-2 py-2 space-y-2" : "px-3 py-3 space-y-4"
          )}
        >
          {(["core", "tools", "account"] as const).map((group, groupIdx) => {
            const items = navItems.filter((n) => n.group === group);
            const heading =
              group === "core" ? "Portfolio" : group === "tools" ? "Growth & AI" : "Account";
            return (
              <div key={group}>
                {collapsed ? (
                  groupIdx > 0 && (
                    <div
                      aria-hidden="true"
                      className="mx-auto mb-2 h-[2px] w-7 rounded-full bg-ink/15"
                    />
                  )
                ) : (
                  <p className="mb-1.5 px-3 text-[11px] font-extrabold uppercase tracking-wider text-muted">
                    {heading}
                  </p>
                )}
                <ul className={collapsed ? "flex flex-col items-center gap-1.5" : "space-y-1"}>
                  {items.map((item) => {
                    const active = isActive(item.href);
                    const Icon = item.icon;
                    return (
                      <li key={item.href} className={collapsed ? "flex justify-center" : ""}>
                        <Link
                          href={item.href}
                          prefetch={true}
                          aria-current={active ? "page" : undefined}
                          aria-label={collapsed ? item.label : undefined}
                          onMouseEnter={(e) =>
                            collapsed ? showTooltipFor(e.currentTarget, item.label) : undefined
                          }
                          onMouseLeave={() => setRailTooltip(null)}
                          onFocus={(e) =>
                            collapsed ? showTooltipFor(e.currentTarget, item.label) : undefined
                          }
                          onBlur={() => setRailTooltip(null)}
                          className={cn(
                            "relative flex items-center text-sm font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                            collapsed
                              ? "h-11 w-11 justify-center rounded-[13px]"
                              : "min-h-[44px] w-full gap-3 rounded-[14px] px-3 py-2",
                            active
                              ? "bg-ink text-surface border-2 border-ink shadow-[3px_3px_0_var(--folio-accent)]"
                              : "text-ink hover:bg-surface-alt border-2 border-transparent"
                          )}
                        >
                          {active && !collapsed && (
                            <span
                              aria-hidden="true"
                              className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-accent"
                            />
                          )}
                          <Icon className="h-[18px] w-[18px] shrink-0" />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                          {item.badge !== undefined && (
                            <span
                              className={cn(
                                "tabular-nums inline-flex items-center justify-center rounded-full border border-ink bg-accent text-[10px] font-extrabold text-accent-ink",
                                collapsed
                                  ? "absolute -right-1 -top-1 h-4.5 min-w-4.5 px-1"
                                  : "ml-auto h-5 min-w-5 px-1.5 text-[11px]"
                              )}
                            >
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {/* Pinned Account / Live Link Footer */}
        <div
          className={cn(
            "shrink-0 border-t-2 border-ink",
            collapsed ? "flex flex-col items-center justify-center p-3" : "p-3 space-y-2"
          )}
        >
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
              aria-label={`Open live portfolio /${username}`}
              onMouseEnter={(e) =>
                showTooltipFor(e.currentTarget, `${displayName} · /${username}`)
              }
              onMouseLeave={() => setRailTooltip(null)}
              onFocus={(e) =>
                showTooltipFor(e.currentTarget, `${displayName} · /${username}`)
              }
              onBlur={() => setRailTooltip(null)}
              className="relative flex h-11 w-11 items-center justify-center rounded-[13px] border-2 border-ink bg-ink font-heading text-sm font-extrabold text-surface shadow-[3px_3px_0_var(--folio-accent)] hover:-translate-y-0.5 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {initials}
            </Link>
          )}
        </div>
      </aside>

      {/* Fixed-position Collapsed Rail Tooltip (never clipped, never triggers horizontal scrollbar) */}
      {collapsed && railTooltip && (
        <div
          role="tooltip"
          style={{ top: railTooltip.top, left: railTooltip.left }}
          className="pointer-events-none fixed z-[80] -translate-y-1/2 whitespace-nowrap rounded-xl border-2 border-ink bg-ink px-3 py-1.5 text-xs font-extrabold text-surface shadow-[3px_3px_0_var(--folio-accent)]"
        >
          {railTooltip.label}
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Main Top Bar: EXACT h-[68px] matching sidebar header for seamless connected line */}
        <header
          data-junction="main-topbar"
          className="sticky top-0 z-20 h-[68px] shrink-0 flex items-center justify-between gap-3 border-b-2 border-ink bg-surface px-4 sm:px-6"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMoreOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-canvas text-ink lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <Link href="/dashboard" className="lg:hidden shrink-0" aria-label="Dashboard home">
              <FolioLogo size={30} showWordmark={false} />
            </Link>
            <div className="min-w-0">
              {pathname !== "/dashboard" && (
                <nav
                  aria-label="Breadcrumb"
                  className="hidden sm:flex items-center gap-1 text-[11px] font-bold leading-none text-muted mb-1"
                >
                  <Link href="/dashboard" className="hover:text-ink hover:underline">
                    Dashboard
                  </Link>
                  <ChevronRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate text-ink">{activeItem.label}</span>
                </nav>
              )}
              <h1 className="font-heading text-lg sm:text-xl font-extrabold leading-tight truncate text-ink">
                {activeItem.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command palette (Ctrl+K)"
              title="Command palette (Ctrl+K)"
              className="hidden md:inline-flex min-h-[44px] items-center gap-2 rounded-[14px] border-2 border-ink bg-white px-3 text-xs font-bold text-[#474742] hover:text-[#0A0A0A] hover:bg-surface-alt cursor-pointer"
            >
              <Command className="h-3.5 w-3.5 shrink-0" />
              <span>Search</span>
              <kbd className="rounded-md border border-ink/30 bg-surface-alt px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-ink">
                ⌘K
              </kbd>
            </button>

            <ActionMenu
              ariaLabel="Quick add actions"
              align="end"
              trigger={
                <Button type="button" variant="secondary" size="sm">
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Quick add</span>
                </Button>
              }
              items={quickActions}
            />

            <Link href="/dashboard/preview" className="hidden md:inline-block">
              <Button variant="ghost" size="sm">
                <Eye className="h-3.5 w-3.5" />
                Preview
              </Button>
            </Link>

            <Link href={`/${username}`} target="_blank">
              <Button variant="accent" size="sm">
                <span className="hidden sm:inline">View live portfolio</span>
                <span className="sm:hidden">Live</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </header>

        {/* Non-blocking Email Verification Banner */}
        {!emailVerified && !verifyBannerDismissed && (
          <div className="border-b-2 border-ink bg-amber-100 px-4 py-2.5 sm:px-6">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#0A0A0A]">
              <div className="flex items-center gap-2">
                <MailWarning className="h-4 w-4 shrink-0" />
                <span>
                  Verify <span className="underline">{email}</span> to keep account
                  recovery and inquiry alerts active.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={resendingVerify}
                  onClick={handleResendVerify}
                >
                  <Send className="h-3 w-3" />
                  {resendingVerify ? "Sending..." : "Resend email"}
                </Button>
                <button
                  type="button"
                  onClick={() => setVerifyBannerDismissed(true)}
                  aria-label="Dismiss verification notice"
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-ink/30 hover:bg-amber-200 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 min-w-0 px-4 py-5 pb-24 sm:px-6 lg:px-10 lg:py-6 lg:pb-10">
          <div className="mx-auto max-w-6xl min-w-0">{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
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
                prefetch={true}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold whitespace-nowrap transition-colors",
                  active
                    ? "bg-ink text-surface"
                    : "text-ink hover:bg-surface-alt"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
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
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold whitespace-nowrap text-ink hover:bg-surface-alt cursor-pointer"
          >
            <MoreHorizontal className="h-4 w-4 shrink-0" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile Full Navigation Drawer */}
      {mobileMoreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard navigation drawer"
            className="folio-no-scrollbar max-h-[84vh] w-full overflow-y-auto rounded-t-[24px] border-t-2 border-x-2 border-ink bg-surface p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <FolioLogo size={28} showWordmark={false} />
                <div className="min-w-0">
                  <p className="truncate font-heading text-sm font-extrabold text-ink">
                    {displayName}
                  </p>
                  <p className="truncate font-mono text-[11px] text-muted">
                    /{username}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-canvas cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                ...navItems,
                { href: "/dashboard/preview", label: "Preview", icon: Eye, group: "core" as const },
              ].map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    onClick={() => setMobileMoreOpen(false)}
                    className={cn(
                      "flex min-h-[44px] items-center gap-2.5 rounded-[14px] border-2 border-ink px-3.5 py-2.5 text-sm font-bold",
                      active
                        ? "bg-ink text-surface shadow-[2px_2px_0_var(--folio-accent)]"
                        : "bg-white text-[#0A0A0A] hover:bg-surface-alt"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {paletteOpen && (
        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          username={username}
          onCopyLink={handleCopyLink}
        />
      )}
    </div>
  );
}
