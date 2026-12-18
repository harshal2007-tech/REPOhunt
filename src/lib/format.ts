const nf = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

export function formatCount(n: number): string {
  return n < 1000 ? String(n) : nf.format(n).toLowerCase();
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "Unknown";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unknown";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function timeAgo(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return "never";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "unknown";
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return "just now";
  const units: [number, string][] = [[31536000, "year"], [2592000, "month"], [604800, "week"], [86400, "day"], [3600, "hour"], [60, "minute"]];
  for (const [secs, label] of units) {
    if (s >= secs) {
      const v = Math.floor(s / secs);
      return `${v} ${label}${v > 1 ? "s" : ""} ago`;
    }
  }
  return "just now";
}

export function daysSince(iso: string, now = Date.now()): number {
  return Math.floor((now - Date.parse(iso)) / 86_400_000);
}

/** Public GitHub Linguist colours for common languages. */
const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6", JavaScript: "#f1e05a", Python: "#3572A5", Go: "#00ADD8", Rust: "#dea584",
  Java: "#b07219", "C++": "#f34b7d", C: "#555555", "C#": "#178600", PHP: "#4F5D95", Ruby: "#701516",
  Swift: "#F05138", Kotlin: "#A97BFF", Dart: "#00B4AB", Shell: "#89e051", HTML: "#e34c26", CSS: "#663399",
  Vue: "#41b883", Svelte: "#ff3e00", Lua: "#000080", Zig: "#ec915c", Elixir: "#6e4a7e", Scala: "#c22d40",
  "Jupyter Notebook": "#DA5B0B", MDX: "#fcb32c", Astro: "#ff5a03", SCSS: "#c6538c", Nix: "#7e7eff",
  PowerShell: "#012456", Haskell: "#5e5086", Clojure: "#db5855", Julia: "#a270ba", R: "#198CE7",
  "Objective-C": "#438eff", Perl: "#0298c3", Dockerfile: "#384d54", HCL: "#844FBA", Solidity: "#AA6746",
};

export function languageColor(lang: string | null): string {
  return (lang && LANGUAGE_COLORS[lang]) || "#9ca3af";
}

export function licenseLabel(spdx: string | null): string {
  if (!spdx || spdx === "NOASSERTION") return "No license";
  return spdx;
}

export function hasLicense(spdx: string | null): boolean {
  return Boolean(spdx && spdx !== "NOASSERTION");
}

export const INACTIVE_DAYS = 365;
