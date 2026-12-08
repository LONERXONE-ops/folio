"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/FormFields";
import { MarkdownEditor } from "@/components/ui/MarkdownEditor";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/ToastProvider";
import { useUnsavedChanges } from "@/hooks/useUnsavedChanges";
import { ProjectMediaManager } from "./ProjectMediaManager";
import { ProjectCard } from "@/components/cards/ProjectCard";
import { STUDIO_THEME } from "@/lib/constants";
import { getContrastInk } from "@/lib/utils";
import { uploadCompressedImage } from "@/lib/client-upload";
import { slugify } from "@/lib/validation";
import type {
  Project,
  ProjectMedia,
  ProjectStatus,
  ProjectVisibility,
} from "@/types/folio";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";

interface ProjectsManagerProps {
  username: string;
  initialProjects: Project[];
  startNew?: boolean;
}

interface EditorState {
  id?: string;
  title: string;
  slug: string;
  description: string;
  role: string;
  client: string;
  year: string;
  tagsText: string;
  cover_url: string;
  cover_public_id: string | null;
  cover_alt: string;
  outcome: string;
  external_url: string;
  status: ProjectStatus;
  featured: boolean;
  visibility: ProjectVisibility;
  password: string;
  caseStudyEnabled: boolean;
  problem: string;
  process: string;
  solution: string;
  result: string;
  media: ProjectMedia[];
}

function emptyEditor(): EditorState {
  return {
    title: "",
    slug: "",
    description: "",
    role: "",
    client: "",
    year: String(new Date().getFullYear()),
    tagsText: "",
    cover_url: "",
    cover_public_id: null,
    cover_alt: "",
    outcome: "",
    external_url: "",
    status: "published",
    featured: false,
    visibility: "public",
    password: "",
    caseStudyEnabled: false,
    problem: "",
    process: "",
    solution: "",
    result: "",
    media: [],
  };
}

function projectToEditor(p: Project): EditorState {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    description: p.description,
    role: p.role,
    client: p.client ?? "",
    year: p.year,
    tagsText: p.tags.join(", "),
    cover_url: p.cover_url ?? "",
    cover_public_id: p.cover_public_id ?? null,
    cover_alt: p.cover_alt ?? "",
    outcome: p.outcome,
    external_url: p.external_url ?? "",
    status: p.status,
    featured: p.featured,
    visibility: p.visibility,
    password: "",
    caseStudyEnabled: Boolean(p.case_study?.enabled),
    problem: p.case_study?.problem ?? "",
    process: p.case_study?.process ?? "",
    solution: p.case_study?.solution ?? "",
    result: p.case_study?.result ?? "",
    media: p.media ?? [],
  };
}

