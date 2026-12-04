"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Lock, Unlock } from "lucide-react";

interface PasswordGateProps {
  projectId: string;
  projectTitle: string;
  accent: string;
  accentInk: string;
  surface: string;
  ink: string;
  muted: string;
  border: string;
  radius: string;
}

export function PasswordGate({
  projectId,
  projectTitle,
  accent,
  accentInk,
  surface,
  ink,
  muted,
  border,
  radius,
}: PasswordGateProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/projects/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Incorrect password.");
        setLoading(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div
      className="mx-auto max-w-md p-6 sm:p-8 text-center"
      style={{
        backgroundColor: surface,
        border: `2px solid ${border}`,
        borderRadius: radius,
      }}
    >
      <div
        className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl"
        style={{ backgroundColor: accent, color: accentInk }}
      >
        <Lock className="h-5 w-5" />
      </div>
      <h1 className="font-heading text-2xl font-extrabold" style={{ color: ink }}>
        {projectTitle}
      </h1>
      <p className="mt-2 text-sm" style={{ color: muted }}>
        This case study is protected under NDA. Enter the password shared with you to view
        it.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-red-700 bg-red-100 px-3 py-2 text-xs font-bold text-red-950"
        >
          <AlertCircle className="h-4 w-4 text-red-700" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleUnlock} className="mt-5 space-y-3 text-left">
        <label
          htmlFor="nda-pass"
          className="block text-xs font-bold uppercase tracking-wider"
          style={{ color: ink }}
        >
          Project password
        </label>
        <input
          id="nda-pass"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter password"
          className="w-full rounded-xl px-3.5 py-2.5 text-sm"
          style={{
            backgroundColor: "transparent",
            color: ink,
            border: `1.5px solid ${border}`,
          }}
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold cursor-pointer disabled:opacity-50"
          style={{ backgroundColor: accent, color: accentInk }}
        >
          <Unlock className="h-4 w-4" />
          {loading ? "Checking..." : "Unlock project"}
        </button>
      </form>
    </div>
  );
}
