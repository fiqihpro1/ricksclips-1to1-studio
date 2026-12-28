// Studio v4 Non-Low-Poly City Street, Curved Hollow-Cockpit Vehicles with Crash Deformation, & Poly Haven Props.
import * as THREE from "three";
import { Builder } from "../builder";
import { makeHaloSprite, makeLightShaft } from "../vfx3d";
import { cloneGameModel, makePbrMaterial } from "./glb";

export interface CarOpts {
  color?: string;
  trimColor?: string;
  withSpike?: boolean;
  spikeProgress?: number;
  headlights?: boolean;
  convertible?: boolean;
  isTaxi?: boolean;
  /** Studio v8.2 showroom livery & emergency/utility attachments (@RicksClips3000 aD73kaL_PtY detail parity!) */
  livery?: "civilian" | "police_suv" | "taxi" | "delivery";
  lightbar?: boolean;
  bullbar?: boolean;
  roofRack?: boolean;
  airFreshener?: boolean;
  plateText?: string;
  /** True tire rotation angle (rad = travel / 0.35) so 5-spoke rims spin cleanly on asphalt! */
  wheelSpin?: number;
  /** Frame index for animated red/blue emergency lightbar strobe. */
  frame?: number;
  frontDamage?: number; // 0..1 physical crumple: popped hood, visible smoking engine, crooked drooping bumper, cracked glass
  rearDamage?: number;  // 0..1 rear crumple: popped bent trunk lid, crooked rear bumper
}

function makeTaxiCheckerTex(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  const sz = 32;
  for (let x = 0; x < 512; x += sz) {
    for (let y = 0; y < 64; y += sz) {
      ctx.fillStyle = (x / sz + y / sz) % 2 === 0 ? "#191c24" : "#f7f7f7";
      ctx.fillRect(x, y, sz, sz);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makePlateTex(text = "RC-3000"): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#f4f6fa";
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = "#1f2430";
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 84);
  ctx.fillStyle = "#191c24";
  ctx.font = "900 44px 'Arial Black', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 50);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeCrackedGlassTex(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  x.clearRect(0, 0, 256, 256);
  x.strokeStyle = "rgba(242, 250, 255, 0.9)";
  x.lineWidth = 3;
  const cx = 148, cy = 128;
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.15;
    x.beginPath();
    x.moveTo(cx, cy);
    x.lineTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 48);
    x.lineTo(cx + Math.cos(a + 0.18) * 115, cy + Math.sin(a + 0.18) * 95);
    x.stroke();
  }
  x.lineWidth = 2;
  for (const r of [24, 52, 82]) {
    x.beginPath();
    x.ellipse(cx, cy, r * 1.15, r * 0.85, 0.2, 0, Math.PI * 2);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildSideFlankGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  // Drawn in (x = z, y = y); rotated -PI/2 around Y maps x -> +z, z_extrude -> -x
  s.moveTo(-1.98, 0.26);
  s.lineTo(-1.67, 0.24);
  s.absarc(-1.25, 0.35, 0.41, Math.PI + 0.25, -0.25, true);
  s.lineTo(0.83, 0.23);
  s.absarc(1.25, 0.35, 0.41, Math.PI + 0.25, -0.25, true);
  s.lineTo(1.98, 0.26);
  s.quadraticCurveTo(2.06, 0.48, 1.98, 0.72);
  s.quadraticCurveTo(1.52, 0.83, 0.68, 0.84);
  s.lineTo(-0.92, 0.84);
  s.quadraticCurveTo(-1.62, 0.85, -1.98, 0.74);
  s.quadraticCurveTo(-2.05, 0.52, -1.98, 0.26);
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 4,
    curveSegments: 16,
  });
}

function buildCurvedLidGeometry(lengthZ: number, dropFrontY: number, widthX: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  // x_shape = -z_rel (rotated +PI/2 around Y -> +z_rel), z_extrude = widthX
  s.moveTo(0, -0.05);
  s.lineTo(0, 0.02);
  s.quadraticCurveTo(-lengthZ * 0.62, 0.01, -lengthZ, dropFrontY);
  s.lineTo(-lengthZ, dropFrontY - 0.06);
  s.quadraticCurveTo(-lengthZ * 0.5, -0.05, 0, -0.05);
  return new THREE.ExtrudeGeometry(s, {
    depth: widthX,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.025,
    bevelSegments: 3,
    curveSegments: 14,
  });
}

function buildLatheTireGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.18, -0.11),
    new THREE.Vector2(0.30, -0.125),
    new THREE.Vector2(0.35, -0.095),
    new THREE.Vector2(0.355, 0.0),
    new THREE.Vector2(0.35, 0.095),
    new THREE.Vector2(0.30, 0.125),
    new THREE.Vector2(0.18, 0.11),
  ];
  return new THREE.LatheGeometry(pts, 32);
}

