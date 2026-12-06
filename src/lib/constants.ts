import type {
  FontPairingId,
  ProfessionId,
  SectionType,
  ThemeId,
} from "@/types/folio";

export const RESERVED_USERNAMES = new Set<string>([
  "admin",
  "api",
  "login",
  "signup",
  "dashboard",
  "onboarding",
  "settings",
  "folio",
  "support",
  "about",
  "pricing",
  "terms",
  "privacy",
  "auth",
  "mcp",
  "og",
  "demo",
  "forgot-password",
  "reset-password",
  "sitemap.xml",
  "robots.txt",
]);

export interface ProfessionOption {
  id: ProfessionId;
  label: string;
  tagline: string;
  defaultHeadline: string;
}

export const PROFESSIONS: ProfessionOption[] = [
  {
    id: "designer",
    label: "Designer",
    tagline: "Product, brand, UI/UX, or visual design",
    defaultHeadline: "Product & Brand Designer crafting clear digital experiences",
  },
  {
    id: "developer",
    label: "Developer",
    tagline: "Full-stack, frontend, mobile, or systems engineer",
    defaultHeadline: "Full-Stack Developer building fast, resilient web apps",
  },
  {
    id: "writer",
    label: "Writer",
    tagline: "Copywriter, content strategist, or journalist",
    defaultHeadline: "Writer & Content Strategist turning complex ideas into clear stories",
  },
  {
    id: "photographer",
    label: "Photographer",
    tagline: "Editorial, portrait, commercial, or architectural",
    defaultHeadline: "Commercial & Editorial Photographer capturing honest moments",
  },
  {
    id: "video-editor",
    label: "Video Editor",
    tagline: "Motion design, YouTube, commercials, or film",
    defaultHeadline: "Video Editor & Motion Designer crafting high-retention stories",
  },
  {
    id: "general",
    label: "Freelancer / Multidisciplinary",
    tagline: "Consultant, marketer, strategist, or creative generalist",
    defaultHeadline: "Independent Creative helping ambitious teams ship great work",
  },
];

export interface PortfolioThemeSpec {
  id: ThemeId;
  name: string;
  description: string;
  defaultAccent: string;
  defaultMode: "light" | "dark";
  defaultFont: FontPairingId;
  radius: string;
  borderStyle: string;
  shadowStyle: string;
  light: {
    bg: string;
    surface: string;
    surfaceAlt: string;
    ink: string;
    muted: string;
    border: string;
  };
  dark: {
    bg: string;
    surface: string;
    surfaceAlt: string;
    ink: string;
    muted: string;
    border: string;
  };
}

/**
 * Folio's signature Studio Block design system used consistently across all portfolios.
 */
export const STUDIO_THEME: PortfolioThemeSpec = {
  id: "studio",
  name: "Studio Block",
  description: "Folio's signature tactile blocks with crisp ink borders and confident spacing.",
  defaultAccent: "#FF5A36",
  defaultMode: "light",
  defaultFont: "bricolage-inter",
  radius: "22px",
  borderStyle: "2px solid",
  shadowStyle: "5px 5px 0",
  light: {
    bg: "#DADADA",
    surface: "#F5F5F2",
    surfaceAlt: "#ECECE7",
    ink: "#0A0A0A",
    muted: "#474742",
    border: "#0A0A0A",
  },
  dark: {
    bg: "#101010",
    surface: "#1A1A18",
    surfaceAlt: "#242421",
    ink: "#F5F5F2",
    muted: "#B0B0A8",
    border: "#F5F5F2",
  },
};

export const PORTFOLIO_THEMES: Record<ThemeId, PortfolioThemeSpec> = {
  studio: STUDIO_THEME,
};

export const FONT_PAIRINGS: Record<
  FontPairingId,
  { id: FontPairingId; label: string; shortLabel: string; headingVar: string; bodyVar: string; sample: string }
> = {
  "bricolage-inter": {
    id: "bricolage-inter",
    label: "Studio · Bricolage + Inter",
    shortLabel: "Studio",
    headingVar: "var(--font-bricolage)",
    bodyVar: "var(--font-inter)",
    sample: "Expressive & tactile",
  },
  "serif-sans": {
    id: "serif-sans",
    label: "Editorial · Newsreader + Inter",
    shortLabel: "Editorial",
    headingVar: "var(--font-serif)",
    bodyVar: "var(--font-inter)",
    sample: "Editorial & warm",
  },
  "space-inter": {
    id: "space-inter",
    label: "Modern · Space Grotesk + Inter",
    shortLabel: "Modern",
    headingVar: "var(--font-space)",
    bodyVar: "var(--font-inter)",
    sample: "Geometric & sharp",
  },
  "mono-sans": {
    id: "mono-sans",
    label: "Mono · JetBrains Mono + Inter",
    shortLabel: "Mono",
    headingVar: "var(--font-mono)",
    bodyVar: "var(--font-inter)",
    sample: "Technical & precise",
  },
  "classic-sans": {
    id: "classic-sans",
    label: "Classic · Playfair + Inter",
    shortLabel: "Classic",
    headingVar: "var(--font-classic)",
    bodyVar: "var(--font-inter)",
    sample: "Timeless & refined",
  },
};

export const ACCENT_SWATCHES = [
  "#FF5A36",
  "#2563EB",
  "#16A34A",
  "#9333EA",
  "#E11D48",
  "#D97706",
  "#0D9488",
  "#0A0A0A",
  "#EC4899",
  "#4F46E5",
  "#0284C7",
  "#65A30D",
];

export const DEFAULT_SECTIONS: Array<{
  type: SectionType;
  label: string;
  description: string;
  defaultVisible: boolean;
}> = [
  { type: "hero", label: "Hero", description: "Avatar, headline, availability & quick CTA", defaultVisible: true },
  { type: "about", label: "About", description: "Your story, background & social links", defaultVisible: true },
  { type: "featured_project", label: "Featured Project", description: "Spotlight your single best project", defaultVisible: true },
  { type: "work_grid", label: "Work Grid", description: "Published projects in grid, masonry, or list", defaultVisible: true },
  { type: "skills", label: "Skills", description: "Tools and capabilities with proficiency level", defaultVisible: true },
  { type: "experience", label: "Experience Timeline", description: "Past roles, studios, and clients", defaultVisible: true },
  { type: "services", label: "Services & Pricing", description: "Packages with transparent starting prices", defaultVisible: true },
  { type: "testimonials", label: "Testimonials", description: "Kind words from past clients", defaultVisible: true },
  { type: "contact", label: "Contact", description: "Email inquiry form & optional contact channels", defaultVisible: true },
];
