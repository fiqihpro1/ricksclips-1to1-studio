/**
 * Studio v13.0 TRUE 2-PASS FILM HYBRID — Pass 2: Native 1080x1920 Transparent RGBA @ 30 FPS!
 *
 * Replaces the blurry 5x2 Cycles atlas (`113px` crops smeared by OptiX AI denoiser) with:
 * - Full-resolution native `1080x1920` vector-crisp Three.js characters + held props (NO denoiser!).
 * - Exact 1:1 perspective camera projection mirrored from Blender's `_v13_scene_motion.json`.
 * - Lightweight invisible WebGL depth-occluders (`colorWrite: false, depthWrite: true`) for
 *   Jersey barriers, buckled bridge deck, walkways, work cones, and Ferrari/Taxi lower hulls.
 * - ALL held props gripped directly inside Three.js: industrial sparking concrete saw + dust puffs,
 *   `-99 IQ` / `0/10` paddles, grocery basket, ice cream cone, reporter mic, shoulder TV camera,
 *   wrench, laser thermometer (`45°C`), and flying Bos CEO red sunglasses on buckle pop!
 * - Unique asymmetric expressions per character (ZERO cloned shock faces!).
 */
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  attachCustomPropToHand,
  attachPrecisionGrip,
  buildScorecardPaddle,
  buildWardrobeCharacter,
  D_SCALE,
  evalAutoActing,
  evalGroundedLocomotion,
  evalNarrationChoreography,
  evalSquashStretch,
} from "../kit";
import { bevelBox } from "../../kit/world/clutter";
import { disposeCharacter, type Env } from "../../kit/character/build";
import type { Joints } from "../../kit/character/skeleton";
import {
  F_BOSS_MOCK_0,
  F_BOSS_MOCK_1,
  F_BOSS_SHOCK_0,
  F_BOSS_SHOCK_1,
  F_BUCKLE_POP,
  F_COMB_0,
  F_ENG_REPLY_0,
  F_ENG_REPLY_1,
  F_FINALE_0,
  F_HEATWAVE_0,
  F_LOOP_0,
  F_SEAMLESS_0,
  F_WALKWAY_0,
  F_XRAY_0,
  FPS,
  FRAMES,
  HEIGHT,
  WIDTH,
  WORDS,
} from "../../episodes/kenapa_jembatan_melengkung_panas/layout";
import rawMotion from "../../episodes/kenapa_jembatan_melengkung_panas/out/_v13_scene_motion.json";

export const V13_WIDTH = WIDTH;
export const V13_HEIGHT = HEIGHT;
export const V13_FPS = FPS;
export const V13_FRAMES = FRAMES;

// Exact dedicated thumbnail camera shared with Blender Pass 1 (`_thumb_world_v13.png`)!
export const THUMB_CAM_BLENDER = {
  pos: [1.45, -3.28, 1.32] as [number, number, number],
  tgt: [-0.18, -1.48, 0.85] as [number, number, number],
  vfov: 58.0,
};

interface MotionFrame {
  f: number;
  cpos: [number, number, number];
  ctgt: [number, number, number];
  vfov: number;
  rollDeg?: number;
  deck0: number;
  redX: number;
  redZ: number;
  redPitch: number;
  showRed: boolean;
  taxiX: number;
  taxiZ: number;
  taxiPitch: number;
  tireBumpZ: number;
  nenekX: number;
  bocahX: number;
  isWalking: boolean;
  inWork: boolean;
}

const MOTION = rawMotion as unknown as {
  walkwayZ: number;
  actors: {
    engWorkXY: [number, number];
    engSafeXY: [number, number];
    bosXY: [number, number];
    repXY: [number, number];
    cammanXY: [number, number];
    spotXY: [number, number];
    polXY: [number, number];
  };
  data: MotionFrame[];
};

/** Exact proper right-handed rotation: Blender Z-up `(bx, by, bz)` -> Three.js Y-up `(bx, bz, -by)`. */
function b2t(bx: number, by: number, bz: number): [number, number, number] {
  return [bx, bz, -by];
}

function evalDeckZ(x: number, deck0: number): number {
  const arch = 0.16 * Math.exp(-(x * x) / (28.0 * 28.0));
  const buckleAmp = Math.max(0, deck0 - 0.16);
  return arch + buckleAmp * Math.exp(-(x * x) / (2.5 * 2.5));
}

function makeOccluderMat(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: true,
    depthTest: true,
    side: THREE.DoubleSide,
  });
}

function buildDepthOccluders(row: MotionFrame, occMat: THREE.MeshBasicMaterial): THREE.Group {
  const g = new THREE.Group();
  g.name = "v13_depth_occluders";

  // 1. North & South Concrete Jersey Barriers (exact match to Blender `Barrier_±1_*` @ y=±3.88, z=0.12..0.98)
  const barGeo = new THREE.BoxGeometry(78, 0.86, 0.54);
  for (const sgn of [-1, 1]) {
    const m = new THREE.Mesh(barGeo, occMat);
    m.position.set(...b2t(0, sgn * 3.88, 0.12 + 0.43));
    m.renderOrder = -10;
    g.add(m);
  }

  // 2. North & South Brick Walkways (top @ z = 0.18)
  const walkGeo = new THREE.BoxGeometry(88, 0.32, 2.25);
  for (const sgn of [-1, 1]) {
    const m = new THREE.Mesh(walkGeo, occMat);
    m.position.set(...b2t(0, sgn * 5.02, MOTION.walkwayZ - 0.16));
    m.renderOrder = -10;
    g.add(m);
  }

  // 3. Deforming Bridge Asphalt Deck (occludes characters/tires behind the +1.18m buckle peak!)
  const deckGeo = new THREE.PlaneGeometry(86, 7.6, 72, 4);
  deckGeo.rotateX(-Math.PI / 2);
  const posAttr = deckGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    posAttr.setY(i, evalDeckZ(vx, row.deck0) - 0.01);
  }
  const deckMesh = new THREE.Mesh(deckGeo, occMat);
  deckMesh.renderOrder = -10;
  g.add(deckMesh);

  // 4. Work Zone Cones (match `bridge_photoreal_v11.py` when `row.inWork` is true)
  if (row.inWork) {
    const coneGeo = new THREE.ConeGeometry(0.20, 0.62, 12);
    for (const [cx, cy] of [[-3.2, -0.45], [-1.7, -0.45], [0.85, -1.15], [2.2, -0.45], [-2.1, -2.55]]) {
      const cm = new THREE.Mesh(coneGeo, occMat);
      const cz = evalDeckZ(cx, row.deck0);
      cm.position.set(...b2t(cx, cy, cz + 0.31));
      cm.renderOrder = -10;
      g.add(cm);
    }
  }

  // 5. Red Sedan (Ferrari 458 Spider — OPEN TOP, door beltline height 0.84m hides lower torso/hands cleanly!)
  if (row.showRed) {
    const car = new THREE.Group();
    car.position.set(...b2t(row.redX, -1.85, row.redZ));
    car.rotation.z = row.redPitch;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(4.40, 0.84, 1.94), occMat);
    lower.position.set(0, 0.42, 0);
    lower.renderOrder = -10;
    car.add(lower);
    g.add(car);
  }

  // 6. Yellow Taxi (CarConcept) Lower Hull + Sloped Fastback Roof Cap Depth Shell (blocks hat poking through side/rear!)
  const taxi = new THREE.Group();
  taxi.position.set(...b2t(row.taxiX, 1.85, row.taxiZ));
  taxi.rotation.y = Math.PI;
  taxi.rotation.z = row.taxiPitch; // R_y(PI) @ R_z(+pitch) lifts -X front bumper UP when climbing!
  const tLower = new THREE.Mesh(new THREE.BoxGeometry(4.52, 1.06, 2.02), occMat);
  tLower.position.set(0, 0.53, 0);
  tLower.renderOrder = -10;
  const tRoof = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.34, 1.78), occMat);
  tRoof.position.set(-0.18, 1.28, 0);
  tRoof.renderOrder = -10;
  const tRear = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.56, 1.88), occMat);
  tRear.position.set(-1.12, 1.06, 0);
  tRear.renderOrder = -10;
  taxi.add(tLower, tRoof, tRear);
  g.add(taxi);

  return g;
}

