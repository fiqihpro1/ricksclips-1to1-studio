// REAL 3D Cheonggyecheon Seoul Highway-to-River Transformation Cutaway (Studio v7.8!)
// Morphs from cramped 6-lane elevated concrete expressway packed with 168,000 cars/day ->
// lifted/demolished deck -> shimmering blue 5.84 km river park + green BRT rapid bus lanes!
import React, { useLayoutEffect } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bevelBox } from "../../kit/world/clutter";
import {
  buildWardrobeCharacter,
  D_SCALE,
  evalAutoActing,
  paintedPbrSurface,
} from "../../src/kit";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { buildBusBRT3D, buildToyCar3D } from "./highwayAssets";

export interface CheonggyecheonCutaway3DProps {
  f0: number;
  f1: number;
  demoStartF: number;
  origin?: [number, number, number];
  fps?: number;
}

const _seoulBoardCache = new Map<boolean, THREE.Material>();
function makeSeoulBoardMat(restored: boolean): THREE.Material {
  const hit = _seoulBoardCache.get(restored);
  if (hit) return hit;
  if (typeof document === "undefined") {
    const fb = new THREE.MeshStandardMaterial({ color: "#0f172a" });
    fb.userData.sharedAsset = true;
    _seoulBoardCache.set(restored, fb);
    return fb;
  }
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 176;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0f172a";
  g.fillRect(0, 0, 768, 176);
  g.strokeStyle = restored ? "#38bdf8" : "#f97316";
  g.lineWidth = 10;
  g.strokeRect(10, 10, 748, 156);
  g.fillStyle = "#fefefe";
  g.textAlign = "center";
  g.font = "900 38px Arial, sans-serif";
  g.fillText("CHEONGGYECHEON · SEOUL", 384, 72);
  g.fillStyle = restored ? "#38bdf8" : "#facc15";
  g.font = "900 29px Arial, sans-serif";
  g.fillText(restored ? "SUNGAI 5,84 KM + BUS CEPAT BRT" : "TOL 6 LAJUR · 168.000 MOBIL/HARI", 384, 132);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData.sharedAsset = true;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 });
  m.userData.sharedAsset = true;
  _seoulBoardCache.set(restored, m);
  return m;
}

