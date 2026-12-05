import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { hexColorSchema } from "@/lib/validation";
import {
  reorderSections,
  setSectionVisibility,
  updateProfile,
  updateSectionConfig,
} from "@/lib/services/portfolio";
import type { SectionType } from "@/types/folio";

const sectionTypeEnum = z.enum([
  "hero",
  "about",
  "work_grid",
  "featured_project",
  "skills",
  "experience",
  "services",
  "testimonials",
  "contact",
]);

const designSchema = z.object({
  accent: hexColorSchema,
  font: z.enum(["bricolage-inter", "space-inter", "serif-sans", "mono-sans"]),
  mode: z.enum(["light", "dark"]),
  show_views: z.boolean().optional(),
  sections: z
    .array(
      z.object({
        type: sectionTypeEnum,
        visible: z.boolean(),
        config: z
          .object({
            layout: z.enum(["grid", "masonry", "list"]).optional(),
            heroVariant: z.enum(["light", "full-bleed"]).optional(),
            heroCoverUrl: z
              .string()
              .trim()
              .max(2000)
              .refine(
                (v) => v === "" || v.startsWith("https://") || v.startsWith("/"),
                "Cover URL must start with https:// or /"
              )
              .nullable()
              .optional(),
          })
          .optional(),
      })
    )
    .optional(),
});

export async function POST(request: Request) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = designSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid design settings" },
      { status: 400 }
    );
  }

  const db = getDb();
  const { accent, font, mode, show_views, sections } = parsed.data;
  const profileRes = await updateProfile(
    db,
    auth.profile.id,
    {
      theme: "studio",
      accent,
      font,
      mode,
      ...(show_views !== undefined ? { show_views } : {}),
    },
    "dashboard"
  );
  if (profileRes.error) {
    return NextResponse.json({ error: profileRes.error }, { status: 400 });
  }

  if (sections && sections.length > 0) {
    await reorderSections(
      db,
      auth.profile.id,
      sections.map((s) => s.type as SectionType),
      "dashboard"
    );

    await Promise.all(
      sections.map(async (s) => {
        await setSectionVisibility(
          db,
          auth.profile.id,
          s.type as SectionType,
          s.visible,
          "dashboard"
        );
        if (s.config) {
          await updateSectionConfig(
            db,
            auth.profile.id,
            s.type as SectionType,
            s.config,
            "dashboard"
          );
        }
      })
    );
  }

  return NextResponse.json({ ok: true });
}
