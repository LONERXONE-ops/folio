"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/FormFields";
import { Card } from "@/components/ui/Card";
import { FolioLogo } from "@/components/brand/FolioLogo";
import { AlertCircle, CheckCircle2, Mail, Lock } from "lucide-react";

interface AuthFormProps {
  mode: "login" | "signup";
  supabaseConfigured: boolean;
  nextPath?: string;
}

export function AuthForm({ mode, supabaseConfigured, nextPath }: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const isSignup = mode === "signup";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!supabaseConfigured) {
      setError(
        "Supabase environment variables are not configured yet. Copy .env.example to .env.local and add your Supabase URL & anon key."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (isSignup) {
        const origin = window.location.origin;
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${origin}/auth/callback`,
            data: {
              full_name: name.trim() || email.split("@")[0],
            },
          },
        });
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        if (data.session) {
          router.push("/onboarding");
          router.refresh();
        } else {
          setInfo(
            "Check your inbox! We sent a confirmation link so you can jump straight into onboarding."
          );
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          setError(signInError.message);
          return;
        }
        router.push(nextPath && nextPath.startsWith("/") ? nextPath : "/dashboard");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    if (!supabaseConfigured) {
      setError("Add your Supabase credentials to .env.local to enable Google sign-in.");
      return;
    }

    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const origin = window.location.origin;
      const redirectTo = nextPath
        ? `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`
        : `${origin}/auth/callback`;

      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (oauthError) {
        setError(oauthError.message);
        setGoogleLoading(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
      setGoogleLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <Link href="/" className="mb-6">
        <FolioLogo size={42} />
      </Link>

      <Card className="w-full max-w-md">
        <div className="mb-6">
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-ink">
            {isSignup ? "Claim your Folio link" : "Welcome back"}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {isSignup
              ? "Go from signup to a live portfolio in under 5 minutes."
              : "Sign in to edit your work, inbox, and MCP tokens."}
          </p>
        </div>

        {!supabaseConfigured && (
          <div className="mb-5 flex items-start gap-2.5 rounded-[14px] border-2 border-ink bg-amber-100 p-3.5 text-xs text-ink">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Local setup required</p>
              <p className="mt-0.5 text-ink/80">
                Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
                <code className="font-mono">.env.local</code>, then run{" "}
                <code className="font-mono">supabase/migrations/0001_initial_schema.sql</code>.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-[14px] border-2 border-ink bg-red-100 p-3.5 text-xs font-medium text-red-950"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-700" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 rounded-[14px] border-2 border-ink bg-emerald-100 p-3.5 text-xs font-medium text-emerald-950"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700" />
            <span>{info}</span>
          </div>
        )}

        <Button
          type="button"
          variant="secondary"
          className="w-full"
          onClick={handleGoogle}
          disabled={googleLoading || loading}
        >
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
          {googleLoading ? "Redirecting to Google..." : "Continue with Google"}
        </Button>

        <div className="my-5 flex items-center gap-3">
          <div className="h-[2px] flex-1 bg-ink/15" />
          <span className="text-xs font-bold uppercase tracking-wider text-muted">or email</span>
          <div className="h-[2px] flex-1 bg-ink/15" />
        </div>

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
          </div>

          <Button
            type="submit"
            variant="accent"
            size="lg"
            className="w-full"
            disabled={loading || googleLoading}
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

        <p className="mt-6 text-center text-sm text-muted">
          {isSignup ? "Already have a Folio?" : "New to Folio?"}{" "}
          <Link
            href={isSignup ? "/login" : "/signup"}
            className="font-bold text-ink underline decoration-2 underline-offset-4 hover:text-accent"
          >
            {isSignup ? "Log in" : "Create one free"}
          </Link>
        </p>
      </Card>
    </div>
  );
}
