// Authentic multi-part 3D Maritime Assets for Studio v7.7 — "Kesalahan 1 Derajat Tenggelamkan Kapal!"
// ZERO flat untextured planes, ZERO slow transmission shaders, ZERO floating popup text plaques!
import * as THREE from "three";
import { bevelBox } from "../../kit/world/clutter";
import { makeHaloSprite } from "../../kit/vfx3d";
import { getGameTexture } from "../../src/glb";
import {
  buildBulgingBarrel,
  buildCoiledRope,
  buildDeckCannon,
  buildShipWheel,
  paintedDeckMat,
  paintedPbrSurface,
  paintedWoodMat,
} from "../../src/kit";

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  return g ? [c, g] : null;
}

const _matCache = new Map<string, THREE.Material>();

/** Cached painted undulating ocean material with subtle crest & foam variation (never flat solid blue!). */
export function buildOceanSurfaceMat(stormy: boolean): THREE.Material {
  const key = `k1d_ocean_${stormy ? "storm" : "day"}`;
  const hit = _matCache.get(key);
  if (hit) return hit;

  const pair = makeCanvas(512, 512);
  if (!pair) {
    const fb = new THREE.MeshStandardMaterial({ color: stormy ? "#0f2442" : "#1d6fa3", roughness: 0.28, metalness: 0.18 });
    fb.userData.sharedAsset = true;
    _matCache.set(key, fb);
    return fb;
  }
  const [c, g] = pair;
  g.fillStyle = stormy ? "#102848" : "#1c6ca0";
  g.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 65; i++) {
    const x = ((i * 97) % 512);
    const y = ((i * 173) % 512);
    const w = 62 + (i % 4) * 28;
    const h = 14 + (i % 3) * 8;
    g.fillStyle = i % 3 === 0
      ? (stormy ? "rgba(148,195,235,0.22)" : "rgba(220,248,255,0.34)")
      : i % 2 === 0
        ? (stormy ? "rgba(24,58,98,0.48)" : "rgba(56,158,214,0.42)")
        : (stormy ? "rgba(6,16,32,0.52)" : "rgba(14,76,128,0.35)");
    g.beginPath();
    g.ellipse(x, y, w, h, 0.08 * ((i % 3) - 1), 0, Math.PI * 2);
    g.fill();
  }
  // Crisp white wave crest ribbons
  g.strokeStyle = stormy ? "rgba(205,228,250,0.35)" : "rgba(245,252,255,0.48)";
  g.lineWidth = 3;
  for (let y = 24; y < 512; y += 64) {
    g.beginPath();
    for (let x = 0; x <= 512; x += 32) {
      const yy = y + Math.sin(x * 0.036 + y) * 10;
      if (x === 0) g.moveTo(x, yy);
      else g.lineTo(x, yy);
    }
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.sharedAsset = true;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: stormy ? 0.24 : 0.3,
    metalness: stormy ? 0.24 : 0.16,
  });
  mat.userData.sharedAsset = true;
  _matCache.set(key, mat);
  return mat;
}

