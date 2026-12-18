"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";

/** Debounced search box that writes ?q= to the URL (server renders the results). */
export function SearchInput({ placeholder = "Search repositories, frameworks, libraries, AI tools...", autoFocus = false }: { placeholder?: string; autoFocus?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const initial = params.get("q") ?? "";
  const [value, setValue] = useState(initial);
  const [pending, startTransition] = useTransition();
  const first = useRef(true);

  useEffect(() => setValue(params.get("q") ?? ""), [params]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      const next = new URLSearchParams(params.toString());
      const v = value.trim();
      if (v === (params.get("q") ?? "")) return;
      if (v) next.set("q", v);
      else next.delete("q");
      next.delete("page");
      startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value.slice(0, 100))}
        placeholder={placeholder}
        autoFocus={autoFocus}
        aria-label="Search repositories"
        className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-10 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-muted focus:border-accent focus:shadow-[0_0_0_4px_var(--accent-soft)] [&::-webkit-search-cancel-button]:hidden"
      />
      {pending ? (
        <span className="absolute right-3.5 top-1/2 size-3.5 -translate-y-1/2 animate-spin rounded-full border-2 border-line-strong border-t-accent" aria-label="Loading" />
      ) : (
        value && (
          <button type="button" onClick={() => setValue("")} className="icon-btn press absolute right-2 top-1/2 size-7 -translate-y-1/2" aria-label="Clear search">
            <X className="size-3.5" aria-hidden />
          </button>
        )
      )}
    </div>
  );
}

const HERO_QUERIES = [
  { q: "react", label: "react" },
  { q: "llm agents", label: "llm agents" },
  { q: "rust cli", label: "rust cli" },
  { q: "mcp server", label: "mcp server" },
  { q: "vector database", label: "vector db" },
];

/**
 * Hero search.
 *
 * A flex row, never an absolutely-positioned button: an absolute child was
 * exactly what broke before, and a flex row cannot drift out of the field
 * whatever the cascade decides.
 *
 * Plain GET form, so it still works (and still searches) with JavaScript off.
 */
export function HeroSearch() {
  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="relative">
        <div
          className="animate-pulse-glow pointer-events-none absolute -inset-x-6 -bottom-8 -top-6 rounded-[40px] blur-2xl"
          style={{ background: "radial-gradient(ellipse at center, var(--glow), transparent 70%)" }}
          aria-hidden
        />
        <form
          action="/explore"
          method="get"
          role="search"
          className="border-beam group relative flex items-center gap-2 rounded-2xl bg-surface p-1.5 shadow-[0_28px_80px_-38px_rgba(20,10,60,0.65)] sm:p-2"
        >
          <label htmlFor="hero-q" className="sr-only">
            Search repositories
          </label>
          <Search className="pointer-events-none ml-3 size-[18px] shrink-0 text-muted transition-colors group-focus-within:text-accent" aria-hidden />
          <input
            id="hero-q"
            name="q"
            type="search"
            maxLength={100}
            placeholder="Search repositories, frameworks, AI tools… try “rust cli”"
            className="h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
          />
          <button type="submit" className="btn-primary press hidden h-11 shrink-0 items-center gap-1.5 rounded-xl px-5 text-sm font-semibold sm:inline-flex">
            <span className="flex items-center gap-1.5">
              Search
              <kbd className="hidden rounded bg-white/20 px-1 font-mono text-[10px] leading-4 md:inline">↵</kbd>
            </span>
          </button>
          <button type="submit" className="btn-primary press inline-flex size-11 shrink-0 items-center justify-center rounded-xl sm:hidden" aria-label="Search">
            <Search className="size-5" aria-hidden />
          </button>
        </form>
      </div>

      <div className="mt-2 flex items-center gap-2 overflow-x-auto text-xs text-muted [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mt-5 sm:flex-wrap sm:justify-center sm:overflow-visible">
        <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider">
          <Sparkles className="size-3 text-accent-3" aria-hidden /> Try
        </span>
        {HERO_QUERIES.map((item) => (
          <a key={item.q} href={`/explore?q=${encodeURIComponent(item.q)}`} className="chip press shrink-0 px-2.5 py-1 font-mono text-[11px]">
            {item.label}
          </a>
        ))}
      </div>
    </div>
  );
}
