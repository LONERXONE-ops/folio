"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Label, PrefixedInput } from "@/components/ui/FormFields";
import { Badge } from "@/components/ui/Badge";
import { PortfolioImporter } from "@/components/dashboard/PortfolioImporter";
import { PROFESSIONS, STUDIO_THEME } from "@/lib/constants";
import type { ProfessionId, ThemeMode } from "@/types/folio";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  Moon,
  Sparkles,
  Sun,
} from "lucide-react";
import { cn, getContrastInk, getSiteHost } from "@/lib/utils";

interface OnboardingFlowProps {
  initialName: string;
  initialUsername: string;
}

export function OnboardingFlow({
  initialName,
  initialUsername,
}: OnboardingFlowProps) {
  const router = useRouter();
  const siteHost = getSiteHost();
  const [step, setStep] = useState<1 | 2>(1);
  const [displayName, setDisplayName] = useState(initialName);
  const [username, setUsername] = useState(initialUsername);
  const [usernameStatus, setUsernameStatus] = useState<
    "idle" | "checking" | "available" | "taken"
  >("idle");
  const [usernameMsg, setUsernameMsg] = useState<string | null>(null);
  const [profession, setProfession] = useState<ProfessionId>("designer");
  const [mode, setMode] = useState<ThemeMode>("light");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const clean = username.trim().toLowerCase();
    if (clean.length < 3) {
      setUsernameStatus("idle");
      setUsernameMsg(
        clean.length > 0 ? "Username must be at least 3 characters." : null
      );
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
          setUsernameMsg(`${siteHost}${clean} is yours!`);
        } else {
          setUsernameStatus("taken");
          setUsernameMsg(data.reason ?? "That username is not available.");
        }
      } catch {
        // Ignore abort
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [username, siteHost]);

  async function handleFinish() {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          display_name: displayName.trim(),
          profession,
          mode,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not complete onboarding.");
        setSubmitting(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while saving your portfolio.");
      setSubmitting(false);
    }
  }

  const palette = mode === "dark" ? STUDIO_THEME.dark : STUDIO_THEME.light;
  const accentInk = getContrastInk(STUDIO_THEME.defaultAccent);
  const selectedProfession =
    PROFESSIONS.find((p) => p.id === profession) ?? PROFESSIONS[0]!;

  const canAdvanceStep1 =
    displayName.trim().length > 0 && usernameStatus === "available";

  return (
    <div className="min-h-screen px-4 py-8 sm:px-6 lg:py-12">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <FolioLogo size={38} />
          <div className="flex items-center gap-3">
            <Badge tone="default">
              <Clock className="h-3.5 w-3.5" />
              Takes ~2 minutes
            </Badge>
            <Badge tone="inverted" className="tabular-nums">
              Step {step} of 2
            </Badge>
          </div>
        </div>

        <div
          className="mb-8 grid grid-cols-2 gap-2"
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={2}
          aria-label={`Onboarding step ${step} of 2`}
        >
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className={cn(
                "h-2.5 rounded-full border-[1.5px] border-ink transition-colors",
                idx <= step ? "bg-accent" : "bg-surface"
              )}
            />
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <Card className="lg:col-span-7">
            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2 rounded-[14px] border-2 border-ink bg-red-100 p-3.5 text-xs font-semibold text-red-950"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-700" />
                <span>{error}</span>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-ink">
                    Claim your portfolio link
                  </h1>
                  <p className="mt-1.5 text-sm text-muted">
                    One crisp link to send to buyers or share in your bio. You can change
                    it anytime in settings.
                  </p>
                </div>

                <div>
                  <Label htmlFor="onb-name">Display name</Label>
                  <Input
                    id="onb-name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Maya Lin"
                    maxLength={80}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="onb-username">Your Folio username</Label>
                  <PrefixedInput
                    id="onb-username"
                    prefix={siteHost}
                    value={username}
                    onChange={(e) =>
                      setUsername(
                        e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")
                      )
                    }
                    placeholder="maya-lin"
                    maxLength={30}
                    aria-describedby="username-feedback"
                  />
                  <div
                    id="username-feedback"
                    aria-live="polite"
                    className="flex items-center gap-2 text-xs font-semibold leading-relaxed min-h-[22px]"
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
                </div>

                <div className="pt-2 flex justify-end">
                  <Button
                    variant="accent"
                    size="lg"
                    disabled={!canAdvanceStep1}
                    onClick={() => setStep(2)}
                  >
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-ink">
                    What kind of work do you show?
                  </h1>
                  <p className="mt-1.5 text-sm text-muted">
                    We&apos;ll set up your starter headline and Studio Block layout. You
                    can adjust every section later.
                  </p>
                </div>

                <fieldset>
                  <legend className="sr-only">Choose your primary profession</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {PROFESSIONS.map((prof) => {
                      const selected = profession === prof.id;
                      return (
                        <label
                          key={prof.id}
                          className={cn(
                            "flex cursor-pointer items-start gap-3 rounded-[16px] border-2 border-ink p-3.5 transition-all",
                            selected
                              ? "bg-ink text-surface shadow-[4px_4px_0_#FF5A36]"
                              : "bg-white text-ink hover:bg-surface-alt"
                          )}
                        >
                          <input
                            type="radio"
                            name="profession"
                            value={prof.id}
                            checked={selected}
                            onChange={() => setProfession(prof.id)}
                            className="sr-only"
                          />
                          <span
                            aria-hidden="true"
                            className={cn(
                              "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
                              selected
                                ? "border-accent bg-accent"
                                : "border-ink bg-white"
                            )}
                          >
                            {selected && (
                              <span className="h-2 w-2 rounded-full bg-ink" />
                            )}
                          </span>
                          <span>
                            <span className="block font-heading text-sm font-bold">
                              {prof.label}
                            </span>
                            <span
                              className={cn(
                                "mt-0.5 block text-xs",
                                selected ? "text-surface/80" : "text-muted"
                              )}
                            >
                              {prof.tagline}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <div>
                  <Label>Studio Block appearance</Label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(["light", "dark"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMode(m)}
                        className={cn(
                          "flex items-center justify-center gap-2 rounded-[14px] border-2 border-ink py-2.5 text-sm font-bold cursor-pointer",
                          mode === m
                            ? "bg-ink text-surface shadow-[3px_3px_0_#FF5A36]"
                            : "bg-white text-ink hover:bg-surface-alt"
                        )}
                      >
                        {m === "light" ? (
                          <Sun className="h-4 w-4" />
                        ) : (
                          <Moon className="h-4 w-4" />
                        )}
                        {m === "light" ? "Light Studio" : "Dark Studio"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-1">
                  <PortfolioImporter
                    compact
                    onApplied={(draft) => {
                      if (draft.display_name && !displayName.trim()) {
                        setDisplayName(draft.display_name);
                      }
                    }}
                  />
                </div>

                <div className="pt-2 flex items-center justify-between gap-3">
                  <Button variant="ghost" onClick={() => setStep(1)}>
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <Button
                    variant="accent"
                    size="lg"
                    disabled={submitting}
                    onClick={handleFinish}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Launching...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Launch my Folio
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </Card>

          <div className="lg:col-span-5">
            <div className="folio-card-sm overflow-hidden">
              <div className="flex items-center justify-between border-b-2 border-ink bg-surface-alt px-4 py-2.5 text-xs font-bold">
                <span
                  title={`${siteHost}${username || "your-name"}`}
                  className="truncate font-mono text-ink"
                >
                  {siteHost}
                  {username || "your-name"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-ink bg-surface px-2.5 py-0.5 text-[11px] tabular-nums">
                  <Eye className="h-3 w-3" />
                  Live preview
                </span>
              </div>
              <div
                className="p-6 transition-colors duration-200"
                style={{
                  backgroundColor: palette.bg,
                  color: palette.ink,
                }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-12 w-12 items-center justify-center font-heading text-lg font-extrabold"
                    style={{
                      backgroundColor: STUDIO_THEME.defaultAccent,
                      color: accentInk,
                      borderRadius: "16px",
                      border: `2px solid ${palette.border}`,
                    }}
                  >
                    {(displayName || "Y").slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-heading text-lg font-extrabold leading-tight">
                      {displayName || "Your Name"}
                    </p>
                    <span
                      className="mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      style={{
                        backgroundColor: palette.surfaceAlt,
                        color: palette.ink,
                        border: `1.5px solid ${palette.border}`,
                      }}
                    >
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      Open to work
                    </span>
                  </div>
                </div>

                <p
                  className="mt-4 text-sm leading-relaxed"
                  style={{ color: palette.muted }}
                >
                  {selectedProfession.defaultHeadline}
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  <span
                    className="inline-flex items-center rounded-xl px-4 py-2 text-xs font-extrabold"
                    style={{
                      backgroundColor: STUDIO_THEME.defaultAccent,
                      color: accentInk,
                      border: `2px solid ${palette.border}`,
                    }}
                  >
                    Contact via email
                  </span>
                  <span
                    className="inline-flex items-center rounded-xl px-4 py-2 text-xs font-bold"
                    style={{
                      backgroundColor: palette.surface,
                      color: palette.ink,
                      border: `2px solid ${palette.border}`,
                    }}
                  >
                    View work
                  </span>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  {["Featured Case Study", "Client Launch"].map((label) => (
                    <div
                      key={label}
                      className="p-3"
                      style={{
                        backgroundColor: palette.surface,
                        border: `${STUDIO_THEME.borderStyle} ${palette.border}`,
                        borderRadius: "16px",
                        boxShadow: `4px 4px 0 ${palette.border}`,
                      }}
                    >
                      <div
                        className="mb-2 h-14 w-full rounded-lg"
                        style={{ backgroundColor: palette.surfaceAlt }}
                      />
                      <p className="text-xs font-bold leading-snug">{label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
