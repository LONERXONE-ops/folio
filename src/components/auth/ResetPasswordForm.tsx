"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/FormFields";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { SmileMotif } from "@/components/brand/SmileMotif";
import { AlertCircle, ArrowRight, Lock } from "lucide-react";

const RESET_TIMEOUT_MS = 15_000;

interface ResetPasswordFormProps {
  token: string | null;
  tokenError: string | null;
}

export function ResetPasswordForm({ token, tokenError }: ResetPasswordFormProps) {
  const submittingRef = useRef(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(
    tokenError ? "This reset link has expired or is invalid. Request a fresh one." : null
  );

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
      const result = await new Promise<Awaited<ReturnType<typeof authClient.resetPassword>>>(
        (resolve, reject) => {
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
        }
      );
      if (result?.error) {
        setError(result.error.message ?? "Could not reset password. Try requesting a new link.");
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
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <Link href="/" className="mb-6" aria-label="Folio home">
        <FolioLogo size={42} />
      </Link>

      <Card className="w-full max-w-md">
        {done ? (
          <div className="py-4 text-center space-y-4">
            <div className="flex justify-center">
              <SmileMotif size={72} />
            </div>
            <h1 className="font-heading text-2xl font-extrabold text-ink">
              Password updated
            </h1>
            <p className="text-sm text-muted">
              You&apos;re all set. Sign in with your new password to get back to your
              Folio.
            </p>
            <div className="pt-2">
              <Link href="/login">
                <Button variant="accent" size="lg" className="w-full">
                  Sign in now
                  <ArrowRight className="h-4 w-4" />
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
            <p className="text-sm text-muted">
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
                className="mb-5 flex items-start gap-2.5 rounded-[14px] border-2 border-ink bg-red-100 p-3.5 text-xs font-medium text-red-950"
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
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    placeholder="At least 8 characters"
                    className="pl-10"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="rp-confirm">Confirm new password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    id="rp-confirm"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    placeholder="Re-enter your password"
                    className="pl-10"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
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
    </div>
  );
}