/** Smooth sculpted curved car with TRUE hollow interior cockpit + physical crash crumple/hinged hood/engine bay. */
export function buildStylizedCar(opts: CarOpts = {}): THREE.Group {
  const g = new THREE.Group();
  const fd = Math.max(0, Math.min(1, opts.frontDamage ?? 0));
  const rd = Math.max(0, Math.min(1, opts.rearDamage ?? 0));

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: opts.color ?? "#e54826",
    roughness: 0.2,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
  });
  const cabinMat = new THREE.MeshPhysicalMaterial({
    color: opts.trimColor ?? "#f4f6fa",
    roughness: 0.26,
    metalness: 0.12,
    clearcoat: 0.8,
    clearcoatRoughness: 0.1,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#85c2ec",
    roughness: 0.07,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.48,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: "#1c1f28", roughness: 0.88 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: "#eef3fc", roughness: 0.14, metalness: 0.92 });
  const darkTrim = new THREE.MeshStandardMaterial({ color: "#252a36", roughness: 0.62 });
  const engineMetal = new THREE.MeshStandardMaterial({ color: "#8c96a8", roughness: 0.35, metalness: 0.78 });
  const seatMat = new THREE.MeshStandardMaterial({ color: "#343b4c", roughness: 0.72 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: "#e53e30", roughness: 0.35, metalness: 0.25 });
  const lampMat = new THREE.MeshBasicMaterial({ color: opts.headlights ? "#fff2c6" : "#e2ebfa", toneMapped: false });
  const dimLampMat = new THREE.MeshStandardMaterial({ color: "#353944", roughness: 0.5 });
  const tailMat = new THREE.MeshBasicMaterial({ color: "#ff3c30", toneMapped: false });

  // 1. Curved sculpted left & right body flanks (open hollow cockpit between x = -0.80 and +0.80!)
  const flankGeo = buildSideFlankGeometry();
  const flankL = new THREE.Mesh(flankGeo, bodyMat);
  flankL.rotation.y = -Math.PI / 2;
  flankL.position.x = -0.82;
  flankL.castShadow = true;
  flankL.receiveShadow = true;

  const flankR = new THREE.Mesh(flankGeo, bodyMat);
  flankR.rotation.y = -Math.PI / 2;
  flankR.position.x = 0.93;
  flankR.castShadow = true;
  flankR.receiveShadow = true;
  g.add(flankL, flankR);

  // 2. Curved hinged front hood + detailed engine compartment underneath
  const b = new Builder();
  // Recessed cockpit floor pan (top at y = 0.25)
  b.box(1.64, 0.08, 1.88, darkTrim, 0, 0.21, -0.1, 0.01);
  // Firewall + under-hood engine bay floor
  b.box(1.62, 0.42, 0.12, darkTrim, 0, 0.48, 0.72, 0.02);
  b.box(1.62, 0.12, 1.24, darkTrim, 0, 0.28, 1.34, 0.02);
  // Detailed sculpted engine block inside hood bay (revealed when frontDamage pops hood open!)
  b.box(0.56, 0.28, 0.62, engineMetal, 0, 0.48, 1.38, 0.04);
  b.box(0.62, 0.08, 0.56, caliperMat, 0, 0.64, 1.38, 0.02); // valve cover
  b.cyl(0.14, 0.14, darkTrim, 0.22, 0.68, 1.15, [0, 0, 0], 14); // air intake
  b.box(1.1, 0.36, 0.08, engineMetal, 0, 0.48, 1.86, 0.02); // front radiator
  // Inner rear trunk floor & rear firewall
  b.box(1.62, 0.44, 0.12, darkTrim, 0, 0.48, -0.88, 0.02);
  b.box(1.62, 0.16, 1.06, darkTrim, 0, 0.34, -1.44, 0.02);

  // Interior center console & contoured bucket seats (top cushion y ~0.38)
  b.box(0.24, 0.24, 1.4, darkTrim, 0, 0.36, -0.05, 0.03);
  for (const sx of [-0.36, 0.36]) {
    b.box(0.54, 0.13, 0.52, seatMat, sx, 0.31, -0.12, 0.05);
    b.box(0.52, 0.52, 0.12, seatMat, sx, 0.58, -0.38, 0.05, [-0.14, 0, 0]);
    b.box(0.26, 0.16, 0.1, darkTrim, sx, 0.9, -0.44, 0.04);
  }
  // Chrome door handles & curved side mirrors
  for (const sx of [-1, 1]) {
    b.box(0.05, 0.04, 0.2, chromeMat, sx * 0.97, 0.72, -0.18, 0.015);
    b.box(0.18, 0.11, 0.14, bodyMat, sx * 1.02, 0.91, 0.68, 0.04);
    b.box(0.1, 0.04, 0.05, darkTrim, sx * 0.94, 0.88, 0.68, 0.01);
  }

  // Roof/pillars vs open-top aero frame
  const isTaxi = Boolean(opts.isTaxi || opts.livery === "taxi");
  const isPolice = opts.livery === "police_suv";
  if (!opts.convertible) {
    b.box(1.62, 0.11, 1.98, cabinMat, 0, 1.46, -0.16, 0.05);
    for (const sx of [-0.74, 0.74]) {
      b.cyl(0.055, 0.66, cabinMat, sx, 1.15, 0.78, [-0.32, 0, 0], 10);
      b.cyl(0.05, 0.62, darkTrim, sx, 1.15, -0.18, [0, 0, 0], 8); // B-pillar
      b.cyl(0.06, 0.66, cabinMat, sx, 1.15, -1.08, [0.24, 0, 0], 10);
    }
    b.box(1.48, 0.56, 0.05, glassMat, 0, 1.15, 0.86, 0.02, [-0.34, 0, 0]);
    b.box(1.48, 0.52, 0.05, glassMat, 0, 1.15, -1.12, 0.02, [0.26, 0, 0]);
    // Sculpted windshield wiper blades resting along lower cowl + roof antenna!
    for (const wx of [-0.34, 0.24]) {
      b.box(0.46, 0.022, 0.025, darkTrim, wx, 0.91, 0.95, 0.005, [-0.34, 0, 0.16]);
    }
    b.cyl(0.012, 0.36, darkTrim, 0.56, 1.66, -0.88, [-0.24, 0, 0], 6);

    if (isTaxi) {
      const taxiGlow = new THREE.MeshBasicMaterial({ color: "#ffd84d", toneMapped: false });
      b.box(0.68, 0.22, 0.28, taxiGlow, 0, 1.62, 0.15, 0.05);
      b.box(0.72, 0.05, 0.32, darkTrim, 0, 1.52, 0.15, 0.01);
    }
    // Multi-piece translucent red/blue police/ranger roof lightbar with animated strobe!
    if (opts.lightbar || isPolice) {
      const strobeRed = Math.floor((opts.frame ?? 0) / 5) % 2 === 0;
      const barRed = new THREE.MeshBasicMaterial({ color: strobeRed ? "#ff2e38" : "#6b151a", toneMapped: false });
      const barBlue = new THREE.MeshBasicMaterial({ color: strobeRed ? "#162d6b" : "#3b82f6", toneMapped: false });
      b.box(1.28, 0.05, 0.26, darkTrim, 0, 1.54, 0.12, 0.015);
      b.box(0.46, 0.13, 0.22, barRed, -0.36, 1.62, 0.12, 0.03);
      b.box(0.24, 0.12, 0.2, chromeMat, 0, 1.615, 0.12, 0.02);
      b.box(0.46, 0.13, 0.22, barBlue, 0.36, 1.62, 0.12, 0.03);
    }
    if (opts.roofRack) {
      for (const rx of [-0.62, 0.62]) b.box(0.05, 0.06, 1.48, darkTrim, rx, 1.55, -0.22, 0.015);
      for (const rz of [-0.72, -0.18, 0.34]) b.box(1.26, 0.04, 0.06, darkTrim, 0, 1.56, rz, 0.01);
    }
  } else {
    b.box(1.62, 0.16, 0.05, glassMat, 0, 0.91, 0.84, 0.01, [-0.45, 0, 0]);
    b.cyl(0.032, 0.24, chromeMat, -0.82, 0.89, 0.82, [-0.45, 0, 0], 10);
    b.cyl(0.032, 0.24, chromeMat, 0.82, 0.89, 0.82, [-0.45, 0, 0], 10);
    if (isTaxi) {
      const taxiGlow = new THREE.MeshBasicMaterial({ color: "#ffd84d", toneMapped: false });
      b.box(0.56, 0.18, 0.24, taxiGlow, 0, 0.98, -1.35, 0.04);
      b.box(0.6, 0.04, 0.28, darkTrim, 0, 0.89, -1.35, 0.01);
    }
  }
  // Dangling green pine-tree air freshener inside windshield cab (tribute to @RicksClips3000 aD73kaL_PtY 0:53!)
  if (opts.airFreshener) {
    const pineMat = new THREE.MeshStandardMaterial({ color: "#22c55e", roughness: 0.6 });
    b.cyl(0.006, 0.14, chromeMat, 0, 1.32, 0.68, [0, 0, 0], 6);
    b.box(0.08, 0.11, 0.012, pineMat, 0, 1.2, 0.68, 0.005);
  }
  // Side door seam & livery stripe accents
  if (isPolice) {
    const stripeM = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.4 });
    for (const sx of [-1, 1]) {
      b.box(0.025, 0.13, 3.32, stripeM, sx * 0.94, 0.56, 0, 0.005);
    }
  }
  g.add(b.done());

  // Cracked windshield overlay on frontal collision
  if (fd > 0.2) {
    const crackTex = makeCrackedGlassTex();
    const crackMat = new THREE.MeshBasicMaterial({
      ...(crackTex ? { map: crackTex } : {}),
      transparent: true,
      opacity: Math.min(0.95, fd),
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const crackMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.5), crackMat);
    crackMesh.position.set(0, 1.15, 0.89);
    crackMesh.rotation.x = -0.34;
    g.add(crackMesh);
  }

  // Curved hinged front hood (pops upward on frontDamage!)
  const hoodPivot = new THREE.Group();
  hoodPivot.position.set(0, 0.83, 0.68);
  const hoodMesh = new THREE.Mesh(buildCurvedLidGeometry(1.26, -0.1, 1.6), bodyMat);
  hoodMesh.rotation.y = Math.PI / 2;
  hoodMesh.position.x = -0.8;
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  hoodPivot.add(hoodMesh);
  if (fd > 0) {
    hoodPivot.rotation.set(-0.46 * fd, 0.04 * fd, 0.09 * fd);
  }
  g.add(hoodPivot);

  // Curved hinged rear trunk deck (pops upward on rearDamage!)
  const trunkPivot = new THREE.Group();
  trunkPivot.position.set(0, 0.83, -0.9);
  const trunkMesh = new THREE.Mesh(buildCurvedLidGeometry(1.06, -0.07, 1.6), bodyMat);
  trunkMesh.rotation.y = -Math.PI / 2;
  trunkMesh.position.x = 0.8;
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  trunkPivot.add(trunkMesh);
  if (rd > 0) {
    trunkPivot.rotation.set(0.38 * rd, -0.03 * rd, -0.07 * rd);
  }
  g.add(trunkPivot);

  // Front & rear bumper/grille/light assemblies (droop & skew under collision impact!)
  const plateTex = makePlateTex(opts.plateText ?? "RC-3000");
  const plateMat = new THREE.MeshStandardMaterial({ ...(plateTex ? { map: plateTex } : { color: "#f4f6fa" }), roughness: 0.5 });

  const frontGrp = new THREE.Group();
  const fb = new Builder();
  fb.box(1.96, 0.16, 0.22, chromeMat, 0, 0.32, 2.04, 0.05);
  fb.box(0.84, 0.24, 0.06, darkTrim, 0, 0.56, 2.03, 0.03);
  for (const gy of [0.49, 0.56, 0.63]) fb.box(0.78, 0.026, 0.08, chromeMat, 0, gy, 2.05, 0.01);
  fb.box(0.32, 0.15, 0.08, lampMat, -0.66, 0.58, 2.02, 0.03);
  fb.box(0.32, 0.15, 0.08, fd > 0.35 ? dimLampMat : lampMat, 0.66, 0.58, 2.02, 0.03);
  // Heavy-duty black steel push-bumper / bullbar (police SUV & rugged patrol vehicles!)
  if (opts.bullbar || isPolice) {
    for (const bx of [-0.48, 0.48]) fb.box(0.08, 0.5, 0.1, darkTrim, bx, 0.52, 2.18, 0.015);
    fb.box(1.04, 0.065, 0.08, darkTrim, 0, 0.72, 2.2, 0.015);
    fb.box(1.04, 0.065, 0.08, darkTrim, 0, 0.48, 2.2, 0.015);
  }
  frontGrp.add(fb.done());
  const fPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.14), plateMat);
  fPlate.position.set(0, 0.34, 2.158);
  frontGrp.add(fPlate);
  if (fd > 0) {
    frontGrp.position.set(0, -0.11 * fd, -0.14 * fd);
    frontGrp.rotation.set(0.14 * fd, 0.11 * fd, 0.19 * fd);
  }
  g.add(frontGrp);

  const rearGrp = new THREE.Group();
  const rb = new Builder();
  rb.box(1.96, 0.16, 0.22, chromeMat, 0, 0.32, -2.04, 0.05);
  rb.box(0.34, 0.15, 0.08, rd > 0.4 ? dimLampMat : tailMat, -0.66, 0.61, -2.02, 0.02);
  rb.box(0.34, 0.15, 0.08, tailMat, 0.66, 0.61, -2.02, 0.02);
  rb.cyl(0.05, 0.16, chromeMat, -0.56, 0.24, -2.09, [Math.PI / 2, 0, 0], 12);
  rb.cyl(0.05, 0.16, chromeMat, 0.56, 0.24, -2.09, [Math.PI / 2, 0, 0], 12);
  rearGrp.add(rb.done());
  const rPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.14), plateMat);
  rPlate.position.set(0, 0.54, -2.05);
  rPlate.rotation.y = Math.PI;
  rearGrp.add(rPlate);
  if (rd > 0) {
    rearGrp.position.set(0, -0.08 * rd, 0.12 * rd);
    rearGrp.rotation.set(-0.12 * rd, -0.08 * rd, -0.18 * rd);
  }
  g.add(rearGrp);

  // 4 sculpted 32-segment LatheGeometry wheels + 5-spoke metallic rims + rotors & calipers
  const tireGeo = buildLatheTireGeometry();
  const rimDiscGeo = new THREE.CylinderGeometry(0.195, 0.195, 0.18, 24);
  const spokeGeo = new THREE.BoxGeometry(0.24, 0.035, 0.032);
  const rotorGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.06, 18);
  const calGeo = new THREE.BoxGeometry(0.08, 0.1, 0.07);

  const spin = opts.wheelSpin ?? 0;
  for (const [idx, [wx, wz]] of ([[-0.92, 1.25], [0.92, 1.25], [-0.92, -1.25], [0.92, -1.25]] as const).entries()) {
    const wPivot = new THREE.Group();
    wPivot.position.set(wx, 0.35, wz);
    const spinPivot = new THREE.Group();
    spinPivot.rotation.x = spin;
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const rotor = new THREE.Mesh(rotorGeo, engineMetal);
    rotor.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(rimDiscGeo, darkTrim);
    rim.rotation.z = Math.PI / 2;
    spinPivot.add(tire, rotor, rim);
    const sideSign = wx > 0 ? 1 : -1;
    for (let s = 0; s < 5; s++) {
      const spk = new THREE.Mesh(spokeGeo, chromeMat);
      const a = (s / 5) * Math.PI * 2;
      spk.position.set(sideSign * 0.11, Math.sin(a) * 0.09, Math.cos(a) * 0.09);
      spk.rotation.set(a, 0, Math.PI / 2);
      spinPivot.add(spk);
    }
    wPivot.add(spinPivot);
    const cal = new THREE.Mesh(calGeo, caliperMat);
    cal.position.set(sideSign * 0.06, 0.1, -0.06);
    wPivot.add(cal);

    if (idx === 0 && fd > 0.15) {
      wPivot.rotation.set(0, 0.32 * fd, 0.16 * fd);
    }
    g.add(wPivot);
  }

  // Taxi door checker decals
  if (isTaxi) {
    const chkTex = makeTaxiCheckerTex();
    const chkMat = new THREE.MeshStandardMaterial({ ...(chkTex ? { map: chkTex } : { color: "#f7f7f7" }), roughness: 0.45 });
    for (const sx of [-1, 1]) {
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.16), chkMat);
      decal.position.set(sx * 0.97, 0.62, -0.1);
      decal.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(decal);
    }
  }

  // Dashboard + glowing gauges + steering wheel + optional steel spike (exact anchor for checks.ts)
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.22, 0.34), darkTrim);
  dash.position.set(0, 0.87, 0.62);
  g.add(dash);

  const dialMat = new THREE.MeshBasicMaterial({ color: "#4fe38a", toneMapped: false });
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.065, 16), dialMat);
  dial.position.set(-0.36, 0.93, 0.44);
  dial.rotation.y = Math.PI;
  g.add(dial);

  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 10, 28), tireMat);
  wheel.position.set(-0.36, 1.0, 0.42);
  wheel.rotation.x = -0.35;
  g.add(wheel);

  if (opts.withSpike) {
    const prog = Math.max(0.02, Math.min(1, opts.spikeProgress ?? 1));
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.052, 0.042, 16),
      new THREE.MeshStandardMaterial({ color: "#e54826", roughness: 0.32, metalness: 0.15 })
    );
    collar.rotation.x = -Math.PI / 2 - 0.35;
    collar.position.set(-0.36, 0.99, 0.39);
    g.add(collar);

    const spLen = 0.38 * prog;
    const sp = new THREE.Mesh(
      new THREE.ConeGeometry(0.039, spLen, 20),
      new THREE.MeshPhysicalMaterial({ color: "#f5f8ff", metalness: 0.92, roughness: 0.1, clearcoat: 0.6 })
    );
    sp.rotation.x = -Math.PI / 2 - 0.35;
    sp.position.set(-0.36, 0.99 - 0.05 * prog, 0.38 - 0.14 * prog);
    sp.castShadow = true;
    g.add(sp);
  }

  if (opts.headlights) {
    for (const sx of [-0.66, 0.66]) {
      const h = makeHaloSprite("#fff1b8", 1.15, 0.48);
      h.position.set(sx, 0.58, 2.15);
      g.add(h);
    }
  }
  return g;
}

