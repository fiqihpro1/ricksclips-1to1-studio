// character · hats and hair: PAINTED volumes (2-3 tones with a brush edge and a light sheen patch) with a thick ink shell (sheet §7).
// Head coordinates: origin at its centre, +y up, +z the face, unit D. Built once and cloned.
import * as THREE from "three";
import { paintMat, inkMat, INK } from "./paint";
import type { V3 } from "./skeleton";

export type Hat =
  | { t: "straw"; color: string; band: string }
  | { t: "tricorn"; color: string; trim: string }
  | { t: "cap"; color: string; brim?: string; badge?: string; back?: boolean }
  | { t: "beanie"; color: string; cuff?: string }
  | { t: "helmet"; color: string; stripe?: string; visor?: string }
  | { t: "flatcap"; color: string }
  | { t: "tophat"; color: string; band?: string }
  | { t: "chef"; color?: string }
  | { t: "beret"; color: string }
  | { t: "crown"; color?: string; gem?: string }
  | { t: "headphones"; color: string; accent?: string }
  | { t: "hardhat"; color?: string; stripe?: string }
  | { t: "fedora"; color: string; band?: string }
  | { t: "cyber_visor"; color?: string; glow?: string }
  | { t: "hair_bun"; color: string; pinColor?: string }
  | { t: "curly_puff"; color: string; pencil?: boolean }
  | { t: "sheriff"; color?: string; band?: string; shades?: boolean }
  | { t: "kepi"; color: string; band?: string; brim?: string }
  | { t: "pom_beanie"; color: string; cuff?: string; pomColor?: string }
  | { t: "sun_hat"; color?: string; band?: string };
/** Hair: a cap that reaches `theta` at the front (rad from the crown) with a spiky fringe and covers down to the nape at the back; `tufts` = spikes with volume; `fall` = long lock that drops over one eye. */
export interface Hair { color: string; theta: number; amp?: number; spikes?: number; tufts?: number; vol?: number; fall?: { phi: number; width: number; length: number } }

const cache = new Map<string, THREE.Object3D>();
type P2 = [number, number];
type Mod = (r: number, y: number, phi: number) => P2;

