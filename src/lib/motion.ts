"use client";

import { useSyncExternalStore } from "react";

/**
 * Site-wide motion preference.
 *
 * Motion is ON by default for every visitor — the hosted site must always
 * show its signature animations (patrolling mascot, slogan box, coin, bubble)
 * even when the OS reports `prefers-reduced-motion`. Anyone who wants a calm
 * page can pause motion from the header toggle; the choice is remembered in
 * `localStorage["repohunt:motion"]` and mirrored as `.motion-off` on <html>.
 */
const KEY = "repohunt:motion";

export function isMotionOn(): boolean {
  if (typeof document === "undefined") return true;
  return !document.documentElement.classList.contains("motion-off");
}

export function setMotion(on: boolean): void {
  const root = document.documentElement;
  root.classList.toggle("motion-off", !on);
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* private mode etc. */
  }
  window.dispatchEvent(new Event("repohunt:motion"));
}

function subscribe(cb: () => void) {
  window.addEventListener("repohunt:motion", cb);
  window.addEventListener("storage", cb);
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => {
    window.removeEventListener("repohunt:motion", cb);
    window.removeEventListener("storage", cb);
    obs.disconnect();
  };
}

/** Reactive motion flag for client components. Server snapshot is always ON. */
export function useMotionOn(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => !document.documentElement.classList.contains("motion-off"),
    () => true,
  );
}
