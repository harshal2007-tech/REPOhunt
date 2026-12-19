/**
 * Bounded in-memory fixed-window rate limiter for the local API routes, so a runaway
 * or distributed client cannot hammer the database or grow memory unboundedly.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const MAX_BUCKETS = 4096;
const PRUNE_INTERVAL_MS = 30_000;
const MIN_OVERFLOW_PRUNE_MS = 1_000;
const MAX_KEY_LEN = 64;

const buckets = new Map<string, Bucket>();
let lastPrunedAt = 0;

function pruneExpired(now: number) {
  for (const [k, b] of buckets) {
    if (b.resetAt <= now) buckets.delete(k);
  }
  lastPrunedAt = now;
}

export function rateLimit(key: string, limit = 120, windowMs = 60_000): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  if (buckets.size > 0 && now - lastPrunedAt >= PRUNE_INTERVAL_MS) {
    pruneExpired(now);
  }

  const b = buckets.get(key);
  if (b && b.resetAt > now) {
    b.count++;
    return b.count > limit
      ? { ok: false, retryAfter: Math.max(1, Math.ceil((b.resetAt - now) / 1000)) }
      : { ok: true, retryAfter: 0 };
  }

  if (b) {
    // Re-insert expired key at the tail so Map iteration order tracks recency.
    buckets.delete(key);
  } else if (buckets.size >= MAX_BUCKETS) {
    if (now - lastPrunedAt >= MIN_OVERFLOW_PRUNE_MS) pruneExpired(now);
    if (buckets.size >= MAX_BUCKETS) {
      const oldest = buckets.keys().next().value;
      if (oldest !== undefined) buckets.delete(oldest);
    }
  }

  buckets.set(key, { count: 1, resetAt: now + windowMs });
  return { ok: true, retryAfter: 0 };
}

export function clientKey(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const comma = xff.indexOf(",");
    const first = (comma === -1 ? xff : xff.slice(0, comma)).trim();
    if (first) return first.length > MAX_KEY_LEN ? first.slice(0, MAX_KEY_LEN) : first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.length > MAX_KEY_LEN ? realIp.slice(0, MAX_KEY_LEN) : realIp;
  return "local";
}