/** Expressive game-grade cartoon snail for absurd overtaking gag (length ~0.95m, faces +z). */
export function buildSnailProp(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: "#80d67a", roughness: 0.3, clearcoat: 0.4 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: "#d6f2a6", roughness: 0.42 });
  const shellMat = new THREE.MeshPhysicalMaterial({ color: "#e87e35", roughness: 0.24, metalness: 0.08, clearcoat: 0.8 });
  const shellStripeMat = new THREE.MeshStandardMaterial({ color: "#f6c948", roughness: 0.28 });
  const eyeWhite = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
  const pupilMat = new THREE.MeshBasicMaterial({ color: "#231922", toneMapped: false });
  const slimeMat = new THREE.MeshPhysicalMaterial({ color: "#a5ecff", roughness: 0.12, transparent: true, opacity: 0.45, clearcoat: 1.0 });

  const b = new Builder();
  b.box(0.32, 0.18, 0.85, bellyMat, 0, 0.1, 0, 0.08);
  b.box(0.28, 0.16, 0.72, bodyMat, 0, 0.2, 0.06, 0.07);
  b.cyl(0.14, 0.26, bodyMat, 0, 0.29, 0.34, [0.35, 0, 0], 16);
  for (const sx of [-0.075, 0.075]) {
    b.cyl(0.022, 0.2, bodyMat, sx, 0.47, 0.42, [0.15, 0, sx > 0 ? -0.15 : 0.15], 10);
  }
  b.box(0.22, 0.012, 0.9, slimeMat, 0, 0.015, -0.78, 0.004);
  g.add(b.done());

  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 18), shellMat);
  shell.scale.set(0.86, 1.0, 1.04);
  shell.position.set(0, 0.37, -0.09);
  shell.castShadow = true;
  g.add(shell);

  for (const sx of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.048, 10, 22), shellStripeMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(sx * 0.19, 0.38, -0.09);
    g.add(ring);
  }

  for (const sx of [-0.09, 0.09]) {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), eyeWhite);
    ew.position.set(sx, 0.58, 0.44);
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), pupilMat);
    ep.position.set(sx, 0.58, 0.485);
    g.add(ew, ep);
  }
  return g;
}

