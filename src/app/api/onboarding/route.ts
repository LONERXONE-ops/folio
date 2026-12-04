import { NextResponse } from "next/server";
import { getApiAuth } from "@/lib/auth-guard";
import { onboardingSchema } from "@/lib/validation";
import { completeOnboarding } from "@/lib/services/portfolio";

export async function POST(request: Request) {
  const auth = await getApiAuth();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const result = await completeOnboarding(auth.supabase, auth.user.id, parsed.data);
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }

  return NextResponse.json({ profile: result.profile });
}
