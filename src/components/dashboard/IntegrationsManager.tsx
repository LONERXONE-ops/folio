"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/FormFields";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Badge } from "@/components/ui/Badge";
import { MCP_TOOLS } from "@/lib/mcp/tool-defs";
import { formatRelativeTime } from "@/lib/utils";
import type { ApiToken } from "@/types/folio";
import {
  AlertCircle,
  Check,
  Copy,
  KeyRound,
  Plus,
  ShieldCheck,
  Terminal,
  Trash2,
} from "lucide-react";

interface IntegrationsManagerProps {
  initialTokens: ApiToken[];
  mcpEndpoint: string;
  llmsTxtUrl: string;
}

export function IntegrationsManager({
  initialTokens,
  mcpEndpoint,
  llmsTxtUrl,
}: IntegrationsManagerProps) {
  const confirm = useConfirm();
  const [tokens, setTokens] = useState<ApiToken[]>(initialTokens);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [revealedToken, setRevealedToken] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function copyText(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(id);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  }

  async function handleCreateToken(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = (await res.json()) as {
        token?: ApiToken;
        rawToken?: string;
        error?: string;
      };
      if (!res.ok || !data.token || !data.rawToken) {
        setError(data.error ?? "Failed to create token.");
        return;
      }
      setTokens((prev) => [data.token!, ...prev]);
      setRevealedToken(data.rawToken);
      setName("");
    } catch {
      setError("Network error.");
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke(token: ApiToken) {
    const ok = await confirm({
      title: `Revoke "${token.name}"?`,
      description:
        "Any AI assistant or MCP client using this token will lose access immediately.",
      confirmLabel: "Revoke token",
      cancelLabel: "Keep token",
      tone: "danger",
    });
    if (!ok) return;
    const res = await fetch(`/api/tokens?id=${encodeURIComponent(token.id)}`, {
      method: "DELETE",
    });
    if (!res.ok) return setError("Could not revoke token.");
    setTokens((prev) =>
      prev.map((t) => (t.id === token.id ? { ...t, revoked: true } : t))
    );
  }

  const tokenPlaceholder = revealedToken ?? "fl_live_YOUR_TOKEN_HERE";

  const claudeCodeCmd = `claude mcp add --transport http folio ${mcpEndpoint} --header "Authorization: Bearer ${tokenPlaceholder}"`;

  const mcpJsonConfig = JSON.stringify(
    {
      mcpServers: {
        folio: {
          url: mcpEndpoint,
          headers: {
            Authorization: `Bearer ${tokenPlaceholder}`,
          },
        },
      },
    },
    null,
    2
  );

  return (
    <div className="space-y-6">
      {/* One-time token reveal banner */}
      {revealedToken && (
        <div
          role="status"
          className="folio-anchor p-5 space-y-3"
        >
          <div className="flex items-center gap-2 text-accent text-xs font-extrabold uppercase tracking-wider">
            <ShieldCheck className="h-4 w-4" />
            Copy your new MCP token now — shown once only
          </div>
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-white/10 p-3">
            <code className="flex-1 break-all font-mono text-xs text-surface">
              {revealedToken}
            </code>
            <Button
              variant="accent"
              size="sm"
              onClick={() => copyText("raw-token", revealedToken)}
            >
              {copiedKey === "raw-token" ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedKey === "raw-token" ? "Copied" : "Copy token"}
            </Button>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[14px] border-2 border-ink bg-red-100 px-4 py-3 text-sm font-bold text-red-950"
        >
          <AlertCircle className="h-4 w-4 text-red-700" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12 items-start min-w-0">
        {/* Token management */}
        <Card className="lg:col-span-6 min-w-0 space-y-5">
          <div>
            <h2 className="font-heading text-xl font-extrabold text-ink">
              Personal MCP API tokens
            </h2>
            <p className="mt-1 text-sm text-muted">
              Tokens are stored hashed, scoped only to your portfolio, rate-limited, and
              every MCP call is logged in Activity.
            </p>
          </div>

          <form onSubmit={handleCreateToken} className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-0 basis-48">
              <Label htmlFor="tok-name">Token label</Label>
              <Input
                id="tok-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Claude Desktop, Cursor, Laptop"
                required
              />
            </div>
            <Button type="submit" variant="accent" disabled={creating}>
              <Plus className="h-4 w-4" />
              {creating ? "Generating..." : "Create token"}
            </Button>
          </form>

          {tokens.length === 0 ? (
            <p className="rounded-[14px] border-2 border-dashed border-ink/40 p-4 text-xs text-muted">
              No tokens yet. Create one above to connect Claude, Cursor, or any MCP
              client.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {tokens.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-3 rounded-[14px] border-2 border-ink bg-white px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <KeyRound className="h-3.5 w-3.5 shrink-0 text-ink" />
                      <span className="font-heading text-sm font-extrabold truncate">
                        {t.name}
                      </span>
                      <Badge tone={t.revoked ? "muted" : "success"}>
                        {t.revoked ? "Revoked" : "Active"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-muted">
                      {t.token_prefix}•••• ·{" "}
                      {t.last_used_at
                        ? `Used ${formatRelativeTime(t.last_used_at)}`
                        : "Never used"}
                    </p>
                  </div>
                  {!t.revoked && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRevoke(t)}
                      aria-label={`Revoke ${t.name}`}
                    >
                      <Trash2 className="h-4 w-4 text-red-700" />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Copy-paste setup instructions */}
        <Card className="lg:col-span-6 min-w-0 space-y-5">
          <div>
            <h2 className="font-heading text-xl font-extrabold text-ink">
              Connect Claude, Cursor & MCP clients
            </h2>
            <p className="mt-1 text-sm text-muted">
              Streamable HTTP endpoint:{" "}
              <code className="font-mono font-bold text-ink break-all">{mcpEndpoint}</code>
            </p>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <Label className="mb-0 flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5" />
                Claude Code (CLI)
              </Label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => copyText("claude-cli", claudeCodeCmd)}
              >
                {copiedKey === "claude-cli" ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedKey === "claude-cli" ? "Copied" : "Copy"}
              </Button>
            </div>
            <pre className="overflow-x-auto rounded-[14px] border-2 border-ink bg-ink p-3.5 font-mono text-xs text-surface">
              <code>{claudeCodeCmd}</code>
            </pre>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <Label className="mb-0">Claude Desktop / Cursor / MCP JSON</Label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => copyText("mcp-json", mcpJsonConfig)}
              >
                {copiedKey === "mcp-json" ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedKey === "mcp-json" ? "Copied" : "Copy"}
              </Button>
            </div>
            <pre className="overflow-x-auto rounded-[14px] border-2 border-ink bg-ink p-3.5 font-mono text-xs text-surface">
              <code>{mcpJsonConfig}</code>
            </pre>
          </div>

          <div className="rounded-[14px] border-2 border-ink bg-surface-alt p-3.5 text-xs">
            <p className="font-bold text-ink">Public buyer AI summary (llms.txt)</p>
            <p className="mt-1 font-mono text-muted break-all">{llmsTxtUrl}</p>
          </div>
        </Card>
      </div>

      {/* Tool capabilities directory */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-lg font-extrabold text-ink">
              Available MCP tools ({MCP_TOOLS.length})
            </h2>
            <p className="text-xs text-muted">
              Destructive tools (<code className="font-mono">delete_project</code>,{" "}
              <code className="font-mono">unpublish_project</code>) require{" "}
              <code className="font-mono">confirm: true</code>.
            </p>
          </div>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {MCP_TOOLS.map((tool) => (
            <div
              key={tool.name}
              className="rounded-[14px] border-2 border-ink bg-white p-3.5"
            >
              <p className="font-mono text-xs font-extrabold text-ink">
                {tool.name}
              </p>
              <p className="mt-1 text-xs text-muted">{tool.description}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
