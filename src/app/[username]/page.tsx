import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPortfolioBundleByUsername } from "@/lib/services/portfolio";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
import { ViewTracker } from "@/components/portfolio/ViewTracker";
import { ShareMenu } from "@/components/portfolio/ShareMenu";
import { getSiteUrl } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { title: username };

  const bundle = await getPortfolioBundleByUsername(supabase, username);
  if (!bundle) return { title: "Portfolio not found" };

  const siteUrl = getSiteUrl();
  const ogUrl = `${siteUrl}/api/og/${encodeURIComponent(username)}`;

  return {
    title: `${bundle.profile.display_name} — Portfolio`,
    description:
      bundle.profile.headline ||
      bundle.profile.bio.slice(0, 155) ||
      `${bundle.profile.display_name}'s freelance portfolio on Folio`,
    openGraph: {
      title: `${bundle.profile.display_name} — ${bundle.profile.headline || "Portfolio"}`,
      description: bundle.profile.bio.slice(0, 160) || "View selected freelance work on Folio.",
      url: `${siteUrl}/${username}`,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: bundle.profile.display_name }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${bundle.profile.display_name} — Portfolio`,
      description: bundle.profile.headline || "View selected work on Folio.",
      images: [ogUrl],
    },
  };
}

export default async function PublicPortfolioPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    notFound();
  }

  const bundle = await getPortfolioBundleByUsername(supabase, username);
  if (!bundle) {
    notFound();
  }

  const shareUrl = `${getSiteUrl()}/${username}`;

  return (
    <>
      <ViewTracker username={username} />
      <PortfolioView
        bundle={bundle}
        shareSlot={
          <ShareMenu
            url={shareUrl}
            title={`${bundle.profile.display_name}'s Portfolio`}
          />
        }
      />
    </>
  );
}
