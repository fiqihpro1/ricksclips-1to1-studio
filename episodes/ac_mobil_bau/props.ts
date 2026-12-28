import * as THREE from "three";
import { clearcoatPaint, getStudioMaterial, neonGlow, waterPond } from "../../kit/assets/materials";
import { buildDustBurst } from "../../kit/vfx3d";
import { bevelBox } from "../../kit/world/clutter";

export interface EvaporatorOpts {
  wet: number;          // 0..1 water droplet condensation & drip pan puddle
  frost: number;        // 0..1 icy cyan rim glow on fins
  mold: number;         // 0..1 goofy green mold/bacteria party blobs
  fanAngle: number;     // blower wheel spin angle (rad)
  darkHousing?: boolean;
  cleanAir?: boolean;
  timeF?: number;
}

/**
 * Bespoke beveled 3D Car AC Evaporator cutaway box with metallic cooling fins,
 * copper U-bends, spinning blower wheel, condensation water beads, and goofy bacteria blobs.
 * Origin sits at bottom-center (y = 0).
 */
export function buildEvaporatorCutaway(opts: EvaporatorOpts): THREE.Group {
  const g = new THREE.Group();
  const timeF = opts.timeF ?? 0;

  const boxCol = opts.darkHousing ? "#1E293B" : "#334155";
  const housingM = getStudioMaterial(`evap_housing_${boxCol}`, {
    texPrefix: "Metal049A",
    color: boxCol,
    roughness: 0.42,
    metalness: 0.65,
  });
  const finColor = opts.frost > 0.35 ? "#A5F3FC" : "#CBD5E1";
  const finM = getStudioMaterial(`evap_fin_${finColor}`, {
    texPrefix: "Metal049A",
    color: finColor,
    roughness: 0.28,
    metalness: 0.85,
    emissive: opts.frost > 0.35 ? "#38BDF8" : "#000000",
    emissiveIntensity: opts.frost > 0.35 ? 0.45 * opts.frost : 0,
  });
  const copperM = getStudioMaterial("evap_copper", {
    color: "#C26A2B",
    roughness: 0.3,
    metalness: 0.88,
  });
  const panM = getStudioMaterial("evap_pan", { color: "#0F172A", roughness: 0.5, metalness: 0.3 });

  // Outer open-front cutaway casing (top, bottom, back, left, right)
  const back = new THREE.Mesh(bevelBox(1.85, 1.18, 0.08, 0.025), housingM);
  back.position.set(0, 0.62, -0.34);
  back.castShadow = true;
  back.receiveShadow = true;

  const top = new THREE.Mesh(bevelBox(1.88, 0.08, 0.74, 0.025), housingM);
  top.position.set(0, 1.2, 0);
  top.castShadow = true;

  const bottom = new THREE.Mesh(bevelBox(1.88, 0.09, 0.76, 0.025), housingM);
  bottom.position.set(0, 0.045, 0);
  bottom.castShadow = true;
  bottom.receiveShadow = true;

  const sideL = new THREE.Mesh(bevelBox(0.08, 1.18, 0.74, 0.025), housingM);
  sideL.position.set(-0.9, 0.62, 0);
  sideL.castShadow = true;

  const sideR = new THREE.Mesh(bevelBox(0.08, 1.18, 0.74, 0.025), housingM);
  sideR.position.set(0.9, 0.62, 0);
  sideR.castShadow = true;

  g.add(back, top, bottom, sideL, sideR);

  // Drip pan + pooled stagnant water at bottom
  const dripPan = new THREE.Mesh(bevelBox(1.62, 0.04, 0.56, 0.015), panM);
  dripPan.position.set(0.06, 0.1, 0.02);
  dripPan.receiveShadow = true;
  g.add(dripPan);

  if (opts.wet > 0.05) {
    const puddle = new THREE.Mesh(
      bevelBox(1.48, 0.02 + 0.025 * opts.wet, 0.46, 0.008),
      waterPond(opts.mold > 0.4 ? "#65A30D" : "#38BDF8")
    );
    puddle.position.set(0.06, 0.125, 0.02);
    g.add(puddle);
  }

  // Left-side multi-blade AC blower fan wheel
  const fanPivot = new THREE.Group();
  fanPivot.position.set(-0.56, 0.62, 0.04);
  fanPivot.rotation.z = opts.fanAngle;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 16), copperM);
  hub.rotation.x = Math.PI * 0.5;
  fanPivot.add(hub);
  const bladeM = clearcoatPaint(opts.cleanAir ? "#38BDF8" : "#94A3B8", 0.32);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const blade = new THREE.Mesh(bevelBox(0.085, 0.26, 0.025, 0.008), bladeM);
    blade.position.set(Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0);
    blade.rotation.z = a + 0.35;
    blade.rotation.y = 0.25;
    blade.castShadow = true;
    fanPivot.add(blade);
  }
  const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 10, 28), housingM);
  shroud.position.set(-0.56, 0.62, 0.04);
  g.add(fanPivot, shroud);

  // 14 parallel evaporator cooling fins + copper U-bends
  for (let i = 0; i < 14; i++) {
    const fx = -0.14 + i * 0.068;
    const fin = new THREE.Mesh(bevelBox(0.018, 0.78, 0.38, 0.005), finM);
    fin.position.set(fx, 0.62, 0.0);
    fin.castShadow = true;
    fin.receiveShadow = true;
    g.add(fin);
  }
  for (const py of [0.34, 0.54, 0.74, 0.94]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.02, 12), copperM);
    pipe.rotation.z = Math.PI * 0.5;
    pipe.position.set(0.32, py, 0.0);
    g.add(pipe);
    const uBend = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.024, 10, 18, Math.PI), copperM);
    uBend.rotation.z = -Math.PI * 0.5;
    uBend.position.set(0.82, py, 0.0);
    g.add(uBend);
  }

  // Glistening condensation droplets beading and dripping down the fins
  if (opts.wet > 0.05) {
    const dropM = clearcoatPaint("#7DD3FC", 0.05);
    for (let i = 0; i < 16; i++) {
      const dx = -0.1 + ((i * 7) % 13) * 0.072;
      const fall = ((timeF * 0.03 + i * 0.19) % 1) * opts.wet;
      const dy = 0.98 - fall * 0.82;
      const dz = 0.19 + (i % 2) * 0.03;
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.026 + (i % 3) * 0.006, 10, 10), dropM);
      drop.scale.set(0.85, 1.25, 0.85);
      drop.position.set(dx, dy, dz);
      g.add(drop);
    }
  }

  // Goofy cartoonish glowing green mold/bacteria party characters when mold > 0
  if (opts.mold > 0.05) {
    const moldM = neonGlow("#84CC16", 1.25 * opts.mold);
    const eyeWhite = getStudioMaterial("mold_eye_w", { color: "#FFFFFF", roughness: 0.3 });
    const eyeBlack = getStudioMaterial("mold_eye_b", { color: "#0F172A", roughness: 0.4 });
    const hatColors = ["#EC4899", "#FACC15", "#38BDF8", "#F97316", "#A855F7"];

    const blobs: [number, number, number, number][] = [
      [-0.02, 0.24, 0.18, 0.11],
      [0.24, 0.58, 0.21, 0.125],
      [0.52, 0.26, 0.19, 0.105],
      [0.66, 0.82, 0.18, 0.095],
      [0.12, 0.92, 0.18, 0.09],
    ];
    blobs.forEach(([bx, by, bz, r], idx) => {
      const sc = Math.min(1, opts.mold * 1.25);
      const hop = Math.abs(Math.sin(timeF * 0.24 + idx * 1.3)) * 0.055 * sc;
      const blob = new THREE.Group();
      blob.position.set(bx, by + hop, bz);
      blob.scale.setScalar(sc);

      const body = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14), moldM);
      body.scale.set(1.12, 0.92, 0.95);
      body.castShadow = true;
      blob.add(body);

      for (const ex of [-r * 0.34, r * 0.34]) {
        const ew = new THREE.Mesh(new THREE.SphereGeometry(r * 0.32, 10, 10), eyeWhite);
        ew.position.set(ex, r * 0.36, r * 0.72);
        const ep = new THREE.Mesh(new THREE.SphereGeometry(r * 0.16, 8, 8), eyeBlack);
        ep.position.set(ex + Math.sin(timeF * 0.15 + idx) * r * 0.07, r * 0.38, r * 0.94);
        blob.add(ew, ep);
      }

      // Tiny colorful party hat or cocktail umbrella
      const hatM = clearcoatPaint(hatColors[idx % hatColors.length], 0.25);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(r * 0.48, r * 0.95, 12), hatM);
      hat.position.set(0, r * 1.15, 0);
      hat.rotation.z = Math.sin(idx * 2.1) * 0.22;
      blob.add(hat);

      g.add(blob);
    });
  }

  // Clean airflow neon strips when cleanAir is true
  if (opts.cleanAir) {
    const stripM = neonGlow("#38BDF8", 2.2);
    for (const sy of [0.35, 0.62, 0.88]) {
      const strip = new THREE.Mesh(bevelBox(0.5, 0.025, 0.025, 0.008), stripM);
      strip.position.set(0.35, sy, 0.24);
      g.add(strip);
    }
  }

  return g;
}

