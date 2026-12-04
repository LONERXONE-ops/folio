import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_SECTIONS,
  PROFESSIONS,
  STUDIO_THEME,
} from "@/lib/constants";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { hashProjectPassword } from "@/lib/security";
import { slugify } from "@/lib/validation";
import { extractHostname } from "@/lib/utils";
import { logActivity } from "./activity";
import type {
  ActivityLogEntry,
  ActivitySource,
  AnalyticsSummary,
  CaseStudy,
  Experience,
  MediaType,
  Message,
  PortfolioBundle,
  Profile,
  Project,
  ProjectMedia,
  ProjectStatus,
  ProjectVisibility,
  Section,
  SectionConfig,
  SectionType,
  Service,
  Skill,
  SkillLevel,
  Testimonial,
} from "@/types/folio";

const PROJECT_SAFE_COLUMNS =
  "id, profile_id, slug, title, description, role, client, year, tags, cover_url, cover_alt, outcome, external_url, status, featured, position, visibility, case_study, created_at, updated_at";

export async function getProfileById(
  supabase: SupabaseClient,
  profileId: string
): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", profileId)
    .single();
  if (error || !data) return null;
  return data as Profile;
}

export async function isUsernameAvailable(
  supabase: SupabaseClient,
  username: string,
  excludeProfileId?: string
): Promise<boolean> {
  let query = supabase
    .from("profiles")
    .select("id")
    .eq("username", username.toLowerCase());
  if (excludeProfileId) {
    query = query.neq("id", excludeProfileId);
  }
  const { data } = await query.maybeSingle();
  return !data;
}

export async function ensureDefaultSections(
  supabase: SupabaseClient,
  profileId: string
): Promise<Section[]> {
  const { data: existing } = await supabase
    .from("sections")
    .select("*")
    .eq("profile_id", profileId)
    .order("position", { ascending: true });

  if (existing && existing.length > 0) {
    return existing as Section[];
  }

  const rows = DEFAULT_SECTIONS.map((sec, idx) => ({
    profile_id: profileId,
    type: sec.type,
    position: idx,
    visible: sec.defaultVisible,
    config: sec.type === "work_grid" ? { layout: "grid" } : {},
  }));

  const { data: inserted } = await supabase
    .from("sections")
    .upsert(rows, { onConflict: "profile_id,type" })
    .select("*")
    .order("position", { ascending: true });

  return (inserted ?? []) as Section[];
}

