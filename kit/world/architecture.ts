import * as THREE from "three";
import {
  architecturalFacade,
  architecturalGlass,
  clearcoatPaint,
  getStudioMaterial,
  neonGlow,
  stucco,
} from "../assets/materials";
import { cloneGameModel, makePbrMaterial } from "../sets/glb";
import { makeLightShaft } from "../vfx3d";
import { bevelBox, buildAcUnit } from "./clutter";
import type { WorldBuildingDef } from "./zones";

function markShared<T extends THREE.Object3D>(obj: T): T {
  obj.userData.sharedAsset = true;
  obj.traverse((c) => {
    c.userData.sharedAsset = true;
    const m = c as THREE.Mesh;
    if (m.isMesh) {
      if (m.geometry) m.geometry.userData.sharedAsset = true;
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mat of mats) {
        if (mat) mat.userData.sharedAsset = true;
      }
    }
  });
  return obj;
}

/** High-DPI futuristic hologram billboard panel with glowing accent border. */
export function buildHologramBillboard(
  title: string,
  subtitle: string,
  accentHex = "#00E5FF",
  w = 6.2,
  h = 2.8
): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = Math.round((1024 * h) / w);
  const ctx = c.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
  grad.addColorStop(0, "rgba(8, 16, 36, 0.94)");
  grad.addColorStop(1, "rgba(18, 30, 62, 0.94)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle futuristic scanlines & grid accent
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 2;
  for (let y = 24; y < c.height; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(c.width, y);
    ctx.stroke();
  }

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, c.width - 24, c.height - 24);

  ctx.fillStyle = accentHex;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 94px 'Arial Black', 'Segoe UI', sans-serif";
  ctx.fillText(title, c.width / 2, c.height * 0.4);

  ctx.fillStyle = "#E2E8F0";
  ctx.font = "700 44px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(subtitle, c.width / 2, c.height * 0.72);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.userData.sharedAsset = true;

  const frameMat = getStudioMaterial(`holo_frame_${accentHex}`, {
    texPrefix: "Metal049A",
    color: "#3B495E",
    metalness: 0.78,
    roughness: 0.28,
  });
  const back = new THREE.Mesh(bevelBox(w + 0.24, h + 0.24, 0.16, 0.04), frameMat);
  const screenMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.96,
    toneMapped: false,
  });
  screenMat.userData.sharedAsset = true;
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMat);
  front.position.z = 0.09;

  // Crisp HDR neon border tubes around billboard for soft bloom
  const borderM = neonGlow(accentHex, 2.2);
  const topBar = new THREE.Mesh(bevelBox(w + 0.22, 0.06, 0.06, 0.015), borderM);
  topBar.position.set(0, h * 0.5 + 0.08, 0.09);
  const botBar = new THREE.Mesh(bevelBox(w + 0.22, 0.06, 0.06, 0.015), borderM);
  botBar.position.set(0, -h * 0.5 - 0.08, 0.09);
  g.add(back, front, topBar, botBar);
  return markShared(g);
}

/**
 * Tiered futuristic skyscraper / lab tower with podium, setback shafts,
 * structural exoskeleton fins, glowing horizontal skybands, rooftop crown, & optional hologram billboard.
 */
