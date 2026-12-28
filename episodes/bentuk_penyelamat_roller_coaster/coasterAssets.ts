// Brand-new Studio v8.2 3D Roller Coaster Hero Assets (`coasterAssets.ts`)
// - Twin monumental steel vertical loops: RED circular loop (constant r -> 12G jolt) vs GREEN clothoid teardrop loop (wide R bottom -> 4G safe!)
// - Tubular twin rails, cross-ties, concrete footings & A-frame truss supports (NO cheap solid planes, NO slow transmission!)
// - Multi-part sculpted Roller Coaster Cart (`buildCoasterCart`) with spinning wheels, headlights, chrome lap-bar & racing stripe
// - Exact parametric position & tangent helpers (`evalLoopPoint`) so cart smoothly rides BOTH curves
// - Diegetic 3D G-Force Gauge (`buildGForceGauge`) + Embedded Blueprint Poster Easel (`buildCoasterPosterEasel`)
// - ALL CanvasTextures & materials cached with userData.sharedAsset = true!
import * as THREE from "three";
import { bevelBox } from "../../kit/world/clutter";
import { getGameTexture } from "../../kit/sets/glb";
import { paintedPbrSurface } from "../../src/kit/world/WorldCraftKit";

const _matCache = new Map<string, THREE.Material>();
function cachedMat<T extends THREE.Material>(key: string, fn: () => T): T {
  const hit = _matCache.get(key) as T | undefined;
  if (hit) return hit;
  const m = fn();
  m.userData.sharedAsset = true;
  _matCache.set(key, m);
  return m;
}

function makeCanvasMat(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.MeshBasicMaterial {
  return cachedMat(key, () => {
    if (typeof document === "undefined") return new THREE.MeshBasicMaterial({ color: "#0f172a" });
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.userData.sharedAsset = true;
    return new THREE.MeshBasicMaterial({ map: tex });
  });
}

export const LOOP_CFG = {
  circleX: -1.95,
  clothoidX: 2.05,
  centerZ: -2.35,
  circleR: 1.55,
  clothoidHeight: 3.35,
  baseY: 0.28,
} as const;

/** Evaluate exact 3D position + tangent angle along either loop (`u` in [0..1]). */
export function evalLoopPoint(kind: "circle" | "clothoid", u: number, origin: [number, number, number]): { pos: [number, number, number]; tangentZ: number } {
  const s = ((u % 1) + 1) % 1;
  const ang = s * Math.PI * 2;
  const [ox, oy, oz] = origin;
  if (kind === "circle") {
    const r = LOOP_CFG.circleR;
    const x = ox + Math.sin(ang) * r;
    const y = oy + (1 - Math.cos(ang)) * r;
    // Slight helical Z offset so entry/exit track never collides visually with itself
    const z = oz + (s - 0.5) * 0.42;
    const tx = Math.cos(ang) * r;
    const ty = Math.sin(ang) * r;
    return { pos: [x, y, z], tangentZ: Math.atan2(ty, tx) };
  }
  // Teardrop clothoid visual silhouette: wider sweeping bottom (big R) + tighter apex (small r)!
  const h = LOOP_CFG.clothoidHeight;
  const yNorm = (1 - Math.cos(ang)) * 0.5;
  const radX = 1.62 * (1.0 - 0.34 * Math.pow(Math.sin(ang * 0.5), 1.35)) * (1.0 - 0.14 * yNorm);
  const x = ox + Math.sin(ang) * radX;
  const y = oy + yNorm * h;
  const z = oz + (s - 0.5) * 0.42;
  // Numerical tangent for accurate cart pitch
  const e = 0.004;
  const a2 = (s + e) * Math.PI * 2;
  const yN2 = (1 - Math.cos(a2)) * 0.5;
  const r2 = 1.62 * (1.0 - 0.34 * Math.pow(Math.sin(a2 * 0.5), 1.35)) * (1.0 - 0.14 * yN2);
  const tx = Math.sin(a2) * r2 - Math.sin(ang) * radX;
  const ty = (yN2 - yNorm) * h;
  return { pos: [x, y, z], tangentZ: Math.atan2(ty, tx) };
}

/** Build a monumental twin-rail steel roller-coaster vertical loop (circular OR clothoid) with cross-ties & A-frame supports. */
export function buildCoasterLoop(kind: "circle" | "clothoid", opts: { origin?: [number, number, number]; scale?: number } = {}): THREE.Group {
  const g = new THREE.Group();
  g.name = `coaster_loop_${kind}`;
  const origin = opts.origin ?? [0, LOOP_CFG.baseY, 0];
  const sc = opts.scale ?? 1.0;
  g.scale.setScalar(sc);

  const railColor = kind === "circle" ? "#dc2626" : "#16a34a";
  const accentColor = kind === "circle" ? "#fca5a5" : "#86efac";
  const railMat = cachedMat(`cc_rail_${kind}`, () => new THREE.MeshStandardMaterial({ color: railColor, roughness: 0.32, metalness: 0.55 }));
  const spineMat = cachedMat(`cc_spine_${kind}`, () => new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.42, metalness: 0.48 }));
  const steelMat = paintedPbrSurface("brushed_steel", [1, 3]);
  const concMat = paintedPbrSurface("platform_concrete", [1, 1]);

  // Lead-in and lead-out horizontal track rails
  const segs = 48;
  const leftPts: THREE.Vector3[] = [];
  const rightPts: THREE.Vector3[] = [];
  const spinePts: THREE.Vector3[] = [];
  const halfTrack = 0.22;

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const p = evalLoopPoint(kind, u, origin);
    // Perpendicular in XY for track depth offset
    const nx = -Math.sin(p.tangentZ);
    const ny = Math.cos(p.tangentZ);
    spinePts.push(new THREE.Vector3(p.pos[0] + nx * 0.14, p.pos[1] + ny * 0.14, p.pos[2]));
    leftPts.push(new THREE.Vector3(p.pos[0], p.pos[1], p.pos[2] - halfTrack));
    rightPts.push(new THREE.Vector3(p.pos[0], p.pos[1], p.pos[2] + halfTrack));
  }

  for (const pts of [leftPts, rightPts]) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 52, 0.042, 8, false), railMat);
    mesh.castShadow = true;
    g.add(mesh);
  }
  const spCurve = new THREE.CatmullRomCurve3(spinePts);
  const spMesh = new THREE.Mesh(new THREE.TubeGeometry(spCurve, 48, 0.068, 8, false), spineMat);
  spMesh.castShadow = true;
  g.add(spMesh);

  // Steel cross-ties connecting twin rails around the entire loop!
  for (let i = 0; i < 24; i++) {
    const u = i / 24;
    const p = evalLoopPoint(kind, u, origin);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, halfTrack * 2.2), steelMat);
    tie.position.set(...p.pos);
    tie.rotation.z = p.tangentZ;
    g.add(tie);
  }

  // Twin steel A-frame support legs + concrete footings on ground y=0!
  const [ox, oy, oz] = origin;
  const apexY = kind === "circle" ? oy + LOOP_CFG.circleR * 1.98 : oy + LOOP_CFG.clothoidHeight * 0.96;
  const legSpread = kind === "circle" ? 1.55 : 1.72;
  for (const side of [-1, 1] as const) {
    const footX = ox + side * legSpread;
    const footZ = oz - 0.85;
    const topVec = new THREE.Vector3(ox + side * 0.48, apexY * 0.78, oz - 0.2);
    const botVec = new THREE.Vector3(footX, 0.08, footZ);
    const dir = topVec.clone().sub(botVec);
    const len = dir.length();
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, len, 10), steelMat);
    leg.position.copy(botVec.clone().add(topVec).multiplyScalar(0.5));
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    leg.castShadow = true;
    const pad = new THREE.Mesh(bevelBox(0.46, 0.16, 0.46, 0.02), concMat);
    pad.position.set(footX, 0.08, footZ);
    pad.receiveShadow = true;
    g.add(leg, pad);
  }

  // Concrete base entry/exit plinth rail slab
  const plinth = new THREE.Mesh(bevelBox(3.4, 0.18, 0.96, 0.03), concMat);
  plinth.position.set(ox, 0.09, oz);
  plinth.receiveShadow = true;
  g.add(plinth);

  return g;
}

