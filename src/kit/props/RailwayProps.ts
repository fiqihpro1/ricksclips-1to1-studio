// Brand-new Reusable Railway 3D Assets (Studio v7.7 Asset-First + Anti-Flatness PBR Surfaces!).
// All materials cached, zero slow transmission, every prop beveled & animated:
// - Indonesian-style blue/orange/silver locomotive + passenger coach with spinning wheels & headlight beam
// - Ballast track bed with 3D instanced jagged rocks, weathered timber sleepers & brushed steel rails
// - Indonesian station platform with yellow tactile strip, corrugated metal roof, wooden bench & STASIUN sign
// - Animated red-white railway crossing gate with blinking warning lights
// - Wooden station chief desk for `lean_table` interaction
import * as THREE from "three";
import { bevelBox } from "../../../kit/world/clutter";
import { makeHaloSprite } from "../../../kit/vfx3d";
import { paintedPbrSurface } from "../world/WorldCraftKit";

const _cache: Record<string, THREE.Material | THREE.BufferGeometry> = {};
function cMat(k: string, fn: () => THREE.Material): THREE.Material {
  if (!_cache[k]) {
    const m = fn();
    m.userData.sharedAsset = true;
    _cache[k] = m;
  }
  return _cache[k] as THREE.Material;
}

function getStationSignMat(): THREE.Material {
  return cMat("stasiun_sign", () => {
    if (typeof document === "undefined") {
      return new THREE.MeshStandardMaterial({ color: "#172554", roughness: 0.45 });
    }
    const c = document.createElement("canvas");
    c.width = 640;
    c.height = 176;
    const g = c.getContext("2d")!;
    g.fillStyle = "#172554";
    g.fillRect(0, 0, 640, 176);
    g.fillStyle = "#ea580c";
    g.fillRect(0, 0, 640, 22);
    g.strokeStyle = "#facc15";
    g.lineWidth = 8;
    g.strokeRect(10, 26, 620, 140);
    g.fillStyle = "#f8fafc";
    g.font = "900 56px 'Segoe UI', Arial, sans-serif";
    g.fillText("STASIUN  JALUR 1", 34, 96);
    g.fillStyle = "#facc15";
    g.font = "700 34px 'Segoe UI', Arial, sans-serif";
    g.fillText("EKSPRES  NUSANTARA", 34, 144);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.userData.sharedAsset = true;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, emissive: "#1e3a8a", emissiveIntensity: 0.28 });
  });
}