/** Everyday analogy prop: Tall sweating iced-tea glass with ice cubes, straw & condensation beads. */
export function buildIcedTeaGlass(sweat = 1.0, timeF = 0): THREE.Group {
  const g = new THREE.Group();

  const glassM = getStudioMaterial("iced_tea_glass", {
    color: "#E0F2FE",
    roughness: 0.06,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.38,
  });
  const teaM = clearcoatPaint("#B45309", 0.12);
  const iceM = clearcoatPaint("#BAE6FD", 0.08);
  const strawM = clearcoatPaint("#EF4444", 0.25);
  const dropM = clearcoatPaint("#7DD3FC", 0.04);

  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.72, 24), glassM);
  cup.position.y = 0.36;
  cup.castShadow = true;

  const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.17, 0.54, 24), teaM);
  tea.position.y = 0.29;
  g.add(tea, cup);

  // Floating ice cubes
  for (const [ix, iy, iz, rx] of [
    [-0.06, 0.52, 0.03, 0.3],
    [0.07, 0.5, -0.05, -0.4],
    [0.0, 0.56, 0.06, 0.2],
  ] as [number, number, number, number][]) {
    const ice = new THREE.Mesh(bevelBox(0.11, 0.11, 0.11, 0.02), iceM);
    ice.position.set(ix, iy + Math.sin(timeF * 0.12 + ix * 8) * 0.01, iz);
    ice.rotation.set(rx, rx * 1.4, 0.2);
    g.add(ice);
  }

  // Striped drinking straw
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.92, 10), strawM);
  straw.position.set(0.08, 0.5, 0.02);
  straw.rotation.z = -0.22;
  g.add(straw);

  // Sweating condensation water droplets sliding down outside of glass
  if (sweat > 0.05) {
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + 0.3;
      const slide = ((timeF * 0.025 + i * 0.17) % 1) * sweat;
      const y = 0.62 - slide * 0.48;
      const r = 0.195 + ((y / 0.72) * 0.045);
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), dropM);
      drop.scale.set(0.85, 1.3, 0.85);
      drop.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
      g.add(drop);
    }
  }

  return g;
}

