import Link from "next/link";
import {
  ArrowRight, Bookmark, Clock, Database as DatabaseIcon, Flame, GraduationCap,
  MousePointerClick, ShieldCheck,
} from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { FreshnessBadge } from "@/components/freshness";
import { RepoGrid } from "@/components/repo-card";
import { HeroShader } from "@/components/hero-shader";
import { ScoutPatrol } from "@/components/scout-robot";
import { HeroSearch } from "@/components/search-input";
import { EmptyState, Eyebrow, SectionHeader } from "@/components/ui";
import { CATEGORIES, categoriesByGroup, getCategory } from "@/data/categories";
import { categoryCounts, getFreshness, queryRepos } from "@/lib/db/store";
import { formatCount } from "@/lib/format";
import type { RepoWithMeta } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Ember scribbles that endlessly draw themselves across the paper. */
function Scribbles() {
  return (
    <svg className="scribble pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden>
      <path d="M-40 230C90 130 230 300 360 210S560 70 640 170S570 360 470 310S510 120 700 110S980 270 1090 170S1300 50 1480 150" pathLength={1} stroke="var(--hero-accent)" strokeWidth="1.6" strokeLinecap="round" strokeOpacity=".26" />
      <path d="M-60 640C70 540 190 720 310 610S430 430 570 480S610 650 510 610S460 470 640 430" pathLength={1} stroke="var(--hero-accent-2)" strokeWidth="1.6" strokeLinecap="round" strokeOpacity=".2" />
      <path d="M1500 540C1380 620 1260 460 1160 540S1000 720 900 610S960 430 1090 460S1230 610 1310 390S1420 270 1500 310" pathLength={1} stroke="var(--hero-accent)" strokeWidth="1.6" strokeLinecap="round" strokeOpacity=".2" />
      <path d="M760 -30C820 50 700 110 770 180S940 210 920 120S820 60 860 -30" pathLength={1} stroke="var(--hero-accent-2)" strokeWidth="1.6" strokeLinecap="round" strokeOpacity=".24" />
    </svg>
  );
}

function Letters({ text, base }: { text: string; base: number }) {
  return (
    <>
      {[...text].map((ch, i) => (
        <span key={i} className="rl" style={{ animationDelay: `${base + i * 0.05}s` }}>
          {ch === " " ? "\u00A0" : ch}
        </span>
      ))}
    </>
  );
}

const GITHUB_PATH =
  "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z";

/* ══════════════════════════════ 1. Hero ═══════════════════════════════════ */

const STAR_PATH =
  "M50 0c2.4 34.5 15.5 47.6 50 50-34.5 2.4-47.6 15.5-50 50-2.4-34.5-15.5-47.6-50-50C34.5 47.6 47.6 34.5 50 0Z";

/** Slow embers drifting up behind the hero, borrowed from the reference poster. */
const EMBERS = [
  { left: "6%", bottom: "6%", delay: "0s", dur: "7.5s" },
  { left: "13%", bottom: "2%", delay: "-2.4s", dur: "8.5s" },
  { left: "27%", bottom: "12%", delay: "-4.1s", dur: "6.8s" },
  { left: "42%", bottom: "4%", delay: "-1.2s", dur: "9s" },
  { left: "58%", bottom: "9%", delay: "-3.3s", dur: "7.2s" },
  { left: "70%", bottom: "2%", delay: "-5.2s", dur: "8.2s" },
  { left: "83%", bottom: "11%", delay: "-0.8s", dur: "7.8s" },
  { left: "94%", bottom: "5%", delay: "-3.7s", dur: "9.4s" },
];

function HeroStars() {
  return (
    <div className="hero-stars pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {["st1", "st2", "st3", "st4", "st5"].map((cls) => (
        <svg key={cls} className={`hero-star ${cls}`} viewBox="0 0 100 100">
          <path d={STAR_PATH} />
          <circle cx="50" cy="50" r="7" />
        </svg>
      ))}
      {EMBERS.map((e, i) => (
        <span
          key={i}
          className="hero-ember"
          style={{ left: e.left, bottom: e.bottom, animationDelay: e.delay, animationDuration: e.dur }}
        />
      ))}
    </div>
  );
}

