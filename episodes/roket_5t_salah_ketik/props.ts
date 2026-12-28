import * as THREE from "three";
import { clearcoatPaint, neonGlow } from "../../kit/assets/materials";
import { buildSign3D } from "../../kit/sets/diegetic";
import { bevelBox } from "../../kit/world/clutter";

function stdMat(params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) clean[k] = v;
  }
  return new THREE.MeshStandardMaterial(clean as THREE.MeshStandardMaterialParameters);
}

/**
 * 1. Ariane 5 Style Heavy Rocket + Optional Twin Boosters + Engine Exhaust + Mid-Air Explosion Fireball!
 */
export function buildArianeRocket3D(opts: {
  thrust?: number; // 0..1
  explodeFrac?: number; // 0 = intact, 0..1 = expanding fireball & snapping debris
  tiltZ?: number; // erratic veer angle in rad
  timeF?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "ariane5_rocket";
  const exp = THREE.MathUtils.clamp(opts.explodeFrac ?? 0, 0, 1);
  const thrust = THREE.MathUtils.clamp(opts.thrust ?? 1, 0, 1);
  const t = opts.timeF ?? 0;

  const whiteHull = clearcoatPaint("#F1F5F9", 0.25);
  const orangeTank = stdMat({ color: "#EA580C", roughness: 0.48, metalness: 0.14 });
  const darkRing = stdMat({ color: "#1E293B", roughness: 0.4, metalness: 0.7 });
  const boosterWhite = clearcoatPaint("#E2E8F0", 0.28);

  const body = new THREE.Group();
  body.rotation.z = opts.tiltZ ?? 0;

  if (exp < 0.78) {
    // Core stage cylinder (orange foam lower + white upper fairing)
    const coreBot = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 3.8, 22), orangeTank);
    coreBot.position.y = 2.6 + exp * 0.4;
    coreBot.rotation.z = exp * 0.35;
    const coreTop = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.66, 2.2, 22), whiteHull);
    coreTop.position.set(exp * 0.4, 5.5 + exp * 0.9, 0);
    coreTop.rotation.z = -exp * 0.55;
    const interRing = new THREE.Mesh(new THREE.CylinderGeometry(0.69, 0.69, 0.24, 22), darkRing);
    interRing.position.y = 4.42;
    const fairingCone = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.1, 22), whiteHull);
    fairingCone.position.set(exp * 0.7, 7.65 + exp * 1.4, 0);
    fairingCone.rotation.z = -exp * 0.85;
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.46, 0.75, 16), darkRing);
    nozzle.position.y = 0.42;

    body.add(coreBot, coreTop, interRing, fairingCone, nozzle);

    // Side band plaque ("ARIANE 5") painted via tiny wrap band
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.675, 0.675, 0.32, 20), clearcoatPaint("#1D4ED8", 0.2));
    band.position.y = 5.15;
    body.add(band);

    // Twin Solid Rocket Boosters (SRBs)
    for (const side of [-1, 1]) {
      const srb = new THREE.Group();
      const srbTube = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 4.9, 16), boosterWhite);
      srbTube.position.y = 2.7;
      const srbNose = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 16), orangeTank);
      srbNose.position.y = 5.55;
      const srbNoz = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.52, 12), darkRing);
      srbNoz.position.y = 0.16;
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.18), darkRing);
      strut.position.set(-side * 0.42, 3.6, 0);
      srb.add(srbTube, srbNose, srbNoz, strut);
      srb.position.set(side * (1.02 + exp * 1.9), exp * 0.4, 0);
      srb.rotation.z = side * exp * 0.9;
      body.add(srb);

      if (thrust > 0.05 && exp < 0.4) {
        const flick = 0.88 + 0.22 * Math.sin(t * 0.9 + side * 2.1);
        const plume = new THREE.Mesh(
          new THREE.ConeGeometry(0.28, 2.2 * thrust * flick, 12),
          neonGlow("#FEF08A", 1.85)
        );
        plume.rotation.x = Math.PI;
        plume.position.set(side * 1.02, -0.9 * thrust * flick, 0);
        body.add(plume);
      }
    }

    // Core Vulcain flame plume
    if (thrust > 0.05 && exp < 0.45) {
      const flick = 0.9 + 0.18 * Math.sin(t * 1.15);
      const outerFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.46, 3.1 * thrust * flick, 14),
        neonGlow("#F97316", 1.9)
      );
      outerFlame.rotation.x = Math.PI;
      outerFlame.position.y = -1.35 * thrust * flick;
      const innerFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 1.9 * thrust * flick, 12),
        neonGlow("#FFFFFF", 2.1)
      );
      innerFlame.rotation.x = Math.PI;
      innerFlame.position.y = -0.8 * thrust * flick;
      body.add(outerFlame, innerFlame);
    }
  }

  // Dramatic Multi-Shell Explosion Fireball + Shockwave Ring + Flying Shards!
  if (exp > 0.02) {
    const r = 0.9 + exp * 4.8;
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(r * 0.72, 18, 16),
      new THREE.MeshBasicMaterial({
        color: "#FFFBEB",
        transparent: true,
        opacity: Math.max(0, 1 - exp * 0.72),
      })
    );
    core.position.y = 4.2;
    const shell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r, 1),
      new THREE.MeshBasicMaterial({
        color: "#F97316",
        transparent: true,
        opacity: Math.max(0, 0.92 - exp * 0.58),
      })
    );
    shell.position.y = 4.2;
    shell.rotation.set(exp * 2.1, exp * 1.4, 0);
    const smoke = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.18, 14, 12),
      new THREE.MeshBasicMaterial({
        color: "#334155",
        transparent: true,
        opacity: Math.min(0.65, exp * 0.7),
      })
    );
    smoke.position.set(0.55 * exp, 4.7 + exp * 1.4, -0.35);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r * 1.45, 0.16, 10, 32),
      neonGlow("#FDE68A", 1.5 * Math.max(0.2, 1 - exp * 0.65))
    );
    ring.rotation.x = Math.PI * 0.42;
    ring.position.y = 4.2;

    body.add(smoke, shell, core, ring);

    // Debris metal shards flying outward deterministically
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const dist = 1.2 + exp * (4.6 + (i % 3) * 1.8);
      const shard = new THREE.Mesh(
        bevelBox(0.45, 0.75, 0.16, 0.02),
        i % 2 === 0 ? orangeTank : whiteHull
      );
      shard.position.set(
        Math.cos(ang) * dist,
        4.2 + Math.sin(ang * 1.3) * dist * 0.65,
        Math.sin(ang) * dist * 0.6
      );
      shard.rotation.set(exp * (i + 2), exp * (i * 0.8), exp * 2.5);
      body.add(shard);
    }
  }

  g.add(body);
  return g;
}

