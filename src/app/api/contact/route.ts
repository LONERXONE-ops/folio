import { NextResponse } from "next/server";
import { contactMessageSchema } from "@/lib/validation";
import { checkRateLimit } from "@/lib/security";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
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

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Contact inbox is unavailable until Supabase is configured." },
      { status: 503 }
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, display_name")
    .eq("username", parsed.data.username)
    .eq("onboarding_completed", true)
    .single();

  if (!profile) {
    return NextResponse.json({ error: "Portfolio not found." }, { status: 404 });
  }

  const { error: insertError } = await supabase.from("messages").insert({
    profile_id: profile.id,
    sender_name: parsed.data.sender_name,
    sender_email: parsed.data.sender_email,
    body: parsed.data.body,
  });

  if (insertError) {
    return NextResponse.json(
      { error: "Could not deliver your message right now." },
      { status: 500 }
    );
  }

  // Best-effort email notification via Resend
  const admin = createAdminSupabaseClient();
  if (admin) {
    const { data: userLookup } = await admin.auth.admin.getUserById(
      profile.id as string
    );
    const ownerEmail = userLookup.user?.email;
    if (ownerEmail) {
      await sendNewInquiryEmail({
        toEmail: ownerEmail,
        freelancerName: (profile.display_name as string) || "there",
        senderName: parsed.data.sender_name,
        senderEmail: parsed.data.sender_email,
        body: parsed.data.body,
      });
    }
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
