import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight, Bookmark, Database as DatabaseIcon, GraduationCap,
  MousePointerClick, ShieldCheck,
} from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { FreshnessBadge } from "@/components/freshness";
import { MiniBot } from "@/components/bot-sprite";
import { RepoGrid } from "@/components/repo-card";
import { HeroShader } from "@/components/hero-shader";
import { ScoutPatrol } from "@/components/scout-robot";
import { HeroSearch } from "@/components/search-input";
import { GridSkeleton } from "@/components/skeletons";
import { EmptyState, Eyebrow, SectionHeader } from "@/components/ui";
import { CATEGORIES, categoriesByGroup } from "@/data/categories";
import { beginnerPicks, categoryCounts, getFreshness } from "@/lib/db/store";
import type { RepoPage } from "@/lib/types";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export const dynamic = "force-dynamic";

const INT_FMT = new Intl.NumberFormat("en-US");
const RING_INDICES = [0, 1, 2, 3, 4, 5, 6, 7] as const;

const GROUPS = categoriesByGroup();
const GROUP_OFFSETS: number[] = [];
GROUPS.reduce((acc, g) => {
  GROUP_OFFSETS.push(acc);
  return acc + g.categories.length;
}, 0);

/** Refined architectural contour lines across the hero stage. */
function Scribbles() {
  return (
    <svg className="scribble pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
      <path d="M-40 230C90 130 230 300 360 210S560 70 640 170S570 360 470 310S510 120 700 110S980 270 1090 170S1300 50 1480 150" pathLength={1} stroke="var(--hero-accent)" strokeWidth="1.35" strokeLinecap="round" strokeOpacity=".22" />
      <path d="M-60 640C70 540 190 720 310 610S430 430 570 480S610 650 510 610S460 470 640 430" pathLength={1} stroke="var(--hero-accent-2)" strokeWidth="1.35" strokeLinecap="round" strokeOpacity=".16" />
      <path d="M1500 540C1380 620 1260 460 1160 540S1000 720 900 610S960 430 1090 460S1230 610 1310 390S1420 270 1500 310" pathLength={1} stroke="var(--hero-accent)" strokeWidth="1.35" strokeLinecap="round" strokeOpacity=".16" />
      <path d="M760 -30C820 50 700 110 770 180S940 210 920 120S820 60 860 -30" pathLength={1} stroke="var(--hero-accent-2)" strokeWidth="1.35" strokeLinecap="round" strokeOpacity=".18" />
    </svg>
  );
}

function Letters({ text, base }: { text: string; base: number }) {
  return (
    <>
      {[...text].map((ch, i) => (
        <span key={i} className="rl" style={{ animationDelay: `${base + i * 0.04}s` }}>
          {ch === " " ? "\u00A0" : ch}
        </span>
      ))}
    </>
  );
}

const GITHUB_PATH =
  "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z";

/* ══════════════════════════════ 1. Hero ═══════════════════════════════════ */

