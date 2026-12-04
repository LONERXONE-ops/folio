import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { deleteMessage, markMessageRead } from "@/lib/services/portfolio";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body: unknown = await request.json().catch(() => null);
  const parsed = z.object({ read: z.boolean() }).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const res = await markMessageRead(getDb(), auth.profile.id, id, parsed.data.read);
  if (!res.success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const res = await deleteMessage(getDb(), auth.profile.id, id);
  if (!res.success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
