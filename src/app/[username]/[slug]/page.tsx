import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicProjectBySlug } from "@/lib/services/portfolio";
import { ProjectDetailView } from "@/components/portfolio/ProjectDetailView";
import { ViewTracker } from "@/components/portfolio/ViewTracker";
import { hashApiToken } from "@/lib/security";
import { getSiteUrl } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}): Promise<Metadata> {
  const { username, slug } = await params;
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { title: slug };

  const result = await getPublicProjectBySlug(supabase, username, slug);
  if (!result) return { title: "Project not found" };

  const siteUrl = getSiteUrl();
  const ogUrl = `${siteUrl}/api/og/${encodeURIComponent(username)}?project=${encodeURIComponent(slug)}`;

  return {
    title: `${result.project.title} — ${result.profile.display_name}`,
    description:
      result.project.description.slice(0, 155) ||
      `${result.project.title} by ${result.profile.display_name}`,
    openGraph: {
      title: `${result.project.title} — ${result.profile.display_name}`,
      description: result.project.outcome || result.project.description.slice(0, 155),
      url: `${siteUrl}/${username}/${slug}`,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: result.project.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${result.project.title} — ${result.profile.display_name}`,
      description: result.project.outcome || result.project.description.slice(0, 155),
      images: [ogUrl],
    },
  };
}

export default async function PublicProjectPage({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}) {
  const { username, slug } = await params;
  const supabase = await createServerSupabaseClient();
  if (!supabase) notFound();

  const result = await getPublicProjectBySlug(supabase, username, slug);
  if (!result) notFound();

  let locked = false;
  if (result.project.visibility === "password") {
    const cookieStore = await cookies();
    const expected = hashApiToken(`unlock:${result.project.id}`);
    const actual = cookieStore.get(`folio_unlock_${result.project.id}`)?.value;
    locked = actual !== expected;
  }

  return (
    <>
      <ViewTracker username={username} projectId={result.project.id} />
      <ProjectDetailView
        profile={result.profile}
        project={result.project}
        backHref={`/${username}`}
        shareUrl={`${getSiteUrl()}/${username}/${slug}`}
        locked={locked}
      />
    </>
  );
}
