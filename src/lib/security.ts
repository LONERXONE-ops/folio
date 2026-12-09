import crypto from "crypto";

function getTokenSalt(): string {
  return (
    process.env.MCP_TOKEN_SALT?.trim() ||
    process.env.BETTER_AUTH_SECRET?.trim() ||
    "folio-dev-fallback-salt-change-in-prod"
  );
}

export function generateApiToken(): { rawToken: string; prefix: string; hash: string } {
  const random = crypto.randomBytes(32).toString("base64url");
  const rawToken = `fl_live_${random}`;
  const prefix = rawToken.slice(0, 14);
  const hash = hashApiToken(rawToken);
  return { rawToken, prefix, hash };
}

export function hashApiToken(rawToken: string): string {
  return crypto
    .createHmac("sha256", getTokenSalt())
    .update(rawToken)
    .digest("hex");
}

export function hashProjectPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyProjectPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

/**
 * Constant-time string comparison (hashes both inputs with SHA-256 first
 * so mismatched lengths never leak timing information).
 */
export function timingSafeEqualStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash("sha256").update(a).digest();
  const digestB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

/**
 * Privacy-friendly daily visitor hash: rotates every UTC day, never stores raw IP.
 */
export function buildVisitorHash(ip: string, userAgent: string): string {
  const day = new Date().toISOString().slice(0, 10);
  return crypto
    .createHash("sha256")
    .update(`${day}:${ip}:${userAgent}:${getTokenSalt()}`)
    .digest("hex")
    .slice(0, 24);
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const MAX_RATE_BUCKETS = 10_000;
const rateBuckets = new Map<string, RateBucket>();

function pruneRateBuckets(now: number) {
  if (rateBuckets.size < MAX_RATE_BUCKETS) return;
  for (const [k, bucket] of rateBuckets) {
    if (bucket.resetAt <= now) rateBuckets.delete(k);
  }
  if (rateBuckets.size >= MAX_RATE_BUCKETS) {
    const oldestKey = rateBuckets.keys().next().value;
    if (oldestKey) rateBuckets.delete(oldestKey);
  }
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();
  const existing = rateBuckets.get(key);

  if (!existing || existing.resetAt <= now) {
    pruneRateBuckets(now);
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds: Math.ceil((existing.resetAt - now) / 1000),
  };
}
