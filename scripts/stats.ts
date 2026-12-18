import { loadEnv } from "./_env";

loadEnv();
const { categoryCounts, getFreshness } = await import("@/lib/db/store");
const { CATEGORIES } = await import("@/data/categories");
const counts = await categoryCounts();
console.log(await getFreshness());
console.table(CATEGORIES.map((c) => ({ category: c.slug, repos: counts[c.slug] ?? 0 })));