/** Multi-part sculpted Roller Coaster Cart with nose cone, racing stripe, chrome lap-bar, headlights & 4 wheels! */
export function buildCoasterCart(color = "#f59e0b", stripe = "#fef9c3"): THREE.Group {
  const g = new THREE.Group();
  g.name = "coaster_cart";
  const bodyM = cachedMat(`cc_body_${color}`, () => new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.35 }));
  const stripeM = cachedMat(`cc_str_${stripe}`, () => new THREE.MeshStandardMaterial({ color: stripe, roughness: 0.32 }));
  const darkM = cachedMat("cc_dark", () => new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.65, metalness: 0.45 }));
  const chromeM = cachedMat("cc_chr", () => new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.22, metalness: 0.85 }));
  const glowM = cachedMat("cc_hl", () => new THREE.MeshBasicMaterial({ color: "#fff7cc", toneMapped: false }));

  // Sculpted tub + sloped front nose fairing
  const tub = new THREE.Mesh(bevelBox(0.76, 0.28, 0.46, 0.06), bodyM);
  tub.position.y = 0.22;
  tub.castShadow = true;
  const nose = new THREE.Mesh(bevelBox(0.28, 0.2, 0.42, 0.06), stripeM);
  nose.position.set(0.32, 0.18, 0);
  nose.rotation.z = -0.25;
  const seatBack = new THREE.Mesh(bevelBox(0.14, 0.38, 0.42, 0.04), darkM);
  seatBack.position.set(-0.26, 0.38, 0);
  seatBack.castShadow = true;
  // Chrome U-shaped safety lap-bar
  const lapBar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 16, Math.PI), chromeM);
  lapBar.position.set(0.08, 0.38, 0);
  lapBar.rotation.y = Math.PI / 2;
  // Bogie wheels grabbing top/bottom rails
  for (const wx of [-0.24, 0.24]) {
    for (const wz of [-0.22, 0.22]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 12).rotateX(Math.PI / 2), darkM);
      wh.position.set(wx, 0.075, wz);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.072, 8).rotateX(Math.PI / 2), chromeM);
      hub.position.set(wx, 0.075, wz);
      g.add(wh, hub);
    }
  }
  // Twin headlights on nose
  for (const hz of [-0.12, 0.12]) {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), glowM);
    hl.position.set(0.45, 0.2, hz);
    g.add(hl);
  }
  g.add(tub, nose, seatBack, lapBar);
  return g;
}

