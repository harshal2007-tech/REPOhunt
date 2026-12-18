import Link from "next/link";
import { Archive, ArrowUpRight, GitFork, GraduationCap, Scale, Star, TrendingUp } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { RepoActions } from "@/components/repo-actions";
import { getCategory } from "@/data/categories";
import { daysSince, formatCount, hasLicense, INACTIVE_DAYS, languageColor, licenseLabel, timeAgo } from "@/lib/format";
import type { RepoWithMeta } from "@/lib/types";

export function LanguageDot({ language }: { language: string | null }) {
  if (!language) return null;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="size-2.5 rounded-full ring-2 ring-surface" style={{ background: languageColor(language) }} aria-hidden />
      {language}
    </span>
  );
}

function Label({ children, tone }: { children: React.ReactNode; tone: "accent" | "ok" | "warn" | "muted" }) {
  const tones = {
    accent: "border-accent/35 bg-accent-soft text-accent-fg",
    ok: "border-ok/30 bg-ok/10 text-ok",
    warn: "border-warn/35 bg-warn/10 text-warn",
    muted: "border-line bg-surface-2 text-fg-2",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${tones[tone]}`}>{children}</span>
  );
}

export function RepoCard({ repo, context, showDelta, rank }: { repo: RepoWithMeta; context?: string; showDelta?: string; rank?: number }) {
  const category = (context && repo.categories.find((c) => c.category === context)) || repo.categories[0];
  const cat = category ? getCategory(category.category) : undefined;
  const accent = cat?.accent ?? "#6d4aff";
  const inactive = daysSince(repo.pushedAt) > INACTIVE_DAYS;

  return (
    <article
      className="funky-card group flex min-w-0 flex-col rounded-3xl border border-line"
      style={{ ["--card-accent" as string]: accent }}
    >
      {/* ── Poster band: the card's colour identity ── */}
      <div className="card-cover">
        {cat && <CategoryIcon slug={cat.slug} className="card-cover-icon size-24" />}
        <span className="cover-scan" aria-hidden />
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col items-start gap-1.5">
            {cat ? (
              <span className="cover-chip max-w-[64%]">
                <span className="size-1.5 shrink-0 rounded-full bg-white/85" aria-hidden />
                <span className="truncate">{cat.name}</span>
              </span>
            ) : (
              <span className="cover-chip">Repository</span>
            )}
            {rank ? <span className="font-mono text-[10px] tracking-[0.18em] text-white/65">RANK #{String(rank).padStart(2, "0")}</span> : null}
          </div>
          <div className="shrink-0 text-right">
            <div className="flex items-center justify-end gap-1.5 text-[21px] font-bold leading-none tracking-tight text-white">
              <Star className="size-[18px] shrink-0 fill-white text-white transition-transform duration-500 group-hover:rotate-[72deg]" aria-hidden />
              {formatCount(repo.stars)}
            </div>
            <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.18em] text-white/70">
              star{repo.stars === 1 ? "" : "s"}
            </div>
          </div>
        </div>
      </div>

      {/* ── Body. The stretched title link lives ONLY in here, so it can never
             sit on top of the action buttons further down. ── */}
      <div className="repo-body relative flex flex-1 flex-col p-4 sm:p-[18px]">
        <Link
          href={`/repo/${repo.owner}/${repo.name}`}
          prefetch={false}
          className="flex items-center gap-1.5 text-[18px] font-bold leading-tight tracking-[-0.025em] text-fg after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          title={repo.fullName}
        >
          <span className="truncate">
            <span className="font-medium text-muted">{repo.owner}/</span>
            {repo.name}
          </span>
          <ArrowUpRight className="size-4 shrink-0 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" aria-hidden />
        </Link>

        <div className="mt-2.5 flex min-h-[22px] flex-wrap gap-1.5">
          {showDelta && typeof repo.starDelta === "number" && (
            <Label tone="accent">
              <TrendingUp className="size-3" aria-hidden /> +{formatCount(repo.starDelta)} {showDelta}
            </Label>
          )}
          {repo.trending && !showDelta && (
            <Label tone="accent">
              <TrendingUp className="size-3" aria-hidden /> Trending
            </Label>
          )}
          {repo.beginnerFriendly && (
            <Label tone="ok">
              <GraduationCap className="size-3" aria-hidden /> Beginner-friendly
            </Label>
          )}
          {repo.archived && (
            <Label tone="warn">
              <Archive className="size-3" aria-hidden /> Archived
            </Label>
          )}
          {!repo.archived && inactive && <Label tone="warn">Inactive 1y+</Label>}
          {!hasLicense(repo.licenseSpdx) && <Label tone="warn">No license</Label>}
        </div>

        <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm leading-5 text-fg-2">
          {repo.description || <span className="italic text-muted">No description provided.</span>}
        </p>

        <dl className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line/70 pt-3.5 text-xs text-muted">
          {repo.language && (
            <div>
              <dt className="sr-only">Language</dt>
              <dd>
                <LanguageDot language={repo.language} />
              </dd>
            </div>
          )}
          <div className="inline-flex items-center gap-1">
            <dt className="sr-only">Forks</dt>
            <GitFork className="size-3" aria-hidden />
            <dd className="tabular-nums">{formatCount(repo.forks)}</dd>
          </div>
          {hasLicense(repo.licenseSpdx) && (
            <div className="inline-flex items-center gap-1">
              <dt className="sr-only">License</dt>
              <Scale className="size-3" aria-hidden />
              <dd>{licenseLabel(repo.licenseSpdx)}</dd>
            </div>
          )}
          <div className="ml-auto">
            <dt className="sr-only">Last updated</dt>
            <dd title={`Last code push: ${repo.pushedAt}`}>{timeAgo(repo.pushedAt)}</dd>
          </div>
        </dl>

        {/* Scope brackets lock onto the card's content while you hover it. */}
        <span className="card-reticle" aria-hidden>
          <span />
          <span />
          <span />
          <span />
        </span>
      </div>

      {/* ── Actions: outside the title's overlay, inside their own layer. ── */}
      <div className="relative z-10 px-4 pb-4 sm:px-[18px] sm:pb-[18px]">
        <RepoActions repo={repo} />
      </div>

      <span className="card-shine" aria-hidden />
    </article>
  );
}

export function RepoGrid({ repos, context, showDelta, ranked }: { repos: RepoWithMeta[]; context?: string; showDelta?: string; ranked?: boolean }) {
  return (
    <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {repos.map((r, i) => (
        <RepoCard key={r.id} repo={r} context={context} showDelta={showDelta} rank={ranked ? i + 1 : undefined} />
      ))}
    </div>
  );
}