/** Painted brass compass dial texture showing crisp N / 0° green mark and 1° red wedge! */
function buildCompassDialMat(): THREE.Material {
  const key = "k1d_compass_dial";
  const hit = _matCache.get(key);
  if (hit) return hit;

  const pair = makeCanvas(512, 512);
  if (!pair) {
    const fb = new THREE.MeshStandardMaterial({ color: "#f6ebd4", roughness: 0.45 });
    fb.userData.sharedAsset = true;
    _matCache.set(key, fb);
    return fb;
  }
  const [c, g] = pair;
  const cx = 256, cy = 256;
  const bg = g.createRadialGradient(cx, cy, 30, cx, cy, 250);
  bg.addColorStop(0, "#fdf6e3");
  bg.addColorStop(0.84, "#ecd9b2");
  bg.addColorStop(1, "#c8ab76");
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 512);

  g.strokeStyle = "#3b2314";
  g.lineWidth = 10;
  g.beginPath(); g.arc(cx, cy, 240, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 3;
  g.beginPath(); g.arc(cx, cy, 212, 0, Math.PI * 2); g.stroke();

  // Red 1° danger wedge (exaggerated slightly visually for crisp readability on phone!)
  g.fillStyle = "rgba(220,38,38,0.34)";
  g.beginPath();
  g.moveTo(cx, cy);
  g.arc(cx, cy, 212, -Math.PI / 2, -Math.PI / 2 + 0.14);
  g.closePath();
  g.fill();

  for (let i = 0; i < 72; i++) {
    const ang = (i / 72) * Math.PI * 2 - Math.PI / 2;
    const major = i % 6 === 0;
    const r0 = major ? 186 : 200;
    g.strokeStyle = i === 0 ? "#15803d" : i === 1 || i === 2 ? "#b91c1c" : "#3b2314";
    g.lineWidth = major ? 6 : 2.5;
    g.beginPath();
    g.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    g.lineTo(cx + Math.cos(ang) * 212, cy + Math.sin(ang) * 212);
    g.stroke();
  }

  // Ornate cardinal points
  const labels: Array<[string, number, number, string]> = [
    ["N", cx, 88, "#15803d"],
    ["E", 422, cy + 16, "#2c3650"],
    ["S", cx, 444, "#2c3650"],
    ["W", 88, cy + 16, "#2c3650"],
  ];
  g.font = "900 44px Arial, sans-serif";
  g.textAlign = "center";
  for (const [txt, lx, ly, col] of labels) {
    g.fillStyle = col;
    g.fillText(txt, lx, ly);
  }
  g.fillStyle = "#b91c1c";
  g.font = "900 32px Arial, sans-serif";
  g.fillText("1°!", cx + 76, 134);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.userData.sharedAsset = true;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.08 });
  mat.userData.sharedAsset = true;
  _matCache.set(key, mat);
  return mat;
}

/** Painted brass marine chronometer dial (John Harrison H4 tribute!). */
function buildChronometerDialMat(): THREE.Material {
  const key = "k1d_chrono_dial";
  const hit = _matCache.get(key);
  if (hit) return hit;
  const pair = makeCanvas(512, 512);
  if (!pair) {
    const fb = new THREE.MeshStandardMaterial({ color: "#faf5e8", roughness: 0.35 });
    fb.userData.sharedAsset = true;
    _matCache.set(key, fb);
    return fb;
  }
  const [c, g] = pair;
  const cx = 256, cy = 256;
  g.fillStyle = "#fcf8ee";
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#18181b";
  g.lineWidth = 10;
  g.beginPath(); g.arc(cx, cy, 236, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const maj = i % 5 === 0;
    g.lineWidth = maj ? 6 : 2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * (maj ? 186 : 204), cy + Math.sin(a) * (maj ? 186 : 204));
    g.lineTo(cx + Math.cos(a) * 222, cy + Math.sin(a) * 222);
    g.stroke();
  }
  g.fillStyle = "#18181b";
  g.font = "900 30px Georgia, serif";
  g.textAlign = "center";
  g.fillText("XII", cx, 114);
  g.fillText("VI", cx, 424);
  g.fillText("III", 402, cy + 12);
  g.fillText("IX", 110, cy + 12);
  g.fillStyle = "#b45309";
  g.font = "bold 24px Georgia, serif";
  g.fillText("HARRISON H4", cx, 178);
  g.fillStyle = "#1e293b";
  g.font = "bold 22px Georgia, serif";
  g.fillText("1759", cx, 356);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.userData.sharedAsset = true;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.02 });
  mat.userData.sharedAsset = true;
  _matCache.set(key, mat);
  return mat;
}