export async function completeOnboarding(
  supabase: SupabaseClient,
  profileId: string,
  input: {
    username: string;
    display_name: string;
    profession: string;
    mode?: "light" | "dark";
  }
): Promise<{ profile?: Profile; error?: string }> {
  const available = await isUsernameAvailable(supabase, input.username, profileId);
  if (!available) {
    return { error: "That username is already taken. Try another one." };
  }

  const profSpec =
    PROFESSIONS.find((p) => p.id === input.profession) ?? PROFESSIONS[5]!;

  const { data: profile, error } = await supabase
    .from("profiles")
    .upsert(
      {
        id: profileId,
        username: input.username.toLowerCase(),
        display_name: input.display_name,
        profession: input.profession,
        headline: profSpec.defaultHeadline,
        theme: STUDIO_THEME.id,
        accent: STUDIO_THEME.defaultAccent,
        font: STUDIO_THEME.defaultFont,
        mode: input.mode ?? STUDIO_THEME.defaultMode,
        show_views: true,
        contact_form_enabled: true,
        onboarding_completed: true,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error || !profile) {
    return { error: error?.message ?? "Failed to save onboarding details." };
  }

  await ensureDefaultSections(supabase, profileId);
  await logActivity(supabase, profileId, "dashboard", "onboarding.completed", {
    username: input.username,
    theme: STUDIO_THEME.id,
  });

  return { profile: profile as Profile };
}

export async function getPortfolioBundleByProfileId(
  supabase: SupabaseClient,
  profileId: string,
  options: { publishedOnly?: boolean } = {}
): Promise<PortfolioBundle | null> {
  const profile = await getProfileById(supabase, profileId);
  if (!profile) return null;

  let projectsQuery = supabase
    .from("projects")
    .select(PROJECT_SAFE_COLUMNS)
    .eq("profile_id", profileId)
    .order("position", { ascending: true })
    .order("created_at", { ascending: false });

  if (options.publishedOnly) {
    projectsQuery = projectsQuery
      .eq("status", "published")
      .eq("visibility", "public");
  }

  const [sectionsRes, projectsRes, skillsRes, expRes, servicesRes, testRes] =
    await Promise.all([
      supabase
        .from("sections")
        .select("*")
        .eq("profile_id", profileId)
        .order("position", { ascending: true }),
      projectsQuery,
      supabase
        .from("skills")
        .select("*")
        .eq("profile_id", profileId)
        .order("position", { ascending: true }),
      supabase
        .from("experiences")
        .select("*")
        .eq("profile_id", profileId)
        .order("position", { ascending: true }),
      supabase
        .from("services")
        .select("*")
        .eq("profile_id", profileId)
        .order("position", { ascending: true }),
      supabase
        .from("testimonials")
        .select("*")
        .eq("profile_id", profileId)
        .order("position", { ascending: true }),
    ]);

  const projects = (projectsRes.data ?? []) as Project[];
  if (projects.length > 0) {
    const projectIds = projects.map((p) => p.id);
    const { data: allMedia } = await supabase
      .from("project_media")
      .select("*")
      .in("project_id", projectIds)
      .order("position", { ascending: true });

    const mediaMap = new Map<string, ProjectMedia[]>();
    for (const item of (allMedia ?? []) as ProjectMedia[]) {
      const list = mediaMap.get(item.project_id) ?? [];
      list.push(item);
      mediaMap.set(item.project_id, list);
    }
    for (const p of projects) {
      p.media = mediaMap.get(p.id) ?? [];
    }
  }

  let totalViews = 0;
  if (profile.show_views !== false) {
    const countClient = createAdminSupabaseClient() ?? supabase;
    const { count } = await countClient
      .from("page_views")
      .select("*", { count: "exact", head: true })
      .eq("profile_id", profileId);
    totalViews = count ?? 0;
  }

  return {
    profile,
    sections: (sectionsRes.data ?? []) as Section[],
    projects,
    skills: (skillsRes.data ?? []) as Skill[],
    experiences: (expRes.data ?? []) as Experience[],
    services: (servicesRes.data ?? []) as Service[],
    testimonials: (testRes.data ?? []) as Testimonial[],
    totalViews,
  };
}

export async function getPortfolioBundleByUsername(
  supabase: SupabaseClient,
  username: string
): Promise<PortfolioBundle | null> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username.toLowerCase())
    .eq("onboarding_completed", true)
    .single();

  if (!profile) return null;
  return getPortfolioBundleByProfileId(supabase, (profile as Profile).id, {
    publishedOnly: true,
  });
}

export async function getPublicProjectBySlug(
  supabase: SupabaseClient,
  username: string,
  slug: string
): Promise<{ profile: Profile; project: Project } | null> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username.toLowerCase())
    .eq("onboarding_completed", true)
    .single();

  if (!profile) return null;

  const { data: project } = await supabase
    .from("projects")
    .select(PROJECT_SAFE_COLUMNS)
    .eq("profile_id", (profile as Profile).id)
    .eq("slug", slug.toLowerCase())
    .eq("status", "published")
    .single();

  if (!project) return null;

  const { data: media } = await supabase
    .from("project_media")
    .select("*")
    .eq("project_id", (project as Project).id)
    .order("position", { ascending: true });

  return {
    profile: profile as Profile,
    project: {
      ...(project as Project),
      media: (media ?? []) as ProjectMedia[],
    },
  };
}