export function buildFuturisticSkyscraper(b: WorldBuildingDef, night: boolean): THREE.Group {
  const g = new THREE.Group();
  g.name = b.id;

  const accent = b.accent ?? (b.district === "scifi" ? "#00E5FF" : b.district === "civic" ? "#F59E0B" : "#38BDF8");
  const facadeMat = b.facadeTex
    ? architecturalFacade(
        b.facadeTex,
        b.tint,
        [Math.max(2, Math.round(b.w / 3.5)), Math.max(4, Math.round(b.h / 4))],
        night
      )
    : stucco(b.tint);

  const frameMat = getStudioMaterial(`neo_frame_${b.district}`, {
    texPrefix: "Metal049A",
    color: "#4B5B70",
    repeat: [2, 6],
    roughness: 0.35,
    metalness: 0.75,
    normalScale: 0.9,
  });
  const glassMat = architecturalGlass("#8ECBF0", night ? 0.52 : 0.36);
  const neonMat = neonGlow(accent, night ? 2.4 : 0.75);

  // 1. Double-height podium + recessed glass lobby + vertical entrance fins (beveled edges catch specular highlights)
  const podH = Math.min(4.8, b.h * 0.24);
  const podBase = new THREE.Mesh(bevelBox(b.w, 0.7, b.d, 0.08), frameMat);
  podBase.position.set(0, 0.35, 0);
  podBase.castShadow = true;
  podBase.receiveShadow = true;
  g.add(podBase);

  const podCap = new THREE.Mesh(bevelBox(b.w * 1.01, 0.65, b.d * 1.01, 0.08), frameMat);
  podCap.position.set(0, podH - 0.3, 0);
  podCap.castShadow = true;
  g.add(podCap);

  const lobby = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.9, podH - 0.7, b.d * 0.9), glassMat);
  lobby.position.set(0, podH * 0.5, 0);
  g.add(lobby);

  const lobbyCore = new THREE.Mesh(
    new THREE.BoxGeometry(b.w * 0.72, podH - 1.0, b.d * 0.72),
    neonGlow(accent, night ? 1.45 : 0.35)
  );
  lobbyCore.position.set(0, podH * 0.5, 0);
  g.add(lobbyCore);

  // 2. Stepped tiered upper shaft (lower + mid + setback crown)
  const remH = Math.max(3, b.h - podH - 2.2);
  const t1H = remH * 0.62;
  const t2H = remH * 0.38;

  const tier1 = new THREE.Mesh(bevelBox(b.w * 0.92, t1H, b.d * 0.92, 0.12), facadeMat);
  tier1.position.set(0, podH + t1H * 0.5, 0);
  tier1.castShadow = true;
  tier1.receiveShadow = true;
  g.add(tier1);

  const skyBand = new THREE.Mesh(bevelBox(b.w * 0.96, 0.28, b.d * 0.96, 0.05), neonMat);
  skyBand.position.set(0, podH + t1H, 0);
  g.add(skyBand);

  const tier2 = new THREE.Mesh(bevelBox(b.w * 0.78, t2H, b.d * 0.78, 0.1), facadeMat);
  tier2.position.set(0, podH + t1H + t2H * 0.5, 0);
  tier2.castShadow = true;
  tier2.receiveShadow = true;
  g.add(tier2);

  // 3. External structural exoskeleton corner ribs & center mullions
  const totalShaftH = t1H + t2H * 0.92;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const col = new THREE.Mesh(bevelBox(0.45, podH + t1H, 0.45, 0.07), frameMat);
      col.position.set(sx * (b.w * 0.47), (podH + t1H) * 0.5, sz * (b.d * 0.47));
      g.add(col);
    }
  }
  for (const sign of [-1, 0, 1]) {
    const fin = new THREE.Mesh(bevelBox(0.24, totalShaftH, b.d * 0.95, 0.05), frameMat);
    fin.position.set(sign * b.w * 0.28, podH + totalShaftH * 0.5, 0);
    g.add(fin);
  }

  // 4. Sculpted rooftop crown (dome / twin spires / helipad) + HVAC units
  const roofY = podH + t1H + t2H;
  const crownDeck = new THREE.Mesh(bevelBox(b.w * 0.72, 1.1, b.d * 0.72, 0.1), frameMat);
  crownDeck.position.set(0, roofY + 0.55, 0);
  crownDeck.castShadow = true;
  g.add(crownDeck);

  // Facade-mounted & rooftop outdoor AC condensers for real architectural micro-detail
  if (b.h >= 12) {
    const acFace = b.billboard?.face === "s" ? "n" : "s";
    const ac1 = buildAcUnit("outdoor");
    ac1.position.set(b.w * 0.16, podH + 1.4, acFace === "s" ? b.d * 0.46 + 0.16 : -b.d * 0.46 - 0.16);
    if (acFace === "n") ac1.rotation.y = Math.PI;
    const ac2 = buildAcUnit("outdoor");
    ac2.position.set(b.w * 0.16, podH + 4.0, ac1.position.z);
    if (acFace === "n") ac2.rotation.y = Math.PI;
    g.add(ac1, ac2);

    if (b.rooftop !== "dome") {
      const roofAc = buildAcUnit("outdoor");
      roofAc.scale.setScalar(1.25);
      roofAc.position.set(-b.w * 0.2, roofY + 1.1, b.d * 0.18);
      g.add(roofAc);
    }
  }

  const crownNeon = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.74, 0.18, b.d * 0.74), neonMat);
  crownNeon.position.set(0, roofY + 1.12, 0);
  g.add(crownNeon);

  if (b.rooftop === "dome") {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(Math.min(b.w, b.d) * 0.28, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
      glassMat
    );
    dome.position.set(0, roofY + 1.1, 0);
    g.add(dome);
  } else if (b.rooftop === "helipad") {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(b.w * 0.26, b.w * 0.28, 0.18, 24), frameMat);
    pad.position.set(0, roofY + 1.2, 0);
    const padRing = new THREE.Mesh(new THREE.TorusGeometry(b.w * 0.23, 0.08, 8, 32), neonMat);
    padRing.rotation.x = Math.PI * 0.5;
    padRing.position.set(0, roofY + 1.32, 0);
    g.add(pad, padRing);
  } else {
    for (const sx of [-b.w * 0.14, b.w * 0.14]) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.22, 4.2, 10), frameMat);
      spire.position.set(sx, roofY + 3.1, 0);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), neonMat);
      beacon.position.set(sx, roofY + 5.25, 0);
      g.add(spire, beacon);
    }
  }

  // 5. Optional futuristic hologram billboard mounted cleanly on facade
  if (b.billboard) {
    const hb = buildHologramBillboard(b.billboard.title, b.billboard.subtitle, accent, Math.min(b.w * 0.78, 7.2), 2.8);
    const yMount = Math.min(roofY - 1.5, Math.max(podH + 3.5, b.h * 0.42));
    if (b.billboard.face === "s") {
      hb.position.set(0, yMount, b.d * 0.49);
    } else if (b.billboard.face === "n") {
      hb.position.set(0, yMount, -b.d * 0.49);
      hb.rotation.y = Math.PI;
    } else if (b.billboard.face === "e") {
      hb.position.set(b.w * 0.49, yMount, 0);
      hb.rotation.y = Math.PI * 0.5;
    } else {
      hb.position.set(-b.w * 0.49, yMount, 0);
      hb.rotation.y = -Math.PI * 0.5;
    }
    g.add(hb);
  }

  g.position.set(b.cx, 0.12, b.cz);
  g.rotation.y = b.yaw ?? 0;
  return markShared(g);
}

