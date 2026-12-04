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
]);

export interface ProfessionOption {
  id: ProfessionId;
  label: string;
  tagline: string;
  defaultTheme: ThemeId;
  defaultHeadline: string;
}

export const PROFESSIONS: ProfessionOption[] = [
  {
    id: "designer",
    label: "Designer",
    tagline: "Product, brand, UI/UX, or visual design",
    defaultTheme: "studio",
    defaultHeadline: "Product & Brand Designer crafting clear digital experiences",
  },
  {
    id: "developer",
    label: "Developer",
    tagline: "Full-stack, frontend, mobile, or systems engineer",
    defaultTheme: "terminal",
    defaultHeadline: "Full-Stack Developer building fast, resilient web apps",
  },
  {
    id: "writer",
    label: "Writer",
    tagline: "Copywriter, content strategist, or journalist",
    defaultTheme: "editorial",
    defaultHeadline: "Writer & Content Strategist turning complex ideas into clear stories",
  },
  {
    id: "photographer",
    label: "Photographer",
    tagline: "Editorial, portrait, commercial, or architectural",
    defaultTheme: "gallery",
    defaultHeadline: "Commercial & Editorial Photographer capturing honest moments",
  },
  {
    id: "video-editor",
    label: "Video Editor",
    tagline: "Motion design, YouTube, commercials, or film",
    defaultTheme: "cinema",
    defaultHeadline: "Video Editor & Motion Designer crafting high-retention stories",
  },
  {
    id: "general",
    label: "Freelancer / Multidisciplinary",
    tagline: "Consultant, marketer, strategist, or creative generalist",
    defaultTheme: "minimal",
    defaultHeadline: "Independent Creative helping ambitious teams ship great work",
  },
];

