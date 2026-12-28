// Authentic, multi-part @RicksClips3000 nautical 3D props (Studio v7.4 — matching uvpU0esVoKc craft!).
// Zero floating popup text plaques! Every prop is beveled, lathe-curved, painted, and physically grounded.
import * as THREE from "three";
import { INK, inkMat } from "../../../kit/character/paint";
import { bevelBox } from "../../../kit/world/clutter";
import { paintedWoodMat } from "../materials/paintedTextures";

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  return g ? [c, g] : null;
}

const _posterMatCache = new Map<string, THREE.Material>();

/** Paint a vintage maritime parchment map / bounty poster with inked coastline, compass rose & red X. */
export function buildVintagePosterMat(kind: "map" | "wanted" = "map"): THREE.Material {
  const hit = _posterMatCache.get(kind);
  if (hit) return hit;
  const pair = makeCanvas(512, 384);
  if (!pair) return new THREE.MeshStandardMaterial({ color: "#e8d5ab", roughness: 0.85 });
  const [c, g] = pair;
  // Aged parchment base with warm edge vignette
  const bg = g.createRadialGradient(256, 192, 60, 256, 192, 310);
  bg.addColorStop(0, "#f5e6c4");
  bg.addColorStop(0.75, "#e0c590");
  bg.addColorStop(1, "#b8935c");
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 384);
  g.strokeStyle = "#4d331d";
  g.lineWidth = 8;
  g.strokeRect(14, 14, 484, 356);
  g.lineWidth = 2;
  g.strokeRect(24, 24, 464, 336);

  if (kind === "map") {
    // Sea latitude/longitude rhumb lines
    g.strokeStyle = "rgba(77,51,29,0.28)";
    g.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      g.beginPath();
      g.moveTo(118, 286);
      g.lineTo(118 + Math.cos(ang) * 420, 286 + Math.sin(ang) * 420);
      g.stroke();
    }
    // Painted island silhouettes with contour ink
    g.fillStyle = "#c9a86a";
    g.strokeStyle = "#3f2612";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(180, 120);
    g.bezierCurveTo(250, 75, 360, 90, 392, 165);
    g.bezierCurveTo(410, 230, 320, 272, 230, 240);
    g.bezierCurveTo(165, 215, 145, 165, 180, 120);
    g.closePath();
    g.fill();
    g.stroke();
    // Smaller reef island
    g.beginPath();
    g.ellipse(110, 130, 42, 28, -0.35, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    // Dashed crimson sailing course -> big Red X
    g.strokeStyle = "#b91c1c";
    g.lineWidth = 5;
    g.setLineDash([12, 9]);
    g.beginPath();
    g.moveTo(72, 316);
    g.quadraticCurveTo(175, 260, 290, 162);
    g.stroke();
    g.setLineDash([]);
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(274, 146);
    g.lineTo(306, 178);
    g.moveTo(306, 146);
    g.lineTo(274, 178);
    g.stroke();
    // Ornate compass rose
    g.save();
    g.translate(118, 286);
    g.strokeStyle = "#3f2612";
    g.fillStyle = "#1d3557";
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      g.beginPath();
      g.moveTo(0, -34);
      g.lineTo(8, 0);
      g.lineTo(0, -6);
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.restore();
  } else {
    // Authentic illustrated WANTED parchment poster (pinned with brass tacks on cabin bulkhead!)
    g.fillStyle = "#3b2314";
    g.font = "900 42px Georgia, serif";
    g.textAlign = "center";
    g.fillText("WANTED", 256, 76);
    // Sketch pirate portrait + tricorn + eyepatch
    g.fillStyle = "#faf3e3";
    g.strokeStyle = "#321d26";
    g.lineWidth = 6;
    g.beginPath();
    g.arc(256, 188, 62, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    // Tricorn hat sketch
    g.fillStyle = "#1e2e5c";
    g.beginPath();
    g.moveTo(172, 160);
    g.quadraticCurveTo(256, 98, 340, 160);
    g.closePath();
    g.fill();
    g.stroke();
    // Eyepatch + smirk
    g.fillStyle = "#1f161b";
    g.beginPath();
    g.ellipse(234, 184, 16, 12, 0, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(196, 166);
    g.lineTo(310, 198);
    g.stroke();
    g.beginPath();
    g.arc(278, 184, 6, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(234, 222);
    g.quadraticCurveTo(258, 232, 282, 214);
    g.stroke();
    g.fillStyle = "#991b1b";
    g.font = "900 32px Georgia, serif";
    g.fillText("5000 GOLD", 256, 312);
    g.fillStyle = "#4d331d";
    g.font = "bold 20px Georgia, serif";
    g.fillText("DEAD OR ALIVE", 256, 346);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.userData.sharedAsset = true;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78 });
  mat.userData.sharedAsset = true;
  _posterMatCache.set(kind, mat);
  return mat;
}

/** Bulging curved-stave wooden barrel via LatheGeometry with 4 iron hoops & plank lid (matches pirate_ship/props.ts). */
export function buildBulgingBarrel(opts: { radius?: number; height?: number; color?: string; ironColor?: string } = {}): THREE.Group {
  const r = opts.radius ?? 0.31;
  const h = opts.height ?? 0.78;
  const g = new THREE.Group();
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    const bulge = 1 + 0.16 * Math.sin(u * Math.PI);
    prof.push(new THREE.Vector2(r * 0.88 * bulge, u * h));
  }
  const stavesMat = paintedWoodMat(opts.color ?? "#c4843d", [2, 1], true);
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), stavesMat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const hoopMat = new THREE.MeshStandardMaterial({ color: opts.ironColor ?? "#3e4656", roughness: 0.36, metalness: 0.52 });
  for (const u of [0.1, 0.28, 0.72, 0.9]) {
    const hr = r * 0.88 * (1 + 0.16 * Math.sin(u * Math.PI)) + 0.01;
    const hoop = new THREE.Mesh(new THREE.CylinderGeometry(hr, hr, 0.045, 28, 1, true), hoopMat);
    hoop.position.y = u * h;
    g.add(hoop);
  }
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.028, 22),
    paintedWoodMat("#9e622b", [1, 1])
  );
  lid.position.y = h - 0.014;
  lid.receiveShadow = true;
  g.add(lid);
  return g;
}

