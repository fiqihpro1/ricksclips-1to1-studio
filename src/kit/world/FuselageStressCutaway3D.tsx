// REAL 3D Sliced Aluminum Airplane Fuselage Stress Cutaway (Studio v7.6 Asset-First!).
// Visually demonstrates side-by-side WHY modern airplane windows are ROUNDED, NOT SQUARE:
// - LEFT side: sharp 90° SQUARE window ("KOTAK") -> pulsing CRIMSON stress concentration rings
//   buildup at all 4 corners + animated expanding crack line + bulging trembling aluminum ribs!
// - RIGHT side: smooth ROUNDED oval window ("BULAT") -> calm flowing CYAN-EMERALD stress arcs
//   gliding smoothly around the curve with zero sharp-corner crack!
// - Drifting sky clouds visible directly through BOTH windows + live acting passengers peering out!
import React, { useLayoutEffect } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bevelBox } from "../../../kit/world/clutter";
import { makeHaloSprite } from "../../../kit/vfx3d";
import { buildWardrobeCharacter, D_SCALE } from "../character/OutfitAndWardrobe";
import { disposeCharacter, type Env } from "../../../kit/character/build";
import { evalAutoActing } from "../character/ActingTimeline";

export interface FuselageStressCutaway3DProps {
  f0: number;
  f1: number;
  origin?: [number, number, number];
  /** Frame when the sharp square-window corner visibly snaps & cracks! */
  crackFrame?: number;
  fps?: number;
}

const _mats: Record<string, THREE.Material> = {};

function cached(k: string, fn: () => THREE.Material): THREE.Material {
  if (!_mats[k]) {
    const m = fn();
    m.userData.sharedAsset = true;
    _mats[k] = m;
  }
  return _mats[k];
}

function makeWindowWallGeo(mode: "square" | "round"): THREE.BufferGeometry {
  const outer = new THREE.Shape();
  outer.moveTo(-1.55, -1.65);
  outer.lineTo(1.55, -1.65);
  outer.lineTo(1.55, 1.65);
  outer.lineTo(-1.55, 1.65);
  outer.closePath();

  const hole = new THREE.Path();
  if (mode === "square") {
    hole.moveTo(-0.72, -0.78);
    hole.lineTo(0.72, -0.78);
    hole.lineTo(0.72, 0.78);
    hole.lineTo(-0.72, 0.78);
    hole.closePath();
  } else {
    hole.absellipse(0, 0, 0.66, 0.84, 0, Math.PI * 2, true, 0);
  }
  outer.holes.push(hole);

  return new THREE.ExtrudeGeometry(outer, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 28,
  });
}

