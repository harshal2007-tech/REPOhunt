import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  AlertTriangle, BookOpen, Calendar, CheckCircle2, ChevronRight, CircleDot, ExternalLink, GitBranch, GitFork, Globe,
  HelpCircle, Package, Scale, Star, Tag, Users,
} from "lucide-react";
import { CategoryBadge } from "@/components/category-icon";
import { LanguageDot } from "@/components/repo-card";
import { RepoActions } from "@/components/repo-actions";
import { getCategory, getSubcategory } from "@/data/categories";
import { GLOSSARY, languageInfo } from "@/lib/beginner";
import { getRepoByFullName, getTrendDeltas } from "@/lib/db/store";
import { daysSince, formatCount, formatDate, hasLicense, INACTIVE_DAYS, licenseLabel, timeAgo } from "@/lib/format";
import { ensureRepoDetails } from "@/lib/github/details";
import { githubReleasesUrl, isValidOwner, isValidRepoName } from "@/lib/security/url";
import type { RepoWithMeta } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ owner: string; name: string }> };

async function load(params: Props["params"]) {
  const { owner, name } = await params;
  if (!isValidOwner(owner) || !isValidRepoName(name)) return null;
  return getRepoByFullName(`${owner}/${name}`);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const repo = await load(params);
  return repo
    ? {
        title: repo.fullName,
        description: repo.description || undefined,
        alternates: { canonical: `/repo/${repo.owner}/${repo.name}` },
      }
    : { title: "Repository not found" };
}

function Stat({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 text-sm">
      <dt className="inline-flex items-center gap-2 text-muted" title={hint}>
        {icon}
        {label}
      </dt>
      <dd className="text-right font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function Warning({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2 rounded-xl border border-warn/30 bg-warn/5 px-3 py-2 text-sm text-fg-2">
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
      <span>{children}</span>
    </li>
  );
}

function Panel({ children, title, subtitle, accent }: { children: React.ReactNode; title: string; subtitle?: string; accent?: string }) {
  return (
    <section
      className="funky-card group rounded-3xl border border-line p-5"
      style={accent ? { ["--card-accent" as string]: accent } : undefined}
      aria-label={title}
    >
      <span className="card-rail" aria-hidden />
      <h2 className="relative text-sm font-semibold tracking-tight">{title}</h2>
      {subtitle && <p className="relative mt-0.5 text-xs text-muted">{subtitle}</p>}
      <div className="relative">{children}</div>
      <span className="card-shine" aria-hidden />
    </section>
  );
}

