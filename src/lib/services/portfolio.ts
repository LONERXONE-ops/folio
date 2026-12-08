import { sql, type Kysely } from "kysely";
import type { Database } from "@/lib/db/types";
import {
  DEFAULT_SECTIONS,
  PROFESSIONS,
  STUDIO_THEME,
} from "@/lib/constants";
import {
  designConfigPatchSchema,
  ensureAccessibleAccent,
  resolveDesignConfig,
  type DesignConfig,
  type DesignConfigPatch,
} from "@/lib/design-config";
import {
  generateApiToken,
  hashApiToken,
  hashProjectPassword,
  verifyProjectPassword,
} from "@/lib/security";
import { destroyCloudinaryAsset } from "@/lib/cloudinary";
import {
  getCloudinaryResourceType,
  parseEmbedUrl,
  sanitizeMediaText,
} from "@/lib/media/kinds";
import { slugify } from "@/lib/validation";
import { extractHostname } from "@/lib/utils";
import { logActivity } from "./activity";
import type {
  ActivityLogEntry,
  ActivitySource,
  AnalyticsSummary,
  ApiToken,
  CaseStudy,
  Experience,
  ExtraContact,
  MediaKind,
  MediaProvider,
  MediaType,
  Message,
  PortfolioBundle,
  Profile,
  Project,
  ProjectMedia,
  ProjectMediaMetadata,
  ProjectStatus,
  ProjectVisibility,
  Section,
  SectionConfig,
  SectionType,
  Service,
  Skill,
  SkillLevel,
  SocialLink,
  Testimonial,
} from "@/types/folio";

function toIso(v: Date | string | null | undefined): string {
  if (!v) return new Date().toISOString();
  return v instanceof Date ? v.toISOString() : String(v);
}

function toIsoOrNull(v: Date | string | null | undefined): string | null {
  if (!v) return null;
  return v instanceof Date ? v.toISOString() : String(v);
}

function parseJsonArray<T>(val: unknown): T[] {
  if (Array.isArray(val)) return val as T[];
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function parseJsonObject<T extends object>(val: unknown): T {
  if (val && typeof val === "object" && !Array.isArray(val)) return val as T;
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      return parsed && typeof parsed === "object" ? (parsed as T) : ({} as T);
    } catch {
      return {} as T;
    }
  }
  return {} as T;
}

function mapProfile(row: {
  id: string;
  user_id: string;
  username: string | null;
  display_name: string;
  headline: string;
  bio: string;
  avatar_url: string | null;
  avatar_public_id: string | null;
  cv_url?: string | null;
  cv_public_id?: string | null;
  cv_filename?: string;
  location: string;
  profession: string;
  availability: "open" | "busy";
  contact_email: string;
  contact_form_enabled: boolean;
  extra_contacts: unknown;
  show_views: boolean;
  links: unknown;
  theme: string;
  accent: string;
  font: string;
  mode: "light" | "dark";
  design?: unknown;
  plan?: "free" | "pro" | string;
  custom_domain?: string | null;
  custom_domain_verified?: boolean;
  public_mcp_enabled: boolean;
  onboarding_completed: boolean;
  created_at: Date | string;
  updated_at: Date | string;
}): Profile {
  return {
    id: row.id,
    user_id: row.user_id,
    username: row.username,
    display_name: row.display_name,
    headline: row.headline,
    bio: row.bio,
    avatar_url: row.avatar_url,
    avatar_public_id: row.avatar_public_id,
    cv_url: row.cv_url ?? null,
    cv_public_id: row.cv_public_id ?? null,
    cv_filename: row.cv_filename ?? "",
    location: row.location,
    profession: row.profession,
    availability: row.availability,
    contact_email: row.contact_email,
    contact_form_enabled: row.contact_form_enabled,
    extra_contacts: parseJsonArray<ExtraContact>(row.extra_contacts),
    show_views: row.show_views,
    links: parseJsonArray<SocialLink>(row.links),
    theme: row.theme || "studio",
    accent: row.accent || "#FF5A36",
    font: row.font || "bricolage-inter",
    mode: row.mode || "light",
    design:
      row.design && typeof row.design === "object" && !Array.isArray(row.design)
        ? (row.design as Record<string, unknown>)
        : null,
    plan: row.plan === "pro" ? "pro" : "free",
    custom_domain: row.custom_domain ?? null,
    custom_domain_verified: Boolean(row.custom_domain_verified),
    public_mcp_enabled: row.public_mcp_enabled,
    onboarding_completed: row.onboarding_completed,
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
  };
}

function mapProject(row: {
  id: string;
  profile_id: string;
  slug: string;
  title: string;
  description: string;
  role: string;
  client: string | null;
  year: string;
  tags: string[];
  cover_url: string | null;
  cover_public_id: string | null;
  cover_alt: string;
  outcome: string;
  external_url: string | null;
  status: ProjectStatus;
  featured: boolean;
  position: number;
  visibility: ProjectVisibility;
  case_study: unknown;
  created_at: Date | string;
  updated_at: Date | string;
}): Project {
  return {
    id: row.id,
    profile_id: row.profile_id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    role: row.role,
    client: row.client,
    year: row.year,
    tags: Array.isArray(row.tags) ? row.tags : [],
    cover_url: row.cover_url,
    cover_public_id: row.cover_public_id,
    cover_alt: row.cover_alt,
    outcome: row.outcome,
    external_url: row.external_url,
    status: row.status,
    featured: row.featured,
    position: row.position,
    visibility: row.visibility,
    case_study: parseJsonObject<CaseStudy>(row.case_study),
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
  };
}

function mapProjectMedia(m: {
  id: string;
  project_id: string;
  kind?: MediaKind | null;
  type: MediaType;
  provider?: MediaProvider | null;
  url: string;
  public_id: string | null;
  embed_id?: string | null;
  poster_url?: string | null;
  poster_public_id?: string | null;
  duration_seconds?: number | null;
  width: number | null;
  height: number | null;
  size_bytes?: number | string | null;
  mime_type?: string | null;
  position: number;
  alt_text: string;
  caption: string;
  transcript?: string | null;
  metadata?: unknown;
  created_at: Date | string;
}): ProjectMedia {
  const kind: MediaKind = (m.kind || m.type || "image") as MediaKind;
  return {
    id: m.id,
    project_id: m.project_id,
    kind,
    type: kind,
    provider: (m.provider || (m.url.includes("res.cloudinary.com") ? "cloudinary" : "other")) as MediaProvider,
    url: m.url,
    public_id: m.public_id,
    embed_id: m.embed_id ?? null,
    poster_url: m.poster_url ?? null,
    poster_public_id: m.poster_public_id ?? null,
    duration_seconds: m.duration_seconds ?? null,
    width: m.width,
    height: m.height,
    size_bytes: m.size_bytes !== null && m.size_bytes !== undefined ? Number(m.size_bytes) : null,
    mime_type: m.mime_type ?? null,
    position: m.position,
    alt_text: m.alt_text,
    caption: m.caption,
    transcript: m.transcript ?? "",
    metadata: parseJsonObject<ProjectMediaMetadata>(m.metadata),
    created_at: toIso(m.created_at),
  };
}

const PROJECT_SAFE_COLS = [
  "id",
  "profile_id",
  "slug",
  "title",
  "description",
  "role",
  "client",
  "year",
  "tags",
  "cover_url",
  "cover_public_id",
  "cover_alt",
  "outcome",
  "external_url",
  "status",
  "featured",
  "position",
  "visibility",
  "case_study",
  "created_at",
  "updated_at",
] as const;

// ---------------------------------------------------------------------------
// PROFILES & ONBOARDING
// ---------------------------------------------------------------------------
export async function ensureProfileForUser(
  db: Kysely<Database>,
  user: { id: string; name: string; email: string; image?: string | null }
): Promise<Profile> {
  const existing = await db
    .selectFrom("profiles")
    .selectAll()
    .where("user_id", "=", user.id)
    .executeTakeFirst();

  if (existing) {
    return mapProfile(existing);
  }

  const inserted = await db
    .insertInto("profiles")
    .values({
      user_id: user.id,
      display_name: user.name || user.email.split("@")[0] || "Freelancer",
      avatar_url: user.image ?? null,
      contact_email: user.email,
      theme: STUDIO_THEME.id,
      accent: STUDIO_THEME.defaultAccent,
      font: STUDIO_THEME.defaultFont,
      mode: STUDIO_THEME.defaultMode,
      show_views: false,
      contact_form_enabled: true,
      onboarding_completed: false,
    })
    .onConflict((oc) => oc.column("user_id").doNothing())
    .returningAll()
    .executeTakeFirst();

  if (inserted) {
    return mapProfile(inserted);
  }

  const fallback = await db
    .selectFrom("profiles")
    .selectAll()
    .where("user_id", "=", user.id)
    .executeTakeFirstOrThrow();

  return mapProfile(fallback);
}

export async function getProfileById(
  db: Kysely<Database>,
  profileId: string
): Promise<Profile | null> {
  const row = await db
    .selectFrom("profiles")
    .selectAll()
    .where("id", "=", profileId)
    .executeTakeFirst();
  return row ? mapProfile(row) : null;
}

export async function getUserEmailByProfileId(
  db: Kysely<Database>,
  profileId: string
): Promise<string | null> {
  const row = await db
    .selectFrom("profiles")
    .innerJoin("user", "user.id", "profiles.user_id")
    .select(["profiles.contact_email", "user.email"])
    .where("profiles.id", "=", profileId)
    .executeTakeFirst();
  if (!row) return null;
  return row.contact_email || row.email;
}

