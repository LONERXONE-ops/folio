import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiAuth } from "@/lib/auth-guard";
import { getDb } from "@/lib/db";
import {
  createApiToken,
  listApiTokens,
  revokeApiToken,
} from "@/lib/services/portfolio";

export async function GET() {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tokens = await listApiTokens(getDb(), auth.profile.id);
  return NextResponse.json({ tokens });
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

  const res = await createApiToken(getDb(), auth.profile.id, parsed.data.name);
  if (res.error || !res.token || !res.rawToken) {
    return NextResponse.json(
      { error: res.error ?? "Could not create token" },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { token: res.token, rawToken: res.rawToken },
    { status: 201 }
  );
}

export async function DELETE(request: Request) {
  const auth = await getApiAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const res = await revokeApiToken(getDb(), auth.profile.id, id);
  if (!res.success) {
    return NextResponse.json({ error: "Token not found" }, { status: 404 });
  }
  return NextResponse.json({ revoked: true });
}
