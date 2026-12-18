import fs from "node:fs";
import path from "node:path";

/** Loads .env.local for CLI scripts (Next.js does this automatically for the server). */
export function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    const p = path.join(process.cwd(), file);
    if (fs.existsSync(p)) process.loadEnvFile(p);
  }
}

export const log = (m: string) => console.log(`[${new Date().toLocaleTimeString()}] ${m}`);
