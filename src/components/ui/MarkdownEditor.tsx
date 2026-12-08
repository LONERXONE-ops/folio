"use client";

import * as React from "react";
import { Textarea } from "@/components/ui/FormFields";
import { RichMarkdown } from "@/components/ui/RichMarkdown";
import { cn } from "@/lib/utils";
import {
  Bold,
  Code,
  Eye,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pencil,
  Quote,
} from "lucide-react";

interface MarkdownEditorProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
}

/**
 * Studio Block Rich Case Study Markdown Editor:
 * - Formatting toolbar (Heading, Bold, Italic, Lists, Quote, Code, Link)
 * - Instant Write / Preview toggle using the exact safe RichMarkdown renderer
 */
export function MarkdownEditor({
  id,
  value,
  onChange,
  placeholder,
  rows = 4,
}: MarkdownEditorProps) {
  const [preview, setPreview] = React.useState(false);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

  function applyFormat(
    prefix: string,
    suffix = "",
    fallbackText = "text"
  ) {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${prefix}${fallbackText}${suffix}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || fallbackText;
    const next =
      value.slice(0, start) + prefix + selected + suffix + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + prefix.length;
      el.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  }

  const tools = [
    {
      label: "Heading",
      icon: Heading2,
      action: () => applyFormat("## ", "", "Section heading"),
    },
    {
      label: "Bold",
      icon: Bold,
      action: () => applyFormat("**", "**", "bold text"),
    },
    {
      label: "Italic",
      icon: Italic,
      action: () => applyFormat("*", "*", "italic text"),
    },
    {
      label: "Bullet list",
      icon: List,
      action: () => applyFormat("\n- ", "", "Key insight"),
    },
    {
      label: "Numbered list",
      icon: ListOrdered,
      action: () => applyFormat("\n1. ", "", "Step one"),
    },
    {
      label: "Quote",
      icon: Quote,
      action: () => applyFormat("\n> ", "", "Client quote or takeaway"),
    },
    {
      label: "Inline code",
      icon: Code,
      action: () => applyFormat("`", "`", "metric"),
    },
    {
      label: "Link",
      icon: Link2,
      action: () => applyFormat("[", "](https://example.com)", "Link label"),
    },
  ];

  return (
    <div className="rounded-[14px] border-2 border-ink bg-surface overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink bg-surface-alt px-2.5 py-1.5">
        <div className="flex flex-wrap items-center gap-1">
          {tools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.label}
                type="button"
                title={tool.label}
                aria-label={tool.label}
                disabled={preview}
                onClick={tool.action}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-ink hover:border-ink hover:bg-surface disabled:opacity-40 cursor-pointer transition-colors"
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 rounded-lg border-2 border-ink bg-surface p-0.5">
          <button
            type="button"
            onClick={() => setPreview(false)}
            aria-pressed={!preview}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-[11px] font-extrabold cursor-pointer",
              !preview ? "bg-ink text-surface" : "text-ink hover:bg-surface-alt"
            )}
          >
            <Pencil className="h-3 w-3" />
            Write
          </button>
          <button
            type="button"
            onClick={() => setPreview(true)}
            aria-pressed={preview}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-[11px] font-extrabold cursor-pointer",
              preview ? "bg-ink text-surface" : "text-ink hover:bg-surface-alt"
            )}
          >
            <Eye className="h-3 w-3" />
            Preview
          </button>
        </div>
      </div>

      {preview ? (
        <div className="min-h-[112px] bg-white p-4">
          {value.trim() ? (
            <RichMarkdown content={value} />
          ) : (
            <p className="text-xs italic text-muted">
              Nothing written yet — switch back to Write to add formatted notes.
            </p>
          )}
        </div>
      ) : (
        <Textarea
          ref={textareaRef}
          id={id}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="border-0 rounded-none focus-visible:ring-0 focus-visible:ring-offset-0"
        />
      )}
    </div>
  );
}