export const STREET_ROAD_HALF_WIDTH = 4.5;

export interface RoofBox {
  bi: number;
  side: -1 | 1;
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  centerX: number;
  centerZ: number;
  topY: number;
}

export interface StreetOpts {
  length?: number;
  night?: boolean;
  seed?: number;
  crosswalkZ?: number | null;
}

/** Deterministic building roof slabs matching `buildCityStreet` so rooftop props never float. */
export function getStreetBuildingRoofs(opts: StreetOpts = {}): RoofBox[] {
  const len = opts.length ?? 46;
  const seed = opts.seed ?? 7;
  const out: RoofBox[] = [];
  let bi = 0;
  for (const sx of [-1, 1] as const) {
    for (let z = -len / 2 + 4; z <= len / 2 - 4; z += 7.2) {
      const h = 6.2 + ((bi * 3 + seed) % 4) * 1.9;
      const w = 5.6;
      const d = 6.4;
      const bx = sx * 9.9;
      out.push({
        bi,
        side: sx,
        xMin: bx - w / 2,
        xMax: bx + w / 2,
        zMin: z - d / 2,
        zMax: z + d / 2,
        centerX: bx,
        centerZ: z,
        topY: h + 0.31,
      });
      bi++;
    }
  }
  return out;
}

/** Sidewalk-mounted cantilever traffic signal gantry (pole sits at local 0,0,0 ON SIDEWALK; arm extends over road). */
export function buildTrafficSignal(
  isRed: boolean,
  opts: { side?: -1 | 1; armLength?: number } = {}
): THREE.Group {
  const g = new THREE.Group();
  const side = opts.side ?? -1;
  const dir = -side; // -1 left sidewalk extends +X over road; +1 right sidewalk extends -X
  const armLen = opts.armLength ?? 2.65;

  const poleMat = new THREE.MeshStandardMaterial({ color: "#2d3340", roughness: 0.42, metalness: 0.52 });
  const baseMat = new THREE.MeshStandardMaterial({ color: "#7f8899", roughness: 0.78 });
  const boxMat = new THREE.MeshStandardMaterial({ color: "#1d212a", roughness: 0.55 });
  const visorMat = new THREE.MeshStandardMaterial({ color: "#14171f", roughness: 0.65 });

  // Flanged concrete footing & steel upright pole on sidewalk
  const footing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.38), baseMat);
  footing.position.y = 0.07;
  footing.receiveShadow = true;
  g.add(footing);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 3.45, 16), poleMat);
  pole.position.y = 1.725;
  pole.castShadow = true;
  g.add(pole);

  // Horizontal tapered cantilever arm reaching over the driving lane
  const arm = new THREE.Mesh(new THREE.BoxGeometry(armLen, 0.1, 0.1), poleMat);
  arm.position.set(dir * (armLen / 2), 3.36, 0);
  arm.castShadow = true;
  g.add(arm);

  // Signal head suspended cleanly above the road lane facing +Z
  const hx = dir * (armLen - 0.18);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.04, 0.36), boxMat);
  head.position.set(hx, 2.94, 0);
  head.castShadow = true;
  g.add(head);

  const redMat = new THREE.MeshBasicMaterial({ color: isRed ? "#ff3b30" : "#441514", toneMapped: false });
  const yellowMat = new THREE.MeshBasicMaterial({ color: isRed ? "#443610" : "#ffd60a", toneMapped: false });
  const greenMat = new THREE.MeshBasicMaterial({ color: "#153820", toneMapped: false });

  for (const [ly, mat] of [[3.24, redMat], [2.94, yellowMat], [2.64, greenMat]] as [number, THREE.Material][]) {
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.13, 22), mat);
    lens.position.set(hx, ly, 0.184);
    g.add(lens);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 16, 1, true, -Math.PI * 0.45, Math.PI * 0.9), visorMat);
    visor.rotation.x = Math.PI / 2;
    visor.rotation.z = Math.PI / 2;
    visor.position.set(hx, ly, 0.22);
    g.add(visor);
  }

  const halo = makeHaloSprite(isRed ? "#ff453a" : "#ffd60a", 1.55, 0.68);
  halo.position.set(hx, isRed ? 3.24 : 2.94, 0.28);
  g.add(halo);
  return g;
}

