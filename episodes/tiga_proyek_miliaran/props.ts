import * as THREE from "three";
import { getGameTexture } from "../../kit/sets/glb";
import { clearcoatPaint, getStudioMaterial, neonGlow } from "../../kit/assets/materials";
import { bevelBox } from "../../kit/world/clutter";
import { buildScoreboard3D, buildSign3D } from "../../kit/sets/diegetic";

/** Helper to avoid undefined texture/map warnings when building standard PBR materials. */
function stdMat(params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) clean[k] = v;
  }
  return new THREE.MeshStandardMaterial(clean as THREE.MeshStandardMaterialParameters);
}

/**
 * 1. London Eastcheap Street Stage (Walkie-Talkie ground plaza + sidewalk + shopfront + fried egg gag).
 * Floor surface sits at y = 0.0.
 */
export function buildEastcheapStreetStage3D(opts: {
  hotspotIntensity?: number; // 0..1
  eggOn?: boolean;
  smokeT?: number;
  barricadeOn?: boolean;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "eastcheap_street_stage";

  const asphDiff = getGameTexture("asphalt_02_diff", [10, 6]);
  const asphMat = stdMat({
    color: "#364152",
    map: asphDiff,
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.14,
  });
  const sidewalkDiff = getGameTexture("concrete_wall_001_diff", [8, 4]);
  const sidewalkMat = stdMat({
    color: "#94A3B8",
    map: sidewalkDiff,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.15,
  });
  const brickMat = getStudioMaterial("london_brick_v1", {
    texPrefix: "red_brick_03",
    color: "#9A3412",
    repeat: [4, 2],
    roughness: 0.86,
  });
  const darkMetal = stdMat({ color: "#1E293B", roughness: 0.4, metalness: 0.72 });

  // Broad asphalt road & distant London floor
  const road = new THREE.Mesh(new THREE.BoxGeometry(58, 0.2, 42), asphMat);
  road.position.set(0, -0.1, 0);
  road.receiveShadow = true;
  g.add(road);

  // Foreground sidewalk curb on north/left side (z = 2.6 .. 9.0) + opposite shop sidewalk (z = -8.5 .. -2.5)
  const frontWalk = new THREE.Mesh(bevelBox(36, 0.18, 5.5, 0.03), sidewalkMat);
  frontWalk.position.set(0, -0.02, 5.3);
  frontWalk.receiveShadow = true;
  const shopWalk = new THREE.Mesh(bevelBox(36, 0.18, 6.2, 0.03), sidewalkMat);
  shopWalk.position.set(0, -0.02, -5.6);
  shopWalk.receiveShadow = true;
  g.add(frontWalk, shopWalk);

  // Dashed lane markings along Eastcheap road
  const yellowMat = neonGlow("#FACC15", 0.35);
  for (let x = -14; x <= 14; x += 3.2) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.02, 0.16), yellowMat);
    dash.position.set(x, 0.012, 0.0);
    g.add(dash);
  }

  // Opposite London brick shopfront row behind Jaguar (z = -7.8)
  const shopWall = new THREE.Mesh(bevelBox(18, 5.4, 2.2, 0.06), brickMat);
  shopWall.position.set(0, 2.7, -8.2);
  shopWall.castShadow = true;
  shopWall.receiveShadow = true;
  g.add(shopWall);

  // Flanking London city buildings left & right so zero empty grey horizon void!
  const flankSpecs = [
    { x: -16.5, w: 12.5, h: 12.5, z: -9.5, c: "#334155" },
    { x: -27.5, w: 10.5, h: 17.0, z: -12.0, c: "#1E293B" },
    { x: 16.5, w: 12.5, h: 14.0, z: -9.5, c: "#475569" },
    { x: 27.5, w: 10.5, h: 18.5, z: -12.0, c: "#1E293B" },
    { x: -19.0, w: 12.0, h: 10.5, z: 14.5, c: "#334155" },
    { x: 19.0, w: 12.0, h: 11.5, z: 14.5, c: "#475569" },
  ];
  const litWinMat = neonGlow("#FDE68A", 0.35);
  for (const b of flankSpecs) {
    const bMesh = new THREE.Mesh(bevelBox(b.w, b.h, 6.5, 0.08), stdMat({ color: b.c, roughness: 0.78 }));
    bMesh.position.set(b.x, b.h * 0.5, b.z);
    g.add(bMesh);
    for (let ry = 2.6; ry < b.h - 1.5; ry += 2.6) {
      for (let rx = -b.w * 0.34; rx <= b.w * 0.34; rx += 2.8) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 0.14), (Math.round(rx + ry) % 3 === 0) ? litWinMat : darkMetal);
        w.position.set(b.x + rx, ry, b.z + (b.z < 0 ? 3.28 : -3.28));
        g.add(w);
      }
    }
  }

  // Street lamps along Eastcheap curb for depth & warm-cool contrast
  for (const lx of [-8.2, 8.2]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.6, 8), darkMetal);
    pole.position.set(lx, 2.3, -3.1);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), neonGlow("#FEF08A", 1.1));
    bulb.position.set(lx, 4.7, -3.1);
    g.add(pole, bulb);
  }

  // Shop awning (striped warm red/cream) + doorway
  const awningMat = clearcoatPaint("#B91C1C", 0.25);
  const awning = new THREE.Mesh(bevelBox(7.2, 0.16, 1.8, 0.04), awningMat);
  awning.position.set(-2.2, 3.05, -6.4);
  awning.rotation.x = 0.22;
  awning.castShadow = true;
  g.add(awning);

  const glassMat = stdMat({ color: "#1E3A5F", roughness: 0.12, metalness: 0.6 });
  for (const wx of [-4.2, -0.2, 3.8]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.9, 0.12), glassMat);
    win.position.set(wx, 1.65, -7.06);
    g.add(win);
  }

  const shopSign = buildSign3D({
    width: 3.1,
    height: 0.62,
    lines: ["EASTCHEAP", "LONDON"],
    bg: "#171C29",
    fg: "#FACC15",
    border: "#F59E0B",
  });
  shopSign.position.set(-2.2, 3.72, -6.95);
  g.add(shopSign);

  // Scorched doormat in front of shop entrance
  const hot = THREE.MathUtils.clamp(opts.hotspotIntensity ?? 0, 0, 1);
  const matColor = new THREE.Color("#78350F").lerp(new THREE.Color("#1C1917"), hot);
  const doormat = new THREE.Mesh(bevelBox(1.5, 0.04, 0.9, 0.015), stdMat({ color: matColor, roughness: 0.95 }));
  doormat.position.set(-2.2, 0.09, -4.6);
  g.add(doormat);

  // Intense focused solar hotspot puddle on Eastcheap street around the parked Jaguar
  if (hot > 0.03) {
    const glowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#FFAA11").lerp(new THREE.Color("#FF4D00"), hot * 0.5),
      transparent: true,
      opacity: 0.28 + 0.42 * hot,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const puddle = new THREE.Mesh(new THREE.CircleGeometry(3.4 * (0.7 + 0.3 * hot), 36), glowMat);
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.set(0.5, 0.025, -1.3);
    g.add(puddle);

    const core = new THREE.Mesh(
      new THREE.CircleGeometry(1.55, 28),
      new THREE.MeshBasicMaterial({
        color: "#FFF6CC",
        transparent: true,
        opacity: 0.26 * hot,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    core.rotation.x = -Math.PI / 2;
    core.position.set(0.5, 0.03, -1.3);
    g.add(core);

    // Rising translucent comic smoke puffs from doormat / car
    const st = opts.smokeT ?? 0;
    for (let i = 0; i < 6; i++) {
      const p = ((st * 0.4 + i / 6) % 1);
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.18 + p * 0.34, 10, 10),
        new THREE.MeshBasicMaterial({ color: "#CBD5E1", transparent: true, opacity: (1 - p) * 0.42 * hot, depthWrite: false })
      );
      puff.position.set(
        -2.2 + Math.sin(st * 1.4 + i) * 0.25,
        0.2 + p * 1.9,
        -4.55 + Math.cos(st + i) * 0.12
      );
      g.add(puff);
    }
  }

  // Oversized frying pan + sizzling egg gag placed clearly in foreground next to Jaguar!
  if (opts.eggOn) {
    const pan = new THREE.Group();
    const panBody = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.48, 0.11, 22), darkMetal);
    panBody.position.y = 0.09;
    const handle = new THREE.Mesh(bevelBox(0.78, 0.075, 0.12, 0.02), stdMat({ color: "#991B1B", roughness: 0.48 }));
    handle.position.set(0.84, 0.12, 0);
    const white = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.41, 0.04, 20), stdMat({ color: "#FEFCE8", roughness: 0.42 }));
    white.position.set(-0.02, 0.16, 0.01);
    const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), clearcoatPaint("#F59E0B", 0.12));
    yolk.scale.set(1, 0.55, 1);
    yolk.position.set(-0.02, 0.2, 0.01);
    pan.add(panBody, handle, white, yolk);
    pan.position.set(1.55, 0, 1.05);
    pan.rotation.y = -0.35;
    g.add(pan);
  }

  // Temporary barricade with steel poles grounded solidly to y=0 & fixed spacing typo!
  if (opts.barricadeOn) {
    const barMat = clearcoatPaint("#F59E0B", 0.25);
    for (const bx of [-1.45, 1.95]) {
      const stand = new THREE.Mesh(bevelBox(1.35, 0.92, 0.14, 0.02), darkMetal);
      stand.position.set(bx, 0.46, 1.45);
      const stripe = new THREE.Mesh(bevelBox(1.32, 0.22, 0.16, 0.01), barMat);
      stripe.position.set(bx, 0.72, 1.45);
      g.add(stand, stripe);
    }
    for (const px of [-0.72, 1.22]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.95, 10), darkMetal);
      pole.position.set(px, 0.975, 1.45);
      g.add(pole);
    }
    const closedSign = buildSign3D({
      width: 2.35,
      height: 0.68,
      lines: ["PARKIR TUTUP", "ZONA PANGGANG"],
      bg: "#7F1D1D",
      fg: "#FEF08A",
      border: "#FACC15",
    });
    closedSign.position.set(0.25, 1.72, 1.45);
    g.add(closedSign);
  }

  return g;
}

