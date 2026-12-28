import * as THREE from "three";
import { clearcoatPaint, getStudioMaterial, neonGlow, waterPond } from "../../kit/assets/materials";
import { bevelBox } from "../../kit/world/clutter";

export interface WaterGallonOpts {
  mode: "glug" | "vortex";
  inverted?: boolean;
  swirlAngle?: number;
  fillFrac?: number;
  timeF?: number;
  scale?: number;
}

/**
 * Translucent 19L Indonesian water gallon cutaway with ribbed LatheGeometry shell,
 * animated water level, and either chaotic "glug" colliding air bubbles OR a spinning
 * helical vortex water funnel + glowing cyan central air core. Origin sits at center-base.
 */
export function buildWaterGallon3D(opts: WaterGallonOpts): THREE.Group {
  const g = new THREE.Group();
  const timeF = opts.timeF ?? 0;
  const fillFrac = THREE.MathUtils.clamp(opts.fillFrac ?? 0.72, 0.12, 0.92);

  // Translucent blue polycarbonate shell (double-sided so interior vortex reads cleanly)
  const shellPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.26, 0.06),
    new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.26, 0.22),
    new THREE.Vector2(0.24, 0.3),
    new THREE.Vector2(0.26, 0.38),
    new THREE.Vector2(0.25, 0.48),
    new THREE.Vector2(0.18, 0.58),
    new THREE.Vector2(0.072, 0.65),
    new THREE.Vector2(0.068, 0.74),
    new THREE.Vector2(0.082, 0.76),
  ];
  const shellGeo = new THREE.LatheGeometry(shellPts, 28);
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: "#7DD3FC",
    transparent: true,
    opacity: 0.34,
    roughness: 0.12,
    metalness: 0.05,
    transmission: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shell = new THREE.Mesh(shellGeo, shellMat);
  shell.castShadow = true;
  g.add(shell);

  // Structural blue ribbing rings + neck collar so gallon silhouette pops against dark/bright bg
  const collarMat = clearcoatPaint("#0284C7", 0.25);
  for (const ry of [0.1, 0.26, 0.42]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.258, 0.011, 8, 28), collarMat);
    rib.rotation.x = Math.PI * 0.5;
    rib.position.y = ry;
    g.add(rib);
  }
  const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.014, 10, 24), collarMat);
  neckRing.rotation.x = Math.PI * 0.5;
  neckRing.position.y = 0.74;
  g.add(neckRing);

  // Interior animated water mass
  const waterPivot = new THREE.Group();
  const waterMat = clearcoatPaint("#0EA5E9", 0.08);
  waterMat.transparent = true;
  waterMat.opacity = 0.78;

  if (opts.mode === "glug") {
    // Sloshing surging water cylinder + choked neck slug + chaotic trapped bubbles colliding
    const sloshY = Math.sin(timeF * 0.55) * 0.025;
    const slugH = 0.42 * fillFrac + 0.14;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, slugH, 24), waterMat);
    body.position.set(0, 0.72 - slugH * 0.5 + sloshY, 0);
    waterPivot.add(body);

    // Trapped big air bubbles punching violently up through choked spout
    const bubbleMat = neonGlow("#E0F2FE", 1.35);
    const conflictMat = neonGlow("#F43F5E", 1.45);
    for (let i = 0; i < 6; i++) {
      const phase = ((timeF * 0.08 + i * 0.22) % 1);
      const by = 0.73 - phase * 0.56;
      const bx = Math.sin(timeF * 0.45 + i * 1.9) * (0.02 + phase * 0.06);
      const bz = Math.cos(timeF * 0.4 + i * 1.5) * (0.02 + phase * 0.05);
      const r = 0.036 + (i % 3) * 0.012;
      const bub = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 12), i < 2 ? conflictMat : bubbleMat);
      bub.position.set(bx, by, bz);
      bub.scale.set(1.15, 0.88, 1.15);
      waterPivot.add(bub);
    }

    // Choked neck water plug
    const neckPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.12, 16), waterMat);
    neckPlug.position.set(0, 0.7, 0);
    waterPivot.add(neckPlug);
  } else {
    // Vortex mode: hollow swirling outer water wall + glowing cyan central air funnel
    const swirl = opts.swirlAngle ?? timeF * 0.45;
    const outerWallMat = new THREE.MeshPhysicalMaterial({
      color: "#0284C7",
      transparent: true,
      opacity: 0.62,
      roughness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wallPts = [
      new THREE.Vector2(0.045, 0.75),
      new THREE.Vector2(0.062, 0.65),
      new THREE.Vector2(0.165, 0.55),
      new THREE.Vector2(0.225, 0.42),
      new THREE.Vector2(0.225, 0.2),
      new THREE.Vector2(0.19, 0.1),
    ];
    const outerWall = new THREE.Mesh(new THREE.LatheGeometry(wallPts, 24), outerWallMat);
    waterPivot.add(outerWall);

    // Spiraling helical water ribs inside shell showing spinning motion
    const spiralMat = neonGlow("#38BDF8", 1.15);
    for (let s = 0; s < 3; s++) {
      const curvePts: THREE.Vector3[] = [];
      for (let t = 0; t <= 20; t++) {
        const u = t / 20;
        const ang = swirl + s * ((Math.PI * 2) / 3) + u * Math.PI * 4.2;
        const rad = THREE.MathUtils.lerp(0.195, 0.05, Math.pow(u, 1.35));
        const yy = THREE.MathUtils.lerp(0.16, 0.75, u);
        curvePts.push(new THREE.Vector3(Math.cos(ang) * rad, yy, Math.sin(ang) * rad));
      }
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 24, 0.015, 8, false),
        spiralMat
      );
      waterPivot.add(tube);
    }

    // Glowing smooth central air-tunnel core going straight up center
    const coreMat = neonGlow("#67E8F9", 1.55);
    coreMat.transparent = true;
    coreMat.opacity = 0.72;
    const corePts = [
      new THREE.Vector2(0.028, 0.77),
      new THREE.Vector2(0.032, 0.62),
      new THREE.Vector2(0.065, 0.46),
      new THREE.Vector2(0.11, 0.28),
      new THREE.Vector2(0.01, 0.15),
    ];
    const core = new THREE.Mesh(new THREE.LatheGeometry(corePts, 20), coreMat);
    waterPivot.add(core);
  }

  g.add(waterPivot);

  if (opts.inverted) {
    // Flip gallon upside down around center y=0.38 with spout at y=0.04
    const holder = new THREE.Group();
    for (const c of [...g.children]) holder.add(c);
    holder.rotation.z = Math.PI;
    holder.position.y = 0.76;
    g.add(holder);
  }

  if (opts.scale) g.scale.setScalar(opts.scale);
  return g;
}

