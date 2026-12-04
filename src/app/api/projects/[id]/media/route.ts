import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { addProjectMedia, removeProjectMedia } from "@/lib/services/portfolio";

const mediaSchema = z.object({
  type: z.enum(["image", "video", "pdf", "link"]),
  url: z.string().trim().url("Enter a valid URL"),
  public_id: z.string().trim().max(300).nullable().optional(),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
  alt_text: z.string().trim().max(200).optional(),
  caption: z.string().trim().max(300).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body: unknown = await request.json().catch(() => null);
  const parsed = mediaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid media input" },
      { status: 400 }
    );
  }

  const res = await addProjectMedia(
    getDb(),
    auth.profile.id,
    id,
    parsed.data,
    "dashboard"
  );
  if (res.error) return NextResponse.json({ error: res.error }, { status: 400 });
  return NextResponse.json({ media: res.media }, { status: 201 });
}

export async function DELETE(request: Request) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const mediaId = searchParams.get("mediaId");
  if (!mediaId) {
    return NextResponse.json({ error: "Missing mediaId" }, { status: 400 });
  }

  const res = await removeProjectMedia(
    getDb(),
    auth.profile.id,
    mediaId,
    "dashboard"
  );
  return NextResponse.json(res, { status: res.success ? 200 : 400 });
}
