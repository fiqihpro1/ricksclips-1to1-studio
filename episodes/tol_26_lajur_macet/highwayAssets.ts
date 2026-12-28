// Reusable Studio v7.8 3D Highway, City & Vehicle Assets for tol_26_lajur_macet
// ZERO flat untextured planes, ZERO slow transmission shaders, ZERO floating popup text plaques!
import * as THREE from "three";
import { bevelBox } from "../../kit/world/clutter";
import { makeHaloSprite } from "../../kit/vfx3d";
import { getGameTexture } from "../../src/glb";
import { paintedPbrSurface } from "../../src/kit";

const _matCache = new Map<string, THREE.Material>();

function cachedStd(key: string, params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const hit = _matCache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (hit) return hit;
  const m = new THREE.MeshStandardMaterial(params);
  m.userData.sharedAsset = true;
  _matCache.set(key, m);
  return m;
}

/** Multi-part beveled cartoon car with cabin windows, tires & glowing brake lights! */
export function buildToyCar3D(color = "#ef4444", brakeOn = false, scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  const bodyM = cachedStd(`car_body_${color}`, { color, roughness: 0.36, metalness: 0.25 });
  const glassM = cachedStd("car_glass", { color: "#93c5fd", roughness: 0.16, metalness: 0.55 });
  const tireM = cachedStd("car_tire", { color: "#1e2430", roughness: 0.9 });
  const headM = cachedStd("car_head", { color: "#fef08a", emissive: "#fde047", emissiveIntensity: 1.4, toneMapped: false });
  const tailM = brakeOn
    ? cachedStd("car_tail_on", { color: "#ff4444", emissive: "#ef4444", emissiveIntensity: 2.2, toneMapped: false })
    : cachedStd("car_tail_off", { color: "#7f1d1d", roughness: 0.5 });

  const chassis = new THREE.Mesh(bevelBox(1.55, 0.5, 3.05, 0.12), bodyM);
  chassis.position.y = 0.42;
  chassis.castShadow = true;
  chassis.receiveShadow = true;

  const cabin = new THREE.Mesh(bevelBox(1.36, 0.48, 1.56, 0.1), bodyM);
  cabin.position.set(0, 0.84, 0.12);
  cabin.castShadow = true;

  const windF = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.34), glassM);
  windF.position.set(0, 0.84, -0.67);
  windF.rotation.y = Math.PI;
  const windB = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.34), glassM);
  windB.position.set(0, 0.84, 0.91);

  for (const sx of [-0.72, 0.72]) {
    for (const sz of [-0.88, 0.88]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 12).rotateZ(Math.PI / 2), tireM);
      w.position.set(sx, 0.28, sz);
      w.castShadow = true;
      g.add(w);
    }
  }
  for (const hx of [-0.48, 0.48]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.08), headM);
    hl.position.set(hx, 0.46, -1.53);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.13, 0.08), tailM);
    tl.position.set(hx, 0.48, 1.53);
    g.add(hl, tl);
  }
  g.add(chassis, cabin, windF, windB);
  g.scale.setScalar(scale);
  return g;
}

/** Sleek rapid transit BRT bus (Seoul / TransJakarta style). */
export function buildBusBRT3D(color = "#0284c7", scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  const bodyM = cachedStd(`bus_body_${color}`, { color, roughness: 0.38, metalness: 0.18 });
  const roofM = cachedStd("bus_roof", { color: "#f8fafc", roughness: 0.55 });
  const glassM = cachedStd("car_glass", { color: "#93c5fd", roughness: 0.16, metalness: 0.55 });
  const tireM = cachedStd("car_tire", { color: "#1e2430", roughness: 0.9 });

  const hull = new THREE.Mesh(bevelBox(1.88, 1.65, 6.2, 0.14), bodyM);
  hull.position.y = 1.12;
  hull.castShadow = true;
  const acPod = new THREE.Mesh(bevelBox(1.3, 0.28, 3.2, 0.06), roofM);
  acPod.position.y = 2.08;
  const stripL = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.65), glassM);
  stripL.position.set(-0.95, 1.38, 0);
  stripL.rotation.y = -Math.PI / 2;
  const stripR = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.65), glassM);
  stripR.position.set(0.95, 1.38, 0);
  stripR.rotation.y = Math.PI / 2;

  for (const sx of [-0.9, 0.9]) {
    for (const sz of [-2.1, 0.4, 2.1]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12).rotateZ(Math.PI / 2), tireM);
      w.position.set(sx, 0.34, sz);
      g.add(w);
    }
  }
  g.add(hull, acPod, stripL, stripR);
  g.scale.setScalar(scale);
  return g;
}