/**
 * 2. Iconic 20 Fenchurch Street ("Walkie-Talkie") Concave Glass Skyscraper.
 * Flared wider at the top with curved inward-bowing reflective south facade & optional brise-soleil fins.
 */
export function buildWalkieTalkieTower3D(opts: {
  finsOn?: boolean;
  sunBeamIntensity?: number; // 0..1
  timeF?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "walkie_talkie_tower";

  const glassMat = stdMat({
    color: "#38BDF8",
    emissive: "#0EA5E9",
    emissiveIntensity: 0.18 + (opts.sunBeamIntensity ?? 0) * 0.65,
    roughness: 0.08,
    metalness: 0.88,
  });
  const frameMat = stdMat({ color: "#1E293B", roughness: 0.36, metalness: 0.75 });
  const finMat = stdMat({ color: "#E2E8F0", roughness: 0.32, metalness: 0.82 });
  const coreMat = stdMat({ color: "#0F172A", roughness: 0.55, metalness: 0.4 });

  const tiers = 16;
  const totalH = 21.0;
  const baseW = 7.4;

  // Build vertically stacked flared slices forming the concave inward-bowing south facade
  for (let i = 0; i < tiers; i++) {
    const u = i / (tiers - 1);
    const y = 0.8 + u * totalH;
    const w = baseW * (1 + 0.38 * Math.pow(u, 1.15)); // flared top wider than base
    const curveBack = Math.sin(u * Math.PI) * 1.35; // concave inward pocket
    const h = totalH / tiers + 0.08;

    // Curved 5-segment horizontal facade strip bowing inward in X as well
    const segs = 5;
    for (let s = 0; s < segs; s++) {
      const su = s / (segs - 1) - 0.5; // -0.5 .. 0.5
      const x = su * w;
      const zCurve = -curveBack + Math.pow(su * 2, 2) * 0.85;
      const segW = w / segs + 0.14;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(segW, h - 0.16, 0.25), glassMat);
      panel.position.set(x, y, zCurve);
      panel.rotation.y = -su * 0.55;
      g.add(panel);

      // Horizontal steel mullion
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.04, 0.16, 0.32), frameMat);
      mullion.position.set(x, y - h * 0.45, zCurve + 0.04);
      mullion.rotation.y = -su * 0.55;
      g.add(mullion);

      // Optional permanent horizontal brise-soleil aluminum sunshade fins!
      if (opts.finsOn && i >= 2 && i <= tiers - 2) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.04, 0.12, 0.85), finMat);
        fin.position.set(x, y, zCurve + 0.44);
        fin.rotation.y = -su * 0.55;
        fin.rotation.x = 0.18;
        g.add(fin);
      }
    }

    // Thick structural backing slab behind facade
    const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3.8), coreMat);
    back.position.set(0, y, -2.5 - curveBack * 0.5);
    back.castShadow = true;
    g.add(back);
  }

  // Iconic glass Sky Garden crown cap
  const crown = new THREE.Mesh(bevelBox(baseW * 1.42, 1.15, 4.6, 0.18), frameMat);
  crown.position.set(0, totalH + 1.5, -1.7);
  g.add(crown);

  // Volumetric-style crisp slim converging golden beams shooting cleanly behind Jaguar roof
  const beamInt = THREE.MathUtils.clamp(opts.sunBeamIntensity ?? 0, 0, 1);
  if (beamInt > 0.04 && !opts.finsOn) {
    const pulse = 0.88 + 0.12 * Math.sin((opts.timeF ?? 0) * 0.18);
    const beamMat = new THREE.MeshBasicMaterial({
      color: "#FFD166",
      transparent: true,
      opacity: 0.18 * beamInt * pulse,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const rays: Array<[[number, number, number], [number, number, number]]> = [
      [[-3.6, 15.0, -0.4], [0.5, 0.8, 12.2]],
      [[0.0, 16.5, -0.9], [0.5, 0.8, 12.2]],
      [[3.6, 15.0, -0.4], [0.5, 0.8, 12.2]],
    ];
    for (const [p0, p1] of rays) {
      const curve = new THREE.LineCurve3(new THREE.Vector3(...p0), new THREE.Vector3(...p1));
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.22, 8, false), beamMat);
      g.add(mesh);
    }
  }

  return g;
}

