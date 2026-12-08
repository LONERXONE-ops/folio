"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { AuthLayout } from "./AuthLayout";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/FormFields";
import { Card } from "@/components/ui/Card";
import {
  AlertCircle,
  AlertTriangle,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from "lucide-react";

const AUTH_TIMEOUT_MS = 15_000;
const REMEMBER_EMAIL_KEY = "folio_remembered_email_v1";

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
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
  }>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSignup = mode === "signup";

  // Hydrate remembered email on Login (never stores passwords)
  useEffect(() => {
    if (isSignup) return;
    try {
      const saved = window.localStorage.getItem(REMEMBER_EMAIL_KEY);
      if (saved) {
        setEmail(saved);
        setRememberEmail(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, [isSignup]);

  function handleCapsCheck(e: React.KeyboardEvent<HTMLInputElement>) {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  }

  function validateInline(): boolean {
    const next: { name?: string; email?: string; password?: string } = {};
    if (isSignup && name.trim().length < 2) {
      next.name = "Enter your display name (at least 2 characters).";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Enter a valid email address.";
    }
    if (isSignup && password.length < 8) {
      next.password = "Password must be at least 8 characters.";
    } else if (!isSignup && password.length === 0) {
      next.password = "Enter your password.";
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current) return;
    setError(null);

    if (!validateInline()) return;

    if (!dbConfigured) {
      setError(
        "Sign-in is currently in preview mode. Explore the live demo while accounts are being connected."
      );
      return;
    }

    try {
      if (!isSignup) {
        if (rememberEmail) {
          window.localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
        } else {
          window.localStorage.removeItem(REMEMBER_EMAIL_KEY);
        }
      }
    } catch {
      // Ignore storage errors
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
    <AuthLayout>
      <Card className="w-full">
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

        {/* Google OAuth sign-in slot (auto-enabled once GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET are set) */}
        {googleEnabled && (
          <div data-slot="oauth-provider" className="mb-6 space-y-5">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="w-full bg-white text-ink hover:bg-surface-alt"
              onClick={handleGoogle}
              loading={googleLoading}
              disabled={loading}
            >
              {!googleLoading && (
                <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
              <span>
                {googleLoading
                  ? "Redirecting to Google..."
                  : isSignup
                    ? "Sign up with Google"
                    : "Continue with Google"}
              </span>
            </Button>

            <div className="flex items-center gap-3" aria-hidden="true">
              <div className="h-[2px] flex-1 rounded-full bg-ink/15" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
                or continue with email
              </span>
              <div className="h-[2px] flex-1 rounded-full bg-ink/15" />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {isSignup && (
            <div>
              <Label htmlFor="name">Your name</Label>
              <Input
                id="name"
                type="text"
                autoComplete="name"
                placeholder="Maya Lin"
                value={name}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? "name-error" : undefined}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
                }}
                required
              />
              {fieldErrors.name && (
                <p id="name-error" className="mt-1.5 text-xs font-bold text-red-700">
                  {fieldErrors.name}
                </p>
              )}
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
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                }}
                required
              />
            </div>
            {fieldErrors.email && (
              <p id="email-error" className="mt-1.5 text-xs font-bold text-red-700">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete={isSignup ? "new-password" : "current-password"}
                placeholder={isSignup ? "At least 8 characters" : "Your password"}
                minLength={isSignup ? 8 : 1}
                className="pl-10 pr-12"
                value={password}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? "password-error" : undefined}
                onKeyDown={handleCapsCheck}
                onKeyUp={handleCapsCheck}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((p) => ({ ...p, password: undefined }));
                  }
                }}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:text-ink cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {capsLockOn && (
              <p
                role="status"
                className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-ink/30 bg-amber-100 px-2.5 py-1 text-xs font-bold text-ink"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                Caps Lock is on
              </p>
            )}

            {fieldErrors.password && (
              <p id="password-error" className="mt-1.5 text-xs font-bold text-red-700">
                {fieldErrors.password}
              </p>
            )}

            {!isSignup && (
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex min-h-[44px] items-center gap-2 text-xs font-bold text-muted cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberEmail}
                    onChange={(e) => setRememberEmail(e.target.checked)}
                    className="h-4 w-4 accent-ink"
                  />
                  Remember email
                </label>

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
            .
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
    </AuthLayout>
  );
}