export const CheonggyecheonCutaway3D: React.FC<CheonggyecheonCutaway3DProps> = ({
  f0,
  f1,
  demoStartF,
  origin = [0, 0, 0],
  fps = 30,
}) => {
  const frame = useCurrentFrame();
  const { scene, camera } = useThree();

  useLayoutEffect(() => {
    if (frame < f0 || frame >= f1) return;
    const rawT = frame >= demoStartF ? Math.min(1, (frame - demoStartF) / 140) : 0;
    const restored = rawT > 0.55;

    const root = new THREE.Group();
    root.name = `seoul_cutaway3d_f${frame}`;
    root.position.set(...origin);

    const concrete = paintedPbrSurface("platform_concrete", [6, 3]);
    const asphalt = paintedPbrSurface("wet_asphalt", [6, 3]);
    const earth = paintedPbrSurface("earth_cross_section", [6, 2]);
    const waterM = new THREE.MeshStandardMaterial({ color: "#0ea5e9", roughness: 0.16, metalness: 0.25, transparent: true, opacity: 0.88 });
    const treeM = new THREE.MeshStandardMaterial({ color: "#15803d", roughness: 0.9 });
    const trunkM = new THREE.MeshStandardMaterial({ color: "#5c3a21", roughness: 0.92 });

    // Lower earth basin containing the shimmering blue restored stream!
    const groundL = new THREE.Mesh(bevelBox(4.8, 1.4, 14.0, 0.08), earth);
    groundL.position.set(-4.6, -0.35, 0);
    const groundR = new THREE.Mesh(bevelBox(4.8, 1.4, 14.0, 0.08), earth);
    groundR.position.set(4.6, -0.35, 0);
    const stream = new THREE.Mesh(bevelBox(4.4, 0.35, 14.0, 0.04), waterM);
    stream.position.set(0, -0.35 + rawT * 0.25, 0);
    const bed = new THREE.Mesh(bevelBox(14.0, 0.6, 14.0, 0.05), concrete);
    bed.position.set(0, -1.05, 0);
    root.add(groundL, groundR, stream, bed);

    // Side city surface boulevards + lush green pedestrian riverbanks + BRT lanes!
    for (const sx of [-1, 1]) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 14.0).rotateX(-Math.PI / 2), asphalt);
      road.position.set(sx * 5.0, 0.38, 0);
      road.receiveShadow = true;
      const bank = new THREE.Mesh(bevelBox(1.4, 0.22, 14.0, 0.04), concrete);
      bank.position.set(sx * 2.8, 0.42, 0);
      root.add(road, bank);

      // BRT dedicated rapid bus gliding smoothly along side avenue once restored!
      const busZ = ((frame * 0.11 * sx + 7) % 14 + 14) % 14 - 7;
      const bus = buildBusBRT3D(sx > 0 ? "#0284c7" : "#16a34a", 0.56);
      bus.position.set(sx * 4.7, 0.38, busZ);
      bus.rotation.y = sx > 0 ? Math.PI : 0;
      root.add(bus);

      // Trees sprouting along riverbank as elevated highway lifts away!
      if (rawT > 0.25) {
        const sc = Math.min(1, (rawT - 0.25) * 1.6);
        for (let tz = -5; tz <= 5; tz += 3.3) {
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.0 * sc, 7), trunkM);
          trunk.position.set(sx * 2.85, 0.5 + 0.5 * sc, tz);
          const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.68 * sc, 0), treeM);
          crown.position.set(sx * 2.85, 0.5 + 1.25 * sc, tz);
          root.add(trunk, crown);
        }
      }
    }

    // Elevated 6-lane concrete expressway deck LIFTING & DISAPPEARING during demolition!
    if (rawT < 0.96) {
      const deckGroup = new THREE.Group();
      const liftY = 2.6 + rawT * 6.5;
      deckGroup.position.set(0, liftY, 0);
      deckGroup.rotation.z = rawT * 0.18;
      const deck = new THREE.Mesh(bevelBox(5.6, 0.48, 13.8, 0.06), asphalt);
      deck.castShadow = true;
      deckGroup.add(deck);
      for (const sx of [-2.4, 2.4]) {
        const p = new THREE.Mesh(bevelBox(0.32, 0.65, 13.8, 0.03), concrete);
        p.position.set(sx, 0.35, 0);
        deckGroup.add(p);
      }
      // Jammed red-lit cars trapped on old viaduct before demolition
      for (let i = 0; i < 6; i++) {
        const c = buildToyCar3D(i % 2 === 0 ? "#ef4444" : "#f8fafc", true, 0.46);
        c.position.set((i % 2 === 0 ? -1.1 : 1.1), 0.25, -4.6 + i * 1.8);
        deckGroup.add(c);
      }
      root.add(deckGroup);
    }

    // Info sign board behind corridor (flat PlaneGeometry = zero UV crop!)
    const signBack = new THREE.Mesh(bevelBox(7.4, 1.82, 0.2, 0.05), concrete);
    signBack.position.set(0, 4.35, -6.4);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.1, 1.62), makeSeoulBoardMat(restored));
    sign.position.set(0, 4.35, -6.28);
    root.add(signBack, sign);

    // Commuter observing cleanly on the riverside bank!
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    root.add(chars);
    root.updateMatrixWorld(true);
    const camD = chars.worldToLocal(camera.position.clone());
    const env: Env = {
      cam: [camD.x, camD.y, camD.z],
      light: [0.48, 0.72, 0.5],
      shadow: "#1e293b",
      shadowStrength: 0.46,
      shadowLength: 1.1,
      site: { color: "#fff1d0", ambient: "#b8c7ea", lamps: [] },
    };
    const act = evalAutoActing({ role: "lead", frame, fps, seed: 3, beats: [{ f0, mood: restored ? "happy" : "shock" }] });
    const comm = buildWardrobeCharacter({
      wardrobe: "casual_commuter",
      x: 2.85,
      y: 0.54,
      z: 3.6,
      yaw: -0.45,
      faceCamera: 0.85,
      clip: restored ? "cheer_jump" : "cower_duck",
      frame,
      fps,
      seed: 3,
      env,
      face: act.face,
    });
    chars.add(comm.group);

    scene.add(root);
    return () => {
      scene.remove(root);
      disposeCharacter(comm.group);
      root.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, camera, origin, f0, f1, demoStartF, frame, fps]);

  return null;
};
