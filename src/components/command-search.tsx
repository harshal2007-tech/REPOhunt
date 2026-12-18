"use client";

import { useRouter } from "next/navigation";
import { CornerDownLeft, Search, Star, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatCount } from "@/lib/format";
import { isValidOwner, isValidRepoName } from "@/lib/security/url";

interface Hit {
  id: number;
  owner: string;
  name: string;
  description: string;
  stars: number;
  language: string | null;
}

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Global search: ⌘K / Ctrl+K or "/" opens a quick-search dialog over the local catalogue. */
export function CommandSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const [index, setIndex] = useState(0);
  const [mounted, setMounted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const debounced = useDebounced(q.trim(), 200);

  useEffect(() => setMounted(true), []);

  const close = useCallback(() => {
    setOpen(false);
    // Return focus to the header trigger once the dialog has unmounted.
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 0);
      return () => clearTimeout(t);
    }
    setQ("");
    setHits([]);
  }, [open]);

  // Lock page scroll and close on Escape while the dialog is open. The dialog
  // is portalled to <body> because the glass header's backdrop-filter would
  // otherwise become the containing block for position: fixed children.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  useEffect(() => {
    if (!debounced) {
      setHits([]);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    fetch(`/api/repos?q=${encodeURIComponent(debounced)}&pageSize=7`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: Hit[] }) => {
        const items = Array.isArray(data.items) ? data.items.filter((h) => isValidOwner(h.owner) && isValidRepoName(h.name)) : [];
        setHits(items);
        setIndex(0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => ctrl.abort();
  }, [debounced]);

  const go = useCallback(
    (path: string) => {
      setOpen(false);
      router.push(path);
    },
    [router],
  );

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((i) => Math.min(i + 1, hits.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const hit = hits[index];
      if (hit && index < hits.length) go(`/repo/${hit.owner}/${hit.name}`);
      else if (q.trim()) go(`/explore?q=${encodeURIComponent(q.trim())}`);
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="chip press inline-flex h-9 items-center gap-2 whitespace-nowrap px-3 text-sm sm:w-52 sm:px-3.5 lg:w-60"
        aria-label="Search repositories"
      >
        <Search className="size-3.5 shrink-0 text-accent" aria-hidden />
        <span className="hidden truncate sm:inline">Search repositories…</span>
        <kbd className="ml-auto hidden shrink-0 rounded-md border border-line bg-surface-2 px-1.5 font-mono text-[10px] leading-5 sm:inline">Ctrl K</kbd>
      </button>

      {open &&
        mounted &&
        createPortal(
          <div
            className="animate-fade-in fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/55 px-3 pb-6 pt-[max(4.75rem,10vh)] backdrop-blur-sm sm:px-4 sm:pt-[12vh]"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Search repositories"
              className="animate-fade-up border-beam flex max-h-[min(78dvh,calc(100dvh-6rem))] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-bg shadow-2xl"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <div className="flex shrink-0 items-center gap-2.5 border-b border-line px-4">
                <Search className="size-4 shrink-0 text-accent" aria-hidden />
                <input
                  ref={inputRef}
                  value={q}
                  onChange={(e) => setQ(e.target.value.slice(0, 100))}
                  onKeyDown={onKeyDown}
                  placeholder="Search repositories, tools, AI…"
                  className="h-12 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted"
                  role="combobox"
                  aria-expanded={hits.length > 0}
                  aria-controls={listId}
                  aria-autocomplete="list"
                />
                <kbd className="hidden shrink-0 rounded border border-line px-1.5 font-mono text-[10px] text-muted sm:inline">Esc</kbd>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close search"
                  className="press inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-muted transition-colors hover:border-fg hover:text-fg sm:size-9"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
              <ul id={listId} role="listbox" className="min-h-0 flex-1 overflow-y-auto p-2">
                {!debounced && <li className="px-3 py-6 text-center text-sm text-muted">Type to search the RepoHunt catalogue.</li>}
                {debounced && loading && hits.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">Searching…</li>}
                {debounced && !loading && hits.length === 0 && (
                  <li className="px-3 py-6 text-center text-sm text-muted">No repositories match &ldquo;{debounced}&rdquo;.</li>
                )}
                {hits.map((h, i) => (
                  <li key={h.id} role="option" aria-selected={i === index}>
                    <button
                      type="button"
                      onMouseEnter={() => setIndex(i)}
                      onClick={() => go(`/repo/${h.owner}/${h.name}`)}
                      className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors ${i === index ? "bg-surface-2" : ""}`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">
                          <span className="text-muted">{h.owner}/</span>
                          {h.name}
                        </div>
                        <div className="truncate text-xs text-muted">{h.description || "No description"}</div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs tabular-nums text-muted">
                        <Star className="size-3 fill-warn text-warn" aria-hidden />
                        {formatCount(h.stars)}
                      </span>
                    </button>
                  </li>
                ))}
                {debounced && (
                  <li role="option" aria-selected={index === hits.length}>
                    <button
                      type="button"
                      onMouseEnter={() => setIndex(hits.length)}
                      onClick={() => go(`/explore?q=${encodeURIComponent(debounced)}`)}
                      className={`flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-left text-sm transition-colors ${index === hits.length ? "bg-surface-2" : ""}`}
                    >
                      <CornerDownLeft className="size-3.5 text-accent" aria-hidden />
                      See all results for &ldquo;{debounced}&rdquo; in Explore
                    </button>
                  </li>
                )}
              </ul>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
