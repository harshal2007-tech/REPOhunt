/**
 * URL validation. RepoHunt only ever links to:
 *  - github.com repository pages / archives / releases built from validated owner+name
 *  - a repository's declared homepage, if it is a well-formed http(s) URL
 * Anything else is rejected, which prevents javascript:, data: and open-redirect style links.
 */

const OWNER_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const NAME_RE = /^[A-Za-z0-9._-]{1,100}$/;

export function isValidOwner(owner: unknown): owner is string {
  return typeof owner === "string" && OWNER_RE.test(owner);
}

export function isValidRepoName(name: unknown): name is string {
  return typeof name === "string" && NAME_RE.test(name) && name !== "." && name !== "..";
}

export function isValidFullName(fullName: unknown): fullName is string {
  if (typeof fullName !== "string") return false;
  const parts = fullName.split("/");
  return parts.length === 2 && isValidOwner(parts[0]) && isValidRepoName(parts[1]);
}

/** Canonical https://github.com/{owner}/{name} URL, or null if the parts are invalid. */
export function githubRepoUrl(owner: string, name: string): string | null {
  if (!isValidOwner(owner) || !isValidRepoName(name)) return null;
  return `https://github.com/${owner}/${name}`;
}

/** Accepts only https://github.com/{owner}/{name} (optionally with trailing slash). */
export function isSafeGithubRepoUrl(url: unknown): url is string {
  if (typeof url !== "string") return false;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.hostname !== "github.com" || u.username || u.password || u.port) return false;
  const parts = u.pathname.replace(/\/$/, "").split("/").filter(Boolean);
  return parts.length === 2 && isValidOwner(parts[0]) && isValidRepoName(parts[1]) && !u.search && !u.hash;
}

/** Git branch names may contain "/", so each segment is encoded separately. */
function encodeRef(ref: string): string | null {
  if (!ref || ref.length > 255 || /[\s~^:?*[\\]|\.\.|@\{/.test(ref) || ref.startsWith("/") || ref.endsWith("/")) return null;
  return ref.split("/").map(encodeURIComponent).join("/");
}

/** Official GitHub source archive for the default branch. */
export function githubArchiveUrl(owner: string, name: string, branch: string): string | null {
  const base = githubRepoUrl(owner, name);
  const ref = encodeRef(branch);
  if (!base || !ref) return null;
  return `${base}/archive/refs/heads/${ref}.zip`;
}

export function githubReleasesUrl(owner: string, name: string): string | null {
  const base = githubRepoUrl(owner, name);
  return base ? `${base}/releases` : null;
}

/** A homepage link is allowed only when it is a plain http(s) URL without credentials. */
export function safeHomepageUrl(url: unknown): string | null {
  if (typeof url !== "string" || url.length === 0 || url.length > 500) return null;
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
  let u: URL;
  try {
    u = new URL(candidate);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (u.username || u.password || !u.hostname.includes(".")) return null;
  return u.toString();
}

/** Avatars may only come from GitHub's avatar CDN. */
export function safeAvatarUrl(url: unknown): string | null {
  if (typeof url !== "string") return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && u.hostname === "avatars.githubusercontent.com" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Only allow in-app relative paths for redirects (blocks //evil.com and absolute URLs). */
export function safeInternalPath(path: unknown, fallback = "/"): string {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return fallback;
  return path;
}
