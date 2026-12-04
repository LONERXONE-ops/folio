const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Compresses large raster images in-browser via Canvas before uploading
 * to keep portfolio pages lightweight (Lighthouse 90+) and within storage limits.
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

export async function uploadCompressedImage(
  file: File,
  folder: "avatar" | "covers" | "gallery" = "gallery"
): Promise<{ url: string }> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("File is too large. Maximum size is 5 MB.");
  }

  const prepared =
    file.type === "application/pdf"
      ? file
      : await compressImageIfNeeded(file, folder === "avatar" ? 512 : 1600);

  const formData = new FormData();
  formData.append("file", prepared);
  formData.append("folder", folder);

  const res = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });

  const data = (await res.json()) as { url?: string; error?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.error ?? "Upload failed.");
  }
  return { url: data.url };
}
