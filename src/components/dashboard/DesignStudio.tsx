"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ACCENT_SWATCHES,
  DEFAULT_SECTIONS,
  FONT_PAIRINGS,
} from "@/lib/constants";
import { DEMO_PORTFOLIO } from "@/lib/demo-portfolio";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/FormFields";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/ToastProvider";
import { useUnsavedChanges } from "@/hooks/useUnsavedChanges";
import { uploadCompressedImage } from "@/lib/client-upload";
import type {
  FontPairingId,
  HeroVariant,
  PortfolioBundle,
  Section,
  ThemeMode,
  WorkGridLayout,
} from "@/types/folio";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  GripVertical,
  Image as ImageIcon,
  Monitor,
  Moon,
  Save,
  Smartphone,
  Sun,
  Upload,
} from "lucide-react";
import { cn, getContrastInk } from "@/lib/utils";

interface DesignStudioProps {
  bundle: PortfolioBundle;
}

export function DesignStudio({ bundle }: DesignStudioProps) {
  const router = useRouter();
  const toast = useToast();
  const [accent, setAccent] = useState(bundle.profile.accent || "#FF5A36");
  const [font, setFont] = useState<FontPairingId>(
    (bundle.profile.font in FONT_PAIRINGS
      ? bundle.profile.font
      : "bricolage-inter") as FontPairingId
  );
  const [mode, setMode] = useState<ThemeMode>(bundle.profile.mode);
  const [showViews, setShowViews] = useState<boolean>(
    bundle.profile.show_views !== false
  );

  const initialSections: Section[] =
    bundle.sections.length > 0
      ? [...bundle.sections].sort((a, b) => a.position - b.position)
      : DEFAULT_SECTIONS.map((s, idx) => ({
          id: `sec-${s.type}`,
          profile_id: bundle.profile.id,
          type: s.type,
          position: idx,
          visible: s.defaultVisible,
          config: s.type === "work_grid" ? { layout: "grid" } : {},
          created_at: "",
        }));

  const [sections, setSections] = useState<Section[]>(initialSections);
  const [dragType, setDragType] = useState<string | null>(null);
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [useSampleData, setUseSampleData] = useState(
    bundle.projects.length === 0
  );
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const heroSection = sections.find((s) => s.type === "hero");
  const heroVariant: HeroVariant =
    heroSection?.config?.heroVariant === "full-bleed" ? "full-bleed" : "light";
  const heroCoverUrl: string = heroSection?.config?.heroCoverUrl ?? "";

  function setHeroConfig(patch: {
    heroVariant?: HeroVariant;
    heroCoverUrl?: string | null;
  }) {
    setSections((prev) =>
      prev.map((s) =>
        s.type === "hero" ? { ...s, config: { ...s.config, ...patch } } : s
      )
    );
  }

  async function handleHeroCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const uploaded = await uploadCompressedImage(file, "covers");
      setHeroConfig({ heroCoverUrl: uploaded.url });
      toast.success("Hero cover uploaded! Click Publish changes to save.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Cover upload failed.");
    } finally {
      setUploadingCover(false);
    }
  }

  const serializeDesign = (
    a: string,
    f: FontPairingId,
    m: ThemeMode,
    sv: boolean,
    secs: Section[]
  ) =>
    JSON.stringify({
      accent: a,
      font: f,
      mode: m,
      showViews: sv,
      sections: secs.map((s) => ({
        type: s.type,
        visible: s.visible,
        config: s.config,
      })),
    });

  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    serializeDesign(
      bundle.profile.accent || "#FF5A36",
      (bundle.profile.font in FONT_PAIRINGS
        ? bundle.profile.font
        : "bricolage-inter") as FontPairingId,
      bundle.profile.mode,
      bundle.profile.show_views !== false,
      initialSections
    )
  );

  const isDirty = useMemo(
    () => serializeDesign(accent, font, mode, showViews, sections) !== savedSnapshot,
    [accent, font, mode, showViews, sections, savedSnapshot]
  );

  useUnsavedChanges(isDirty);

  function moveSection(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(index, 1);
    if (!moved) return;
    copy.splice(target, 0, moved);
    setSections(copy.map((s, idx) => ({ ...s, position: idx })));
  }

  function handleSectionDrop(targetType: string) {
    if (!dragType || dragType === targetType) return;
    const fromIdx = sections.findIndex((s) => s.type === dragType);
    const toIdx = sections.findIndex((s) => s.type === targetType);
    if (fromIdx < 0 || toIdx < 0) return;
    const copy = [...sections];
    const [moved] = copy.splice(fromIdx, 1);
    if (!moved) return;
    copy.splice(toIdx, 0, moved);
    setDragType(null);
    setSections(copy.map((s, idx) => ({ ...s, position: idx })));
  }

  function toggleVisible(type: string) {
    setSections((prev) =>
      prev.map((s) => (s.type === type ? { ...s, visible: !s.visible } : s))
    );
  }

  function setWorkLayout(layout: WorkGridLayout) {
    setSections((prev) =>
      prev.map((s) =>
        s.type === "work_grid"
          ? { ...s, config: { ...s.config, layout } }
          : s
      )
    );
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch("/api/design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accent,
          font,
          mode,
          show_views: showViews,
          sections: sections.map((s) => ({
            type: s.type,
            visible: s.visible,
            config: s.config,
          })),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Failed to save design.");
        return;
      }
      setSavedSnapshot(serializeDesign(accent, font, mode, showViews, sections));
      toast.success("Portfolio layout saved and live!");
      router.refresh();
    } catch {
      toast.error("Network error saving design.");
    } finally {
      setSaving(false);
    }
  }

  const workGridLayout: WorkGridLayout =
    sections.find((s) => s.type === "work_grid")?.config?.layout ?? "grid";

  const previewBundle: PortfolioBundle = {
    ...(useSampleData ? DEMO_PORTFOLIO : bundle),
    profile: {
      ...(useSampleData ? DEMO_PORTFOLIO.profile : bundle.profile),
      display_name: bundle.profile.display_name || DEMO_PORTFOLIO.profile.display_name,
      headline: bundle.profile.headline || DEMO_PORTFOLIO.profile.headline,
      theme: "studio",
      accent,
      font,
      mode,
      show_views: showViews,
    },
    sections,
    totalViews: useSampleData
      ? DEMO_PORTFOLIO.totalViews
      : bundle.totalViews ?? 0,
  };

  const contrastInk = getContrastInk(accent);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="text-sm text-muted">
            Arrange sections, switch light or dark Studio Block, and preview desktop and
            mobile live.
          </p>
          {isDirty && <Badge tone="accent">Unsaved changes</Badge>}
        </div>
        <Button variant="accent" size="lg" onClick={handleSave} disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Publish changes"}
        </Button>
      </div>

      <div className="grid gap-6 xl:grid-cols-12 items-start min-w-0">
        <div className="space-y-5 xl:col-span-5 min-w-0">
          {/* Studio Block appearance controls */}
          <Card compact className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-extrabold">
                Studio Block style
              </h2>
              <Badge tone="inverted">Signature look</Badge>
            </div>

            <div>
              <Label>Hero card style</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    { id: "light", label: "Light card" },
                    { id: "full-bleed", label: "Full-bleed cover" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={heroVariant === opt.id}
                    onClick={() => setHeroConfig({ heroVariant: opt.id })}
                    className={cn(
                      "flex min-h-[44px] items-center justify-center gap-1.5 rounded-[14px] border-2 border-ink py-2 px-3 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer",
                      heroVariant === opt.id
                        ? "bg-ink text-surface shadow-[3px_3px_0_#FF5A36]"
                        : "bg-white text-ink hover:bg-surface-alt"
                    )}
                  >
                    <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label htmlFor="hero-cover-url">Hero cover image (optional)</Label>
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0">
                <Input
                  id="hero-cover-url"
                  value={heroCoverUrl}
                  onChange={(e) =>
                    setHeroConfig({ heroCoverUrl: e.target.value.trim() || null })
                  }
                  placeholder="https://... (uses Studio Block pattern if empty)"
                  className="flex-1 min-w-0"
                />
                <label className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[14px] border-2 border-ink bg-white px-3.5 text-xs font-extrabold whitespace-nowrap hover:bg-surface-alt">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingCover ? "..." : "Upload"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="sr-only"
                    onChange={handleHeroCoverUpload}
                    disabled={uploadingCover}
                  />
                </label>
              </div>
            </div>

            <div>
              <Label>Appearance mode</Label>
              <div className="grid grid-cols-2 gap-2">
                {(["light", "dark"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={cn(
                      "flex min-h-[44px] items-center justify-center gap-2 rounded-[14px] border-2 border-ink py-2 px-3 text-sm font-bold whitespace-nowrap cursor-pointer",
                      mode === m
                        ? "bg-ink text-surface shadow-[3px_3px_0_#FF5A36]"
                        : "bg-white text-ink hover:bg-surface-alt"
                    )}
                  >
                    {m === "light" ? (
                      <Sun className="h-4 w-4" />
                    ) : (
                      <Moon className="h-4 w-4" />
                    )}
                    {m === "light" ? "Light" : "Dark"}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label className="mb-0">Accent color</Label>
                <span
                  className="rounded-full border border-ink px-2 py-0.5 text-[11px] font-bold"
                  style={{ backgroundColor: accent, color: contrastInk }}
                >
                  Auto contrast OK
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 mb-2.5">
                {ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select accent ${hex}`}
                    onClick={() => setAccent(hex)}
                    className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-ink cursor-pointer"
                    style={{ backgroundColor: hex }}
                  >
                    {accent.toLowerCase() === hex.toLowerCase() && (
                      <Check
                        className="h-4 w-4"
                        style={{ color: getContrastInk(hex) }}
                      />
                    )}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Custom accent color picker"
                  value={accent}
                  onChange={(e) => setAccent(e.target.value)}
                  className="h-11 w-12 shrink-0 cursor-pointer rounded-xl border-2 border-ink bg-white p-1"
                />
                <Input
                  value={accent}
                  onChange={(e) => setAccent(e.target.value)}
                  placeholder="#FF5A36"
                  maxLength={7}
                  className="font-mono"
                />
              </div>
            </div>

            <div>
              <Label>Font pairing</Label>
              <div className="grid gap-2">
                {Object.values(FONT_PAIRINGS).map((fp) => (
                  <button
                    key={fp.id}
                    type="button"
                    onClick={() => setFont(fp.id)}
                    className={cn(
                      "flex min-h-[44px] items-center justify-between gap-2 rounded-[14px] border-2 border-ink px-3.5 py-2.5 text-left cursor-pointer",
                      font === fp.id
                        ? "bg-ink text-surface"
                        : "bg-white text-ink hover:bg-surface-alt"
                    )}
                  >
                    <span className="text-sm font-bold">{fp.label}</span>
                    <span
                      className={cn(
                        "text-xs",
                        font === fp.id ? "text-surface/80" : "text-muted"
                      )}
                    >
                      {fp.sample}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Public views counter quick toggle */}
            <label className="flex items-start gap-3 rounded-[14px] border-2 border-ink bg-white p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showViews}
                onChange={(e) => setShowViews(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-ink"
              />
              <span>
                <span className="block text-sm font-bold text-ink">
                  Show public views section
                </span>
                <span className="mt-0.5 block text-xs text-muted">
                  Display total site views on your portfolio page. Turn off anytime.
                </span>
              </span>
            </label>
          </Card>

          {/* Section Order, Visibility & Work Grid Layout */}
          <Card compact className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-extrabold">
                Sections &amp; layout
              </h2>
              <Badge tone="default" className="tabular-nums">
                {sections.filter((s) => s.visible).length}/{sections.length} visible
              </Badge>
            </div>

            <div>
              <Label>Work Grid layout</Label>
              <div className="grid grid-cols-3 gap-2">
                {(["grid", "masonry", "list"] as const).map((layout) => (
                  <button
                    key={layout}
                    type="button"
                    onClick={() => setWorkLayout(layout)}
                    className={cn(
                      "min-h-[44px] rounded-[12px] border-2 border-ink px-2 py-2 text-xs font-extrabold capitalize whitespace-nowrap cursor-pointer",
                      workGridLayout === layout
                        ? "bg-accent text-accent-ink"
                        : "bg-white text-ink hover:bg-surface-alt"
                    )}
                  >
                    {layout}
                  </button>
                ))}
              </div>
            </div>

            <ul className="space-y-2">
              {sections.map((sec, idx) => {
                const meta = DEFAULT_SECTIONS.find((d) => d.type === sec.type);
                return (
                  <li
                    key={sec.type}
                    draggable
                    onDragStart={() => setDragType(sec.type)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleSectionDrop(sec.type)}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-[14px] border-2 border-ink px-3 py-2",
                      sec.visible ? "bg-white text-ink" : "bg-surface-alt text-muted"
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-muted" />
                      <span className="truncate text-sm font-bold">
                        {meta?.label ?? sec.type}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Move ${sec.type} up`}
                        disabled={idx === 0}
                        onClick={() => moveSection(idx, -1)}
                        className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-canvas disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${sec.type} down`}
                        disabled={idx === sections.length - 1}
                        onClick={() => moveSection(idx, 1)}
                        className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-canvas disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={sec.visible ? `Hide ${sec.type}` : `Show ${sec.type}`}
                        onClick={() => toggleVisible(sec.type)}
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-ink/30 bg-surface cursor-pointer"
                      >
                        {sec.visible ? (
                          <Eye className="h-4 w-4 text-ink" />
                        ) : (
                          <EyeOff className="h-4 w-4 text-muted" />
                        )}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>

        {/* Right Live Preview Pane — single outer radius, edge-to-edge portfolio inside */}
        <div className="xl:col-span-7 xl:sticky xl:top-20 min-w-0">
          <div className="folio-card overflow-hidden isolate">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink bg-surface-alt px-4 py-3">
              <div className="flex flex-wrap items-center gap-3 min-w-0">
                <span
                  title={`/${bundle.profile.username}`}
                  className="font-mono text-xs font-bold text-ink truncate max-w-[180px]"
                >
                  /{bundle.profile.username}
                </span>
                <label className="inline-flex min-h-[44px] items-center gap-2 text-xs font-semibold text-muted cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={useSampleData}
                    onChange={(e) => setUseSampleData(e.target.checked)}
                    className="h-4 w-4 accent-ink"
                  />
                  Sample content
                </label>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setViewport("desktop")}
                  aria-label="Desktop preview"
                  aria-pressed={viewport === "desktop"}
                  className={cn(
                    "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-ink px-3 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors",
                    viewport === "desktop"
                      ? "bg-ink text-surface"
                      : "bg-surface text-ink hover:bg-canvas"
                  )}
                >
                  <Monitor className="h-3.5 w-3.5 shrink-0" />
                  Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setViewport("mobile")}
                  aria-label="Mobile 375px preview"
                  aria-pressed={viewport === "mobile"}
                  className={cn(
                    "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-ink px-3 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors",
                    viewport === "mobile"
                      ? "bg-ink text-surface"
                      : "bg-surface text-ink hover:bg-canvas"
                  )}
                >
                  <Smartphone className="h-3.5 w-3.5 shrink-0" />
                  375px
                </button>
              </div>
            </div>

            {viewport === "desktop" ? (
              <div className="max-h-[76vh] overflow-y-auto overflow-x-hidden">
                <PortfolioView bundle={previewBundle} previewMode />
              </div>
            ) : (
              <div className="max-h-[76vh] overflow-y-auto bg-canvas/70 p-4 flex justify-center">
                <div className="w-full max-w-[375px] overflow-hidden rounded-[20px] border-2 border-ink shadow-[4px_4px_0_#0A0A0A] isolate">
                  <PortfolioView bundle={previewBundle} previewMode />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