/**
 * 2. Full 360° Kourou Coastal Spaceport Launch Pad Stage (zero void edges!).
 * Concrete pad deck at y=0, tropical green jungle apron, blue Atlantic strip, red steel umbilical gantry.
 */
export function buildLaunchPadStage3D(opts: {
  rocketY?: number;
  rocketTiltZ?: number;
  thrust?: number;
  explodeFrac?: number;
  countdownLabel?: string;
  timeF?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "kourou_launch_pad";

  // Broad 360° tropical ground plane + ocean band + concrete apron
  const grass = new THREE.Mesh(
    new THREE.CircleGeometry(140, 48),
    stdMat({ color: "#365314", roughness: 0.94, metalness: 0.0 })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = -0.06;
  grass.receiveShadow = true;
  g.add(grass);

  const seaBand = new THREE.Mesh(
    new THREE.RingGeometry(48, 138, 48, 1, Math.PI * 0.05, Math.PI * 0.9),
    stdMat({ color: "#0369A1", roughness: 0.35, metalness: 0.25 })
  );
  seaBand.rotation.x = -Math.PI / 2;
  seaBand.position.y = -0.04;
  g.add(seaBand);

  const concrete = new THREE.Mesh(
    bevelBox(28, 0.36, 28, 0.1),
    stdMat({ color: "#94A3B8", roughness: 0.88, metalness: 0.04 })
  );
  concrete.position.y = -0.18;
  concrete.receiveShadow = true;
  g.add(concrete);

  // Raised concrete flame trench plinth
  const plinth = new THREE.Mesh(
    bevelBox(8.5, 0.85, 8.5, 0.12),
    stdMat({ color: "#64748B", roughness: 0.9 })
  );
  plinth.position.set(0, 0.425, -2.5);
  plinth.receiveShadow = true;
  g.add(plinth);

  const scorch = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 24),
    stdMat({ color: "#1E293B", roughness: 0.96 })
  );
  scorch.rotation.x = -Math.PI / 2;
  scorch.position.set(0, 0.86, -2.5);
  g.add(scorch);

  // Red Steel Umbilical Launch Tower (left side of pad)
  const redSteel = stdMat({ color: "#B91C1C", roughness: 0.48, metalness: 0.55 });
  const darkSteel = stdMat({ color: "#334155", roughness: 0.5, metalness: 0.65 });
  const tower = new THREE.Group();
  for (const [lx, lz] of [
    [-0.95, -0.95],
    [0.95, -0.95],
    [-0.95, 0.95],
    [0.95, 0.95],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 11.2, 0.24), redSteel);
    leg.position.set(lx, 5.6, lz);
    tower.add(leg);
  }
  for (let y = 1.4; y <= 10.6; y += 2.2) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 2.2), darkSteel);
    deck.position.set(0, y, 0);
    tower.add(deck);
  }
  // Umbilical arm reaching toward rocket
  const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.22, 0.24), darkSteel);
  arm.position.set(1.9, 5.8, 0);
  tower.add(arm);
  tower.position.set(-3.45, 0.0, -2.5);
  g.add(tower);

  // Distant lightning arrestor masts for authentic launch complex silhouette
  for (const [mx, mz] of [
    [-11, -10],
    [11, -10],
    [-12, 8],
    [12, 8],
  ]) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 14, 8), darkSteel);
    mast.position.set(mx, 7.0, mz);
    g.add(mast);
  }

  // Diegetic ground countdown scoreboard beside pad
  if (opts.countdownLabel) {
    const boardPoleL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.2, 8), darkSteel);
    boardPoleL.position.set(4.1, 1.1, 1.2);
    const boardPoleR = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.2, 8), darkSteel);
    boardPoleR.position.set(6.3, 1.1, 1.2);
    const board = buildSign3D({
      width: 3.1,
      height: 1.05,
      lines: [opts.countdownLabel, "RP 5 TRILIUN"],
      bg: "#0F172A",
      fg: opts.explodeFrac && opts.explodeFrac > 0.05 ? "#F87171" : "#FACC15",
      border: opts.explodeFrac && opts.explodeFrac > 0.05 ? "#EF4444" : "#F59E0B",
    });
    board.position.set(5.2, 2.5, 1.2);
    board.rotation.y = -0.25;
    g.add(boardPoleL, boardPoleR, board);
  }

  // Steam cloud puff ring when rocket is on or just leaving pad
  const ry = opts.rocketY ?? 0.85;
  if ((opts.thrust ?? 0) > 0.2 && ry < 6.0 && (opts.explodeFrac ?? 0) < 0.05) {
    const t = opts.timeF ?? 0;
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + t * 0.04;
      const rad = 1.8 + ((t * 0.18 + i) % 2.4);
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.95 + (i % 2) * 0.45, 10, 10),
        new THREE.MeshBasicMaterial({ color: "#F8FAFC", transparent: true, opacity: 0.45, depthWrite: false })
      );
      puff.position.set(Math.cos(ang) * rad, 0.9 + (i % 3) * 0.25, -2.5 + Math.sin(ang) * rad);
      g.add(puff);
    }
  }

  // The Ariane 5 Rocket
  const rocket = buildArianeRocket3D({
    thrust: opts.thrust ?? 1,
    explodeFrac: opts.explodeFrac ?? 0,
    tiltZ: opts.rocketTiltZ ?? 0,
    timeF: opts.timeF ?? 0,
  });
  rocket.position.set(0, ry, -2.5);
  g.add(rocket);

  // Subtle tropical treeline silhouettes around outer perimeter
  const foliage = stdMat({ color: "#14532D", roughness: 0.92 });
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2;
    const dist = 30 + (i % 3) * 6;
    const tree = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4 + (i % 3) * 0.9, 0), foliage);
    tree.position.set(Math.cos(ang) * dist, 1.4, Math.sin(ang) * dist);
    g.add(tree);
  }

  return g;
}

