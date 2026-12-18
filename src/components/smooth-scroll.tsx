"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useMotionOn } from "@/lib/motion";

/**
 * Smooth scrolling + scroll-driven animation, wired together the documented way:
 * Lenis is driven by GSAP's ticker (`lenis.raf(time * 1000)`), ScrollTrigger is
 * synced to Lenis, and lag smoothing is off so scrubbed motion never drifts.
 *
 * Reveals are applied with GSAP only (never in CSS), so content is fully visible
 * when JavaScript or GSAP fails. Motion is on by default and can be paused from
 * the header toggle (`.motion-off` on <html>), which keeps all content visible.
 *
 * Attributes used across the site:
 *  - `data-reveal`        single element rises/fades in
 *  - `data-reveal-group`  children stagger in together
 *  - `data-parallax="n"`  scrubbed vertical drift (n = intensity)
 *
 * Performance: GSAP + ScrollTrigger + Lenis are loaded on demand in one shared
 * dynamic chunk after hydration instead of shipping in the initial JS bundle.
 * Nothing is hidden until those libraries are actually ready, so the page can
 * never get stuck invisible if the chunk fails to load.
 */

type MotionLibs = {
  gsap: typeof import("gsap").default;
  ScrollTrigger: typeof import("gsap/ScrollTrigger").ScrollTrigger;
  Lenis: typeof import("lenis").default;
};

let libsPromise: Promise<MotionLibs> | null = null;

function loadMotionLibs(): Promise<MotionLibs> {
  if (!libsPromise) {
    libsPromise = Promise.all([import("gsap"), import("gsap/ScrollTrigger"), import("lenis")])
      .then(([g, s, l]) => {
        const gsap = (g.default ?? g) as MotionLibs["gsap"];
        const ScrollTrigger = s.ScrollTrigger;
        const Lenis = (l.default ?? l) as MotionLibs["Lenis"];
        gsap.registerPlugin(ScrollTrigger);
        return { gsap, ScrollTrigger, Lenis };
      })
      .catch((err) => {
        libsPromise = null;
        throw err;
      });
  }
  return libsPromise;
}

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

/** Run `fn` in the next idle slot (or shortly after) so motion never blocks first paint. */
function onIdle(fn: () => void): () => void {
  const w = window as IdleWindow;
  if (typeof w.requestIdleCallback === "function") {
    const id = w.requestIdleCallback(fn, { timeout: 900 });
    return () => w.cancelIdleCallback?.(id);
  }
  const id = window.setTimeout(fn, 120);
  return () => window.clearTimeout(id);
}

export function SmoothScroll() {
  const pathname = usePathname();
  const motionOn = useMotionOn();

  /* ── Lenis lifecycle (once) ── */
  useEffect(() => {
    if (!motionOn) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    // Interactive pointer effects (card glow, tilt) only need hydration, not
    // GSAP. Signal readiness immediately; reveal animations still wait for GSAP.
    document.documentElement.classList.add("app-ready");

    const cancelIdle = onIdle(() => {
      loadMotionLibs()
        .then(({ gsap, ScrollTrigger, Lenis }) => {
          if (cancelled) return;
          const lenis = new Lenis({ autoRaf: false, lerp: 0.09, anchors: true });
          lenis.on("scroll", ScrollTrigger.update);

          const tick = (time: number) => lenis.raf(time * 1000);
          gsap.ticker.add(tick);
          gsap.ticker.lagSmoothing(0);

          cleanup = () => {
            gsap.ticker.remove(tick);
            lenis.destroy();
          };
        })
        .catch(() => {
          /* Decorative: native scrolling keeps working if the chunk fails. */
        });
    });

    return () => {
      cancelled = true;
      cancelIdle();
      document.documentElement.classList.remove("app-ready");
      cleanup?.();
    };
  }, [motionOn]);

  /* ── Scroll-triggered reveals (rebuilt per route) ── */
  useEffect(() => {
    if (!motionOn) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    const cancelIdle = onIdle(() => {
      loadMotionLibs()
        .then(({ gsap, ScrollTrigger }) => {
          if (cancelled) return;

          let ctx: { revert: () => void } | undefined;
          let raf = 0;
          let loadTimer: ReturnType<typeof setTimeout> | undefined;
          let schedule: (() => void) | undefined;
          let onLoad: (() => void) | undefined;

          const setup = () => {
            if (cancelled) return;
            // Hidden states live in CSS (`.reveal-ready` on <html>), never as inline
            // styles — React's hydration comparison can't see them, so the dev badge
            // stays clean even while the streamed lower sections are still hydrating.
            document.documentElement.classList.add("reveal-ready");
            ctx = gsap.context(() => {
              // Singles: rise and settle. GSAP reads the CSS hidden state as its
              // starting point and only ever writes the *visible* end values.
              gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
                gsap.to(el, {
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  rotateX: 0,
                  duration: 1,
                  ease: "power4.out",
                  // Without this, ScrollTrigger forces immediateRender:true and writes
                  // the hidden state into inline styles at setup time — before the
                  // streamed subtree has hydrated, tripping the mismatch warning.
                  immediateRender: false,
                  scrollTrigger: { trigger: el, start: "top 90%", once: true },
                });
              });

              // Groups: children pop in with anticipation + spring overshoot.
              gsap.utils.toArray<HTMLElement>("[data-reveal-group]").forEach((group) => {
                const kids = gsap.utils.toArray<HTMLElement>(group.children);
                if (!kids.length) return;
                gsap.to(kids, {
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  duration: 0.85,
                  ease: "back.out(1.5)",
                  stagger: { each: 0.06, grid: "auto" },
                  immediateRender: false,
                  scrollTrigger: { trigger: group, start: "top 88%", once: true },
                });
              });

              // Parallax drift, scrubbed to scroll position.
              gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
                const speed = Number.parseFloat(el.dataset.parallax || "0");
                if (!speed) return;
                gsap.fromTo(
                  el,
                  { y: speed * 12 },
                  {
                    y: -speed * 12,
                    ease: "none",
                    scrollTrigger: {
                      trigger: el.parentElement ?? el,
                      start: "top bottom",
                      end: "bottom top",
                      scrub: 1.2,
                    },
                  },
                );
              });
            });
            ScrollTrigger.refresh(true);
          };

          cleanup = () => {
            cancelAnimationFrame(raf);
            if (loadTimer) clearTimeout(loadTimer);
            if (schedule) window.removeEventListener("load", schedule);
            if (onLoad) window.removeEventListener("load", onLoad);
            ctx?.revert();
            document.documentElement.classList.remove("reveal-ready");
          };

          // Defer until hydration has finished: writing inline styles into a subtree
          // React is still hydrating produces a mismatch warning (and the dev badge).
          let scheduled = false;
          schedule = () => {
            if (scheduled || cancelled) return;
            scheduled = true;
            raf = requestAnimationFrame(setup);
          };
          if (document.readyState === "complete") {
            schedule();
          } else {
            window.addEventListener("load", schedule, { once: true });
            loadTimer = setTimeout(schedule, 2500);
          }

          onLoad = () => ScrollTrigger.refresh();
          window.addEventListener("load", onLoad);
        })
        .catch(() => {
          /* Content stays visible: `.reveal-ready` is only added once GSAP is ready. */
        });
    });

    return () => {
      cancelled = true;
      cancelIdle();
      cleanup?.();
    };
  }, [pathname, motionOn]);

  return null;
}
