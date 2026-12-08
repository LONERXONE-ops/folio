import { z } from "zod";
import { STUDIO_THEME } from "@/lib/constants";
import type {
  FontPairingId,
  HeroVariant,
  Profile,
  Section,
  SectionType,
} from "@/types/folio";

export const DESIGN_CONFIG_VERSION = 1 as const;

export const CURATED_ACCENTS = [
  { hex: "#FF5A36", name: "Studio Coral" },
  { hex: "#2563EB", name: "Cobalt" },
  { hex: "#16A34A", name: "Signal Green" },
  { hex: "#9333EA", name: "Electric Violet" },
  { hex: "#E11D48", name: "Crimson" },
  { hex: "#D97706", name: "Amber" },
  { hex: "#0D9488", name: "Teal" },
  { hex: "#0A0A0A", name: "Studio Ink" },
  { hex: "#EC4899", name: "Hot Magenta" },
  { hex: "#4F46E5", name: "Indigo" },
  { hex: "#0284C7", name: "Sky" },
  { hex: "#65A30D", name: "Lime" },
] as const;

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

function relativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lin = [r, g, b].map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!;
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function shiftHexBrightness(hex: string, factor: number): string {
  const clean = hex.replace("#", "");
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

/**
 * Guarantees WCAG AA (>= 4.5:1) readable ink (#0A0A0A or #FFFFFF) on any accent hex.
 * If an awkward mid-tone fails AA against both ink extremes, gently shifts brightness
 * until AA passes so visitors never see unreadable accent buttons.
 */
export function ensureAccessibleAccent(rawHex: string): {
  accent: string;
  ink: "#0A0A0A" | "#FFFFFF";
  ratio: number;
  adjusted: boolean;
} {
  let candidate = HEX_RE.test(rawHex.trim())
    ? rawHex.trim().toUpperCase()
    : STUDIO_THEME.defaultAccent;
  let adjusted = candidate !== rawHex.trim().toUpperCase();

  for (let i = 0; i < 12; i++) {
    const blackRatio = contrastRatio(candidate, "#0A0A0A");
    const whiteRatio = contrastRatio(candidate, "#FFFFFF");
    if (blackRatio >= 4.5 || whiteRatio >= 4.5) {
      return blackRatio >= whiteRatio
        ? { accent: candidate, ink: "#0A0A0A", ratio: blackRatio, adjusted }
        : { accent: candidate, ink: "#FFFFFF", ratio: whiteRatio, adjusted };
    }
    candidate = shiftHexBrightness(candidate, 0.86);
    adjusted = true;
  }

  return {
    accent: STUDIO_THEME.defaultAccent,
    ink: "#0A0A0A",
    ratio: contrastRatio(STUDIO_THEME.defaultAccent, "#0A0A0A"),
    adjusted: true,
  };
}

export const HERO_GRADIENT_IDS = [
  "accent-mesh",
  "emerald-silk",
  "sunset-coral",
  "midnight-cobalt",
  "violet-aura",
  "warm-sand",
  "forest-mist",
  "obsidian-glow",
  "rose-quartz",
] as const;

export type HeroGradientId = (typeof HERO_GRADIENT_IDS)[number];

export interface HeroGradientPreset {
  id: HeroGradientId;
  name: string;
  tone: "dark" | "light";
  sampleHex: string;
  css: (accent: string) => string;
}

export const HERO_GRADIENT_PRESETS: readonly HeroGradientPreset[] = [
  {
    id: "accent-mesh",
    name: "Accent mesh",
    tone: "dark",
    sampleHex: "#18181B",
    css: (accent: string) =>
      `radial-gradient(at 18% 18%, ${accent} 0px, transparent 58%), radial-gradient(at 84% 26%, ${accent}99 0px, transparent 52%), radial-gradient(at 65% 88%, #1C1917 0px, transparent 64%), linear-gradient(135deg, #141413 0%, #24211E 100%)`,
  },
  {
    id: "emerald-silk",
    name: "Emerald silk",
    tone: "dark",
    sampleHex: "#15803D",
    css: () =>
      "radial-gradient(at 16% 20%, #34D399 0px, transparent 55%), radial-gradient(at 82% 24%, #059669 0px, transparent 56%), radial-gradient(at 45% 88%, #064E3B 0px, transparent 62%), linear-gradient(135deg, #065F46 0%, #022C22 100%)",
  },
  {
    id: "sunset-coral",
    name: "Sunset coral",
    tone: "dark",
    sampleHex: "#DC2626",
    css: () =>
      "radial-gradient(at 18% 22%, #FF5A36 0px, transparent 58%), radial-gradient(at 84% 20%, #E11D48 0px, transparent 54%), radial-gradient(at 72% 88%, #1E1B4B 0px, transparent 65%), linear-gradient(135deg, #991B1B 0%, #1E1B4B 100%)",
  },
  {
    id: "midnight-cobalt",
    name: "Midnight cobalt",
    tone: "dark",
    sampleHex: "#1D4ED8",
    css: () =>
      "radial-gradient(at 20% 22%, #3B82F6 0px, transparent 56%), radial-gradient(at 85% 30%, #0284C7 0px, transparent 54%), radial-gradient(at 50% 90%, #0F172A 0px, transparent 62%), linear-gradient(135deg, #1E3A8A 0%, #090D16 100%)",
  },
  {
    id: "violet-aura",
    name: "Violet aura",
    tone: "dark",
    sampleHex: "#6D28D9",
    css: () =>
      "radial-gradient(at 15% 24%, #A855F7 0px, transparent 56%), radial-gradient(at 82% 22%, #EC4899 0px, transparent 52%), radial-gradient(at 55% 88%, #1E1B4B 0px, transparent 64%), linear-gradient(135deg, #4C1D95 0%, #17122B 100%)",
  },
  {
    id: "warm-sand",
    name: "Warm sand",
    tone: "light",
    sampleHex: "#F5E6D3",
    css: () =>
      "radial-gradient(at 18% 20%, #FDE68A 0px, transparent 58%), radial-gradient(at 84% 28%, #FED7AA 0px, transparent 56%), radial-gradient(at 50% 88%, #F5F5F2 0px, transparent 64%), linear-gradient(135deg, #FEF3C7 0%, #F3E8D8 100%)",
  },
  {
    id: "forest-mist",
    name: "Forest mist",
    tone: "dark",
    sampleHex: "#0F766E",
    css: () =>
      "radial-gradient(at 14% 24%, #2DD4BF 0px, transparent 54%), radial-gradient(at 86% 24%, #0D9488 0px, transparent 56%), radial-gradient(at 52% 90%, #0F172A 0px, transparent 62%), linear-gradient(135deg, #115E59 0%, #0A1A1A 100%)",
  },
  {
    id: "obsidian-glow",
    name: "Obsidian glow",
    tone: "dark",
    sampleHex: "#18181B",
    css: () =>
      "radial-gradient(at 22% 18%, #F59E0B66 0px, transparent 52%), radial-gradient(at 82% 76%, #FF5A3655 0px, transparent 54%), linear-gradient(135deg, #0A0A0A 0%, #1F1F1C 100%)",
  },
  {
    id: "rose-quartz",
    name: "Rose quartz",
    tone: "light",
    sampleHex: "#FCE7F3",
    css: () =>
      "radial-gradient(at 18% 22%, #FBCFE8 0px, transparent 58%), radial-gradient(at 82% 24%, #DDD6FE 0px, transparent 56%), radial-gradient(at 52% 90%, #FEF2F2 0px, transparent 64%), linear-gradient(135deg, #FDF2F8 0%, #EDE9FE 100%)",
  },
] as const;

export function buildHeroGradientCss(
  presetId: HeroGradientId | string | undefined,
  accent: string
): string {
  const found =
    HERO_GRADIENT_PRESETS.find((p) => p.id === presetId) ??
    HERO_GRADIENT_PRESETS[0]!;
  return found.css(accent);
}

export function getHeroBackgroundReadability(input: {
  coverMode: "image" | "gradient" | "solid" | "pattern";
  coverGradient?: HeroGradientId;
  coverColor?: string | null;
  accent?: string;
  hasCoverImage?: boolean;
}): {
  isLightSurface: boolean;
  textColor: "#0A0A0A" | "#F5F5F2";
  mutedColor: string;
  ratio: number;
  passesAA: boolean;
  needsScrim: boolean;
  warning: string | null;
} {
  if (input.coverMode === "image" && input.hasCoverImage) {
    return {
      isLightSurface: false,
      textColor: "#F5F5F2",
      mutedColor: "rgba(245, 245, 242, 0.88)",
      ratio: 11.4,
      passesAA: true,
      needsScrim: true,
      warning: null,
    };
  }

  if (input.coverMode === "gradient") {
    const preset =
      HERO_GRADIENT_PRESETS.find((p) => p.id === input.coverGradient) ??
      HERO_GRADIENT_PRESETS[0]!;
    if (preset.tone === "light") {
      const ratio = contrastRatio(preset.sampleHex, "#0A0A0A");
      return {
        isLightSurface: true,
        textColor: "#0A0A0A",
        mutedColor: "rgba(10, 10, 10, 0.78)",
        ratio,
        passesAA: ratio >= 4.5,
        needsScrim: false,
        warning: null,
      };
    }
    return {
      isLightSurface: false,
      textColor: "#F5F5F2",
      mutedColor: "rgba(245, 245, 242, 0.88)",
      ratio: 8.2,
      passesAA: true,
      needsScrim: true,
      warning: null,
    };
  }

  if (input.coverMode === "solid") {
    const hex =
      input.coverColor && HEX_RE.test(input.coverColor.trim())
        ? input.coverColor.trim()
        : "#141412";
    const darkInkRatio = contrastRatio(hex, "#0A0A0A");
    const lightInkRatio = contrastRatio(hex, "#F5F5F2");
    const useDarkInk = darkInkRatio >= lightInkRatio;
    const bestRatio = useDarkInk ? darkInkRatio : lightInkRatio;
    const passesAA = bestRatio >= 4.5;
    return {
      isLightSurface: useDarkInk,
      textColor: useDarkInk ? "#0A0A0A" : "#F5F5F2",
      mutedColor: useDarkInk
        ? "rgba(10, 10, 10, 0.78)"
        : "rgba(245, 245, 242, 0.88)",
      ratio: Number(bestRatio.toFixed(2)),
      passesAA,
      needsScrim: !passesAA,
      warning: passesAA
        ? null
        : `Solid color ${hex.toUpperCase()} has ${bestRatio.toFixed(2)}:1 contrast (below WCAG AA 4.5:1). Pick a darker or lighter shade — Folio adds a readability scrim automatically.`,
    };
  }

  // Fallback pattern/default dark
  return {
    isLightSurface: false,
    textColor: "#F5F5F2",
    mutedColor: "rgba(245, 245, 242, 0.88)",
    ratio: 14.2,
    passesAA: true,
    needsScrim: false,
    warning: null,
  };
}

const safeOptionalUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine(
    (v) => v === "" || v.startsWith("https://") || v.startsWith("/"),
    "URL must start with https:// or /"
  );

const sectionTitlesSchema = z
  .object({
    work_grid: z.string().trim().max(48).optional(),
    featured_project: z.string().trim().max(48).optional(),
    about: z.string().trim().max(48).optional(),
    skills: z.string().trim().max(48).optional(),
    experience: z.string().trim().max(48).optional(),
    services: z.string().trim().max(48).optional(),
    testimonials: z.string().trim().max(48).optional(),
    contact: z.string().trim().max(48).optional(),
  })
  .strict()
  .optional();

export const designConfigSchema = z
  .object({
    version: z.literal(DESIGN_CONFIG_VERSION).default(DESIGN_CONFIG_VERSION),
    appearance: z.enum(["light", "dark", "auto"]).default("light"),
    visitorThemeToggle: z.boolean().default(false),
    accent: z.string().regex(HEX_RE, "Accent must be a valid 6-digit hex color").default("#FF5A36"),
    fontPairing: z
      .enum(["bricolage-inter", "serif-sans", "space-inter", "mono-sans", "classic-sans"])
      .default("bricolage-inter"),
    corners: z.enum(["sharp", "soft", "round"]).default("soft"),
    outlines: z.enum(["hairline", "standard", "bold"]).default("bold"),
    shadow: z.enum(["none", "soft", "hard"]).default("hard"),
    density: z.enum(["compact", "comfortable", "spacious"]).default("comfortable"),
    headerStyle: z.enum(["floating", "full", "minimal"]).default("floating"),
    heroVariant: z.enum(["light", "full-bleed", "split", "text-only"]).default("light"),
    coverMode: z.enum(["image", "gradient", "solid", "pattern"]).default("image"),
    coverGradient: z.enum(HERO_GRADIENT_IDS).default("accent-mesh"),
    coverUrl: safeOptionalUrlSchema.nullable().optional(),
    coverFocal: z.enum(["top", "center", "bottom"]).default("center"),
    coverColor: z.string().regex(HEX_RE).default("#141412"),
    cardStyle: z.enum(["expandable", "classic", "minimal"]).default("expandable"),
    gridLayout: z.enum(["2-col", "3-col", "masonry", "list"]).default("2-col"),
    sectionTitles: sectionTitlesSchema,
    ctaLabel: z.string().trim().min(1).max(28).default("Get in touch"),
    ctaTarget: z.enum(["contact_form", "email", "calendar"]).default("contact_form"),
    ctaUrl: z
      .string()
      .trim()
      .max(500)
      .refine(
        (v) => v === "" || v.startsWith("https://"),
        "Calendar link must start with https://"
      )
      .default(""),
    showViews: z.boolean().default(false),
    showMadeWithFolio: z.boolean().default(true),
  })
  .strict();

export const designConfigPatchSchema = designConfigSchema.partial().strict();

export type DesignConfig = z.infer<typeof designConfigSchema>;
export type DesignConfigPatch = z.infer<typeof designConfigPatchSchema>;

/** Signature Studio Block defaults (matches Folio's bold outline + hard shadow identity). */
export const DEFAULT_DESIGN_CONFIG: DesignConfig = designConfigSchema.parse({});

export function resolveDesignConfig(
  profile: Partial<Profile> & { design?: unknown },
  heroSection?: Section | null
): DesignConfig {
  const raw =
    profile.design && typeof profile.design === "object"
      ? (profile.design as Record<string, unknown>)
      : {};

  const legacyHeroVariant = heroSection?.config?.heroVariant;
  const legacyCoverUrl = heroSection?.config?.heroCoverUrl ?? null;

  const merged = {
    ...DEFAULT_DESIGN_CONFIG,
    appearance:
      raw.appearance === "light" || raw.appearance === "dark" || raw.appearance === "auto"
        ? raw.appearance
        : profile.mode === "dark"
          ? "dark"
          : "light",
    accent:
      typeof raw.accent === "string" && HEX_RE.test(raw.accent)
        ? raw.accent
        : typeof profile.accent === "string" && HEX_RE.test(profile.accent)
          ? profile.accent
          : STUDIO_THEME.defaultAccent,
    fontPairing:
      typeof raw.fontPairing === "string"
        ? raw.fontPairing
        : (profile.font as FontPairingId | undefined) ?? STUDIO_THEME.defaultFont,
    heroVariant:
      typeof raw.heroVariant === "string"
        ? raw.heroVariant
        : (legacyHeroVariant as HeroVariant | undefined) ?? "light",
    coverUrl:
      raw.coverUrl !== undefined ? raw.coverUrl : legacyCoverUrl,
    showViews:
      typeof raw.showViews === "boolean"
        ? raw.showViews
        : profile.show_views === true,
    ...raw,
    version: DESIGN_CONFIG_VERSION,
    showMadeWithFolio:
      profile.plan === "pro" ? raw.showMadeWithFolio !== false : true,
  };

  const parsed = designConfigSchema.safeParse(merged);
  return parsed.success ? parsed.data : DEFAULT_DESIGN_CONFIG;
}

export interface ComputedDesignTokens {
  radius: string;
  borderWidth: string;
  shadow: string;
  sectionGapClass: string;
  cardPadClass: string;
  cssVars: React.CSSProperties;
}

export function designToStyleTokens(
  design: DesignConfig,
  borderColor: string
): ComputedDesignTokens {
  const radius =
    design.corners === "sharp"
      ? "8px"
      : design.corners === "round"
        ? "30px"
        : "22px";
  const borderWidth =
    design.outlines === "hairline"
      ? "1px"
      : design.outlines === "standard"
        ? "1.5px"
        : "2px";
  const shadow =
    design.shadow === "none"
      ? "none"
      : design.shadow === "soft"
        ? "0 12px 28px rgba(10, 10, 10, 0.14)"
        : `5px 5px 0 ${borderColor}`;
  const sectionGapClass =
    design.density === "compact"
      ? "space-y-9 sm:space-y-12"
      : design.density === "spacious"
        ? "space-y-16 sm:space-y-24"
        : "space-y-[clamp(3rem,6vw,5rem)]";
  const cardPadClass =
    design.density === "compact"
      ? "p-4 sm:p-5"
      : design.density === "spacious"
        ? "p-7 sm:p-10"
        : "p-6 sm:p-8";

  const cssVars = {
    "--folio-card-radius": radius,
    "--folio-border-width": borderWidth,
    "--folio-card-shadow":
      design.shadow === "none"
        ? "0 0 0"
        : design.shadow === "soft"
          ? "0 10px 24px"
          : "6px 6px 0",
  } as React.CSSProperties;

  return { radius, borderWidth, shadow, sectionGapClass, cardPadClass, cssVars };
}

export function getCustomSectionTitle(
  design: DesignConfig,
  type: SectionType,
  fallback: string
): string {
  const map = design.sectionTitles as Record<string, string | undefined> | undefined;
  const custom = map?.[type]?.trim();
  return custom || fallback;
}
