import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import {
  AlertTriangle, BookOpen, Calendar, CheckCircle2, ChevronRight, CircleDot, ExternalLink, GitBranch, GitFork, Globe,
  HelpCircle, Package, Scale, Star, Tag, Users,
} from "lucide-react";
import { CategoryBadge } from "@/components/category-icon";
import { LanguageDot } from "@/components/repo-card";
import { RepoActions, type RepoActionData } from "@/components/repo-actions";
import { getCategory, getSubcategory } from "@/data/categories";
import { GLOSSARY, languageInfo } from "@/lib/beginner";
import { getRepoByFullName, getTrendDeltas } from "@/lib/db/store";
import { daysSince, formatCount, formatDate, hasLicense, INACTIVE_DAYS, licenseLabel, timeAgo } from "@/lib/format";
import { ensureRepoDetails } from "@/lib/github/details";
import { githubReleasesUrl, isValidOwner, isValidRepoName, safeAvatarUrl, safeHomepageUrl } from "@/lib/security/url";
import type { RepoWithMeta } from "@/lib/types";

export const dynamic = "force-dynamic";

const INT_FMT = new Intl.NumberFormat("en-US");

const getCachedRepo = cache((owner: string, name: string) => {
  if (!isValidOwner(owner) || !isValidRepoName(name)) return Promise.resolve(null);
  return getRepoByFullName(`${owner}/${name}`);
});

const getCachedDetails = cache((id: number, owner: string, name: string) =>
  ensureRepoDetails({ id, owner, name }),
);

type Props = { params: Promise<{ owner: string; name: string }> };

async function load(params: Props["params"]) {
  const { owner, name } = await params;
  return getCachedRepo(owner, name);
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
      <dt className="inline-flex min-w-0 items-center gap-2 text-muted" title={hint}>
        {icon}
        {label}
      </dt>
      <dd className="min-w-0 break-words text-right font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function Warning({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2 rounded-xl border border-warn/30 bg-warn/5 px-3 py-2 text-sm text-fg-2">
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden="true" />
      <span className="min-w-0 break-words">{children}</span>
    </li>
  );
}

function Panel({ children, title, subtitle, accent }: { children: React.ReactNode; title: string; subtitle?: string; accent?: string }) {
  return (
    <section
      className="funky-card cv-grid-card group rounded-3xl border border-line p-5"
      style={accent ? { ["--card-accent" as string]: accent } : undefined}
      aria-label={title}
    >
      <span className="card-rail" aria-hidden="true" />
      <h2 className="relative text-sm font-semibold tracking-tight text-balance">{title}</h2>
      {subtitle ? <p className="relative mt-0.5 text-xs text-muted text-pretty">{subtitle}</p> : null}
      <div className="relative min-w-0">{children}</div>
      <span className="card-shine" aria-hidden="true" />
    </section>
  );
}

