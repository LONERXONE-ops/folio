"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Label } from "@/components/ui/FormFields";
import { Badge } from "@/components/ui/Badge";
import { PORTFOLIO_THEMES, PROFESSIONS } from "@/lib/constants";
import type { ProfessionId, ThemeId } from "@/types/folio";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Sparkles,
} from "lucide-react";
import { cn, getContrastInk } from "@/lib/utils";

interface OnboardingFlowProps {
  initialName: string;
  initialUsername: string;
}

export function OnboardingFlow({
  initialName,
  initialUsername,
}: OnboardingFlowProps) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [displayName, setDisplayName] = useState(initialName);
  const [username, setUsername] = useState(initialUsername);
  const [usernameStatus, setUsernameStatus] = useState<
    "idle" | "checking" | "available" | "taken"
  >("idle");
  const [usernameMsg, setUsernameMsg] = useState<string | null>(null);
  const [profession, setProfession] = useState<ProfessionId>("designer");
  const [theme, setTheme] = useState<ThemeId>("studio");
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
          setUsernameMsg(`folio.site/${clean} is yours!`);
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
  }, [username]);

  function handleProfessionSelect(profId: ProfessionId) {
    setProfession(profId);
    const match = PROFESSIONS.find((p) => p.id === profId);
    if (match) {
      setTheme(match.defaultTheme);
    }
  }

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
          theme,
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

  const activeTheme = PORTFOLIO_THEMES[theme];
  const palette =
    activeTheme.defaultMode === "dark" ? activeTheme.dark : activeTheme.light;
  const accentInk = getContrastInk(activeTheme.defaultAccent);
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
              Step {step} of 3
            </Badge>
          </div>
        </div>

        {/* Step progress bar */}
        <div
          className="mb-8 grid grid-cols-3 gap-2"
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={3}
          aria-label={`Onboarding step ${step} of 3`}
        >
          {[1, 2, 3].map((idx) => (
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
          {/* Left column: active onboarding step */}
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
                    One memorable link to drop on WhatsApp, X, or client emails. You can
                    change it later in settings.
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

                <div>
                  <Label htmlFor="onb-username">Your Folio username</Label>
                  <div className="flex items-stretch">
                    <span className="inline-flex items-center rounded-l-[14px] border-2 border-r-0 border-ink bg-surface-alt px-3 text-sm font-bold text-muted">
                      folio /
                    </span>
                    <Input
                      id="onb-username"
                      value={username}
                      onChange={(e) =>
                        setUsername(
                          e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")
                        )
                      }
                      placeholder="maya-lin"
                      maxLength={30}
                      className="rounded-l-none"
                      aria-describedby="username-feedback"
                    />
                  </div>
                  <div
                    id="username-feedback"
                    className="mt-2 flex items-center gap-1.5 text-xs font-semibold min-h-[20px]"
                  >
                    {usernameStatus === "checking" && (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-muted" />
                        <span className="text-muted">Checking availability...</span>
                      </>
                    )}
                    {usernameStatus === "available" && (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                        <span className="text-emerald-800">{usernameMsg}</span>
                      </>
                    )}
                    {usernameStatus === "taken" && (
                      <>
                        <AlertCircle className="h-3.5 w-3.5 text-red-700" />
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
              <div className="space-y-5">
                <div>
                  <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-ink">
                    What kind of work do you show?
                  </h1>
                  <p className="mt-1.5 text-sm text-muted">
                    We&apos;ll pair you with a starter theme and headline tailored to your
                    craft.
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
                            onChange={() => handleProfessionSelect(prof.id)}
                            className="sr-only"
                          />
                          {/* Circular radio indicator for true single-select (VIXEN Law 6) */}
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

                <div className="pt-2 flex items-center justify-between gap-3">
                  <Button variant="ghost" onClick={() => setStep(1)}>
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <Button variant="accent" size="lg" onClick={() => setStep(3)}>
                    Pick a theme
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-ink">
                    Pick your starter theme
                  </h1>
                  <p className="mt-1.5 text-sm text-muted">
                    Every theme, accent color, and font pairing is free forever. You can
                    switch anytime in Design.
                  </p>
                </div>

                <fieldset>
                  <legend className="sr-only">Choose a starter portfolio theme</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {Object.values(PORTFOLIO_THEMES).map((t) => {
                      const selected = theme === t.id;
                      const previewPalette =
                        t.defaultMode === "dark" ? t.dark : t.light;
                      return (
                        <label
                          key={t.id}
                          className={cn(
                            "cursor-pointer rounded-[16px] border-2 border-ink p-3.5 transition-all",
                            selected
                              ? "bg-ink text-surface shadow-[4px_4px_0_#FF5A36]"
                              : "bg-white text-ink hover:bg-surface-alt"
                          )}
                        >
                          <input
                            type="radio"
                            name="starter-theme"
                            value={t.id}
                            checked={selected}
                            onChange={() => setTheme(t.id)}
                            className="sr-only"
                          />
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-heading text-sm font-bold">
                              {t.name}
                            </span>
                            <span className="flex items-center gap-1">
                              <span
                                className="h-4 w-4 rounded-full border border-ink/40"
                                style={{ backgroundColor: previewPalette.bg }}
                              />
                              <span
                                className="h-4 w-4 rounded-full border border-ink/40"
                                style={{ backgroundColor: t.defaultAccent }}
                              />
                              {selected && (
                                <Check className="ml-1 h-4 w-4 text-accent" />
                              )}
                            </span>
                          </div>
                          <p
                            className={cn(
                              "mt-1 text-xs",
                              selected ? "text-surface/80" : "text-muted"
                            )}
                          >
                            {t.bestFor} · {t.defaultMode}
                          </p>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="pt-2 flex items-center justify-between gap-3">
                  <Button variant="ghost" onClick={() => setStep(2)}>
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

          {/* Right column: live concrete preview of what the buyer will see */}
          <div className="lg:col-span-5">
            <div className="folio-card-sm overflow-hidden">
              <div className="flex items-center justify-between border-b-2 border-ink bg-surface-alt px-4 py-2.5 text-xs font-bold">
                <span className="truncate font-mono text-ink">
                  folio.site/{username || "your-name"}
                </span>
                <span className="rounded-full border border-ink bg-surface px-2 py-0.5 text-[11px]">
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
                      backgroundColor: activeTheme.defaultAccent,
                      color: accentInk,
                      borderRadius: activeTheme.radius,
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
                        border: `1px solid ${palette.border}`,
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
                    className="inline-flex items-center rounded-xl px-4 py-2 text-xs font-bold"
                    style={{
                      backgroundColor: activeTheme.defaultAccent,
                      color: accentInk,
                    }}
                  >
                    Hire me
                  </span>
                  <span
                    className="inline-flex items-center rounded-xl px-4 py-2 text-xs font-bold"
                    style={{
                      backgroundColor: palette.surface,
                      color: palette.ink,
                      border: `1px solid ${palette.border}`,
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
                        border: `${activeTheme.borderStyle} ${palette.border}`,
                        borderRadius: activeTheme.radius,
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