function Hero({ repoCount }: { repoCount: number }) {
  return (
    <section className="noise paper-stage relative -mt-16 overflow-hidden pt-16">
      <HeroShader />
      <Scribbles />
      <HeroStars />
      <div className="hero-spotlight parallax-mid pointer-events-none absolute inset-0" aria-hidden />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 sm:mt-4 sm:gap-2">
          <Link
            href="/explore"
            className="press group inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/35 py-1 pl-1 pr-2.5 text-[11px] text-fg-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] backdrop-blur-xl transition-colors hover:border-brand sm:gap-2.5 sm:pl-1.5 sm:pr-3 sm:text-xs"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full bg-fg px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-bg sm:px-2 sm:text-[10px]">
              <span className="live-dot !bg-bg" aria-hidden /> Live
            </span>
            <span className="sm:hidden">{repoCount ? `${repoCount.toLocaleString()} repos` : "Live index"}</span>
            <span className="hidden sm:inline">
              {repoCount ? `${repoCount.toLocaleString()} repositories · ${CATEGORIES.length} categories` : `${CATEGORIES.length} categories indexed`}
            </span>
            <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
          <Link
            href="/explore?beginner=1"
            className="press inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-white/35 px-2.5 py-1 text-[11px] font-medium text-fg-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] backdrop-blur-xl transition-colors hover:border-brand sm:px-3 sm:text-xs"
          >
            <GraduationCap className="size-3.5" style={{ color: "var(--hero-accent)" }} aria-hidden />
            Built for beginners
          </Link>
        </div>

        {/* ── Two-column stage: headline + search on the left, Aegis + coin on the right.
            On phones and tablets the stage leads so the robot and GitHub coin are
            inside the first viewport the moment the page opens. ── */}
        <div className="mt-1.5 grid items-center gap-1.5 sm:mt-4 sm:gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-10">
          {/* LEFT: live speech-bubble headline "HUNT YOUR REPO", intro, search, CTAs */}
          <div className="hero-copy min-w-0">
            <div className="slogan-box hero-say relative z-10 w-full max-w-2xl px-5 pb-3 pt-3 text-left sm:px-8 sm:pb-8 sm:pt-5">
              <span className="corner" aria-hidden />
              <span className="corner" aria-hidden />
              <span className="corner" aria-hidden />
              <span className="corner" aria-hidden />
              <span className="slogan-sheen" aria-hidden />
              <span className="spark" style={{ left: "8%", top: "14%" }} aria-hidden />
              <span className="spark alt" style={{ right: "10%", top: "22%" }} aria-hidden />
              <span className="spark" style={{ left: "20%", bottom: "12%", animationDelay: "-1.5s" }} aria-hidden />

              <div className="hero-say-head relative mb-1.5 flex items-center justify-between gap-3 font-mono text-[9px] uppercase tracking-[0.13em] sm:mb-2.5 sm:text-[10px] sm:tracking-[0.2em]">
                <span className="hero-say-kicker">
                  Aegis says
                  <span className="hero-say-wave" aria-hidden>
                    {[0, 1, 2, 3, 4].map((i) => (
                      <span key={i} style={{ animationDelay: `${i * -0.16}s` }} />
                    ))}
                  </span>
                </span>
                <span className="hero-say-meta">
                  <GraduationCap className="size-3" aria-hidden /> No GitHub needed
                </span>
              </div>

              <h1 className="hero-title relative font-display uppercase">
                <span className="sr-only">Hunt your repo. </span>
                <span aria-hidden>
                  <span className="hero-line block">
                    <Letters text="HUNT" base={0.12} />
                  </span>
                  <span className="hero-line block">
                    <Letters text="YOUR" base={0.36} />{" "}
                    <span className="word hero-repo text-hero-grad font-serif font-normal normal-case italic" style={{ animationDelay: "0.72s" }}>
                      Repo
                    </span>
                  </span>
                </span>
              </h1>

              <svg className="hero-swoosh" viewBox="0 0 340 16" fill="none" preserveAspectRatio="none" aria-hidden>
                <path d="M3 10.5C84 3.5 216 2.5 337 7.5" pathLength={1} stroke="var(--hero-accent)" strokeWidth="3.4" strokeLinecap="round" />
                <path d="M12 14C96 8.5 228 8 328 12" pathLength={1} stroke="var(--hero-accent-2)" strokeWidth="1.6" strokeLinecap="round" opacity=".55" />
              </svg>

              <span className="hero-say-tail" aria-hidden />
            </div>

            <p className="mt-2 max-w-xl text-sm leading-[22px] text-fg-2 text-pretty sm:mt-5 sm:text-base sm:leading-7">
              New to GitHub? RepoHunt sorts it into {CATEGORIES.length} plain-English categories so you can find the right project and start building.
            </p>

            <div className="mt-2 max-w-xl sm:mt-5">
              <HeroSearch />
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5 sm:mt-5 sm:gap-3">
              <Link href="/explore" data-magnetic className="btn-primary press group inline-flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold min-[400px]:px-4 sm:px-6">
                <span className="flex items-center gap-2">
                  Explore the index
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </Link>
              <Link href="#categories" className="btn-ghost press inline-flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium min-[400px]:px-4 sm:px-6">
                <span>Browse categories</span>
              </Link>
              <FreshnessBadge />
            </div>
          </div>

          {/* RIGHT (desktop) / FIRST (phone & tablet): Aegis + moving GitHub coin */}
          <div className="hero-visual relative order-first min-w-0 lg:order-none">
            <div className="hero-scene w-full max-w-[26rem] sm:max-w-[28rem] lg:max-w-none">
              <div className="hero-orbit" aria-hidden />

              <div className="hero-coin">
                <div className="coin-float relative">
                  <span className="coin-aura" aria-hidden />
                  <div className="ring-carousel" aria-hidden>
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                      <span
                        key={i}
                        className="ring-dot"
                        style={{
                          ["--i" as string]: i,
                          background: i % 2 ? "var(--hero-accent-2)" : "var(--hero-accent)",
                          color: i % 2 ? "var(--hero-accent-2)" : "var(--hero-accent)",
                        }}
                      />
                    ))}
                  </div>
                  <div className="coin">
                    <div className="coin-face front">
                      <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
                        <path d={GITHUB_PATH} />
                      </svg>
                    </div>
                    <div className="coin-face back">
                      <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
                        <path d={GITHUB_PATH} />
                      </svg>
                    </div>
                  </div>
                </div>
                <div className="coin-shadow mx-auto mt-2 w-[46%]" aria-hidden />
                <span className="float-chip hidden lg:inline-flex" style={{ left: "-36%", top: "-4%" }}>
                  <span className="size-1.5 rounded-full" style={{ background: "var(--hero-accent)" }} aria-hidden />
                  Ranked live
                </span>
                <span className="float-chip hidden lg:inline-flex" style={{ right: "-10%", bottom: "8%", animationDelay: "-3.5s" }}>
                  <span className="size-1.5 rounded-full" style={{ background: "var(--hero-accent-2)" }} aria-hidden />
                  Sorted for you
                </span>
              </div>

              <ScoutPatrol />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════ 2. Category boxes ═══════════════════════════ */

