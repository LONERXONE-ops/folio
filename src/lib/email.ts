import { Resend } from "resend";
import { getSiteUrl } from "@/lib/utils";

export function isDevOnboardingMail(): boolean {
  const isDev = process.env.NODE_ENV !== "production";
  const from = process.env.MAIL_FROM?.trim() || "onboarding@resend.dev";
  return isDev && from.includes("onboarding@resend.dev");
}

function getResendClient(): { resend: Resend; from: string } | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey || apiKey.includes("your_resend_api_key")) {
    return null;
  }
  const from =
    process.env.MAIL_FROM?.trim() || "Folio <onboarding@resend.dev>";
  return { resend: new Resend(apiKey), from };
}

export async function sendNewInquiryEmail(input: {
  toEmail: string;
  freelancerName: string;
  senderName: string;
  senderEmail: string;
  body: string;
}): Promise<void> {
  const client = getResendClient();
  if (!client) return;

  const inboxUrl = `${getSiteUrl()}/dashboard/inbox`;

  try {
    await client.resend.emails.send({
      from: client.from,
      to: input.toEmail,
      replyTo: input.senderEmail,
      subject: `New Folio inquiry from ${input.senderName}`,
      text: [
        `Hi ${input.freelancerName},`,
        "",
        `${input.senderName} (${input.senderEmail}) sent you a message through your Folio portfolio:`,
        "",
        input.body,
        "",
        `Open your inbox: ${inboxUrl}`,
      ].join("\n"),
    });
  } catch {
    // Email failures must never block saving the inquiry to the database.
  }
}

export async function sendPasswordResetEmail(input: {
  toEmail: string;
  name: string;
  url: string;
}): Promise<void> {
  if (process.env.NODE_ENV !== "production") {
    console.info(
      `[folio:dev-mail] Password reset link for ${input.toEmail}: ${input.url}`
    );
  }
  const client = getResendClient();
  if (!client) return;

  try {
    await client.resend.emails.send({
      from: client.from,
      to: input.toEmail,
      subject: "Reset your Folio password",
      text: [
        `Hi ${input.name || "there"},`,
        "",
        "We received a request to reset the password for your Folio account.",
        "Use the link below to choose a new password:",
        "",
        input.url,
        "",
        "If you didn't request this, you can safely ignore this email.",
      ].join("\n"),
    });
  } catch {
    // Non-fatal
  }
}

export async function sendAccountVerificationEmail(input: {
  toEmail: string;
  name: string;
  url: string;
}): Promise<void> {
  if (process.env.NODE_ENV !== "production") {
    console.info(
      `[folio:dev-mail] Verification link for ${input.toEmail}: ${input.url}`
    );
  }
  const client = getResendClient();
  if (!client) return;

  try {
    await client.resend.emails.send({
      from: client.from,
      to: input.toEmail,
      subject: "Verify your Folio email address",
      text: [
        `Hi ${input.name || "there"},`,
        "",
        "Welcome to Folio! Confirm your email address by clicking the link below:",
        "",
        input.url,
        "",
        "Once verified, your account recovery and notifications are all set.",
      ].join("\n"),
    });
  } catch {
    // Non-fatal
  }
}

export async function sendChangeEmailVerificationMail(input: {
  toEmail: string;
  newEmail: string;
  name: string;
  url: string;
}): Promise<void> {
  const client = getResendClient();
  if (!client) return;

  try {
    await client.resend.emails.send({
      from: client.from,
      to: input.toEmail,
      subject: "Confirm your new Folio email address",
      text: [
        `Hi ${input.name || "there"},`,
        "",
        `You requested to change your Folio account email to ${input.newEmail}.`,
        "Confirm this change using the link below:",
        "",
        input.url,
        "",
        "If you didn't request this change, you can safely ignore this email.",
      ].join("\n"),
    });
  } catch {
    // Non-fatal
  }
}
