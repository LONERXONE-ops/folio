"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { SmileMotif } from "@/components/brand/SmileMotif";
import { Bot, CheckCircle2, Terminal, User } from "lucide-react";

interface DemoAction {
  id: string;
  label: string;
  prompt: string;
  assistantReply: string;
  tool: string;
  args: Record<string, unknown>;
  result: string;
  liveOutcome: string;
}

const MCP_DEMO_ACTIONS: DemoAction[] = [
  {
    id: "publish",
    label: "Publish & feature project",
    prompt: "Publish my Kora Mobile Checkout draft and feature it at the top.",
    assistantReply:
      "Done — Kora Mobile Checkout is now live, pinned as your Featured Project, and logged in your Folio activity feed.",
    tool: "publish_project",
    args: { project_id: "proj_kora_2026", featured: true },
    result: '{ "status": "published", "featured": true, "logged": "activity_log (mcp)" }',
    liveOutcome: "Kora Mobile Checkout is live & pinned as Featured.",
  },
  {
    id: "availability",
    label: "Update availability",
    prompt: "I just wrapped a client retainer — set my status to Open to work.",
    assistantReply:
      "Updated! Your hero badge now shows Open to work and your headline mentions Q2 product design sprint availability.",
    tool: "update_profile",
    args: { availability: "open", headline: "Available for Q2 product design sprints" },
    result: '{ "availability": "open", "updated_at": "just now" }',
    liveOutcome: "Availability badge flipped to Open to work.",
  },
  {
    id: "analytics",
    label: "Check weekly stats",
    prompt: "How many people viewed my portfolio this week and where from?",
    assistantReply:
      "You had 412 views from 289 unique visitors over the last 7 days — X was your #1 referrer.",
    tool: "get_analytics",
    args: {},
    result: '{ "viewsLast7Days": 412, "uniqueVisitors": 289, "topReferrer": "x.com" }',
    liveOutcome: "412 views · 289 unique visitors · #1 referrer x.com",
  },
];

export function McpDemo() {
  const [selectedId, setSelectedId] = useState<string>(MCP_DEMO_ACTIONS[0]!.id);
  const current =
    MCP_DEMO_ACTIONS.find((a) => a.id === selectedId) ?? MCP_DEMO_ACTIONS[0]!;

  return (
    <div className="folio-anchor p-4 sm:p-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-surface/25 bg-white/10 px-3 py-1 text-xs font-extrabold text-surface">
          <Bot className="h-3.5 w-3.5 text-accent" />
          Streamable HTTP · /api/mcp
        </div>
        <span className="font-mono text-xs text-surface/80">
          19 scoped read/write tools
        </span>
      </div>

      {/* Prompt selector buttons */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Example AI prompts">
        {MCP_DEMO_ACTIONS.map((action) => {
          const active = action.id === current.id;
          return (
            <button
              key={action.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedId(action.id)}
              className={cn(
                "inline-flex min-h-[44px] items-center rounded-[12px] border-2 px-3 py-2 text-xs font-extrabold whitespace-normal text-left sm:whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                active
                  ? "border-accent bg-accent text-accent-ink"
                  : "border-surface/30 bg-white/5 text-surface hover:bg-white/15"
              )}
            >
              {action.label}
            </button>
          );
        })}
      </div>

      {/* Simulated Example Conversation + Live MCP Call */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-[16px] border border-surface/20 bg-white/5 p-4 lg:col-span-6 space-y-3.5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-surface/75">
            Example conversation (Claude / Cursor)
          </p>

          {/* Freelancer bubble */}
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-surface/30 bg-white/10 text-surface">
              <User className="h-3.5 w-3.5" />
            </span>
            <div className="rounded-[14px] border border-surface/20 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-surface leading-relaxed">
              &ldquo;{current.prompt}&rdquo;
            </div>
          </div>

          {/* AI Assistant bubble */}
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-ink">
              <Bot className="h-3.5 w-3.5" />
            </span>
            <div className="rounded-[14px] border border-surface/20 bg-black/45 px-3.5 py-2.5 text-sm text-surface/95 leading-relaxed">
              {current.assistantReply}
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-emerald-300 px-3 py-2 text-xs font-extrabold text-ink">
            <SmileMotif size={22} className="shrink-0" />
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{current.liveOutcome}</span>
          </div>
        </div>

        <div className="rounded-[16px] border border-surface/20 bg-black/60 p-4 font-mono text-xs text-surface lg:col-span-6 overflow-x-auto flex flex-col justify-between">
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-accent font-bold">
              <Terminal className="h-3.5 w-3.5" />
              <span>POST /api/mcp → tools/call</span>
            </div>
            <pre className="leading-relaxed text-surface/95">
{JSON.stringify(
  {
    jsonrpc: "2.0",
    method: "tools/call",
    params: { name: current.tool, arguments: current.args },
  },
  null,
  2
)}
            </pre>
          </div>
          <div className="mt-3 border-t border-surface/20 pt-2.5 text-emerald-300">
            → {current.result}
          </div>
        </div>
      </div>
    </div>
  );
}
