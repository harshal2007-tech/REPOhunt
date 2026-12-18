import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Compass, Database, GraduationCap, HelpCircle, Layers, ShieldCheck, Sparkles } from "lucide-react";
import { PageHeader, SectionHeader } from "@/components/ui";
import { AboutGuide } from "@/components/about-guide";
import { CATEGORIES, CATEGORY_GROUPS } from "@/data/categories";
import { GLOSSARY } from "@/lib/beginner";

export const metadata: Metadata = { title: "About" };

const SECTIONS: { icon: React.ReactNode; title: string; body: React.ReactNode }[] = [
  {
    icon: <Compass className="size-5" aria-hidden />,
    title: "What RepoHunt does",
    body: (
      <>
        RepoHunt helps you find useful open-source repositories and developer tools on GitHub. It organises them into {CATEGORIES.length} plain-English categories across{" "}
        {CATEGORY_GROUPS.length} areas ({CATEGORY_GROUPS.join(", ")}) so you can quickly see what exists for frontend, backend, databases, security, testing, AI development
        and more.
      </>
    ),
  },
  {
    icon: <GraduationCap className="size-5" aria-hidden />,
    title: "Why it was created",
    body: "GitHub has millions of repositories, and beginners often don't know which ones to trust or even what to search for. RepoHunt makes that first step easier by grouping proven tools, explaining them simply and showing the facts you need to judge them.",
  },
  {
    icon: <Layers className="size-5" aria-hidden />,
    title: "Who it helps",
    body: "Beginners and experienced developers, vibe coders, hackathon and coding-competition participants, students building college projects, and anyone building websites, SaaS products or apps.",
  },
  {
    icon: <Database className="size-5" aria-hidden />,
    title: "How discovery works",
    body: (
      <>
        Each category and subcategory has GitHub search queries (for example <code className="rounded bg-surface-2 px-1 font-mono text-xs">topic:react</code> or{" "}
        <code className="rounded bg-surface-2 px-1 font-mono text-xs">topic:vector-database</code>) combined with quality filters: not a fork, not archived, a minimum number of
        stars, and code activity within the last 18 months. Separate queries look for newly created repositories so new projects keep appearing. Results are deduplicated by
        GitHub&apos;s unique repository ID, and one repository can belong to several categories.
      </>
    ),
  },
  {
    icon: <Sparkles className="size-5" aria-hidden />,
    title: "How information is collected",
    body: (
      <>
        All data comes from the official GitHub REST and GraphQL APIs. Nothing is scraped or invented. Metadata is stored in a local database and refreshed periodically (every
        6 hours by default, with a full discovery sweep daily), and every page shows when the data was last refreshed. If GitHub&apos;s rate limit is reached, RepoHunt keeps
        showing the cached data and says so.
        <span className="mt-2 block">
          <strong>Trending</strong> is calculated only from RepoHunt&apos;s own daily star snapshots. GitHub does not publish star history, so trending fills in as snapshots
          build up. <strong>Rising stars</strong> is a different measure (stars per day since the repository was created) and is labelled as such.{" "}
          <strong>Beginner-friendly</strong> is shown only when there is evidence: an open-source license, a README with an installation or getting-started section, a
          description, and a code push within the last year.
        </span>
      </>
    ),
  },
  {
    icon: <ShieldCheck className="size-5" aria-hidden />,
    title: "Privacy and safety",
    body: "There are no accounts, no tracking and no analytics. Bookmarks stay in your browser's local storage. Download ZIP links point to GitHub's official source archives, and nothing is ever run automatically. A popular repository is not automatically a safe one, so always review code and read the license before using it.",
  },
];

const FAQ = [
  {
    q: "Is RepoHunt affiliated with GitHub?",
    a: "No. RepoHunt reads public data from the official GitHub API and is not affiliated with, endorsed by or sponsored by GitHub.",
  },
  {
    q: "Why does a repository appear in more than one category?",
    a: "A project can genuinely belong to several areas (for example a database driver for Node.js). Deduplication happens per repository, not per category, so the same repository is never listed twice inside one category.",
  },
  {
    q: "Why is Trending empty sometimes?",
    a: "Trending is measured from RepoHunt's own daily star snapshots. Until enough days have been recorded there is nothing to compare, so the site shows Rising stars instead and labels it plainly.",
  },
  {
    q: "Does 'popular' mean 'safe'?",
    a: "No. Stars measure attention, not quality or safety. Every repository page shows the license, the last code push and warnings such as archived or missing licence so you can make your own call.",
  },
  {
    q: "Can I use this offline?",
    a: "The catalogue lives in a local database. Once collected, every page renders from that store, so browsing and searching keep working even when GitHub is unreachable.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="How it works"
        title={
          <>
            A field guide, <span className="font-serif font-normal italic text-accent-grad">not a leaderboard</span>.
          </>
        }
        description="RepoHunt explains what each area of open source is for, then shows you the strongest repositories in it with the facts you need to judge them."
      >
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/repos" className="btn-primary group inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold">
            Browse categories <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
          <Link href="/explore" className="press inline-flex h-11 items-center gap-2 rounded-xl border border-line-strong bg-surface/70 px-5 text-sm font-medium backdrop-blur hover:bg-surface-2">
            Search the index
          </Link>
        </div>
      </PageHeader>

      <div className="mx-auto max-w-3xl px-4 pb-12 pt-8 sm:px-6">
        <AboutGuide />

        <div className="stagger mt-10 space-y-4">
          {SECTIONS.map((s) => (
            <section key={s.title} className="funky-card group rounded-3xl border border-line p-6">
              <span className="card-rail" aria-hidden />
              <h2 className="relative flex items-center gap-3 text-base font-semibold tracking-tight">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2 text-accent">{s.icon}</span>
                {s.title}
              </h2>
              <div className="relative mt-3 text-sm leading-6 text-fg-2">{s.body}</div>
              <span className="card-shine" aria-hidden />
            </section>
          ))}
        </div>

        <section className="mt-16">
          <SectionHeader eyebrow="Plain English" icon={<BookOpen className="size-4 text-accent" aria-hidden />} title="GitHub words, translated" description="The terms you will see on every repository page." />
          <dl className="stagger grid gap-3 sm:grid-cols-2">
            {Object.entries(GLOSSARY).map(([term, meaning]) => (
              <div key={term} className="rounded-2xl border border-line bg-surface p-4">
                <dt className="text-sm font-semibold tracking-tight">{term}</dt>
                <dd className="mt-1 text-xs leading-relaxed text-muted">{meaning}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-16">
          <SectionHeader eyebrow="Questions" icon={<HelpCircle className="size-4 text-accent-2" aria-hidden />} title="Frequently asked" />
          <div className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface">
            {FAQ.map((item) => (
              <details key={item.q} className="group px-5 py-4">
                <summary className="flex cursor-pointer items-center gap-2 text-sm font-medium marker:content-[''] [&::-webkit-details-marker]:hidden">
                  <CheckCircle2 className="size-4 shrink-0 text-ok" aria-hidden />
                  {item.q}
                  <ArrowRight className="ml-auto size-4 shrink-0 text-muted transition-transform group-open:rotate-90" aria-hidden />
                </summary>
                <p className="mt-2 pl-6 text-sm leading-6 text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
