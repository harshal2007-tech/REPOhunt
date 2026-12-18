import Link from "next/link";

/**
 * RepoHunt logo.
 *
 * Mark: a hunting reticle built from a pair of code brackets, with the target
 * dot in the brand accent. Tile inverts with the theme, so it stays legible on
 * paper and on ink. Draws crisply down to 16px (favicon size).
 */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} role="img" aria-label="RepoHunt" fill="none">
      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="9.25" fill="var(--fg)" />
      <rect x="1.75" y="1.75" width="28.5" height="28.5" rx="8.25" stroke="var(--accent)" strokeOpacity="0.5" strokeWidth="0.75" />
      {/* code brackets */}
      <path d="M13.1 10.4 8.6 16l4.5 5.6" stroke="var(--bg)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18.9 10.4 23.4 16l-4.5 5.6" stroke="var(--bg)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* reticle */}
      <circle cx="16" cy="16" r="2.35" fill="var(--accent)" />
      <path d="M16 4.6v3.1M16 24.3v3.1" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.85" />
    </svg>
  );
}

export function Logo({ compact = false, wordmarkClassName = "" }: { compact?: boolean; wordmarkClassName?: string }) {
  return (
    <Link
      href="/"
      className="group flex shrink-0 items-center gap-2.5 text-fg"
      aria-label="RepoHunt — home"
    >
      <span className="relative inline-flex transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
        <LogoMark className="size-8 drop-shadow-[0_4px_10px_var(--ring)]" />
      </span>
      {!compact && (
        <span className={`text-[17px] font-semibold tracking-[-0.02em] ${wordmarkClassName}`}>
          Repo
          <span className="font-serif text-[1.15em] font-normal italic text-accent-grad">Hunt</span>
        </span>
      )}
    </Link>
  );
}
