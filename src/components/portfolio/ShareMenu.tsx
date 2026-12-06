"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Mail, QrCode, Share2, X } from "lucide-react";

interface ShareMenuProps {
  url: string;
  title: string;
  /** Icon-only 44x44 Studio Block button for the floating portfolio header */
  iconOnly?: boolean;
  borderColor?: string;
  surfaceColor?: string;
  inkColor?: string;
}

export function ShareMenu({
  url,
  title,
  iconOnly = false,
  borderColor,
  surfaceColor,
  inkColor,
}: ShareMenuProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    import("qrcode")
      .then((mod) =>
        mod.default.toDataURL(url, {
          width: 220,
          margin: 2,
          color: { dark: "#0A0A0A", light: "#F5F5F2" },
        })
      )
      .then((dataUrl) => {
        if (!cancelled) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, url]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  }

  const emailShare = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(
    `${title} — ${url}`
  )}`;
  const xShare = `https://x.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`;

  const modal =
    open && typeof document !== "undefined"
      ? createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
            onClick={() => setOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Share portfolio link"
              className="folio-card w-full max-w-[min(24rem,calc(100vw-2rem))] max-h-[90vh] overflow-y-auto p-5 sm:p-6 text-ink"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-heading text-lg font-extrabold text-ink">
                  Share portfolio
                </h3>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close share dialog"
                  className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-canvas text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 rounded-[14px] border-2 border-ink bg-white p-2">
                <span
                  title={url}
                  className="flex-1 truncate px-2 font-mono text-xs text-ink"
                >
                  {url}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border-2 border-ink bg-accent px-3.5 py-2 text-xs font-extrabold whitespace-nowrap text-accent-ink cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>

              {qrDataUrl ? (
                <div className="my-5 flex flex-col items-center">
                  <div className="rounded-[18px] border-2 border-ink bg-surface p-3 shadow-[4px_4px_0_#0A0A0A]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrDataUrl}
                      alt={`QR code for ${url}`}
                      className="h-40 w-40 sm:h-44 sm:w-44"
                    />
                  </div>
                  <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-muted">
                    <QrCode className="h-3.5 w-3.5" />
                    Scan to open on mobile
                  </p>
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={emailShare}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[14px] border-2 border-ink bg-surface-alt px-3 py-2.5 text-xs font-extrabold whitespace-nowrap text-ink hover:opacity-90"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  Email link
                </a>
                <a
                  href={xShare}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[14px] border-2 border-ink bg-ink px-3 py-2.5 text-xs font-extrabold whitespace-nowrap text-surface hover:opacity-90"
                >
                  Share on X
                </a>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Share portfolio"
        title="Share portfolio"
        className={
          iconOnly
            ? "folio-press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
            : "folio-press inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border-2 px-3 text-xs font-extrabold whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
        }
        style={{
          borderColor: borderColor ?? "currentColor",
          backgroundColor: surfaceColor ?? "transparent",
          color: inkColor ?? "inherit",
          boxShadow: borderColor ? `2px 2px 0 ${borderColor}` : undefined,
        }}
      >
        <Share2 className="h-4 w-4 shrink-0" />
        {!iconOnly && <span className="hidden sm:inline">Share</span>}
      </button>
      {modal}
    </>
  );
}
