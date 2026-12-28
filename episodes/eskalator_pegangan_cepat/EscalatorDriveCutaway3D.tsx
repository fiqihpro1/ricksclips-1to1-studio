// Studio v8.1 Real Lit 3D Mechanical Cutaway: Escalator Steel Step-Chain vs Friction Rubber Handrail Drive
// (`EscalatorDriveCutaway3D.tsx`)
// Visually proves BOTH engineering truths inside the sliced-open mall truss floor:
// 1. STEEL CHAIN + TOOTHED SPROCKETS drive steps at exact constant 100% speed (zero slip!).
// 2. TOOTHLESS ORANGE FRICTION ROLLER pinches the black rubber handrail loop -> stretches, slips & lags over time!
// 3. When drift reaches >= 15% (ASME A17.1), the glowing crimson emergency brake solenoid clamps down & halts the drive!
// Zero slow transmission shaders, ALL CanvasTextures cached with userData.sharedAsset = true, deep bedrock skirt below!
import React, { useLayoutEffect } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bevelBox } from "../../kit/world/clutter";
import { paintedPbrSurface } from "../../src/kit/world/WorldCraftKit";

const _cutMatCache = new Map<string, THREE.Material>();
function cMat<T extends THREE.Material>(key: string, fn: () => T): T {
  const hit = _cutMatCache.get(key) as T | undefined;
  if (hit) return hit;
  const m = fn();
  m.userData.sharedAsset = true;
  _cutMatCache.set(key, m);
  return m;
}

function makePlaqueMat(key: string, line1: string, line2: string, bg: string, border: string): THREE.MeshBasicMaterial {
  return cMat(key, () => {
    if (typeof document === "undefined") return new THREE.MeshBasicMaterial({ color: bg });
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 160;
    const g = c.getContext("2d")!;
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 160);
    g.strokeStyle = border;
    g.lineWidth = 10;
    g.strokeRect(8, 8, 496, 144);
    g.fillStyle = "#f8fafc";
    g.font = "900 32px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(line1, 256, 56);
    g.fillStyle = "#fde047";
    g.font = "900 26px Arial, sans-serif";
    g.fillText(line2, 256, 114);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.userData.sharedAsset = true;
    return new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  });
}

function buildToothedGear(radius: number, teeth: number, thickness: number, mat: THREE.Material, hubMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thickness, 20).rotateX(Math.PI / 2), mat);
  disc.castShadow = true;
  g.add(disc);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.24, radius * 0.34, thickness * 0.94), mat);
    tooth.position.set(Math.cos(a) * (radius + radius * 0.12), Math.sin(a) * (radius + radius * 0.12), 0);
    tooth.rotation.z = a - Math.PI / 2;
    g.add(tooth);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.32, radius * 0.32, thickness * 1.35, 14).rotateX(Math.PI / 2), hubMat);
  g.add(hub);
  return g;
}

export interface EscalatorDriveCutawayProps {
  f0: number;
  f1: number;
  origin?: [number, number, number];
  /** Relative frame fraction (0..1) when rubber slip alarm triggers */
  slipStartFrac?: number;
  /** Relative frame fraction (0..1) when emergency brake clamps power off */
  stopFrac?: number;
}

