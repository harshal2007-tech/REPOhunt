/**
 * Extracts verifiable facts from a README: whether it has an installation / getting-started
 * section (and the heading's anchor on github.com), and which common tools it mentions.
 * Nothing here generates install commands; RepoHunt links to the README instead.
 */

const INSTALL_RE = /\b(install(ation|ing)?|setup|set[ -]up|getting[ -]started|get[ -]started|quick[ -]?start|requirements|prerequisites)\b/i;
const GETTING_STARTED_RE = /\b(getting[ -]started|get[ -]started|quick[ -]?start|tutorial|first steps)\b/i;

const MENTIONS: [string, RegExp][] = [
  ["npm", /\bnpm (i|install|ci)\b|\bnpx\b/],
  ["pnpm", /\bpnpm (add|install|i|dlx)\b/],
  ["yarn", /\byarn (add|install)\b/],
  ["bun", /\bbun (add|install|x)\b|\bbunx\b/],
  ["pip", /\bpip3? install\b/],
  ["uv", /\buv (add|pip|tool|sync|run)\b/],
  ["Poetry", /\bpoetry (add|install)\b/],
  ["conda", /\bconda install\b/],
  ["Cargo", /\bcargo (install|add|build)\b/],
  ["Go", /\bgo (install|get)\b/],
  ["Homebrew", /\bbrew install\b/],
  ["Docker", /\bdocker (run|pull|build)\b|\bdocker[ -]compose\b|\bdocker compose\b/],
  ["winget", /\bwinget install\b/],
  ["Maven/Gradle", /\bmvn \w|\bgradle(w)? \w/],
  ["Composer", /\bcomposer (require|install)\b/],
  ["RubyGems", /\bgem install\b|\bbundle install\b/],
];

export interface ReadmeFacts {
  installHeading: string | null;
  installAnchor: string | null;
  hasGettingStarted: boolean;
  mentions: string[];
}

/** GitHub-style heading anchor slug. */
export function headingAnchor(heading: string): string {
  return heading
    .trim()
    .toLowerCase()
    .replace(/<[^>]*>/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");
}

function cleanHeading(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`]/g, "")
    .replace(/:[a-z0-9_+-]+:/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

export function analyzeReadme(markdown: string): ReadmeFacts {
  const headings: string[] = [];
  let inFence = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const md = /^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/.exec(line);
    const html = /<h[1-6][^>]*>(.*?)<\/h[1-6]>/i.exec(line);
    const text = md?.[1] ?? html?.[1];
    if (text) {
      const h = cleanHeading(text);
      if (h) headings.push(h);
    }
  }
  const install = headings.find((h) => INSTALL_RE.test(h)) ?? null;
  const mentions = MENTIONS.filter(([, re]) => re.test(markdown)).map(([name]) => name);
  return {
    installHeading: install,
    installAnchor: install ? headingAnchor(install) : null,
    hasGettingStarted: headings.some((h) => GETTING_STARTED_RE.test(h)),
    mentions,
  };
}
