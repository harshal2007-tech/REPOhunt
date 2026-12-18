"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionOn } from "@/lib/motion";

function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 10_000) return `${Math.round(n / 1000)}k`;
  return n.toLocaleString("en-US");
}

/** Animates from 0 to `value` once the number scrolls into view. Renders the final value on the server. */
export function CountUp({ value, short = false }: { value: number; short?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(value);
  const motionOn = useMotionOn();

  useEffect(() => {
    const el = ref.current;
    if (!el || !value || !motionOn) {
      setN(value);
      return;
    }
    let raf = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / 1400);
        setN(Math.round(value * (1 - Math.pow(1 - p, 4))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      setN(0);
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, motionOn]);

  return (
    <span ref={ref} className="tabular-nums">
      {short ? compact(n) : n.toLocaleString("en-US")}
    </span>
  );
}
