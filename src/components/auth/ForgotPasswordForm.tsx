"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { AuthLayout } from "./AuthLayout";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/FormFields";
import { SmileMotif } from "@/components/brand/SmileMotif";
import { AlertCircle, ArrowLeft, Info, Mail, RefreshCw } from "lucide-react";

const RESET_TIMEOUT_MS = 15_000;
const RESEND_COOLDOWN_SEC = 30;

interface ForgotPasswordFormProps {
  dbConfigured: boolean;
  devOnboardingMail?: boolean;
}

export function ForgotPasswordForm({
  dbConfigured,
  devOnboardingMail = false,
}: ForgotPasswordFormProps) {
  const submittingRef = useRef(false);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  async function requestLink() {
    if (submittingRef.current) return;
    setError(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }

    if (!dbConfigured) {
      setError("Account recovery is unavailable in preview mode.");
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      const redirectTo = `${window.location.origin}/reset-password`;
      const result = await new Promise<
        Awaited<ReturnType<typeof authClient.requestPasswordReset>>
      >((resolve, reject) => {
        const t = setTimeout(
          () => reject(new Error("Request timed out. Please try again.")),
          RESET_TIMEOUT_MS
        );
        authClient
          .requestPasswordReset({ email: email.trim(), redirectTo })
          .then(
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
        const status = (result.error as { status?: number }).status;
        if (status === 429) {
          setError("Too many reset requests. Please wait a minute before trying again.");
          return;
        }
        // Do not reveal account existence on unknown-user responses
        if (status && status >= 500) {
          setError("Could not send a reset link right now. Please try again.");
          return;
        }
      }
      setSent(true);
      setCooldown(RESEND_COOLDOWN_SEC);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again in a moment."
      );
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await requestLink();
  }

  return (
    <AuthLayout>
      <Card className="w-full">
        {sent ? (
          <div className="py-3 text-center space-y-4">
            <div className="flex justify-center">
              <SmileMotif size={72} />
            </div>
            <h1 className="font-heading text-2xl font-extrabold text-ink">
              Check your email
            </h1>
            <p className="text-sm text-muted leading-relaxed mx-auto">
              If an account exists for{" "}
              <span className="font-bold text-ink break-all">{email}</span>, we just sent
              a password reset link. It expires in 1 hour.
            </p>

            {devOnboardingMail && (
              <div className="rounded-[14px] border-2 border-ink bg-amber-100 p-3.5 text-left text-xs font-semibold text-ink flex items-start gap-2.5">
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Development mode: Resend&apos;s onboarding sender only delivers to your
                  verified account address. Check your server console for the reset link.
                </span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-[14px] border-2 border-ink bg-red-100 p-3 text-left text-xs font-bold text-red-950"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-700" />
                <span>{error}</span>
              </div>
            )}

            <div className="pt-2 flex flex-col gap-2.5">
              <Button
                type="button"
                variant="secondary"
                size="md"
                className="w-full"
                loading={loading}
                disabled={cooldown > 0}
                onClick={requestLink}
              >
                <RefreshCw className="h-4 w-4 shrink-0" />
                {cooldown > 0 ? `Resend link in ${cooldown}s` : "Resend reset link"}
              </Button>
              <Link href="/login" className="w-full">
                <Button variant="accent" size="lg" className="w-full">
                  Back to sign in
                </Button>
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSent(false);
                  setError(null);
                }}
              >
                Use a different email
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-ink">
                Reset your password
              </h1>
              <p className="mt-1.5 text-sm text-muted">
                Enter your account email and we&apos;ll send you a fresh reset link.
              </p>
            </div>

            {devOnboardingMail && (
              <div className="mb-5 rounded-[14px] border-2 border-ink bg-amber-100 p-3.5 text-xs font-semibold text-ink flex items-start gap-2.5">
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Dev mail note: while <code>MAIL_FROM</code> uses Resend&apos;s onboarding
                  address, reset links are also printed in the local server terminal.
                </span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-[14px] border-2 border-ink bg-red-100 p-3.5 text-xs font-bold text-red-950"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-700" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <Label htmlFor="fp-email">Account email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    id="fp-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@studio.com"
                    className="pl-10"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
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
                {loading ? "Sending link..." : "Send reset link"}
              </Button>
            </form>

            <div className="mt-5 text-center">
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-ink hover:underline underline-offset-4"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                Back to log in
              </Link>
            </div>
          </>
        )}
      </Card>
    </AuthLayout>
  );
}
