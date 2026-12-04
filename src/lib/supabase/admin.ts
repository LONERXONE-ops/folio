import { createClient } from "@supabase/supabase-js";
import { getServiceRoleKey, getSupabaseConfig } from "./env";

/**
 * Privileged Supabase client using SERVICE_ROLE_KEY.
 * ONLY use on trusted server routes (MCP auth verification, analytics writes,
 * password checks, and account deletion) after explicit authorization.
 */
export function createAdminSupabaseClient() {
  const { url, configured } = getSupabaseConfig();
  const serviceKey = getServiceRoleKey();
  if (!configured || !serviceKey) {
    return null;
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
