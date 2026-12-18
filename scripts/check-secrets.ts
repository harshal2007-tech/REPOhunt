/**
 * Secret exposure check: scans source and built client bundles for anything that looks
 * like a GitHub token or the actual GITHUB_TOKEN value. Exits non-zero on a finding.
 */
import fs from "node:fs";
import path from "node:path";
import { loadEnv } from "./_env";

loadEnv();
const root = process.cwd();
const token = process.env.GITHUB_TOKEN?.trim();
const PATTERNS = [/gh[pousr]_[A-Za-z0-9]{30,}/, /github_pat_[A-Za-z0-9_]{40,}/];
const SKIP = new Set(["node_modules", ".git", "data"]);
const findings: string[] = [];

function walk(dir: string) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // In .next, only the browser-delivered output matters.
      if (path.relative(root, p) === path.join(".next", "server") || path.relative(root, p) === path.join(".next", "cache")) continue;
      walk(p);
    } else if (/\.(ts|tsx|js|mjs|cjs|json|html|css|md|map)$/.test(entry.name) && !entry.name.startsWith(".env")) {
      const text = fs.readFileSync(p, "utf8");
      if (token && token.length > 10 && text.includes(token)) findings.push(`${path.relative(root, p)}: contains the GITHUB_TOKEN value`);
      for (const re of PATTERNS) if (re.test(text)) findings.push(`${path.relative(root, p)}: matches ${re}`);
    }
  }
}

walk(root);
const gitignore = fs.readFileSync(path.join(root, ".gitignore"), "utf8");
if (!/^\.env\.\*$/m.test(gitignore)) findings.push(".gitignore does not ignore .env.* files");

if (findings.length) {
  console.error("Secret check FAILED:\n" + findings.map((f) => " - " + f).join("\n"));
  process.exit(1);
}
console.log(`Secret check passed: no tokens found in source or client output${token ? " (checked against your GITHUB_TOKEN value)" : ""}.`);
