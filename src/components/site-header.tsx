"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Bookmark, Boxes, ChevronDown, Compass, Info, LayoutDashboard, Menu, X, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CategoryIcon } from "@/components/category-icon";
import { CommandSearch } from "@/components/command-search";
import { MotionToggle } from "@/components/motion-toggle";
import { SoundToggle } from "@/components/sound-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import { CATEGORIES, categoriesByGroup, QUICK_CATEGORY_SLUGS, getCategory } from "@/data/categories";

export { Logo };

const NAV: { href: string; label: string; short: string; icon: LucideIcon }[] = [
  { href: "/", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { href: "/explore", label: "Explore", short: "Explore", icon: Compass },
  { href: "/repos", label: "GitHub Repos", short: "Repos", icon: Boxes },
  { href: "/bookmarks", label: "Bookmarks", short: "Saved", icon: Bookmark },
  { href: "/about", label: "About", short: "About", icon: Info },
];

/** Thin gradient bar showing how far down the page you are. */
function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const apply = () => {
      raf = 0;
      const el = barRef.current;
      if (!el) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      el.style.transform = `scaleX(${ratio})`;
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);
  return (
    <div className="absolute inset-x-0 bottom-0 h-[2px] overflow-hidden rounded-b-2xl" aria-hidden>
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-gradient-to-r from-accent via-accent-3 to-accent will-change-transform"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}

/**
 * The full catalogue, sorted the way a beginner actually thinks about it:
 * five plain-English groups, every category with its icon and live count.
 */
function CategoryMegaMenu({ counts, onNavigate }: { counts: Record<string, number>; onNavigate: () => void }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const groups = categoriesByGroup();
  return (
    <div
      data-lenis-prevent
      className="animate-fade-in max-h-[78dvh] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface p-5 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.55)] dark:border-white/15 dark:bg-[#0e1118]/98 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_32px_80px_-36px_rgba(0,0,0,0.94)]"
    >
      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-5">
        {groups.map(({ group, categories }) => (
          <div key={group} className="min-w-0">
            <p className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
              <span className="h-px w-3 bg-brand" aria-hidden />
              {group}
            </p>
            <ul className="space-y-0.5">
              {categories.map((c) => {
                const n = counts[c.slug] ?? 0;
                return (
                  <li key={c.slug} className="min-w-0">
                    <Link
                      href={`/repos/${c.slug}`}
                      onClick={onNavigate}
                      className={`group flex items-center gap-2 rounded-md px-1.5 py-1 text-[13px] transition-colors hover:bg-surface-2 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] dark:hover:bg-white/[0.06] ${n > 0 ? "text-fg-2" : "text-muted"}`}
                    >
                      <CategoryIcon slug={c.slug} className="size-3.5 shrink-0" />
                      <span className="min-w-0 truncate">{c.name}</span>
                      <span className="ml-auto shrink-0 font-mono text-[10px] tabular-nums text-muted">{n}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="rule mt-4 flex flex-wrap items-center justify-between gap-2 pt-3">
        <p className="font-mono text-[11px] tabular-nums text-muted">
          {CATEGORIES.length} categories · {total.toLocaleString("en-US")} repository entries
        </p>
        <Link
          href="/repos"
          onClick={onNavigate}
          className="group inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-xs font-semibold text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]"
        >
          Open the full directory
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

export function SiteHeader({ counts = {} }: { counts?: Record<string, number> }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mega, setMega] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const scrolledRef = useRef(false);
  const openRef = useRef(false);
  const megaRef = useRef(false);
  openRef.current = open;
  megaRef.current = mega;

  useEffect(() => {
    setOpen(false);
    setMega(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const next = y > 6;
      if (next !== scrolledRef.current) {
        scrolledRef.current = next;
        setScrolled(next);
      }
      // Direct style write: no React state round-trip and no Tailwind
      // translate-property/transition ambiguity — just slide the bar away
      // once the hero has scrolled past, and bring it back at the top.
      const el = headerRef.current;
      if (el) el.style.transform = y > 140 && !openRef.current && !megaRef.current ? "translateY(-130%)" : "";
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMega(false);
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const active = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/"));

  const openMega = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMega(true);
  };
  const closeMega = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMega(false), 140);
  };

  return (
    <header
      ref={headerRef}
      className="sticky top-3 z-40 px-3 transition-[transform] duration-300 ease-out sm:px-4 lg:top-4"
      onMouseLeave={closeMega}
      onFocusCapture={() => {
        if (headerRef.current) headerRef.current.style.transform = "";
      }}
    >
      <div
        className={`glass-header relative rounded-2xl border border-line shadow-[inset_0_1px_0_var(--sheen),0_18px_44px_-28px_rgba(0,0,0,0.6)] transition-shadow duration-300 ${
          scrolled || open || mega ? "shadow-[inset_0_1px_0_var(--sheen),0_24px_54px_-28px_rgba(0,0,0,0.7)]" : ""
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          {/* On narrow phones the wordmark yields to the controls so nothing clips. */}
          <Logo wordmarkClassName="max-[389px]:hidden" />

          <nav aria-label="Main" className="ml-2 hidden items-center gap-0.5 xl:flex">
            {NAV.slice(0, 2).map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active(n.href) ? "page" : undefined}
                data-sound-hover
                className="nav-pill press px-3 py-2 text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]"
              >
                {n.label}
              </Link>
            ))}

            <button
              type="button"
              onMouseEnter={openMega}
              onClick={() => setMega((m) => !m)}
              aria-expanded={mega}
              aria-controls="category-menu"
              aria-haspopup="true"
              data-sound-hover
              className="nav-pill press inline-flex items-center gap-1 px-3 py-2 text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]"
            >
              Categories
              <ChevronDown className={`size-3.5 transition-transform duration-300 ${mega ? "rotate-180" : ""}`} aria-hidden />
            </button>

            {NAV.slice(2).map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active(n.href) ? "page" : undefined}
                data-sound-hover
                className="nav-pill press px-3 py-2 text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]"
              >
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <CommandSearch />
            <MotionToggle />
            <SoundToggle />
            <ThemeToggle />
            <button
              type="button"
              className="icon-btn press size-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] xl:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <X className="size-4" aria-hidden /> : <Menu className="size-4" aria-hidden />}
            </button>
          </div>
        </div>
        <ScrollProgress />
      </div>

      {mega && (
        <div
          id="category-menu"
          data-lenis-prevent
          className="absolute inset-x-3 top-full mt-2 hidden overscroll-contain sm:inset-x-4 xl:block"
          onMouseEnter={openMega}
          onMouseLeave={closeMega}
        >
          <div className="mx-auto max-w-7xl">
            <CategoryMegaMenu counts={counts} onNavigate={() => setMega(false)} />
          </div>
        </div>
      )}

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Mobile menu"
          data-lenis-prevent
          className="mx-0 mt-2 max-h-[80dvh] overflow-y-auto overscroll-contain rounded-2xl border border-line-strong/80 bg-surface/94 px-4 py-3 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.65)] backdrop-blur-2xl dark:border-white/15 dark:bg-[#0e1118]/96 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_26px_54px_-24px_rgba(0,0,0,0.94)] xl:hidden"
        >
          {NAV.slice(0, 2).map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              aria-current={active(n.href) ? "page" : undefined}
              className="nav-pill press mb-1 flex items-center gap-3 px-3 py-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]"
            >
              <n.icon className="size-4 shrink-0" aria-hidden />
              {n.label}
            </Link>
          ))}
          <p className="mt-3 mb-1 px-3 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Popular categories</p>
          <div className="mb-3 flex flex-wrap gap-1.5 px-3">
            {QUICK_CATEGORY_SLUGS.slice(0, 8).map((slug) => {
              const c = getCategory(slug)!;
              return (
                <Link
                  key={slug}
                  href={`/repos/${slug}`}
                  onClick={() => setOpen(false)}
                  className="chip press inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]"
                >
                  <CategoryIcon slug={slug} className="size-3 shrink-0" />
                  {c.name}
                </Link>
              );
            })}
          </div>
          {NAV.slice(2).map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              aria-current={active(n.href) ? "page" : undefined}
              className="nav-pill press mb-1 flex items-center gap-3 px-3 py-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]"
            >
              <n.icon className="size-4 shrink-0" aria-hidden />
              {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

/**
 * Thumb-reach navigation for phones.
 *
 * `position: fixed` anchors to the *layout* viewport, which on mobile can be
 * taller than what the user can actually see (measured 896px vs 844px visible in
 * one case, and the on-screen keyboard does the same thing). Left alone, the dock
 * sits partly off-screen. We therefore offset it by the difference between the
 * layout viewport and the visual viewport, tracked live.
 */
export function MobileDock() {
  const pathname = usePathname();
  const [gap, setGap] = useState(0);

  useEffect(() => {
    const vv = window.visualViewport;
    const apply = () => {
      const hidden = vv ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0;
      setGap(hidden);
    };
    apply();
    vv?.addEventListener("resize", apply);
    vv?.addEventListener("scroll", apply);
    window.addEventListener("resize", apply);
    window.addEventListener("orientationchange", apply);
    return () => {
      vv?.removeEventListener("resize", apply);
      vv?.removeEventListener("scroll", apply);
      window.removeEventListener("resize", apply);
      window.removeEventListener("orientationchange", apply);
    };
  }, []);

  const active = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/"));
  return (
    <nav
      aria-label="Main"
      style={{ bottom: `calc(0.75rem + ${gap}px)` }}
      className="fixed inset-x-3 z-40 rounded-2xl border border-line-strong/80 bg-surface/94 px-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_20px_46px_-20px_rgba(0,0,0,0.65)] backdrop-blur-2xl dark:border-white/15 dark:bg-[#0d1016]/94 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_20px_46px_-20px_rgba(0,0,0,0.92)] md:hidden"
    >
      <ul className="flex items-stretch justify-between">
        {NAV.map((n) => {
          const on = active(n.href);
          return (
            <li key={n.href} className="min-w-0 flex-1">
              <Link
                href={n.href}
                aria-current={on ? "page" : undefined}
                className={`press flex flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] ${
                  on
                    ? "bg-accent-soft text-accent-fg dark:bg-white/12 dark:text-white"
                    : "text-muted hover:text-fg"
                }`}
              >
                <n.icon className={`size-[18px] ${on ? "stroke-[2.4]" : ""}`} aria-hidden />
                <span className="max-w-full truncate">{n.short}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