export async function updateProfile(
  supabase: SupabaseClient,
  profileId: string,
  patch: Partial<
    Pick<
      Profile,
      | "display_name"
      | "headline"
      | "bio"
      | "avatar_url"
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
  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", profileId)
    .select("*")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Could not update profile." };
  }

  await logActivity(supabase, profileId, source, "profile.updated", {
    fields: Object.keys(patch),
  });

  return { profile: data as Profile };
}

export async function updateUsername(
  supabase: SupabaseClient,
  profileId: string,
  username: string
): Promise<{ profile?: Profile; error?: string }> {
  const clean = username.toLowerCase().trim();
  const available = await isUsernameAvailable(supabase, clean, profileId);
  if (!available) {
    return { error: "That username is already taken." };
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({ username: clean })
    .eq("id", profileId)
    .select("*")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Could not update username." };
  }

  await logActivity(supabase, profileId, "dashboard", "username.updated", {
    username: clean,
  });

  return { profile: data as Profile };
}

// ---------------------------------------------------------------------------
// PROJECTS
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
  supabase: SupabaseClient,
  profileId: string,
  input: CreateProjectInput,
  source: ActivitySource = "dashboard"
): Promise<{ project?: Project; error?: string }> {
  const { count } = await supabase
    .from("projects")
    .select("*", { count: "exact", head: true })
    .eq("profile_id", profileId);

  const baseSlug = input.slug ? slugify(input.slug) : slugify(input.title);

  // Ensure slug uniqueness per profile
  let finalSlug = baseSlug;
  const { data: existingSlug } = await supabase
    .from("projects")
    .select("id")
    .eq("profile_id", profileId)
    .eq("slug", baseSlug)
    .maybeSingle();

  if (existingSlug) {
    finalSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const passwordHash =
    input.visibility === "password" && input.password
      ? hashProjectPassword(input.password)
      : null;

  if (input.featured) {
    await supabase
      .from("projects")
      .update({ featured: false })
      .eq("profile_id", profileId);
  }

  const { data, error } = await supabase
    .from("projects")
    .insert({
      profile_id: profileId,
      slug: finalSlug,
      title: input.title,
      description: input.description ?? "",
      role: input.role ?? "",
      client: input.client ?? null,
      year: input.year ?? String(new Date().getFullYear()),
      tags: input.tags ?? [],
      cover_url: input.cover_url ?? null,
      cover_alt: input.cover_alt ?? input.title,
      outcome: input.outcome ?? "",
      external_url: input.external_url ?? null,
      status: input.status ?? "draft",
      featured: Boolean(input.featured),
      position: count ?? 0,
      visibility: input.visibility ?? "public",
      password_hash: passwordHash,
      case_study: input.case_study ?? {},
    })
    .select(PROJECT_SAFE_COLUMNS)
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Failed to create project." };
  }

  await logActivity(supabase, profileId, source, "project.created", {
    projectId: (data as Project).id,
    title: input.title,
    slug: finalSlug,
  });

  return { project: data as Project };
}

