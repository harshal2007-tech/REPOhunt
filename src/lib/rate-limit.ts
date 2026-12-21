/**
 * Bounded, best-effort per-process fixed-window limiter for the read-only API.
 * It limits bursts handled by one process; serverless instances do not share state.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const MAX_BUCKETS = 4096;
const OVERFLOW_KEY = "\u0000overflow";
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

  let bucketKey = key;
  if (!buckets.has(key) && key !== OVERFLOW_KEY && buckets.size >= MAX_BUCKETS - 1) {
    if (now - lastPrunedAt >= MIN_OVERFLOW_PRUNE_MS) pruneExpired(now);
    // Reserve one bounded bucket for new keys instead of evicting an active
    // visitor's bucket when a burst contains many unique addresses.
    if (buckets.size >= MAX_BUCKETS - 1) bucketKey = OVERFLOW_KEY;
  }

  const b = buckets.get(bucketKey);
  if (b && b.resetAt > now) {
    b.count++;
    return b.count > limit
      ? { ok: false, retryAfter: Math.max(1, Math.ceil((b.resetAt - now) / 1000)) }
      : { ok: true, retryAfter: 0 };
  }

  if (b) {
    // Re-insert expired key at the tail so Map iteration order tracks recency.
    buckets.delete(bucketKey);
  }

  buckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
  return { ok: true, retryAfter: 0 };
}

export function clientKey(req: Request): string {
  // Vercel supplies and sanitizes this header at its edge. Do not trust
  // x-real-ip or x-forwarded-for here: clients can set those on direct origins.
  const first = req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (!first) return "local";
  return first.length > MAX_KEY_LEN ? first.slice(0, MAX_KEY_LEN) : first;
}