function Hero({ repoCount }: { repoCount: number }) {
  const formattedCount = repoCount > 0 ? INT_FMT.format(repoCount) : null;
  return (
    <section className="paper-stage relative -mt-16 overflow-hidden pt-[90px] sm:pt-[100px] lg:pt-[112px]">
      <HeroShader />
      <Scribbles />
      <div className="hero-spotlight pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
        {/* Sits clearly below the sticky glass header — never touching the pill. */}
        <div className="hero-badges flex flex-wrap items-center gap-1.5 sm:gap-2">
          <Link
            href="/explore"
            className="press touch-manipulation group inline-flex items-center gap-2 rounded-full border border-white/45 bg-white/55 py-1 pl-1 pr-2.5 text-[11px] text-fg-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] transition-colors hover:border-brand dark:border-white/15 dark:bg-white/[0.06] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] dark:hover:border-white/35 sm:gap-2.5 sm:pl-1.5 sm:pr-3 sm:text-xs"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full bg-fg px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-bg sm:px-2 sm:text-[10px]">
              <span className="live-dot !bg-bg" aria-hidden="true" /> Live
            </span>
            <span className="tabular-nums sm:hidden">{formattedCount ? `${formattedCount} repos` : "Live index"}</span>
            <span className="hidden tabular-nums sm:inline">
              {formattedCount ? `${formattedCount} repositories · ${CATEGORIES.length} categories` : `${CATEGORIES.length} categories indexed`}
            </span>
            <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
          <Link
            href="/explore?beginner=1"
            className="press touch-manipulation inline-flex items-center gap-1.5 rounded-full border border-white/45 bg-white/55 px-2.5 py-1 text-[11px] font-medium text-fg-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] transition-colors hover:border-brand dark:border-white/15 dark:bg-white/[0.06] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] dark:hover:border-white/35 sm:px-3 sm:text-xs"
          >
            <GraduationCap className="size-3.5" style={{ color: "var(--hero-accent)" }} aria-hidden="true" />
            Built for beginners
          </Link>
        </div>

        {/* ── Two-column stage: slogan card with waving Aegis + search on the left,
            the spinning GitHub coin in its orbit on the right. On phones and
            tablets the coin stage leads so both marks sit in the first viewport. ── */}
        <div className="mt-3 grid items-center gap-2 sm:mt-6 sm:gap-6 lg:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)] lg:gap-10 xl:gap-12">
          {/* LEFT: glass slogan card with poised waving Aegis inside, intro, search, CTAs */}
          <div className="hero-copy min-w-0">
            <div className="slogan-box hero-say relative z-10 w-full max-w-2xl px-4 pb-3.5 pt-3 text-left sm:px-7 sm:pb-5 sm:pt-5 lg:max-w-none">
              <span className="corner" aria-hidden="true" />
              <span className="corner" aria-hidden="true" />
              <span className="corner" aria-hidden="true" />
              <span className="corner" aria-hidden="true" />
              <span className="slogan-sheen" aria-hidden="true" />

              <div className="hero-say-head relative mb-1 flex items-center justify-between gap-3 font-mono text-[9px] uppercase tracking-[0.13em] sm:mb-2.5 sm:text-[10px] sm:tracking-[0.2em]">
                <span className="hero-say-kicker">
                  Aegis says
                </span>
                <span className="hero-say-meta">
                  <GraduationCap className="size-3" aria-hidden="true" /> No GitHub needed
                </span>
              </div>

              <div className="hero-say-lockup relative">
                <div className="hero-say-copy">
                  <h1 className="hero-title relative font-display uppercase">
                    <span className="sr-only">Hunt your repo. </span>
                    <span aria-hidden="true">
                      <span className="hero-line block">
                        <Letters text="HUNT" base={0.08} />
                      </span>
                      <span className="hero-line block">
                        <Letters text="YOUR" base={0.26} />{" "}
                        <span className="word hero-repo text-hero-grad font-serif font-normal normal-case italic" style={{ animationDelay: "0.48s" }}>
                          Repo
                        </span>
                      </span>
                    </span>
                  </h1>

                  <svg className="hero-swoosh" viewBox="0 0 340 16" fill="none" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M3 10.5C84 3.5 216 2.5 337 7.5" pathLength={1} stroke="var(--hero-accent)" strokeWidth="3.2" strokeLinecap="round" />
                    <path d="M12 14C96 8.5 228 8 328 12" pathLength={1} stroke="var(--hero-accent-2)" strokeWidth="1.5" strokeLinecap="round" opacity=".55" />
                  </svg>
                </div>

                {/* Aegis stands poised inside the card and waves smoothly. */}
                <div className="hero-say-bot" aria-hidden="true">
                  <ScoutPatrol />
                </div>
              </div>
            </div>

            <p className="mt-2.5 max-w-xl text-sm leading-[22px] text-fg-2 text-pretty sm:mt-5 sm:text-base sm:leading-7">
              New to GitHub? RepoHunt maps it into {CATEGORIES.length} plain-English categories so you can start building.
            </p>

            <div className="mt-2 max-w-xl sm:mt-5">
              <HeroSearch />
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 sm:mt-5 sm:gap-3">
              <Link href="/explore" data-magnetic className="btn-primary press touch-manipulation group inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold min-[390px]:h-11 min-[390px]:gap-2 min-[390px]:px-3.5 min-[390px]:text-sm min-[400px]:px-4 sm:px-6">
                <span className="flex items-center gap-1.5 min-[390px]:gap-2">
                  Explore the index
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5 min-[390px]:size-4" aria-hidden="true" />
                </span>
              </Link>
              <Link href="#categories" className="btn-ghost press touch-manipulation inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium min-[390px]:h-11 min-[390px]:gap-2 min-[390px]:px-3.5 min-[390px]:text-sm min-[400px]:px-4 sm:px-6">
                <span>Browse categories</span>
              </Link>
              <FreshnessBadge />
            </div>
          </div>

          {/* RIGHT (desktop) / FIRST (phone & tablet): the spinning GitHub coin in its orbit */}
          <div className="hero-visual relative order-first min-w-0 lg:order-none">
            <div className="hero-scene w-full max-w-[22rem] sm:max-w-[24rem] lg:max-w-none">
              <div className="hero-orbit" aria-hidden="true" />

              <div className="hero-coin">
                <div className="coin-float relative">
                  <span className="coin-aura" aria-hidden="true" />
                  <div className="ring-carousel" aria-hidden="true">
                    {RING_INDICES.map((i) => (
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
                      <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                        <path d={GITHUB_PATH} />
                      </svg>
                    </div>
                    <div className="coin-face back">
                      <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                        <path d={GITHUB_PATH} />
                      </svg>
                    </div>
                  </div>
                </div>
                <div className="coin-shadow mx-auto mt-2 w-[48%]" aria-hidden="true" />
                <span className="float-chip hidden lg:inline-flex" style={{ left: "-46%", top: "6%" }}>
                  <span className="size-1.5 rounded-full" style={{ background: "var(--hero-accent)" }} aria-hidden="true" />
                  Ranked live
                </span>
                <span className="float-chip hidden lg:inline-flex" style={{ right: "-34%", bottom: "14%", animationDelay: "-3.5s" }}>
                  <span className="size-1.5 rounded-full" style={{ background: "var(--hero-accent-2)" }} aria-hidden="true" />
                  Sorted for you
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════ 2. Category boxes ═══════════════════════════ */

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
  return (
    <div className="space-y-7">
      {GROUPS.map(({ group, categories }, gi) => {
        const groupTotal = categories.reduce((n, c) => n + (counts[c.slug] ?? 0), 0);
        return (
          <div key={group}>
            <div className="mb-3 flex flex-wrap items-baseline gap-x-3 border-t border-line pt-4">
              <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-fg">{group}</h3>
              <span className="font-mono text-[10px] tabular-nums text-muted">
                {categories.length} categories · {INT_FMT.format(groupTotal)} repos
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4" data-reveal-group>
              {categories.map((c, ci) => {
                const n = counts[c.slug] ?? 0;
                const num = String((GROUP_OFFSETS[gi] ?? 0) + ci + 1).padStart(2, "0");
                return (
                  <Link
                    key={c.slug}
                    href={`/repos/${c.slug}`}
                    prefetch={false}
                    data-empty={n === 0 || undefined}
                    style={{ ["--card-accent" as string]: c.accent }}
                    className="cat-box cv-grid-card touch-manipulation group flex min-w-0 items-center gap-3 p-3.5 sm:p-4"
                  >
                    <span className="cat-art" aria-hidden="true" />
                    <span className="cat-num font-display tabular-nums" style={{ color: c.accent }} aria-hidden="true">
                      {num}
                    </span>
                    <span className="cat-mascot hidden sm:block" aria-hidden="true">
                      <div className="mascot-bob">
                        <MiniBot />
                      </div>
                      <span className="cat-bubble">{CAT_TIPS[c.slug] ?? `${c.name} repos inside!`}</span>
                    </span>
                    <span
                      className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105 sm:size-11"
                      style={{
                        borderColor: `color-mix(in srgb, ${c.accent} 45%, var(--line))`,
                        background: `color-mix(in srgb, ${c.accent} 14%, var(--surface))`,
                      }}
                    >
                      <CategoryIcon slug={c.slug} className="size-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1 sm:pr-6">
                      <span className="block truncate text-[14px] font-bold leading-tight tracking-[-0.01em] sm:text-[15px]">{c.name}</span>
                      <span className="mt-0.5 block font-mono text-[10px] tabular-nums text-muted">
                        {n > 0 ? `${INT_FMT.format(n)} repos` : "awaiting run"}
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

/* ═══════════════════════ 3. Beginner picks (streamed) ══════════════════ */

async function BeginnerPicks({ promise }: { promise: Promise<RepoPage | null> }) {
  const beginner = await promise;
  if (!beginner) {
    return (
      <EmptyState icon={<GraduationCap className="size-5" aria-hidden="true" />} title="Could not load beginner-friendly picks">
        Refresh the page or browse all beginner-friendly repositories in Explore.
      </EmptyState>
    );
  }
  if (beginner.items.length === 0) {
    return (
      <EmptyState icon={<GraduationCap className="size-5" aria-hidden="true" />} title="No README analysis yet">
        Beginner-friendly labels need README data. Run <code className="font-mono" translate="no">npm run readmes</code> to analyse the top repositories.
      </EmptyState>
    );
  }
  return <RepoGrid repos={beginner.items} />;
}

/* ═══════════════════════ 4. Start here + closing ═══════════════════════ */

const START_HERE_STEPS = [
  {
    icon: <MousePointerClick className="size-5" aria-hidden="true" />,
    title: "Pick what you are building",
    body: "Every category explains in one line what it is for, so you never have to guess a search term.",
    href: "#categories",
    link: "Browse all categories",
    accent: "var(--brand)",
  },
  {
    icon: <ShieldCheck className="size-5" aria-hidden="true" />,
    title: "Check the facts",
    body: "Each repository page shows the licence, the last code push and honest warnings. No licence means no permission to reuse.",
    href: "/about",
    link: "How checks work",
    accent: "var(--brand-2)",
  },
  {
    icon: <Bookmark className="size-5" aria-hidden="true" />,
    title: "Save it and build",
    body: "Bookmark what matters, download the source ZIP from GitHub, and read the README before you run anything.",
    href: "/bookmarks",
    link: "Your bookmarks",
    accent: "var(--fg)",
  },
] as const;

function StartHere() {
  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <div className="bg-dots pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="relative flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <Eyebrow>New to open source?</Eyebrow>
            <h2 id="start-here" className="mt-2 scroll-mt-24 text-2xl font-semibold tracking-tight text-balance sm:text-[32px]">
              Start here in <span className="font-serif font-normal italic text-brand">three steps</span>.
            </h2>
          </div>
          <p className="max-w-sm text-sm text-muted text-pretty">
            RepoHunt is written for people who are still learning. Nothing here assumes you already know the jargon.
          </p>
        </div>
        <ol className="stagger relative mt-7 grid gap-3 md:grid-cols-3">
          {START_HERE_STEPS.map((s, i) => (
            <li key={s.title} className="cat-box cv-grid-card group flex min-w-0 flex-col gap-3 p-5" style={{ ["--card-accent" as string]: s.accent }}>
              <span className="flex items-center justify-between">
                <span
                  className="inline-flex size-10 items-center justify-center rounded-xl border transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110"
                  style={{ borderColor: `color-mix(in srgb, ${s.accent} 45%, var(--line))`, background: `color-mix(in srgb, ${s.accent} 12%, var(--surface))` }}
                >
                  {s.icon}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-muted">STEP {i + 1}</span>
              </span>
              <span className="text-[15px] font-bold tracking-tight text-balance">{s.title}</span>
              <span className="text-xs leading-relaxed text-muted text-pretty">{s.body}</span>
              <Link href={s.href} className="touch-manipulation mt-auto inline-flex items-center gap-1 py-1.5 text-xs font-semibold underline-sketch">
                {s.link} <ArrowRight className="size-3 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-line bg-fg px-6 py-12 text-center text-bg dark:border-line-strong dark:bg-gradient-to-b dark:from-[#161a22] dark:to-[#0c0e13] dark:text-fg sm:px-12 sm:py-14">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_at_center,#000,transparent_72%)]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent"
          aria-hidden="true"
        />
        <h2 className="relative text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
          Stop searching. <span className="font-serif font-normal italic">Start shipping.</span>
        </h2>
        <p className="relative mx-auto mt-4 max-w-lg text-sm text-bg/80 text-pretty dark:text-fg-2 sm:text-base">
          Filter by language, licence, activity and stars. Save what matters and come back to it any time.
        </p>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/explore"
            className="press touch-manipulation group inline-flex h-11 items-center gap-2 rounded-xl bg-bg px-6 text-sm font-semibold text-fg transition-transform hover:-translate-y-0.5 dark:bg-gradient-to-b dark:from-[#f4f6fa] dark:to-[#cfd6e2] dark:text-[#090b0f]"
          >
            Start exploring <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
          <Link
            href="/bookmarks"
            className="press touch-manipulation inline-flex h-11 items-center rounded-xl border border-bg/25 px-6 text-sm font-medium transition-transform hover:-translate-y-0.5 hover:bg-bg/10 dark:border-white/20 dark:text-fg dark:hover:bg-white/10"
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
  // Kick off all three queries concurrently so zero waterfalls occur;
  // beginner picks stream in via Suspense without blocking initial paint.
  const freshnessPromise = getFreshness();
  const countsPromise = categoryCounts();
  const beginnerPromise = beginnerPicks(6).catch(() => null);

  const [freshness, counts] = await Promise.all([freshnessPromise, countsPromise]);
  const empty = freshness.repoCount === 0;

  return (
    <div className="space-y-14 pb-10 sm:space-y-20">
      {/* 1 ── hero */}
      <Hero repoCount={freshness.repoCount} />

      {empty ? (
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <EmptyState icon={<DatabaseIcon className="size-5" aria-hidden="true" />} title="No repository data collected yet">
            Add your GitHub token to <code className="font-mono" translate="no">.env.local</code> and run <code className="font-mono" translate="no">npm run collect</code> to fetch repositories from the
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

          {/* 3 ── beginner friendly */}
          <section data-reveal className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeader
              eyebrow="Start here"
              icon={<GraduationCap className="size-4 text-brand" aria-hidden="true" />}
              title="Beginner-friendly picks"
              description="An open-source licence, a README with an installation or getting-started section, a description, and a code push within the last year."
              href="/explore?beginner=1"
            />
            <Suspense fallback={<GridSkeleton count={6} />}>
              <BeginnerPicks promise={beginnerPromise} />
            </Suspense>
          </section>

          {/* 4 ── guide + closing */}
          <section data-reveal className="mx-auto max-w-7xl px-4 sm:px-6">
            <StartHere />
          </section>
        </>
      )}
    </div>
  );
}