export async function updateProject(
  supabase: SupabaseClient,
  profileId: string,
  projectId: string,
  input: Partial<CreateProjectInput>,
  source: ActivitySource = "dashboard"
): Promise<{ project?: Project; error?: string }> {
  const patch: Record<string, unknown> = {};
  if (input.title !== undefined) patch.title = input.title;
  if (input.slug !== undefined) patch.slug = slugify(input.slug);
  if (input.description !== undefined) patch.description = input.description;
  if (input.role !== undefined) patch.role = input.role;
  if (input.client !== undefined) patch.client = input.client;
  if (input.year !== undefined) patch.year = input.year;
  if (input.tags !== undefined) patch.tags = input.tags;
  if (input.cover_url !== undefined) patch.cover_url = input.cover_url;
  if (input.cover_alt !== undefined) patch.cover_alt = input.cover_alt;
  if (input.outcome !== undefined) patch.outcome = input.outcome;
  if (input.external_url !== undefined) patch.external_url = input.external_url;
  if (input.status !== undefined) patch.status = input.status;
  if (input.visibility !== undefined) patch.visibility = input.visibility;
  if (input.case_study !== undefined) patch.case_study = input.case_study;

  if (input.visibility === "password" && input.password) {
    patch.password_hash = hashProjectPassword(input.password);
  } else if (input.visibility && input.visibility !== "password") {
    patch.password_hash = null;
  }

  if (input.featured !== undefined) {
    if (input.featured) {
      await supabase
        .from("projects")
        .update({ featured: false })
        .eq("profile_id", profileId)
        .neq("id", projectId);
    }
    patch.featured = input.featured;
  }

  const { data, error } = await supabase
    .from("projects")
    .update(patch)
    .eq("id", projectId)
    .eq("profile_id", profileId)
    .select(PROJECT_SAFE_COLUMNS)
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Failed to update project." };
  }

  await logActivity(supabase, profileId, source, "project.updated", {
    projectId,
    fields: Object.keys(patch),
  });

  return { project: data as Project };
}

export async function deleteProject(
  supabase: SupabaseClient,
  profileId: string,
  projectId: string,
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean; error?: string }> {
  const { data: existing } = await supabase
    .from("projects")
    .select("title")
    .eq("id", projectId)
    .eq("profile_id", profileId)
    .single();

  const { error } = await supabase
    .from("projects")
    .delete()
    .eq("id", projectId)
    .eq("profile_id", profileId);

  if (error) {
    return { success: false, error: error.message };
  }

  await logActivity(supabase, profileId, source, "project.deleted", {
    projectId,
    title: existing?.title ?? "",
  });

  return { success: true };
}

export async function reorderProjects(
  supabase: SupabaseClient,
  profileId: string,
  orderedIds: string[],
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean; error?: string }> {
  await Promise.all(
    orderedIds.map((id, index) =>
      supabase
        .from("projects")
        .update({ position: index })
        .eq("id", id)
        .eq("profile_id", profileId)
    )
  );

  await logActivity(supabase, profileId, source, "projects.reordered", {
    count: orderedIds.length,
  });
  return { success: true };
}

export async function addProjectMedia(
  supabase: SupabaseClient,
  profileId: string,
  projectId: string,
  input: { type: MediaType; url: string; alt_text?: string; caption?: string },
  source: ActivitySource = "dashboard"
): Promise<{ media?: ProjectMedia; error?: string }> {
  // Confirm project belongs to profile
  const { data: ownerCheck } = await supabase
    .from("projects")
    .select("id")
    .eq("id", projectId)
    .eq("profile_id", profileId)
    .single();

  if (!ownerCheck) {
    return { error: "Project not found." };
  }

  const { count } = await supabase
    .from("project_media")
    .select("*", { count: "exact", head: true })
    .eq("project_id", projectId);

  const { data, error } = await supabase
    .from("project_media")
    .insert({
      project_id: projectId,
      type: input.type,
      url: input.url,
      alt_text: input.alt_text ?? "",
      caption: input.caption ?? "",
      position: count ?? 0,
    })
    .select("*")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Could not add media item." };
  }

  await logActivity(supabase, profileId, source, "project.media_added", {
    projectId,
    type: input.type,
  });

  return { media: data as ProjectMedia };
}

export async function removeProjectMedia(
  supabase: SupabaseClient,
  profileId: string,
  mediaId: string,
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean; error?: string }> {
  const { data: media } = await supabase
    .from("project_media")
    .select("id, project_id")
    .eq("id", mediaId)
    .single();

  if (!media) return { success: false, error: "Media item not found." };

  const { data: project } = await supabase
    .from("projects")
    .select("id")
    .eq("id", media.project_id)
    .eq("profile_id", profileId)
    .single();

  if (!project) return { success: false, error: "Unauthorized." };

  const { error } = await supabase.from("project_media").delete().eq("id", mediaId);
  if (error) return { success: false, error: error.message };

  await logActivity(supabase, profileId, source, "project.media_removed", {
    mediaId,
  });
  return { success: true };
}

