import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getApiAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { projectInputSchema } from "@/lib/validation";
import {
  createProject,
  getPortfolioBundleByProfileId,
} from "@/lib/services/portfolio";

export async function GET() {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const bundle = await getPortfolioBundleByProfileId(getDb(), auth.profile.id);
  return NextResponse.json({ projects: bundle?.projects ?? [] });
}

export async function POST(request: Request) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = projectInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid project data" },
      { status: 400 }
    );
  }

  const res = await createProject(
    getDb(),
    auth.profile.id,
    parsed.data,
    "dashboard"
  );
  if (res.error) return NextResponse.json({ error: res.error }, { status: 400 });

  if (auth.profile.username) {
    revalidatePath(`/${auth.profile.username}`);
  }
  return NextResponse.json({ project: res.project }, { status: 201 });
}
