"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/FormFields";
import { Card } from "@/components/ui/Card";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { AlertCircle, Lock, Mail } from "lucide-react";

const AUTH_TIMEOUT_MS = 15_000;

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

interface AuthFormProps {
  mode: "login" | "signup";
  dbConfigured: boolean;
  googleEnabled: boolean;
  nextPath?: string;
}

export function AuthForm({
  mode,
  dbConfigured,
  googleEnabled,
  nextPath,
}: AuthFormProps) {
  const router = useRouter();
  const submittingRef = useRef(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSignup = mode === "signup";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current) return;
    setError(null);

    if (!dbConfigured) {
      setError(
        "Sign-in is currently in preview mode. Explore the live demo while accounts are being connected."
      );
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      if (isSignup) {
        const result = await withTimeout(
          authClient.signUp.email({
            email: email.trim(),
            password,
            name: name.trim() || email.split("@")[0] || "Freelancer",
          }),
          AUTH_TIMEOUT_MS,
          "Account creation timed out. Please check your connection and try again."
        );
        if (result?.error) {
          setError(result.error.message ?? "Could not create account.");
          return;
        }
        router.push("/onboarding");
        router.refresh();
      } else {
        const result = await withTimeout(
          authClient.signIn.email({
            email: email.trim(),
            password,
          }),
          AUTH_TIMEOUT_MS,
          "Sign-in timed out. Please check your connection and try again."
        );
        if (result?.error) {
          setError(result.error.message ?? "Invalid email or password.");
          return;
        }
        router.push(nextPath && nextPath.startsWith("/") ? nextPath : "/dashboard");
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  async function handleGoogle() {
    if (submittingRef.current) return;
    setError(null);
    if (!dbConfigured) {
      setError("Sign-in is currently in preview mode.");
      return;
    }

    submittingRef.current = true;
    setGoogleLoading(true);
    try {
      const callbackURL = isSignup
        ? "/onboarding"
        : nextPath && nextPath.startsWith("/")
          ? nextPath
          : "/dashboard";
      const result = await withTimeout(
        authClient.signIn.social({
          provider: "google",
          callbackURL,
          newUserCallbackURL: "/onboarding",
        }),
        AUTH_TIMEOUT_MS,
        "Google sign-in timed out. Please try again."
      );
      if (result?.error) {
        setError(result.error.message ?? "Google sign-in failed.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
    } finally {
      submittingRef.current = false;
      setGoogleLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <Link href="/" className="mb-6" aria-label="Folio home">
        <FolioLogo size={42} />
      </Link>

      <Card className="w-full max-w-md">
        <div className="mb-6">
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-ink">
            {isSignup ? "Claim your Folio link" : "Welcome back"}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {isSignup
              ? "Publish your work and share one clean link in under 5 minutes."
              : "Sign in to edit your projects, buyer inbox, and MCP tokens."}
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

        {googleEnabled && (
          <>
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={handleGoogle}
              loading={googleLoading}
              disabled={loading}
            >
              {!googleLoading && (
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
              )}
              {googleLoading ? "Redirecting to Google..." : "Continue with Google"}
            </Button>

            <div className="my-5 flex items-center gap-3">
              <div className="h-[2px] flex-1 bg-ink/15" />
              <span className="text-xs font-bold uppercase tracking-wider text-muted">
                or email
              </span>
              <div className="h-[2px] flex-1 bg-ink/15" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignup && (
            <div>
              <Label htmlFor="name">Your name</Label>
              <Input
                id="name"
                type="text"
                autoComplete="name"
                placeholder="Maya Lin"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div>
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                id="email"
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

          <div>
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                id="password"
                type="password"
                autoComplete={isSignup ? "new-password" : "current-password"}
                placeholder={isSignup ? "At least 8 characters" : "Your password"}
                minLength={isSignup ? 8 : 1}
                className="pl-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {!isSignup && (
              <div className="mt-1 flex justify-end">
                <Link
                  href="/forgot-password"
                  className="inline-flex min-h-[44px] items-center px-1 text-xs font-bold text-ink underline decoration-2 underline-offset-4 hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  Forgot password?
                </Link>
              </div>
            )}
          </div>

          <Button
            type="submit"
            variant="accent"
            size="lg"
            className="w-full"
            loading={loading}
            disabled={googleLoading}
          >
            {loading
              ? isSignup
                ? "Creating your Folio..."
                : "Signing in..."
              : isSignup
                ? "Create free account"
                : "Sign in"}
          </Button>
        </form>

        {isSignup && (
          <p className="mt-4 text-center text-xs text-muted leading-relaxed">
            By signing up you agree to our{" "}
            <Link href="/terms" className="font-bold text-ink hover:underline">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="font-bold text-ink hover:underline">
              Privacy Policy
            </Link>
            . We&apos;ll send a quick email verification link too.
          </p>
        )}

        <p className="mt-5 text-center text-sm text-muted">
          {isSignup ? "Already have a Folio?" : "New to Folio?"}{" "}
          <Link
            href={isSignup ? "/login" : "/signup"}
            className="font-bold text-ink underline decoration-2 underline-offset-4 hover:opacity-75"
          >
            {isSignup ? "Log in" : "Create one free"}
          </Link>
        </p>
      </Card>

      <div className="mt-6 flex items-center gap-4 text-xs font-bold text-muted">
        <Link href="/terms" className="hover:text-ink hover:underline">
          Terms
        </Link>
        <Link href="/privacy" className="hover:text-ink hover:underline">
          Privacy
        </Link>
        <Link href="/demo" className="hover:text-ink hover:underline">
          Live demo
        </Link>
      </div>
    </div>
  );
}
