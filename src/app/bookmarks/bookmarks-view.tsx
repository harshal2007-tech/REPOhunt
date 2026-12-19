"use client";

import Link from "next/link";
import { Bookmark as BookmarkIcon, Search, Star, Trash2, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CategoryBadge } from "@/components/category-icon";
import { RepoActions } from "@/components/repo-actions";
import { useToast } from "@/components/toast";
import { EmptyState } from "@/components/ui";
import { getCategory } from "@/data/categories";
import { toBookmark, useBookmarks } from "@/lib/bookmarks";
import { formatCount, languageColor, timeAgo } from "@/lib/format";
import type { RepoPage } from "@/lib/types";

type Sort = "saved" | "stars" | "name" | "updated";

const INT_FMT = new Intl.NumberFormat("en-US");
const emptySubscribe = () => () => {};

function useIsClient() {
  return useSyncExternalStore(emptySubscribe, () => true, () => false);
}

/** Local inline LanguageDot so /bookmarks does not pull Server Component repo-card.tsx into the client bundle. */
function BookmarkLanguageDot({ language }: { language: string | null }) {
  if (!language) return null;
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5" translate="no">
      <span className="size-2.5 shrink-0 rounded-full ring-2 ring-surface" style={{ background: languageColor(language) }} aria-hidden="true" />
      <span className="truncate">{language}</span>
    </span>
  );
}

const selectCls =
  "touch-manipulation h-11 w-full min-w-0 rounded-xl border border-line bg-surface px-3 text-base text-fg transition-[border-color,box-shadow] hover:border-line-strong focus:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-10 sm:text-sm lg:w-auto";

