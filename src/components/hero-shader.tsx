"use client";

import { useEffect, useRef } from "react";
import type { Color, ShaderMaterial, WebGLRenderer } from "three";

/**
 * Interactive Three.js WebGL Hero Stage (strict CSP: zero remote assets, zero eval).
 *
 * Layer A — Custom GLSL Liquid Light Field:
 *   Full-bleed clip-space quad running a 3-octave domain-warped silk / brushed-metal
 *   fragment shader (`highp` on desktop with `mediump` fallback on mobile/constrained GPUs).
 *   Smoothly interpolates palette uniforms (`uC1`, `uC2`, `uC3`, `uBgMix`) on live theme
 *   changes via `MutationObserver` on `<html>`, reacts fluidly to damped pointer coordinates,
 *   and reads `window.__lenisVelocity` for silky scroll-linked depth drift.
 *
 * Layer B — 3D Depth-Parallax Orbital Constellation:
 *   Single-draw-call `THREE.Points` (120 crisp GPU points on desktop, 40 on mobile via
 *   `setDrawRange`) using a soft circular analytic shader (zero textures) and a smoothly
 *   damped mouse-parallax `PerspectiveCamera` rig.
 *
 * Performance & safety discipline:
 *   - `antialias: false`, `alpha: true`, `powerPreference: "high-performance"`
 *   - Pixel ratio capped at `1.25` desktop / `1` mobile
 *   - Runs on desktop + mid/high mobile (`hardwareConcurrency > 2`), skips on `<= 2` / save-data
 *   - Renders 1 static frame under `.motion-off` and resumes cleanly when re-enabled
 *   - Cancels RAF completely when off-screen (`IntersectionObserver`) or `document.hidden`
 *   - Handles `webglcontextlost` / `webglcontextrestored` and disposes all GPU objects on unmount
 */

type HeroWindow = Window & {
  __lenisVelocity?: number;
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

type HeroNavigator = Navigator & {
  connection?: { saveData?: boolean };
  hardwareConcurrency?: number;
};

interface ThemePalette {
  c1: Color;
  c2: Color;
  c3: Color;
  bgMix: number;
  ptPrimary: Color;
  ptSecondary: Color;
  ptCore: Color;
  ptOpacity: number;
}

const DESKTOP_POINTS = 120;
const MOBILE_POINTS = 40;
const CAMERA_FOV = 45;
const CAMERA_Z = 5.2;
const HALF_HEIGHT_AT_ORIGIN = CAMERA_Z * Math.tan((CAMERA_FOV * Math.PI) / 360);
const STATIC_FROZEN_TIME = 4.2;

const BG_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.9999, 1.0);
}
`;

const BG_FRAGMENT_BODY = /* glsl */ `
uniform float uTime;
uniform float uAspect;
uniform vec2 uMouse;
uniform float uScrollVel;
uniform float uScrollOffset;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform float uBgMix;

