import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { PageHeader } from "@/components/ui";
import { categoriesByGroup, CATEGORIES } from "@/data/categories";
import { categoryCounts } from "@/lib/db/store";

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

export const metadata: Metadata = { title: "GitHub Repos" };
export const dynamic = "force-dynamic";

const GROUP_ACCENT: Record<string, string> = {
  Development: "#0ea5e9",
  Infrastructure: "#22c55e",
  "AI Development": "#a855f7",
  "Developer Utilities": "#f59e0b",
  "Open Source": "#ec4899",
};

export default async function ReposDirectoryPage() {
  const counts = await categoryCounts();
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const groups = categoriesByGroup();
  const shown = groups.reduce((n, g) => n + g.categories.length, 0);

  return (
    <>
      <PageHeader
        eyebrow="The directory"
        title={
          <>
            Every <span className="font-serif font-normal italic text-brand">area</span> of open source.
          </>
        }
        description={`${shown} categories organised in plain English. Pick the area you are building in and RepoHunt shows you the strongest repositories in it.`}
      />
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6">
        {groups.map(({ group, categories }) => {
          const accent = GROUP_ACCENT[group] ?? "#2f6bff";
          const groupCount = categories.reduce((n, c) => n + (counts[c.slug] ?? 0), 0);
          return (
            <section key={group} aria-labelledby={`group-${group}`}>
              <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 id={`group-${group}`} className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
                  <span className="inline-block h-4 w-1 rounded-full" style={{ background: accent }} aria-hidden />
                  {group}
                </h2>
                <span className="font-mono text-[11px] text-muted">
                  {categories.length} categories · {groupCount.toLocaleString()} repos
                </span>
              </div>
              <div className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((c) => {
                  const n = counts[c.slug] ?? 0;
                  return (
                    <Link
                      key={c.slug}
                      href={`/repos/${c.slug}`}
                      data-empty={n === 0 || undefined}
                      style={{ ["--card-accent" as string]: c.accent }}
                      className="cat-box group flex gap-3.5 p-4"
                    >
                      <span className="cat-art" aria-hidden />
                      <span className="cat-mascot" aria-hidden>
                        <div className="mascot-bob">
                          <MiniBot />
                        </div>
                        <span className="cat-bubble">{CAT_TIPS[c.slug] ?? `${c.name} repos inside!`}</span>
                      </span>
                      <span
                        className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110"
                        style={{ borderColor: `color-mix(in srgb, ${c.accent} 50%, var(--line))`, background: `color-mix(in srgb, ${c.accent} 16%, var(--surface))` }}
                      >
                        <CategoryIcon slug={c.slug} className="size-[18px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-[16px] font-bold tracking-[-0.02em]">{c.name}</span>
                          <ArrowUpRight className="size-3.5 shrink-0 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" aria-hidden />
                          <span
                            className="ml-auto shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[10px] tabular-nums"
                            style={{ borderColor: `color-mix(in srgb, ${c.accent} 38%, var(--line))`, color: `color-mix(in srgb, ${c.accent} 82%, var(--fg))` }}
                          >
                            {n}
                          </span>
                        </span>
                        <span className="mt-1 line-clamp-2 block text-[11.5px] leading-snug text-muted">{c.summary}</span>
                        <span className="mt-2 line-clamp-1 block font-mono text-[10px] text-muted">{c.subcategories.map((s) => s.name).join(" · ")}</span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
        <p className="rounded-xl border border-dashed border-line px-4 py-3 text-center font-mono text-[11px] text-muted">
          {total.toLocaleString()} repository entries across {shown} categories. Dashed boxes appear automatically as the collector indexes them.
        </p>
      </div>
    </>
  );
}