// ---------------------------------------------------------------------------
// SKILLS, EXPERIENCES, SERVICES, TESTIMONIALS
// ---------------------------------------------------------------------------
export async function addSkill(
  supabase: SupabaseClient,
  profileId: string,
  input: { name: string; level?: SkillLevel; category?: string },
  source: ActivitySource = "dashboard"
): Promise<{ skill?: Skill; error?: string }> {
  const { count } = await supabase
    .from("skills")
    .select("*", { count: "exact", head: true })
    .eq("profile_id", profileId);

  const { data, error } = await supabase
    .from("skills")
    .insert({
      profile_id: profileId,
      name: input.name.trim(),
      level: input.level ?? "proficient",
      category: input.category?.trim() || "General",
      position: count ?? 0,
    })
    .select("*")
    .single();

  if (error || !data) return { error: error?.message ?? "Could not add skill." };
  await logActivity(supabase, profileId, source, "skill.added", { name: input.name });
  return { skill: data as Skill };
}

export async function removeSkill(
  supabase: SupabaseClient,
  profileId: string,
  skillId: string,
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from("skills")
    .delete()
    .eq("id", skillId)
    .eq("profile_id", profileId);
  if (error) return { success: false, error: error.message };
  await logActivity(supabase, profileId, source, "skill.removed", { skillId });
  return { success: true };
}

export async function addExperience(
  supabase: SupabaseClient,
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
  const { count } = await supabase
    .from("experiences")
    .select("*", { count: "exact", head: true })
    .eq("profile_id", profileId);

  const { data, error } = await supabase
    .from("experiences")
    .insert({
      profile_id: profileId,
      role: input.role.trim(),
      company: input.company.trim(),
      location: input.location?.trim() ?? "",
      start_date: input.start_date.trim(),
      end_date: input.current ? null : input.end_date?.trim() || null,
      current: Boolean(input.current),
      description: input.description?.trim() ?? "",
      position: count ?? 0,
    })
    .select("*")
    .single();

  if (error || !data)
    return { error: error?.message ?? "Could not add experience." };
  await logActivity(supabase, profileId, source, "experience.added", {
    role: input.role,
    company: input.company,
  });
  return { experience: data as Experience };
}

export async function updateExperience(
  supabase: SupabaseClient,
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
  const { data, error } = await supabase
    .from("experiences")
    .update(input)
    .eq("id", experienceId)
    .eq("profile_id", profileId)
    .select("*")
    .single();

  if (error || !data)
    return { error: error?.message ?? "Could not update experience." };
  await logActivity(supabase, profileId, source, "experience.updated", {
    experienceId,
  });
  return { experience: data as Experience };
}

export async function removeExperience(
  supabase: SupabaseClient,
  profileId: string,
  experienceId: string,
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from("experiences")
    .delete()
    .eq("id", experienceId)
    .eq("profile_id", profileId);
  if (error) return { success: false, error: error.message };
  await logActivity(supabase, profileId, source, "experience.removed", {
    experienceId,
  });
  return { success: true };
}

export async function addService(
  supabase: SupabaseClient,
  profileId: string,
  input: {
    title: string;
    description?: string;
    starting_price?: string;
    delivery_time?: string;
  },
  source: ActivitySource = "dashboard"
): Promise<{ service?: Service; error?: string }> {
  const { count } = await supabase
    .from("services")
    .select("*", { count: "exact", head: true })
    .eq("profile_id", profileId);

  const { data, error } = await supabase
    .from("services")
    .insert({
      profile_id: profileId,
      title: input.title.trim(),
      description: input.description?.trim() ?? "",
      starting_price: input.starting_price?.trim() ?? "",
      delivery_time: input.delivery_time?.trim() ?? "",
      position: count ?? 0,
    })
    .select("*")
    .single();

  if (error || !data)
    return { error: error?.message ?? "Could not add service." };
  await logActivity(supabase, profileId, source, "service.added", {
    title: input.title,
  });
  return { service: data as Service };
}

