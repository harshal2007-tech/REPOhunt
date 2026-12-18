import Link from "next/link";
import { ArrowUpRight, Star } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { CATEGORIES } from "@/data/categories";
import { formatCount } from "@/lib/format";

/**
 * Drifting colour blobs. Purely decorative, behind everything, masked so they
 * never wash out the headline.
 */
export function Aurora({ className = "" }: { className?: string }) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      style={{
        maskImage: "linear-gradient(to bottom, #000 0%, #000 42%, transparent 94%)",
        WebkitMaskImage: "linear-gradient(to bottom, #000 0%, #000 42%, transparent 94%)",
      }}
      aria-hidden
    >
      <span className="aurora" style={{ left: "-12%", top: "-24%", width: "44%", height: "52%", background: "var(--accent)", animationDelay: "0s" }} />
      <span className="aurora" style={{ right: "-10%", top: "-28%", width: "38%", height: "48%", background: "var(--accent-3)", animationDelay: "-8s" }} />
      <span className="aurora" style={{ left: "36%", top: "-10%", width: "30%", height: "38%", background: "var(--accent-2)", animationDelay: "-15s" }} />
    </div>
  );
}

const BEAMS = [
  { left: "9%", delay: "0s", duration: "7s" },
  { left: "24%", delay: "2.4s", duration: "9.5s" },
  { left: "41%", delay: "4.1s", duration: "8s" },
  { left: "58%", delay: "1.2s", duration: "10s" },
  { left: "76%", delay: "3.3s", duration: "7.5s" },
  { left: "91%", delay: "5.6s", duration: "8.6s" },
];

/** Thin light beams falling through the grid. */
export function Beams() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {BEAMS.map((b) => (
        <span key={b.left} className="beam" style={{ left: b.left, animationDelay: b.delay, animationDuration: b.duration }} />
      ))}
    </div>
  );
}

/**
 * The live tape: a moving strip of real repositories and their weekly star
 * movement, like a market ticker. Reads from the local database only, and never
 * claims a 7-day delta when there is not a week of snapshots yet.
 */
export type TapeItem = { owner: string; name: string; starDelta: number | null; stars: number };

export function LiveTape({ movers }: { movers: TapeItem[] }) {
  if (!movers.length) return null;
  const hasDelta = movers.some((m) => typeof m.starDelta === "number");
  const item = (m: TapeItem, key: string, dup: boolean) => (
    <Link
      key={key}
      href={`/repo/${m.owner}/${m.name}`}
      tabIndex={dup ? -1 : undefined}
      aria-hidden={dup || undefined}
      className="group mx-5 inline-flex shrink-0 items-center gap-2 font-mono text-[11px] text-muted transition-colors hover:text-fg"
    >
      <span className="size-1 rounded-full bg-accent" aria-hidden />
      <span className="text-fg-2">
        {m.owner}/{m.name}
      </span>
      <span className="inline-flex items-center gap-0.5 text-accent-fg">
        {typeof m.starDelta === "number" ? (
          <>
            <ArrowUpRight className="size-3" aria-hidden />+{formatCount(m.starDelta)}
          </>
        ) : (
          <>
            <Star className="size-3 fill-current" aria-hidden />
            {formatCount(m.stars)}
          </>
        )}
      </span>
      <span className="text-muted/70">{typeof m.starDelta === "number" ? "7d" : "newest"}</span>
    </Link>
  );
  const half = (dup: boolean) => movers.map((m, i) => item(m, `${dup ? "d" : "m"}${i}`, dup));

  return (
    <div className="tape" aria-label={hasDelta ? "Repositories gaining stars this week" : "Newest repositories gaining stars"}>
      <div className="marquee">
        <div className="marquee-track fast py-2">
          {half(false)}
          {half(true)}
        </div>
      </div>
    </div>
  );
}

/** Infinite horizontal chip ticker of every category. */
export function CategoryTicker({ counts, reverse = false }: { counts: Record<string, number>; reverse?: boolean }) {
  const half = (dup: boolean) =>
    CATEGORIES.map((c) => (
      <Link
        key={`${dup ? "dup-" : ""}${c.slug}`}
        href={`/repos/${c.slug}`}
        tabIndex={dup ? -1 : undefined}
        aria-hidden={dup || undefined}
        className="chip press mx-1.5 inline-flex shrink-0 items-center gap-2 px-3.5 py-2 text-sm"
        style={{ ["--card-accent" as string]: c.accent }}
      >
        <CategoryIcon slug={c.slug} className="size-3.5" />
        {c.name}
        {counts[c.slug] ? <span className="font-mono text-[11px] text-muted">{counts[c.slug]}</span> : null}
      </Link>
    ));

  return (
    <div className="marquee overflow-hidden py-2" aria-label="All categories">
      <div className={`marquee-track${reverse ? " reverse" : ""}`}>
        {half(false)}
        {half(true)}
      </div>
    </div>
  );
}
