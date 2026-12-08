import * as React from "react";

interface RichMarkdownProps {
  content: string;
  inkColor?: string;
  mutedColor?: string;
  accentColor?: string;
  borderColor?: string;
  className?: string;
}

function isSafeLinkHref(raw: string): boolean {
  const trimmed = raw.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("mailto:")
  );
}

/**
 * Renders safe inline Markdown tokens (**bold**, *italic*, `code`, [label](https://...))
 * using pure React nodes (zero raw HTML injection).
 */
function renderInline(
  text: string,
  accentColor: string,
  inkColor: string
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRe =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key++} className="font-extrabold" style={{ color: inkColor }}>
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key++}
          className="rounded-md border border-current/20 bg-black/5 px-1.5 py-0.5 font-mono text-[0.88em] font-semibold"
          style={{ color: inkColor }}
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && isSafeLinkHref(linkMatch[2]!)) {
        const href = linkMatch[2]!.trim();
        nodes.push(
          <a
            key={key++}
            href={href}
            target={href.startsWith("http") ? "_blank" : undefined}
            rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
            className="font-bold underline decoration-2 underline-offset-2 hover:opacity-80"
            style={{ color: inkColor, textDecorationColor: accentColor }}
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    }

    lastIndex = tokenRe.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

/**
 * Safe Studio Block Markdown Renderer for long-form case studies.
 * Supports headings (## / ###), bullet/numbered lists, blockquotes, bold, italic,
 * inline code, and verified https:// or mailto: links.
 */
export function RichMarkdown({
  content,
  inkColor = "var(--folio-ink)",
  mutedColor = "var(--folio-muted)",
  accentColor = "var(--folio-accent)",
  borderColor = "var(--folio-border)",
  className = "",
}: RichMarkdownProps) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const rawLine = lines[i]!;
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Heading ### or ##
    if (trimmed.startsWith("### ")) {
      blocks.push(
        <h4
          key={blockKey++}
          className="font-heading text-base font-extrabold pt-1"
          style={{ color: inkColor }}
        >
          {renderInline(trimmed.slice(4), accentColor, inkColor)}
        </h4>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
      const headingText = trimmed.replace(/^#{1,2}\s+/, "");
      blocks.push(
        <h3
          key={blockKey++}
          className="font-heading text-lg font-extrabold pt-1"
          style={{ color: inkColor }}
        >
          {renderInline(headingText, accentColor, inkColor)}
        </h3>
      );
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i]!.trim().startsWith("> ")) {
        quoteLines.push(lines[i]!.trim().slice(2));
        i++;
      }
      blocks.push(
        <blockquote
          key={blockKey++}
          className="rounded-r-xl border-l-4 px-4 py-2.5 text-sm italic leading-relaxed"
          style={{
            borderColor: accentColor,
            backgroundColor: "rgba(10,10,10,0.04)",
            color: inkColor,
          }}
        >
          {renderInline(quoteLines.join(" "), accentColor, inkColor)}
        </blockquote>
      );
      continue;
    }

    // Unordered list (- or *)
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i]!.trim())) {
        items.push(lines[i]!.trim().replace(/^[-*]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul key={blockKey++} className="space-y-1.5 pl-1 text-sm sm:text-[15px] leading-relaxed">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5" style={{ color: mutedColor }}>
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: accentColor }}
              />
              <span className="min-w-0">
                {renderInline(item, accentColor, inkColor)}
              </span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1. 2. ...)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i]!.trim())) {
        items.push(lines[i]!.trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol key={blockKey++} className="space-y-1.5 pl-1 text-sm sm:text-[15px] leading-relaxed">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5" style={{ color: mutedColor }}>
              <span
                className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border font-mono text-[10px] font-extrabold tabular-nums"
                style={{
                  borderColor,
                  color: inkColor,
                }}
              >
                {idx + 1}
              </span>
              <span className="min-w-0">
                {renderInline(item, accentColor, inkColor)}
              </span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i]!.trim() !== "" &&
      !/^(#{1,3}\s+|>\s+|[-*]\s+|\d+\.\s+)/.test(lines[i]!.trim())
    ) {
      paraLines.push(lines[i]!.trim());
      i++;
    }
    blocks.push(
      <p
        key={blockKey++}
        className="text-sm sm:text-[15px] leading-relaxed"
        style={{ color: mutedColor }}
      >
        {renderInline(paraLines.join(" "), accentColor, inkColor)}
      </p>
    );
  }

  return <div className={`space-y-3 ${className}`}>{blocks}</div>;
}
