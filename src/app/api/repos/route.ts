import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { queryRepos, quickSearchRepos } from "@/lib/db/store";
import { parseRepoQuery } from "@/lib/query-params";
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

function cachedJsonResponse(req: Request, payload: unknown): NextResponse {
  const body = JSON.stringify(payload);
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
}

/** Read-only catalogue search. Serves cached data from the local database only — never calls GitHub. */
export async function GET(req: Request) {
  const rl = rateLimit(clientKey(req));
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter), "Cache-Control": "no-store" } },
    );
  }
  try {
    const searchParams = new URL(req.url).searchParams;
    const query = parseRepoQuery(searchParams);
    if (
      searchParams.get("compact") === "1" &&
      query.q &&
      !query.category &&
      !query.language &&
      !query.license &&
      !query.view &&
      !query.beginnerOnly &&
      !query.ids &&
      !query.sort &&
      !query.trend
    ) {
      const limit = Math.min(searchParams.has("pageSize") ? (query.pageSize ?? 7) : 7, 20);
      const items = await quickSearchRepos(query.q, limit);
      return cachedJsonResponse(req, { items, total: items.length, page: 1, pageSize: items.length });
    }
    const page = await queryRepos(query);
    return cachedJsonResponse(req, page);
  } catch {
    return NextResponse.json({ error: "Could not load repositories" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
