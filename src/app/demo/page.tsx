import type { Metadata } from "next";
import { DEMO_PORTFOLIO } from "@/lib/demo-portfolio";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
import { ShareMenu } from "@/components/portfolio/ShareMenu";
import { getSiteUrl } from "@/lib/utils";
import { HERO_GRADIENT_IDS, type HeroGradientId } from "@/lib/design-config";
import type { HeroVariant, PortfolioBundle, ThemeMode } from "@/types/folio";

export const metadata: Metadata = {
  title: "Maya Lin — Live Folio Demo",
  description:
    "Explore a live interactive Folio Studio Block portfolio with case studies, tag filters, downloadable CV, public views counter, and email contact.",
  openGraph: {
    title: "Maya Lin — Product & Brand Designer | Folio Demo",
    description:
      "Interactive Studio Block freelance portfolio demo with case studies, lightbox gallery, and direct email contact.",
    images: [{ url: "/api/og/demo", width: 1200, height: 630, alt: "Maya Lin — Folio Demo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Maya Lin — Live Folio Demo",
    description:
      "Interactive Studio Block freelance portfolio demo with case studies and email-first buyer contact.",
    images: ["/api/og/demo"],
  },
};

export default async function DemoPortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{
    mode?: string;
    views?: string;
    hero?: string;
    bg?: string;
    gradient?: string;
    empty?: string;
    stress?: string;
  }>;
}) {
  const sp = await searchParams;
  const mode: ThemeMode = sp.mode === "dark" ? "dark" : "light";
  const showViews = sp.views === "on";
  const heroVariant: HeroVariant =
    sp.hero === "full-bleed"
      ? "full-bleed"
      : sp.hero === "split"
        ? "split"
        : sp.hero === "text-only"
          ? "text-only"
          : "light";
  const coverMode =
    sp.bg === "gradient" || sp.bg === "solid" || sp.bg === "image"
      ? sp.bg
      : heroVariant === "full-bleed"
        ? "gradient"
        : "image";
  const coverGradient: HeroGradientId = HERO_GRADIENT_IDS.includes(
    sp.gradient as HeroGradientId
  )
    ? (sp.gradient as HeroGradientId)
    : "emerald-silk";
  const isEmptyPreview = sp.empty === "1";
  const isStressPreview = sp.stress === "long";

  const baseProfile = isStressPreview
    ? {
        ...DEMO_PORTFOLIO.profile,
        display_name: "Oluwafemi Adeyemi-Thompson",
        headline:
          "Principal Systems Designer · Benutzerfreundlichkeitsoptimierungsstrategie · 東京 & Αθήνα",
        bio: "Over 11 years leading cross-border product design, Benutzerfreundlichkeitsoptimierungsstrategie, and accessible component libraries across Lagos, London, 東京 (Tokyo), and Αθήνα (Athens) with 高橋健太 and Ελένη Παπαδοπούλου.",
        contact_email:
          "oluwafemi.adeyemi.thompson.principal@verylongdesignstudio-international.example.com",
      }
    : DEMO_PORTFOLIO.profile;

  const bundle: PortfolioBundle = {
    ...DEMO_PORTFOLIO,
    profile: {
      ...baseProfile,
      theme: "studio",
      mode,
      show_views: showViews,
      design: {
        ...(baseProfile.design ?? {}),
        appearance: mode,
        heroVariant,
        coverMode,
        coverGradient,
        showViews,
      },
    },
    projects: isEmptyPreview
      ? []
      : isStressPreview
        ? DEMO_PORTFOLIO.projects.map((p, i) =>
            i === 0
              ? {
                  ...p,
                  title:
                    "Enterprise Cross-Platform Design System & Token Architecture",
                  tags: [
                    "Design Systems",
                    "Accessibility",
                    "TypeScript",
                    "Benutzerfreundlichkeit",
                    "Mobile UX",
                    "Prototyping",
                    "Fintech",
                    "Design Tokens",
                    "React",
                    "Figma",
                    "Brand Identity",
                    "Performance",
                  ],
                }
              : p
          )
        : DEMO_PORTFOLIO.projects,
    skills: isEmptyPreview ? [] : DEMO_PORTFOLIO.skills,
    experiences: isEmptyPreview ? [] : DEMO_PORTFOLIO.experiences,
    services: isEmptyPreview ? [] : DEMO_PORTFOLIO.services,
    testimonials: isEmptyPreview ? [] : DEMO_PORTFOLIO.testimonials,
    sections: DEMO_PORTFOLIO.sections.map((s) =>
      s.type === "hero"
        ? {
            ...s,
            config: {
              ...s.config,
              heroVariant,
              heroCoverUrl:
                heroVariant === "full-bleed"
                  ? "/demo/northstar-identity.svg"
                  : s.config?.heroCoverUrl ?? null,
            },
          }
        : s
    ),
  };

  const isDark = mode === "dark";

  return (
    <PortfolioView
      bundle={bundle}
      demoMode
      shareSlot={
        <ShareMenu
          url={`${getSiteUrl()}/demo`}
          title={`${bundle.profile.display_name} — Folio Demo`}
          iconOnly
          borderColor={isDark ? "#F5F5F2" : "#0A0A0A"}
          surfaceColor={isDark ? "#242421" : "#ECECE7"}
          inkColor={isDark ? "#F5F5F2" : "#0A0A0A"}
        />
      }
    />
  );
}
