import { Clock, TriangleAlert } from "lucide-react";
import { getFreshness } from "@/lib/db/store";
import { timeAgo } from "@/lib/format";

/** Shows when GitHub data was last refreshed, and whether the API is currently rate limited. */
export async function FreshnessBadge({ detailed = false }: { detailed?: boolean }) {
  let f;
  try {
    f = await getFreshness();
  } catch {
    return <span className="text-warn">Data unavailable</span>;
  }
  const stale = !f.lastRefreshAt || Date.now() - Date.parse(f.lastRefreshAt) > 2 * 86_400_000;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className={`inline-flex items-center gap-1.5 ${stale ? "text-warn" : ""}`} title={f.lastRefreshAt ?? "Never refreshed"}>
        <Clock className="size-3" aria-hidden />
        {f.lastRefreshAt ? `Data refreshed ${timeAgo(f.lastRefreshAt)}` : "Data not collected yet"}
        {detailed && ` · ${f.repoCount.toLocaleString("en-US")} repositories`}
      </span>
      {f.rateLimitedUntil && (
        <span className="inline-flex items-center gap-1 text-warn" title={`GitHub rate limit resets at ${f.rateLimitedUntil}`}>
          <TriangleAlert className="size-3" aria-hidden /> GitHub rate limit reached, showing cached data
        </span>
      )}
    </span>
  );
}
