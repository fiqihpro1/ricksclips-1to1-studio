// Step 3.2 (Upgraded): @RicksClips3000 Cross-Era Modular Buildings with Painted Materials,
// Mullioned Windows, Arched Doors, Banners, Lanterns, Rope Shrouds, Signage & Subtle World Ink.
import React, { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bevelBox, buildAcUnit } from "../../../kit/world/clutter";
import { makeHaloSprite } from "../../../kit/vfx3d";
import type { V3 } from "../../../kit/director";
import {
  applyWorldInk,
  paintedAdobeMat,
  paintedAshlarMat,
  paintedBannerMat,
  paintedBrickMat,
  paintedDeckMat,
  paintedLogMat,
  paintedSailMat,
  paintedSciFiPanelMat,
  paintedSignMat,
  paintedSnowMat,
  paintedWindowMat,
  paintedWoodMat,
} from "../materials/paintedTextures";
import {
  buildBulgingBarrel,
  buildCannonballRack,
  buildCargoCrate,
  buildCoiledRope,
  buildDeckCannon,
  buildDeckHatch,
  buildNauticalChartTable,
  buildShipWheel,
  buildVintagePosterMat,
} from "../props/ShipStoryProps";

export type BuildingArchetype =
  | "stone_castle"
  | "fortress_wall"
  | "ancient_timber_house"
  | "sailing_ship_deck"
  | "cannon_deck_interior"
  | "traditional_market"
  | "modern_cafe"
  | "scifi_lab"
  | "desert_adobe"
  | "alpine_cabin";

export interface BuildingPlacement {
  archetype: BuildingArchetype;
  pos: V3;
  rotY?: number;
  scale?: number;
  signText?: string;
  accentColor?: string;
  width?: number;
  height?: number;
  depth?: number;
}

/** Build hanging catenary cables or ship ropes using CatmullRomCurve3 + TubeGeometry. */
export function buildHangingCables(
  spans: Array<{ from: V3; to: V3; sag?: number; radius?: number; color?: string }>,
  opts: { name?: string } = {}
): THREE.Group {
  const g = new THREE.Group();
  g.name = opts.name ?? "hanging_cables";
  g.userData.noInk = true;
  for (const sp of spans) {
    const p0 = new THREE.Vector3(...sp.from);
    const p2 = new THREE.Vector3(...sp.to);
    const mid = p0.clone().add(p2).multiplyScalar(0.5);
    mid.y -= sp.sag ?? p0.distanceTo(p2) * 0.12;
    const curve = new THREE.CatmullRomCurve3([p0, mid, p2]);
    const mat = new THREE.MeshStandardMaterial({ color: sp.color ?? "#2a201b", roughness: 0.85 });
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, sp.radius ?? 0.026, 6, false), mat);
    m.castShadow = true;
    g.add(m);
  }
  return g;
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  r = 0.04
): THREE.Mesh {
  const m = new THREE.Mesh(bevelBox(w, h, d, r), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addStripedAwning(parent: THREE.Object3D, w: number, d: number, y: number, z: number, colA: string, colB = "#fff5e4"): void {
  const stripes = 8;
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    const m = new THREE.Mesh(
      bevelBox(sw + 0.01, 0.1, d, 0.025),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? colA : colB, roughness: 0.8 })
    );
    m.position.set(-w * 0.5 + sw * (i + 0.5), y, z);
    m.rotation.x = 0.3;
    m.castShadow = true;
    parent.add(m);
  }
  // Valance flap along front edge
  for (let i = 0; i < stripes; i++) {
    const v = new THREE.Mesh(
      bevelBox(sw + 0.01, 0.24, 0.06, 0.02),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? colA : colB, roughness: 0.8 })
    );
    v.position.set(-w * 0.5 + sw * (i + 0.5), y - 0.34, z + d * 0.48);
    parent.add(v);
  }
}

function addHangingPaperLantern(parent: THREE.Object3D, x: number, y: number, z: number, col = "#ef4444"): void {
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 10),
    new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.4, roughness: 0.55 })
  );
  body.scale.set(0.85, 1.15, 0.85);
  body.position.set(x, y, z);
  const capMat = new THREE.MeshStandardMaterial({ color: "#2b1d14", roughness: 0.6 });
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.05, 10), capMat);
  topCap.position.set(x, y + 0.2, z);
  const botCap = topCap.clone();
  botCap.position.set(x, y - 0.2, z);
  const halo = makeHaloSprite("#ffbb55", 0.9, 0.35);
  halo.position.set(x, y, z);
  parent.add(body, topCap, botCap, halo);
}

/** Add signature @RicksClips3000 rope shroud ladder (ratlines) matching docs/example_still.jpg! */
function addRopeLadder(parent: THREE.Object3D, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, rungs = 8): void {
  const ropeMat = new THREE.MeshStandardMaterial({ color: "#9c703b", roughness: 0.85 });
  const spread = 0.85;
  for (const s of [-0.5, 0.5]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0 + s * spread, y0, z0),
      new THREE.Vector3(x1 + s * spread * 0.45, y1, z1),
    ]);
    const strand = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.032, 6, false), ropeMat);
    parent.add(strand);
  }
  for (let i = 1; i <= rungs; i++) {
    const k = i / (rungs + 1);
    const y = y0 + (y1 - y0) * k;
    const x = x0 + (x1 - x0) * k;
    const z = z0 + (z1 - z0) * k;
    const w = spread * (1 - 0.55 * k);
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, w, 6).rotateZ(Math.PI / 2), ropeMat);
    rung.position.set(x, y, z);
    parent.add(rung);
  }
}

