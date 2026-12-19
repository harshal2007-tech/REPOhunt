import { AlertTriangle, SearchX } from "lucide-react";
import { Pagination } from "@/components/pagination";
import { RepoGrid } from "@/components/repo-card";
import { EmptyState } from "@/components/ui";
import { queryRepos } from "@/lib/db/store";
import { queryToParams } from "@/lib/query-params";
import type { RepoQuery } from "@/lib/types";

const INT_FMT = new Intl.NumberFormat("en-US");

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
    return (
      <EmptyState icon={<AlertTriangle className="size-6" aria-hidden="true" />} title="Could not load repositories">
        The local database could not be read. Refresh the page or try again in a moment.
      </EmptyState>
    );
  }
  const params = queryToParams(query);
  if (basePath !== "/explore") delete params.category;
  const deltaLabel = (query.view && DELTA_LABEL[query.view]) || (query.trend ? DELTA_LABEL[`trending-${query.trend}`] : undefined);
  const start = (page.page - 1) * page.pageSize + 1;
  const end = Math.min(start + page.items.length - 1, page.total);

  return (
    <div className="min-w-0">
      {page.total > 0 ? (
        <p className="mb-3 text-sm text-muted text-pretty" aria-live="polite">
          Showing{" "}
          <span className="tabular-nums text-fg">
            {INT_FMT.format(start)}–{INT_FMT.format(end)}
          </span>{" "}
          of <span className="tabular-nums text-fg">{INT_FMT.format(page.total)}</span> {page.total === 1 ? "repository" : "repositories"}
          {query.view === "rising" ? " · ranked by stars per day since creation (created in the last 6 months)" : null}
        </p>
      ) : null}
      {page.items.length > 0 ? (
        <>
          <RepoGrid repos={page.items} context={context} showDelta={deltaLabel} />
          <Pagination page={page.page} total={page.total} pageSize={page.pageSize} basePath={basePath} params={params} />
        </>
      ) : (
        <EmptyState
          icon={<SearchX className="size-6" aria-hidden="true" />}
          title={page.notice ? "Trending data is still being collected" : "No repositories found"}
        >
          {page.notice ?? "Try a different search term, or remove a filter."}
        </EmptyState>
      )}
    </div>
  );
}
