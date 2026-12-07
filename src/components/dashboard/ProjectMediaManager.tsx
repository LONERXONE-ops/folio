"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/FormFields";
import { Combobox } from "@/components/ui/Combobox";
import { useToast } from "@/components/ui/ToastProvider";
import { STUDIO_THEME } from "@/lib/constants";
import { getContrastInk } from "@/lib/utils";
import {
  detectKindFromFile,
  detectKindFromUrl,
  formatBytes,
  getFileExtension,
  KIND_LABELS,
  KIND_SIZE_LIMITS,
  PROVIDER_LABELS,
} from "@/lib/media/kinds";
import { uploadProjectMediaFile } from "@/lib/client-upload";
import { MediaKindBadge, MediaViewer } from "@/components/media/MediaRegistry";
import type {
  MediaKind,
  MediaProvider,
  ProjectMedia,
  ProjectMediaMetadata,
} from "@/types/folio";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Code2,
  Columns2,
  Edit3,
  Eye,
  Info,
  Link2,
  RefreshCw,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";

interface ProjectMediaManagerProps {
  projectId: string;
  projectTitle: string;
  media: ProjectMedia[];
  onChange: (nextMedia: ProjectMedia[]) => void;
  onSetAsCover?: (url: string, publicId: string | null, altText: string) => void;
}

type AddMode = "drop" | "url" | "code" | "compare";

const PREVIEW_PALETTE = STUDIO_THEME.light;
const PREVIEW_ACCENT = STUDIO_THEME.defaultAccent;
const PREVIEW_ACCENT_INK = getContrastInk(PREVIEW_ACCENT);
const PREVIEW_CARD_STYLE: React.CSSProperties = {
  backgroundColor: PREVIEW_PALETTE.surface,
  border: `${STUDIO_THEME.borderStyle} ${PREVIEW_PALETTE.border}`,
  borderRadius: STUDIO_THEME.radius,
  boxShadow: `4px 4px 0 ${PREVIEW_PALETTE.border}`,
};

