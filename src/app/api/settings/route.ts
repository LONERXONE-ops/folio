import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getApiAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import { extraContactSchema, usernameSchema } from "@/lib/validation";
import {
  deleteAccountAndAssets,
  updateProfile,
  updateUsername,
} from "@/lib/services/portfolio";

const settingsPatchSchema = z.object({
  username: usernameSchema.optional(),
  public_mcp_enabled: z.boolean().optional(),
  show_views: z.boolean().optional(),
  contact_email: z
    .string()
    .trim()
    .email("Enter a valid contact email")
    .or(z.literal(""))
    .optional(),
  contact_form_enabled: z.boolean().optional(),
  extra_contacts: z.array(extraContactSchema).max(8).optional(),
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

  const db = getDb();

  if (parsed.data.username) {
    const res = await updateUsername(db, auth.profile.id, parsed.data.username);
    if (res.error) return NextResponse.json({ error: res.error }, { status: 409 });
  }

  const profilePatch: Record<string, unknown> = {};
  if (parsed.data.public_mcp_enabled !== undefined) {
    profilePatch.public_mcp_enabled = parsed.data.public_mcp_enabled;
  }
  if (parsed.data.show_views !== undefined) {
    profilePatch.show_views = parsed.data.show_views;
  }
  if (parsed.data.contact_email !== undefined) {
    profilePatch.contact_email = parsed.data.contact_email;
  }
  if (parsed.data.contact_form_enabled !== undefined) {
    profilePatch.contact_form_enabled = parsed.data.contact_form_enabled;
  }
  if (parsed.data.extra_contacts !== undefined) {
    profilePatch.extra_contacts = parsed.data.extra_contacts;
  }

  if (Object.keys(profilePatch).length > 0) {
    const res = await updateProfile(
      db,
      auth.profile.id,
      profilePatch,
      "dashboard"
    );
    if (res.error) return NextResponse.json({ error: res.error }, { status: 400 });
  }

  if (auth.profile.username) {
    revalidatePath(`/${auth.profile.username}`);
  }
  if (parsed.data.username) {
    revalidatePath(`/${parsed.data.username}`);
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

  await deleteAccountAndAssets(getDb(), auth.profile.id, auth.user.id);

  const response = NextResponse.json({ deleted: true });
  response.cookies.delete("better-auth.session_token");
  response.cookies.delete("__Secure-better-auth.session_token");
  return response;
}
