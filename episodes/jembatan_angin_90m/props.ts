import * as THREE from "three";
import { getGameTexture } from "../../kit/sets/glb";
import { clearcoatPaint, getStudioMaterial, neonGlow } from "../../kit/assets/materials";
import { bevelBox } from "../../kit/world/clutter";

export const PIER_TOP_Y = 1.25;

/**
 * Coastal harbor lookout pier where the foreground cast stands safely above highest sea wave crests.
 * Top deck surface sits at y = PIER_TOP_Y (+1.25 m), seawall base extends down to y = -1.0 m.
 * Extends X: [-4.7, +4.7], Z: [-2.4, +5.2]. Safety rail sits along bay edge z = -2.25.
 */
export function buildBayPierStage3D(): THREE.Group {
  const g = new THREE.Group();
  g.name = "bay_pier_stage";

  const stoneDiff = getGameTexture("concrete_wall_001_diff", [6, 5]);
  const stoneNor = getGameTexture("concrete_wall_001_nor", [6, 5]);
  const stoneMat = new THREE.MeshStandardMaterial({
    color: "#7C8798",
    map: stoneDiff ?? undefined,
    normalMap: stoneNor ?? undefined,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.12,
  });

  const concreteMat = new THREE.MeshStandardMaterial({
    color: "#475569",
    map: getGameTexture("concrete_wall_001_diff", [5, 2]) ?? undefined,
    roughness: 0.95,
    metalness: 0.0,
    envMapIntensity: 0.1,
  });

  const steelMat = getStudioMaterial("pier_steel_v6", {
    texPrefix: "Metal049A",
    color: "#334155",
    metalness: 0.78,
    roughness: 0.34,
  });
  const hazardMat = clearcoatPaint("#F59E0B", 0.28);

  // Main pier seawall slab (y = -1.0 .. PIER_TOP_Y - 0.10) submerged cleanly into the bay
  const wallH = PIER_TOP_Y + 0.9;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(9.4, wallH, 7.6, 6, 1, 6), concreteMat);
  slab.position.set(0, PIER_TOP_Y - 0.1 - wallH * 0.5, 1.4);
  slab.receiveShadow = true;
  g.add(slab);

  // Tessellated matte promenade deck cap strictly covering y = PIER_TOP_Y - 0.10 .. PIER_TOP_Y
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.1, 7.5, 10, 1, 10), stoneMat);
  topCap.position.set(0, PIER_TOP_Y - 0.05, 1.4);
  topCap.receiveShadow = true;
  g.add(topCap);

  // Low beveled concrete curb & coastal steel guardrail at z = -2.25
  const curb = new THREE.Mesh(bevelBox(9.0, 0.22, 0.26, 0.03), concreteMat);
  curb.position.set(0, PIER_TOP_Y + 0.11, -2.25);
  curb.castShadow = true;
  curb.receiveShadow = true;
  g.add(curb);

  const railTop = new THREE.Mesh(bevelBox(9.0, 0.06, 0.07, 0.015), steelMat);
  railTop.position.set(0, PIER_TOP_Y + 0.82, -2.25);
  railTop.castShadow = true;
  const railMid = new THREE.Mesh(bevelBox(9.0, 0.04, 0.05, 0.01), steelMat);
  railMid.position.set(0, PIER_TOP_Y + 0.5, -2.25);
  g.add(railTop, railMid);

  for (let x = -4.2; x <= 4.21; x += 1.4) {
    const post = new THREE.Mesh(bevelBox(0.08, 0.72, 0.08, 0.015), steelMat);
    post.position.set(x, PIER_TOP_Y + 0.48, -2.25);
    post.castShadow = true;
    const cap = new THREE.Mesh(bevelBox(0.11, 0.05, 0.11, 0.01), hazardMat);
    cap.position.set(x, PIER_TOP_Y + 0.86, -2.25);
    g.add(post, cap);
  }

  // Harbor mooring bollards at left/right far edges (|x|=3.75, z=-1.85)
  for (const bx of [-3.75, 3.75]) {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.42, 14), hazardMat);
    bol.position.set(bx, PIER_TOP_Y + 0.21, -1.85);
    bol.castShadow = true;
    g.add(bol);
  }

  return g;
}

