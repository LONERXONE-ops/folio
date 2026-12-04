import { Resend } from "resend";
import { getSiteUrl } from "@/lib/utils";

export async function sendNewInquiryEmail(input: {
  toEmail: string;
  freelancerName: string;
  senderName: string;
  senderEmail: string;
  body: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey || apiKey.includes("your_resend_api_key")) {
    return;
  }

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() || "Folio <onboarding@resend.dev>";
  const inboxUrl = `${getSiteUrl()}/dashboard/inbox`;

  try {
    const resend = new Resend(apiKey);
    await resend.emails.send({
      from,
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