export const FuselageStressCutaway3D: React.FC<FuselageStressCutaway3DProps> = ({
  f0,
  f1,
  origin = [0, 0, 0],
  crackFrame,
  fps = 30,
}) => {
  const frame = useCurrentFrame();
  const { scene, camera } = useThree();

  useLayoutEffect(() => {
    if (frame < f0 || frame >= f1) return;
    const root = new THREE.Group();
    root.name = `fuselage_cutaway_f${frame}`;
    root.position.set(...origin);

    const aluMat = cached("fs_alu", () => new THREE.MeshStandardMaterial({ color: "#cfd8e6", roughness: 0.34, metalness: 0.56 }));
    const creamRim = cached("fs_cream", () => new THREE.MeshStandardMaterial({ color: "#f1ebd8", roughness: 0.65, metalness: 0.12 }));
    const ribMat = cached("fs_rib", () => new THREE.MeshStandardMaterial({ color: "#64748b", roughness: 0.48, metalness: 0.62 }));
    const skyBack = cached("fs_sky", () => new THREE.MeshBasicMaterial({ color: "#3b82f6" }));
    const cloudMat = cached("fs_cloud", () => new THREE.MeshBasicMaterial({ color: "#f8fafc" }));
    const glassTint = cached("fs_glass", () => new THREE.MeshStandardMaterial({ color: "#bae6fd", transparent: true, opacity: 0.26, roughness: 0.1 }));

    const df = frame - f0;
    const cf = crackFrame ?? Math.floor((f0 + f1) * 0.56);
    const isCracked = frame >= cf;
    const pulse = 0.72 + Math.sin(df * 0.42) * 0.28;

    // 1. High-altitude sky backing plane + smoothly scrolling puffy clouds visible through windows!
    const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 6.2), skyBack);
    backdrop.position.set(0, 2.2, -0.65);
    root.add(backdrop);
    for (let i = 0; i < 6; i++) {
      const cx = -4.2 + (((i * 2.1 + df * 0.085) % 8.4));
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.55 + (i % 2) * 0.25, 14, 10), cloudMat);
      puff.scale.set(1.9, 0.72, 0.35);
      puff.position.set(cx, 1.85 + (i % 3) * 0.65, -0.45);
      root.add(puff);
    }

    // 2. Central structural cut divider beam separating SQUARE (left) vs ROUNDED (right)
    const divider = new THREE.Mesh(bevelBox(0.32, 3.8, 0.44, 0.03), creamRim);
    divider.position.set(0, 2.2, 0.02);
    const floorBeam = new THREE.Mesh(bevelBox(6.8, 0.34, 0.62, 0.04), ribMat);
    floorBeam.position.set(0, 0.42, 0.1);
    const ceilBeam = new THREE.Mesh(bevelBox(6.8, 0.34, 0.62, 0.04), ribMat);
    ceilBeam.position.set(0, 3.98, 0.1);
    root.add(divider, floorBeam, ceilBeam);

    // 3. LEFT PANEL: SHARP 90° SQUARE WINDOW (pulsing crimson stress corners + spreading crack!)
    const sqWall = new THREE.Mesh(makeWindowWallGeo("square"), aluMat);
    sqWall.position.set(-1.68, 2.2, -0.12);
    sqWall.castShadow = true;
    sqWall.receiveShadow = true;
    const sqGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 1.56), glassTint);
    sqGlass.position.set(-1.68, 2.2, 0.02);
    root.add(sqWall, sqGlass);

    // Crimson pulsing stress heat halos locking strictly onto the 4 sharp 90° corners!
    const corners: Array<[number, number]> = [
      [-1.68 - 0.74, 2.2 + 0.8],
      [-1.68 + 0.74, 2.2 + 0.8],
      [-1.68 - 0.74, 2.2 - 0.8],
      [-1.68 + 0.74, 2.2 - 0.8],
    ];
    for (const [cx, cy] of corners) {
      const h = makeHaloSprite("#ef4444", (0.78 + pulse * 0.42) * (isCracked ? 1.25 : 1.0), 0.78 * pulse);
      h.position.set(cx, cy, 0.22);
      root.add(h);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.16 + pulse * 0.08, 0.032, 8, 18),
        new THREE.MeshBasicMaterial({ color: "#ff4444", toneMapped: false })
      );
      ring.position.set(cx, cy, 0.2);
      root.add(ring);
    }

    // Outward pressure flexing arrows pointing from INSIDE out against edges
    const redArrowM = new THREE.MeshBasicMaterial({ color: "#fb923c", toneMapped: false });
    const cyanFlowM = new THREE.MeshBasicMaterial({ color: "#38bdf8", toneMapped: false });

    // Spreading jagged diagonal CRACK line from top-right square corner!
    if (frame >= f0 + 16) {
      const grow = isCracked ? Math.min(1, 0.45 + (frame - cf) * 0.06) : Math.min(0.45, ((frame - f0 - 16) / Math.max(1, cf - f0 - 16)) * 0.45);
      const crackCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.94, 3.0, 0.18),
        new THREE.Vector3(-0.94 + 0.22 * grow, 3.0 + 0.24 * grow, 0.2),
        new THREE.Vector3(-0.94 + 0.36 * grow, 3.0 + 0.52 * grow, 0.2),
        new THREE.Vector3(-0.94 + 0.58 * grow, 3.0 + 0.68 * grow, 0.2),
      ]);
      const crackMesh = new THREE.Mesh(
        new THREE.TubeGeometry(crackCurve, 12, isCracked ? 0.042 : 0.025, 6, false),
        new THREE.MeshBasicMaterial({ color: "#18121e" })
      );
      const glowCrack = new THREE.Mesh(
        new THREE.TubeGeometry(crackCurve, 12, isCracked ? 0.068 : 0.04, 6, false),
        new THREE.MeshBasicMaterial({ color: "#facc15", toneMapped: false })
      );
      glowCrack.position.z = -0.015;
      root.add(glowCrack, crackMesh);
    }

    // Rivets along square aluminum skin trembling slightly
    for (let ry = 0.9; ry <= 3.5; ry += 0.65) {
      const jx = isCracked ? Math.sin(df * 1.9 + ry * 5) * 0.025 : 0;
      const r1 = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), ribMat);
      r1.position.set(-2.98 + jx, ry, 0.16);
      const r2 = r1.clone();
      r2.position.set(-0.38 + jx, ry, 0.16);
      root.add(r1, r2);
    }

    // Small glowing inward-vs-outward red pressure pulses around square border
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const off = 0.95 + Math.sin(df * 0.3 + i) * 0.08;
      const dot = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 6), redArrowM);
      dot.position.set(-1.68 + Math.cos(a) * off, 2.2 + Math.sin(a) * off, 0.22);
      dot.rotation.z = a - Math.PI / 2;
      root.add(dot);
    }

    // 4. RIGHT PANEL: SMOOTH ROUNDED OVAL WINDOW (calm flowing cyan-emerald stress stream!)
    const rdWall = new THREE.Mesh(makeWindowWallGeo("round"), aluMat);
    rdWall.position.set(1.68, 2.2, -0.12);
    rdWall.castShadow = true;
    rdWall.receiveShadow = true;
    const rdGlass = new THREE.Mesh(new THREE.CircleGeometry(0.84, 28), glassTint);
    rdGlass.scale.set(0.79, 1.0, 1);
    rdGlass.position.set(1.68, 2.2, 0.02);
    root.add(rdWall, rdGlass);

    // Smooth orbiting cyan stress beads flowing seamlessly AROUND the curved rim (zero buildup!)
    const flowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.028, 8, 36),
      new THREE.MeshBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.72, toneMapped: false })
    );
    flowRing.scale.set(0.88, 1.08, 1);
    flowRing.position.set(1.68, 2.2, 0.19);
    root.add(flowRing);
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2 + df * 0.14;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), cyanFlowM);
      bead.position.set(1.68 + Math.cos(ang) * 0.77, 2.2 + Math.sin(ang) * 0.95, 0.22);
      root.add(bead);
    }

    // 5. Two live expressive characters right inside the front foreground comparing reactions!
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    root.add(chars);
    root.updateMatrixWorld(true);
    const camD = chars.worldToLocal(camera.position.clone());
    const env: Env = {
      cam: [camD.x, camD.y, camD.z],
      light: [0.35, 0.78, 0.55],
      shadow: "#1e293b",
      shadowStrength: 0.45,
      shadowLength: 0.85,
      site: { color: "#eef6ff", ambient: "#9cbef2", lamps: [] },
    };

    const paxAct = evalAutoActing({ role: "secondary", frame, fps, seed: 8, beats: [{ f0, mood: isCracked ? "panic" : "shock" }] });
    const pax = buildWardrobeCharacter({
      wardrobe: "casual_modern",
      x: -1.68, y: 0.56, z: 0.72, yaw: 0.18,
      clip: isCracked ? "cower_duck" : "shock",
      frame, fps, seed: 8, env,
      face: isCracked ? { ...paxAct.face, eyes: "panic", mouth: "scream" } : paxAct.face,
      headTilt: isCracked ? -0.14 : 0.04,
    });
    const pilotAct = evalAutoActing({ role: "lead", frame, fps, seed: 1, beats: [{ f0, mood: "smug" }] });
    const pilot = buildWardrobeCharacter({
      wardrobe: "airline_pilot",
      x: 1.68, y: 0.56, z: 0.72, yaw: -0.18,
      clip: "arms_crossed_smug",
      frame, fps, seed: 1, env,
      face: { ...pilotAct.face, eyes: "wink", mouth: "smug_grin" },
      headTilt: 0.05,
    });
    chars.add(pax.group, pilot.group);

    // Subtle crisp bright fill light so aluminum rivets & both faces read cleanly (zero black crush!)
    const frontFill = new THREE.DirectionalLight("#e2eeff", 1.75);
    frontFill.position.set(0.5, 4.5, 7.5);
    root.add(frontFill);

    scene.add(root);
    return () => {
      scene.remove(root);
      disposeCharacter(pax.group);
      disposeCharacter(pilot.group);
      root.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) {
          if (mat && !mat.userData?.sharedAsset) mat.dispose();
        }
      });
    };
  }, [scene, camera, origin, f0, f1, crackFrame, frame, fps]);

  return null;
};