export interface PortfolioThemeSpec {
  id: ThemeId;
  name: string;
  description: string;
  bestFor: string;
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

export const PORTFOLIO_THEMES: Record<ThemeId, PortfolioThemeSpec> = {
  studio: {
    id: "studio",
    name: "Studio Block",
    description: "Bold tactile cards with crisp ink borders and confident spacing.",
    bestFor: "Designers",
    defaultAccent: "#FF5A36",
    defaultMode: "light",
    defaultFont: "bricolage-inter",
    radius: "22px",
    borderStyle: "2px solid",
    shadowStyle: "5px 5px 0",
    light: {
      bg: "#ECECE8",
      surface: "#F8F8F5",
      surfaceAlt: "#FFFFFF",
      ink: "#0A0A0A",
      muted: "#52524E",
      border: "#0A0A0A",
    },
    dark: {
      bg: "#101010",
      surface: "#1A1A18",
      surfaceAlt: "#222220",
      ink: "#F5F5F2",
      muted: "#A3A39E",
      border: "#343430",
    },
  },
  terminal: {
    id: "terminal",
    name: "Signal Grid",
    description: "Crisp technical layout with monospace accents and tight grid lines.",
    bestFor: "Developers",
    defaultAccent: "#22C55E",
    defaultMode: "dark",
    defaultFont: "mono-sans",
    radius: "12px",
    borderStyle: "1px solid",
    shadowStyle: "none",
    light: {
      bg: "#F4F6F8",
      surface: "#FFFFFF",
      surfaceAlt: "#EAEFF4",
      ink: "#0F172A",
      muted: "#475569",
      border: "#CBD5E1",
    },
    dark: {
      bg: "#090D12",
      surface: "#111822",
      surfaceAlt: "#172130",
      ink: "#F1F5F9",
      muted: "#94A3B8",
      border: "#233044",
    },
  },
  editorial: {
    id: "editorial",
    name: "Paper Editorial",
    description: "Warm magazine typography with refined rules and generous reading rhythm.",
    bestFor: "Writers",
    defaultAccent: "#C2410C",
    defaultMode: "light",
    defaultFont: "serif-sans",
    radius: "8px",
    borderStyle: "1px solid",
    shadowStyle: "none",
    light: {
      bg: "#F7F3EB",
      surface: "#FFFDF9",
      surfaceAlt: "#EFE8DA",
      ink: "#1C1917",
      muted: "#57534E",
      border: "#D6CEC0",
    },
    dark: {
      bg: "#161412",
      surface: "#1F1C19",
      surfaceAlt: "#292521",
      ink: "#F5F0E6",
      muted: "#A8A29E",
      border: "#38322C",
    },
  },
  gallery: {
    id: "gallery",
    name: "Whitewall Gallery",
    description: "Image-first museum canvas that lets photography and visuals breathe.",
    bestFor: "Photographers",
    defaultAccent: "#18181B",
    defaultMode: "light",
    defaultFont: "space-inter",
    radius: "6px",
    borderStyle: "1px solid",
    shadowStyle: "none",
    light: {
      bg: "#FFFFFF",
      surface: "#FAFAFA",
      surfaceAlt: "#F4F4F5",
      ink: "#09090B",
      muted: "#52525B",
      border: "#E4E4E7",
    },
    dark: {
      bg: "#09090B",
      surface: "#121215",
      surfaceAlt: "#1C1C21",
      ink: "#FAFAFA",
      muted: "#A1A1AA",
      border: "#27272A",
    },
  },
  cinema: {
    id: "cinema",
    name: "Cinema Reel",
    description: "High-contrast dark stage built for showreels, motion, and video work.",
    bestFor: "Video Editors",
    defaultAccent: "#F59E0B",
    defaultMode: "dark",
    defaultFont: "space-inter",
    radius: "16px",
    borderStyle: "1px solid",
    shadowStyle: "none",
    light: {
      bg: "#F4F4F5",
      surface: "#FFFFFF",
      surfaceAlt: "#E4E4E7",
      ink: "#111113",
      muted: "#52525B",
      border: "#D4D4D8",
    },
    dark: {
      bg: "#0A0A0D",
      surface: "#14141A",
      surfaceAlt: "#1D1D26",
      ink: "#F8FAFC",
      muted: "#A1A1B5",
      border: "#2B2B38",
    },
  },
  minimal: {
    id: "minimal",
    name: "Swiss Clean",
    description: "Quiet, balanced, ultra-legible presentation that suits any craft.",
    bestFor: "General",
    defaultAccent: "#2563EB",
    defaultMode: "light",
    defaultFont: "bricolage-inter",
    radius: "16px",
    borderStyle: "1px solid",
    shadowStyle: "none",
    light: {
      bg: "#F9FAFB",
      surface: "#FFFFFF",
      surfaceAlt: "#F3F4F6",
      ink: "#111827",
      muted: "#4B5563",
      border: "#E5E7EB",
    },
    dark: {
      bg: "#0F1115",
      surface: "#171A21",
      surfaceAlt: "#20242E",
      ink: "#F9FAFB",
      muted: "#9CA3AF",
      border: "#2B303C",
    },
  },
  craft: {
    id: "craft",
    name: "Warm Craft",
    description: "Earthy organic tones with soft pill badges and approachable warmth.",
    bestFor: "Consultants & Makers",
    defaultAccent: "#0D9488",
    defaultMode: "light",
    defaultFont: "bricolage-inter",
    radius: "24px",
    borderStyle: "1.5px solid",
    shadowStyle: "none",
    light: {
      bg: "#F3F0EA",
      surface: "#FAF8F4",
      surfaceAlt: "#E9E4DA",
      ink: "#1F2421",
      muted: "#5A635D",
      border: "#D4CEC2",
    },
    dark: {
      bg: "#131715",
      surface: "#1B211E",
      surfaceAlt: "#242C28",
      ink: "#F2F4F2",
      muted: "#9BA8A0",
      border: "#303B35",
    },
  },
  brutalist: {
    id: "brutalist",
    name: "Poster Pop",
    description: "High-energy graphic poster blocks with punchy offset shadows.",
    bestFor: "Art Directors & Illustrators",
    defaultAccent: "#E11D48",
    defaultMode: "light",
    defaultFont: "space-inter",
    radius: "14px",
    borderStyle: "2.5px solid",
    shadowStyle: "6px 6px 0",
    light: {
      bg: "#FDE047",
      surface: "#FFFDF7",
      surfaceAlt: "#FEF9C3",
      ink: "#0A0A0A",
      muted: "#3F3F46",
      border: "#0A0A0A",
    },
    dark: {
      bg: "#121212",
      surface: "#1E1E1E",
      surfaceAlt: "#2A2A2A",
      ink: "#FAFAFA",
      muted: "#B4B4B8",
      border: "#FAFAFA",
    },
  },
};

export const FONT_PAIRINGS: Record<
  FontPairingId,
  { id: FontPairingId; label: string; headingVar: string; bodyVar: string; sample: string }
> = {
  "bricolage-inter": {
    id: "bricolage-inter",
    label: "Bricolage + Inter",
    headingVar: "var(--font-bricolage)",
    bodyVar: "var(--font-inter)",
    sample: "Expressive & modern",
  },
  "space-inter": {
    id: "space-inter",
    label: "Space Grotesk + Inter",
    headingVar: "var(--font-space)",
    bodyVar: "var(--font-inter)",
    sample: "Geometric & sharp",
  },
  "serif-sans": {
    id: "serif-sans",
    label: "Newsreader + Inter",
    headingVar: "var(--font-serif)",
    bodyVar: "var(--font-inter)",
    sample: "Editorial & warm",
  },
  "mono-sans": {
    id: "mono-sans",
    label: "JetBrains Mono + Inter",
    headingVar: "var(--font-mono)",
    bodyVar: "var(--font-inter)",
    sample: "Technical & precise",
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
  { type: "contact", label: "Contact", description: "Direct inquiry form & optional WhatsApp", defaultVisible: true },
];