/**
 * 3. Black Jaguar XJ Sedan with melting wing mirror & drooping hood panels!
 */
export function buildJaguarCar3D(opts: { meltFrac?: number; smokeT?: number }): THREE.Group {
  const g = new THREE.Group();
  g.name = "jaguar_xj_car";
  const melt = THREE.MathUtils.clamp(opts.meltFrac ?? 0, 0, 1);

  const bodyMat = clearcoatPaint("#0F172A", 0.18);
  const chromeMat = stdMat({ color: "#E2E8F0", roughness: 0.16, metalness: 0.92 });
  const glassMat = stdMat({ color: "#1E3A5F", roughness: 0.08, metalness: 0.78 });
  const tireMat = stdMat({ color: "#18181B", roughness: 0.92, metalness: 0.02 });
  const headMat = neonGlow("#FEF08A", 1.25);
  const tailMat = neonGlow("#EF4444", 1.2);
  const meltedTrimMat = stdMat({
    color: new THREE.Color("#1E293B").lerp(new THREE.Color("#7C2D12"), melt * 0.7),
    roughness: 0.35 + melt * 0.3,
    metalness: 0.4,
  });

  // Main chassis & greenhouse cabin
  const lower = new THREE.Mesh(bevelBox(4.35, 0.68, 1.82, 0.12), bodyMat);
  lower.position.set(0, 0.62, 0);
  lower.castShadow = true;
  lower.receiveShadow = true;
  g.add(lower);

  const cabin = new THREE.Mesh(bevelBox(2.35, 0.56, 1.56, 0.14), bodyMat);
  cabin.position.set(-0.22, 1.16, 0);
  cabin.castShadow = true;
  g.add(cabin);

  // Side windows + windshield
  const wind = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 1.38), glassMat);
  wind.position.set(0.95, 1.13, 0);
  wind.rotation.z = -0.52;
  const sideW = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.36, 1.6), glassMat);
  sideW.position.set(-0.22, 1.15, 0);
  g.add(wind, sideW);

  // Chrome grill + Jaguar emblem + headlights
  const grill = new THREE.Mesh(bevelBox(0.1, 0.24, 0.78, 0.02), chromeMat);
  grill.position.set(2.18, 0.56, 0);
  g.add(grill);
  for (const hz of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(bevelBox(0.12, 0.16, 0.34, 0.02), headMat);
    hl.position.set(2.16, 0.66, hz);
    const tl = new THREE.Mesh(bevelBox(0.1, 0.16, 0.36, 0.02), tailMat);
    tl.position.set(-2.17, 0.66, hz);
    g.add(hl, tl);
  }

  // Wheels
  for (const wx of [-1.32, 1.34]) {
    for (const wz of [-0.88, 0.88]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 18), tireMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.36, wz);
      wheel.castShadow = true;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.26, 14), chromeMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(wx, 0.36, wz);
      g.add(wheel, rim);
    }
  }

  // DRAMATIC MELTING side wing mirror (oversized glossy sagging housing + glowing orange plastic drip pool!)
  const mirrorG = new THREE.Group();
  mirrorG.position.set(0.65, 0.96, 0.96);
  mirrorG.rotation.x = melt * 0.95;
  mirrorG.rotation.z = -melt * 0.45;
  const housing = new THREE.Mesh(bevelBox(0.42, 0.24 * (1 + melt * 0.65), 0.36, 0.06), meltedTrimMat);
  housing.position.set(0, -melt * 0.18, 0.18);
  mirrorG.add(housing);
  if (melt > 0.15) {
    for (let d = 0; d < 4; d++) {
      const dripLen = (0.28 + d * 0.15) * melt;
      const drip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.018, dripLen, 8), meltedTrimMat);
      drip.position.set(-0.12 + d * 0.08, -0.22 * melt - dripLen * 0.45, 0.24);
      mirrorG.add(drip);
    }
    const puddle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32 * melt, 0.38 * melt, 0.03, 14),
      stdMat({ color: "#9A3412", roughness: 0.25, metalness: 0.45, emissive: "#EA580C", emissiveIntensity: 0.35 })
    );
    puddle.position.set(0.65, 0.02, 1.25);
    g.add(puddle);
  }
  g.add(mirrorG);

  // Heat-warped orange glowing scorched roof/hood patch when melting
  if (melt > 0.1) {
    const warpPatch = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.035, 0.9),
      new THREE.MeshBasicMaterial({ color: "#FF6B00", transparent: true, opacity: 0.45 * melt })
    );
    warpPatch.position.set(1.42, 0.98, 0.15);
    g.add(warpPatch);

    const st = opts.smokeT ?? 0;
    for (let i = 0; i < 5; i++) {
      const p = (st * 0.55 + i / 5) % 1;
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.14 + p * 0.28, 10, 10),
        new THREE.MeshBasicMaterial({ color: "#E2E8F0", transparent: true, opacity: (1 - p) * 0.55 * melt, depthWrite: false })
      );
      puff.position.set(0.65 + Math.sin(st * 2 + i) * 0.16, 1.05 + p * 1.45, 1.02);
      g.add(puff);
    }
  }

  return g;
}

