import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getApiAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { designConfigPatchSchema } from "@/lib/design-config";
import { hexColorSchema } from "@/lib/validation";
import {
  getDesignConfig,
  reorderSections,
  setDesignConfig,
  setSectionVisibility,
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

const designPayloadSchema = z.object({
  accent: hexColorSchema.optional(),
  font: z
    .enum([
      "bricolage-inter",
      "space-inter",
      "serif-sans",
      "mono-sans",
      "classic-sans",
    ])
    .optional(),
  mode: z.enum(["light", "dark"]).optional(),
  show_views: z.boolean().optional(),
  design: designConfigPatchSchema.optional(),
  sections: z
    .array(
      z.object({
        type: sectionTypeEnum,
        visible: z.boolean(),
        config: z
          .object({
            layout: z.enum(["grid", "masonry", "list"]).optional(),
            heroVariant: z
              .enum(["light", "full-bleed", "split", "text-only"])
              .optional(),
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

export async function GET() {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const res = await getDesignConfig(getDb(), auth.profile.id);
  if (res.error) {
    return NextResponse.json({ error: res.error }, { status: 404 });
  }
  return NextResponse.json({ design: res.design });
}

export async function POST(request: Request) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = designPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid design settings" },
      { status: 400 }
    );
  }

  const db = getDb();
  const { accent, font, mode, show_views, design, sections } = parsed.data;

  const mergedPatch = {
    ...(design ?? {}),
    ...(accent !== undefined ? { accent } : {}),
    ...(font !== undefined ? { fontPairing: font } : {}),
    ...(mode !== undefined && !design?.appearance ? { appearance: mode } : {}),
    ...(show_views !== undefined ? { showViews: show_views } : {}),
  };

  const designRes = await setDesignConfig(
    db,
    auth.profile.id,
    mergedPatch,
    "dashboard"
  );
  if (designRes.error) {
    return NextResponse.json({ error: designRes.error }, { status: 400 });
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

  if (auth.profile.username) {
    revalidatePath(`/${auth.profile.username}`);
  }

  return NextResponse.json({ ok: true, design: designRes.design });
}
