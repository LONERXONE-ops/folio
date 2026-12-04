import type { MediaKind, MediaProvider } from "@/types/folio";

export const MEDIA_KINDS: readonly MediaKind[] = [
  "image",
  "video",
  "audio",
  "pdf",
  "model3d",
  "lottie",
  "embed",
  "code",
  "link",
  "file",
] as const;

export const MEDIA_PROVIDERS: readonly MediaProvider[] = [
  "youtube",
  "vimeo",
  "loom",
  "spotify",
  "soundcloud",
  "figma",
  "codepen",
  "behance",
  "googleslides",
  "cloudinary",
  "other",
] as const;

export const EMBED_PROVIDERS: readonly MediaProvider[] = [
  "youtube",
  "vimeo",
  "loom",
  "spotify",
  "soundcloud",
  "figma",
  "codepen",
  "behance",
  "googleslides",
] as const;

export const MAX_GLOBAL_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

export const KIND_SIZE_LIMITS: Record<MediaKind, number> = {
  image: 15 * 1024 * 1024, // 15 MB
  video: 50 * 1024 * 1024, // 50 MB
  audio: 30 * 1024 * 1024, // 30 MB
  pdf: 25 * 1024 * 1024, // 25 MB
  model3d: 50 * 1024 * 1024, // 50 MB
  lottie: 5 * 1024 * 1024, // 5 MB
  embed: 0,
  code: 0,
  link: 0,
  file: 50 * 1024 * 1024, // 50 MB
};

export const KIND_LABELS: Record<MediaKind, string> = {
  image: "Image",
  video: "Video",
  audio: "Audio",
  pdf: "PDF",
  model3d: "3D Model",
  lottie: "Lottie",
  embed: "Embed",
  code: "Code",
  link: "Link",
  file: "File",
};

export const PROVIDER_LABELS: Record<MediaProvider, string> = {
  youtube: "YouTube",
  vimeo: "Vimeo",
  loom: "Loom",
  spotify: "Spotify",
  soundcloud: "SoundCloud",
  figma: "Figma",
  codepen: "CodePen",
  behance: "Behance",
  googleslides: "Google Slides",
  cloudinary: "Cloudinary",
  other: "Web",
};

export const ALLOWED_UPLOAD_MIME_TYPES: Record<
  "image" | "video" | "audio" | "pdf" | "model3d" | "lottie" | "file",
  readonly string[]
> = {
  image: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
    "image/gif",
    "image/svg+xml",
  ],
  video: ["video/mp4", "video/webm", "video/quicktime"],
  audio: [
    "audio/mpeg",
    "audio/mp3",
    "audio/wav",
    "audio/x-wav",
    "audio/mp4",
    "audio/x-m4a",
    "audio/m4a",
    "audio/ogg",
  ],
  pdf: ["application/pdf"],
  model3d: ["model/gltf-binary", "model/gltf+json", "application/octet-stream"],
  lottie: ["application/json"],
  file: [
    "application/zip",
    "application/x-zip-compressed",
    "application/octet-stream",
    "image/vnd.adobe.photoshop",
    "application/postscript",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/msword",
    "application/vnd.ms-powerpoint",
    "application/vnd.ms-excel",
    "application/x-rar-compressed",
    "application/x-7z-compressed",
    "application/gzip",
    "text/plain",
    "text/csv",
  ],
};

export const FILE_EXTENSIONS_BY_KIND: Record<
  "image" | "video" | "audio" | "pdf" | "model3d" | "lottie" | "file",
  readonly string[]
> = {
  image: ["jpg", "jpeg", "png", "webp", "avif", "gif", "svg"],
  video: ["mp4", "webm", "mov"],
  audio: ["mp3", "wav", "m4a", "ogg"],
  pdf: ["pdf"],
  model3d: ["glb", "gltf"],
  lottie: ["json"],
  file: [
    "zip",
    "psd",
    "ai",
    "fig",
    "sketch",
    "xd",
    "docx",
    "pptx",
    "xlsx",
    "doc",
    "ppt",
    "xls",
    "rar",
    "7z",
    "tar",
    "gz",
    "csv",
    "txt",
    "epub",
    "ttf",
    "otf",
    "woff2",
  ],
};

export function getFileExtension(nameOrUrl: string): string {
  const clean = nameOrUrl.split("?")[0]?.split("#")[0] ?? "";
  const lastDot = clean.lastIndexOf(".");
  if (lastDot < 0) return "";
  return clean.slice(lastDot + 1).toLowerCase();
}