export interface AeroBridgeOpts {
  mode: "calm" | "ripple" | "flutter" | "snap" | "collapse" | "vented_fixed";
  twistAmpRad?: number;
  heaveAmp?: number;
  collapseFrac?: number; // 0..1 when falling into water
  flyingCoffee?: boolean;
  timeF: number;
  scale?: number;
}

/**
 * Hero 3D Suspension Bridge over the bay with articulated multi-segment deck,
 * sinusoidal torsional aeroelastic flutter twist, dynamic catenary hangers,
 * snapping cables, falling concrete slabs, sedan & flying coffee cup comedy gag,
 * plus aerodynamic wind-vent grating mode.
 */
export function buildAeroBridge3D(opts: AeroBridgeOpts): THREE.Group {
  const g = new THREE.Group();
  const t = opts.timeF / 30;
  const deckY = 3.2;
  const halfSpan = 10.8;
  const towerX = 5.4;
  const towerH = 6.2;
  const deckHalfW = 0.86;

  const steelRed = clearcoatPaint("#DC2626", 0.28);
  const concreteMat = getStudioMaterial("bridge_conc_v6", {
    texPrefix: "concrete_wall_001",
    color: "#CBD5E1",
    repeat: [2, 1],
    roughness: 0.78,
  });
  const asphaltMat = getStudioMaterial("bridge_asph_v6", {
    texPrefix: "asphalt_02",
    color: "#334155",
    repeat: [2, 1],
    roughness: 0.86,
  });
  const cableMat = clearcoatPaint("#94A3B8", 0.25);
  const snappedMat = neonGlow("#F43F5E", 1.5);
  const yellowStripe = neonGlow("#FACC15", 0.55);
  const windMat = neonGlow("#38BDF8", 1.45);
  windMat.transparent = true;
  windMat.opacity = 0.72;

  // 1. Concrete foundation caissons & twin Art-Deco H-frame suspension towers
  for (const sx of [-towerX, towerX]) {
    const caisson = new THREE.Mesh(bevelBox(1.5, 2.5, 2.7, 0.08), concreteMat);
    caisson.position.set(sx, 0.25, 0);
    caisson.castShadow = true;
    caisson.receiveShadow = true;
    g.add(caisson);

    for (const sz of [-deckHalfW - 0.16, deckHalfW + 0.16]) {
      const leg = new THREE.Mesh(bevelBox(0.42, towerH, 0.36, 0.04), steelRed);
      leg.position.set(sx, deckY + towerH * 0.5 - 1.75, sz);
      leg.castShadow = true;
      g.add(leg);

      // Aviation beacon light at tower crown
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 10),
        neonGlow(opts.mode === "snap" || opts.mode === "collapse" ? "#F43F5E" : "#F59E0B", 2.0)
      );
      beacon.position.set(sx, deckY + towerH - 1.65, sz);
      g.add(beacon);
    }

    // 3 horizontal cross-portal struts tying twin tower legs
    for (const sy of [deckY - 1.2, deckY + 1.85, deckY + towerH - 2.0]) {
      const brace = new THREE.Mesh(bevelBox(0.32, 0.28, deckHalfW * 2 + 0.32, 0.03), steelRed);
      brace.position.set(sx, sy, 0);
      brace.castShadow = true;
      g.add(brace);
    }
  }

  // Approach anchor piers at both bridge ends
  for (const ax of [-halfSpan, halfSpan]) {
    const abut = new THREE.Mesh(bevelBox(1.6, 5.2, 2.2, 0.06), concreteMat);
    abut.position.set(ax, 1.0, 0);
    g.add(abut);
  }

  // Aeroelastic wave helpers along center span x in [-towerX, towerX]
  const twistMax = opts.twistAmpRad ?? (opts.mode === "calm" || opts.mode === "vented_fixed" ? 0.01 : opts.mode === "ripple" ? 0.22 : 0.62);
  const heaveMax = opts.heaveAmp ?? (opts.mode === "calm" || opts.mode === "vented_fixed" ? 0.02 : opts.mode === "ripple" ? 0.26 : 0.42);
  const omega = opts.mode === "ripple" ? 4.4 : 6.2;
  const collapseF = THREE.MathUtils.clamp(opts.collapseFrac ?? 0, 0, 1);

  function evalDeckMotion(x: number): { dy: number; twist: number; broken: boolean; rotZ: number } {
    const inCenter = Math.abs(x) < towerX - 0.15;
    if (!inCenter) {
      const sideU = (halfSpan - Math.abs(x)) / (halfSpan - towerX);
      const damp = Math.max(0, Math.sin(Math.PI * sideU)) * 0.25;
      return {
        dy: damp * heaveMax * Math.sin(t * omega),
        twist: damp * twistMax * 0.35 * Math.sin(t * omega + 0.6),
        broken: false,
        rotZ: 0,
      };
    }

    const u = (x + towerX) / (2 * towerX); // 0..1 across main span
    const mode1 = Math.sin(Math.PI * u);
    const mode2 = Math.sin(Math.PI * 2 * u); // asymmetric S-wave torsion like Tacoma Narrows!

    if (opts.mode === "vented_fixed") {
      return { dy: 0.012 * mode1 * Math.sin(t * 2.5), twist: 0.015 * mode2 * Math.sin(t * 2.5), broken: false, rotZ: 0 };
    }

    if (opts.mode === "collapse" || (opts.mode === "snap" && Math.abs(x) < 3.4)) {
      const fallWeight = opts.mode === "collapse" ? collapseF : collapseF * 0.55;
      const centerFactor = Math.max(0, 1 - Math.abs(x) / 3.8);
      const dropY = fallWeight * (4.9 * centerFactor + 0.6 * mode1);
      const pitchSnap = (x >= 0 ? -1 : 1) * fallWeight * 0.72 * centerFactor;
      return {
        dy: heaveMax * mode2 * Math.sin(t * omega) * (1 - fallWeight) - dropY,
        twist: twistMax * mode2 * Math.cos(t * omega) * (1 - 0.4 * fallWeight) + (x >= 0 ? 0.38 : -0.32) * fallWeight,
        broken: fallWeight > 0.12 && Math.abs(x) < 3.4,
        rotZ: pitchSnap,
      };
    }

    return {
      dy: heaveMax * mode1 * Math.sin(t * omega * 0.85) + heaveMax * 0.45 * mode2 * Math.sin(t * omega),
      twist: twistMax * (0.45 * mode1 + 0.85 * mode2) * Math.sin(t * omega),
      broken: false,
      rotZ: 0,
    };
  }

  // 2. Main parabolic suspension cables on Z = +/- (deckHalfW + 0.16)
  const towerTopY = deckY + towerH - 1.75;
  const cableZArr = [-deckHalfW - 0.16, deckHalfW + 0.16];
  function mainCableY(x: number): number {
    if (Math.abs(x) <= towerX) {
      const u = x / towerX; // -1..1
      return THREE.MathUtils.lerp(deckY + 0.55, towerTopY, u * u);
    }
    const v = (Math.abs(x) - towerX) / (halfSpan - towerX); // 0..1
    return THREE.MathUtils.lerp(towerTopY, deckY + 0.15, v);
  }

  for (const cz of cableZArr) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 36; i++) {
      const x = THREE.MathUtils.lerp(-halfSpan, halfSpan, i / 36);
      pts.push(new THREE.Vector3(x, mainCableY(x), cz));
    }
    const mainCable = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 42, 0.065, 8, false),
      cableMat
    );
    mainCable.castShadow = true;
    g.add(mainCable);
  }

  // 3. Articulated Bridge Deck Segments + Vertical Hangers
  const numSegs = 28;
  const segLen = (halfSpan * 2) / numSegs;
  const girderMat = clearcoatPaint(opts.mode === "vented_fixed" ? "#0284C7" : "#475569", 0.3);

  for (let i = 0; i < numSegs; i++) {
    const x = -halfSpan + (i + 0.5) * segLen;
    const mot = evalDeckMotion(x);
    const segGroup = new THREE.Group();
    segGroup.position.set(x, deckY + mot.dy, 0);
    segGroup.rotation.x = mot.twist;
    segGroup.rotation.z = mot.rotZ;

    if (opts.mode === "vented_fixed") {
      // Aerodynamic twin-box open-grate deck with center & shoulder wind ventilation slots!
      for (const lz of [-0.48, 0.48]) {
        const lane = new THREE.Mesh(bevelBox(segLen * 0.96, 0.18, 0.58, 0.02), concreteMat);
        lane.position.z = lz;
        const asph = new THREE.Mesh(bevelBox(segLen * 0.95, 0.05, 0.48, 0.01), asphaltMat);
        asph.position.set(0, 0.1, lz);
        segGroup.add(lane, asph);
      }
      // Glowing cyan truss crossbeams visible across center open air slot
      const crossT = new THREE.Mesh(bevelBox(0.14, 0.14, deckHalfW * 2, 0.02), neonGlow("#38BDF8", 1.1));
      segGroup.add(crossT);
    } else {
      // Solid heavy concrete girder + asphalt slab prone to flutter
      const base = new THREE.Mesh(bevelBox(segLen * 0.96, 0.24, deckHalfW * 2, 0.025), concreteMat);
      base.castShadow = true;
      base.receiveShadow = true;
      const road = new THREE.Mesh(bevelBox(segLen * 0.95, 0.06, deckHalfW * 1.72, 0.015), asphaltMat);
      road.position.y = 0.13;
      const centerLine = new THREE.Mesh(bevelBox(segLen * 0.52, 0.02, 0.08, 0.005), yellowStripe);
      centerLine.position.y = 0.165;
      segGroup.add(base, road, centerLine);
    }

    // Side stiffening girders + guardrails
    for (const sz of [-deckHalfW + 0.06, deckHalfW - 0.06]) {
      const girder = new THREE.Mesh(bevelBox(segLen * 0.96, 0.3, 0.09, 0.015), girderMat);
      girder.position.set(0, 0.08, sz);
      segGroup.add(girder);
    }

    // Glowing fracture crack seam during snap/collapse
    if (mot.broken) {
      const glowCrack = new THREE.Mesh(bevelBox(segLen * 0.9, 0.32, 0.16, 0.02), snappedMat);
      glowCrack.position.y = 0.12;
      segGroup.add(glowCrack);
    }

    g.add(segGroup);

    // Dynamic vertical hanger cables linking main cable to twisted deck edges (or snapped dangling ropes!)
    if (Math.abs(x) > 0.3 && Math.abs(Math.abs(x) - towerX) > 0.45 && Math.abs(x) < halfSpan - 0.6) {
      for (const cz of cableZArr) {
        const topP = new THREE.Vector3(x, mainCableY(x), cz);
        const edgeOffsetZ = Math.cos(mot.twist) * cz;
        const edgeOffsetY = Math.sin(mot.twist) * cz;
        const botP = new THREE.Vector3(x, deckY + mot.dy + edgeOffsetY + 0.12, edgeOffsetZ);

        const snapZone = (opts.mode === "snap" || opts.mode === "collapse") && Math.abs(x) < 3.2;
        if (snapZone) {
          // Top stub dangling wildly from main cable
          const len = topP.y - (deckY + 0.4);
          const midSnap = new THREE.Vector3(
            x + Math.sin(t * 9 + i) * 0.45,
            topP.y - Math.max(0.6, len * 0.45),
            cz + Math.cos(t * 8 + i) * 0.3
          );
          const snapCable = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3([topP, midSnap]), 6, 0.024, 5, false),
            i % 2 === 0 ? snappedMat : cableMat
          );
          g.add(snapCable);
        } else {
          const hangPts = [topP, botP];
          const hanger = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hangPts), 4, 0.02, 5, false),
            cableMat
          );
          g.add(hanger);
        }
      }
    }
  }

  // 4. Stylized Car & Flying Coffee Gag sliding/bouncing along the deck!
  const carX = opts.flyingCoffee ? -1.4 : opts.mode === "calm" ? 1.2 : opts.mode === "vented_fixed" ? 0.8 : -1.8;
  const carMot = evalDeckMotion(carX);
  if (opts.mode !== "collapse" || collapseF < 0.75) {
    const car = new THREE.Group();
    car.position.set(carX, deckY + carMot.dy + 0.24, 0.15);
    car.rotation.x = carMot.twist;
    car.rotation.z = carMot.rotZ + (opts.mode === "ripple" || opts.mode === "flutter" ? Math.sin(t * 9) * 0.12 : 0);

    const chassis = new THREE.Mesh(bevelBox(1.15, 0.28, 0.54, 0.04), clearcoatPaint("#EF4444", 0.2));
    chassis.position.y = 0.22;
    const cabin = new THREE.Mesh(bevelBox(0.62, 0.22, 0.46, 0.04), clearcoatPaint("#E0F2FE", 0.15));
    cabin.position.set(-0.04, 0.44, 0);
    const wheelMat = clearcoatPaint("#0F172A", 0.5);
    for (const [wx, wz] of [
      [-0.36, 0.27],
      [0.36, 0.27],
      [-0.36, -0.27],
      [0.36, -0.27],
    ]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12), wheelMat);
      wh.rotation.x = Math.PI * 0.5;
      wh.position.set(wx, 0.11, wz);
      car.add(wh);
    }
    car.add(chassis, cabin);
    g.add(car);

    if (opts.flyingCoffee) {
      const flyArc = Math.sin(Math.min(1, (t % 2.4) / 2.4) * Math.PI);
      const cup = new THREE.Group();
      cup.position.set(-0.4, deckY + 1.05 + flyArc * 0.95, 0.55);
      cup.rotation.z = t * 5.2;
      cup.rotation.x = t * 3.1;
      const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.34, 16), clearcoatPaint("#F97316", 0.2));
      const cupLid = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 16), clearcoatPaint("#FFFFFF", 0.25));
      cupLid.position.y = 0.22;
      cup.add(cupBody, cupLid);
      for (let d = 0; d < 5; d++) {
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), clearcoatPaint("#78350F", 0.1));
        drop.position.set(Math.sin(d * 1.4 + t * 6) * 0.26, 0.28 + d * 0.08, Math.cos(d * 1.7) * 0.22);
        cup.add(drop);
      }
      g.add(cup);
    }
  }

  // Wind streamlines / foam rings when plunging into bay sea
  if (opts.mode === "collapse" && collapseF > 0.35) {
    const splashPhase = (collapseF - 0.35) / 0.65;
    const ringMat = neonGlow("#E0F2FE", 1.35);
    ringMat.transparent = true;
    ringMat.opacity = Math.max(0.1, 1 - splashPhase * 0.7);
    const splashRing = new THREE.Mesh(new THREE.TorusGeometry(1.2 + splashPhase * 2.8, 0.12, 8, 32), ringMat);
    splashRing.rotation.x = Math.PI * 0.5;
    splashRing.position.set(0, 0.48, 0);
    g.add(splashRing);
  }

  if (opts.scale) g.scale.setScalar(opts.scale);
  return g;
}