/** Crisp industrial Stihl-style concrete cut-off saw — origin (0,0,0) IS exact rear trigger grip for 0mm hand lock! */
function buildConcreteSawProp(frame: number, intensity = 1.0): THREE.Group {
  const g = new THREE.Group();
  g.name = "v13_concrete_saw";
  const orgM = new THREE.MeshStandardMaterial({ color: "#ea580c", roughness: 0.35, metalness: 0.12 });
  const darkM = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.45, metalness: 0.65 });
  const guardM = new THREE.MeshStandardMaterial({ color: "#64748b", roughness: 0.32, metalness: 0.78 });
  const bladeM = new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.20, metalness: 0.90 });
  const segM = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.35, metalness: 0.85 });
  const boltM = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.25, metalness: 0.85 });
  const inkM = new THREE.MeshBasicMaterial({ color: "#18111c", side: THREE.BackSide });

  const addInked = (geo: THREE.BufferGeometry, mat: THREE.Material, px: number, py: number, pz: number, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(px, py, pz);
    m.rotation.set(rx, ry, rz);
    const h = new THREE.Mesh(geo, inkM);
    h.scale.setScalar(1.09);
    m.add(h);
    g.add(m);
    return m;
  };

  // Exact rear trigger grip centered at (0, 0, 0) so right hand fist wraps straight around it!
  addInked(bevelBox(0.18, 0.046, 0.046, 0.012), darkM, 0.0, 0.0, 0.0);
  // Motor body forward of rear grip
  addInked(bevelBox(0.32, 0.22, 0.18, 0.03), orgM, 0.22, -0.01, 0.0);
  addInked(bevelBox(0.20, 0.12, 0.19, 0.02), darkM, 0.18, 0.05, 0.0);
  // Top loop wrap handle (exact target for left hand fist!)
  addInked(new THREE.TorusGeometry(0.115, 0.020, 8, 16, Math.PI), darkM, 0.28, 0.09, 0.0, 0, Math.PI / 2, 0);
  // Blade boom arm + top-left protective guard (leaves lower-right 12-tooth spinning diamond blade 100% EXPOSED!)
  addInked(bevelBox(0.48, 0.075, 0.055, 0.014), darkM, 0.56, -0.05, 0.0);
  // Open-ended arc guard curving strictly over TOP-LEFT half of blade (never hiding spinning teeth!)
  const guardArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.245, 0.036, 8, 18, Math.PI * 0.88),
    guardM
  );
  guardArc.position.set(0.78, -0.10, 0.0);
  guardArc.rotation.z = Math.PI * 0.38;
  g.add(guardArc);

  const spinGrp = new THREE.Group();
  spinGrp.position.set(0.78, -0.10, 0.0);
  spinGrp.rotation.z = -frame * 2.35; // High-speed forward cutting spin!
  const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.222, 0.222, 0.015, 36).rotateX(Math.PI / 2), bladeM);
  spinGrp.add(blade);
  // 12 radial alternating diamond notch teeth so blade rotation reads unmistakably on every frame!
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tBar = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.020, 0.024), i % 2 === 0 ? segM : boltM);
    tBar.position.set(Math.cos(a) * 0.165, Math.sin(a) * 0.165, 0.0);
    tBar.rotation.z = a;
    spinGrp.add(tBar);
  }
  const arbor = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.032, 6).rotateX(Math.PI / 2), boltM);
  spinGrp.add(arbor);
  // 2 translucent curved spinning motion-blur arcs (classic @RicksClips3000 fast-spin readability!)
  for (const angOff of [0, Math.PI]) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.188, 0.018, 4, 14, Math.PI * 0.62),
      new THREE.MeshBasicMaterial({ color: "#f8fafc", transparent: true, opacity: 0.42, toneMapped: false, side: THREE.DoubleSide })
    );
    arc.position.z = 0.014;
    arc.rotation.z = angOff;
    spinGrp.add(arc);
    const arcB = arc.clone();
    arcB.position.z = -0.014;
    spinGrp.add(arcB);
  }
  g.add(spinGrp);

  // Studio v13.2 Fiery Tangential Spark Burst + Tiny Asphalt Chip Flecks directly from blade–slot contact!
  const coreGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 10, 8),
    new THREE.MeshBasicMaterial({ color: "#fef9c3", transparent: true, opacity: 0.62, toneMapped: false })
  );
  coreGlow.position.set(0.78, -0.27, 0.0);
  g.add(coreGlow);
  const spCount = Math.round(46 * intensity);
  for (let i = 0; i < spCount; i++) {
    const seed = (frame * 19.7 + i * 37.3) % 1000;
    const t = ((frame * 0.28 + i * 0.085) % 1.0);
    const spreadAng = 0.06 + ((seed % 100) / 100) * 1.18;
    const r = 0.04 + t * (0.90 + (i % 5) * 0.14);
    const sx = 0.78 - Math.cos(spreadAng) * r;
    const sy = -0.27 + Math.sin(spreadAng) * r * 0.90 - t * t * 0.25;
    const sz = (((seed * 7) % 100) / 100 - 0.5) * 0.28;
    const len = 0.10 + (1 - t) * 0.15;
    const col = i % 4 === 0 ? "#ffffff" : i % 4 === 1 ? "#fef08a" : i % 4 === 2 ? "#facc15" : "#f97316";
    const sp = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.011 * (1 - t * 0.32), len, 3, 6).rotateZ(Math.PI * 0.5 - spreadAng),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: Math.max(0.28, 1.0 - t * 0.72), toneMapped: false })
    );
    sp.position.set(sx, sy, sz);
    g.add(sp);
  }
  const chipM = new THREE.MeshBasicMaterial({ color: "#334155" });
  for (let i = 0; i < 8; i++) {
    const t = ((frame * 0.19 + i * 0.13) % 1.0);
    const ang = 0.20 + (i % 4) * 0.24;
    const r = 0.08 + t * 0.78;
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.022, 0.022), chipM);
    ch.position.set(0.78 - Math.cos(ang) * r, -0.26 + Math.sin(ang) * r * 0.72 - t * t * 0.38, ((i % 3) - 1) * 0.08);
    ch.rotation.set(t * 7 + i, t * 5, t * 9);
    g.add(ch);
  }
  return g;
}

/** Ultra-lightweight ambient soaring V-wing birds (0.00s Blender cost, pure @RicksClips3000 sky life!). */
function buildAmbientBirds(frame: number): THREE.Group {
  const g = new THREE.Group();
  g.name = "v13_2_ambient_birds";
  const birdM = new THREE.MeshBasicMaterial({ color: "#2b3042", side: THREE.DoubleSide });
  const specs = [
    { x0: -18, y0: 9.5, z0: -26, vx: 0.11, ph: 0.0, sc: 0.85 },
    { x0: -14, y0: 10.6, z0: -32, vx: 0.10, ph: 1.4, sc: 0.72 },
    { x0: -24, y0: 8.8, z0: -22, vx: 0.13, ph: 2.8, sc: 0.65 },
    { x0: 12, y0: 11.2, z0: -35, vx: -0.09, ph: 4.1, sc: 0.78 },
    { x0: 6, y0: 9.2, z0: -28, vx: -0.11, ph: 5.2, sc: 0.68 },
    { x0: -4, y0: 12.0, z0: -42, vx: 0.08, ph: 0.9, sc: 0.60 },
  ];
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.08, 0.48, 0.06, -0.08, 0, 0, -0.14], 3));
  wingGeo.computeVertexNormals();
  for (const b of specs) {
    const grp = new THREE.Group();
    const wrapX = ((b.x0 + frame * b.vx + 28) % 56) - 28;
    const flap = Math.sin(frame * 0.44 + b.ph) * 0.58;
    grp.position.set(wrapX, b.y0 + Math.sin(frame * 0.07 + b.ph) * 0.55, b.z0);
    grp.rotation.y = b.vx >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    grp.scale.setScalar(b.sc);
    const wR = new THREE.Mesh(wingGeo, birdM);
    wR.rotation.z = flap;
    const wL = new THREE.Mesh(wingGeo, birdM);
    wL.scale.x = -1;
    wL.rotation.z = -flap;
    grp.add(wR, wL);
    g.add(grp);
  }
  return g;
}

