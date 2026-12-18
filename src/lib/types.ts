/** A repository as stored in RepoHunt. Every field comes from the GitHub API. */
export interface Repo {
  id: number;
  nodeId: string;
  owner: string;
  name: string;
  fullName: string;
  htmlUrl: string;
  description: string;
  homepage: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  language: string | null;
  licenseSpdx: string | null;
  licenseName: string | null;
  topics: string[];
  defaultBranch: string;
  archived: boolean;
  isFork: boolean;
  visibility: string;
  createdAt: string;
  updatedAt: string;
  pushedAt: string;
  ownerAvatar: string | null;
  firstSeenAt: string;
  lastFetchedAt: string;
  unavailable: boolean;
}

export interface RepoCategoryRef {
  category: string;
  subcategory: string;
}

export interface RepoWithMeta extends Repo {
  categories: RepoCategoryRef[];
  /** Stars gained over the requested trending window, when snapshots allow it. */
  starDelta?: number | null;
  beginnerFriendly: boolean;
  trending: boolean;
}

export interface RepoDetails {
  repoId: number;
  readmeFound: boolean;
  readmeUrl: string | null;
  installHeading: string | null;
  installAnchor: string | null;
  hasGettingStarted: boolean;
  readmeMentions: string[];
  latestReleaseTag: string | null;
  latestReleaseUrl: string | null;
  latestReleaseAt: string | null;
  contributorsCount: number | null;
  fetchedAt: string;
  fetchError: string | null;
}

export type SortKey = "stars" | "updated" | "name" | "created" | "trending";
export type TrendWindow = "day" | "week" | "month";

export interface RepoQuery {
  q?: string;
  category?: string;
  subcategory?: string;
  language?: string;
  license?: string;
  sort?: SortKey;
  trend?: TrendWindow;
  /** Preset discovery views */
  view?: "trending-day" | "trending-week" | "trending-month" | "most-starred" | "recently-added" | "recently-updated" | "rising";
  page?: number;
  pageSize?: number;
  ids?: number[];
  beginnerOnly?: boolean;
}

export interface RepoPage {
  items: RepoWithMeta[];
  total: number;
  page: number;
  pageSize: number;
  /** Set when a trending view has no snapshot history yet */
  notice?: string;
}

export interface Freshness {
  lastRefreshAt: string | null;
  lastRefreshStatus: string | null;
  repoCount: number;
  snapshotDays: number;
  firstSnapshotDay: string | null;
  rateLimitedUntil: string | null;
}