/** Diegetic 3D G-Force Comparison Gauge (`BULAT: 12 G!` vs `KLOTOID: 4 G AMAN!`). */
export function buildGForceGauge(opts: { mode: "circle_12g" | "clothoid_4g" | "compare"; frame: number }): THREE.Group {
  const g = new THREE.Group();
  g.name = "coaster_gforce_gauge";
  const steel = paintedPbrSurface("brushed_steel", [1, 2]);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 16), steel);
  foot.position.y = 0.04;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.072, 2.02, 12), steel);
  post.position.y = 1.01;
  post.castShadow = true;
  const cabinet = new THREE.Mesh(bevelBox(1.26, 0.88, 0.14, 0.03), cachedMat("cc_gcab", () => new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.38, metalness: 0.52 })));
  cabinet.position.set(0, 1.98, 0);
  cabinet.castShadow = true;
  g.add(foot, post, cabinet);

  const faceMat = makeCanvasMat(`cc_gauge_${opts.mode}`, 512, 368, (ctx) => {
    ctx.fillStyle = "#0b192c";
    ctx.fillRect(0, 0, 512, 368);
    const borderCol = opts.mode === "circle_12g" ? "#ef4444" : opts.mode === "clothoid_4g" ? "#4ade80" : "#facc15";
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 12;
    ctx.strokeRect(8, 8, 496, 352);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "900 28px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("UKURAN GAYA TEKAN (G)", 256, 54);

    // Circle bar (12G red danger)
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "900 30px Arial, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("BULAT", 34, 134);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(184, 102, 286, 44);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(184, 102, 276, 44);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 28px Arial, sans-serif";
    ctx.fillText("~12 G! RAWAN", 198, 133);

    // Clothoid bar (4G safe green)
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "900 30px Arial, sans-serif";
    ctx.fillText("KLOTOID", 34, 224);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(184, 192, 286, 44);
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(184, 192, 118, 44);
    ctx.fillStyle = "#fef9c3";
    ctx.font = "900 28px Arial, sans-serif";
    ctx.fillText("~4 G AMAN", 198, 223);

    // Bottom status bar
    ctx.fillStyle = opts.mode === "circle_12g" ? "#991b1b" : "#14532d";
    ctx.fillRect(34, 270, 444, 62);
    ctx.fillStyle = "#fef9c3";
    ctx.font = "900 24px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      opts.mode === "circle_12g" ? "AWAS: HENTAKAN LEHER!" : opts.mode === "clothoid_4g" ? "MULUS • DESAIN MODERN" : "BEDA BENTUK = BEDA GAYA!",
      256,
      310
    );
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.78), faceMat);
  screen.position.set(0, 1.98, 0.076);
  g.add(screen);

  const blink = Math.floor(opts.frame / 7) % 2 === 0;
  const bCol = opts.mode === "circle_12g" ? (blink ? "#ff2222" : "#550000") : "#22c55e";
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), new THREE.MeshBasicMaterial({ color: bCol, toneMapped: false }));
  beacon.position.set(0, 2.5, 0);
  g.add(beacon);
  return g;
}

/** Mounted wooden/steel easel displaying the embedded blueprint poster (`coaster_clothoid_poster`). */
export function buildCoasterPosterEasel(): THREE.Group {
  const g = new THREE.Group();
  g.name = "coaster_poster_easel";
  const wood = paintedPbrSurface("weathered_timber", [1, 2]);
  const darkTrim = cachedMat("cc_etrim", () => new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.6 }));
  for (const sx of [-0.66, 0.66]) {
    const legF = new THREE.Mesh(bevelBox(0.06, 2.18, 0.06, 0.01), wood);
    legF.position.set(sx, 1.06, 0.14);
    legF.rotation.x = -0.14;
    legF.castShadow = true;
    const legB = new THREE.Mesh(bevelBox(0.06, 2.08, 0.06, 0.01), wood);
    legB.position.set(sx, 0.99, -0.32);
    legB.rotation.x = 0.2;
    legB.castShadow = true;
    g.add(legF, legB);
  }
  const board = new THREE.Mesh(bevelBox(1.56, 1.18, 0.08, 0.02), darkTrim);
  board.position.set(0, 1.56, 0.05);
  board.rotation.x = -0.06;
  board.castShadow = true;
  g.add(board);

  const posterTex = getGameTexture("coaster_clothoid_poster");
  if (posterTex) {
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.44, 1.08),
      new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.72, metalness: 0.04 })
    );
    face.position.set(0, 1.56, 0.098);
    face.rotation.x = -0.06;
    g.add(face);
  }
  return g;
}
