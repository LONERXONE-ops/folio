import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";
import { isDatabaseConfigured } from "@/lib/db";
import { isGoogleAuthEnabled } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign up",
  description: "Create your free Folio portfolio and claim your personal freelance link in minutes.",
};

export default function SignupPage() {
  return (
    <AuthForm
      mode="signup"
      dbConfigured={isDatabaseConfigured()}
      googleEnabled={isGoogleAuthEnabled()}
    />
  );
}
