"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input, Label, Select } from "@/components/ui/FormFields";
import { useToast } from "@/components/ui/ToastProvider";
import { useUnsavedChanges } from "@/hooks/useUnsavedChanges";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
import { ScaledPreviewFrame } from "@/components/dashboard/ScaledPreviewFrame";
import { uploadCompressedImage } from "@/lib/client-upload";
import { DEFAULT_SECTIONS, FONT_PAIRINGS } from "@/lib/constants";
import {
  buildHeroGradientCss,
  CURATED_ACCENTS,
  DEFAULT_DESIGN_CONFIG,
  ensureAccessibleAccent,
  getHeroBackgroundReadability,
  HERO_GRADIENT_PRESETS,
  resolveDesignConfig,
  type DesignConfig,
} from "@/lib/design-config";
import { DEMO_PORTFOLIO } from "@/lib/demo-portfolio";
import type {
  FontPairingId,
  PortfolioBundle,
  Section,
  SectionType,
} from "@/types/folio";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  GripVertical,
  LayoutTemplate,
  Monitor,
  Palette,
  RotateCcw,
  Save,
  Smartphone,
  Type,
  Upload,
} from "lucide-react";

interface DesignStudioProps {
  bundle: PortfolioBundle;
}

type PanelTab = "look" | "layout" | "content";

const DRAFT_STORAGE_KEY = "folio_design_draft_v1";

