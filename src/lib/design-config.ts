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
    coverMode: z.enum(["image", "pattern", "solid"]).default("image"),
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
    showMadeWithFolio: z.literal(true).default(true),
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
    showMadeWithFolio: true as const,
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
