import { NextResponse } from "next/server";
import { contactMessageSchema } from "@/lib/validation";
import { checkRateLimit } from "@/lib/security";
import { getOptionalDb } from "@/lib/db";
import { createContactMessage } from "@/lib/services/portfolio";
import { sendNewInquiryEmail } from "@/lib/email";

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  const rate = checkRateLimit(`contact:${ip}`, 5, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Too many messages sent. Please wait ${rate.retryAfterSeconds}s and try again.`,
      },
      { status: 429 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = contactMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please check your form details." },
      { status: 400 }
    );
  }

  // Honeypot trap: silently accept bot submissions without writing to DB
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return NextResponse.json({ ok: true });
  }

  const db = getOptionalDb();
  if (!db) {
    return NextResponse.json(
      { error: "Contact inbox is unavailable until Neon DATABASE_URL is configured." },
      { status: 503 }
    );
  }

  const result = await createContactMessage(db, {
    username: parsed.data.username,
    sender_name: parsed.data.sender_name,
    sender_email: parsed.data.sender_email,
    body: parsed.data.body,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error ?? "Portfolio not found." },
      { status: 404 }
    );
  }

  if (result.ownerEmail) {
    await sendNewInquiryEmail({
      toEmail: result.ownerEmail,
      freelancerName: result.freelancerName || "there",
      senderName: parsed.data.sender_name,
      senderEmail: parsed.data.sender_email,
      body: parsed.data.body,
    });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
