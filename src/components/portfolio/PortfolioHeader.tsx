"use client";

import { useEffect, useRef, useState } from "react";
import { getCloudinaryUrl } from "@/lib/media-url";
import type { CardPalette } from "@/components/cards/HeroCard";
import type { AvailabilityStatus } from "@/types/folio";
import { Mail, Menu, X } from "lucide-react";

export interface PortfolioNavItem {
  id: string;
  label: string;
}

interface PortfolioHeaderProps {
  displayName: string;
  avatarUrl: string | null;
  availability: AvailabilityStatus;
  navItems: PortfolioNavItem[];
  palette: CardPalette;
  accent: string;
  accentInk: string;
  headingFontStyle: React.CSSProperties;
  shareSlot?: React.ReactNode;
  ctaLabel?: string;
  ctaHref?: string;
  headerStyle?: "floating" | "full" | "minimal";
  previewMode?: boolean;
}

/**
 * Floating Studio Block Portfolio Header:
 * - Inset rounded pill/card bar with thick 2px border & hard offset shadow (no full-width line)
 * - Shrinks subtly on scroll (respecting prefers-reduced-motion)
 * - Left: avatar + name + availability dot
 * - Center: section anchors ONLY when >1 section has content
 * - Right: ONE primary CTA + ONE icon-only share button
 * - Accessible mobile menu sheet with keyboard focus trap & Escape close
 */