export function detectKindFromFile(
  fileName: string,
  mimeType: string
): "image" | "video" | "audio" | "pdf" | "model3d" | "lottie" | "file" {
  const ext = getFileExtension(fileName);
  const mime = mimeType.toLowerCase().split(";")[0]?.trim() ?? "";

  if (ext === "glb" || ext === "gltf" || mime === "model/gltf-binary" || mime === "model/gltf+json") {
    return "model3d";
  }
  if (ext === "json" || mime === "application/json") {
    return "lottie";
  }
  if (ext === "pdf" || mime === "application/pdf") {
    return "pdf";
  }
  if (FILE_EXTENSIONS_BY_KIND.image.includes(ext) || mime.startsWith("image/")) {
    if (ext === "psd" || mime === "image/vnd.adobe.photoshop") return "file";
    return "image";
  }
  if (FILE_EXTENSIONS_BY_KIND.video.includes(ext) || mime.startsWith("video/")) {
    return "video";
  }
  if (FILE_EXTENSIONS_BY_KIND.audio.includes(ext) || mime.startsWith("audio/")) {
    return "audio";
  }
  return "file";
}

export function getCloudinaryResourceType(
  kind: MediaKind
): "image" | "video" | "raw" {
  if (kind === "image") return "image";
  if (kind === "video" || kind === "audio") return "video";
  return "raw";
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "";
  const units = ["B", "KB", "MB", "GB"];
  let val = bytes;
  let i = 0;
  while (val >= 1024 && i < units.length - 1) {
    val /= 1024;
    i++;
  }
  return `${val >= 10 || i === 0 ? Math.round(val) : val.toFixed(1)} ${units[i]}`;
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || !Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Strips raw HTML tags and non-printable control characters from user-supplied
 * captions, alt text, and transcripts.
 */
export function sanitizeMediaText(input: string | null | undefined, maxLen = 4000): string {
  if (!input) return "";
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

export interface ParsedEmbed {
  provider: MediaProvider;
  embedId: string;
  embedUrl: string;
  posterUrl?: string;
  aspectRatio: "video" | "audio" | "tall" | "slides";
}

/**
 * Pure allowlisted embed parser. Never accepts raw iframe/HTML from users.
 * Extracts strictly validated IDs for our 9 supported embed providers.
 */
export function parseEmbedUrl(rawUrl: string): ParsedEmbed | null {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.includes("<") || trimmed.includes(">")) {
    return null;
  }

  let u: URL;
  try {
    u = new URL(trimmed);
  } catch {
    return null;
  }

  if (u.protocol !== "https:" && u.protocol !== "http:") {
    return null;
  }

  const host = u.hostname.replace(/^www\./, "").toLowerCase();
  const path = u.pathname.replace(/\/+$/, "");

  // 1. YouTube
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtu.be" || host === "youtube-nocookie.com") {
    let id = "";
    if (host === "youtu.be") {
      id = path.split("/").filter(Boolean)[0] ?? "";
    } else if (path.startsWith("/shorts/")) {
      id = path.split("/")[2] ?? "";
    } else if (path.startsWith("/embed/")) {
      id = path.split("/")[2] ?? "";
    } else {
      id = u.searchParams.get("v") ?? "";
    }
    if (/^[a-zA-Z0-9_-]{11}$/.test(id)) {
      return {
        provider: "youtube",
        embedId: id,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
        posterUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        aspectRatio: "video",
      };
    }
  }

  // 2. Vimeo
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const match = path.match(/\/(?:video\/)?(\d{5,15})$/);
    if (match?.[1]) {
      const id = match[1];
      return {
        provider: "vimeo",
        embedId: id,
        embedUrl: `https://player.vimeo.com/video/${id}?dnt=1`,
        aspectRatio: "video",
      };
    }
  }

  // 3. Loom
  if (host === "loom.com") {
    const match = path.match(/^\/(?:share|embed)\/([a-fA-F0-9]{16,40})$/);
    if (match?.[1]) {
      const id = match[1];
      return {
        provider: "loom",
        embedId: id,
        embedUrl: `https://www.loom.com/embed/${id}`,
        aspectRatio: "video",
      };
    }
  }

  // 4. Spotify
  if (host === "open.spotify.com") {
    const match = path.match(/^\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|album|playlist|episode|show)\/([a-zA-Z0-9]{10,32})$/);
    if (match?.[1] && match?.[2]) {
      const embedId = `${match[1]}/${match[2]}`;
      return {
        provider: "spotify",
        embedId,
        embedUrl: `https://open.spotify.com/embed/${embedId}?utm_source=generator`,
        aspectRatio: match[1] === "track" || match[1] === "episode" ? "audio" : "tall",
      };
    }
  }

  // 5. SoundCloud
  if (host === "soundcloud.com" || host === "m.soundcloud.com") {
    const segments = path.split("/").filter(Boolean);
    if (
      segments.length >= 2 &&
      segments.every((seg) => /^[a-zA-Z0-9._-]+$/.test(seg))
    ) {
      const embedId = segments.slice(0, 3).join("/");
      const canonical = `https://soundcloud.com/${embedId}`;
      return {
        provider: "soundcloud",
        embedId,
        embedUrl: `https://w.soundcloud.com/player/?url=${encodeURIComponent(canonical)}&color=%23FF5A36&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false`,
        aspectRatio: "audio",
      };
    }
  }

  // 6. Figma
  if (host === "figma.com") {
    const match = path.match(/^\/(file|design|proto|board|slides)\/([a-zA-Z0-9_-]{8,64})(?:\/.*)?$/);
    if (match?.[1] && match?.[2]) {
      const embedId = `${match[1]}/${match[2]}`;
      const canonical = `https://www.figma.com/${embedId}`;
      return {
        provider: "figma",
        embedId,
        embedUrl: `https://www.figma.com/embed?embed_host=folio&url=${encodeURIComponent(canonical)}`,
        aspectRatio: "tall",
      };
    }
  }

  // 7. CodePen
  if (host === "codepen.io") {
    const match = path.match(/^\/([a-zA-Z0-9_-]{1,50})\/(?:pen|embed|full)\/([a-zA-Z0-9]{4,20})$/);
    if (match?.[1] && match?.[2]) {
      const embedId = `${match[1]}/${match[2]}`;
      return {
        provider: "codepen",
        embedId,
        embedUrl: `https://codepen.io/${match[1]}/embed/${match[2]}?default-tab=result&theme-id=dark`,
        aspectRatio: "tall",
      };
    }
  }

  // 8. Behance
  if (host === "behance.net") {
    const match = path.match(/^\/(?:gallery|embed\/project)\/(\d{4,16})(?:\/.*)?$/);
    if (match?.[1]) {
      const id = match[1];
      return {
        provider: "behance",
        embedId: id,
        embedUrl: `https://www.behance.net/embed/project/${id}?ilo0=1`,
        aspectRatio: "tall",
      };
    }
  }

  // 9. Google Slides
  if (host === "docs.google.com") {
    const match = path.match(/^\/presentation\/d\/([a-zA-Z0-9_-]{16,80})(?:\/.*)?$/);
    if (match?.[1]) {
      const id = match[1];
      return {
        provider: "googleslides",
        embedId: id,
        embedUrl: `https://docs.google.com/presentation/d/${id}/embed?start=false&loop=false&delayms=3000`,
        aspectRatio: "slides",
      };
    }
  }

  return null;
}

