"use client";

import { useRouter } from "next/navigation";
import { CornerDownLeft, Search, Star, X } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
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

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildHighlightPattern(query: string): RegExp | null {
  const tokens = query
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .slice(0, 5);
  if (!tokens.length) {
    const single = query.trim();
    return single ? new RegExp(`(${escapeRegExp(single)})`, "gi") : null;
  }
  return new RegExp(`(${tokens.map(escapeRegExp).join("|")})`, "gi");
}

function HighlightMatch({ text, pattern }: { text: string; pattern: RegExp | null }) {
  if (!pattern || !text) return <>{text}</>;
  const parts = text.split(pattern);
  if (parts.length <= 1) return <>{text}</>;
  return (
    <>
      {parts.map((part, i) =>
        !part ? null : i % 2 === 1 ? (
          <mark key={i} className="rounded bg-accent-soft px-0.5 font-semibold text-fg dark:bg-white/15 dark:text-white">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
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
  const dialogRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const debounced = useDebounced(q.trim(), 200);
  const highlightPattern = useMemo(() => buildHighlightPattern(debounced), [debounced]);

  useEffect(() => setMounted(true), []);

  const close = useCallback(() => {
    setOpen(false);
    // Return focus to the header trigger once the dialog has unmounted.
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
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
    setIndex(0);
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
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'input:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusable.length === 0) return;
        const first = focusable[0]!;
        const last = focusable[focusable.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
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
      setIndex(0);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    fetch(`/api/repos?q=${encodeURIComponent(debounced)}&pageSize=7&compact=1`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: Hit[] }) => {
        const items = Array.isArray(data.items) ? data.items.filter((h) => isValidOwner(h.owner) && isValidRepoName(h.name)) : [];
        setHits(items);
        setIndex(0);
      })
      .catch(() => {})
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [debounced]);

  const activeOptionId = debounced ? `${listId}-opt-${index}` : undefined;

  useEffect(() => {
    if (!open || !activeOptionId) return;
    document.getElementById(activeOptionId)?.scrollIntoView({ block: "nearest" });
  }, [open, activeOptionId]);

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
    } else if (e.key === "Home" && debounced) {
      e.preventDefault();
      setIndex(0);
    } else if (e.key === "End" && debounced) {
      e.preventDefault();
      setIndex(hits.length);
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
        className="chip press inline-flex h-9 items-center gap-2 whitespace-nowrap px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] sm:w-52 sm:px-3.5 lg:w-60"
        aria-label="Search repositories"
      >
        <Search className="size-3.5 shrink-0 text-accent" aria-hidden />
        <span className="hidden min-w-0 truncate sm:inline">Search repositories…</span>
        <kbd className="ml-auto hidden shrink-0 rounded-md border border-line bg-surface-2 px-1.5 font-mono text-[10px] leading-5 dark:border-white/15 sm:inline">
          Ctrl{"\u00A0"}K
        </kbd>
      </button>

      {open &&
        mounted &&
        createPortal(
          <div
            data-lenis-prevent
            className="animate-fade-in fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/60 px-3 pb-4 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-sm sm:px-4 sm:pt-[11vh]"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            <div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label="Search repositories"
              className="animate-modal-in flex max-h-[min(82dvh,calc(100dvh-2rem))] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-line-strong bg-bg shadow-[0_32px_90px_-24px_rgba(0,0,0,0.85)] dark:border-white/16 dark:bg-[#0d1016] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_32px_90px_-24px_rgba(0,0,0,0.95)]"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <div className="flex shrink-0 items-center gap-2.5 border-b border-line px-4 transition-colors focus-within:border-b-brand/60 focus-within:bg-surface/40 dark:border-white/10 dark:focus-within:border-b-white/30">
                <Search className="size-4 shrink-0 text-accent" aria-hidden />
                <input
                  ref={inputRef}
                  name="q"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  enterKeyHint="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value.slice(0, 100))}
                  onKeyDown={onKeyDown}
                  placeholder="Search repositories, tools, AI…"
                  aria-label="Search repositories"
                  className="h-13 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted sm:h-12 sm:text-sm"
                  role="combobox"
                  aria-expanded={Boolean(debounced)}
                  aria-controls={debounced ? listId : undefined}
                  aria-activedescendant={activeOptionId}
                  aria-autocomplete="list"
                />
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close search"
                  className="press inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface-2 text-fg-2 transition-[transform,background-color,border-color,color] hover:border-fg hover:bg-surface-3 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] dark:border-white/18 dark:bg-surface-2 dark:hover:border-white/45 sm:size-9"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
              <div className="sr-only" aria-live="polite" aria-atomic="true">
                {debounced
                  ? loading
                    ? "Searching…"
                    : hits.length > 0
                      ? `${hits.length} matching ${hits.length === 1 ? "repository" : "repositories"}`
                      : `No repositories match ${debounced}`
                  : ""}
              </div>
              <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
                {!debounced && <p className="px-3 py-6 text-center text-sm text-muted">Type to search the RepoHunt catalogue.</p>}
                {debounced && loading && hits.length === 0 && <p className="px-3 pb-2 pt-4 text-center text-sm text-muted">Searching…</p>}
                {debounced && !loading && hits.length === 0 && (
                  <p className="px-3 pb-2 pt-4 text-center text-sm text-muted">No repositories match &ldquo;{debounced}&rdquo;.</p>
                )}
                {debounced && (
                  <ul id={listId} role="listbox" aria-label="Search results" className="space-y-0.5">
                    {hits.map((h, i) => {
                      const selected = i === index;
                      return (
                        <li
                          key={h.id}
                          id={`${listId}-opt-${i}`}
                          role="option"
                          aria-selected={selected}
                          onMouseEnter={() => setIndex(i)}
                          onClick={() => go(`/repo/${h.owner}/${h.name}`)}
                          className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors ${
                            selected
                              ? "bg-surface-2 ring-1 ring-inset ring-line-strong dark:bg-white/[0.08] dark:ring-white/15"
                              : "hover:bg-surface-2/60 dark:hover:bg-white/[0.04]"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-medium">
                              <span className="text-muted">
                                <HighlightMatch text={h.owner} pattern={highlightPattern} />/
                              </span>
                              <HighlightMatch text={h.name} pattern={highlightPattern} />
                            </div>
                            <div className="truncate text-xs text-muted">
                              {h.description ? <HighlightMatch text={h.description} pattern={highlightPattern} /> : "No description"}
                            </div>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs tabular-nums text-muted">
                            <Star className="size-3 fill-warn text-warn" aria-hidden />
                            {formatCount(h.stars)}
                          </span>
                        </li>
                      );
                    })}
                    <li
                      id={`${listId}-opt-${hits.length}`}
                      role="option"
                      aria-selected={index === hits.length}
                      onMouseEnter={() => setIndex(hits.length)}
                      onClick={() => go(`/explore?q=${encodeURIComponent(debounced)}`)}
                      className={`flex w-full cursor-pointer items-center gap-2 rounded-2xl px-3 py-2.5 text-left text-sm transition-colors ${
                        index === hits.length
                          ? "bg-surface-2 ring-1 ring-inset ring-line-strong dark:bg-white/[0.08] dark:ring-white/15"
                          : "hover:bg-surface-2/60 dark:hover:bg-white/[0.04]"
                      }`}
                    >
                      <CornerDownLeft className="size-3.5 shrink-0 text-accent" aria-hidden />
                      <span className="min-w-0 truncate">See all results for &ldquo;{debounced}&rdquo; in Explore</span>
                    </li>
                  </ul>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
