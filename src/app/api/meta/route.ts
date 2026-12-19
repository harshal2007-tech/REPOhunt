import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getFreshness } from "@/lib/db/store";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const CACHE_CONTROL = "public, max-age=30, stale-while-revalidate=120";

function weakEtag(body: string): string {
  return `W/"${createHash("sha256").update(body).digest("base64url").slice(0, 16)}"`;
}

function etagMatches(ifNoneMatch: string | null, etag: string): boolean {
  if (!ifNoneMatch) return false;
  const trimmed = ifNoneMatch.trim();
  if (trimmed === "*") return true;
  const target = etag.startsWith("W/") ? etag.slice(2) : etag;
  for (const part of trimmed.split(",")) {
    const tag = part.trim();
    const normalized = tag.startsWith("W/") ? tag.slice(2) : tag;
    if (normalized === target) return true;
  }
  return false;
}

export async function GET(req: Request) {
  const rl = rateLimit(`meta:${clientKey(req)}`, 60);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter), "Cache-Control": "no-store" } },
    );
  }
  try {
    const body = JSON.stringify(await getFreshness());
    const etag = weakEtag(body);
    const headers: Record<string, string> = {
      "Cache-Control": CACHE_CONTROL,
      ETag: etag,
      Vary: "Accept-Encoding",
    };
    if (etagMatches(req.headers.get("if-none-match"), etag)) {
      return new NextResponse(null, { status: 304, headers });
    }
    headers["Content-Type"] = "application/json; charset=utf-8";
    return new NextResponse(body, { status: 200, headers });
  } catch {
    return NextResponse.json({ error: "Unavailable" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