/** Enclosed high-altitude titanium & glowing glass skybridge spanning two towers. */
export function buildSkybridge(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y: number,
  width = 2.8,
  night = false
): THREE.Group {
  const g = new THREE.Group();
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);

  const metalM = getStudioMaterial("skybridge_metal", {
    texPrefix: "Metal049A",
    color: "#475569",
    metalness: 0.75,
    roughness: 0.3,
  });
  const glassM = architecturalGlass("#93C5FD", 0.45);
  const ledM = neonGlow("#00E5FF", night ? 2.4 : 0.8);

  const deck = new THREE.Mesh(bevelBox(width, 0.38, len, 0.06), metalM);
  const roof = new THREE.Mesh(bevelBox(width + 0.18, 0.3, len, 0.06), metalM);
  roof.position.y = 2.6;
  const hull = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, 2.25, len * 0.98), glassM);
  hull.position.y = 1.3;
  const ledL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, len), ledM);
  ledL.position.set(-width * 0.46, -0.18, 0);
  const ledR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, len), ledM);
  ledR.position.set(width * 0.46, -0.18, 0);

  g.add(deck, roof, hull, ledL, ledR);
  const ribs = Math.max(3, Math.floor(len / 4));
  for (let i = 1; i < ribs; i++) {
    const rz = -len * 0.5 + (i / ribs) * len;
    const rib = new THREE.Mesh(bevelBox(width + 0.14, 2.8, 0.22, 0.04), metalM);
    rib.position.set(0, 1.3, rz);
    g.add(rib);
  }

  g.position.set((x0 + x1) * 0.5, y, (z0 + z1) * 0.5);
  g.rotation.y = angle;
  return markShared(g);
}

