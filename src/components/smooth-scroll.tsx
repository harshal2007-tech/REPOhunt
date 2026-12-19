"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type LenisType from "lenis";
import { useMotionOn } from "@/lib/motion";

/**
 * Studio-grade Lenis 1.3 + GSAP 3.15 ScrollTrigger motion engine.
 *
 * Key engineering choices:
 *  1. Fine-pointer desktop/laptop only for Lenis (`(pointer: fine)` + motion ON).
 *     Touch devices (`pointer: coarse`) keep 100% native OS inertial scrolling
 *     (`syncTouch: false` / Lenis skipped) so mobile never feels sticky.
 *  2. Single GSAP ticker drives `lenis.raf(time * 1000)` with
 *     `gsap.ticker.lagSmoothing(500, 33)` (never `0`) to eliminate post-tab-switch
 *     and GC jump glitches.
 *  3. Observes `document.body` `style` (`overflow === "hidden"`) to stop/start
 *     Lenis around modal scroll locks, and observes `document.documentElement`
 *     `class` (`motion-off`) for instant teardown/cleanup when Pause Animations
 *     is clicked.
 *  4. Below-fold `[data-reveal]` sections and `ScrollTrigger.batch()` groups
 *     never hide above-fold elements (`rect.top <= innerHeight * 0.92`),
 *     run safety `ScrollTrigger.refresh()` after fonts/images settle, and
 *     rebuild cleanly inside `gsap.context()` on route transitions.
 */

type GsapLibs = {
  gsap: typeof import("gsap").default;
  ScrollTrigger: typeof import("gsap/ScrollTrigger").ScrollTrigger;
};

type LenisCtor = typeof import("lenis").default;

type WindowWithLenisVelocity = Window & {
  __lenisVelocity?: number;
};

const LENIS_DURATION = 0.95;
const LENIS_EASING = (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t));
const REVEAL_SELECTOR = "[data-reveal], [data-reveal-group] > *";

let gsapPromise: Promise<GsapLibs> | null = null;
let lenisPromise: Promise<LenisCtor> | null = null;

function loadGsap(): Promise<GsapLibs> {
  if (!gsapPromise) {
    gsapPromise = Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
      .then(([g, s]) => {
        const gsap = (g.default ?? g) as GsapLibs["gsap"];
        const ScrollTrigger = s.ScrollTrigger;
        gsap.registerPlugin(ScrollTrigger);
        ScrollTrigger.config({ ignoreMobileResize: true });
        gsap.ticker.lagSmoothing(500, 33);
        return { gsap, ScrollTrigger };
      })
      .catch((err) => {
        gsapPromise = null;
        throw err;
      });
  }
  return gsapPromise;
}

function loadLenis(): Promise<LenisCtor> {
  if (!lenisPromise) {
    lenisPromise = import("lenis")
      .then((m) => m.default)
      .catch((err) => {
        lenisPromise = null;
        throw err;
      });
  }
  return lenisPromise;
}

function setLenisVelocity(velocity: number) {
  (window as WindowWithLenisVelocity).__lenisVelocity = velocity;
}

function isBodyScrollLocked(): boolean {
  const { overflow, overflowY } = document.body.style;
  return overflow === "hidden" || overflowY === "hidden";
}

function clearRevealStyles(gsap?: GsapLibs["gsap"]) {
  const nodes = document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR);
  if (!nodes.length) return;
  if (gsap) {
    gsap.killTweensOf(nodes);
  }
  nodes.forEach((el) => {
    el.style.removeProperty("opacity");
    el.style.removeProperty("transform");
  });
}

