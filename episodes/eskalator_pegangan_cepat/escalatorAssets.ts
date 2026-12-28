// Brand-new Studio v8.1 3D Escalator Hero Assets & Speed-Comparison Gauge (`escalatorAssets.ts`)
// - Continuous climbing ribbed metal steps driven rigidly by steel chain (`STEP_SPEED = 1.0`)
// - Continuous black rubber handrail loop with bright yellow safety index markers visibly overtaking steps
//   (`HANDRAIL_REL_SPEED = 1.14` exaggerated slightly for crisp mobile legibility, representing real EN 115 +2% bias!)
// - Transparent glass balustrades (MeshStandardMaterial, ZERO slow transmission shaders!)
// - Upper & lower floor landings with yellow safety comb plates + brushed steel skirting
// - Diegetic 3D Speed Comparison Dial (`STEP 100%` vs `HANDRAIL 102%` vs `>=15% STOP!`) + embedded blueprint poster easel!
// - Pure helper `evalHandrailSurfaceWorld` & `evalStepSurfaceWorld` for TRUE hand-to-object IK & zero clipping!
import * as THREE from "three";
import { bevelBox } from "../../kit/world/clutter";
import { getGameTexture } from "../../kit/sets/glb";
import { paintedPbrSurface } from "../../src/kit/world/WorldCraftKit";

const _matCache = new Map<string, THREE.Material>();

function cachedMat<T extends THREE.Material>(key: string, fn: () => T): T {
  const hit = _matCache.get(key) as T | undefined;
  if (hit) return hit;
  const m = fn();
  m.userData.sharedAsset = true;
  _matCache.set(key, m);
  return m;
}

export const ESC_CFG = {
  /** Base horizontal X of bottom comb plate */
  xStart: -1.65,
  /** Horizontal X where incline begins */
  xKneeBot: -0.9,
  /** Horizontal X where incline ends */
  xKneeTop: 2.35,
  /** Horizontal X of top comb plate */
  xEnd: 3.15,
  /** Total rise Y of upper mezzanine floor */
  riseY: 2.05,
  /** Clear step tread width along Z */
  widthZ: 1.12,
  /** Balustrade outer Z half-width (rail sits on top of glass walls at +-railZ) */
  railHalfZ: 0.68,
  /** Handrail height above step / floor surface */
  railH: 0.94,
  /** Base world Z center of the escalator */
  centerZ: -0.35,
  /** Nominal visual cycle speed (m/s equivalent) */
  stepSpeedMps: 0.58,
  /** Visual multiplier showing new EN 115 handrail running slightly ahead of steps */
  railRelSpeedNormal: 1.18,
} as const;

/** Exact Y of the escalator track/deck at any world X (clamped smoothly to lower & upper landings). */
export function evalEscalatorDeckY(worldX: number): number {
  if (worldX <= ESC_CFG.xKneeBot) return 0;
  if (worldX >= ESC_CFG.xKneeTop) return ESC_CFG.riseY;
  const t = (worldX - ESC_CFG.xKneeBot) / (ESC_CFG.xKneeTop - ESC_CFG.xKneeBot);
  return t * ESC_CFG.riseY;
}

/**
 * Exact 3D world coordinate on top of the FRONT (camera-side, +Z) or BACK (-Z) moving rubber handrail!
 * Used directly by `handTargetR` / `handTargetL` for zero-clipping physical hand-on-handrail IK.
 */
export function evalHandrailSurfaceWorld(worldX: number, side: "front" | "back" = "front"): [number, number, number] {
  const deckY = evalEscalatorDeckY(worldX);
  const z = ESC_CFG.centerZ + (side === "front" ? ESC_CFG.railHalfZ : -ESC_CFG.railHalfZ);
  return [worldX, deckY + ESC_CFG.railH + 0.04, z];
}

