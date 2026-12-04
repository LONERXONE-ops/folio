const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const ALLOWED_ALL_TYPES = new Set([...ALLOWED_IMAGE_TYPES, "application/pdf"]);

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface UploadedMediaResult {
  url: string;
  public_id: string;
  width: number | null;
  height: number | null;
}

/**
 * Compresses large raster images in-browser via Canvas before signed Cloudinary upload
 * so portfolio pages stay fast and within upload limits.
 */
async function compressImageIfNeeded(file: File, maxWidth = 1600): Promise<File> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return file;
  }
  if (typeof window === "undefined") return file;

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const width = Math.round(img.width * scale);
      const height = Math.round(img.height * scale);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, "");
          resolve(new File([blob], `${baseName}.webp`, { type: "image/webp" }));
        },
        "image/webp",
        0.84
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

/**
 * Performs a signed direct-to-Cloudinary upload:
 * 1. Requests a short-lived SHA-1 signature from /api/media/signature (per-user folder)
 * 2. Uploads directly to Cloudinary with api_key + signature (API secret never touches browser)
 * 3. Returns secure_url, public_id, width, and height
 */
export async function uploadCompressedImage(
  file: File,
  folder: "avatar" | "covers" | "gallery" | "cv" = "gallery"
): Promise<UploadedMediaResult> {
  if (!ALLOWED_ALL_TYPES.has(file.type)) {
    throw new Error("Unsupported file type. Upload JPG, PNG, WebP, AVIF, or PDF.");
  }

  if (file.size > MAX_FILE_BYTES) {
    throw new Error("File is too large. Maximum size is 5 MB.");
  }

  const prepared =
    file.type === "application/pdf"
      ? file
      : await compressImageIfNeeded(file, folder === "avatar" ? 512 : 1600);

  const sigRes = await fetch("/api/media/signature", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      folder,
      mimeType: prepared.type,
      fileSize: prepared.size,
    }),
  });

  const sigData = (await sigRes.json()) as {
    uploadUrl?: string;
    apiKey?: string;
    timestamp?: number;
    folder?: string;
    signature?: string;
    error?: string;
  };

  if (
    !sigRes.ok ||
    !sigData.uploadUrl ||
    !sigData.apiKey ||
    !sigData.signature ||
    !sigData.folder ||
    !sigData.timestamp
  ) {
    throw new Error(sigData.error ?? "Could not authorize media upload.");
  }

  const formData = new FormData();
  formData.append("file", prepared);
  formData.append("api_key", sigData.apiKey);
  formData.append("timestamp", String(sigData.timestamp));
  formData.append("folder", sigData.folder);
  formData.append("signature", sigData.signature);

  const uploadRes = await fetch(sigData.uploadUrl, {
    method: "POST",
    body: formData,
  });

  const uploaded = (await uploadRes.json()) as {
    secure_url?: string;
    public_id?: string;
    width?: number;
    height?: number;
    error?: { message?: string };
  };

  if (!uploadRes.ok || !uploaded.secure_url || !uploaded.public_id) {
    throw new Error(uploaded.error?.message ?? "Cloudinary upload failed.");
  }

  return {
    url: uploaded.secure_url,
    public_id: uploaded.public_id,
    width: typeof uploaded.width === "number" ? uploaded.width : null,
    height: typeof uploaded.height === "number" ? uploaded.height : null,
  };
}
