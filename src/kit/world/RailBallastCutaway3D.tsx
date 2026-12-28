// REAL 3D Underground Railroad Bed Cross-Section Cutaway (Studio v7.7 Anti-Flatness Craft!).
// Side-by-side underground geological slice comparing:
// - LEFT ("BETON POLOS"): Heavy animated rolling train wheel crushes a rigid concrete slab ->
//   pulsing crimson stress fracture + upward buckling + flying concrete chunks while commuter panics!
// - RIGHT ("BATU KERIKIL"): Layered 3D interlocking jagged ballast rocks absorb wheel pressure cleanly,
//   drain blue storm droplets straight through gaps, and keep the steel rail rock-solid while rail_engineer winks!
import React, { useLayoutEffect } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bevelBox } from "../../../kit/world/clutter";
import { makeHaloSprite } from "../../../kit/vfx3d";
import { buildWardrobeCharacter, D_SCALE } from "../character/OutfitAndWardrobe";
import { disposeCharacter, type Env } from "../../../kit/character/build";
import { evalAutoActing } from "../character/ActingTimeline";
import { paintedPbrSurface } from "./WorldCraftKit";

export interface RailBallastCutaway3DProps {
  f0: number;
  f1: number;
  origin?: [number, number, number];
  /** Frame when rigid concrete slab visibly cracks & buckles! */
  crackFrame?: number;
  fps?: number;
}

