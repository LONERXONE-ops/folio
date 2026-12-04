import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import {
  projectMediaInputSchema,
  projectMediaUpdateSchema,
} from "@/lib/validation";
import {
  addProjectMedia,
  removeProjectMedia,
  reorderProjectMedia,
  updateProjectMedia,
} from "@/lib/services/portfolio";
import type { ProjectMediaMetadata } from "@/types/folio";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body: unknown = await request.json().catch(() => null);
  const parsed = projectMediaInputSchema.safeParse(body);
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
    {
      ...parsed.data,
      metadata: (parsed.data.metadata ?? {}) as ProjectMediaMetadata,
    },
    "dashboard"
  );
  if (res.error) return NextResponse.json({ error: res.error }, { status: 400 });
  return NextResponse.json({ media: res.media }, { status: 201 });
}

const patchBodySchema = projectMediaUpdateSchema.extend({
  mediaId: z.string().uuid("Invalid media ID"),
});

export async function PATCH(request: Request) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = patchBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid media update" },
      { status: 400 }
    );
  }

  const { mediaId, ...patch } = parsed.data;
  const res = await updateProjectMedia(
    getDb(),
    auth.profile.id,
    mediaId,
    {
      ...patch,
      metadata: patch.metadata as ProjectMediaMetadata | undefined,
    },
    "dashboard"
  );
  if (res.error) return NextResponse.json({ error: res.error }, { status: 400 });
  return NextResponse.json({ media: res.media });
}

const reorderBodySchema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1).max(100),
});

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body: unknown = await request.json().catch(() => null);
  const parsed = reorderBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide an ordered list of media IDs." },
      { status: 400 }
    );
  }

  const res = await reorderProjectMedia(
    getDb(),
    auth.profile.id,
    id,
    parsed.data.orderedIds,
    "dashboard"
  );
  return NextResponse.json(res, { status: res.success ? 200 : 400 });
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