/** Cluster of colorful hanging pine-tree car air fresheners (s03 visual gag). */
export function buildAirFreshenerCluster(count = 6, sway = 0): THREE.Group {
  const g = new THREE.Group();
  const colors = ["#F472B6", "#92400E", "#FEF08A", "#EC4899", "#A855F7", "#FDE047"];
  const stringM = getStudioMaterial("freshener_str", { color: "#E2E8F0", roughness: 0.7 });

  for (let i = 0; i < count; i++) {
    const item = new THREE.Group();
    const ox = (i - (count - 1) * 0.5) * 0.14;
    const oz = ((i % 2) - 0.5) * 0.08;
    item.position.set(ox, 0, oz);
    item.rotation.z = Math.sin(sway + i * 1.1) * 0.16;

    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 6), stringM);
    str.position.y = -0.07;

    const treeM = clearcoatPaint(colors[i % colors.length], 0.35);
    const tier1 = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.12, 8), treeM);
    tier1.position.y = -0.19;
    const tier2 = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.13, 8), treeM);
    tier2.position.y = -0.27;
    const trunk = new THREE.Mesh(bevelBox(0.03, 0.05, 0.015, 0.004), clearcoatPaint("#78350F", 0.5));
    trunk.position.y = -0.35;

    item.add(str, tier1, tier2, trunk);
    g.add(item);
  }
  return g;
}