export default async function RepoPage({ params }: Props) {
  const repo = await load(params);
  if (!repo) notFound();
  const deltas = await getTrendDeltas(repo.id);
  const primary = repo.categories[0];
  const cat = primary ? getCategory(primary.category) : undefined;
  const sub = primary && primary.subcategory ? getSubcategory(primary.category, primary.subcategory) : undefined;
  const lang = languageInfo(repo.language);
  const inactiveDays = daysSince(repo.pushedAt);
  const accent = cat?.accent ?? "var(--accent)";
  const warnings = [
    repo.archived && (
      <Warning key="archived">
        This repository is <strong>archived</strong>. It is read-only and will not receive updates or security fixes.
      </Warning>
    ),
    !hasLicense(repo.licenseSpdx) && (
      <Warning key="license">
        <strong>No license detected.</strong> Without a license you have no legal permission to reuse this code.
      </Warning>
    ),
    inactiveDays > INACTIVE_DAYS && (
      <Warning key="inactive">
        No code pushed for <strong>{Math.floor(inactiveDays / 30)} months</strong>. It may be unmaintained.
      </Warning>
    ),
  ].filter(Boolean);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <Link href="/repos" className="transition-colors hover:text-fg">
          GitHub Repos
        </Link>
        {cat && (
          <>
            <ChevronRight className="size-3" aria-hidden />
            <Link href={`/repos/${cat.slug}`} className="transition-colors hover:text-fg">
              {cat.name}
            </Link>
          </>
        )}
        {cat && sub && (
          <>
            <ChevronRight className="size-3" aria-hidden />
            <Link href={`/repos/${cat.slug}?sub=${sub.slug}`} className="transition-colors hover:text-fg">
              {sub.name}
            </Link>
          </>
        )}
      </nav>

      <header
        className="funky-card relative rounded-3xl border border-line p-5 sm:p-6"
        style={{ ["--card-accent" as string]: accent }}
      >
        <span className="card-rail" aria-hidden />
        <div
          className="pointer-events-none absolute inset-0 rounded-3xl"
          style={{ background: `radial-gradient(ellipse 70% 120% at 0% 0%, color-mix(in srgb, ${accent} 16%, transparent), transparent 65%)` }}
          aria-hidden
        />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div className="flex min-w-0 gap-4">
            {repo.ownerAvatar && (
              <Image src={repo.ownerAvatar} alt="" width={56} height={56} className="size-14 shrink-0 rounded-2xl border border-line" />
            )}
            <div className="min-w-0">
              <h1 className="break-words text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
                <span className="font-normal text-muted">{repo.owner}/</span>
                {repo.name}
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-fg-2 sm:text-base">
                {repo.description || <span className="italic text-muted">No description provided by the maintainers.</span>}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
                {repo.categories.slice(0, 3).map((c) => (
                  <CategoryBadge key={c.category + c.subcategory} slug={c.category} />
                ))}
                <span className="inline-flex items-center gap-1 font-medium text-fg">
                  <Star className="size-3.5 fill-warn text-warn" aria-hidden />
                  {repo.stars.toLocaleString()}
                </span>
                <LanguageDot language={repo.language} />
                <span>Updated {timeAgo(repo.pushedAt)}</span>
              </div>
            </div>
          </div>
          <div className="w-full shrink-0 md:w-80">
            <RepoActions repo={repo} />
            {repo.homepage && (
              <a
                href={repo.homepage}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="mt-2.5 inline-flex max-w-full items-center gap-1.5 truncate text-xs text-muted transition-colors hover:text-fg"
              >
                <Globe className="size-3.5 shrink-0" aria-hidden />
                <span className="truncate">{repo.homepage.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span>
                <ExternalLink className="size-3 shrink-0" aria-hidden />
              </a>
            )}
          </div>
        </div>
        <span className="card-shine" aria-hidden />
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_350px]">
        <div className="min-w-0 space-y-8">
          <section aria-labelledby="explain">
            <h2 id="explain" className="text-lg font-semibold tracking-tight">
              Understand this repository
            </h2>
            <p className="mt-1 text-sm text-muted">In plain English, based on the repository&apos;s own information.</p>
            <dl className="mt-4 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface">
              <Explain q="What does it do?">
                {repo.description ? (
                  <>
                    {repo.description} <span className="text-muted">(from the maintainers&apos; GitHub description)</span>
                  </>
                ) : (
                  <span className="text-muted">The maintainers have not written a description. Check the README for details.</span>
                )}
              </Explain>
              {cat && (
                <>
                  <Explain q="Why is it useful?">
                    It belongs to{" "}
                    <Link href={`/repos/${cat.slug}`} className="font-medium underline underline-offset-2">
                      {cat.name}
                    </Link>
                    {sub ? <> ({sub.name})</> : null}. {cat.summary}
                  </Explain>
                  <Explain q="When should I use it?">{cat.whenToUse}</Explain>
                </>
              )}
              <Explain q="What programming language does it use?">
                {repo.language ? (
                  <>
                    <span className="font-medium">{repo.language}</span>
                    {lang ? <>: {lang.explain}</> : " (GitHub's detected primary language)."}
                  </>
                ) : (
                  <span className="text-muted">GitHub did not detect a primary language (common for documentation or list repositories).</span>
                )}
              </Explain>
              <Suspense
                fallback={
                  <Explain q="What are the prerequisites?">
                    <span className="skeleton inline-block h-4 w-64" />
                  </Explain>
                }
              >
                <DetailsSections repo={repo} prerequisites={lang?.prerequisites ?? []} />
              </Suspense>
            </dl>
          </section>

          {repo.topics.length > 0 && (
            <section aria-labelledby="topics">
              <h2 id="topics" className="text-sm font-semibold">
                Topics
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {repo.topics.map((t) => (
                  <Link
                    key={t}
                    href={`/explore?q=${encodeURIComponent(t)}`}
                    className="press rounded-full border border-line bg-surface px-2.5 py-1 font-mono text-[11px] text-fg-2 hover:border-accent/50 hover:text-accent-fg"
                  >
                    {t}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-5">
          <Panel title="Repository check" subtitle="Facts from GitHub. This is not a security audit." accent={accent}>
            {warnings.length > 0 && <ul className="mt-3 space-y-2">{warnings}</ul>}
            {warnings.length === 0 && (
              <p className="mt-3 inline-flex items-center gap-2 rounded-xl border border-ok/25 bg-ok/5 px-3 py-2 text-sm text-ok">
                <CheckCircle2 className="size-4 shrink-0" aria-hidden /> No red flags detected from GitHub metadata.
              </p>
            )}
            <dl className="mt-2 divide-y divide-line">
              <Stat icon={<Star className="size-3.5" aria-hidden />} label="Stars" value={repo.stars.toLocaleString()} hint={GLOSSARY.Stars} />
              <Stat icon={<GitFork className="size-3.5" aria-hidden />} label="Forks" value={repo.forks.toLocaleString()} hint={GLOSSARY.Forks} />
              <Stat icon={<CircleDot className="size-3.5" aria-hidden />} label="Open issues" value={repo.openIssues.toLocaleString()} hint={GLOSSARY["Open issues"]} />
              <Stat
                icon={<Scale className="size-3.5" aria-hidden />}
                label="License"
                value={hasLicense(repo.licenseSpdx) ? licenseLabel(repo.licenseSpdx) : <span className="text-warn">None</span>}
                hint={GLOSSARY.License}
              />
              <Stat icon={<Calendar className="size-3.5" aria-hidden />} label="Last code push" value={formatDate(repo.pushedAt)} />
              <Stat icon={<Calendar className="size-3.5" aria-hidden />} label="Created" value={formatDate(repo.createdAt)} />
              <Stat icon={<GitBranch className="size-3.5" aria-hidden />} label="Default branch" value={<code className="font-mono text-xs">{repo.defaultBranch}</code>} />
              <Stat
                icon={<CheckCircle2 className="size-3.5" aria-hidden />}
                label="Status"
                value={repo.archived ? <span className="text-warn">Archived</span> : "Active"}
                hint={GLOSSARY.Archived}
              />
              <Suspense fallback={null}>
                <DetailStats repo={repo} />
              </Suspense>
            </dl>
          </Panel>

          <Panel title="Star growth" subtitle="From RepoHunt's daily star snapshots. A dash means not enough history yet." accent={accent}>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
              {(["day", "week", "month"] as const).map((w) => (
                <div key={w} className="rounded-2xl border border-line bg-surface-2/60 py-2.5">
                  <dt className="font-mono text-[10px] uppercase tracking-wide text-muted">{w === "day" ? "24h" : w === "week" ? "7 days" : "30 days"}</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums">
                    {deltas[w] === null ? "–" : `${deltas[w]! >= 0 ? "+" : ""}${formatCount(deltas[w]!)}`}
                  </dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel title="About downloads">
            <p className="mt-2 text-xs leading-6 text-muted">
              <strong className="text-fg-2">Download ZIP</strong> gives you the source code of the <code className="font-mono">{repo.defaultBranch}</code> branch from github.com.
              It is not an installer, and nothing is run automatically. Ready-made programs, when the project publishes them, are on its{" "}
              <a
                href={githubReleasesUrl(repo.owner, repo.name) ?? repo.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-fg"
              >
                Releases page
              </a>
              . Review code before running it: popularity does not mean safety.
            </p>
            <p className="mt-2 text-xs text-muted">Metadata fetched {timeAgo(repo.lastFetchedAt)}.</p>
          </Panel>
        </aside>
      </div>
    </div>
  );
}

function Explain({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 p-4 sm:grid-cols-[210px_1fr] sm:gap-5 sm:p-5">
      <dt className="inline-flex items-start gap-1.5 text-sm font-medium">
        <HelpCircle className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
        {q}
      </dt>
      <dd className="text-sm leading-6 text-fg-2">{children}</dd>
    </div>
  );
}

/** README-derived sections; fetched lazily from GitHub and cached for 7 days. */
async function DetailsSections({ repo, prerequisites }: { repo: RepoWithMeta; prerequisites: string[] }) {
  const d = await ensureRepoDetails(repo);
  const readmeUrl = d?.readmeUrl ?? `${repo.htmlUrl}#readme`;
  const installUrl = d?.installAnchor ? `${repo.htmlUrl}#${encodeURIComponent(d.installAnchor)}` : null;
  return (
    <>
      <Explain q="What are the prerequisites?">
        {prerequisites.length ? (
          <>
            Projects written in {repo.language} usually need: <span className="font-medium">{prerequisites.join("; ")}</span>.
          </>
        ) : (
          <span>Not determined from the primary language.</span>
        )}
        {d?.readmeMentions.length ? (
          <span className="mt-1 block">
            The README mentions:{" "}
            {d.readmeMentions.map((m, i) => (
              <span key={m}>
                <code className="rounded bg-surface-2 px-1 py-px font-mono text-xs">{m}</code>
                {i < d.readmeMentions.length - 1 ? " " : ""}
              </span>
            ))}
          </span>
        ) : null}
        <span className="mt-1 block text-muted">Always confirm exact requirements in the README.</span>
      </Explain>
      <Explain q="Where are the installation instructions?">
        {installUrl ? (
          <a href={installUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium underline underline-offset-2">
            <BookOpen className="size-3.5" aria-hidden />
            README: &ldquo;{d!.installHeading}&rdquo; <ExternalLink className="size-3" aria-hidden />
          </a>
        ) : d?.readmeFound ? (
          <>
            <span className="inline-flex items-center gap-1 text-warn">
              <AlertTriangle className="size-3.5" aria-hidden /> No installation section was found in the README.
            </span>{" "}
            <a href={readmeUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              Read the README
            </a>{" "}
            for usage information.
          </>
        ) : d ? (
          <span className="inline-flex items-center gap-1 text-warn">
            <AlertTriangle className="size-3.5" aria-hidden /> This repository has no README, so installation documentation could not be found.
          </span>
        ) : (
          <>
            README details are not available right now (GitHub may be rate limiting).{" "}
            <a href={`${repo.htmlUrl}#readme`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              Open the README on GitHub
            </a>
            .
          </>
        )}
        {repo.homepage && (
          <span className="mt-1 block">
            Official website or docs:{" "}
            <a href={repo.homepage} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2">
              {repo.homepage.replace(/^https?:\/\//, "").replace(/\/$/, "")}
            </a>
          </span>
        )}
      </Explain>
    </>
  );
}

async function DetailStats({ repo }: { repo: RepoWithMeta }) {
  const d = await ensureRepoDetails(repo);
  if (!d) return null;
  return (
    <>
      <Stat
        icon={<BookOpen className="size-3.5" aria-hidden />}
        label="Documentation"
        value={d.readmeFound ? d.installAnchor ? "README with install guide" : "README" : <span className="text-warn">No README</span>}
      />
      <Stat
        icon={<Users className="size-3.5" aria-hidden />}
        label="Contributors"
        value={d.contributorsCount === null ? "Not available" : d.contributorsCount >= 500 ? "500+" : d.contributorsCount.toLocaleString()}
      />
      <Stat
        icon={<Tag className="size-3.5" aria-hidden />}
        label="Latest release"
        value={
          d.latestReleaseUrl && d.latestReleaseTag ? (
            <a
              href={d.latestReleaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 underline underline-offset-2"
              title={d.latestReleaseAt ? formatDate(d.latestReleaseAt) : undefined}
            >
              <Package className="size-3" aria-hidden />
              <span className="max-w-32 truncate">{d.latestReleaseTag}</span>
            </a>
          ) : (
            "None published"
          )
        }
      />
    </>
  );
}
