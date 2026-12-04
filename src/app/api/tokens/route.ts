import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiAuth } from "@/lib/auth-guard";
import { generateApiToken } from "@/lib/security";
import { logActivity } from "@/lib/services/activity";

export async function GET() {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data } = await auth.supabase
    .from("api_tokens")
    .select("id, profile_id, name, token_prefix, last_used_at, revoked, created_at")
    .eq("profile_id", auth.user.id)
    .order("created_at", { ascending: false });

  return NextResponse.json({ tokens: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = z
    .object({ name: z.string().trim().min(1, "Name your token").max(60) })
    .safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid token name" },
      { status: 400 }
    );
  }

  const { rawToken, prefix, hash } = generateApiToken();

  const { data, error } = await auth.supabase
    .from("api_tokens")
    .insert({
      profile_id: auth.user.id,
      name: parsed.data.name,
      token_prefix: prefix,
      token_hash: hash,
    })
    .select("id, profile_id, name, token_prefix, last_used_at, revoked, created_at")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "Could not create token" },
      { status: 500 }
    );
  }

  await logActivity(auth.supabase, auth.user.id, "dashboard", "mcp.token_created", {
    name: parsed.data.name,
    prefix,
  });

  // Raw token is returned ONCE here and never stored in plaintext.
  return NextResponse.json({ token: data, rawToken }, { status: 201 });
}

export async function DELETE(request: Request) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const { error } = await auth.supabase
    .from("api_tokens")
    .update({ revoked: true })
    .eq("id", id)
    .eq("profile_id", auth.user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await logActivity(auth.supabase, auth.user.id, "dashboard", "mcp.token_revoked", {
    tokenId: id,
  });

  return NextResponse.json({ revoked: true });
}
