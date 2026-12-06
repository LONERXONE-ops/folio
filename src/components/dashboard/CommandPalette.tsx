"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Copy,
  ExternalLink,
  Eye,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  Palette,
  Plug,
  Plus,
  Search,
  Settings,
  User,
  X,
} from "lucide-react";

interface CommandItem {
  id: string;
  label: string;
  group: "Pages" | "Quick Actions";
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  username: string;
  onCopyLink: () => void;
}

/**
 * Keyboard-first Studio Block Command Palette (Ctrl/Cmd + K).
 * Dynamically imported by DashboardShell so it stays out of first-load JS.
 */
export function CommandPalette({
  open,
  onClose,
  username,
  onCopyLink,
}: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items: CommandItem[] = useMemo(
    () => [
      {
        id: "act-new-project",
        label: "New project",
        group: "Quick Actions",
        keywords: "add create work case study upload",
        icon: Plus,
        run: () => router.push("/dashboard/projects?new=1"),
      },
      {
        id: "act-copy-link",
        label: "Copy portfolio link",
        group: "Quick Actions",
        keywords: "share url clipboard",
        icon: Copy,
        run: () => onCopyLink(),
      },
      {
        id: "act-preview",
        label: "Open visitor preview",
        group: "Quick Actions",
        keywords: "mobile 375 desktop buyer view",
        icon: Eye,
        run: () => router.push("/dashboard/preview"),
      },
      {
        id: "act-live",
        label: `Open live portfolio (/${username})`,
        group: "Quick Actions",
        keywords: "public site browser external",
        icon: ExternalLink,
        run: () => window.open(`/${username}`, "_blank", "noopener,noreferrer"),
      },
      {
        id: "pg-overview",
        label: "Dashboard Overview",
        group: "Pages",
        keywords: "home stats completeness checklist",
        icon: LayoutDashboard,
        run: () => router.push("/dashboard"),
      },
      {
        id: "pg-projects",
        label: "Projects",
        group: "Pages",
        keywords: "work portfolio case studies media",
        icon: FolderKanban,
        run: () => router.push("/dashboard/projects"),
      },
      {
        id: "pg-profile",
        label: "Profile, Skills & Experience",
        group: "Pages",
        keywords: "bio headline avatar cv services testimonials",
        icon: User,
        run: () => router.push("/dashboard/profile"),
      },
      {
        id: "pg-design",
        label: "Design & Style Controls",
        group: "Pages",
        keywords: "accent font light dark hero layout",
        icon: Palette,
        run: () => router.push("/dashboard/design"),
      },
      {
        id: "pg-inbox",
        label: "Buyer Inbox",
        group: "Pages",
        keywords: "messages email inquiries leads",
        icon: Inbox,
        run: () => router.push("/dashboard/inbox"),
      },
      {
        id: "pg-analytics",
        label: "Analytics",
        group: "Pages",
        keywords: "views traffic referrers visitors",
        icon: BarChart3,
        run: () => router.push("/dashboard/analytics"),
      },
      {
        id: "pg-integrations",
        label: "MCP & AI Integrations",
        group: "Pages",
        keywords: "claude cursor token api llms",
        icon: Plug,
        run: () => router.push("/dashboard/integrations"),
      },
      {
        id: "pg-activity",
        label: "Activity Log",
        group: "Pages",
        keywords: "audit history changes",
        icon: Activity,
        run: () => router.push("/dashboard/activity"),
      },
      {
        id: "pg-settings",
        label: "Settings & Account",
        group: "Pages",
        keywords: "username email password delete views",
        icon: Settings,
        run: () => router.push("/dashboard/settings"),
      },
    ],
    [router, username, onCopyLink]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setSelectedIndex(0);
    const t = setTimeout(() => inputRef.current?.focus(), 10);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) =>
          filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === "Enter" && filtered[selectedIndex]) {
        e.preventDefault();
        const item = filtered[selectedIndex]!;
        onClose();
        item.run();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, filtered, selectedIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-[12vh]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="folio-card w-full max-w-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b-2 border-ink bg-white px-4 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Jump to a page or run an action..."
            aria-label="Search dashboard commands"
            className="min-h-[44px] flex-1 min-w-0 bg-transparent text-sm font-semibold text-ink placeholder:text-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-surface-alt text-ink cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2.5 space-y-1">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm font-semibold text-muted">
              No matching commands for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    onClose();
                    item.run();
                  }}
                  className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[12px] border-2 px-3 py-2 text-left text-sm font-bold cursor-pointer transition-colors ${
                    active
                      ? "border-ink bg-ink text-surface"
                      : "border-transparent bg-transparent text-ink hover:bg-surface-alt"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase ${
                      active
                        ? "bg-accent text-accent-ink"
                        : "bg-surface-alt text-muted"
                    }`}
                  >
                    {item.group}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t-2 border-ink/15 bg-surface-alt px-4 py-2 text-[11px] font-bold text-muted">
          <span>↑↓ navigate · Enter select</span>
          <span>Esc close</span>
        </div>
      </div>
    </div>
  );
}
