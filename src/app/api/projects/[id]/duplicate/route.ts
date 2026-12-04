import { NextResponse } from "next/server";
import { getApiAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { duplicateProject } from "@/lib/services/portfolio";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getApiAuth();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const result = await duplicateProject(getDb(), auth.profile.id, id, "dashboard");
  if (result.error || !result.project) {
    return NextResponse.json(
      { error: result.error ?? "Could not duplicate project." },
      { status: 404 }
    );
  }

  return NextResponse.json({ project: result.project }, { status: 201 });
}