export function DesignStudio({ bundle }: DesignStudioProps) {
  const router = useRouter();
  const toast = useToast();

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

  const initialHeroSec = initialSections.find((s) => s.type === "hero") ?? null;
  const initialDesign = useMemo(
    () => resolveDesignConfig(bundle.profile, initialHeroSec),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bundle.profile.id]
  );

  const [activeTab, setActiveTab] = useState<PanelTab>("look");
  const [design, setDesign] = useState<DesignConfig>(initialDesign);
  const [sections, setSections] = useState<Section[]>(initialSections);
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [useSampleData, setUseSampleData] = useState(
    bundle.projects.length === 0
  );
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [dragType, setDragType] = useState<SectionType | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);

  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify({
      design: initialDesign,
      sections: initialSections.map((s) => ({
        type: s.type,
        visible: s.visible,
        config: s.config,
      })),
    })
  );

  const currentSnapshot = useMemo(
    () =>
      JSON.stringify({
        design,
        sections: sections.map((s) => ({
          type: s.type,
          visible: s.visible,
          config: s.config,
        })),
      }),
    [design, sections]
  );

  const isDirty = currentSnapshot !== savedSnapshot;
  useUnsavedChanges(isDirty);

  // Restore autosaved local draft if present and newer than saved state
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(
        `${DRAFT_STORAGE_KEY}:${bundle.profile.id}`
      );
      if (!raw) return;
      const parsed = JSON.parse(raw) as { design?: DesignConfig };
      if (parsed?.design && JSON.stringify(parsed.design) !== JSON.stringify(initialDesign)) {
        setDesign({ ...DEFAULT_DESIGN_CONFIG, ...parsed.design, version: 1, showMadeWithFolio: true });
        setDraftRestored(true);
      }
    } catch {
      // Ignore storage errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bundle.profile.id]);

  // Autosave draft whenever edits diverge from saved state
  useEffect(() => {
    try {
      const key = `${DRAFT_STORAGE_KEY}:${bundle.profile.id}`;
      if (isDirty) {
        window.localStorage.setItem(key, JSON.stringify({ design }));
      } else {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
  }, [design, isDirty, bundle.profile.id]);

  function patchDesign(patch: Partial<DesignConfig>) {
    setDesign((prev) => ({
      ...prev,
      ...patch,
      version: 1,
      showMadeWithFolio: true,
    }));
  }

  function patchSectionTitle(type: SectionType, value: string) {
    setDesign((prev) => ({
      ...prev,
      sectionTitles: {
        ...(prev.sectionTitles ?? {}),
        [type]: value,
      },
    }));
  }

  function resetToDefault() {
    setDesign({
      ...DEFAULT_DESIGN_CONFIG,
      coverUrl: design.coverUrl ?? null,
    });
    toast.success("Reset to signature Studio Block defaults. Publish to apply.");
  }

  async function handleHeroCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const uploaded = await uploadCompressedImage(file, "covers");
      patchDesign({ coverUrl: uploaded.url, coverMode: "image" });
      toast.success("Cover image uploaded! Publish changes to save.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload cover image.");
    } finally {
      setUploadingCover(false);
      e.target.value = "";
    }
  }

  function moveSection(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved!);
    setSections(next.map((s, idx) => ({ ...s, position: idx })));
  }

  function handleSectionDrop(targetType: SectionType) {
    if (!dragType || dragType === targetType) return;
    const from = sections.findIndex((s) => s.type === dragType);
    const to = sections.findIndex((s) => s.type === targetType);
    if (from === -1 || to === -1) return;
    const next = [...sections];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved!);
    setSections(next.map((s, idx) => ({ ...s, position: idx })));
    setDragType(null);
  }

  function toggleVisible(type: SectionType) {
    setSections((prev) =>
      prev.map((s) => (s.type === type ? { ...s, visible: !s.visible } : s))
    );
  }

  async function handleSave() {
    setSaving(true);
    try {
      const legacyMode: "light" | "dark" =
        design.appearance === "dark" ? "dark" : "light";
      const legacyWorkLayout =
        design.gridLayout === "masonry"
          ? "masonry"
          : design.gridLayout === "list"
            ? "list"
            : "grid";

      const syncedSections = sections.map((s) => {
        if (s.type === "hero") {
          return {
            type: s.type,
            visible: s.visible,
            config: {
              ...(s.config ?? {}),
              heroVariant: design.heroVariant,
              heroCoverUrl: design.coverUrl ?? null,
            },
          };
        }
        if (s.type === "work_grid") {
          return {
            type: s.type,
            visible: s.visible,
            config: { ...(s.config ?? {}), layout: legacyWorkLayout },
          };
        }
        return { type: s.type, visible: s.visible, config: s.config };
      });

      const res = await fetch("/api/design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accent: design.accent,
          font: design.fontPairing,
          mode: legacyMode,
          show_views: design.showViews,
          design,
          sections: syncedSections,
        }),
      });
      const data = (await res.json()) as { error?: string; design?: DesignConfig };
      if (!res.ok) {
        toast.error(data.error ?? "Failed to save design settings.");
        return;
      }
      if (data.design) {
        setDesign(data.design);
      }
      try {
        window.localStorage.removeItem(
          `${DRAFT_STORAGE_KEY}:${bundle.profile.id}`
        );
      } catch {
        // Ignore
      }
      setDraftRestored(false);
      setSavedSnapshot(currentSnapshot);
      toast.success("Design published to your live portfolio!");
      router.refresh();
    } catch {
      toast.error("Network error saving design.");
    } finally {
      setSaving(false);
    }
  }

  const accentCheck = ensureAccessibleAccent(design.accent);

  // Build instant live preview bundle with CSS-variable driven design controls
  const previewBundle: PortfolioBundle = useMemo(() => {
    const base = useSampleData
      ? {
          ...DEMO_PORTFOLIO,
          profile: {
            ...DEMO_PORTFOLIO.profile,
            display_name: bundle.profile.display_name || DEMO_PORTFOLIO.profile.display_name,
            username: bundle.profile.username || DEMO_PORTFOLIO.profile.username,
            headline: bundle.profile.headline || DEMO_PORTFOLIO.profile.headline,
            bio: bundle.profile.bio || DEMO_PORTFOLIO.profile.bio,
            avatar_url: bundle.profile.avatar_url ?? DEMO_PORTFOLIO.profile.avatar_url,
            location: bundle.profile.location || DEMO_PORTFOLIO.profile.location,
            availability: bundle.profile.availability,
          },
          projects: bundle.projects.length > 0 ? bundle.projects : DEMO_PORTFOLIO.projects,
          skills: bundle.skills.length > 0 ? bundle.skills : DEMO_PORTFOLIO.skills,
          experiences:
            bundle.experiences.length > 0 ? bundle.experiences : DEMO_PORTFOLIO.experiences,
          services: bundle.services.length > 0 ? bundle.services : DEMO_PORTFOLIO.services,
          testimonials:
            bundle.testimonials.length > 0
              ? bundle.testimonials
              : DEMO_PORTFOLIO.testimonials,
        }
      : bundle;

    return {
      ...base,
      profile: {
        ...base.profile,
        theme: "studio",
        accent: accentCheck.accent,
        font: design.fontPairing,
        mode: design.appearance === "dark" ? "dark" : "light",
        show_views: design.showViews,
        design: design as unknown as Record<string, unknown>,
      },
      sections,
    };
  }, [bundle, useSampleData, accentCheck.accent, design, sections]);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="text-sm text-muted">
            Customize Studio Block style controls with instant live preview.
          </p>
          {isDirty && <Badge tone="accent">Unsaved draft</Badge>}
          {draftRestored && <Badge tone="default">Draft restored</Badge>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={resetToDefault}>
            <RotateCcw className="h-4 w-4 shrink-0" />
            Reset to default
          </Button>
          <Button
            variant="accent"
            size="lg"
            onClick={handleSave}
            loading={saving}
          >
            <Save className="h-4 w-4 shrink-0" />
            {saving ? "Publishing..." : "Publish changes"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12 items-start min-w-0">
        {/* Left Control Column (Look / Layout / Content) */}
        <div className="space-y-4 xl:col-span-5 min-w-0">
          {/* Grouped Panel Tabs */}
          <div
            role="tablist"
            aria-label="Design control groups"
            className="grid grid-cols-3 gap-2 rounded-[18px] border-2 border-ink bg-surface p-1.5 shadow-[4px_4px_0_#0A0A0A]"
          >
            {(
              [
                { id: "look", label: "Look", icon: Palette },
                { id: "layout", label: "Layout", icon: LayoutTemplate },
                { id: "content", label: "Content", icon: Type },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] border-2 px-2 text-xs sm:text-sm font-extrabold whitespace-nowrap cursor-pointer transition-colors",
                    active
                      ? "border-ink bg-ink text-surface"
                      : "border-transparent bg-transparent text-ink hover:bg-surface-alt"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* PANEL 1: LOOK */}
          {activeTab === "look" && (
            <Card compact className="space-y-5">
              <div>
                <Label>Appearance</Label>
                <div className="grid grid-cols-3 gap-2">
                  {(["light", "dark", "auto"] as const).map((ap) => (
                    <button
                      key={ap}
                      type="button"
                      aria-pressed={design.appearance === ap}
                      onClick={() => patchDesign({ appearance: ap })}
                      className={cn(
                        "min-h-[44px] rounded-[14px] border-2 border-ink px-2 text-xs sm:text-sm font-bold capitalize whitespace-nowrap cursor-pointer",
                        design.appearance === ap
                          ? "bg-ink text-surface shadow-[3px_3px_0_#FF5A36]"
                          : "bg-white text-ink hover:bg-surface-alt"
                      )}
                    >
                      {ap}
                    </button>
                  ))}
                </div>
                <label className="mt-2.5 flex min-h-[44px] items-center gap-2.5 text-xs font-bold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={design.visitorThemeToggle}
                    onChange={(e) =>
                      patchDesign({ visitorThemeToggle: e.target.checked })
                    }
                    className="h-4 w-4 accent-ink"
                  />
                  Allow visitors to switch Light / Dark
                </label>
              </div>

              {/* 12 Curated Accent Presets + Custom Hex + Live WCAG AA Badge */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <Label className="mb-0">Accent color (12 presets)</Label>
                  <span
                    className="rounded-full border border-ink px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums whitespace-nowrap"
                    style={{
                      backgroundColor: accentCheck.accent,
                      color: accentCheck.ink,
                    }}
                  >
                    WCAG {accentCheck.ratio.toFixed(1)}:1 OK
                    {accentCheck.adjusted ? " (auto-adjusted)" : ""}
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-2 mb-3">
                  {CURATED_ACCENTS.map((sw) => {
                    const selected =
                      design.accent.toLowerCase() === sw.hex.toLowerCase();
                    const swInk = ensureAccessibleAccent(sw.hex).ink;
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        title={sw.name}
                        aria-label={`Select ${sw.name} (${sw.hex})`}
                        aria-pressed={selected}
                        onClick={() => patchDesign({ accent: sw.hex })}
                        className="flex h-11 w-full items-center justify-center rounded-xl border-2 border-ink cursor-pointer"
                        style={{ backgroundColor: sw.hex }}
                      >
                        {selected && (
                          <Check className="h-4 w-4" style={{ color: swInk }} />
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    aria-label="Custom accent color picker"
                    value={accentCheck.accent}
                    onChange={(e) => patchDesign({ accent: e.target.value })}
                    className="h-11 w-12 shrink-0 cursor-pointer rounded-xl border-2 border-ink bg-white p-1"
                  />
                  <Input
                    value={design.accent}
                    onChange={(e) => patchDesign({ accent: e.target.value })}
                    placeholder="#FF5A36"
                    maxLength={7}
                    className="font-mono"
                  />
                </div>
              </div>

              {/* 5 Curated Font Pairings */}
              <div>
                <Label>Font pairing (5 self-hosted)</Label>
                <div className="grid gap-2">
                  {Object.values(FONT_PAIRINGS).map((fp) => (
                    <button
                      key={fp.id}
                      type="button"
                      aria-pressed={design.fontPairing === fp.id}
                      onClick={() =>
                        patchDesign({ fontPairing: fp.id as FontPairingId })
                      }
                      className={cn(
                        "flex min-h-[44px] items-center justify-between gap-2 rounded-[14px] border-2 border-ink px-3.5 py-2 text-left cursor-pointer",
                        design.fontPairing === fp.id
                          ? "bg-ink text-surface"
                          : "bg-white text-ink hover:bg-surface-alt"
                      )}
                    >
                      <span className="text-xs sm:text-sm font-bold">{fp.label}</span>
                      <span
                        className={cn(
                          "text-[11px] whitespace-nowrap",
                          design.fontPairing === fp.id
                            ? "text-surface/80"
                            : "text-muted"
                        )}
                      >
                        {fp.sample}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Shape: Corners, Outlines, Shadow + Density */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label>Corners</Label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["sharp", "soft", "round"] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-pressed={design.corners === c}
                        onClick={() => patchDesign({ corners: c })}
                        className={cn(
                          "min-h-[44px] rounded-xl border-2 border-ink px-1.5 text-xs font-extrabold capitalize whitespace-nowrap cursor-pointer",
                          design.corners === c
                            ? "bg-accent text-accent-ink"
                            : "bg-white text-ink"
                        )}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label>Outlines</Label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["hairline", "standard", "bold"] as const).map((o) => (
                      <button
                        key={o}
                        type="button"
                        aria-pressed={design.outlines === o}
                        onClick={() => patchDesign({ outlines: o })}
                        className={cn(
                          "min-h-[44px] rounded-xl border-2 border-ink px-1.5 text-xs font-extrabold capitalize whitespace-nowrap cursor-pointer",
                          design.outlines === o
                            ? "bg-accent text-accent-ink"
                            : "bg-white text-ink"
                        )}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label>Shadow</Label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "none", label: "None" },
                        { id: "soft", label: "Soft" },
                        { id: "hard", label: "Hard" },
                      ] as const
                    ).map((sh) => (
                      <button
                        key={sh.id}
                        type="button"
                        aria-pressed={design.shadow === sh.id}
                        onClick={() => patchDesign({ shadow: sh.id })}
                        className={cn(
                          "min-h-[44px] rounded-xl border-2 border-ink px-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer",
                          design.shadow === sh.id
                            ? "bg-accent text-accent-ink"
                            : "bg-white text-ink"
                        )}
                      >
                        {sh.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label>Density</Label>
                  <Select
                    value={design.density}
                    onChange={(e) =>
                      patchDesign({
                        density: e.target.value as DesignConfig["density"],
                      })
                    }
                  >
                    <option value="compact">Compact</option>
                    <option value="comfortable">Comfortable (Default)</option>
                    <option value="spacious">Spacious</option>
                  </Select>
                </div>
              </div>
            </Card>
          )}

          {/* PANEL 2: LAYOUT */}
          {activeTab === "layout" && (
            <div className="space-y-4">
              <Card compact className="space-y-5">
                <div>
                  <Label>Header style</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "floating", label: "Floating" },
                        { id: "full", label: "Full bar" },
                        { id: "minimal", label: "Minimal" },
                      ] as const
                    ).map((hs) => (
                      <button
                        key={hs.id}
                        type="button"
                        aria-pressed={design.headerStyle === hs.id}
                        onClick={() => patchDesign({ headerStyle: hs.id })}
                        className={cn(
                          "min-h-[44px] rounded-[12px] border-2 border-ink px-2 text-xs font-extrabold whitespace-nowrap cursor-pointer",
                          design.headerStyle === hs.id
                            ? "bg-ink text-surface"
                            : "bg-white text-ink hover:bg-surface-alt"
                        )}
                      >
                        {hs.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Visual Hero Layout Thumbnail Picker */}
                <div>
                  <Label>Hero layout</Label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        {
                          id: "light",
                          label: "Light card",
                          desc: "Top banner + surface body",
                        },
                        {
                          id: "full-bleed",
                          label: "Full-bleed",
                          desc: "Background fills entire card",
                        },
                        {
                          id: "split",
                          label: "Split",
                          desc: "Two-column text & artwork",
                        },
                        {
                          id: "text-only",
                          label: "Text only",
                          desc: "Clean typographic block",
                        },
                      ] as const
                    ).map((hv) => {
                      const active = design.heroVariant === hv.id;
                      const previewBg =
                        design.coverMode === "solid"
                          ? { backgroundColor: design.coverColor }
                          : {
                              backgroundImage: buildHeroGradientCss(
                                design.coverGradient,
                                accentCheck.accent
                              ),
                            };
                      return (
                        <button
                          key={hv.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => patchDesign({ heroVariant: hv.id })}
                          className={cn(
                            "flex flex-col items-stretch rounded-[14px] border-2 border-ink p-2.5 text-left cursor-pointer transition-all",
                            active
                              ? "bg-ink text-surface shadow-[3px_3px_0_#FF5A36]"
                              : "bg-white text-ink hover:bg-surface-alt"
                          )}
                        >
                          {/* Mini visual thumbnail */}
                          <div
                            aria-hidden="true"
                            className="mb-2 h-14 w-full overflow-hidden rounded-[9px] border-2 border-ink bg-surface relative"
                          >
                            {hv.id === "light" && (
                              <div className="flex h-full flex-col">
                                <div className="h-6 w-full border-b border-ink/40" style={previewBg} />
                                <div className="relative flex-1 bg-surface p-1.5">
                                  <div
                                    className="-mt-3.5 h-4 w-4 rounded-md border border-ink"
                                    style={{ backgroundColor: accentCheck.accent }}
                                  />
                                  <div className="mt-1 h-1.5 w-12 rounded-full bg-ink/75" />
                                </div>
                              </div>
                            )}
                            {hv.id === "full-bleed" && (
                              <div
                                className="relative flex h-full flex-col justify-between p-1.5"
                                style={previewBg}
                              >
                                <div className="h-3.5 w-3.5 rounded-md border border-white/80 bg-white/25" />
                                <div className="space-y-1">
                                  <div className="h-1.5 w-14 rounded-full bg-white/95" />
                                  <div className="h-2.5 w-10 rounded-full border border-ink bg-[#F5F5F2]" />
                                </div>
                              </div>
                            )}
                            {hv.id === "split" && (
                              <div className="grid h-full grid-cols-12 bg-surface">
                                <div className="col-span-7 flex flex-col justify-center gap-1 p-1.5">
                                  <div className="h-1.5 w-10 rounded-full bg-ink/80" />
                                  <div className="h-1 w-8 rounded-full bg-ink/35" />
                                  <div
                                    className="mt-0.5 h-2 w-8 rounded-full border border-ink"
                                    style={{ backgroundColor: accentCheck.accent }}
                                  />
                                </div>
                                <div
                                  className="col-span-5 h-full border-l border-ink/40"
                                  style={previewBg}
                                />
                              </div>
                            )}
                            {hv.id === "text-only" && (
                              <div className="flex h-full flex-col justify-center gap-1 bg-surface p-2">
                                <div className="h-2 w-14 rounded-full bg-ink/85" />
                                <div className="h-1.5 w-20 rounded-full bg-ink/35" />
                                <div
                                  className="mt-1 h-2.5 w-10 rounded-full border border-ink"
                                  style={{ backgroundColor: accentCheck.accent }}
                                />
                              </div>
                            )}
                          </div>
                          <span className="text-xs font-extrabold leading-tight">
                            {hv.label}
                          </span>
                          <span
                            className={cn(
                              "mt-0.5 text-[11px] leading-snug",
                              active ? "text-surface/80" : "text-muted"
                            )}
                          >
                            {hv.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Hero Background Control: Image / Gradient / Solid + WCAG AA Guard */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label className="mb-0">Hero background</Label>
                    {design.heroVariant === "full-bleed" && (
                      <Badge tone="accent">Fills entire hero card</Badge>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "image", label: "Image" },
                        { id: "gradient", label: "Gradient" },
                        { id: "solid", label: "Solid" },
                      ] as const
                    ).map((cm) => {
                      const active =
                        design.coverMode === cm.id ||
                        (cm.id === "gradient" && design.coverMode === "pattern");
                      return (
                        <button
                          key={cm.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => patchDesign({ coverMode: cm.id })}
                          className={cn(
                            "min-h-[44px] rounded-[12px] border-2 border-ink px-2.5 text-xs font-extrabold whitespace-nowrap cursor-pointer",
                            active
                              ? "bg-accent text-accent-ink shadow-[2px_2px_0_#0A0A0A]"
                              : "bg-white text-ink hover:bg-surface-alt"
                          )}
                        >
                          {cm.label}
                        </button>
                      );
                    })}
                  </div>

                  {design.coverMode === "image" && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0">
                        <Input
                          value={design.coverUrl ?? ""}
                          onChange={(e) =>
                            patchDesign({
                              coverUrl: e.target.value.trim() || null,
                            })
                          }
                          placeholder="https://... or upload cover"
                          className="flex-1 min-w-0"
                        />
                        <label className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[14px] border-2 border-ink bg-white px-3.5 text-xs font-extrabold whitespace-nowrap hover:bg-surface-alt">
                          <Upload className="h-3.5 w-3.5 shrink-0" />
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
                      <div className="grid grid-cols-3 gap-1.5">
                        {(["top", "center", "bottom"] as const).map((f) => (
                          <button
                            key={f}
                            type="button"
                            aria-pressed={design.coverFocal === f}
                            onClick={() => patchDesign({ coverFocal: f })}
                            className={cn(
                              "min-h-[44px] rounded-xl border-2 border-ink px-2 text-xs font-bold capitalize whitespace-nowrap cursor-pointer",
                              design.coverFocal === f
                                ? "bg-ink text-surface"
                                : "bg-white text-ink"
                            )}
                          >
                            Focal: {f}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {(design.coverMode === "gradient" || design.coverMode === "pattern") && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted">
                        Accent mesh adapts live to your accent color, or choose from 8 curated presets.
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {HERO_GRADIENT_PRESETS.map((preset) => {
                          const selected = design.coverGradient === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              aria-pressed={selected}
                              onClick={() =>
                                patchDesign({
                                  coverMode: "gradient",
                                  coverGradient: preset.id,
                                })
                              }
                              className={cn(
                                "flex flex-col items-stretch rounded-[12px] border-2 border-ink p-1.5 text-left cursor-pointer transition-all",
                                selected
                                  ? "bg-ink text-surface shadow-[3px_3px_0_#FF5A36]"
                                  : "bg-white text-ink hover:bg-surface-alt"
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className="mb-1.5 block h-9 w-full rounded-[7px] border border-ink/40"
                                style={{
                                  backgroundImage: preset.css(accentCheck.accent),
                                }}
                              />
                              <span className="text-[11px] font-extrabold leading-tight">
                                {preset.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {design.coverMode === "solid" && (() => {
                    const bgCheck = getHeroBackgroundReadability({
                      coverMode: "solid",
                      coverColor: design.coverColor,
                      accent: accentCheck.accent,
                    });
                    return (
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            aria-label="Cover solid color"
                            value={design.coverColor}
                            onChange={(e) =>
                              patchDesign({ coverColor: e.target.value })
                            }
                            className="h-11 w-12 shrink-0 cursor-pointer rounded-xl border-2 border-ink bg-white p-1"
                          />
                          <Input
                            value={design.coverColor}
                            onChange={(e) =>
                              patchDesign({ coverColor: e.target.value })
                            }
                            maxLength={7}
                            className="font-mono"
                          />
                          <Badge
                            tone={bgCheck.passesAA ? "success" : "accent"}
                            className="shrink-0 tabular-nums"
                          >
                            {bgCheck.ratio.toFixed(1)}:1 {bgCheck.isLightSurface ? "Dark ink" : "Light ink"}
                          </Badge>
                        </div>
                        {bgCheck.warning && (
                          <p
                            role="status"
                            className="flex items-start gap-2 rounded-xl border-2 border-amber-700 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950"
                          >
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                            <span>{bgCheck.warning}</span>
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Visual Project Card Style Thumbnail Picker */}
                <div className="space-y-3">
                  <div>
                    <Label>Project card style</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: "expandable", label: "Expandable" },
                          { id: "classic", label: "Classic" },
                          { id: "minimal", label: "Minimal" },
                        ] as const
                      ).map((cs) => {
                        const active = design.cardStyle === cs.id;
                        return (
                          <button
                            key={cs.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => patchDesign({ cardStyle: cs.id })}
                            className={cn(
                              "flex flex-col items-stretch rounded-[12px] border-2 border-ink p-2 text-left cursor-pointer transition-all",
                              active
                                ? "bg-ink text-surface shadow-[3px_3px_0_#FF5A36]"
                                : "bg-white text-ink hover:bg-surface-alt"
                            )}
                          >
                            <div
                              aria-hidden="true"
                              className="mb-1.5 h-11 w-full overflow-hidden rounded-[7px] border border-ink/50 bg-surface p-1 flex flex-col justify-between"
                            >
                              <div className="h-5 w-full rounded-[4px] bg-ink/15" />
                              {cs.id === "expandable" && (
                                <div className="flex items-center justify-between">
                                  <div className="h-1.5 w-8 rounded-full bg-ink/70" />
                                  <div
                                    className="h-2.5 w-2.5 rounded-full"
                                    style={{ backgroundColor: accentCheck.accent }}
                                  />
                                </div>
                              )}
                              {cs.id === "classic" && (
                                <div className="space-y-1">
                                  <div className="h-1.5 w-10 rounded-full bg-ink/80" />
                                  <div className="h-1 w-full rounded-full bg-ink/30" />
                                </div>
                              )}
                              {cs.id === "minimal" && (
                                <div className="h-1.5 w-9 rounded-full bg-ink/75" />
                              )}
                            </div>
                            <span className="text-[11px] font-extrabold leading-tight">
                              {cs.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <Label>Work grid</Label>
                    <Select
                      value={design.gridLayout}
                      onChange={(e) =>
                        patchDesign({
                          gridLayout: e.target.value as DesignConfig["gridLayout"],
                        })
                      }
                    >
                      <option value="2-col">2 columns</option>
                      <option value="3-col">3 columns</option>
                      <option value="masonry">Masonry</option>
                      <option value="list">List</option>
                    </Select>
                  </div>
                </div>
              </Card>

              {/* Section Order & Visibility */}
              <Card compact className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-base font-extrabold">
                    Section order &amp; visibility
                  </h2>
                  <Badge tone="default" className="tabular-nums">
                    {sections.filter((s) => s.visible).length}/{sections.length} visible
                  </Badge>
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
                          "flex items-center justify-between gap-2 rounded-[14px] border-2 border-ink px-3 py-1.5",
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
          )}

          {/* PANEL 3: CONTENT */}
          {activeTab === "content" && (
            <Card compact className="space-y-5">
              <div>
                <Label htmlFor="cta-label">Primary CTA button label</Label>
                <Input
                  id="cta-label"
                  value={design.ctaLabel}
                  onChange={(e) => patchDesign({ ctaLabel: e.target.value })}
                  placeholder="Get in touch"
                  maxLength={28}
                />
              </div>

              <div>
                <Label htmlFor="cta-target">Primary CTA action</Label>
                <Select
                  id="cta-target"
                  value={design.ctaTarget}
                  onChange={(e) =>
                    patchDesign({
                      ctaTarget: e.target.value as DesignConfig["ctaTarget"],
                    })
                  }
                >
                  <option value="contact_form">Scroll to contact form</option>
                  <option value="email">Open direct email (mailto)</option>
                  <option value="calendar">External booking / calendar link</option>
                </Select>
              </div>

              {design.ctaTarget === "calendar" && (
                <div>
                  <Label htmlFor="cta-url">Calendar booking URL</Label>
                  <Input
                    id="cta-url"
                    type="url"
                    value={design.ctaUrl}
                    onChange={(e) => patchDesign({ ctaUrl: e.target.value })}
                    placeholder="https://cal.com/your-name"
                  />
                </div>
              )}

              <div className="space-y-3 pt-2 border-t-2 border-ink/15">
                <Label className="mb-0">Custom section headings (optional)</Label>
                {(
                  [
                    { key: "work_grid", placeholder: "Selected Work" },
                    { key: "about", placeholder: "About" },
                    { key: "skills", placeholder: "Skills & Tools" },
                    { key: "experience", placeholder: "Experience Timeline" },
                    { key: "services", placeholder: "Services & Starting Rates" },
                    { key: "contact", placeholder: "Start a conversation" },
                  ] as const
                ).map((item) => (
                  <Input
                    key={item.key}
                    aria-label={`Heading for ${item.key}`}
                    value={
                      (design.sectionTitles as Record<string, string | undefined>)?.[
                        item.key
                      ] ?? ""
                    }
                    onChange={(e) => patchSectionTitle(item.key, e.target.value)}
                    placeholder={item.placeholder}
                    maxLength={48}
                  />
                ))}
              </div>

              <label className="flex items-start gap-3 rounded-[14px] border-2 border-ink bg-white p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={design.showViews}
                  onChange={(e) => patchDesign({ showViews: e.target.checked })}
                  className="mt-1 h-4 w-4 accent-ink"
                />
                <span>
                  <span className="block text-sm font-bold text-ink">
                    Show visits count in footer
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">
                    Default off. Renders as a subtle line in your portfolio footer.
                  </span>
                </span>
              </label>

              <p className="text-xs text-muted">
                &ldquo;Made with Folio&rdquo; badge stays on for free portfolios.
              </p>
            </Card>
          )}
        </div>

        {/* Right Live Preview Pane — single outer radius, edge-to-edge desktop preview */}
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

            <ScaledPreviewFrame
              mode={viewport}
              maxHeightClass="max-h-[76vh]"
              deviceLabel={
                viewport === "mobile"
                  ? `/${bundle.profile.username} · Mobile 375px`
                  : `/${bundle.profile.username} · Desktop 1280px`
              }
            >
              <PortfolioView bundle={previewBundle} previewMode />
            </ScaledPreviewFrame>
          </div>
        </div>
      </div>
    </div>
  );
}