/**
 * Translucent kitchen pitcher + splashing water stream & floor puddle.
 * Origin at base y = 0.
 */
export function buildPitcherAndPuddle3D(opts: {
  mode: "glug" | "vortex";
  fillFrac?: number;
  puddleSize?: number;
  timeF?: number;
}): THREE.Group {
  const g = new THREE.Group();
  const timeF = opts.timeF ?? 0;
  const fillFrac = THREE.MathUtils.clamp(opts.fillFrac ?? 0.35, 0.08, 0.92);
  const puddleSize = THREE.MathUtils.clamp(opts.puddleSize ?? 0.65, 0.1, 1.3);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#E0F2FE",
    transparent: true,
    opacity: 0.42,
    roughness: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const handleMat = clearcoatPaint("#F97316", 0.25);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.115, 0.34, 24, 1, true), glassMat);
  body.position.y = 0.17;
  const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.116, 0.116, 0.02, 24), glassMat);
  baseDisc.position.y = 0.01;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.01, 8, 24), handleMat);
  rim.rotation.x = Math.PI * 0.5;
  rim.position.y = 0.34;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.014, 8, 16, Math.PI), handleMat);
  handle.rotation.z = -Math.PI * 0.5;
  handle.position.set(0.13, 0.18, 0);
  g.add(body, baseDisc, rim, handle);

  // Inner water fill inside pitcher
  const waterMat = clearcoatPaint("#0EA5E9", 0.06);
  waterMat.transparent = true;
  waterMat.opacity = 0.85;
  const fillH = 0.29 * fillFrac;
  const fillMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.108, fillH, 20), waterMat);
  fillMesh.position.y = 0.02 + fillH * 0.5;
  g.add(fillMesh);

  // Pouring stream & chaotic splash droplets (glug) vs clean laminar stream (vortex)
  const dropMat = clearcoatPaint("#38BDF8", 0.08);
  if (opts.mode === "glug") {
    for (let i = 0; i < 14; i++) {
      const ang = i * 1.15 + timeF * 0.08;
      const dist = 0.14 + ((i * 19 + Math.floor(timeF * 0.6)) % 10) * 0.045;
      const arc = Math.abs(Math.sin(timeF * 0.25 + i * 0.9)) * 0.36;
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.022 + (i % 3) * 0.008, 8, 8), dropMat);
      sp.position.set(Math.cos(ang) * dist, 0.08 + arc, Math.sin(ang) * dist);
      sp.scale.set(0.85, 1.35, 0.85);
      g.add(sp);
    }
    const puddle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55 * puddleSize, 0.58 * puddleSize, 0.012, 24),
      waterPond("#0EA5E9")
    );
    puddle.position.set(0.05, 0.008, 0.05);
    puddle.scale.set(1.2, 1, 0.88);
    g.add(puddle);
  } else {
    // Fast smooth laminar vertical stream column
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.036, 0.52, 18), dropMat);
    stream.position.set(0, 0.52, 0);
    g.add(stream);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 20), neonGlow("#7DD3FC", 1.2));
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(0, 0.03 + fillH, 0);
    g.add(ring);
  }

  return g;
}

