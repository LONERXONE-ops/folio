"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/FormFields";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { SmileMotif } from "@/components/brand/SmileMotif";
import { AlertCircle, ArrowLeft, Mail } from "lucide-react";

const RESET_TIMEOUT_MS = 15_000;

interface ForgotPasswordFormProps {
  dbConfigured: boolean;
}

export function ForgotPasswordForm({ dbConfigured }: ForgotPasswordFormProps) {
  const submittingRef = useRef(false);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current) return;
    setError(null);

    if (!dbConfigured) {
      setError("Account recovery is unavailable in preview mode.");
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      const redirectTo = `${window.location.origin}/reset-password`;
      const result = await new Promise<Awaited<ReturnType<typeof authClient.requestPasswordReset>>>(
        (resolve, reject) => {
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
        }
      );
      if (result?.error) {
        setError(result.error.message ?? "Could not send a reset link right now.");
        return;
      }
      setSent(true);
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

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <Link href="/" className="mb-6" aria-label="Folio home">
        <FolioLogo size={42} />
      </Link>

      <Card className="w-full max-w-md">
        {sent ? (
          <div className="py-4 text-center space-y-4">
            <div className="flex justify-center">
              <SmileMotif size={72} />
            </div>
            <h1 className="font-heading text-2xl font-extrabold text-ink">
              Check your inbox
            </h1>
            <p className="text-sm text-muted leading-relaxed">
              If an account matches{" "}
              <span className="font-bold text-ink">{email}</span>, we just sent a
              password reset link. It expires after an hour.
            </p>
            <div className="pt-2 flex flex-col gap-2.5">
              <Link href="/login">
                <Button variant="accent" size="lg" className="w-full">
                  Back to sign in
                </Button>
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSent(false)}
              >
                Try a different email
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
                Enter your account email and we&apos;ll send you a fresh sign-in link.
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

            <div className="mt-6 text-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-ink hover:underline underline-offset-4"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to log in
              </Link>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