/** Elevated continuous maglev monorail track mounted on sidewalk Y-pylons. */
export function buildElevatedMonorail(
  pylons: { x: number; z: number }[],
  y = 12.0,
  night = false
): THREE.Group {
  const g = new THREE.Group();
  g.name = "world_monorail_track";
  const concreteM = getStudioMaterial("mono_concrete", {
    texPrefix: "concrete_wall_001",
    color: "#8C9AB0",
    repeat: [2, 4],
    roughness: 0.85,
  });
  const railM = getStudioMaterial("mono_rail", {
    texPrefix: "Metal049A",
    color: "#3B495E",
    roughness: 0.34,
    metalness: 0.78,
  });
  const glowM = neonGlow("#00E5FF", night ? 2.5 : 0.95);

  for (const p of pylons) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, y - 0.5, 14), concreteM);
    col.position.set(p.x, (y - 0.5) * 0.5 + 0.12, p.z);
    col.castShadow = true;
    const cap = new THREE.Mesh(bevelBox(2.8, 0.75, 1.6, 0.1), concreteM);
    cap.position.set(p.x, y - 0.45, p.z);
    g.add(col, cap);
  }

  const pts = pylons.map((p) => new THREE.Vector3(p.x, y, p.z));
  const curve = new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.18);
  const segs = 120;
  const trackGeo = new THREE.TubeGeometry(curve, segs, 0.58, 8, true);
  const track = new THREE.Mesh(trackGeo, railM);
  const stripGeo = new THREE.TubeGeometry(curve, segs, 0.62, 6, true);
  const strip = new THREE.Mesh(stripGeo, glowM);
  strip.scale.set(1, 0.22, 1);
  strip.position.y = -0.35;
  g.add(track, strip);
  return markShared(g);
}

/** Sleek 3-car aerodynamic futuristic maglev train for animating along the monorail. */
export function buildMonorailTrain(): THREE.Group {
  const g = new THREE.Group();
  const bodyM = clearcoatPaint("#F1F5F9", 0.16);
  const glassM = architecturalGlass("#0F172A", 0.78);
  const cyanM = neonGlow("#00E5FF", 2.4);
  const headM = neonGlow("#FFF7D6", 2.8);

  for (let i = -1; i <= 1; i++) {
    const car = new THREE.Group();
    const len = 5.4;
    const shell = new THREE.Mesh(bevelBox(1.75, 1.55, len, 0.16), bodyM);
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.65, len * 0.84), glassM);
    win.position.y = 0.25;
    const stripe = new THREE.Mesh(bevelBox(1.82, 0.14, len * 0.96, 0.03), cyanM);
    stripe.position.y = -0.3;
    car.add(shell, win, stripe);
    if (i === 1) {
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.8, 12), bodyM);
      nose.rotation.x = Math.PI * 0.5;
      nose.position.set(0, -0.1, len * 0.5 + 0.8);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 0.12), headM);
      lamp.position.set(0, -0.25, len * 0.5 + 1.4);
      car.add(nose, lamp);
    }
    car.position.set(0, 1.15, i * 5.9);
    g.add(car);
  }
  return g;
}