/** Wooden cross-braced shipping crate with beveled corner framing. */
export function buildCargoCrate(size = 0.68, color = "#9c6334"): THREE.Group {
  const g = new THREE.Group();
  const baseM = paintedWoodMat(color, [1, 1]);
  const trimM = paintedWoodMat("#6e411f", [1, 1]);
  const core = new THREE.Mesh(bevelBox(size, size, size, 0.03), baseM);
  core.position.y = size * 0.5;
  core.castShadow = true;
  core.receiveShadow = true;
  g.add(core);
  // Corner framing battens + diagonal cross slats
  const b = size * 0.12;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const p = new THREE.Mesh(bevelBox(b, size + 0.02, b, 0.015), trimM);
      p.position.set(sx * (size * 0.5 - b * 0.4), size * 0.5, sz * (size * 0.5 - b * 0.4));
      g.add(p);
    }
  }
  for (const sz of [-1, 1]) {
    const diag = new THREE.Mesh(bevelBox(size * 1.15, b * 0.72, 0.04, 0.01), trimM);
    diag.position.set(0, size * 0.5, sz * (size * 0.5 + 0.01));
    diag.rotation.z = Math.PI * 0.25 * sz;
    g.add(diag);
  }
  return g;
}

/** Coiled hemp rope lying flat on deck via layered Torus spirals. */
export function buildCoiledRope(radius = 0.34, turns = 5, ropeHex = "#c7a368"): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: ropeHex, roughness: 0.92 });
  for (let i = 0; i < turns; i++) {
    const r = radius * (0.28 + (i / Math.max(1, turns - 1)) * 0.72);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.028, 7, 22).rotateX(Math.PI / 2), mat);
    ring.position.y = 0.028 + (i % 2) * 0.012;
    ring.castShadow = true;
    ring.receiveShadow = true;
    g.add(ring);
  }
  return g;
}

