/** Canonical public origin used for metadata, sitemap, robots and JSON-LD. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://repohunt-one.vercel.app").replace(/\/$/, "");
export const SITE_NAME = "RepoHunt";
export const SITE_DESCRIPTION =
  "Hunt your repo. RepoHunt is a plain-English map of GitHub for beginners and anyone who has never used GitHub — 37 categories ranked with live data from the official GitHub API.";
