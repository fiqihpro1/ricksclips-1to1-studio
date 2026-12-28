// Diegetic Medieval Castle Props (Studio v7.5 — cached CanvasTexture, zero slow transmission, zero floating popup plaques!).
import * as THREE from "three";
import { bevelBox } from "../../kit/world/clutter";
import { paintedWoodMat } from "../../src/kit/materials/paintedTextures";

let _blueprintMatCache: THREE.Material | null = null;
let _stoneChipGeo: THREE.BufferGeometry | null = null;
let _stoneChipMat: THREE.Material | null = null;

/** Cached parchment blueprint texture illustrating a clockwise spiral tower plan (diegetic table map!). */
export function getCastleBlueprintMat(): THREE.Material {
  if (_blueprintMatCache) return _blueprintMatCache;
  if (typeof document === "undefined") {
    const fallback = new THREE.MeshStandardMaterial({ color: "#ebd8b0", roughness: 0.88 });
    fallback.userData.sharedAsset = true;
    _blueprintMatCache = fallback;
    return fallback;
  }
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 384;
  const g = c.getContext("2d")!;
  // Warm aged parchment base
  g.fillStyle = "#efe0be";
  g.fillRect(0, 0, 512, 384);
  // Darkened tea-stained border
  const grad = g.createRadialGradient(256, 192, 90, 256, 192, 320);
  grad.addColorStop(0, "rgba(255,248,225,0.22)");
  grad.addColorStop(1, "rgba(130,86,42,0.42)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 384);
  // Architectural double ink border
  g.strokeStyle = "#3b281c";
  g.lineWidth = 6;
  g.strokeRect(18, 18, 476, 348);
  g.lineWidth = 2;
  g.strokeRect(28, 28, 456, 328);

  // Blueprint spiral tower rings in crisp sepia-indigo ink
  const cx = 256;
  const cy = 198;
  g.strokeStyle = "#2b3a66";
  g.lineWidth = 8;
  g.beginPath();
  g.arc(cx, cy, 118, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 4;
  g.beginPath();
  g.arc(cx, cy, 98, 0, Math.PI * 2);
  g.stroke();
  // Wedge steps radiating around central pillar
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.strokeStyle = "#3b281c";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
    g.lineTo(cx + Math.cos(a) * 98, cy + Math.sin(a) * 98);
    g.stroke();
  }
  // Bold crimson clockwise arrow sweeping across steps!
  g.strokeStyle = "#b91c1c";
  g.lineWidth = 11;
  g.lineCap = "round";
  g.beginPath();
  g.arc(cx, cy, 66, -Math.PI * 0.72, Math.PI * 0.42, false);
  g.stroke();
  // Arrowhead pointing clockwise
  const ax = cx + Math.cos(Math.PI * 0.42) * 66;
  const ay = cy + Math.sin(Math.PI * 0.42) * 66;
  g.fillStyle = "#b91c1c";
  g.beginPath();
  g.moveTo(ax - 18, ay + 12);
  g.lineTo(ax + 12, ay - 22);
  g.lineTo(ax + 24, ay + 14);
  g.closePath();
  g.fill();
  // Central stone pillar dot
  g.fillStyle = "#5c5346";
  g.beginPath();
  g.arc(cx, cy, 28, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#2b1d14";
  g.lineWidth = 4;
  g.stroke();
  // Subtle stamp header lines (no big floating text!)
  g.fillStyle = "#3b281c";
  g.font = "bold 24px Georgia, serif";
  g.textAlign = "center";
  g.fillText("TOWER PLAN • CW", cx, 62);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.sharedAsset = true;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.0 });
  mat.userData.sharedAsset = true;
  _blueprintMatCache = mat;
  return mat;
}

