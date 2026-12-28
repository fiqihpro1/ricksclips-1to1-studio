// Brand-New Reusable Mall & Revolving-Door 3D Assets (Studio v7.8 Asset-First + Anti-Flatness PBR Craft!).
// ZERO slow transmission shaders, ALL CanvasTextures cached with userData.sharedAsset = true,
// every collider exported alongside geometry so `SpatialWorld` guarantees 0.000m clipping!
import * as THREE from "three";
import { bevelBox } from "../../../kit/world/clutter";
import { makeHaloSprite } from "../../../kit/vfx3d";
import { paintedPbrSurface } from "../world/WorldCraftKit";
import { makeBoxCollider, makeCylinderCollider, type SpatialCollider } from "../physics/LocomotionAndCollision";
import type { evalObjectCrash } from "../physics/ImpactPhysicsKit";

const _cache: Record<string, THREE.Material> = {};
function cMat(k: string, fn: () => THREE.Material): THREE.Material {
  if (!_cache[k]) {
    const m = fn();
    m.userData.sharedAsset = true;
    _cache[k] = m;
  }
  return _cache[k];
}

function getMallSignMat(): THREE.Material {
  return cMat("mall_marquee_sign", () => {
    if (typeof document === "undefined") {
      return new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.4 });
    }
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = 176;
    const g = c.getContext("2d")!;
    g.fillStyle = "#0f172a";
    g.fillRect(0, 0, 768, 176);
    g.strokeStyle = "#facc15";
    g.lineWidth = 10;
    g.strokeRect(10, 10, 748, 156);
    g.fillStyle = "#fef9c3";
    g.font = "900 58px 'Segoe UI', Arial, sans-serif";
    g.fillText("GRAND  PLAZA  MALL", 62, 102);
    g.fillStyle = "#38bdf8";
    g.font = "700 30px 'Segoe UI', Arial, sans-serif";
    g.fillText("AC  22°C  •  PINTU  UTAMA", 168, 146);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.userData.sharedAsset = true;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, emissive: "#1e3a8a", emissiveIntensity: 0.32 });
  });
}

/** 4-Wing Rotating Circular Glass Revolving Door (`PINTU PUTAR`) with brushed brass frame & curved glass drum! */
export function buildRevolvingDoor(frame: number, opts: { speed?: number; radius?: number } = {}): THREE.Group {
  const g = new THREE.Group();
  g.name = "revolving_door_4wing";
  const r = opts.radius ?? 1.48;
  const h = 2.65;
  const brass = cMat("ml_brass", () => new THREE.MeshStandardMaterial({ color: "#d4a442", roughness: 0.28, metalness: 0.78 }));
  const steel = paintedPbrSurface("brushed_steel", [2, 1]);
  const glass = cMat("ml_glass", () => new THREE.MeshStandardMaterial({
    color: "#93c5fd",
    roughness: 0.14,
    metalness: 0.3,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
  }));

  // Top cylindrical brass canopy ring & floor threshold ring
  const topDrum = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.12, r + 0.12, 0.34, 28), brass);
  topDrum.position.y = h + 0.17;
  topDrum.castShadow = true;
  const botRing = new THREE.Mesh(new THREE.TorusGeometry(r, 0.055, 10, 32).rotateX(Math.PI / 2), steel);
  botRing.position.y = 0.04;
  g.add(topDrum, botRing);

  // Two curved stationary side glass drum walls (leaving front +Z and back -Z open for entry/exit!)
  for (const startAng of [Math.PI * 0.24, Math.PI * 1.24]) {
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, h, 18, 1, true, startAng, Math.PI * 0.52),
      glass
    );
    wall.position.y = h * 0.5;
    g.add(wall);
    // Vertical brass mullions framing the curved walls
    for (const edge of [startAng, startAng + Math.PI * 0.52]) {
      const mull = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, h, 10), brass);
      mull.position.set(Math.sin(edge) * r, h * 0.5, Math.cos(edge) * r);
      mull.castShadow = true;
      g.add(mull);
    }
  }

  // Spinning 4-wing glass rotor!
  const rotor = new THREE.Group();
  rotor.rotation.y = frame * (opts.speed ?? 0.045);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, h, 14), brass);
  shaft.position.y = h * 0.5;
  shaft.castShadow = true;
  rotor.add(shaft);
  for (let i = 0; i < 4; i++) {
    const wing = new THREE.Group();
    wing.rotation.y = (i * Math.PI) / 2;
    const pane = new THREE.Mesh(bevelBox(r - 0.14, h - 0.16, 0.045, 0.01), glass);
    pane.position.set(r * 0.5, h * 0.5, 0);
    const topBar = new THREE.Mesh(bevelBox(r - 0.08, 0.1, 0.08, 0.015), brass);
    topBar.position.set(r * 0.5, h - 0.06, 0);
    const botBar = new THREE.Mesh(bevelBox(r - 0.08, 0.14, 0.08, 0.015), brass);
    botBar.position.set(r * 0.5, 0.08, 0);
    const pushHandle = new THREE.Mesh(bevelBox(r * 0.62, 0.06, 0.12, 0.015), steel);
    pushHandle.position.set(r * 0.55, 1.08, 0);
    wing.add(pane, topBar, botBar, pushHandle);
    rotor.add(wing);
  }
  g.add(rotor);
  return g;
}

