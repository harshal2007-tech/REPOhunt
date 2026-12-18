import { NextResponse } from "next/server";
import { queryRepos } from "@/lib/db/store";
import { parseRepoQuery } from "@/lib/query-params";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Read-only catalogue search. Serves cached data from the local database only — never calls GitHub. */
export async function GET(req: Request) {
  const rl = rateLimit(clientKey(req));
  if (!rl.ok) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }
  try {
    const query = parseRepoQuery(new URL(req.url).searchParams);
    const page = await queryRepos(query);
    return NextResponse.json(page, { headers: { "Cache-Control": "private, max-age=30" } });
  } catch {
    return NextResponse.json({ error: "Could not load repositories" }, { status: 500 });
  }
}