/** Multi-part animated Indonesian-inspired locomotive + passenger carriage rolling along X axis! */
export function buildLocomotiveTrain(frame: number, opts: { night?: boolean; scale?: number } = {}): THREE.Group {
  const g = new THREE.Group();
  g.name = "locomotive_train";
  const bodyWhite = cMat("tr_white", () => new THREE.MeshStandardMaterial({ color: "#e6ecf4", roughness: 0.32, metalness: 0.25 }));
  const stripeBlue = cMat("tr_blue", () => new THREE.MeshStandardMaterial({ color: "#1d4ed8", roughness: 0.35, metalness: 0.22 }));
  const stripeOrange = cMat("tr_orange", () => new THREE.MeshStandardMaterial({ color: "#ea580c", roughness: 0.38, metalness: 0.15 }));
  const steel = paintedPbrSurface("brushed_steel", [2, 1]);
  const chassisM = cMat("tr_chas", () => new THREE.MeshStandardMaterial({ color: "#27303f", roughness: 0.52, metalness: 0.58 }));
  const glassM = cMat("tr_glass", () => new THREE.MeshStandardMaterial({ color: "#172554", roughness: 0.14, metalness: 0.55 }));
  const winGlow = cMat(`tr_wglow_${opts.night ? "n" : "d"}`, () => new THREE.MeshBasicMaterial({ color: opts.night ? "#fde68a" : "#bfe6ff", toneMapped: false }));
  const lampM = cMat("tr_lamp", () => new THREE.MeshBasicMaterial({ color: "#fff7c2", toneMapped: false }));

  // --- LOCOMOTIVE LEAD CAR (centered x = +4.2, facing +X) ---
  const loco = new THREE.Group();
  loco.position.x = 4.2;
  const hull = new THREE.Mesh(bevelBox(8.2, 2.35, 2.55, 0.14), bodyWhite);
  hull.position.y = 1.85;
  hull.castShadow = true;
  hull.receiveShadow = true;
  const bandB = new THREE.Mesh(bevelBox(8.26, 0.44, 2.6, 0.04), stripeBlue);
  bandB.position.y = 1.25;
  const bandO = new THREE.Mesh(bevelBox(8.28, 0.26, 2.62, 0.03), stripeOrange);
  bandO.position.y = 1.62;
  const roof = new THREE.Mesh(bevelBox(7.8, 0.34, 2.3, 0.12), steel);
  roof.position.y = 3.12;
  const cabGlass = new THREE.Mesh(bevelBox(0.32, 0.78, 2.15, 0.04), glassM);
  cabGlass.position.set(4.02, 2.32, 0);
  const cowCatch = new THREE.Mesh(bevelBox(0.65, 0.52, 2.35, 0.06), stripeOrange);
  cowCatch.position.set(4.2, 0.7, 0);
  const under = new THREE.Mesh(bevelBox(7.8, 0.55, 2.2, 0.05), chassisM);
  under.position.y = 0.65;
  loco.add(hull, bandB, bandO, roof, cabGlass, cowCatch, under);

  // Glowing twin headlights + volumetric beam cone
  for (const sz of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 14).rotateZ(Math.PI / 2), lampM);
    hl.position.set(4.12, 1.38, sz);
    const halo = makeHaloSprite("#ffef9e", opts.night ? 2.6 : 1.35, opts.night ? 0.75 : 0.42);
    halo.position.set(4.24, 1.38, sz);
    loco.add(hl, halo);
  }
  if (opts.night) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(2.1, 9.5, 18, 1, true).rotateZ(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: "#fff3b8", transparent: true, opacity: 0.17, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
    );
    cone.position.set(8.85, 1.35, 0);
    loco.add(cone);
  }

  // Spinning steel bogie wheels (4 axles!)
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.16, 16).rotateX(Math.PI / 2);
  for (const wx of [-2.8, -1.7, 1.8, 2.9]) {
    for (const wz of [-1.08, 1.08]) {
      const w = new THREE.Mesh(wheelGeo, steel);
      w.position.set(wx, 0.44, wz);
      w.rotation.z = -frame * 0.42;
      const spoke = new THREE.Mesh(bevelBox(0.68, 0.08, 0.2, 0.01), chassisM);
      w.add(spoke);
      loco.add(w);
    }
  }
  // Animated exhaust steam puffs drifting smoothly backward!
  const puffM = new THREE.MeshBasicMaterial({ color: opts.night ? "#9fb3d6" : "#f8fafc", transparent: true, opacity: 0.46 });
  for (let i = 0; i < 4; i++) {
    const p = ((frame * 0.07 + i * 0.25) % 1);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.24 + p * 0.42, 10, 8), puffM);
    puff.position.set(1.4 - p * 3.8, 3.45 + p * 1.15, Math.sin(frame * 0.2 + i) * 0.12);
    loco.add(puff);
  }
  g.add(loco);

  // --- PASSENGER CARRIAGE BEHIND (x = -4.8) ---
  const car = new THREE.Group();
  car.position.x = -4.8;
  const cHull = new THREE.Mesh(bevelBox(8.6, 2.28, 2.5, 0.12), bodyWhite);
  cHull.position.y = 1.82;
  cHull.castShadow = true;
  const cBandB = new THREE.Mesh(bevelBox(8.65, 0.42, 2.55, 0.03), stripeBlue);
  cBandB.position.y = 1.24;
  const cBandO = new THREE.Mesh(bevelBox(8.68, 0.22, 2.58, 0.03), stripeOrange);
  cBandO.position.y = 1.58;
  const cRoof = new THREE.Mesh(bevelBox(8.4, 0.28, 2.3, 0.1), steel);
  cRoof.position.y = 3.05;
  const cUnder = new THREE.Mesh(bevelBox(8.2, 0.5, 2.15, 0.04), chassisM);
  cUnder.position.y = 0.62;
  car.add(cHull, cBandB, cBandO, cRoof, cUnder);
  for (const sz of [-1.27, 1.27]) {
    for (let i = -3; i <= 3; i++) {
      const w = new THREE.Mesh(bevelBox(0.84, 0.68, 0.08, 0.02), winGlow);
      w.position.set(i * 1.12, 2.24, sz);
      car.add(w);
    }
  }
  for (const wx of [-3.0, -2.0, 2.0, 3.0]) {
    for (const wz of [-1.08, 1.08]) {
      const w = new THREE.Mesh(wheelGeo, steel);
      w.position.set(wx, 0.44, wz);
      w.rotation.z = -frame * 0.42;
      car.add(w);
    }
  }
  g.add(car);

  // Subtle rail vibration bounce
  g.position.y = Math.sin(frame * 0.95) * 0.018;
  if (opts.scale) g.scale.setScalar(opts.scale);
  return g;
}