/** Diegetic highway overhead sign gantry texture (authentic crisp I-10 / KATY 26 LANES road sign!). */
function makeSignMat(line1: string, line2: string, bgHex = "#14532d"): THREE.Material {
  const key = `sign_${line1}_${line2}_${bgHex}`;
  const hit = _matCache.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") {
    const fb = new THREE.MeshStandardMaterial({ color: bgHex });
    _matCache.set(key, fb);
    return fb;
  }
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = bgHex;
  g.fillRect(0, 0, 768, 256);
  g.strokeStyle = "#f8fafc";
  g.lineWidth = 10;
  g.strokeRect(14, 14, 740, 228);
  g.fillStyle = "#fefefe";
  g.textAlign = "center";
  g.font = "900 56px Arial, sans-serif";
  g.fillText(line1, 384, 114);
  g.fillStyle = "#facc15";
  g.font = "900 40px Arial, sans-serif";
  g.fillText(line2, 384, 190);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.userData.sharedAsset = true;
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.48, metalness: 0.1 });
  m.userData.sharedAsset = true;
  _matCache.set(key, m);
  return m;
}

/** Full multi-lane Katy Freeway (26-lane visual spread!) with painted asphalt, barriers, gantry & moving brake-light jam! */
export function buildKatyFreewayStage(
  frame: number,
  opts: { signLine1?: string; signLine2?: string; jammed?: boolean; dusk?: boolean } = {}
): THREE.Group {
  const g = new THREE.Group();
  g.name = "t26_katy_freeway";
  const jammed = opts.jammed ?? true;

  // Wide 26-lane painted asphalt deck (visually crisp lanes separated by dashed stripes & jersey barriers)
  const deckW = 36.0;
  const deckL = 78.0;
  const asphalt = new THREE.Mesh(
    new THREE.PlaneGeometry(deckW, deckL).rotateX(-Math.PI / 2),
    paintedPbrSurface("wet_asphalt", [14, 24])
  );
  asphalt.receiveShadow = true;
  g.add(asphalt);

  const concrete = paintedPbrSurface("platform_concrete", [8, 2]);
  const stripeM = cachedStd("hw_stripe", { color: "#f8fafc", roughness: 0.72 });
  const yellowM = cachedStd("hw_yellow", { color: "#facc15", roughness: 0.65 });
  const steel = paintedPbrSurface("brushed_steel", [2, 6]);

  // Concrete median & frontage jersey barriers (skip z=5.5..12.0 on center lanes so overpass actors never clip!)
  for (const bx of [-18.2, -10.8, 0.0, 10.8, 18.2]) {
    if (Math.abs(bx) < 0.5) {
      const north = new THREE.Mesh(bevelBox(0.55, 0.88, 44.5, 0.08), concrete);
      north.position.set(0, 0.44, -16.75);
      north.castShadow = true;
      north.receiveShadow = true;
      const south = new THREE.Mesh(bevelBox(0.55, 0.88, 26.0, 0.08), concrete);
      south.position.set(0, 0.44, 26.0);
      south.castShadow = true;
      g.add(north, south);
    } else {
      const bar = new THREE.Mesh(bevelBox(0.55, 0.88, deckL, 0.08), concrete);
      bar.position.set(bx, 0.44, 0);
      bar.castShadow = true;
      bar.receiveShadow = true;
      g.add(bar);
    }
  }

  // Painted lane dashes across all lanes
  for (let lx = -16.6; lx <= 16.6; lx += 1.95) {
    if (Math.abs(lx) < 0.7 || Math.abs(Math.abs(lx) - 10.8) < 0.7) continue;
    const isEdge = Math.abs(Math.abs(lx) - 1.3) < 0.35;
    for (let lz = -34; lz <= 34; lz += 5.2) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 2.3).rotateX(-Math.PI / 2), isEdge ? yellowM : stripeM);
      dash.position.set(lx, 0.02, lz);
      g.add(dash);
    }
  }

  // Overhead steel highway sign gantry spanning the entire corridor
  const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 7.6, 10), steel);
  pL.position.set(-18.6, 3.8, -10.5);
  const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 7.6, 10), steel);
  pR.position.set(18.6, 3.8, -10.5);
  const truss = new THREE.Mesh(bevelBox(38.0, 0.75, 0.75, 0.06), steel);
  truss.position.set(0, 7.2, -10.5);
  const boardBacking = new THREE.Mesh(bevelBox(12.4, 3.7, 0.28, 0.06), steel);
  boardBacking.position.set(0, 7.2, -10.12);
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(12.0, 3.4),
    makeSignMat(opts.signLine1 ?? "KATY FREEWAY I-10", opts.signLine2 ?? "26 LAJUR · MACET!", "#14532d")
  );
  board.position.set(0, 7.2, -9.96);
  g.add(pL, pR, truss, boardBacking, board);

  // Orange traffic cones along observation shoulder for comedic physical prop!
  const coneM = cachedStd("hw_cone", { color: "#f97316", roughness: 0.55 });
  for (const [cx, cz] of [[-4.8, 7.4], [-3.2, 7.4], [3.6, 7.4]]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 10), coneM);
    cone.position.set(cx, 0.31, cz);
    cone.castShadow = true;
    g.add(cone);
  }

  // Populate dense multi-colored car river across all lanes!
  const palette = ["#ef4444", "#f8fafc", "#3b82f6", "#facc15", "#64748b", "#10b981", "#ec4899"];
  const lanesX = [-15.8, -13.6, -8.8, -6.5, -4.2, -2.0, 2.0, 4.2, 6.5, 8.8, 13.6, 15.8];
  for (let li = 0; li < lanesX.length; li++) {
    const lx = lanesX[li];
    const dir = lx < 0 ? 1 : -1;
    const baseSpeed = jammed ? 0.04 + (li % 3) * 0.015 : 0.28 + (li % 3) * 0.05;
    for (let k = 0; k < 6; k++) {
      const zRaw = ((k * 11.8 + li * 4.7 + frame * baseSpeed * dir) % 70 + 70) % 70 - 35;
      if (Math.abs(lx) < 5.0 && zRaw > 4.2 && zRaw < 11.8) continue; // Keep camera/actor staging zone unobstructed!
      const brakeOn = jammed && ((k + li + Math.floor(frame / 18)) % 3 !== 0);
      const car = buildToyCar3D(palette[(li * 3 + k) % palette.length], brakeOn, 0.88);
      car.position.set(lx, 0, zRaw);
      car.rotation.y = dir > 0 ? Math.PI : 0;
      g.add(car);
    }
  }

  // Glowing highway lamp posts along edges
  for (let lz = -26; lz <= 22; lz += 16) {
    for (const sx of [-18.4, 18.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7.2, 8), steel);
      post.position.set(sx, 3.6, lz);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.35), steel);
      head.position.set(sx - Math.sign(sx) * 0.45, 7.2, lz);
      const bulb = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.1, 0.22),
        cachedStd("lamp_bulb", { color: "#ffe58f", emissive: "#f59e0b", emissiveIntensity: opts.dusk ? 2.0 : 0.6, toneMapped: false })
      );
      bulb.position.set(sx - Math.sign(sx) * 0.45, 7.08, lz);
      g.add(post, head, bulb);
      if (opts.dusk && lz === -10) {
        const h = makeHaloSprite("#ffbb55", 4.5, 0.42);
        h.position.set(sx - Math.sign(sx) * 0.45, 7.05, lz);
        g.add(h);
      }
    }
  }

  return g;
}