varying vec2 vUv;

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm3(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    v += a * valueNoise(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    a *= 0.48;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  vec2 p = (uv - 0.5) * vec2(uAspect, 1.0);

  // Subtle silky depth drift driven by Lenis scroll velocity
  p.y -= uScrollOffset * 0.18;
  p.x += clamp(uScrollVel, -40.0, 40.0) * 0.0018 * (uv.y - 0.5);

  // Gentle architectural diagonal sweep + anisotropic brushed-metal stretch
  mat2 flowTilt = mat2(0.961, -0.276, 0.276, 0.961);
  vec2 fp = (flowTilt * p) * vec2(0.88, 1.46);

  float t = uTime * 0.22;
  vec2 mouseNdc = (uMouse - 0.5) * vec2(uAspect, 1.0);
  vec2 mouseWarp = (uMouse - 0.5) * 0.26;

  // Smooth bounded organic currents keep noise coordinates compact for mediump stability
  vec2 driftA = vec2(
    sin(t * 0.43) * 1.55 + cos(t * 0.23) * 0.82,
    cos(t * 0.37) * 1.32 - sin(t * 0.19) * 0.72
  );
  vec2 driftB = vec2(
    cos(t * 0.31) * 1.42 - sin(t * 0.17) * 0.78,
    sin(t * 0.41) * 1.48 + cos(t * 0.21) * 0.68
  );
  vec2 driftC = vec2(sin(t * 0.27) * 1.05, cos(t * 0.33) * 1.05);

  // 3-octave domain-warped liquid light field
  vec2 q = vec2(
    fbm3(fp * 1.32 + driftA + mouseWarp),
    fbm3(fp * 1.32 + vec2(5.2, 1.3) + driftB - mouseWarp.yx * 0.78)
  );
  float f = fbm3(fp * 1.52 + 1.85 * q + vec2(1.7, 9.2) + driftC);

  // Silk caustic folds & anisotropic titanium specular crests
  float body = smoothstep(0.22, 0.88, f);
  float fold = pow(clamp(1.0 - abs(f * 2.0 - 1.06), 0.0, 1.0), 3.1);
  vec2 slope = normalize(q - 0.42 + vec2(0.001, 0.002));
  vec2 lightDir = normalize(vec2(0.62, 0.78) + mouseWarp * 0.75);
  float aniso = smoothstep(-0.15, 0.92, dot(slope, lightDir));
  float crest = pow(clamp(fold * (0.52 + 0.62 * aniso), 0.0, 1.0), 1.55);

  // Fine machined brushed sheen along specular crests (dark obsidian titanium)
  float grain = 0.5 + 0.5 * sin(fp.y * 19.0 + q.x * 5.2);
  float brushedSheen = grain * crest * 0.12 * uBgMix;

  // Fluid cursor specular reflection
  float mDist = length(p - mouseNdc);
  float mouseGlow = exp(-mDist * mDist * 2.4);

  // Architectural stage halo + subtle caustic arcs anchored behind the hero coin
  float wideMask = smoothstep(0.95, 1.25, uAspect);
  vec2 focusUv = mix(vec2(0.50, 0.75), vec2(0.73, 0.51), wideMask);
  float dFocus = length((uv - focusUv) * vec2(uAspect, 1.0));
  float stageHalo = exp(-dFocus * dFocus * 3.8);
  float arcInner = smoothstep(0.015, 0.0, abs(dFocus - (0.27 + (f - 0.5) * 0.032)));
  float arcOuter = smoothstep(0.009, 0.0, abs(dFocus - (0.40 + (q.x - 0.5) * 0.038)));
  float orbitalCaustic = (arcInner * 0.55 + arcOuter * 0.28) * (0.45 + 0.55 * f);

  // Dark mode: Obsidian Black & Brushed Silver (zero pink/purple)
  vec3 darkCol = mix(uC1, uC2, clamp(body * 0.48 + stageHalo * 0.28 + mouseGlow * 0.14, 0.0, 1.0));
  darkCol = mix(darkCol, uC3, clamp(crest * 0.46 + brushedSheen + orbitalCaustic * 0.42 + mouseGlow * (0.10 + 0.18 * crest), 0.0, 0.88));
  float darkAlpha = clamp(
    0.10 + body * 0.15 + crest * 0.20 + stageHalo * 0.16 + orbitalCaustic * 0.16 + mouseGlow * 0.10,
    0.0,
    0.58
  );

  // Light mode: Soft pearl-lavender & subtle indigo silk glow
  vec3 lightCol = mix(uC1, uC2, clamp(body * 0.66 + orbitalCaustic * 0.34 + stageHalo * 0.18, 0.0, 1.0));
  lightCol = mix(lightCol, uC3, clamp(crest * 0.68 + mouseGlow * 0.30, 0.0, 0.92));
  float lightAlpha = clamp(
    0.34 + body * 0.26 + crest * 0.18 + stageHalo * 0.14 + orbitalCaustic * 0.16 + mouseGlow * 0.10,
    0.0,
    0.82
  );

  vec3 col = mix(lightCol, darkCol, uBgMix);
  float rawAlpha = mix(lightAlpha, darkAlpha, uBgMix);

  // Seamless bottom melt-out & disciplined legibility over hero copy (both desktop left & mobile lower half)
  float bottomFade = smoothstep(0.0, 0.28, uv.y);
  float topBreath = 0.78 + 0.22 * smoothstep(1.0, 0.72, uv.y);
  float mobileCopyBalance = 0.56 + 0.44 * smoothstep(0.32, 0.74, uv.y);
  float desktopCopyBalance = 0.62 + 0.38 * smoothstep(0.14, 0.66, uv.x);
  float copyBalance = mix(mobileCopyBalance, desktopCopyBalance, wideMask);
  float alpha = clamp(rawAlpha * bottomFade * topBreath * copyBalance, 0.0, 0.85);

  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
  gl_FragColor.rgb += ((hash21(mod(gl_FragCoord.xy, 256.0)) - 0.5) / 255.0) * alpha;
}
`;

const POINTS_VERTEX_SHADER = /* glsl */ `
attribute vec3 aSeed;
attribute float aSize;
attribute float aTone;
attribute float aOrbit;

uniform float uTime;
uniform float uScrollVel;
uniform float uScrollOffset;
uniform vec2 uMouse;
uniform float uPixelRatio;
uniform float uViewportScale;
uniform vec2 uFieldHalf;
uniform vec2 uOrbitCenter;
uniform float uOrbitScale;

varying float vAlpha;
varying float vTone;

void main() {
  vec3 pos = position;
  float phase = aSeed.x;
  float speed = aSeed.y;
  float drift = aSeed.z;
  float t = uTime * speed;

  if (aOrbit > 0.5) {
    float ang = uTime * 0.042 * (0.65 + speed * 0.55) + uScrollOffset * 0.06;
    float c = cos(ang);
    float s = sin(ang);
    vec2 scaled = pos.xy * uOrbitScale;
    pos.xy = vec2(scaled.x * c - scaled.y * s, scaled.x * s + scaled.y * c) + uOrbitCenter;
  } else {
    pos.xy *= uFieldHalf;
  }

  float depthFactor = clamp((pos.z + 3.6) / 5.0, 0.25, 1.25);

  // Gentle 3D orbital float
  pos.x += sin(t + phase) * drift;
  pos.y += cos(t * 0.84 + phase * 1.27) * drift * 0.78;
  pos.z += sin(t * 0.62 + phase * 0.73) * drift * 0.45;

  // Silky scroll-velocity parallax drift
  pos.y += clamp(uScrollVel, -40.0, 40.0) * 0.009 * depthFactor + uScrollOffset * 0.16 * depthFactor;

  // Subtle pointer depth response
  vec2 mouseWorld = (uMouse - 0.5) * (uFieldHalf * 1.8);
  vec2 toMouse = pos.xy - mouseWorld;
  float mDist = length(toMouse);
  pos.xy += normalize(toMouse + vec2(0.0001, 0.0002)) * exp(-mDist * mDist * 0.52) * 0.14 * depthFactor;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float dist = max(1.2, -mvPosition.z);
  float twinkle = 0.76 + 0.24 * sin(uTime * (0.85 + speed * 1.3) + phase * 2.3);
  gl_PointSize = clamp(
    aSize * (5.2 / dist) * uPixelRatio * uViewportScale * (0.90 + 0.14 * twinkle),
    1.5,
    16.0
  );

  float ndcY = gl_Position.y / max(0.0001, gl_Position.w);
  float bottomMask = smoothstep(-0.98, -0.52, ndcY);
  float depthAlpha = smoothstep(8.8, 3.4, dist);
  vAlpha = depthAlpha * twinkle * bottomMask;
  vTone = aTone;
}
`;

const POINTS_FRAGMENT_BODY = /* glsl */ `
uniform vec3 uPtPrimary;
uniform vec3 uPtSecondary;
uniform vec3 uPtCore;
uniform float uPtOpacity;

varying float vAlpha;
varying float vTone;

void main() {
  vec2 pc = gl_PointCoord - 0.5;
  float r = length(pc);
  if (r > 0.5) discard;

  float core = smoothstep(0.24, 0.02, r);
  float halo = exp(-r * r * 14.5) * 0.64;
  float edge = smoothstep(0.5, 0.24, r);
  float alpha = clamp((core * 0.92 + halo) * edge * vAlpha * uPtOpacity, 0.0, 1.0);

  vec3 tint = mix(uPtPrimary, uPtSecondary, vTone);
  vec3 col = mix(tint, uPtCore, core * 0.65);

  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`;

function buildFragmentPrecisionHeader(isSmallViewport: boolean): string {
  if (isSmallViewport) {
    return "precision mediump float;\n";
  }
  return "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n";
}

/** Deterministic Mulberry32 PRNG so constellation layout is repeatable & art-directed. */
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildConstellationBuffers(totalCount: number) {
  const rand = createSeededRandom(0x5245504f);
  const positions = new Float32Array(totalCount * 3);
  const seeds = new Float32Array(totalCount * 3);
  const sizes = new Float32Array(totalCount);
  const tones = new Float32Array(totalCount);
  const orbits = new Float32Array(totalCount);

  for (let i = 0; i < totalCount; i++) {
    const i3 = i * 3;
    // Interleave orbital & atmospheric points evenly so the first 40 (mobile) stay balanced
    const isOrbital = i % 11 < 6;
    orbits[i] = isOrbital ? 1 : 0;

    if (isOrbital) {
      const outer = i % 2 === 1;
      const angle = rand() * Math.PI * 2;
      const rx = outer ? 1.72 + rand() * 0.72 : 0.92 + rand() * 0.56;
      const ry = outer ? 1.05 + rand() * 0.48 : 0.62 + rand() * 0.36;
      const tilt = outer ? 0.19 : -0.28;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const lx = Math.cos(angle) * rx;
      const ly = Math.sin(angle) * ry;

      positions[i3] = lx * cosT - ly * sinT;
      positions[i3 + 1] = lx * sinT + ly * cosT;
      positions[i3 + 2] = (outer ? -1.45 : -0.45) + (rand() - 0.5) * 1.9;
    } else {
      // Normalized [-1, 1] XY scaled by uFieldHalf in the vertex shader
      positions[i3] = (rand() * 2 - 1) * 1.04;
      positions[i3 + 1] = (rand() * 2 - 1) * 0.96;
      positions[i3 + 2] = -3.2 + rand() * 4.4;
    }

    seeds[i3] = rand() * Math.PI * 2;
    seeds[i3 + 1] = 0.28 + rand() * 0.62;
    seeds[i3 + 2] = 0.05 + rand() * 0.16;

    const isAccentStar = rand() > 0.78;
    sizes[i] = isAccentStar ? 3.2 + rand() * 1.7 : 1.7 + rand() * 1.3;
    tones[i] = rand();
  }

  return { positions, seeds, sizes, tones, orbits };
}

export function HeroShader() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    // Graceful skip on ultra-low-end hardware (<= 2 logical cores) or Save-Data mode;
    // CSS `.paper-stage` provides the zero-cost backdrop on those devices.
    const nav = navigator as HeroNavigator;
    if (nav.connection?.saveData) return;
    if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 2) return;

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
        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: false,
          alpha: true,
          powerPreference: "high-performance",
        });
      } catch {
        return;
      }

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor(0x000000, 0);

      const isSmallViewportNow = () =>
        window.matchMedia("(max-width: 767px)").matches || (canvas.clientWidth || window.innerWidth) < 768;

      const initialSmall = isSmallViewportNow();
      const fragPrecision = buildFragmentPrecisionHeader(initialSmall);
      const shaderPrecision: ShaderMaterial["precision"] = initialSmall ? "mediump" : "highp";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 20);
      camera.position.set(0, 0, CAMERA_Z);

      // Theme palettes (Obsidian Black & Brushed Silver vs. Lavender Paper)
      const DARK: ThemePalette = {
        c1: new THREE.Color("#0b0e14"),
        c2: new THREE.Color("#455066"),
        c3: new THREE.Color("#d0d9e8"),
        bgMix: 1.0,
        ptPrimary: new THREE.Color("#dce4f2"),
        ptSecondary: new THREE.Color("#9aa6ba"),
        ptCore: new THREE.Color("#ffffff"),
        ptOpacity: 0.78,
      };

      const LIGHT: ThemePalette = {
        c1: new THREE.Color("#dfe2fc"),
        c2: new THREE.Color("#c8baff"),
        c3: new THREE.Color("#f7f7fd"),
        bgMix: 0.0,
        ptPrimary: new THREE.Color("#4a5cf0"),
        ptSecondary: new THREE.Color("#7c4dff"),
        ptCore: new THREE.Color("#6370f7"),
        ptOpacity: 0.54,
      };

      const root = document.documentElement;
      let isDark = root.classList.contains("dark");
      let motionEnabled = !root.classList.contains("motion-off");
      let targetTheme: ThemePalette = isDark ? DARK : LIGHT;
      let themeConverged = true;

      // Layer A — Full-bleed Obsidian-Silver / Lavender-Silk liquid light field
      const bgUniforms = {
        uTime: { value: STATIC_FROZEN_TIME },
        uAspect: { value: 1 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uScrollVel: { value: 0 },
        uScrollOffset: { value: 0 },
        uC1: { value: targetTheme.c1.clone() },
        uC2: { value: targetTheme.c2.clone() },
        uC3: { value: targetTheme.c3.clone() },
        uBgMix: { value: targetTheme.bgMix },
      };

      const bgGeometry = new THREE.PlaneGeometry(2, 2);
      const bgMaterial = new THREE.ShaderMaterial({
        vertexShader: BG_VERTEX_SHADER,
        fragmentShader: fragPrecision + BG_FRAGMENT_BODY,
        uniforms: bgUniforms,
        precision: shaderPrecision,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      const bgMesh = new THREE.Mesh(bgGeometry, bgMaterial);
      bgMesh.frustumCulled = false;
      bgMesh.renderOrder = 0;
      scene.add(bgMesh);

      // Layer B — Crisp depth-parallax 3D orbital constellation
      const buffers = buildConstellationBuffers(DESKTOP_POINTS);
      const pointsGeometry = new THREE.BufferGeometry();
      pointsGeometry.setAttribute("position", new THREE.BufferAttribute(buffers.positions, 3));
      pointsGeometry.setAttribute("aSeed", new THREE.BufferAttribute(buffers.seeds, 3));
      pointsGeometry.setAttribute("aSize", new THREE.BufferAttribute(buffers.sizes, 1));
      pointsGeometry.setAttribute("aTone", new THREE.BufferAttribute(buffers.tones, 1));
      pointsGeometry.setAttribute("aOrbit", new THREE.BufferAttribute(buffers.orbits, 1));
      pointsGeometry.setDrawRange(0, initialSmall ? MOBILE_POINTS : DESKTOP_POINTS);

      const pointsUniforms = {
        uTime: { value: STATIC_FROZEN_TIME },
        uScrollVel: { value: 0 },
        uScrollOffset: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uPixelRatio: { value: 1 },
        uViewportScale: { value: 1 },
        uFieldHalf: { value: new THREE.Vector2(HALF_HEIGHT_AT_ORIGIN, HALF_HEIGHT_AT_ORIGIN) },
        uOrbitCenter: { value: new THREE.Vector2(0, 0) },
        uOrbitScale: { value: 1 },
        uPtPrimary: { value: targetTheme.ptPrimary.clone() },
        uPtSecondary: { value: targetTheme.ptSecondary.clone() },
        uPtCore: { value: targetTheme.ptCore.clone() },
        uPtOpacity: { value: targetTheme.ptOpacity },
      };

      const pointsMaterial = new THREE.ShaderMaterial({
        vertexShader: POINTS_VERTEX_SHADER,
        fragmentShader: fragPrecision + POINTS_FRAGMENT_BODY,
        uniforms: pointsUniforms,
        precision: shaderPrecision,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      const points = new THREE.Points(pointsGeometry, pointsMaterial);
      points.frustumCulled = false;
      points.renderOrder = 1;
      scene.add(points);

      const snapThemeUniforms = (palette: ThemePalette) => {
        bgUniforms.uC1.value.copy(palette.c1);
        bgUniforms.uC2.value.copy(palette.c2);
        bgUniforms.uC3.value.copy(palette.c3);
        bgUniforms.uBgMix.value = palette.bgMix;
        pointsUniforms.uPtPrimary.value.copy(palette.ptPrimary);
        pointsUniforms.uPtSecondary.value.copy(palette.ptSecondary);
        pointsUniforms.uPtCore.value.copy(palette.ptCore);
        pointsUniforms.uPtOpacity.value = palette.ptOpacity;
        themeConverged = true;
      };

      const lerpThemeUniforms = (palette: ThemePalette, alpha: number) => {
        bgUniforms.uC1.value.lerp(palette.c1, alpha);
        bgUniforms.uC2.value.lerp(palette.c2, alpha);
        bgUniforms.uC3.value.lerp(palette.c3, alpha);
        bgUniforms.uBgMix.value += (palette.bgMix - bgUniforms.uBgMix.value) * alpha;
        pointsUniforms.uPtPrimary.value.lerp(palette.ptPrimary, alpha);
        pointsUniforms.uPtSecondary.value.lerp(palette.ptSecondary, alpha);
        pointsUniforms.uPtCore.value.lerp(palette.ptCore, alpha);
        pointsUniforms.uPtOpacity.value += (palette.ptOpacity - pointsUniforms.uPtOpacity.value) * alpha;

        if (Math.abs(palette.bgMix - bgUniforms.uBgMix.value) < 0.002) {
          snapThemeUniforms(palette);
        }
      };

      let visible = true;
      let contextLost = false;
      let raf = 0;
      let lastNow = 0;
      let elapsed = STATIC_FROZEN_TIME;
      let smoothScrollVel = 0;
      let smoothScrollOffset = 0;
      const mouseTarget = new THREE.Vector2(0.5, 0.5);
      const mouseCurrent = new THREE.Vector2(0.5, 0.5);
      const camPosTarget = new THREE.Vector2(0, 0);
      const camLookTarget = new THREE.Vector3(0, 0, 0);

      const renderSingleFrame = () => {
        if (cancelled || contextLost) return;
        renderer.render(scene, camera);
      };

      const resize = () => {
        if (cancelled || contextLost) return;
        const w = Math.max(1, canvas.clientWidth);
        const h = Math.max(1, canvas.clientHeight);
        const small = isSmallViewportNow();
        const dpr = small ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);

        renderer.setPixelRatio(dpr);
        renderer.setSize(w, h, false);

        const aspect = w / h;
        camera.aspect = aspect;
        camera.updateProjectionMatrix();

        bgUniforms.uAspect.value = aspect;

        const halfWidth = HALF_HEIGHT_AT_ORIGIN * aspect;
        const wideMix = Math.min(1, Math.max(0, (aspect - 0.95) / 0.3));

        pointsUniforms.uPixelRatio.value = dpr;
        pointsUniforms.uViewportScale.value = Math.min(1.25, Math.max(0.75, h / 800));
        pointsUniforms.uFieldHalf.value.set(halfWidth * 1.14, HALF_HEIGHT_AT_ORIGIN * 1.1);
        pointsUniforms.uOrbitCenter.value.set(
          halfWidth * 0.45 * wideMix,
          HALF_HEIGHT_AT_ORIGIN * (0.44 * (1 - wideMix) + 0.04 * wideMix),
        );
        pointsUniforms.uOrbitScale.value = 0.58 + 0.48 * wideMix;
        pointsGeometry.setDrawRange(0, small ? MOBILE_POINTS : DESKTOP_POINTS);

        if (!motionEnabled && visible && !document.hidden) {
          renderSingleFrame();
        }
      };

      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);

      const heroWin = window as HeroWindow;

      const stopLoop = () => {
        if (raf !== 0) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      };

      const tick = (now: number) => {
        if (cancelled || !visible || document.hidden || !motionEnabled || contextLost) {
          raf = 0;
          return;
        }
        raf = requestAnimationFrame(tick);

        const dt = lastNow > 0 ? Math.min(Math.max((now - lastNow) * 0.001, 0), 0.05) : 0;
        lastNow = now;

        elapsed += dt;

        // Smoothly damp pointer coordinates (frame-rate independent)
        const mouseAlpha = 1 - Math.exp(-dt * 4.5);
        mouseCurrent.lerp(mouseTarget, mouseAlpha);

        // Read optional Lenis scroll velocity for subtle silky depth drift
        const rawVel =
          typeof heroWin.__lenisVelocity === "number" && Number.isFinite(heroWin.__lenisVelocity)
            ? heroWin.__lenisVelocity
            : 0;
        const clampedVel = Math.max(-50, Math.min(50, rawVel));
        const velAlpha = 1 - Math.exp(-dt * 6.0);
        smoothScrollVel += (clampedVel - smoothScrollVel) * velAlpha;
        smoothScrollOffset = (smoothScrollOffset + smoothScrollVel * dt * 0.045) * Math.exp(-dt * 0.65);

        // Smoothly interpolate theme palette uniforms on live dark/light changes
        if (!themeConverged) {
          const themeAlpha = 1 - Math.exp(-dt * 6.5);
          lerpThemeUniforms(targetTheme, themeAlpha);
        }

        // Update shared shader uniforms
        bgUniforms.uTime.value = elapsed;
        bgUniforms.uMouse.value.copy(mouseCurrent);
        bgUniforms.uScrollVel.value = smoothScrollVel;
        bgUniforms.uScrollOffset.value = smoothScrollOffset;

        pointsUniforms.uTime.value = elapsed;
        pointsUniforms.uMouse.value.copy(mouseCurrent);
        pointsUniforms.uScrollVel.value = smoothScrollVel;
        pointsUniforms.uScrollOffset.value = smoothScrollOffset;

        // Subtle damped 3D mouse-parallax tilt on the camera rig (zero jitter)
        const camAlpha = 1 - Math.exp(-dt * 3.8);
        const mx = mouseCurrent.x - 0.5;
        const my = mouseCurrent.y - 0.5;
        const scrollTilt = Math.tanh(smoothScrollVel * 0.03) * 0.14;
        camPosTarget.set(mx * 0.42, my * 0.26 - scrollTilt);
        camera.position.x += (camPosTarget.x - camera.position.x) * camAlpha;
        camera.position.y += (camPosTarget.y - camera.position.y) * camAlpha;
        camLookTarget.set(mx * 0.08, my * 0.05, 0);
        camera.lookAt(camLookTarget);

        renderer.render(scene, camera);
      };

      const syncLoop = () => {
        const shouldRun = !cancelled && visible && !document.hidden && motionEnabled && !contextLost;
        if (shouldRun) {
          if (raf === 0) {
            lastNow = performance.now();
            raf = requestAnimationFrame(tick);
          }
        } else {
          stopLoop();
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        const vw = Math.max(1, window.innerWidth);
        const vh = Math.max(1, window.innerHeight);
        mouseTarget.set(
          Math.min(1, Math.max(0, e.clientX / vw)),
          Math.min(1, Math.max(0, 1 - e.clientY / vh)),
        );
      };

      const onPointerLeave = () => {
        mouseTarget.set(0.5, 0.5);
      };

      const onVisibilityChange = () => {
        syncLoop();
      };

      const onContextLost = (e: Event) => {
        e.preventDefault();
        contextLost = true;
        stopLoop();
      };

      const onContextRestored = () => {
        contextLost = false;
        bgMaterial.needsUpdate = true;
        pointsMaterial.needsUpdate = true;
        snapThemeUniforms(targetTheme);
        resize();
        if (motionEnabled) {
          syncLoop();
        } else if (visible && !document.hidden) {
          renderSingleFrame();
        }
      };

      const classObserver = new MutationObserver(() => {
        const nextDark = root.classList.contains("dark");
        const nextMotion = !root.classList.contains("motion-off");

        if (nextDark !== isDark) {
          isDark = nextDark;
          targetTheme = isDark ? DARK : LIGHT;
          if (!nextMotion) {
            snapThemeUniforms(targetTheme);
            if (visible && !document.hidden) renderSingleFrame();
          } else {
            themeConverged = false;
          }
        }

        if (nextMotion !== motionEnabled) {
          motionEnabled = nextMotion;
          if (!motionEnabled) {
            stopLoop();
            if (!themeConverged) snapThemeUniforms(targetTheme);
            if (visible && !document.hidden) renderSingleFrame();
          } else {
            syncLoop();
          }
        }
      });
      classObserver.observe(root, { attributes: true, attributeFilter: ["class"] });

      const io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          const nextVisible = entry ? entry.isIntersecting : true;
          if (nextVisible === visible) return;
          visible = nextVisible;
          if (visible && !motionEnabled && !document.hidden) {
            renderSingleFrame();
          }
          syncLoop();
        },
        { threshold: 0.01 },
      );
      io.observe(canvas);

      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.addEventListener("pointerleave", onPointerLeave, { passive: true });
      document.addEventListener("visibilitychange", onVisibilityChange);
      canvas.addEventListener("webglcontextlost", onContextLost, false);
      canvas.addEventListener("webglcontextrestored", onContextRestored, false);

      // Paint initial frame immediately; start 60fps RAF only when motion is enabled
      renderSingleFrame();
      syncLoop();

      dispose = () => {
        stopLoop();
        window.removeEventListener("pointermove", onPointerMove);
        document.removeEventListener("pointerleave", onPointerLeave);
        document.removeEventListener("visibilitychange", onVisibilityChange);
        canvas.removeEventListener("webglcontextlost", onContextLost);
        canvas.removeEventListener("webglcontextrestored", onContextRestored);
        ro.disconnect();
        io.disconnect();
        classObserver.disconnect();
        bgGeometry.dispose();
        bgMaterial.dispose();
        pointsGeometry.dispose();
        pointsMaterial.dispose();
        scene.clear();
        renderer.dispose();
      };
    };

    const w = window as HeroWindow;
    let cancelIdle: () => void;
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(() => void init(), { timeout: 450 });
      cancelIdle = () => w.cancelIdleCallback?.(id);
    } else {
      const id = window.setTimeout(() => void init(), 40);
      cancelIdle = () => window.clearTimeout(id);
    }

    return () => {
      cancelled = true;
      cancelIdle();
      dispose?.();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