/** Full wheeled ship deck cannon (stepped oak carriage, 4 flanged iron wheels, tapered barrel, brass bands). */
export function buildDeckCannon(): THREE.Group {
  const g = new THREE.Group();
  const oakM = paintedWoodMat("#854724", [1, 1]);
  const ironM = new THREE.MeshStandardMaterial({ color: "#323b4a", roughness: 0.38, metalness: 0.58 });
  const brassM = new THREE.MeshStandardMaterial({ color: "#e5b23e", roughness: 0.28, metalness: 0.72 });

  // Two stepped oak side cheeks
  for (const sx of [-0.26, 0.26]) {
    const cheek = new THREE.Mesh(bevelBox(0.11, 0.44, 0.95, 0.02), oakM);
    cheek.position.set(sx, 0.34, 0);
    cheek.castShadow = true;
    const step = new THREE.Mesh(bevelBox(0.11, 0.24, 0.52, 0.02), oakM);
    step.position.set(sx, 0.52, 0.22);
    step.castShadow = true;
    g.add(cheek, step);
  }
  // Cross axle bolster
  const bolster = new THREE.Mesh(bevelBox(0.58, 0.16, 0.72, 0.02), oakM);
  bolster.position.set(0, 0.22, 0.05);
  g.add(bolster);
  // 4 iron-rimmed carriage wheels
  for (const sx of [-0.34, 0.34]) {
    for (const sz of [-0.3, 0.3]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 16).rotateZ(Math.PI / 2), ironM);
      w.position.set(sx, 0.13, sz);
      w.castShadow = true;
      g.add(w);
    }
  }
  // Tapered iron barrel aimed toward -Z (out over gunport!)
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.52, 18).rotateX(Math.PI / 2), ironM);
  barrel.position.set(0, 0.62, -0.14);
  barrel.castShadow = true;
  const cascabel = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), ironM);
  cascabel.position.set(0, 0.62, 0.68);
  const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 18), brassM);
  muzzle.position.set(0, 0.62, -0.88);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.08, 18).rotateX(Math.PI / 2), brassM);
  band.position.set(0, 0.62, 0.22);
  g.add(barrel, cascabel, muzzle, band);
  return g;
}

/** Stacked cannonball pyramid inside a wooden garland rack. */
export function buildCannonballRack(): THREE.Group {
  const g = new THREE.Group();
  const rack = new THREE.Mesh(bevelBox(0.68, 0.09, 0.68, 0.02), paintedWoodMat("#6e411f", [1, 1]));
  rack.position.y = 0.045;
  rack.receiveShadow = true;
  g.add(rack);
  const ironM = new THREE.MeshStandardMaterial({ color: "#28303d", roughness: 0.34, metalness: 0.68 });
  const ballG = new THREE.SphereGeometry(0.115, 14, 12);
  for (const bx of [-0.14, 0.14]) {
    for (const bz of [-0.14, 0.14]) {
      const b = new THREE.Mesh(ballG, ironM);
      b.position.set(bx, 0.18, bz);
      b.castShadow = true;
      g.add(b);
    }
  }
  const top = new THREE.Mesh(ballG, ironM);
  top.position.set(0, 0.34, 0);
  top.castShadow = true;
  g.add(top);
  return g;
}

/** Wooden ship's helm wheel on an angled pedestal stand. */
export function buildShipWheel(): THREE.Group {
  const g = new THREE.Group();
  const oakM = paintedWoodMat("#7d4420", [1, 1]);
  const brassM = new THREE.MeshStandardMaterial({ color: "#e5b23e", roughness: 0.3, metalness: 0.7 });
  const post = new THREE.Mesh(bevelBox(0.28, 0.96, 0.28, 0.04), oakM);
  post.position.y = 0.48;
  post.castShadow = true;
  g.add(post);
  const wheel = new THREE.Group();
  wheel.position.set(0, 0.95, 0.18);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.042, 10, 28), oakM);
  rim.castShadow = true;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.12, 16).rotateX(Math.PI / 2), brassM);
  wheel.add(rim, hub);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.18, 8), oakM);
    sp.rotation.z = a;
    sp.castShadow = true;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), brassM);
    tip.position.set(-Math.sin(a) * 0.59, Math.cos(a) * 0.59, 0);
    wheel.add(sp, tip);
  }
  g.add(wheel);
  return g;
}