const _jollyMatCache: { mat: THREE.Material | null } = { mat: null };

function getJollyFlagMat(): THREE.Material {
  if (_jollyMatCache.mat) return _jollyMatCache.mat;
  let mat: THREE.Material = new THREE.MeshStandardMaterial({ color: "#1c1922", side: THREE.DoubleSide });
  if (typeof document !== "undefined") {
    const fc = document.createElement("canvas");
    fc.width = 256;
    fc.height = 170;
    const fg = fc.getContext("2d")!;
    fg.fillStyle = "#1c1924";
    fg.fillRect(0, 0, 256, 170);
    fg.strokeStyle = "#f4efe2";
    fg.lineWidth = 10;
    fg.beginPath();
    fg.moveTo(64, 42); fg.lineTo(192, 128);
    fg.moveTo(192, 42); fg.lineTo(64, 128);
    fg.stroke();
    fg.fillStyle = "#f4efe2";
    fg.beginPath();
    fg.arc(128, 78, 30, 0, Math.PI * 2);
    fg.fill();
    fg.fillStyle = "#1c1924";
    fg.beginPath();
    fg.arc(117, 74, 6, 0, Math.PI * 2);
    fg.arc(139, 74, 6, 0, Math.PI * 2);
    fg.fill();
    const fTex = new THREE.CanvasTexture(fc);
    fTex.colorSpace = THREE.SRGBColorSpace;
    fTex.userData.sharedAsset = true;
    mat = new THREE.MeshStandardMaterial({ map: fTex, roughness: 0.85, side: THREE.DoubleSide });
    mat.userData.sharedAsset = true;
  }
  _jollyMatCache.mat = mat;
  return mat;
}

