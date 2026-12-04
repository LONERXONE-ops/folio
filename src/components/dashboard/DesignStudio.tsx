"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ACCENT_SWATCHES,
  DEFAULT_SECTIONS,
  FONT_PAIRINGS,
  PORTFOLIO_THEMES,
} from "@/lib/constants";
import { DEMO_PORTFOLIO } from "@/lib/demo-portfolio";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/FormFields";
import { Badge } from "@/components/ui/Badge";
import type {
  FontPairingId,
  PortfolioBundle,
  Section,
  ThemeId,
  ThemeMode,
  WorkGridLayout,
} from "@/types/folio";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  GripVertical,
  Monitor,
  Moon,
  Save,
  Smartphone,
  Sun,
} from "lucide-react";
import { cn, getContrastInk } from "@/lib/utils";

interface DesignStudioProps {
  bundle: PortfolioBundle;
}

export function DesignStudio({ bundle }: DesignStudioProps) {
  const router = useRouter();
  const [theme, setTheme] = useState<ThemeId>(
    (bundle.profile.theme in PORTFOLIO_THEMES
      ? bundle.profile.theme
      : "studio") as ThemeId
  );
  const [accent, setAccent] = useState(bundle.profile.accent || "#FF5A36");
  const [font, setFont] = useState<FontPairingId>(
    (bundle.profile.font in FONT_PAIRINGS
      ? bundle.profile.font
      : "bricolage-inter") as FontPairingId
  );
  const [mode, setMode] = useState<ThemeMode>(bundle.profile.mode);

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
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  function selectTheme(next: ThemeId) {
    setTheme(next);
    const spec = PORTFOLIO_THEMES[next];
    setAccent(spec.defaultAccent);
    setFont(spec.defaultFont);
    setMode(spec.defaultMode);
  }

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
    setMsg(null);
    try {
      const res = await fetch("/api/design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          theme,
          accent,
          font,
          mode,
          sections: sections.map((s) => ({
            type: s.type,
            visible: s.visible,
            config: s.config,
          })),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMsg({ type: "err", text: data.error ?? "Failed to save design." });
        return;
      }
      setMsg({ type: "ok", text: "Design saved and live!" });
      setTimeout(() => setMsg(null), 3000);
      router.refresh();
    } catch {
      setMsg({ type: "err", text: "Network error saving design." });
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
      theme,
      accent,
      font,
      mode,
    },
    sections,
  };

  const contrastInk = getContrastInk(accent);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Every theme, font pairing, accent, and layout is 100% free. Changes preview live.
        </p>
        <Button variant="accent" size="lg" onClick={handleSave} disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Publish design"}
        </Button>
      </div>

      {msg && (
        <div
          role={msg.type === "err" ? "alert" : "status"}
          className={`flex items-center gap-2 rounded-[14px] border-2 border-ink px-4 py-3 text-sm font-bold ${
            msg.type === "ok"
              ? "bg-emerald-200 text-ink"
              : "bg-red-100 text-red-950"
          }`}
        >
          {msg.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-700" />
          )}
          <span>{msg.text}</span>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-12 items-start">
        {/* Left Controls */}
        <div className="space-y-5 xl:col-span-5">
          {/* 1. Themes */}
          <Card compact>
            <h2 className="font-heading text-base font-extrabold mb-3">
              Portfolio theme
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {Object.values(PORTFOLIO_THEMES).map((t) => {
                const selected = theme === t.id;
                const p = t.defaultMode === "dark" ? t.dark : t.light;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => selectTheme(t.id)}
                    className={cn(
                      "rounded-[14px] border-2 border-ink p-3 text-left cursor-pointer transition-all",
                      selected
                        ? "bg-ink text-surface shadow-[3px_3px_0_#FF5A36]"
                        : "bg-white text-ink hover:bg-surface-alt"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-heading text-xs font-extrabold">
                        {t.name}
                      </span>
                      <span className="flex items-center gap-1">
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-ink/40"
                          style={{ backgroundColor: p.bg }}
                        />
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-ink/40"
                          style={{ backgroundColor: t.defaultAccent }}
                        />
                      </span>
                    </div>
                    <p
                      className={cn(
                        "mt-1 text-[11px]",
                        selected ? "text-surface/80" : "text-muted"
                      )}
                    >
                      {t.bestFor}
                    </p>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* 2. Mode, Accent, Font */}
          <Card compact className="space-y-5">
            <div>
              <Label>Appearance mode</Label>
              <div className="grid grid-cols-2 gap-2">
                {(["light", "dark"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-[14px] border-2 border-ink py-2 text-sm font-bold cursor-pointer",
                      mode === m
                        ? "bg-ink text-surface"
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
                    className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink cursor-pointer"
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
                  className="h-10 w-12 cursor-pointer rounded-xl border-2 border-ink bg-white p-1"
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
                      "flex items-center justify-between rounded-[14px] border-2 border-ink px-3.5 py-2.5 text-left cursor-pointer",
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
          </Card>

          {/* 3. Section Order, Visibility & Work Grid Layout */}
          <Card compact className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-extrabold">
                Sections & layout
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
                      "rounded-[12px] border-2 border-ink py-2 text-xs font-extrabold capitalize cursor-pointer",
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
                        className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-canvas disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${sec.type} down`}
                        disabled={idx === sections.length - 1}
                        onClick={() => moveSection(idx, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-canvas disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={sec.visible ? `Hide ${sec.type}` : `Show ${sec.type}`}
                        onClick={() => toggleVisible(sec.type)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-ink/30 bg-surface cursor-pointer"
                      >
                        {sec.visible ? (
                          <Eye className="h-3.5 w-3.5 text-ink" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5 text-muted" />
                        )}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>

        {/* Right Live Preview Pane */}
        <div className="xl:col-span-7 xl:sticky xl:top-20">
          <div className="folio-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink bg-surface-alt px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-ink">
                  /{bundle.profile.username}
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useSampleData}
                    onChange={(e) => setUseSampleData(e.target.checked)}
                    className="h-3.5 w-3.5 accent-ink"
                  />
                  Sample content
                </label>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setViewport("desktop")}
                  aria-label="Desktop preview"
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg border border-ink px-2.5 py-1 text-xs font-bold cursor-pointer",
                    viewport === "desktop"
                      ? "bg-ink text-surface"
                      : "bg-surface text-ink"
                  )}
                >
                  <Monitor className="h-3.5 w-3.5" />
                  Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setViewport("mobile")}
                  aria-label="Mobile 375px preview"
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg border border-ink px-2.5 py-1 text-xs font-bold cursor-pointer",
                    viewport === "mobile"
                      ? "bg-ink text-surface"
                      : "bg-surface text-ink"
                  )}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  375px
                </button>
              </div>
            </div>

            <div className="max-h-[76vh] overflow-y-auto bg-canvas/60 p-3 flex justify-center">
              <div
                className={cn(
                  "w-full overflow-hidden rounded-[18px] border-2 border-ink transition-all",
                  viewport === "mobile" ? "max-w-[375px]" : "max-w-full"
                )}
              >
                <PortfolioView bundle={previewBundle} previewMode />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