/** Slatted wooden cargo deck hatch grating covering the dark lower hold. */
export function buildDeckHatch(w = 1.65, d = 1.35): THREE.Group {
  const g = new THREE.Group();
  const darkHole = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.18, d - 0.18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#0b1120" }));
  darkHole.position.y = 0.04;
  const frameM = paintedWoodMat("#6e411f", [2, 1]);
  const slatM = paintedWoodMat("#a66e38", [1, 1]);
  for (const sz of [-d * 0.5, d * 0.5]) {
    const rail = new THREE.Mesh(bevelBox(w + 0.14, 0.15, 0.14, 0.02), frameM);
    rail.position.set(0, 0.075, sz);
    g.add(rail);
  }
  for (const sx of [-w * 0.5, w * 0.5]) {
    const rail = new THREE.Mesh(bevelBox(0.14, 0.15, d, 0.02), frameM);
    rail.position.set(sx, 0.075, 0);
    g.add(rail);
  }
  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(bevelBox(0.06, 0.04, d - 0.12, 0.01), slatM);
    slat.position.set(i * 0.2, 0.12, 0);
    g.add(slat);
  }
  for (let j = -2; j <= 2; j++) {
    const slat = new THREE.Mesh(bevelBox(w - 0.12, 0.04, 0.06, 0.01), slatM);
    slat.position.set(0, 0.1, j * 0.22);
    g.add(slat);
  }
  g.add(darkHole);
  return g;
}

/** Barrel table bearing an unrolled vintage parchment nautical map, brass spyglass & inkwell (uvpU0esVoKc bunker table craft!). */
export function buildNauticalChartTable(): THREE.Group {
  const g = new THREE.Group();
  const base = buildBulgingBarrel({ radius: 0.38, height: 0.78, color: "#8c5128" });
  g.add(base);
  const board = new THREE.Mesh(bevelBox(1.16, 0.055, 0.84, 0.02), paintedWoodMat("#a86d37", [2, 1]));
  board.position.y = 0.81;
  board.castShadow = true;
  board.receiveShadow = true;
  g.add(board);
  const map = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.7).rotateX(-Math.PI / 2), buildVintagePosterMat("map"));
  map.position.set(0, 0.842, 0);
  map.rotation.y = 0.05;
  g.add(map);
  // Rolled map scroll edges
  const scrollM = new THREE.MeshStandardMaterial({ color: "#d8bd8a", roughness: 0.8 });
  for (const sx of [-0.47, 0.47]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.72, 12).rotateX(Math.PI / 2), scrollM);
    s.position.set(sx, 0.855, 0);
    g.add(s);
  }
  // Brass spyglass lying diagonally on the map
  const brassM = new THREE.MeshStandardMaterial({ color: "#e8b63a", roughness: 0.28, metalness: 0.78 });
  const spy = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.044, 0.38, 12).rotateZ(Math.PI / 2), brassM);
  spy.position.set(0.18, 0.878, 0.16);
  spy.rotation.y = -0.45;
  spy.castShadow = true;
  g.add(spy);
  return g;
}

/** Real 3D corked glass apothecary dropper bottle (NO ugly floating neon text plaque!). */
export function buildGlassDropperBottle(scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  const glassMat = new THREE.MeshStandardMaterial({
    color: "#38bdf8",
    roughness: 0.14,
    metalness: 0.12,
    transparent: true,
    opacity: 0.76,
  });
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.125, 0.28, 18),
    glassMat
  );
  glass.position.y = 0.14;
  glass.castShadow = true;
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.122, 0.124, 0.11, 18, 1, true),
    new THREE.MeshStandardMaterial({ color: "#f5e6c4", roughness: 0.82 })
  );
  band.position.y = 0.14;
  const shoulder = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    glassMat
  );
  shoulder.position.y = 0.27;
  const brassCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.056, 0.05, 14),
    new THREE.MeshStandardMaterial({ color: "#d9a93e", roughness: 0.28, metalness: 0.72 })
  );
  brassCollar.position.y = 0.37;
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 12, 10),
    new THREE.MeshStandardMaterial({ color: "#991b1b", roughness: 0.6 })
  );
  bulb.scale.set(0.9, 1.35, 0.9);
  bulb.position.y = 0.43;
  g.add(glass, band, shoulder, brassCollar, bulb);
  g.scale.setScalar(scale);
  return g;
}