/**
 * 4. Optical Cutaway Diagram: Flat Glass Wall (spreading parallel rays) vs Concave Parabolic Facade (117°C hotspot!)
 */
export function buildSolarRayCutaway3D(opts: { timeF: number; showFins?: boolean }): THREE.Group {
  const g = new THREE.Group();
  g.name = "solar_ray_cutaway";

  const darkBase = stdMat({ color: "#0F172A", roughness: 0.55, metalness: 0.35 });
  const glassMat = stdMat({ color: "#38BDF8", emissive: "#0284C7", emissiveIntensity: 0.5, roughness: 0.1, metalness: 0.85 });
  const finMat = stdMat({ color: "#F8FAFC", roughness: 0.3, metalness: 0.7 });
  const rayYellow = neonGlow("#FACC15", 1.8);
  const rayHot = neonGlow("#FF4D00", 2.2);

  // Pedestal base slab
  const base = new THREE.Mesh(bevelBox(11.6, 0.32, 5.2, 0.06), darkBase);
  base.position.set(0, -0.16, 0);
  g.add(base);

  // LEFT SIDE: Flat wall -> parallel reflected rays (safe, scattered)
  const flatWall = new THREE.Mesh(bevelBox(0.28, 4.2, 2.2, 0.03), glassMat);
  flatWall.position.set(-4.2, 2.2, 0);
  g.add(flatWall);

  const flatSign = buildSign3D({ width: 2.2, height: 0.55, lines: ["KACA DATAR", "MENYEBAR"], bg: "#0F172A", fg: "#38BDF8", border: "#38BDF8" });
  flatSign.position.set(-3.2, 4.85, 0);
  g.add(flatSign);

  const animU = ((opts.timeF ?? 0) * 0.04) % 1;
  for (let i = 0; i < 4; i++) {
    const ry = 0.9 + i * 0.9;
    const hitPt = new THREE.Vector3(-4.05, ry, 0);
    const inPt = new THREE.Vector3(-1.3, ry + 1.35, 0);
    const outPt = new THREE.Vector3(-1.2, ry - 0.65, 0);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(inPt, hitPt), 4, 0.045, 6, false), rayYellow));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(hitPt, outPt), 4, 0.045, 6, false), rayYellow));
    // Photon pulse dot
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), neonGlow("#FFFFFF", 2.0));
    dot.position.lerpVectors(hitPt, outPt, animU);
    g.add(dot);
  }

  // RIGHT SIDE: Concave Parabolic Facade -> ALL rays converge into 117°C hotspot!
  const focusPt = new THREE.Vector3(4.35, 0.55, 0);
  for (let i = 0; i < 9; i++) {
    const u = i / 8 - 0.5; // -0.5 .. 0.5
    const y = 2.3 + u * 3.8;
    const x = 1.15 - (1 - 4 * u * u) * 0.55; // concave inward arc
    const seg = new THREE.Mesh(bevelBox(0.24, 0.52, 2.2, 0.02), glassMat);
    seg.position.set(x, y, 0);
    seg.rotation.z = u * 0.58;
    g.add(seg);

    if (opts.showFins) {
      const fin = new THREE.Mesh(bevelBox(0.55, 0.09, 2.24, 0.01), finMat);
      fin.position.set(x + 0.34, y, 0);
      g.add(fin);
    }

    if (i % 2 === 0 || i === 4) {
      const hitPt = new THREE.Vector3(x + 0.14, y, 0);
      const inPt = new THREE.Vector3(x + 2.4, y + 1.15, 0);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(inPt, hitPt), 4, 0.045, 6, false), rayYellow));
      const targetPt = opts.showFins
        ? new THREE.Vector3(x + 2.6, y + (i - 4) * 0.45, 0) // diffused!
        : focusPt;
      const outMat = opts.showFins ? neonGlow("#38BDF8", 1.5) : rayHot;
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(hitPt, targetPt), 6, opts.showFins ? 0.04 : 0.075, 6, false), outMat));

      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), neonGlow(opts.showFins ? "#BAE6FD" : "#FFF6CC", 2.2));
      dot.position.lerpVectors(hitPt, targetPt, animU);
      g.add(dot);
    }
  }

  if (!opts.showFins) {
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.45 + 0.08 * Math.sin(opts.timeF * 0.25), 18, 18), rayHot);
    core.position.copy(focusPt);
    g.add(core);

    const hotBoard = buildScoreboard3D({
      width: 2.35,
      height: 1.25,
      title: "TITIK FOKUS",
      value: "117°C",
      bg: "#3B0712",
      border: "#F97316",
      valueColor: "#FACC15",
    });
    hotBoard.position.set(4.5, 1.1, -1.7);
    g.add(hotBoard);
  } else {
    const safeBoard = buildScoreboard3D({
      width: 2.35,
      height: 1.25,
      title: "BRISE-SOLEIL",
      value: "AMAN",
      bg: "#0B2E26",
      border: "#10B981",
      valueColor: "#4FE38A",
    });
    safeBoard.position.set(4.5, 1.1, -1.7);
    g.add(safeBoard);
  }

  const concSign = buildSign3D({
    width: 2.45,
    height: 0.55,
    lines: opts.showFins ? ["SIRIP PENEDUH", "TERPENCAR"] : ["CERMIN CEKUNG", "PARABOLA"],
    bg: "#1F0A0A",
    fg: opts.showFins ? "#4FE38A" : "#FDBA74",
    border: opts.showFins ? "#10B981" : "#F97316",
  });
  concSign.position.set(2.0, 4.85, 0);
  g.add(concSign);

  return g;
}

/**
 * 5. N357 Jelsum Singing Road (Friesland, Netherlands 2018) with musical rumble strips,
 * roadside Dutch brick cottage, speeding car, sound wave rings & asphalt milling scraper!
 */
