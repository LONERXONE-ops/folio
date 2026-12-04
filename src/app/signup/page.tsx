import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";
import { getSupabaseConfig } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Sign up",
};

export default function SignupPage() {
  const { configured } = getSupabaseConfig();
  return <AuthForm mode="signup" supabaseConfigured={configured} />;
}