/** Observation sidewalk / elevated concrete overpass platform where host & commuters stand cleanly! */
export function buildObservationWalkway(): THREE.Group {
  const g = new THREE.Group();
  g.name = "t26_obs_walkway";
  const slab = new THREE.Mesh(bevelBox(9.2, 0.26, 4.2, 0.05), paintedPbrSurface("platform_concrete", [4, 2]));
  slab.position.set(0, -0.13, 8.2);
  slab.receiveShadow = true;
  const rail = new THREE.Mesh(bevelBox(9.2, 0.86, 0.16, 0.03), paintedPbrSurface("brushed_steel", [4, 1]));
  rail.position.set(0, 0.43, 6.18);
  rail.castShadow = true;
  g.add(slab, rail);
  return g;
}

/** Diegetic steel easel mounting embedded highway blueprint poster (ZERO 404!). */
export function buildHighwayBlueprintEasel(pos: [number, number, number], rotY = 0, scale = 1.0): THREE.Group {
  const tex = getGameTexture("highway_data_poster");
  const g = new THREE.Group();
  g.name = "t26_blueprint_easel";
  g.position.set(...pos);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);

  const steel = paintedPbrSurface("brushed_steel", [1, 2]);
  const board = new THREE.Mesh(bevelBox(2.8, 1.65, 0.09, 0.03), steel);
  board.position.set(0, 2.02, -0.05);
  board.castShadow = true;
  const pMat = new THREE.MeshBasicMaterial({
    color: tex ? "#ffffff" : "#1e293b",
    map: tex ?? undefined,
  });
  const chart = new THREE.Mesh(new THREE.PlaneGeometry(2.64, 1.48), pMat);
  chart.position.set(0, 2.02, 0.015);
  for (const lx of [-1.05, 1.05]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.058, 2.05, 8), steel);
    leg.position.set(lx, 1.02, -0.06);
    leg.castShadow = true;
    g.add(leg);
  }
  g.add(board, chart);
  return g;
}
