import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";
import { getSupabaseConfig } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Log in",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { configured } = getSupabaseConfig();
  const params = await searchParams;
  return (
    <AuthForm
      mode="login"
      supabaseConfigured={configured}
      nextPath={params.next}
    />
  );
}
