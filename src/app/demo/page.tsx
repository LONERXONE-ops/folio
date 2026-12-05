import type { Metadata } from "next";
import { DEMO_PORTFOLIO } from "@/lib/demo-portfolio";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
import { ShareMenu } from "@/components/portfolio/ShareMenu";
import { getSiteUrl } from "@/lib/utils";
import type { HeroVariant, ThemeMode } from "@/types/folio";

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
  searchParams: Promise<{ mode?: string; views?: string; hero?: string }>;
}) {
  const sp = await searchParams;
  const mode: ThemeMode = sp.mode === "dark" ? "dark" : "light";
  const showViews = sp.views !== "off";
  const heroVariant: HeroVariant =
    sp.hero === "full-bleed" ? "full-bleed" : "light";

  const bundle = {
    ...DEMO_PORTFOLIO,
    profile: {
      ...DEMO_PORTFOLIO.profile,
      theme: "studio",
      mode,
      show_views: showViews,
    },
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

  return (
    <PortfolioView
      bundle={bundle}
      demoMode
      shareSlot={
        <ShareMenu
          url={`${getSiteUrl()}/demo`}
          title="Maya Lin — Folio Demo"
        />
      }
    />
  );
}