export function ProjectMediaManager({
  projectId,
  projectTitle,
  media,
  onChange,
  onSetAsCover,
}: ProjectMediaManagerProps) {
  const toast = useToast();
  const [mode, setMode] = useState<AddMode>("drop");
  const [dragOver, setDragOver] = useState(false);

  // Upload state with progress & retry
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [failedFile, setFailedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Staged draft item before saving (shows live preview!)
  const [draft, setDraft] = useState<{
    kind: MediaKind;
    provider: MediaProvider;
    url: string;
    public_id: string | null;
    embed_id: string | null;
    poster_url: string;
    poster_public_id: string | null;
    duration_seconds: number | null;
    width: number | null;
    height: number | null;
    size_bytes: number | null;
    mime_type: string | null;
    alt_text: string;
    caption: string;
    transcript: string;
    muted_loop: boolean;
    page_count: string;
    metadata: ProjectMediaMetadata;
  } | null>(null);

  // Paste URL input
  const [pastedUrl, setPastedUrl] = useState("");
  const [fetchingPreview, setFetchingPreview] = useState(false);

  // Code snippet inputs
  const [codeLang, setCodeLang] = useState("typescript");
  const [codeFilename, setCodeFilename] = useState("checkout.ts");
  const [codeText, setCodeText] = useState("");
  const [codeGithubUrl, setCodeGithubUrl] = useState("");

  // Before/After inputs
  const [beforeUrl, setBeforeUrl] = useState("");
  const [afterUrl, setAfterUrl] = useState("");
  const [beforeLabel, setBeforeLabel] = useState("Before");
  const [afterLabel, setAfterLabel] = useState("After");

  // Editing an existing saved media item
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAlt, setEditAlt] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editTranscript, setEditTranscript] = useState("");
  const [editPosterUrl, setEditPosterUrl] = useState("");
  const [previewItemId, setPreviewItemId] = useState<string | null>(null);
  const [savingItem, setSavingItem] = useState(false);

  async function processFileUpload(file: File) {
    setUploadError(null);
    setFailedFile(null);
    setUploading(true);
    setProgress(5);

    const guessedKind = detectKindFromFile(file.name, file.type);
    const limit = KIND_SIZE_LIMITS[guessedKind];
    if (file.size > limit) {
      setUploading(false);
      setProgress(0);
      setUploadError(
        `${file.name} (${formatBytes(file.size)}) exceeds the ${formatBytes(limit)} limit for ${KIND_LABELS[guessedKind]}.`
      );
      return;
    }

    try {
      const uploaded = await uploadProjectMediaFile(file, {
        folder: "gallery",
        kind: guessedKind,
        onProgress: (p) => setProgress(p),
      });

      const ext = getFileExtension(file.name);
      const baseTitle = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
      setDraft({
        kind: uploaded.kind,
        provider: "cloudinary",
        url: uploaded.url,
        public_id: uploaded.public_id,
        embed_id: null,
        poster_url: "",
        poster_public_id: null,
        duration_seconds: uploaded.duration_seconds,
        width: uploaded.width,
        height: uploaded.height,
        size_bytes: uploaded.size_bytes,
        mime_type: uploaded.mime_type,
        alt_text: uploaded.kind === "image" ? "" : file.name,
        caption: "",
        transcript: "",
        muted_loop: false,
        page_count: "",
        metadata:
          uploaded.kind === "file"
            ? { filename: file.name, extension: ext }
            : { filename: baseTitle },
      });
      toast.success(
        `${KIND_LABELS[uploaded.kind]} uploaded! Add details below and click Attach to project.`
      );
    } catch (err) {
      setFailedFile(file);
      const message = err instanceof Error ? err.message : "Upload failed.";
      setUploadError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  }

  async function handlePosterUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !draft) return;
    setUploading(true);
    try {
      const uploaded = await uploadProjectMediaFile(file, {
        folder: "posters",
        kind: "image",
      });
      setDraft({
        ...draft,
        poster_url: uploaded.url,
        poster_public_id: uploaded.public_id,
      });
      toast.success("Poster image uploaded!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Poster upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDetectUrl() {
    const clean = pastedUrl.trim();
    if (!clean) return;
    if (!clean.startsWith("https://")) {
      toast.error("Please paste a public https:// URL.");
      return;
    }

    setFetchingPreview(true);
    try {
      const res = await fetch("/api/media/link-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: clean }),
      });
      const data = (await res.json()) as {
        kind?: MediaKind;
        provider?: MediaProvider;
        embed_id?: string;
        poster_url?: string | null;
        domain?: string;
        og_title?: string;
        og_description?: string;
        og_image?: string | null;
        github_repo?: ProjectMediaMetadata["github_repo"];
        error?: string;
      };

      if (!res.ok) {
        // Fallback to pure URL classifier if remote site blocked scraping
        const fallback = detectKindFromUrl(clean);
        setDraft({
          kind: fallback.kind,
          provider: fallback.provider,
          url: clean,
          public_id: null,
          embed_id: fallback.embedId ?? null,
          poster_url: fallback.posterUrl ?? "",
          poster_public_id: null,
          duration_seconds: null,
          width: null,
          height: null,
          size_bytes: null,
          mime_type: null,
          alt_text: fallback.kind === "image" ? "" : new URL(clean).hostname,
          caption: "",
          transcript: "",
          muted_loop: false,
          page_count: "",
          metadata: { domain: new URL(clean).hostname.replace(/^www\./, "") },
        });
        toast.info(data.error ?? "Added URL — fill in title and caption below.");
        return;
      }

      const detectedKind = data.kind ?? "link";
      setDraft({
        kind: detectedKind,
        provider: data.provider ?? "other",
        url: clean,
        public_id: null,
        embed_id: data.embed_id ?? null,
        poster_url: data.poster_url ?? data.og_image ?? "",
        poster_public_id: null,
        duration_seconds: null,
        width: null,
        height: null,
        size_bytes: null,
        mime_type: null,
        alt_text:
          detectedKind === "image"
            ? ""
            : data.og_title ||
              (data.provider && data.provider !== "other"
                ? `${PROVIDER_LABELS[data.provider]} preview`
                : data.domain || "External link"),
        caption: data.og_description ?? "",
        transcript: "",
        muted_loop: false,
        page_count: "",
        metadata: {
          og_title: data.og_title,
          og_description: data.og_description,
          og_image: data.og_image ?? undefined,
          domain: data.domain,
          github_repo: data.github_repo,
        },
      });
      toast.success(`Detected ${KIND_LABELS[detectedKind]}! Preview ready below.`);
    } catch {
      toast.error("Could not inspect URL right now.");
    } finally {
      setFetchingPreview(false);
    }
  }

  function stageCodeDraft() {
    if (!codeText.trim()) {
      toast.error("Paste or write a code snippet first.");
      return;
    }
    const gh = codeGithubUrl.trim();
    let githubRepo: ProjectMediaMetadata["github_repo"] = undefined;
    if (gh.startsWith("https://github.com/")) {
      const segs = new URL(gh).pathname.split("/").filter(Boolean);
      if (segs.length >= 2) {
        githubRepo = { owner: segs[0]!, name: segs[1]!, url: gh, language: codeLang };
      }
    }
    setDraft({
      kind: "code",
      provider: "other",
      url: gh || "",
      public_id: null,
      embed_id: null,
      poster_url: "",
      poster_public_id: null,
      duration_seconds: null,
      width: null,
      height: null,
      size_bytes: null,
      mime_type: "text/plain",
      alt_text: codeFilename.trim() || `snippet.${codeLang}`,
      caption: "",
      transcript: "",
      muted_loop: false,
      page_count: "",
      metadata: {
        language: codeLang,
        filename: codeFilename.trim() || `snippet.${codeLang}`,
        code: codeText,
        github_repo: githubRepo,
      },
    });
  }

  function stageCompareDraft() {
    if (!beforeUrl.trim() || !afterUrl.trim()) {
      toast.error("Provide both Before and After image URLs.");
      return;
    }
    setDraft({
      kind: "image",
      provider: beforeUrl.includes("res.cloudinary.com") ? "cloudinary" : "other",
      url: beforeUrl.trim(),
      public_id: null,
      embed_id: null,
      poster_url: "",
      poster_public_id: null,
      duration_seconds: null,
      width: null,
      height: null,
      size_bytes: null,
      mime_type: null,
      alt_text: `${beforeLabel} vs ${afterLabel} comparison`,
      caption: "",
      transcript: "",
      muted_loop: false,
      page_count: "",
      metadata: {
        compare_url: afterUrl.trim(),
        before_label: beforeLabel.trim() || "Before",
        after_label: afterLabel.trim() || "After",
      },
    });
  }

  async function saveDraftToProject() {
    if (!draft) return;
    if (draft.kind === "image" && !draft.alt_text.trim()) {
      toast.error("Alt text is required for images (accessibility).");
      return;
    }

    setSavingItem(true);
    try {
      const mergedMeta: ProjectMediaMetadata = {
        ...draft.metadata,
        ...(draft.kind === "video" ? { muted_loop: draft.muted_loop } : {}),
        ...(draft.kind === "pdf" && Number(draft.page_count) > 0
          ? { page_count: Number(draft.page_count) }
          : {}),
      };

      const res = await fetch(`/api/projects/${projectId}/media`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: draft.kind,
          type: draft.kind,
          provider: draft.provider,
          url: draft.url,
          public_id: draft.public_id,
          embed_id: draft.embed_id,
          poster_url: draft.poster_url.trim() || null,
          poster_public_id: draft.poster_public_id,
          duration_seconds: draft.duration_seconds,
          width: draft.width,
          height: draft.height,
          size_bytes: draft.size_bytes,
          mime_type: draft.mime_type,
          alt_text: draft.alt_text.trim(),
          caption: draft.caption.trim(),
          transcript: draft.transcript.trim(),
          metadata: mergedMeta,
        }),
      });
      const data = (await res.json()) as { media?: ProjectMedia; error?: string };
      if (!res.ok || !data.media) {
        toast.error(data.error ?? "Could not attach media.");
        return;
      }

      onChange([...media, data.media]);
      setDraft(null);
      setPastedUrl("");
      setCodeText("");
      setBeforeUrl("");
      setAfterUrl("");
      setProgress(0);
      toast.success(`${KIND_LABELS[data.media.kind]} attached to project!`);
    } catch {
      toast.error("Network error saving media.");
    } finally {
      setSavingItem(false);
    }
  }

  async function moveMedia(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= media.length) return;
    const copy = [...media];
    const [moved] = copy.splice(index, 1);
    if (!moved) return;
    copy.splice(target, 0, moved);
    onChange(copy);
    await fetch(`/api/projects/${projectId}/media`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: copy.map((m) => m.id) }),
    });
  }

  async function saveExistingEdit(item: ProjectMedia) {
    setSavingItem(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/media`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaId: item.id,
          alt_text: editAlt.trim(),
          caption: editCaption.trim(),
          transcript: editTranscript.trim(),
          poster_url: editPosterUrl.trim() || null,
        }),
      });
      const data = (await res.json()) as { media?: ProjectMedia; error?: string };
      if (!res.ok || !data.media) {
        toast.error(data.error ?? "Could not update media.");
        return;
      }
      onChange(media.map((m) => (m.id === item.id ? data.media! : m)));
      setEditingId(null);
      toast.success("Media updated!");
    } catch {
      toast.error("Network error updating media.");
    } finally {
      setSavingItem(false);
    }
  }

  async function handleRemove(mediaId: string) {
    const res = await fetch(
      `/api/projects/${projectId}/media?mediaId=${encodeURIComponent(mediaId)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      toast.error("Could not remove media.");
      return;
    }
    onChange(media.filter((m) => m.id !== mediaId));
    toast.success("Media removed.");
  }

  const draftAsMedia: ProjectMedia | null = draft
    ? {
        id: "draft-preview",
        project_id: projectId,
        kind: draft.kind,
        type: draft.kind,
        provider: draft.provider,
        url: draft.url,
        public_id: draft.public_id,
        embed_id: draft.embed_id,
        poster_url: draft.poster_url || null,
        duration_seconds: draft.duration_seconds,
        width: draft.width,
        height: draft.height,
        size_bytes: draft.size_bytes,
        mime_type: draft.mime_type,
        position: media.length,
        alt_text: draft.alt_text,
        caption: draft.caption,
        transcript: draft.transcript,
        metadata: {
          ...draft.metadata,
          ...(draft.kind === "video" ? { muted_loop: draft.muted_loop } : {}),
          ...(draft.kind === "pdf" && Number(draft.page_count) > 0
            ? { page_count: Number(draft.page_count) }
            : {}),
        },
        created_at: "",
      }
    : null;

  return (
    <div className="mt-8 border-t-2 border-ink/20 pt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-heading text-lg font-extrabold">
            Project Media ({media.length})
          </h3>
          <p className="text-xs text-muted">
            Drop files up to 50 MB (images, GIF, SVG, video, audio, PDF, 3D GLB, Lottie,
            ZIP/PSD/FIG) or paste a URL to auto-detect embeds &amp; link cards.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Add media mode">
          {(
            [
              { id: "drop", label: "Upload file", icon: Upload },
              { id: "url", label: "Paste URL", icon: Link2 },
              { id: "code", label: "Code snippet", icon: Code2 },
              { id: "compare", label: "Before / After", icon: Columns2 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-ink px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                  active ? "bg-ink text-surface" : "bg-surface text-ink hover:bg-surface-alt"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Add Media Controls */}
      <div className="rounded-[18px] border-2 border-ink bg-surface-alt p-4 space-y-4">
        {mode === "drop" && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void processFileUpload(file);
            }}
            className={`flex flex-col items-center justify-center rounded-[14px] border-2 border-dashed border-ink p-6 text-center transition-colors ${
              dragOver ? "bg-accent/25" : "bg-surface"
            }`}
          >
            <Upload className="h-6 w-6 text-ink" />
            <p className="mt-2 text-sm font-extrabold text-ink">
              Drop any project file here, or choose from device
            </p>
            <p className="mt-1 text-xs text-muted">
              Images/GIF/SVG (15 MB) · Video (50 MB) · Audio MP3/WAV/M4A (30 MB) · PDF
              (25 MB) · 3D GLB (50 MB) · Lottie JSON (5 MB) · Files ZIP/PSD/FIG/DOCX (50 MB)
            </p>
            <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-ink bg-accent px-4 py-2 text-xs font-extrabold text-accent-ink shadow-[3px_3px_0_#0A0A0A]">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? `Uploading ${progress}%...` : "Choose file"}
              <input
                type="file"
                className="sr-only"
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void processFileUpload(file);
                  e.target.value = "";
                }}
              />
            </label>

            {uploading && (
              <div className="mt-4 w-full max-w-sm space-y-1">
                <div
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-2.5 w-full overflow-hidden rounded-full border border-ink bg-canvas"
                >
                  <div
                    className="h-full bg-accent transition-[width] duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="font-mono text-[11px] font-bold text-muted tabular-nums">
                  {progress}% uploaded
                </p>
              </div>
            )}

            {uploadError && (
              <div
                role="alert"
                className="mt-4 flex flex-wrap items-center justify-center gap-2 rounded-xl border-2 border-red-700 bg-red-100 px-3.5 py-2 text-xs font-bold text-red-950"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
                <span>{uploadError}</span>
                {failedFile && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void processFileUpload(failedFile)}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </Button>
                )}
              </div>
            )}
          </div>
        )}

        {mode === "url" && (
          <div className="space-y-3">
            <Label htmlFor="media-paste-url">
              Paste a URL (YouTube, Vimeo, Loom, Spotify, SoundCloud, Figma, CodePen,
              Behance, Google Slides, or any HTTPS link)
            </Label>
            <div className="flex flex-wrap gap-2">
              <Input
                id="media-paste-url"
                value={pastedUrl}
                onChange={(e) => setPastedUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... or https://www.figma.com/design/..."
                className="w-full sm:w-auto sm:flex-1 min-w-0"
              />
              <Button
                type="button"
                variant="accent"
                disabled={fetchingPreview || !pastedUrl.trim()}
                onClick={handleDetectUrl}
              >
                {fetchingPreview ? "Detecting..." : "Detect & preview"}
              </Button>
            </div>
          </div>
        )}

        {mode === "code" && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="code-lang">Language</Label>
                <Combobox
                  id="code-lang"
                  ariaLabel="Code snippet language"
                  searchPlaceholder="Search language..."
                  value={codeLang}
                  onValueChange={setCodeLang}
                  options={[
                    { value: "typescript", label: "TypeScript", keywords: "ts" },
                    { value: "tsx", label: "TSX / React", keywords: "jsx react" },
                    { value: "javascript", label: "JavaScript", keywords: "js node" },
                    { value: "python", label: "Python", keywords: "py" },
                    { value: "css", label: "CSS", keywords: "styles tailwind" },
                    { value: "html", label: "HTML", keywords: "markup" },
                    { value: "sql", label: "SQL", keywords: "postgres" },
                    { value: "rust", label: "Rust", keywords: "rs" },
                    { value: "go", label: "Go", keywords: "golang" },
                    { value: "bash", label: "Bash", keywords: "shell sh" },
                    { value: "json", label: "JSON", keywords: "config" },
                  ]}
                />
              </div>
              <div>
                <Label htmlFor="code-file">Filename</Label>
                <Input
                  id="code-file"
                  value={codeFilename}
                  onChange={(e) => setCodeFilename(e.target.value)}
                  placeholder="checkout.ts"
                />
              </div>
              <div>
                <Label htmlFor="code-gh">GitHub repo URL (optional)</Label>
                <Input
                  id="code-gh"
                  value={codeGithubUrl}
                  onChange={(e) => setCodeGithubUrl(e.target.value)}
                  placeholder="https://github.com/owner/repo"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="code-body">Code snippet</Label>
              <Textarea
                id="code-body"
                rows={5}
                value={codeText}
                onChange={(e) => setCodeText(e.target.value)}
                placeholder="export async function createCheckout() { ... }"
                className="font-mono text-xs"
              />
            </div>
            <div className="flex justify-end">
              <Button type="button" variant="accent" size="sm" onClick={stageCodeDraft}>
                Preview code block
              </Button>
            </div>
          </div>
        )}

        {mode === "compare" && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="cmp-before">Before image URL</Label>
                <Input
                  id="cmp-before"
                  value={beforeUrl}
                  onChange={(e) => setBeforeUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
              <div>
                <Label htmlFor="cmp-after">After image URL</Label>
                <Input
                  id="cmp-after"
                  value={afterUrl}
                  onChange={(e) => setAfterUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
              <div>
                <Label htmlFor="cmp-bl">Left label</Label>
                <Input
                  id="cmp-bl"
                  value={beforeLabel}
                  onChange={(e) => setBeforeLabel(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="cmp-al">Right label</Label>
                <Input
                  id="cmp-al"
                  value={afterLabel}
                  onChange={(e) => setAfterLabel(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="button" variant="accent" size="sm" onClick={stageCompareDraft}>
                Preview Before/After slider
              </Button>
            </div>
          </div>
        )}

        {/* Staged Draft Metadata Form + Live Viewer Preview */}
        {draft && draftAsMedia && (
          <div className="rounded-[16px] border-2 border-ink bg-surface p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MediaKindBadge kind={draft.kind} />
                <span className="text-xs font-extrabold text-ink">
                  Ready to attach — Live visitor preview
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDraft(null)}
              >
                <X className="h-4 w-4" />
                Cancel
              </Button>
            </div>

            {draft.kind === "file" && (
              <div className="flex items-start gap-2 rounded-xl border-2 border-ink bg-amber-100 px-3.5 py-2.5 text-xs font-bold text-ink">
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Tip: Deliverable source files download directly with no inline preview
                  — also upload an image or PDF preview so buyers can inspect the work
                  before downloading.
                </span>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="draft-alt">
                  {draft.kind === "image"
                    ? "Alt text (required for images)"
                    : "Title / accessible label"}
                </Label>
                <Input
                  id="draft-alt"
                  value={draft.alt_text}
                  onChange={(e) => setDraft({ ...draft, alt_text: e.target.value })}
                  placeholder={
                    draft.kind === "image"
                      ? "Describe the visual for screen readers"
                      : "Title shown on the viewer"
                  }
                  required={draft.kind === "image"}
                />
              </div>
              <div>
                <Label htmlFor="draft-caption">Caption (optional)</Label>
                <Input
                  id="draft-caption"
                  value={draft.caption}
                  onChange={(e) => setDraft({ ...draft, caption: e.target.value })}
                  placeholder="Short context shown underneath"
                />
              </div>
            </div>

            {(draft.kind === "video" || draft.kind === "model3d" || draft.kind === "embed") && (
              <div className="flex flex-wrap items-end gap-2">
                <div className="w-full sm:w-auto sm:flex-1 min-w-0">
                  <Label htmlFor="draft-poster">Poster image URL (optional)</Label>
                  <Input
                    id="draft-poster"
                    value={draft.poster_url}
                    onChange={(e) =>
                      setDraft({ ...draft, poster_url: e.target.value })
                    }
                    placeholder="https://... shown before playback or 3D load"
                  />
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-ink bg-white px-3.5 py-2.5 text-xs font-bold hover:bg-surface-alt">
                  <Upload className="h-3.5 w-3.5" />
                  Upload poster
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="sr-only"
                    onChange={handlePosterUpload}
                  />
                </label>
              </div>
            )}

            {draft.kind === "video" && (
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.muted_loop}
                  onChange={(e) =>
                    setDraft({ ...draft, muted_loop: e.target.checked })
                  }
                  className="h-4 w-4 accent-ink"
                />
                Muted loop clip (no sound autoplay; respects reduced-motion)
              </label>
            )}

            {draft.kind === "pdf" && (
              <div className="max-w-[180px]">
                <Label htmlFor="draft-pages">Page count (optional)</Label>
                <Input
                  id="draft-pages"
                  type="number"
                  min={1}
                  max={500}
                  value={draft.page_count}
                  onChange={(e) =>
                    setDraft({ ...draft, page_count: e.target.value })
                  }
                  placeholder="e.g. 12"
                />
              </div>
            )}

            {(draft.kind === "audio" || draft.kind === "video") && (
              <div>
                <Label htmlFor="draft-transcript">
                  Transcript / captions note (optional, improves accessibility)
                </Label>
                <Textarea
                  id="draft-transcript"
                  rows={2}
                  value={draft.transcript}
                  onChange={(e) =>
                    setDraft({ ...draft, transcript: e.target.value })
                  }
                  placeholder="Key spoken highlights or full transcript..."
                />
              </div>
            )}

            {/* Live Viewer Preview */}
            <div className="rounded-[16px] border-2 border-ink/20 bg-canvas p-3">
              <MediaViewer
                item={draftAsMedia}
                projectTitle={projectTitle}
                palette={PREVIEW_PALETTE}
                accent={PREVIEW_ACCENT}
                accentInk={PREVIEW_ACCENT_INK}
                cardStyle={PREVIEW_CARD_STYLE}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="accent"
                disabled={savingItem}
                onClick={saveDraftToProject}
              >
                <Save className="h-4 w-4" />
                {savingItem ? "Attaching..." : "Attach to project"}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Existing Media Items List with Reorder, Edit, Set-as-Cover, Live Preview & Delete */}
      {media.length > 0 && (
        <ul className="space-y-3">
          {media.map((m, idx) => {
            const kind = (m.kind || m.type || "image") as MediaKind;
            const isEditing = editingId === m.id;
            const isPreviewing = previewItemId === m.id;
            return (
              <li
                key={m.id}
                className="rounded-[16px] border-2 border-ink bg-white p-3.5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MediaKindBadge kind={kind} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-ink">
                        {m.alt_text || KIND_LABELS[kind]}
                      </p>
                      <p className="truncate font-mono text-[11px] text-muted">
                        {m.url || m.metadata?.filename || kind}
                        {m.size_bytes ? ` · ${formatBytes(m.size_bytes)}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="Move media up"
                      disabled={idx === 0}
                      onClick={() => void moveMedia(idx, -1)}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="Move media down"
                      disabled={idx === media.length - 1}
                      onClick={() => void moveMedia(idx, 1)}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="Toggle live preview"
                      title="Live preview"
                      onClick={() =>
                        setPreviewItemId(isPreviewing ? null : m.id)
                      }
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                    {kind === "image" && onSetAsCover && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label="Use as project cover"
                        title="Use as project cover"
                        onClick={() =>
                          onSetAsCover(m.url, m.public_id ?? null, m.alt_text)
                        }
                      >
                        <Star className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="Edit media metadata"
                      onClick={() => {
                        if (isEditing) {
                          setEditingId(null);
                        } else {
                          setEditingId(m.id);
                          setEditAlt(m.alt_text);
                          setEditCaption(m.caption);
                          setEditTranscript(m.transcript ?? "");
                          setEditPosterUrl(m.poster_url ?? "");
                        }
                      }}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="Remove media"
                      onClick={() => void handleRemove(m.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-700" />
                    </Button>
                  </div>
                </div>

                {isEditing && (
                  <div className="space-y-3 border-t-2 border-ink/10 pt-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label htmlFor={`ed-alt-${m.id}`}>Alt text / title</Label>
                        <Input
                          id={`ed-alt-${m.id}`}
                          value={editAlt}
                          onChange={(e) => setEditAlt(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor={`ed-cap-${m.id}`}>Caption</Label>
                        <Input
                          id={`ed-cap-${m.id}`}
                          value={editCaption}
                          onChange={(e) => setEditCaption(e.target.value)}
                        />
                      </div>
                    </div>
                    {(kind === "video" || kind === "model3d" || kind === "embed") && (
                      <div>
                        <Label htmlFor={`ed-poster-${m.id}`}>Poster URL</Label>
                        <Input
                          id={`ed-poster-${m.id}`}
                          value={editPosterUrl}
                          onChange={(e) => setEditPosterUrl(e.target.value)}
                        />
                      </div>
                    )}
                    {(kind === "audio" || kind === "video") && (
                      <div>
                        <Label htmlFor={`ed-tr-${m.id}`}>Transcript</Label>
                        <Textarea
                          id={`ed-tr-${m.id}`}
                          rows={2}
                          value={editTranscript}
                          onChange={(e) => setEditTranscript(e.target.value)}
                        />
                      </div>
                    )}
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        variant="accent"
                        size="sm"
                        disabled={savingItem}
                        onClick={() => void saveExistingEdit(m)}
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                )}

                {isPreviewing && (
                  <div className="rounded-[14px] border-2 border-ink/20 bg-canvas p-3">
                    <MediaViewer
                      item={m}
                      projectTitle={projectTitle}
                      palette={PREVIEW_PALETTE}
                      accent={PREVIEW_ACCENT}
                      accentInk={PREVIEW_ACCENT_INK}
                      cardStyle={PREVIEW_CARD_STYLE}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