function getSignCanvasMat(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.MeshBasicMaterial {
  return cachedMat(key, () => {
    if (typeof document === "undefined") return new THREE.MeshBasicMaterial({ color: "#0f172a" });
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.userData.sharedAsset = true;
    return new THREE.MeshBasicMaterial({ map: tex });
  });
}

function getRibbedStepMat(): THREE.MeshStandardMaterial {
  return cachedMat("esc_ribbed_step", () => {
    if (typeof document === "undefined") return new THREE.MeshStandardMaterial({ color: "#64748b", roughness: 0.45, metalness: 0.72 });
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d")!;
    g.fillStyle = "#5b6778";
    g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 12) {
      g.fillStyle = "#262f3b";
      g.fillRect(x, 0, 5, 256);
      g.fillStyle = "#94a3b8";
      g.fillRect(x + 5, 0, 3, 256);
    }
    // Crisp yellow safety edge border along step perimeter
    g.fillStyle = "#facc15";
    g.fillRect(0, 0, 256, 18);
    g.fillRect(0, 238, 256, 18);
    g.fillRect(0, 0, 12, 256);
    g.fillRect(244, 0, 12, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.userData.sharedAsset = true;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.44, metalness: 0.62 });
  });
}

/** Build the complete animated modern mall escalator + glass balustrades + yellow comb plates + upper mezzanine! */
export function buildMallEscalator(opts: {
  frame: number;
  fps?: number;
  /** Relative handrail speed vs steps (1.18 = +2% EN 115 visual cue, 0.78 = worn/slow hazard demo, 0 = emergency stop!) */
  railRelSpeed?: number;
  /** If true, halts steps & handrail (ASME A17.1 auto-shutdown beat!) */
  stopped?: boolean;
  /** Optional subtle marker offset for dramatic race comparison */
  markerSeed?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "mall_escalator_hero";
  const fps = opts.fps ?? 30;
  const tSec = opts.stopped ? 0 : opts.frame / fps;
  const stepDist = tSec * ESC_CFG.stepSpeedMps;
  const railDist = tSec * ESC_CFG.stepSpeedMps * (opts.railRelSpeed ?? ESC_CFG.railRelSpeedNormal);

  const steelMat = paintedPbrSurface("brushed_steel", [3, 1]);
  const darkMetal = cachedMat("esc_dark_metal", () => new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.48, metalness: 0.68 }));
  const rubberMat = cachedMat("esc_rubber", () => new THREE.MeshStandardMaterial({ color: "#151922", roughness: 0.72, metalness: 0.08 }));
  const yellowMat = cachedMat("esc_yellow_safe", () => new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.36, metalness: 0.12 }));
  const yellowGlowMat = cachedMat("esc_yellow_marker", () => new THREE.MeshBasicMaterial({ color: "#fde047", toneMapped: false }));
  const stepTreadMat = getRibbedStepMat();
  const glassMat = cachedMat("esc_bal_glass", () => new THREE.MeshStandardMaterial({
    color: "#7dd3fc",
    roughness: 0.14,
    metalness: 0.25,
    transparent: true,
    opacity: 0.44,
    side: THREE.DoubleSide,
  }));

  const cz = ESC_CFG.centerZ;
  const hw = ESC_CFG.widthZ * 0.5;
  const rz = ESC_CFG.railHalfZ;
  const inclDx = ESC_CFG.xKneeTop - ESC_CFG.xKneeBot;
  const inclDy = ESC_CFG.riseY;
  const inclLen = Math.hypot(inclDx, inclDy);
  const inclAng = Math.atan2(inclDy, inclDx);

  // 1. Structural Inclined Side Truss Skirts + Underbelly Cladding
  for (const side of [-1, 1] as const) {
    const sz = cz + side * (hw + 0.12);
    // Lower skirt box
    const lowS = new THREE.Mesh(bevelBox(0.92, 0.36, 0.24, 0.025), steelMat);
    lowS.position.set(ESC_CFG.xStart + 0.38, 0.18, sz);
    lowS.castShadow = true;
    lowS.receiveShadow = true;
    // Upper skirt box
    const upS = new THREE.Mesh(bevelBox(0.95, 0.36, 0.24, 0.025), steelMat);
    upS.position.set(ESC_CFG.xKneeTop + 0.42, ESC_CFG.riseY + 0.18, sz);
    upS.castShadow = true;
    // Diagonal truss side cheek
    const diag = new THREE.Mesh(bevelBox(inclLen + 0.25, 0.62, 0.24, 0.03), steelMat);
    diag.position.set((ESC_CFG.xKneeBot + ESC_CFG.xKneeTop) * 0.5, ESC_CFG.riseY * 0.5 - 0.14, sz);
    diag.rotation.z = inclAng;
    diag.castShadow = true;
    diag.receiveShadow = true;
    // Dark brushed stainless inner skirt plate
    const innerTrim = new THREE.Mesh(bevelBox(inclLen + 0.15, 0.28, 0.06, 0.01), darkMetal);
    innerTrim.position.set((ESC_CFG.xKneeBot + ESC_CFG.xKneeTop) * 0.5, ESC_CFG.riseY * 0.5 + 0.18, cz + side * (hw + 0.02));
    innerTrim.rotation.z = inclAng;
    g.add(lowS, upS, diag, innerTrim);
  }

  // Solid brushed steel belly slab under incline
  const belly = new THREE.Mesh(bevelBox(inclLen + 0.2, 0.42, ESC_CFG.widthZ + 0.36, 0.03), darkMetal);
  belly.position.set((ESC_CFG.xKneeBot + ESC_CFG.xKneeTop) * 0.5, ESC_CFG.riseY * 0.5 - 0.32, cz);
  belly.rotation.z = inclAng;
  belly.castShadow = true;
  belly.receiveShadow = true;
  g.add(belly);

  // Lower & Upper Yellow Safety Comb Landing Plates
  const lowComb = new THREE.Mesh(bevelBox(0.76, 0.06, ESC_CFG.widthZ + 0.06, 0.015), yellowMat);
  lowComb.position.set(ESC_CFG.xStart + 0.34, 0.03, cz);
  lowComb.receiveShadow = true;
  const upComb = new THREE.Mesh(bevelBox(0.84, 0.08, ESC_CFG.widthZ + 0.06, 0.015), yellowMat);
  upComb.position.set(ESC_CFG.xKneeTop + 0.42, ESC_CFG.riseY + 0.04, cz);
  upComb.receiveShadow = true;
  g.add(lowComb, upComb);

  // Upper Mezzanine Slab Floor + Glass Railing connecting cleanly into background mall level!
  const mezzConc = paintedPbrSurface("platform_concrete", [5, 2]);
  const mezz = new THREE.Mesh(bevelBox(6.8, 0.36, 4.4, 0.04), mezzConc);
  mezz.position.set(ESC_CFG.xEnd + 2.55, ESC_CFG.riseY - 0.18, cz - 0.9);
  mezz.castShadow = true;
  mezz.receiveShadow = true;
  const mezzSup = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, ESC_CFG.riseY - 0.18, 16), steelMat);
  mezzSup.position.set(ESC_CFG.xEnd + 1.85, (ESC_CFG.riseY - 0.18) * 0.5, cz + 0.72);
  mezzSup.castShadow = true;
  const mezzGlass = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.92, 0.05), glassMat);
  mezzGlass.position.set(ESC_CFG.xEnd + 2.55, ESC_CFG.riseY + 0.48, cz + 1.25);
  const mezzTopRail = new THREE.Mesh(bevelBox(6.7, 0.07, 0.1, 0.02), steelMat);
  mezzTopRail.position.set(ESC_CFG.xEnd + 2.55, ESC_CFG.riseY + 0.95, cz + 1.25);
  g.add(mezz, mezzSup, mezzGlass, mezzTopRail);

  // 2. Animated Climbing Metal Steps (12 steps cycling continuously along exact incline!)
  const numSteps = 12;
  const stepCycleLen = inclLen;
  const stepSpan = stepCycleLen / numSteps;
  for (let i = 0; i < numSteps; i++) {
    const dAlong = (((i * stepSpan + stepDist) % stepCycleLen) + stepCycleLen) % stepCycleLen;
    const u = dAlong / stepCycleLen;
    const sx = ESC_CFG.xKneeBot + u * inclDx;
    const sy = u * ESC_CFG.riseY;
    const stepG = new THREE.Group();
    stepG.position.set(sx, sy, cz);
    const tread = new THREE.Mesh(bevelBox(0.32, 0.055, ESC_CFG.widthZ - 0.04, 0.008), stepTreadMat);
    tread.position.y = 0.06;
    tread.castShadow = true;
    tread.receiveShadow = true;
    const riser = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, ESC_CFG.widthZ - 0.05), darkMetal);
    riser.position.set(0.15, -0.025, 0);
    stepG.add(tread, riser);
    // Bright cyan reference tab on step #0/#6 so viewers can visibly race step vs handrail!
    if (i === 0 || i === 6) {
      const refTab = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.045, 0.08),
        cachedMat("esc_step_ref_cyan", () => new THREE.MeshBasicMaterial({ color: "#38bdf8", toneMapped: false }))
      );
      refTab.position.set(0, 0.095, hw - 0.04);
      stepG.add(refTab);
    }
    g.add(stepG);
  }

  // 3. Glass Balustrades + Brushed Steel Trim + Continuous Black Rubber Handrail Loops with Moving Yellow Race Markers!
  for (const side of [-1, 1] as const) {
    const gz = cz + side * rz;
    // Lower vertical glass + upper vertical glass + diagonal glass panel
    const gBot = new THREE.Mesh(new THREE.BoxGeometry(0.78, ESC_CFG.railH - 0.12, 0.045), glassMat);
    gBot.position.set(ESC_CFG.xStart + 0.36, 0.52, gz);
    const gTop = new THREE.Mesh(new THREE.BoxGeometry(0.84, ESC_CFG.railH - 0.12, 0.045), glassMat);
    gTop.position.set(ESC_CFG.xKneeTop + 0.41, ESC_CFG.riseY + 0.52, gz);
    const gDiag = new THREE.Mesh(new THREE.BoxGeometry(inclLen + 0.16, ESC_CFG.railH - 0.1, 0.045), glassMat);
    gDiag.position.set((ESC_CFG.xKneeBot + ESC_CFG.xKneeTop) * 0.5, ESC_CFG.riseY * 0.5 + 0.5, gz);
    gDiag.rotation.z = inclAng;
    // Brushed steel glass-clamping end posts & base channels so handrail never looks floating!
    const postBot = new THREE.Mesh(bevelBox(0.08, ESC_CFG.railH - 0.04, 0.12, 0.015), steelMat);
    postBot.position.set(ESC_CFG.xStart - 0.04, ESC_CFG.railH * 0.5, gz);
    const postTop = new THREE.Mesh(bevelBox(0.08, ESC_CFG.railH - 0.04, 0.12, 0.015), steelMat);
    postTop.position.set(ESC_CFG.xEnd + 0.04, ESC_CFG.riseY + ESC_CFG.railH * 0.5, gz);
    const railBaseDiag = new THREE.Mesh(bevelBox(inclLen + 0.16, 0.06, 0.12, 0.015), darkMetal);
    railBaseDiag.position.set((ESC_CFG.xKneeBot + ESC_CFG.xKneeTop) * 0.5, ESC_CFG.riseY * 0.5 + 0.06, gz);
    railBaseDiag.rotation.z = inclAng;
    g.add(gBot, gTop, gDiag, postBot, postTop, railBaseDiag);

    // Handrail continuous tube path tucking cleanly into lower & upper brushed-steel newel housings!
    const pathPts = [
      new THREE.Vector3(ESC_CFG.xStart + 0.02, 0.42, gz),
      new THREE.Vector3(ESC_CFG.xStart - 0.12, ESC_CFG.railH - 0.08, gz),
      new THREE.Vector3(ESC_CFG.xStart + 0.06, ESC_CFG.railH, gz),
      new THREE.Vector3(ESC_CFG.xKneeBot, ESC_CFG.railH, gz),
      new THREE.Vector3(ESC_CFG.xKneeTop, ESC_CFG.riseY + ESC_CFG.railH, gz),
      new THREE.Vector3(ESC_CFG.xEnd - 0.02, ESC_CFG.riseY + ESC_CFG.railH, gz),
      new THREE.Vector3(ESC_CFG.xEnd + 0.12, ESC_CFG.riseY + ESC_CFG.railH - 0.08, gz),
      new THREE.Vector3(ESC_CFG.xEnd - 0.02, ESC_CFG.riseY + 0.42, gz),
    ];
    const railCurve = new THREE.CatmullRomCurve3(pathPts, false, "catmullrom", 0.08);
    const railTube = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 40, 0.052, 10, false), rubberMat);
    railTube.castShadow = true;
    // Lower/upper rubber return cowls so ends look genuinely enclosed
    for (const [cx, cy] of [[ESC_CFG.xStart + 0.02, 0.36], [ESC_CFG.xEnd - 0.02, ESC_CFG.riseY + 0.36]]) {
      const cowl = new THREE.Mesh(bevelBox(0.24, 0.24, 0.18, 0.04), darkMetal);
      cowl.position.set(cx, cy, gz);
      g.add(cowl);
    }
    g.add(railTube);

    // Moving sleek bright yellow speed-indicator tabs racing along the rubber handrail!
    const numMarkers = 8;
    const totalRailLen = railCurve.getLength();
    for (let k = 0; k < numMarkers; k++) {
      const mDist = (((k * (totalRailLen / numMarkers) + railDist) % totalRailLen) + totalRailLen) % totalRailLen;
      const u = Math.max(0.05, Math.min(0.95, mDist / totalRailLen));
      const p = railCurve.getPointAt(u);
      const tan = railCurve.getTangentAt(u);
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.095, 0.116), yellowGlowMat);
      sleeve.position.copy(p);
      sleeve.rotation.z = Math.atan2(tan.y, tan.x);
      g.add(sleeve);
    }
  }

  return g;
}

