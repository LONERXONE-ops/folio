import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { getDb, isDatabaseConfigured } from "@/lib/db";
import {
  sendAccountVerificationEmail,
  sendChangeEmailVerificationMail,
  sendPasswordResetEmail,
} from "@/lib/email";

export function isGoogleAuthEnabled(): boolean {
  const id = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
  const secret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
  return id.length > 0 && secret.length > 0;
}

function getAuthSecret(): string {
  return (
    process.env.BETTER_AUTH_SECRET?.trim() ||
    "folio-dev-fallback-secret-replace-in-production-32ch"
  );
}

function getBaseUrl(): string {
  return (
    process.env.BETTER_AUTH_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");
}

const globalForAuth = globalThis as unknown as {
  __folioAuth?: ReturnType<typeof createAuthInstance>;
};

function createAuthInstance() {
  const googleEnabled = isGoogleAuthEnabled();

  return betterAuth({
    secret: getAuthSecret(),
    baseURL: getBaseUrl(),
    database: {
      db: getDb(),
      type: "postgres",
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      autoSignIn: true,
      requireEmailVerification: false,
      async sendResetPassword({ user, url }) {
        await sendPasswordResetEmail({
          toEmail: user.email,
          name: user.name,
          url,
        });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      async sendVerificationEmail({ user, url }) {
        await sendAccountVerificationEmail({
          toEmail: user.email,
          name: user.name,
          url,
        });
      },
    },
    user: {
      changeEmail: {
        enabled: true,
        async sendChangeEmailConfirmation({ user, newEmail, url }) {
          await sendChangeEmailVerificationMail({
            toEmail: user.email,
            newEmail,
            name: user.name,
            url,
          });
        },
      },
    },
    ...(googleEnabled
      ? {
          socialProviders: {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID!.trim(),
              clientSecret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
            },
          },
        }
      : {}),
    plugins: [nextCookies()],
  });
}

export function getAuth() {
  if (!isDatabaseConfigured()) {
    return null;
  }
  if (!globalForAuth.__folioAuth) {
    globalForAuth.__folioAuth = createAuthInstance();
  }
  return globalForAuth.__folioAuth;
}