/** Goofy cartoon striped smelly sock peeking under the seat (s10 twist gag). */
export function buildStinkSockProp(): THREE.Group {
  const g = new THREE.Group();
  const sockWhite = clearcoatPaint("#F8FAFC", 0.65);
  const stripeRed = clearcoatPaint("#EF4444", 0.55);
  const cuffBlue = clearcoatPaint("#1D4ED8", 0.55);
  const grimeGreen = clearcoatPaint("#A3E635", 0.7);

  // Curved ankle-to-toe tube
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.42, 0),
    new THREE.Vector3(0.02, 0.22, 0.02),
    new THREE.Vector3(0.08, 0.08, 0.14),
    new THREE.Vector3(0.18, 0.07, 0.34),
  ]);
  const sockMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.082, 14, false), sockWhite);
  sockMesh.castShadow = true;

  const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.086, 14, 12), grimeGreen);
  toeCap.position.set(0.18, 0.07, 0.35);
  toeCap.scale.set(1.0, 0.9, 1.25);

  const heel = new THREE.Mesh(new THREE.SphereGeometry(0.084, 12, 10), grimeGreen);
  heel.position.set(0.04, 0.085, 0.05);

  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.024, 10, 20), cuffBlue);
  cuff.rotation.x = Math.PI * 0.5;
  cuff.position.set(0, 0.42, 0);

  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.018, 8, 20), stripeRed);
  stripe.rotation.x = Math.PI * 0.5;
  stripe.position.set(0.006, 0.34, 0.008);

  g.add(sockMesh, toeCap, heel, cuff, stripe);
  return g;
}

/** Layered cartoon stink plume or clean fresh-air breeze puffs using softPuffTex sprite bursts. */
export function buildStinkCloud(
  origin: [number, number, number],
  phase: number,
  opts: { color?: string; secondaryColor?: string; count?: number; spread?: number; scale?: number; seed?: number } = {}
): THREE.Group {
  const g = new THREE.Group();
  const p1 = ((phase % 1) + 1) % 1;
  const p2 = ((phase + 0.5) % 1 + 1) % 1;
  const spread = opts.spread ?? 0.95;
  const scale = opts.scale ?? 0.95;
  const count = opts.count ?? 8;

  g.add(
    buildDustBurst(origin, p1, {
      count,
      color: opts.color ?? "#84CC16",
      spread,
      maxScale: scale,
      seed: opts.seed ?? 31,
    })
  );
  g.add(
    buildDustBurst([origin[0], origin[1] + 0.18, origin[2] + 0.1], p2, {
      count: Math.max(4, Math.floor(count * 0.7)),
      color: opts.secondaryColor ?? "#BEF264",
      spread: spread * 0.85,
      maxScale: scale * 0.82,
      seed: (opts.seed ?? 31) + 9,
    })
  );
  return g;
}