export function BookmarksView() {
  const { list, remove, sync } = useBookmarks();
  const toast = useToast();
  const [q, setQ] = useState("");
  const deferredQ = useDeferredValue(q);
  const [category, setCategory] = useState("");
  const [language, setLanguage] = useState("");
  const [sort, setSort] = useState<Sort>("saved");
  const isClient = useIsClient();
  const synced = useRef(false);

  // Refresh stored stats from the local catalogue once per visit (no GitHub calls from the browser).
  useEffect(() => {
    if (synced.current || list.length === 0) return;
    const ac = new AbortController();
    synced.current = true;
    const ids = list.slice(0, 100).map((b) => b.id).join(",");
    fetch(`/api/repos?ids=${ids}&pageSize=60`, { signal: ac.signal })
      .then((r) => (r.ok ? (r.json() as Promise<RepoPage>) : null))
      .then((page) => {
        if (!ac.signal.aborted && page && Array.isArray(page.items) && page.items.length > 0) {
          sync(page.items.map((i) => toBookmark(i)));
        }
      })
      .catch(() => {
        if (ac.signal.aborted) synced.current = false;
      });
    return () => ac.abort();
  }, [list, sync]);

  const categories = useMemo(() => [...new Set(list.map((b) => b.category).filter((c): c is string => Boolean(c)))], [list]);
  const languages = useMemo(() => [...new Set(list.map((b) => b.language).filter((l): l is string => Boolean(l)))].sort(), [list]);

  const shown = useMemo(() => {
    const term = deferredQ.trim().toLowerCase();
    const filtered = list.filter(
      (b) =>
        (!term || `${b.fullName} ${b.description} ${b.language ?? ""}`.toLowerCase().includes(term)) &&
        (!category || b.category === category) &&
        (!language || b.language === language),
    );
    if (sort === "stars") filtered.sort((a, b) => b.stars - a.stars);
    else if (sort === "name") filtered.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === "updated") filtered.sort((a, b) => Date.parse(b.pushedAt) - Date.parse(a.pushedAt));
    else filtered.sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt));
    return filtered;
  }, [list, deferredQ, category, language, sort]);

  if (!isClient) {
    return (
      <div className="grid gap-3" role="status" aria-label="Loading bookmarks…">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-24 rounded-3xl" aria-hidden="true" />
        ))}
      </div>
    );
  }

  if (list.length === 0) {
    return (
      <EmptyState icon={<BookmarkIcon className="size-6" aria-hidden="true" />} title="No bookmarks yet" action={{ href: "/explore", label: "Explore repositories" }}>
        Press <strong>Bookmark</strong> on any repository to save it here. Bookmarks are stored only in this browser. No account needed.
      </EmptyState>
    );
  }

  const hasActiveFilter = Boolean(q || category || language);
  const clearFilters = () => {
    setQ("");
    setCategory("");
    setLanguage("");
  };

  return (
    <div className="min-w-0">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            name="bookmark-search"
            autoComplete="off"
            value={q}
            onChange={(e) => setQ(e.target.value.slice(0, 100))}
            placeholder="Search your bookmarks…"
            aria-label="Search bookmarks"
            className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-10 text-base text-fg transition-[border-color,box-shadow] placeholder:text-muted focus:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-10 sm:text-sm [&::-webkit-search-cancel-button]:hidden"
          />
          {q ? (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Clear bookmark search"
              className="icon-btn press touch-manipulation absolute right-1 top-1/2 size-9 -translate-y-1/2 sm:size-8"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:flex">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={selectCls} aria-label="Filter by category">
            <option value="" className="bg-surface text-fg">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c} className="bg-surface text-fg">
                {getCategory(c)?.name ?? c}
              </option>
            ))}
          </select>
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className={selectCls} aria-label="Filter by language">
            <option value="" className="bg-surface text-fg">All languages</option>
            {languages.map((l) => (
              <option key={l} value={l} className="bg-surface text-fg">
                {l}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            className={`${selectCls} min-[420px]:col-span-2 sm:col-span-1`}
            aria-label="Sort bookmarks"
          >
            <option value="saved" className="bg-surface text-fg">Recently saved</option>
            <option value="stars" className="bg-surface text-fg">Most stars</option>
            <option value="updated" className="bg-surface text-fg">Recently updated</option>
            <option value="name" className="bg-surface text-fg">Name (A–Z)</option>
          </select>
        </div>
      </div>

      <p className="mt-4 font-mono text-xs tabular-nums text-muted" aria-live="polite">
        {INT_FMT.format(shown.length)} of {INT_FMT.format(list.length)} saved {list.length === 1 ? "repository" : "repositories"}
      </p>

      {shown.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="No bookmarks match">
            <p>Try a different search or clear the filters.</p>
            {hasActiveFilter ? (
              <button
                type="button"
                onClick={clearFilters}
                className="btn-ghost press touch-manipulation mt-4 inline-flex h-10 items-center rounded-xl px-4 text-xs font-medium"
              >
                <span>Clear filters</span>
              </button>
            ) : null}
          </EmptyState>
        </div>
      ) : (
        <ul className="stagger mt-4 space-y-3">
          {shown.map((b) => {
            const accent = b.category ? getCategory(b.category)?.accent : undefined;
            return (
              <li
                key={b.id}
                className="funky-card cv-grid-card group flex min-w-0 flex-col gap-3 rounded-3xl border border-line p-4 lg:flex-row lg:items-center"
                style={{ ["--card-accent" as string]: accent ?? "var(--accent)" }}
              >
                <span className="card-rail" aria-hidden="true" />
                <div className="relative min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <Link
                      href={`/repo/${b.owner}/${b.name}`}
                      prefetch={false}
                      translate="no"
                      className="touch-manipulation min-w-0 max-w-full truncate text-[15px] font-semibold tracking-tight underline-offset-4 hover:underline"
                    >
                      <span className="font-normal text-muted">{b.owner}/</span>
                      {b.name}
                    </Link>
                    {b.category ? <CategoryBadge slug={b.category} /> : null}
                    {b.archived ? <span className="rounded-full border border-warn/30 bg-warn/5 px-2 py-0.5 text-[11px] text-warn">Archived</span> : null}
                  </div>
                  <p className="mt-1.5 line-clamp-1 break-words text-sm text-fg-2">
                    {b.description || <span className="italic text-muted">No description</span>}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Star className="size-3 shrink-0" aria-hidden="true" />
                      {formatCount(b.stars)}
                    </span>
                    <BookmarkLanguageDot language={b.language} />
                    <span>
                      Updated <time dateTime={b.pushedAt}>{timeAgo(b.pushedAt)}</time>
                    </span>
                    <span>
                      Saved <time dateTime={b.savedAt}>{timeAgo(b.savedAt)}</time>
                    </span>
                  </div>
                </div>
                <div className="relative z-10 flex shrink-0 flex-wrap items-center gap-1.5">
                  <RepoActions repo={b} compact />
                  <button
                    type="button"
                    onClick={() => {
                      remove(b.id);
                      toast("Removed from bookmarks", "info");
                    }}
                    className="press touch-manipulation inline-flex h-10 items-center gap-1.5 rounded-xl border border-line px-2.5 text-xs font-medium text-muted transition-colors hover:-translate-y-px hover:border-danger/50 hover:text-danger sm:h-8"
                    aria-label={`Remove ${b.fullName} from bookmarks`}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Remove</span>
                  </button>
                </div>
                <span className="card-shine" aria-hidden="true" />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
