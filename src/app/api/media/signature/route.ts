import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiAuth } from "@/lib/auth-guard";
import { buildSignedUploadPayload } from "@/lib/cloudinary";
import { checkRateLimit } from "@/lib/security";

const signatureRequestSchema = z.object({
  folder: z.enum(["avatar", "covers", "gallery", "cv"]).default("gallery"),
  mimeType: z.enum([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
    "application/pdf",
  ]),
  fileSize: z.number().int().positive().max(5 * 1024 * 1024, "File exceeds 5 MB limit"),
});

export async function POST(request: Request) {
  const auth = await getApiAuth();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Per-profile rate limit: 30 signed upload requests per 5 minutes
  const rate = checkRateLimit(
    `media:sig:${auth.profile.id}`,
    30,
    5 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Upload rate limit reached. Retry in ${rate.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = signatureRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid upload request." },
      { status: 400 }
    );
  }

  if (parsed.data.folder === "cv" && parsed.data.mimeType !== "application/pdf") {
    return NextResponse.json(
      { error: "CV uploads must be a PDF document." },
      { status: 400 }
    );
  }

  if (
    parsed.data.folder !== "gallery" &&
    parsed.data.folder !== "cv" &&
    parsed.data.mimeType === "application/pdf"
  ) {
    return NextResponse.json(
      { error: "Avatar and cover uploads must be images (JPG, PNG, WebP, or AVIF)." },
      { status: 400 }
    );
  }

  const resourceType = parsed.data.mimeType === "application/pdf" ? "raw" : "image";
  const payload = buildSignedUploadPayload({
    profileId: auth.profile.id,
    folder: parsed.data.folder,
    resourceType,
  });

  if (!payload) {
    return NextResponse.json(
      {
        error:
          "Cloudinary is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to .env.local.",
      },
      { status: 503 }
    );
  }

  return NextResponse.json(payload);
}
