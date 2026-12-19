"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useMotionOn } from "@/lib/motion";

/**
 * Kinetic route loader with zero React re-renders.
 *
 * App Router does not emit a global "navigation started" event, so we observe
 * same-origin pathname link clicks in the capture phase and toggle `data-active`
 * directly on the DOM node via ref. Respects `.motion-off`, clears all timers
 * cleanly on unmount, and never gets stuck on query/hash-only updates.
 */
export function RouteBar() {
  const pathname = usePathname();
  const motionOn = useMotionOn();
  const barRef = useRef<HTMLDivElement>(null);
  const pendingRef = useRef(false);
  const safetyRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const clearTimers = () => {
      if (safetyRef.current) {
        clearTimeout(safetyRef.current);
        safetyRef.current = null;
      }
      if (finishRef.current) {
        clearTimeout(finishRef.current);
        finishRef.current = null;
      }
    };

    const deactivate = () => {
      pendingRef.current = false;
      clearTimers();
      if (barRef.current) barRef.current.dataset.active = "false";
    };

    if (!motionOn || document.documentElement.classList.contains("motion-off")) {
      deactivate();
      return;
    }

    const onClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey ||
        document.documentElement.classList.contains("motion-off")
      ) {
        return;
      }

      const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;

      const rawHref = a.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#")) return;

      let url: URL;
      try {
        url = new URL(a.href, window.location.href);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;
      // Only pathname changes trigger `usePathname()`; ignore same-route query/hash updates
      // so the bar can never stall waiting for a pathname transition.
      if (url.pathname === window.location.pathname) return;

      clearTimers();
      pendingRef.current = true;
      if (barRef.current) barRef.current.dataset.active = "true";

      safetyRef.current = setTimeout(() => {
        deactivate();
      }, 6000);
    };

    document.addEventListener("click", onClick, { capture: true, passive: true });
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      deactivate();
    };
  }, [motionOn]);

  useEffect(() => {
    if (!pendingRef.current) return;
    pendingRef.current = false;

    if (safetyRef.current) {
      clearTimeout(safetyRef.current);
      safetyRef.current = null;
    }
    if (finishRef.current) {
      clearTimeout(finishRef.current);
      finishRef.current = null;
    }

    if (!motionOn || document.documentElement.classList.contains("motion-off")) {
      if (barRef.current) barRef.current.dataset.active = "false";
      return;
    }

    // Let the bar finish its sweep before fading out.
    finishRef.current = setTimeout(() => {
      finishRef.current = null;
      if (barRef.current) barRef.current.dataset.active = "false";
    }, 340);
  }, [pathname, motionOn]);

  return (
    <div ref={barRef} className="route-bar" data-active="false" aria-hidden>
      <span />
    </div>
  );
}
