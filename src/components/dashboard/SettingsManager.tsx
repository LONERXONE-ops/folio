"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/FormFields";
import { AlertCircle, CheckCircle2, LogOut, Save, Trash2 } from "lucide-react";

interface SettingsManagerProps {
  initialUsername: string;
  email: string;
  initialPublicMcp: boolean;
}

export function SettingsManager({
  initialUsername,
  email,
  initialPublicMcp,
}: SettingsManagerProps) {
  const router = useRouter();
  const [username, setUsername] = useState(initialUsername);
  const [publicMcp, setPublicMcp] = useState(initialPublicMcp);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username !== initialUsername ? username : undefined,
          public_mcp_enabled: publicMcp,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMsg({ type: "err", text: data.error ?? "Failed to update settings." });
        return;
      }
      setMsg({ type: "ok", text: "Settings saved." });
      router.refresh();
    } catch {
      setMsg({ type: "err", text: "Network error." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount() {
    if (confirmDelete !== "DELETE") {
      setMsg({ type: "err", text: 'Type "DELETE" to confirm account deletion.' });
      return;
    }
    setDeleting(true);
    setMsg(null);
    try {
      const res = await fetch("/api/settings", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE" }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setMsg({ type: "err", text: data.error ?? "Could not delete account." });
        setDeleting(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setMsg({ type: "err", text: "Network error." });
      setDeleting(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {msg && (
        <div
          role={msg.type === "err" ? "alert" : "status"}
          className={`flex items-center gap-2 rounded-[14px] border-2 border-ink px-4 py-3 text-sm font-bold ${
            msg.type === "ok"
              ? "bg-emerald-200 text-ink"
              : "bg-red-100 text-red-950"
          }`}
        >
          {msg.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-700" />
          )}
          <span>{msg.text}</span>
        </div>
      )}

      <Card>
        <h2 className="font-heading text-xl font-extrabold mb-4">
          Account & public URL
        </h2>
        <form onSubmit={saveSettings} className="space-y-4">
          <div>
            <Label htmlFor="set-email">Account email (read-only)</Label>
            <Input
              id="set-email"
              value={email}
              readOnly
              disabled
              className="bg-surface-alt text-muted cursor-not-allowed"
            />
          </div>

          <div>
            <Label htmlFor="set-username">Username</Label>
            <div className="flex items-stretch">
              <span className="inline-flex items-center rounded-l-[14px] border-2 border-r-0 border-ink bg-surface-alt px-3 text-sm font-bold text-muted">
                folio /
              </span>
              <Input
                id="set-username"
                value={username}
                onChange={(e) =>
                  setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))
                }
                className="rounded-l-none"
                required
              />
            </div>
            <p className="mt-1 text-xs text-muted">
              Changing your username updates your public URL immediately.
            </p>
          </div>

          <label className="flex items-start gap-3 rounded-[14px] border-2 border-ink bg-white p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={publicMcp}
              onChange={(e) => setPublicMcp(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-ink"
            />
            <span>
              <span className="block text-sm font-bold text-ink">
                Enable machine-readable llms.txt & public AI summary
              </span>
              <span className="mt-0.5 block text-xs text-muted">
                Exposes <code className="font-mono">/{username}/llms.txt</code> so buyer
                AI agents can read your published projects, skills, and services.
              </span>
            </span>
          </label>

          <div className="pt-2 flex justify-end">
            <Button type="submit" variant="accent" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save settings"}
            </Button>
          </div>
        </form>
      </Card>

      {/* Sign out — neutral secondary action, NOT destructive red (VIXEN onboarding-settings rule) */}
      <Card compact className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-heading text-base font-extrabold">Session</h3>
          <p className="text-xs text-muted">Sign out of Folio on this browser.</p>
        </div>
        <form action="/auth/signout" method="post">
          <Button type="submit" variant="secondary">
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </form>
      </Card>

      {/* Danger zone — destructive red reserved strictly for permanent deletion */}
      <Card className="border-red-700">
        <h3 className="font-heading text-lg font-extrabold text-red-900">
          Delete account
        </h3>
        <p className="mt-1 text-sm text-muted">
          Permanently deletes your portfolio, projects, messages, analytics, and MCP
          tokens. This cannot be undone.
        </p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <Label htmlFor="delete-confirm">Type DELETE to confirm</Label>
            <Input
              id="delete-confirm"
              value={confirmDelete}
              onChange={(e) => setConfirmDelete(e.target.value)}
              placeholder="DELETE"
            />
          </div>
          <Button
            type="button"
            variant="danger"
            disabled={confirmDelete !== "DELETE" || deleting}
            onClick={handleDeleteAccount}
          >
            <Trash2 className="h-4 w-4" />
            {deleting ? "Deleting..." : "Delete account"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
