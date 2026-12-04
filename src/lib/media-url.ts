export type CloudinaryVariant = "avatar" | "thumb" | "gallery" | "og";

const TRANSFORMS: Record<CloudinaryVariant, string> = {
  avatar: "c_fill,g_face,w_256,h_256,f_auto,q_auto",
  thumb: "c_fill,w_760,h_480,f_auto,q_auto",
  gallery: "c_limit,w_1600,f_auto,q_auto",
  og: "c_fill,w_1200,h_630,f_auto,q_auto",
};

/**
 * Injects responsive Cloudinary transformation parameters into Cloudinary image URLs.
 * Non-Cloudinary URLs or PDFs pass through unchanged.
 */
export function getCloudinaryUrl(
  url: string | null | undefined,
  variant: CloudinaryVariant
): string | null {
  if (!url) return null;
  if (!url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) {
    return url;
  }
  const transform = TRANSFORMS[variant];
  return url.replace("/image/upload/", `/image/upload/${transform}/`);
}
