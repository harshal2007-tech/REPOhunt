"use client";

import { useEffect, useRef } from "react";

/**
 * One delegated pointer + scroll listener drives all pointer-driven polish:
 *
 *  - `--x` / `--y`   → the colour wash inside a card follows the cursor
 *  - `--rx` / `--ry` → a small 3D tilt (≤2.6°) toward the cursor on cards and
 *                      the hero plaque
 *  - `--sy`          → scroll position, used by `.parallax-*` layers
 *  - a soft monochrome light that follows the cursor (Animata-style)
 *
 * rAF-batched, pointer-fine only, and follows the site motion toggle
 * (paused when `<html>` carries `.motion-off`).
 */
import { useMotionOn } from "@/lib/motion";

const MAX_CARD_TILT = 2.6;
const MAX_PLAQUE_TILT = 1.6;

export function SpotlightTracker() {
  const lightRef = useRef<HTMLSpanElement>(null);
  const trailRef = useRef<HTMLSpanElement>(null);
  const motionOn = useMotionOn();

  useEffect(() => {
    if (!motionOn) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const root = document.documentElement;
    const mountedAt = performance.now();
    let frame = 0;
    let hovered: HTMLElement | null = null;
    let magnet: HTMLElement | null = null;
    let lastEvent: PointerEvent | null = null;
    let lettersLive = false;
    let trailCount = 0;
    let lastTrail = 0;

    const reset = (el: HTMLElement | null) => {
      if (!el) return;
      el.style.removeProperty("--rx");
      el.style.removeProperty("--ry");
    };
    const resetMagnet = () => {
      if (!magnet) return;
      magnet.style.transform = "";
      magnet = null;
    };

    const paint = () => {
      const e = lastEvent;
      if (!e) return;
      // Do not write inline styles until the app is interactive: React is still
      // hydrating the streamed page, and a `--x/--y` style it never rendered is
      // exactly what trips the hydration mismatch warning. `reveal-ready` lands
      // right after mount, which can still be *during* hydration, so also wait
      // for the document to be fully loaded — hydration always finished by then.
      if (!root.classList.contains("reveal-ready")) return;
      if (document.readyState !== "complete") return;

      const card = e.target instanceof Element ? e.target.closest<HTMLElement>(".funky-card") : null;
      const surface = card ?? (e.target instanceof Element ? e.target.closest<HTMLElement>(".plaque, .spotlight, .slogan-box") : null);

      if (hovered && hovered !== surface) reset(hovered);
      hovered = surface;

      if (surface) {
        const r = surface.getBoundingClientRect();
        if (r.width && r.height) {
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          const max = surface.classList.contains("plaque") || surface.classList.contains("slogan-box") ? MAX_PLAQUE_TILT : MAX_CARD_TILT;
          surface.style.setProperty("--x", `${e.clientX - r.left}px`);
          surface.style.setProperty("--y", `${e.clientY - r.top}px`);
          surface.style.setProperty("--ry", `${(px * max * 2).toFixed(2)}deg`);
          surface.style.setProperty("--rx", `${(-py * max * 2).toFixed(2)}deg`);
        }
      }

      const light = lightRef.current;
      if (light) {
        // Fluid cursor: stretches with pointer velocity, blooms over
        // interactive elements, relaxes when still.
        const speed = Math.hypot(e.movementX || 0, e.movementY || 0);
        const interactive = e.target instanceof Element && !!e.target.closest('a, button, input, select, [data-magnetic], [role="tab"]');
        const s = (interactive ? 1.65 : 1) + Math.min(0.55, speed / 3500);
        light.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) scale(${s.toFixed(3)})`;
        light.style.opacity = "1";
      }

      // Letter pressure: headline letters lift and swell near the cursor.
      const box = document.querySelector<HTMLElement>(".slogan-box");
      if (box) {
        if (!lettersLive && performance.now() - mountedAt > 1800) {
          box.classList.add("letters-live");
          lettersLive = true;
        }
        if (lettersLive) {
          const br = box.getBoundingClientRect();
          const near = e.clientX > br.left - 280 && e.clientX < br.right + 280 && e.clientY > br.top - 200 && e.clientY < br.bottom + 200;
          const letters = box.querySelectorAll<HTMLElement>(".rl");
          if (near) {
            letters.forEach((el) => {
              const r = el.getBoundingClientRect();
              const dx = e.clientX - (r.left + r.width / 2);
              const dy = e.clientY - (r.top + r.height / 2);
              const d = Math.hypot(dx, dy);
              const p = Math.max(0, 1 - d / 260);
              el.style.transform = p > 0.01 ? `translateY(${(-p * 12).toFixed(1)}px) scale(${1 + p * 0.14})` : "";
            });
          } else if (letters.length) {
            letters.forEach((el) => {
              el.style.transform = "";
            });
          }
        }
      }

      // Magnetic pull toward the cursor (Vengeance-style), capped and springy
      // because the buttons' own CSS transitions smooth the inline transform.
      const magEl = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-magnetic]") : null;
      if (magnet && magnet !== magEl) resetMagnet();
      if (magEl) {
        magnet = magEl;
        const r = magEl.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.28;
        const cx = Math.max(-7, Math.min(7, dx));
        const cy = Math.max(-5, Math.min(5, dy));
        magEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      }
    };

    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(paint);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      lastEvent = e;
      schedule();

      // Image-trail style fading orbs (throttled, capped).
      const layer = trailRef.current;
      const now = performance.now();
      if (layer && now - lastTrail > 46 && layer.childNodes.length < 26) {
        lastTrail = now;
        const dot = document.createElement("span");
        dot.className = "trail-dot";
        dot.style.left = `${e.clientX}px`;
        dot.style.top = `${e.clientY}px`;
        dot.style.background = trailCount++ % 2 ? "var(--ember, #ea6a1c)" : "var(--brand)";
        layer.appendChild(dot);
        window.setTimeout(() => dot.remove(), 780);
      }
    };

    const onPointerLeave = () => {
      reset(hovered);
      hovered = null;
      resetMagnet();
      document.querySelectorAll<HTMLElement>(".slogan-box .rl").forEach((el) => {
        el.style.transform = "";
      });
      if (lightRef.current) lightRef.current.style.opacity = "0";
    };

    let scrollFrame = 0;
    const onScroll = () => {
      cancelAnimationFrame(scrollFrame);
      scrollFrame = requestAnimationFrame(() => {
        root.style.setProperty("--sy", `${window.scrollY}px`);
      });
    };

    onScroll();
    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerout", onPointerLeave, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerout", onPointerLeave);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(scrollFrame);
      reset(hovered);
      resetMagnet();
    };
  }, [motionOn]);

  return (
    <>
      <span ref={lightRef} className="cursor-light" aria-hidden />
      <span ref={trailRef} className="trail-layer" aria-hidden />
    </>
  );
}
