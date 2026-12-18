<img src="assets/icon.svg" width="72" height="72" alt="RepoHunt">

# RepoHunt

**Discover best. Build better.**

A field guide to open source. RepoHunt indexes GitHub repositories into 37
plain-English categories, explains what each area is for, and ranks the projects
inside it with live data from the official GitHub API. No sponsors, no fabricated
numbers, no accounts.

Created in [T3 Code](https://t3.codes).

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

---

## Design system

The whole visual language lives in `src/app/globals.css`.

**Identity (v7)** — a warm-paper stage with ink type and exactly **one** accent
pair: cobalt `#2f6bff` and ember `#e85d17` (plus crimson `#b9172e` for corner
labels). Light theme is cream paper `#f5f0e6`; dark theme is near-black `#050505`.
The accent is allowed in the hero, the brand word, and small highlights — never
as a surface wash across two competing hues (that is what made an earlier
category header look like splitting paint). Category colour still lives only on
a card's own band.

**The hero** (inspired by innerve.tech's layout, built from scratch — no copied
assets): corner labels, ember scribbles that draw themselves forever, and a
large slogan frame filling the centre. The frame breathes in 3D 24/7
(`box-breathe`), carries a colour-trailed conic border, corner brackets,
floating sparks and a sheen sweep; the headline is set in Anton (display) with
per-letter entrances and a gradient-shifting serif italic for "better." Only
the slogan is boxed — everything else sits on the paper.

**The GitHub mark is a spinning 3D coin**: front and back faces on
`preserve-3d`, rotating a full turn every 11s, bobbing, with a specular sheen,
a pulsing halo and a ground shadow that counter-scales. There are deliberately
**no orbit rings** — they read as a solar system. The mark uses the MIT-licensed
Octicons path and identifies GitHub content; the footer states RepoHunt is not
affiliated with GitHub.

**Diagonal tapes** (`.tape-rot-a/b`) sweep across the hero stage — ink and ember
marquees running in opposite directions, 24/7 — above a dark band that holds the
field-guide note, the four big readouts and the explore link.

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

**Motion toolbox.** One delegated pointer/scroll listener
([spotlight-tracker.tsx](/D:/repohunt/src/components/spotlight-tracker.tsx))
writes `--x/--y` (wash follows the cursor), `--rx/--ry` (≤2.6° tilt on cards,
≤1.6° on the plaque), `--sy` (scroll position for `.parallax-far/mid/near`), the
cursor light, and magnetic pull on `[data-magnetic]` elements. Smooth scrolling
and scroll-triggered motion come from
[smooth-scroll.tsx](/D:/repohunt/src/components/smooth-scroll.tsx) — Lenis driven
by GSAP's ticker, ScrollTrigger reveals (`data-reveal`, `data-reveal-group`,
`data-parallax`), deferred until window load so GSAP never writes styles into a
still-hydrating tree. The hero backdrop is a Three.js domain-warp shader
([hero-shader.tsx](/D:/repohunt/src/components/hero-shader.tsx)); an ASCII
preloader ([ascii-preloader.tsx](/D:/repohunt/src/components/ascii-preloader.tsx))
plays once on first load. A **kinetic route loader**
([route-bar.tsx](/D:/repohunt/src/components/route-bar.tsx)) starts on internal
link clicks (capture phase, since the App Router exposes no global start event)
and finishes when the pathname changes, with an 8s safety timer so it can never
stick. Tooltips are CSS-only via `data-tip` + `.tip`, so no `title` attribute is
needed (which would double up).

Everything is disabled under `prefers-reduced-motion: reduce`.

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
limited. Daily star snapshots are what make *Trending* possible; until enough
snapshots exist the UI shows *Rising stars* instead and says so.

---

## Security posture

- **CSP with a per-request nonce** (`src/proxy.ts`), `strict-dynamic`, no
  `unsafe-inline` for scripts, `object-src 'none'`, `frame-ancestors 'none'`.
- Hardening headers in `next.config.ts`: `nosniff`, `DENY` framing, referrer
  policy, permissions policy, COOP/CORP, HSTS, `X-Powered-By` disabled.
- **No `dangerouslySetInnerHTML`** anywhere except the nonce'd theme bootstrap.
- Every outbound link is built from an allow-list (`src/lib/security/url.ts`) —
  only `https://github.com/{owner}/{name}` pages, archives and releases, or a
  repository's own `http(s)` homepage without credentials. `javascript:`,
  `data:` and open-redirect style URLs cannot be rendered.
- Query parameters are validated and clamped before they reach SQL, and every
  query uses bound parameters. `pageSize` is capped at 60, pages at 500.
- `/api/*` routes are read-only and rate limited per client.
- Downloads are GitHub's official source archives; nothing is executed.

The Playwright security suite asserts all of the above against a running server,
so a regression in any of these breaks the build:

```bash
npm run test:e2e
```

---

## Notes on honesty in the UI

- *Trending* comes only from RepoHunt's own snapshots and is labelled as such.
  *Rising stars* (stars per day since creation) is a different measure and is
  labelled differently.
- *Beginner-friendly* is only shown when there is evidence: an open-source
  licence, a README with an install or getting-started section, a description, and
  a code push within the last year.
- *Popular* does not mean *safe*. Every repository page shows the licence, the
  last code push, and warnings for archived or unlicensed projects.