export async function removeService(
  supabase: SupabaseClient,
  profileId: string,
  serviceId: string,
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from("services")
    .delete()
    .eq("id", serviceId)
    .eq("profile_id", profileId);
  if (error) return { success: false, error: error.message };
  await logActivity(supabase, profileId, source, "service.removed", { serviceId });
  return { success: true };
}

export async function addTestimonial(
  supabase: SupabaseClient,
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
  const { count } = await supabase
    .from("testimonials")
    .select("*", { count: "exact", head: true })
    .eq("profile_id", profileId);

  const { data, error } = await supabase
    .from("testimonials")
    .insert({
      profile_id: profileId,
      author_name: input.author_name.trim(),
      author_role: input.author_role?.trim() ?? "",
      company: input.company?.trim() ?? "",
      quote: input.quote.trim(),
      avatar_url: input.avatar_url ?? null,
      position: count ?? 0,
    })
    .select("*")
    .single();

  if (error || !data)
    return { error: error?.message ?? "Could not add testimonial." };
  await logActivity(supabase, profileId, source, "testimonial.added", {
    author: input.author_name,
  });
  return { testimonial: data as Testimonial };
}

export async function removeTestimonial(
  supabase: SupabaseClient,
  profileId: string,
  testimonialId: string,
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from("testimonials")
    .delete()
    .eq("id", testimonialId)
    .eq("profile_id", profileId);
  if (error) return { success: false, error: error.message };
  await logActivity(supabase, profileId, source, "testimonial.removed", {
    testimonialId,
  });
  return { success: true };
}

// ---------------------------------------------------------------------------
// SECTIONS
// ---------------------------------------------------------------------------
export async function setSectionVisibility(
  supabase: SupabaseClient,
  profileId: string,
  sectionType: SectionType,
  visible: boolean,
  source: ActivitySource = "dashboard"
): Promise<{ section?: Section; error?: string }> {
  await ensureDefaultSections(supabase, profileId);

  const { data, error } = await supabase
    .from("sections")
    .update({ visible })
    .eq("profile_id", profileId)
    .eq("type", sectionType)
    .select("*")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Could not update section visibility." };
  }

  await logActivity(supabase, profileId, source, "section.visibility_updated", {
    type: sectionType,
    visible,
  });
  return { section: data as Section };
}

export async function updateSectionConfig(
  supabase: SupabaseClient,
  profileId: string,
  sectionType: SectionType,
  config: SectionConfig,
  source: ActivitySource = "dashboard"
): Promise<{ section?: Section; error?: string }> {
  await ensureDefaultSections(supabase, profileId);

  const { data, error } = await supabase
    .from("sections")
    .update({ config })
    .eq("profile_id", profileId)
    .eq("type", sectionType)
    .select("*")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Could not update section config." };
  }

  await logActivity(supabase, profileId, source, "section.config_updated", {
    type: sectionType,
    config,
  });
  return { section: data as Section };
}

export async function reorderSections(
  supabase: SupabaseClient,
  profileId: string,
  orderedTypes: SectionType[],
  source: ActivitySource = "dashboard"
): Promise<{ success: boolean; error?: string }> {
  await ensureDefaultSections(supabase, profileId);

  await Promise.all(
    orderedTypes.map((type, idx) =>
      supabase
        .from("sections")
        .update({ position: idx })
        .eq("profile_id", profileId)
        .eq("type", type)
    )
  );

  await logActivity(supabase, profileId, source, "sections.reordered", {
    order: orderedTypes,
  });
  return { success: true };
}

