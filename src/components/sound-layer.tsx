"use client";

import { useEffect } from "react";
import { play, type SoundName } from "@/lib/sound";

/**
 * One delegated listener gives every interactive element a sound:
 *
 *  - `[data-sound="name"]`   explicit sound; `data-sound="none"` opts out
 *  - `[data-sound-hover]`    a quiet tick when the pointer enters (opt-in only)
 *  - otherwise any clickable (link, button, tab, summary) plays the soft click
 *
 * Captured on the click phase so it still fires for elements whose handlers
 * call preventDefault (e.g. select filters), and it never double-plays when a
 * component also calls `play()` for a specific moment.
 */
export function SoundLayer() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented && (e.target as Element | null)?.closest?.("[data-sound]")) return;
      if (e.button !== 0 && e.button !== 1) return;
      const target = e.target as Element | null;
      const sndEl = target?.closest?.<HTMLElement>("[data-sound]");
      if (sndEl) {
        const name = sndEl.dataset.sound as SoundName | "none";
        if (name && name !== "none") play(name);
        return;
      }
      const clickable = target?.closest?.("a[href], button, [role='button'], [role='tab'], summary, [data-magnetic]");
      if (clickable) play("click");
    };

    const onEnter = (e: MouseEvent) => {
      const target = e.target as Element | null;
      const hoverEl = target?.closest?.<HTMLElement>("[data-sound-hover]");
      if (hoverEl) play("hover");
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerenter", onEnter, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerenter", onEnter, true);
    };
  }, []);
  return null;
}