export const EscalatorDriveCutaway3D: React.FC<EscalatorDriveCutawayProps> = ({
  f0,
  f1,
  origin = [0, 0, 0],
  slipStartFrac = 0.42,
  stopFrac = 0.78,
}) => {
  const frame = useCurrentFrame();
  const { scene, invalidate } = useThree();

  useLayoutEffect(() => {
    const root = new THREE.Group();
    root.name = "v81_escalator_drive_cutaway_3d";
    root.position.set(...origin);

    const dur = Math.max(1, f1 - f0);
    const t = Math.max(0, Math.min(1, (frame - f0) / dur));
    const isSlipping = t >= slipStartFrac && t < stopFrac;
    const isStopped = t >= stopFrac;
    const activeFrames = isStopped ? Math.floor(dur * stopFrac) : Math.max(0, frame - f0);

    const earthMat = paintedPbrSurface("earth_cross_section", [4, 2]);
    const concMat = paintedPbrSurface("platform_concrete", [3, 2]);
    const steelMat = paintedPbrSurface("brushed_steel", [2, 2]);
    const darkCavity = cMat("ec_dark_cav", () => new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.78, metalness: 0.35 }));
    const cyanMetal = cMat("ec_cyan_gear", () => new THREE.MeshStandardMaterial({ color: "#0284c7", roughness: 0.32, metalness: 0.72 }));
    const orangeRoller = cMat("ec_orange_rol", () => new THREE.MeshStandardMaterial({ color: "#f97316", roughness: 0.62, metalness: 0.14 }));
    const rubberBelt = cMat("ec_rub_belt", () => new THREE.MeshStandardMaterial({ color: "#18181b", roughness: 0.85, metalness: 0.05 }));
    const yellowGlow = cMat("ec_ylw_glow", () => new THREE.MeshBasicMaterial({ color: "#fde047", toneMapped: false }));
    const redGlow = cMat("ec_red_glow", () => new THREE.MeshBasicMaterial({ color: "#ff3b3b", toneMapped: false }));
    const greenGlow = cMat("ec_grn_glow", () => new THREE.MeshBasicMaterial({ color: "#4ade80", toneMapped: false }));

    // 1. Deep Concrete & Geological Bedrock Housing (ZERO sky peeking under the cutaway!)
    const deepBedrock = new THREE.Mesh(bevelBox(18, 4.4, 3.8, 0.04), earthMat);
    deepBedrock.position.set(0, -2.0, -0.5);
    const backHousing = new THREE.Mesh(bevelBox(6.8, 4.1, 0.48, 0.06), darkCavity);
    backHousing.position.set(0, 2.05, -0.68);
    backHousing.receiveShadow = true;
    // Outer cut-open concrete mall slab framing left, right, top & bottom
    const slabBot = new THREE.Mesh(bevelBox(7.2, 0.42, 1.4, 0.04), concMat);
    slabBot.position.set(0, 0.16, -0.1);
    slabBot.receiveShadow = true;
    const slabTop = new THREE.Mesh(bevelBox(7.2, 0.28, 1.35, 0.03), concMat);
    slabTop.position.set(0, 4.02, -0.12);
    for (const sx of [-3.35, 3.35]) {
      const sideCol = new THREE.Mesh(bevelBox(0.48, 4.1, 1.38, 0.04), concMat);
      sideCol.position.set(sx, 2.08, -0.12);
      root.add(sideCol);
    }
    root.add(deepBedrock, backHousing, slabBot, slabTop);

    // Horizontal steel divider separating UPPER (Rubber Friction Handrail) vs LOWER (Steel Chain Steps)
    const divider = new THREE.Mesh(bevelBox(6.4, 0.16, 1.05, 0.02), steelMat);
    divider.position.set(0, 2.15, -0.12);
    root.add(divider);

    // ------------------------------------------------------------------
    // 2. LOWER BAY: STEEL CHAIN + TOOTHED SPROCKETS (100% LOCKED SPEED!)
    // ------------------------------------------------------------------
    const chainAng = activeFrames * 0.085;
    const gearL = buildToothedGear(0.46, 12, 0.24, cyanMetal, steelMat);
    gearL.position.set(-2.05, 1.18, 0.04);
    gearL.rotation.z = -chainAng;
    const gearR = buildToothedGear(0.56, 14, 0.24, cyanMetal, steelMat);
    gearR.position.set(1.85, 1.18, 0.04);
    gearR.rotation.z = -chainAng * (12 / 14);
    root.add(gearL, gearR);

    // Twin horizontal steel chain bars + moving locked step teeth/links
    for (const cy of [1.66, 0.68]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(3.95, 0.06, 0.12), steelMat);
      bar.position.set(-0.1, cy, 0.04);
      root.add(bar);
    }
    for (let i = 0; i < 12; i++) {
      const u = (((i / 12) + activeFrames * 0.012) % 1 + 1) % 1;
      const lx = -2.05 + u * 3.9;
      const topLink = new THREE.Mesh(bevelBox(0.18, 0.13, 0.22, 0.015), cyanMetal);
      topLink.position.set(lx, 1.72, 0.06);
      const botLink = new THREE.Mesh(bevelBox(0.18, 0.11, 0.22, 0.015), steelMat);
      botLink.position.set(1.85 - u * 3.9, 0.62, 0.06);
      root.add(topLink, botLink);
    }

    // ------------------------------------------------------------------
    // 3. UPPER BAY: SMOOTH ORANGE FRICTION ROLLER + RUBBER HANDRAIL BELT
    // ------------------------------------------------------------------
    const rollerSpin = activeFrames * 0.095;
    const rollerX = 0.0;
    const rollerY = 2.86;
    const driveRoller = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.32, 24).rotateX(Math.PI / 2), orangeRoller);
    driveRoller.position.set(rollerX, rollerY, 0.06);
    driveRoller.rotation.z = -rollerSpin;
    // White radial stripe on orange roller so viewers SEE the roller spinning rapidly even while belt slips!
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.35), cMat("ec_wht", () => new THREE.MeshBasicMaterial({ color: "#fff7ed" })));
    driveRoller.add(stripe);
    root.add(driveRoller);

    // Pinch idlers on left & right holding the rubber handrail loop
    for (const ix of [-2.15, 2.15]) {
      const idler = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.26, 18).rotateX(Math.PI / 2), steelMat);
      idler.position.set(ix, 3.3, 0.06);
      root.add(idler);
    }

    // Stretching / wobbling rubber handrail belt (visually sags & lags when slipping!)
    const sagAmt = isSlipping ? 0.14 + Math.sin(frame * 0.55) * 0.05 : isStopped ? 0.18 : 0;
    const beltCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.35, 3.52, 0.08),
      new THREE.Vector3(-1.1, 3.5 - sagAmt * 0.35, 0.08),
      new THREE.Vector3(0.0, 3.32 - sagAmt * 0.55, 0.08),
      new THREE.Vector3(1.1, 3.5 - sagAmt * 0.35, 0.08),
      new THREE.Vector3(2.35, 3.52, 0.08),
    ]);
    const beltMesh = new THREE.Mesh(new THREE.TubeGeometry(beltCurve, 28, 0.075, 10, false), rubberBelt);
    root.add(beltMesh);

    // Moving yellow timing markers on rubber belt (FASTER in normal mode, SLIPPING/SLOW in worn mode!)
    const beltFrames =
      isStopped
        ? Math.floor(dur * stopFrac * 0.72)
        : isSlipping
        ? Math.floor(dur * slipStartFrac * 1.18 + (frame - f0 - dur * slipStartFrac) * 0.42)
        : activeFrames * 1.18;
    for (let k = 0; k < 7; k++) {
      const u = (((k / 7) + beltFrames * 0.012) % 1 + 1) % 1;
      const p = beltCurve.getPointAt(u);
      const mCol = isStopped ? redGlow : isSlipping ? cMat("ec_org_g", () => new THREE.MeshBasicMaterial({ color: "#fb923c", toneMapped: false })) : yellowGlow;
      const marker = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.2), mCol);
      marker.position.copy(p);
      root.add(marker);
    }

    // Spark/slip puffs at friction nip when slipping!
    if (isSlipping) {
      for (let i = 0; i < 6; i++) {
        const ang = i * 1.05 + frame * 0.4;
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), i % 2 === 0 ? yellowGlow : orangeRoller);
        sp.position.set(
          rollerX + Math.cos(ang) * (0.48 + ((frame + i * 3) % 6) * 0.05),
          rollerY + 0.36 + ((frame + i * 2) % 5) * 0.04,
          0.26
        );
        root.add(sp);
      }
    }

    // ------------------------------------------------------------------
    // 4. ASME A17.1 EMERGENCY BRAKE SOLENOID (Clamps onto main gear at t >= stopFrac!)
    // ------------------------------------------------------------------
    const brakeClampY = isStopped ? 1.8 : 2.02;
    const brakeJaw = new THREE.Mesh(bevelBox(0.46, 0.22, 0.34, 0.02), isStopped ? redGlow : steelMat);
    brakeJaw.position.set(1.85, brakeClampY, 0.08);
    const brakeStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.32, 8), steelMat);
    brakeStem.position.set(1.85, 2.0, 0.08);
    root.add(brakeJaw, brakeStem);

    // ------------------------------------------------------------------
    // 5. Crisp Physical Diegetic Engineering Plaques (Centered per bay for 9:16 portrait clarity, ZERO edge cropping!)
    // ------------------------------------------------------------------
    const plateFrame = cMat("ec_p_frm", () => new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.45, metalness: 0.6 }));
    const topPlaque = new THREE.Mesh(
      bevelBox(3.45, 0.72, 0.08, 0.02),
      plateFrame
    );
    topPlaque.position.set(0, 4.52, 0.02);
    const topFace = new THREE.Mesh(
      new THREE.PlaneGeometry(3.32, 0.64),
      makePlaqueMat(
        isStopped ? "ec_top_stop" : isSlipping ? "ec_top_slip" : "ec_top_ok",
        "KARET GESEK (TANPA GIGI)",
        isStopped ? "SELIP >=15% -> REM STOP!" : isSlipping ? "MELAR & SELIP (LAMBAT!)" : "SETELAN BARU: 102% (+2%)",
        isStopped ? "#7f1d1d" : isSlipping ? "#9a3412" : "#14532d",
        isStopped ? "#ff4d4d" : isSlipping ? "#fb923c" : "#facc15"
      )
    );
    topFace.position.set(0, 4.52, 0.072);
    root.add(topPlaque, topFace);

    const botPlaque = new THREE.Mesh(bevelBox(3.25, 0.62, 0.08, 0.02), plateFrame);
    botPlaque.position.set(0, 2.15, 0.46);
    const botFace = new THREE.Mesh(
      new THREE.PlaneGeometry(3.12, 0.54),
      makePlaqueMat("ec_bot_chain", "RANTAI BAJA + GIGI MOTOR", isStopped ? "TERKUNCI DARURAT!" : "100% KONSTAN (ANTI-SELIP)", "#0c4a6e", "#38bdf8")
    );
    botFace.position.set(0, 2.15, 0.512);
    root.add(botPlaque, botFace);

    // Physical steel rods attaching top plaque cleanly to concrete slab
    for (const px of [-1.15, 1.15]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.44, 8), steelMat);
      rod.position.set(px, 4.18, -0.02);
      root.add(rod);
    }

    // Status strobe light inside bay
    const blink = Math.floor(frame / 6) % 2 === 0;
    const statusBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 14, 12),
      isStopped ? (blink ? redGlow : darkCavity) : isSlipping ? orangeRoller : greenGlow
    );
    statusBeacon.position.set(2.58, 3.05, 0.2);
    root.add(statusBeacon);

    // Crisp dual rim/bay work lights
    const lightTop = new THREE.PointLight(isStopped ? "#ff4d4d" : isSlipping ? "#fb923c" : "#fde047", 4.2, 7.5);
    lightTop.position.set(0, 3.25, 1.65);
    const lightBot = new THREE.PointLight("#38bdf8", 3.8, 7.5);
    lightBot.position.set(-0.2, 1.35, 1.65);
    root.add(lightTop, lightBot);

    scene.add(root);
    invalidate();

    return () => {
      scene.remove(root);
      root.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, frame, f0, f1, origin, slipStartFrac, stopFrac, invalidate]);

  return null;
};
