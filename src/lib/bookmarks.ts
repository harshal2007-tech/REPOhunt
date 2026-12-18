"use client";

import { useCallback, useSyncExternalStore } from "react";
import { githubRepoUrl, isValidOwner, isValidRepoName } from "@/lib/security/url";
import { sanitizeText } from "@/lib/security/text";
import type { RepoWithMeta } from "@/lib/types";

/**
 * Bookmarks live only in this browser's localStorage. No account, no server copy.
 * Stored entries are re-validated on every read so tampered or corrupt data is ignored.
 */

export interface Bookmark {
  id: number;
  owner: string;
  name: string;
  fullName: string;
  htmlUrl: string;
  description: string;
  stars: number;
  forks: number;
  language: string | null;
  licenseSpdx: string | null;
  pushedAt: string;
  defaultBranch: string;
  archived: boolean;
  category: string | null;
  savedAt: string;
}

const KEY = "repohunt:bookmarks:v1";
const MAX = 1000;
const listeners = new Set<() => void>();
let cache: Bookmark[] | null = null;
const EMPTY: Bookmark[] = [];

function validate(raw: unknown): Bookmark | null {
  if (typeof raw !== "object" || raw === null) return null;
  const b = raw as Record<string, unknown>;
  if (typeof b.id !== "number" || !Number.isInteger(b.id) || !isValidOwner(b.owner) || !isValidRepoName(b.name)) return null;
  const url = githubRepoUrl(b.owner, b.name)!;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const date = (v: unknown) => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? v : new Date(0).toISOString());
  return {
    id: b.id,
    owner: b.owner,
    name: b.name,
    fullName: `${b.owner}/${b.name}`,
    htmlUrl: url,
    description: sanitizeText(b.description),
    stars: num(b.stars),
    forks: num(b.forks),
    language: typeof b.language === "string" ? sanitizeText(b.language, 60) || null : null,
    licenseSpdx: typeof b.licenseSpdx === "string" ? sanitizeText(b.licenseSpdx, 64) || null : null,
    pushedAt: date(b.pushedAt),
    defaultBranch: typeof b.defaultBranch === "string" && b.defaultBranch.length <= 255 ? b.defaultBranch : "main",
    archived: b.archived === true,
    category: typeof b.category === "string" && /^[a-z0-9-]{1,40}$/.test(b.category) ? b.category : null,
    savedAt: date(b.savedAt),
  };
}

function read(): Bookmark[] {
  if (typeof window === "undefined") return EMPTY;
  if (cache) return cache;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(parsed) ? parsed.map(validate).filter((b): b is Bookmark => b !== null).slice(0, MAX) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(list: Bookmark[]) {
  cache = list.slice(0, MAX);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // Storage full or disabled: keep the in-memory list for this session.
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function toBookmark(repo: RepoWithMeta | Bookmark): Bookmark {
  const category = "categories" in repo ? (repo.categories[0]?.category ?? null) : repo.category;
  return {
    id: repo.id,
    owner: repo.owner,
    name: repo.name,
    fullName: repo.fullName,
    htmlUrl: repo.htmlUrl,
    description: repo.description,
    stars: repo.stars,
    forks: repo.forks,
    language: repo.language,
    licenseSpdx: repo.licenseSpdx,
    pushedAt: repo.pushedAt,
    defaultBranch: repo.defaultBranch,
    archived: repo.archived,
    category,
    savedAt: "savedAt" in repo ? repo.savedAt : new Date().toISOString(),
  };
}

export function useBookmarks() {
  const list = useSyncExternalStore(subscribe, read, () => EMPTY);
  const isBookmarked = useCallback((id: number) => list.some((b) => b.id === id), [list]);
  const add = useCallback((b: Bookmark) => {
    const current = read();
    if (!current.some((x) => x.id === b.id)) write([{ ...b, savedAt: new Date().toISOString() }, ...current]);
  }, []);
  const remove = useCallback((id: number) => write(read().filter((b) => b.id !== id)), []);
  /** Updates stored stats with fresh data while keeping the saved date. */
  const sync = useCallback((fresh: Bookmark[]) => {
    const byId = new Map(fresh.map((f) => [f.id, f]));
    write(read().map((b) => (byId.has(b.id) ? { ...byId.get(b.id)!, savedAt: b.savedAt } : b)));
  }, []);
  return { list, isBookmarked, add, remove, sync };
}

export const __test = { validate };
