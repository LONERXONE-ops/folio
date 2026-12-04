"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/FormFields";
import type { ExtraContact } from "@/types/folio";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  KeyRound,
  LogOut,
  Mail,
  Plus,
  Save,
  Trash2,
} from "lucide-react";

interface SettingsManagerProps {
  initialUsername: string;
  email: string;
  initialContactEmail: string;
  initialContactFormEnabled: boolean;
  initialExtraContacts: ExtraContact[];
  initialShowViews: boolean;
  initialPublicMcp: boolean;
}

export function SettingsManager({
  initialUsername,
  email,
  initialContactEmail,
  initialContactFormEnabled,
  initialExtraContacts,
  initialShowViews,
  initialPublicMcp,
}: SettingsManagerProps) {
  const router = useRouter();
  const [username, setUsername] = useState(initialUsername);
  const [contactEmail, setContactEmail] = useState(initialContactEmail || email);
  const [contactFormEnabled, setContactFormEnabled] = useState(
    initialContactFormEnabled
  );
  const [extraContacts, setExtraContacts] = useState<ExtraContact[]>(
    initialExtraContacts
  );
  const [showViews, setShowViews] = useState(initialShowViews);
  const [publicMcp, setPublicMcp] = useState(initialPublicMcp);
  const [saving, setSaving] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changingPw, setChangingPw] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setChangingPw(true);
    setMsg(null);
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      });
      if (error) {
        setMsg({
          type: "err",
          text: error.message ?? "Could not change password.",
        });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setMsg({ type: "ok", text: "Password updated." });
    } catch {
      setMsg({ type: "err", text: "Network error changing password." });
    } finally {
      setChangingPw(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  function addExtraContact() {
    setExtraContacts((prev) => [...prev, { label: "", value: "", url: "" }]);
  }

  function updateExtraContact(
    idx: number,
    field: keyof ExtraContact,
    val: string
  ) {
    setExtraContacts((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
    );
  }

  function removeExtraContact(idx: number) {
    setExtraContacts((prev) => prev.filter((_, i) => i !== idx));
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const cleanContacts = extraContacts
        .filter((c) => c.label.trim() && c.value.trim())
        .map((c) => ({
          label: c.label.trim(),
          value: c.value.trim(),
          url: c.url?.trim() || "",
        }));

      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username !== initialUsername ? username : undefined,
          contact_email: contactEmail.trim(),
          contact_form_enabled: contactFormEnabled,
          extra_contacts: cleanContacts,
          show_views: showViews,
          public_mcp_enabled: publicMcp,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMsg({ type: "err", text: data.error ?? "Failed to update settings." });
        return;
      }
      setExtraContacts(cleanContacts);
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

      <form onSubmit={saveSettings} className="space-y-6">
        {/* Account & Public URL */}
        <Card className="space-y-4">
          <h2 className="font-heading text-xl font-extrabold">
            Account &amp; public link
          </h2>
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
        </Card>

        {/* Contact Options: Email by default + Optional extra forms of contact */}
        <Card className="space-y-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-accent text-accent-ink">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-heading text-xl font-extrabold">
                Contact options
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Buyers reach you by email by default. Optionally add other ways for
                clients to contact or book you.
              </p>
            </div>
          </div>

          <div>
            <Label htmlFor="set-contact-email">Public contact email</Label>
            <Input
              id="set-contact-email"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="hello@yourstudio.com"
            />
            <p className="mt-1 text-xs text-muted">
              Shown as a direct email option in your Contact section alongside the form.
            </p>
          </div>

          <label className="flex items-start gap-3 rounded-[14px] border-2 border-ink bg-white p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={contactFormEnabled}
              onChange={(e) => setContactFormEnabled(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-ink"
            />
            <span>
              <span className="block text-sm font-bold text-ink">
                Enable built-in email contact form
              </span>
              <span className="mt-0.5 block text-xs text-muted">
                Buyers can message you directly from your portfolio without creating an
                account. Messages go to your Folio inbox and email.
              </span>
            </span>
          </label>

          {/* Other forms of contact */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Label className="mb-0">Other forms of contact (optional)</Label>
                <p className="text-xs text-muted">
                  Add a booking calendar, LinkedIn, X DM, Telegram, Discord, or studio
                  phone.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={addExtraContact}
              >
                <Plus className="h-3.5 w-3.5" />
                Add contact method
              </Button>
            </div>

            {extraContacts.length === 0 ? (
              <p className="rounded-[14px] border-2 border-dashed border-ink/35 px-4 py-3 text-xs text-muted">
                Only email contact is active right now. Click &ldquo;Add contact
                method&rdquo; if you want to offer another way to reach you.
              </p>
            ) : (
              <div className="space-y-3">
                {extraContacts.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-[14px] border-2 border-ink bg-white p-3.5 space-y-2.5"
                  >
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <div>
                        <Label htmlFor={`ec-label-${idx}`}>Channel label</Label>
                        <Input
                          id={`ec-label-${idx}`}
                          value={item.label}
                          onChange={(e) =>
                            updateExtraContact(idx, "label", e.target.value)
                          }
                          placeholder="Calendly, LinkedIn, X DM, Phone"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor={`ec-val-${idx}`}>Handle or display text</Label>
                        <Input
                          id={`ec-val-${idx}`}
                          value={item.value}
                          onChange={(e) =>
                            updateExtraContact(idx, "value", e.target.value)
                          }
                          placeholder="cal.com/maya-lin or @mayalin"
                          required
                        />
                      </div>
                    </div>
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <Label htmlFor={`ec-url-${idx}`}>
                          Clickable link URL (optional)
                        </Label>
                        <Input
                          id={`ec-url-${idx}`}
                          value={item.url ?? ""}
                          onChange={(e) =>
                            updateExtraContact(idx, "url", e.target.value)
                          }
                          placeholder="https://cal.com/maya-lin"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label="Remove contact method"
                        onClick={() => removeExtraContact(idx)}
                      >
                        <Trash2 className="h-4 w-4 text-red-700" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Visibility & Views Counter */}
        <Card className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-surface-alt text-ink">
              <Eye className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-heading text-xl font-extrabold">
                Public portfolio visibility
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Control whether visitors see your live view count and machine-readable
                summary.
              </p>
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-[14px] border-2 border-ink bg-white p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showViews}
              onChange={(e) => setShowViews(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-ink"
            />
            <span>
              <span className="block text-sm font-bold text-ink">
                Show public views section on my portfolio
              </span>
              <span className="mt-0.5 block text-xs text-muted">
                Displays how many times your portfolio has been viewed. Turn this off
                anytime to keep view counts private to your dashboard.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-3 rounded-[14px] border-2 border-ink bg-white p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={publicMcp}
              onChange={(e) => setPublicMcp(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-ink"
            />
            <span>
              <span className="block text-sm font-bold text-ink">
                Enable machine-readable llms.txt &amp; public AI summary
              </span>
              <span className="mt-0.5 block text-xs text-muted">
                Exposes <code className="font-mono">/{username}/llms.txt</code> so buyer
                AI agents can read your published projects, skills, and services.
              </span>
            </span>
          </label>

          <div className="pt-2 flex justify-end">
            <Button type="submit" variant="accent" size="lg" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save settings"}
            </Button>
          </div>
        </Card>
      </form>

      {/* Change password */}
      <Card className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-surface-alt text-ink">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-heading text-lg font-extrabold">Change password</h3>
            <p className="text-xs text-muted">
              Update your email &amp; password sign-in credentials.
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-3.5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <Label htmlFor="cur-pw">Current password</Label>
              <Input
                id="cur-pw"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="new-pw">New password (min 8 chars)</Label>
              <Input
                id="new-pw"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="secondary" disabled={changingPw}>
              {changingPw ? "Updating..." : "Update password"}
            </Button>
          </div>
        </form>
      </Card>

      {/* Sign out — neutral secondary action */}
      <Card compact className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-heading text-base font-extrabold">Session</h3>
          <p className="text-xs text-muted">Sign out of Folio on this browser.</p>
        </div>
        <Button
          type="button"
          variant="secondary"
          disabled={signingOut}
          onClick={handleSignOut}
        >
          <LogOut className="h-4 w-4" />
          {signingOut ? "Signing out..." : "Sign out"}
        </Button>
      </Card>

      {/* Danger zone — destructive red reserved strictly for permanent deletion */}
      <Card className="border-red-700">
        <h3 className="font-heading text-lg font-extrabold text-red-900">
          Delete account
        </h3>
        <p className="mt-1 text-sm text-muted">
          Permanently deletes your portfolio, projects, Cloudinary media assets,
          messages, analytics, and MCP tokens. This cannot be undone.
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