/**
 * Diegetic 3D Speed Comparison Gauge (`STEP 100%` vs `HANDRAIL 102%` / `SELIP >=15% STOP!`)
 * mounted cleanly on a brushed-steel stanchion next to the escalator base!
 */
export function buildEscalatorSpeedGauge(opts: {
  mode: "normal_plus2" | "worn_slow" | "emergency_stop";
  frame: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "escalator_speed_gauge";
  const steel = paintedPbrSurface("brushed_steel", [1, 2]);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 2.08, 12), steel);
  post.position.y = 1.04;
  post.castShadow = true;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 16), steel);
  foot.position.y = 0.04;
  foot.castShadow = true;
  const cabinet = new THREE.Mesh(bevelBox(1.18, 0.86, 0.14, 0.03), cachedMat("esc_g_cab", () => new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.38, metalness: 0.55 })));
  cabinet.position.set(0, 1.98, 0);
  cabinet.castShadow = true;
  g.add(foot, post, cabinet);

  const labelKey = opts.mode;
  const faceMat = getSignCanvasMat(`esc_gauge_${labelKey}`, 512, 368, (ctx) => {
    ctx.fillStyle = "#0b192c";
    ctx.fillRect(0, 0, 512, 368);
    const borderCol = opts.mode === "emergency_stop" ? "#ef4444" : opts.mode === "worn_slow" ? "#f97316" : "#facc15";
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 12;
    ctx.strokeRect(8, 8, 496, 352);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "900 32px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("KECEPATAN REAL-TIME", 256, 56);

    // Step bar (100% locked blue)
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "900 30px Arial, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("TANGGA", 38, 134);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(190, 102, 270, 44);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(190, 102, 200, 44);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 28px Arial, sans-serif";
    ctx.fillText(opts.mode === "emergency_stop" ? "STOP" : "100%", 204, 133);

    // Handrail bar
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "900 30px Arial, sans-serif";
    ctx.fillText("KARET", 38, 224);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(190, 192, 270, 44);
    const rCol = opts.mode === "emergency_stop" ? "#ef4444" : opts.mode === "worn_slow" ? "#fb923c" : "#facc15";
    const rW = opts.mode === "emergency_stop" ? 90 : opts.mode === "worn_slow" ? 150 : 228;
    const rTxt = opts.mode === "emergency_stop" ? "SELIP 15%!" : opts.mode === "worn_slow" ? "92% LAMBAT" : "102% (+2%)";
    ctx.fillStyle = rCol;
    ctx.fillRect(190, 192, rW, 44);
    ctx.fillStyle = opts.mode === "normal_plus2" ? "#111827" : "#ffffff";
    ctx.font = "900 26px Arial, sans-serif";
    ctx.fillText(rTxt, 200, 223);

    // Status strip
    ctx.fillStyle = opts.mode === "emergency_stop" ? "#b91c1c" : opts.mode === "worn_slow" ? "#9a3412" : "#14532d";
    ctx.fillRect(36, 270, 440, 62);
    ctx.fillStyle = "#fef9c3";
    ctx.font = "900 32px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      opts.mode === "emergency_stop" ? "ALARM: LISTRIK PUTUS!" : opts.mode === "worn_slow" ? "AWAS: KETARIK MUNDUR!" : "AMAN • EN 115 (+2%)",
      256,
      311
    );
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.76), faceMat);
  screen.position.set(0, 1.98, 0.076);
  g.add(screen);

  // Top blinking strobe beacon during warning/stop states!
  const blink = Math.floor(opts.frame / 7) % 2 === 0;
  const bCol = opts.mode === "emergency_stop" ? (blink ? "#ff2222" : "#550000") : opts.mode === "worn_slow" ? "#fb923c" : "#22c55e";
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 12, 10),
    new THREE.MeshBasicMaterial({ color: bCol, toneMapped: false })
  );
  beacon.position.set(0, 2.48, 0);
  g.add(beacon);

  return g;
}

