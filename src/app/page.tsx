import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, Bookmark, Clock, Database as DatabaseIcon, Flame, GraduationCap,
  MousePointerClick, ShieldCheck, Sparkles, Star,
} from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { Beams, LiveTape } from "@/components/decor";
import { FreshnessBadge } from "@/components/freshness";
import { RepoGrid } from "@/components/repo-card";
import { HeroShader } from "@/components/hero-shader";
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
      <path d="M-40 230C90 130 230 300 360 210S560 70 640 170S570 360 470 310S510 120 700 110S980 270 1090 170S1300 50 1480 150" pathLength={1} stroke="var(--maroon)" strokeWidth="1.6" strokeLinecap="round" strokeOpacity=".3" />
      <path d="M-60 640C70 540 190 720 310 610S430 430 570 480S610 650 510 610S460 470 640 430" pathLength={1} stroke="var(--maroon)" strokeWidth="1.6" strokeLinecap="round" strokeOpacity=".24" />
      <path d="M1500 540C1380 620 1260 460 1160 540S1000 720 900 610S960 430 1090 460S1230 610 1310 390S1420 270 1500 310" pathLength={1} stroke="#b9172e" strokeWidth="1.6" strokeLinecap="round" strokeOpacity=".22" />
      <path d="M760 -30C820 50 700 110 770 180S940 210 920 120S820 60 860 -30" pathLength={1} stroke="var(--maroon)" strokeWidth="1.6" strokeLinecap="round" strokeOpacity=".28" />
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

/** Full-body walker bot — the hero's patrolling mascot. Purely decorative. */
function Robot() {
  return (
    <svg width="128" height="170" viewBox="0 0 132 176" fill="none" aria-hidden>
      {/* antenna */}
      <g className="robot-antenna">
        <line x1="66" y1="14" x2="66" y2="3" stroke="var(--maroon)" strokeWidth="4" strokeLinecap="round" />
        <circle cx="66" cy="1" r="5.5" fill="var(--maroon)" />
      </g>
      {/* head */}
      <rect x="34" y="14" width="64" height="54" rx="18" fill="var(--fg)" stroke="var(--brand)" strokeWidth="2.5" />
      <g className="mascot-eyes">
        <circle cx="48" cy="36" r="7" fill="var(--bg)" />
        <circle cx="84" cy="36" r="7" fill="var(--bg)" />
        <circle cx="50" cy="34" r="2" fill="var(--maroon)" />
        <circle cx="86" cy="34" r="2" fill="var(--maroon)" />
      </g>
      <path d="M54 52 Q66 61 78 52" stroke="var(--maroon)" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="44" cy="50" r="2.5" fill="var(--brand-2)" />
      <circle cx="88" cy="50" r="2.5" fill="var(--brand-2)" />
      {/* neck */}
      <rect x="56" y="68" width="20" height="12" rx="4" fill="var(--fg-2)" />
      {/* torso */}
      <rect x="26" y="80" width="80" height="54" rx="20" fill="var(--fg)" stroke="var(--brand)" strokeWidth="2" />
      <circle className="robot-core-ring" cx="66" cy="106" r="16" fill="none" stroke="var(--maroon)" strokeOpacity="0.35" strokeWidth="2.5" />
      <circle className="robot-core" cx="66" cy="106" r="11" fill="var(--maroon)" />
      <circle cx="40" cy="92" r="3" fill="var(--brand-2)" />
      <circle cx="92" cy="92" r="3" fill="var(--brand-2)" />
      {/* arms */}
      <g className="robot-arm-l">
        <rect x="12" y="84" width="12" height="42" rx="6" fill="var(--fg-2)" />
        <circle cx="18" cy="130" r="6.5" fill="var(--maroon)" />
      </g>
      <g className="robot-arm-r">
        <rect x="108" y="84" width="12" height="42" rx="6" fill="var(--fg-2)" />
        <circle cx="114" cy="130" r="6.5" fill="var(--maroon)" />
      </g>
      {/* legs */}
      <g className="robot-leg-l">
        <rect x="44" y="136" width="15" height="26" rx="7" fill="var(--fg-2)" />
        <rect x="32" y="162" width="30" height="9" rx="4.5" fill="var(--maroon)" />
      </g>
      <g className="robot-leg-r">
        <rect x="73" y="136" width="15" height="26" rx="7" fill="var(--fg-2)" />
        <rect x="70" y="162" width="30" height="9" rx="4.5" fill="var(--maroon)" />
      </g>
      {/* ground shadow */}
      <ellipse cx="66" cy="174" rx="40" ry="4" fill="var(--fg)" opacity="0.14" />
    </svg>
  );
}