/** Standard Double Glass Mall Door that visibly cracks, rattles & stays crooked after a hard collision! */
export function buildCrashableGlassDoor(crash?: ReturnType<typeof evalObjectCrash>): THREE.Group {
  const g = new THREE.Group();
  g.name = "crashable_glass_door";
  const steel = paintedPbrSurface("brushed_steel", [1, 2]);
  const glass = cMat("ml_dglass", () => new THREE.MeshStandardMaterial({
    color: "#bae6fd",
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  }));

  const frameTop = new THREE.Mesh(bevelBox(2.25, 0.16, 0.22, 0.03), steel);
  frameTop.position.y = 2.66;
  const postL = new THREE.Mesh(bevelBox(0.14, 2.7, 0.22, 0.025), steel);
  postL.position.set(-1.08, 1.35, 0);
  const postR = new THREE.Mesh(bevelBox(0.14, 2.7, 0.22, 0.025), steel);
  postR.position.set(1.08, 1.35, 0);
  g.add(frameTop, postL, postR);

  // Right door leaf pivots slightly crooked + shows radial spiderweb impact crack on crash!
  const hit = Boolean(crash?.hit);
  const rattle = crash?.rattleRad ?? 0;
  const tilt = crash?.persistentTiltRad ?? 0;

  for (const sd of [-1, 1] as const) {
    const leaf = new THREE.Group();
    leaf.position.set(sd * 0.98, 0, 0);
    leaf.rotation.y = sd < 0 ? -0.14 : 0.08 + tilt * 1.15;
    leaf.rotation.z = sd > 0 ? rattle * 0.45 : 0;
    const pane = new THREE.Mesh(bevelBox(0.94, 2.48, 0.05, 0.01), glass);
    pane.position.set(-sd * 0.48, 1.28, 0);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), steel);
    handle.position.set(-sd * 0.84, 1.12, 0.07);
    leaf.add(pane, handle);

    // Spiderweb collision impact crack on the impacted right glass leaf (persists after hit!)
    if (sd > 0 && hit && (crash?.crackGrow ?? 0) > 0.05) {
      const cg = crash!.crackGrow;
      const crackM = new THREE.MeshBasicMaterial({ color: "#f8fafc", toneMapped: false });
      const center = new THREE.Vector3(-0.46, 1.18, 0.045);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.25;
        const len = (0.28 + (i % 3) * 0.14) * cg;
        const seg = new THREE.Mesh(new THREE.BoxGeometry(len, 0.018, 0.014), crackM);
        seg.position.set(center.x + Math.cos(a) * len * 0.5, center.y + Math.sin(a) * len * 0.5, center.z);
        seg.rotation.z = a;
        leaf.add(seg);
      }
      const impactRing = new THREE.Mesh(new THREE.RingGeometry(0.06 * cg, 0.12 * cg, 14), crackM);
      impactRing.position.copy(center);
      leaf.add(impactRing);
    }
    g.add(leaf);
  }
  return g;
}