/** Studio v4 Non-Low-Poly 3D city street with architectural facades, real Poly Haven trees & scanned urban props. */
export function buildCityStreet(opts: StreetOpts = {}): {
  group: THREE.Group;
  lamps: { pos: [number, number, number]; color: string; strength: number; reach: number }[];
} {
  const len = opts.length ?? 46;
  const night = opts.night ?? false;
  const g = new THREE.Group();
  const lamps: { pos: [number, number, number]; color: string; strength: number; reach: number }[] = [];

  const roadMat = makePbrMaterial("asphalt", {
    color: night ? "#62708c" : "#8d98ad",
    repeat: [3, 14],
    roughness: 0.86,
    normalScale: 0.9,
  });
  const walkMat = makePbrMaterial("sidewalk", {
    color: night ? "#7c89a6" : "#d6dde8",
    repeat: [2, 16],
    roughness: 0.8,
    normalScale: 0.8,
  });
  const curbMat = makePbrMaterial("concrete", {
    color: night ? "#626d8a" : "#bcc4d2",
    repeat: [1, 18],
    roughness: 0.78,
    normalScale: 0.5,
  });
  const stripeMat = new THREE.MeshStandardMaterial({ color: "#f6d148", roughness: 0.5 });
  const redCurbMat = new THREE.MeshStandardMaterial({ color: "#df483a", roughness: 0.65 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: "#f2f4f8", roughness: 0.58 });
  const ironMat = new THREE.MeshStandardMaterial({ color: "#3d4454", roughness: 0.42, metalness: 0.65 });
  const poleMat = new THREE.MeshStandardMaterial({ color: "#2d3342", roughness: 0.42, metalness: 0.48 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: night ? "#ffd478" : "#fff8e8", toneMapped: false });

  const b = new Builder();
  // Asphalt road (x in [-4.5, 4.5])
  b.box(9.0, 0.14, len, roadMat, 0, -0.07, 0, 0);
  // Curbs & sidewalks
  for (const sx of [-1, 1]) {
    b.box(0.32, 0.18, len, curbMat, sx * 4.66, 0.04, 0, 0.02);
    b.box(5.8, 0.14, len, walkMat, sx * 7.7, 0.02, 0, 0);
    for (let cz = -9; cz <= 9; cz += 3.0) {
      b.box(0.34, 0.05, 1.3, cz % 6 === 0 ? stripeMat : redCurbMat, sx * 4.66, 0.11, cz, 0.01);
    }
  }

  // Centerlines & optional crosswalk
  const cwZ = opts.crosswalkZ === undefined ? 0 : opts.crosswalkZ;
  for (let z = -len / 2 + 2; z < len / 2 - 2; z += 4.2) {
    if (cwZ !== null && Math.abs(z - cwZ) < 2.2) continue;
    b.box(0.18, 0.015, 2.0, stripeMat, 0, 0.008, z, 0);
  }
  if (cwZ !== null) {
    for (let x = -3.6; x <= 3.6; x += 0.9) {
      b.box(0.44, 0.015, 2.4, whiteMat, x, 0.009, cwZ, 0);
    }
  }

  // Real Poly Haven cast-iron street manhole covers (fallback procedural disc)
  for (const [mx, mz] of [[-2.1, 4.8], [2.2, -5.4], [-2.0, -8.5]] as const) {
    const mh = cloneGameModel("water_manhole_cover", 1.0, { maxDim: 0.88, pos: [mx, 0.002, mz], rotY: mx });
    if (mh) g.add(mh);
    else b.cyl(0.42, 0.018, ironMat, mx, 0.009, mz, [0, 0, 0], 18);
  }

  // Detailed multi-story buildings with pilasters, mullions, balconies & curved fabric awnings
  const bldgPalette = [
    { color: "#df8a62", tex: "brick" },
    { color: "#7a9cc7", tex: "plaster" },
    { color: "#d4b589", tex: "plaster" },
    { color: "#88a885", tex: "brick" },
    { color: "#c2767b", tex: "brick" },
    { color: "#9388b8", tex: "plaster" },
  ] as const;
  const awningColors = ["#e54826", "#2f62c9", "#2a9d6e", "#d68a28"];
  const winLit = new THREE.MeshBasicMaterial({ color: night ? "#ffd26a" : "#b8dcf8", toneMapped: false });
  const winDim = new THREE.MeshPhysicalMaterial({ color: night ? "#1f2a4a" : "#6794bf", roughness: 0.18, metalness: 0.25, clearcoat: 0.9 });
  const frameMat = new THREE.MeshStandardMaterial({ color: "#eef2f8", roughness: 0.55 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: "#2d3342", roughness: 0.45, metalness: 0.5 });
  const seed = opts.seed ?? 7;
  const awningGeo = new THREE.CylinderGeometry(0.75, 0.75, 3.85, 16, 1, false, 0, Math.PI / 2);

  let bi = 0;
  for (const sx of [-1, 1]) {
    for (let z = -len / 2 + 4; z <= len / 2 - 4; z += 7.2) {
      const pal = bldgPalette[(bi + seed) % bldgPalette.length];
      const h = 6.2 + ((bi * 3 + seed) % 4) * 1.9;
      const w = 5.6;
      const d = 6.4;
      const bx = sx * 9.9;
      const bMat = makePbrMaterial(pal.tex, { color: pal.color, repeat: [2, 3], roughness: 0.78, normalScale: 0.65 });
      b.box(w, h, d, bMat, bx, h / 2, z, 0.08);
      // Belt course + layered parapet cornice
      b.box(w + 0.18, 0.14, d + 0.18, curbMat, bx, 1.56, z, 0.02);
      b.box(w + 0.34, 0.22, d + 0.34, curbMat, bx, h + 0.08, z, 0.04);
      b.box(w + 0.18, 0.14, d + 0.18, frameMat, bx, h + 0.24, z, 0.03);

      const faceX = bx - sx * (w / 2 + 0.02);
      // Architectural vertical pilasters flanking building bays
      for (const pz of [-2.75, -0.8, 0.8, 2.75]) {
        b.box(0.16, h, 0.24, curbMat, faceX - sx * 0.04, h / 2, z + pz, 0.02);
      }

      if (bi % 2 === 0) {
        b.box(1.15, 0.68, 1.0, frameMat, bx - sx * 0.6, h + 0.56, z + 0.6, 0.03);
        b.cyl(0.55, 0.85, curbMat, bx - sx * 1.0, h + 1.05, z - 1.1, [0, 0, 0], 16);
        b.box(0.8, 0.35, 0.8, darkMetal, bx - sx * 1.0, h + 0.48, z - 1.1, 0.02);
      }

      // Ground floor recessed storefront glass
      b.box(0.08, 1.15, 3.3, night ? winLit : winDim, faceX, 0.72, z, 0.01);
      b.box(0.14, 1.24, 3.45, darkMetal, faceX + sx * 0.04, 0.72, z, 0.01);

      // Upper story windows + sills + cross-mullions + balcony ironwork
      for (let wy = 2.2; wy < h - 0.8; wy += 1.75) {
        for (const wz of [-1.6, 0, 1.6]) {
          const isLit = (bi + Math.round(wy) + Math.round(wz)) % 3 !== 0;
          b.box(0.06, 0.96, 0.82, isLit ? winLit : winDim, faceX, wy, z + wz, 0.01);
          b.box(0.1, 0.04, 0.84, frameMat, faceX - sx * 0.02, wy, z + wz, 0); // horizontal mullion
          b.box(0.1, 0.98, 0.04, frameMat, faceX - sx * 0.02, wy, z + wz, 0); // vertical mullion
          b.box(0.16, 0.08, 0.98, frameMat, faceX - sx * 0.05, wy - 0.5, z + wz, 0.01);
          b.box(0.12, 0.07, 0.94, frameMat, faceX - sx * 0.03, wy + 0.5, z + wz, 0.01);
        }
        if (wy > 2.0 && wy < 3.0 && bi % 2 === 1) {
          b.box(0.45, 0.32, 2.2, darkMetal, faceX - sx * 0.22, wy - 0.36, z, 0.01);
        }
      }

      // Smooth curved cylindrical storefront awning
      const awMat = new THREE.MeshStandardMaterial({ color: awningColors[bi % awningColors.length], roughness: 0.55 });
      const aw = new THREE.Mesh(awningGeo, awMat);
      aw.position.set(faceX, 1.38, z);
      aw.rotation.set(Math.PI / 2, 0, sx > 0 ? Math.PI : 0);
      aw.castShadow = true;
      aw.receiveShadow = true;
      g.add(aw);
      bi++;
    }
  }

  // Real Poly Haven trees inside detailed planter boxes (smooth organic fallback if uncached)
  for (const [tx, tz, ry] of [[-5.75, -7.8, 0.4], [5.75, -9.2, 1.8], [-5.75, 8.6, 2.5], [5.75, 7.6, 0.9]] as const) {
    const planter = cloneGameModel("planter_box_01", 0.58, { pos: [tx, 0.09, tz], rotY: ry });
    if (planter) g.add(planter);
    else b.box(0.9, 0.35, 0.9, curbMat, tx, 0.22, tz, 0.03);

    const tree = cloneGameModel("tree_small_02", 4.35, { pos: [tx, 0.22, tz], rotY: ry * 1.7 });
    if (tree) {
      g.add(tree);
    } else {
      const leafMat = new THREE.MeshStandardMaterial({ color: night ? "#285a3d" : "#44ad5f", roughness: 0.62 });
      const trunkMat = new THREE.MeshStandardMaterial({ color: "#754c29", roughness: 0.85 });
      b.cyl(0.12, 1.3, trunkMat, tx, 0.85, tz);
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.75, 18, 16), leafMat);
      sp.position.set(tx, 1.9, tz);
      g.add(sp);
    }
  }

  // High-detail Poly Haven urban sidewalk props (|x| >= 4.95m, zero road intrusion)
  for (const [hx, hz, ry] of [[4.95, 4.4, -Math.PI / 2], [-4.95, -4.5, Math.PI / 2]] as const) {
    const gltfHyd = cloneGameModel("fire_hydrant", 0.78, { pos: [hx, 0.09, hz], rotY: ry });
    if (gltfHyd) g.add(gltfHyd);
  }

  for (const [bx, bz, ry] of [[-6.15, 3.2, Math.PI / 2], [6.15, -3.5, -Math.PI / 2]] as const) {
    const seating = cloneGameModel("modular_street_seating", 0.78, { pos: [bx, 0.09, bz], rotY: ry })
      ?? cloneGameModel("painted_wooden_bench", 0.92, { pos: [bx, 0.09, bz], rotY: ry });
    if (seating) g.add(seating);
  }

  const cart = cloneGameModel("CoffeeCart_01", 2.05, { pos: [-6.4, 0.09, -1.8], rotY: 0.45 });
  if (cart) g.add(cart);

  const cafeSet = cloneGameModel("outdoor_table_chair_set_01", 0.95, { pos: [-6.15, 0.09, -4.2], rotY: 0.5 });
  if (cafeSet) g.add(cafeSet);

  const chalk = cloneGameModel("standing_chalkboard_01", 1.1, { pos: [-5.35, 0.09, -0.55], rotY: 0.4 });
  if (chalk) g.add(chalk);

  for (const [tx, tz, ry] of [[5.3, 2.8, -0.4], [-5.3, 5.2, 0.3]] as const) {
    const bin = cloneGameModel("metal_trash_can", 0.92, { pos: [tx, 0.09, tz], rotY: ry });
    if (bin) g.add(bin);
  }

  for (const [bx, bz, ry] of [[5.25, -6.2, -0.25], [-5.25, 6.2, 0.2]] as const) {
    const bar = cloneGameModel("concrete_road_barrier_02", 0.92, { pos: [bx, 0.09, bz], rotY: ry })
      ?? cloneGameModel("concrete_road_barrier", 0.92, { pos: [bx, 0.09, bz], rotY: ry });
    if (bar) g.add(bar);
  }

  const pwr = cloneGameModel("power_box_01", 1.35, { pos: [6.45, 0.09, 1.8], rotY: -Math.PI / 2 });
  if (pwr) g.add(pwr);

  const wet = cloneGameModel("WetFloorSign_01", 0.66, { pos: [-5.3, 0.09, 1.55], rotY: 0.6 });
  if (wet) g.add(wet);

  const camProp = cloneGameModel("security_camera_01", 0.36, { pos: [-6.9, 3.2, 2.0], rotY: 0.9 });
  if (camProp) g.add(camProp);

  // Streetlamps
  for (let z = -12; z <= 12; z += 12) {
    for (const sx of [-1, 1]) {
      const lx = sx * 5.0;
      const lampModel = cloneGameModel("street_lamp_01", 4.45, {
        pos: [lx, 0.09, z],
        rotY: sx > 0 ? Math.PI : 0,
      });
      if (lampModel) {
        g.add(lampModel);
      } else {
        b.cyl(0.075, 4.4, poleMat, lx, 2.2, z);
        b.box(1.15, 0.09, 0.1, poleMat, lx - sx * 0.5, 4.38, z, 0.02);
        b.box(0.36, 0.12, 0.22, bulbMat, lx - sx * 1.0, 4.3, z, 0.03);
      }
      if (night) {
        lamps.push({ pos: [lx - sx * 0.35, 4.15, z], color: "#ffc970", strength: 0.82, reach: 7.0 });
      }
    }
  }

  g.add(b.done());

  for (const l of lamps) {
    const sp = makeHaloSprite("#ffcf78", 2.2, 0.58);
    sp.position.set(l.pos[0], l.pos[1], l.pos[2]);
    g.add(sp);
    const cone = makeLightShaft({ topRadius: 0.16, bottomRadius: 1.9, length: 4.1, color: "#ffd584", opacity: 0.1 });
    cone.position.set(l.pos[0], l.pos[1] - 0.05, l.pos[2]);
    g.add(cone);
  }

  return { group: g, lamps };
}