export async function isUsernameAvailable(
  db: Kysely<Database>,
  username: string,
  excludeProfileId?: string
): Promise<boolean> {
  let query = db
    .selectFrom("profiles")
    .select("id")
    .where("username", "=", username.toLowerCase());
  if (excludeProfileId) {
    query = query.where("id", "!=", excludeProfileId);
  }
  const existing = await query.executeTakeFirst();
  return !existing;
}

export async function ensureDefaultSections(
  db: Kysely<Database>,
  profileId: string
): Promise<Section[]> {
  const existing = await db
    .selectFrom("sections")
    .selectAll()
    .where("profile_id", "=", profileId)
    .orderBy("position", "asc")
    .execute();

  if (existing.length > 0) {
    return existing.map((s) => ({
      id: s.id,
      profile_id: s.profile_id,
      type: s.type,
      position: s.position,
      visible: s.visible,
      config: parseJsonObject<SectionConfig>(s.config),
      created_at: toIso(s.created_at),
    }));
  }

  for (let idx = 0; idx < DEFAULT_SECTIONS.length; idx++) {
    const sec = DEFAULT_SECTIONS[idx]!;
    await db
      .insertInto("sections")
      .values({
        profile_id: profileId,
        type: sec.type,
        position: idx,
        visible: sec.defaultVisible,
        config: JSON.stringify(sec.type === "work_grid" ? { layout: "grid" } : {}),
      })
      .onConflict((oc) => oc.columns(["profile_id", "type"]).doNothing())
      .execute();
  }

  const fresh = await db
    .selectFrom("sections")
    .selectAll()
    .where("profile_id", "=", profileId)
    .orderBy("position", "asc")
    .execute();

  return fresh.map((s) => ({
    id: s.id,
    profile_id: s.profile_id,
    type: s.type,
    position: s.position,
    visible: s.visible,
    config: parseJsonObject<SectionConfig>(s.config),
    created_at: toIso(s.created_at),
  }));
}

export async function completeOnboarding(
  db: Kysely<Database>,
  profileId: string,
  input: {
    username: string;
    display_name: string;
    profession: string;
    mode?: "light" | "dark";
  }
): Promise<{ profile?: Profile; error?: string }> {
  const cleanUsername = input.username.toLowerCase().trim();
  const available = await isUsernameAvailable(db, cleanUsername, profileId);
  if (!available) {
    return { error: "That username is already taken. Try another one." };
  }

  const profSpec =
    PROFESSIONS.find((p) => p.id === input.profession) ?? PROFESSIONS[5]!;

  const updated = await db
    .updateTable("profiles")
    .set({
      username: cleanUsername,
      display_name: input.display_name.trim(),
      profession: input.profession,
      headline: profSpec.defaultHeadline,
      theme: STUDIO_THEME.id,
      accent: STUDIO_THEME.defaultAccent,
      font: STUDIO_THEME.defaultFont,
      mode: input.mode ?? STUDIO_THEME.defaultMode,
      show_views: false,
      contact_form_enabled: true,
      onboarding_completed: true,
    })
    .where("id", "=", profileId)
    .returningAll()
    .executeTakeFirst();

  if (!updated) {
    return { error: "Profile not found." };
  }

  await ensureDefaultSections(db, profileId);
  await logActivity(db, profileId, "dashboard", "onboarding.completed", {
    username: cleanUsername,
    mode: input.mode ?? STUDIO_THEME.defaultMode,
  });

  return { profile: mapProfile(updated) };
}

export async function getDesignConfig(
  db: Kysely<Database>,
  profileId: string
): Promise<{ design?: DesignConfig; plan?: "free" | "pro"; error?: string }> {
  const [profile, heroSection] = await Promise.all([
    getProfileById(db, profileId),
    db
      .selectFrom("sections")
      .selectAll()
      .where("profile_id", "=", profileId)
      .where("type", "=", "hero")
      .executeTakeFirst(),
  ]);
  if (!profile) return { error: "Profile not found." };
  const mappedHero = heroSection
    ? {
        id: heroSection.id,
        profile_id: heroSection.profile_id,
        type: heroSection.type,
        position: heroSection.position,
        visible: heroSection.visible,
        config: parseJsonObject<SectionConfig>(heroSection.config),
        created_at: toIso(heroSection.created_at),
      }
    : null;
  return {
    design: resolveDesignConfig(profile, mappedHero),
    plan: profile.plan === "pro" ? "pro" : "free",
  };
}

export async function setDesignConfig(
  db: Kysely<Database>,
  profileId: string,
  rawPatch: unknown,
  source: ActivitySource = "dashboard"
): Promise<{ design?: DesignConfig; error?: string }> {
  const parsed = designConfigPatchSchema.safeParse(rawPatch);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid design controls",
    };
  }

  const currentRes = await getDesignConfig(db, profileId);
  if (currentRes.error || !currentRes.design) {
    return { error: currentRes.error ?? "Profile not found." };
  }

  const patch: DesignConfigPatch = parsed.data;
  const accessibleAccent = ensureAccessibleAccent(
    patch.accent ?? currentRes.design.accent
  );

  const canHideBadge = currentRes.plan === "pro";
  const nextDesign: DesignConfig = {
    ...currentRes.design,
    ...patch,
    accent: accessibleAccent.accent,
    sectionTitles:
      patch.sectionTitles !== undefined
        ? { ...(currentRes.design.sectionTitles ?? {}), ...patch.sectionTitles }
        : currentRes.design.sectionTitles,
    version: 1,
    showMadeWithFolio: canHideBadge
      ? (patch.showMadeWithFolio ?? currentRes.design.showMadeWithFolio ?? true)
      : true,
  };

  const legacyMode: "light" | "dark" =
    nextDesign.appearance === "dark" ? "dark" : "light";

  try {
    await db
      .updateTable("profiles")
      .set({
        theme: STUDIO_THEME.id,
        accent: nextDesign.accent,
        font: nextDesign.fontPairing,
        mode: legacyMode,
        show_views: nextDesign.showViews,
        design: JSON.stringify(nextDesign),
      })
      .where("id", "=", profileId)
      .execute();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("design")) {
      await db
        .updateTable("profiles")
        .set({
          theme: STUDIO_THEME.id,
          accent: nextDesign.accent,
          font: nextDesign.fontPairing,
          mode: legacyMode,
          show_views: nextDesign.showViews,
        })
        .where("id", "=", profileId)
        .execute();
    } else {
      throw err;
    }
  }

  await updateSectionConfig(
    db,
    profileId,
    "hero",
    {
      heroVariant: nextDesign.heroVariant,
      heroCoverUrl: nextDesign.coverUrl ?? null,
    },
    source
  );

  await logActivity(db, profileId, source, "design.updated", {
    appearance: nextDesign.appearance,
    accent: nextDesign.accent,
    fontPairing: nextDesign.fontPairing,
    heroVariant: nextDesign.heroVariant,
  });

  return { design: nextDesign };
}

export async function getPortfolioBundleByProfileId(
  db: Kysely<Database>,
  profileId: string,
  options: { publishedOnly?: boolean; existingProfile?: Profile } = {}
): Promise<PortfolioBundle | null> {
  const profile = options.existingProfile ?? (await getProfileById(db, profileId));
  if (!profile) return null;

  let projectsQuery = db
    .selectFrom("projects")
    .select(PROJECT_SAFE_COLS)
    .where("profile_id", "=", profileId)
    .orderBy("position", "asc")
    .orderBy("created_at", "desc");

  if (options.publishedOnly) {
    projectsQuery = projectsQuery
      .where("status", "=", "published")
      .where("visibility", "=", "public");
  }

  const [sectionsRows, projectsRows, skillsRows, expRows, servicesRows, testRows] =
    await Promise.all([
      db
        .selectFrom("sections")
        .selectAll()
        .where("profile_id", "=", profileId)
        .orderBy("position", "asc")
        .execute(),
      projectsQuery.execute(),
      db
        .selectFrom("skills")
        .selectAll()
        .where("profile_id", "=", profileId)
        .orderBy("position", "asc")
        .execute(),
      db
        .selectFrom("experiences")
        .selectAll()
        .where("profile_id", "=", profileId)
        .orderBy("position", "asc")
        .execute(),
      db
        .selectFrom("services")
        .selectAll()
        .where("profile_id", "=", profileId)
        .orderBy("position", "asc")
        .execute(),
      db
        .selectFrom("testimonials")
        .selectAll()
        .where("profile_id", "=", profileId)
        .orderBy("position", "asc")
        .execute(),
    ]);

  const projects = projectsRows.map(mapProject);
  if (projects.length > 0) {
    const projectIds = projects.map((p) => p.id);
    const allMedia = await db
      .selectFrom("project_media")
      .selectAll()
      .where("project_id", "in", projectIds)
      .orderBy("position", "asc")
      .execute();

    const mediaMap = new Map<string, ProjectMedia[]>();
    for (const m of allMedia) {
      const list = mediaMap.get(m.project_id) ?? [];
      list.push(mapProjectMedia(m));
      mediaMap.set(m.project_id, list);
    }
    for (const p of projects) {
      p.media = mediaMap.get(p.id) ?? [];
    }
  }

  let totalViews = 0;
  if (profile.show_views !== false) {
    const viewCountRow = await db
      .selectFrom("page_views")
      .select(sql<number>`count(*)::int`.as("cnt"))
      .where("profile_id", "=", profileId)
      .executeTakeFirst();
    totalViews = viewCountRow?.cnt ?? 0;
  }

  return {
    profile,
    sections: sectionsRows.map((s) => ({
      id: s.id,
      profile_id: s.profile_id,
      type: s.type,
      position: s.position,
      visible: s.visible,
      config: parseJsonObject<SectionConfig>(s.config),
      created_at: toIso(s.created_at),
    })),
    projects,
    skills: skillsRows.map((s) => ({ ...s, created_at: toIso(s.created_at) })),
    experiences: expRows.map((e) => ({ ...e, created_at: toIso(e.created_at) })),
    services: servicesRows.map((sv) => ({ ...sv, created_at: toIso(sv.created_at) })),
    testimonials: testRows.map((t) => ({ ...t, created_at: toIso(t.created_at) })),
    totalViews,
  };
}