/** Real 3D gunpowder hazard: bulging dark-oak keg + crimson iron hoops + coiled sizzling sparking fuse (ZERO popup text!). */
export function buildPowderKegHazard(frame: number): THREE.Group {
  const g = new THREE.Group();
  const keg = buildBulgingBarrel({ radius: 0.34, height: 0.74, color: "#693420", ironColor: "#b91c1c" });
  g.add(keg);
  // Subtle black-powder spill mound on deck beside keg
  const spill = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.09, 12),
    new THREE.MeshStandardMaterial({ color: "#27272a", roughness: 0.95 })
  );
  spill.position.set(0.32, 0.045, 0.16);
  g.add(spill);
  // Sizzling coiled hemp fuse rising from lid
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.74, 0),
    new THREE.Vector3(0.06, 0.88, 0.04),
    new THREE.Vector3(-0.04, 0.98, 0.1),
    new THREE.Vector3(0.05, 1.08, 0.06),
  ]);
  const fuse = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.018, 6, false), new THREE.MeshStandardMaterial({ color: "#d6b981", roughness: 0.9 }));
  g.add(fuse);
  // Live animated sparks flying off the fuse tip!
  const sparkMat = new THREE.MeshBasicMaterial({ color: "#fde047", toneMapped: false });
  const emberMat = new THREE.MeshBasicMaterial({ color: "#f97316", toneMapped: false });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.055 + Math.sin(frame * 0.9) * 0.015, 10, 8), sparkMat);
  core.position.set(0.05, 1.08, 0.06);
  g.add(core);
  for (let i = 0; i < 6; i++) {
    const p = ((frame * 0.14 + i * 0.17) % 1);
    const a = i * 1.15 + frame * 0.08;
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.025 * (1 - p * 0.65), 6, 6), i % 2 === 0 ? sparkMat : emberMat);
    sp.position.set(0.05 + Math.cos(a) * p * 0.24, 1.08 + p * 0.22 - p * p * 0.34, 0.06 + Math.sin(a) * p * 0.24);
    g.add(sp);
  }
  const sparkLight = new THREE.PointLight("#fb923c", 2.6 + Math.sin(frame * 0.8) * 0.6, 3.8, 1.6);
  sparkLight.position.set(0.05, 1.15, 0.12);
  g.add(sparkLight);
  return g;
}

/** Flying splintering wood chips on mast impact (echoing uvpU0esVoKc's bark splinters!). */
export function buildWoodenSplinters(origin: [number, number, number], frame: number, triggerF: number): THREE.Group | null {
  const df = frame - triggerF;
  if (df < 0 || df > 24) return null;
  const t = df / 30;
  const g = new THREE.Group();
  const mat = paintedWoodMat("#c98d4b", [1, 1]);
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2 + 0.3;
    const spd = 1.6 + (i % 3) * 0.9;
    const chip = new THREE.Mesh(bevelBox(0.14, 0.032, 0.048, 0.006), mat);
    chip.position.set(
      origin[0] + Math.cos(ang) * spd * t,
      origin[1] + (1.8 + (i % 2) * 0.8) * t - 4.8 * t * t,
      origin[2] + Math.sin(ang) * spd * t * 0.7
    );
    chip.rotation.set(t * 9 + i, t * 7, t * 11 + i);
    const outline = new THREE.Mesh(bevelBox(0.15, 0.04, 0.055, 0.006), inkMat(INK, THREE.BackSide));
    chip.add(outline);
    g.add(chip);
  }
  return g;
}