export function buildSingingRoadStage3D(opts: {
  timeF: number;
  scraping?: boolean;
  carSpeed?: number; // 1 = normal, 1.8 = speeding remix!
  nightMode?: boolean;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "singing_road_stage";
  const t = opts.timeF / 30;
  const spd = opts.carSpeed ?? 1.0;

  const grassMat = stdMat({ color: opts.nightMode ? "#1A3224" : "#3E6624", roughness: 0.95 });
  const asphMat = stdMat({
    color: "#334155",
    map: getGameTexture("asphalt_02_diff", [12, 3]),
    roughness: 0.88,
  });
  const brickMat = stdMat({ color: "#9A3412", roughness: 0.85 });
  const roofMat = stdMat({ color: "#451A03", roughness: 0.82 });
  const fenceMat = stdMat({ color: opts.nightMode ? "#64748B" : "#E2E8F0", roughness: 0.82 });
  const hedgeMat = stdMat({ color: opts.nightMode ? "#14532D" : "#15803D", roughness: 0.9 });

  // Flat Friesland meadow
  const meadow = new THREE.Mesh(new THREE.BoxGeometry(64, 0.2, 44), grassMat);
  meadow.position.set(0, -0.1, 0);
  meadow.receiveShadow = true;
  g.add(meadow);

  // Roadside Dutch white wooden fence & green hedgerow bushes/trees to break up flat ground!
  for (let fx = -16; fx <= 16; fx += 2.6) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.14), fenceMat);
    post.position.set(fx, 0.45, -4.35);
    g.add(post);
    if (fx < 15.5) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.08), fenceMat);
      rail.position.set(fx + 1.3, 0.72, -4.35);
      g.add(rail);
    }
    if (Math.abs(fx) > 4.2 && Math.round(fx) % 5 === 0) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), hedgeMat);
      bush.position.set(fx, 0.75, -5.8);
      g.add(bush);
    }
  }
  for (const tx of [-12.5, -7.8, 7.6, 12.8]) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 2.2, 8), stdMat({ color: "#5C3A21", roughness: 0.9 }));
    trunk.position.set(tx, 1.1, -8.5);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(1.75, 12, 10), hedgeMat);
    crown.position.set(tx, 3.1, -8.5);
    g.add(trunk, crown);
  }

  // Asphalt highway strip running along X
  const road = new THREE.Mesh(new THREE.BoxGeometry(62, 0.08, 7.6), asphMat);
  road.position.set(0, 0.01, 0);
  road.receiveShadow = true;
  g.add(road);

  // Painted musical rumble strips (close-spaced = high notes, wide-spaced = low notes)
  const stripMat = neonGlow("#FACC15", 0.55);
  const stripXs: number[] = [];
  let cx = -11.5;
  for (let i = 0; i < 24; i++) {
    stripXs.push(cx);
    // Alternate tighter & wider intervals representing melody notes!
    cx += i % 8 < 4 ? 0.62 : 1.08;
  }
  const scrapeCut = opts.scraping ? -4 + ((t * 1.4) % 16) : -99;
  for (const sx of stripXs) {
    if (opts.scraping && sx < scrapeCut) continue; // scraped clean!
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 2.2), stripMat);
    bar.position.set(sx, 0.068, 1.4);
    g.add(bar);
  }

  // Dutch roadside cottage right beside the highway (z = -6.8)
  const house = new THREE.Group();
  const walls = new THREE.Mesh(bevelBox(5.2, 3.1, 4.0, 0.05), brickMat);
  walls.position.y = 1.55;
  walls.castShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.0, 2.1, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 4.15;
  const pulseRed = opts.nightMode ? 0.5 + 0.5 * Math.sin(t * 9.0) : 0.0;
  const winMat = neonGlow(pulseRed > 0.3 ? "#FB7185" : "#FDE68A", 0.9 + pulseRed * 1.3);
  for (const wx of [-1.25, 1.25]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 0.12), winMat);
    win.position.set(wx, 1.85, 2.02);
    house.add(win);
  }
  house.add(walls, roof);
  house.position.set(0.0, 0, -6.9);
  g.add(house);

  // Speeding sign brought cleanly inside frame: "N357 JELSUM / 60 KM/H"
  const sign = buildSign3D({
    width: 2.15,
    height: 0.78,
    lines: ["N357 JELSUM", "60 KM/H"],
    bg: "#1D4ED8",
    fg: "#FFFFFF",
    border: "#FFFFFF",
  });
  sign.position.set(-4.35, 2.25, -3.95);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.25, 8), stdMat({ color: "#94A3B8", metalness: 0.7 }));
  pole.position.set(-4.35, 1.05, -3.95);
  g.add(sign, pole);

  // Keep car squarely visible across [-4.8 .. +4.8] so it never flies off-screen!
  const carX = -4.2 + (((t * 2.6 * spd) % 9.2));
  const car = new THREE.Group();
  const cBody = new THREE.Mesh(bevelBox(3.4, 0.65, 1.65, 0.1), clearcoatPaint("#2563EB", 0.2));
  cBody.position.y = 0.58;
  const cTop = new THREE.Mesh(bevelBox(1.85, 0.52, 1.4, 0.12), clearcoatPaint("#1D4ED8", 0.2));
  cTop.position.set(-0.2, 1.08, 0);
  const headL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.42), neonGlow("#FEF08A", 1.8));
  headL.position.set(1.7, 0.62, 0.48);
  const headR = headL.clone();
  headR.position.z = -0.48;
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 1.2), neonGlow("#EF4444", 1.6));
  tail.position.set(-1.7, 0.64, 0);
  car.add(cBody, cTop, headL, headR, tail);
  for (const wx of [-1.05, 1.05]) {
    for (const wz of [-0.82, 0.82]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 14), stdMat({ color: "#09090B", roughness: 0.9 }));
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.32, wz);
      car.add(w);
    }
  }
  car.position.set(carX, 0.05, 1.4);
  if (!opts.scraping) {
    g.add(car);
    // Concentric acoustic wave rings expanding straight out of the tires toward the Dutch cottage!
    for (let r = 0; r < 4; r++) {
      const phase = ((t * 1.8 * spd + r / 4) % 1);
      const rad = 0.55 + phase * 6.5;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(rad, 0.075, 8, 32),
        new THREE.MeshBasicMaterial({
          color: r % 2 === 0 ? "#FB7185" : "#FACC15",
          transparent: true,
          opacity: (1 - phase) * 0.9,
        })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(carX, 0.18 + phase * 1.2, 1.4);
      g.add(ring);
    }
  } else {
    // Detailed yellow asphalt milling scraper truck (cab + windshield + headlights + beacon + front drum + sparks!)
    const truck = new THREE.Group();
    const chassis = new THREE.Mesh(bevelBox(4.3, 0.45, 2.05, 0.05), stdMat({ color: "#1E293B", roughness: 0.65, metalness: 0.5 }));
    chassis.position.set(0, 0.55, 0);
    const engine = new THREE.Mesh(bevelBox(2.55, 1.15, 1.95, 0.08), clearcoatPaint("#F59E0B", 0.25));
    engine.position.set(-0.75, 1.32, 0);
    const cab = new THREE.Mesh(bevelBox(1.55, 1.35, 1.9, 0.08), clearcoatPaint("#FACC15", 0.25));
    cab.position.set(1.15, 1.45, 0);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 1.62), stdMat({ color: "#0EA5E9", roughness: 0.12, metalness: 0.72 }));
    wind.position.set(1.9, 1.66, 0);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.3, 8), stdMat({ color: "#475569", metalness: 0.85 }));
    exhaust.position.set(-0.1, 2.25, 0.88);
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 10), neonGlow("#FF6B00", 2.0));
    beacon.position.set(1.15, 2.26, 0);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.36), neonGlow("#FEF08A", 1.8));
    hl.position.set(2.15, 0.72, 0.66);
    const hl2 = hl.clone();
    hl2.position.z = -0.66;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 2.25, 16), stdMat({ color: "#64748B", metalness: 0.82, roughness: 0.35 }));
    drum.rotation.x = Math.PI / 2;
    drum.position.set(2.0, 0.46, 0);
    truck.add(chassis, engine, cab, wind, exhaust, beacon, hl, hl2, drum);
    for (const wx of [-1.25, 0.85]) {
      for (const wz of [-0.96, 0.96]) {
        const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.32, 14), stdMat({ color: "#09090B", roughness: 0.92 }));
        tw.rotation.x = Math.PI / 2;
        tw.position.set(wx, 0.42, wz);
        truck.add(tw);
      }
    }
    // Flying sparks / peeled asphalt chips behind the milling drum!
    for (let s = 0; s < 8; s++) {
      const sp = (t * 4 + s * 0.13) % 1;
      const chip = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.11, 0.11),
        neonGlow(s % 2 === 0 ? "#FACC15" : "#FB923C", 2.0)
      );
      chip.position.set(2.0 - sp * 1.4, 0.2 + Math.sin(sp * Math.PI) * 0.95, (s % 3 - 1) * 0.55);
      truck.add(chip);
    }
    truck.position.set(THREE.MathUtils.clamp(scrapeCut, -4.5, 4.5), 0.04, 1.4);
    g.add(truck);
  }

  return g;
}