export function PortfolioHeader({
  displayName,
  avatarUrl,
  availability,
  navItems,
  palette,
  accent,
  accentInk,
  headingFontStyle,
  shareSlot,
  ctaLabel = "Email me",
  ctaHref = "#contact",
  headerStyle = "floating",
  previewMode = false,
}: PortfolioHeaderProps) {
  const [activeId, setActiveId] = useState<string>(navItems[0]?.id ?? "");
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  // Show navigation links ONLY when there are at least 2 content sections
  const showNav = navItems.length > 1;

  // Subtle shrink on scroll (real pages only)
  useEffect(() => {
    if (previewMode) return;
    function onScroll() {
      setScrolled(window.scrollY > 36);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [previewMode]);

  // Active section highlight via IntersectionObserver
  useEffect(() => {
    if (
      previewMode ||
      !showNav ||
      typeof IntersectionObserver === "undefined"
    ) {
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
      { rootMargin: "-112px 0px -58% 0px", threshold: 0.01 }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [navItems, previewMode, showNav]);

  // Focus trap + Escape close for mobile menu sheet
  useEffect(() => {
    if (!menuOpen) return;
    const sheet = sheetRef.current;
    const focusables = sheet
      ? Array.from(
          sheet.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        )
      : [];
    focusables[0]?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        setMenuOpen(false);
        menuBtnRef.current?.focus();
        return;
      }
      if (e.key === "Tab" && focusables.length > 0) {
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const isExternalCta =
    ctaHref.startsWith("http://") ||
    ctaHref.startsWith("https://") ||
    ctaHref.startsWith("mailto:");

  const wrapperClass = previewMode
    ? "relative z-10 w-full px-5 pt-4 sm:px-7 sm:pt-5"
    : headerStyle === "full"
      ? "sticky top-0 z-30 w-full"
      : "sticky top-2.5 sm:top-3 z-30 w-full px-3 sm:px-6 lg:px-10";

  const barStyle: React.CSSProperties =
    headerStyle === "full"
      ? {
          backgroundColor: palette.surface,
          borderBottom: `2px solid ${palette.border}`,
        }
      : headerStyle === "minimal"
        ? {
            backgroundColor: `${palette.bg}E6`,
            border: `1.5px solid ${palette.border}`,
            borderRadius: "18px",
          }
        : {
            backgroundColor: palette.surface,
            border: `2px solid ${palette.border}`,
            borderRadius: "20px",
            boxShadow: scrolled
              ? `3px 3px 0 ${palette.border}`
              : `5px 5px 0 ${palette.border}`,
          };

  return (
    <header className={wrapperClass}>
      <div
        className={`mx-auto flex w-full max-w-[1120px] items-center justify-between gap-2.5 sm:gap-3 transition-[padding,box-shadow] duration-200 motion-reduce:transition-none ${
          headerStyle === "full"
            ? "px-3.5 sm:px-6 lg:px-10 py-2"
            : scrolled && !previewMode
              ? "px-3 py-1.5 sm:px-5 sm:py-2"
              : "px-3 py-2 sm:px-5 sm:py-3"
        }`}
        style={barStyle}
      >
        {/* Left: Avatar + Display Name + Live Availability Dot */}
        <a
          href="#top"
          className="inline-flex min-h-[44px] items-center gap-2.5 min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <span className="relative shrink-0">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={getCloudinaryUrl(avatarUrl, "avatar") ?? avatarUrl}
                alt={displayName}
                className="h-9 w-9 rounded-xl object-cover border-2"
                style={{ borderColor: palette.border }}
              />
            ) : (
              <span
                className="flex h-9 w-9 items-center justify-center rounded-xl text-xs font-extrabold border-2"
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
              title={availability === "open" ? "Open to work" : "Currently booked"}
              className={`absolute -right-1 -bottom-1 h-3.5 w-3.5 rounded-full border-2 ${
                availability === "open" ? "bg-emerald-400" : "bg-amber-400"
              }`}
              style={{ borderColor: palette.surface }}
            />
            <span className="sr-only">
              {availability === "open" ? "Open to work" : "Currently booked"}
            </span>
          </span>

          <span
            title={displayName}
            className="inline truncate max-w-[155px] sm:max-w-[240px] text-sm sm:text-[15px] font-extrabold tracking-tight"
            style={{ ...headingFontStyle, color: palette.ink }}
          >
            {displayName}
          </span>
        </a>

        {/* Center: Section Anchors (ONLY when >1 section has content) */}
        {!previewMode && showNav && (
          <nav
            aria-label="Portfolio sections"
            className="hidden lg:flex items-center gap-1"
          >
            {navItems.map((item) => {
              const active = activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={active ? "location" : undefined}
                  className="inline-flex min-h-[44px] items-center rounded-xl px-3.5 text-xs font-extrabold whitespace-nowrap transition-colors"
                  style={
                    active
                      ? {
                          backgroundColor: palette.ink,
                          color: palette.surface,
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

        {/* Right: ONE icon-only Share button + ONE primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          {shareSlot}
          <a
            href={ctaHref}
            target={isExternalCta && ctaHref.startsWith("http") ? "_blank" : undefined}
            rel={
              isExternalCta && ctaHref.startsWith("http")
                ? "noopener noreferrer"
                : undefined
            }
            className={`${
              previewMode ? "inline-flex" : "hidden md:inline-flex"
            } folio-press min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-4 py-2 text-xs sm:text-sm font-extrabold whitespace-nowrap`}
            style={{
              backgroundColor: accent,
              color: accentInk,
              borderColor: palette.border,
              boxShadow: `3px 3px 0 ${palette.border}`,
            }}
          >
            <Mail className="h-3.5 w-3.5 shrink-0" />
            <span>{ctaLabel}</span>
          </a>

          {!previewMode && showNav && (
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-controls="portfolio-mobile-sheet"
              aria-label={menuOpen ? "Close section menu" : "Open section menu"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 lg:hidden cursor-pointer"
              style={{
                backgroundColor: palette.surfaceAlt,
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

      {/* Accessible Mobile Menu Sheet with Focus Trap */}
      {!previewMode && menuOpen && showNav && (
        <div
          id="portfolio-mobile-sheet"
          ref={sheetRef}
          role="dialog"
          aria-modal="true"
          aria-label="Jump to portfolio section"
          className="mx-auto mt-2.5 w-full max-w-[1120px] p-4 lg:hidden"
          style={{
            backgroundColor: palette.surface,
            border: `2px solid ${palette.border}`,
            borderRadius: "20px",
            boxShadow: `5px 5px 0 ${palette.border}`,
          }}
        >
          <div className="mb-3 flex items-center justify-between">
            <span
              className="font-mono text-[11px] font-extrabold uppercase tracking-widest"
              style={{ color: palette.muted }}
            >
              Sections
            </span>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                menuBtnRef.current?.focus();
              }}
              aria-label="Close section menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 cursor-pointer"
              style={{
                backgroundColor: palette.surfaceAlt,
                color: palette.ink,
                borderColor: palette.border,
              }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <nav
            aria-label="Mobile portfolio sections"
            className="grid grid-cols-2 gap-2"
          >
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
                          boxShadow: `2px 2px 0 ${palette.border}`,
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
          </nav>
        </div>
      )}
    </header>
  );
}
