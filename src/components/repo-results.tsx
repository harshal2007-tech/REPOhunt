import { SearchX } from "lucide-react";
import { Pagination } from "@/components/pagination";
import { RepoGrid } from "@/components/repo-card";
import { EmptyState } from "@/components/ui";
import { queryRepos } from "@/lib/db/store";
import { queryToParams } from "@/lib/query-params";
import type { RepoQuery } from "@/lib/types";

const DELTA_LABEL: Record<string, string> = {
  "trending-day": "today",
  "trending-week": "this week",
  "trending-month": "this month",
};

export async function RepoResults({ query, basePath, context }: { query: RepoQuery; basePath: string; context?: string }) {
  let page;
  try {
    page = await queryRepos(query);
  } catch {
    return <EmptyState title="Could not load repositories">The local database could not be read. Try again in a moment.</EmptyState>;
  }
  const params = queryToParams(query);
  if (basePath !== "/explore") delete params.category;
  const deltaLabel = (query.view && DELTA_LABEL[query.view]) || (query.trend ? DELTA_LABEL[`trending-${query.trend}`] : undefined);
  const start = (page.page - 1) * page.pageSize + 1;

  return (
    <div>
      <p className="mb-3 text-sm text-muted" aria-live="polite">
        {page.total ? (
          <>
            Showing <span className="tabular-nums text-fg">{start.toLocaleString()}–{Math.min(start + page.items.length - 1, page.total).toLocaleString()}</span> of{" "}
            <span className="tabular-nums text-fg">{page.total.toLocaleString()}</span> repositories
            {query.view === "rising" && " · ranked by stars per day since creation (created in the last 6 months)"}
          </>
        ) : null}
      </p>
      {page.items.length ? (
        <>
          <RepoGrid repos={page.items} context={context} showDelta={deltaLabel} />
          <Pagination page={page.page} total={page.total} pageSize={page.pageSize} basePath={basePath} params={params} />
        </>
      ) : (
        <EmptyState icon={<SearchX className="size-6" />} title={page.notice ? "Trending data is still being collected" : "No repositories found"}>
          {page.notice ?? "Try a different search term, or remove a filter."}
        </EmptyState>
      )}
    </div>
  );
}
