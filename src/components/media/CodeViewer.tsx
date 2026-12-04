"use client";

import { useEffect, useState } from "react";
import type { MediaViewerProps } from "./types";
import { ArrowUpRight, Check, Code2, Copy, GitBranch, Maximize2, Star } from "lucide-react";

/**
 * Syntax-highlighted code snippet viewer powered by Shiki (loaded dynamically
 * client-side with instant accessible <pre><code> fallback), plus copy button
 * and optional GitHub repository card.
 */
export function CodeViewer({
  item,
  palette,
  accent,
  accentInk,
  cardStyle,
  inLightbox = false,
  onOpenLightbox,
}: MediaViewerProps) {
  const language =
    (typeof item.metadata?.language === "string" && item.metadata.language.trim()) ||
    "typescript";
  const code =
    (typeof item.metadata?.code === "string" && item.metadata.code) || "";
  const filename =
    (typeof item.metadata?.filename === "string" && item.metadata.filename.trim()) ||
    item.alt_text ||
    `snippet.${language}`;

  const githubRepo =
    item.metadata?.github_repo &&
    typeof item.metadata.github_repo === "object" &&
    "owner" in item.metadata.github_repo &&
    "name" in item.metadata.github_repo
      ? item.metadata.github_repo
      : null;

  const [highlightedHtml, setHighlightedHtml] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!code) return;
    let cancelled = false;
    async function highlight() {
      try {
        const { codeToHtml } = await import("shiki");
        const html = await codeToHtml(code, {
          lang: language.toLowerCase(),
          theme: "github-dark-default",
        });
        if (!cancelled) setHighlightedHtml(html);
      } catch {
        // Fallback plain code block stays cleanly rendered
      }
    }
    void highlight();
    return () => {
      cancelled = true;
    };
  }, [code, language]);

  async function handleCopy() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <div
      className="overflow-hidden"
      style={
        inLightbox
          ? {
              backgroundColor: "#0A0A0A",
              color: "#F5F5F2",
              border: `2px solid ${palette.border}`,
              borderRadius: "22px",
            }
          : {
              ...cardStyle,
              backgroundColor: "#0A0A0A",
              color: "#F5F5F2",
            }
      }
    >
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: accent, color: accentInk }}
          >
            <Code2 className="h-4 w-4" />
          </span>
          <span className="truncate font-mono text-xs font-bold text-surface">
            {filename}
          </span>
          <span className="rounded-full border border-white/25 bg-white/10 px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-surface">
            {language}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {code && (
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy code snippet"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-2.5 py-1 text-xs font-bold text-surface hover:bg-white/20 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </>
              )}
            </button>
          )}
          {!inLightbox && onOpenLightbox && (
            <button
              type="button"
              onClick={onOpenLightbox}
              aria-label="Expand code snippet"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-surface hover:bg-white/20 cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Syntax highlighted code */}
      {code && (
        <div className="max-h-[460px] overflow-auto p-4 font-mono text-xs sm:text-[13px] leading-relaxed">
          {highlightedHtml ? (
            <div
              className="[&>pre]:!bg-transparent [&>pre]:!m-0 [&>pre]:!p-0"
              dangerouslySetInnerHTML={{ __html: highlightedHtml }}
            />
          ) : (
            <pre className="m-0 whitespace-pre text-surface/95">
              <code>{code}</code>
            </pre>
          )}
        </div>
      )}

      {/* Optional GitHub Repo Card */}
      {githubRepo && (
        <a
          href={githubRepo.url || item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-wrap items-center justify-between gap-3 border-t border-white/15 bg-white/5 px-4 py-3.5 transition-colors hover:bg-white/10"
        >
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 font-mono text-xs font-extrabold text-surface">
              <GitBranch className="h-3.5 w-3.5 text-accent" />
              <span>
                {githubRepo.owner}/{githubRepo.name}
              </span>
            </p>
            {githubRepo.description && (
              <p className="mt-0.5 truncate text-xs text-surface/75">
                {githubRepo.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3 text-xs font-bold text-surface">
            {typeof githubRepo.stars === "number" && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Star className="h-3.5 w-3.5 text-accent" />
                {githubRepo.stars.toLocaleString()}
              </span>
            )}
            {githubRepo.language && (
              <span className="rounded-full border border-white/25 px-2 py-0.5 text-[11px]">
                {githubRepo.language}
              </span>
            )}
            <ArrowUpRight className="h-4 w-4 shrink-0" />
          </div>
        </a>
      )}

      {item.caption && !inLightbox && (
        <p className="border-t border-white/15 px-4 py-2.5 text-xs text-surface/80">
          {item.caption}
        </p>
      )}
    </div>
  );
}
