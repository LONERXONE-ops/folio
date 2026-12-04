import { NextResponse } from "next/server";
import { z } from "zod";
import { getOptionalDb } from "@/lib/db";
import { verifyProjectUnlockPassword } from "@/lib/services/portfolio";
import { hashApiToken } from "@/lib/security";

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

  const db = getOptionalDb();
  if (!db) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  const check = await verifyProjectUnlockPassword(
    db,
    parsed.data.projectId,
    parsed.data.password
  );

  if (!check.found) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  if (!check.ok) {
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }

  const sig = hashApiToken(`unlock:${parsed.data.projectId}`);
  const response = NextResponse.json({ unlocked: true });
  response.cookies.set(`folio_unlock_${parsed.data.projectId}`, sig, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
  return response;
}