/**
 * Lean parallel loader for /dashboard Overview (selects only summary counts & analytics,
 * avoiding full project_media, experience, service, testimonial, and message body reads).
 */
export async function getDashboardOverviewData(
  db: Kysely<Database>,
  profileId: string
): Promise<{
  totalProjects: number;
  publishedProjects: number;
  skillsCount: number;
  totalMessages: number;
  activeTokensCount: number;
  analytics: AnalyticsSummary;
}> {
  const [projectRows, skillRow, msgRow, tokenRow, analytics] = await Promise.all([
    db
      .selectFrom("projects")
      .select(["id", "status"])
      .where("profile_id", "=", profileId)
      .execute(),
    db
      .selectFrom("skills")
      .select(sql<number>`count(*)::int`.as("cnt"))
      .where("profile_id", "=", profileId)
      .executeTakeFirst(),
    db
      .selectFrom("messages")
      .select(sql<number>`count(*)::int`.as("cnt"))
      .where("profile_id", "=", profileId)
      .executeTakeFirst(),
    db
      .selectFrom("api_tokens")
      .select(sql<number>`count(*)::int`.as("cnt"))
      .where("profile_id", "=", profileId)
      .where("revoked", "=", false)
      .executeTakeFirst(),
    getAnalyticsSummary(db, profileId),
  ]);

  return {
    totalProjects: projectRows.length,
    publishedProjects: projectRows.filter((p) => p.status === "published").length,
    skillsCount: skillRow?.cnt ?? 0,
    totalMessages: msgRow?.cnt ?? 0,
    activeTokensCount: tokenRow?.cnt ?? 0,
    analytics,
  };
}

/**
 * Lean loader for /dashboard/projects (only projects + project_media; 2 queries instead of 8).
 */
export async function listProjectsWithMedia(
  db: Kysely<Database>,
  profileId: string
): Promise<Project[]> {
  const projectsRows = await db
    .selectFrom("projects")
    .select(PROJECT_SAFE_COLS)
    .where("profile_id", "=", profileId)
    .orderBy("position", "asc")
    .orderBy("created_at", "desc")
    .execute();

  const projects = projectsRows.map(mapProject);
  if (projects.length === 0) return projects;

  const projectIds = projects.map((p) => p.id);
  const allMedia = await db
    .selectFrom("project_media")
    .selectAll()
    .where("project_id", "in", projectIds)
    .orderBy("position", "asc")
    .execute();

  const mediaMap = new Map<string, ProjectMedia[]>();
  for (const m of allMedia) {
    const list = mediaMap.get(m.project_id) ?? [];
    list.push(mapProjectMedia(m));
    mediaMap.set(m.project_id, list);
  }
  for (const p of projects) {
    p.media = mediaMap.get(p.id) ?? [];
  }
  return projects;
}

/**
 * Lean parallel loader for /dashboard/profile (reuses auth.profile; skips projects/sections/media).
 */
export async function getProfileEditorBundle(
  db: Kysely<Database>,
  profile: Profile
): Promise<PortfolioBundle> {
  const [skillsRows, expRows, servicesRows, testRows] = await Promise.all([
    db
      .selectFrom("skills")
      .selectAll()
      .where("profile_id", "=", profile.id)
      .orderBy("position", "asc")
      .execute(),
    db
      .selectFrom("experiences")
      .selectAll()
      .where("profile_id", "=", profile.id)
      .orderBy("position", "asc")
      .execute(),
    db
      .selectFrom("services")
      .selectAll()
      .where("profile_id", "=", profile.id)
      .orderBy("position", "asc")
      .execute(),
    db
      .selectFrom("testimonials")
      .selectAll()
      .where("profile_id", "=", profile.id)
      .orderBy("position", "asc")
      .execute(),
  ]);

  return {
    profile,
    sections: [],
    projects: [],
    skills: skillsRows.map((s) => ({ ...s, created_at: toIso(s.created_at) })),
    experiences: expRows.map((e) => ({ ...e, created_at: toIso(e.created_at) })),
    services: servicesRows.map((sv) => ({ ...sv, created_at: toIso(sv.created_at) })),
    testimonials: testRows.map((t) => ({ ...t, created_at: toIso(t.created_at) })),
    totalViews: 0,
  };
}

/**
 * Parallel loader for /dashboard/design (reuses auth.profile and runs ensureDefaultSections
 * in parallel with projects/skills/experiences/services/testimonials instead of sequentially).
 */
export async function getDesignStudioBundle(
  db: Kysely<Database>,
  profile: Profile
): Promise<PortfolioBundle> {
  const [sections, projects, skillsRows, expRows, servicesRows, testRows] =
    await Promise.all([
      ensureDefaultSections(db, profile.id),
      listProjectsWithMedia(db, profile.id),
      db
        .selectFrom("skills")
        .selectAll()
        .where("profile_id", "=", profile.id)
        .orderBy("position", "asc")
        .execute(),
      db
        .selectFrom("experiences")
        .selectAll()
        .where("profile_id", "=", profile.id)
        .orderBy("position", "asc")
        .execute(),
      db
        .selectFrom("services")
        .selectAll()
        .where("profile_id", "=", profile.id)
        .orderBy("position", "asc")
        .execute(),
      db
        .selectFrom("testimonials")
        .selectAll()
        .where("profile_id", "=", profile.id)
        .orderBy("position", "asc")
        .execute(),
    ]);

  return {
    profile,
    sections,
    projects,
    skills: skillsRows.map((s) => ({ ...s, created_at: toIso(s.created_at) })),
    experiences: expRows.map((e) => ({ ...e, created_at: toIso(e.created_at) })),
    services: servicesRows.map((sv) => ({ ...sv, created_at: toIso(sv.created_at) })),
    testimonials: testRows.map((t) => ({ ...t, created_at: toIso(t.created_at) })),
    totalViews: 0,
  };
}

export async function getPortfolioBundleByUsername(
  db: Kysely<Database>,
  username: string
): Promise<PortfolioBundle | null> {
  const row = await db
    .selectFrom("profiles")
    .select("id")
    .where("username", "=", username.toLowerCase())
    .where("onboarding_completed", "=", true)
    .executeTakeFirst();

  if (!row) return null;
  return getPortfolioBundleByProfileId(db, row.id, { publishedOnly: true });
}

export async function getPublicProjectBySlug(
  db: Kysely<Database>,
  username: string,
  slug: string
): Promise<{
  profile: Profile;
  project: Project;
  prevProject: { slug: string; title: string; year: string } | null;
  nextProject: { slug: string; title: string; year: string } | null;
} | null> {
  const profileRow = await db
    .selectFrom("profiles")
    .selectAll()
    .where("username", "=", username.toLowerCase())
    .where("onboarding_completed", "=", true)
    .executeTakeFirst();

  if (!profileRow) return null;

  const projRow = await db
    .selectFrom("projects")
    .select(PROJECT_SAFE_COLS)
    .where("profile_id", "=", profileRow.id)
    .where("slug", "=", slug.toLowerCase())
    .where("status", "=", "published")
    .executeTakeFirst();

  if (!projRow) return null;

  const [mediaRows, siblingRows] = await Promise.all([
    db
      .selectFrom("project_media")
      .selectAll()
      .where("project_id", "=", projRow.id)
      .orderBy("position", "asc")
      .execute(),
    db
      .selectFrom("projects")
      .select(["id", "slug", "title", "year"])
      .where("profile_id", "=", profileRow.id)
      .where("status", "=", "published")
      .where("visibility", "=", "public")
      .orderBy("position", "asc")
      .orderBy("created_at", "desc")
      .execute(),
  ]);

  const idx = siblingRows.findIndex((p) => p.id === projRow.id);
  const prevRow = idx > 0 ? siblingRows[idx - 1] : null;
  const nextRow =
    idx >= 0 && idx < siblingRows.length - 1 ? siblingRows[idx + 1] : null;

  return {
    profile: mapProfile(profileRow),
    project: {
      ...mapProject(projRow),
      media: mediaRows.map(mapProjectMedia),
    },
    prevProject: prevRow
      ? { slug: prevRow.slug, title: prevRow.title, year: prevRow.year }
      : null,
    nextProject: nextRow
      ? { slug: nextRow.slug, title: nextRow.title, year: nextRow.year }
      : null,
  };
}

export async function verifyProjectUnlockPassword(
  db: Kysely<Database>,
  projectId: string,
  password: string
): Promise<{ ok: boolean; found: boolean }> {
  const row = await db
    .selectFrom("projects")
    .select(["id", "password_hash", "status"])
    .where("id", "=", projectId)
    .where("status", "=", "published")
    .executeTakeFirst();

  if (!row || !row.password_hash) {
    return { ok: false, found: false };
  }

  return {
    ok: verifyProjectPassword(password, row.password_hash),
    found: true,
  };
}

