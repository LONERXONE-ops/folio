import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getApiAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { checkRateLimit } from "@/lib/security";
import { fetchGithubImport, parseResumeText } from "@/lib/importers";
import {
  addExperience,
  addSkill,
  createProject,
  updateProfile,
} from "@/lib/services/portfolio";

const previewSchema = z.object({
  mode: z.literal("preview"),
  source: z.enum(["github", "resume"]),
  input: z.string().trim().min(2).max(20_000),
});

const applySchema = z.object({
  mode: z.literal("apply"),
  draft: z.object({
    display_name: z.string().trim().max(80).optional(),
    headline: z.string().trim().max(160).optional(),
    bio: z.string().trim().max(1200).optional(),
    location: z.string().trim().max(120).optional(),
    avatar_url: z.string().url().nullable().optional(),
    contact_email: z.string().email().optional().or(z.literal("")),
    links: z
      .array(
        z.object({
          label: z.string().trim().min(1).max(40),
          url: z.string().trim().url(),
        })
      )
      .max(6)
      .default([]),
    skills: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
    experiences: z
      .array(
        z.object({
          role: z.string().trim().min(1).max(80),
          company: z.string().trim().min(1).max(80),
          start_date: z.string().trim().min(1).max(32),
          end_date: z.string().trim().max(32).nullable().optional(),
          current: z.boolean().optional(),
          description: z.string().trim().max(400).optional(),
        })
      )
      .max(6)
      .default([]),
    projects: z
      .array(
        z.object({
          title: z.string().trim().min(1).max(100),
          description: z.string().trim().max(400).default(""),
          tags: z.array(z.string().trim().max(32)).max(6).default([]),
          external_url: z.string().url().nullable().optional(),
          year: z.string().trim().max(10).default(String(new Date().getFullYear())),
        })
      )
      .max(4)
      .default([]),
  }),
});

export async function POST(request: Request) {
  const auth = await getApiAuth();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rate = checkRateLimit(`import:${auth.profile.id}`, 12, 10 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many import attempts. Wait a few minutes and try again." },
      { status: 429 }
    );
  }

  const body: unknown = await request.json().catch(() => null);

  const previewParsed = previewSchema.safeParse(body);
  if (previewParsed.success) {
    const { source, input } = previewParsed.data;
    if (source === "github") {
      const res = await fetchGithubImport(input);
      if (res.error || !res.draft) {
        return NextResponse.json({ error: res.error ?? "Import failed." }, { status: 400 });
      }
      return NextResponse.json({ draft: res.draft });
    }
    const draft = parseResumeText(input);
    return NextResponse.json({ draft });
  }

  const applyParsed = applySchema.safeParse(body);
  if (!applyParsed.success) {
    return NextResponse.json(
      { error: applyParsed.error.issues[0]?.message ?? "Invalid import payload." },
      { status: 400 }
    );
  }

  const db = getDb();
  const profileId = auth.profile.id;
  const { draft } = applyParsed.data;

  // 1. Merge non-empty profile fields (preserving existing user values when omitted)
  const existingLinks = Array.isArray(auth.profile.links) ? auth.profile.links : [];
  const mergedLinks = [...existingLinks];
  for (const l of draft.links) {
    if (!mergedLinks.some((e) => e.url.toLowerCase() === l.url.toLowerCase())) {
      mergedLinks.push(l);
    }
  }

  await updateProfile(
    db,
    profileId,
    {
      ...(draft.display_name ? { display_name: draft.display_name } : {}),
      ...(draft.headline ? { headline: draft.headline } : {}),
      ...(draft.bio ? { bio: draft.bio } : {}),
      ...(draft.location ? { location: draft.location } : {}),
      ...(draft.avatar_url && !auth.profile.avatar_url
        ? { avatar_url: draft.avatar_url }
        : {}),
      ...(draft.contact_email && !auth.profile.contact_email
        ? { contact_email: draft.contact_email }
        : {}),
      links: mergedLinks.slice(0, 6),
    },
    "dashboard"
  );

  // 2. Add imported skills, experiences, and draft starter projects scoped strictly to profileId
  let addedSkills = 0;
  for (const name of draft.skills) {
    const res = await addSkill(db, profileId, { name, level: "proficient" }, "dashboard");
    if (res.skill) addedSkills++;
  }

  let addedExperiences = 0;
  for (const exp of draft.experiences) {
    const res = await addExperience(db, profileId, exp, "dashboard");
    if (res.experience) addedExperiences++;
  }

  let addedProjects = 0;
  for (const proj of draft.projects) {
    const res = await createProject(
      db,
      profileId,
      {
        title: proj.title,
        description: proj.description,
        tags: proj.tags,
        external_url: proj.external_url ?? null,
        year: proj.year,
        status: "draft",
        visibility: "public",
      },
      "dashboard"
    );
    if (res.project) addedProjects++;
  }

  if (auth.profile.username) {
    revalidatePath(`/${auth.profile.username}`);
  }
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard/projects");

  return NextResponse.json({
    ok: true,
    summary: { addedSkills, addedExperiences, addedProjects },
  });
}