/**
 * Dramatic Wind-Tunnel Cross-Section Cutaway for the Studio Void physics shots:
 * - "vortex": thin solid H-deck slicing airflow into alternating top/bottom Karman vortex rings
 * - "flutter": deck pitching +/-34° in phase with glowing alternating UP/DOWN wind pulses
 * - "vented": slotted box-girder deck passing clean straight wind streamlines through center grate!
 */
export function buildWindTunnelCutaway3D(opts: {
  mode: "vortex" | "flutter" | "vented";
  timeF: number;
  scale?: number;
}): THREE.Group {
  const g = new THREE.Group();
  const t = opts.timeF / 30;

  const deckConc = getStudioMaterial("cutaway_conc", { texPrefix: "concrete_wall_001", color: "#94A3B8", roughness: 0.72 });
  const deckSteel = clearcoatPaint(opts.mode === "vented" ? "#0284C7" : "#475569", 0.28);
  const roadTop = getStudioMaterial("cutaway_asph", { texPrefix: "asphalt_02", color: "#1E293B", roughness: 0.85 });

  const twist =
    opts.mode === "flutter"
      ? Math.sin(t * 5.2) * 0.58
      : opts.mode === "vortex"
        ? Math.sin(t * 3.6) * 0.16
        : 0.01 * Math.sin(t * 2.5);

  const deckObj = new THREE.Group();
  deckObj.position.y = 0.82;
  deckObj.rotation.x = twist;

  if (opts.mode === "vented") {
    for (const lz of [-0.46, 0.46]) {
      const slab = new THREE.Mesh(bevelBox(2.2, 0.14, 0.56, 0.02), deckConc);
      slab.position.z = lz;
      const top = new THREE.Mesh(bevelBox(2.18, 0.04, 0.46, 0.01), roadTop);
      top.position.set(0, 0.09, lz);
      deckObj.add(slab, top);
    }
    const ventBar = new THREE.Mesh(bevelBox(0.18, 0.12, 1.56, 0.02), neonGlow("#22D3EE", 1.3));
    deckObj.add(ventBar);
  } else {
    // Solid wide thin box plate + deep flat side I-beam flanges that trap eddies
    const slab = new THREE.Mesh(bevelBox(2.2, 0.14, 1.55, 0.02), deckConc);
    const road = new THREE.Mesh(bevelBox(2.18, 0.05, 1.35, 0.01), roadTop);
    road.position.y = 0.09;
    const stripe = new THREE.Mesh(bevelBox(1.8, 0.02, 0.08, 0.005), neonGlow("#FACC15", 0.6));
    stripe.position.y = 0.12;
    for (const sz of [-0.74, 0.74]) {
      const sideBeam = new THREE.Mesh(bevelBox(2.2, 0.38, 0.1, 0.015), deckSteel);
      sideBeam.position.z = sz;
      deckObj.add(sideBeam);
    }
    deckObj.add(slab, road, stripe);
  }
  g.add(deckObj);

  // Incoming & trailing airflow streamlines along Z axis (wind flowing -Z -> +Z or left/right X!)
  // Wait: flowing across X axis (from Z=-1.6 -> Z=+1.6, perpendicular to bridge X!) reads clearest from camera!
  const airCyan = neonGlow("#38BDF8", 1.5);
  const vortexWarm = neonGlow("#FB7185", 1.75);
  const passGreen = neonGlow("#4ADE80", 1.55);

  if (opts.mode === "vented") {
    // Clean straight streamlines rushing ABOVE and THROUGH the open center vent slot
    for (const zOff of [-0.08, 0.08]) {
      const passZ = ((t * 1.4 + zOff * 3) % 1) * 0.4;
      const pts = [
        new THREE.Vector3(-0.35 + zOff * 1.5, 1.55, -1.35),
        new THREE.Vector3(-0.35 + zOff * 1.5, 0.85, -0.35),
        new THREE.Vector3(-0.35 + zOff * 1.5, 0.35 - passZ * 0.2, 0.75),
      ];
      const stream = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.028, 8, false), passGreen);
      g.add(stream);
    }
    for (const sx of [-0.65, 0.0, 0.65]) {
      const sPts = [
        new THREE.Vector3(sx, 1.05, -1.4),
        new THREE.Vector3(sx, 1.12, 0.0),
        new THREE.Vector3(sx, 1.05, 1.4),
      ];
      const sTube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sPts), 16, 0.022, 8, false), airCyan);
      g.add(sTube);
    }
  } else {
    // Incoming horizontal wind ribbons from z = -1.5 splitting UP & DOWN around thin flat girder
    for (const sx of [-0.55, 0.0, 0.55]) {
      const upperPts = [
        new THREE.Vector3(sx, 0.92, -1.45),
        new THREE.Vector3(sx, 1.24, -0.45),
        new THREE.Vector3(sx, 1.42 + Math.sin(t * 5 + sx) * 0.14, 0.45),
        new THREE.Vector3(sx, 1.15 - Math.cos(t * 5 + sx) * 0.16, 1.35),
      ];
      const lowerPts = [
        new THREE.Vector3(sx, 0.72, -1.45),
        new THREE.Vector3(sx, 0.42, -0.45),
        new THREE.Vector3(sx, 0.26 - Math.sin(t * 5 + sx) * 0.14, 0.45),
        new THREE.Vector3(sx, 0.54 + Math.cos(t * 5 + sx) * 0.16, 1.35),
      ];
      g.add(
        new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(upperPts), 18, 0.026, 8, false), airCyan),
        new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowerPts), 18, 0.026, 8, false), airCyan)
      );
    }

    // Alternating Karman vortex eddies on trailing leeward side (z = +0.95..+1.35)
    for (let i = 0; i < 3; i++) {
      const phase = ((t * 0.85 + i * 0.33) % 1);
      const vz = 0.85 + phase * 0.65;
      const topEddy = new THREE.Mesh(new THREE.TorusGeometry(0.14 + phase * 0.08, 0.024, 8, 20), i % 2 ? vortexWarm : airCyan);
      topEddy.rotation.y = Math.PI * 0.5;
      topEddy.rotation.x = t * 4 + i;
      topEddy.position.set(-0.4 + i * 0.4, 1.18 + Math.sin(phase * Math.PI) * 0.15, vz);
      g.add(topEddy);

      const botEddy = new THREE.Mesh(new THREE.TorusGeometry(0.13 + phase * 0.07, 0.022, 8, 20), i % 2 ? airCyan : vortexWarm);
      botEddy.rotation.y = Math.PI * 0.5;
      botEddy.rotation.x = -t * 4 - i;
      botEddy.position.set(-0.35 + i * 0.38, 0.46 - Math.sin(phase * Math.PI) * 0.14, vz + 0.12);
      g.add(botEddy);
    }

    // In flutter mode, add explicit glowing red/cyan resonant torque push arrows on front & back edges
    if (opts.mode === "flutter") {
      const pushUpFront = Math.sin(t * 5.2) >= 0;
      const makeTorqueArrow = (dirY: 1 | -1, zPos: number) => {
        const ag = new THREE.Group();
        const mat = dirY > 0 ? vortexWarm : airCyan;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.36, 10), mat);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 12), mat);
        cone.position.y = dirY * 0.25;
        if (dirY < 0) cone.rotation.x = Math.PI;
        ag.add(shaft, cone);
        ag.position.set(0.0, 0.82 + dirY * (0.38 + Math.abs(Math.sin(t * 5.2)) * 0.16), zPos);
        return ag;
      };
      g.add(makeTorqueArrow(pushUpFront ? 1 : -1, -0.78), makeTorqueArrow(pushUpFront ? -1 : 1, 0.78));
    }
  }

  if (opts.scale) g.scale.setScalar(opts.scale);
  return g;
}

/** Sweeping cyan/white translucent aerodynamic wind gust ribbons across the bridge bay. */
export function buildWindGusts3D(timeF: number, strength = 1.0): THREE.Group {
  const g = new THREE.Group();
  const mat = neonGlow("#BAE6FD", 0.9 * strength);
  mat.transparent = true;
  mat.opacity = 0.55;
  const t = timeF / 30;

  for (let i = 0; i < 6; i++) {
    const laneY = 1.4 + (i % 3) * 1.15;
    const laneX = -5.5 + i * 2.2;
    const zPhase = ((t * 2.4 + i * 0.41) % 1) * 6.0 - 4.0;
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 10; k++) {
      const u = k / 10;
      const zz = zPhase + (u - 0.5) * 3.8;
      const yy = laneY + Math.sin(u * Math.PI * 2 + t * 5 + i) * 0.14 * strength;
      pts.push(new THREE.Vector3(laneX + Math.sin(u * Math.PI + i) * 0.25, yy, zz));
    }
    const ribbon = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.025, 6, false),
      mat
    );
    g.add(ribbon);
  }
  return g;
}

