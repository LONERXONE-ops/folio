import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiAuth } from "@/lib/auth-guard";
import { usernameSchema } from "@/lib/validation";
import { updateProfile, updateUsername } from "@/lib/services/portfolio";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const settingsPatchSchema = z.object({
  username: usernameSchema.optional(),
  public_mcp_enabled: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = settingsPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid settings" },
      { status: 400 }
    );
  }

  if (parsed.data.username) {
    const res = await updateUsername(auth.supabase, auth.user.id, parsed.data.username);
    if (res.error) return NextResponse.json({ error: res.error }, { status: 409 });
  }

  if (parsed.data.public_mcp_enabled !== undefined) {
    const res = await updateProfile(
      auth.supabase,
      auth.user.id,
      { public_mcp_enabled: parsed.data.public_mcp_enabled },
      "dashboard"
    );
    if (res.error) return NextResponse.json({ error: res.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = z.object({ confirm: z.literal("DELETE") }).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Type "DELETE" to confirm permanent account deletion.' },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (admin) {
    const { error } = await admin.auth.admin.deleteUser(auth.user.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  } else {
    // Fallback when service role key is not configured: remove profile rows under RLS
    await auth.supabase.from("profiles").delete().eq("id", auth.user.id);
  }

  await auth.supabase.auth.signOut();
  return NextResponse.json({ deleted: true });
}