/** Animated ocean floor plane with undulating vertex wave rows! */
export function buildAnimatedOcean(frame: number, stormy = false): THREE.Group {
  const g = new THREE.Group();
  g.name = "k1d_ocean";
  const geo = new THREE.PlaneGeometry(160, 160, 28, 28);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const amp = stormy ? 0.62 : 0.24;
  const t = frame * (stormy ? 0.14 : 0.065);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = Math.sin(x * 0.22 + t) * amp + Math.cos(z * 0.18 - t * 0.8) * amp * 0.7;
    pos.setY(i, y);
  }
  geo.computeVertexNormals();
  const mat = buildOceanSurfaceMat(stormy);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

/** Full multi-part 18th-century wooden Royal Navy warship with curved sails, cannons, lantern & heel animation. */
export function buildWarship1707(
  frame: number,
  opts: { scale?: number; rollRad?: number; pitchRad?: number; stormy?: boolean; lantern?: boolean } = {}
): THREE.Group {
  const g = new THREE.Group();
  g.name = "k1d_warship_1707";
  const outerOak = paintedWoodMat("#6e3d21", [3, 2]);
  const trimGold = new THREE.MeshStandardMaterial({ color: "#eab308", roughness: 0.34, metalness: 0.68 });
  const redStripe = new THREE.MeshStandardMaterial({ color: "#a52a24", roughness: 0.62 });
  const deckMat = paintedDeckMat("#cf9d60", [4, 2]);
  const sailMat = new THREE.MeshStandardMaterial({ color: "#f6eee0", roughness: 0.86, side: THREE.DoubleSide });
  const mastMat = paintedWoodMat("#8a5730", [1, 3], true);
  const ironM = new THREE.MeshStandardMaterial({ color: "#2b3342", roughness: 0.42, metalness: 0.58 });

  // Multi-tier ship hull
  const keel = new THREE.Mesh(bevelBox(3.4, 1.35, 9.8, 0.26), outerOak);
  keel.position.set(0, 0.25, 0);
  keel.castShadow = true;
  keel.receiveShadow = true;

  const hullBand = new THREE.Mesh(bevelBox(3.56, 0.34, 9.95, 0.08), redStripe);
  hullBand.position.set(0, 0.48, 0);
  const goldTrim = new THREE.Mesh(bevelBox(3.62, 0.14, 10.02, 0.04), trimGold);
  goldTrim.position.set(0, 0.92, 0);

  // Pointed bow prow & bowsprit facing -Z
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.72, 3.1, 4).rotateY(Math.PI / 4).rotateX(-Math.PI / 2), outerOak);
  bow.scale.set(1.0, 0.62, 1.0);
  bow.position.set(0, 0.45, -6.15);
  bow.castShadow = true;
  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 4.4, 10).rotateX(Math.PI * 0.38), mastMat);
  bowsprit.position.set(0, 1.55, -7.2);
  bowsprit.castShadow = true;

  // Raised quarterdeck stern castle
  const stern = new THREE.Mesh(bevelBox(3.48, 1.45, 3.1, 0.12), outerOak);
  stern.position.set(0, 1.52, 3.55);
  stern.castShadow = true;
  stern.receiveShadow = true;

  const mainDeck = new THREE.Mesh(bevelBox(3.18, 0.16, 9.5, 0.04), deckMat);
  mainDeck.position.set(0, 1.0, 0);
  mainDeck.receiveShadow = true;

  // Bulwark side rails & gunports
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(bevelBox(0.22, 0.72, 9.5, 0.04), outerOak);
    rail.position.set(sx * 1.62, 1.38, 0);
    rail.castShadow = true;
    g.add(rail);
    for (let pz = -3.4; pz <= 2.4; pz += 1.45) {
      const port = new THREE.Mesh(bevelBox(0.18, 0.32, 0.34, 0.02), ironM);
      port.position.set(sx * 1.72, 0.64, pz);
      g.add(port);
    }
  }

  // Three soaring wooden masts + billowing curved square sails!
  const mastSpecs: Array<[number, number, number]> = [
    [-3.1, 6.2, 2.3],
    [0.0, 8.2, 2.9],
    [3.0, 5.8, 2.0],
  ];
  for (const [mz, mh, sw] of mastSpecs) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, mh, 12), mastMat);
    mast.position.set(0, 1.0 + mh * 0.5, mz);
    mast.castShadow = true;
    g.add(mast);

    const yardY = 1.0 + mh * 0.58;
    const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, sw * 1.48, 8).rotateZ(Math.PI / 2), mastMat);
    yard.position.set(0, yardY, mz);
    g.add(yard);

    // Billowing sail curving forward with wind
    const sailGeo = new THREE.PlaneGeometry(sw * 1.36, mh * 0.42, 8, 8);
    const sp = sailGeo.attributes.position as THREE.BufferAttribute;
    const windP = opts.stormy ? 0.52 + Math.sin(frame * 0.25 + mz) * 0.12 : 0.34 + Math.sin(frame * 0.08 + mz) * 0.05;
    for (let i = 0; i < sp.count; i++) {
      const vx = sp.getX(i);
      const vy = sp.getY(i);
      const bx = 1 - Math.pow(vx / (sw * 0.72), 2);
      const by = 1 - Math.pow(vy / (mh * 0.24), 2);
      sp.setZ(i, -Math.max(0, bx * by) * windP);
    }
    sailGeo.computeVertexNormals();
    const sail = new THREE.Mesh(sailGeo, sailMat);
    sail.position.set(0, yardY - mh * 0.16, mz - 0.18);
    sail.castShadow = true;
    g.add(sail);

    // Fluttering red pennant at top
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.34), redStripe);
    flag.position.set(0.55, 1.0 + mh - 0.1, mz);
    flag.rotation.y = Math.sin(frame * 0.22 + mz) * 0.28;
    g.add(flag);
  }

  // Stern golden transom windows & hanging warm brass lantern
  for (const wx of [-0.95, 0, 0.95]) {
    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.58),
      new THREE.MeshStandardMaterial({ color: "#ffe08a", emissive: "#f59e0b", emissiveIntensity: opts.stormy ? 1.8 : 0.65, toneMapped: false })
    );
    win.position.set(wx, 1.62, 5.12);
    g.add(win);
  }

  if (opts.lantern || opts.stormy) {
    const lBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.14, 0.38, 8),
      new THREE.MeshStandardMaterial({ color: "#ffdf80", emissive: "#f59e0b", emissiveIntensity: 1.9, toneMapped: false })
    );
    lBody.position.set(0, 2.55, 5.15);
    const halo = makeHaloSprite("#ffaa44", 3.4, opts.stormy ? 0.68 : 0.35);
    halo.position.set(0, 2.55, 5.15);
    const pLight = new THREE.PointLight("#ffba5a", opts.stormy ? 12.0 : 5.0, 14.0, 1.4);
    pLight.position.set(0, 2.8, 5.4);
    g.add(lBody, halo, pLight);
  }

  g.add(keel, hullBand, goldTrim, bow, bowsprit, stern, mainDeck);
  if (opts.rollRad) g.rotation.z = opts.rollRad;
  if (opts.pitchRad) g.rotation.x = opts.pitchRad;
  g.scale.setScalar(opts.scale ?? 1.0);
  return g;
}

