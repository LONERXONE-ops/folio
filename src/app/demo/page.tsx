import type { Metadata } from "next";
import { DEMO_PORTFOLIO } from "@/lib/demo-portfolio";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
import { ShareMenu } from "@/components/portfolio/ShareMenu";
import { getSiteUrl } from "@/lib/utils";
import type { ThemeId } from "@/types/folio";
import { PORTFOLIO_THEMES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Maya Lin — Live Folio Demo",
  description:
    "Explore a live interactive Folio portfolio with themes, case studies, services, and buyer contact.",
};

export default async function DemoPortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string; mode?: string }>;
}) {
  const sp = await searchParams;
  const themeKey = (
    sp.theme && sp.theme in PORTFOLIO_THEMES ? sp.theme : "studio"
  ) as ThemeId;
  const themeSpec = PORTFOLIO_THEMES[themeKey];
  const mode =
    sp.mode === "dark" || sp.mode === "light" ? sp.mode : themeSpec.defaultMode;

  const bundle = {
    ...DEMO_PORTFOLIO,
    profile: {
      ...DEMO_PORTFOLIO.profile,
      theme: themeKey,
      accent: themeSpec.defaultAccent,
      font: themeSpec.defaultFont,
      mode,
    },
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
