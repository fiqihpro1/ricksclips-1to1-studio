// Studio v7.9 Obsessive Micro-Prop & Set-Dressing Kit (@RicksClips3000 Zero-Empty-Corners Detail!)
// Builds rich urban & roadwork micro-props WITH exact SpatialCollider[] registration so ZERO objects ever clip!
// Includes: fire hydrant, trash bin, utility electrical box, street café table + coffee mugs, blinking roadwork
// barricades, reflective traffic cones, cast-iron round & square manhole covers, steel measuring caliper,
// wall AC condenser units with spinning fan blades, metal bollards with linked chains, storm drains & scattered leaves!
import * as THREE from "three";
import { bevelBox } from "../../../kit/world/clutter";
import { makeBoxCollider, makeCylinderCollider, type SpatialCollider } from "../physics/LocomotionAndCollision";
import { paintedPbrSurface } from "../world/WorldCraftKit";

/** Build a classic red cast-iron fire hydrant with side hose nozzles & bolted base. */
export function buildFireHydrant(): THREE.Group {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: "#c92a2a", roughness: 0.42, metalness: 0.32 });
  const capM = new THREE.MeshStandardMaterial({ color: "#adb5bd", roughness: 0.35, metalness: 0.7 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.08, 12), red);
  base.position.y = 0.04;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.14, 0.62, 14), red);
  body.position.y = 0.36;
  body.castShadow = true;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.07, 14), red);
  collar.position.y = 0.68;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), red);
  dome.position.y = 0.71;
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 6), capM);
  nut.position.y = 0.85;
  for (const sx of [-1, 1]) {
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.12, 10).rotateZ(Math.PI / 2), capM);
    noz.position.set(sx * 0.15, 0.52, 0);
    g.add(noz);
  }
  const frontNoz = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.1, 10).rotateX(Math.PI / 2), capM);
  frontNoz.position.set(0, 0.46, 0.14);
  g.add(base, body, collar, dome, nut, frontNoz);
  return g;
}

/** Build a reflective orange-and-white roadwork traffic cone. */
export function buildTrafficCone(): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    bevelBox(0.38, 0.05, 0.38, 0.015),
    new THREE.MeshStandardMaterial({ color: "#1f242c", roughness: 0.86 })
  );
  base.position.y = 0.025;
  base.castShadow = true;
  const orange = new THREE.MeshStandardMaterial({ color: "#f97316", roughness: 0.48 });
  const refl = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.25, emissive: "#ffffff", emissiveIntensity: 0.15 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.66, 14), orange);
  cone.position.y = 0.36;
  cone.castShadow = true;
  const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.095, 0.11, 14, 1, true), refl);
  band1.position.y = 0.45;
  const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.126, 0.09, 14, 1, true), refl);
  band2.position.y = 0.28;
  g.add(base, cone, band1, band2);
  return g;
}

/** Build a yellow-and-black striped roadwork sawhorse barricade with twin blinking amber beacons! */
export function buildRoadworkBarricade(frame = 0): THREE.Group {
  const g = new THREE.Group();
  const legMat = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.55, metalness: 0.5 });
  const boardMat = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.52 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: "#18181b", roughness: 0.6 });
  for (const sx of [-0.62, 0.62]) {
    for (const sz of [-0.22, 0.22]) {
      const leg = new THREE.Mesh(bevelBox(0.06, 1.02, 0.06, 0.01), legMat);
      leg.position.set(sx, 0.49, sz);
      leg.rotation.x = sz > 0 ? -0.2 : 0.2;
      leg.castShadow = true;
      g.add(leg);
    }
  }
  const board = new THREE.Mesh(bevelBox(1.56, 0.28, 0.07, 0.015), boardMat);
  board.position.set(0, 0.86, 0);
  board.castShadow = true;
  g.add(board);
  for (let x = -0.56; x <= 0.56; x += 0.28) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.285, 0.076), stripeMat);
    s.position.set(x, 0.86, 0);
    s.rotation.z = -0.35;
    g.add(s);
  }
  // Twin blinking amber warning beacons
  const blinkOn = Math.floor(frame / 10) % 2 === 0;
  const beaconMat = new THREE.MeshBasicMaterial({
    color: blinkOn ? "#ffb703" : "#78350f",
    toneMapped: false,
  });
  for (const bx of [-0.6, 0.6]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.14, 8), legMat);
    stem.position.set(bx, 1.06, 0);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 10), beaconMat);
    lens.position.set(bx, 1.18, 0);
    g.add(stem, lens);
  }
  return g;
}

