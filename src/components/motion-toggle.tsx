"use client";

import { Zap, ZapOff } from "lucide-react";
import { setMotion, useMotionOn } from "@/lib/motion";

/** Header toggle: pause/resume every CSS + JS animation on the site. */
export function MotionToggle() {
  const on = useMotionOn();
  return (
    <button
      type="button"
      onClick={() => setMotion(!on)}
      data-sound="toggle"
      aria-pressed={!on}
      aria-label={on ? "Pause animations" : "Resume animations"}
      title={on ? "Animations on — click to pause" : "Animations paused — click to play"}
      className="icon-btn press size-9"
    >
      {on ? <Zap className="size-4" aria-hidden /> : <ZapOff className="size-4" aria-hidden />}
    </button>
  );
}