/** Tiny bot that introduces each category box. Purely decorative. */
function MiniBot() {
  return (
    <svg width="26" height="26" viewBox="0 0 84 84" aria-hidden>
      <line x1="42" y1="22" x2="42" y2="12" stroke="var(--brand)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="42" cy="9" r="5" fill="var(--brand)" />
      <rect x="7" y="37" width="8" height="15" rx="3.5" fill="var(--fg)" />
      <rect x="69" y="37" width="8" height="15" rx="3.5" fill="var(--fg)" />
      <rect x="14" y="21" width="56" height="46" rx="14" fill="var(--fg)" stroke="var(--brand)" strokeWidth="2" />
      <g className="mascot-eyes">
        <circle cx="32" cy="41" r="5" fill="var(--bg)" />
        <circle cx="52" cy="41" r="5" fill="var(--bg)" />
      </g>
    </svg>
  );
}

/** A friendly first sentence for every category box — new info, never a repeat
 *  of the name already written on the box. */
const CAT_TIPS: Record<string, string> = {
  frontend: "React & Next.js →",
  backend: "Express & FastAPI →",
  "full-stack": "Next.js + tRPC →",
  mobile: "React Native & Flutter →",
  desktop: "Electron & Tauri →",
  "ui-components": "Tailwind & shadcn →",
  "website-templates": "Landing pages →",
  database: "Postgres & Redis →",
  authentication: "OAuth & Passkeys →",
  "api-tools": "GraphQL & OpenAPI →",
  deployment: "Vercel & Docker →",
  devops: "K8s & CI/CD →",
  "cloud-tools": "AWS & Cloudflare →",
  monitoring: "Prometheus & OTEL →",
  "ai-tools": "Ollama & local LLMs →",
  "ai-frameworks": "PyTorch & LangChain →",
  "ai-agents": "Agent frameworks →",
  "ai-coding-harnesses": "Coding agents →",
  "mcp-servers": "Servers & clients →",
  "agent-skills": "Skills to install →",
  subagents: "Claude subagents →",
  "ai-cli-tools": "Terminal AI →",
  "rag-tools": "Vectors & RAG →",
  "llm-utilities": "Evals & prompts →",
  "cli-tools": "Terminal tools →",
  "ide-extensions": "VS Code & Neovim →",
  "git-tools": "Git clients →",
  automation: "Workflow & scraping →",
  security: "SAST & secrets →",
  testing: "Playwright & Vitest →",
  documentation: "Docs sites →",
  "package-managers": "npm & versions →",
  "open-source-apps": "Self-hosted apps →",
  "saas-templates": "Starter SaaS →",
  "starter-kits": "Boilerplates →",
  "developer-utilities": "Day-to-day tools →",
  "useful-projects": "Awesome lists →",
};