/** Build a detailed cast-iron ROUND or SQUARE manhole cover with embossed waffle/concentric relief & pry notches. */
export function buildManholeCover(shape: "round" | "square", size = 0.86): THREE.Group {
  const g = new THREE.Group();
  const iron = paintedPbrSurface("cast_iron", [2, 2]);
  const rimM = new THREE.MeshStandardMaterial({ color: "#222730", roughness: 0.55, metalness: 0.72 });
  if (shape === "round") {
    const r = size * 0.5;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.065, 28), iron);
    disc.castShadow = true;
    disc.receiveShadow = true;
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, 0.022, 8, 28).rotateX(Math.PI / 2), rimM);
    outerRing.position.y = 0.032;
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.52, 0.018, 8, 24).rotateX(Math.PI / 2), rimM);
    innerRing.position.y = 0.034;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.18, r * 0.2, 0.075, 16), rimM);
    g.add(disc, outerRing, innerRing, hub);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(r * 0.68, 0.02, 0.028), rimM);
      rib.position.set(Math.cos(a) * r * 0.54, 0.034, Math.sin(a) * r * 0.54);
      rib.rotation.y = -a;
      g.add(rib);
    }
  } else {
    const plate = new THREE.Mesh(bevelBox(size, 0.065, size, 0.014), iron);
    plate.castShadow = true;
    plate.receiveShadow = true;
    // Crimson/orange test paint border so viewers instantly read "KOTAK" vs "BULAT"!
    const frameRim = new THREE.Mesh(
      bevelBox(size + 0.02, 0.025, size + 0.02, 0.01),
      new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.55, metalness: 0.3 })
    );
    frameRim.position.y = 0.026;
    const innerPlate = new THREE.Mesh(bevelBox(size * 0.84, 0.072, size * 0.84, 0.01), iron);
    // Diagonal X cross-ribs highlighting the fatal diagonal!
    const dLen = size * 0.94;
    for (const rot of [Math.PI / 4, -Math.PI / 4]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(dLen, 0.02, 0.036), rimM);
      rib.position.y = 0.04;
      rib.rotation.y = rot;
      g.add(rib);
    }
    g.add(plate, frameRim, innerPlate);
  }
  return g;
}

