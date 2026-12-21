import { describe, expect, it } from "vitest";
import { clientKey, rateLimit } from "@/lib/rate-limit";

describe("API rate limiting", () => {
  it("uses the Vercel-sanitized address and ignores client-set IP headers", () => {
    const request = new Request("https://repohunt.test/api/repos", {
      headers: {
        "x-vercel-forwarded-for": "203.0.113.10, 10.0.0.1",
        "x-forwarded-for": "198.51.100.88",
        "x-real-ip": "198.51.100.89",
      },
    });
    expect(clientKey(request)).toBe("203.0.113.10");

    const spoofed = new Request("https://repohunt.test/api/repos", {
      headers: { "x-forwarded-for": "198.51.100.88", "x-real-ip": "198.51.100.89" },
    });
    expect(clientKey(spoofed)).toBe("local");
  });

  it("enforces a fixed window and returns a retry delay", () => {
    const key = `rate-limit-test:${crypto.randomUUID()}`;
    expect(rateLimit(key, 2, 60_000)).toEqual({ ok: true, retryAfter: 0 });
    expect(rateLimit(key, 2, 60_000)).toEqual({ ok: true, retryAfter: 0 });
    const limited = rateLimit(key, 2, 60_000);
    expect(limited.ok).toBe(false);
    expect(limited.retryAfter).toBeGreaterThan(0);
  });
});
