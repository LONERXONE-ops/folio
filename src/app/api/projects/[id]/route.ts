import { NextResponse } from "next/server";
import { getApiAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { projectInputSchema } from "@/lib/validation";
import { deleteProject, updateProject } from "@/lib/services/portfolio";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body: unknown = await request.json().catch(() => null);
  const parsed = projectInputSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid project update" },
      { status: 400 }
    );
  }

  const res = await updateProject(
    getDb(),
    auth.profile.id,
    id,
    parsed.data,
    "dashboard"
  );
  if (res.error) return NextResponse.json({ error: res.error }, { status: 400 });
  return NextResponse.json({ project: res.project });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const res = await deleteProject(getDb(), auth.profile.id, id, "dashboard");
  if (!res.success) {
    return NextResponse.json({ error: res.error ?? "Delete failed" }, { status: 400 });
  }
  return NextResponse.json({ deleted: true });
}