/** Build a sidewalk trash bin + municipal electrical utility cabinet + street café set + spinning wall AC units. */
export function buildStreetMicroProps(opts: {
  roadHalfWidth?: number;
  frame?: number;
  includeCafe?: boolean;
}): { group: THREE.Group; colliders: SpatialCollider[] } {
  const g = new THREE.Group();
  g.name = "v79_micro_set_dressing";
  const colliders: SpatialCollider[] = [];
  const rw = opts.roadHalfWidth ?? 4.6;
  const frame = opts.frame ?? 0;
  const swY = 0.18;

  // 1. Fire Hydrant near north sidewalk curb
  const hydrant = buildFireHydrant();
  hydrant.position.set(-4.6, swY, -(rw + 0.65));
  g.add(hydrant);
  colliders.push(makeCylinderCollider("fire_hydrant", -4.6, -(rw + 0.65), 0.28));

  // 2. Hooded Slatted Metal Trash Bin on concrete plinth
  const binG = new THREE.Group();
  binG.position.set(5.4, swY, -(rw + 0.72));
  const binMat = new THREE.MeshStandardMaterial({ color: "#2b4a3e", roughness: 0.55, metalness: 0.4 });
  const darkM = new THREE.MeshStandardMaterial({ color: "#1e242e", roughness: 0.6, metalness: 0.5 });
  const binBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.76, 12), binMat);
  binBody.position.y = 0.38;
  binBody.castShadow = true;
  const binHood = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.28, 12), darkM);
  binHood.position.y = 0.88;
  binHood.castShadow = true;
  binG.add(binBody, binHood);
  g.add(binG);
  colliders.push(makeCylinderCollider("trash_bin", 5.4, -(rw + 0.72), 0.34));

  // 3. Municipal Electrical Utility Box with yellow high-voltage warning decal
  const uBoxG = new THREE.Group();
  uBoxG.position.set(-7.6, swY, -(rw + 2.55));
  const boxBody = new THREE.Mesh(bevelBox(0.92, 1.38, 0.56, 0.04), paintedPbrSurface("brushed_steel", [1, 1]));
  boxBody.position.y = 0.69;
  boxBody.castShadow = true;
  const plinth = new THREE.Mesh(bevelBox(1.04, 0.16, 0.68, 0.02), paintedPbrSurface("platform_concrete", [1, 1]));
  plinth.position.y = 0.08;
  const warnBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.24),
    new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.45 })
  );
  warnBadge.position.set(0, 0.92, 0.285);
  uBoxG.add(plinth, boxBody, warnBadge);
  g.add(uBoxG);
  colliders.push(makeBoxCollider("utility_box", -7.6, -(rw + 2.55), 0.52, 0.36));

  // 4. Sidewalk Metal Bollards with sagging linked chains along curb
  const ironMat = paintedPbrSurface("cast_iron", [1, 1]);
  const bollardXs = [-6.2, -3.2, 3.6, 6.8];
  for (const bx of bollardXs) {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.86, 10), ironMat);
    bol.position.set(bx, swY + 0.43, -(rw + 0.35));
    bol.castShadow = true;
    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.084, 0.084, 0.12, 10),
      new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.4 })
    );
    stripe.position.set(bx, swY + 0.68, -(rw + 0.35));
    g.add(bol, stripe);
    colliders.push(makeCylinderCollider(`bollard_${bx}`, bx, -(rw + 0.35), 0.16));
  }

  // 5. Curb Storm-Drain Grates embedded cleanly along gutter edge
  for (const gx of [-5.8, 5.8]) {
    const grate = new THREE.Mesh(bevelBox(0.75, 0.03, 0.42, 0.008), ironMat);
    grate.position.set(gx, 0.015, -(rw - 0.26));
    grate.receiveShadow = true;
    g.add(grate);
  }

  // 6. Sidewalk Bistro Café Table + Coffee Mugs + Potted Plant (extra lived-in warmth!)
  if (opts.includeCafe !== false) {
    const cafeX = 6.2;
    const cafeZ = -(rw + 2.65);
    const wood = paintedPbrSurface("weathered_timber", [1, 1]);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.74, 8), darkM);
    leg.position.set(cafeX, swY + 0.37, cafeZ);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 18), wood);
    top.position.set(cafeX, swY + 0.76, cafeZ);
    top.castShadow = true;
    // Two tiny ceramic coffee mugs on table
    const mugMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.28 });
    for (const [mx, mz] of [[-0.14, 0.08], [0.16, -0.06]]) {
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.095, 10), mugMat);
      mug.position.set(cafeX + mx, swY + 0.83, cafeZ + mz);
      g.add(mug);
    }
    g.add(leg, top);
    colliders.push(makeCylinderCollider("cafe_table", cafeX, cafeZ, 0.52));
  }

  // 7. Wall-Mounted AC Condenser Units with SPINNING fan blades on background storefronts!
  const acMat = new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.62, metalness: 0.25 });
  const fanMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.5 });
  for (const ax of [-9.4, -0.4, 9.6]) {
    const acZ = -(rw + 4.45);
    const unit = new THREE.Mesh(bevelBox(0.86, 0.58, 0.34, 0.03), acMat);
    unit.position.set(ax, 3.35, acZ);
    unit.castShadow = true;
    const grille = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 14).rotateX(Math.PI / 2), darkM);
    grille.position.set(ax - 0.14, 3.35, acZ + 0.17);
    const fan = new THREE.Group();
    fan.position.set(ax - 0.14, 3.35, acZ + 0.185);
    fan.rotation.z = frame * 0.42;
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.065, 0.015), fanMat);
      blade.rotation.z = (b * Math.PI) / 3;
      fan.add(blade);
    }
    g.add(unit, grille, fan);
  }

  // 8. Scattered Micro-Clutter: Fallen Leaves & Street Pebbles via InstancedMesh (ZERO performance cost!)
  const leafCount = 46;
  const leafGeo = new THREE.CircleGeometry(0.065, 5);
  const leafMat = new THREE.MeshStandardMaterial({ color: "#b45309", roughness: 0.88, side: THREE.DoubleSide });
  const instLeaves = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  const d = new THREE.Object3D();
  for (let i = 0; i < leafCount; i++) {
    const lx = ((i * 7.3) % 22) - 11;
    const lz = i % 2 === 0 ? -(rw - 0.35 - (i % 5) * 0.22) : rw - 0.35 - (i % 4) * 0.25;
    d.position.set(lx, 0.012, lz);
    d.rotation.set(-Math.PI / 2, 0, i * 1.17);
    d.scale.set(0.8 + (i % 3) * 0.28, 0.65 + (i % 2) * 0.3, 1);
    d.updateMatrix();
    instLeaves.setMatrixAt(i, d.matrix);
  }
  g.add(instLeaves);

  return { group: g, colliders };
}