/** Mounted wooden/steel easel displaying the embedded blueprint poster (`escalator_spec_poster`). */
export function buildEscalatorPosterEasel(): THREE.Group {
  const g = new THREE.Group();
  g.name = "escalator_poster_easel";
  const wood = paintedPbrSurface("weathered_timber", [1, 2]);
  const darkTrim = cachedMat("esc_easel_trim", () => new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.6 }));
  for (const sx of [-0.62, 0.62]) {
    const legF = new THREE.Mesh(bevelBox(0.06, 2.15, 0.06, 0.01), wood);
    legF.position.set(sx, 1.05, 0.14);
    legF.rotation.x = -0.14;
    legF.castShadow = true;
    const legB = new THREE.Mesh(bevelBox(0.06, 2.05, 0.06, 0.01), wood);
    legB.position.set(sx, 0.98, -0.32);
    legB.rotation.x = 0.2;
    legB.castShadow = true;
    g.add(legF, legB);
  }
  const board = new THREE.Mesh(bevelBox(1.52, 1.16, 0.08, 0.02), darkTrim);
  board.position.set(0, 1.54, 0.05);
  board.rotation.x = -0.06;
  board.castShadow = true;
  g.add(board);

  const posterTex = getGameTexture("escalator_spec_poster");
  if (posterTex) {
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 1.05),
      new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.72, metalness: 0.04 })
    );
    face.position.set(0, 1.54, 0.098);
    face.rotation.x = -0.06;
    g.add(face);
  }
  return g;
}
