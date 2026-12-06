import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { isDatabaseConfigured } from "@/lib/db";
import { isDevOnboardingMail } from "@/lib/email";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Request a password reset link for your Folio freelancer account.",
};

export default function ForgotPasswordPage() {
  return (
    <ForgotPasswordForm
      dbConfigured={isDatabaseConfigured()}
      devOnboardingMail={isDevOnboardingMail()}
    />
  );
}
