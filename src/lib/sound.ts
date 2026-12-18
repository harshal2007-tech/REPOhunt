/**
 * RepoHunt sound kit.
 *
 * All sounds are synthesized with WebAudio — no audio files, so nothing to
 * download, no licensing questions, and it works offline. Volumes are kept low
 * and durations short (30–160 ms); everything is silent under
 * `prefers-reduced-motion: reduce` and behind a user mute toggle
 * (`localStorage["repohunt:muted"]`, switchable from the header).
 *
 * The AudioContext is created lazily on the first user gesture (browsers only
 * allow audio after interaction), so there is never an autoplay problem.
 */

export type SoundName = "click" | "hover" | "toggle" | "pop" | "success" | "error" | "tab";

let ctx: AudioContext | null = null;
let muted = false;
try {
  muted = (typeof localStorage !== "undefined" && localStorage.getItem("repohunt:muted")) === "1";
} catch {
  /* private mode etc. */
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean): void {
  muted = next;
  try {
    localStorage.setItem("repohunt:muted", next ? "1" : "0");
  } catch {
    /* ignore */
  }
}

function ensureCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  // Reduced motion means reduced everything — no sound either.
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  if (!ctx) {
    const AC: typeof AudioContext | undefined =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** One short oscillator blip with a fast attack and exponential decay. */
function blip(freq: number, durSec: number, gain: number, type: OscillatorType = "sine", delay = 0): void {
  const c = ensureCtx();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + durSec);
  osc.connect(amp).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + durSec + 0.02);
}

export function play(name: SoundName): void {
  if (muted) return;
  switch (name) {
    case "click":
      blip(640, 0.055, 0.05, "sine");
      break;
    case "hover":
      blip(1000, 0.03, 0.02, "sine");
      break;
    case "tab":
      blip(520, 0.04, 0.045, "triangle");
      break;
    case "toggle":
      blip(520, 0.05, 0.045, "sine");
      window.setTimeout(() => blip(780, 0.06, 0.045, "sine"), 60);
      break;
    case "pop":
      blip(430, 0.08, 0.06, "sine");
      window.setTimeout(() => blip(900, 0.09, 0.05, "sine"), 60);
      break;
    case "success":
      blip(660, 0.06, 0.055, "sine");
      window.setTimeout(() => blip(880, 0.07, 0.05, "sine"), 70);
      window.setTimeout(() => blip(1100, 0.1, 0.04, "sine"), 140);
      break;
    case "error":
      blip(250, 0.09, 0.05, "sawtooth");
      window.setTimeout(() => blip(180, 0.12, 0.04, "sawtooth"), 90);
      break;
  }
}
