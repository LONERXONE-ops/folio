import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiAuth } from "@/lib/auth-guard";
import { buildSignedUploadPayload } from "@/lib/cloudinary";
import { checkRateLimit } from "@/lib/security";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  detectKindFromFile,
  formatBytes,
  getCloudinaryResourceType,
  KIND_SIZE_LIMITS,
  MAX_GLOBAL_UPLOAD_BYTES,
} from "@/lib/media/kinds";

const uploadableKindSchema = z.enum([
  "image",
  "video",
  "audio",
  "pdf",
  "model3d",
  "lottie",
  "file",
]);

const signatureRequestSchema = z.object({
  folder: z.enum(["avatar", "covers", "gallery", "cv", "posters"]).default("gallery"),
  kind: uploadableKindSchema.optional(),
  fileName: z.string().trim().max(260).optional(),
  mimeType: z.string().trim().min(1).max(160),
  fileSize: z
    .number()
    .int()
    .positive()
    .max(MAX_GLOBAL_UPLOAD_BYTES, "File exceeds the 50 MB upload limit"),
});

export async function POST(request: Request) {
  const auth = await getApiAuth();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Per-profile rate limit: 40 signed upload requests per 5 minutes
  const rate = checkRateLimit(`media:sig:${auth.profile.id}`, 40, 5 * 60 * 1000);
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

  const normalizedMime = parsed.data.mimeType.toLowerCase().split(";")[0]?.trim() ?? "";
  const resolvedKind =
    parsed.data.kind ??
    detectKindFromFile(parsed.data.fileName ?? "", normalizedMime);

  // Enforce folder-specific constraints
  if (parsed.data.folder === "cv" && resolvedKind !== "pdf") {
    return NextResponse.json(
      { error: "CV uploads must be a PDF document." },
      { status: 400 }
    );
  }

  if (
    (parsed.data.folder === "avatar" ||
      parsed.data.folder === "covers" ||
      parsed.data.folder === "posters") &&
    resolvedKind !== "image"
  ) {
    return NextResponse.json(
      { error: "Avatar, cover, and poster uploads must be images." },
      { status: 400 }
    );
  }

  // Enforce per-kind size limit (up to 50 MB max)
  const limit = Math.min(KIND_SIZE_LIMITS[resolvedKind], MAX_GLOBAL_UPLOAD_BYTES);
  if (parsed.data.fileSize > limit) {
    return NextResponse.json(
      {
        error: `File exceeds the ${formatBytes(limit)} limit for ${resolvedKind} uploads.`,
      },
      { status: 400 }
    );
  }

  // Enforce MIME allowlist for non-generic file kinds
  const allowedMimes = ALLOWED_UPLOAD_MIME_TYPES[resolvedKind];
  if (
    resolvedKind !== "file" &&
    !allowedMimes.includes(normalizedMime) &&
    !(resolvedKind === "model3d" && normalizedMime === "")
  ) {
    return NextResponse.json(
      {
        error: `Unsupported file type (${normalizedMime || "unknown"}) for ${resolvedKind}.`,
      },
      { status: 400 }
    );
  }

  const resourceType = getCloudinaryResourceType(resolvedKind);
  const payload = buildSignedUploadPayload({
    profileId: auth.profile.id,
    folder: parsed.data.folder,
    resourceType,
  });

  if (!payload) {
    return NextResponse.json(
      {
        error:
          "Media storage is not configured yet. Add Cloudinary credentials to enable direct uploads.",
      },
      { status: 503 }
    );
  }

  return NextResponse.json({
    ...payload,
    kind: resolvedKind,
    maxBytes: limit,
  });
}