/**
 * Reconstructs a strict allowlisted embed URL solely from (provider, embedId).
 * Prevents storing or rendering arbitrary user-crafted iframe URLs.
 */
export function buildEmbedUrlFromParts(
  provider: MediaProvider | null | undefined,
  embedId: string | null | undefined
): ParsedEmbed | null {
  if (!provider || !embedId) return null;
  const id = embedId.trim();
  if (!id || id.includes("<") || id.includes(">") || id.includes("javascript:")) {
    return null;
  }

  switch (provider) {
    case "youtube":
      return parseEmbedUrl(`https://www.youtube.com/watch?v=${id}`);
    case "vimeo":
      return parseEmbedUrl(`https://vimeo.com/${id}`);
    case "loom":
      return parseEmbedUrl(`https://www.loom.com/share/${id}`);
    case "spotify":
      return parseEmbedUrl(`https://open.spotify.com/${id}`);
    case "soundcloud":
      return parseEmbedUrl(`https://soundcloud.com/${id}`);
    case "figma":
      return parseEmbedUrl(`https://www.figma.com/${id}`);
    case "codepen": {
      const [user, pen] = id.split("/");
      if (!user || !pen) return null;
      return parseEmbedUrl(`https://codepen.io/${user}/pen/${pen}`);
    }
    case "behance":
      return parseEmbedUrl(`https://www.behance.net/gallery/${id}`);
    case "googleslides":
      return parseEmbedUrl(`https://docs.google.com/presentation/d/${id}/edit`);
    default:
      return null;
  }
}

export interface DetectedUrlTarget {
  kind: MediaKind;
  provider: MediaProvider;
  embedId?: string;
  embedUrl?: string;
  posterUrl?: string;
}

/**
 * Classifies a pasted URL into embed / image / video / audio / pdf / model3d / lottie / file / link.
 */
export function detectKindFromUrl(rawUrl: string): DetectedUrlTarget {
  const embed = parseEmbedUrl(rawUrl);
  if (embed) {
    return {
      kind: "embed",
      provider: embed.provider,
      embedId: embed.embedId,
      embedUrl: embed.embedUrl,
      posterUrl: embed.posterUrl,
    };
  }

  const ext = getFileExtension(rawUrl);
  const isCloudinary = rawUrl.includes("res.cloudinary.com");
  const provider: MediaProvider = isCloudinary ? "cloudinary" : "other";

  if (FILE_EXTENSIONS_BY_KIND.image.includes(ext)) return { kind: "image", provider };
  if (FILE_EXTENSIONS_BY_KIND.video.includes(ext)) return { kind: "video", provider };
  if (FILE_EXTENSIONS_BY_KIND.audio.includes(ext)) return { kind: "audio", provider };
  if (ext === "pdf") return { kind: "pdf", provider };
  if (ext === "glb" || ext === "gltf") return { kind: "model3d", provider };
  if (ext === "json" && rawUrl.toLowerCase().includes("lottie")) {
    return { kind: "lottie", provider };
  }
  if (FILE_EXTENSIONS_BY_KIND.file.includes(ext)) return { kind: "file", provider };

  return { kind: "link", provider };
}