/**
 * 3. Mission Control Room Interior with glowing wall telemetry displays & grounded console desks.
 */
export function buildControlRoomStage3D(opts: {
  alertMode?: "normal" | "red_alarm" | "satellites";
  timeF?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "mission_control_room";
  const isRed = opts.alertMode === "red_alarm";

  const floorMat = stdMat({ color: "#1E293B", roughness: 0.72, metalness: 0.12 });
  const wallMat = stdMat({ color: "#334155", roughness: 0.84, metalness: 0.1 });
  const deskMat = stdMat({ color: "#475569", roughness: 0.45, metalness: 0.35 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(24, 0.24, 20), floorMat);
  floor.position.set(0, -0.12, 0);
  floor.receiveShadow = true;
  g.add(floor);

  const backW = new THREE.Mesh(bevelBox(18, 6.2, 0.45, 0.04), wallMat);
  backW.position.set(0, 3.1, -3.2);
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(20, 0.3, 14), stdMat({ color: "#0F172A", roughness: 0.9 }));
  ceil.position.set(0, 6.0, 2.0);
  g.add(backW, ceil);

  for (const sx of [-7.5, 7.5]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6.2, 16), wallMat);
    sw.position.set(sx, 3.1, 2.5);
    g.add(sw);
  }

  // Main giant Mission Control telemetry wall screen
  const screenLines =
    opts.alertMode === "satellites"
      ? ["4 SATELIT RISET", "ARIANE 5 • 1996", "MESIN: 100% SEHAT"]
      : isRed
        ? ["T+00:37 DETIK", "ERROR OVERFLOW!", "NOZZLE BANTING!"]
        : ["ARIANE 501", "STATUS: LAUNCH", "NILAI: RP 5 TRILIUN"];
  const mainScreen = buildSign3D({
    width: 5.4,
    height: 2.35,
    lines: screenLines,
    bg: isRed ? "#450A0A" : "#0B1628",
    fg: isRed ? "#FCA5A5" : "#38BDF8",
    border: isRed ? "#EF4444" : "#38BDF8",
  });
  mainScreen.position.set(0, 3.25, -2.88);
  g.add(mainScreen);

  // Flickering emergency warning beacon strip when red alarm active
  if (isRed) {
    const pulse = 0.65 + 0.55 * Math.abs(Math.sin((opts.timeF ?? 0) * 0.25));
    const strip = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.14, 0.14), neonGlow("#EF4444", pulse * 1.4));
    strip.position.set(0, 4.95, -2.85);
    g.add(strip);
  } else {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.1, 0.12), neonGlow("#38BDF8", 0.9));
    strip.position.set(0, 4.95, -2.85);
    g.add(strip);
  }

  // Console desk row behind the characters
  const desk = new THREE.Mesh(bevelBox(5.2, 0.92, 1.05, 0.04), deskMat);
  desk.position.set(0, 0.46, -1.2);
  const mon1 = buildSign3D({
    width: 1.5,
    height: 0.72,
    lines: isRed ? ["CRASH!", "0xFF"] : ["OK", "100%"],
    bg: isRed ? "#7F1D1D" : "#064E3B",
    fg: "#FEF08A",
    border: isRed ? "#EF4444" : "#34D399",
  });
  mon1.position.set(-1.35, 1.32, -1.18);
  const mon2 = buildSign3D({
    width: 1.5,
    height: 0.72,
    lines: isRed ? ["BACKUP", "OFFLINE"] : ["CODE V4", "COPIED"],
    bg: isRed ? "#7F1D1D" : "#1E3A8A",
    fg: "#FFFFFF",
    border: isRed ? "#F87171" : "#60A5FA",
  });
  mon2.position.set(1.35, 1.32, -1.18);
  g.add(desk, mon1, mon2);

  return g;
}