/** Tiny drifting sunlit leaves/butterflies & rising heat-shimmer wisps above sizzling 45°C asphalt! */
function buildDriftingMicroLife(frame: number, isHeat: boolean): THREE.Group {
  const g = new THREE.Group();
  g.name = "v13_2_micro_life";
  const leafCols = ["#84cc16", "#facc15", "#4ade80", "#f59e0b"];
  const leafGeo = new THREE.PlaneGeometry(0.11, 0.055);
  for (let i = 0; i < 12; i++) {
    const m = new THREE.MeshBasicMaterial({ color: leafCols[i % leafCols.length], side: THREE.DoubleSide });
    const leaf = new THREE.Mesh(leafGeo, m);
    const ph = i * 1.73;
    const lx = ((i * 2.3 + frame * 0.025 + Math.sin(frame * 0.05 + ph) * 0.45 + 14) % 28) - 14;
    const ly = 0.8 + ((3.8 - (frame * 0.012 + i * 0.5)) % 3.6 + 3.6) % 3.6;
    const lz = (i % 2 === 0 ? 1 : -1) * (4.6 + (i % 4) * 0.85);
    leaf.position.set(lx, ly, lz);
    leaf.rotation.set(frame * 0.08 + ph, frame * 0.11 + ph * 0.7, Math.sin(frame * 0.14 + ph) * 1.2);
    g.add(leaf);
  }
  if (isHeat) {
    const wispM = new THREE.MeshBasicMaterial({ color: "#fef3c7", transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
    for (let i = 0; i < 8; i++) {
      const t = ((frame * 0.035 + i * 0.125) % 1.0);
      const wx = -3.8 + i * 1.08 + Math.sin(frame * 0.18 + i) * 0.16;
      const wy = 0.35 + t * 2.1;
      const wisp = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.95), wispM);
      wisp.position.set(wx, wy, 0.6 + (i % 3) * 0.8);
      wisp.rotation.z = Math.sin(frame * 0.15 + i) * 0.14;
      g.add(wisp);
    }
  }
  return g;
}

/**
 * Studio v15.0 2D Hand-Drawn-Style Cartoon Impact VFX (Pierrick Picaut 2D-in-3D energy!):
 * - Radial inked comic impact burst spikes + expanding dust cloud puffs on bridge buckle snap (f=772..794)
 * - Directional tire dust trails kicking back behind Ferrari wheels on steel expansion comb "JE-DUG!" (f=1136..1172)
 */
function buildCartoonImpactFX(frame: number, row: MotionFrame): THREE.Group {
  const g = new THREE.Group();
  g.name = "v15_2d_cartoon_impact_fx";

  // 1. Bridge Buckle Snap Comic Burst & Ring Dust (f=772..794)
  if (frame >= F_BUCKLE_POP && frame < F_BUCKLE_POP + 24) {
    const dt = (frame - F_BUCKLE_POP) / 24.0;
    const [cx, cy, cz] = b2t(0.0, -0.45, row.deck0 + 0.12);
    const burst = new THREE.Group();
    burst.position.set(cx, cy, cz);
    // Crisp radial comic action spikes (fading fast in first 12 frames)
    if (dt < 0.55) {
      const k = 1.0 - dt / 0.55;
      const rayM = new THREE.MeshBasicMaterial({ color: "#fef08a", transparent: true, opacity: 0.92 * k, toneMapped: false });
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI - 0.15;
        const dist = 0.55 + dt * 3.1;
        const len = (0.38 + (i % 3) * 0.18) * (0.45 + 0.55 * k);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.065 * k, len, 5), rayM);
        cone.position.set(Math.cos(ang) * dist, Math.sin(ang) * dist * 0.92, ((i % 3) - 1) * 0.25);
        cone.rotation.z = ang - Math.PI * 0.5;
        burst.add(cone);
      }
    }
    // Expanding cartoon dust puff blobs with matching fading soft outline (ZERO opaque dark hull after fade!)
    const puffOp = Math.max(0.0, (1.0 - dt) * (1.0 - dt) * 0.82);
    if (puffOp > 0.04) {
      const puffM = new THREE.MeshBasicMaterial({ color: "#f1ece2", transparent: true, opacity: puffOp, depthWrite: false, toneMapped: false });
      const puffRimM = new THREE.MeshBasicMaterial({ color: "#4a3f4d", transparent: true, opacity: puffOp * 0.65, side: THREE.BackSide, depthWrite: false, toneMapped: false });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.3;
        const r = 0.32 + dt * (1.65 + (i % 3) * 0.28);
        const sc = (0.16 + dt * 0.22) * (1.0 - dt * 0.45);
        const pf = new THREE.Mesh(new THREE.IcosahedronGeometry(sc, 1), puffM);
        pf.position.set(Math.cos(a) * r, 0.16 + dt * 0.65 + (i % 2) * 0.14, Math.sin(a) * r * 0.55);
        const pfH = new THREE.Mesh(new THREE.IcosahedronGeometry(sc * 1.09, 1), puffRimM);
        pf.add(pfH);
        burst.add(pf);
      }
    }
    g.add(burst);
  }

  // 2. Tire "JE-DUG!" Directional Dust Trails behind Ferrari wheels crossing steel comb (f=1136..1174)
  for (const hitF of [1138, 1159]) {
    if (frame >= hitF && frame < hitF + 16) {
      const dt = (frame - hitF) / 16.0;
      const [wx, wy, wz] = b2t(row.redX - (hitF === 1138 ? -1.15 : 1.25), -1.85, row.redZ + 0.18);
      const dustM = new THREE.MeshBasicMaterial({ color: "#e8e3d9", transparent: true, opacity: Math.max(0.0, (1.0 - dt) * 0.78), toneMapped: false });
      for (let i = 0; i < 5; i++) {
        const sc = (0.10 + dt * 0.15) * (1.0 - i * 0.12);
        const pf = new THREE.Mesh(new THREE.IcosahedronGeometry(sc, 1), dustM);
        pf.position.set(wx - dt * (0.95 + i * 0.22), wy + 0.08 + dt * (0.28 + i * 0.06), wz + ((i % 3) - 1) * 0.18);
        g.add(pf);
      }
      if (dt < 0.40) {
        const k = 1.0 - dt / 0.40;
        const popM = new THREE.MeshBasicMaterial({ color: "#facc15", transparent: true, opacity: 0.88 * k, toneMapped: false });
        for (let i = 0; i < 4; i++) {
          const ang = 0.4 + i * 0.55;
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.032 * k, 0.22 * k, 4), popM);
          sp.position.set(wx + Math.cos(ang) * (0.22 + dt * 0.65), wy + 0.12 + Math.sin(ang) * (0.22 + dt * 0.55), wz - 0.52);
          sp.rotation.z = ang - Math.PI * 0.5;
          g.add(sp);
        }
      }
    }
  }
  return g;
}