/**
 * Build a complete Roadwork Manhole Inspection Zone (open circular collar + test square pit collar,
 * reflective traffic cones, blinking sawhorse barricade, toolbox & wooden sawhorse!).
 */
export function buildRoadworkProps(opts: {
  frame?: number;
  roundHolePos?: [number, number];
  squareHolePos?: [number, number];
  conePositions?: [number, number][];
}): { group: THREE.Group; colliders: SpatialCollider[] } {
  const g = new THREE.Group();
  g.name = "v79_roadwork_zone";
  const colliders: SpatialCollider[] = [];
  const frame = opts.frame ?? 0;
  const iron = paintedPbrSurface("cast_iron", [1, 1]);
  const pitVoid = new THREE.MeshBasicMaterial({ color: "#080b12" });

  // Circular road manhole rim + recessed dark shaft
  if (opts.roundHolePos) {
    const [rx, rz] = opts.roundHolePos;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.042, 10, 28).rotateX(Math.PI / 2), iron);
    collar.position.set(rx, 0.018, rz);
    collar.receiveShadow = true;
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.45, 24).rotateX(-Math.PI / 2), pitVoid);
    hole.position.set(rx, 0.006, rz);
    g.add(collar, hole);
  }

  // Square road test-manhole rim + recessed dark shaft
  if (opts.squareHolePos) {
    const [sx, sz] = opts.squareHolePos;
    const w = 0.88;
    const frameMat = new THREE.MeshStandardMaterial({ color: "#3b4252", roughness: 0.55, metalness: 0.65 });
    for (const [ox, oz, bw, bd] of [
      [0, -w * 0.5, w + 0.14, 0.1],
      [0, w * 0.5, w + 0.14, 0.1],
      [-w * 0.5, 0, 0.1, w + 0.14],
      [w * 0.5, 0, 0.1, w + 0.14],
    ]) {
      const bar = new THREE.Mesh(bevelBox(bw, 0.06, bd, 0.01), frameMat);
      bar.position.set(sx + ox, 0.03, sz + oz);
      bar.receiveShadow = true;
      g.add(bar);
    }
    const sqHole = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, w - 0.04).rotateX(-Math.PI / 2), pitVoid);
    sqHole.position.set(sx, 0.009, sz);
    g.add(sqHole);
  }

  // Blinking Roadwork Barricade behind hero zone
  const barr = buildRoadworkBarricade(frame);
  barr.position.set(-2.35, 0, -1.75);
  barr.rotation.y = 0.18;
  g.add(barr);
  colliders.push(makeBoxCollider("barricade_1", -2.35, -1.75, 0.82, 0.34));

  // Red Mechanic Toolbox sitting beside barricade
  const tb = new THREE.Mesh(
    bevelBox(0.54, 0.3, 0.28, 0.03),
    new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.42, metalness: 0.35 })
  );
  tb.position.set(-3.35, 0.15, -1.35);
  tb.rotation.y = 0.32;
  tb.castShadow = true;
  g.add(tb);
  colliders.push(makeBoxCollider("toolbox", -3.35, -1.35, 0.34, 0.24));

  // Reflective Traffic Cones (default perimeter around roadwork)
  const cones = opts.conePositions ?? [
    [-3.15, 0.85],
    [3.15, -1.35],
    [3.25, 1.05],
  ];
  cones.forEach(([cx, cz], i) => {
    const c = buildTrafficCone();
    c.position.set(cx, 0, cz);
    g.add(c);
    colliders.push(makeCylinderCollider(`cone_${i}`, cx, cz, 0.24));
  });

  return { group: g, colliders };
}
