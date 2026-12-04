import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import {
  addExperience,
  addService,
  addSkill,
  addTestimonial,
  removeExperience,
  removeService,
  removeSkill,
  removeTestimonial,
  reorderProfileItems,
  updateExperience,
} from "@/lib/services/portfolio";

const createItemSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("skill"),
    name: z.string().trim().min(1).max(60),
    level: z.enum(["beginner", "intermediate", "proficient", "expert"]).default("proficient"),
    category: z.string().trim().max(40).default("General"),
  }),
  z.object({
    kind: z.literal("experience"),
    role: z.string().trim().min(1).max(100),
    company: z.string().trim().min(1).max(100),
    location: z.string().trim().max(80).default(""),
    start_date: z.string().trim().min(1).max(30),
    end_date: z.string().trim().max(30).nullable().optional(),
    current: z.boolean().default(false),
    description: z.string().trim().max(1000).default(""),
  }),
  z.object({
    kind: z.literal("service"),
    title: z.string().trim().min(1).max(100),
    description: z.string().trim().max(800).default(""),
    starting_price: z.string().trim().max(40).default(""),
    delivery_time: z.string().trim().max(40).default(""),
  }),
  z.object({
    kind: z.literal("testimonial"),
    author_name: z.string().trim().min(1).max(80),
    author_role: z.string().trim().max(80).default(""),
    company: z.string().trim().max(80).default(""),
    quote: z.string().trim().min(5).max(1000),
  }),
]);

export async function POST(request: Request) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = createItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid item payload" },
      { status: 400 }
    );
  }

  const db = getDb();
  const data = parsed.data;
  if (data.kind === "skill") {
    const res = await addSkill(db, auth.profile.id, data, "dashboard");
    return res.error
      ? NextResponse.json({ error: res.error }, { status: 400 })
      : NextResponse.json({ item: res.skill }, { status: 201 });
  }
  if (data.kind === "experience") {
    const res = await addExperience(db, auth.profile.id, data, "dashboard");
    return res.error
      ? NextResponse.json({ error: res.error }, { status: 400 })
      : NextResponse.json({ item: res.experience }, { status: 201 });
  }
  if (data.kind === "service") {
    const res = await addService(db, auth.profile.id, data, "dashboard");
    return res.error
      ? NextResponse.json({ error: res.error }, { status: 400 })
      : NextResponse.json({ item: res.service }, { status: 201 });
  }
  const res = await addTestimonial(db, auth.profile.id, data, "dashboard");
  return res.error
    ? NextResponse.json({ error: res.error }, { status: 400 })
    : NextResponse.json({ item: res.testimonial }, { status: 201 });
}

const patchExpSchema = z.object({
  kind: z.literal("experience"),
  id: z.string().uuid(),
  role: z.string().trim().min(1).max(100).optional(),
  company: z.string().trim().min(1).max(100).optional(),
  location: z.string().trim().max(80).optional(),
  start_date: z.string().trim().min(1).max(30).optional(),
  end_date: z.string().trim().max(30).nullable().optional(),
  current: z.boolean().optional(),
  description: z.string().trim().max(1000).optional(),
});

export async function PATCH(request: Request) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = patchExpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const { id, kind: _kind, ...patch } = parsed.data;
  void _kind;
  const res = await updateExperience(getDb(), auth.profile.id, id, patch, "dashboard");
  if (res.error) return NextResponse.json({ error: res.error }, { status: 400 });
  return NextResponse.json({ item: res.experience });
}

const reorderSchema = z.object({
  kind: z.enum(["skill", "experience", "service", "testimonial"]),
  orderedIds: z.array(z.string().uuid()).min(1).max(100),
});

export async function PUT(request: Request) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = reorderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid reorder payload" }, { status: 400 });
  }

  await reorderProfileItems(
    getDb(),
    auth.profile.id,
    parsed.data.kind,
    parsed.data.orderedIds,
    "dashboard"
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind");
  const id = searchParams.get("id");
  if (!kind || !id) {
    return NextResponse.json({ error: "Missing kind or id" }, { status: 400 });
  }

  const db = getDb();
  if (kind === "skill") {
    const res = await removeSkill(db, auth.profile.id, id, "dashboard");
    return NextResponse.json(res, { status: res.success ? 200 : 400 });
  }
  if (kind === "experience") {
    const res = await removeExperience(db, auth.profile.id, id, "dashboard");
    return NextResponse.json(res, { status: res.success ? 200 : 400 });
  }
  if (kind === "service") {
    const res = await removeService(db, auth.profile.id, id, "dashboard");
    return NextResponse.json(res, { status: res.success ? 200 : 400 });
  }
  if (kind === "testimonial") {
    const res = await removeTestimonial(db, auth.profile.id, id, "dashboard");
    return NextResponse.json(res, { status: res.success ? 200 : 400 });
  }

  return NextResponse.json({ error: "Unsupported item kind" }, { status: 400 });
}