/** Build a detailed @RicksClips3000 painted beveled cross-era building or deck structure. */
export function buildModularBuilding(spec: BuildingPlacement): THREE.Group {
  const g = new THREE.Group();
  g.name = `bldg_${spec.archetype}`;

  const ashlar = paintedAshlarMat("#7d879e", [3, 2]);
  const slateMat = new THREE.MeshStandardMaterial({ color: "#3d4a66", roughness: 0.7 });
  const ironMat = new THREE.MeshStandardMaterial({ color: "#2d3342", roughness: 0.42, metalness: 0.5 });
  const warmWood = paintedWoodMat("#9e552e", [2, 2]);
  const deckWood = paintedDeckMat("#dba86a", [4, 2]);
  const brickMat = paintedBrickMat("#b85543", [3, 2]);
  const adobeMat = paintedAdobeMat("#e0ad74", [2, 2]);
  const logMat = paintedLogMat("#9f6236", [2, 2]);
  const scifiMat = paintedSciFiPanelMat("#566c8e", [3, 2]);
  const plasterMat = paintedAdobeMat("#ece3d2", [2, 2]);
  const goldMat = new THREE.MeshStandardMaterial({ color: "#f2b82e", roughness: 0.3, metalness: 0.65 });

  if (spec.archetype === "stone_castle") {
    const w = spec.width ?? 11.4;
    const h = spec.height ?? 7.8;
    const d = spec.depth ?? 8.2;
    // Main ashlar stone keep
    addBox(g, w, h, d, ashlar, 0, h * 0.5, 0, 0.12);
    // Flanking stone buttress pilasters
    for (const bx of [-w * 0.38, -w * 0.19, w * 0.19, w * 0.38]) {
      addBox(g, 0.62, h, 0.48, ashlar, bx, h * 0.5, d * 0.5 + 0.14, 0.06);
    }
    // Stone towers with conical blue-slate roofs & waving red pennants
    for (const sx of [-1, 1]) {
      const tx = sx * (w * 0.5 + 1.0);
      const tMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.82, h + 2.4, 18), ashlar);
      tMesh.position.set(tx, (h + 2.4) * 0.5, d * 0.3);
      tMesh.castShadow = true;
      tMesh.receiveShadow = true;
      g.add(tMesh);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.0, 18), slateMat);
      roof.position.set(tx, h + 3.9, d * 0.3);
      roof.castShadow = true;
      g.add(roof);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), ironMat);
      pole.position.set(tx, h + 6.0, d * 0.3);
      const pennant = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.55), paintedBannerMat("#dc2626", "#fde047"));
      pennant.position.set(tx + 0.6, h + 6.4, d * 0.3);
      g.add(pole, pennant);
      for (let b = 0; b < 6; b++) {
        const a = (b / 6) * Math.PI * 2;
        addBox(g, 0.5, 0.6, 0.48, ashlar, tx + Math.cos(a) * 1.48, h + 2.55, d * 0.3 + Math.sin(a) * 1.48, 0.04);
      }
    }
    // Grand recessed gatehouse with stone arch trim + iron portcullis grate + wooden doors
    addBox(g, 3.8, 4.1, 0.72, ashlar, 0, 2.05, d * 0.5 + 0.25, 0.08);
    addBox(g, 2.8, 3.3, 0.36, warmWood, 0, 1.65, d * 0.5 + 0.34, 0.04);
    for (let px = -1.0; px <= 1.0; px += 0.5) {
      addBox(g, 0.09, 3.2, 0.09, ironMat, px, 1.65, d * 0.5 + 0.58, 0.01);
    }
    for (let py = 0.7; py <= 2.9; py += 0.7) {
      addBox(g, 2.6, 0.09, 0.09, ironMat, 0, py, d * 0.5 + 0.58, 0.01);
    }
    // Flanking heraldic banners + iron wall torches with warm glow
    for (const sx of [-2.4, 2.4]) {
      const ban = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.4), paintedBannerMat("#b91c1c", "#fbbf24"));
      ban.position.set(sx, 4.4, d * 0.5 + 0.42);
      g.add(ban);
      addBox(g, 0.12, 0.42, 0.2, ironMat, sx * 0.9, 2.75, d * 0.5 + 0.45, 0.02);
      const glow = makeHaloSprite("#ffaa44", 1.4, 0.42);
      glow.position.set(sx * 0.9, 3.05, d * 0.5 + 0.62);
      g.add(glow);
    }
    // Diamond-lattice leaded glowing castle windows with stone sills & arches
    const cWin = paintedWindowMat("castle_leaded");
    for (const wx of [-3.4, 0, 3.4]) {
      addBox(g, 1.42, 1.82, 0.24, slateMat, wx, h * 0.7, d * 0.5 + 0.06, 0.04);
      addBox(g, 1.18, 1.56, 0.12, cWin, wx, h * 0.7, d * 0.5 + 0.16, 0.02);
      addBox(g, 1.58, 0.22, 0.4, ashlar, wx, h * 0.7 - 0.98, d * 0.5 + 0.14, 0.03);
    }
    // Keep battlements
    for (let cx = -w * 0.44; cx <= w * 0.44; cx += 1.45) {
      addBox(g, 0.76, 0.74, 0.65, ashlar, cx, h + 0.37, d * 0.46, 0.05);
    }
    applyWorldInk(g, 0.011, 2.0);
  } else if (spec.archetype === "fortress_wall") {
    const w = spec.width ?? 14;
    const h = spec.height ?? 5.0;
    addBox(g, w, h, 1.8, ashlar, 0, h * 0.5, 0, 0.1);
    for (let cx = -w * 0.45; cx <= w * 0.45; cx += 1.55) {
      addBox(g, 0.85, 0.82, 0.7, ashlar, cx, h + 0.41, 0.52, 0.05);
    }
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.2), paintedBannerMat("#1e40af", "#fde047"));
    ban.position.set(1.5, h * 0.62, 0.98);
    g.add(ban);
    applyWorldInk(g, 0.011, 2.0);
  } else if (spec.archetype === "sailing_ship_deck") {
    // COMPLETE @RicksClips3000 Pirate Ship Deck (Studio v7.4 — zero boxy slabs, zero empty deck, uvpU0esVoKc craft!).
    // Deck floor top sits at EXACT local y = 1.8 (so placing at pos [0, -1.8, 1.0] seats characters at localY = 0!).
    const railWood = paintedWoodMat("#c88a4a", [4, 1]);
    const darkTrim = paintedWoodMat("#5e3219", [2, 2]);
    const brassMat = new THREE.MeshStandardMaterial({ color: "#e5b23e", roughness: 0.28, metalness: 0.72 });
    const sailMat = paintedSailMat("#b91c1c");

    // Deep wooden hull skirt + painted waterline & crimson accent stripe + honey-gold main deck
    addBox(g, 18.6, 2.2, 7.9, darkTrim, 0, -0.9, 0, 0.22);
    addBox(g, 18.3, 0.28, 7.98, new THREE.MeshStandardMaterial({ color: "#b8402e", roughness: 0.62 }), 0, 0.95, 0, 0.04);
    addBox(g, 18.0, 1.8, 7.6, deckWood, 0, 0.9, 0, 0.14);

    // Side bulwark walls with vertical stanchions, gunport shutters, rounded handrails & wrought-iron belaying pins
    for (const rz of [-3.55, 3.55]) {
      const sign = rz < 0 ? 1 : -1;
      addBox(g, 17.6, 1.15, 0.28, warmWood, 0, 2.32, rz, 0.05);
      addBox(g, 17.8, 0.2, 0.44, railWood, 0, 2.94, rz, 0.05);
      for (let kx = -7.2; kx <= 7.2; kx += 1.8) {
        addBox(g, 0.24, 1.08, 0.36, darkTrim, kx, 2.28, rz + sign * 0.14, 0.04);
      }
      // Subtle iron cleats & belaying rails
      for (const bx of [-0.6, 2.6, 5.4]) {
        addBox(g, 0.44, 0.08, 0.16, ironMat, bx, 3.04, rz + sign * 0.06, 0.02);
      }
    }
    // Bow bulwark rail + angled bowsprit spar at +X
    addBox(g, 0.34, 1.18, 7.2, warmWood, 8.85, 2.32, 0, 0.06);
    addBox(g, 0.44, 0.2, 7.35, railWood, 8.85, 2.94, 0, 0.05);
    const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 4.6, 10).rotateZ(-Math.PI / 2 + 0.28), paintedWoodMat("#9e6232", [1, 3], true));
    bowsprit.position.set(10.6, 3.45, 0);
    bowsprit.castShadow = true;
    g.add(bowsprit);

    // Stern raised quarterdeck cabin with recessed paneled door, brass handle, warm leaded windows & vintage WANTED poster!
    addBox(g, 5.2, 2.45, 7.1, warmWood, -6.2, 2.95, 0, 0.12);
    addBox(g, 5.45, 0.2, 7.3, railWood, -6.2, 4.2, 0, 0.05);
    // Stern quarterdeck rear railing + ship's wheel perched on top!
    addBox(g, 0.22, 0.85, 7.1, darkTrim, -3.72, 4.62, 0, 0.04);
    const wheel = buildShipWheel();
    wheel.position.set(-4.65, 4.22, 0);
    wheel.rotation.y = Math.PI * 0.5;
    g.add(wheel);
    // Wooden companionway stairs climbing up toward the quarterdeck along the port cabin edge
    for (let st = 0; st < 5; st++) {
      addBox(g, 0.42, 0.16, 1.12, railWood, -3.45 + st * 0.04, 1.9 + st * 0.22, 2.55, 0.02);
    }
    // Recessed paneled oak cabin door with brass doorknob facing +X deck!
    addBox(g, 0.18, 1.72, 1.05, darkTrim, -3.56, 2.66, 0, 0.03);
    addBox(g, 0.14, 1.54, 0.86, paintedWoodMat("#6e3b1e", [1, 2]), -3.52, 2.66, 0, 0.02);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), brassMat);
    knob.position.set(-3.42, 2.58, 0.28);
    g.add(knob);
    // Warm leaded stern cabin windows with sills
    for (const wz of [-1.85, 1.85]) {
      addBox(g, 0.22, 1.12, 1.04, darkTrim, -3.56, 3.05, wz, 0.03);
      addBox(g, 0.16, 0.94, 0.86, paintedWindowMat("castle_leaded"), -3.52, 3.05, wz, 0.02);
      addBox(g, 0.34, 0.12, 1.12, railWood, -3.48, 2.46, wz, 0.02);
    }
    // Diegetic illustrated WANTED parchment poster pinned with 4 brass tacks right beside the cabin door!
    const posterMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.98).rotateY(Math.PI * 0.5), buildVintagePosterMat("wanted"));
    posterMesh.position.set(-3.57, 3.05, -0.88);
    g.add(posterMesh);
    for (const [py, pz] of [[3.48, -1.2], [3.48, -0.56], [2.62, -1.2], [2.62, -0.56]] as const) {
      const tack = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), brassMat);
      tack.position.set(-3.55, py, pz);
      g.add(tack);
    }

    // Complete deck dressing (at exact deck top y = 1.8): cannons, cannonball rack, hatch, coiled ropes, barrels, crates & map table!
    const cannon1 = buildDeckCannon();
    cannon1.position.set(2.35, 1.8, -2.52);
    const cannon2 = buildDeckCannon();
    cannon2.position.set(4.85, 1.8, -2.52);
    const shotRack = buildCannonballRack();
    shotRack.position.set(3.6, 1.8, -2.72);
    const hatch = buildDeckHatch(1.65, 1.32);
    hatch.position.set(2.85, 1.8, -0.15);
    const mapTbl = buildNauticalChartTable();
    mapTbl.position.set(-2.55, 1.8, -1.05);
    mapTbl.rotation.y = 0.28;
    const crate1 = buildCargoCrate(0.68);
    crate1.position.set(-2.75, 1.8, 2.35);
    const crate2 = buildCargoCrate(0.52, "#b47338");
    crate2.position.set(-2.72, 2.48, 2.32);
    crate2.rotation.y = 0.42;
    const brl1 = buildBulgingBarrel({ radius: 0.32, height: 0.8, color: "#c4843d" });
    brl1.position.set(4.45, 1.8, 2.35);
    const brl2 = buildBulgingBarrel({ radius: 0.28, height: 0.68, color: "#9c5e2c" });
    brl2.position.set(5.05, 1.8, 1.98);
    const rope1 = buildCoiledRope(0.38, 5);
    rope1.position.set(-0.65, 1.8, 1.72);
    const rope2 = buildCoiledRope(0.3, 4);
    rope2.position.set(3.55, 1.8, 1.55);
    g.add(cannon1, cannon2, shotRack, hatch, mapTbl, crate1, crate2, brl1, brl2, rope1, rope2);

    // Tall tapered masts with iron mast hoops, crow's nest platform, yardarms, BILLOWING CURVED SAILS & Jolly Roger flag!
    const makeBillowingSail = (w: number, h: number): THREE.Mesh => {
      const geo = new THREE.PlaneGeometry(w, h, 14, 14);
      const pos = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const u = (pos.getX(i) + w * 0.5) / w;
        const v = (pos.getY(i) + h * 0.5) / h;
        const bulge = Math.sin(u * Math.PI) * Math.sin(Math.min(1, v * 0.85 + 0.15) * Math.PI) * 0.72;
        pos.setZ(i, bulge);
      }
      geo.computeVertexNormals();
      const s = new THREE.Mesh(geo, sailMat);
      s.castShadow = true;
      s.receiveShadow = true;
      return s;
    };

    for (const [mx, mh] of [[-1.6, 12.2], [5.2, 10.4]] as const) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, mh, 16), paintedWoodMat("#a0683c", [1, 4], true));
      mast.position.set(mx, 1.75 + mh * 0.5, -2.5);
      mast.castShadow = true;
      g.add(mast);
      // Forged iron mast bands + base fife collar
      for (const frac of [0.06, 0.18, 0.34, 0.52, 0.72]) {
        const r = 0.28 - (0.28 - 0.16) * frac;
        const hoop = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.02, r + 0.02, 0.11, 16), ironMat);
        hoop.position.set(mx, 1.75 + mh * frac, -2.5);
        g.add(hoop);
      }
      // Wooden crow's nest lookout ring high on mainmast
      if (mx < 0) {
        const nest = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.65, 0.68, 12, 1, true), darkTrim);
        nest.position.set(mx, 1.75 + mh * 0.78, -2.5);
        const nestFloor = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.1, 12), railWood);
        nestFloor.position.set(mx, 1.75 + mh * 0.75, -2.5);
        g.add(nest, nestFloor);
        // Waving Jolly Roger skull-and-crossbones flag at masthead (cached texture!)
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.15), getJollyFlagMat());
        flag.position.set(mx + 0.9, 1.75 + mh - 0.55, -2.5);
        g.add(flag);
      }
      // Yardarm + billowing curved canvas sail!
      addBox(g, 0.22, 0.22, 5.8, darkTrim, mx, 1.75 + mh * 0.65, -2.5, 0.03);
      const sail = makeBillowingSail(4.9, 3.85);
      sail.position.set(mx + 0.28, 1.75 + mh * 0.5, -2.5);
      sail.rotation.y = Math.PI * 0.5;
      g.add(sail);
    }

    // Wrought-iron davits bolted onto the rear bulwark rail holding warm iron-cage lanterns (nothing floats!)
    for (const lx of [-2.4, 3.4]) {
      addBox(g, 0.08, 1.28, 0.08, ironMat, lx, 3.55, -3.52, 0.01);
      addBox(g, 0.08, 0.08, 0.55, ironMat, lx, 4.18, -3.28, 0.01);
      const lanGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.085, 0.24, 8),
        new THREE.MeshStandardMaterial({ color: "#ffd27a", emissive: "#f59e0b", emissiveIntensity: 1.5, roughness: 0.45 })
      );
      lanGlass.position.set(lx, 3.92, -3.06);
      const lanCap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 8), ironMat);
      lanCap.position.set(lx, 4.08, -3.06);
      const halo = makeHaloSprite("#ffaa44", 1.25, 0.34);
      halo.position.set(lx, 3.92, -3.06);
      g.add(lanGlass, lanCap, halo);
    }

    // Signature diagonal rope ratline ladders rising from the bulwark
    addRopeLadder(g, 0.8, 2.95, -3.5, 1.9, 10.5, -2.9, 9);
    addRopeLadder(g, -2.8, 2.95, -3.5, -1.7, 10.2, -2.6, 8);
    g.add(
      buildHangingCables([
        { from: [-1.6, 11.4, -2.5], to: [5.2, 9.8, -2.5], sag: 0.55, radius: 0.036, color: "#5c4128" },
        { from: [5.2, 9.8, -2.5], to: [8.8, 3.0, -2.5], sag: 0.35, radius: 0.032, color: "#5c4128" },
        { from: [5.2, 9.8, -2.5], to: [12.4, 4.1, 0], sag: 0.28, radius: 0.028, color: "#5c4128" },
      ])
    );
    applyWorldInk(g, 0.0068, 1.3);
  } else if (spec.archetype === "cannon_deck_interior") {
    // Closed warm-vs-cool ship lower gun deck (oak hull ribs, cannons, stacked cannonballs, portholes & lanterns!)
    const darkOak = paintedWoodMat("#784f34", [4, 2]);
    const floorOak = paintedDeckMat("#9c6d42", [4, 3]);
    const brassMat = new THREE.MeshStandardMaterial({ color: "#f5b82e", roughness: 0.35, metalness: 0.65 });
    const cannonIron = new THREE.MeshStandardMaterial({ color: "#3d485c", roughness: 0.42, metalness: 0.65 });
    const nightPortMat = new THREE.MeshBasicMaterial({ color: "#4e86d9", toneMapped: false });
    // Floor, dark rear wall, curved oak hull ribs, ceiling deck beams & side bulkheads (closed interior!)
    addBox(g, 14, 0.35, 9.5, floorOak, 0, -0.175, 0, 0.04);
    addBox(g, 14, 4.4, 0.4, darkOak, 0, 2.2, -3.6, 0.06);
    addBox(g, 0.4, 4.4, 9.5, darkOak, -6.8, 2.2, 0, 0.06);
    addBox(g, 0.4, 4.4, 9.5, darkOak, 6.8, 2.2, 0, 0.06);
    addBox(g, 14, 0.36, 9.5, darkOak, 0, 4.35, 0, 0.06);
    for (let rx = -5.6; rx <= 5.61; rx += 2.24) {
      addBox(g, 0.34, 4.3, 0.46, warmWood, rx, 2.15, -3.28, 0.04);
      addBox(g, 0.32, 0.32, 9.2, warmWood, rx, 4.05, 0, 0.04);
    }
    // Two glowing moonlit gunport shutters + flanking iron cannons on wheeled oak carriages
    for (const cx of [-2.45, 2.45]) {
      addBox(g, 1.05, 0.92, 0.14, nightPortMat, cx, 2.35, -3.38, 0.02);
      addBox(g, 1.24, 0.12, 0.24, warmWood, cx, 2.86, -3.34, 0.02);
      addBox(g, 1.24, 0.12, 0.24, warmWood, cx, 1.84, -3.34, 0.02);
      // Wheeled wooden carriage
      addBox(g, 0.95, 0.62, 1.65, warmWood, cx, 0.56, -2.0, 0.05);
      for (const wx of [-0.52, 0.52]) {
        for (const wz of [-0.55, 0.55]) {
          const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 14).rotateZ(Math.PI / 2), cannonIron);
          wh.position.set(cx + wx, 0.24, -2.0 + wz);
          wh.castShadow = true;
          g.add(wh);
        }
      }
      // Tapered iron barrel with brass band aimed out gunport
      const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 2.05, 16).rotateX(Math.PI / 2), cannonIron);
      brl.position.set(cx, 1.02, -2.35);
      brl.castShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 16).rotateX(Math.PI / 2), brassMat);
      band.position.set(cx, 1.02, -1.85);
      g.add(brl, band);
    }
    // Pyramid of stacked cannonballs in center-back
    const ballGeo = new THREE.SphereGeometry(0.16, 12, 10);
    for (const [bx, by, bz] of [[-0.2, 0.16, -2.55], [0.16, 0.16, -2.55], [-0.02, 0.16, -2.23], [0, 0.42, -2.42]] as const) {
      const b = new THREE.Mesh(ballGeo, cannonIron);
      b.position.set(bx, by, bz);
      b.castShadow = true;
      g.add(b);
    }
    // Warm hanging ship lanterns + subtle emissive signage
    for (const lx of [-1.2, 1.2]) {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), cannonIron);
      chain.position.set(lx, 3.55, -1.9);
      g.add(chain);
      addHangingPaperLantern(g, lx, 2.95, -1.9, "#f59e0b");
    }
    const sign = new THREE.Mesh(bevelBox(2.9, 0.62, 0.12, 0.03), paintedSignMat(spec.signText ?? "GUN DECK", "#241612", "#fde047", true));
    sign.position.set(0, 3.15, -3.32);
    g.add(sign);
    applyWorldInk(g, 0.011, 2.0);
  } else if (spec.archetype === "traditional_market") {
    const w = spec.width ?? 7.6;
    const h = spec.height ?? 3.6;
    const d = spec.depth ?? 4.8;
    addBox(g, w, h, d, plasterMat, 0, h * 0.5, 0, 0.08);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addBox(g, 0.28, h + 0.2, 0.28, warmWood, sx * (w * 0.5 - 0.14), h * 0.5, sz * (d * 0.5 - 0.14), 0.03);
      }
    }
    // Warm colorful open shopfront with displayed wares (NO blank grey wall!)
    addBox(g, w * 0.78, 2.05, 0.16, paintedWindowMat("market_open"), 0, 1.65, d * 0.5 + 0.05, 0.02);
    // Terracotta tiled pitched roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 2.25, 4), brickMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, h + 1.05, 0);
    roof.castShadow = true;
    g.add(roof);
    // Alternating red/cream striped awning + valance
    addStripedAwning(g, w + 0.5, 1.9, 2.65, d * 0.5 + 0.85, spec.accentColor ?? "#dc2626", "#fff4dc");
    // Wooden display counter + colorful fruit baskets
    addBox(g, w * 0.82, 0.92, 0.85, deckWood, 0, 0.46, d * 0.5 + 0.45, 0.04);
    for (let i = 0; i < 4; i++) {
      const fruitCol = ["#ef4444", "#facc15", "#22c55e", "#f97316"][i];
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.16, 12), new THREE.MeshStandardMaterial({ color: "#b45309" }));
      bowl.position.set(-2.0 + i * 1.35, 1.0, d * 0.5 + 0.45);
      const mound = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: fruitCol, roughness: 0.45 }));
      mound.position.set(-2.0 + i * 1.35, 1.1, d * 0.5 + 0.45);
      g.add(bowl, mound);
    }
    // Framed sign mounted cleanly IN FRONT OF ROOF EDGE (never clipped!)
    const sign = new THREE.Mesh(bevelBox(4.0, 0.92, 0.16, 0.03), paintedSignMat(spec.signText ?? "PASAR RAYA", "#2b1d14", "#fde047", true));
    sign.position.set(0, 3.38, d * 0.5 + 0.95);
    g.add(sign);
    // Row of glowing hanging paper lanterns under awning
    for (const lx of [-2.4, -0.8, 0.8, 2.4]) {
      addHangingPaperLantern(g, lx, 2.28, d * 0.5 + 1.48, lx < 0 ? "#ef4444" : "#f59e0b");
    }
    applyWorldInk(g, 0.01, 2.0);
  } else if (spec.archetype === "modern_cafe") {
    const w = spec.width ?? 8.2;
    const h = spec.height ?? 6.4;
    const d = spec.depth ?? 5.6;
    addBox(g, w, h, d, brickMat, 0, h * 0.5, 0, 0.09);
    // Stone cornice & ground plinth
    addBox(g, w + 0.4, 0.36, d + 0.4, slateMat, 0, h + 0.12, 0, 0.05);
    addBox(g, w + 0.2, 0.38, d + 0.2, slateMat, 0, 0.19, 0, 0.04);
    // Storefront glass with glowing pendant lamps & café interior silhouettes
    addBox(g, w * 0.82, 2.45, 0.18, paintedWindowMat("cafe_storefront"), 0, 1.48, d * 0.5 + 0.06, 0.02);
    // Striped cafe awning
    addStripedAwning(g, w * 0.88, 1.4, 2.86, d * 0.5 + 0.65, "#b91c1c", "#fef3c7");
    // Centered un-clipped glowing neon sign (never cut off!)
    const sign = new THREE.Mesh(
      bevelBox(4.6, 1.0, 0.18, 0.04),
      paintedSignMat(spec.signText ?? "RICKS CAFE", "#0b142c", spec.accentColor ?? "#38bdf8", true)
    );
    sign.position.set(0, 3.62, d * 0.5 + 0.26);
    g.add(sign);
    // Upper mullioned windows with window sills & flower boxes
    const uWin = paintedWindowMat("cafe_upper");
    for (const wx of [-2.4, 0, 2.4]) {
      addBox(g, 1.38, 1.56, 0.18, uWin, wx, 5.15, d * 0.5 + 0.06, 0.03);
      addBox(g, 1.55, 0.18, 0.36, plasterMat, wx, 4.3, d * 0.5 + 0.14, 0.03);
    }
    const ac = buildAcUnit("outdoor");
    ac.position.set(w * 0.26, h + 0.3, -d * 0.15);
    g.add(ac);
    // Warm sconce lights beside door
    for (const sx of [-3.55, 3.55]) {
      const halo = makeHaloSprite("#ffd28a", 1.8, 0.48);
      halo.position.set(sx, 2.35, d * 0.5 + 0.35);
      g.add(halo);
    }
    applyWorldInk(g, 0.01, 1.8);
  } else if (spec.archetype === "scifi_lab") {
    const w = spec.width ?? 8.8;
    const h = spec.height ?? 5.8;
    const d = spec.depth ?? 6.4;
    addBox(g, w, h, d, scifiMat, 0, h * 0.5, 0, 0.16);
    const ledMat = new THREE.MeshStandardMaterial({
      color: spec.accentColor ?? "#38bdf8",
      emissive: spec.accentColor ?? "#38bdf8",
      emissiveIntensity: 1.9,
      toneMapped: false,
    });
    const ribMat = new THREE.MeshStandardMaterial({ color: "#36455e", roughness: 0.42, metalness: 0.45 });
    for (const rx of [-w * 0.43, 0, w * 0.43]) {
      addBox(g, 0.56, h + 0.38, d + 0.55, ribMat, rx, h * 0.5, 0, 0.08);
      addBox(g, 0.14, h * 0.8, 0.14, ledMat, rx, h * 0.5, d * 0.5 + 0.34, 0.02);
    }
    // Framed telemetry HUD viewport screens (zero blank MS-Paint squares!)
    const hud = paintedWindowMat("scifi_hud", spec.accentColor ?? "#38bdf8");
    for (const sx of [-2.1, 2.1]) {
      addBox(g, 2.55, 1.8, 0.2, ribMat, sx, 3.65, d * 0.5 + 0.1, 0.05);
      addBox(g, 2.28, 1.54, 0.12, hud, sx, 3.65, d * 0.5 + 0.18, 0.02);
    }
    // Lab roof glowing sign seated cleanly below top HUD bar
    const sign = new THREE.Mesh(bevelBox(4.8, 0.9, 0.18, 0.04), paintedSignMat("ORBIT LAB 09", "#0a162e", "#38bdf8", true));
    sign.position.set(0, h - 0.15, d * 0.5 + 0.36);
    g.add(sign);
    // Airlock blast door with hazard trim
    addBox(g, 2.4, 2.6, 0.3, ribMat, 0, 1.3, d * 0.5 + 0.16, 0.06);
    addBox(g, 2.6, 0.22, 0.38, goldMat, 0, 2.65, d * 0.5 + 0.2, 0.03);
    applyWorldInk(g, 0.01, 1.8);
  } else if (spec.archetype === "desert_adobe") {
    const w = spec.width ?? 7.4;
    const h = spec.height ?? 4.4;
    const d = spec.depth ?? 5.6;
    addBox(g, w, h, d, adobeMat, 0, h * 0.5, 0, 0.18);
    // Roof vigas & decorative parapet teeth
    for (const vx of [-2.4, -0.8, 0.8, 2.4]) {
      addBox(g, 0.24, 0.24, d + 0.9, warmWood, vx, h - 0.55, 0, 0.04);
    }
    for (let px = -w * 0.42; px <= w * 0.42; px += 1.2) {
      addBox(g, 0.52, 0.45, 0.42, adobeMat, px, h + 0.2, d * 0.44, 0.05);
    }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.15, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), adobeMat);
    dome.position.set(0, h - 0.1, -0.2);
    dome.castShadow = true;
    g.add(dome);
    // Arched planked door + cool indigo-blue desert awning (prevents 97% sepia orange cast!) + mashrabiya lattice windows
    addBox(g, 1.7, 2.4, 0.28, warmWood, 0, 1.2, d * 0.5 + 0.1, 0.05);
    addStripedAwning(g, 3.4, 1.5, 2.6, d * 0.5 + 0.72, "#1d4ed8", "#f0f9ff");
    const aWin = paintedWindowMat("adobe_arch");
    for (const wx of [-2.25, 2.25]) {
      addBox(g, 0.95, 1.2, 0.22, aWin, wx, 2.45, d * 0.5 + 0.08, 0.04);
    }
    const tealBan = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.1), paintedBannerMat("#0e7490", "#fde047"));
    tealBan.position.set(-2.25, 1.85, d * 0.5 + 0.28);
    const tealBanR = tealBan.clone();
    tealBanR.position.x = 2.25;
    g.add(tealBan, tealBanR);
    applyWorldInk(g, 0.01, 1.9);
  } else if (spec.archetype === "alpine_cabin") {
    const w = spec.width ?? 6.8;
    const h = spec.height ?? 3.8;
    const d = spec.depth ?? 5.4;
    // Horizontal rounded log cabin walls!
    addBox(g, w, h, d, logMat, 0, h * 0.5, 0, 0.1);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.84, 2.9, 4), slateMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, h + 1.32, 0);
    roof.castShadow = true;
    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.86, 2.95, 4), paintedSnowMat([3, 3]));
    snowCap.rotation.y = Math.PI / 4;
    snowCap.position.set(0, h + 1.48, 0);
    g.add(roof, snowCap);
    // Stone chimney stack
    addBox(g, 0.95, 2.7, 0.95, ashlar, w * 0.28, h + 1.9, -d * 0.18, 0.06);
    // Warm cozy mullioned cabin windows with red curtains & snow sills
    const cWin = paintedWindowMat("cabin_cozy");
    const snowSillMat = paintedSnowMat([2, 1]);
    for (const wx of [-1.9, 1.9]) {
      addBox(g, 1.15, 1.22, 0.18, cWin, wx, 1.95, d * 0.5 + 0.08, 0.03);
      addBox(g, 1.32, 0.16, 0.34, snowSillMat, wx, 1.28, d * 0.5 + 0.14, 0.04);
    }
    // Framed planked cabin door + porch light + stacked firewood logs
    addBox(g, 1.4, 2.35, 0.22, paintedWoodMat("#6e391b", [1, 2], true), 0, 1.18, d * 0.5 + 0.09, 0.04);
    const lamp = makeHaloSprite("#ffd27a", 1.5, 0.45);
    lamp.position.set(0.95, 2.1, d * 0.5 + 0.32);
    g.add(lamp);
    for (let i = 0; i < 4; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.85, 8).rotateX(Math.PI / 2), paintedWoodMat("#784522"));
      log.position.set(-2.6 + (i % 2) * 0.26, 0.14 + Math.floor(i / 2) * 0.2, d * 0.5 + 0.55);
      g.add(log);
    }
    applyWorldInk(g, 0.011, 2.0);
  } else {
    // ancient_timber_house (jungle / village)
    const w = spec.width ?? 6.4;
    const h = spec.height ?? 3.9;
    const d = spec.depth ?? 5.0;
    addBox(g, w + 0.3, 0.72, d + 0.3, ashlar, 0, 0.36, 0, 0.08);
    addBox(g, w, h - 0.5, d, plasterMat, 0, h * 0.5 + 0.25, 0, 0.08);
    for (const tx of [-w * 0.46, 0, w * 0.46]) {
      addBox(g, 0.26, h, d + 0.18, warmWood, tx, h * 0.5, 0, 0.03);
    }
    addBox(g, w + 0.2, 0.24, d + 0.2, warmWood, 0, 2.55, 0, 0.03);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.8, 2.4, 4), brickMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, h + 1.15, 0);
    roof.castShadow = true;
    g.add(roof);
    const cWin = paintedWindowMat("cabin_cozy");
    for (const wx of [-1.7, 1.7]) {
      addBox(g, 1.05, 1.12, 0.18, cWin, wx, 2.05, d * 0.5 + 0.08, 0.03);
    }
    addBox(g, 1.32, 2.15, 0.22, paintedWoodMat("#6e391b", [1, 2], true), 0, 1.08, d * 0.5 + 0.09, 0.04);
    applyWorldInk(g, 0.011, 2.0);
  }

  g.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
  if (spec.rotY) g.rotation.y = spec.rotY;
  if (spec.scale && spec.scale !== 1) g.scale.setScalar(spec.scale);
  return g;
}

export const ModularBuildings: React.FC<{ buildings: BuildingPlacement[]; cables?: Array<{ from: V3; to: V3; sag?: number; color?: string }> }> = ({
  buildings,
  cables = [],
}) => {
  const { scene } = useThree();

  useLayoutEffect(() => {
    const group = new THREE.Group();
    group.name = "modular_buildings_group";
    for (const b of buildings) group.add(buildModularBuilding(b));
    if (cables.length > 0) group.add(buildHangingCables(cables));
    scene.add(group);
    return () => {
      scene.remove(group);
      group.traverse((obj) => {
        if (obj.userData?.sharedAsset) return;
        const m = obj as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) {
          if (mat && !mat.userData?.sharedAsset) mat.dispose();
        }
      });
    };
  }, [scene, buildings, cables]);

  return null;
};
