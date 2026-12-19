import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronRight, Lightbulb } from "lucide-react";
import { CategoryTile } from "@/components/category-icon";
import { ParamSelect, ParamTabs } from "@/components/filters";
import { RepoResults } from "@/components/repo-results";
import { SearchInput } from "@/components/search-input";
import { GridSkeleton } from "@/components/skeletons";
import { getCategory } from "@/data/categories";
import { facetCounts, subcategoryCounts } from "@/lib/db/store";
import { parseRepoQuery } from "@/lib/query-params";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ category: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getCategory((await params).category);
  return c
    ? { title: `${c.name} repositories`, description: c.summary, alternates: { canonical: `/repos/${c.slug}` } }
    : { title: "Category not found" };
}

const SORTS = [
  { value: "updated", label: "Recently updated" },
  { value: "created", label: "Newest" },
  { value: "name", label: "Alphabetical (A–Z)" },
  { value: "trending", label: "Trending (7 days)" },
];

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ category: slug }, sp] = await Promise.all([params, searchParams]);
  const category = getCategory(slug);
  if (!category) notFound();
  const query = parseRepoQuery(sp, { category: slug });
  const [subCounts, facets] = await Promise.all([subcategoryCounts(slug), facetCounts(slug)]);
  const hasFilters = Boolean(query.q || query.subcategory || query.language || query.license || query.sort || query.trend);

  return (
    <>
      <div className="relative -mt-16 overflow-hidden border-b border-line pt-16">
        <div className="blueprint pointer-events-none absolute inset-0" aria-hidden="true" />
        {/* One clean tint of the category colour — no stacked glows. */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: `linear-gradient(180deg, color-mix(in srgb, ${category.accent} 13%, transparent) 0%, transparent 62%)` }}
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-9 sm:px-6">
          <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-muted">
            <Link href="/repos" className="touch-manipulation inline-flex items-center py-1 transition-colors hover:text-fg">
              GitHub Repos
            </Link>
            <ChevronRight className="size-3 shrink-0" aria-hidden="true" />
            <span>{category.group}</span>
          </nav>
          <div className="flex flex-col items-start gap-3.5 sm:flex-row sm:gap-4">
            <CategoryTile slug={slug} className="size-12 sm:size-14" />
            <div className="w-full min-w-0">
              <h1 className="break-words text-2xl font-semibold tracking-[-0.025em] text-balance sm:text-4xl">{category.name}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-fg-2 text-pretty sm:text-base">{category.summary}</p>
              <p
                className="mt-3 flex max-w-2xl items-start gap-2 rounded-2xl border px-3.5 py-2.5 text-sm text-fg-2 text-pretty"
                style={{ borderColor: `color-mix(in srgb, ${category.accent} 35%, var(--line))`, background: "color-mix(in srgb, var(--surface) 70%, transparent)" }}
              >
                <Lightbulb className="mt-0.5 size-4 shrink-0" style={{ color: category.accent }} aria-hidden="true" />
                <span className="min-w-0 break-words">
                  <span className="font-semibold text-fg">When to use it: </span>
                  {category.whenToUse}
                </span>
              </p>
            </div>
          </div>
          <div className="mt-6 max-w-xl">
            <SearchInput placeholder={`Search ${category.name.toLowerCase()} repositories…`} />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <ParamTabs name="sub" allLabel="All" options={category.subcategories.map((s) => ({ value: s.slug, label: s.name, count: subCounts[s.slug] ?? 0 }))} />
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="grid flex-1 grid-cols-1 gap-3 [&>*]:min-w-0 sm:grid-cols-3 lg:max-w-3xl">
            <ParamSelect name="sort" label="Sort by" allLabel={query.q ? "Best match" : "Most stars"} options={SORTS} />
            <ParamSelect name="language" label="Language" allLabel="Any language" options={facets.languages.map((l) => ({ value: l.value, label: l.value, count: l.count }))} />
            <ParamSelect
              name="license"
              label="License"
              allLabel="Any license"
              options={facets.licenses.map((l) => ({ value: l.value, label: l.value === "none" ? "No license" : l.value, count: l.count }))}
            />
          </div>
          {hasFilters ? (
            <Link
              href={`/repos/${slug}`}
              prefetch={false}
              className="press touch-manipulation inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface px-3.5 text-xs font-medium text-fg-2 transition-colors hover:border-danger/50 hover:text-danger sm:h-10"
            >
              Clear filters
            </Link>
          ) : null}
        </div>
        <div className="mt-6">
          <Suspense key={JSON.stringify(query)} fallback={<GridSkeleton />}>
            <RepoResults query={query} basePath={`/repos/${slug}`} context={slug} />
          </Suspense>
        </div>
      </div>
    </>
  );
}
