"use client";

import { useEffect, useRef } from "react";
import { useMotionOn } from "@/lib/motion";

function formatValue(n: number, short: boolean): string {
  if (!short) return n.toLocaleString("en-US");
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 10_000) return `${Math.round(n / 1000)}k`;
  return n.toLocaleString("en-US");
}

const DURATION_MS = 1100;

/**
 * Animates from 0 to `value` once scrolled into view.
 *
 * Renders the final formatted value on the server (SEO/SSR-safe) and updates
 * `textContent` directly via ref during the rAF ramp — zero React re-render
 * storms, clean teardown on unmount, and immediate final-value sync under `.motion-off`.
 */
export function CountUp({ value, short = false }: { value: number; short?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionOn = useMotionOn();
  const formattedFinal = formatValue(value, short);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const finalText = formatValue(value, short);

    if (
      !motionOn ||
      !Number.isFinite(value) ||
      value <= 0 ||
      document.documentElement.classList.contains("motion-off") ||
      typeof IntersectionObserver === "undefined"
    ) {
      if (el.textContent !== finalText) el.textContent = finalText;
      return;
    }

    let raf = 0;
    let cancelled = false;
    let lastText = "";

    const write = (text: string) => {
      if (text !== lastText) {
        lastText = text;
        el.textContent = text;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (cancelled || !entries[0]?.isIntersecting) return;
        io.disconnect();

        const start = performance.now();
        write(formatValue(0, short));

        const tick = (now: number) => {
          if (cancelled) return;
          if (document.documentElement.classList.contains("motion-off")) {
            write(finalText);
            return;
          }
          const progress = Math.min(1, (now - start) / DURATION_MS);
          const eased = 1 - Math.pow(1 - progress, 4);
          const current = progress >= 1 ? value : Math.round(value * eased);
          write(formatValue(current, short));
          if (progress < 1) {
            raf = requestAnimationFrame(tick);
          }
        };

        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.1 },
    );

    io.observe(el);

    return () => {
      cancelled = true;
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
      if (el.textContent !== finalText) el.textContent = finalText;
    };
  }, [value, short, motionOn]);

  return (
    <span ref={ref} className="tabular-nums">
      {formattedFinal}
    </span>
  );
}
