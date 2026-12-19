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

    let lastHoverEl: HTMLElement | null = null;

    const onOver = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const target = e.target as Element | null;
      const hoverEl = target?.closest?.<HTMLElement>("[data-sound-hover]") ?? null;
      if (!hoverEl) {
        lastHoverEl = null;
        return;
      }
      if (hoverEl === lastHoverEl) return;
      const related = e.relatedTarget as Node | null;
      if (related && hoverEl.contains(related)) {
        lastHoverEl = hoverEl;
        return;
      }
      lastHoverEl = hoverEl;
      play("hover");
    };

    const onOut = (e: PointerEvent) => {
      if (!lastHoverEl) return;
      const related = e.relatedTarget as Node | null;
      if (!related || !lastHoverEl.contains(related)) {
        lastHoverEl = null;
      }
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("pointerout", onOut, { passive: true });
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOut);
    };
  }, []);
  return null;
}