/** Solid of revolution from an (r, y) profile, from the top outwards; the seam is at the back (u = 0.5 at the front). `mod` deforms by angle. */
function lathe(profile: P2[], seg: number, mod?: Mod): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], n = profile.length, W = seg + 1;
  for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) {
    const phi = (j / seg) * Math.PI * 2 - Math.PI; let [r, y] = profile[i]; if (mod) [r, y] = mod(r, y, phi);
    pos.push(r * Math.sin(phi), y, r * Math.cos(phi)); uv.push(j / seg, 1 - i / (n - 1));
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * W + j, b = a + W, c = a + 1, d = b + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** Profile inflated outwards by T: the ink shell. */
const inflate = (p: P2[], T: number): P2[] => p.map((q, i) => {
  const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
  return [Math.max(0, q[0] - ty * T), q[1] + tx * T] as P2;
});
const painted = (color: string, light: V3, shade: [number, number, number] = [0.74, 0.6, 0.62]) => paintMat({ color, shade, bright: 0.04, rim: 0.1, sheen: 0.5, paint: 1, light, side: THREE.DoubleSide });

const STRAW: P2[] = [[0, 0.4], [0.14, 0.395], [0.27, 0.365], [0.36, 0.3], [0.415, 0.2], [0.43, 0.08], [0.44, 0.045], [0.52, 0.03], [0.66, 0.022], [0.78, 0.034], [0.83, 0.03], [0.8, 0.005], [0.66, -0.008], [0.44, 0.0], [0, 0.0]];
const TRI: P2[] = [[0, 0.25], [0.2, 0.24], [0.33, 0.19], [0.4, 0.08], [0.42, 0.01], [0.5, 0.0], [0.65, 0.0], [0.8, 0.0], [0.85, -0.012], [0.8, -0.028], [0.6, -0.03], [0.42, -0.03], [0, -0.03]];
/** Tricorn: the brim turns up on three sides (front and ±120°) and leaves three points. */
const modTri: Mod = (r, y, phi) => { const b = Math.min(1, Math.max(0, (r - 0.42) / 0.43)), l = 0.5 + 0.5 * Math.cos(3 * phi); return [r <= 0.42 ? r : 0.42 + (r - 0.42) * (1 - 0.42 * l), y + 0.34 * Math.pow(b, 1.3) * l]; };

export function makeHat(o: Hat, light: V3): THREE.Object3D {
  const k = JSON.stringify([o, light]); const y = cache.get(k); if (y) return y.clone();
  const g = new THREE.Group(), inner = inkMat(INK, THREE.BackSide), ink = inkMat(INK);
  if (o.t === "straw") {
    g.add(new THREE.Mesh(lathe(STRAW, 56), painted(o.color, light, [0.8, 0.62, 0.5])), new THREE.Mesh(lathe(inflate(STRAW, 0.04), 56), inner));
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.428, 0.445, 0.11, 48, 1, true), painted(o.band, light)); band.position.y = 0.13; g.add(band);
    for (const [yy, rr] of [[0.185, 0.426], [0.075, 0.448]]) { const a = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.012, 6, 56).rotateX(Math.PI / 2), ink); a.position.y = yy; g.add(a); }
    g.position.y = 0.235; g.rotation.x = -0.13;
  } else if (o.t === "tricorn") {
    g.add(new THREE.Mesh(lathe(TRI, 72, modTri), painted(o.color, light, [0.66, 0.6, 0.78])), new THREE.Mesh(lathe(inflate(TRI, 0.04), 72, modTri), inner));
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 72; i++) { const phi = (i / 72) * Math.PI * 2, [r, yy] = modTri(0.845, -0.006, phi); pts.push(new THREE.Vector3(r * Math.sin(phi), yy, r * Math.cos(phi))); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 144, 0.026, 6, true), painted(o.trim, light, [0.8, 0.62, 0.45])));
    g.position.y = 0.225; g.rotation.x = -0.1;
  } else if (o.t === "cap") {
    // Peaked / police / baseball cap with curved visor (or worn backwards with back: true)
    const crown: P2[] = [[0, 0.36], [0.22, 0.35], [0.39, 0.28], [0.49, 0.16], [0.515, 0.0], [0, 0.0]];
    g.add(new THREE.Mesh(lathe(crown, 48), painted(o.color, light)), new THREE.Mesh(lathe(inflate(crown, 0.036), 48), inner));
    const brimMat = painted(o.brim ?? o.color, light, [0.62, 0.56, 0.68]);
    const brimGeo = new THREE.CylinderGeometry(0.49, 0.52, 0.035, 32, 1, false, -0.95, 1.9);
    brimGeo.scale(1.0, 1.0, 1.48);
    const brim = new THREE.Mesh(brimGeo, brimMat);
    const brimInk = new THREE.Mesh(brimGeo, inner);
    brimInk.scale.set(1.06, 1.8, 1.06);
    brim.position.set(0, 0.015, 0.12);
    brimInk.position.copy(brim.position);
    brim.rotation.x = 0.14;
    brimInk.rotation.x = 0.14;
    g.add(brim, brimInk);
    if (o.badge) {
      const bGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.025, 16);
      const bMesh = new THREE.Mesh(bGeo, painted(o.badge, light, [0.8, 0.65, 0.45]));
      bMesh.rotation.x = Math.PI / 2 - 0.18;
      bMesh.position.set(0, 0.17, 0.48);
      g.add(bMesh);
    }
    if (o.back) g.rotation.y = Math.PI;
    g.position.y = 0.205; g.rotation.x = o.back ? 0.14 : -0.14;
  } else if (o.t === "beanie") {
    const dome: P2[] = [[0, 0.41], [0.22, 0.39], [0.4, 0.28], [0.5, 0.12], [0.51, 0.0], [0, 0.0]];
    const cuff: P2[] = [[0.49, 0.13], [0.545, 0.12], [0.545, 0.0], [0.49, -0.01]];
    g.add(new THREE.Mesh(lathe(dome, 48), painted(o.color, light)), new THREE.Mesh(lathe(inflate(dome, 0.036), 48), inner));
    g.add(new THREE.Mesh(lathe(cuff, 48), painted(o.cuff ?? o.color, light)), new THREE.Mesh(lathe(inflate(cuff, 0.032), 48), inner));
    g.position.y = 0.19; g.rotation.x = -0.12;
  } else if (o.t === "helmet") {
    const shell: P2[] = [[0, 0.38], [0.25, 0.36], [0.45, 0.25], [0.54, 0.06], [0.58, 0.0], [0.52, -0.015], [0, -0.015]];
    g.add(new THREE.Mesh(lathe(shell, 48), painted(o.color, light)), new THREE.Mesh(lathe(inflate(shell, 0.038), 48), inner));
    if (o.stripe) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.36, 0.85), painted(o.stripe, light));
      st.position.set(0, 0.22, 0.02);
      g.add(st);
    }
    if (o.visor) {
      const vg = new THREE.CylinderGeometry(0.515, 0.535, 0.22, 32, 1, false, -0.78, 1.56);
      const vm = new THREE.MeshStandardMaterial({
        color: o.visor,
        emissive: o.visor,
        emissiveIntensity: 0.35,
        roughness: 0.15,
        metalness: 0.3,
        transparent: true,
        opacity: 0.78,
      });
      const visor = new THREE.Mesh(vg, vm);
      visor.position.set(0, -0.14, 0.02);
      g.add(visor);
    }
    g.position.y = 0.21; g.rotation.x = -0.08;
  } else if (o.t === "flatcap") {
    const cap: P2[] = [[0, 0.22], [0.28, 0.21], [0.49, 0.14], [0.53, 0.02], [0, 0.0]];
    const m = lathe(cap, 48, (r, y, phi) => [r * (1 + 0.14 * Math.max(0, Math.cos(phi))), y - 0.03 * Math.max(0, Math.cos(phi))]);
    const mi = lathe(inflate(cap, 0.035), 48, (r, y, phi) => [r * (1 + 0.14 * Math.max(0, Math.cos(phi))), y - 0.03 * Math.max(0, Math.cos(phi))]);
    g.add(new THREE.Mesh(m, painted(o.color, light)), new THREE.Mesh(mi, inner));
    g.position.y = 0.27; g.rotation.x = -0.12;
  } else if (o.t === "tophat") {
    const top: P2[] = [[0, 0.56], [0.36, 0.55], [0.34, 0.06], [0.68, 0.02], [0.69, -0.01], [0.34, -0.01], [0, -0.01]];
    g.add(new THREE.Mesh(lathe(top, 48), painted(o.color, light)), new THREE.Mesh(lathe(inflate(top, 0.038), 48), inner));
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.352, 0.352, 0.11, 48), painted(o.band ?? "#C9322B", light));
    band.position.y = 0.11;
    g.add(band);
    g.position.y = 0.24; g.rotation.x = -0.1;
  } else if (o.t === "chef") {
    const col = o.color ?? "#FFFFFF";
    const bandP: P2[] = [[0, 0.22], [0.43, 0.22], [0.44, 0.0], [0, 0.0]];
    g.add(new THREE.Mesh(lathe(bandP, 44), painted(col, light)), new THREE.Mesh(lathe(inflate(bandP, 0.032), 44), inner));
    const puffMat = painted(col, light);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), puffMat);
      b.position.set(Math.cos(a) * 0.18, 0.34, Math.sin(a) * 0.18);
      const bi = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 14), inner);
      bi.position.copy(b.position);
      g.add(bi, b);
    }
    const topB = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), puffMat);
    topB.position.set(0, 0.42, 0);
    g.add(topB);
    g.position.y = 0.26; g.rotation.x = -0.08;
  } else if (o.t === "beret") {
    const prof: P2[] = [[0, 0.21], [0.32, 0.22], [0.56, 0.15], [0.58, 0.05], [0.45, 0.0], [0, 0.0]];
    g.add(new THREE.Mesh(lathe(prof, 48), painted(o.color, light)), new THREE.Mesh(lathe(inflate(prof, 0.032), 48), inner));
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.09, 10), ink);
    stem.position.set(0, 0.24, 0);
    g.add(stem);
    g.position.set(0.06, 0.26, -0.02); g.rotation.set(-0.1, 0, -0.22);
  } else if (o.t === "crown") {
    const gold = painted(o.color ?? "#F5B82E", light, [0.8, 0.6, 0.4]);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.14, 32), gold);
    const bandInk = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.37, 0.19, 32), inner);
    g.add(bandInk, band);
    const gemMat = new THREE.MeshBasicMaterial({ color: o.gem ?? "#EF4444", toneMapped: false });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 8), gold);
      tip.position.set(Math.sin(a) * 0.33, 0.16, Math.cos(a) * 0.33);
      const tipI = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 8), inner);
      tipI.position.copy(tip.position);
      g.add(tipI, tip);
      if (i % 2 === 0) {
        const gem = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), gemMat);
        gem.position.set(Math.sin(a) * 0.37, 0.02, Math.cos(a) * 0.37);
        g.add(gem);
      }
    }
    g.position.y = 0.36; g.rotation.x = -0.1;
  } else if (o.t === "headphones") {
    const bodyM = painted(o.color, light);
    const accM = new THREE.MeshBasicMaterial({ color: o.accent ?? "#00E5FF", toneMapped: false });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.048, 10, 36, Math.PI), bodyM);
    const arcI = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.075, 10, 36, Math.PI), inner);
    g.add(arcI, arc);
    for (const sx of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 24), bodyM);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(sx * 0.54, -0.06, 0);
      const cupI = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.16, 24), inner);
      cupI.rotation.z = Math.PI / 2;
      cupI.position.copy(cup.position);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 8, 24), accM);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(sx * 0.605, -0.06, 0);
      g.add(cupI, cup, ring);
    }
    g.position.y = 0.04;
  } else if (o.t === "hardhat") {
    const col = o.color ?? "#F59E0B";
    const shell: P2[] = [[0, 0.36], [0.24, 0.34], [0.44, 0.22], [0.52, 0.04], [0.61, 0.01], [0.52, -0.01], [0, -0.01]];
    g.add(new THREE.Mesh(lathe(shell, 48), painted(col, light)), new THREE.Mesh(lathe(inflate(shell, 0.036), 48), inner));
    // Studio v13.0 flush golden-yellow crown rib (matches shell hue, zero pale crown nub!)
    const ridgeCol = o.stripe ?? col;
    const ridgeGeo = new THREE.TorusGeometry(0.36, 0.036, 10, 28, Math.PI * 0.62);
    const ridgeMat = painted(ridgeCol, light, [0.76, 0.62, 0.44]);
    const ridge = new THREE.Mesh(ridgeGeo, ridgeMat);
    const ridgeInk = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.048, 10, 28, Math.PI * 0.62), inner);
    ridge.rotation.set(0, Math.PI * 0.5, Math.PI * 0.19);
    ridge.position.set(0, 0.005, 0.0);
    ridgeInk.rotation.copy(ridge.rotation);
    ridgeInk.position.copy(ridge.position);
    g.add(ridgeInk, ridge);
    const lipGeo = new THREE.CylinderGeometry(0.52, 0.55, 0.024, 24, 1, false, -0.78, 1.56);
    lipGeo.scale(1.0, 1.0, 1.24);
    const lip = new THREE.Mesh(lipGeo, painted(col, light, [0.58, 0.48, 0.46]));
    lip.position.set(0, 0.004, 0.09);
    g.add(lip);
    g.position.y = 0.225; g.rotation.x = -0.09;
  } else if (o.t === "fedora") {
    const col = o.color;
    const crown: P2[] = [[0, 0.36], [0.28, 0.34], [0.35, 0.06], [0.70, 0.02], [0.71, -0.01], [0.35, -0.01], [0, -0.01]];
    g.add(new THREE.Mesh(lathe(crown, 48), painted(col, light)), new THREE.Mesh(lathe(inflate(crown, 0.036), 48), inner));
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.358, 0.358, 0.09, 48), painted(o.band ?? "#231B16", light));
    band.position.y = 0.09;
    g.add(band);
    g.position.y = 0.23; g.rotation.x = -0.14;
  } else if (o.t === "cyber_visor") {
    const frameM = painted(o.color ?? "#1E293B", light);
    const glowM = new THREE.MeshBasicMaterial({ color: o.glow ?? "#00E5FF", toneMapped: false });
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.535, 0.535, 0.14, 32, 1, false, -0.9, 1.8), frameM);
    const wrapI = new THREE.Mesh(new THREE.CylinderGeometry(0.555, 0.555, 0.18, 32, 1, false, -0.95, 1.9), inner);
    const strip = new THREE.Mesh(new THREE.CylinderGeometry(0.542, 0.542, 0.06, 32, 1, false, -0.78, 1.56), glowM);
    g.add(wrapI, wrap, strip);
    g.position.set(0, 0.03, 0.01);
  } else if (o.t === "hair_bun") {
    // @SegmentZero elderly woman / teacher sculpted top-back hair bun with optional pin!
    const hMat = painted(o.color, light, [0.64, 0.62, 0.72]);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), hMat);
    const bunI = new THREE.Mesh(new THREE.SphereGeometry(0.275, 24, 18), inner);
    bun.position.set(0, 0.34, -0.34);
    bunI.position.copy(bun.position);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 28), painted(o.pinColor ?? "#9333ea", light));
    band.position.set(0, 0.3, -0.25);
    band.rotation.x = 0.65;
    g.add(bunI, bun, band);
  } else if (o.t === "curly_puff") {
    // @BackwardsBrillianceTV voluminous curly cloud hair + optional tucked yellow pencil!
    const cMat = painted(o.color, light, [0.68, 0.56, 0.56]);
    const puffs: [number, number, number, number][] = [
      [0, 0.46, -0.06, 0.24], [-0.28, 0.38, -0.08, 0.21], [0.28, 0.38, -0.08, 0.21],
      [-0.44, 0.18, -0.14, 0.20], [0.44, 0.18, -0.14, 0.20],
      [-0.36, -0.02, -0.20, 0.18], [0.36, -0.02, -0.20, 0.18],
      [0, 0.32, -0.35, 0.25], [-0.24, 0.24, -0.34, 0.21], [0.24, 0.24, -0.34, 0.21],
    ];
    for (const [px, py, pz, r] of puffs) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), cMat);
      const mi = new THREE.Mesh(new THREE.SphereGeometry(r + 0.032, 16, 12), inner);
      m.position.set(px, py, pz);
      mi.position.copy(m.position);
      g.add(mi, m);
    }
    if (o.pencil) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.62, 10), painted("#facc15", light));
      shaft.position.set(0.32, 0.34, 0.04);
      shaft.rotation.z = -0.82;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.09, 10), painted("#f5d0a9", light));
      tip.position.set(0.56, 0.52, 0.04);
      tip.rotation.z = -0.82;
      g.add(shaft, tip);
    }
  } else if (o.t === "sheriff") {
    // @RicksClips3000 wide-brim campaign sheriff hat + optional aviator shades on brim!
    const col = o.color ?? "#a17548";
    const prof: P2[] = [[0, 0.44], [0.24, 0.42], [0.36, 0.16], [0.42, 0.04], [0.84, 0.02], [0.86, -0.015], [0.42, -0.015], [0, -0.015]];
    g.add(new THREE.Mesh(lathe(prof, 48), painted(col, light, [0.76, 0.6, 0.52])), new THREE.Mesh(lathe(inflate(prof, 0.038), 48), inner));
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.395, 0.415, 0.09, 44), painted(o.band ?? "#422006", light));
    band.position.y = 0.08;
    g.add(band);
    if (o.shades) {
      const goldM = painted("#f5b82e", light);
      const lensM = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.12, metalness: 0.7 });
      for (const sx of [-0.14, 0.14]) {
        const frame = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 20), goldM);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.105, 18), lensM);
        frame.position.set(sx, 0.16, 0.44);
        lens.position.set(sx, 0.16, 0.435);
        g.add(lens, frame);
      }
    }
    g.position.y = 0.24; g.rotation.x = -0.12;
  } else if (o.t === "kepi") {
    // @BackwardsBrillianceTV European rail/tram conductor kepi cap!
    const prof: P2[] = [[0, 0.34], [0.36, 0.34], [0.41, 0.04], [0.43, 0.0], [0, 0.0]];
    g.add(new THREE.Mesh(lathe(prof, 44), painted(o.color, light)), new THREE.Mesh(lathe(inflate(prof, 0.035), 44), inner));
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.412, 0.418, 0.09, 44), painted(o.band ?? "#dc2626", light));
    band.position.y = 0.08;
    const brimGeo = new THREE.CylinderGeometry(0.42, 0.46, 0.032, 28, 1, false, -0.88, 1.76);
    brimGeo.scale(1.0, 1.0, 1.38);
    const brim = new THREE.Mesh(brimGeo, painted(o.brim ?? "#18181b", light));
    brim.position.set(0, 0.01, 0.1);
    brim.rotation.x = 0.14;
    g.add(band, brim);
    g.position.y = 0.24; g.rotation.x = -0.12;
  } else if (o.t === "pom_beanie") {
    const dome: P2[] = [[0, 0.4], [0.22, 0.38], [0.4, 0.27], [0.5, 0.12], [0.51, 0.0], [0, 0.0]];
    const cuff: P2[] = [[0.49, 0.13], [0.545, 0.12], [0.545, 0.0], [0.49, -0.01]];
    g.add(new THREE.Mesh(lathe(dome, 44), painted(o.color, light)), new THREE.Mesh(lathe(inflate(dome, 0.035), 44), inner));
    g.add(new THREE.Mesh(lathe(cuff, 44), painted(o.cuff ?? "#ffffff", light)), new THREE.Mesh(lathe(inflate(cuff, 0.032), 44), inner));
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), painted(o.pomColor ?? "#ffffff", light));
    const pomI = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), inner);
    pom.position.set(0, 0.47, -0.02);
    pomI.position.copy(pom.position);
    g.add(pomI, pom);
    g.position.y = 0.19; g.rotation.x = -0.12;
  } else if (o.t === "sun_hat") {
    const col = o.color ?? "#f5d796";
    const prof: P2[] = [[0, 0.36], [0.22, 0.35], [0.39, 0.22], [0.44, 0.04], [0.88, -0.04], [0.89, -0.07], [0.44, -0.01], [0, -0.01]];
    g.add(new THREE.Mesh(lathe(prof, 52), painted(col, light, [0.8, 0.65, 0.54])), new THREE.Mesh(lathe(inflate(prof, 0.035), 52), inner));
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.44, 0.09, 44), painted(o.band ?? "#0284c7", light));
    band.position.y = 0.1;
    g.add(band);
    g.position.y = 0.24; g.rotation.x = -0.1;
  }
  cache.set(k, g); return g.clone();
}

