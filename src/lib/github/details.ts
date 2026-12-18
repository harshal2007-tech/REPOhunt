import { getContributorCount, getLatestRelease, getReadme, getRepository, RateLimitError } from "@/lib/github/client";
import { analyzeReadme } from "@/lib/github/readme";
import { getRepoDetails, markUnavailable, saveRepoDetails, setMeta, upsertRepos } from "@/lib/db/store";
import { githubRepoUrl } from "@/lib/security/url";
import type { RepoDetails } from "@/lib/types";

const DETAILS_TTL_MS = 7 * 86_400_000;
const inflight = new Map<number, Promise<RepoDetails | null>>();

function safeGithubPageUrl(url: string | null, owner: string, name: string): string | null {
  const base = githubRepoUrl(owner, name);
  if (!url || !base) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && u.hostname === "github.com" && u.pathname.toLowerCase().startsWith(`/${owner}/${name}/`.toLowerCase())
      ? u.toString()
      : null;
  } catch {
    return null;
  }
}

/**
 * Fetches README facts, latest release and contributor count for one repository and caches
 * them for 7 days. Concurrent calls for the same repo share one request. Returns cached
 * data (possibly stale) if GitHub is rate limited.
 */
export async function ensureRepoDetails(repo: { id: number; owner: string; name: string }, opts: { force?: boolean } = {}): Promise<RepoDetails | null> {
  const cached = await getRepoDetails(repo.id);
  if (cached && !opts.force && Date.now() - Date.parse(cached.fetchedAt) < DETAILS_TTL_MS) return cached;
  const existing = inflight.get(repo.id);
  if (existing) return existing;

  const job = (async () => {
    try {
      const [readme, release, contributors] = await Promise.all([
        getReadme(repo.owner, repo.name),
        getLatestRelease(repo.owner, repo.name),
        getContributorCount(repo.owner, repo.name),
      ]);
      const facts = readme ? analyzeReadme(readme.text) : null;
      const details: RepoDetails = {
        repoId: repo.id,
        readmeFound: readme !== null,
        readmeUrl: readme ? safeGithubPageUrl(readme.htmlUrl, repo.owner, repo.name) : null,
        installHeading: facts?.installHeading ?? null,
        installAnchor: facts?.installAnchor ?? null,
        hasGettingStarted: facts?.hasGettingStarted ?? false,
        readmeMentions: facts?.mentions ?? [],
        latestReleaseTag: release?.tag ?? null,
        latestReleaseUrl: release ? safeGithubPageUrl(release.url, repo.owner, repo.name) : null,
        latestReleaseAt: release?.publishedAt ?? null,
        contributorsCount: contributors,
        fetchedAt: new Date().toISOString(),
        fetchError: null,
      };
      // If there is no README, confirm the repository still exists.
      if (!readme) {
        const live = await getRepository(repo.owner, repo.name);
        if (!live) await markUnavailable([repo.id]);
        else await upsertRepos([live]);
      }
      await saveRepoDetails(details);
      return details;
    } catch (e) {
      if (e instanceof RateLimitError) await setMeta("rate_limited_until", e.resetAt.toISOString());
      return cached;
    } finally {
      inflight.delete(repo.id);
    }
  })();
  inflight.set(repo.id, job);
  return job;
}
