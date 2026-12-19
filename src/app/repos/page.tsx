import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { MiniBot } from "@/components/bot-sprite";
import { PageHeader } from "@/components/ui";
import { categoriesByGroup } from "@/data/categories";
import { categoryCounts } from "@/lib/db/store";

const INT_FMT = new Intl.NumberFormat("en-US");
const GROUPS = categoriesByGroup();
const SHOWN_COUNT = GROUPS.reduce((n, g) => n + g.categories.length, 0);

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

export const metadata: Metadata = { title: "GitHub Repos", alternates: { canonical: "/repos" } };
export const dynamic = "force-dynamic";

export default async function ReposDirectoryPage() {
  const counts = await categoryCounts();
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageHeader
        eyebrow="The directory"
        title={
          <>
            Every <span className="font-serif font-normal italic text-brand">area</span> of open source.
          </>
        }
        description={`${SHOWN_COUNT} categories organised in plain English. Pick the area you are building in and RepoHunt shows you the strongest repositories in it.`}
      />
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6">
        {GROUPS.map(({ group, categories }, gi) => {
          const groupCount = categories.reduce((n, c) => n + (counts[c.slug] ?? 0), 0);
          const groupId = `group-${group.toLowerCase().replace(/\s+/g, "-")}`;
          return (
            <section key={group} aria-labelledby={groupId} className={gi > 0 ? "cv-section" : undefined}>
              <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 id={groupId} className="flex scroll-mt-24 items-center gap-2.5 text-lg font-semibold tracking-tight text-balance">
                  <span className="inline-block h-4 w-1 rounded-full bg-brand" aria-hidden="true" />
                  {group}
                </h2>
                <span className="font-mono text-[11px] tabular-nums text-muted">
                  {categories.length} categories · {INT_FMT.format(groupCount)} repos
                </span>
              </div>
              <div className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((c) => {
                  const n = counts[c.slug] ?? 0;
                  return (
                    <Link
                      key={c.slug}
                      href={`/repos/${c.slug}`}
                      prefetch={false}
                      data-empty={n === 0 || undefined}
                      style={{ ["--card-accent" as string]: c.accent }}
                      className="cat-box cv-grid-card touch-manipulation group flex min-w-0 gap-3.5 p-4"
                    >
                      <span className="cat-art" aria-hidden="true" />
                      <span
                        className="cat-mascot absolute top-auto right-2.5 bottom-2 z-[3] hidden opacity-0 transition-opacity duration-200 group-hover:opacity-95 group-focus-visible:opacity-95 sm:block"
                        aria-hidden="true"
                      >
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
                          <ArrowUpRight className="size-3.5 shrink-0 -translate-x-1 opacity-0 transition-[transform,opacity] duration-300 group-hover:translate-x-0 group-hover:opacity-100" aria-hidden="true" />
                          <span className="ml-auto shrink-0 rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-fg-2">
                            {INT_FMT.format(n)}
                          </span>
                        </span>
                        <span className="mt-1 line-clamp-2 block break-words text-[11.5px] leading-snug text-muted">{c.summary}</span>
                        <span className="mt-2 line-clamp-1 block font-mono text-[10px] text-muted sm:pr-8">{c.subcategories.map((s) => s.name).join(" · ")}</span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
        <p className="rounded-xl border border-dashed border-line px-4 py-3 text-center font-mono text-[11px] tabular-nums text-muted text-pretty">
          {INT_FMT.format(total)} repository entries across {SHOWN_COUNT} categories. Dashed boxes appear automatically as the collector indexes them.
        </p>
      </div>
    </>
  );
}