function CategoryBoxes({ counts }: { counts: Record<string, number> }) {
  const groups = categoriesByGroup();
  const offsets: number[] = [];
  groups.reduce((acc, g) => {
    offsets.push(acc);
    return acc + g.categories.length;
  }, 0);

  return (
    <div className="space-y-7">
      {groups.map(({ group, categories }, gi) => {
        const groupTotal = categories.reduce((n, c) => n + (counts[c.slug] ?? 0), 0);
        return (
          <div key={group}>
            <div className="mb-3 flex flex-wrap items-baseline gap-x-3 border-t border-line pt-4">
              <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-fg">{group}</h3>
              <span className="font-mono text-[10px] text-muted">
                {categories.length} categories · {groupTotal.toLocaleString()} repos
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" data-reveal-group>
              {categories.map((c, ci) => {
                const n = counts[c.slug] ?? 0;
                const num = String((offsets[gi] ?? 0) + ci + 1).padStart(2, "0");
                return (
                  <Link
                    key={c.slug}
                    href={`/repos/${c.slug}`}
                    data-empty={n === 0 || undefined}
                    style={{ ["--card-accent" as string]: c.accent }}
                    className="cat-box group flex items-center gap-3 p-4"
                  >
                    <span className="cat-art" aria-hidden />
                    <span className="cat-num font-display" style={{ color: c.accent }} aria-hidden>
                      {num}
                    </span>
                    <span className="cat-mascot" aria-hidden>
                      <div className="mascot-bob">
                        <MiniBot />
                      </div>
                      <span className="cat-bubble">{CAT_TIPS[c.slug] ?? `${c.name} repos inside!`}</span>
                    </span>
                    <span
                      className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110"
                      style={{
                        borderColor: `color-mix(in srgb, ${c.accent} 50%, var(--line))`,
                        background: `color-mix(in srgb, ${c.accent} 16%, var(--surface))`,
                      }}
                    >
                      <CategoryIcon slug={c.slug} className="size-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-bold leading-tight tracking-[-0.01em]">{c.name}</span>
                      <span className="mt-0.5 block font-mono text-[10px] tabular-nums text-muted">
                        {n > 0 ? `${n} repos` : "awaiting run"}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ══════════════════════════ 3. Top repositories ══════════════════════════ */

const TABS = [
  { href: "/explore?view=trending-week", label: "Trending", icon: Flame, active: true },
  { href: "/explore?view=recently-updated", label: "Recently updated", icon: Clock },
  { href: "/explore?beginner=1", label: "Beginner friendly", icon: GraduationCap },
];

function TopTabs() {
  return (
    <div className="mask-fade-x -mx-1 mb-6 overflow-x-auto px-1 pb-1">
      <div className="tab-liquid">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} data-active={t.active ? "true" : undefined}>
            <t.icon className="size-3.5" aria-hidden />
            {t.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════ 4. Start here + closing ═══════════════════════ */

function StartHere() {
  const steps = [
    {
      icon: <MousePointerClick className="size-5" aria-hidden />,
      title: "Pick what you are building",
      body: "Every category explains in one line what it is for, so you never have to guess a search term.",
      href: "#categories",
      link: "Browse all categories",
      accent: "var(--brand)",
    },
    {
      icon: <ShieldCheck className="size-5" aria-hidden />,
      title: "Check the facts",
      body: "Each repository page shows the licence, the last code push and honest warnings. No licence means no permission to reuse.",
      href: "/about",
      link: "How checks work",
      accent: "var(--brand-2)",
    },
    {
      icon: <Bookmark className="size-5" aria-hidden />,
      title: "Save it and build",
      body: "Bookmark what matters, download the source ZIP from GitHub, and read the README before you run anything.",
      href: "/bookmarks",
      link: "Your bookmarks",
      accent: "var(--fg)",
    },
  ];
  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <div className="bg-dots pointer-events-none absolute inset-0 opacity-70" aria-hidden />
        <div className="relative flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Eyebrow>New to open source?</Eyebrow>
            <h2 id="start-here" className="mt-2 text-2xl font-semibold tracking-tight sm:text-[32px]">
              Start here in <span className="font-serif font-normal italic text-brand">three steps</span>.
            </h2>
          </div>
          <p className="max-w-sm text-sm text-muted">
            RepoHunt is written for people who are still learning. Nothing here assumes you already know the jargon.
          </p>
        </div>
        <ol className="stagger relative mt-7 grid gap-3 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="cat-box group flex flex-col gap-3 p-5" style={{ ["--card-accent" as string]: s.accent }}>
              <span className="flex items-center justify-between">
                <span
                  className="inline-flex size-10 items-center justify-center rounded-xl border transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110"
                  style={{ borderColor: `color-mix(in srgb, ${s.accent} 45%, var(--line))`, background: `color-mix(in srgb, ${s.accent} 12%, var(--surface))` }}
                >
                  {s.icon}
                </span>
                <span className="font-mono text-[11px] text-muted">STEP {i + 1}</span>
              </span>
              <span className="text-[15px] font-bold tracking-tight">{s.title}</span>
              <span className="text-xs leading-relaxed text-muted">{s.body}</span>
              <Link href={s.href} className="mt-auto inline-flex items-center gap-1 text-xs font-semibold underline-sketch">
                {s.link} <ArrowRight className="size-3 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ol>
      </div>

      <div className="noise relative overflow-hidden rounded-2xl border border-line bg-fg px-6 py-14 text-center text-bg sm:px-12">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.14] [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_at_center,#000,transparent_72%)]"
          aria-hidden
        />
        <div className="animate-pulse-glow pointer-events-none absolute -left-24 top-0 h-56 w-1/2 rounded-full bg-bg/20 blur-3xl" aria-hidden />
        <h2 className="relative text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
          Stop searching. <span className="font-serif font-normal italic">Start shipping.</span>
        </h2>
        <p className="relative mx-auto mt-4 max-w-lg text-sm opacity-75 sm:text-base">
          Filter by language, licence, activity and stars. Save what matters and come back to it any time.
        </p>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/explore"
            className="press group inline-flex h-11 items-center gap-2 rounded-xl bg-bg px-6 text-sm font-semibold text-fg transition-transform hover:-translate-y-0.5"
          >
            Start exploring <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
          <Link
            href="/bookmarks"
            className="press inline-flex h-11 items-center rounded-xl border border-bg/25 px-6 text-sm font-medium transition-transform hover:-translate-y-0.5 hover:bg-bg/10"
          >
            Your bookmarks
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════ Page ══════════════════════════════════ */

export default async function DashboardPage() {
  const [freshness, counts, trending, updated, beginner] = await Promise.all([
    getFreshness(),
    categoryCounts(),
    queryRepos({ view: "trending-week", pageSize: 6 }),
    queryRepos({ view: "recently-updated", pageSize: 6 }),
    queryRepos({ sort: "stars", beginnerOnly: true, pageSize: 6 }),
  ]);
  const empty = freshness.repoCount === 0;

  return (
    <div className="space-y-14 pb-10 sm:space-y-20">
      {/* 1 ── hero */}
      <Hero repoCount={freshness.repoCount} />

      {empty ? (
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <EmptyState icon={<DatabaseIcon className="size-5" />} title="No repository data collected yet">
            Add your GitHub token to <code className="font-mono">.env.local</code> and run <code className="font-mono">npm run collect</code> to fetch repositories from the
            official GitHub API.
          </EmptyState>
        </div>
      ) : (
        <>
          {/* 2 ── categories */}
          <section id="categories" data-reveal className="mx-auto max-w-7xl scroll-mt-24 px-4 sm:px-6">
            <SectionHeader
              eyebrow="Every area, sorted"
              title={
                <span id="quick-categories">
                  Find your <span className="font-serif font-normal italic text-brand">category</span>.
                </span>
              }
              description="Frontend, backend, databases, deployment, security, tools, maintenance — all 37 areas of GitHub in plain English, every box filled and sorted by size. Pick one and copy the link straight into your prompt."
              href="/repos"
              hrefLabel="Open the directory"
            />
            <CategoryBoxes counts={counts} />
          </section>

          {/* 3 ── trending */}
          <section data-reveal className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeader
              eyebrow="Momentum · this week"
              icon={<Flame className="size-4 text-brand-2" aria-hidden />}
              title="Trending repositories"
              description="Most stars gained over the last 7 days, measured from RepoHunt's own star snapshots."
              href="/explore?view=trending-week"
            />
            <TopTabs />
            {trending.items.length ? (
              <RepoGrid repos={trending.items} ranked />
            ) : (
              <EmptyState icon={<Flame className="size-5" />} title="Trending is still warming up">
                Trending is measured from RepoHunt&apos;s own daily star snapshots, so it appears after a few days of history
                {freshness.firstSnapshotDay ? ` (recording since ${freshness.firstSnapshotDay})` : ""}. Recently updated and beginner-friendly picks are live below.
              </EmptyState>
            )}
          </section>

          {/* 4 ── recently updated */}
          <section data-reveal className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeader
              eyebrow="Fresh code"
              icon={<Clock className="size-4 text-brand" aria-hidden />}
              title="Recently updated"
              description="Repositories with the most recent code pushes."
              href="/explore?view=recently-updated"
            />
            <RepoGrid repos={updated.items} />
          </section>

          {/* 5 ── beginner friendly */}
          <section data-reveal className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeader
              eyebrow="Start here"
              icon={<GraduationCap className="size-4 text-brand" aria-hidden />}
              title="Beginner-friendly picks"
              description="An open-source licence, a README with an installation or getting-started section, a description, and a code push within the last year."
              href="/explore?beginner=1"
            />
            {beginner.items.length ? (
              <RepoGrid repos={beginner.items} />
            ) : (
              <EmptyState icon={<GraduationCap className="size-5" />} title="No README analysis yet">
                Beginner-friendly labels need README data. Run <code className="font-mono">npm run readmes</code> to analyse the top repositories.
              </EmptyState>
            )}
          </section>

          {/* 6 ── guide + closing */}
          <section data-reveal className="mx-auto max-w-7xl px-4 sm:px-6">
            <StartHere />
          </section>
        </>
      )}
    </div>
  );
}