/** Playable hero close-up wooden ship upper deck set (helm wheel, cannons, coiled rope, barrels, mast & railing). */
export function buildShipDeckStage(frame: number, stormy = false): THREE.Group {
  const g = new THREE.Group();
  g.name = "k1d_deck_stage";
  const deck = new THREE.Mesh(bevelBox(8.6, 0.4, 9.6, 0.06), paintedDeckMat("#cf9a5a", [5, 5]));
  deck.position.set(0, -0.2, 0);
  deck.receiveShadow = true;
  const oakM = paintedWoodMat("#6e3d21", [3, 2]);
  const cutOak = paintedWoodMat("#bd8348", [2, 1]);

  // Low perimeter railings leaving front camera sightline completely open
  const backRail = new THREE.Mesh(bevelBox(8.6, 0.92, 0.28, 0.05), oakM);
  backRail.position.set(0, 0.46, -4.65);
  backRail.castShadow = true;
  const backCap = new THREE.Mesh(bevelBox(8.8, 0.14, 0.36, 0.03), cutOak);
  backCap.position.set(0, 0.96, -4.65);
  for (const sx of [-4.2, 4.2]) {
    const sr = new THREE.Mesh(bevelBox(0.28, 0.92, 9.6, 0.05), oakM);
    sr.position.set(sx, 0.46, 0);
    sr.castShadow = true;
    g.add(sr);
  }
  // Rear wooden mast rising into sky with billowing white sail edge overhead
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 8.2, 14), paintedWoodMat("#986336", [1, 4], true));
  mast.position.set(-2.35, 4.1, -3.55);
  mast.castShadow = true;
  const cannon = buildDeckCannon();
  cannon.position.set(2.45, 0, -2.55);
  cannon.rotation.y = Math.PI * 0.42;
  const barrel1 = buildBulgingBarrel({ radius: 0.32, height: 0.82, color: "#9c5e2c" });
  barrel1.position.set(-3.15, 0, -1.9);
  const barrel2 = buildBulgingBarrel({ radius: 0.3, height: 0.78, color: "#8c4f24" });
  barrel2.position.set(-2.55, 0, -2.45);
  const rope = buildCoiledRope(0.36, 5);
  rope.position.set(1.55, 0, -1.1);

  const helm = buildShipWheel();
  helm.position.set(0.0, 0, -2.2);

  // Hanging ship's brass lantern glowing richly in stormy shots
  const lChain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 6), new THREE.MeshStandardMaterial({ color: "#2b3242", metalness: 0.6 }));
  lChain.position.set(2.2, 3.3, -3.6);
  const lGlobe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.32, 8),
    new THREE.MeshStandardMaterial({ color: "#ffe08a", emissive: "#f59e0b", emissiveIntensity: stormy ? 2.1 : 0.7, toneMapped: false })
  );
  lGlobe.position.set(2.2, 2.75, -3.6);
  const lLight = new THREE.PointLight("#ffb854", stormy ? 14.0 : 4.5, 11.0, 1.4);
  lLight.position.set(2.2, 2.7, -3.2);
  const lHalo = makeHaloSprite("#ffb454", 2.8, stormy ? 0.58 : 0.25);
  lHalo.position.set(2.2, 2.75, -3.6);

  // Gentle deck sway when stormy
  if (stormy) {
    g.rotation.z = Math.sin(frame * 0.16) * 0.065;
  }
  g.add(deck, backRail, backCap, mast, cannon, barrel1, barrel2, rope, helm, lChain, lGlobe, lLight, lHalo);
  return g;
}

