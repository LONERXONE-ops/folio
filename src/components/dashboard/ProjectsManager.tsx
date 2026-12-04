"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select, Textarea } from "@/components/ui/FormFields";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/ToastProvider";
import { useUnsavedChanges } from "@/hooks/useUnsavedChanges";
import { uploadCompressedImage } from "@/lib/client-upload";
import { getCloudinaryUrl } from "@/lib/media-url";
import { slugify } from "@/lib/validation";
import type {
  MediaType,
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
  FileText,
  Film,
  GripVertical,
  ImageIcon,
  Link2,
  Lock,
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

  // Gallery add inputs
  const [mediaType, setMediaType] = useState<MediaType>("image");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaAlt, setMediaAlt] = useState("");
  const [mediaCaption, setMediaCaption] = useState("");

  const isEditorDirty = useMemo(() => {
    if (!editor) return false;
    return JSON.stringify(editor) !== editorBaseline;
  }, [editor, editorBaseline]);

  useUnsavedChanges(isEditorDirty);

  function openEditor(next: EditorState) {
    setEditor(next);
    setEditorBaseline(JSON.stringify(next));
  }

  function closeEditor() {
    if (
      isEditorDirty &&
      !window.confirm("You have unsaved project changes. Discard them?")
    ) {
      return;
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
    if (!window.confirm(`Delete "${p.title}" permanently?`)) return;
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

  async function handleGalleryFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editor?.id) return;
    const altText = mediaAlt.trim();
    if (!altText) {
      flash("err", "Add descriptive alt text / label before uploading media.");
      e.target.value = "";
      return;
    }
    setUploading(true);
    try {
      const uploaded = await uploadCompressedImage(file, "gallery");
      const kind: MediaType = file.type === "application/pdf" ? "pdf" : "image";
      const res = await fetch(`/api/projects/${editor.id}/media`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: kind,
          url: uploaded.url,
          public_id: uploaded.public_id,
          width: uploaded.width,
          height: uploaded.height,
          alt_text: altText,
          caption: mediaCaption.trim(),
        }),
      });
      const data = (await res.json()) as { media?: ProjectMedia; error?: string };
      if (!res.ok || !data.media) {
        flash("err", data.error ?? "Failed to attach media.");
        return;
      }
      const nextMedia = [...editor.media, data.media];
      const nextEditor = { ...editor, media: nextMedia };
      setEditor(nextEditor);
      setEditorBaseline(JSON.stringify(nextEditor));
      setProjects((prev) =>
        prev.map((p) => (p.id === editor.id ? { ...p, media: nextMedia } : p))
      );
      setMediaAlt("");
      setMediaCaption("");
      flash("ok", "Media attached.");
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleAddGalleryUrl() {
    if (!editor?.id || !mediaUrl.trim()) return;
    if (!mediaAlt.trim()) {
      flash("err", "Please add alt text / label for accessibility before adding media.");
      return;
    }
    const res = await fetch(`/api/projects/${editor.id}/media`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: mediaType,
        url: mediaUrl.trim(),
        alt_text: mediaAlt.trim(),
        caption: mediaCaption.trim(),
      }),
    });
    const data = (await res.json()) as { media?: ProjectMedia; error?: string };
    if (!res.ok || !data.media) {
      flash("err", data.error ?? "Could not add media URL.");
      return;
    }
    const nextMedia = [...editor.media, data.media];
    const nextEditor = { ...editor, media: nextMedia };
    setEditor(nextEditor);
    setEditorBaseline(JSON.stringify(nextEditor));
    setProjects((prev) =>
      prev.map((p) => (p.id === editor.id ? { ...p, media: nextMedia } : p))
    );
    setMediaUrl("");
    setMediaAlt("");
    setMediaCaption("");
    flash("ok", "Gallery item added.");
  }

  async function handleRemoveMedia(mediaId: string) {
    if (!editor?.id) return;
    const res = await fetch(
      `/api/projects/${editor.id}/media?mediaId=${encodeURIComponent(mediaId)}`,
      { method: "DELETE" }
    );
    if (!res.ok) return flash("err", "Could not remove media.");
    const nextMedia = editor.media.filter((m) => m.id !== mediaId);
    setEditor({ ...editor, media: nextMedia });
    setProjects((prev) =>
      prev.map((p) => (p.id === editor.id ? { ...p, media: nextMedia } : p))
    );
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
                <Select
                  id="pr-status"
                  value={editor.status}
                  onChange={(e) =>
                    setEditor({ ...editor, status: e.target.value as ProjectStatus })
                  }
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="pr-vis">Visibility</Label>
                <Select
                  id="pr-vis"
                  value={editor.visibility}
                  onChange={(e) =>
                    setEditor({
                      ...editor,
                      visibility: e.target.value as ProjectVisibility,
                    })
                  }
                >
                  <option value="public">Public (listed on portfolio)</option>
                  <option value="unlisted">Unlisted (direct link only)</option>
                  <option value="password">Password protected (NDA)</option>
                </Select>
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
              <div className="grid gap-4 rounded-[16px] border-2 border-ink bg-surface-alt p-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="cs-problem">Problem</Label>
                  <Textarea
                    id="cs-problem"
                    rows={3}
                    value={editor.problem}
                    onChange={(e) => setEditor({ ...editor, problem: e.target.value })}
                    placeholder="What challenge was the client facing?"
                  />
                </div>
                <div>
                  <Label htmlFor="cs-process">Process</Label>
                  <Textarea
                    id="cs-process"
                    rows={3}
                    value={editor.process}
                    onChange={(e) => setEditor({ ...editor, process: e.target.value })}
                    placeholder="Research, iterations, and key decisions."
                  />
                </div>
                <div>
                  <Label htmlFor="cs-solution">Solution</Label>
                  <Textarea
                    id="cs-solution"
                    rows={3}
                    value={editor.solution}
                    onChange={(e) => setEditor({ ...editor, solution: e.target.value })}
                    placeholder="What you shipped and how it works."
                  />
                </div>
                <div>
                  <Label htmlFor="cs-result">Result</Label>
                  <Textarea
                    id="cs-result"
                    rows={3}
                    value={editor.result}
                    onChange={(e) => setEditor({ ...editor, result: e.target.value })}
                    placeholder="Metrics, client feedback, and business impact."
                  />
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

          {/* Gallery manager (available once project exists) */}
          {editor.id && (
            <div className="mt-8 border-t-2 border-ink/20 pt-6 space-y-4">
              <h3 className="font-heading text-lg font-extrabold">
                Gallery media ({editor.media.length})
              </h3>
              <p className="text-xs text-muted">
                Upload images or PDFs, or paste YouTube, Vimeo, Loom, or external links.
              </p>

              <div className="grid gap-3 rounded-[16px] border-2 border-ink bg-surface-alt p-4 sm:grid-cols-12">
                <div className="sm:col-span-3">
                  <Label htmlFor="gm-type">Type</Label>
                  <Select
                    id="gm-type"
                    value={mediaType}
                    onChange={(e) => setMediaType(e.target.value as MediaType)}
                  >
                    <option value="image">Image URL</option>
                    <option value="video">Video embed (YouTube/Vimeo/Loom)</option>
                    <option value="pdf">PDF URL</option>
                    <option value="link">External link</option>
                  </Select>
                </div>
                <div className="sm:col-span-5">
                  <Label htmlFor="gm-url">URL</Label>
                  <Input
                    id="gm-url"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
                <div className="sm:col-span-4">
                  <Label htmlFor="gm-alt">Alt text / label (required)</Label>
                  <Input
                    id="gm-alt"
                    value={mediaAlt}
                    onChange={(e) => setMediaAlt(e.target.value)}
                    placeholder="Describe this image, video, or PDF"
                  />
                </div>
                <div className="sm:col-span-8">
                  <Input
                    value={mediaCaption}
                    onChange={(e) => setMediaCaption(e.target.value)}
                    placeholder="Optional caption shown below media"
                  />
                </div>
                <div className="sm:col-span-4 flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="flex-1"
                    onClick={handleAddGalleryUrl}
                  >
                    Add URL
                  </Button>
                  <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[14px] border-2 border-ink bg-ink px-3 py-2 text-xs font-bold text-surface">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? "..." : "Upload"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/avif,application/pdf"
                      className="sr-only"
                      onChange={handleGalleryFileUpload}
                      disabled={uploading}
                    />
                  </label>
                </div>
              </div>

              {editor.media.length > 0 && (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {editor.media.map((m) => (
                    <li
                      key={m.id}
                      className="flex items-center justify-between gap-3 rounded-[14px] border-2 border-ink bg-white p-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {m.type === "image" && <ImageIcon className="h-4 w-4 shrink-0" />}
                        {m.type === "video" && <Film className="h-4 w-4 shrink-0" />}
                        {m.type === "pdf" && <FileText className="h-4 w-4 shrink-0" />}
                        {m.type === "link" && <Link2 className="h-4 w-4 shrink-0" />}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-ink">
                            {m.alt_text || m.type.toUpperCase()}
                          </p>
                          <p className="truncate font-mono text-[11px] text-muted">
                            {m.url}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label="Remove media"
                        onClick={() => handleRemoveMedia(m.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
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
        <div className="space-y-3">
          {projects.map((p, index) => (
            <div
              key={p.id}
              draggable
              onDragStart={() => setDragId(p.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(p.id)}
              className="folio-card-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <GripVertical
                  className="hidden sm:block h-5 w-5 shrink-0 cursor-grab text-muted"
                  aria-hidden="true"
                />
                {p.cover_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={getCloudinaryUrl(p.cover_url, "thumb") ?? p.cover_url}
                    alt={p.cover_alt || p.title}
                    className="h-14 w-20 shrink-0 rounded-xl border-2 border-ink object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-surface-alt font-heading text-xs font-extrabold text-muted">
                    {p.year || "WORK"}
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-base font-extrabold truncate text-ink">
                      {p.title}
                    </h3>
                    <Badge tone={p.status === "published" ? "success" : "muted"}>
                      {p.status}
                    </Badge>
                    {p.featured && <Badge tone="accent">Featured</Badge>}
                    {p.visibility !== "public" && (
                      <Badge tone="default">
                        <Lock className="h-3 w-3" />
                        {p.visibility}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-muted truncate">
                    /{username}/{p.slug}
                    {p.role ? ` · ${p.role}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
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
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete ${p.title}`}
                  onClick={() => handleDelete(p)}
                >
                  <Trash2 className="h-4 w-4 text-red-700" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
