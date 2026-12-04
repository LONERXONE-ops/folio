import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getProfileById } from "@/lib/services/portfolio";
import type { Profile } from "@/types/folio";
import type { SupabaseClient, User } from "@supabase/supabase-js";

export interface AuthContext {
  supabase: SupabaseClient;
  user: User;
  profile: Profile | null;
}

export async function requireAuth(options?: {
  requireOnboarding?: boolean;
}): Promise<AuthContext | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return null;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const profile = await getProfileById(supabase, user.id);

  if (options?.requireOnboarding && (!profile || !profile.onboarding_completed)) {
    redirect("/onboarding");
  }

  return { supabase, user, profile };
}

export async function getApiAuth(): Promise<AuthContext | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const profile = await getProfileById(supabase, user.id);
  return { supabase, user, profile };
}