/** Wooden royal drafting table with unrolled spiral-stair blueprint & brass corner weights. */
export function buildCastleBlueprintTable(): THREE.Group {
  const g = new THREE.Group();
  g.name = "castle_blueprint_table";
  const wood = paintedWoodMat("#854b25", [2, 1]);
  const darkWood = paintedWoodMat("#593018", [1, 1]);
  const brass = new THREE.MeshStandardMaterial({ color: "#e5b23e", roughness: 0.3, metalness: 0.7 });

  const top = new THREE.Mesh(bevelBox(1.55, 0.1, 1.05, 0.025), wood);
  top.position.set(0, 0.88, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  for (const sx of [-0.62, 0.62]) {
    for (const sz of [-0.38, 0.38]) {
      const leg = new THREE.Mesh(bevelBox(0.11, 0.86, 0.11, 0.02), darkWood);
      leg.position.set(sx, 0.43, sz);
      leg.castShadow = true;
      g.add(leg);
    }
  }
  const crossBar = new THREE.Mesh(bevelBox(1.22, 0.08, 0.08, 0.015), darkWood);
  crossBar.position.set(0, 0.24, 0);
  g.add(crossBar);

  // Unrolled blueprint parchment tilted slightly toward camera for instant read!
  const map = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.84), getCastleBlueprintMat());
  map.position.set(0, 0.942, 0);
  map.rotation.x = -Math.PI / 2;
  g.add(map);

  // Rolled parchment scroll cylinders at left & right ends
  const scrollMat = new THREE.MeshStandardMaterial({ color: "#e5cea0", roughness: 0.86 });
  for (const sx of [-0.59, 0.59]) {
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.88, 12).rotateX(Math.PI / 2), scrollMat);
    roll.position.set(sx, 0.96, 0);
    roll.castShadow = true;
    g.add(roll);
  }
  // Tiny brass corner compass weight & red wax seal
  const weight = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.07, 12), brass);
  weight.position.set(0.45, 0.965, 0.28);
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.022, 12), new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.45 }));
  seal.position.set(-0.42, 0.945, -0.26);
  g.add(weight, seal);
  return g;
}

/** Golden royal goblet/chalice sized to fit King's hand via attachCustomPropToHand (0.000mm floating!). */
export function buildRoyalChalice(): THREE.Group {
  const g = new THREE.Group();
  g.name = "royal_chalice";
  const gold = new THREE.MeshStandardMaterial({ color: "#f5b82e", roughness: 0.24, metalness: 0.78 });
  const wine = new THREE.MeshStandardMaterial({ color: "#7f1d1d", roughness: 0.18, metalness: 0.1 });
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.058, 0.03, 14), gold);
  foot.position.y = 0.015;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.09, 10), gold);
  stem.position.y = 0.075;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.042, 0.095, 16), gold);
  cup.position.y = 0.16;
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 14), wine);
  liquid.position.y = 0.205;
  g.add(foot, stem, cup, liquid);
  return g;
}

/** Small rolled parchment map scroll for the King to wave in hand on courtyard hook! */
export function buildHandScroll(): THREE.Group {
  const g = new THREE.Group();
  g.name = "hand_scroll";
  const paper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.34, 14).rotateZ(Math.PI * 0.5),
    new THREE.MeshStandardMaterial({ color: "#eddcb8", roughness: 0.85 })
  );
  const ribbon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.045, 14).rotateZ(Math.PI * 0.5),
    new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.55 })
  );
  g.add(paper, ribbon);
  return g;
}

/** Parabolic flying stone debris chips erupting from central pillar smash! */
export function buildStoneChipsBurst(origin: [number, number, number], df: number): THREE.Group | null {
  if (df < 0 || df > 36) return null;
  if (!_stoneChipGeo) {
    _stoneChipGeo = new THREE.DodecahedronGeometry(0.065, 0);
    _stoneChipGeo.userData.sharedAsset = true;
  }
  if (!_stoneChipMat) {
    _stoneChipMat = new THREE.MeshStandardMaterial({ color: "#d6ccb8", roughness: 0.85 });
    _stoneChipMat.userData.sharedAsset = true;
  }
  const t = df / 30;
  const g = new THREE.Group();
  g.position.set(...origin);
  for (let i = 0; i < 8; i++) {
    const chip = new THREE.Mesh(_stoneChipGeo, _stoneChipMat);
    const a = -0.5 + i * 0.45;
    const spd = 1.4 + (i % 3) * 0.65;
    chip.position.set(
      Math.cos(a) * spd * t,
      (1.6 + (i % 2) * 0.7) * t - 5.2 * t * t,
      Math.sin(a) * 0.7 * t
    );
    chip.rotation.set(t * 9 + i, t * 11, i);
    g.add(chip);
  }
  return g;
}
