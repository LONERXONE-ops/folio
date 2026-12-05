"use client";

import { useEffect, useState } from "react";
import { getCloudinaryUrl } from "@/lib/media-url";
import type { CardPalette } from "@/components/cards/HeroCard";
import { Mail, Menu, X } from "lucide-react";

export interface PortfolioNavItem {
  id: string;
  label: string;
}

interface PortfolioHeaderProps {
  displayName: string;
  avatarUrl: string | null;
  navItems: PortfolioNavItem[];
  palette: CardPalette;
  accent: string;
  accentInk: string;
  headingFontStyle: React.CSSProperties;
  shareSlot?: React.ReactNode;
  previewMode?: boolean;
}

/**
 * Slim Studio Block portfolio header:
 * - Avatar + name, section anchor links with IntersectionObserver active highlight
 * - Smooth scroll offset handled via scroll-mt-24 on target sections
 * - Mobile compact bar + accessible slide-down menu sheet
 * - Non-sticky inside previewMode with generous padding so rounded frames never clip corners
 */
export function PortfolioHeader({
  displayName,
  avatarUrl,
  navItems,
  palette,
  accent,
  accentInk,
  headingFontStyle,
  shareSlot,
  previewMode = false,
}: PortfolioHeaderProps) {
  const [activeId, setActiveId] = useState<string>(navItems[0]?.id ?? "");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (previewMode || navItems.length === 0 || typeof IntersectionObserver === "undefined") {
      return;
    }
    const elements = navItems
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-96px 0px -60% 0px", threshold: 0.01 }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [navItems, previewMode]);

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <header
      className={
        previewMode
          ? "relative z-10 w-full"
          : "sticky top-0 z-30 w-full backdrop-blur-md"
      }
      style={{
        backgroundColor: previewMode ? palette.bg : `${palette.bg}F0`,
        borderBottom: `2px solid ${palette.border}`,
      }}
    >
      <div
        className={
          previewMode
            ? "mx-auto flex w-full max-w-[1120px] items-center justify-between gap-3 px-5 py-3.5 sm:px-7 sm:py-4"
            : "folio-container flex items-center justify-between gap-3 py-2.5"
        }
      >
        <a
          href="#top"
          className="inline-flex min-h-[44px] items-center gap-2.5 min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={getCloudinaryUrl(avatarUrl, "avatar") ?? avatarUrl}
              alt={displayName}
              className="h-9 w-9 shrink-0 rounded-xl object-cover border-2"
              style={{ borderColor: palette.border }}
            />
          ) : (
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold border-2"
              style={{
                backgroundColor: accent,
                color: accentInk,
                borderColor: palette.border,
              }}
            >
              {(displayName || "F").slice(0, 1).toUpperCase()}
            </span>
          )}
          <span
            title={displayName}
            className="truncate text-sm font-extrabold"
            style={headingFontStyle}
          >
            {displayName}
          </span>
        </a>

        {/* Desktop section anchor links */}
        {!previewMode && navItems.length > 0 && (
          <nav
            aria-label="Portfolio sections"
            className="hidden md:flex items-center gap-1"
          >
            {navItems.map((item) => {
              const active = activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={active ? "location" : undefined}
                  className="inline-flex min-h-[44px] items-center rounded-xl px-3 text-xs font-extrabold whitespace-nowrap transition-colors"
                  style={
                    active
                      ? {
                          backgroundColor: palette.surface,
                          color: palette.ink,
                          border: `2px solid ${palette.border}`,
                        }
                      : {
                          color: palette.muted,
                          border: "2px solid transparent",
                        }
                  }
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        )}

        {/* Right actions */}
        <div className="flex items-center gap-2 shrink-0">
          {shareSlot}
          <a
            href="#contact"
            className="folio-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold whitespace-nowrap"
            style={{
              backgroundColor: accent,
              color: accentInk,
              borderColor: palette.border,
              boxShadow: `2px 2px 0 ${palette.border}`,
            }}
          >
            <Mail className="h-3.5 w-3.5 shrink-0" />
            <span>Email me</span>
          </a>

          {!previewMode && navItems.length > 0 && (
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close section menu" : "Open section menu"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 md:hidden cursor-pointer"
              style={{
                backgroundColor: palette.surface,
                color: palette.ink,
                borderColor: palette.border,
              }}
            >
              {menuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Mobile slide-down section menu sheet */}
      {!previewMode && menuOpen && navItems.length > 0 && (
        <nav
          aria-label="Mobile portfolio sections"
          className="border-t-2 md:hidden"
          style={{
            backgroundColor: palette.surface,
            borderColor: palette.border,
          }}
        >
          <div className="folio-container py-3 grid grid-cols-2 gap-2">
            {navItems.map((item) => {
              const active = activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border-2 px-3 text-xs font-extrabold whitespace-nowrap"
                  style={
                    active
                      ? {
                          backgroundColor: accent,
                          color: accentInk,
                          borderColor: palette.border,
                        }
                      : {
                          backgroundColor: palette.surfaceAlt,
                          color: palette.ink,
                          borderColor: palette.border,
                        }
                  }
                >
                  {item.label}
                </a>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