function buildGroceryBasket(): THREE.Group {
  const g = new THREE.Group();
  const wickerM = new THREE.MeshStandardMaterial({ color: "#c28848", roughness: 0.85 });
  const breadM = new THREE.MeshStandardMaterial({ color: "#d99b42", roughness: 0.78 });
  const appleM = new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.55 });
  const body = new THREE.Mesh(bevelBox(0.32, 0.22, 0.24, 0.03), wickerM);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 8, 16, Math.PI), wickerM);
  handle.position.set(0, 0.11, 0);
  const baguette = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.24, 6, 10), breadM);
  baguette.position.set(-0.07, 0.14, 0);
  baguette.rotation.z = 0.42;
  const apple = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), appleM);
  apple.position.set(0.07, 0.12, 0.02);
  g.add(body, handle, baguette, apple);
  return g;
}

function buildIceCreamCone(): THREE.Group {
  const g = new THREE.Group();
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.075, 0.22, 12).rotateX(Math.PI),
    new THREE.MeshStandardMaterial({ color: "#d99b42", roughness: 0.82 })
  );
  cone.position.y = 0.06;
  const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), new THREE.MeshStandardMaterial({ color: "#f9a8d4", roughness: 0.45 }));
  s1.position.y = 0.19;
  const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), new THREE.MeshStandardMaterial({ color: "#fef9c3", roughness: 0.45 }));
  s2.position.y = 0.28;
  g.add(cone, s1, s2);
  return g;
}

function buildLaserThermometer(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(bevelBox(0.09, 0.14, 0.22, 0.02), new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.45 }));
  const grip = new THREE.Mesh(bevelBox(0.07, 0.16, 0.08, 0.015), new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.6 }));
  grip.position.set(0, -0.1, -0.05);
  const cv = document.createElement("canvas");
  cv.width = 128; cv.height = 96;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#18181b"; ctx.fillRect(0, 0, 128, 96);
  ctx.fillStyle = "#ef4444"; ctx.font = "bold 46px sans-serif"; ctx.textAlign = "center"; ctx.fillText("45°C", 64, 62);
  const tex = new THREE.CanvasTexture(cv);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.058), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  screen.position.set(0, 0.02, -0.114);
  screen.rotation.y = Math.PI;
  g.add(body, grip, screen);
  return g;
}

function buildReporterMic(): THREE.Group {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.24, 12), new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.5 }));
  handle.position.y = 0.04;
  const cube = new THREE.Mesh(bevelBox(0.068, 0.068, 0.068, 0.01), new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.5 }));
  cube.position.y = 0.10;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.050, 14, 12), new THREE.MeshStandardMaterial({ color: "#18181b", roughness: 0.85 }));
  head.position.y = 0.19;
  g.add(handle, cube, head);
  return g;
}

function buildShoulderTVCamera(): THREE.Group {
  const g = new THREE.Group();
  // Contrasting slate-gray broadcast body + crisp silver lens ring so camera NEVER vanishes against dark clothing!
  const bodyM = new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.42, metalness: 0.45 });
  const trimM = new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.28, metalness: 0.80 });
  const lensM = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.12, metalness: 0.85 });
  const recM = new THREE.MeshBasicMaterial({ color: "#ef4444", toneMapped: false });
  const inkM = new THREE.MeshBasicMaterial({ color: "#18111c", side: THREE.BackSide });
  const bodyGeo = bevelBox(0.22, 0.22, 0.44, 0.03);
  const body = new THREE.Mesh(bodyGeo, bodyM);
  const hull = new THREE.Mesh(bodyGeo, inkM);
  hull.scale.setScalar(1.09);
  body.add(hull);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.095, 0.05, 16).rotateX(Math.PI * 0.5), trimM);
  ring.position.set(0, 0.0, 0.36);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.088, 0.22, 16).rotateX(Math.PI * 0.5), lensM);
  lens.position.set(0, 0.0, 0.27);
  const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.26, 10).rotateX(Math.PI * 0.5), trimM);
  mic.position.set(0.06, 0.16, 0.16);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 8), recM);
  led.position.set(-0.08, 0.09, 0.23);
  g.add(body, ring, lens, mic, led);
  return g;
}

function buildFlyingShades(): THREE.Group {
  const g = new THREE.Group();
  const frameM = new THREE.MeshBasicMaterial({ color: "#18111c" });
  const lensM = new THREE.MeshBasicMaterial({ color: "#ea4d6d", toneMapped: false });
  for (const sx of [-0.075, 0.075]) {
    const f = new THREE.Mesh(bevelBox(0.11, 0.075, 0.018, 0.012), frameM);
    f.position.x = sx;
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.052), lensM);
    l.position.set(sx, 0, 0.011);
    g.add(f, l);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.014, 0.014), frameM);
  g.add(bridge);
  return g;
}