export function SmoothScroll() {
  const pathname = usePathname();
  const motionOn = useMotionOn();
  const lenisRef = useRef<LenisType | null>(null);
  const revealTeardownRef = useRef<(() => void) | null>(null);
  const prevPathnameRef = useRef<string | null>(null);

  /* ── Immediate interactivity flag ── */
  useEffect(() => {
    if (!motionOn) return;
    document.documentElement.classList.add("app-ready");
    return () => {
      document.documentElement.classList.remove("app-ready");
    };
  }, [motionOn]);

  /* ── Lenis + GSAP ticker + modal/motion observers + smooth anchor links ── */
  useEffect(() => {
    const root = document.documentElement;
    if (!motionOn || root.classList.contains("motion-off")) {
      setLenisVelocity(0);
      clearRevealStyles();
      return;
    }

    let cancelled = false;
    let tornDown = false;
    let rafInit = 0;
    let teardownLenis: (() => void) | undefined;

    const killAll = () => {
      if (tornDown) return;
      tornDown = true;
      cancelAnimationFrame(rafInit);
      teardownLenis?.();
      teardownLenis = undefined;
      revealTeardownRef.current?.();
      revealTeardownRef.current = null;
      setLenisVelocity(0);
      clearRevealStyles();
    };

    // React immediately when `.motion-off` is added to <html> (ignore Lenis/theme class churn).
    const htmlObserver = new MutationObserver(() => {
      if (root.classList.contains("motion-off")) {
        killAll();
      }
    });
    htmlObserver.observe(root, { attributes: true, attributeFilter: ["class"] });

    // Only instantiate Lenis on fine-pointer desktop/laptop devices.
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    if (isFinePointer) {
      rafInit = requestAnimationFrame(() => {
        if (cancelled || tornDown || root.classList.contains("motion-off")) return;

        Promise.all([loadGsap(), loadLenis()])
          .then(([{ gsap, ScrollTrigger }, Lenis]) => {
            if (cancelled || tornDown || root.classList.contains("motion-off")) return;

            gsap.ticker.lagSmoothing(500, 33);

            const lenis = new Lenis({
              duration: LENIS_DURATION,
              easing: LENIS_EASING,
              smoothWheel: true,
              syncTouch: false,
              wheelMultiplier: 1.0,
              autoRaf: false,
              allowNestedScroll: true,
              stopInertiaOnNavigate: true,
              respectReducedMotion: false,
              prevent: (node) =>
                node.hasAttribute("data-lenis-prevent") ||
                document.body.style.overflow === "hidden",
            });

            lenisRef.current = lenis;

            const unsubScroll = lenis.on("scroll", (e) => {
              ScrollTrigger.update();
              setLenisVelocity(e.velocity);
            });

            const onTick = (time: number) => {
              lenis.raf(time * 1000);
            };
            gsap.ticker.add(onTick);

            const syncBodyLock = () => {
              if (isBodyScrollLocked()) {
                lenis.stop();
              } else {
                lenis.start();
              }
            };
            syncBodyLock();

            const bodyObserver = new MutationObserver(syncBodyLock);
            bodyObserver.observe(document.body, {
              attributes: true,
              attributeFilter: ["style"],
            });

            const onAnchorClick = (e: MouseEvent) => {
              if (
                e.defaultPrevented ||
                e.button !== 0 ||
                e.metaKey ||
                e.ctrlKey ||
                e.shiftKey ||
                e.altKey ||
                lenis.isStopped
              ) {
                return;
              }
              const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="#"]');
              if (!link) return;
              const href = link.getAttribute("href");
              if (!href || href === "#") return;

              let id: string;
              try {
                id = decodeURIComponent(href.slice(1));
              } catch {
                return;
              }
              if (!id) return;
              const target = document.getElementById(id);
              if (!target) return;

              e.preventDefault();
              lenis.scrollTo(target, {
                duration: LENIS_DURATION,
                easing: LENIS_EASING,
              });
              if (window.location.hash !== href) {
                window.history.pushState(null, "", href);
              }
            };

            document.addEventListener("click", onAnchorClick);

            teardownLenis = () => {
              document.removeEventListener("click", onAnchorClick);
              bodyObserver.disconnect();
              gsap.ticker.remove(onTick);
              unsubScroll();
              if (lenisRef.current === lenis) {
                lenisRef.current = null;
              }
              lenis.destroy();
              setLenisVelocity(0);
            };
          })
          .catch(() => {
            /* Fall back gracefully to native browser scrolling. */
          });
      });
    }

    return () => {
      cancelled = true;
      htmlObserver.disconnect();
      cancelAnimationFrame(rafInit);
      teardownLenis?.();
      teardownLenis = undefined;
      setLenisVelocity(0);
    };
  }, [motionOn]);

  /* ── Route-scoped GSAP ScrollTrigger reveals (`gsap.context` + `matchMedia` + `batch`) ── */
  useEffect(() => {
    const prevPath = prevPathnameRef.current;
    prevPathnameRef.current = pathname;

    if (prevPath !== null && prevPath !== pathname) {
      if (!window.location.hash && lenisRef.current) {
        lenisRef.current.scrollTo(0, { immediate: true, force: true });
      }
      lenisRef.current?.resize();
    }

    const root = document.documentElement;
    if (!motionOn || root.classList.contains("motion-off")) {
      revealTeardownRef.current?.();
      revealTeardownRef.current = null;
      clearRevealStyles();
      return;
    }

    let cancelled = false;
    let raf = 0;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    let mainResizeObserver: ResizeObserver | undefined;
    let cleanup: (() => void) | undefined;

    loadGsap()
      .then(({ gsap, ScrollTrigger }) => {
        if (cancelled || root.classList.contains("motion-off")) return;

        let ctx: gsap.Context | undefined;

        const revealIfVisible = () => {
          if (cancelled || root.classList.contains("motion-off")) return;
          const cutoff = window.innerHeight * 0.98;
          const stuck: HTMLElement[] = [];

          document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((el) => {
            if (
              el.style.opacity !== "" &&
              Number.parseFloat(el.style.opacity) < 0.9 &&
              !gsap.isTweening(el) &&
              el.getBoundingClientRect().top <= cutoff
            ) {
              stuck.push(el);
            }
          });

          if (stuck.length) {
            gsap.to(stuck, {
              opacity: 1,
              y: 0,
              duration: 0.3,
              ease: "power3.out",
              overwrite: "auto",
              clearProps: "transform,opacity",
            });
          }
        };

        const refreshTriggers = () => {
          if (cancelled || root.classList.contains("motion-off")) return;
          lenisRef.current?.resize();
          ScrollTrigger.refresh();
          revealIfVisible();
        };

        const teardown = () => {
          cancelAnimationFrame(raf);
          if (settleTimer) {
            clearTimeout(settleTimer);
            settleTimer = undefined;
          }
          if (resizeTimer) {
            clearTimeout(resizeTimer);
            resizeTimer = undefined;
          }
          mainResizeObserver?.disconnect();
          mainResizeObserver = undefined;
          window.removeEventListener("load", refreshTriggers);
          ctx?.revert();
          ctx = undefined;
          clearRevealStyles(gsap);
        };

        cleanup = teardown;
        revealTeardownRef.current = teardown;

        const setup = () => {
          if (cancelled || root.classList.contains("motion-off")) return;

          ctx = gsap.context(() => {
            const mm = gsap.matchMedia();

            const wireReveals = (opts: {
              sectionY: number;
              sectionDuration: number;
              itemY: number;
              itemDuration: number;
              maxWave: number;
            }) => {
              const fold = window.innerHeight * 0.96;

              // 1. Single `[data-reveal]` sections strictly below the fold.
              const sections = gsap.utils.toArray<HTMLElement>("[data-reveal]");
              for (const el of sections) {
                if (el.getBoundingClientRect().top <= fold) {
                  gsap.set(el, { clearProps: "transform,opacity" });
                  continue;
                }
                gsap.fromTo(
                  el,
                  { opacity: 0, y: opts.sectionY },
                  {
                    opacity: 1,
                    y: 0,
                    duration: opts.sectionDuration,
                    ease: "power3.out",
                    clearProps: "transform,opacity",
                    scrollTrigger: {
                      trigger: el,
                      start: "top 96%",
                      once: true,
                      fastScrollEnd: true,
                    },
                  },
                );
              }

              // 2. Below-fold `[data-reveal-group] > *` grids via `ScrollTrigger.batch()`.
              const batchTargets: HTMLElement[] = [];
              gsap.utils.toArray<HTMLElement>("[data-reveal-group]").forEach((group) => {
                gsap.utils.toArray<HTMLElement>(group.children).forEach((child) => {
                  if (child.getBoundingClientRect().top <= fold) {
                    gsap.set(child, { clearProps: "transform,opacity" });
                  } else {
                    batchTargets.push(child);
                  }
                });
              });

              if (batchTargets.length > 0) {
                gsap.set(batchTargets, { opacity: 0, y: opts.itemY });

                const animateBatch = (batch: Element[]) => {
                  if (cancelled || root.classList.contains("motion-off")) return;
                  const count = batch.length;
                  const step = count > 1 ? Math.min(0.035, opts.maxWave / (count - 1)) : 0;
                  gsap.to(batch, {
                    opacity: 1,
                    y: 0,
                    duration: opts.itemDuration,
                    ease: "power3.out",
                    stagger: step,
                    overwrite: "auto",
                    clearProps: "transform,opacity",
                  });
                };

                ScrollTrigger.batch(batchTargets, {
                  start: "top 96%",
                  interval: 0.04,
                  batchMax: 12,
                  once: true,
                  fastScrollEnd: true,
                  onEnter: animateBatch,
                  onEnterBack: animateBatch,
                });
              }
            };

            mm.add("(min-width: 768px)", () => {
              wireReveals({
                sectionY: 16,
                sectionDuration: 0.55,
                itemY: 14,
                itemDuration: 0.48,
                maxWave: 0.28,
              });
              return () => clearRevealStyles(gsap);
            });

            mm.add("(max-width: 767px)", () => {
              wireReveals({
                sectionY: 12,
                sectionDuration: 0.42,
                itemY: 10,
                itemDuration: 0.36,
                maxWave: 0.2,
              });
              return () => clearRevealStyles(gsap);
            });
          });

          refreshTriggers();

          // Re-measure cleanly once web fonts, images, Suspense streams, or
          // <details> filter panels change document height.
          if (typeof ResizeObserver !== "undefined") {
            const mainEl = document.querySelector("main");
            if (mainEl) {
              let lastHeight = mainEl.getBoundingClientRect().height;
              mainResizeObserver = new ResizeObserver((entries) => {
                const nextHeight = entries[0]?.contentRect.height ?? mainEl.getBoundingClientRect().height;
                if (Math.abs(nextHeight - lastHeight) < 24) return;
                lastHeight = nextHeight;
                if (resizeTimer) clearTimeout(resizeTimer);
                resizeTimer = setTimeout(refreshTriggers, 120);
              });
              mainResizeObserver.observe(mainEl);
            }
          }
          if (document.fonts && document.fonts.status !== "loaded") {
            void document.fonts.ready.then(refreshTriggers);
          }
          if (document.readyState !== "complete") {
            window.addEventListener("load", refreshTriggers, { once: true });
          }
          settleTimer = setTimeout(refreshTriggers, 450);
        };

        raf = requestAnimationFrame(setup);
      })
      .catch(() => {
        /* Content remains fully visible without JS motion. */
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      if (settleTimer) clearTimeout(settleTimer);
      if (resizeTimer) clearTimeout(resizeTimer);
      mainResizeObserver?.disconnect();
      cleanup?.();
      if (revealTeardownRef.current === cleanup) {
        revealTeardownRef.current = null;
      }
    };
  }, [pathname, motionOn]);

  return null;
}
