import type { SupabaseClient } from "@supabase/supabase-js";
import type { ActivitySource } from "@/types/folio";

export async function logActivity(
  supabase: SupabaseClient,
  profileId: string,
  source: ActivitySource,
  action: string,
  meta: Record<string, unknown> = {}
): Promise<void> {
  try {
    await supabase.from("activity_log").insert({
      profile_id: profileId,
      source,
      action,
      meta,
    });
  } catch {
    // Non-fatal: activity logging must never block core user actions.
  }
}