/**
 * 6. Acoustic Rumble Strip Cutaway: Macro Tire hitting close vs wide ridges -> high vs low pitch sine wave!
 */
export function buildRumbleCutaway3D(opts: { timeF: number }): THREE.Group {
  const g = new THREE.Group();
  g.name = "rumble_cutaway";
  const t = opts.timeF / 30;

  const base = new THREE.Mesh(bevelBox(11.4, 0.4, 4.4, 0.05), stdMat({ color: "#1E293B", roughness: 0.75 }));
  base.position.set(0, -0.2, 0);
  g.add(base);

  const barMat = neonGlow("#FACC15", 0.9);
  // Left half: close spacing -> HIGH pitch cyan waveform
  for (let i = 0; i < 8; i++) {
    const b = new THREE.Mesh(bevelBox(0.18, 0.16, 2.6, 0.02), barMat);
    b.position.set(-4.8 + i * 0.48, 0.08, 0);
    g.add(b);
  }
  // Right half: wide spacing -> LOW pitch amber waveform
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(bevelBox(0.22, 0.16, 2.6, 0.02), barMat);
    b.position.set(1.2 + i * 1.15, 0.08, 0);
    g.add(b);
  }

  // Rolling rubber tire oscillating vertically over the strips
  const tx = ((t * 3.8) % 9.8) - 4.9;
  const freq = tx < 0 ? 18 : 7.5;
  const ty = 0.88 + Math.abs(Math.sin(t * freq)) * 0.08;
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.7, 24), stdMat({ color: "#09090B", roughness: 0.88 }));
  tire.rotation.x = Math.PI / 2;
  tire.rotation.z = -t * 5.0;
  tire.position.set(tx, ty, 0);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.74, 14), stdMat({ color: "#CBD5E1", metalness: 0.85, roughness: 0.25 }));
  rim.rotation.x = Math.PI / 2;
  rim.position.set(tx, ty, 0);
  g.add(tire, rim);

  // Floating 3D Sine waves (high frequency left, low frequency right)
  const hiPts: THREE.Vector3[] = [];
  const loPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    hiPts.push(new THREE.Vector3(-4.9 + u * 3.8, 3.0 + Math.sin(u * 30 - t * 14) * 0.48, -0.5));
    loPts.push(new THREE.Vector3(1.1 + u * 3.8, 3.0 + Math.sin(u * 11 - t * 8) * 0.48, -0.5));
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hiPts), 48, 0.075, 8, false), neonGlow("#38BDF8", 1.8)));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loPts), 48, 0.075, 8, false), neonGlow("#FB7185", 1.8)));

  const s1 = buildSign3D({ width: 2.3, height: 0.56, lines: ["RAPAT", "NADA TINGGI"], bg: "#0B192C", fg: "#38BDF8", border: "#38BDF8" });
  s1.position.set(-3.0, 4.35, -0.5);
  const s2 = buildSign3D({ width: 2.3, height: 0.56, lines: ["RENGGANG", "NADA RENDAH"], bg: "#2C0B16", fg: "#FB7185", border: "#FB7185" });
  s2.position.set(3.0, 4.35, -0.5);
  g.add(s1, s2);

  return g;
}

/**
 * 7. London Millennium Bridge (2000) swaying laterally over the River Thames + crowd phase sync + 91 dampers!
 */
