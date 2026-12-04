export type CloudinaryVariant = "avatar" | "thumb" | "gallery" | "og" | "blur";

const TRANSFORMS: Record<CloudinaryVariant, string> = {
  avatar: "c_fill,g_face,w_256,h_256,f_auto,q_auto",
  thumb: "c_fill,w_760,h_480,f_auto,q_auto",
  gallery: "c_limit,w_1600,f_auto,q_auto",
  og: "c_fill,w_1200,h_630,f_auto,q_auto",
  blur: "c_fill,w_48,e_blur:800,q_auto:low,f_auto",
};

/**
 * Injects responsive Cloudinary transformation parameters into Cloudinary image URLs.
 * Preserves GIF animation and never transforms SVGs or non-Cloudinary URLs.
 */
export function getCloudinaryUrl(
  url: string | null | undefined,
  variant: CloudinaryVariant
): string | null {
  if (!url) return null;
  if (!url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) {
    return url;
  }
  const clean = url.split("?")[0]?.toLowerCase() ?? "";
  if (clean.endsWith(".svg")) {
    return url;
  }
  // Keep animated GIFs crisp without stripping frames
  if (clean.endsWith(".gif") && variant !== "blur") {
    const gifTransform =
      variant === "thumb" ? "c_fill,w_760,h_480,q_auto" : "c_limit,w_1400,q_auto";
    return url.replace("/image/upload/", `/image/upload/${gifTransform}/`);
  }
  const transform = TRANSFORMS[variant];
  return url.replace("/image/upload/", `/image/upload/${transform}/`);
}

/**
 * Returns a Cloudinary transcoded video delivery URL (f_auto,q_auto,vc_auto).
 */
export function getCloudinaryVideoUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (!url.includes("res.cloudinary.com") || !url.includes("/video/upload/")) {
    return url;
  }
  return url.replace("/video/upload/", "/video/upload/f_auto,q_auto,vc_auto/");
}

/**
 * Derives an automatic poster frame (.jpg) from a Cloudinary uploaded video URL.
 */
export function getCloudinaryVideoPosterUrl(
  url: string | null | undefined
): string | null {
  if (!url) return null;
  if (!url.includes("res.cloudinary.com") || !url.includes("/video/upload/")) {
    return null;
  }
  const transformed = url.replace(
    "/video/upload/",
    "/video/upload/so_1,c_fill,w_1280,h_720,q_auto,f_jpg/"
  );
  return transformed.replace(/\.(mp4|webm|mov|mkv)(\?.*)?$/i, ".jpg");
}

/**
 * Derives a page-1 JPG thumbnail when a PDF is hosted under Cloudinary /image/upload/.
 */
export function getCloudinaryPdfThumbnailUrl(
  url: string | null | undefined
): string | null {
  if (!url) return null;
  if (!url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) {
    return null;
  }
  return url
    .replace("/image/upload/", "/image/upload/pg_1,c_fill,w_640,h_820,f_jpg,q_auto/")
    .replace(/\.pdf(\?.*)?$/i, ".jpg");
}