/**
 * Comedy mop + yellow bucket + wet-floor sign prop. Origin at bottom y = 0.
 */
export function buildMopAndBucket3D(): THREE.Group {
  const g = new THREE.Group();
  const bucketMat = clearcoatPaint("#FACC15", 0.25);
  const woodMat = getStudioMaterial("mop_wood", { texPrefix: "oak_wood_planks", color: "#B47B48", roughness: 0.72 });
  const mopMat = getStudioMaterial("mop_head", { color: "#E2E8F0", roughness: 0.92 });
  const waterMat = waterPond("#38BDF8");

  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.34, 20), bucketMat);
  bucket.position.set(0, 0.17, 0);
  bucket.castShadow = true;
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 18), waterMat);
  fill.position.set(0, 0.28, 0);

  // Tilted wooden mop handle sticking out of bucket
  const mopPivot = new THREE.Group();
  mopPivot.position.set(0.04, 0.12, 0);
  mopPivot.rotation.z = -0.28;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), mopMat);
  head.scale.set(1.25, 0.55, 1.0);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.25, 10), woodMat);
  stick.position.y = 0.62;
  stick.castShadow = true;
  mopPivot.add(head, stick);

  // Yellow wet-floor warning cone next to bucket
  const cone = new THREE.Mesh(bevelBox(0.24, 0.44, 0.04, 0.01), clearcoatPaint("#F59E0B", 0.28));
  cone.position.set(0.36, 0.21, 0.06);
  cone.rotation.x = -0.18;
  const coneBack = new THREE.Mesh(bevelBox(0.24, 0.44, 0.04, 0.01), clearcoatPaint("#F59E0B", 0.28));
  coneBack.position.set(0.36, 0.21, -0.06);
  coneBack.rotation.x = 0.18;

  g.add(bucket, fill, mopPivot, cone, coneBack);
  return g;
}

/**
 * Glowing 3D physics arrows showing either colliding/choked air vs water ("choked")
 * or smooth separated vortex air-up / water-down lanes ("vortex").
 */
export function buildPressureArrows3D(mode: "choked" | "vortex", timeF = 0): THREE.Group {
  const g = new THREE.Group();
  const upMat = neonGlow("#22D3EE", 1.55);
  const downMat = neonGlow("#3B82F6", 1.35);
  const clashMat = neonGlow("#F43F5E", 1.75);

  const makeArrow = (dirY: 1 | -1, mat: THREE.Material) => {
    const a = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 10), mat);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.14, 12), mat);
    tip.position.y = dirY * 0.2;
    if (dirY < 0) tip.rotation.x = Math.PI;
    a.add(shaft, tip);
    return a;
  };

  const bob = Math.sin(timeF * 0.35) * 0.04;
  if (mode === "choked") {
    const downA = makeArrow(-1, downMat);
    downA.position.set(-0.08, 0.22 - bob, 0);
    const upA = makeArrow(1, upMat);
    upA.position.set(0.08, -0.18 + bob, 0);
    // Red clash X at neck
    const x1 = new THREE.Mesh(bevelBox(0.28, 0.045, 0.045, 0.01), clashMat);
    x1.rotation.z = 0.78;
    const x2 = new THREE.Mesh(bevelBox(0.28, 0.045, 0.045, 0.01), clashMat);
    x2.rotation.z = -0.78;
    g.add(downA, upA, x1, x2);
  } else {
    const centerUp = makeArrow(1, upMat);
    centerUp.position.set(0, 0.05 + bob * 1.2, 0);
    const sideDownL = makeArrow(-1, downMat);
    sideDownL.position.set(-0.22, -bob, 0);
    const sideDownR = makeArrow(-1, downMat);
    sideDownR.position.set(0.22, -bob, 0);
    g.add(centerUp, sideDownL, sideDownR);
  }

  return g;
}
