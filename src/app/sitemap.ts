import type { MetadataRoute } from "next";
import { getOptionalDb } from "@/lib/db";
import { DEMO_PORTFOLIO } from "@/lib/demo-portfolio";
import { getSiteUrl } from "@/lib/utils";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/demo`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    ...DEMO_PORTFOLIO.projects.map((p) => ({
      url: `${siteUrl}/demo/${p.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    { url: `${siteUrl}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl}/login`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${siteUrl}/signup`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];

  const db = getOptionalDb();
  if (!db) {
    return entries;
  }

  try {
    const profiles = await db
      .selectFrom("profiles")
      .select(["id", "username", "updated_at"])
      .where("onboarding_completed", "=", true)
      .where("username", "is not", null)
      .limit(500)
      .execute();

    for (const p of profiles) {
      if (!p.username) continue;
      entries.push({
        url: `${siteUrl}/${p.username}`,
        lastModified: new Date(p.updated_at),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }

    const projects = await db
      .selectFrom("projects")
      .innerJoin("profiles", "profiles.id", "projects.profile_id")
      .select(["profiles.username", "projects.slug", "projects.updated_at"])
      .where("profiles.onboarding_completed", "=", true)
      .where("profiles.username", "is not", null)
      .where("projects.status", "=", "published")
      .where("projects.visibility", "=", "public")
      .limit(1000)
      .execute();

    for (const proj of projects) {
      if (!proj.username) continue;
      entries.push({
        url: `${siteUrl}/${proj.username}/${proj.slug}`,
        lastModified: new Date(proj.updated_at),
        changeFrequency: "monthly",
        priority: 0.65,
      });
    }
  } catch {
    // Return static entries if DB is temporarily unreachable
  }

  return entries;
}