/** Giant readable brass ship binnacle compass showing needle drifting off 0° -> 1° red wedge! */
export function buildBrassCompassPedestal(degOff: number, scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  g.name = "k1d_compass_pedestal";
  const brassM = new THREE.MeshStandardMaterial({ color: "#e5b23e", roughness: 0.28, metalness: 0.78 });
  const oakM = paintedWoodMat("#6e3d21", [2, 2]);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.96, 18), oakM);
  base.position.y = 0.48;
  base.castShadow = true;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.44, 0.14, 24), brassM);
  collar.position.y = 0.98;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.058, 12, 32).rotateX(Math.PI / 2), brassM);
  rim.position.y = 1.08;
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.5, 36).rotateX(-Math.PI / 2), buildCompassDialMat());
  dial.position.y = 1.06;

  // Spinning compass needle + glowing tip indicating degree drift!
  const needle = new THREE.Group();
  needle.position.set(0, 1.09, 0);
  // Amplify visual rotation cleanly so viewers immediately feel "off north!" (1° magnified to readable wedge)
  needle.rotation.y = -((degOff * 0.14));
  const redHalf = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.42, 4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.35 }));
  redHalf.position.z = -0.21;
  const steelHalf = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.38, 4).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.4, metalness: 0.7 }));
  steelHalf.position.z = 0.19;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), brassM);
  needle.add(redHalf, steelHalf, cap);

  g.add(base, collar, rim, dial, needle);
  g.scale.setScalar(scale);
  return g;
}