// ---------------------------------------------------------------------------
// MESSAGES, ANALYTICS, ACTIVITY
// ---------------------------------------------------------------------------
export async function listMessages(
  supabase: SupabaseClient,
  profileId: string
): Promise<Message[]> {
  const { data } = await supabase
    .from("messages")
    .select("*")
    .eq("profile_id", profileId)
    .order("created_at", { ascending: false });
  return (data ?? []) as Message[];
}

export async function markMessageRead(
  supabase: SupabaseClient,
  profileId: string,
  messageId: string,
  read: boolean
): Promise<{ success: boolean }> {
  await supabase
    .from("messages")
    .update({ read })
    .eq("id", messageId)
    .eq("profile_id", profileId);
  return { success: true };
}

export async function deleteMessage(
  supabase: SupabaseClient,
  profileId: string,
  messageId: string
): Promise<{ success: boolean }> {
  await supabase
    .from("messages")
    .delete()
    .eq("id", messageId)
    .eq("profile_id", profileId);
  return { success: true };
}

export async function listActivity(
  supabase: SupabaseClient,
  profileId: string,
  limit = 60
): Promise<ActivityLogEntry[]> {
  const { data } = await supabase
    .from("activity_log")
    .select("*")
    .eq("profile_id", profileId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as ActivityLogEntry[];
}

export async function getAnalyticsSummary(
  supabase: SupabaseClient,
  profileId: string
): Promise<AnalyticsSummary> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400_000).toISOString();
  const sevenDaysAgo = Date.now() - 7 * 86400_000;

  const [viewsRes, projectsRes] = await Promise.all([
    supabase
      .from("page_views")
      .select("project_id, visitor_hash, referrer, country, created_at")
      .eq("profile_id", profileId)
      .gte("created_at", thirtyDaysAgo)
      .order("created_at", { ascending: false }),
    supabase
      .from("projects")
      .select("id, title, slug")
      .eq("profile_id", profileId),
  ]);

  const rows = viewsRes.data ?? [];
  const projectMap = new Map<string, { title: string; slug: string }>();
  for (const p of projectsRes.data ?? []) {
    projectMap.set(p.id as string, {
      title: p.title as string,
      slug: p.slug as string,
    });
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
    if (row.visitor_hash) uniqueSet.add(row.visitor_hash as string);
    const createdMs = new Date(row.created_at as string).getTime();
    if (createdMs >= sevenDaysAgo) viewsLast7Days += 1;

    const dayKey = (row.created_at as string).slice(0, 10);
    if (dayCounts.has(dayKey)) {
      dayCounts.set(dayKey, (dayCounts.get(dayKey) ?? 0) + 1);
    }

    if (row.project_id) {
      const pid = row.project_id as string;
      projectCounts.set(pid, (projectCounts.get(pid) ?? 0) + 1);
    }

    const ref = extractHostname((row.referrer as string) || "direct");
    referrerCounts.set(ref, (referrerCounts.get(ref) ?? 0) + 1);

    const country = (row.country as string) || "Unknown";
    countryCounts.set(country, (countryCounts.get(country) ?? 0) + 1);
  }

  const dailySeries = Array.from(dayCounts.entries()).map(([date, views]) => ({
    date,
    views,
  }));

  const topProjects = Array.from(projectCounts.entries())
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
    .slice(0, 6);

  const topReferrers = Array.from(referrerCounts.entries())
    .map(([referrer, views]) => ({ referrer, views }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 6);

  const topCountries = Array.from(countryCounts.entries())
    .map(([country, views]) => ({ country, views }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 6);

  return {
    totalViews: rows.length,
    uniqueVisitors: uniqueSet.size,
    viewsLast7Days,
    viewsLast30Days: rows.length,
    dailySeries,
    topProjects,
    topReferrers,
    topCountries,
  };
}
