"use client";

import { useEffect, useRef } from "react";
import type { WebGLRenderer } from "three";
import { useMotionOn } from "@/lib/motion";

/**
 * Living hero backdrop: a domain-warped FBM shader (Three.js) that breathes
 * slowly and leans toward the cursor. Two theme-aware palettes keep it honest:
 * airy indigo/lavender clouds on the light paper, deep violet/rose glow on the
 * dark stage. Alpha stays low so type always wins.
 *
 * Performance: Three.js (~539 KB unminified) is imported dynamically *after*
 * first paint in the background, so it never blocks FCP/LCP or the initial JS
 * bundle. The CSS .paper-stage gradients are the fallback while it loads.
 *
 * Pauses off-screen, caps pixel ratio, disposes everything on unmount, and
 * stops when the user pauses motion from the header toggle.
 */

const VERT = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColRing;
uniform float uAlpha;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = rot * p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes.xy;
  float aspect = uRes.x / uRes.y;
  vec2 p = uv;
  p.x *= aspect;

  float t = uTime * 0.055;
  vec2 m = uMouse * 0.22;

  // domain warp (curl-like flow)
  vec2 q = vec2(
    fbm(p * 1.6 + vec2(0.0, t * 0.7) + m),
    fbm(p * 1.6 + vec2(5.2, 1.3) - t * 0.5 - m.yx)
  );
  vec2 r = vec2(
    fbm(p * 1.9 + 2.4 * q + vec2(1.7, 9.2) + 0.35 * t),
    fbm(p * 1.9 + 2.4 * q + vec2(8.3, 2.8) - 0.28 * t)
  );
  float f = fbm(p * 1.9 + 2.6 * r);

  vec3 col = mix(uColA, uColB, smoothstep(0.25, 0.85, f));

  // hollow ring accent, very subtle
  float ring = smoothstep(0.012, 0.0, abs(length(uv - vec2(0.72, 0.42)) - 0.21));
  col = mix(col, uColRing, ring * 0.35 * f);

  float body = smoothstep(0.42, 0.95, f);
  float topFade = smoothstep(0.0, 0.35, uv.y) * smoothstep(1.0, 0.55, uv.y);
  float a = body * uAlpha * (0.35 + 0.65 * topFade);

  gl_FragColor = vec4(col, a);
}
`;

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

export function HeroShader() {
  const ref = useRef<HTMLCanvasElement>(null);
  const motionOn = useMotionOn();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !motionOn) return;
    // Purely decorative: skip the heavy WebGL chunk on phones and data-saver
    // connections; the CSS .paper-stage gradients are the intended fallback.
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (nav.connection?.saveData || window.matchMedia("(max-width: 767px)").matches) return;

    let cancelled = false;
    let dispose: (() => void) | undefined;

    const init = async () => {
      if (cancelled) return;
      let THREE: typeof import("three");
      try {
        THREE = await import("three");
      } catch {
        return;
      }
      if (cancelled) return;

      let renderer: WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power" });
      } catch {
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const LIGHT = {
        a: new THREE.Color("#5a6bff"),
        b: new THREE.Color("#a98bff"),
        ring: new THREE.Color("#7c4dff"),
        alpha: 0.2,
      };
      const DARK = {
        a: new THREE.Color("#5b4bff"),
        b: new THREE.Color("#ff4f7d"),
        ring: new THREE.Color("#ff5f80"),
        alpha: 0.5,
      };
      const uniforms = {
        uRes: { value: new THREE.Vector2(1, 1) },
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uColA: { value: new THREE.Color() },
        uColB: { value: new THREE.Color() },
        uColRing: { value: new THREE.Color() },
        uAlpha: { value: 0 },
      };
      const applyTheme = () => {
        const p = document.documentElement.classList.contains("dark") ? DARK : LIGHT;
        uniforms.uColA.value.copy(p.a);
        uniforms.uColB.value.copy(p.b);
        uniforms.uColRing.value.copy(p.ring);
        uniforms.uAlpha.value = p.alpha;
      };
      applyTheme();
      const material = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms,
        transparent: true,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
      scene.add(mesh);

      const resize = () => {
        const w = canvas.clientWidth || 1;
        const h = canvas.clientHeight || 1;
        renderer.setSize(w, h, false);
        uniforms.uRes.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);

      const target = new THREE.Vector2(0.5, 0.5);
      const onMove = (e: PointerEvent) => {
        target.set(e.clientX / Math.max(1, window.innerWidth), 1 - e.clientY / Math.max(1, window.innerHeight));
      };
      window.addEventListener("pointermove", onMove, { passive: true });

      const themeObs = new MutationObserver(applyTheme);
      themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

      let visible = true;
      const io = new IntersectionObserver(
        (entries) => {
          visible = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.02 },
      );
      io.observe(canvas);

      const timer = new THREE.Timer();
      let raf = 0;
      const loop = () => {
        raf = requestAnimationFrame(loop);
        if (!visible) return;
        timer.update();
        uniforms.uTime.value = timer.getElapsed();
        uniforms.uMouse.value.lerp(target, 0.045);
        renderer.render(scene, camera);
      };
      loop();

      dispose = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("pointermove", onMove);
        ro.disconnect();
        io.disconnect();
        themeObs.disconnect();
        mesh.geometry.dispose();
        material.dispose();
        renderer.dispose();
      };
    };

    // Boot in the next idle slot after hydration: first paint, LCP and the
    // initial JS bundle never wait on Three.js or WebGL setup.
    const w = window as IdleWindow;
    let cancelIdle: () => void;
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(() => void init(), { timeout: 1500 });
      cancelIdle = () => w.cancelIdleCallback?.(id);
    } else {
      const id = window.setTimeout(() => void init(), 200);
      cancelIdle = () => window.clearTimeout(id);
    }

    return () => {
      cancelled = true;
      cancelIdle();
      dispose?.();
    };
  }, [motionOn]);

  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}