/* ══════════════════════════════ 1. Hero ═══════════════════════════════════ */

function Hero({ repoCount }: { repoCount: number }) {
  return (
    <section className="noise paper-stage relative -mt-16 overflow-hidden pt-16">
      <HeroShader />
      <Scribbles />
      <div className="hero-spotlight parallax-mid pointer-events-none absolute inset-0" aria-hidden />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
        {/* ── Calculated two-column stage ── */}
        <div className="mt-10 grid items-center gap-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-8">
          {/* LEFT: badge, slogan glass box, copy, search (mascot), CTAs */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <Link
                href="/explore"
                className="press group inline-flex items-center gap-2.5 rounded-full border border-white/40 bg-white/35 py-1 pl-1.5 pr-3 text-xs text-fg-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] backdrop-blur-xl transition-colors hover:border-brand"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full bg-fg px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-bg">
                  <span className="live-dot !bg-bg" aria-hidden /> Live
                </span>
                {repoCount ? `${repoCount.toLocaleString()} repositories · ${CATEGORIES.length} categories` : `${CATEGORIES.length} categories indexed`}
                <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </div>

            <div className="slogan-box mt-6 w-full max-w-xl px-6 py-7 text-left sm:px-8 sm:py-9">
              <span className="corner" aria-hidden />
              <span className="corner" aria-hidden />
              <span className="corner" aria-hidden />
              <span className="corner" aria-hidden />
              <span className="slogan-sheen" aria-hidden />
              <span className="spark" style={{ left: "10%", top: "16%" }} aria-hidden />
              <span className="spark alt" style={{ right: "12%", top: "26%" }} aria-hidden />
              <span className="spark" style={{ left: "18%", bottom: "14%", animationDelay: "-1.5s" }} aria-hidden />
              <div className="relative mb-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.24em]">
                <span className="text-brand-2" style={{ color: "var(--hero-accent-2)" }}>RepoHunt index</span>
                <span className="text-muted">37 categories · live</span>
              </div>
              <h1 className="font-display relative text-[clamp(48px,7vw,88px)] uppercase leading-[0.94] tracking-[0.005em]">
                <span className="sr-only">Find best. Build better. </span>
                <span aria-hidden>
                  <Letters text="FIND BEST." base={0.15} />
                  <br />
                  <Letters text="BUILD" base={0.55} />{" "}
                  <span className="word text-hero-grad font-serif text-[1.04em] font-normal normal-case italic tracking-[-0.02em]" style={{ animationDelay: "0.85s" }}>
                    better.
                  </span>
                </span>
              </h1>
            </div>

            <p className="mt-6 max-w-xl text-sm leading-6 text-fg-2 text-pretty sm:text-base">
              Every area of GitHub sorted into {CATEGORIES.length} plain-English categories — frontend, backend, databases, deployment, security, AI tools and
              more — so you can find the right repository without knowing what to search for.
            </p>

            {/* Search bar */}
            <div className="mt-10 max-w-xl">
              <HeroSearch />
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/explore" data-magnetic className="btn-primary press group inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-semibold">
                <span className="flex items-center gap-2">
                  Explore the index
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </Link>
              <Link href="#categories" className="btn-ghost press inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-medium">
                <span>Browse categories</span>
              </Link>
              <FreshnessBadge />
            </div>
          </div>

          {/* RIGHT: glass tube with the 3D GitHub coin */}
          <div className="relative order-first lg:order-none">
            <div
              className="glass-tube relative mx-auto grid aspect-square w-[min(380px,84vw)] place-items-center rounded-full"
              style={{ ["--mark-size" as string]: "min(252px, 62vw)" }}
            >
              <div className="tunnel3d" aria-hidden>
                {[0, 1, 2, 3, 4].map((i) => (
                  <span key={i} style={{ animationDelay: `${i * -1.2}s` }} />
                ))}
              </div>
              <div className="ring-carousel" aria-hidden>
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <span
                    key={i}
                    className="ring-dot"
                    style={{
                      transform: `rotate(${i * 45}deg) translateY(calc(var(--mark-size) * -0.72))`,
                      background: i % 2 ? "var(--ember)" : "var(--brand)",
                      color: i % 2 ? "var(--ember)" : "var(--brand)",
                    }}
                  />
                ))}
              </div>
              <div className="coin-float relative z-10">
                <span className="coin-aura" aria-hidden />
                <div className="coin" style={{ ["--mark-size" as string]: "min(252px, 62vw)" }}>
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
              <span className="float-chip hidden sm:inline-flex" style={{ left: "-4%", top: "10%" }}>
                <span className="size-1.5 rounded-full" style={{ background: "var(--hero-accent)" }} aria-hidden />
                Ranked live
              </span>
              <span className="float-chip hidden sm:inline-flex" style={{ right: "-2%", bottom: "8%", animationDelay: "-3.5s" }}>
                <span className="size-1.5 rounded-full" style={{ background: "var(--hero-accent-2)" }} aria-hidden />
                Sorted for you
              </span>
            </div>
            <div className="coin-shadow mx-auto mt-5 w-[46%]" aria-hidden />
          </div>
        </div>
      </div>

      {/* ── Full-body robot patrol: walks the whole stage left → right, 24/7,
           carrying its "Hunt your repo" line. ── */}
      <div className="relative z-10 mx-auto mt-1 flex h-[196px] max-w-[1400px] items-center overflow-hidden px-0" aria-hidden>
        <div className="robot-patrol pointer-events-none absolute left-0 top-1/2 -mt-[86px]">
          <div className="flex items-center gap-4">
            <div className="robot-speech">
              Hunt your repo — search anything ✦
            </div>
            <div className="robot-bob">
              <Robot />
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
      <line x1="42" y1="22" x2="42" y2="12" stroke="var(--maroon)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="42" cy="9" r="5" fill="var(--maroon)" />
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
  { href: "/explore?view=most-starred", label: "Most starred", icon: Star },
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
  const [freshness, counts, trending, popular, updated, beginner] = await Promise.all([
    getFreshness(),
    categoryCounts(),
    queryRepos({ view: "trending-week", pageSize: 6 }),
    queryRepos({ view: "most-starred", pageSize: 6 }),
    queryRepos({ view: "recently-updated", pageSize: 6 }),
    queryRepos({ sort: "stars", beginnerOnly: true, pageSize: 6 }),
  ]);
  const rising = trending.items.length ? null : await queryRepos({ view: "rising", pageSize: 6 });
  const empty = freshness.repoCount === 0;
  const hasDelta = trending.items.length > 0;
  const board = hasDelta ? trending.items : (rising?.items ?? []);

  return (
    <div className="space-y-20 pb-10">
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
              eyebrow={hasDelta ? "Momentum · this week" : "Momentum · rising"}
              icon={hasDelta ? <Flame className="size-4 text-brand-2" aria-hidden /> : <Sparkles className="size-4 text-brand" aria-hidden />}
              title={hasDelta ? "Trending repositories" : "Rising stars"}
              description={
                hasDelta
                  ? "Most stars gained over the last 7 days, measured from RepoHunt's own star snapshots."
                  : `Created in the last 6 months, ranked by stars per day. Weekly trending appears after 7 days of star history${freshness.firstSnapshotDay ? ` (recording since ${freshness.firstSnapshotDay})` : ""}.`
              }
              href={hasDelta ? "/explore?view=trending-week" : "/explore?view=rising"}
            />
            <TopTabs />
            <RepoGrid repos={board} ranked />
          </section>

          {/* 4 ── most starred */}
          <section data-reveal className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeader
              eyebrow="Widely used"
              icon={<Star className="size-4 text-brand-2" aria-hidden />}
              title="Most starred"
              description="The repositories with the most stars in the catalogue."
              href="/explore?view=most-starred"
            />
            <RepoGrid repos={popular.items} ranked />
          </section>

          {/* 5 ── recently updated */}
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

          {/* 6 ── beginner friendly */}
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

          {/* 7 ── guide + closing */}
          <section data-reveal className="mx-auto max-w-7xl px-4 sm:px-6">
            <StartHere />
          </section>
        </>
      )}
    </div>
  );
}