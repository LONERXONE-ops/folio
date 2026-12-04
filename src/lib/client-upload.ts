import {
  detectKindFromFile,
  formatBytes,
  KIND_SIZE_LIMITS,
  MAX_GLOBAL_UPLOAD_BYTES,
} from "@/lib/media/kinds";
import type { MediaKind } from "@/types/folio";

const COMPRESSIBLE_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export interface UploadedMediaResult {
  url: string;
  public_id: string;
  width: number | null;
  height: number | null;
  duration_seconds: number | null;
  size_bytes: number;
  mime_type: string;
  kind: MediaKind;
}

/**
 * Validates SVG text client-side to immediately block SVGs containing scripts or
 * active event handlers before uploading.
 */
async function assertSafeSvgFile(file: File): Promise<void> {
  const text = await file.text();
  const unsafe = [
    /<script[\s>]/i,
    /<foreignObject[\s>]/i,
    /<iframe[\s>]/i,
    /<object[\s>]/i,
    /<embed[\s>]/i,
    /\bon[a-z]+\s*=/i,
    /javascript\s*:/i,
    /vbscript\s*:/i,
  ];
  if (unsafe.some((rx) => rx.test(text))) {
    throw new Error(
      "This SVG contains scripts or active event handlers and cannot be uploaded."
    );
  }
}

/**
 * Validates Lottie JSON structure so arbitrary broken JSON isn't uploaded as Lottie.
 */
async function validateLottieFile(file: File): Promise<void> {
  const text = await file.text();
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.layers)) {
      throw new Error("Invalid Lottie JSON: missing animation layers.");
    }
  } catch (err) {
    throw new Error(
      err instanceof Error && err.message.includes("Lottie")
        ? err.message
        : "Invalid JSON file. Upload a valid Lottie .json animation."
    );
  }
}

/**
 * Compresses large static raster images in-browser via Canvas before signed
 * Cloudinary upload. Skips animated GIFs, SVGs, videos, audio, and raw files.
 */
async function compressImageIfNeeded(file: File, maxWidth = 1600): Promise<File> {
  if (!COMPRESSIBLE_IMAGE_TYPES.has(file.type)) {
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

function uploadWithProgress(
  url: string,
  formData: FormData,
  onProgress?: (percent: number) => void
): Promise<{
  secure_url?: string;
  public_id?: string;
  width?: number;
  height?: number;
  duration?: number;
  bytes?: number;
  error?: { message?: string };
}> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };
    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || "{}") as {
          secure_url?: string;
          public_id?: string;
          width?: number;
          height?: number;
          duration?: number;
          bytes?: number;
          error?: { message?: string };
        };
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress?.(100);
          resolve(parsed);
        } else {
          reject(
            new Error(parsed.error?.message ?? `Upload failed (HTTP ${xhr.status}).`)
          );
        }
      } catch {
        reject(new Error(`Upload failed (HTTP ${xhr.status}).`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error while uploading file."));
    xhr.onabort = () => reject(new Error("Upload cancelled."));
    xhr.send(formData);
  });
}

/**
 * Unified signed direct-to-Cloudinary upload supporting all freelancer media kinds
 * up to 50 MB, with real XHR upload progress and client pre-checks.
 */
export async function uploadProjectMediaFile(
  file: File,
  options: {
    folder?: "avatar" | "covers" | "gallery" | "cv" | "posters";
    kind?: "image" | "video" | "audio" | "pdf" | "model3d" | "lottie" | "file";
    onProgress?: (percent: number) => void;
  } = {}
): Promise<UploadedMediaResult> {
  const folder = options.folder ?? "gallery";
  const resolvedKind =
    options.kind ?? detectKindFromFile(file.name, file.type);

  const limit = Math.min(KIND_SIZE_LIMITS[resolvedKind], MAX_GLOBAL_UPLOAD_BYTES);
  if (file.size > limit) {
    throw new Error(
      `File is too large (${formatBytes(file.size)}). Max for ${resolvedKind} is ${formatBytes(limit)}.`
    );
  }

  if (
    resolvedKind === "image" &&
    (file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg"))
  ) {
    await assertSafeSvgFile(file);
  }

  if (resolvedKind === "lottie") {
    await validateLottieFile(file);
  }

  const prepared =
    resolvedKind === "image"
      ? await compressImageIfNeeded(file, folder === "avatar" ? 512 : 1600)
      : file;

  const sigRes = await fetch("/api/media/signature", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      folder,
      kind: resolvedKind,
      fileName: prepared.name,
      mimeType: prepared.type || "application/octet-stream",
      fileSize: prepared.size,
    }),
  });

  const sigData = (await sigRes.json()) as {
    uploadUrl?: string;
    apiKey?: string;
    timestamp?: number;
    folder?: string;
    signature?: string;
    kind?: MediaKind;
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

  const uploaded = await uploadWithProgress(
    sigData.uploadUrl,
    formData,
    options.onProgress
  );

  if (!uploaded.secure_url || !uploaded.public_id) {
    throw new Error(uploaded.error?.message ?? "Upload failed.");
  }

  return {
    url: uploaded.secure_url,
    public_id: uploaded.public_id,
    width: typeof uploaded.width === "number" ? uploaded.width : null,
    height: typeof uploaded.height === "number" ? uploaded.height : null,
    duration_seconds:
      typeof uploaded.duration === "number" ? Math.round(uploaded.duration) : null,
    size_bytes: typeof uploaded.bytes === "number" ? uploaded.bytes : prepared.size,
    mime_type: prepared.type || "application/octet-stream",
    kind: sigData.kind ?? resolvedKind,
  };
}

/**
 * Backwards-compatible wrapper used by Avatar, Cover, and CV upload controls.
 */
export async function uploadCompressedImage(
  file: File,
  folder: "avatar" | "covers" | "gallery" | "cv" | "posters" = "gallery"
): Promise<UploadedMediaResult> {
  return uploadProjectMediaFile(file, { folder });
}
