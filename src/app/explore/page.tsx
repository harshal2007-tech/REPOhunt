import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, SlidersHorizontal } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { ParamSelect } from "@/components/filters";
import { RepoResults } from "@/components/repo-results";
import { SearchInput } from "@/components/search-input";
import { GridSkeleton } from "@/components/skeletons";
import { PageHeader } from "@/components/ui";
import { CATEGORIES, CATEGORY_GROUPS, QUICK_CATEGORY_SLUGS, getCategory } from "@/data/categories";
import { categoryCounts, facetCounts } from "@/lib/db/store";
import { parseRepoQuery } from "@/lib/query-params";

export const metadata: Metadata = { title: "Explore", alternates: { canonical: "/explore" } };
export const dynamic = "force-dynamic";

const VIEW_OPTIONS = [
  { value: "trending-day", label: "Trending today" },
  { value: "trending-week", label: "Trending this week" },
  { value: "trending-month", label: "Trending this month" },
  { value: "most-starred", label: "Most starred" },
  { value: "recently-added", label: "Recently added (new on GitHub)" },
  { value: "recently-updated", label: "Recently updated" },
  { value: "rising", label: "Rising stars" },
];

const SORT_OPTIONS = [
  { value: "stars", label: "Most stars" },
  { value: "updated", label: "Recently updated" },
  { value: "created", label: "Newest" },
  { value: "name", label: "Alphabetical (A–Z)" },
  { value: "trending", label: "Trending (7 days)" },
];

export default async function ExplorePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const query = parseRepoQuery(sp);
  const category = query.category ? getCategory(query.category) : undefined;
  const [facets, counts] = await Promise.all([facetCounts(query.category), categoryCounts()]);

  return (
    <>
      <PageHeader
        eyebrow="Search everything"
        title={
          <>
            Explore the <span className="font-serif font-normal italic text-accent-grad">whole index</span>.
          </>
        }
        description="Search by name or description, then narrow it down by language, license and activity."
      >
        <div className="mt-6 max-w-2xl">
          <SearchInput autoFocus={!query.q} />
        </div>
        <div className="mask-fade-x mt-5 -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {QUICK_CATEGORY_SLUGS.slice(0, 8).map((slug) => {
            const c = getCategory(slug)!;
            return (
              <Link
                key={slug}
                href={`/repos/${slug}`}
                className="chip press inline-flex shrink-0 items-center gap-2 px-3 py-1.5 text-xs"
              >
                <CategoryIcon slug={slug} className="size-3.5" />
                {c.name}
                {counts[slug] ? <span className="font-mono text-[10px] text-muted">{counts[slug]}</span> : null}
              </Link>
            );
          })}
        </div>
      </PageHeader>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[260px_1fr]">
        <aside aria-label="Filters" className="lg:sticky lg:top-24 lg:self-start">
          <details className="group rounded-2xl border border-line bg-surface p-4 lg:border-0 lg:bg-transparent lg:p-0" open>
            <summary className="flex cursor-pointer items-center gap-2 text-sm font-medium lg:hidden">
              <SlidersHorizontal className="size-4 text-accent" aria-hidden />
              Filters
              <ArrowRight className="ml-auto size-4 text-muted transition-transform group-open:rotate-90" aria-hidden />
            </summary>
            <div className="mt-4 space-y-4 lg:mt-0 lg:rounded-3xl lg:border lg:border-line lg:bg-surface lg:p-5">
              <ParamSelect name="view" label="Discover" allLabel="All repositories" options={VIEW_OPTIONS} />
              <ParamSelect
                name="category"
                label="Category"
                allLabel="All categories"
                resets={["sub"]}
                options={CATEGORY_GROUPS.flatMap((g) => CATEGORIES.filter((c) => c.group === g).map((c) => ({ value: c.slug, label: `${g}: ${c.name}` })))}
              />
              {category && <ParamSelect name="sub" label="Subcategory" allLabel={`All ${category.name}`} options={category.subcategories.map((s) => ({ value: s.slug, label: s.name }))} />}
              <ParamSelect name="language" label="Language" allLabel="Any language" options={facets.languages.map((l) => ({ value: l.value, label: l.value, count: l.count }))} />
              <ParamSelect
                name="license"
                label="License"
                allLabel="Any license"
                options={facets.licenses.map((l) => ({ value: l.value, label: l.value === "none" ? "No license" : l.value, count: l.count }))}
              />
              <ParamSelect name="beginner" label="Experience" allLabel="All levels" options={[{ value: "1", label: "Beginner-friendly only" }]} />
              {(query.q || query.category || query.language || query.license || query.beginnerOnly) && (
                <Link
                  href="/explore"
                  className="press inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-line px-3 py-2 text-xs font-medium text-fg-2 transition-colors hover:-translate-y-px hover:border-danger/50 hover:text-danger"
                >
                  Clear all filters
                </Link>
              )}
            </div>
          </details>
        </aside>

        <section aria-label="Results" className="min-w-0">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-sm font-medium text-fg-2">
              {query.q ? (
                <>
                  Results for <span className="font-semibold text-fg">&ldquo;{query.q}&rdquo;</span>
                </>
              ) : (
                "All repositories"
              )}
            </h2>
            <div className="w-56">
              {query.view ? (
                <p className="text-right text-xs text-muted">Sorted by the selected Discover view</p>
              ) : (
                <ParamSelect name="sort" label="Sort by" allLabel={query.q ? "Best match" : "Most stars"} options={SORT_OPTIONS} />
              )}
            </div>
          </div>
          <Suspense key={JSON.stringify(query)} fallback={<GridSkeleton />}>
            <RepoResults query={query} basePath="/explore" context={query.category} />
          </Suspense>
        </section>
      </div>
    </>
  );
}
