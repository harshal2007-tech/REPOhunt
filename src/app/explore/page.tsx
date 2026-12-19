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

const INT_FMT = new Intl.NumberFormat("en-US");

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

const CATEGORY_OPTIONS = CATEGORY_GROUPS.flatMap((g) =>
  CATEGORIES.filter((c) => c.group === g).map((c) => ({ value: c.slug, label: `${g}: ${c.name}` })),
);

const BEGINNER_OPTIONS = [{ value: "1", label: "Beginner-friendly only" }];

const QUICK_CATEGORIES = QUICK_CATEGORY_SLUGS.slice(0, 8)
  .map((slug) => getCategory(slug))
  .filter((c): c is NonNullable<typeof c> => Boolean(c));

export default async function ExplorePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const query = parseRepoQuery(sp);
  const category = query.category ? getCategory(query.category) : undefined;
  const [facets, counts] = await Promise.all([facetCounts(query.category), categoryCounts()]);
  const hasFilters = Boolean(
    query.q || query.view || query.category || query.subcategory || query.language || query.license || query.beginnerOnly || query.sort || query.trend,
  );

  return (
    <>
      <PageHeader
        eyebrow="Search everything"
        title={
          <>
            Explore the <span className="font-serif font-normal italic text-brand">whole index</span>.
          </>
        }
        description="Search by name or description, then narrow it down by language, license and activity."
      >
        <div className="mt-6 max-w-2xl">
          <SearchInput />
        </div>
        <div className="mt-5 flex gap-2 overflow-x-auto px-0.5 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {QUICK_CATEGORIES.map((c) => (
            <Link
              key={c.slug}
              href={`/repos/${c.slug}`}
              prefetch={false}
              className="chip press touch-manipulation inline-flex shrink-0 items-center gap-2 px-3 py-2 text-xs"
            >
              <CategoryIcon slug={c.slug} className="size-3.5" />
              {c.name}
              {counts[c.slug] ? <span className="font-mono text-[10px] tabular-nums text-muted">{INT_FMT.format(counts[c.slug]!)}</span> : null}
            </Link>
          ))}
        </div>
      </PageHeader>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[260px_1fr]">
        <aside aria-label="Filters" className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <details className="group rounded-2xl border border-line bg-surface p-4 lg:border-0 lg:bg-transparent lg:p-0" open>
            <summary className="touch-manipulation flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium marker:content-[''] lg:hidden [&::-webkit-details-marker]:hidden">
              <SlidersHorizontal className="size-4 text-accent" aria-hidden="true" />
              Filters
              <ArrowRight className="ml-auto size-4 text-muted transition-transform group-open:rotate-90" aria-hidden="true" />
            </summary>
            <div className="mt-4 grid grid-cols-2 gap-2.5 [&>*]:min-w-0 lg:mt-0 lg:block lg:space-y-4 lg:rounded-3xl lg:border lg:border-line lg:bg-surface lg:p-5">
              <ParamSelect name="view" label="Discover" allLabel="All repositories" options={VIEW_OPTIONS} />
              <ParamSelect
                name="category"
                label="Category"
                allLabel="All categories"
                resets={["sub"]}
                options={CATEGORY_OPTIONS}
              />
              {category ? (
                <ParamSelect
                  name="sub"
                  label="Subcategory"
                  allLabel={`All ${category.name}`}
                  options={category.subcategories.map((s) => ({ value: s.slug, label: s.name }))}
                />
              ) : null}
              <ParamSelect name="language" label="Language" allLabel="Any language" options={facets.languages.map((l) => ({ value: l.value, label: l.value, count: l.count }))} />
              <ParamSelect
                name="license"
                label="License"
                allLabel="Any license"
                options={facets.licenses.map((l) => ({ value: l.value, label: l.value === "none" ? "No license" : l.value, count: l.count }))}
              />
              <div className={category ? "min-w-0" : "col-span-2 min-w-0"}>
                <ParamSelect name="beginner" label="Experience" allLabel="All levels" options={BEGINNER_OPTIONS} />
              </div>
              {hasFilters ? (
                <Link
                  href="/explore"
                  prefetch={false}
                  className="press touch-manipulation col-span-2 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-line px-3 text-xs font-medium text-fg-2 transition-colors hover:-translate-y-px hover:border-danger/50 hover:text-danger"
                >
                  Clear all filters
                </Link>
              ) : null}
            </div>
          </details>
        </aside>

        <section aria-label="Results" className="min-w-0">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 className="min-w-0 break-words text-sm font-medium text-fg-2">
              {query.q ? (
                <>
                  Results for <span className="font-semibold text-fg">&ldquo;{query.q}&rdquo;</span>
                </>
              ) : (
                "All repositories"
              )}
            </h2>
            <div className="w-full sm:w-56">
              {query.view ? (
                <p className="text-left text-xs text-muted sm:text-right">Sorted by the selected Discover view</p>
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