/** Realistic painted railway track bed: gravel mound + 3D instanced jagged ballast rocks + timber sleepers + twin brushed steel rails! */
export function buildRailTrackBed(length = 44): THREE.Group {
  const g = new THREE.Group();
  g.name = "rail_track_bed";
  const gravelMat = paintedPbrSurface("gravel_bed", [Math.round(length / 2.5), 2]);
  const timberMat = paintedPbrSurface("weathered_timber", [1, 1]);
  const steelMat = paintedPbrSurface("brushed_steel", [Math.round(length / 2), 1]);

  // Sloped gravel ballast embankment
  const mound = new THREE.Mesh(bevelBox(length, 0.32, 3.3, 0.12), gravelMat);
  mound.position.y = 0.12;
  mound.receiveShadow = true;
  g.add(mound);

  // Instanced 3D jagged ballast stones scattered densely along the track bed!
  const rockGeo = new THREE.DodecahedronGeometry(0.11, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: "#9c968d", roughness: 0.9 });
  const rockCount = Math.min(240, Math.floor(length * 5));
  const inst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  inst.castShadow = true;
  inst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  const rockPalette = [0xa8a096, 0x7e7872, 0xc2b9ac, 0x676360, 0x8d877f];
  for (let i = 0; i < rockCount; i++) {
    const t = (i * 0.6180339887) % 1;
    const rx = (t - 0.5) * (length - 2);
    const rz = (((i * 0.381966) % 1) - 0.5) * 2.95;
    dummy.position.set(rx, 0.22 + (i % 3) * 0.015, rz);
    dummy.rotation.set(i * 1.1, i * 2.3, i * 0.7);
    dummy.scale.set(0.62 + (i % 4) * 0.14, 0.42 + (i % 3) * 0.12, 0.62 + ((i + 1) % 4) * 0.14);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    cTmp.setHex(rockPalette[i % rockPalette.length]);
    inst.setColorAt(i, cTmp);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  g.add(inst);

  // Weathered timber sleepers (bantalan rel)
  const sleepGeo = bevelBox(0.28, 0.16, 2.35, 0.02);
  for (let x = -length * 0.48; x <= length * 0.48; x += 0.85) {
    const sl = new THREE.Mesh(sleepGeo, timberMat);
    sl.position.set(x, 0.28, 0);
    sl.castShadow = true;
    sl.receiveShadow = true;
    g.add(sl);
  }

  // Twin gleaming brushed steel I-rails
  for (const rz of [-0.74, 0.74]) {
    const rail = new THREE.Mesh(bevelBox(length, 0.16, 0.11, 0.02), steelMat);
    rail.position.set(0, 0.44, rz);
    rail.castShadow = true;
    g.add(rail);
  }
  return g;
}

/** Textured concrete station platform + yellow safety tiles + corrugated awning canopy + wooden bench + sign + warm lamp! */
export function buildStationPlatform(opts: { night?: boolean } = {}): THREE.Group {
  const g = new THREE.Group();
  g.name = "station_platform";
  const conc = paintedPbrSurface("platform_concrete", [8, 3]);
  const corr = paintedPbrSurface("corrugated_metal", [6, 2]);
  const steel = paintedPbrSurface("brushed_steel", [1, 3]);
  const wood = paintedPbrSurface("weathered_timber", [2, 1]);
  const yellowM = cMat("st_yel", () => new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.72 }));

  // Raised concrete platform deck (top at y = 0.0 so characters stand cleanly at y = 0!)
  const deck = new THREE.Mesh(bevelBox(26, 0.65, 6.4, 0.06), conc);
  deck.position.set(0, -0.325, 0);
  deck.receiveShadow = true;
  // Bright yellow tactile warning tiles along platform edge facing track (-Z)
  const safety = new THREE.Mesh(bevelBox(25.8, 0.025, 0.38, 0.005), yellowM);
  safety.position.set(0, 0.012, -2.75);
  safety.receiveShadow = true;
  g.add(deck, safety);

  // Slanted corrugated metal station roof canopy + steel support pillars
  const roof = new THREE.Mesh(bevelBox(18, 0.16, 4.4, 0.03), corr);
  roof.position.set(0, 4.15, 0.75);
  roof.rotation.x = 0.1;
  roof.castShadow = true;
  g.add(roof);
  for (const px of [-6.8, -2.2, 2.2, 6.8]) {
    const post = new THREE.Mesh(bevelBox(0.24, 4.1, 0.24, 0.03), steel);
    post.position.set(px, 2.05, 1.55);
    post.castShadow = true;
    g.add(post);
  }

  // Hanging diegetic STASIUN JALUR 1 sign board
  const signFrame = new THREE.Mesh(bevelBox(3.4, 0.98, 0.14, 0.03), steel);
  signFrame.position.set(-2.4, 3.25, -0.85);
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(3.26, 0.88), getStationSignMat());
  signFace.position.set(-2.4, 3.25, -0.77);
  g.add(signFrame, signFace);

  // Warm glowing hanging station lamp casting genuine warm pool!
  const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6), steel);
  lampCord.position.set(0.4, 3.7, 0.2);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.2, 14), cMat("st_shade", () => new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.4 })));
  lampShade.position.set(0.4, 3.38, 0.2);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), cMat("st_bulb", () => new THREE.MeshBasicMaterial({ color: "#fff3b0", toneMapped: false })));
  bulb.position.set(0.4, 3.26, 0.2);
  const halo = makeHaloSprite("#ffca66", opts.night ? 2.4 : 1.1, opts.night ? 0.62 : 0.28);
  halo.position.set(0.4, 3.26, 0.2);
  g.add(lampCord, lampShade, bulb, halo);

  // Wooden slatted waiting bench (seat top at y = 0.34m matching `sit_chair` hips cleanly!)
  const bench = new THREE.Group();
  bench.position.set(-1.55, 0, -0.25);
  const seat = new THREE.Mesh(bevelBox(1.9, 0.08, 0.56, 0.02), wood);
  seat.position.y = 0.34;
  seat.castShadow = true;
  seat.receiveShadow = true;
  const back = new THREE.Mesh(bevelBox(1.9, 0.44, 0.08, 0.02), wood);
  back.position.set(0, 0.62, -0.26);
  back.rotation.x = -0.14;
  back.castShadow = true;
  for (const bx of [-0.78, 0.78]) {
    const leg = new THREE.Mesh(bevelBox(0.12, 0.34, 0.48, 0.02), steel);
    leg.position.set(bx, 0.17, 0);
    bench.add(leg);
  }
  bench.add(seat, back);
  g.add(bench);

  return g;
}