export async function updateProfile(
  db: Kysely<Database>,
  profileId: string,
  patch: Partial<
    Pick<
      Profile,
      | "display_name"
      | "headline"
      | "bio"
      | "avatar_url"
      | "avatar_public_id"
      | "cv_url"
      | "cv_public_id"
      | "cv_filename"
      | "location"
      | "profession"
      | "availability"
      | "contact_email"
      | "contact_form_enabled"
      | "extra_contacts"
      | "show_views"
      | "links"
      | "theme"
      | "accent"
      | "font"
      | "mode"
      | "public_mcp_enabled"
    >
  >,
  source: ActivitySource = "dashboard"
): Promise<{ profile?: Profile; error?: string }> {
  // If avatar or CV is replaced or removed, destroy previous Cloudinary asset
  if (
    patch.avatar_url !== undefined ||
    patch.avatar_public_id !== undefined ||
    patch.cv_url !== undefined ||
    patch.cv_public_id !== undefined
  ) {
    const prev = await db
      .selectFrom("profiles")
      .select(["avatar_public_id", "cv_public_id"])
      .where("id", "=", profileId)
      .executeTakeFirst();
    if (
      (patch.avatar_url !== undefined || patch.avatar_public_id !== undefined) &&
      prev?.avatar_public_id &&
      prev.avatar_public_id !== patch.avatar_public_id
    ) {
      await destroyCloudinaryAsset(prev.avatar_public_id, "image");
    }
    if (
      (patch.cv_url !== undefined || patch.cv_public_id !== undefined) &&
      prev?.cv_public_id &&
      prev.cv_public_id !== patch.cv_public_id
    ) {
      await destroyCloudinaryAsset(prev.cv_public_id, "raw");
    }
  }

  const updateValues: Record<string, unknown> = {};
  if (patch.display_name !== undefined) updateValues.display_name = patch.display_name;
  if (patch.headline !== undefined) updateValues.headline = patch.headline;
  if (patch.bio !== undefined) updateValues.bio = patch.bio;
  if (patch.avatar_url !== undefined) updateValues.avatar_url = patch.avatar_url;
  if (patch.avatar_public_id !== undefined)
    updateValues.avatar_public_id = patch.avatar_public_id;
  if (patch.cv_url !== undefined) updateValues.cv_url = patch.cv_url;
  if (patch.cv_public_id !== undefined) updateValues.cv_public_id = patch.cv_public_id;
  if (patch.cv_filename !== undefined) updateValues.cv_filename = patch.cv_filename;
  if (patch.location !== undefined) updateValues.location = patch.location;
  if (patch.profession !== undefined) updateValues.profession = patch.profession;
  if (patch.availability !== undefined) updateValues.availability = patch.availability;
  if (patch.contact_email !== undefined) updateValues.contact_email = patch.contact_email;
  if (patch.contact_form_enabled !== undefined)
    updateValues.contact_form_enabled = patch.contact_form_enabled;
  if (patch.extra_contacts !== undefined)
    updateValues.extra_contacts = JSON.stringify(patch.extra_contacts);
  if (patch.show_views !== undefined) updateValues.show_views = patch.show_views;
  if (patch.links !== undefined) updateValues.links = JSON.stringify(patch.links);
  if (patch.theme !== undefined) updateValues.theme = "studio";
  if (patch.accent !== undefined) updateValues.accent = patch.accent;
  if (patch.font !== undefined) updateValues.font = patch.font;
  if (patch.mode !== undefined) updateValues.mode = patch.mode;
  if (patch.public_mcp_enabled !== undefined)
    updateValues.public_mcp_enabled = patch.public_mcp_enabled;

  if (Object.keys(updateValues).length === 0) {
    const existing = await getProfileById(db, profileId);
    return existing ? { profile: existing } : { error: "Profile not found." };
  }

  const updated = await db
    .updateTable("profiles")
    .set(updateValues)
    .where("id", "=", profileId)
    .returningAll()
    .executeTakeFirst();

  if (!updated) {
    return { error: "Profile not found." };
  }

  await logActivity(db, profileId, source, "profile.updated", {
    fields: Object.keys(updateValues),
  });

  return { profile: mapProfile(updated) };
}

export async function updateUsername(
  db: Kysely<Database>,
  profileId: string,
  username: string
): Promise<{ profile?: Profile; error?: string }> {
  const clean = username.toLowerCase().trim();
  const available = await isUsernameAvailable(db, clean, profileId);
  if (!available) {
    return { error: "That username is already taken." };
  }

  const updated = await db
    .updateTable("profiles")
    .set({ username: clean })
    .where("id", "=", profileId)
    .returningAll()
    .executeTakeFirst();

  if (!updated) return { error: "Could not update username." };

  await logActivity(db, profileId, "dashboard", "username.updated", {
    username: clean,
  });

  return { profile: mapProfile(updated) };
}

export async function deleteAccountAndAssets(
  db: Kysely<Database>,
  profileId: string,
  userId: string
): Promise<{ deleted: boolean }> {
  // Gather every Cloudinary public_id owned by this profile before cascading DB delete
  const profileRow = await db
    .selectFrom("profiles")
    .select(["avatar_public_id", "cv_public_id"])
    .where("id", "=", profileId)
    .where("user_id", "=", userId)
    .executeTakeFirst();

  const projects = await db
    .selectFrom("projects")
    .select(["id", "cover_public_id"])
    .where("profile_id", "=", profileId)
    .execute();

  const projectIds = projects.map((p) => p.id);
  const media =
    projectIds.length > 0
      ? await db
          .selectFrom("project_media")
          .select(["public_id", "poster_public_id", "kind", "type"])
          .where("project_id", "in", projectIds)
          .execute()
      : [];

  const deletions: Array<Promise<void>> = [];
  if (profileRow?.avatar_public_id) {
    deletions.push(destroyCloudinaryAsset(profileRow.avatar_public_id, "image"));
  }
  if (profileRow?.cv_public_id) {
    deletions.push(destroyCloudinaryAsset(profileRow.cv_public_id, "raw"));
  }
  for (const p of projects) {
    if (p.cover_public_id) {
      deletions.push(destroyCloudinaryAsset(p.cover_public_id, "image"));
    }
  }
  for (const m of media) {
    if (m.public_id) {
      const k = (m.kind || m.type || "image") as MediaKind;
      deletions.push(
        destroyCloudinaryAsset(m.public_id, getCloudinaryResourceType(k))
      );
    }
    if (m.poster_public_id) {
      deletions.push(destroyCloudinaryAsset(m.poster_public_id, "image"));
    }
  }

  await Promise.allSettled(deletions);

  // Deleting the Better Auth user cascades to session, account, profile, projects, etc.
  await db.deleteFrom("user").where("id", "=", userId).execute();
  return { deleted: true };
}

// ---------------------------------------------------------------------------
// PROJECTS (Strictly scoped by profileId)
// ---------------------------------------------------------------------------
export interface CreateProjectInput {
  title: string;
  slug?: string;
  description?: string;
  role?: string;
  client?: string | null;
  year?: string;
  tags?: string[];
  cover_url?: string | null;
  cover_public_id?: string | null;
  cover_alt?: string;
  outcome?: string;
  external_url?: string | null;
  status?: ProjectStatus;
  featured?: boolean;
  visibility?: ProjectVisibility;
  password?: string;
  case_study?: CaseStudy;
}

