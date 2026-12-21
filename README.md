<img src="assets/icon.svg" width="72" height="72" alt="RepoHunt">

# RepoHunt

**Hunt your repo. Build better.**

A plain-English map of GitHub for beginners and anyone who has never used
GitHub before. RepoHunt sorts repositories into 37 easy-to-scan categories,
explains what each area is for, and ranks the projects inside it with live
data from the official GitHub API. No sponsors, no fabricated numbers, no
accounts.

Created in [T3 Code](https://t3.codes).

## Screenshots

| Home — light | Home — dark |
| --- | --- |
| ![RepoHunt home in light mode](assets/hero-light.jpg) | ![RepoHunt home in dark mode](assets/hero-dark.jpg) |
| **Mobile hero — light** | **Scout's five-card guide** |
| ![Mobile hero with the coin orbit and Aegis inside the slogan card](assets/hero-mobile-light.jpg) | ![Scout's field guide modal on the About page](assets/about-guide-light.jpg) |

---

## Quick start

```bash
npm install
cp .env.example .env.local     # add GITHUB_TOKEN (see below)
npm run collect                # fill the local catalogue from GitHub
npm run dev                    # http://localhost:3000
```

Without a token the site still runs: it serves whatever is already in
`data/repohunt.db`, and the collector falls back to GitHub's unauthenticated
limit (10 searches/minute, 60 requests/hour — a full sweep of 270 queries is not
possible anonymously). Add a token and the full sweep takes about 10 minutes.

### Environment

| Variable | Purpose |
| --- | --- |
| `GITHUB_TOKEN` | Fine-grained PAT, *Public repositories (read-only)*, no extra scopes. Server-side only. |
| `REFRESH_INTERVAL_HOURS` | Background metadata refresh while the server runs (default `6`, `0` disables). |
| `DISCOVERY_INTERVAL_HOURS` | Full category sweep interval (default `24`). |

`.env.local` is git-ignored and is never imported by client code.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server. |
| `npm run build` / `npm run start` | Production build and server. |
| `npm run collect` | Full discovery sweep across every category, then README analysis. `--pages=N`, `--only=slug`, `--no-readmes`. |
| `npm run refresh` | Refresh metadata for repositories already in the catalogue. |
| `npm run readmes` | Fetch and analyse READMEs (powers the *Beginner-friendly* label). |
| `npm run db:stats` | Print catalogue statistics. |
| `npm run test` | Unit tests (Vitest). |
| `npm run test:e2e` | Browser tests (Playwright) — UI and security. |
| `npm run typecheck` | TypeScript, no emit. |
| `npm run security:secrets` | Fail if a tracked file looks like it contains a credential. |
| `npm run screenshots` | Refresh the four README screenshots from a running local site at `http://localhost:3000` (override with `SCREENSHOT_BASE_URL`). |

---

## Design system

The whole visual language lives in `src/app/globals.css`.

**Identity** — a lavender-paper stage in light mode (`#ececf7`) and a midnight
navy stage in dark mode (`#0b0b1a`), with ink type and **two theme-aware accent
pairs**. Light mode leans on the indigo/violet brand family (`#4a5cf0` →
`#7c4dff`, built on `--brand` / `--brand-2`); dark mode swaps the hero pair to
neon rose and copper (`#ff5f80` → `#f0a35e`). The same custom properties
(`--hero-accent`, `--hero-accent-2`) drive the speech-bubble frame, corner
sparks, swoosh underline, drifting embers, scribbles, coin aura,
orbit and runway, voice arcs, and robot glow, so light mode never picks up a
stray maroon and dark mode keeps its saturated glow. The cursor trail uses the
same brand pair. Category colour still lives only on a card's own band or cover
— never as a surface wash of two competing hues across a shared header.

**The hero** — a poster-like two-column stage that fits a laptop viewport on
arrival. The live badge row (with the beginner badge) sits clearly below the
sticky glass header pill — never touching it. Left: a compact glass speech card
reading **HUNT YOUR Repo** in condensed Anton display type (the italic serif
"Repo" in the accent gradient) with an animated brush underline, voice bars and
a short plain-English intro, search and CTAs — and **Aegis** standing inside the
same card on a bounded dashed runway at the right of the slogan, its voice arcs
pointing left toward the words. Right: the enlarged 3D GitHub coin centred in
its own aura, orbiting dot ring and dashed orbit. On phones and tablets the
compact coin stage leads under the badges, then the slogan card with Aegis
inside, copy, search and CTAs, so both mascots, the headline and the hero copy
stay inside the first viewport on load.

**The slogan card** (`box-breathe`) is the only boxed element: a colour-trailed
conic border (`--beam-angle`) with corner brackets, floating sparks, a sheen
sweep, and per-letter Anton entrances plus pointer-pressure tracking. Aegis
paces inside the card (`robot-patrol`), so the robot moves with the glass panel
instead of sitting beside it.

**Aegis** is an SVG humanoid mech (head/visor, arc reactor core, pauldrons,
arms, legs, crest/ear lights, sparks) drawn from `--rb-*` custom properties.
Light mode glows indigo; dark mode glows neon rose. Every part has an idle
animation (bob, wave, swing, step, core pulse, blink, orb, spark) and the whole
group paces inside a bounded `robot-patrol` lane (`alternate`, ± a small
distance from the centre) so it is never half cut off at a viewport edge.
`prefers-reduced-motion` is deliberately *not* used to hide it.

**Hero backdrop** — a Three.js domain-warped FBM shader
([hero-shader.tsx](/D:/repohunt/src/components/hero-shader.tsx)) with separate
palettes: soft indigo-to-lavender clouds on light paper, deep violet-to-rose
glow on the dark stage. It caps pixel ratio, pauses off-screen, and stops when
motion is paused. Three.js (~539 KB decoded) is imported **after first paint**
in the idle slot, never in the initial JS bundle; phones and data-saver
connections skip it and keep the CSS `.paper-stage` gradient fallback.

**The GitHub mark is a spinning 3D coin** — front and back faces on
`preserve-3d`, rotating a full turn every 12s in the hero's orbit column with a
colour-flow aura, an orbiting ring of accent dots and a counter-scaled ground
shadow. The mark uses the MIT-licensed Octicons path and identifies GitHub
content; the footer states RepoHunt is not affiliated with GitHub.

**Category boxes** (`.cat-box`) carry sliding diagonal pattern art and a large
ghost index number on hover. Filled boxes are solid and tinted; boxes whose
category has not been collected yet are dashed with an "awaiting run" label —
never a fake zero and never a dead "no repositories" page.

**Cards** are dossier cards. Each carries `--card-accent` from its category:

- a **cover band** (`.card-cover`) — the one place colour is allowed: a
  dark-tinted gradient of the category colour with a fine grid, a watermark
  glyph, a scanning line on hover and a large bold star count;
- a **reticle** (`.card-reticle`) — four scope brackets that snap onto the card
  on hover, like a scope locking onto a target;
- the hover wash, border tint, rail, tilt, and an 18px bold repository name.

Compact category tiles use `.tile-cat` (one clean wash per category) — do not
stack glows or gradients of two different colours on the same surface, that is
what made the old category header look like splitting paint.

**Global search** — the header search opens a portalled command dialog (`Ctrl+K`,
`⌘K` or `/`). It mounts on `<body>` so the glass header's `backdrop-filter`
cannot trap its fixed overlay, locks page scroll, focuses the input, closes on
`Esc`, backdrop click or a visible 40px **X** button, and returns focus to the
trigger. Results come from the local read-only API.

**Scout's field guide (About)** — the Aegis mascot in the About page's guide card
is a real button: clicking it (or "Explain RepoHunt") opens an accessible
five-card modal covering beginner-friendly discovery, needing no Git/GitHub
prior knowledge, one-tap copy/download, the kinds of repositories indexed, and
checking licence and facts before trusting a project. The modal closes with the
**X**, the Close button, `Esc`, or a backdrop click, and returns focus to the
trigger.

**Motion toolbox.** One delegated pointer/scroll listener
([spotlight-tracker.tsx](/D:/repohunt/src/components/spotlight-tracker.tsx))
writes `--x/--y` (wash follows the cursor), `--rx/--ry` (≤2.6° tilt on cards,
≤1.6° on the plaque), `--sy` (scroll position for `.parallax-far/mid/near`), the
cursor light, the cursor trail and magnetic pull on `[data-magnetic]` elements.
Smooth scrolling and scroll-triggered motion come from
[smooth-scroll.tsx](/D:/repohunt/src/components/smooth-scroll.tsx) — Lenis driven
by GSAP's ticker, ScrollTrigger reveals (`data-reveal`, `data-reveal-group`,
`data-parallax`), deferred until window load so GSAP never writes styles into a
still-hydrating tree. GSAP, ScrollTrigger and Lenis load as one lazy chunk after
hydration; `.reveal-ready` is only added once they are ready, so content can
never be left hidden if the chunk fails. The ASCII boot indicator
([ascii-preloader.tsx](/D:/repohunt/src/components/ascii-preloader.tsx)) is a
compact corner chip that plays once for under a second and never covers the
page or blocks the first paint. A **kinetic
route loader** ([route-bar.tsx](/D:/repohunt/src/components/route-bar.tsx))
starts on internal link clicks (capture phase, since the App Router exposes no
global start event) and finishes when the pathname changes, with an 8s safety
timer so it can never stick. Tooltips are CSS-only via `data-tip` + `.tip`, so no
`title` attribute is needed (which would double up).

**Motion is ON by default** — including when the OS reports
`prefers-reduced-motion: reduce`, so the site always shows its signature
animations. The header motion toggle sets `.motion-off` on `<html>`, persists in
`localStorage["repohunt:motion"]`, pauses every CSS animation and JS motion
layer, and reveals anything GSAP was holding back (content stays visible).
Motion-gated scripts check `useMotionOn()` from `src/lib/motion.ts`.

Two rules that must hold — both were real bugs once:

1. **Every custom class lives in `@layer components`.** Unlayered CSS outranks
   Tailwind's `utilities` layer, so `position: relative` inside a `.btn-primary`
   rule beat `absolute right-2` on the same element and pushed the hero search
   button into the middle of the input.
2. **Card surfaces are painted by `::before` at `z-index: -2` and glows by
   `::after` at `z-index: -1`.** A decoration at a negative z-index otherwise
   hides behind its own element's background and is never seen.

**Mobile note.** `position: fixed` anchors to the *layout* viewport, which on
phones is often taller than the visible area (measured 896px vs 844px visible,
and the on-screen keyboard does the same). The bottom dock therefore offsets
itself by `innerHeight − visualViewport.height` so it is never cut off. Do not
replace that with a plain `bottom-3`.

---

## Architecture

```
src/
  app/                     App Router pages, CSP proxy, root layout
    api/repos, api/meta    read-only JSON, never calls GitHub
  components/              UI: cards, header + mobile dock, search, skeletons
  data/categories.ts       the 37-category catalogue and its search queries
  lib/
    db/                    SQLite schema + async store (swappable for D1)
    github/                rate-limit aware client, jobs, README analysis
    security/              URL allow-list and text sanitisation
    beginner.ts            plain-English language notes and glossary
tests/
  *.test.ts                unit tests (Vitest)
  e2e/ui.spec.ts           behaviour + layout regressions (Playwright)
  e2e/security.spec.ts     headers, CSP, injection, API bounds (Playwright)
```

Data flow: `npm run collect` runs GitHub **search** queries per subcategory
(`fork:false archived:false stars:>=N pushed:>=…`), deduplicates by GitHub's
numeric repository id, and stores metadata in SQLite. Pages read only from that
local store, so browsing keeps working when GitHub is unreachable or rate
limited. Daily star snapshots are what make *Trending* possible; it lives in
Explore, where the view explains it is still warming up until enough snapshots
exist. The dashboard tour is the category directory, live Beginner-friendly
picks, and the Start-here guide.

---

## Performance and SEO

- **Mumbai function region** — `vercel.json` pins serverless functions to
  `bom1`, so requests from India no longer cross the globe to `iad1`.
- **Small initial JS** — Three.js, GSAP, ScrollTrigger and Lenis are split into
  lazy chunks (roughly 170 KB gzip JS on first load instead of ~370 KB, ~0.5 MB
  decoded instead of ~1.2 MB). Mobile skips the WebGL shader entirely.
- **Server read cache** — `categoryCounts`, `getFreshness` and `beginnerPicks`
  in `src/lib/db/store.ts` use a per-connection TTL cache invalidated on writes,
  so the layout and dashboard stop re-running heavy aggregates on every request.
- **Leaner HTML** — category mascots share one SVG `<symbol>` sprite (with
  per-instance eyes so the blink animation keeps working); viewport prefetch is
  disabled on category grids, repo cards and the footer, cutting background RSC
  requests from ~24 to ~9 per homepage view.
- **No blocking splash** — the old full-screen preloader overlay was the LCP
  element and hid the interface until JS hydrated; it is now a corner chip.
- **SEO** — `robots.txt`, `sitemap.xml` (static routes + all 37 categories),
  canonical URLs on every route, `metadataBase`, server-rendered JSON-LD
  (`WebSite` + `SearchAction` + `Organization`) and `/llms.txt` for AI crawlers.
- Because the nonce-based CSP requires dynamic rendering, HTML stays
  `no-store`; speed comes from the region, read cache, smaller payload and
  deferred JavaScript rather than CDN HTML caching.

---

## Security posture

- **CSP with a per-request nonce** (`src/proxy.ts`), `strict-dynamic`, no
  `unsafe-inline` for scripts, `object-src 'none'`, `frame-ancestors 'none'`.
- Hardening headers in `next.config.ts`: `nosniff`, `DENY` framing, referrer
  policy, permissions policy, COOP/CORP, HSTS, `X-Powered-By` disabled.
- **No `dangerouslySetInnerHTML`** anywhere except the nonce'd theme bootstrap
  and server-rendered JSON-LD.
- Every outbound link is built from an allow-list (`src/lib/security/url.ts`) —
  only `https://github.com/{owner}/{name}` pages, archives and releases, or a
  repository's own `http(s)` homepage without credentials. `javascript:`,
  `data:` and open-redirect style URLs cannot be rendered.
- Query parameters are validated and clamped before they reach SQL, and every
  query uses bound parameters. `pageSize` is capped at 60, pages at 500.
- `/api/*` routes are read-only and use a bounded per-process rate limiter. Vercel supplies the client IP; counters are not shared across serverless instances, so this is burst control rather than a distributed firewall.
- Downloads are GitHub's official source archives; nothing is executed.

The Playwright security suite asserts all of the above against a running server,
so a regression in any of these breaks the build:

```bash
npm run test:e2e
```

---

## Notes on honesty in the UI

- *Trending* comes only from RepoHunt's own snapshots and is labelled as such.
- *Beginner-friendly* is only shown when there is evidence: an open-source
  licence, a README with an install or getting-started section, a description, and
  a code push within the last year.
- *Popular* does not mean *safe*. Every repository page shows the licence, the
  last code push, and warnings for archived or unlicensed projects.
