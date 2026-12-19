import type { Metadata, Viewport } from "next";
import { Anton, Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { headers } from "next/headers";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { MobileDock, SiteHeader } from "@/components/site-header";
import { AsciiPreloader } from "@/components/ascii-preloader";
import { MiniBotSprite } from "@/components/bot-sprite";
import { SmoothScroll } from "@/components/smooth-scroll";
import { SoundLayer } from "@/components/sound-layer";
import { RouteBar } from "@/components/route-bar";
import { SpotlightTracker } from "@/components/spotlight-tracker";
import { THEME_SCRIPT } from "@/components/theme-toggle";
import { ToastProvider } from "@/components/toast";
import { FreshnessBadge } from "@/components/freshness";
import { QUICK_CATEGORY_SLUGS, getCategory } from "@/data/categories";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--font-geist-sans", display: "swap" });
const display = Anton({ subsets: ["latin"], weight: "400", variable: "--font-display", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "RepoHunt: Hunt Your Repo. Build Better.", template: "%s · RepoHunt" },
  description: SITE_DESCRIPTION,
  keywords: ["github", "open source", "repositories", "developer tools", "frontend", "backend", "AI agents", "MCP servers", "beginners"],
  authors: [{ name: "RepoHunt" }],
  creator: "RepoHunt",
  applicationName: SITE_NAME,
  category: "technology",
  robots: { index: true, follow: true },
  openGraph: {
    title: "RepoHunt: Hunt Your Repo. Build Better.",
    description:
      "A plain-English map of GitHub for beginners: 37 categories, active repositories and the facts you need to judge them. No sponsors, no fake numbers.",
    siteName: "RepoHunt",
    type: "website",
    url: "/",
  },
  twitter: {
    card: "summary",
    title: "RepoHunt: Hunt Your Repo. Build Better.",
    description:
      "New to GitHub? Find the right open-source repository across 37 plain-English categories, ranked with live GitHub data.",
  },
  icons: { icon: "/icon.svg" },
};

/** Structured data is rendered server-side in the initial HTML so crawlers see it without JS. */
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      inLanguage: "en",
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/explore?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/icon.svg`,
    },
  ],
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ececf7" },
    { media: "(prefers-color-scheme: dark)", color: "#07080a" },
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
        <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }} />
      </head>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[90] focus:rounded-xl focus:border focus:border-line-strong focus:bg-fg focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-bg focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-[color:var(--ring)]"
        >
          Skip to content
        </a>
        <MiniBotSprite />
        <AsciiPreloader />
        <SmoothScroll />
        <SoundLayer />
        <SpotlightTracker />
        <RouteBar />
        <ToastProvider>
          <SiteHeader counts={counts} />
          <main id="main" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>

          {/* Extra bottom padding keeps the mobile dock from covering the footer on small screens. */}
          <footer className="relative mt-16 overflow-hidden border-t border-line bg-surface/40 pb-24 dark:border-white/10 dark:bg-[#090b0f] md:pb-0">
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
                <ul className="mt-3 space-y-1 text-sm">
                  {FOOTER_NAV.map((n) => (
                    <li key={n.href}>
                      <Link
                        href={n.href}
                        prefetch={false}
                        className="inline-flex min-h-7 items-center rounded-sm py-1 text-fg-2 transition-colors hover:text-accent-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]"
                      >
                        {n.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <nav aria-label="Popular categories">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Categories</h2>
                <ul className="mt-3 space-y-1 text-sm">
                  {QUICK_CATEGORY_SLUGS.slice(0, 6).map((slug) => (
                    <li key={slug}>
                      <Link
                        href={`/repos/${slug}`}
                        prefetch={false}
                        className="inline-flex min-h-7 items-center rounded-sm py-1 text-fg-2 transition-colors hover:text-accent-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]"
                      >
                        {getCategory(slug)?.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
            <div className="relative mx-auto max-w-7xl border-t border-line px-4 py-5 text-xs text-muted dark:border-white/10 sm:px-6">
              Repository data from the official GitHub API. RepoHunt is not affiliated with GitHub. Popular does not mean safe: review code before you run it.
            </div>
            <div aria-hidden translate="no" className="pointer-events-none relative select-none px-4 text-center font-serif text-[22vw] leading-[0.75] tracking-tight text-fg/[0.05] sm:px-6">
              RepoHunt
            </div>
          </footer>
          <MobileDock />
        </ToastProvider>
      </body>
    </html>
  );
}
