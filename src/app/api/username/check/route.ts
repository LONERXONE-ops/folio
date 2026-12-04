import { NextResponse } from "next/server";
import { usernameSchema } from "@/lib/validation";
import { getOptionalDb } from "@/lib/db";
import { getApiAuth } from "@/lib/auth-guard";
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

  const db = getOptionalDb();
  if (!db) {
    return NextResponse.json({
      available: true,
      username: parsed.data,
      note: "Database not connected locally",
    });
  }

  const auth = await getApiAuth();
  const available = await isUsernameAvailable(db, parsed.data, auth?.profile.id);
  return NextResponse.json({
    available,
    username: parsed.data,
    reason: available ? null : "That username is already taken",
  });
}
