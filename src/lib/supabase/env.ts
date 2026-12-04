export function getSupabaseConfig(): {
  url: string;
  anonKey: string;
  configured: boolean;
} {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  const configured =
    url.length > 0 &&
    anonKey.length > 0 &&
    !url.includes("your-project-ref") &&
    !anonKey.includes("your-supabase-anon-key");

  return { url, anonKey, configured };
}

export function getServiceRoleKey(): string | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
  if (!key || key.includes("your-supabase-service-role-key")) return null;
  return key;
}
