"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { AuthLayout } from "./AuthLayout";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/FormFields";
import { SmileMotif } from "@/components/brand/SmileMotif";
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock } from "lucide-react";

const RESET_TIMEOUT_MS = 15_000;

interface ResetPasswordFormProps {
  token: string | null;
  tokenError: string | null;
}

function measurePasswordStrength(pw: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
} {
  if (!pw) return { score: 0, label: "" };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score++;
  const capped = Math.min(4, score) as 0 | 1 | 2 | 3 | 4;
  const labels = ["", "Weak — use 8+ chars", "Fair — add numbers or caps", "Good", "Strong"];
  return { score: capped, label: labels[capped] ?? "" };
}

export function ResetPasswordForm({ token, tokenError }: ResetPasswordFormProps) {
  const router = useRouter();
  const submittingRef = useRef(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [redirectSec, setRedirectSec] = useState(4);
  const [error, setError] = useState<string | null>(
    tokenError ? "This reset link has expired or is invalid. Request a fresh one." : null
  );

  const strength = useMemo(() => measurePasswordStrength(newPassword), [newPassword]);
  const mismatch = confirmPassword.length > 0 && confirmPassword !== newPassword;

  useEffect(() => {
    if (!done) return;
    if (redirectSec <= 0) {
      router.push("/login");
      return;
    }
    const t = setTimeout(() => setRedirectSec((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [done, redirectSec, router]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current) return;
    setError(null);

    if (!token) {
      setError("Missing reset token. Please request a new reset link.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      const result = await new Promise<
        Awaited<ReturnType<typeof authClient.resetPassword>>
      >((resolve, reject) => {
        const t = setTimeout(
          () => reject(new Error("Password update timed out. Please try again.")),
          RESET_TIMEOUT_MS
        );
        authClient.resetPassword({ newPassword, token }).then(
          (v) => {
            clearTimeout(t);
            resolve(v);
          },
          (err) => {
            clearTimeout(t);
            reject(err);
          }
        );
      });
      if (result?.error) {
        setError(
          result.error.message ??
            "Could not reset password. Try requesting a new link."
        );
        return;
      }
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error. Please try again.");
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <Card className="w-full">
        {done ? (
          <div className="py-4 text-center space-y-4">
            <div className="flex justify-center">
              <SmileMotif size={72} />
            </div>
            <h1 className="font-heading text-2xl font-extrabold text-ink">
              Password updated
            </h1>
            <p className="text-sm text-muted mx-auto">
              You&apos;re all set. Redirecting to sign in in {redirectSec}s...
            </p>
            <div className="pt-2">
              <Link href="/login">
                <Button variant="accent" size="lg" className="w-full">
                  Sign in now
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Button>
              </Link>
            </div>
          </div>
        ) : !token ? (
          <div className="py-4 text-center space-y-4">
            <div className="flex justify-center">
              <SmileMotif size={68} mood="curious" />
            </div>
            <h1 className="font-heading text-2xl font-extrabold text-ink">
              Reset link expired
            </h1>
            <p className="text-sm text-muted mx-auto">
              {error ?? "This password reset link is missing or expired."}
            </p>
            <div className="pt-2">
              <Link href="/forgot-password">
                <Button variant="accent" size="lg" className="w-full">
                  Request a new link
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-ink">
                Choose a new password
              </h1>
              <p className="mt-1.5 text-sm text-muted">
                Pick a strong password with at least 8 characters.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-[14px] border-2 border-ink bg-red-100 p-3.5 text-xs font-bold text-red-950"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-700" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="rp-new">New password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    id="rp-new"
                    type={showNew ? "text" : "password"}
                    autoComplete="new-password"
                    minLength={8}
                    placeholder="At least 8 characters"
                    className="pl-10 pr-12"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    aria-label={showNew ? "Hide new password" : "Show new password"}
                    className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:text-ink cursor-pointer"
                  >
                    {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {/* Password Strength Meter */}
                {newPassword.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                      {[1, 2, 3, 4].map((seg) => (
                        <span
                          key={seg}
                          className={`h-2 rounded-full border border-ink ${
                            seg <= strength.score
                              ? strength.score <= 1
                                ? "bg-red-500"
                                : strength.score === 2
                                  ? "bg-amber-400"
                                  : "bg-emerald-500"
                              : "bg-surface-alt"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs font-bold text-muted">{strength.label}</p>
                  </div>
                )}
              </div>

              <div>
                <Label htmlFor="rp-confirm">Confirm new password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    id="rp-confirm"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    minLength={8}
                    placeholder="Re-enter your password"
                    className="pl-10 pr-12"
                    value={confirmPassword}
                    aria-invalid={mismatch}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={
                      showConfirm ? "Hide confirm password" : "Show confirm password"
                    }
                    className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:text-ink cursor-pointer"
                  >
                    {showConfirm ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {mismatch && (
                  <p className="mt-1.5 text-xs font-bold text-red-700">
                    Passwords do not match yet.
                  </p>
                )}
              </div>

              <Button
                type="submit"
                variant="accent"
                size="lg"
                className="w-full"
                loading={loading}
              >
                {loading ? "Saving password..." : "Save new password"}
              </Button>
            </form>
          </>
        )}
      </Card>
    </AuthLayout>
  );
}
