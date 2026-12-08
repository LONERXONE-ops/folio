"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input, Label, Textarea } from "@/components/ui/FormFields";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { useToast } from "@/components/ui/ToastProvider";
import type { ImportedPortfolioDraft } from "@/lib/importers";
import {
  Briefcase,
  Check,
  Code2,
  FileText,
  FolderKanban,
  Sparkles,
} from "lucide-react";

interface PortfolioImporterProps {
  compact?: boolean;
  onApplied?: (draft: ImportedPortfolioDraft) => void;
}

/**
 * Studio Block GitHub & Resume Importer:
 * Lets freelancers import bio, skills, links, experience, and starter draft projects
 * from a GitHub username/URL or pasted LinkedIn/resume text in ~15 seconds.
 */
export function PortfolioImporter({
  compact = false,
  onApplied,
}: PortfolioImporterProps) {
  const router = useRouter();
  const toast = useToast();
  const [source, setSource] = useState<"github" | "resume">("github");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [draft, setDraft] = useState<ImportedPortfolioDraft | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handlePreview() {
    if (!input.trim()) return;
    setLoading(true);
    setError(null);
    setDraft(null);
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "preview", source, input }),
      });
      const data = (await res.json()) as {
        draft?: ImportedPortfolioDraft;
        error?: string;
      };
      if (!res.ok || !data.draft) {
        setError(data.error ?? "Could not extract profile details.");
        return;
      }
      setDraft(data.draft);
    } catch {
      setError("Network error while importing.");
    } finally {
      setLoading(false);
    }
  }

  async function handleApply() {
    if (!draft) return;
    setApplying(true);
    setError(null);
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "apply", draft }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        summary?: {
          addedSkills: number;
          addedExperiences: number;
          addedProjects: number;
        };
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not apply imported details.");
        return;
      }
      toast.success(
        `Imported! Added ${data.summary?.addedSkills ?? 0} skills, ${data.summary?.addedExperiences ?? 0} roles, and ${data.summary?.addedProjects ?? 0} draft projects.`
      );
      onApplied?.(draft);
      setDraft(null);
      setInput("");
      router.refresh();
    } catch {
      setError("Network error applying import.");
    } finally {
      setApplying(false);
    }
  }

  return (
    <Card compact={compact} className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-accent text-accent-ink">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-heading text-base sm:text-lg font-extrabold text-ink">
              Quick import from GitHub or Resume
            </h2>
            <p className="text-xs text-muted">
              Auto-fill your bio, skills, links, experience, and starter draft projects in seconds.
            </p>
          </div>
        </div>
        <Badge tone="default">Review before saving</Badge>
      </div>

      <SegmentedControl
        ariaLabel="Import source"
        size="sm"
        value={source}
        onChange={(v) => {
          setSource(v);
          setDraft(null);
          setError(null);
        }}
        options={[
          { value: "github", label: "GitHub profile", icon: <Code2 className="h-3.5 w-3.5" /> },
          { value: "resume", label: "Paste resume / LinkedIn", icon: <FileText className="h-3.5 w-3.5" /> },
        ]}
      />

      {source === "github" ? (
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex-1 min-w-0">
            <Label htmlFor="imp-github">GitHub username or URL</Label>
            <Input
              id="imp-github"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="https://github.com/your-handle or your-handle"
            />
          </div>
          <Button
            type="button"
            variant="primary"
            disabled={loading || !input.trim()}
            onClick={handlePreview}
          >
            {loading ? "Fetching..." : "Fetch preview"}
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div>
            <Label htmlFor="imp-resume">Paste your resume or LinkedIn About &amp; Experience</Label>
            <Textarea
              id="imp-resume"
              rows={5}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={"Maya Lin\nSenior Product Designer\nSummary: 7+ years shipping mobile fintech products...\nSkills: Figma, React, Design Systems\nLead Designer at Kora Studio | 2022 - Present"}
            />
          </div>
          <div className="flex justify-end">
            <Button
              type="button"
              variant="primary"
              disabled={loading || input.trim().length < 15}
              onClick={handlePreview}
            >
              {loading ? "Parsing..." : "Parse resume"}
            </Button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl border-2 border-red-700 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-900">
          {error}
        </p>
      )}

      {draft && (
        <div className="rounded-[16px] border-2 border-ink bg-surface-alt p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-heading text-sm font-extrabold text-ink">
              Ready to import
            </p>
            <span className="text-xs font-bold text-muted">
              Projects are added as drafts so you can polish them first.
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
            {draft.display_name && (
              <div className="rounded-xl border border-ink/25 bg-surface px-3 py-2">
                <span className="font-mono text-[10px] font-bold uppercase text-muted">Name</span>
                <p className="font-extrabold text-ink">{draft.display_name}</p>
              </div>
            )}
            {draft.headline && (
              <div className="rounded-xl border border-ink/25 bg-surface px-3 py-2">
                <span className="font-mono text-[10px] font-bold uppercase text-muted">Headline</span>
                <p className="font-bold text-ink line-clamp-2">{draft.headline}</p>
              </div>
            )}
          </div>

          {draft.skills.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {draft.skills.map((s) => (
                <span
                  key={s}
                  className="rounded-full border border-ink bg-surface px-2.5 py-0.5 text-[11px] font-extrabold text-ink"
                >
                  {s}
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-3 text-xs font-bold text-muted">
            {draft.experiences.length > 0 && (
              <span className="inline-flex items-center gap-1 text-ink">
                <Briefcase className="h-3.5 w-3.5" />
                {draft.experiences.length} experience role(s)
              </span>
            )}
            {draft.projects.length > 0 && (
              <span className="inline-flex items-center gap-1 text-ink">
                <FolderKanban className="h-3.5 w-3.5" />
                {draft.projects.length} draft project(s)
              </span>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDraft(null)}
            >
              Discard
            </Button>
            <Button
              type="button"
              variant="accent"
              size="sm"
              disabled={applying}
              onClick={handleApply}
            >
              <Check className="h-3.5 w-3.5" />
              {applying ? "Applying..." : "Apply to my Folio"}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
