"use client";

import { useEffect, useRef, useState } from "react";

/**
 * ASCII preloader — a quick, character-based splash (Animata "kinetic loader"
 * style). It is purely decorative (`aria-hidden`, `pointer-events-none`), caps
 * itself at ~900ms, and stays completely out of the way under reduced motion.
 * Content underneath is never blocked.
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

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setGone(true);
      return;
    }
    const started = Date.now();
    const id = setInterval(() => {
      const t = Date.now() - started;
      setFrame(Math.min(FRAMES.length - 1, Math.floor(t / 160)));
      if (t >= 880) {
        clearInterval(id);
        setDone(true);
        setTimeout(() => setGone(true), 420);
      }
    }, 60);
    return () => clearInterval(id);
  }, []);

  if (gone) return null;

  const pct = Math.min(100, Math.round(((frame + 1) / FRAMES.length) * 100));

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-[0] z-[80] grid place-items-center transition-opacity duration-500"
      style={{ background: "var(--bg)", opacity: done ? 0 : 1 }}
    >
      <div className="text-center">
        <pre className="font-mono text-[13px] leading-relaxed tracking-[0.2em] text-brand sm:text-sm">
          {`  ____  _____ ____   ___  ___  _  _ TK\n |  _ \\| ____|  _ \\ / _ \\|_ _|| \\ || |\n | |_) |  _| | |_) | | | || |  |  \\| |\n |  _ <| |___|  __/| |_| || |  | |\\  |\n |_| \\_\\_____|_|    \\___/ |_|  |_| \\_|`}
        </pre>
        <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{FRAMES[frame]} {pct}%</p>
        <div className="mx-auto mt-3 h-[3px] w-44 overflow-hidden rounded-full bg-surface-3" aria-hidden>
          <div className="h-full rounded-full transition-[width] duration-150 ease-out" style={{ width: `${pct}%`, background: "linear-gradient(90deg, var(--brand), var(--brand-2))" }} />
        </div>
      </div>
    </div>
  );
}
