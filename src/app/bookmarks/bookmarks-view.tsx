"use client";

import Link from "next/link";
import { Bookmark as BookmarkIcon, Search, Star, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CategoryBadge } from "@/components/category-icon";
import { LanguageDot } from "@/components/repo-card";
import { RepoActions } from "@/components/repo-actions";
import { useToast } from "@/components/toast";
import { EmptyState } from "@/components/ui";
import { getCategory } from "@/data/categories";
import { toBookmark, useBookmarks } from "@/lib/bookmarks";
import { formatCount, timeAgo } from "@/lib/format";
import type { RepoPage } from "@/lib/types";

type Sort = "saved" | "stars" | "name" | "updated";

export function BookmarksView() {
  const { list, remove, sync } = useBookmarks();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [language, setLanguage] = useState("");
  const [sort, setSort] = useState<Sort>("saved");
  const [mounted, setMounted] = useState(false);
  const synced = useRef(false);

  useEffect(() => setMounted(true), []);

  // Refresh stored stats from the local catalogue once per visit (no GitHub calls from the browser).
  useEffect(() => {
    if (synced.current || list.length === 0) return;
    synced.current = true;
    const ids = list.slice(0, 100).map((b) => b.id).join(",");
    fetch(`/api/repos?ids=${ids}&pageSize=60`)
      .then((r) => (r.ok ? (r.json() as Promise<RepoPage>) : null))
      .then((page) => {
        if (page && Array.isArray(page.items) && page.items.length) sync(page.items.map((i) => toBookmark(i)));
      })
      .catch(() => {});
  }, [list, sync]);

  const categories = useMemo(() => [...new Set(list.map((b) => b.category).filter((c): c is string => Boolean(c)))], [list]);
  const languages = useMemo(() => [...new Set(list.map((b) => b.language).filter((l): l is string => Boolean(l)))].sort(), [list]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    const filtered = list.filter(
      (b) =>
        (!term || `${b.fullName} ${b.description} ${b.language ?? ""}`.toLowerCase().includes(term)) &&
        (!category || b.category === category) &&
        (!language || b.language === language),
    );
    const sorted = [...filtered];
    if (sort === "stars") sorted.sort((a, b) => b.stars - a.stars);
    else if (sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === "updated") sorted.sort((a, b) => Date.parse(b.pushedAt) - Date.parse(a.pushedAt));
    else sorted.sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt));
    return sorted;
  }, [list, q, category, language, sort]);

  if (!mounted) {
    return (
      <div className="grid gap-3" aria-label="Loading bookmarks">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-24 rounded-3xl" />
        ))}
      </div>
    );
  }

  if (list.length === 0) {
    return (
      <EmptyState icon={<BookmarkIcon className="size-6" />} title="No bookmarks yet" action={{ href: "/explore", label: "Explore repositories" }}>
        Press <strong>Bookmark</strong> on any repository to save it here. Bookmarks are stored only in this browser. No account needed.
      </EmptyState>
    );
  }

  const select =
    "h-10 rounded-xl border border-line bg-surface px-3 text-sm outline-none transition-[border-color,box-shadow,transform] hover:-translate-y-px hover:border-line-strong focus:border-accent focus:shadow-[0_0_0_4px_var(--accent-soft)]";
  return (
    <div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value.slice(0, 100))}
            placeholder="Search your bookmarks…"
            aria-label="Search bookmarks"
            className="h-10 w-full rounded-xl border border-line bg-surface pl-10 pr-3 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-muted focus:border-accent focus:shadow-[0_0_0_4px_var(--accent-soft)]"
          />
        </div>
        <div className="grid grid-cols-3 gap-2 lg:flex">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={select} aria-label="Filter by category">
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {getCategory(c)?.name ?? c}
              </option>
            ))}
          </select>
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className={select} aria-label="Filter by language">
            <option value="">All languages</option>
            {languages.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={select} aria-label="Sort bookmarks">
            <option value="saved">Recently saved</option>
            <option value="stars">Most stars</option>
            <option value="updated">Recently updated</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
      </div>

      <p className="mt-4 font-mono text-xs text-muted" aria-live="polite">
        {shown.length} of {list.length} saved {list.length === 1 ? "repository" : "repositories"}
      </p>

      {shown.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="No bookmarks match">Try a different search or clear the filters.</EmptyState>
        </div>
      ) : (
        <ul className="stagger mt-4 space-y-3">
          {shown.map((b) => {
            const accent = b.category ? getCategory(b.category)?.accent : undefined;
            return (
              <li
                key={b.id}
                className="funky-card group flex flex-col gap-3 rounded-3xl border border-line p-4 lg:flex-row lg:items-center"
                style={{ ["--card-accent" as string]: accent ?? "var(--accent)" }}
              >
                <span className="card-rail" aria-hidden />
                <div className="relative min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <Link href={`/repo/${b.owner}/${b.name}`} className="truncate text-[15px] font-semibold tracking-tight hover:underline underline-offset-4">
                      <span className="font-normal text-muted">{b.owner}/</span>
                      {b.name}
                    </Link>
                    {b.category && <CategoryBadge slug={b.category} />}
                    {b.archived && <span className="rounded-full border border-warn/30 bg-warn/5 px-2 py-0.5 text-[11px] text-warn">Archived</span>}
                  </div>
                  <p className="mt-1.5 line-clamp-1 text-sm text-fg-2">{b.description || <span className="italic text-muted">No description</span>}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Star className="size-3" aria-hidden />
                      {formatCount(b.stars)}
                    </span>
                    <LanguageDot language={b.language} />
                    <span>Updated {timeAgo(b.pushedAt)}</span>
                    <span>Saved {timeAgo(b.savedAt)}</span>
                  </div>
                </div>
                <div className="relative flex shrink-0 items-center gap-1.5">
                  <RepoActions repo={b} compact />
                  <button
                    type="button"
                    onClick={() => {
                      remove(b.id);
                      toast("Removed from bookmarks", "info");
                    }}
                    className="press inline-flex h-9 items-center gap-1.5 rounded-xl border border-line px-2.5 text-xs font-medium text-muted transition-colors hover:-translate-y-px hover:border-danger/50 hover:text-danger"
                    aria-label={`Remove ${b.fullName} from bookmarks`}
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                    <span className="hidden sm:inline">Remove</span>
                  </button>
                </div>
                <span className="card-shine" aria-hidden />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
