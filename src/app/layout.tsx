import type { Metadata, Viewport } from "next";
import { Anton, Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { headers } from "next/headers";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { MobileDock, SiteHeader } from "@/components/site-header";
import { AsciiPreloader } from "@/components/ascii-preloader";
import { SmoothScroll } from "@/components/smooth-scroll";
import { SoundLayer } from "@/components/sound-layer";
import { RouteBar } from "@/components/route-bar";
import { SpotlightTracker } from "@/components/spotlight-tracker";
import { THEME_SCRIPT } from "@/components/theme-toggle";
import { ToastProvider } from "@/components/toast";
import { FreshnessBadge } from "@/components/freshness";
import { QUICK_CATEGORY_SLUGS, getCategory } from "@/data/categories";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--font-geist-sans", display: "swap" });
const display = Anton({ subsets: ["latin"], weight: "400", variable: "--font-display", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument", display: "swap" });

export const metadata: Metadata = {
  title: { default: "RepoHunt: Hunt Your Repo. Build Better.", template: "%s · RepoHunt" },
  description:
    "Hunt your repo. RepoHunt is a plain-English map of GitHub for beginners and anyone who has never used GitHub — 37 categories ranked with live data from the official GitHub API.",
  keywords: ["github", "open source", "repositories", "developer tools", "frontend", "backend", "AI agents", "MCP servers", "beginners"],
  authors: [{ name: "RepoHunt" }],
  creator: "RepoHunt",
  openGraph: {
    title: "RepoHunt: Hunt Your Repo. Build Better.",
    description:
      "A plain-English map of GitHub for beginners: 37 categories, active repositories and the facts you need to judge them. No sponsors, no fake numbers.",
    siteName: "RepoHunt",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "RepoHunt: Hunt Your Repo. Build Better.",
    description:
      "New to GitHub? Find the right open-source repository across 37 plain-English categories, ranked with live GitHub data.",
  },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f6f2" },
    { media: "(prefers-color-scheme: dark)", color: "#08080a" },
  ],
};

const FOOTER_NAV = [
  { href: "/", label: "Dashboard" },
  { href: "/explore", label: "Explore" },
  { href: "/explore?view=trending-week", label: "Trending" },
  { href: "/repos", label: "All categories" },
  { href: "/bookmarks", label: "Bookmarks" },
  { href: "/about", label: "How it works" },
];

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  let counts: Record<string, number> = {};
  try {
    const { categoryCounts } = await import("@/lib/db/store");
    counts = await categoryCounts();
  } catch {
    // The header still renders without counts; the menu just shows zeros.
  }
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${mono.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded focus:bg-fg focus:px-3 focus:py-1.5 focus:text-bg"
        >
          Skip to content
        </a>
        <AsciiPreloader />
        <SmoothScroll />
        <SoundLayer />
        <SpotlightTracker />
        <RouteBar />
        <ToastProvider>
          <SiteHeader counts={counts} />
          {/* Extra bottom padding keeps the mobile dock from covering the last row of content. */}
          <main id="main" className="flex-1 pb-24 md:pb-0">
            {children}
          </main>

          <footer className="noise relative mt-16 overflow-hidden border-t border-line">
            <div className="bg-dots pointer-events-none absolute inset-0 opacity-60" aria-hidden />
            <div className="relative mx-auto grid max-w-7xl gap-10 px-4 pb-10 pt-14 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr]">
              <div>
                <Logo />
                <p className="mt-4 max-w-sm text-sm text-muted">
                  An independent field guide to open source. Ranked with live data from the official GitHub API. No sponsors, no fabricated numbers.
                </p>
                <div className="mt-5 text-xs text-muted">
                  <FreshnessBadge />
                </div>
              </div>
              <nav aria-label="Footer">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Navigate</h2>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {FOOTER_NAV.map((n) => (
                    <li key={n.href}>
                      <Link href={n.href} className="text-fg-2 transition-colors hover:text-accent-fg">
                        {n.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <nav aria-label="Popular categories">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Categories</h2>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {QUICK_CATEGORY_SLUGS.slice(0, 6).map((slug) => (
                    <li key={slug}>
                      <Link href={`/repos/${slug}`} className="text-fg-2 transition-colors hover:text-accent-fg">
                        {getCategory(slug)?.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
            <div className="relative mx-auto max-w-7xl border-t border-line px-4 py-5 text-xs text-muted sm:px-6">
              Repository data from the official GitHub API. RepoHunt is not affiliated with GitHub. Popular does not mean safe: review code before you run it.
            </div>
            <div aria-hidden className="pointer-events-none relative select-none px-4 text-center font-serif text-[22vw] leading-[0.75] tracking-tight text-fg/[0.05] sm:px-6">
              RepoHunt
            </div>
          </footer>
          <MobileDock />
        </ToastProvider>
      </body>
    </html>
  );
}