/** Jagged Isles of Scilly coastal rock reef stacks with churning foam rings & sweeping lighthouse! */
export function buildScillyReefRocks(frame: number): THREE.Group {
  const g = new THREE.Group();
  g.name = "k1d_scilly_reef";
  const rockM = paintedPbrSurface("gravel_bed", [3, 3]);
  const foamM = new THREE.MeshStandardMaterial({ color: "#e8f6ff", roughness: 0.65, transparent: true, opacity: 0.82 });
  const specs: Array<[number, number, number, number, number]> = [
    [0, 0, 2.2, 4.6, 0.15],
    [-3.1, -1.2, 1.7, 3.2, -0.32],
    [2.9, -0.8, 1.9, 3.8, 0.25],
    [-1.8, 2.4, 1.4, 2.2, 0.4],
    [1.6, 2.1, 1.5, 2.5, -0.2],
  ];
  for (const [rx, rz, rad, h, rot] of specs) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 0), rockM);
    rock.scale.set(1.0, h / rad, 0.85);
    rock.position.set(rx, h * 0.28, rz);
    rock.rotation.set(rot, rot * 2.1, -rot * 0.5);
    rock.castShadow = true;
    rock.receiveShadow = true;
    const foam = new THREE.Mesh(new THREE.TorusGeometry(rad * 1.1 + Math.sin(frame * 0.12 + rx) * 0.18, 0.22, 6, 18).rotateX(Math.PI / 2), foamM);
    foam.position.set(rx, 0.14, rz);
    g.add(rock, foam);
  }
  // Distant red-white coastal warning beacon on tallest stack
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 3.4, 12), new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.6 }));
  tower.position.set(2.9, 4.2, -0.8);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.45, 0.9, 12), new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.65 }));
  stripe.position.set(2.9, 4.3, -0.8);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), new THREE.MeshBasicMaterial({ color: "#fef08a", toneMapped: false }));
  bulb.position.set(2.9, 6.0, -0.8);
  const beaconBeam = new THREE.Mesh(
    new THREE.ConeGeometry(2.1, 14.0, 14, 1, true).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: "#fef08a", transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
  );
  beaconBeam.position.set(2.9, 6.0, -0.8);
  beaconBeam.rotation.y = frame * 0.09;
  beaconBeam.translateZ(7.0);
  g.add(tower, stripe, bulb, beaconBeam);
  return g;
}

