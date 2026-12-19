"use client";

import { useEffect, useRef } from "react";
import { useMotionOn } from "@/lib/motion";

/**
 * High-efficiency fine-pointer polish (desktop/laptop only):
 *  - `.cursor-light` → damped 60fps ambient light driven by `gsap.quickTo()`
 *  - `.funky-card`   → rAF-coalesced `--x`/`--y` spotlight & restrained micro-tilt (≤1.6°)
 *  - `[data-magnetic]` → crisp damped `gsap.quickTo()` tactile CTA pull
 *
 * Zero DOM node creation, zero layout reads during scroll (cached rects are
 * lazily invalidated on passive scroll/resize), and immediate cleanup under `.motion-off`.
 */

type GsapInstance = typeof import("gsap").default;

const MAX_CARD_TILT = 1.6;
const MAGNET_TRANSITION_PROPS =
  "box-shadow, background-position, color, border-color, background-color";

let gsapPromise: Promise<GsapInstance> | null = null;

function loadGsap(): Promise<GsapInstance> {
  if (!gsapPromise) {
    gsapPromise = import("gsap")
      .then((m) => (m.default ?? m) as GsapInstance)
      .catch((err) => {
        gsapPromise = null;
        throw err;
      });
  }
  return gsapPromise;
}

export function SpotlightTracker() {
  const lightRef = useRef<HTMLSpanElement>(null);
  const motionOn = useMotionOn();

  useEffect(() => {
    const root = document.documentElement;
    if (!motionOn || root.classList.contains("motion-off")) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    let cancelled = false;
    let frame = 0;
    let gsapApi: GsapInstance | null = null;

    let lightXTo: gsap.QuickToFunc | null = null;
    let lightYTo: gsap.QuickToFunc | null = null;
    let lightPrimed = false;
    let pendingLightPos: { x: number; y: number } | null = null;

    let hovered: HTMLElement | null = null;
    let cardRect: DOMRect | null = null;

    let magnet: HTMLElement | null = null;
    let magnetCenter: { cx: number; cy: number } | null = null;
    let magXTo: gsap.QuickToFunc | null = null;
    let magYTo: gsap.QuickToFunc | null = null;

    let lastEvent: PointerEvent | null = null;

    const resetCard = (el: HTMLElement | null) => {
      if (!el) return;
      el.style.removeProperty("--rx");
      el.style.removeProperty("--ry");
    };

    const releaseMagnet = (immediate = false) => {
      const el = magnet;
      if (!el) return;
      magnet = null;
      magnetCenter = null;
      magXTo = null;
      magYTo = null;

      if (gsapApi && !immediate) {
        gsapApi.to(el, {
          x: 0,
          y: 0,
          duration: 0.32,
          ease: "power3.out",
          overwrite: true,
          clearProps: "transform",
          onComplete: () => {
            el.style.removeProperty("transition-property");
          },
        });
      } else {
        if (gsapApi) gsapApi.killTweensOf(el);
        el.style.removeProperty("transform");
        el.style.removeProperty("transition-property");
      }
    };

    const primeLight = (x: number, y: number) => {
      const light = lightRef.current;
      if (!light || !gsapApi) return;
      gsapApi.set(light, { x, y, force3D: true });
      lightXTo = gsapApi.quickTo(light, "x", { duration: 0.45, ease: "power3.out", force3D: true });
      lightYTo = gsapApi.quickTo(light, "y", { duration: 0.45, ease: "power3.out", force3D: true });
      lightPrimed = true;
      light.style.opacity = "1";
    };

    loadGsap()
      .then((gsap) => {
        if (cancelled || root.classList.contains("motion-off")) return;
        gsapApi = gsap;
        if (pendingLightPos) {
          primeLight(pendingLightPos.x, pendingLightPos.y);
          pendingLightPos = null;
        }
      })
      .catch(() => {
        /* Card spotlight still works without GSAP. */
      });

    const paint = () => {
      frame = 0;
      const e = lastEvent;
      if (!e || root.classList.contains("motion-off")) return;

      const target = e.target instanceof Element ? e.target : null;

      // 1. rAF-coalesced `.funky-card` spotlight (--x / --y in px) + micro-tilt
      const card = target ? target.closest<HTMLElement>(".funky-card") : null;
      if (hovered !== card) {
        resetCard(hovered);
        hovered = card;
        cardRect = null;
      }

      if (card) {
        if (!cardRect) cardRect = card.getBoundingClientRect();
        const r = cardRect;
        if (r.width > 0 && r.height > 0) {
          const x = e.clientX - r.left;
          const y = e.clientY - r.top;
          const px = x / r.width - 0.5;
          const py = y / r.height - 0.5;
          card.style.setProperty("--x", `${Math.round(x)}px`);
          card.style.setProperty("--y", `${Math.round(y)}px`);
          card.style.setProperty("--ry", `${(px * MAX_CARD_TILT * 2).toFixed(2)}deg`);
          card.style.setProperty("--rx", `${(-py * MAX_CARD_TILT * 2).toFixed(2)}deg`);
        }
      }

      // 2. Damped ambient `.cursor-light` via `gsap.quickTo()`
      const light = lightRef.current;
      if (light) {
        if (lightXTo && lightYTo && lightPrimed) {
          lightXTo(e.clientX);
          lightYTo(e.clientY);
          if (light.style.opacity !== "1") light.style.opacity = "1";
        } else if (gsapApi) {
          primeLight(e.clientX, e.clientY);
        } else {
          pendingLightPos = { x: e.clientX, y: e.clientY };
        }
      }

      // 3. Crisp damped `[data-magnetic]` CTA pull
      const magEl = target ? target.closest<HTMLElement>("[data-magnetic]") : null;
      if (magnet !== magEl) {
        releaseMagnet(false);
        if (magEl) {
          magnet = magEl;
          const rawRect = magEl.getBoundingClientRect();
          if (gsapApi) {
            gsapApi.killTweensOf(magEl);
            const curX = Number(gsapApi.getProperty(magEl, "x")) || 0;
            const curY = Number(gsapApi.getProperty(magEl, "y")) || 0;
            magnetCenter = {
              cx: rawRect.left - curX + rawRect.width / 2,
              cy: rawRect.top - curY + rawRect.height / 2,
            };
            magEl.style.transitionProperty = MAGNET_TRANSITION_PROPS;
            magXTo = gsapApi.quickTo(magEl, "x", { duration: 0.28, ease: "power3.out", force3D: true });
            magYTo = gsapApi.quickTo(magEl, "y", { duration: 0.28, ease: "power3.out", force3D: true });
          } else {
            magnetCenter = {
              cx: rawRect.left + rawRect.width / 2,
              cy: rawRect.top + rawRect.height / 2,
            };
          }
        }
      }

      if (magnet) {
        if (!magnetCenter) {
          const rawRect = magnet.getBoundingClientRect();
          const curX = gsapApi ? Number(gsapApi.getProperty(magnet, "x")) || 0 : 0;
          const curY = gsapApi ? Number(gsapApi.getProperty(magnet, "y")) || 0 : 0;
          magnetCenter = {
            cx: rawRect.left - curX + rawRect.width / 2,
            cy: rawRect.top - curY + rawRect.height / 2,
          };
        }
        const dx = Math.max(-5.5, Math.min(5.5, (e.clientX - magnetCenter.cx) * 0.14));
        const dy = Math.max(-4, Math.min(4, (e.clientY - magnetCenter.cy) * 0.18));
        if (magXTo && magYTo) {
          magXTo(dx);
          magYTo(dy);
        } else {
          magnet.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      lastEvent = e;
      if (!frame) {
        frame = requestAnimationFrame(paint);
      }
    };

    const onPointerLeave = () => {
      lastEvent = null;
      pendingLightPos = null;
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      resetCard(hovered);
      hovered = null;
      cardRect = null;
      releaseMagnet(false);
      if (lightRef.current) lightRef.current.style.opacity = "0";
    };

    // Invalidate cached bounding rects without performing any layout reads during scroll.
    const invalidateRects = () => {
      cardRect = null;
      magnetCenter = null;
    };

    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("blur", onPointerLeave, { passive: true });
    window.addEventListener("scroll", invalidateRects, { passive: true });
    window.addEventListener("resize", invalidateRects, { passive: true });

    return () => {
      cancelled = true;
      document.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
      window.removeEventListener("scroll", invalidateRects);
      window.removeEventListener("resize", invalidateRects);
      if (frame) cancelAnimationFrame(frame);
      resetCard(hovered);
      hovered = null;
      cardRect = null;
      releaseMagnet(true);
      const light = lightRef.current;
      if (light) {
        if (gsapApi) {
          gsapApi.killTweensOf(light);
          gsapApi.set(light, { clearProps: "transform" });
        }
        light.style.opacity = "0";
      }
    };
  }, [motionOn]);

  return <span ref={lightRef} className="cursor-light" aria-hidden />;
}