export default async function RepoPage({ params }: Props) {
  const repo = await load(params);
  if (!repo) notFound();

  // Kick off README/release details in parallel with trend deltas while still
  // letting Suspense stream the slower detail rows without blocking initial paint.
  void getCachedDetails(repo.id, repo.owner, repo.name).catch(() => null);
  const deltas = await getTrendDeltas(repo.id);

  const primary = repo.categories[0];
  const cat = primary ? getCategory(primary.category) : undefined;
  const sub = primary && primary.subcategory ? getSubcategory(primary.category, primary.subcategory) : undefined;
  const lang = languageInfo(repo.language);
  const inactiveDays = daysSince(repo.pushedAt);
  const accent = cat?.accent ?? "var(--accent)";
  const avatarUrl = safeAvatarUrl(repo.ownerAvatar);
  const safeHome = safeHomepageUrl(repo.homepage);
  const homepage = safeHome && safeHome.startsWith("https://") ? safeHome : null;
  const licensed = hasLicense(repo.licenseSpdx);

  const actionRepo: RepoActionData = {
    id: repo.id,
    owner: repo.owner,
    name: repo.name,
    fullName: repo.fullName,
    htmlUrl: repo.htmlUrl,
    description: repo.description,
    stars: repo.stars,
    forks: repo.forks,
    language: repo.language,
    licenseSpdx: repo.licenseSpdx,
    pushedAt: repo.pushedAt,
    defaultBranch: repo.defaultBranch,
    archived: repo.archived,
    category: primary?.category ?? null,
  };

  const warnings = [
    repo.archived && (
      <Warning key="archived">
        This repository is <strong>archived</strong>. It is read-only and will not receive updates or security fixes.
      </Warning>
    ),
    !licensed && (
      <Warning key="license">
        <strong>No license detected.</strong> Without a license you have no legal permission to reuse this code.
      </Warning>
    ),
    inactiveDays > INACTIVE_DAYS && (
      <Warning key="inactive">
        No code pushed for <strong className="tabular-nums">{Math.floor(inactiveDays / 30)} months</strong>. It may be unmaintained.
      </Warning>
    ),
  ].filter(Boolean);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <Link href="/repos" className="touch-manipulation inline-flex items-center py-1 transition-colors hover:text-fg">
          GitHub Repos
        </Link>
        {cat ? (
          <>
            <ChevronRight className="size-3 shrink-0" aria-hidden="true" />
            <Link href={`/repos/${cat.slug}`} className="touch-manipulation inline-flex items-center py-1 transition-colors hover:text-fg">
              {cat.name}
            </Link>
          </>
        ) : null}
        {cat && sub ? (
          <>
            <ChevronRight className="size-3 shrink-0" aria-hidden="true" />
            <Link href={`/repos/${cat.slug}?sub=${sub.slug}`} className="touch-manipulation inline-flex items-center py-1 transition-colors hover:text-fg">
              {sub.name}
            </Link>
          </>
        ) : null}
      </nav>

      <header
        className="funky-card relative rounded-3xl border border-line p-5 sm:p-6"
        style={{ ["--card-accent" as string]: accent }}
      >
        <span className="card-rail" aria-hidden="true" />
        <div
          className="pointer-events-none absolute inset-0 rounded-3xl"
          style={{ background: `radial-gradient(ellipse 70% 120% at 0% 0%, color-mix(in srgb, ${accent} 16%, transparent), transparent 65%)` }}
          aria-hidden="true"
        />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:gap-4">
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt=""
                width={56}
                height={56}
                sizes="56px"
                priority
                className="size-14 shrink-0 rounded-2xl border border-line bg-surface-2"
              />
            ) : null}
            <div className="min-w-0">
              <h1 className="break-words text-2xl font-semibold tracking-[-0.02em] text-balance sm:text-3xl" translate="no">
                <span className="font-normal text-muted">{repo.owner}/</span>
                {repo.name}
              </h1>
              <p className="mt-2 max-w-3xl break-words text-sm leading-6 text-fg-2 text-pretty sm:text-base">
                {repo.description || <span className="italic text-muted">No description provided by the maintainers.</span>}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
                {repo.categories.slice(0, 3).map((c) => (
                  <CategoryBadge key={c.category + c.subcategory} slug={c.category} />
                ))}
                <span className="inline-flex items-center gap-1 font-medium tabular-nums text-fg">
                  <Star className="size-3.5 fill-warn text-warn" aria-hidden="true" />
                  {INT_FMT.format(repo.stars)}
                </span>
                <LanguageDot language={repo.language} />
                <span>
                  Updated <time dateTime={repo.pushedAt}>{timeAgo(repo.pushedAt)}</time>
                </span>
              </div>
            </div>
          </div>
          <div className="w-full min-w-0 shrink-0 md:w-80">
            <RepoActions repo={actionRepo} />
            {homepage ? (
              <a
                href={homepage}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="touch-manipulation mt-2.5 inline-flex max-w-full min-w-0 items-center gap-1.5 truncate py-1 text-xs text-muted transition-colors hover:text-fg"
              >
                <Globe className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="min-w-0 truncate" translate="no">{homepage.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span>
                <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </div>
        <span className="card-shine" aria-hidden="true" />
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_350px]">
        <div className="min-w-0 space-y-8">
          <section aria-labelledby="explain">
            <h2 id="explain" className="scroll-mt-24 text-lg font-semibold tracking-tight text-balance">
              Understand this repository
            </h2>
            <p className="mt-1 text-sm text-muted text-pretty">In plain English, based on the repository&apos;s own information.</p>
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
              {cat ? (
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
              ) : null}
              <Explain q="What programming language does it use?">
                {repo.language ? (
                  <>
                    <span className="font-medium" translate="no">{repo.language}</span>
                    {lang ? <>: {lang.explain}</> : " (GitHub's detected primary language)."}
                  </>
                ) : (
                  <span className="text-muted">GitHub did not detect a primary language (common for documentation or list repositories).</span>
                )}
              </Explain>
              <Suspense
                fallback={
                  <Explain q="What are the prerequisites?">
                    <span className="skeleton inline-block h-4 w-64 max-w-full" />
                  </Explain>
                }
              >
                <DetailsSections repo={repo} homepage={homepage} prerequisites={lang?.prerequisites ?? []} />
              </Suspense>
            </dl>
          </section>

          {repo.topics.length > 0 ? (
            <section aria-labelledby="topics">
              <h2 id="topics" className="scroll-mt-24 text-sm font-semibold">
                Topics
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {repo.topics.map((t) => (
                  <Link
                    key={t}
                    href={`/explore?q=${encodeURIComponent(t)}`}
                    prefetch={false}
                    translate="no"
                    className="press touch-manipulation rounded-full border border-line bg-surface px-2.5 py-1 font-mono text-[11px] text-fg-2 hover:border-accent/50 hover:text-accent-fg"
                  >
                    {t}
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <aside className="min-w-0 space-y-5">
          <Panel title="Repository check" subtitle="Facts from GitHub. This is not a security audit." accent={accent}>
            {warnings.length > 0 ? <ul className="mt-3 space-y-2">{warnings}</ul> : null}
            {warnings.length === 0 ? (
              <p className="mt-3 inline-flex items-center gap-2 rounded-xl border border-ok/25 bg-ok/5 px-3 py-2 text-sm text-ok">
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" /> No red flags detected from GitHub metadata.
              </p>
            ) : null}
            <dl className="mt-2 divide-y divide-line">
              <Stat icon={<Star className="size-3.5 shrink-0" aria-hidden="true" />} label="Stars" value={INT_FMT.format(repo.stars)} hint={GLOSSARY.Stars} />
              <Stat icon={<GitFork className="size-3.5 shrink-0" aria-hidden="true" />} label="Forks" value={INT_FMT.format(repo.forks)} hint={GLOSSARY.Forks} />
              <Stat icon={<CircleDot className="size-3.5 shrink-0" aria-hidden="true" />} label="Open issues" value={INT_FMT.format(repo.openIssues)} hint={GLOSSARY["Open issues"]} />
              <Stat
                icon={<Scale className="size-3.5 shrink-0" aria-hidden="true" />}
                label="License"
                value={licensed ? <span translate="no">{licenseLabel(repo.licenseSpdx)}</span> : <span className="text-warn">None</span>}
                hint={GLOSSARY.License}
              />
              <Stat icon={<Calendar className="size-3.5 shrink-0" aria-hidden="true" />} label="Last code push" value={<time dateTime={repo.pushedAt}>{formatDate(repo.pushedAt)}</time>} />
              <Stat icon={<Calendar className="size-3.5 shrink-0" aria-hidden="true" />} label="Created" value={<time dateTime={repo.createdAt}>{formatDate(repo.createdAt)}</time>} />
              <Stat
                icon={<GitBranch className="size-3.5 shrink-0" aria-hidden="true" />}
                label="Default branch"
                value={<code className="break-all font-mono text-xs" translate="no">{repo.defaultBranch}</code>}
              />
              <Stat
                icon={<CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />}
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
                <div key={w} className="min-w-0 rounded-2xl border border-line bg-surface-2/60 py-2.5">
                  <dt className="font-mono text-[10px] uppercase tracking-wide text-muted">{w === "day" ? "24h" : w === "week" ? "7 days" : "30 days"}</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums">
                    {deltas[w] === null ? "–" : `${deltas[w]! >= 0 ? "+" : ""}${formatCount(deltas[w]!)}`}
                  </dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel title="About downloads">
            <p className="mt-2 text-xs leading-6 text-muted text-pretty">
              <strong className="text-fg-2">Download ZIP</strong> gives you the source code of the <code className="break-all font-mono" translate="no">{repo.defaultBranch}</code> branch from github.com.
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
            <p className="mt-2 text-xs text-muted">
              Metadata fetched <time dateTime={repo.lastFetchedAt}>{timeAgo(repo.lastFetchedAt)}</time>.
            </p>
          </Panel>
        </aside>
      </div>
    </div>
  );
}

function Explain({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <div className="grid min-w-0 gap-1 p-4 sm:grid-cols-[210px_1fr] sm:gap-5 sm:p-5">
      <dt className="inline-flex min-w-0 items-start gap-1.5 text-sm font-medium">
        <HelpCircle className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden="true" />
        <span className="min-w-0">{q}</span>
      </dt>
      <dd className="min-w-0 break-words text-sm leading-6 text-fg-2 text-pretty">{children}</dd>
    </div>
  );
}

/** README-derived sections; fetched lazily from GitHub and cached for 7 days. */
async function DetailsSections({ repo, homepage, prerequisites }: { repo: RepoWithMeta; homepage: string | null; prerequisites: string[] }) {
  const d = await getCachedDetails(repo.id, repo.owner, repo.name);
  const readmeUrl = d?.readmeUrl ?? `${repo.htmlUrl}#readme`;
  const installUrl = d?.installAnchor ? `${repo.htmlUrl}#${encodeURIComponent(d.installAnchor)}` : null;
  return (
    <>
      <Explain q="What are the prerequisites?">
        {prerequisites.length > 0 ? (
          <>
            Projects written in <span translate="no">{repo.language}</span> usually need: <span className="font-medium">{prerequisites.join("; ")}</span>.
          </>
        ) : (
          <span>Not determined from the primary language.</span>
        )}
        {d?.readmeMentions.length ? (
          <span className="mt-1 block">
            The README mentions:{" "}
            {d.readmeMentions.map((m, i) => (
              <span key={m}>
                <code className="rounded bg-surface-2 px-1 py-px font-mono text-xs" translate="no">{m}</code>
                {i < d.readmeMentions.length - 1 ? " " : ""}
              </span>
            ))}
          </span>
        ) : null}
        <span className="mt-1 block text-muted">Always confirm exact requirements in the README.</span>
      </Explain>
      <Explain q="Where are the installation instructions?">
        {installUrl ? (
          <a href={installUrl} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full flex-wrap items-center gap-1 break-words font-medium underline underline-offset-2">
            <BookOpen className="size-3.5 shrink-0" aria-hidden="true" />
            <span>README: &ldquo;{d!.installHeading}&rdquo;</span>
            <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
          </a>
        ) : d?.readmeFound ? (
          <>
            <span className="inline-flex items-center gap-1 text-warn">
              <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" /> No installation section was found in the README.
            </span>{" "}
            <a href={readmeUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              Read the README
            </a>{" "}
            for usage information.
          </>
        ) : d ? (
          <span className="inline-flex items-center gap-1 text-warn">
            <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" /> This repository has no README, so installation documentation could not be found.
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
        {homepage ? (
          <span className="mt-1 block">
            Official website or docs:{" "}
            <a href={homepage} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline underline-offset-2" translate="no">
              {homepage.replace(/^https?:\/\//, "").replace(/\/$/, "")}
            </a>
          </span>
        ) : null}
      </Explain>
    </>
  );
}

async function DetailStats({ repo }: { repo: RepoWithMeta }) {
  const d = await getCachedDetails(repo.id, repo.owner, repo.name);
  if (!d) return null;
  return (
    <>
      <Stat
        icon={<BookOpen className="size-3.5 shrink-0" aria-hidden="true" />}
        label="Documentation"
        value={d.readmeFound ? d.installAnchor ? "README with install guide" : "README" : <span className="text-warn">No README</span>}
      />
      <Stat
        icon={<Users className="size-3.5 shrink-0" aria-hidden="true" />}
        label="Contributors"
        value={d.contributorsCount === null ? "Not available" : d.contributorsCount >= 500 ? "500+" : INT_FMT.format(d.contributorsCount)}
      />
      <Stat
        icon={<Tag className="size-3.5 shrink-0" aria-hidden="true" />}
        label="Latest release"
        value={
          d.latestReleaseUrl && d.latestReleaseTag ? (
            <a
              href={d.latestReleaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-w-0 items-center gap-1 underline underline-offset-2"
              title={d.latestReleaseAt ? formatDate(d.latestReleaseAt) : undefined}
            >
              <Package className="size-3 shrink-0" aria-hidden="true" />
              <span className="max-w-32 truncate" translate="no">{d.latestReleaseTag}</span>
            </a>
          ) : (
            "None published"
          )
        }
      />
    </>
  );
}