/** Ornate mahogany & brass John Harrison H4 Marine Chronometer with spinning exposed gears & sweeping second hand! */
export function buildHarrisonChronometer(frame: number, scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  g.name = "k1d_chronometer";
  const boxM = paintedWoodMat("#5e3018", [2, 2]);
  const velvetM = new THREE.MeshStandardMaterial({ color: "#7f1d1d", roughness: 0.9 });
  const brassM = new THREE.MeshStandardMaterial({ color: "#f5c242", roughness: 0.24, metalness: 0.85 });

  // Open gimbal mahogany deck box
  const chest = new THREE.Mesh(bevelBox(1.85, 0.68, 1.85, 0.06), boxM);
  chest.position.y = 0.34;
  chest.castShadow = true;
  chest.receiveShadow = true;
  const felt = new THREE.Mesh(bevelBox(1.56, 0.08, 1.56, 0.02), velvetM);
  felt.position.y = 0.7;

  // Brass gimbal ring & tilted chronometer case facing viewer
  const watch = new THREE.Group();
  watch.position.set(0, 1.18, 0.05);
  watch.rotation.x = -0.28;
  const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.24, 32).rotateX(Math.PI / 2), brassM);
  casing.castShadow = true;
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.06, 12, 32), brassM);
  bezel.position.z = 0.12;
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), buildChronometerDialMat());
  dial.position.z = 0.13;

  // Animated sweeping hands
  const minHand = new THREE.Mesh(bevelBox(0.036, 0.44, 0.02, 0.005), new THREE.MeshStandardMaterial({ color: "#111827" }));
  minHand.position.set(0, 0.16, 0.155);
  minHand.rotation.z = -0.45 - frame * 0.005;
  const secHand = new THREE.Mesh(bevelBox(0.02, 0.52, 0.02, 0.004), new THREE.MeshStandardMaterial({ color: "#dc2626" }));
  secHand.geometry.translate(0, 0.2, 0);
  secHand.position.set(0, 0, 0.165);
  secHand.rotation.z = -(frame * 0.18);

  // Two spinning golden clockwork gears flanking the case
  for (const [gx, dir] of [[-0.92, 1], [0.92, -1]] as Array<[number, number]>) {
    const gear = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 12), brassM);
    gear.position.set(gx, 0.96, -0.2);
    gear.rotation.z = frame * 0.08 * dir;
    g.add(gear);
  }

  watch.add(casing, bezel, dial, minHand, secHand);
  const glow = makeHaloSprite("#ffe58f", 2.2, 0.12);
  glow.position.set(0, 1.2, -0.15);
  g.add(chest, felt, watch, glow);
  g.scale.setScalar(scale);
  return g;
}

/** Distant misty open-ocean sea-horizon ring (zero houses, zero railway poles in the sea!). */
export function buildSeaHorizonBackdrop(night = false): THREE.Group {
  const g = new THREE.Group();
  g.name = "k1d_sea_horizon_360";
  const mistCol = night ? "#142442" : "#6ca0c4";
  const mistMat = new THREE.MeshStandardMaterial({ color: mistCol, roughness: 0.96 });
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2;
    const dist = 72 + (i % 3) * 14;
    const h = 4.5 + (i % 4) * 2.2;
    const isle = new THREE.Mesh(new THREE.SphereGeometry(12 + (i % 3) * 5, 12, 8), mistMat);
    isle.scale.set(2.2, h / 12, 0.95);
    isle.position.set(Math.cos(ang) * dist, h * 0.1 - 0.8, Math.sin(ang) * dist);
    g.add(isle);
  }
  return g;
}

/** Wooden cabin easel displaying the embedded Isles of Scilly 1707 vintage nautical chart (ZERO 404!). */
export function buildScillyPosterEasel(pos: [number, number, number], rotY = 0, scale = 1.0): THREE.Group {
  const tex = getGameTexture("scilly_1707_chart");
  const g = new THREE.Group();
  g.name = "k1d_scilly_easel";
  g.position.set(...pos);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);

  const oak = paintedWoodMat("#6e3f22", [2, 2]);
  const board = new THREE.Mesh(bevelBox(2.08, 1.56, 0.09, 0.03), oak);
  board.position.set(0, 1.56, -0.05);
  board.castShadow = true;
  const pMat = new THREE.MeshBasicMaterial({
    color: tex ? "#ffffff" : "#e8d5ab",
    map: tex ?? undefined,
  });
  const chart = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 1.44), pMat);
  chart.position.set(0, 1.56, 0.015);
  const legGeo = new THREE.CylinderGeometry(0.045, 0.052, 1.65, 8);
  for (const lx of [-0.78, 0.78]) {
    const leg = new THREE.Mesh(legGeo, oak);
    leg.position.set(lx, 0.82, -0.06);
    leg.castShadow = true;
    g.add(leg);
  }
  g.add(board, chart);
  return g;
}