const HybridV13Scene: React.FC<{ isThumb?: boolean }> = ({ isThumb = false }) => {
  const rawFrame = useCurrentFrame();
  const globalF = isThumb ? 12 : rawFrame;
  const { scene, camera, gl } = useThree();

  useLayoutEffect(() => {
    gl.setClearColor(0x000000, 0);
    gl.localClippingEnabled = true;

    const row = MOTION.data[Math.min(MOTION.data.length - 1, Math.max(0, globalF))];
    const cpos = isThumb ? THUMB_CAM_BLENDER.pos : row.cpos;
    const ctgt = isThumb ? THUMB_CAM_BLENDER.tgt : row.ctgt;
    const vfov = isThumb ? THUMB_CAM_BLENDER.vfov : row.vfov;
    const rollDeg = isThumb ? 0 : (row.rollDeg ?? 0);

    const pCam = camera as THREE.PerspectiveCamera;
    pCam.fov = vfov;
    pCam.aspect = V13_WIDTH / V13_HEIGHT;
    pCam.near = 0.1;
    pCam.far = 600;
    pCam.position.set(...b2t(cpos[0], cpos[1], cpos[2]));
    pCam.up.set(0, 1, 0);
    pCam.lookAt(...b2t(ctgt[0], ctgt[1], ctgt[2]));
    if (Math.abs(rollDeg) > 1e-4) {
      pCam.rotateZ(THREE.MathUtils.degToRad(rollDeg));
    }
    pCam.updateProjectionMatrix();
    pCam.updateMatrixWorld();

    const f = globalF >= F_LOOP_0 ? 0 : globalF;
    const inWork = isThumb ? true : row.inWork;
    const isHeat = !isThumb && f >= F_HEATWAVE_0 && f < F_XRAY_0;
    const isBuckle = !isThumb && f >= F_BUCKLE_POP && f < F_XRAY_0;
    const isBosMock = !isThumb && f >= F_BOSS_MOCK_0 && f < F_SEAMLESS_0;
    const isBosHumbled = !isThumb && f >= F_ENG_REPLY_0 && globalF < F_LOOP_0;

    const root = new THREE.Group();
    root.name = isThumb ? "v13_thumb_actors" : "v13_actors_1080p";

    // Crisp warm studio fill matching Cycles PureSky daylight for held 3D props
    const amb = new THREE.AmbientLight("#fffdf8", isHeat ? 1.25 : 1.15);
    const key = new THREE.DirectionalLight(isHeat ? "#ffecd2" : "#fff8ec", isHeat ? 1.85 : 1.55);
    key.position.set(10, 18, 12);
    const rim = new THREE.DirectionalLight("#dbeafe", 0.65);
    rim.position.set(-10, 8, -8);
    root.add(amb, key, rim);

    // Lightweight Pass-2 ambient wildlife, drifting leaves, heat wisps & 2D cartoon impact VFX (0.00s Blender cost!)
    if (!isThumb) {
      root.add(buildAmbientBirds(globalF));
      root.add(buildDriftingMicroLife(globalF, isHeat));
      root.add(buildCartoonImpactFX(globalF, row));
    }

    // Invisible WebGL Z-buffer depth occluders (exact match to Blender world!)
    const occMat = makeOccluderMat();
    if (!isThumb) {
      root.add(buildDepthOccluders(row, occMat));
    }

    const disposables: THREE.Object3D[] = [];
    const camInD: [number, number, number] = [
      pCam.position.x / D_SCALE,
      pCam.position.y / D_SCALE,
      pCam.position.z / D_SCALE,
    ];
    const sharedEnv: Env = {
      cam: camInD,
      light: isHeat ? [0.55, 0.72, 0.42] : [0.45, 0.78, 0.48],
      ground: 0,
      shadowStrength: 0, // Blender Cycles ShadowProxy renders real ray-traced ground shadows!
      site: {
        color: isHeat ? "#fff0da" : "#fffdf9",
        ambient: isHeat ? "#e2d5dc" : "#dcd8ea",
      },
    };

    // Studio v14.1 Pass-2 Frustum Culling: skip actors completely outside/behind padded camera cone!
    const frustum = new THREE.Frustum();
    const viewProj = new THREE.Matrix4().multiplyMatrices(pCam.projectionMatrix, pCam.matrixWorldInverse);
    frustum.setFromProjectionMatrix(viewProj);
    const tmpSphere = new THREE.Sphere();

    const tmpBox = new THREE.Box3();
    const mount = (builtGroup: THREE.Group, extraObj?: THREE.Object3D) => {
      const holder = new THREE.Group();
      holder.scale.setScalar(D_SCALE);
      holder.add(builtGroup);
      holder.updateMatrixWorld(true);
      // Use exact true world-space Box3 (never assume builtGroup.position == worldPos!)
      tmpBox.setFromObject(holder);
      if (!tmpBox.isEmpty()) {
        tmpBox.getBoundingSphere(tmpSphere);
        tmpSphere.radius += 1.6; // Generous pad for hats, held saw/paddles, sparks & Dutch tilts
      }
      const inView = isThumb || tmpBox.isEmpty() || frustum.intersectsSphere(tmpSphere);
      holder.visible = inView;
      if (extraObj) extraObj.visible = inView;
      root.add(holder);
      if (extraObj) root.add(extraObj);
      disposables.push(builtGroup);
    };

    // --- 30 FPS Fluid Choreography synced to words.json ---
    const engCh = evalNarrationChoreography(
      f,
      [
        { f0: 0, clip: "pull_tug", mood: "explain", lean: [0.05, 0.14] },
        { f0: F_SEAMLESS_0, clip: "hand_on_hips", mood: "skeptical", lean: [0.02, 0.03] },
        { f0: F_HEATWAVE_0, clip: "point_explain", mood: "shock", lean: [0.04, 0.08] },
        { f0: F_ENG_REPLY_0, clip: "point_explain", mood: "wink", speaking: true, lean: [0.05, 0.06] },
        { f0: F_FINALE_0, clip: "wave_hi", mood: "happy_eyes", lean: [0.04, 0.04] },
      ],
      { blendFrames: 5 }
    );
    const bosCh = evalNarrationChoreography(
      f,
      [
        { f0: 0, clip: "arms_crossed_smug", mood: "skeptical", lean: [0.03, 0.03] },
        { f0: F_BOSS_MOCK_0, clip: "laugh", mood: "laugh", speaking: true, lean: [-0.04, 0.06] },
        { f0: F_SEAMLESS_0, clip: "hand_on_hips", mood: "smug", lean: [0.04, 0.04] },
        { f0: F_BUCKLE_POP, clip: "shock", mood: "bugged", lean: [-0.10, 0.10] },
        { f0: F_BOSS_SHOCK_0, clip: "shock", mood: "panic", speaking: true, lean: [-0.08, 0.10] },
        { f0: F_ENG_REPLY_0, clip: "cower_duck", mood: "thinking", lean: [0.02, 0.08] },
      ],
      { blendFrames: 5 }
    );
    const grandmaCh = evalNarrationChoreography(
      f,
      [
        { f0: 0, clip: "idle_chill", mood: "happy", lean: [0.02, 0.02] },
        { f0: F_WALKWAY_0 - 15, clip: "walk_cycle", mood: "happy_eyes", lean: [0.03, 0.04] },
        { f0: F_HEATWAVE_0, clip: "hand_on_hips", mood: "thinking", lean: [-0.02, 0.04] },
        { f0: F_BUCKLE_POP, clip: "shock", mood: "shock", lean: [-0.08, 0.08] },
        { f0: F_COMB_0, clip: "wave_hi", mood: "happy_eyes", lean: [0.03, 0.04] },
      ],
      { blendFrames: 5 }
    );

    const engAct = evalAutoActing({ role: "lead", personality: "calm_engineer", frame: f, fps: FPS, seed: 1, words: WORDS, speakingRanges: [[F_ENG_REPLY_0, F_ENG_REPLY_1]], naturalLife: true, beats: engCh.beats });
    const bosAct = evalAutoActing({ role: "secondary", personality: "cocky_boss", frame: f, fps: FPS, seed: 2, words: WORDS, speakingRanges: [[F_BOSS_MOCK_0, F_BOSS_MOCK_1], [F_BOSS_SHOCK_0, F_BOSS_SHOCK_1]], naturalLife: true, reactionLagF: 2, beats: bosCh.beats });
    const grandmaAct = evalAutoActing({ role: "secondary", personality: "calm_engineer", frame: f, fps: FPS, seed: 3, words: WORDS, naturalLife: true, beats: grandmaCh.beats });
    const repAct = evalAutoActing({ role: "secondary", personality: "hyper_bystander", frame: f, fps: FPS, seed: 5, words: WORDS, naturalLife: true, beats: [{ f0: 0, mood: "explain" }, { f0: F_BUCKLE_POP, mood: "shock" }, { f0: F_COMB_0, mood: "happy_eyes" }] });
    const spotAct = evalAutoActing({ role: "secondary", personality: "hyper_bystander", frame: f, fps: FPS, seed: 7, words: WORDS, naturalLife: true, beats: [{ f0: 0, mood: "happy" }, { f0: F_HEATWAVE_0, mood: "thinking" }, { f0: F_COMB_0, mood: "happy_eyes" }] });
    const polAct = evalAutoActing({ role: "secondary", personality: "grumpy_veteran", frame: f, fps: FPS, seed: 8, words: WORDS, naturalLife: true, beats: [{ f0: 0, mood: "skeptical" }, { f0: F_BUCKLE_POP, mood: "angry" }, { f0: F_COMB_0, mood: "explain" }] });

    const engSquash = evalSquashStretch(f, F_ENG_REPLY_0, "shock_pop");
    const bosSquash = evalSquashStretch(f, F_BUCKLE_POP, "shock_pop");

    const grandmaLoc = evalGroundedLocomotion({ from: [-2.8, -4.95], to: [1.4, -4.95], f0: F_WALKWAY_0 - 15, f1: F_HEATWAVE_0 + 15, frame: f, fps: FPS, mode: "stroll", groundY: MOTION.walkwayZ });
    const bocahLoc = evalGroundedLocomotion({ from: [-1.75, -4.82], to: [2.45, -4.82], f0: F_WALKWAY_0 - 15, f1: F_HEATWAVE_0 + 15, frame: f, fps: FPS, mode: "walk", groundY: MOTION.walkwayZ });

    // --- 1. INSINYUR (`road_engineer`) + Held Sparking Concrete Saw OR Wrench / Laser Thermometer ---
    const [ex, ey] = inWork ? MOTION.actors.engWorkXY : MOTION.actors.engSafeXY;
    const ez = inWork ? evalDeckZ(ex, row.deck0) : MOTION.walkwayZ;
    const [etx, ety, etz] = b2t(ex, ey, ez);
    const sawVib = inWork ? Math.sin(globalF * 2.15) * 0.014 : 0.0;
    const engBuilt = buildWardrobeCharacter({
      wardrobe: "road_engineer",
      personality: "calm_engineer",
      x: etx,
      y: ety,
      z: etz,
      yaw: isThumb ? 0.58 : inWork ? 1.55 : Math.PI - 0.25,
      faceCamera: isThumb ? 0.96 : inWork ? 0.38 : 0.65,
      handPoseR: inWork ? "grip_fist" : f >= F_ENG_REPLY_0 ? "thumbs_up" : "point_finger",
      handPoseL: inWork ? "grip_fist" : "open_palm",
      handTargetR: inWork
        ? [etx + (isThumb ? 0.16 : 0.14), ety + 0.58 + sawVib, etz + (isThumb ? 0.10 : 0.0)]
        : f >= F_ENG_REPLY_0 && f < F_FINALE_0
          ? [etx + 0.34, ety + 0.96, etz - 0.18]
          : undefined,
      handTargetL: inWork ? [etx + (isThumb ? 0.38 : 0.36), ety + 0.64 + sawVib, etz + (isThumb ? 0.08 : 0.0)] : undefined,
      clip: isThumb ? "pull_tug" : engCh.clip,
      prevClip: isThumb ? undefined : engCh.prevClip,
      clipBlendT: isThumb ? undefined : engCh.clipBlendT,
      motionSmear: inWork ? 0.30 : engCh.motionSmear,
      frame: f,
      fps: FPS,
      seed: 1,
      env: sharedEnv,
      face: isThumb
        ? { eyes: "glare", mouth: "grimace", brows: { ang: -0.34, height: -0.02 }, anger: 0.75, featureScale: 1.04 }
        : { ...engAct.face, featureScale: 1.02 },
      headTilt: isThumb ? -0.10 : engAct.headTilt,
      lean: isThumb ? [0.10, 0.12] : inWork ? [engCh.lean[0] + sawVib * 1.4, engCh.lean[1]] : engCh.lean,
      headPop: isThumb ? 1.06 : engAct.headScale,
      squash: isThumb ? [1, 1] : engSquash,
    });
    if (inWork) {
      // Exact 2-hand grip lock: saw rear trigger handle (0,0,0) welded STRAIGHT onto jt.handR!
      const jt = engBuilt.joints as Joints;
      const saw = buildConcreteSawProp(isThumb ? 28 : globalF, isThumb ? 1.35 : 1.0);
      saw.position.set(jt.handR.x * D_SCALE, jt.handR.y * D_SCALE, jt.handR.z * D_SCALE);
      saw.rotation.set(0.0, isThumb ? -0.12 : 0.0, -0.44 + sawVib * 1.6);
      mount(engBuilt.group, saw);
    } else {
      if (isHeat) {
        attachCustomPropToHand(engBuilt.group, buildLaserThermometer(), { hand: "R", offsetM: [0.02, -0.02, 0.04] });
      } else if (f < F_ENG_REPLY_0) {
        attachPrecisionGrip(engBuilt.group, "wrench", { hand: "L", frame: f, vfxActive: false });
      }
      mount(engBuilt.group);
    }

    // --- 2. BOS CEO (`boss_ceo`) — Full-body on South Walkway; Red Shades Knocked Off on Buckle! ---
    const [bx, by] = MOTION.actors.bosXY;
    const [btx, bty, btz] = b2t(bx, by, MOTION.walkwayZ);
    const bosFace = isBuckle
      ? {
          ...bosAct.face,
          eyes: "bugged" as const,
          mouth: (f >= F_BOSS_SHOCK_0 && f <= F_BOSS_SHOCK_1 && (f % 6 < 3)) ? ("scream" as const) : ("jaw_drop" as const),
          glasses: undefined, // Red sunglasses knocked straight off in shock!
          sweat: 0.92,
          sunkenCheeks: 0.52,
          featureScale: 1.04,
        }
      : {
          ...bosAct.face,
          glasses: "sunset" as const,
          featureScale: 1.02,
        };
    const bosBuilt = buildWardrobeCharacter({
      wardrobe: "boss_ceo",
      personality: "cocky_boss",
      x: btx,
      y: bty,
      z: btz,
      yaw: Math.PI - 0.42,
      faceCamera: 0.68,
      handPoseR: isBosMock || isBosHumbled ? "grip_fist" : "open_palm",
      handPoseL: isBosMock ? "point_finger" : "open_palm",
      handTargetR: isBosMock
        ? [btx - 0.24, bty + 0.56, btz + 0.20]
        : isBosHumbled
          ? [btx - 0.34, bty + 0.62, btz + 0.26]
          : undefined,
      clip: bosCh.clip,
      prevClip: bosCh.prevClip,
      clipBlendT: bosCh.clipBlendT,
      motionSmear: bosCh.motionSmear,
      frame: f,
      fps: FPS,
      seed: 2,
      env: sharedEnv,
      face: bosFace,
      headTilt: bosAct.headTilt,
      lean: bosCh.lean,
      headPop: bosAct.headScale,
      squash: bosSquash,
    });
    if (isBosMock) {
      // Exact locked fist-on-handle grip for -99 IQ paddle angled cleanly toward camera!
      const pPaddle = buildScorecardPaddle("-99 IQ");
      pPaddle.scale.setScalar(0.80);
      attachCustomPropToHand(bosBuilt.group, pPaddle, { hand: "R", offsetM: [0.0, -0.05, 0.04], euler: [0.0, -0.45, 0.0], avoidTorsoClip: true });
      mount(bosBuilt.group);
    } else if (isBosHumbled) {
      const pPaddle = buildScorecardPaddle("0/10");
      pPaddle.scale.setScalar(0.82);
      attachCustomPropToHand(bosBuilt.group, pPaddle, { hand: "R", offsetM: [0.0, -0.05, 0.04], euler: [0.0, -0.45, 0.0], avoidTorsoClip: true });
      mount(bosBuilt.group);
    } else {
      let flyingShades: THREE.Group | undefined;
      if (!isThumb && f >= F_BUCKLE_POP && f < F_BUCKLE_POP + 36) {
        const dt = (f - F_BUCKLE_POP) / FPS;
        flyingShades = buildFlyingShades();
        flyingShades.position.set(btx - 0.15 - dt * 0.45, bty + 1.38 + dt * 1.4 - 2.2 * dt * dt, btz - 0.18);
        flyingShades.rotation.set(dt * 8.0, dt * 6.5, dt * 11.0);
      }
      mount(bosBuilt.group, flyingShades);
    }

    if (!isThumb) {
      // --- 3. NENEK (`elder_grandma`) — Unique startled expression (NO sweat clone!) ---
      const [ntx, nty, ntz] = b2t(row.nenekX, 4.95, MOTION.walkwayZ);
      const nenekBuilt = buildWardrobeCharacter({
        wardrobe: "elder_grandma",
        personality: "calm_engineer",
        x: ntx,
        y: nty,
        z: ntz,
        yaw: row.isWalking ? Math.PI / 2 : 0.18,
        faceCamera: 0.62,
        locomotion: grandmaLoc.moving ? { ...grandmaLoc, x: ntx, z: ntz } : undefined,
        handPoseR: "grip_fist",
        handPoseL: "open_palm",
        clip: grandmaCh.clip,
        prevClip: grandmaCh.prevClip,
        clipBlendT: grandmaCh.clipBlendT,
        frame: f,
        fps: FPS,
        seed: 3,
        env: sharedEnv,
        face: isBuckle
          ? { eyes: "O", mouth: "scream", browL: { ang: 0.25, height: 0.10 }, browR: { ang: 0.25, height: 0.10 }, glasses: "round", featureScale: 1.03 }
          : { ...grandmaAct.face, featureScale: 1.02 },
        headTilt: grandmaAct.headTilt,
      });
      attachCustomPropToHand(nenekBuilt.group, buildGroceryBasket(), { hand: "R", offsetM: [0.0, -0.21, 0.02] });
      mount(nenekBuilt.group);

      // --- 4. BOCAH (`kid_yellow_jacket`) — Joyful wide eyes / excited awe at buckle! ---
      const [ktx, kty, ktz] = b2t(row.bocahX, 4.82, MOTION.walkwayZ);
      const bocahBuilt = buildWardrobeCharacter({
        wardrobe: "kid_yellow_jacket",
        personality: "hyper_bystander",
        x: ktx,
        y: kty,
        z: ktz,
        yaw: row.isWalking ? Math.PI / 2 : 0.12,
        faceCamera: 0.66,
        locomotion: bocahLoc.moving ? { ...bocahLoc, x: ktx, z: ktz } : undefined,
        handPoseR: "grip_fist",
        handPoseL: f >= F_COMB_0 ? "thumbs_up" : "open_palm",
        clip: isBuckle ? "cheer_jump" : f >= F_COMB_0 ? "cheer_jump" : bocahLoc.moving ? "walk_cycle" : "idle_chill",
        frame: f,
        fps: FPS,
        seed: 4,
        env: sharedEnv,
        face: {
          eyes: isBuckle ? "big" : "happy_carrot",
          mouth: isBuckle ? "o" : "open_smile",
          blush: 0.58,
          featureScale: 1.04,
        },
      });
      attachCustomPropToHand(bocahBuilt.group, buildIceCreamCone(), { hand: "R", offsetM: [0.0, -0.04, 0.02] });
      mount(bocahBuilt.group);

      // --- 5. FEMALE REPORTER (`female_reporter`) — Mic cleanly in front of HER own mouth/chest! ---
      const rx = 3.48;
      const ry = -5.72;
      const [rtx, rty, rtz] = b2t(rx, ry, MOTION.walkwayZ);
      const repBuilt = buildWardrobeCharacter({
        wardrobe: "female_reporter",
        personality: "hyper_bystander",
        x: rtx,
        y: rty,
        z: rtz,
        yaw: Math.PI - 0.58,
        faceCamera: 0.72,
        handPoseR: "grip_fist",
        handPoseL: "open_palm",
        handTargetR: [rtx + 0.06, rty + 0.88, rtz + 0.24],
        clip: isBuckle ? "shock" : "point_explain",
        frame: f,
        fps: FPS,
        seed: 5,
        env: sharedEnv,
        face: isBuckle
          ? { eyes: "O", mouth: "o", browL: { ang: 0.16, height: 0.08 }, browR: { ang: -0.10, height: 0.11 }, featureScale: 1.03 }
          : { ...repAct.face, featureScale: 1.02 },
        headTilt: repAct.headTilt,
      });
      const micProp = buildReporterMic();
      micProp.scale.setScalar(1.18);
      attachCustomPropToHand(repBuilt.group, micProp, { hand: "R", offsetM: [0.0, 0.01, 0.0], euler: [0.16, 0.0, -0.14], avoidTorsoClip: true });
      mount(repBuilt.group);

      // --- 6. TV CAMERAMAN (`tv_cameraman`) — Deadpan Straight-Man + Visible Contrasting Shoulder TV Camera! ---
      const [cmx, cmy] = MOTION.actors.cammanXY;
      const [cmtx, cmty, cmtz] = b2t(cmx, cmy, MOTION.walkwayZ);
      const camBuilt = buildWardrobeCharacter({
        wardrobe: "tv_cameraman",
        personality: "calm_engineer",
        x: cmtx,
        y: cmty,
        z: cmtz,
        yaw: Math.PI - 0.78,
        faceCamera: 0.58,
        handPoseR: "grip_fist",
        handPoseL: "grip_fist",
        handTargetR: [cmtx + 0.04, cmty + 0.90, cmtz + 0.26],
        handTargetL: [cmtx - 0.18, cmty + 0.86, cmtz + 0.24],
        clip: "idle_chill",
        frame: f,
        fps: FPS,
        seed: 6,
        env: sharedEnv,
        // Deadpan non-reactor comedic contrast during buckle explosion!
        face: { eyes: "moon", lid: 0.56, mouth: "line", featureScale: 1.02 },
      });
      const camProp = buildShoulderTVCamera();
      camProp.scale.setScalar(1.02);
      // Point +Z lens & silver ring straight along Cameraman's forward line toward Bos CEO (never sideways!)
      attachCustomPropToHand(camBuilt.group, camProp, { hand: "R", offsetM: [0.06, 0.06, 0.08], euler: [0.0, 0.08, 0.0], avoidTorsoClip: true });
      mount(camBuilt.group);

      // --- 7. CURLY SPOTTER FEMALE (`curly_spotter_female`) ---
      const [spx, spy] = MOTION.actors.spotXY;
      const [stx, sty, stz] = b2t(spx, spy, MOTION.walkwayZ);
      const spotBuilt = buildWardrobeCharacter({
        wardrobe: "curly_spotter_female",
        personality: "hyper_bystander",
        x: stx,
        y: sty,
        z: stz,
        yaw: -0.25,
        faceCamera: 0.68,
        clip: isHeat ? "shrug_confused" : "wave_hi",
        frame: f,
        fps: FPS,
        seed: 7,
        env: sharedEnv,
        face: isHeat
          ? { eyes: "spiral", mouth: "wavy", glasses: "round", sweat: 0.85, featureScale: 1.03 }
          : { ...spotAct.face, featureScale: 1.02 },
        headTilt: spotAct.headTilt,
      });
      mount(spotBuilt.group);

      // --- 8. POLICE OFFICER (`police_tactical`) — Clean 3/4 view toward scene (NEVER back-flipped!) ---
      const [px, py] = MOTION.actors.polXY;
      const [ptx, pty, ptz] = b2t(px, py, MOTION.walkwayZ);
      const polBuilt = buildWardrobeCharacter({
        wardrobe: "police_tactical",
        personality: "grumpy_veteran",
        x: ptx,
        y: pty,
        z: ptz,
        yaw: 0.25, // Faces cleanly south-east / toward south walkway cameras — zero 180° flip!
        faceCamera: 0.72,
        clip: isBuckle ? "shock" : "point_explain",
        frame: f,
        fps: FPS,
        seed: 8,
        env: sharedEnv,
        face: isBuckle
          ? { eyes: "glare", mouth: "teeth", browL: { ang: -0.32, height: 0.0 }, browR: { ang: -0.32, height: 0.0 }, anger: 0.9, featureScale: 1.03 }
          : { ...polAct.face, featureScale: 1.02 },
        headTilt: polAct.headTilt,
      });
      mount(polBuilt.group);

      // --- 9. Seated Ferrari Driver (Goldilocks cockpit depth: full face + glasses above door sill, torso tucked inside!) ---
      if (row.showRed && !(!isThumb && f >= F_XRAY_0 && f < F_COMB_0)) {
        const drvOffX = -0.18 * Math.cos(row.redPitch);
        const drvOffZ = -0.26 - 0.18 * Math.sin(row.redPitch);
        const [dtx, dty, dtz] = b2t(row.redX + drvOffX, -1.52, row.redZ + drvOffZ);
        const drvRed = buildWardrobeCharacter({
          wardrobe: "casual_modern",
          personality: "nervous_rookie",
          x: dtx,
          y: dty,
          z: dtz,
          yaw: Math.PI / 2,
          faceCamera: 0.72,
          handPoseR: "grip_fist",
          handPoseL: "grip_fist",
          clip: isBuckle ? "shock" : "idle_chill",
          frame: f,
          fps: FPS,
          seed: 9,
          env: sharedEnv,
          face: {
            eyes: isBuckle ? "bugged" : "O",
            mouth: isBuckle ? "scream" : "open_smile",
            glasses: "round",
            sweat: isBuckle ? 0.95 : 0,
            featureScale: 1.04,
          },
        });
        mount(drvRed.group);
      }

      // --- 10. Seated Taxi Driver (tucked cleanly inside cabin -> zero red cap poking side glass/roof!) ---
      if (!(!isThumb && f >= F_XRAY_0 && f < F_COMB_0)) {
      const [ttx, tty, ttz] = b2t(row.taxiX - 0.12, 1.85, row.taxiZ - 0.48);
      const drvTaxi = buildWardrobeCharacter({
        wardrobe: "mechanic_trucker",
        personality: "grumpy_veteran",
        x: ttx,
        y: tty,
        z: ttz,
        yaw: -Math.PI / 2,
        faceCamera: 0.72,
        handPoseR: "grip_fist",
        handPoseL: "grip_fist",
        clip: isBuckle ? "shock" : "idle_chill",
        frame: f,
        fps: FPS,
        seed: 10,
        env: sharedEnv,
        face: {
          eyes: isBuckle ? "big" : "moon",
          lid: isBuckle ? 0 : 0.35,
          mouth: isBuckle ? "o" : "smirk",
          featureScale: 1.04,
        },
      });
      mount(drvTaxi.group);
      }
    }

    scene.add(root);
    return () => {
      scene.remove(root);
      for (const d of disposables) disposeCharacter(d);
      occMat.dispose();
    };
  }, [scene, camera, gl, globalF, isThumb]);

  return null;
};

