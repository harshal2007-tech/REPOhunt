"use client";

import { useEffect, useRef } from "react";
import type * as ThreeNS from "three";

export interface AegisWebGLProps {
  className?: string;
  onReady?: () => void;
  onFallback?: () => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

type ThreeMod = typeof ThreeNS;

interface MaterialRig {
  armorPrimary: ThreeNS.MeshPhysicalMaterial;
  armorTrim: ThreeNS.MeshStandardMaterial;
  endoDark: ThreeNS.MeshStandardMaterial;
  steelMachined: ThreeNS.MeshStandardMaterial;
  emissiveAccent: ThreeNS.MeshStandardMaterial;
  emissiveCore: ThreeNS.MeshBasicMaterial;
  cavityBlack: ThreeNS.MeshStandardMaterial;
  visorGlass: ThreeNS.MeshPhysicalMaterial;
  shadowDisc: ThreeNS.MeshBasicMaterial;
}

interface LightRig {
  hemi: ThreeNS.HemisphereLight;
  key: ThreeNS.DirectionalLight;
  rim: ThreeNS.DirectionalLight;
  fill: ThreeNS.DirectionalLight;
  reactor: ThreeNS.PointLight;
}

interface StagedPart {
  geo: ThreeNS.BufferGeometry;
  mat: ThreeNS.Material;
}

const WAVE_CYCLE_SECONDS = 2.8;
const WAVE_ACTIVE_FRACTION = 0.72;
const BASE_WAVE_Z = -0.26;
const WAVE_AMPLITUDE_Z = 0.21;
const WRIST_FLEX_AMPLITUDE_Z = 0.1;

/**
 * Merges multiple BufferGeometries (already transformed into their target local space)
 * into a single non-indexed BufferGeometry and disposes all source geometries.
 */
function mergeGeometries(THREE: ThreeMod, geometries: ThreeNS.BufferGeometry[]): ThreeNS.BufferGeometry {
  let totalVerts = 0;
  const prepared: ThreeNS.BufferGeometry[] = [];

  for (const raw of geometries) {
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    const pos = g.getAttribute("position");
    totalVerts += pos.count;
    prepared.push(g);
    if (g !== raw) raw.dispose();
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  let vOffset = 0;
  for (const g of prepared) {
    const pos = g.getAttribute("position");
    const norm = g.getAttribute("normal");
    const uv = g.getAttribute("uv");
    const count = pos.count;

    for (let i = 0; i < count; i++) {
      const pIdx = (vOffset + i) * 3;
      positions[pIdx] = pos.getX(i);
      positions[pIdx + 1] = pos.getY(i);
      positions[pIdx + 2] = pos.getZ(i);

      normals[pIdx] = norm.getX(i);
      normals[pIdx + 1] = norm.getY(i);
      normals[pIdx + 2] = norm.getZ(i);

      const uIdx = (vOffset + i) * 2;
      if (uv) {
        uvs[uIdx] = uv.getX(i);
        uvs[uIdx + 1] = uv.getY(i);
      }
    }
    vOffset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  merged.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  merged.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return merged;
}

/**
 * Reverses triangle winding on a non-indexed geometry if a negative-determinant matrix was applied.
 */
function fixWindingIfNegative(THREE: ThreeMod, geo: ThreeNS.BufferGeometry, det: number): ThreeNS.BufferGeometry {
  if (det >= 0) return geo;
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();

  const pos = g.getAttribute("position");
  const norm = g.getAttribute("normal");
  const uv = g.getAttribute("uv");

  for (let i = 0; i < pos.count; i += 3) {
    const i1 = i + 1;
    const i2 = i + 2;
    const px = pos.getX(i1), py = pos.getY(i1), pz = pos.getZ(i1);
    pos.setXYZ(i1, pos.getX(i2), pos.getY(i2), pos.getZ(i2));
    pos.setXYZ(i2, px, py, pz);

    if (norm) {
      const nx = norm.getX(i1), ny = norm.getY(i1), nz = norm.getZ(i1);
      norm.setXYZ(i1, norm.getX(i2), norm.getY(i2), norm.getZ(i2));
      norm.setXYZ(i2, nx, ny, nz);
    }
    if (uv) {
      const ux = uv.getX(i1), uy = uv.getY(i1);
      uv.setXY(i1, uv.getX(i2), uv.getY(i2));
      uv.setXY(i2, ux, uy);
    }
  }
  pos.needsUpdate = true;
  if (norm) norm.needsUpdate = true;
  if (uv) uv.needsUpdate = true;
  return g;
}

/** Creates a 2D shape from polygon points (auto-reverses if mirrored so CCW winding stays valid). */
function makePolygonShape(THREE: ThreeMod, points: ReadonlyArray<readonly [number, number]>): ThreeNS.Shape {
  const shape = new THREE.Shape();
  const first = points[0];
  if (!first) return shape;
  shape.moveTo(first[0], first[1]);
  for (let i = 1; i < points.length; i++) {
    const pt = points[i]!;
    shape.lineTo(pt[0], pt[1]);
  }
  shape.closePath();
  return shape;
}

/** Creates a centered extruded beveled armor plate from 2D polygon coordinates. */
function makeBeveledPlate(
  THREE: ThreeMod,
  points: ReadonlyArray<readonly [number, number]>,
  depth: number,
  bevelSize = 0.018,
  bevelThickness = 0.018,
  bevelSegments = 2,
): ThreeNS.BufferGeometry {
  const shape = makePolygonShape(THREE, points);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize,
    bevelThickness,
    bevelSegments,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

/** Generates a procedural fine brushed-metal micro-grain texture (100% local, zero URLs). */
function createBrushedMetalTexture(THREE: ThreeMod): ThreeNS.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#d8d8d8";
    ctx.fillRect(0, 0, size, size);
    // Deterministic seeded PRNG for silky horizontal brushed-titanium streaks
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let y = 0; y < size; y++) {
      const base = 196 + Math.floor((rand() - 0.5) * 44);
      ctx.fillStyle = `rgb(${base},${base},${base})`;
      ctx.fillRect(0, y, size, 1);
      if (rand() > 0.55) {
        const hi = Math.min(255, base + 22);
        const startX = Math.floor(rand() * size);
        const len = 18 + Math.floor(rand() * 54);
        ctx.fillStyle = `rgba(${hi},${hi},${hi},0.45)`;
        ctx.fillRect(startX, y, len, 1);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

/** Generates a soft grounded radial contact shadow disc texture (100% local, zero URLs). */
function createContactShadowTexture(THREE: ThreeMod): ThreeNS.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    // Broad ambient shadow pool
    const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.04, size * 0.5, size * 0.5, size * 0.48);
    grad.addColorStop(0, "rgba(6, 8, 16, 0.56)");
    grad.addColorStop(0.45, "rgba(6, 8, 16, 0.28)");
    grad.addColorStop(0.78, "rgba(6, 8, 16, 0.08)");
    grad.addColorStop(1, "rgba(6, 8, 16, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle darker twin contact footprints beneath the left & right boots
    for (const cx of [size * 0.34, size * 0.66]) {
      const footGrad = ctx.createRadialGradient(cx, size * 0.52, size * 0.02, cx, size * 0.52, size * 0.2);
      footGrad.addColorStop(0, "rgba(4, 6, 12, 0.52)");
      footGrad.addColorStop(0.6, "rgba(4, 6, 12, 0.16)");
      footGrad.addColorStop(1, "rgba(4, 6, 12, 0)");
      ctx.fillStyle = footGrad;
      ctx.beginPath();
      ctx.arc(cx, size * 0.52, size * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a high-contrast procedural studio softbox room and bakes it into a PMREM cubemap.
 * Zero external HDRI fetches — 100% strict-CSP compliant.
 */
function createStudioEnvironment(THREE: ThreeMod, renderer: ThreeNS.WebGLRenderer): ThreeNS.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  const disposables: Array<{ dispose: () => void }> = [];

  const trackGeo = <T extends ThreeNS.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends ThreeNS.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  // Enclosing dark neutral cyclorama so brushed chrome reflects deep contrast bands
  const roomMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.08, 0.095, 0.135),
      side: THREE.BackSide,
      toneMapped: false,
    }),
  );
  envScene.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(26, 22, 26)), roomMat));

  const addPanel = (
    w: number,
    h: number,
    pos: [number, number, number],
    lookAt: [number, number, number],
    rgb: [number, number, number],
  ) => {
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(rgb[0], rgb[1], rgb[2]),
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
  };

  // Overhead hero softbox — crisp specular crown across helmet, pauldrons & chest bevels
  addPanel(13, 5.5, [0, 9.8, 3.2], [0, 0, 0], [3.4, 3.55, 3.9]);
  // Front-left vertical studio diffuser — sleek vertical highlight down armor & curved glass visor
  addPanel(5.2, 12, [-9.2, 2.4, 6.2], [0, 1.5, 0], [2.9, 3.05, 3.35]);
  // Right-rear cool rim strip — razor-sharp metallic contour along waving arm & right pauldron
  addPanel(4.2, 12.5, [9.5, 3.2, -4.5], [0, 1.5, 0], [2.5, 2.85, 3.6]);
  // Front-right soft fill card — reveals sculpted fingers, palm & arc reactor bevels
  addPanel(5.8, 8.5, [8.2, 1.4, 7.6], [0, 1.5, 0], [1.45, 1.52, 1.72]);
  // Upper-back halo kicker — separates helmet crest and shoulder tops cleanly
  addPanel(9.5, 3.2, [0, 7.2, -9.2], [0, 1.8, 0], [2.2, 2.35, 2.8]);
  // Floor soft studio bounce — illuminates chin underside, chest undercut & knee bevels
  addPanel(14, 14, [0, -8.5, 2.5], [0, 0, 0], [0.58, 0.64, 0.78]);
  // Negative-fill dark horizon bands — classic watchmaker/automotive dark-light-dark chrome reflections
  addPanel(16, 3.2, [0, 0.6, 10.2], [0, 0.6, 0], [0.025, 0.03, 0.045]);
  addPanel(3.4, 12, [-10.5, 0.5, -2.5], [0, 0.5, 0], [0.02, 0.024, 0.035]);

  const envRT = pmrem.fromScene(envScene, 0.035);

  for (const item of disposables) item.dispose();
  pmrem.dispose();
  return envRT;
}