export async function createProject(
  db: Kysely<Database>,
  profileId: string,
  input: CreateProjectInput,
  source: ActivitySource = "dashboard"
): Promise<{ project?: Project; error?: string }> {
  const countRow = await db
    .selectFrom("projects")
    .select(sql<number>`count(*)::int`.as("cnt"))
    .where("profile_id", "=", profileId)
    .executeTakeFirst();

  const baseSlug = input.slug ? slugify(input.slug) : slugify(input.title);
  let finalSlug = baseSlug;

  const existingSlug = await db
    .selectFrom("projects")
    .select("id")
    .where("profile_id", "=", profileId)
    .where("slug", "=", baseSlug)
    .executeTakeFirst();

  if (existingSlug) {
    finalSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const passwordHash =
    input.visibility === "password" && input.password
      ? hashProjectPassword(input.password)
      : null;

  if (input.featured) {
    await db
      .updateTable("projects")
      .set({ featured: false })
      .where("profile_id", "=", profileId)
      .execute();
  }

  const inserted = await db
    .insertInto("projects")
    .values({
      profile_id: profileId,
      slug: finalSlug,
      title: input.title,
      description: input.description ?? "",
      role: input.role ?? "",
      client: input.client ?? null,
      year: input.year ?? String(new Date().getFullYear()),
      tags: input.tags ?? [],
      cover_url: input.cover_url ?? null,
      cover_public_id: input.cover_public_id ?? null,
      cover_alt: input.cover_alt ?? input.title,
      outcome: input.outcome ?? "",
      external_url: input.external_url ?? null,
      status: input.status ?? "draft",
      featured: Boolean(input.featured),
      position: countRow?.cnt ?? 0,
      visibility: input.visibility ?? "public",
      password_hash: passwordHash,
      case_study: JSON.stringify(input.case_study ?? {}),
    })
    .returning(PROJECT_SAFE_COLS)
    .executeTakeFirst();

  if (!inserted) return { error: "Failed to create project." };

  await logActivity(db, profileId, source, "project.created", {
    projectId: inserted.id,
    title: input.title,
    slug: finalSlug,
  });

  return { project: { ...mapProject(inserted), media: [] } };
}

export async function duplicateProject(
  db: Kysely<Database>,
  profileId: string,
  projectId: string,
  source: ActivitySource = "dashboard"
): Promise<{ project?: Project; error?: string }> {
  const original = await db
    .selectFrom("projects")
    .select(PROJECT_SAFE_COLS)
    .where("id", "=", projectId)
    .where("profile_id", "=", profileId)
    .executeTakeFirst();

  if (!original) {
    return { error: "Project not found." };
  }

  const countRow = await db
    .selectFrom("projects")
    .select(sql<number>`count(*)::int`.as("cnt"))
    .where("profile_id", "=", profileId)
    .executeTakeFirst();

  const copyBaseSlug = slugify(`${original.slug}-copy`);
  let finalSlug = copyBaseSlug;
  const slugTaken = await db
    .selectFrom("projects")
    .select("id")
    .where("profile_id", "=", profileId)
    .where("slug", "=", copyBaseSlug)
    .executeTakeFirst();
  if (slugTaken) {
    finalSlug = `${copyBaseSlug}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const inserted = await db
    .insertInto("projects")
    .values({
      profile_id: profileId,
      slug: finalSlug,
      title: `${original.title} (Copy)`.slice(0, 120),
      description: original.description,
      role: original.role,
      client: original.client,
      year: original.year,
      tags: Array.isArray(original.tags) ? original.tags : [],
      cover_url: original.cover_url,
      cover_public_id: null, // Do not share public_id so deleting copy never destroys original Cloudinary asset
      cover_alt: original.cover_alt,
      outcome: original.outcome,
      external_url: original.external_url,
      status: "draft",
      featured: false,
      position: countRow?.cnt ?? 0,
      visibility: original.visibility === "password" ? "unlisted" : original.visibility,
      password_hash: null,
      case_study: JSON.stringify(parseJsonObject<CaseStudy>(original.case_study)),
    })
    .returning(PROJECT_SAFE_COLS)
    .executeTakeFirst();

  if (!inserted) {
    return { error: "Could not duplicate project." };
  }

  const originalMedia = await db
    .selectFrom("project_media")
    .selectAll()
    .where("project_id", "=", original.id)
    .orderBy("position", "asc")
    .execute();

  const clonedMedia: ProjectMedia[] = [];
  for (const m of originalMedia) {
    const k = (m.kind || m.type || "image") as MediaKind;
    const mediaRow = await db
      .insertInto("project_media")
      .values({
        project_id: inserted.id,
        kind: k,
        type: k,
        provider: (m.provider || "other") as MediaProvider,
        url: m.url,
        public_id: null, // Keep shared URL without double-destroying original asset on copy delete
        embed_id: m.embed_id ?? null,
        poster_url: m.poster_url ?? null,
        poster_public_id: null,
        duration_seconds: m.duration_seconds ?? null,
        width: m.width,
        height: m.height,
        size_bytes: m.size_bytes ?? null,
        mime_type: m.mime_type ?? null,
        position: m.position,
        alt_text: m.alt_text,
        caption: m.caption,
        transcript: m.transcript ?? "",
        metadata: JSON.stringify(parseJsonObject<ProjectMediaMetadata>(m.metadata)),
      })
      .returningAll()
      .executeTakeFirst();
    if (mediaRow) {
      clonedMedia.push(mapProjectMedia(mediaRow));
    }
  }

  await logActivity(db, profileId, source, "project.duplicated", {
    sourceProjectId: original.id,
    projectId: inserted.id,
    title: inserted.title,
  });

  return { project: { ...mapProject(inserted), media: clonedMedia } };
}

export async function updateProject(
  db: Kysely<Database>,
  profileId: string,
  projectId: string,
  input: Partial<CreateProjectInput>,
  source: ActivitySource = "dashboard"
): Promise<{ project?: Project; error?: string }> {
  const owned = await db
    .selectFrom("projects")
    .select(["id", "cover_public_id"])
    .where("id", "=", projectId)
    .where("profile_id", "=", profileId)
    .executeTakeFirst();

  if (!owned) {
    return { error: "Project not found." };
  }

  if (
    (input.cover_url !== undefined || input.cover_public_id !== undefined) &&
    owned.cover_public_id &&
    owned.cover_public_id !== input.cover_public_id
  ) {
    await destroyCloudinaryAsset(owned.cover_public_id, "image");
  }

  const patch: Record<string, unknown> = {};
  if (input.title !== undefined) patch.title = input.title;
  if (input.slug !== undefined) patch.slug = slugify(input.slug);
  if (input.description !== undefined) patch.description = input.description;
  if (input.role !== undefined) patch.role = input.role;
  if (input.client !== undefined) patch.client = input.client;
  if (input.year !== undefined) patch.year = input.year;
  if (input.tags !== undefined) patch.tags = input.tags;
  if (input.cover_url !== undefined) patch.cover_url = input.cover_url;
  if (input.cover_public_id !== undefined) patch.cover_public_id = input.cover_public_id;
  if (input.cover_alt !== undefined) patch.cover_alt = input.cover_alt;
  if (input.outcome !== undefined) patch.outcome = input.outcome;
  if (input.external_url !== undefined) patch.external_url = input.external_url;
  if (input.status !== undefined) patch.status = input.status;
  if (input.visibility !== undefined) patch.visibility = input.visibility;
  if (input.case_study !== undefined) patch.case_study = JSON.stringify(input.case_study);

  if (input.visibility === "password" && input.password) {
    patch.password_hash = hashProjectPassword(input.password);
  } else if (input.visibility && input.visibility !== "password") {
    patch.password_hash = null;
  }

  if (input.featured !== undefined) {
    if (input.featured) {
      await db
        .updateTable("projects")
        .set({ featured: false })
        .where("profile_id", "=", profileId)
        .where("id", "!=", projectId)
        .execute();
    }
    patch.featured = input.featured;
  }

  const updated = await db
    .updateTable("projects")
    .set(patch)
    .where("id", "=", projectId)
    .where("profile_id", "=", profileId)
    .returning(PROJECT_SAFE_COLS)
    .executeTakeFirst();

  if (!updated) return { error: "Failed to update project." };

  await logActivity(db, profileId, source, "project.updated", {
    projectId,
    fields: Object.keys(patch),
  });

  return { project: mapProject(updated) };
}

export async function deleteProject(
  db: Kysely<Database>,
  profileId: string,
  projectId: string,
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean; error?: string }> {
  const existing = await db
    .selectFrom("projects")
    .select(["id", "title", "cover_public_id"])
    .where("id", "=", projectId)
    .where("profile_id", "=", profileId)
    .executeTakeFirst();

  if (!existing) {
    return { success: false, error: "Project not found." };
  }

  const mediaRows = await db
    .selectFrom("project_media")
    .select(["public_id", "poster_public_id", "kind", "type"])
    .where("project_id", "=", projectId)
    .execute();

  // Delete from DB scoped by profile_id
  const deleted = await db
    .deleteFrom("projects")
    .where("id", "=", projectId)
    .where("profile_id", "=", profileId)
    .returning("id")
    .executeTakeFirst();

  if (!deleted) {
    return { success: false, error: "Project not found." };
  }

  // Clean up Cloudinary assets
  const cleanups: Array<Promise<void>> = [];
  if (existing.cover_public_id) {
    cleanups.push(destroyCloudinaryAsset(existing.cover_public_id, "image"));
  }
  for (const m of mediaRows) {
    if (m.public_id) {
      const k = (m.kind || m.type || "image") as MediaKind;
      cleanups.push(
        destroyCloudinaryAsset(m.public_id, getCloudinaryResourceType(k))
      );
    }
    if (m.poster_public_id) {
      cleanups.push(destroyCloudinaryAsset(m.poster_public_id, "image"));
    }
  }
  await Promise.allSettled(cleanups);

  await logActivity(db, profileId, source, "project.deleted", {
    projectId,
    title: existing.title,
  });

  return { success: true };
}

export async function reorderProjects(
  db: Kysely<Database>,
  profileId: string,
  orderedIds: string[],
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean }> {
  await Promise.all(
    orderedIds.map((id, index) =>
      db
        .updateTable("projects")
        .set({ position: index })
        .where("id", "=", id)
        .where("profile_id", "=", profileId)
        .execute()
    )
  );

  await logActivity(db, profileId, source, "projects.reordered", {
    count: orderedIds.length,
  });
  return { success: true };
}

export interface AddProjectMediaInput {
  kind?: MediaKind;
  type?: MediaType;
  provider?: MediaProvider;
  url: string;
  public_id?: string | null;
  embed_id?: string | null;
  poster_url?: string | null;
  poster_public_id?: string | null;
  duration_seconds?: number | null;
  width?: number | null;
  height?: number | null;
  size_bytes?: number | null;
  mime_type?: string | null;
  alt_text?: string;
  caption?: string;
  transcript?: string;
  metadata?: ProjectMediaMetadata;
}

export async function addProjectMedia(
  db: Kysely<Database>,
  profileId: string,
  projectId: string,
  input: AddProjectMediaInput,
  source: ActivitySource = "dashboard"
): Promise<{ media?: ProjectMedia; error?: string }> {
  const ownerCheck = await db
    .selectFrom("projects")
    .select("id")
    .where("id", "=", projectId)
    .where("profile_id", "=", profileId)
    .executeTakeFirst();

  if (!ownerCheck) {
    return { error: "Project not found." };
  }

  let kind: MediaKind = (input.kind ?? input.type ?? "image") as MediaKind;
  let provider: MediaProvider =
    input.provider ??
    (input.url.includes("res.cloudinary.com") ? "cloudinary" : "other");
  let embedId: string | null = input.embed_id ?? null;
  let posterUrl: string | null = input.poster_url?.trim() || null;

  // Enforce strict embed provider allowlist (never trust raw iframe/HTML)
  if (kind === "embed" || (kind === "video" && !input.public_id && !input.url.includes("res.cloudinary.com"))) {
    const parsedEmbed = parseEmbedUrl(input.url);
    if (parsedEmbed) {
      kind = "embed";
      provider = parsedEmbed.provider;
      embedId = parsedEmbed.embedId;
      if (!posterUrl && parsedEmbed.posterUrl) {
        posterUrl = parsedEmbed.posterUrl;
      }
    } else if (kind === "embed") {
      return {
        error:
          "Unsupported embed URL. Supported providers: YouTube, Vimeo, Loom, Spotify, SoundCloud, Figma, CodePen, Behance, and Google Slides.",
      };
    }
  }

  const countRow = await db
    .selectFrom("project_media")
    .select(sql<number>`count(*)::int`.as("cnt"))
    .where("project_id", "=", projectId)
    .executeTakeFirst();

  const cleanAlt = sanitizeMediaText(input.alt_text, 300);
  const cleanCaption = sanitizeMediaText(input.caption, 500);
  const cleanTranscript = sanitizeMediaText(input.transcript, 8000);

  const inserted = await db
    .insertInto("project_media")
    .values({
      project_id: projectId,
      kind,
      type: kind,
      provider,
      url: input.url,
      public_id: input.public_id ?? null,
      embed_id: embedId,
      poster_url: posterUrl,
      poster_public_id: input.poster_public_id ?? null,
      duration_seconds: input.duration_seconds ?? null,
      width: input.width ?? null,
      height: input.height ?? null,
      size_bytes: input.size_bytes ?? null,
      mime_type: input.mime_type ?? null,
      alt_text: cleanAlt,
      caption: cleanCaption,
      transcript: cleanTranscript,
      metadata: JSON.stringify(input.metadata ?? {}),
      position: countRow?.cnt ?? 0,
    })
    .returningAll()
    .executeTakeFirst();

  if (!inserted) return { error: "Could not add media item." };

  await logActivity(db, profileId, source, "project.media_added", {
    projectId,
    kind,
    provider,
  });

  return {
    media: mapProjectMedia(inserted),
  };
}

export async function updateProjectMedia(
  db: Kysely<Database>,
  profileId: string,
  mediaId: string,
  patch: {
    alt_text?: string;
    caption?: string;
    transcript?: string;
    poster_url?: string | null;
    poster_public_id?: string | null;
    metadata?: ProjectMediaMetadata;
  },
  source: ActivitySource = "dashboard"
): Promise<{ media?: ProjectMedia; error?: string }> {
  const existing = await db
    .selectFrom("project_media")
    .innerJoin("projects", "projects.id", "project_media.project_id")
    .select([
      "project_media.id",
      "project_media.poster_public_id",
      "projects.profile_id",
    ])
    .where("project_media.id", "=", mediaId)
    .where("projects.profile_id", "=", profileId)
    .executeTakeFirst();

  if (!existing) {
    return { error: "Media item not found." };
  }

  if (
    (patch.poster_url !== undefined || patch.poster_public_id !== undefined) &&
    existing.poster_public_id &&
    existing.poster_public_id !== patch.poster_public_id
  ) {
    await destroyCloudinaryAsset(existing.poster_public_id, "image");
  }

  const updateValues: Record<string, unknown> = {};
  if (patch.alt_text !== undefined) {
    updateValues.alt_text = sanitizeMediaText(patch.alt_text, 300);
  }
  if (patch.caption !== undefined) {
    updateValues.caption = sanitizeMediaText(patch.caption, 500);
  }
  if (patch.transcript !== undefined) {
    updateValues.transcript = sanitizeMediaText(patch.transcript, 8000);
  }
  if (patch.poster_url !== undefined) {
    updateValues.poster_url = patch.poster_url?.trim() || null;
  }
  if (patch.poster_public_id !== undefined) {
    updateValues.poster_public_id = patch.poster_public_id ?? null;
  }
  if (patch.metadata !== undefined) {
    updateValues.metadata = JSON.stringify(patch.metadata);
  }

  if (Object.keys(updateValues).length === 0) {
    const current = await db
      .selectFrom("project_media")
      .selectAll()
      .where("id", "=", mediaId)
      .executeTakeFirst();
    return current ? { media: mapProjectMedia(current) } : { error: "Media item not found." };
  }

  const updated = await db
    .updateTable("project_media")
    .set(updateValues)
    .where("id", "=", mediaId)
    .returningAll()
    .executeTakeFirst();

  if (!updated) return { error: "Could not update media item." };

  await logActivity(db, profileId, source, "project.media_updated", {
    mediaId,
    fields: Object.keys(updateValues),
  });

  return { media: mapProjectMedia(updated) };
}

export async function reorderProjectMedia(
  db: Kysely<Database>,
  profileId: string,
  projectId: string,
  orderedIds: string[],
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean; error?: string }> {
  const ownerCheck = await db
    .selectFrom("projects")
    .select("id")
    .where("id", "=", projectId)
    .where("profile_id", "=", profileId)
    .executeTakeFirst();

  if (!ownerCheck) {
    return { success: false, error: "Project not found." };
  }

  await Promise.all(
    orderedIds.map((id, index) =>
      db
        .updateTable("project_media")
        .set({ position: index })
        .where("id", "=", id)
        .where("project_id", "=", projectId)
        .execute()
    )
  );

  await logActivity(db, profileId, source, "project.media_reordered", {
    projectId,
    count: orderedIds.length,
  });

  return { success: true };
}

export async function removeProjectMedia(
  db: Kysely<Database>,
  profileId: string,
  mediaId: string,
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean; error?: string }> {
  const media = await db
    .selectFrom("project_media")
    .innerJoin("projects", "projects.id", "project_media.project_id")
    .select([
      "project_media.id",
      "project_media.public_id",
      "project_media.poster_public_id",
      "project_media.kind",
      "project_media.type",
      "projects.profile_id",
    ])
    .where("project_media.id", "=", mediaId)
    .where("projects.profile_id", "=", profileId)
    .executeTakeFirst();

  if (!media) {
    return { success: false, error: "Media item not found." };
  }

  await db.deleteFrom("project_media").where("id", "=", mediaId).execute();

  const cleanups: Array<Promise<void>> = [];
  if (media.public_id) {
    const k = (media.kind || media.type || "image") as MediaKind;
    cleanups.push(
      destroyCloudinaryAsset(media.public_id, getCloudinaryResourceType(k))
    );
  }
  if (media.poster_public_id) {
    cleanups.push(destroyCloudinaryAsset(media.poster_public_id, "image"));
  }
  await Promise.allSettled(cleanups);

  await logActivity(db, profileId, source, "project.media_removed", { mediaId });
  return { success: true };
}

// ---------------------------------------------------------------------------
// SKILLS, EXPERIENCES, SERVICES, TESTIMONIALS (Scoped + Reorderable)
// ---------------------------------------------------------------------------
export async function addSkill(
  db: Kysely<Database>,
  profileId: string,
  input: { name: string; level?: SkillLevel; category?: string },
  source: ActivitySource = "dashboard"
): Promise<{ skill?: Skill; error?: string }> {
  const countRow = await db
    .selectFrom("skills")
    .select(sql<number>`count(*)::int`.as("cnt"))
    .where("profile_id", "=", profileId)
    .executeTakeFirst();

  const inserted = await db
    .insertInto("skills")
    .values({
      profile_id: profileId,
      name: input.name.trim(),
      level: input.level ?? "proficient",
      category: input.category?.trim() || "General",
      position: countRow?.cnt ?? 0,
    })
    .returningAll()
    .executeTakeFirst();

  if (!inserted) return { error: "Could not add skill." };
  await logActivity(db, profileId, source, "skill.added", { name: input.name });
  return { skill: { ...inserted, created_at: toIso(inserted.created_at) } };
}

export async function removeSkill(
  db: Kysely<Database>,
  profileId: string,
  skillId: string,
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean; error?: string }> {
  const deleted = await db
    .deleteFrom("skills")
    .where("id", "=", skillId)
    .where("profile_id", "=", profileId)
    .returning("id")
    .executeTakeFirst();

  if (!deleted) return { success: false, error: "Skill not found." };
  await logActivity(db, profileId, source, "skill.removed", { skillId });
  return { success: true };
}

export async function addExperience(
  db: Kysely<Database>,
  profileId: string,
  input: {
    role: string;
    company: string;
    location?: string;
    start_date: string;
    end_date?: string | null;
    current?: boolean;
    description?: string;
  },
  source: ActivitySource = "dashboard"
): Promise<{ experience?: Experience; error?: string }> {
  const countRow = await db
    .selectFrom("experiences")
    .select(sql<number>`count(*)::int`.as("cnt"))
    .where("profile_id", "=", profileId)
    .executeTakeFirst();

  const inserted = await db
    .insertInto("experiences")
    .values({
      profile_id: profileId,
      role: input.role.trim(),
      company: input.company.trim(),
      location: input.location?.trim() ?? "",
      start_date: input.start_date.trim(),
      end_date: input.current ? null : input.end_date?.trim() || null,
      current: Boolean(input.current),
      description: input.description?.trim() ?? "",
      position: countRow?.cnt ?? 0,
    })
    .returningAll()
    .executeTakeFirst();

  if (!inserted) return { error: "Could not add experience." };
  await logActivity(db, profileId, source, "experience.added", {
    role: input.role,
    company: input.company,
  });
  return { experience: { ...inserted, created_at: toIso(inserted.created_at) } };
}

export async function updateExperience(
  db: Kysely<Database>,
  profileId: string,
  experienceId: string,
  input: Partial<{
    role: string;
    company: string;
    location: string;
    start_date: string;
    end_date: string | null;
    current: boolean;
    description: string;
  }>,
  source: ActivitySource = "dashboard"
): Promise<{ experience?: Experience; error?: string }> {
  const updated = await db
    .updateTable("experiences")
    .set(input)
    .where("id", "=", experienceId)
    .where("profile_id", "=", profileId)
    .returningAll()
    .executeTakeFirst();

  if (!updated) return { error: "Experience entry not found." };
  await logActivity(db, profileId, source, "experience.updated", { experienceId });
  return { experience: { ...updated, created_at: toIso(updated.created_at) } };
}

export async function removeExperience(
  db: Kysely<Database>,
  profileId: string,
  experienceId: string,
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean; error?: string }> {
  const deleted = await db
    .deleteFrom("experiences")
    .where("id", "=", experienceId)
    .where("profile_id", "=", profileId)
    .returning("id")
    .executeTakeFirst();

  if (!deleted) return { success: false, error: "Experience not found." };
  await logActivity(db, profileId, source, "experience.removed", { experienceId });
  return { success: true };
}

export async function addService(
  db: Kysely<Database>,
  profileId: string,
  input: {
    title: string;
    description?: string;
    starting_price?: string;
    delivery_time?: string;
  },
  source: ActivitySource = "dashboard"
): Promise<{ service?: Service; error?: string }> {
  const countRow = await db
    .selectFrom("services")
    .select(sql<number>`count(*)::int`.as("cnt"))
    .where("profile_id", "=", profileId)
    .executeTakeFirst();

  const inserted = await db
    .insertInto("services")
    .values({
      profile_id: profileId,
      title: input.title.trim(),
      description: input.description?.trim() ?? "",
      starting_price: input.starting_price?.trim() ?? "",
      delivery_time: input.delivery_time?.trim() ?? "",
      position: countRow?.cnt ?? 0,
    })
    .returningAll()
    .executeTakeFirst();

  if (!inserted) return { error: "Could not add service." };
  await logActivity(db, profileId, source, "service.added", { title: input.title });
  return { service: { ...inserted, created_at: toIso(inserted.created_at) } };
}

export async function removeService(
  db: Kysely<Database>,
  profileId: string,
  serviceId: string,
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean; error?: string }> {
  const deleted = await db
    .deleteFrom("services")
    .where("id", "=", serviceId)
    .where("profile_id", "=", profileId)
    .returning("id")
    .executeTakeFirst();

  if (!deleted) return { success: false, error: "Service not found." };
  await logActivity(db, profileId, source, "service.removed", { serviceId });
  return { success: true };
}

export async function addTestimonial(
  db: Kysely<Database>,
  profileId: string,
  input: {
    author_name: string;
    author_role?: string;
    company?: string;
    quote: string;
    avatar_url?: string | null;
  },
  source: ActivitySource = "dashboard"
): Promise<{ testimonial?: Testimonial; error?: string }> {
  const countRow = await db
    .selectFrom("testimonials")
    .select(sql<number>`count(*)::int`.as("cnt"))
    .where("profile_id", "=", profileId)
    .executeTakeFirst();

  const inserted = await db
    .insertInto("testimonials")
    .values({
      profile_id: profileId,
      author_name: input.author_name.trim(),
      author_role: input.author_role?.trim() ?? "",
      company: input.company?.trim() ?? "",
      quote: input.quote.trim(),
      avatar_url: input.avatar_url ?? null,
      position: countRow?.cnt ?? 0,
    })
    .returningAll()
    .executeTakeFirst();

  if (!inserted) return { error: "Could not add testimonial." };
  await logActivity(db, profileId, source, "testimonial.added", {
    author: input.author_name,
  });
  return {
    testimonial: { ...inserted, created_at: toIso(inserted.created_at) },
  };
}

export async function removeTestimonial(
  db: Kysely<Database>,
  profileId: string,
  testimonialId: string,
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean; error?: string }> {
  const deleted = await db
    .deleteFrom("testimonials")
    .where("id", "=", testimonialId)
    .where("profile_id", "=", profileId)
    .returning("id")
    .executeTakeFirst();

  if (!deleted) return { success: false, error: "Testimonial not found." };
  await logActivity(db, profileId, source, "testimonial.removed", { testimonialId });
  return { success: true };
}

export async function reorderProfileItems(
  db: Kysely<Database>,
  profileId: string,
  kind: "skill" | "experience" | "service" | "testimonial",
  orderedIds: string[],
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean }> {
  const table =
    kind === "skill"
      ? "skills"
      : kind === "experience"
        ? "experiences"
        : kind === "service"
          ? "services"
          : "testimonials";

  await Promise.all(
    orderedIds.map((id, idx) =>
      db
        .updateTable(table)
        .set({ position: idx })
        .where("id", "=", id)
        .where("profile_id", "=", profileId)
        .execute()
    )
  );

  await logActivity(db, profileId, source, `${kind}.reordered`, {
    count: orderedIds.length,
  });
  return { success: true };
}

// ---------------------------------------------------------------------------
// SECTIONS
// ---------------------------------------------------------------------------
export async function setSectionVisibility(
  db: Kysely<Database>,
  profileId: string,
  sectionType: SectionType,
  visible: boolean,
  source: ActivitySource = "dashboard"
): Promise<{ section?: Section; error?: string }> {
  await ensureDefaultSections(db, profileId);

  const updated = await db
    .updateTable("sections")
    .set({ visible })
    .where("profile_id", "=", profileId)
    .where("type", "=", sectionType)
    .returningAll()
    .executeTakeFirst();

  if (!updated) return { error: "Could not update section visibility." };

  await logActivity(db, profileId, source, "section.visibility_updated", {
    type: sectionType,
    visible,
  });
  return {
    section: {
      ...updated,
      config: parseJsonObject<SectionConfig>(updated.config),
      created_at: toIso(updated.created_at),
    },
  };
}

export async function updateSectionConfig(
  db: Kysely<Database>,
  profileId: string,
  sectionType: SectionType,
  config: SectionConfig,
  source: ActivitySource = "dashboard"
): Promise<{ section?: Section; error?: string }> {
  await ensureDefaultSections(db, profileId);

  const updated = await db
    .updateTable("sections")
    .set({ config: JSON.stringify(config) })
    .where("profile_id", "=", profileId)
    .where("type", "=", sectionType)
    .returningAll()
    .executeTakeFirst();

  if (!updated) return { error: "Could not update section config." };

  await logActivity(db, profileId, source, "section.config_updated", {
    type: sectionType,
    config,
  });
  return {
    section: {
      ...updated,
      config: parseJsonObject<SectionConfig>(updated.config),
      created_at: toIso(updated.created_at),
    },
  };
}

export async function reorderSections(
  db: Kysely<Database>,
  profileId: string,
  orderedTypes: SectionType[],
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean }> {
  await ensureDefaultSections(db, profileId);

  await Promise.all(
    orderedTypes.map((type, idx) =>
      db
        .updateTable("sections")
        .set({ position: idx })
        .where("profile_id", "=", profileId)
        .where("type", "=", type)
        .execute()
    )
  );

  await logActivity(db, profileId, source, "sections.reordered", {
    order: orderedTypes,
  });
  return { success: true };
}

// ---------------------------------------------------------------------------
// MESSAGES, ANALYTICS, TOKENS, ACTIVITY (Strictly scoped by profileId)
// ---------------------------------------------------------------------------
export async function createContactMessage(
  db: Kysely<Database>,
  input: {
    username: string;
    sender_name: string;
    sender_email: string;
    body: string;
  }
): Promise<{
  ok: boolean;
  error?: string;
  ownerEmail?: string | null;
  freelancerName?: string;
}> {
  const row = await db
    .selectFrom("profiles")
    .innerJoin("user", "user.id", "profiles.user_id")
    .select([
      "profiles.id",
      "profiles.display_name",
      "profiles.contact_email",
      "profiles.contact_form_enabled",
      "user.email as account_email",
    ])
    .where("profiles.username", "=", input.username.toLowerCase())
    .where("profiles.onboarding_completed", "=", true)
    .executeTakeFirst();

  if (!row) {
    return { ok: false, error: "Portfolio not found." };
  }

  if (row.contact_form_enabled === false) {
    return { ok: false, error: "This freelancer has disabled the contact form." };
  }

  await db
    .insertInto("messages")
    .values({
      profile_id: row.id,
      sender_name: input.sender_name,
      sender_email: input.sender_email,
      body: input.body,
    })
    .execute();

  return {
    ok: true,
    ownerEmail: row.contact_email || row.account_email,
    freelancerName: row.display_name || "there",
  };
}

export async function listMessages(
  db: Kysely<Database>,
  profileId: string
): Promise<Message[]> {
  const rows = await db
    .selectFrom("messages")
    .selectAll()
    .where("profile_id", "=", profileId)
    .orderBy("created_at", "desc")
    .execute();
  return rows.map((m) => ({ ...m, created_at: toIso(m.created_at) }));
}

export async function countUnreadMessages(
  db: Kysely<Database>,
  profileId: string
): Promise<number> {
  const row = await db
    .selectFrom("messages")
    .select(sql<number>`count(*)::int`.as("cnt"))
    .where("profile_id", "=", profileId)
    .where("read", "=", false)
    .executeTakeFirst();
  return row?.cnt ?? 0;
}

export async function markMessageRead(
  db: Kysely<Database>,
  profileId: string,
  messageId: string,
  read: boolean
): Promise<{ success: boolean }> {
  const updated = await db
    .updateTable("messages")
    .set({ read })
    .where("id", "=", messageId)
    .where("profile_id", "=", profileId)
    .returning("id")
    .executeTakeFirst();
  return { success: Boolean(updated) };
}

export async function deleteMessage(
  db: Kysely<Database>,
  profileId: string,
  messageId: string
): Promise<{ success: boolean }> {
  const deleted = await db
    .deleteFrom("messages")
    .where("id", "=", messageId)
    .where("profile_id", "=", profileId)
    .returning("id")
    .executeTakeFirst();
  return { success: Boolean(deleted) };
}

export async function recordPageView(
  db: Kysely<Database>,
  input: {
    username: string;
    project_id?: string | null;
    visitor_hash: string;
    referrer: string;
    country: string;
    viewer_user_id?: string | null;
  }
): Promise<{ ok: boolean; skipped?: "owner" | "deduped" }> {
  const profile = await db
    .selectFrom("profiles")
    .select(["id", "user_id"])
    .where("username", "=", input.username.toLowerCase())
    .where("onboarding_completed", "=", true)
    .executeTakeFirst();

  if (!profile) return { ok: false };

  // Never count the portfolio owner's own visits as buyer views
  if (input.viewer_user_id && profile.user_id === input.viewer_user_id) {
    return { ok: true, skipped: "owner" };
  }

  let validProjectId: string | null = null;
  if (input.project_id) {
    const proj = await db
      .selectFrom("projects")
      .select("id")
      .where("id", "=", input.project_id)
      .where("profile_id", "=", profile.id)
      .executeTakeFirst();
    validProjectId = proj?.id ?? null;
  }

  // DB-backed 30-minute deduplication per visitor + page across refreshes & serverless instances
  const thirtyMinAgo = new Date(Date.now() - 30 * 60_000);
  let dupQuery = db
    .selectFrom("page_views")
    .select("id")
    .where("profile_id", "=", profile.id)
    .where("visitor_hash", "=", input.visitor_hash)
    .where("created_at", ">=", thirtyMinAgo);

  dupQuery = validProjectId
    ? dupQuery.where("project_id", "=", validProjectId)
    : dupQuery.where("project_id", "is", null);

  const recentDup = await dupQuery.limit(1).executeTakeFirst();
  if (recentDup) {
    return { ok: true, skipped: "deduped" };
  }

  await db
    .insertInto("page_views")
    .values({
      profile_id: profile.id,
      project_id: validProjectId,
      visitor_hash: input.visitor_hash,
      referrer: input.referrer,
      country: input.country,
    })
    .execute();

  return { ok: true };
}

export async function getAnalyticsSummary(
  db: Kysely<Database>,
  profileId: string
): Promise<AnalyticsSummary> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400_000);
  const sevenDaysAgo = Date.now() - 7 * 86400_000;

  const [rows, projectRows] = await Promise.all([
    db
      .selectFrom("page_views")
      .select(["project_id", "visitor_hash", "referrer", "country", "created_at"])
      .where("profile_id", "=", profileId)
      .where("created_at", ">=", thirtyDaysAgo)
      .orderBy("created_at", "desc")
      .execute(),
    db
      .selectFrom("projects")
      .select(["id", "title", "slug"])
      .where("profile_id", "=", profileId)
      .execute(),
  ]);

  const projectMap = new Map<string, { title: string; slug: string }>();
  for (const p of projectRows) {
    projectMap.set(p.id, { title: p.title, slug: p.slug });
  }

  const uniqueSet = new Set<string>();
  let viewsLast7Days = 0;

  const dayCounts = new Map<string, number>();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
    dayCounts.set(d, 0);
  }

  const projectCounts = new Map<string, number>();
  const referrerCounts = new Map<string, number>();
  const countryCounts = new Map<string, number>();

  for (const row of rows) {
    if (row.visitor_hash) uniqueSet.add(row.visitor_hash);
    const iso = toIso(row.created_at);
    if (new Date(iso).getTime() >= sevenDaysAgo) viewsLast7Days += 1;

    const dayKey = iso.slice(0, 10);
    if (dayCounts.has(dayKey)) {
      dayCounts.set(dayKey, (dayCounts.get(dayKey) ?? 0) + 1);
    }

    if (row.project_id) {
      projectCounts.set(
        row.project_id,
        (projectCounts.get(row.project_id) ?? 0) + 1
      );
    }

    const ref = extractHostname(row.referrer || "direct");
    referrerCounts.set(ref, (referrerCounts.get(ref) ?? 0) + 1);

    const country = row.country || "Unknown";
    countryCounts.set(country, (countryCounts.get(country) ?? 0) + 1);
  }

  return {
    totalViews: rows.length,
    uniqueVisitors: uniqueSet.size,
    viewsLast7Days,
    viewsLast30Days: rows.length,
    dailySeries: Array.from(dayCounts.entries()).map(([date, views]) => ({
      date,
      views,
    })),
    topProjects: Array.from(projectCounts.entries())
      .map(([projectId, views]) => {
        const info = projectMap.get(projectId);
        return {
          projectId,
          title: info?.title ?? "Untitled project",
          slug: info?.slug ?? "",
          views,
        };
      })
      .sort((a, b) => b.views - a.views)
      .slice(0, 6),
    topReferrers: Array.from(referrerCounts.entries())
      .map(([referrer, views]) => ({ referrer, views }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 6),
    topCountries: Array.from(countryCounts.entries())
      .map(([country, views]) => ({ country, views }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 6),
  };
}

export async function listApiTokens(
  db: Kysely<Database>,
  profileId: string
): Promise<ApiToken[]> {
  const rows = await db
    .selectFrom("api_tokens")
    .select([
      "id",
      "profile_id",
      "name",
      "token_prefix",
      "last_used_at",
      "revoked",
      "created_at",
    ])
    .where("profile_id", "=", profileId)
    .orderBy("created_at", "desc")
    .execute();

  return rows.map((t) => ({
    ...t,
    last_used_at: toIsoOrNull(t.last_used_at),
    created_at: toIso(t.created_at),
  }));
}

export async function createApiToken(
  db: Kysely<Database>,
  profileId: string,
  name: string
): Promise<{ token?: ApiToken; rawToken?: string; error?: string }> {
  const { rawToken, prefix, hash } = generateApiToken();

  const inserted = await db
    .insertInto("api_tokens")
    .values({
      profile_id: profileId,
      name: name.trim(),
      token_prefix: prefix,
      token_hash: hash,
      last_used_at: null,
    })
    .returning([
      "id",
      "profile_id",
      "name",
      "token_prefix",
      "last_used_at",
      "revoked",
      "created_at",
    ])
    .executeTakeFirst();

  if (!inserted) return { error: "Could not create API token." };

  await logActivity(db, profileId, "dashboard", "mcp.token_created", {
    name: name.trim(),
    prefix,
  });

  return {
    token: {
      ...inserted,
      last_used_at: toIsoOrNull(inserted.last_used_at),
      created_at: toIso(inserted.created_at),
    },
    rawToken,
  };
}

export async function revokeApiToken(
  db: Kysely<Database>,
  profileId: string,
  tokenId: string
): Promise<{ success: boolean }> {
  const updated = await db
    .updateTable("api_tokens")
    .set({ revoked: true })
    .where("id", "=", tokenId)
    .where("profile_id", "=", profileId)
    .returning("id")
    .executeTakeFirst();

  if (!updated) return { success: false };

  await logActivity(db, profileId, "dashboard", "mcp.token_revoked", { tokenId });
  return { success: true };
}

export async function resolveApiToken(
  db: Kysely<Database>,
  rawToken: string
): Promise<{ tokenId: string; profileId: string } | null> {
  const tokenHash = hashApiToken(rawToken);
  const row = await db
    .selectFrom("api_tokens")
    .select(["id", "profile_id", "revoked"])
    .where("token_hash", "=", tokenHash)
    .executeTakeFirst();

  if (!row || row.revoked) return null;

  await db
    .updateTable("api_tokens")
    .set({ last_used_at: new Date() })
    .where("id", "=", row.id)
    .execute();

  return { tokenId: row.id, profileId: row.profile_id };
}

export async function listActivity(
  db: Kysely<Database>,
  profileId: string,
  limit = 60
): Promise<ActivityLogEntry[]> {
  const rows = await db
    .selectFrom("activity_log")
    .selectAll()
    .where("profile_id", "=", profileId)
    .orderBy("created_at", "desc")
    .limit(limit)
    .execute();

  return rows.map((entry) => ({
    ...entry,
    meta: parseJsonObject<Record<string, unknown>>(entry.meta),
    created_at: toIso(entry.created_at),
  }));
}
