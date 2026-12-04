import crypto from "node:crypto";

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  configured: boolean;
}

export function getCloudinaryConfig(): CloudinaryConfig {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() ?? "";
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim() ?? "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() ?? "";
  const configured =
    cloudName.length > 0 &&
    apiKey.length > 0 &&
    apiSecret.length > 0 &&
    !cloudName.includes("your-cloud-name") &&
    !apiKey.includes("your-cloudinary");

  return { cloudName, apiKey, apiSecret, configured };
}

/**
 * Computes Cloudinary SHA-1 signature server-side via node:crypto.
 * CLOUDINARY_API_SECRET never leaves the server.
 */
export function signCloudinaryParams(
  params: Record<string, string | number>,
  apiSecret: string
): string {
  const toSign = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== "")
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");

  return crypto
    .createHash("sha1")
    .update(`${toSign}${apiSecret}`)
    .digest("hex");
}

export function buildSignedUploadPayload(input: {
  profileId: string;
  folder: "avatar" | "covers" | "gallery" | "cv" | "posters";
  resourceType: "image" | "video" | "raw";
}) {
  const cfg = getCloudinaryConfig();
  if (!cfg.configured) {
    return null;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `folio/${input.profileId}/${input.folder}`;
  const paramsToSign: Record<string, string | number> = {
    folder,
    timestamp,
  };
  const signature = signCloudinaryParams(paramsToSign, cfg.apiSecret);

  return {
    cloudName: cfg.cloudName,
    apiKey: cfg.apiKey,
    timestamp,
    folder,
    signature,
    resourceType: input.resourceType,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cfg.cloudName}/${input.resourceType}/upload`,
  };
}

export async function destroyCloudinaryAsset(
  publicId: string | null | undefined,
  resourceType: "image" | "video" | "raw" = "image"
): Promise<void> {
  if (!publicId) return;
  const cfg = getCloudinaryConfig();
  if (!cfg.configured) return;

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams(
    { public_id: publicId, timestamp },
    cfg.apiSecret
  );

  const form = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: cfg.apiKey,
    signature,
  });

  try {
    await fetch(
      `https://api.cloudinary.com/v1_1/${cfg.cloudName}/${resourceType}/destroy`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      }
    );
  } catch {
    // Non-fatal: never block DB cleanup if Cloudinary network fails
  }
}

export async function uploadBufferToCloudinary(input: {
  profileId: string;
  folder: "avatar" | "covers" | "gallery" | "mcp" | "posters";
  buffer: ArrayBuffer | Uint8Array;
  contentType: string;
  resourceType?: "image" | "video" | "raw";
}): Promise<{
  url: string;
  public_id: string;
  width: number | null;
  height: number | null;
  duration?: number | null;
  bytes?: number | null;
}> {
  const cfg = getCloudinaryConfig();
  if (!cfg.configured) {
    throw new Error(
      "Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET."
    );
  }

  const resourceType: "image" | "video" | "raw" =
    input.resourceType ??
    (input.contentType.startsWith("image/")
      ? "image"
      : input.contentType.startsWith("video/") || input.contentType.startsWith("audio/")
        ? "video"
        : "raw");
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `folio/${input.profileId}/${input.folder}`;
  const signature = signCloudinaryParams({ folder, timestamp }, cfg.apiSecret);

  const rawBuffer =
    input.buffer instanceof Uint8Array
      ? Buffer.from(input.buffer.buffer, input.buffer.byteOffset, input.buffer.byteLength)
      : Buffer.from(input.buffer);
  const base64 = rawBuffer.toString("base64");
  const dataUri = `data:${input.contentType};base64,${base64}`;

  const formData = new FormData();
  formData.append("file", dataUri);
  formData.append("api_key", cfg.apiKey);
  formData.append("timestamp", String(timestamp));
  formData.append("folder", folder);
  formData.append("signature", signature);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cfg.cloudName}/${resourceType}/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  const json = (await res.json()) as {
    secure_url?: string;
    public_id?: string;
    width?: number;
    height?: number;
    duration?: number;
    bytes?: number;
    error?: { message?: string };
  };

  if (!res.ok || !json.secure_url || !json.public_id) {
    throw new Error(json.error?.message || "Cloudinary upload failed.");
  }

  return {
    url: json.secure_url,
    public_id: json.public_id,
    width: typeof json.width === "number" ? json.width : null,
    height: typeof json.height === "number" ? json.height : null,
    duration: typeof json.duration === "number" ? Math.round(json.duration) : null,
    bytes: typeof json.bytes === "number" ? json.bytes : null,
  };
}