export const RailBallastCutaway3D: React.FC<RailBallastCutaway3DProps> = ({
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
    root.name = `rail_ballast_cutaway_f${frame}`;
    root.position.set(...origin);

    const earthMat = paintedPbrSurface("earth_cross_section", [4, 2]);
    const concMat = paintedPbrSurface("platform_concrete", [3, 1]);
    const steelMat = paintedPbrSurface("brushed_steel", [2, 1]);
    const timberMat = paintedPbrSurface("weathered_timber", [1, 1]);
    const gravelMat = paintedPbrSurface("gravel_bed", [3, 1]);
    const dividerM = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.55, metalness: 0.45 });

    const df = frame - f0;
    const cf = crackFrame ?? Math.floor((f0 + f1) * 0.52);
    const isCracked = frame >= cf;
    const crackGrow = isCracked ? Math.min(1, (frame - cf) / 10) : 0;

    // 1. Solid deep underground earth cross-section box (fills entire lower portrait frame, zero flat fog band!)
    const earth = new THREE.Mesh(bevelBox(6.8, 5.2, 2.8, 0.06), earthMat);
    earth.position.set(0, -2.6, 0);
    earth.receiveShadow = true;
    const divider = new THREE.Mesh(bevelBox(0.14, 3.8, 2.1, 0.025), dividerM);
    divider.position.set(0, -0.45, -0.22);
    root.add(earth, divider);

    // 2. LEFT HALF (-1.42): RIGID SMOOTH CONCRETE SLAB ("BETON POLOS") -> CRACKS & BUCKLES!
    const leftGroup = new THREE.Group();
    leftGroup.position.set(-1.42, 0, 0);
    const slabL = new THREE.Mesh(bevelBox(1.24, 0.62, 2.45, 0.04), concMat);
    slabL.position.set(-0.62, 0.31 + crackGrow * 0.14, 0);
    slabL.rotation.z = crackGrow * 0.16;
    slabL.castShadow = true;
    slabL.receiveShadow = true;
    const slabR = new THREE.Mesh(bevelBox(1.24, 0.62, 2.45, 0.04), concMat);
    slabR.position.set(0.62, 0.31 + crackGrow * 0.14, 0);
    slabR.rotation.z = -crackGrow * 0.16;
    slabR.castShadow = true;
    slabR.receiveShadow = true;
    // Buckled steel rail resting on concrete
    const railL = new THREE.Mesh(bevelBox(2.42, 0.22, 0.28, 0.03), steelMat);
    railL.position.set(0, 0.76 + crackGrow * 0.26, 0.18);
    railL.rotation.z = crackGrow * 0.13;
    leftGroup.add(slabL, slabR, railL);

    // Heavy rolling train wheel pressing onto LEFT concrete slab!
    const wheelX = -0.35 + Math.sin(df * 0.11) * 0.55;
    const wheelGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.34, 24).rotateX(Math.PI / 2);
    const wheelL = new THREE.Mesh(wheelGeo, steelMat);
    wheelL.position.set(wheelX, 1.48 + crackGrow * 0.22, 0.22);
    wheelL.rotation.z = -df * 0.25;
    wheelL.castShadow = true;
    const hubL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#ea580c", roughness: 0.4 }));
    wheelL.add(hubL);
    leftGroup.add(wheelL);

    // Glowing crimson fracture crack + flying concrete shards right at crackFrame!
    const pulse = 0.65 + Math.sin(df * 0.48) * 0.35;
    const stressHalo = makeHaloSprite("#ef4444", (1.1 + pulse * 0.45) * (isCracked ? 1.3 : 0.9), 0.78 * pulse);
    stressHalo.position.set(0, 0.42, 1.38);
    leftGroup.add(stressHalo);
    if (isCracked) {
      const crackPts = [
        new THREE.Vector3(0, 0.68, 1.32),
        new THREE.Vector3(-0.14 * crackGrow, 0.38, 1.34),
        new THREE.Vector3(0.12 * crackGrow, 0.12, 1.34),
        new THREE.Vector3(-0.08 * crackGrow, -0.25 * crackGrow, 1.34),
      ];
      const crackM = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crackPts), 12, 0.055, 6, false),
        new THREE.MeshBasicMaterial({ color: "#18121e" })
      );
      const crackGlow = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crackPts), 12, 0.085, 6, false),
        new THREE.MeshBasicMaterial({ color: "#facc15", toneMapped: false })
      );
      crackGlow.position.z = -0.02;
      leftGroup.add(crackGlow, crackM);

      // Flying concrete shards
      const shardGeo = new THREE.DodecahedronGeometry(0.085, 0);
      const shardMat = new THREE.MeshStandardMaterial({ color: "#d6d0c4", roughness: 0.85 });
      const t = Math.min(1.4, (frame - cf) / 30);
      for (let i = 0; i < 6; i++) {
        const sh = new THREE.Mesh(shardGeo, shardMat);
        const a = -0.4 + i * 0.42;
        sh.position.set(Math.cos(a) * 1.4 * t, 0.65 + (1.8 + (i % 2) * 0.6) * t - 4.8 * t * t, 1.35 + Math.sin(a) * 0.4 * t);
        sh.rotation.set(t * 8 + i, t * 10, i);
        leftGroup.add(sh);
      }
    }
    root.add(leftGroup);

    // 3. RIGHT HALF (+1.42): INTERLOCKING JAGGED BALLAST GRAVEL BED ("BATU KERIKIL") -> ROCK-SOLID & DRAINS WATER!
    const rightGroup = new THREE.Group();
    rightGroup.position.set(1.42, 0, 0);
    const gravelBase = new THREE.Mesh(bevelBox(2.55, 0.68, 2.42, 0.05), gravelMat);
    gravelBase.position.set(0, 0.32, -0.04);
    gravelBase.receiveShadow = true;
    rightGroup.add(gravelBase);

    // 3D interlocking jagged ballast rocks along the exposed cross-section face!
    const rockGeo = new THREE.DodecahedronGeometry(0.155, 0);
    const rockCols = ["#b8afa2", "#8e867c", "#9e978e", "#76716c", "#c6beb2"];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 7; col++) {
        const rx = -1.02 + col * 0.34 + (row % 2) * 0.1;
        const ry = 0.06 + row * 0.22;
        const microShift = Math.sin(df * 0.25 + col + row) * 0.012;
        const rock = new THREE.Mesh(rockGeo, new THREE.MeshStandardMaterial({ color: rockCols[(row * 7 + col) % rockCols.length], roughness: 0.88 }));
        rock.position.set(rx, ry + microShift, 1.2 + ((col + row) % 2) * 0.06);
        rock.rotation.set(col * 0.9, row * 1.3, col * 0.5);
        rock.scale.set(1.12, 0.78, 0.85);
        rock.castShadow = true;
        rightGroup.add(rock);
      }
    }
    // Weathered timber sleeper + straight gleaming steel rail + steady rolling wheel!
    const sleeper = new THREE.Mesh(bevelBox(2.35, 0.18, 0.52, 0.025), timberMat);
    sleeper.position.set(0, 0.74, 0.22);
    sleeper.castShadow = true;
    const railR = new THREE.Mesh(bevelBox(2.42, 0.22, 0.28, 0.03), steelMat);
    railR.position.set(0, 0.92, 0.22);
    const wheelR = new THREE.Mesh(wheelGeo, steelMat);
    wheelR.position.set(wheelX + 0.35, 1.62, 0.22);
    wheelR.rotation.z = -df * 0.25;
    wheelR.castShadow = true;
    const hubR = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#38bdf8", roughness: 0.35 }));
    wheelR.add(hubR);
    rightGroup.add(sleeper, railR, wheelR);

    // Animated blue drainage water droplets flowing cleanly DOWN through gravel gaps!
    const dropMat = new THREE.MeshBasicMaterial({ color: "#38bdf8", toneMapped: false });
    for (let d = 0; d < 6; d++) {
      const p = ((df * 0.055 + d / 6) % 1);
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), dropMat);
      drop.scale.set(0.75, 1.5, 0.75);
      drop.position.set(-0.85 + d * 0.34 + Math.sin(p * 12 + d) * 0.05, 0.65 - p * 1.55, 1.34);
      rightGroup.add(drop);
    }
    root.add(rightGroup);

    // 4. Two 360° camera/wheel-tracking characters reacting live on top of the cutaway (clearly framed inside 9:16!)
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE * 1.15);
    root.add(chars);
    root.updateMatrixWorld(true);
    const camD = chars.worldToLocal(camera.position.clone());
    const env: Env = {
      cam: [camD.x, camD.y, camD.z],
      light: [0.42, 0.78, 0.48],
      shadow: "#1e2742",
      shadowStrength: 0.48,
      shadowLength: 0.9,
      site: { color: "#eef4ff", ambient: "#8da8db", lamps: [] },
    };

    const commAct = evalAutoActing({ role: "secondary", frame, fps, seed: 4, beats: [{ f0, mood: isCracked ? "panic" : "shock" }] });
    const comm = buildWardrobeCharacter({
      wardrobe: "casual_commuter",
      x: -1.42, y: 0.64 + crackGrow * 0.16, z: -0.42, yaw: 0.48,
      faceCamera: 0.75,
      clip: isCracked ? "cower_duck" : "shock",
      frame, fps, seed: 4, env,
      face: isCracked ? { ...commAct.face, eyes: "panic", mouth: "scream", sweat: 1 } : commAct.face,
    });
    const engAct = evalAutoActing({ role: "lead", frame, fps, seed: 1, beats: [{ f0, mood: "smug" }] });
    const eng = buildWardrobeCharacter({
      wardrobe: "rail_engineer",
      x: 1.48, y: 0.68, z: -0.42, yaw: -0.52,
      faceCamera: 0.82,
      clip: "arms_crossed_smug",
      frame, fps, seed: 1, env,
      face: { ...engAct.face, eyes: "wink", mouth: "smug_grin" },
    });
    chars.add(comm.group, eng.group);

    // Crisp warm rim lamp from right so gravel rocks catch real specular relief
    const warmKey = new THREE.PointLight("#ffd694", 9.0, 12.0, 1.3);
    warmKey.position.set(2.4, 3.6, 3.2);
    root.add(warmKey);

    scene.add(root);
    return () => {
      scene.remove(root);
      disposeCharacter(comm.group);
      disposeCharacter(eng.group);
      root.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, camera, origin, f0, f1, crackFrame, frame, fps]);

  return null;
};