/** Lightweight lush procedural tree (zero 90MB .bin). */
export function buildStylizedTree(
  height = 5.4,
  variant: "eco" | "cyber" | "cypress" | "blossom" = "eco",
  seed = 1
): THREE.Group {
  const g = new THREE.Group();
  const bark = getStudioMaterial(`bark_${variant}`, {
    texPrefix: "wood",
    color: variant === "cyber" ? "#4B5563" : "#8B6242",
    repeat: [1, 3],
    roughness: 0.9,
  });
  const leafHex =
    variant === "blossom"
      ? "#F472B6"
      : variant === "cyber"
      ? "#14B8A6"
      : variant === "cypress"
      ? "#166534"
      : "#2E8B57";
  const leafM = getStudioMaterial(`canopy_${variant}`, {
    color: leafHex,
    roughness: 0.72,
    emissive: variant === "cyber" ? "#0D9488" : undefined,
    emissiveIntensity: variant === "cyber" ? 0.35 : 0,
  });

  const trunkH = height * 0.48;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(height * 0.032, height * 0.055, trunkH, 10), bark);
  trunk.position.y = trunkH * 0.5;
  trunk.castShadow = true;
  g.add(trunk);

  if (variant === "cypress") {
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(height * (0.24 - i * 0.05), height * 0.42, 12), leafM);
      cone.position.y = trunkH + i * height * 0.18;
      cone.castShadow = true;
      g.add(cone);
    }
  } else {
    const blobs = [
      [0, trunkH + height * 0.24, 0, height * 0.25],
      [Math.sin(seed) * height * 0.16, trunkH + height * 0.16, height * 0.12, height * 0.19],
      [-Math.cos(seed) * height * 0.15, trunkH + height * 0.18, -height * 0.12, height * 0.18],
      [0, trunkH + height * 0.34, height * 0.06, height * 0.17],
    ];
    for (const [x, y, z, r] of blobs) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), leafM);
      puff.position.set(x, y, z);
      puff.castShadow = true;
      g.add(puff);
    }
  }

  return markShared(g);
}

/** Futuristic curved titanium + glass drone-taxi stop shelter with glowing route display. */
export function buildDroneTaxiStop(label = "METRO HUB 01", night = false): THREE.Group {
  const g = new THREE.Group();
  const metalM = getStudioMaterial("stop_metal", {
    texPrefix: "Metal049A",
    color: "#475569",
    metalness: 0.75,
    roughness: 0.3,
  });
  const glassM = architecturalGlass("#BAE6FD", 0.38);
  const glowM = neonGlow("#00E5FF", night ? 2.5 : 1.0);

  for (const sx of [-1.45, 1.45]) {
    const post = new THREE.Mesh(bevelBox(0.14, 2.45, 0.18, 0.03), metalM);
    post.position.set(sx, 1.22, -0.55);
    g.add(post);
  }
  const canopy = new THREE.Mesh(bevelBox(3.4, 0.14, 1.6, 0.03), metalM);
  canopy.position.set(0, 2.48, 0);
  canopy.rotation.x = 0.06;
  const trim = new THREE.Mesh(bevelBox(3.42, 0.06, 1.62, 0.02), glowM);
  trim.position.set(0, 2.4, 0);
  trim.rotation.x = 0.06;
  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(2.75, 2.1, 0.06), glassM);
  backGlass.position.set(0, 1.25, -0.55);
  const bench = new THREE.Mesh(bevelBox(2.1, 0.12, 0.55, 0.03), metalM);
  bench.position.set(0, 0.48, -0.15);
  const board = buildHologramBillboard("DRONE TAXI", label, "#00E5FF", 1.8, 0.52);
  board.position.set(0, 2.1, -0.45);
  g.add(canopy, trim, backGlass, bench, board);
  return markShared(g);
}

