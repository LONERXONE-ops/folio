import type { Metadata } from "next";
import { DEMO_PORTFOLIO } from "@/lib/demo-portfolio";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
import { ShareMenu } from "@/components/portfolio/ShareMenu";
import { getSiteUrl } from "@/lib/utils";
import type { ThemeMode } from "@/types/folio";

export const metadata: Metadata = {
  title: "Maya Lin — Live Folio Demo",
  description:
    "Explore a live interactive Folio Studio Block portfolio with case studies, public views counter, and email contact.",
};

export default async function DemoPortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; views?: string }>;
}) {
  const sp = await searchParams;
  const mode: ThemeMode = sp.mode === "dark" ? "dark" : "light";
  const showViews = sp.views !== "off";

  const bundle = {
    ...DEMO_PORTFOLIO,
    profile: {
      ...DEMO_PORTFOLIO.profile,
      theme: "studio",
      mode,
      show_views: showViews,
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