export function buildMillenniumBridge3D(opts: {
  timeF: number;
  swayAmp?: number;
  syncFrac?: number; // 0 = random out-of-step, 1 = fully synchronized!
  dampersOn?: boolean;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "millennium_bridge";
  const t = opts.timeF / 30;
  const amp = opts.dampersOn ? 0.025 : (opts.swayAmp ?? 0.58);
  const swayZ = Math.sin(t * 4.4) * amp;

  const steelMat = stdMat({ color: "#CBD5E1", roughness: 0.28, metalness: 0.85 });
  const darkDeck = stdMat({ color: "#475569", roughness: 0.72, metalness: 0.35 });
  const damperMat = neonGlow("#10B981", 1.4);

  // Twin Y-shaped riverside piers (static anchored in River Thames!) + stone embankments & London skyline!
  const bankMat = stdMat({ color: "#334155", roughness: 0.88 });
  const cityMat = stdMat({ color: "#1E293B", roughness: 0.82 });
  for (const bx of [-14.2, 14.2]) {
    const bank = new THREE.Mesh(bevelBox(10.0, 3.6, 26.0, 0.12), bankMat);
    bank.position.set(bx, 0.9, 0);
    g.add(bank);
  }
  // Distant north embankment + St. Paul's Cathedral silhouette behind Millennium Bridge
  const farWall = new THREE.Mesh(new THREE.BoxGeometry(58, 2.6, 3.0), bankMat);
  farWall.position.set(0, 0.6, -13.5);
  g.add(farWall);
  const skylineBlocks = [
    { x: -16, w: 6.5, h: 9.5 }, { x: -9.5, w: 5.5, h: 12.0 },
    { x: 9.5, w: 5.8, h: 13.5 }, { x: 16.5, w: 7.0, h: 8.5 },
  ];
  for (const sb of skylineBlocks) {
    const bm = new THREE.Mesh(bevelBox(sb.w, sb.h, 4.5, 0.08), cityMat);
    bm.position.set(sb.x, 1.8 + sb.h * 0.5, -17.5);
    g.add(bm);
  }
  // St. Paul's iconic dome silhouette centered behind the bridge!
  const stBase = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.8, 5.2), stdMat({ color: "#334155", roughness: 0.8 }));
  stBase.position.set(0, 4.2, -18.5);
  const stDrum = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.45, 2.4, 20), stdMat({ color: "#475569", roughness: 0.78 }));
  stDrum.position.set(0, 7.6, -18.5);
  const stDome = new THREE.Mesh(new THREE.SphereGeometry(2.35, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), stdMat({ color: "#64748B", roughness: 0.65, metalness: 0.35 }));
  stDome.position.set(0, 8.75, -18.5);
  const stSpire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.7, 10), neonGlow("#FDE68A", 0.75));
  stSpire.position.set(0, 11.75, -18.5);
  g.add(stBase, stDrum, stDome, stSpire);

  for (const px of [-5.2, 5.2]) {
    const base = new THREE.Mesh(bevelBox(1.2, 2.4, 2.4, 0.08), bankMat);
    base.position.set(px, 0.2, 0);
    g.add(base);
    for (const sz of [-1, 1]) {
      const arm = new THREE.Mesh(bevelBox(0.32, 3.2, 0.28, 0.04), steelMat);
      arm.position.set(px, 2.2, sz * 1.15);
      arm.rotation.x = sz * 0.42;
      g.add(arm);
    }
  }

  // Swaying slender bridge deck + stylized @RicksClips-style walkers locked to sway frequency!
  const deckGroup = new THREE.Group();
  deckGroup.position.set(0, 2.65, swayZ);

  const deck = new THREE.Mesh(bevelBox(21.0, 0.24, 2.7, 0.04), darkDeck);
  deck.castShadow = true;
  deck.receiveShadow = true;
  deckGroup.add(deck);

  for (const rz of [-1.25, 1.25]) {
    const rail = new THREE.Mesh(bevelBox(21.0, 0.08, 0.08, 0.015), steelMat);
    rail.position.set(0, 0.85, rz);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 21.0, 10), steelMat);
    cable.rotation.z = Math.PI / 2;
    cable.position.set(0, 0.16, rz * 1.18);
    deckGroup.add(rail, cable);
  }

  const sync = THREE.MathUtils.clamp(opts.syncFrac ?? 0, 0, 1);
  const coatCols = ["#F97316", "#38BDF8", "#EAB308", "#10B981", "#EC4899"];
  const inkMat = stdMat({ color: "#23141A", roughness: 0.9 });
  for (let i = 0; i < 14; i++) {
    const px = -6.8 + i * 1.05;
    const pz = (i % 3 - 1) * 0.62;
    const rndPhase = i * 2.17;
    const bob = Math.sin(t * 4.4 * (sync > 0.5 ? 1 : 1.05) + rndPhase * (1 - sync)) * 0.08;
    const lean = Math.sin(t * 4.4 + rndPhase * (1 - sync)) * 0.22 * (0.3 + 0.7 * sync);
    const p = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.42, 4, 8), clearcoatPaint(coatCols[i % coatCols.length], 0.25));
    torso.position.y = 0.68;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), stdMat({ color: "#FEF9F6", roughness: 0.75 }));
    head.position.y = 1.2;
    // Expressive cartoon dot eyes, mouth & thin stick arms/legs matching channel register!
    for (const ex of [-0.075, 0.075]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), inkMat);
      eye.position.set(ex, 1.23, 0.215);
      p.add(eye);
    }
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.02), inkMat);
    mouth.position.set(0, 1.13, 0.22);
    for (const lx of [-0.1, 0.1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.44, 6), inkMat);
      leg.position.set(lx, 0.22, 0);
      leg.rotation.x = Math.sin(t * 4.4 + rndPhase * (1 - sync)) * (lx > 0 ? 0.35 : -0.35);
      p.add(leg);
    }
    for (const ax of [-0.21, 0.21]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.4, 6), inkMat);
      arm.position.set(ax, 0.72, 0);
      arm.rotation.z = ax > 0 ? -0.35 : 0.35;
      p.add(arm);
    }
    p.add(torso, head, mouth);
    p.position.set(px, 0.12 + Math.abs(bob), pz);
    p.rotation.x = lean;
    deckGroup.add(p);
  }

  // BOLD visible emerald hydraulic damper array + diagonal struts underneath deck!
  if (opts.dampersOn) {
    for (let dx = -7.5; dx <= 7.5; dx += 1.5) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.9, 12), damperMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(dx, -0.48, 0);
      const strutL = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.4, 8), neonGlow("#34D399", 1.2));
      strutL.position.set(dx, -0.58, -0.78);
      strutL.rotation.x = 0.72;
      const strutR = strutL.clone();
      strutR.position.z = 0.78;
      strutR.rotation.x = -0.72;
      deckGroup.add(pod, strutL, strutR);
    }
    const dBoard = buildScoreboard3D({
      width: 2.8,
      height: 1.4,
      title: "RETROFIT £5M",
      value: "91",
      bg: "#052E16",
      border: "#10B981",
      valueColor: "#4FE38A",
    });
    dBoard.position.set(0, 4.3, -2.5);
    g.add(dBoard);
  }

  g.add(deckGroup);
  return g;
}

