import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { hashApiToken, verifyProjectPassword } from "@/lib/security";

const unlockSchema = z.object({
  projectId: z.string().uuid(),
  password: z.string().min(1).max(100),
});

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = unlockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Password is required." }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Password verification requires SUPABASE_SERVICE_ROLE_KEY." },
      { status: 503 }
    );
  }

  const { data: project } = await admin
    .from("projects")
    .select("id, password_hash, status")
    .eq("id", parsed.data.projectId)
    .eq("status", "published")
    .single();

  if (!project || !project.password_hash) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const valid = verifyProjectPassword(
    parsed.data.password,
    project.password_hash as string
  );
  if (!valid) {
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }

  const sig = hashApiToken(`unlock:${project.id}`);
  const response = NextResponse.json({ unlocked: true });
  response.cookies.set(`folio_unlock_${project.id}`, sig, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
  return response;
}