/** Complete Mall Plaza + Lobby Facade + Bollards + Planter + Bench + Exact Matching Colliders (ZERO Clipping!). */
export function buildMallPlazaAndColliders(
  frame: number,
  opts: { doorCrash?: ReturnType<typeof evalObjectCrash>; night?: boolean } = {}
): { group: THREE.Group; colliders: SpatialCollider[] } {
  const g = new THREE.Group();
  g.name = "mall_plaza_set";
  const colliders: SpatialCollider[] = [];

  const plazaConc = paintedPbrSurface("platform_concrete", [10, 10]);
  const lobbyFloor = paintedPbrSurface("platform_concrete", [6, 6]);
  const steel = paintedPbrSurface("brushed_steel", [2, 2]);
  const wood = paintedPbrSurface("weathered_timber", [2, 1]);
  const wallMat = paintedPbrSurface("corrugated_metal", [4, 2]);
  const stoneMat = cMat("ml_stone", () => new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.72 }));

  // Exterior sunlit concrete plaza (+Z) & tiled lobby interior (-Z)
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(46, 26).rotateX(-Math.PI / 2), plazaConc);
  plaza.position.set(0, 0, 9.5);
  plaza.receiveShadow = true;
  const lobby = new THREE.Mesh(new THREE.PlaneGeometry(24, 16).rotateX(-Math.PI / 2), lobbyFloor);
  lobby.position.set(0, 0.005, -10.5);
  lobby.receiveShadow = true;
  g.add(plaza, lobby);

  // Mall grand facade wall at z = -3.2 (split left & right around center Revolving Door at x=0 and Side Door at x=+3.6!)
  const wallL = new THREE.Mesh(bevelBox(7.2, 5.2, 0.55, 0.06), wallMat);
  wallL.position.set(-5.25, 2.6, -3.2);
  wallL.castShadow = true;
  wallL.receiveShadow = true;
  colliders.push(makeBoxCollider("mall_wall_L", -5.25, -3.2, 7.2, 0.65));

  const wallMid = new THREE.Mesh(bevelBox(1.1, 5.2, 0.55, 0.05), stoneMat);
  wallMid.position.set(2.05, 2.6, -3.2);
  wallMid.castShadow = true;
  colliders.push(makeBoxCollider("mall_pillar_mid", 2.05, -3.2, 1.1, 0.65));

  const wallR = new THREE.Mesh(bevelBox(5.8, 5.2, 0.55, 0.06), wallMat);
  wallR.position.set(7.65, 2.6, -3.2);
  wallR.castShadow = true;
  colliders.push(makeBoxCollider("mall_wall_R", 7.65, -3.2, 5.8, 0.65));

  // Upper facade lintel & marquee sign ("GRAND PLAZA MALL")
  const lintel = new THREE.Mesh(bevelBox(18.5, 2.2, 0.75, 0.08), stoneMat);
  lintel.position.set(0.6, 4.15, -3.15);
  lintel.castShadow = true;
  const canopy = new THREE.Mesh(bevelBox(11.5, 0.22, 2.6, 0.04), steel);
  canopy.position.set(0.5, 3.05, -2.0);
  canopy.castShadow = true;
  const signFrame = new THREE.Mesh(bevelBox(5.2, 1.24, 0.16, 0.04), steel);
  signFrame.position.set(0.35, 3.92, -2.68);
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.1), getMallSignMat());
  signFace.position.set(0.35, 3.92, -2.58);
  g.add(wallL, wallMid, wallR, lintel, canopy, signFrame, signFace);

  // Center Revolving Door (`x = 0, z = -3.2`) + Right Crashable Double Glass Door (`x = +3.65, z = -3.2`)!
  const revDoor = buildRevolvingDoor(frame, { speed: 0.042, radius: 1.46 });
  revDoor.position.set(0, 0, -3.2);
  const sideDoor = buildCrashableGlassDoor(opts.doorCrash);
  sideDoor.position.set(3.68, 0, -3.2);
  g.add(revDoor, sideDoor);
  colliders.push(makeCylinderCollider("revolving_door_drum", 0, -3.2, 1.46));
  colliders.push(makeBoxCollider("side_glass_door", 3.68, -3.2, 2.15, 0.25));

  // Brushed steel plaza bollards (registered as colliders so walkers smoothly curve around them!)
  for (const [idx, [bx, bz]] of ([[-2.35, 0.15], [2.25, 0.25]] as Array<[number, number]>).entries()) {
    const boll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.92, 12), steel);
    boll.position.set(bx, 0.46, bz);
    boll.castShadow = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), cMat("ml_cap", () => new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.35 })));
    cap.position.set(bx, 0.94, bz);
    g.add(boll, cap);
    colliders.push(makeCylinderCollider(`bollard_${idx}`, bx, bz, 0.16));
  }

  // Plaza slatted wooden bench on left (`x = -2.75, z = -1.35`, facing +Z) + potted ficus planter
  const bench = new THREE.Group();
  bench.position.set(-2.75, 0, -1.35);
  const bSeat = new THREE.Mesh(bevelBox(1.8, 0.08, 0.56, 0.02), wood);
  bSeat.position.y = 0.34;
  bSeat.castShadow = true;
  const bBack = new THREE.Mesh(bevelBox(1.8, 0.42, 0.08, 0.02), wood);
  bBack.position.set(0, 0.6, -0.25);
  bBack.rotation.x = -0.14;
  for (const lx of [-0.72, 0.72]) {
    const leg = new THREE.Mesh(bevelBox(0.12, 0.34, 0.48, 0.02), steel);
    leg.position.set(lx, 0.17, 0);
    bench.add(leg);
  }
  bench.add(bSeat, bBack);
  g.add(bench);
  colliders.push(makeBoxCollider("plaza_bench", -2.75, -1.35, 1.85, 0.62));

  // Potted decorative shrub planter beside right entrance
  const planter = new THREE.Group();
  planter.position.set(5.25, 0, -1.45);
  const pot = new THREE.Mesh(bevelBox(0.86, 0.62, 0.86, 0.05), stoneMat);
  pot.position.y = 0.31;
  pot.castShadow = true;
  const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.54, 1), cMat("ml_bush", () => new THREE.MeshStandardMaterial({ color: "#2f7a4b", roughness: 0.88 })));
  bush.position.y = 0.96;
  bush.castShadow = true;
  planter.add(pot, bush);
  g.add(planter);
  colliders.push(makeBoxCollider("planter_R", 5.25, -1.45, 0.9, 0.9));

  // Warm interior mall glow spilling through the glass facade!
  const interiorHalo = makeHaloSprite(opts.night ? "#fde68a" : "#7dd3fc", 4.5, opts.night ? 0.48 : 0.28);
  interiorHalo.position.set(0, 1.8, -4.6);
  g.add(interiorHalo);

  return { group: g, colliders };
}

/** Crisp 3D colorful mall shopping bag (ballistic prop for collision comedy!). */
export function buildShoppingBagProp(color = "#ef4444"): THREE.Group {
  const g = new THREE.Group();
  const bagM = new THREE.MeshStandardMaterial({ color, roughness: 0.62 });
  const handleM = new THREE.MeshStandardMaterial({ color: "#fef3c7", roughness: 0.5 });
  const body = new THREE.Mesh(bevelBox(0.32, 0.36, 0.16, 0.02), bagM);
  body.castShadow = true;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 6, 12, Math.PI), handleM);
  handle.position.y = 0.18;
  g.add(body, handle);
  return g;
}
