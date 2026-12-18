/**
 * Text sanitisation for untrusted repository metadata.
 *
 * React escapes text automatically and RepoHunt never uses dangerouslySetInnerHTML,
 * so these helpers are a second layer: they strip markup and control characters and
 * bound lengths so malformed metadata cannot break layouts.
 */

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g;
const TAGS = /<\/?[a-z][^>]*>/gi;
const EMOJI_SHORTCODE = /:[a-z][a-z0-9_+-]{0,29}:/gi;

export function sanitizeText(input: unknown, maxLength = 300): string {
  if (typeof input !== "string") return "";
  let s = input.replace(CONTROL_CHARS, "").replace(TAGS, "").replace(EMOJI_SHORTCODE, "");
  s = s.replace(/\s+/g, " ").trim();
  if (s.length > maxLength) s = s.slice(0, maxLength - 1).trimEnd() + "…";
  return s;
}

/** GitHub topics are lowercase letters, digits and hyphens, max 50 chars. */
export function sanitizeTopics(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const out: string[] = [];
  for (const t of input) {
    if (typeof t === "string" && /^[a-z0-9][a-z0-9-]{0,49}$/.test(t) && !out.includes(t)) out.push(t);
    if (out.length >= 20) break;
  }
  return out;
}

/** Search input: trimmed, bounded, no control characters. */
export function sanitizeQuery(input: unknown): string {
  return sanitizeText(input, 100);
}
