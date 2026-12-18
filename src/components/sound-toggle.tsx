"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useSyncExternalStore } from "react";
import { play, setMuted } from "@/lib/sound";

const KEY = "repohunt:muted";

function subscribe(cb: () => void) {
  // Keep the icon in sync in this tab (custom event from setMuted) and others.
  const on = () => cb();
  window.addEventListener("repohunt:sound", on);
  window.addEventListener("storage", on);
  return () => {
    window.removeEventListener("repohunt:sound", on);
    window.removeEventListener("storage", on);
  };
}

export function SoundToggle() {
  const muted = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(KEY) === "1";
      } catch {
        return false;
      }
    },
    () => false, // server snapshot: never audio-muted until the client hydrates
  );
  const toggle = () => {
    const next = !muted;
    setMuted(next);
    if (!next) play("toggle"); // only audible when unmuting
  };
  return (
    <button
      type="button"
      onClick={toggle}
      data-sound="none"
      aria-pressed={muted}
      aria-label={muted ? "Enable sound effects" : "Mute sound effects"}
      title={muted ? "Enable sound effects" : "Mute sound effects"}
      className="icon-btn press size-9"
    >
      {muted ? <VolumeX className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
    </button>
  );
}
