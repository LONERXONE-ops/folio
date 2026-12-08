import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";
import { isDatabaseConfigured } from "@/lib/db";
import { isGoogleAuthEnabled } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Log in",
  description: "Sign in to your Folio dashboard to manage projects, buyer messages, and MCP tokens.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  return (
    <AuthForm
      mode="login"
      dbConfigured={isDatabaseConfigured()}
      googleEnabled={isGoogleAuthEnabled()}
      nextPath={params.next}
    />
  );
}
