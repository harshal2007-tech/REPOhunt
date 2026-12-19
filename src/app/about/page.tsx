import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Compass, GraduationCap, HelpCircle, ShieldCheck, Sparkles } from "lucide-react";
import { PageHeader, SectionHeader } from "@/components/ui";
import { AboutGuide } from "@/components/about-guide";
import { CATEGORIES, CATEGORY_GROUPS } from "@/data/categories";
import { GLOSSARY } from "@/lib/beginner";

export const metadata: Metadata = { title: "About", alternates: { canonical: "/about" } };

const SECTIONS: { icon: React.ReactNode; title: string; body: React.ReactNode }[] = [
  {
    icon: <Compass className="size-5" aria-hidden="true" />,
    title: "What RepoHunt does",
    body: (
      <>
        RepoHunt is a plain-English map of GitHub, made for beginners and anyone who has never used GitHub before. It organises repositories into {CATEGORIES.length}{" "}
        categories across {CATEGORY_GROUPS.length} areas ({CATEGORY_GROUPS.join(", ")}) and explains what each one is for, so you can see what exists for frontend,
        backend, databases, security, testing, AI and more without knowing what to search for.
      </>
    ),
  },
  {
    icon: <GraduationCap className="size-5" aria-hidden="true" />,
    title: "Why it was created",
    body: "GitHub has millions of repositories, and beginners often don't know which ones to trust or even what to search for. RepoHunt makes that first step easier by grouping proven tools, explaining them simply and showing the licence, last code push and warnings you need to judge them.",
  },
  {
    icon: <Sparkles className="size-5" aria-hidden="true" />,
    title: "How information is collected",
    body: (
      <>
        All data comes from the official GitHub REST and GraphQL APIs — nothing is scraped or invented. It is stored locally, refreshed periodically (every 6 hours by default,
        with a full discovery sweep daily), and every page shows when it was last refreshed.{" "}
        <strong>Trending</strong> is calculated from RepoHunt&apos;s own daily star snapshots. <strong>Beginner-friendly</strong> is shown only when there is evidence: an
        open-source licence, a README with an installation or getting-started section, a description, and a code push within the last year.
      </>
    ),
  },
  {
    icon: <ShieldCheck className="size-5" aria-hidden="true" />,
    title: "Privacy and safety",
    body: "There are no accounts, no tracking and no analytics. Bookmarks stay in your browser's local storage, and Download ZIP links point to GitHub's official archives — nothing is ever run automatically. A popular repository is not automatically safe, so always review the code and read the licence first.",
  },
];

const FAQ = [
  {
    q: "Do I need to know GitHub to use RepoHunt?",
    a: "No. Categories, repository facts and warnings are written in plain English. You can browse, search and bookmark without an account; you only need GitHub when you decide to download or contribute.",
  },
  {
    q: "Is RepoHunt affiliated with GitHub?",
    a: "No. RepoHunt reads public data from the official GitHub API and is not affiliated with, endorsed by or sponsored by GitHub.",
  },
  {
    q: "Does \u201Cpopular\u201D mean \u201Csafe\u201D?",
    a: "No. Stars measure attention, not quality or safety. Check the licence, the last code push and the README before you use anything.",
  },
  {
    q: "Why does a repository appear in more than one category?",
    a: "A project can genuinely belong to several areas (for example a database driver for Node.js). The same repository is never listed twice inside one category.",
  },
];

const GLOSSARY_ENTRIES = Object.entries(GLOSSARY);

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="How it works"
        title={
          <>
            A field guide, <span className="font-serif font-normal italic text-brand">not a leaderboard</span>.
          </>
        }
        description="A plain-English guide to open source for beginners and anyone who has never used GitHub before. RepoHunt explains what each area is for, then shows the strongest active repositories with the facts you need to judge them."
      >
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/repos" className="btn-primary press touch-manipulation group inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold">
            Browse categories <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
          <Link
            href="/explore"
            className="btn-ghost press touch-manipulation inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-medium"
          >
            <span>Search the index</span>
          </Link>
        </div>
      </PageHeader>

      <div className="mx-auto max-w-3xl px-4 pb-12 pt-8 sm:px-6">
        <AboutGuide />

        <div className="stagger mt-10 space-y-4">
          {SECTIONS.map((s) => (
            <section key={s.title} className="funky-card cv-grid-card group rounded-3xl border border-line p-6">
              <span className="card-rail" aria-hidden="true" />
              <h2 className="relative flex items-center gap-3 text-base font-semibold tracking-tight text-balance">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2 text-accent">{s.icon}</span>
                {s.title}
              </h2>
              <div className="relative mt-3 break-words text-sm leading-6 text-fg-2 text-pretty">{s.body}</div>
              <span className="card-shine" aria-hidden="true" />
            </section>
          ))}
        </div>

        <section className="cv-section mt-16" aria-labelledby="glossary">
          <SectionHeader
            headingId="glossary"
            eyebrow="Plain English"
            icon={<BookOpen className="size-4 text-accent" aria-hidden="true" />}
            title="GitHub words, translated"
            description="The terms you will see on every repository page."
          />
          <dl className="stagger grid gap-3 sm:grid-cols-2">
            {GLOSSARY_ENTRIES.map(([term, meaning]) => (
              <div key={term} className="cv-grid-card min-w-0 rounded-2xl border border-line bg-surface p-4">
                <dt className="text-sm font-semibold tracking-tight">{term}</dt>
                <dd className="mt-1 break-words text-xs leading-relaxed text-muted text-pretty">{meaning}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="cv-section mt-16" aria-labelledby="faq">
          <SectionHeader
            headingId="faq"
            eyebrow="Questions"
            icon={<HelpCircle className="size-4 text-accent-2" aria-hidden="true" />}
            title="Frequently asked"
          />
          <div className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface">
            {FAQ.map((item) => (
              <details key={item.q} className="group px-5 py-3.5">
                <summary className="touch-manipulation flex min-h-11 cursor-pointer list-none items-center gap-2.5 text-sm font-medium marker:content-[''] [&::-webkit-details-marker]:hidden">
                  <CheckCircle2 className="size-4 shrink-0 text-ok" aria-hidden="true" />
                  <span className="min-w-0 flex-1 text-pretty">{item.q}</span>
                  <ArrowRight className="ml-auto size-4 shrink-0 text-muted transition-transform group-open:rotate-90" aria-hidden="true" />
                </summary>
                <p className="mt-2 break-words pb-1 pl-6 text-sm leading-6 text-muted text-pretty">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