export const HybridBridgeActorsV13: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "transparent" }}>
    <ThreeCanvas
      width={V13_WIDTH}
      height={V13_HEIGHT}
      style={{ background: "transparent" }}
      camera={{ fov: 66, near: 0.1, far: 600, position: b2t(2.15, -3.55, 1.48) }}
      gl={{
        alpha: true,
        premultipliedAlpha: false,
        antialias: true,
        preserveDrawingBuffer: true,
        toneMapping: THREE.NoToneMapping,
      }}
    >
      <HybridV13Scene />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const HybridBridgeThumbV13: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "transparent" }}>
    <ThreeCanvas
      width={V13_WIDTH}
      height={V13_HEIGHT}
      style={{ background: "transparent" }}
      camera={{ fov: THUMB_CAM_BLENDER.vfov, near: 0.1, far: 600, position: b2t(...THUMB_CAM_BLENDER.pos) }}
      gl={{
        alpha: true,
        premultipliedAlpha: false,
        antialias: true,
        preserveDrawingBuffer: true,
        toneMapping: THREE.NoToneMapping,
      }}
    >
      <HybridV13Scene isThumb />
    </ThreeCanvas>
  </AbsoluteFill>
);

/**
 * Studio v15.0 1-Page Character Sheet (`7tf-im_fLuw` Step 3 `people.png`):
 * Renders 4 hero characters in Front + 3/4 + Pure-Black Silhouette (instant phone-screen readability test!)
 * plus 4 required emotions (Calm, Scared, Angry, Proud) on a single 1280x720 contact sheet!
 */
