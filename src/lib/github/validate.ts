import type { Repo } from "@/lib/types";
import { sanitizeText, sanitizeTopics } from "@/lib/security/text";
import { githubRepoUrl, isValidOwner, isValidRepoName, safeAvatarUrl, safeHomepageUrl } from "@/lib/security/url";

/**
 * Validates one repository object from the GitHub REST API (search or repos endpoint).
 * Returns null for anything malformed so bad data is skipped, never stored.
 */

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const int = (v: unknown): number | null => (typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : null);
const str = (v: unknown, max = 200): string | null => (typeof v === "string" && v.length > 0 && v.length <= max ? v : null);
const isoDate = (v: unknown): string | null => {
  if (typeof v !== "string") return null;
  const t = Date.parse(v);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
};

export function parseRestRepo(raw: unknown, now = new Date().toISOString()): Repo | null {
  if (!isObj(raw)) return null;
  const id = int(raw.id);
  const owner = isObj(raw.owner) ? raw.owner : null;
  const ownerLogin = owner ? owner.login : null;
  const name = raw.name;
  if (id === null || id === 0 || !isValidOwner(ownerLogin) || !isValidRepoName(name)) return null;

  const htmlUrl = githubRepoUrl(ownerLogin, name);
  const createdAt = isoDate(raw.created_at);
  const pushedAt = isoDate(raw.pushed_at) ?? createdAt;
  const updatedAt = isoDate(raw.updated_at) ?? pushedAt;
  if (!htmlUrl || !createdAt || !pushedAt || !updatedAt) return null;

  const license = isObj(raw.license) ? raw.license : null;
  const spdx = license ? str(license.spdx_id, 64) : null;

  return {
    id,
    nodeId: str(raw.node_id, 100) ?? "",
    owner: ownerLogin,
    name,
    fullName: `${ownerLogin}/${name}`,
    htmlUrl,
    description: sanitizeText(raw.description),
    homepage: safeHomepageUrl(raw.homepage),
    stars: int(raw.stargazers_count) ?? 0,
    forks: int(raw.forks_count) ?? 0,
    openIssues: int(raw.open_issues_count) ?? 0,
    language: str(raw.language, 60),
    // GitHub reports "NOASSERTION" when it could not identify the license.
    licenseSpdx: spdx,
    licenseName: license ? sanitizeText(license.name, 100) || null : null,
    topics: sanitizeTopics(raw.topics),
    defaultBranch: str(raw.default_branch, 255) ?? "main",
    archived: raw.archived === true,
    isFork: raw.fork === true,
    visibility: str(raw.visibility, 20) ?? (raw.private === true ? "private" : "public"),
    createdAt,
    updatedAt,
    pushedAt,
    ownerAvatar: owner ? safeAvatarUrl(owner.avatar_url) : null,
    firstSeenAt: now,
    lastFetchedAt: now,
    unavailable: false,
  };
}

/** Validates a GraphQL Repository node (used for batched refreshes). */
export function parseGraphqlRepo(raw: unknown, now = new Date().toISOString()): Repo | null {
  if (!isObj(raw)) return null;
  const owner = isObj(raw.owner) ? raw.owner : null;
  const id = int(raw.databaseId);
  const ownerLogin = owner?.login;
  if (id === null || !isValidOwner(ownerLogin) || !isValidRepoName(raw.name)) return null;
  const license = isObj(raw.licenseInfo) ? raw.licenseInfo : null;
  const lang = isObj(raw.primaryLanguage) ? raw.primaryLanguage : null;
  const branch = isObj(raw.defaultBranchRef) ? raw.defaultBranchRef : null;
  const topicsNode = isObj(raw.repositoryTopics) && Array.isArray(raw.repositoryTopics.nodes) ? raw.repositoryTopics.nodes : [];
  const topics = topicsNode.map((n) => (isObj(n) && isObj(n.topic) ? n.topic.name : null));
  const stars = isObj(raw.stargazers) ? int(raw.stargazers.totalCount) : int(raw.stargazerCount);
  const issues = isObj(raw.issues) ? int(raw.issues.totalCount) : null;

  return parseRestRepo(
    {
      id,
      node_id: raw.id,
      owner: { login: ownerLogin, avatar_url: owner?.avatarUrl },
      name: raw.name,
      description: raw.description,
      homepage: raw.homepageUrl,
      stargazers_count: stars,
      forks_count: raw.forkCount,
      open_issues_count: issues,
      language: lang?.name ?? null,
      license: license ? { spdx_id: license.spdxId, name: license.name } : null,
      topics,
      default_branch: branch?.name ?? "main",
      archived: raw.isArchived,
      fork: raw.isFork,
      visibility: typeof raw.visibility === "string" ? raw.visibility.toLowerCase() : undefined,
      created_at: raw.createdAt,
      updated_at: raw.updatedAt,
      pushed_at: raw.pushedAt,
    },
    now,
  );
}
