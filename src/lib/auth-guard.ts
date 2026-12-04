import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { getDb, isDatabaseConfigured } from "@/lib/db";
import { ensureProfileForUser } from "@/lib/services/portfolio";
import type { Profile } from "@/types/folio";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
}

export interface AuthContext {
  user: SessionUser;
  profile: Profile;
}

export async function getSession(): Promise<{ user: SessionUser } | null> {
  const auth = getAuth();
  if (!auth) return null;

  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user) return null;
    return {
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        emailVerified: Boolean(session.user.emailVerified),
        image: session.user.image ?? null,
      },
    };
  } catch {
    return null;
  }
}

export async function requireAuth(options?: {
  requireOnboarding?: boolean;
}): Promise<AuthContext | null> {
  if (!isDatabaseConfigured()) {
    return null;
  }

  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const db = getDb();
  const profile = await ensureProfileForUser(db, session.user);

  if (options?.requireOnboarding && !profile.onboarding_completed) {
    redirect("/onboarding");
  }

  return { user: session.user, profile };
}

export async function getApiAuth(): Promise<AuthContext | null> {
  if (!isDatabaseConfigured()) {
    return null;
  }

  const session = await getSession();
  if (!session) return null;

  const db = getDb();
  const profile = await ensureProfileForUser(db, session.user);
  return { user: session.user, profile };
}