/**
 * Builds the entire 3D sculpted humanoid Aegis mech and merges static / wave / hand
 * components per material for ultra-low draw calls (~17 draw calls total).
 */
function buildAegisMech(
  THREE: ThreeMod,
  mats: MaterialRig,
): {
  root: ThreeNS.Group;
  wavePivot: ThreeNS.Group;
  handPivot: ThreeNS.Group;
} {
  const root = new THREE.Group();
  const staticParts: StagedPart[] = [];
  const forearmParts: StagedPart[] = [];
  const handParts: StagedPart[] = [];

  const tmpObj = new THREE.Object3D();

  const stage = (
    bucket: StagedPart[],
    geo: ThreeNS.BufferGeometry,
    mat: ThreeNS.Material,
    pos?: [number, number, number],
    rot?: [number, number, number],
    scale?: [number, number, number],
  ) => {
    tmpObj.position.set(pos?.[0] ?? 0, pos?.[1] ?? 0, pos?.[2] ?? 0);
    tmpObj.rotation.set(rot?.[0] ?? 0, rot?.[1] ?? 0, rot?.[2] ?? 0);
    tmpObj.scale.set(scale?.[0] ?? 1, scale?.[1] ?? 1, scale?.[2] ?? 1);
    tmpObj.updateMatrix();
    geo.applyMatrix4(tmpObj.matrix);
    const fixed = fixWindingIfNegative(THREE, geo, tmpObj.matrix.determinant());
    bucket.push({ geo: fixed, mat });
  };

  /** Stages a cylinder/capsule aligned directly from point A to point B. */
  const stageSegment = (
    bucket: StagedPart[],
    a: [number, number, number],
    b: [number, number, number],
    rTop: number,
    rBot: number,
    mat: ThreeNS.Material,
    radialSegments = 16,
  ) => {
    const va = new THREE.Vector3(a[0], a[1], a[2]);
    const vb = new THREE.Vector3(b[0], b[1], b[2]);
    const dir = new THREE.Vector3().subVectors(vb, va);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(va, vb).multiplyScalar(0.5);
    const geo = new THREE.CylinderGeometry(rTop, rBot, len, radialSegments);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    const m = new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1));
    geo.applyMatrix4(m);
    bucket.push({ geo, mat });
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. LEGS, KNEES, SHINS & STABILIZER BOOTS (Left & Right, firmly grounded)
  // ═══════════════════════════════════════════════════════════════════════════
  for (const side of [-1, 1] as const) {
    const lx = side * 0.31;
    const footYaw = -side * 0.11;

    // ── Stabilizer Boot (y = 0.00 to 0.35) ──
    const soleShape = makePolygonShape(THREE, [
      [-0.145, -0.21],
      [0.145, -0.21],
      [0.175, -0.02],
      [0.155, 0.22],
      [0.08, 0.28],
      [-0.08, 0.28],
      [-0.155, 0.22],
      [-0.175, -0.02],
    ]);
    const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
      depth: 0.065,
      bevelEnabled: true,
      bevelSize: 0.016,
      bevelThickness: 0.016,
      bevelSegments: 2,
    });
    soleGeo.rotateX(Math.PI / 2);
    stage(staticParts, soleGeo, mats.endoDark, [lx, 0.082, 0.06], [0, footYaw, 0]);

    // Armored upper boot shell (swept instep + toe guard)
    const bootUpper = makeBeveledPlate(
      THREE,
      [
        [-0.135, -0.15],
        [0.135, -0.15],
        [0.148, 0.04],
        [0.11, 0.22],
        [0.0, 0.26],
        [-0.11, 0.22],
        [-0.148, 0.04],
      ],
      0.115,
      0.024,
      0.022,
      2,
    );
    bootUpper.rotateX(Math.PI / 2);
    stage(staticParts, bootUpper, mats.armorPrimary, [lx, 0.175, 0.06], [0.14, footYaw, 0]);

    // Forward armored toe cap bevel
    stage(
      staticParts,
      new THREE.BoxGeometry(0.22, 0.078, 0.16),
      mats.armorTrim,
      [lx + side * 0.015, 0.145, 0.21],
      [0.24, footYaw, 0],
    );

    // Glowing lower stabilizer accent bar along front-outer boot rim
    stage(
      staticParts,
      new THREE.BoxGeometry(0.22, 0.022, 0.026),
      mats.emissiveAccent,
      [lx + side * 0.02, 0.092, 0.28],
      [0, footYaw, 0],
    );

    // Heel stabilizer spur + ankle collar
    stage(staticParts, new THREE.BoxGeometry(0.18, 0.12, 0.14), mats.steelMachined, [lx, 0.14, -0.11], [-0.15, footYaw, 0]);
    stage(staticParts, new THREE.CylinderGeometry(0.095, 0.105, 0.16, 16), mats.endoDark, [lx, 0.34, -0.01]);
    stage(staticParts, new THREE.CylinderGeometry(0.06, 0.06, 0.24, 14), mats.steelMachined, [lx, 0.33, -0.01], [0, 0, Math.PI / 2]);

    // ── Armored Greaves / Shins (y = 0.38 to 1.12) ──
    stage(staticParts, new THREE.CylinderGeometry(0.115, 0.092, 0.72, 16), mats.endoDark, [lx, 0.75, -0.01]);
    // Rear hydraulic calf piston
    stageSegment(staticParts, [lx, 0.34, -0.12], [lx, 1.04, -0.11], 0.032, 0.028, mats.steelMachined, 12);

    // Sculpted hexagonal front shin armor shield
    const shinPlate = makeBeveledPlate(
      THREE,
      [
        [-0.095, -0.34],
        [0.095, -0.34],
        [0.145, -0.06],
        [0.132, 0.26],
        [0.0, 0.35],
        [-0.132, 0.26],
        [-0.145, -0.06],
      ],
      0.13,
      0.024,
      0.024,
      2,
    );
    stage(staticParts, shinPlate, mats.armorPrimary, [lx, 0.75, 0.08], [-0.04, side * 0.06, 0]);

    // Outer calf armor wing fin
    const calfFin = makeBeveledPlate(
      THREE,
      [
        [-0.045, -0.24],
        [0.055, -0.18],
        [0.07, 0.14],
        [0.0, 0.26],
        [-0.065, 0.12],
      ],
      0.065,
      0.016,
      0.016,
      2,
    );
    calfFin.rotateY(side * Math.PI * 0.5);
    stage(staticParts, calfFin, mats.armorTrim, [lx + side * 0.135, 0.76, -0.01], [0, 0, -side * 0.06]);

    // Luminous lower shin bar
    stage(staticParts, new THREE.BoxGeometry(0.13, 0.024, 0.03), mats.emissiveAccent, [lx, 0.48, 0.175]);

    // ── Dual-Ring Mechanical Knee Joint (y = 1.13) ──
    stage(staticParts, new THREE.CylinderGeometry(0.115, 0.115, 0.25, 20), mats.endoDark, [lx, 1.13, 0.01], [0, 0, Math.PI / 2]);
    // Dual concentric machined-steel outer rotor rings on both sides of knee
    for (const kSide of [-1, 1] as const) {
      stage(
        staticParts,
        new THREE.TorusGeometry(0.105, 0.02, 10, 24),
        mats.steelMachined,
        [lx + kSide * 0.125, 1.13, 0.01],
        [0, Math.PI / 2, 0],
      );
      stage(
        staticParts,
        new THREE.TorusGeometry(0.058, 0.016, 10, 20),
        mats.armorTrim,
        [lx + kSide * 0.138, 1.13, 0.01],
        [0, Math.PI / 2, 0],
      );
    }
    // Glowing outer knee telemetry core dot
    stage(staticParts, new THREE.SphereGeometry(0.024, 12, 10), mats.emissiveAccent, [lx + side * 0.146, 1.13, 0.01]);

    // Angled armored patella knee guard
    const kneeCap = makeBeveledPlate(
      THREE,
      [
        [-0.085, -0.075],
        [0.0, -0.115],
        [0.085, -0.075],
        [0.11, 0.035],
        [0.0, 0.125],
        [-0.11, 0.035],
      ],
      0.075,
      0.02,
      0.02,
      2,
    );
    stage(staticParts, kneeCap, mats.armorPrimary, [lx, 1.16, 0.145], [0.16, 0, 0]);

    // ── Sculpted Mechanical Thighs (y = 1.20 to 1.90) ──
    stage(staticParts, new THREE.CylinderGeometry(0.125, 0.112, 0.72, 16), mats.endoDark, [lx, 1.55, 0.0]);

    // Upper thigh armor cuisse
    const thighUpper = makeBeveledPlate(
      THREE,
      [
        [-0.12, -0.16],
        [0.0, -0.2],
        [0.12, -0.16],
        [0.148, 0.11],
        [0.0, 0.19],
        [-0.148, 0.11],
      ],
      0.21,
      0.026,
      0.026,
      2,
    );
    stage(staticParts, thighUpper, mats.armorPrimary, [lx, 1.66, 0.03], [0.05, side * 0.07, 0]);

    // Lower thigh armor segment
    const thighLower = makeBeveledPlate(
      THREE,
      [
        [-0.105, -0.13],
        [0.0, -0.165],
        [0.105, -0.13],
        [0.132, 0.08],
        [0.0, 0.14],
        [-0.132, 0.08],
      ],
      0.19,
      0.022,
      0.022,
      2,
    );
    stage(staticParts, thighLower, mats.armorPrimary, [lx, 1.38, 0.03], [-0.04, side * 0.06, 0]);

    // Outer thigh mechanical frame strut + luminous diagonal accent
    stage(staticParts, new THREE.BoxGeometry(0.055, 0.44, 0.14), mats.steelMachined, [lx + side * 0.145, 1.54, -0.02]);
    stage(
      staticParts,
      new THREE.BoxGeometry(0.026, 0.16, 0.026),
      mats.emissiveAccent,
      [lx + side * 0.125, 1.64, 0.135],
      [0, side * 0.25, -side * 0.28],
    );

    // Hip spherical joint
    stage(staticParts, new THREE.SphereGeometry(0.12, 16, 14), mats.endoDark, [side * 0.28, 1.9, 0.0]);
    stage(staticParts, new THREE.TorusGeometry(0.115, 0.02, 10, 20), mats.steelMachined, [side * 0.28, 1.9, 0.0], [Math.PI / 2, 0, 0]);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. SEGMENTED PELVIS & TAPERED WAIST (y = 1.78 to 2.36)
  // ═══════════════════════════════════════════════════════════════════════════
  stage(staticParts, new THREE.BoxGeometry(0.56, 0.26, 0.34), mats.endoDark, [0, 1.97, 0.0]);

  // Central V-tapered armored pelvic shield
  const pelvisFront = makeBeveledPlate(
    THREE,
    [
      [-0.14, 0.14],
      [0.14, 0.14],
      [0.16, 0.01],
      [0.065, -0.17],
      [-0.065, -0.17],
      [-0.16, 0.01],
    ],
    0.16,
    0.024,
    0.024,
    2,
  );
  stage(staticParts, pelvisFront, mats.armorTrim, [0, 1.94, 0.11], [0.06, 0, 0]);

  // Pelvic belt luminous indicator bar
  stage(staticParts, new THREE.BoxGeometry(0.16, 0.036, 0.035), mats.emissiveAccent, [0, 2.04, 0.215]);

  // Flared left/right hip-skirt tasset armor shields
  for (const side of [-1, 1] as const) {
    const tRaw: Array<[number, number]> = [
      [-0.08, -0.14],
      [0.09, -0.1],
      [0.12, 0.07],
      [0.02, 0.15],
      [-0.11, 0.06],
    ];
    const tPts = side === 1 ? tRaw : tRaw.map(([x, y]) => [-x, y] as [number, number]).reverse();
    const tasset = makeBeveledPlate(THREE, tPts, 0.085, 0.02, 0.02, 2);
    stage(
      staticParts,
      tasset,
      mats.armorPrimary,
      [side * 0.33, 1.98, 0.09],
      [0.06, side * 0.34, -side * 0.16],
    );
    stage(
      staticParts,
      new THREE.BoxGeometry(0.024, 0.13, 0.024),
      mats.emissiveAccent,
      [side * 0.36, 1.97, 0.15],
      [0, side * 0.34, -side * 0.2],
    );
  }

  // Tapered ribbed abdominal waist (3 stacked carbon-obsidian flex plates + steel flank pistons)
  stage(staticParts, new THREE.CylinderGeometry(0.24, 0.2, 0.34, 20), mats.endoDark, [0, 2.22, 0.0]);
  for (let i = 0; i < 3; i++) {
    const wy = 2.13 + i * 0.088;
    const scaleW = 0.88 + i * 0.09;
    const abPlate = makeBeveledPlate(
      THREE,
      [
        [-0.17 * scaleW, -0.028],
        [0.17 * scaleW, -0.028],
        [0.2 * scaleW, 0.026],
        [-0.2 * scaleW, 0.026],
      ],
      0.14,
      0.014,
      0.014,
      2,
    );
    stage(staticParts, abPlate, i === 1 ? mats.armorTrim : mats.steelMachined, [0, wy, 0.13]);
  }
  for (const side of [-1, 1] as const) {
    stageSegment(staticParts, [side * 0.24, 2.08, 0.02], [side * 0.29, 2.38, 0.04], 0.032, 0.028, mats.steelMachined, 12);
    stage(staticParts, new THREE.BoxGeometry(0.025, 0.16, 0.025), mats.emissiveAccent, [side * 0.255, 2.23, 0.135]);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. SCULPTED ARMORED TORSO & RECESSED MULTI-RING ARC REACTOR (y = 2.34 to 2.98)
  // ═══════════════════════════════════════════════════════════════════════════
  // Heroic V-tapered dark obsidian inner torso chassis
  const chassisCore = makeBeveledPlate(
    THREE,
    [
      [-0.26, -0.3],
      [0.26, -0.3],
      [0.48, 0.12],
      [0.42, 0.32],
      [0.18, 0.36],
      [-0.18, 0.36],
      [-0.42, 0.32],
      [-0.48, 0.12],
    ],
    0.36,
    0.04,
    0.04,
    2,
  );
  stage(staticParts, chassisCore, mats.endoDark, [0, 2.64, -0.01]);

  // Back armor carapace (adds clean 3D silhouette depth from oblique angles)
  const backShell = makeBeveledPlate(
    THREE,
    [
      [-0.24, -0.26],
      [0.24, -0.26],
      [0.39, 0.14],
      [0.22, 0.31],
      [-0.22, 0.31],
      [-0.39, 0.14],
    ],
    0.16,
    0.03,
    0.03,
    2,
  );
  stage(staticParts, backShell, mats.armorTrim, [0, 2.66, -0.17]);

  // Twin sculpted armored pectoral plates framing the central Arc Reactor
  for (const side of [-1, 1] as const) {
    const rawPts: Array<[number, number]> = [
      [0.06, -0.24],
      [0.27, -0.26],
      [0.44, -0.08],
      [0.47, 0.18],
      [0.29, 0.3],
      [0.06, 0.28],
      [0.06, 0.19],
      [0.22, 0.1],
      [0.22, -0.1],
      [0.06, -0.19],
    ];
    const pts = side === 1 ? rawPts : rawPts.map(([x, y]) => [-x, y] as [number, number]).reverse();
    const pecPlate = makeBeveledPlate(THREE, pts, 0.14, 0.026, 0.026, 2);
    stage(staticParts, pecPlate, mats.armorPrimary, [0, 2.63, 0.175], [0.06, -side * 0.1, 0]);

    // Raised upper collarbone highlight wedge
    const collarPts: Array<[number, number]> = [
      [0.08, 0.0],
      [0.36, 0.05],
      [0.41, 0.13],
      [0.12, 0.11],
    ];
    const cPts = side === 1 ? collarPts : collarPts.map(([x, y]) => [-x, y] as [number, number]).reverse();
    stage(
      staticParts,
      makeBeveledPlate(THREE, cPts, 0.075, 0.015, 0.015, 2),
      mats.armorTrim,
      [0, 2.79, 0.21],
      [0.16, -side * 0.08, 0],
    );

    // Side rib armor intake louver
    stage(
      staticParts,
      new THREE.BoxGeometry(0.11, 0.22, 0.18),
      mats.steelMachined,
      [side * 0.36, 2.46, 0.06],
      [0, side * 0.25, -side * 0.18],
    );
  }

  // Clavicle gorget collar framing the neck base
  stage(staticParts, new THREE.TorusGeometry(0.21, 0.045, 12, 24, Math.PI * 1.25), mats.endoDark, [0, 2.93, 0.04], [Math.PI * 0.52, 0, -Math.PI * 0.125]);
  stage(staticParts, new THREE.TorusGeometry(0.22, 0.018, 10, 24, Math.PI), mats.steelMachined, [0, 2.94, 0.06], [Math.PI * 0.55, 0, 0]);

  // ── Multi-Ring Recessed Arc Reactor (centered at 0, 2.62, 0.275) ──
  const rx = 0;
  const ry = 2.62;
  const rz = 0.265;

  // Octagonal recessed dark armor housing
  stage(
    staticParts,
    new THREE.CylinderGeometry(0.205, 0.225, 0.085, 8),
    mats.endoDark,
    [rx, ry, rz],
    [Math.PI / 2, Math.PI / 8, 0],
  );
  // Deep dark reactor chamber interior
  stage(staticParts, new THREE.CircleGeometry(0.165, 24), mats.cavityBlack, [rx, ry, rz + 0.025]);
  // Outer machined brushed-steel bezel ring
  stage(staticParts, new THREE.TorusGeometry(0.172, 0.024, 14, 32), mats.steelMachined, [rx, ry, rz + 0.042]);
  // 4 precision diagonal fastener bolts around the reactor bezel
  for (let i = 0; i < 4; i++) {
    const ang = Math.PI / 4 + (i * Math.PI) / 2;
    stage(
      staticParts,
      new THREE.CylinderGeometry(0.016, 0.016, 0.028, 10),
      mats.armorPrimary,
      [rx + Math.cos(ang) * 0.172, ry + Math.sin(ang) * 0.172, rz + 0.056],
      [Math.PI / 2, 0, 0],
    );
  }
  // Crisp outer luminous energy ring
  stage(staticParts, new THREE.TorusGeometry(0.132, 0.016, 12, 32), mats.emissiveAccent, [rx, ry, rz + 0.045]);
  // Inner secondary machined containment ring
  stage(staticParts, new THREE.TorusGeometry(0.094, 0.012, 10, 28), mats.steelMachined, [rx, ry, rz + 0.042]);
  // Luminous inner plasma core dome + brilliant center pinpoint
  stage(
    staticParts,
    new THREE.SphereGeometry(0.082, 20, 14),
    mats.emissiveAccent,
    [rx, ry, rz + 0.025],
    [0, 0, 0],
    [1, 1, 0.55],
  );
  stage(
    staticParts,
    new THREE.SphereGeometry(0.048, 16, 12),
    mats.emissiveCore,
    [rx, ry, rz + 0.044],
    [0, 0, 0],
    [1, 1, 0.5],
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // 4. LAYERED HEAVY BEVELED SHOULDER PAULDRONS (Left & Right)
  // ═══════════════════════════════════════════════════════════════════════════
  for (const side of [-1, 1] as const) {
    // Articulated spherical shoulder socket
    stage(staticParts, new THREE.SphereGeometry(0.145, 18, 16), mats.endoDark, [side * 0.56, 2.74, 0.0]);
    stage(staticParts, new THREE.TorusGeometry(0.138, 0.022, 10, 22), mats.steelMachined, [side * 0.55, 2.74, 0.0], [0, Math.PI / 2, 0]);

    // Upper sweeping beveled primary pauldron shell
    const pRaw: Array<[number, number]> = [
      [-0.14, 0.12],
      [0.08, 0.17],
      [0.24, 0.09],
      [0.31, -0.07],
      [0.18, -0.14],
      [-0.08, -0.09],
      [-0.19, 0.01],
    ];
    const pPts = side === 1 ? pRaw : pRaw.map(([x, y]) => [-x, y] as [number, number]).reverse();
    const upperPauldron = makeBeveledPlate(THREE, pPts, 0.34, 0.032, 0.03, 2);
    stage(
      staticParts,
      upperPauldron,
      mats.armorPrimary,
      [side * 0.64, 2.88, 0.01],
      [0.04, 0, -side * 0.18],
    );

    // Lower overlapping secondary pauldron skirt plate
    const lRaw: Array<[number, number]> = [
      [-0.08, 0.05],
      [0.16, 0.04],
      [0.22, -0.11],
      [0.04, -0.16],
      [-0.12, -0.08],
    ];
    const lPts = side === 1 ? lRaw : lRaw.map(([x, y]) => [-x, y] as [number, number]).reverse();
    const lowerPauldron = makeBeveledPlate(THREE, lPts, 0.29, 0.022, 0.022, 2);
    stage(
      staticParts,
      lowerPauldron,
      mats.armorTrim,
      [side * 0.68, 2.74, 0.02],
      [0.03, 0, -side * 0.28],
    );

    // Glowing diagonal trim accent inset along pauldron seam
    stage(
      staticParts,
      new THREE.BoxGeometry(0.16, 0.024, 0.028),
      mats.emissiveAccent,
      [side * 0.72, 2.81, 0.19],
      [0, side * 0.18, -side * 0.32],
    );

    // Subtle brushed-steel shoulder ridge vent cap
    stage(
      staticParts,
      new THREE.BoxGeometry(0.14, 0.045, 0.2),
      mats.steelMachined,
      [side * 0.61, 3.01, 0.0],
      [0, 0, -side * 0.22],
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 5. MECHANICAL RIBBED NECK COLLAR (y = 2.94 to 3.18)
  // ═══════════════════════════════════════════════════════════════════════════
  stage(staticParts, new THREE.CylinderGeometry(0.125, 0.145, 0.26, 20), mats.endoDark, [0, 3.06, 0.0]);
  for (let i = 0; i < 3; i++) {
    stage(
      staticParts,
      new THREE.TorusGeometry(0.135 - i * 0.006, 0.017, 10, 24),
      mats.steelMachined,
      [0, 2.98 + i * 0.068, 0.0],
      [Math.PI / 2, 0, 0],
    );
  }
  for (const side of [-1, 1] as const) {
    stageSegment(staticParts, [side * 0.15, 2.93, 0.05], [side * 0.11, 3.17, 0.07], 0.022, 0.025, mats.steelMachined, 10);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 6. SCULPTED FUTURISTIC HELMET, CURVED VISOR & GLOWING OPTICS (y = 3.14 to 3.88)
  // ═══════════════════════════════════════════════════════════════════════════
  const hy = 3.45;

  // Inner matte black optical cavity behind the curved visor (cleanly recessed behind optics)
  stage(staticParts, new THREE.SphereGeometry(0.285, 22, 16), mats.cavityBlack, [0, hy, 0.0], [0, 0, 0], [0.98, 1.0, 1.0]);

  // Main aerodynamic cranium shell (upper/back/sides — open at visor front)
  stage(
    staticParts,
    new THREE.SphereGeometry(0.345, 28, 20, Math.PI * 0.5 + 0.72, Math.PI * 2 - 1.44, 0.0, Math.PI * 0.84),
    mats.armorPrimary,
    [0, hy + 0.015, 0.0],
    [0, 0, 0],
    [1.0, 1.05, 1.06],
  );
  // Top cranium dome cap
  stage(
    staticParts,
    new THREE.SphereGeometry(0.348, 28, 16, 0, Math.PI * 2, 0, 1.04),
    mats.armorPrimary,
    [0, hy + 0.02, 0.0],
    [0, 0, 0],
    [1.0, 1.05, 1.06],
  );

  // Longitudinal armored crown crest ridge running front-to-back
  const crownRidge = makeBeveledPlate(
    THREE,
    [
      [-0.055, -0.26],
      [0.055, -0.26],
      [0.068, 0.06],
      [0.042, 0.27],
      [-0.042, 0.27],
      [-0.068, 0.06],
    ],
    0.07,
    0.016,
    0.016,
    2,
  );
  crownRidge.rotateX(Math.PI / 2);
  stage(staticParts, crownRidge, mats.armorTrim, [0, hy + 0.355, -0.01], [0.08, 0, 0]);

  // Swept futuristic V-brow visor hood ridge
  const browShield = makeBeveledPlate(
    THREE,
    [
      [-0.27, 0.01],
      [-0.18, 0.13],
      [0.0, 0.16],
      [0.18, 0.13],
      [0.27, 0.01],
      [0.24, -0.05],
      [0.0, -0.015],
      [-0.24, -0.05],
    ],
    0.09,
    0.018,
    0.018,
    2,
  );
  stage(staticParts, browShield, mats.armorPrimary, [0, hy + 0.185, 0.292], [-0.26, 0, 0]);

  // Cheek & temple framing armor plates (left & right)
  for (const side of [-1, 1] as const) {
    const ckRaw: Array<[number, number]> = [
      [-0.06, -0.17],
      [0.06, -0.12],
      [0.08, 0.08],
      [0.01, 0.15],
      [-0.06, 0.06],
    ];
    const ckPts = side === 1 ? ckRaw : ckRaw.map(([x, y]) => [-x, y] as [number, number]).reverse();
    const cheek = makeBeveledPlate(THREE, ckPts, 0.085, 0.018, 0.018, 2);
    stage(staticParts, cheek, mats.armorPrimary, [side * 0.275, hy - 0.04, 0.215], [0.06, side * 0.62, -side * 0.08]);

    // Ear telemetry sensor pod
    stage(
      staticParts,
      new THREE.CylinderGeometry(0.095, 0.105, 0.085, 6),
      mats.endoDark,
      [side * 0.355, hy - 0.01, 0.02],
      [0, 0, Math.PI / 2],
    );
    stage(
      staticParts,
      new THREE.TorusGeometry(0.082, 0.015, 10, 18),
      mats.steelMachined,
      [side * 0.388, hy - 0.01, 0.02],
      [0, Math.PI / 2, 0],
    );
    stage(
      staticParts,
      new THREE.SphereGeometry(0.026, 12, 10),
      mats.emissiveAccent,
      [side * 0.402, hy - 0.01, 0.02],
    );
  }

  // Sculpted chin guard & lower jaw armor
  const chinGuard = makeBeveledPlate(
    THREE,
    [
      [-0.21, 0.06],
      [0.0, 0.015],
      [0.21, 0.06],
      [0.16, -0.085],
      [0.0, -0.135],
      [-0.16, -0.085],
    ],
    0.11,
    0.02,
    0.02,
    2,
  );
  stage(staticParts, chinGuard, mats.armorPrimary, [0, hy - 0.21, 0.245], [0.22, 0, 0]);
  // Dark chin intake vent
  stage(staticParts, new THREE.BoxGeometry(0.11, 0.045, 0.04), mats.endoDark, [0, hy - 0.265, 0.295], [0.22, 0, 0]);

  // Twin swept-back antenna crest fins + luminous apex tip (y = 3.74 to 3.91)
  stage(staticParts, new THREE.BoxGeometry(0.072, 0.068, 0.16), mats.endoDark, [0, hy + 0.375, -0.01]);
  for (const side of [-1, 1] as const) {
    const finGeo = makeBeveledPlate(
      THREE,
      [
        [-0.075, 0.0],
        [0.075, 0.0],
        [0.095, 0.145],
        [-0.015, 0.178],
      ],
      0.02,
      0.005,
      0.005,
      1,
    );
    finGeo.rotateY(Math.PI / 2);
    stage(
      staticParts,
      finGeo,
      mats.endoDark,
      [side * 0.044, hy + 0.365, -0.01],
      [0, 0, -side * 0.22],
    );
    // Thin brushed-titanium leading edge highlight on each crest fin
    stage(
      staticParts,
      new THREE.BoxGeometry(0.014, 0.155, 0.024),
      mats.steelMachined,
      [side * 0.062, hy + 0.44, 0.036],
      [-0.32, 0, -side * 0.22],
    );
  }
  // Luminous crest beacon tip
  stage(staticParts, new THREE.OctahedronGeometry(0.032, 1), mats.emissiveAccent, [0, hy + 0.455, 0.01]);
  stage(staticParts, new THREE.SphereGeometry(0.017, 10, 8), mats.emissiveCore, [0, hy + 0.455, 0.024]);

  // ── Twin Expressive Angled Glowing Optics (seated in depth inside visor cavity) ──
  for (const side of [-1, 1] as const) {
    const eRaw: Array<[number, number]> = [
      [-0.06, -0.024],
      [0.046, -0.034],
      [0.07, 0.009],
      [0.024, 0.038],
      [-0.05, 0.019],
    ];
    const ePts = side === 1 ? eRaw : eRaw.map(([x, y]) => [-x, y] as [number, number]).reverse();
    const eyeGeo = makeBeveledPlate(THREE, ePts, 0.022, 0.008, 0.008, 1);
    stage(staticParts, eyeGeo, mats.emissiveAccent, [side * 0.118, hy - 0.012, 0.304], [0, side * 0.3, 0]);
    // Crisp white specular catchlight core in each optic
    stage(
      staticParts,
      new THREE.SphereGeometry(0.019, 10, 8),
      mats.emissiveCore,
      [side * 0.128 - 0.012, hy - 0.003, 0.322],
      [0, side * 0.3, 0],
      [1.25, 0.78, 0.45],
    );
  }

  // ── Recessed Curved Dark Obsidian Glass Visor (kept as dedicated transparent Mesh) ──
  const visorGeo = new THREE.SphereGeometry(
    0.356,
    30,
    20,
    Math.PI * 0.5 - 0.76,
    1.52,
    Math.PI * 0.5 - 0.4,
    0.84,
  );
  visorGeo.scale(1.0, 1.04, 1.04);
  const visorMesh = new THREE.Mesh(visorGeo, mats.visorGlass);
  visorMesh.position.set(0, hy + 0.005, 0.005);
  visorMesh.renderOrder = 2;
  root.add(visorMesh);

  // ═══════════════════════════════════════════════════════════════════════════
  // 7. LEFT ARM (Viewer's Left — COMPLETELY STATIONARY)
  // ═══════════════════════════════════════════════════════════════════════════
  const lShoulder: [number, number, number] = [-0.56, 2.74, 0.0];
  const lElbow: [number, number, number] = [-0.78, 2.22, 0.02];
  const lWrist: [number, number, number] = [-0.83, 1.7, 0.1];

  // Upper arm endoskeleton + sculpted bicep armor cuff
  stageSegment(staticParts, lShoulder, lElbow, 0.072, 0.068, mats.endoDark, 14);
  stageSegment(staticParts, [-0.61, 2.62, 0.005], [-0.74, 2.31, 0.016], 0.104, 0.094, mats.armorPrimary, 10);
  stage(staticParts, new THREE.BoxGeometry(0.022, 0.14, 0.026), mats.emissiveAccent, [-0.76, 2.45, 0.06], [0, -0.35, -0.36]);

  // Left elbow joint
  stage(staticParts, new THREE.SphereGeometry(0.095, 16, 14), mats.endoDark, lElbow);
  stage(staticParts, new THREE.TorusGeometry(0.088, 0.018, 10, 20), mats.steelMachined, [-0.78, 2.22, 0.02], [0, Math.PI / 2, 0]);
  stage(staticParts, new THREE.SphereGeometry(0.024, 10, 8), mats.emissiveAccent, [-0.875, 2.22, 0.02]);

  // Left forearm gauntlet
  stageSegment(staticParts, lElbow, lWrist, 0.068, 0.06, mats.endoDark, 14);
  stageSegment(staticParts, [-0.79, 2.13, 0.036], [-0.822, 1.78, 0.088], 0.105, 0.084, mats.armorPrimary, 10);
  stage(staticParts, new THREE.BoxGeometry(0.024, 0.18, 0.026), mats.emissiveAccent, [-0.885, 1.96, 0.095], [-0.14, -0.3, -0.09]);

  // Left wrist collar
  stage(staticParts, new THREE.CylinderGeometry(0.065, 0.065, 0.07, 14), mats.steelMachined, lWrist, [0.15, 0, -0.08]);

  // Closed mechanical left fist (flush with wrist collar)
  const lf: [number, number, number] = [-0.84, 1.595, 0.115];
  stage(staticParts, new THREE.BoxGeometry(0.14, 0.155, 0.14), mats.endoDark, lf, [0.12, 0.15, -0.08]);
  stage(staticParts, new THREE.BoxGeometry(0.155, 0.12, 0.065), mats.armorPrimary, [lf[0] - 0.035, lf[1] + 0.01, lf[2] + 0.045], [0.12, -0.3, -0.08]);
  // 4 curled finger blocks
  for (let i = 0; i < 4; i++) {
    stage(
      staticParts,
      new THREE.CapsuleGeometry(0.022, 0.052, 6, 10),
      mats.steelMachined,
      [lf[0] + 0.01, lf[1] - 0.055 + i * 0.004, lf[2] - 0.045 + i * 0.032],
      [0, 0, Math.PI * 0.48],
    );
  }
  // Tucked thumb
  stage(staticParts, new THREE.CapsuleGeometry(0.024, 0.06, 6, 10), mats.armorPrimary, [lf[0] + 0.055, lf[1] + 0.01, lf[2] + 0.06], [0.3, 0, 0.25]);

  // ═══════════════════════════════════════════════════════════════════════════
  // 8. RIGHT ARM — UPPER ARM & ELBOW CAP (Viewer's Right — STATIONARY)
  // ═══════════════════════════════════════════════════════════════════════════
  const rShoulder: [number, number, number] = [0.56, 2.74, 0.0];
  const rElbow: [number, number, number] = [0.96, 2.24, 0.08];

  // Anchored right upper arm angling cleanly out to the mechanical elbow joint
  stageSegment(staticParts, rShoulder, rElbow, 0.074, 0.07, mats.endoDark, 14);
  stageSegment(staticParts, [0.64, 2.64, 0.016], [0.89, 2.33, 0.066], 0.106, 0.095, mats.armorPrimary, 10);
  stage(staticParts, new THREE.BoxGeometry(0.022, 0.14, 0.026), mats.emissiveAccent, [0.83, 2.49, 0.12], [0.1, 0.35, 0.64]);

  // Articulated spherical mechanical elbow joint right on the exact wavePivot center
  stage(staticParts, new THREE.SphereGeometry(0.102, 18, 16), mats.endoDark, rElbow);
  stage(staticParts, new THREE.TorusGeometry(0.094, 0.02, 10, 22), mats.steelMachined, [rElbow[0], rElbow[1], rElbow[2] + 0.045]);
  stage(staticParts, new THREE.TorusGeometry(0.094, 0.02, 10, 22), mats.steelMachined, [rElbow[0], rElbow[1], rElbow[2] - 0.045]);
  stage(staticParts, new THREE.CylinderGeometry(0.055, 0.055, 0.19, 14), mats.armorTrim, rElbow, [Math.PI / 2, 0, 0]);
  stage(staticParts, new THREE.SphereGeometry(0.026, 12, 10), mats.emissiveAccent, [rElbow[0], rElbow[1], rElbow[2] + 0.098]);

  // ═══════════════════════════════════════════════════════════════════════════
  // 9. RIGHT WAVE PIVOT — FOREARM GAUNTLET + ARTICULATED WAVING HAND (ONLY ANIMATED GROUP!)
  // ═══════════════════════════════════════════════════════════════════════════
  const wavePivot = new THREE.Group();
  wavePivot.position.set(rElbow[0], rElbow[1], rElbow[2]);
  wavePivot.rotation.set(0.06, 0, BASE_WAVE_Z);

  // Forearm endoskeleton shaft (local y = 0.02 to 0.54)
  stageSegment(forearmParts, [0, 0.02, 0], [0, 0.54, 0], 0.06, 0.072, mats.endoDark, 14);
  // Sculpted armored forearm gauntlet sleeve
  stageSegment(forearmParts, [0, 0.1, 0], [0, 0.46, 0], 0.088, 0.108, mats.armorPrimary, 10);
  // Faceted dorsal gauntlet crest plate
  const gauntletCrest = makeBeveledPlate(
    THREE,
    [
      [-0.052, -0.15],
      [0.052, -0.15],
      [0.068, 0.04],
      [0.042, 0.17],
      [-0.042, 0.17],
      [-0.068, 0.04],
    ],
    0.055,
    0.015,
    0.015,
    2,
  );
  stage(forearmParts, gauntletCrest, mats.armorTrim, [0.032, 0.28, 0.072], [0, 0.42, 0]);
  // Luminous energy strip along forearm gauntlet
  stage(forearmParts, new THREE.BoxGeometry(0.024, 0.17, 0.024), mats.emissiveAccent, [0.078, 0.29, 0.065], [0, 0.45, 0]);

  // Articulated wrist collar swivel (local y = 0.53)
  stage(forearmParts, new THREE.CylinderGeometry(0.068, 0.076, 0.065, 16), mats.endoDark, [0, 0.525, 0]);
  stage(forearmParts, new THREE.TorusGeometry(0.072, 0.014, 10, 20), mats.steelMachined, [0, 0.54, 0], [Math.PI / 2, 0, 0]);

  // ── Hand sub-group at exact wrist swivel for subtle lifelike wrist micro-flex ──
  const handPivot = new THREE.Group();
  handPivot.position.set(0, 0.565, 0);
  handPivot.rotation.set(0.04, -0.14, 0);

  // Sculpted hexagonal mechanical palm (facing viewer warmly)
  const palmCore = makeBeveledPlate(
    THREE,
    [
      [-0.075, 0.0],
      [0.075, 0.0],
      [0.105, 0.08],
      [0.095, 0.175],
      [0.0, 0.195],
      [-0.095, 0.175],
      [-0.105, 0.08],
    ],
    0.052,
    0.015,
    0.015,
    2,
  );
  stage(handParts, palmCore, mats.endoDark, [0, 0.01, 0]);

  // Contoured palm armor shield (front & back)
  const palmArmor = makeBeveledPlate(
    THREE,
    [
      [-0.062, 0.025],
      [0.062, 0.025],
      [0.08, 0.14],
      [0.0, 0.16],
      [-0.08, 0.14],
    ],
    0.072,
    0.013,
    0.013,
    2,
  );
  stage(handParts, palmArmor, mats.armorPrimary, [0, 0.01, 0]);

  // Luminous greeting palm emitter dot facing the viewer
  stage(handParts, new THREE.SphereGeometry(0.02, 12, 10), mats.emissiveAccent, [0, 0.098, 0.042], [0, 0, 0], [1, 1, 0.5]);

  // Articulated 2-segment Thumb (inner/left side of right hand, friendly open angle)
  const thumbBase: [number, number, number] = [-0.1, 0.065, 0.015];
  const thumbMid: [number, number, number] = [-0.175, 0.125, 0.032];
  const thumbTip: [number, number, number] = [-0.22, 0.19, 0.042];
  stage(handParts, new THREE.SphereGeometry(0.026, 10, 8), mats.steelMachined, thumbBase);
  stageSegment(handParts, thumbBase, thumbMid, 0.023, 0.026, mats.armorPrimary, 10);
  stage(handParts, new THREE.SphereGeometry(0.023, 10, 8), mats.steelMachined, thumbMid);
  stageSegment(handParts, thumbMid, thumbTip, 0.018, 0.022, mats.armorPrimary, 10);
  stage(handParts, new THREE.SphereGeometry(0.018, 10, 8), mats.armorPrimary, thumbTip);

  // 4 Articulated Splayed Fingers (Index, Middle, Ring, Pinky — distinct proportions!)
  const fingers: ReadonlyArray<{
    bx: number;
    by: number;
    splayZ: number;
    len1: number;
    len2: number;
    radius: number;
  }> = [
    { bx: -0.078, by: 0.185, splayZ: 0.18, len1: 0.095, len2: 0.082, radius: 0.021 }, // Index
    { bx: -0.025, by: 0.196, splayZ: 0.05, len1: 0.106, len2: 0.09, radius: 0.022 }, // Middle
    { bx: 0.03, by: 0.19, splayZ: -0.08, len1: 0.098, len2: 0.082, radius: 0.021 }, // Ring
    { bx: 0.082, by: 0.172, splayZ: -0.22, len1: 0.08, len2: 0.068, radius: 0.019 }, // Pinky
  ];

  for (const f of fingers) {
    const sinA = Math.sin(f.splayZ);
    const cosA = Math.cos(f.splayZ);
    const p0: [number, number, number] = [f.bx, f.by, 0.0];
    const p1: [number, number, number] = [f.bx - sinA * f.len1, f.by + cosA * f.len1, 0.012];
    const p2: [number, number, number] = [
      p1[0] - sinA * f.len2,
      p1[1] + cosA * f.len2,
      0.028,
    ];

    // Knuckle pin
    stage(handParts, new THREE.SphereGeometry(f.radius * 1.12, 10, 8), mats.steelMachined, p0);
    // Proximal phalanx (dark joint + armored finger sleeve)
    stageSegment(handParts, p0, p1, f.radius * 0.96, f.radius * 1.04, mats.armorPrimary, 10);
    // Middle interphalangeal joint bead
    stage(handParts, new THREE.SphereGeometry(f.radius * 0.98, 10, 8), mats.steelMachined, p1);
    // Distal phalanx + smooth rounded fingertip
    stageSegment(handParts, p1, p2, f.radius * 0.82, f.radius * 0.92, mats.armorPrimary, 10);
    stage(handParts, new THREE.SphereGeometry(f.radius * 0.82, 10, 8), mats.armorPrimary, p2);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // MERGE BUCKETS BY MATERIAL (17 total draw calls!)
  // ═══════════════════════════════════════════════════════════════════════════
  const flushBucket = (bucket: StagedPart[], target: ThreeNS.Group) => {
    const byMat = new Map<ThreeNS.Material, ThreeNS.BufferGeometry[]>();
    for (const part of bucket) {
      const list = byMat.get(part.mat);
      if (list) list.push(part.geo);
      else byMat.set(part.mat, [part.geo]);
    }
    for (const [mat, geos] of byMat.entries()) {
      const merged = mergeGeometries(THREE, geos);
      const mesh = new THREE.Mesh(merged, mat);
      target.add(mesh);
    }
  };

  flushBucket(staticParts, root);
  flushBucket(forearmParts, wavePivot);
  flushBucket(handParts, handPivot);

  wavePivot.add(handPivot);
  root.add(wavePivot);

  // Stationary subtle contact shadow disc beneath Aegis's boots
  const shadowGeo = new THREE.CircleGeometry(0.95, 32);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMesh = new THREE.Mesh(shadowGeo, mats.shadowDisc);
  shadowMesh.position.set(0, 0.005, 0.05);
  shadowMesh.renderOrder = 0;
  root.add(shadowMesh);

  return { root, wavePivot, handPivot };
}

/**
 * Updates all PBR materials & studio lights live when dark/light mode flips — zero rebuild.
 */
function applyThemeRig(isDark: boolean, mats: MaterialRig, lights: LightRig) {
  if (isDark) {
    // Dark Mode: Obsidian & Brushed Titanium-Silver + Ice-Platinum Optics & Reactor
    mats.armorPrimary.color.set("#d8dfe9");
    mats.armorPrimary.metalness = 0.78;
    mats.armorPrimary.roughness = 0.24;
    mats.armorPrimary.clearcoat = 0.16;
    mats.armorPrimary.clearcoatRoughness = 0.22;
    mats.armorPrimary.envMapIntensity = 1.55;
    mats.armorPrimary.bumpScale = 0.007;

    mats.armorTrim.color.set("#b6c1d3");
    mats.armorTrim.metalness = 0.85;
    mats.armorTrim.roughness = 0.22;
    mats.armorTrim.envMapIntensity = 1.65;

    mats.endoDark.color.set("#141820");
    mats.endoDark.metalness = 0.55;
    mats.endoDark.roughness = 0.38;
    mats.endoDark.envMapIntensity = 1.2;

    mats.steelMachined.color.set("#8f9aad");
    mats.steelMachined.metalness = 0.88;
    mats.steelMachined.roughness = 0.22;
    mats.steelMachined.envMapIntensity = 1.55;

    mats.emissiveAccent.color.set("#eef4ff");
    mats.emissiveAccent.emissive.set("#dce8ff");
    mats.emissiveAccent.emissiveIntensity = 2.0;

    mats.visorGlass.color.set("#070a10");
    mats.visorGlass.metalness = 0.26;
    mats.visorGlass.roughness = 0.05;
    mats.visorGlass.opacity = 0.5;
    mats.visorGlass.envMapIntensity = 2.4;

    mats.shadowDisc.opacity = 0.82;

    lights.hemi.color.set("#dde6f6");
    lights.hemi.groundColor.set("#141926");
    lights.hemi.intensity = 0.75;

    lights.key.color.set("#ffffff");
    lights.key.intensity = 1.85;

    lights.rim.color.set("#cfe2ff");
    lights.rim.intensity = 1.85;

    lights.fill.color.set("#9fb2d4");
    lights.fill.intensity = 0.65;

    lights.reactor.color.set("#eef4ff");
    lights.reactor.intensity = 1.55;
  } else {
    // Light Mode: Gloss Pearl Ceramic & Gunmetal Slate + Electric Indigo-Violet Optics & Reactor
    mats.armorPrimary.color.set("#f4f5fc");
    mats.armorPrimary.metalness = 0.22;
    mats.armorPrimary.roughness = 0.28;
    mats.armorPrimary.clearcoat = 0.62;
    mats.armorPrimary.clearcoatRoughness = 0.16;
    mats.armorPrimary.envMapIntensity = 1.05;
    mats.armorPrimary.bumpScale = 0.002;

    mats.armorTrim.color.set("#daddf2");
    mats.armorTrim.metalness = 0.42;
    mats.armorTrim.roughness = 0.26;
    mats.armorTrim.envMapIntensity = 1.15;

    mats.endoDark.color.set("#2d2a42");
    mats.endoDark.metalness = 0.6;
    mats.endoDark.roughness = 0.38;
    mats.endoDark.envMapIntensity = 1.1;

    mats.steelMachined.color.set("#7d7b9c");
    mats.steelMachined.metalness = 0.78;
    mats.steelMachined.roughness = 0.25;
    mats.steelMachined.envMapIntensity = 1.25;

    mats.emissiveAccent.color.set("#4a5cf0");
    mats.emissiveAccent.emissive.set("#5264ff");
    mats.emissiveAccent.emissiveIntensity = 1.85;

    mats.visorGlass.color.set("#0c0d1a");
    mats.visorGlass.metalness = 0.22;
    mats.visorGlass.roughness = 0.06;
    mats.visorGlass.opacity = 0.52;
    mats.visorGlass.envMapIntensity = 2.05;

    mats.shadowDisc.opacity = 0.42;

    lights.hemi.color.set("#ffffff");
    lights.hemi.groundColor.set("#c8c6e4");
    lights.hemi.intensity = 0.95;

    lights.key.color.set("#fffefb");
    lights.key.intensity = 1.65;

    lights.rim.color.set("#7c6cff");
    lights.rim.intensity = 1.95;

    lights.fill.color.set("#c9ceff");
    lights.fill.intensity = 0.75;

    lights.reactor.color.set("#4a5cf0");
    lights.reactor.intensity = 1.75;
  }

  mats.armorPrimary.needsUpdate = true;
}

/**
 * Next-gen Three.js WebGL 3D Sculpted Humanoid Mech ("Aegis").
 *
 * Stands firmly poised in place and ONLY waves its right forearm/hand from
 * the articulated mechanical elbow joint. 100% procedural PBR studio chrome
 * lighting with zero remote fetches (strict CSP compliant).
 */
export function AegisWebGL({
  className = "",
  onReady,
  onFallback,
  onContextLost,
  onContextRestored,
}: AegisWebGLProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cbRef = useRef({ onReady, onFallback, onContextLost, onContextRestored });
  cbRef.current = { onReady, onFallback, onContextLost, onContextRestored };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;

    const init = async () => {
      let THREE: ThreeMod;
      try {
        THREE = await import("three");
      } catch {
        if (!disposed) cbRef.current.onFallback?.();
        return;
      }
      if (disposed) return;

      let renderer: ThreeNS.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: true,
        });
      } catch {
        cbRef.current.onFallback?.();
        return;
      }

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      const pixelRatio = () => {
        const nav = navigator as Navigator & {
          deviceMemory?: number;
          connection?: { saveData?: boolean };
        };
        const constrained =
          window.matchMedia("(max-width: 767px)").matches ||
          (nav.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 4) ||
          (nav.deviceMemory !== undefined && nav.deviceMemory <= 4) ||
          nav.connection?.saveData === true;
        const cap = constrained ? 1.25 : 1.75;
        return Math.min(Math.max(window.devicePixelRatio || 1, 1), cap);
      };
      renderer.setPixelRatio(pixelRatio());
      renderer.setClearColor(0x000000, 0);

      const scene = new THREE.Scene();

      // Telephoto studio framing: Aegis (height ~3.88) fills ~89% of 3:4 canvas with zero clipping
      const camera = new THREE.PerspectiveCamera(28, 0.75, 0.5, 40);
      const BASE_CAM_Z = 8.75;
      const LOOK_X = 0.08;
      const LOOK_Y = 1.94;
      camera.position.set(LOOK_X, 1.98, BASE_CAM_Z);
      camera.lookAt(LOOK_X, LOOK_Y, 0);

      // Procedural studio softbox PMREM environment
      let envRT = createStudioEnvironment(THREE, renderer);
      scene.environment = envRT.texture;

      // Procedural in-memory textures (zero network, zero CSP issues)
      const brushedTex = createBrushedMetalTexture(THREE);
      const shadowTex = createContactShadowTexture(THREE);

      // Shared PBR + emissive material rig
      const mats: MaterialRig = {
        armorPrimary: new THREE.MeshPhysicalMaterial({
          color: "#d8dfe9",
          metalness: 0.78,
          roughness: 0.24,
          clearcoat: 0.16,
          clearcoatRoughness: 0.22,
          bumpMap: brushedTex,
          bumpScale: 0.007,
          roughnessMap: brushedTex,
          envMapIntensity: 1.55,
        }),
        armorTrim: new THREE.MeshStandardMaterial({
          color: "#b6c1d3",
          metalness: 0.85,
          roughness: 0.22,
          envMapIntensity: 1.65,
        }),
        endoDark: new THREE.MeshStandardMaterial({
          color: "#141820",
          metalness: 0.55,
          roughness: 0.38,
          envMapIntensity: 1.2,
        }),
        steelMachined: new THREE.MeshStandardMaterial({
          color: "#8f9aad",
          metalness: 0.88,
          roughness: 0.22,
          envMapIntensity: 1.55,
        }),
        emissiveAccent: new THREE.MeshStandardMaterial({
          color: "#eef4ff",
          emissive: "#dce8ff",
          emissiveIntensity: 2.0,
          roughness: 0.18,
          metalness: 0.1,
        }),
        emissiveCore: new THREE.MeshBasicMaterial({
          color: "#ffffff",
          toneMapped: false,
        }),
        cavityBlack: new THREE.MeshStandardMaterial({
          color: "#04060a",
          roughness: 0.92,
          metalness: 0.08,
        }),
        visorGlass: new THREE.MeshPhysicalMaterial({
          color: "#070a10",
          metalness: 0.26,
          roughness: 0.05,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
          envMapIntensity: 2.4,
        }),
        shadowDisc: new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.82,
        }),
      };

      // 3-point studio lighting + localized Arc Reactor glow
      const lights: LightRig = {
        hemi: new THREE.HemisphereLight("#dde6f6", "#141926", 0.75),
        key: new THREE.DirectionalLight("#ffffff", 1.85),
        rim: new THREE.DirectionalLight("#cfe2ff", 1.85),
        fill: new THREE.DirectionalLight("#9fb2d4", 0.65),
        reactor: new THREE.PointLight("#eef4ff", 1.55, 2.2, 2),
      };
      lights.key.position.set(-3.2, 5.2, 5.4);
      lights.rim.position.set(4.6, 3.6, -3.4);
      lights.fill.position.set(2.8, 0.8, 4.2);
      lights.reactor.position.set(0, 2.62, 0.56);

      scene.add(lights.hemi, lights.key, lights.rim, lights.fill, lights.reactor);

      // Build sculpted Aegis mech
      const { root, wavePivot, handPivot } = buildAegisMech(THREE, mats);
      scene.add(root);

      let isDark = document.documentElement.classList.contains("dark");
      let motionOff = document.documentElement.classList.contains("motion-off");
      let inView = true;
      let contextLost = false;
      let rafId = 0;
      let elapsed = 0;
      let lastTimestamp = 0;
      let readyFired = false;

      applyThemeRig(isDark, mats, lights);

      // Pointer-reactive studio key/rim light sweep (NEVER moves Aegis's body!)
      const pointerTarget = { x: 0, y: 0 };
      const pointerCurrent = { x: 0, y: 0 };
      const desktopHoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

      const onPointerMove = (e: PointerEvent) => {
        if (!desktopHoverQuery.matches || motionOff) return;
        const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
        pointerTarget.x = Math.max(-1, Math.min(1, nx));
        pointerTarget.y = Math.max(-1, Math.min(1, ny));
      };
      window.addEventListener("pointermove", onPointerMove, { passive: true });

      const updateLightsFromPointer = (lerpFactor: number) => {
        pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * lerpFactor;
        pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * lerpFactor;
        lights.key.position.set(
          -3.2 + pointerCurrent.x * 2.4,
          5.2 + pointerCurrent.y * 1.3,
          5.4,
        );
        lights.rim.position.set(
          4.6 - pointerCurrent.x * 2.1,
          3.6 - pointerCurrent.y * 1.1,
          -3.4,
        );
      };

      const applyWavePose = (timeSec: number, paused: boolean) => {
        if (paused) {
          wavePivot.rotation.z = BASE_WAVE_Z;
          handPivot.rotation.z = 0;
          return;
        }
        const phase = (timeSec % WAVE_CYCLE_SECONDS) / WAVE_CYCLE_SECONDS;
        if (phase < WAVE_ACTIVE_FRACTION) {
          const u = phase / WAVE_ACTIVE_FRACTION;
          const envelope = Math.pow(Math.sin(Math.PI * u), 1.35);
          const osc = Math.sin(4 * Math.PI * u);
          const oscLag = Math.sin(4 * Math.PI * u - 0.34);
          wavePivot.rotation.z = BASE_WAVE_Z - envelope * osc * WAVE_AMPLITUDE_Z;
          handPivot.rotation.z = -envelope * oscLag * WRIST_FLEX_AMPLITUDE_Z;
        } else {
          wavePivot.rotation.z = BASE_WAVE_Z;
          handPivot.rotation.z = 0;
        }
      };

      const renderFrame = () => {
        if (contextLost || disposed) return;
        renderer.render(scene, camera);
        if (!readyFired) {
          readyFired = true;
          cbRef.current.onReady?.();
        }
      };

      const resize = () => {
        const w = Math.max(1, Math.round(canvas.clientWidth));
        const h = Math.max(1, Math.round(canvas.clientHeight));
        renderer.setPixelRatio(pixelRatio());
        renderer.setSize(w, h, false);
        const aspect = w / h;
        camera.aspect = aspect;
        // Maintain safe horizontal clearance if container aspect narrows
        camera.position.z = aspect < 0.75 ? BASE_CAM_Z * (0.75 / Math.max(0.4, aspect)) : BASE_CAM_Z;
        camera.lookAt(LOOK_X, LOOK_Y, 0);
        camera.updateProjectionMatrix();
        if (motionOff) {
          applyWavePose(0, true);
          renderFrame();
        }
      };

      const stopLoop = () => {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      };

      const tick = (now: number) => {
        rafId = 0;
        if (disposed || motionOff || !inView || document.hidden || contextLost) return;

        if (lastTimestamp === 0) lastTimestamp = now;
        const dt = Math.min(0.05, Math.max(0, (now - lastTimestamp) / 1000));
        lastTimestamp = now;
        elapsed += dt;

        applyWavePose(elapsed, false);
        updateLightsFromPointer(0.08);
        renderFrame();

        rafId = requestAnimationFrame(tick);
      };

      const syncLoopState = () => {
        if (disposed || contextLost) {
          stopLoop();
          return;
        }
        if (motionOff) {
          stopLoop();
          pointerTarget.x = 0;
          pointerTarget.y = 0;
          updateLightsFromPointer(1);
          applyWavePose(0, true);
          renderFrame();
          return;
        }
        if (!inView || document.hidden) {
          stopLoop();
          return;
        }
        if (!rafId) {
          lastTimestamp = 0;
          rafId = requestAnimationFrame(tick);
        }
      };

      // Initial sizing & immediate first frame
      resize();
      applyWavePose(0, motionOff);
      renderFrame();

      const ro = new ResizeObserver(resize);
      ro.observe(canvas);

      const io = new IntersectionObserver(
        (entries) => {
          inView = entries[0]?.isIntersecting ?? true;
          syncLoopState();
        },
        { threshold: 0.01 },
      );
      io.observe(canvas);

      const onVisibility = () => syncLoopState();
      document.addEventListener("visibilitychange", onVisibility);

      // Observe dark mode + motion-off toggles on <html>
      const classObserver = new MutationObserver(() => {
        const nextDark = document.documentElement.classList.contains("dark");
        const nextMotionOff = document.documentElement.classList.contains("motion-off");
        let needsStaticRedraw = false;

        if (nextDark !== isDark) {
          isDark = nextDark;
          applyThemeRig(isDark, mats, lights);
          needsStaticRedraw = true;
        }
        if (nextMotionOff !== motionOff) {
          motionOff = nextMotionOff;
          syncLoopState();
          return;
        }
        if (needsStaticRedraw && motionOff) {
          renderFrame();
        }
      });
      classObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });

      // WebGL context loss / restoration resilience
      const onLost = (e: Event) => {
        e.preventDefault();
        contextLost = true;
        stopLoop();
        cbRef.current.onContextLost?.();
      };
      const onRestored = () => {
        contextLost = false;
        envRT.dispose();
        envRT = createStudioEnvironment(THREE, renderer);
        scene.environment = envRT.texture;
        brushedTex.needsUpdate = true;
        shadowTex.needsUpdate = true;
        applyThemeRig(isDark, mats, lights);
        resize();
        applyWavePose(elapsed, motionOff);
        renderFrame();
        syncLoopState();
        cbRef.current.onContextRestored?.();
      };
      canvas.addEventListener("webglcontextlost", onLost);
      canvas.addEventListener("webglcontextrestored", onRestored);

      syncLoopState();

      cleanup = () => {
        stopLoop();
        window.removeEventListener("pointermove", onPointerMove);
        document.removeEventListener("visibilitychange", onVisibility);
        canvas.removeEventListener("webglcontextlost", onLost);
        canvas.removeEventListener("webglcontextrestored", onRestored);
        ro.disconnect();
        io.disconnect();
        classObserver.disconnect();

        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
          }
        });
        mats.armorPrimary.dispose();
        mats.armorTrim.dispose();
        mats.endoDark.dispose();
        mats.steelMachined.dispose();
        mats.emissiveAccent.dispose();
        mats.emissiveCore.dispose();
        mats.cavityBlack.dispose();
        mats.visorGlass.dispose();
        mats.shadowDisc.dispose();

        brushedTex.dispose();
        shadowTex.dispose();
        envRT.dispose();
        renderer.dispose();
      };
    };

    void init();

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
