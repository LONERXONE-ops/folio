"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Send } from "lucide-react";

interface ContactFormProps {
  username: string;
  accent: string;
  accentInk: string;
  surface: string;
  ink: string;
  muted: string;
  border: string;
  radius: string;
  demoMode?: boolean;
}

export function ContactForm({
  username,
  accent,
  accentInk,
  surface,
  ink,
  muted,
  border,
  radius,
  demoMode = false,
}: ContactFormProps) {
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [body, setBody] = useState("");
  const [website, setWebsite] = useState(""); // Honeypot
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (demoMode) {
      setSent(true);
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          sender_name: senderName,
          sender_email: senderEmail,
          body,
          website,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not send message. Please try again.");
        return;
      }
      setSent(true);
      setSenderName("");
      setSenderEmail("");
      setBody("");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div
        role="status"
        className="p-6 text-center"
        style={{
          backgroundColor: surface,
          border: `1.5px solid ${border}`,
          borderRadius: radius,
        }}
      >
        <span
          className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
          style={{ backgroundColor: accent, color: accentInk }}
        >
          <CheckCircle2 className="h-6 w-6" />
        </span>
        <h3 className="font-heading text-lg font-extrabold" style={{ color: ink }}>
          Message sent!
        </h3>
        <p className="mt-1 text-sm" style={{ color: muted }}>
          {demoMode
            ? "In a live portfolio, this lands in the freelancer's Folio inbox and triggers an email alert."
            : "Thanks for reaching out. Your note is in their inbox."}
        </p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="mt-4 text-xs font-bold underline underline-offset-4 cursor-pointer"
          style={{ color: ink }}
        >
          Send another note
        </button>
      </div>
    );
  }

  const inputStyle: React.CSSProperties = {
    backgroundColor: surface,
    color: ink,
    border: `1.5px solid ${border}`,
    borderRadius: "12px",
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Honeypot field hidden from humans */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border-2 border-red-700 bg-red-100 px-3.5 py-2.5 text-xs font-bold text-red-950"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="buyer-name"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wider"
            style={{ color: ink }}
          >
            Your name
          </label>
          <input
            id="buyer-name"
            type="text"
            required
            placeholder="Alex Rivera"
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            style={inputStyle}
            className="w-full px-3.5 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          />
        </div>
        <div>
          <label
            htmlFor="buyer-email"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wider"
            style={{ color: ink }}
          >
            Your email
          </label>
          <input
            id="buyer-email"
            type="email"
            required
            placeholder="alex@company.com"
            value={senderEmail}
            onChange={(e) => setSenderEmail(e.target.value)}
            style={inputStyle}
            className="w-full px-3.5 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="buyer-message"
          className="mb-1.5 block text-xs font-bold uppercase tracking-wider"
          style={{ color: ink }}
        >
          Project details
        </label>
        <textarea
          id="buyer-message"
          required
          minLength={10}
          rows={4}
          placeholder="Tell me about your timeline, scope, and goals..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          style={inputStyle}
          className="w-full px-3.5 py-2.5 text-sm resize-y focus-visible:outline-2 focus-visible:outline-offset-2"
        />
      </div>

      <button
        type="submit"
        disabled={sending}
        style={{
          backgroundColor: accent,
          color: accentInk,
          borderRadius: "14px",
        }}
        className="inline-flex w-full sm:w-auto items-center justify-center gap-2 px-6 py-3 text-sm font-extrabold tracking-tight cursor-pointer transition-transform active:translate-y-0.5 disabled:opacity-60"
      >
        <Send className="h-4 w-4" />
        {sending ? "Sending..." : "Send message"}
      </button>
    </form>
  );
}