/** How much "behind" an angle is: 0 at the front and the sides (|phi| ≤ 90°), 1 from ~115° to the nape. Seen from the front nothing changes. */
export function backness(phi: number): number {
  const d = Math.abs(Math.atan2(Math.sin(phi), Math.cos(phi))), x = Math.min(1, Math.max(0, (d - 1.51) / 0.45)); // starts at 86.5°: seen from behind the drop line stays on the far side of the outline
  return 1 - (1 - x) * (1 - x); // starts sharply at 90° (seen from behind no thread of skin is left on the edge) and eases into the nape
}
/** Point on the head ellipsoid; `vol` only swells the crown (it fades towards the equator so the outline does not get fatter). */
function capPoint(R: number, RY: number, theta: number, phi: number, extra: number, vol: number, low?: [number, number, number]): [number, number, number] {
  // low = [t0, t1, e]: below t0-t1 the ink shell thins down to e, so the thin outline of the head does not get fatter
  let ex = extra; if (low) { const k = Math.min(1, Math.max(0, (theta - low[0]) / (low[1] - low[0]))); ex = extra + (low[2] - extra) * k * k * (3 - 2 * k); }
  const x = Math.min(1, Math.max(0, (theta - 1.1) / 0.4)), v = vol * (1 - x * x * (3 - 2 * x)) + ex;
  return [(R + v) * Math.sin(theta) * Math.sin(phi), (RY + v) * Math.cos(theta), (R + v) * Math.sin(theta) * Math.cos(phi)];
}
export interface CapOpts { extra?: number; more?: number; seg?: number; rows?: number; phi0?: number; vTot?: number; vol?: number; low?: [number, number, number] }
/** Cap over the head from the crown down to lim(phi) (rad): used for hair and the bandana, which drop down to the nape at the back.
 *  phi = u·2π + phi0 (0 = the face); v = 1 at the top and 0 at the edge, or 1 − theta/vTot if vTot is given. */