export function ProjectsManager({
  username,
  initialProjects,
  startNew = false,
}: ProjectsManagerProps) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [editor, setEditor] = useState<EditorState | null>(() =>
    startNew ? emptyEditor() : null
  );
  const [editorBaseline, setEditorBaseline] = useState<string>(() =>
    startNew ? JSON.stringify(emptyEditor()) : ""
  );
  const [saving, setSaving] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);

  const isEditorDirty = useMemo(() => {
    if (!editor) return false;
    return JSON.stringify(editor) !== editorBaseline;
  }, [editor, editorBaseline]);

  useUnsavedChanges(isEditorDirty);

  function openEditor(next: EditorState) {
    setEditor(next);
    setEditorBaseline(JSON.stringify(next));
  }

  async function closeEditor() {
    if (isEditorDirty) {
      const ok = await confirm({
        title: "Discard unsaved project changes?",
        description:
          "Your edits to this project have not been saved yet. Discard them and return to the list?",
        confirmLabel: "Discard changes",
        cancelLabel: "Keep editing",
        tone: "danger",
      });
      if (!ok) return;
    }
    setEditor(null);
    setEditorBaseline("");
  }

  function flash(type: "ok" | "err", text: string) {
    if (type === "ok") toast.success(text);
    else toast.error(text);
  }

  async function handleDuplicate(p: Project) {
    setDuplicatingId(p.id);
    try {
      const res = await fetch(`/api/projects/${p.id}/duplicate`, {
        method: "POST",
      });
      const data = (await res.json()) as { project?: Project; error?: string };
      if (!res.ok || !data.project) {
        flash("err", data.error ?? "Could not duplicate project.");
        return;
      }
      setProjects((prev) => [...prev, data.project!]);
      flash("ok", `Duplicated "${p.title}" as a draft.`);
      router.refresh();
    } catch {
      flash("err", "Network error duplicating project.");
    } finally {
      setDuplicatingId(null);
    }
  }

  async function saveOrder(nextList: Project[]) {
    setProjects(nextList);
    await fetch("/api/projects/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: nextList.map((p) => p.id) }),
    });
    router.refresh();
  }

  function moveProject(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= projects.length) return;
    const copy = [...projects];
    const [moved] = copy.splice(index, 1);
    if (!moved) return;
    copy.splice(target, 0, moved);
    void saveOrder(copy);
  }

  function handleDrop(targetId: string) {
    if (!dragId || dragId === targetId) return;
    const fromIdx = projects.findIndex((p) => p.id === dragId);
    const toIdx = projects.findIndex((p) => p.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const copy = [...projects];
    const [moved] = copy.splice(fromIdx, 1);
    if (!moved) return;
    copy.splice(toIdx, 0, moved);
    setDragId(null);
    void saveOrder(copy);
  }

  async function toggleStatus(p: Project) {
    const nextStatus: ProjectStatus =
      p.status === "published" ? "draft" : "published";
    const res = await fetch(`/api/projects/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) return flash("err", "Could not update status.");
    setProjects((prev) =>
      prev.map((item) =>
        item.id === p.id ? { ...item, status: nextStatus } : item
      )
    );
    flash("ok", nextStatus === "published" ? "Project published." : "Moved to drafts.");
  }

  async function toggleFeatured(p: Project) {
    const nextFeatured = !p.featured;
    const res = await fetch(`/api/projects/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ featured: nextFeatured }),
    });
    if (!res.ok) return flash("err", "Could not update featured flag.");
    setProjects((prev) =>
      prev.map((item) => ({
        ...item,
        featured: item.id === p.id ? nextFeatured : false,
      }))
    );
    flash("ok", nextFeatured ? "Set as featured project." : "Removed featured flag.");
  }

  async function handleDelete(p: Project) {
    const ok = await confirm({
      title: `Delete "${p.title}"?`,
      description:
        "This permanently removes the project and its attached media. This cannot be undone.",
      confirmLabel: "Delete project",
      cancelLabel: "Cancel",
      tone: "danger",
    });
    if (!ok) return;
    const res = await fetch(`/api/projects/${p.id}`, { method: "DELETE" });
    if (!res.ok) return flash("err", "Could not delete project.");
    setProjects((prev) => prev.filter((item) => item.id !== p.id));
    flash("ok", "Project deleted.");
    router.refresh();
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    setUploading(true);
    try {
      const uploaded = await uploadCompressedImage(file, "covers");
      setEditor({
        ...editor,
        cover_url: uploaded.url,
        cover_public_id: uploaded.public_id,
      });
      flash("ok", "Cover uploaded to Cloudinary.");
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveEditor(e: React.FormEvent) {
    e.preventDefault();
    if (!editor) return;
    if (editor.cover_url.trim() && !editor.cover_alt.trim()) {
      flash("err", "Please add alt text describing your cover image.");
      return;
    }
    setSaving(true);

    const tags = editor.tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 12);

    const payload = {
      title: editor.title.trim(),
      slug: editor.slug.trim() || slugify(editor.title),
      description: editor.description.trim(),
      role: editor.role.trim(),
      client: editor.client.trim() || null,
      year: editor.year.trim(),
      tags,
      cover_url: editor.cover_url.trim() || null,
      cover_public_id: editor.cover_url.trim() ? editor.cover_public_id : null,
      cover_alt: editor.cover_alt.trim() || editor.title.trim(),
      outcome: editor.outcome.trim(),
      external_url: editor.external_url.trim() || null,
      status: editor.status,
      featured: editor.featured,
      visibility: editor.visibility,
      password:
        editor.visibility === "password" && editor.password.trim()
          ? editor.password.trim()
          : undefined,
      case_study: {
        enabled: editor.caseStudyEnabled,
        problem: editor.problem.trim(),
        process: editor.process.trim(),
        solution: editor.solution.trim(),
        result: editor.result.trim(),
      },
    };

    try {
      const isEdit = Boolean(editor.id);
      const res = await fetch(
        isEdit ? `/api/projects/${editor.id}` : "/api/projects",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = (await res.json()) as { project?: Project; error?: string };
      if (!res.ok || !data.project) {
        flash("err", data.error ?? "Failed to save project.");
        return;
      }

      if (isEdit) {
        setProjects((prev) =>
          prev.map((p) =>
            p.id === data.project!.id
              ? { ...data.project!, media: editor.media }
              : payload.featured
                ? { ...p, featured: false }
                : p
          )
        );
        setEditorBaseline(JSON.stringify(editor));
        flash("ok", "Project updated!");
      } else {
        const created = { ...data.project, media: [] };
        setProjects((prev) => [
          ...prev.map((p) => (payload.featured ? { ...p, featured: false } : p)),
          created,
        ]);
        openEditor(projectToEditor(created));
        flash("ok", "Project created! Attach gallery media below anytime.");
      }
      router.refresh();
    } catch {
      flash("err", "Network error saving project.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted">
            Drag to reorder projects or open one to edit its case study and gallery.
          </p>
        </div>
        <Button variant="accent" onClick={() => openEditor(emptyEditor())}>
          <Plus className="h-4 w-4" />
          Add project
        </Button>
      </div>

      {/* Editor panel */}
      {editor && (
        <Card>
          <div className="mb-5 flex items-center justify-between gap-3 border-b-2 border-ink/15 pb-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <h2 className="font-heading text-xl font-extrabold truncate">
                {editor.id ? `Edit: ${editor.title}` : "New project"}
              </h2>
              {isEditorDirty && <Badge tone="accent">Unsaved</Badge>}
            </div>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Close project editor"
              onClick={closeEditor}
            >
              <X className="h-4 w-4" />
              Close
            </Button>
          </div>

          <form onSubmit={handleSaveEditor} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="pr-title">Title</Label>
                <Input
                  id="pr-title"
                  value={editor.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setEditor({
                      ...editor,
                      title: nextTitle,
                      slug: editor.id ? editor.slug : slugify(nextTitle),
                    });
                  }}
                  placeholder="Kora Mobile Checkout"
                  required
                />
              </div>
              <div>
                <Label htmlFor="pr-slug">URL slug</Label>
                <Input
                  id="pr-slug"
                  value={editor.slug}
                  onChange={(e) =>
                    setEditor({
                      ...editor,
                      slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                    })
                  }
                  placeholder="kora-mobile-checkout"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="pr-role">Your role</Label>
                <Input
                  id="pr-role"
                  value={editor.role}
                  onChange={(e) => setEditor({ ...editor, role: e.target.value })}
                  placeholder="Lead Designer"
                />
              </div>
              <div>
                <Label htmlFor="pr-client">Client (optional)</Label>
                <Input
                  id="pr-client"
                  value={editor.client}
                  onChange={(e) => setEditor({ ...editor, client: e.target.value })}
                  placeholder="Kora Studio"
                />
              </div>
              <div>
                <Label htmlFor="pr-year">Year</Label>
                <Input
                  id="pr-year"
                  value={editor.year}
                  onChange={(e) => setEditor({ ...editor, year: e.target.value })}
                  placeholder="2026"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="pr-desc">Summary</Label>
              <Textarea
                id="pr-desc"
                value={editor.description}
                onChange={(e) => setEditor({ ...editor, description: e.target.value })}
                placeholder="What did you build, and why did it matter?"
                rows={3}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="pr-outcome">Outcome / Results</Label>
                <Input
                  id="pr-outcome"
                  value={editor.outcome}
                  onChange={(e) => setEditor({ ...editor, outcome: e.target.value })}
                  placeholder="+34% mobile conversion in 6 weeks"
                />
              </div>
              <div>
                <Label htmlFor="pr-tags">Tags (comma separated)</Label>
                <Input
                  id="pr-tags"
                  value={editor.tagsText}
                  onChange={(e) => setEditor({ ...editor, tagsText: e.target.value })}
                  placeholder="Product Design, Fintech, Mobile"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="pr-cover">Cover image</Label>
                <div className="flex gap-2">
                  <Input
                    id="pr-cover"
                    value={editor.cover_url}
                    onChange={(e) =>
                      setEditor({
                        ...editor,
                        cover_url: e.target.value,
                        cover_public_id: null,
                      })
                    }
                    placeholder="https://... or upload"
                  />
                  <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[14px] border-2 border-ink bg-surface px-3.5 text-xs font-bold hover:bg-surface-alt">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? "..." : "Upload"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/avif"
                      className="sr-only"
                      onChange={handleCoverUpload}
                      disabled={uploading}
                    />
                  </label>
                </div>
              </div>
              <div>
                <Label htmlFor="pr-alt">
                  Cover alt text {editor.cover_url.trim() ? "(required)" : "(accessibility)"}
                </Label>
                <Input
                  id="pr-alt"
                  value={editor.cover_alt}
                  onChange={(e) => setEditor({ ...editor, cover_alt: e.target.value })}
                  placeholder="Describe the cover visual for screen readers"
                  required={Boolean(editor.cover_url.trim())}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="pr-status">Status</Label>
                <CustomSelect
                  id="pr-status"
                  ariaLabel="Project status"
                  value={editor.status}
                  onValueChange={(val) =>
                    setEditor({ ...editor, status: val as ProjectStatus })
                  }
                  options={[
                    { value: "published", label: "Published" },
                    { value: "draft", label: "Draft" },
                  ]}
                />
              </div>
              <div>
                <Label htmlFor="pr-vis">Visibility</Label>
                <CustomSelect
                  id="pr-vis"
                  ariaLabel="Project visibility"
                  value={editor.visibility}
                  onValueChange={(val) =>
                    setEditor({
                      ...editor,
                      visibility: val as ProjectVisibility,
                    })
                  }
                  options={[
                    { value: "public", label: "Public (listed on portfolio)" },
                    { value: "unlisted", label: "Unlisted (direct link only)" },
                    { value: "password", label: "Password protected (NDA)" },
                  ]}
                />
              </div>
              <div>
                <Label htmlFor="pr-ext">Live link (optional)</Label>
                <Input
                  id="pr-ext"
                  value={editor.external_url}
                  onChange={(e) =>
                    setEditor({ ...editor, external_url: e.target.value })
                  }
                  placeholder="https://client-site.com"
                />
              </div>
            </div>

            {editor.visibility === "password" && (
              <div>
                <Label htmlFor="pr-pass">
                  NDA password {editor.id ? "(leave blank to keep existing)" : ""}
                </Label>
                <Input
                  id="pr-pass"
                  type="password"
                  value={editor.password}
                  onChange={(e) => setEditor({ ...editor, password: e.target.value })}
                  placeholder="Minimum 4 characters"
                  minLength={4}
                  required={!editor.id}
                />
              </div>
            )}

            <div className="flex flex-wrap gap-5 pt-1">
              <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editor.featured}
                  onChange={(e) =>
                    setEditor({ ...editor, featured: e.target.checked })
                  }
                  className="h-4 w-4 accent-ink"
                />
                Feature at top of portfolio
              </label>

              <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editor.caseStudyEnabled}
                  onChange={(e) =>
                    setEditor({ ...editor, caseStudyEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-ink"
                />
                Use Case Study layout (Problem / Process / Solution / Result)
              </label>
            </div>

            {editor.caseStudyEnabled && (
              <div className="space-y-4 rounded-[16px] border-2 border-ink bg-surface-alt p-4">
                <p className="text-xs font-semibold text-muted">
                  Supports Markdown formatting: headings, **bold**, *italic*, bullet/numbered lists, quotes, and links.
                </p>
                <div className="grid gap-4 lg:grid-cols-2">
                  <div>
                    <Label htmlFor="cs-problem">01 · Problem</Label>
                    <MarkdownEditor
                      id="cs-problem"
                      rows={4}
                      value={editor.problem}
                      onChange={(val) => setEditor({ ...editor, problem: val })}
                      placeholder="What challenge was the client facing?"
                    />
                  </div>
                  <div>
                    <Label htmlFor="cs-process">02 · Process</Label>
                    <MarkdownEditor
                      id="cs-process"
                      rows={4}
                      value={editor.process}
                      onChange={(val) => setEditor({ ...editor, process: val })}
                      placeholder="Research, iterations, and key decisions."
                    />
                  </div>
                  <div>
                    <Label htmlFor="cs-solution">03 · Solution</Label>
                    <MarkdownEditor
                      id="cs-solution"
                      rows={4}
                      value={editor.solution}
                      onChange={(val) => setEditor({ ...editor, solution: val })}
                      placeholder="What you shipped and how it works."
                    />
                  </div>
                  <div>
                    <Label htmlFor="cs-result">04 · Result</Label>
                    <MarkdownEditor
                      id="cs-result"
                      rows={4}
                      value={editor.result}
                      onChange={(val) => setEditor({ ...editor, result: val })}
                      placeholder="Metrics, client feedback, and business impact."
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="ghost" onClick={closeEditor}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" size="lg" disabled={saving}>
                {saving ? "Saving..." : editor.id ? "Save changes" : "Create project"}
              </Button>
            </div>
          </form>

          {/* Unified Multi-Format Media Manager (available once project exists) */}
          {editor.id && (
            <ProjectMediaManager
              projectId={editor.id}
              projectTitle={editor.title || "Project"}
              media={editor.media}
              onChange={(nextMedia) => {
                const nextEditor = { ...editor, media: nextMedia };
                setEditor(nextEditor);
                setEditorBaseline(JSON.stringify(nextEditor));
                setProjects((prev) =>
                  prev.map((p) =>
                    p.id === editor.id ? { ...p, media: nextMedia } : p
                  )
                );
              }}
              onSetAsCover={(url, publicId, altText) => {
                setEditor({
                  ...editor,
                  cover_url: url,
                  cover_public_id: publicId,
                  cover_alt: altText || editor.cover_alt || editor.title,
                });
                flash("ok", "Set as project cover! Click Save changes to publish.");
              }}
            />
          )}
        </Card>
      )}

      {/* Project list */}
      {projects.length === 0 ? (
        <EmptyState
          title="Your portfolio is waiting for its first project"
          description="Add a case study, design drop, repo, or video reel. You can keep it as a draft until it's ready."
          action={
            <Button variant="accent" onClick={() => openEditor(emptyEditor())}>
              <Plus className="h-4 w-4" />
              Create first project
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 items-start">
          {projects.map((p, index) => (
            <ProjectCard
              key={p.id}
              project={p}
              mode="dashboard"
              palette={STUDIO_THEME.light}
              accent={STUDIO_THEME.defaultAccent}
              accentInk={getContrastInk(STUDIO_THEME.defaultAccent)}
              headingFontStyle={{
                fontFamily: "var(--font-bricolage), system-ui, sans-serif",
              }}
              draggable
              onDragStart={() => setDragId(p.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(p.id)}
              dashboardActions={
                <>
                  <div className="flex flex-wrap items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Move project up"
                      disabled={index === 0}
                      onClick={() => moveProject(index, -1)}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Move project down"
                      disabled={index === projects.length - 1}
                      onClick={() => moveProject(index, 1)}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Toggle featured"
                      title="Feature project"
                      onClick={() => toggleFeatured(p)}
                    >
                      <Star
                        className={`h-4 w-4 ${p.featured ? "fill-accent text-ink" : ""}`}
                      />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={p.status === "published" ? "Unpublish" : "Publish"}
                      title={p.status === "published" ? "Unpublish" : "Publish"}
                      onClick={() => toggleStatus(p)}
                    >
                      {p.status === "published" ? (
                        <Eye className="h-4 w-4" />
                      ) : (
                        <EyeOff className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Duplicate ${p.title}`}
                      title="Duplicate project as draft"
                      disabled={duplicatingId === p.id}
                      onClick={() => handleDuplicate(p)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete ${p.title}`}
                      onClick={() => handleDelete(p)}
                    >
                      <Trash2 className="h-4 w-4 text-red-700" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openEditor(projectToEditor(p))}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    {p.status === "published" && (
                      <a
                        href={`/${username}/${p.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`View ${p.title}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-white text-ink hover:bg-surface-alt"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