/**
 * 4. Real 3D Engineering Cutaways (dramatic_dark studio):
 * - "compare_code": ARIANE 4 (PELAN) vs ARIANE 5 (NGEBUT) reusing 1 old block of code
 * - "overflow_bucket": literal 64-BIT giant pipe overflowing a tiny 16-BIT bucket (MAX 32.767) with red spilled cubes!
 * - "dual_crash": primary + backup computers crashing together & sending garbage commands to nozzle
 */
export function buildOverflowCutaway3D(opts: {
  mode: "compare_code" | "overflow_bucket" | "dual_crash";
  u?: number; // 0..1 progress
  timeF?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "ariane_overflow_cutaway";
  const u = THREE.MathUtils.clamp(opts.u ?? 0.5, 0, 1);
  const t = opts.timeF ?? 0;

  const base = new THREE.Mesh(
    bevelBox(11.4, 0.32, 5.0, 0.06),
    stdMat({ color: "#0F172A", roughness: 0.65, metalness: 0.3 })
  );
  base.position.set(0, -0.16, 0);
  g.add(base);

  if (opts.mode === "compare_code") {
    const leftCard = buildSign3D({
      width: 3.4,
      height: 1.5,
      lines: ["ARIANE 4", "TERBANG PELAN", "AMAN (< 32.767)"],
      bg: "#064E3B",
      fg: "#A7F3D0",
      border: "#34D399",
    });
    leftCard.position.set(-2.3, 3.6, 0.1);
    const rightCard = buildSign3D({
      width: 3.4,
      height: 1.5,
      lines: ["ARIANE 5", "NGEBUT GILA!", "MELAMPAUI BATAS"],
      bg: "#7F1D1D",
      fg: "#FEF08A",
      border: "#EF4444",
    });
    rightCard.position.set(2.3, 3.6, 0.1);
    const bot = buildSign3D({
      width: 6.2,
      height: 1.0,
      lines: ["BUKAN TYPO HURUF", "1 BLOK KODE LAMA DISALIN!"],
      bg: "#1E293B",
      fg: "#38BDF8",
      border: "#38BDF8",
    });
    bot.position.set(0, 1.35, 0.15);
    // Glowing animated copy arrow from left to right
    const arrow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 1.35, 10),
      neonGlow("#FACC15", 1.8)
    );
    arrow.rotation.z = Math.PI / 2;
    arrow.position.set(Math.sin(t * 0.18) * 0.25, 3.6, 0.25);
    g.add(leftCard, rightCard, bot, arrow);
    return g;
  }

  if (opts.mode === "overflow_bucket") {
    // Giant wide glowing 64-BIT pipe on top left pouring into tiny 16-BIT bucket below!
    const pipeMat = stdMat({ color: "#38BDF8", roughness: 0.25, metalness: 0.65, emissive: "#0284C7", emissiveIntensity: 0.35 });
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 3.8, 20), pipeMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(-2.35, 4.35, 0);
    g.add(pipe);

    const pipeLabel = buildSign3D({
      width: 3.6,
      height: 0.85,
      lines: ["DATA 64-BIT", "KECEPATAN BESAR"],
      bg: "#0C4A6E",
      fg: "#E0F2FE",
      border: "#38BDF8",
    });
    pipeLabel.position.set(-2.2, 6.05, 0.1);
    g.add(pipeLabel);

    // Tiny 16-bit metallic bucket ("MAX 32.767")
    const bucketMat = stdMat({ color: "#64748B", roughness: 0.35, metalness: 0.78 });
    const bBottom = new THREE.Mesh(bevelBox(2.2, 0.18, 2.2, 0.03), bucketMat);
    bBottom.position.set(1.6, 0.12, 0);
    const bWallL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.55, 2.2), bucketMat);
    bWallL.position.set(0.58, 0.9, 0);
    const bWallR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.55, 2.2), bucketMat);
    bWallR.position.set(2.62, 0.9, 0);
    const bWallBack = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.55, 0.16), bucketMat);
    bWallBack.position.set(1.6, 0.9, -1.02);
    g.add(bBottom, bWallL, bWallR, bWallBack);

    const bucketLabel = buildSign3D({
      width: 3.5,
      height: 0.88,
      lines: ["KOTAK 16-BIT", "MAX 32.767"],
      bg: "#7F1D1D",
      fg: "#FEF08A",
      border: "#EF4444",
    });
    bucketLabel.position.set(1.6, 2.35, 1.05);
    g.add(bucketLabel);

    // Glowing molten orange liquid rising + overflowing cubes spilling outward!
    const fillH = Math.min(1.55, 0.45 + u * 1.45);
    const fluid = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, fillH, 1.9),
      neonGlow("#F97316", 1.25)
    );
    fluid.position.set(1.6, 0.18 + fillH * 0.5, 0);
    g.add(fluid);

    // Pouring stream cubes falling from pipe into bucket
    for (let i = 0; i < 6; i++) {
      const p = (t * 0.06 + i / 6) % 1;
      const cube = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.45, 0.45),
        neonGlow(i % 2 === 0 ? "#FACC15" : "#38BDF8", 1.8)
      );
      cube.position.set(-0.2 + p * 1.7, 4.3 - p * 3.0, Math.sin(i + t * 0.1) * 0.25);
      cube.rotation.set(t * 0.05 + i, t * 0.08, 0);
      g.add(cube);
    }

    // Spilled RED overflow cubes bouncing onto studio floor
    for (let i = 0; i < 12; i++) {
      const spread = (i - 5.5) * 0.52;
      const bounce = Math.abs(Math.sin(t * 0.16 + i)) * (0.2 + 0.9 * u);
      const spill = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.36, 0.36),
        neonGlow("#EF4444", 1.65)
      );
      spill.position.set(1.6 + spread * 0.85, 0.2 + bounce * (0.4 + (i % 3) * 0.4), 0.75 + Math.cos(i * 1.7) * 0.8);
      spill.rotation.set(i + t * 0.06, i * 0.5, 0);
      g.add(spill);
    }
    return g;
  }

  // mode === "dual_crash": Primary + Backup Computer Boxes both red CRASH sending chaotic zig-zag arrows!
  const c1 = buildSign3D({
    width: 3.3,
    height: 1.45,
    lines: ["KOMPUTER UTAMA", "CRASH!"],
    bg: "#7F1D1D",
    fg: "#FEE2E2",
    border: "#EF4444",
  });
  c1.position.set(-2.2, 4.05, 0.1);
  const c2 = buildSign3D({
    width: 3.3,
    height: 1.45,
    lines: ["CADANGAN", "CRASH!"],
    bg: "#7F1D1D",
    fg: "#FEE2E2",
    border: "#EF4444",
  });
  c2.position.set(2.2, 4.05, 0.1);
  const botSign = buildSign3D({
    width: 5.2,
    height: 1.1,
    lines: ["DATA ACAK KE KEMUDI", "ROKET BANTING LIAR!"],
    bg: "#450A0A",
    fg: "#FACC15",
    border: "#F97316",
  });
  botSign.position.set(0, 1.35, 0.15);

  // Diagonal glowing red spark conduits from both crashed boxes down to nozzle command
  for (const sx of [-2.0, 2.0]) {
    const curve = new THREE.LineCurve3(new THREE.Vector3(sx, 3.25, 0.1), new THREE.Vector3(0, 1.95, 0.15));
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 4, 0.09, 6, false),
      neonGlow("#EF4444", 1.5 + 0.5 * Math.sin(t * 0.35))
    );
    g.add(tube);
  }
  g.add(c1, c2, botSign);
  return g;
}