export function capGeo(R: number, RY: number, lim: (phi: number) => number, o: CapOpts = {}): THREE.BufferGeometry {
  const SEG = o.seg ?? 96, ROWS = o.rows ?? 28, W = SEG + 1, ex = o.extra ?? 0, vol = o.vol ?? 0, phi0 = o.phi0 ?? -Math.PI;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= ROWS; i++) for (let j = 0; j <= SEG; j++) {
    const phi = (j / SEG) * Math.PI * 2 + phi0, t = ((lim(phi) + (o.more ?? 0)) * i) / ROWS, q = capPoint(R, RY, t, phi, ex, vol, o.low);
    const n = new THREE.Vector3(q[0] / (R * R), q[1] / (RY * RY), q[2] / (R * R)).normalize();
    pos.push(q[0], q[1], q[2]); nor.push(n.x, n.y, n.z); uv.push(j / SEG, o.vTot ? 1 - t / o.vTot : 1 - i / ROWS);
  }
  for (let i = 0; i < ROWS; i++) for (let j = 0; j < SEG; j++) { const a = i * W + j, b = a + W, c = a + 1, d = b + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
/** Ink line of constant thickness along the edge lim(phi) (also where the edge drops almost vertically towards the nape). */
export function edgeGeo(R: number, RY: number, lim: (phi: number) => number, o: { extra?: number; radius: number; vol?: number; n?: number }): THREE.BufferGeometry {
  const n = o.n ?? 240, pts: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) { const phi = (i / n) * Math.PI * 2 - Math.PI; pts.push(new THREE.Vector3(...capPoint(R, RY, lim(phi), phi, o.extra ?? 0, o.vol ?? 0))); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), n * 2, o.radius, 6, true);
}

