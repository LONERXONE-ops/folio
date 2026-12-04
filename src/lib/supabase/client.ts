import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig } from "./env";

export function createClient() {
  const { url, anonKey, configured } = getSupabaseConfig();
  if (!configured) {
    throw new Error(
      "Supabase is not configured. Copy .env.example to .env.local and add your Supabase keys."
    );
  }
  return createBrowserClient(url, anonKey);
}