const PeopleSheetScene: React.FC = () => {
  const { scene, camera, gl } = useThree();
  useLayoutEffect(() => {
    gl.setClearColor(0xf4f1eb, 1);
    const pCam = camera as THREE.PerspectiveCamera;
    pCam.fov = 34;
    pCam.aspect = 1280 / 720;
    pCam.position.set(0, 1.05, 11.4);
    pCam.lookAt(0, 0.85, 0);
    pCam.updateProjectionMatrix();
    pCam.updateMatrixWorld();

    const root = new THREE.Group();
    const amb = new THREE.AmbientLight("#fffdf8", 1.2);
    const key = new THREE.DirectionalLight("#fff7e8", 1.5);
    key.position.set(6, 12, 10);
    root.add(amb, key);

    const disposables: THREE.Object3D[] = [];
    const blackMat = new THREE.MeshBasicMaterial({ color: "#0b0b0f", toneMapped: false });
    const sharedEnv: Env = {
      cam: [pCam.position.x / D_SCALE, pCam.position.y / D_SCALE, pCam.position.z / D_SCALE],
      light: [0.45, 0.78, 0.48],
      ground: 0,
      shadowStrength: 0.22,
      site: { color: "#fffdf9", ambient: "#ece8f2" },
    };

    const roster: Array<{ wardrobe: "road_engineer" | "boss_ceo" | "elder_grandma" | "kid_yellow_jacket"; x: number }> = [
      { wardrobe: "road_engineer", x: -4.25 },
      { wardrobe: "boss_ceo", x: -1.42 },
      { wardrobe: "elder_grandma", x: 1.42 },
      { wardrobe: "kid_yellow_jacket", x: 4.25 },
    ];
    const fourEmotions: Array<{ eyes: "chill" | "panic" | "glare" | "happy_carrot"; mouth: "smile" | "scream" | "grimace" | "open_smile"; brows?: { ang: number; height: number } }> = [
      { eyes: "chill", mouth: "smile" },
      { eyes: "panic", mouth: "scream", brows: { ang: 0.24, height: 0.08 } },
      { eyes: "glare", mouth: "grimace", brows: { ang: -0.34, height: -0.02 } },
      { eyes: "happy_carrot", mouth: "open_smile", brows: { ang: 0.12, height: 0.06 } },
    ];

    roster.forEach(({ wardrobe, x }, idx) => {
      // Top row: Full color Front + 3/4 view + True Pure-Black Silhouette (hide transparent face plane!)
      const mainBuilt = buildWardrobeCharacter({
        wardrobe,
        personality: "calm_engineer",
        x: x - 0.52,
        y: 1.15,
        z: 0,
        yaw: 0.18,
        faceCamera: 0.55,
        clip: "idle_chill",
        frame: 12,
        fps: FPS,
        seed: idx + 1,
        env: sharedEnv,
        face: { ...fourEmotions[0], featureScale: 1.02 },
      });
      const hMain = new THREE.Group();
      hMain.scale.setScalar(D_SCALE);
      hMain.add(mainBuilt.group);
      root.add(hMain);
      disposables.push(mainBuilt.group);

      // Pure-Black Silhouette copy (Step 3 rule: hide transparent face/shadow planes so silhouette is exact 3D shape!)
      const silBuilt = buildWardrobeCharacter({
        wardrobe,
        personality: "calm_engineer",
        x: x + 0.52,
        y: 1.15,
        z: -0.1,
        yaw: -0.45,
        faceCamera: 0.1,
        clip: "idle_chill",
        frame: 12,
        fps: FPS,
        seed: idx + 11,
        env: { ...sharedEnv, shadowStrength: 0 },
        face: { eyes: "line", mouth: "line" },
      });
      silBuilt.group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const m = o as THREE.Mesh;
          const mat = m.material as THREE.Material;
          if (mat && mat.transparent) {
            m.visible = false;
          } else {
            m.material = blackMat;
          }
        }
      });
      const hSil = new THREE.Group();
      hSil.scale.setScalar(D_SCALE);
      hSil.add(silBuilt.group);
      root.add(hSil);
      disposables.push(silBuilt.group);

      // Bottom row: 4 required expression faces (Calm, Scared, Angry, Proud) cleanly spaced!
      fourEmotions.forEach((em, ei) => {
        const exX = (x - 0.90 + ei * 0.60) / 0.58;
        const emBuilt = buildWardrobeCharacter({
          wardrobe,
          personality: "calm_engineer",
          x: exX,
          y: -1.85,
          z: 0.4,
          yaw: 0.0,
          faceCamera: 0.95,
          clip: "idle_chill",
          frame: 12,
          fps: FPS,
          seed: idx * 10 + ei + 20,
          env: { ...sharedEnv, shadowStrength: 0 },
          face: { ...em, featureScale: 1.04 },
        });
        const hEm = new THREE.Group();
        hEm.scale.setScalar(D_SCALE * 0.58);
        hEm.add(emBuilt.group);
        root.add(hEm);
        disposables.push(emBuilt.group);
      });
    });

    scene.add(root);
    return () => {
      scene.remove(root);
      for (const d of disposables) disposeCharacter(d);
      blackMat.dispose();
    };
  }, [scene, camera, gl]);

  return null;
};

export const HybridBridgePeopleSheetV15: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#f4f1eb" }}>
    <ThreeCanvas
      width={1280}
      height={720}
      style={{ background: "#f4f1eb" }}
      camera={{ fov: 34, near: 0.1, far: 100, position: [0, 1.38, 8.9] }}
      gl={{ alpha: false, antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.NoToneMapping }}
    >
      <PeopleSheetScene />
    </ThreeCanvas>
  </AbsoluteFill>
);