const HAIR_R = 0.540, HAIR_RY = 0.470, HAIR_NAPE = 2.95;
/** Hair: painted cap that leaves the face free at the front (hairline at `theta`, with spikes) and covers the whole head down to the nape at the back;
 *  at 90° half the head shows hair and, with a hat, it peeks out underneath at the back. */
export function makeHair(p: Hair, light: V3): THREE.Object3D {
  const k = JSON.stringify([p, light]); const y = cache.get(k); if (y) return y.clone();
  const vol = p.vol ?? 0, g = new THREE.Group();
  const lim = (phi: number) => {
    const s = backness(phi), u = ((((phi / (2 * Math.PI)) * (p.spikes ?? 0)) % 1) + 1) % 1, zig = Math.abs(u * 2 - 1) * 2 - 1;
    let t = p.theta + (p.amp ?? 0) * zig * (1 - s);
    if (p.fall) { let d = Math.abs(phi - p.fall.phi); if (d > Math.PI) d = 2 * Math.PI - d; if (d < p.fall.width) t += p.fall.length * (0.5 + 0.5 * Math.cos((Math.PI * d) / p.fall.width)); }
    return t + (HAIR_NAPE - p.theta) * s;
  };
  // sheenBack: seen from behind, the cap's sheen is the same soft narrow patch that shows from the front (not a huge light patch on the nape)
  const mat = paintMat({ color: p.color, shade: [0.62, 0.64, 0.74], bright: 0.05, rim: 0.1, sheen: 0.45, sheenBack: 1, paint: 1, light, side: THREE.DoubleSide }), inner = inkMat(INK, THREE.BackSide);
  const spikeMat = (phi: number) => paintMat({ color: p.color, shade: [0.62, 0.64, 0.74], bright: 0.05, rim: 0.1, sheen: 0.45 * (1 - 0.6 * backness(phi)), paint: 1, light, side: THREE.DoubleSide }); // the cones do not carry the cap's u
  g.add(new THREE.Mesh(capGeo(HAIR_R, HAIR_RY, lim, { seg: 176, vol }), mat), new THREE.Mesh(capGeo(HAIR_R, HAIR_RY, lim, { seg: 176, vol, extra: 0.04, more: 0.05, low: [1.05, 1.4, 0.008] }), inner));
  g.add(new THREE.Mesh(edgeGeo(HAIR_R, HAIR_RY, (phi) => lim(phi) + 0.023, { extra: 0.004, radius: 0.0145, vol, n: 352 }), inkMat(INK))); // ink line along the hairline
  // short spikes only on the crown (top silhouette), same material as the cap
  const n = p.tufts ?? 0, cone = new THREE.ConeGeometry(0.085, 0.17, 20), coneInk = new THREE.ConeGeometry(0.12, 0.245, 20), Y = new THREE.Vector3(0, 1, 0), R = HAIR_R + vol, RY = HAIR_RY + vol;
  for (let i = 0; i < n; i++) {
    const phi = i === 0 ? 0.5 : -Math.PI + ((i - 0.5) * 2 * Math.PI) / (n - 1) + 0.25 * Math.sin(i * 2.1), theta = i === 0 ? 0.04 : 0.34;
    const q = capPoint(HAIR_R, HAIR_RY, theta, phi, 0, vol), nor = new THREE.Vector3(q[0] / R, q[1] / RY, q[2] / R).normalize(), dir = nor.clone().add(new THREE.Vector3(0, 0.4, 0)).normalize();
    const m = new THREE.Group(); m.position.set(q[0], q[1], q[2]).addScaledVector(dir, 0.045); m.quaternion.setFromUnitVectors(Y, dir); m.scale.setScalar(0.85 + (0.3 * ((i * 5) % 4)) / 3);
    const h = new THREE.Mesh(coneInk, inner); h.position.y = 0.012; m.add(new THREE.Mesh(cone, spikeMat(phi)), h); g.add(m);
  }
  cache.set(k, g); return g.clone();
}