/**
 * 8. Recap Trio Pedestal Stage on Studio Void (tie-back ending for all 3+ blunders!).
 */
export function buildTrioRecapStage3D(opts: { timeF: number }): THREE.Group {
  const g = new THREE.Group();
  g.name = "trio_recap_stage";
  const t = opts.timeF / 30;

  // Sleek illuminated dark studio floor disc so nothing floats in black void!
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(14.5, 14.5, 0.16, 48),
    stdMat({ color: "#151D30", roughness: 0.65, metalness: 0.25 })
  );
  floor.position.set(0, -0.08, -0.5);
  floor.receiveShadow = true;
  const floorRing = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.06, 8, 64), neonGlow("#38BDF8", 0.9));
  floorRing.rotation.x = Math.PI / 2;
  floorRing.position.set(0, 0.02, -0.8);
  g.add(floor, floorRing);

  const pedMat = stdMat({ color: "#1E293B", roughness: 0.42, metalness: 0.58 });
  const ringMats = ["#F97316", "#38BDF8", "#FACC15"];
  const labels = ["117°C", "FLUTTER", "€80K"];

  for (let i = 0; i < 3; i++) {
    const px = (i - 1) * 3.85;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.48, 1.05, 24), pedMat);
    ped.position.set(px, 0.525, -1.2);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.065, 8, 32), neonGlow(ringMats[i], 1.7));
    halo.rotation.x = Math.PI / 2;
    halo.position.set(px, 1.06, -1.2);
    g.add(ped, halo);

    const lbl = buildSign3D({ width: 1.95, height: 0.54, lines: [labels[i]], bg: "#0F172A", fg: ringMats[i], border: ringMats[i] });
    lbl.position.set(px, 0.52, 0.28);
    g.add(lbl);
  }

  // Icon 1: Flared concave Walkie-Talkie mini tower + orange beam!
  const tGroup = new THREE.Group();
  const baseBox = new THREE.Mesh(bevelBox(0.95, 1.15, 0.65, 0.05), stdMat({ color: "#0284C7", metalness: 0.85, roughness: 0.14 }));
  const topBox = new THREE.Mesh(bevelBox(1.32, 1.25, 0.68, 0.06), stdMat({ color: "#38BDF8", metalness: 0.85, roughness: 0.12 }));
  topBox.position.y = 1.05;
  const miniBeam = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.45, 10), neonGlow("#FF6B00", 1.9));
  miniBeam.position.set(0.45, 0.25, 0.55);
  miniBeam.rotation.z = 0.65;
  tGroup.add(baseBox, topBox, miniBeam);
  tGroup.position.set(-3.85, 1.95 + Math.sin(t * 2.2) * 0.08, -1.2);
  tGroup.rotation.y = Math.sin(t * 0.8) * 0.35;
  g.add(tGroup);

  // Icon 2: Twin-tower miniature red Tacoma suspension bridge twisting dynamically!
  const bGroup = new THREE.Group();
  const redMat = clearcoatPaint("#DC2626", 0.25);
  for (const tx of [-0.95, 0.95]) {
    const leg = new THREE.Mesh(bevelBox(0.16, 1.5, 0.55, 0.02), redMat);
    leg.position.set(tx, 0.55, 0);
    bGroup.add(leg);
  }
  const miniDeck = new THREE.Mesh(bevelBox(2.55, 0.18, 0.72, 0.03), stdMat({ color: "#CBD5E1", roughness: 0.4 }));
  miniDeck.position.y = 0.35;
  miniDeck.rotation.x = Math.sin(t * 4.5) * 0.52;
  bGroup.add(miniDeck);
  bGroup.position.set(0, 1.75, -1.2);
  g.add(bGroup);

  // Icon 3: Musical asphalt road + bold yellow rumble strips + miniature blue car!
  const rGroup = new THREE.Group();
  const rBase = new THREE.Mesh(bevelBox(2.4, 0.18, 1.35, 0.03), stdMat({ color: "#334155" }));
  rGroup.add(rBase);
  for (let k = -3; k <= 3; k++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 1.15), neonGlow("#FACC15", 1.35));
    bar.position.set(k * 0.28, 0.13, 0);
    rGroup.add(bar);
  }
  const miniCar = new THREE.Mesh(bevelBox(0.68, 0.32, 0.38, 0.05), clearcoatPaint("#2563EB", 0.2));
  miniCar.position.set(Math.sin(t * 2.5) * 0.7, 0.32, 0);
  rGroup.add(miniCar);
  rGroup.position.set(3.85, 2.0 + Math.sin(t * 2.2 + 1) * 0.08, -1.2);
  rGroup.rotation.y = Math.sin(t * 0.7) * 0.3;
  g.add(rGroup);

  return g;
}

/**
 * 9. Museum-grade Wind Tunnel Studio Backdrop for Tacoma Narrows Cutaway (adds floor + labels + frame).
 */
export function buildWindTunnelDuctFrame3D(opts: { vented: boolean }): THREE.Group {
  const g = new THREE.Group();
  g.name = "wind_tunnel_frame";
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.24, 12),
    stdMat({ color: "#151D30", roughness: 0.68, metalness: 0.22 })
  );
  floor.position.set(0, -0.12, 0);
  g.add(floor);
  const sign = buildSign3D({
    width: 3.6,
    height: 0.85,
    lines: opts.vented ? ["RANGKA TERBUKA", "ANGIN LOLOS"] : ["PELAT PADAT", "FLUTTER TORSI!"],
    bg: opts.vented ? "#052E16" : "#3B0712",
    fg: opts.vented ? "#4FE38A" : "#FDA4AF",
    border: opts.vented ? "#10B981" : "#F43F5E",
  });
  sign.position.set(0, 5.2, -1.8);
  g.add(sign);
  return g;
}