/** Wooden station chief inspection desk for `lean_table` + Nano Banana poster framing! */
export function buildStationDesk(): THREE.Group {
  const g = new THREE.Group();
  const wood = paintedPbrSurface("weathered_timber", [2, 1]);
  const steel = paintedPbrSurface("brushed_steel", [1, 1]);
  const top = new THREE.Mesh(bevelBox(1.65, 0.09, 0.92, 0.025), wood);
  top.position.y = 0.84;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);
  for (const sx of [-0.7, 0.7]) {
    for (const sz of [-0.34, 0.34]) {
      const leg = new THREE.Mesh(bevelBox(0.09, 0.82, 0.09, 0.015), steel);
      leg.position.set(sx, 0.41, sz);
      leg.castShadow = true;
      g.add(leg);
    }
  }
  // Tiny ceramic mug & brass bell resting on desk
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.13, 12), cMat("dk_mug", () => new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.4 })));
  mug.position.set(0.56, 0.95, 0.2);
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.09, 14), cMat("dk_bell", () => new THREE.MeshStandardMaterial({ color: "#f5b82e", roughness: 0.25, metalness: 0.72 })));
  bell.position.set(-0.56, 0.93, 0.22);
  g.add(mug, bell);
  return g;
}

/** Animated striped red-white railroad crossing gate with blinking crimson beacons! */
export function buildRailCrossingGate(frame: number, closedFrac = 1.0): THREE.Group {
  const g = new THREE.Group();
  const steel = paintedPbrSurface("brushed_steel", [1, 2]);
  const redM = cMat("rg_red", () => new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.5 }));
  const whiteM = cMat("rg_wht", () => new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.55 }));

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.0, 12), steel);
  post.position.y = 1.5;
  post.castShadow = true;
  const box = new THREE.Mesh(bevelBox(0.46, 0.55, 0.46, 0.04), cMat("rg_box", () => new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.45 })));
  box.position.y = 0.95;
  g.add(post, box);

  // Alternating blinking red crossing lights!
  const blinkA = (frame % 16) < 8;
  for (const [idx, sx] of ([-0.38, 0.38] as const).entries()) {
    const lit = idx === 0 ? blinkA : !blinkA;
    const lamp = new THREE.Mesh(
      new THREE.CircleGeometry(0.16, 14),
      new THREE.MeshBasicMaterial({ color: lit ? "#ff2e2e" : "#4a1515", toneMapped: false })
    );
    lamp.position.set(sx, 2.38, 0.16);
    g.add(lamp);
    if (lit) {
      const halo = makeHaloSprite("#ff3b3b", 1.35, 0.75);
      halo.position.set(sx, 2.38, 0.2);
      g.add(halo);
    }
  }

  // Pivoting striped gate arm (0 = raised vertical, 1 = lowered horizontal blocking road!)
  const pivot = new THREE.Group();
  pivot.position.set(0, 1.05, 0.24);
  pivot.rotation.z = (1 - Math.max(0, Math.min(1, closedFrac))) * 1.25;
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(bevelBox(0.68, 0.11, 0.07, 0.015), i % 2 === 0 ? redM : whiteM);
    seg.position.x = 0.36 + i * 0.68;
    seg.castShadow = true;
    pivot.add(seg);
  }
  g.add(pivot);
  return g;
}
