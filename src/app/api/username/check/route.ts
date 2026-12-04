import { NextResponse } from "next/server";
import { usernameSchema } from "@/lib/validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isUsernameAvailable } from "@/lib/services/portfolio";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("username") ?? "";

  const parsed = usernameSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        available: false,
        reason: parsed.error.issues[0]?.message ?? "Invalid username",
      },
      { status: 200 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({
      available: true,
      username: parsed.data,
      note: "Supabase not connected locally",
    });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const available = await isUsernameAvailable(supabase, parsed.data, user?.id);
  return NextResponse.json({
    available,
    username: parsed.data,
    reason: available ? null : "That username is already taken",
  });
}
