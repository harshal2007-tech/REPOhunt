"use client";

import { useEffect, useState } from "react";
import { useMotionOn } from "@/lib/motion";

/**
 * ASCII boot chip — a compact, character-based status badge (Animata "kinetic
 * loader" style). It is purely decorative (`aria-hidden`, `pointer-events-none`),
 * sits in a corner instead of covering the page, caps itself at ~900ms, and
 * gets out of the way immediately when motion is paused. The page underneath
 * is visible and interactive from the very first paint.
 */

const FRAMES = [
  "R E P O H U N T . . .",
  "R E P O H U N T . . o",
  "R E P O H U N T . o O",
  "R E P O H U N T o O .",
  "R E P O H U N T O . .",
];

export function AsciiPreloader() {
  const [frame, setFrame] = useState(0);
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);
  const motionOn = useMotionOn();

  useEffect(() => {
    if (!motionOn) {
      setDone(true);
      setGone(true);
      return;
    }
    if (gone) return;

    const timers: ReturnType<typeof setTimeout>[] = [];
    const stepMs = 220;

    for (let i = 1; i < FRAMES.length; i++) {
      timers.push(setTimeout(() => setFrame(i), i * stepMs));
    }

    const finishAt = (FRAMES.length - 1) * stepMs;
    timers.push(setTimeout(() => setDone(true), finishAt));
    timers.push(setTimeout(() => setGone(true), finishAt + 420));

    return () => {
      for (const id of timers) clearTimeout(id);
    };
    // Run once on mount; the header motion toggle is handled by the branch above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [motionOn]);

  if (gone) return null;

  const pct = Math.min(100, Math.round(((frame + 1) / FRAMES.length) * 100));

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed bottom-20 right-3 z-[70] hidden select-none transition-opacity duration-500 sm:block md:bottom-4"
      style={{ opacity: done ? 0 : 1 }}
    >
      <div className="flex items-center gap-2 rounded-full border border-line bg-surface/85 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted shadow-[0_10px_30px_-18px_rgba(0,0,0,0.5)] backdrop-blur-xl">
        <span className="live-dot" aria-hidden />
        <span className="text-brand">{FRAMES[frame]}</span>
        <span className="tabular-nums">{pct}%</span>
      </div>
    </div>
  );
}
