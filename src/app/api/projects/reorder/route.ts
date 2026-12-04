import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { reorderProjects } from "@/lib/services/portfolio";

const reorderSchema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1).max(200),
});

export async function POST(request: Request) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = reorderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid project order" }, { status: 400 });
  }

  const res = await reorderProjects(
    getDb(),
    auth.profile.id,
    parsed.data.orderedIds,
    "dashboard"
  );
  return NextResponse.json(res);
}
