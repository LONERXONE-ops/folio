import dns from "node:dns/promises";
import net from "node:net";
import { getFileExtension } from "./kinds";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
  "metadata",
]);

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let num = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    num = (num << 8) | n;
  }
  return num >>> 0;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase();

  // IPv4-mapped IPv6 e.g. ::ffff:127.0.0.1
  if (clean.startsWith("::ffff:")) {
    const mapped = clean.slice(7);
    if (net.isIPv4(mapped)) {
      return isPrivateOrReservedIp(mapped);
    }
  }

  if (net.isIPv4(clean)) {
    const n = ipv4ToInt(clean);
    if (n === null) return true;
    const first = (n >>> 24) & 0xff;
    const second = (n >>> 16) & 0xff;
    if (first === 0) return true; // 0.0.0.0/8
    if (first === 10) return true; // 10.0.0.0/8
    if (first === 100 && second >= 64 && second <= 127) return true; // 100.64.0.0/10 CGNAT
    if (first === 127) return true; // 127.0.0.0/8 loopback
    if (first === 169 && second === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
    if (first === 172 && second >= 16 && second <= 31) return true; // 172.16.0.0/12
    if (first === 192 && second === 0 && ((n >>> 8) & 0xff) === 0) return true; // 192.0.0.0/24
    if (first === 192 && second === 0 && ((n >>> 8) & 0xff) === 2) return true; // TEST-NET-1
    if (first === 192 && second === 168) return true; // 192.168.0.0/16
    if (first === 198 && (second === 18 || second === 19)) return true; // Benchmark
    if (first >= 224) return true; // Multicast & reserved
    return false;
  }

  if (net.isIPv6(clean)) {
    if (clean === "::" || clean === "::1") return true;
    if (clean.startsWith("fc") || clean.startsWith("fd")) return true; // Unique local fc00::/7
    if (clean.startsWith("fe8") || clean.startsWith("fe9") || clean.startsWith("fea") || clean.startsWith("feb")) {
      return true; // Link-local fe80::/10
    }
    if (clean.startsWith("ff")) return true; // Multicast
    return false;
  }

  return true;
}

/**
 * Validates that a URL is strictly public HTTPS and does not resolve to any
 * loopback, link-local, or private network address (SSRF protection).
 */
export async function assertSafePublicHttpsUrl(rawUrl: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    throw new Error("Invalid URL format.");
  }

  if (url.protocol !== "https:") {
    throw new Error("Only https:// URLs are allowed.");
  }

  if (url.username || url.password) {
    throw new Error("Credentials in URLs are not allowed.");
  }

  const hostname = url.hostname.toLowerCase();
  if (
    !hostname ||
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".localhost")
  ) {
    throw new Error("Private or local network hosts are not allowed.");
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error("Private or reserved IP addresses are not allowed.");
    }
    return url;
  }

  let resolved: Array<{ address: string }>;
  try {
    resolved = await dns.lookup(hostname, { all: true });
  } catch {
    throw new Error("Could not resolve target hostname.");
  }

  if (!resolved.length) {
    throw new Error("Could not resolve target hostname.");
  }

  for (const record of resolved) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error("Target URL resolves to a private network address.");
    }
  }

  return url;
}

/**
 * Fetches a public HTTPS URL with SSRF re-validation on redirects, strict timeout,
 * and streaming byte cap.
 */
export async function safeFetchPublicUrl(
  rawUrl: string,
  options: { timeoutMs?: number; maxBytes?: number; accept?: string } = {}
): Promise<{
  url: string;
  contentType: string;
  buffer: Uint8Array;
}> {
  const timeoutMs = options.timeoutMs ?? 5000;
  const maxBytes = options.maxBytes ?? 2 * 1024 * 1024;
  let currentUrl = (await assertSafePublicHttpsUrl(rawUrl)).toString();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let response: Response | null = null;

    for (let hop = 0; hop < 4; hop++) {
      response = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "FolioBot/1.0 (+https://folio.site)",
          Accept: options.accept ?? "*/*",
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const loc = response.headers.get("location");
        if (!loc) throw new Error("Redirect without Location header.");
        const nextUrl = new URL(loc, currentUrl).toString();
        currentUrl = (await assertSafePublicHttpsUrl(nextUrl)).toString();
        continue;
      }
      break;
    }

    if (!response || !response.ok) {
      throw new Error(`Remote server returned HTTP ${response?.status ?? 502}.`);
    }

    const contentLengthHeader = response.headers.get("content-length");
    if (contentLengthHeader) {
      const declared = Number(contentLengthHeader);
      if (Number.isFinite(declared) && declared > maxBytes) {
        throw new Error("Remote resource exceeds size limit.");
      }
    }

    const reader = response.body?.getReader();
    if (!reader) {
      const ab = await response.arrayBuffer();
      if (ab.byteLength > maxBytes) {
        throw new Error("Remote resource exceeds size limit.");
      }
      return {
        url: currentUrl,
        contentType: response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ?? "",
        buffer: new Uint8Array(ab),
      };
    }

    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => {});
          throw new Error("Remote resource exceeds size limit.");
        }
        chunks.push(value);
      }
    }

    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }

    return {
      url: currentUrl,
      contentType: response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ?? "",
      buffer: merged,
    };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Timed out fetching remote URL.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Inspects file magic bytes to verify actual MIME type instead of trusting file extension alone.
 */
