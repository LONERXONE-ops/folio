import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getApiAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { profileUpdateSchema } from "@/lib/validation";
import { updateProfile } from "@/lib/services/portfolio";

export async function PATCH(request: Request) {
  const auth = await getApiAuth();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid profile data" },
      { status: 400 }
    );
  }

  const result = await updateProfile(
    getDb(),
    auth.profile.id,
    parsed.data,
    "dashboard"
  );
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  if (auth.profile.username) {
    revalidatePath(`/${auth.profile.username}`);
  }
  return NextResponse.json({ profile: result.profile });
}
