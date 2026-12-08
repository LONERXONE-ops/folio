"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input, Label, PrefixedInput } from "@/components/ui/FormFields";
import { useToast } from "@/components/ui/ToastProvider";
import { useUnsavedChanges } from "@/hooks/useUnsavedChanges";
import { getSiteHost } from "@/lib/utils";
import { PLANS, type PlanTier } from "@/lib/plans";
import type { ExtraContact } from "@/types/folio";
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  Eye,
  Globe,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  MailCheck,
  Plus,
  RefreshCw,
  Save,
  Send,
  Trash2,
} from "lucide-react";

interface SettingsManagerProps {
  initialUsername: string;
  email: string;
  emailVerified: boolean;
  initialContactEmail: string;
  initialContactFormEnabled: boolean;
  initialExtraContacts: ExtraContact[];
  initialShowViews: boolean;
  initialPublicMcp: boolean;
  initialPlan?: PlanTier;
  initialCustomDomain?: string;
  initialCustomDomainVerified?: boolean;
}

export function SettingsManager({
  initialUsername,
  email,
  emailVerified,
  initialContactEmail,
  initialContactFormEnabled,
  initialExtraContacts,
  initialShowViews,
  initialPublicMcp,
  initialPlan = "free",
  initialCustomDomain = "",
  initialCustomDomainVerified = false,
}: SettingsManagerProps) {
  const router = useRouter();
  const toast = useToast();

  const [username, setUsername] = useState(initialUsername);
  const [usernameStatus, setUsernameStatus] = useState<
    "current" | "idle" | "checking" | "available" | "taken"
  >("current");
  const [usernameMsg, setUsernameMsg] = useState<string | null>(null);
  const siteHost = getSiteHost();

  useEffect(() => {
    const clean = username.trim().toLowerCase();
    if (clean === initialUsername.trim().toLowerCase()) {
      setUsernameStatus("current");
      setUsernameMsg(null);
      return;
    }
    if (clean.length < 3) {
      setUsernameStatus("idle");
      setUsernameMsg("Username must be at least 3 characters.");
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setUsernameStatus("checking");
      try {
        const res = await fetch(
          `/api/username/check?username=${encodeURIComponent(clean)}`,
          { signal: controller.signal }
        );
        const data = (await res.json()) as {
          available: boolean;
          reason?: string | null;
        };
        if (data.available) {
          setUsernameStatus("available");
          setUsernameMsg(`${siteHost}${clean} is available.`);
        } else {
          setUsernameStatus("taken");
          setUsernameMsg(data.reason ?? "That username is already taken.");
        }
      } catch {
        // Ignore abort
      }
    }, 280);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [username, initialUsername, siteHost]);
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

  // Account email change & verification
  const [newAccountEmail, setNewAccountEmail] = useState("");
  const [changingEmail, setChangingEmail] = useState(false);
  const [sendingVerification, setSendingVerification] = useState(false);

  // Password change
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changingPw, setChangingPw] = useState(false);

  // Session & delete
  const [signingOut, setSigningOut] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState("");
  const [deleting, setDeleting] = useState(false);

  // Plan & custom domain
  const isPro = initialPlan === "pro";
  const [customDomain, setCustomDomain] = useState(initialCustomDomain);
  const [domainVerified, setDomainVerified] = useState(initialCustomDomainVerified);
  const [domainBusy, setDomainBusy] = useState<"save" | "verify" | "remove" | null>(
    null
  );

  async function handleDomainAction(action: "save" | "verify" | "remove") {
    setDomainBusy(action);
    try {
      const res = await fetch("/api/domains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          domain: action === "remove" ? undefined : customDomain,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        domain?: string | null;
        verified?: boolean;
        detail?: string;
      };
      if (!res.ok) {
        toast.error(data.error ?? "Custom domain update failed.");
        return;
      }
      if (action === "remove") {
        setCustomDomain("");
        setDomainVerified(false);
        toast.success("Custom domain removed.");
      } else if (action === "save") {
        setCustomDomain(data.domain ?? "");
        setDomainVerified(false);
        toast.success("Custom domain saved! Add your DNS record and click Verify DNS.");
      } else {
        setDomainVerified(Boolean(data.verified));
        if (data.verified) {
          toast.success(data.detail ?? "Custom domain verified!");
        } else {
          toast.error(data.detail ?? "DNS record not detected yet.");
        }
      }
      router.refresh();
    } catch {
      toast.error("Network error updating custom domain.");
    } finally {
      setDomainBusy(null);
    }
  }

  // Track saved snapshot for unsaved-changes guard
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify({
      username: initialUsername,
      contactEmail: initialContactEmail || email,
      contactFormEnabled: initialContactFormEnabled,
      extraContacts: initialExtraContacts,
      showViews: initialShowViews,
      publicMcp: initialPublicMcp,
    })
  );

  const isDirty = useMemo(() => {
    const current = JSON.stringify({
      username,
      contactEmail,
      contactFormEnabled,
      extraContacts,
      showViews,
      publicMcp,
    });
    return current !== savedSnapshot;
  }, [
    username,
    contactEmail,
    contactFormEnabled,
    extraContacts,
    showViews,
    publicMcp,
    savedSnapshot,
  ]);

  useUnsavedChanges(isDirty);

  async function handleResendVerification() {
    setSendingVerification(true);
    try {
      const { error } = await authClient.sendVerificationEmail({
        email,
        callbackURL: `${window.location.origin}/dashboard/settings`,
      });
      if (error) {
        toast.error(error.message ?? "Could not send verification email.");
        return;
      }
      toast.success("Verification email sent! Check your inbox.");
    } catch {
      toast.error("Network error sending verification email.");
    } finally {
      setSendingVerification(false);
    }
  }

  async function handleChangeEmail(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newAccountEmail.trim();
    if (!trimmed || trimmed.toLowerCase() === email.toLowerCase()) {
      toast.error("Enter a different email address.");
      return;
    }
    setChangingEmail(true);
    try {
      const { error } = await authClient.changeEmail({
        newEmail: trimmed,
        callbackURL: `${window.location.origin}/dashboard/settings`,
      });
      if (error) {
        toast.error(error.message ?? "Could not start email change.");
        return;
      }
      setNewAccountEmail("");
      toast.success("Confirmation link sent! Check your inbox to confirm your new email.");
    } catch {
      toast.error("Network error requesting email change.");
    } finally {
      setChangingEmail(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setChangingPw(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      });
      if (error) {
        toast.error(error.message ?? "Could not change password.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password updated!");
    } catch {
      toast.error("Network error changing password.");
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
        toast.error(data.error ?? "Failed to update settings.");
        return;
      }
      setExtraContacts(cleanContacts);
      setSavedSnapshot(
        JSON.stringify({
          username,
          contactEmail: contactEmail.trim(),
          contactFormEnabled,
          extraContacts: cleanContacts,
          showViews,
          publicMcp,
        })
      );
      toast.success("Settings saved!");
      router.refresh();
    } catch {
      toast.error("Network error saving settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount() {
    if (confirmDelete !== "DELETE") {
      toast.error('Type "DELETE" to confirm account deletion.');
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch("/api/settings", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE" }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        toast.error(data.error ?? "Could not delete account.");
        setDeleting(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Network error deleting account.");
      setDeleting(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {isDirty && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-[14px] border-2 border-ink bg-amber-100 px-4 py-2.5 text-xs font-bold text-ink"
        >
          <span>You have unsaved settings changes.</span>
          <span className="font-mono uppercase tracking-wider">Unsaved</span>
        </div>
      )}

      <form onSubmit={saveSettings} className="space-y-6">
        {/* Public link */}
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-xl font-extrabold">
              Public link &amp; username
            </h2>
            <Badge tone={emailVerified ? "success" : "accent"}>
              {emailVerified ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Email verified
                </>
              ) : (
                "Email unverified"
              )}
            </Badge>
          </div>

          <div className="space-y-2.5">
            <Label htmlFor="set-username">Username</Label>
            <PrefixedInput
              id="set-username"
              prefix={siteHost}
              value={username}
              onChange={(e) =>
                setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))
              }
              aria-describedby="set-username-status set-username-warning"
              maxLength={30}
              required
            />
            {usernameStatus !== "current" && (
              <div
                id="set-username-status"
                aria-live="polite"
                className="flex items-center gap-2 text-xs font-semibold leading-relaxed"
              >
                {usernameStatus === "checking" && (
                  <>
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-muted" />
                    <span className="text-muted">Checking availability...</span>
                  </>
                )}
                {usernameStatus === "available" && (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                    <span className="text-emerald-800 break-all">{usernameMsg}</span>
                  </>
                )}
                {usernameStatus === "taken" && (
                  <>
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-700" />
                    <span className="text-red-800">{usernameMsg}</span>
                  </>
                )}
                {usernameStatus === "idle" && usernameMsg && (
                  <span className="text-muted">{usernameMsg}</span>
                )}
              </div>
            )}
            <p
              id="set-username-warning"
              className="text-xs leading-relaxed text-muted max-w-[65ch]"
            >
              Changing your username updates your public portfolio URL right away. Old
              links will stop resolving until you share the new address.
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
                Buyers reach you by email by default. Optionally add a booking link or
                other channels clients prefer.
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
                Buyers can message you straight from your portfolio without creating an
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
                Add channel
              </Button>
            </div>

            {extraContacts.length === 0 ? (
              <p className="rounded-[14px] border-2 border-dashed border-ink/35 px-4 py-3 text-xs text-muted">
                Only email contact is active right now. Click &ldquo;Add channel&rdquo;
                to offer another way to reach you.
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
                        aria-label="Remove contact channel"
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

      {/* Plan & Custom Domain */}
      <Card id="plan" className="space-y-5 scroll-mt-24">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-accent text-accent-ink">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-heading text-xl font-extrabold">
                Plan &amp; custom domain
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                {isPro
                  ? "You are on Folio Pro — custom domain, badge removal, and 365-day analytics are unlocked."
                  : "You are on Folio Free. Everything core is included; upgrade to Pro for your own domain and brand control."}
              </p>
            </div>
          </div>
          <Badge tone={isPro ? "success" : "accent"}>
            {isPro
              ? `Pro · $${PLANS.pro.priceMonthlyUsd}/mo`
              : `Free · $${PLANS.free.priceMonthlyUsd}`}
          </Badge>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {(["free", "pro"] as const).map((tierId) => {
            const tier = PLANS[tierId];
            const active = initialPlan === tierId;
            return (
              <div
                key={tierId}
                className={`rounded-[16px] border-2 border-ink p-4 space-y-2.5 ${
                  active
                    ? "bg-surface shadow-[4px_4px_0_#0A0A0A]"
                    : "bg-surface-alt/70"
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-heading text-base font-extrabold text-ink">
                    {tier.name}
                  </span>
                  <span className="font-heading text-xl font-extrabold tabular-nums text-ink">
                    ${tier.priceMonthlyUsd}
                    <span className="text-xs font-semibold text-muted">/mo</span>
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs text-ink">
                  {tier.highlights.slice(0, 4).map((item) => (
                    <li key={item} className="flex items-start gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-700" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {/* Custom domain controls */}
        <div className="space-y-3 border-t-2 border-ink/15 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-heading text-base font-extrabold text-ink">
              <Globe className="h-4 w-4 text-accent" />
              Custom domain
            </span>
            {customDomain && (
              <Badge tone={domainVerified ? "success" : "default"}>
                {domainVerified ? "DNS verified" : "Pending DNS"}
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-end gap-2.5">
            <div className="w-full sm:w-auto sm:flex-1 min-w-0">
              <Label htmlFor="set-custom-domain">Your domain (bare host)</Label>
              <Input
                id="set-custom-domain"
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                placeholder="maya.design or studio.yourname.com"
                disabled={!isPro || domainBusy !== null}
              />
            </div>
            <Button
              type="button"
              variant="accent"
              disabled={!isPro || domainBusy !== null || !customDomain.trim()}
              onClick={() => handleDomainAction("save")}
            >
              {domainBusy === "save" ? "Saving..." : "Save domain"}
            </Button>
            {isPro && customDomain && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={domainBusy !== null}
                  onClick={() => handleDomainAction("verify")}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {domainBusy === "verify" ? "Checking..." : "Verify DNS"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Remove custom domain"
                  disabled={domainBusy !== null}
                  onClick={() => handleDomainAction("remove")}
                >
                  <Trash2 className="h-4 w-4 text-red-700" />
                </Button>
              </>
            )}
          </div>

          <div className="rounded-[14px] border-2 border-ink/25 bg-surface-alt/70 p-3.5 text-xs text-muted space-y-1.5">
            {isPro ? (
              <>
                <p className="font-bold text-ink">DNS setup instructions</p>
                <p>
                  Point a subdomain (<code className="font-mono text-ink">CNAME</code> →{" "}
                  <code className="font-mono text-ink">cname.vercel-dns.com</code>) or apex
                  domain (<code className="font-mono text-ink">A</code> →{" "}
                  <code className="font-mono text-ink">76.76.21.21</code>), then click{" "}
                  <strong className="text-ink">Verify DNS</strong>.
                </p>
              </>
            ) : (
              <p>
                Custom domains require{" "}
                <strong className="text-ink">
                  Folio Pro (${PLANS.pro.priceMonthlyUsd}/mo)
                </strong>
                . Once Pro is active on your account, enter your domain here and point DNS to
                Vercel for instant HTTPS routing to{" "}
                <code className="font-mono text-ink">/{username}</code>.
              </p>
            )}
          </div>
        </div>
      </Card>

      {/* Account email verification & Change email */}
      <Card className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-surface-alt text-ink">
            <MailCheck className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-heading text-lg font-extrabold">
              Account email &amp; verification
            </h3>
            <p className="text-xs text-muted">
              Current login email:{" "}
              <span className="font-bold text-ink">{email}</span>
            </p>
          </div>
        </div>

        {!emailVerified && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border-2 border-ink bg-amber-100 p-3.5">
            <p className="text-xs font-bold text-ink">
              Verify your email to make password resets and inbox alerts seamless.
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={sendingVerification}
              onClick={handleResendVerification}
            >
              <Send className="h-3.5 w-3.5" />
              {sendingVerification ? "Sending..." : "Resend verification"}
            </Button>
          </div>
        )}

        <form onSubmit={handleChangeEmail} className="flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-auto sm:flex-1 min-w-0">
            <Label htmlFor="change-email">Change sign-in email</Label>
            <Input
              id="change-email"
              type="email"
              value={newAccountEmail}
              onChange={(e) => setNewAccountEmail(e.target.value)}
              placeholder="new-email@studio.com"
              required
            />
          </div>
          <Button type="submit" variant="secondary" disabled={changingEmail}>
            {changingEmail ? "Sending link..." : "Update email"}
          </Button>
        </form>
      </Card>

      {/* Change password */}
      <Card className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-surface-alt text-ink">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-heading text-lg font-extrabold">Change password</h3>
            <p className="text-xs text-muted">
              Update your sign-in password anytime.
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

      {/* Sign out */}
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

      {/* Danger zone */}
      <Card className="border-red-700">
        <h3 className="font-heading text-lg font-extrabold text-red-900">
          Delete account
        </h3>
        <p className="mt-1 text-sm text-muted">
          Permanently deletes your portfolio, projects, uploaded media, messages,
          analytics, and MCP tokens. This cannot be undone.
        </p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-auto sm:flex-1 min-w-0">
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