/** Compact futuristic info/vending smart kiosk for sidewalks and plazas. */
export function buildSmartKiosk(label = "INFO", accentHex = "#F43F5E", night = false): THREE.Group {
  const g = new THREE.Group();
  const bodyM = getStudioMaterial("kiosk_body", {
    texPrefix: "Metal049A",
    color: "#334155",
    metalness: 0.72,
    roughness: 0.32,
  });
  const screenM = neonGlow(accentHex, night ? 2.1 : 1.0);
  const body = new THREE.Mesh(bevelBox(0.85, 2.1, 0.52, 0.05), bodyM);
  body.position.y = 1.05;
  body.castShadow = true;
  const scr = new THREE.Mesh(bevelBox(0.62, 1.05, 0.55, 0.02), screenM);
  scr.position.set(0, 1.25, 0);
  const topSign = buildHologramBillboard(label, "TOUCH • PAY", accentHex, 0.85, 0.36);
  topSign.position.set(0, 2.28, 0.25);
  g.add(body, scr, topSign);
  return markShared(g);
}

/** Ribbed glass botanical conservatory dome for Central Eco-Park. */
export function buildGlassConservatory(radius = 5.5, height = 6.2, night = false): THREE.Group {
  const g = new THREE.Group();
  const baseM = makePbrMaterial("Marble012", { color: "#EAE2D6", repeat: [4, 2] });
  const metalM = getStudioMaterial("cons_metal", { color: "#1E293B", metalness: 0.75, roughness: 0.3 });
  const glassM = architecturalGlass("#A7F3D0", night ? 0.45 : 0.32);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.3, 0.7, 28), baseM);
  plinth.position.y = 0.35;
  plinth.receiveShadow = true;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.94, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5),
    glassM
  );
  dome.scale.y = height / Math.max(1, radius * 0.94);
  dome.position.y = 0.7;
  g.add(plinth, dome);

  for (let i = 0; i < 6; i++) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.95, 0.08, 8, 32, Math.PI), metalM);
    arch.rotation.y = (i / 6) * Math.PI;
    arch.scale.y = height / Math.max(1, radius * 0.95);
    arch.position.y = 0.7;
    g.add(arch);
  }

  for (const [key, x, z, h] of [
    ["pachira_aquatica_01", -1.4, -0.8, 3.2],
    ["anthurium_botany_01", 1.5, 1.0, 1.4],
    ["calathea_orbifolia_01", -0.2, 1.6, 1.2],
  ] as [string, number, number, number][]) {
    const pl = cloneGameModel(key, h, { pos: [x, 0.7, z], castShadow: false });
    if (pl) g.add(pl);
  }

  return markShared(g);
}

/** Tiered futuristic spaceport pad with concentric cyan/amber neon rings & floodlight pylons. */
export function buildSpaceportPad(radius = 7.2, night = false): THREE.Group {
  const g = new THREE.Group();
  const deckM = getStudioMaterial("space_pad_deck", {
    texPrefix: "Metal064",
    color: "#64748B",
    repeat: [4, 4],
    metalness: 0.75,
    roughness: 0.34,
    normalScale: 1.1,
  });
  const cyanM = neonGlow("#00E5FF", night ? 2.6 : 1.25);
  const amberM = neonGlow("#F59E0B", night ? 2.3 : 1.05);

  const outer = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.55, 0.24, 8), deckM);
  outer.position.y = 0.12;
  outer.receiveShadow = true;
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius * 0.76, 0.14, 32), deckM);
  inner.position.y = 0.28;

  const r1 = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.68, 0.11, 10, 48), cyanM);
  r1.rotation.x = Math.PI * 0.5;
  r1.position.y = 0.36;

  const r2 = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.42, 0.08, 10, 48), amberM);
  r2.rotation.x = Math.PI * 0.5;
  r2.position.y = 0.36;

  const beam = makeLightShaft({
    length: 10,
    topRadius: 1.0,
    bottomRadius: 2.6,
    color: "#00E5FF",
    opacity: night ? 0.18 : 0.07,
  });
  beam.position.y = 5.3;

  g.add(outer, inner, r1, r2, beam);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.5, 0.32), deckM);
    pylon.position.set(Math.cos(a) * radius * 0.88, 0.75, Math.sin(a) * radius * 0.88);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), amberM);
    beacon.position.set(pylon.position.x, 1.6, pylon.position.z);
    g.add(pylon, beacon);
  }
  return markShared(g);
}