export function detectMimeFromBytes(
  bytes: Uint8Array,
  declaredMime = "",
  fileName = ""
): string | null {
  if (bytes.length < 4) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // GIF: GIF87a / GIF89a
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return "image/gif";
  }

  // RIFF container: WebP or WAV
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46
  ) {
    const fourcc = String.fromCharCode(bytes[8]!, bytes[9]!, bytes[10]!, bytes[11]!);
    if (fourcc === "WEBP") return "image/webp";
    if (fourcc === "WAVE") return "audio/wav";
  }

  // PDF: %PDF-
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  ) {
    return "application/pdf";
  }

  // GLB (binary glTF): "glTF"
  if (
    bytes[0] === 0x67 &&
    bytes[1] === 0x6c &&
    bytes[2] === 0x54 &&
    bytes[3] === 0x46
  ) {
    return "model/gltf-binary";
  }

  // WebM / Matroska: 1A 45 DF A3
  if (
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  ) {
    return "video/webm";
  }

  // ISO BMFF (ftyp): AVIF, MP4, MOV, M4A
  if (
    bytes.length >= 12 &&
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    const brand = String.fromCharCode(bytes[8]!, bytes[9]!, bytes[10]!, bytes[11]!);
    if (brand === "avif" || brand === "avis" || brand === "mif1") return "image/avif";
    if (brand === "M4A " || brand === "M4B ") return "audio/mp4";
    if (brand === "qt  ") return "video/quicktime";
    return declaredMime.startsWith("audio/") ? "audio/mp4" : "video/mp4";
  }

  // MP3: ID3 tag or MPEG frame sync
  if (
    (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
    (bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0)
  ) {
    return "audio/mpeg";
  }

  // OGG: OggS
  if (
    bytes[0] === 0x4f &&
    bytes[1] === 0x67 &&
    bytes[2] === 0x67 &&
    bytes[3] === 0x53
  ) {
    return "audio/ogg";
  }

  // PSD: 8BPS
  if (
    bytes[0] === 0x38 &&
    bytes[1] === 0x42 &&
    bytes[2] === 0x50 &&
    bytes[3] === 0x53
  ) {
    return "image/vnd.adobe.photoshop";
  }

  // ZIP-based archives (ZIP, DOCX, PPTX, XLSX, FIG)
  if (
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07)
  ) {
    const ext = getFileExtension(fileName);
    if (ext === "docx") return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    if (ext === "pptx") return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
    if (ext === "xlsx") return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    return "application/zip";
  }

  // Text-based formats: SVG or JSON (Lottie / glTF)
  const headText = new TextDecoder("utf-8", { fatal: false })
    .decode(bytes.subarray(0, 1024))
    .trimStart();

  if (headText.startsWith("<svg") || (headText.startsWith("<?xml") && headText.includes("<svg"))) {
    return "image/svg+xml";
  }

  if (headText.startsWith("{")) {
    const ext = getFileExtension(fileName);
    if (ext === "gltf" || headText.includes('"asset"') && headText.includes('"version"')) {
      if (ext === "gltf") return "model/gltf+json";
    }
    return "application/json";
  }

  return declaredMime || null;
}

/**
 * Rejects SVGs that contain embedded scripts, event handlers, or dangerous elements.
 */
export function assertSafeSvgBuffer(bytes: Uint8Array): void {
  const text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  const dangerousPatterns = [
    /<script[\s>]/i,
    /<foreignObject[\s>]/i,
    /<iframe[\s>]/i,
    /<object[\s>]/i,
    /<embed[\s>]/i,
    /\bon[a-z]+\s*=/i,
    /javascript\s*:/i,
    /vbscript\s*:/i,
    /data\s*:\s*text\/html/i,
  ];
  for (const rx of dangerousPatterns) {
    if (rx.test(text)) {
      throw new Error(
        "SVG contains scripts or unsafe active content and was rejected."
      );
    }
  }
}
