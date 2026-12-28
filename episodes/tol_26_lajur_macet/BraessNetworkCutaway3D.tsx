// REAL 3D Braess's Paradox 4-Node Diamond Network Cutaway (Studio v7.8 — ZERO flat 2D slides!)
// Visualizes 4,000 cars splitting cleanly 2,000/2,000 (65 MIN GREEN) -> golden 0-min shortcut bridge drops in ->
// EVERY driver floods the shortcut -> both narrow bridges choke -> commute spikes to 80 MIN RED!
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
  paintedWoodMat,
} from "../../src/kit";
import { disposeCharacter, type Env } from "../../kit/character/build";
import { buildToyCar3D } from "./highwayAssets";

export interface BraessNetworkCutaway3DProps {
  f0: number;
  f1: number;
  shortcutF: number;
  origin?: [number, number, number];
  fps?: number;
}

const _braessBoardCache = new Map<string, THREE.Material>();
function makeBoardMat(main: string, sub: string, borderHex: string): THREE.Material {
  const key = `${main}|${sub}|${borderHex}`;
  const hit = _braessBoardCache.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") {
    const fb = new THREE.MeshStandardMaterial({ color: "#0f172a" });
    fb.userData.sharedAsset = true;
    _braessBoardCache.set(key, fb);
    return fb;
  }
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 192;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0f172a";
  g.fillRect(0, 0, 768, 192);
  g.strokeStyle = borderHex;
  g.lineWidth = 10;
  g.strokeRect(10, 10, 748, 172);
  g.fillStyle = "#f8fafc";
  g.textAlign = "center";
  g.font = "900 42px Arial, sans-serif";
  g.fillText(main, 384, 84);
  g.fillStyle = borderHex;
  g.font = "900 32px Arial, sans-serif";
  g.fillText(sub, 384, 146);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData.sharedAsset = true;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 });
  m.userData.sharedAsset = true;
  _braessBoardCache.set(key, m);
  return m;
}

export const BraessNetworkCutaway3D: React.FC<BraessNetworkCutaway3DProps> = ({
  f0,
  f1,
  shortcutF,
  origin = [0, 0, 0],
  fps = 30,
}) => {
  const frame = useCurrentFrame();
  const { scene, camera } = useThree();

  useLayoutEffect(() => {
    if (frame < f0 || frame >= f1) return;
    const isOpen = frame >= shortcutF;
    const openT = isOpen ? Math.min(1, (frame - shortcutF) / 36) : 0;

    const root = new THREE.Group();
    root.name = `braess_cutaway3d_f${frame}`;
    root.position.set(...origin);

    const earthM = paintedPbrSurface("earth_cross_section", [6, 2]);
    const roadM = paintedPbrSurface("wet_asphalt", [4, 2]);
    const concreteM = paintedPbrSurface("platform_concrete", [4, 2]);
    const woodCut = paintedWoodMat("#c98d4b", [3, 1]);
    const greenM = new THREE.MeshBasicMaterial({ color: "#22c55e", toneMapped: false });
    const redM = new THREE.MeshBasicMaterial({ color: "#ef4444", toneMapped: false });
    const goldM = new THREE.MeshStandardMaterial({
      color: "#facc15",
      emissive: "#d97706",
      emissiveIntensity: 0.65,
      roughness: 0.28,
      metalness: 0.65,
    });

    // Sliced earth & concrete pedestal slab (real architectural cutaway!)
    const slab = new THREE.Mesh(bevelBox(13.6, 1.35, 8.6, 0.1), earthM);
    slab.position.set(0, -0.68, 0);
    slab.receiveShadow = true;
    const topCap = new THREE.Mesh(bevelBox(13.8, 0.24, 8.8, 0.05), concreteM);
    topCap.position.set(0, 0.04, 0);
    topCap.receiveShadow = true;
    const cutTrim = new THREE.Mesh(bevelBox(13.9, 0.18, 0.12, 0.02), woodCut);
    cutTrim.position.set(0, 0.04, 4.4);
    root.add(slab, topCap, cutTrim);

    // 4 Diamond Nodes: START (-5.0,0), A (0,-2.6), B (0,2.6), FINISH (5.0,0)
    const nodes: Array<[number, number, string]> = [
      [-5.0, 0, "#38bdf8"],
      [0, -2.55, isOpen ? "#ef4444" : "#22c55e"],
      [0, 2.55, isOpen ? "#ef4444" : "#22c55e"],
      [5.0, 0, "#f8fafc"],
    ];
    for (const [nx, nz, col] of nodes) {
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.88, 0.96, 0.34, 20),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.42 })
      );
      pad.position.set(nx, 0.32, nz);
      pad.castShadow = true;
      root.add(pad);
    }

    // Helper to build a raised angled road strip between 2 XZ points
    const addRoad = (x0: number, z0: number, x1: number, z1: number, mat: THREE.Material, y = 0.28, w = 1.05) => {
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      const r = new THREE.Mesh(bevelBox(len, 0.18, w, 0.03), mat);
      r.position.set((x0 + x1) * 0.5, y, (z0 + z1) * 0.5);
      r.rotation.y = -Math.atan2(dz, dx);
      r.castShadow = true;
      r.receiveShadow = true;
      root.add(r);
      return r;
    };

    // Upper route: Start -> A (narrow variable T/100) + A -> Finish (45m wide highway)
    addRoad(-5.0, 0, 0, -2.55, roadM, 0.28, 0.92);
    addRoad(0, -2.55, 5.0, 0, roadM, 0.28, 1.38);
    // Lower route: Start -> B (45m wide highway) + B -> Finish (narrow variable T/100)
    addRoad(-5.0, 0, 0, 2.55, roadM, 0.28, 1.38);
    addRoad(0, 2.55, 5.0, 0, roadM, 0.28, 0.92);

    // Status edge strips glow GREEN (65 min) -> RED (80 min jam!)
    const stripM = isOpen ? redM : greenM;
    addRoad(-5.0, 0, 0, -2.55, stripM, 0.39, 0.16);
    addRoad(0, 2.55, 5.0, 0, stripM, 0.39, 0.16);

    // Golden 0-minute shortcut bridge dropping from sky between A and B!
    if (openT > 0.01) {
      const dropY = 0.42 + (1 - openT) * 3.8;
      const bridge = new THREE.Mesh(bevelBox(0.95, 0.22, 4.9, 0.04), goldM);
      bridge.position.set(0, dropY, 0);
      bridge.castShadow = true;
      root.add(bridge);
    }

    // Live animated tiny 3D cars traversing the diamond!
    const colors = ["#ef4444", "#3b82f6", "#f8fafc", "#facc15", "#10b981"];
    const carCount = 12;
    const speed = isOpen ? 0.006 : 0.013;
    for (let i = 0; i < carCount; i++) {
      const u = ((frame * speed + i / carCount) % 1);
      let cx = 0;
      let cz = 0;
      let yaw = 0;
      if (!isOpen) {
        // Balanced split: 6 cars upper, 6 cars lower!
        const upper = i % 2 === 0;
        if (u < 0.5) {
          const t = u * 2;
          cx = -5.0 + t * 5.0;
          cz = upper ? -t * 2.55 : t * 2.55;
          yaw = upper ? -Math.atan2(-2.55, 5) : -Math.atan2(2.55, 5);
        } else {
          const t = (u - 0.5) * 2;
          cx = t * 5.0;
          cz = upper ? -2.55 + t * 2.55 : 2.55 - t * 2.55;
          yaw = upper ? -Math.atan2(2.55, 5) : -Math.atan2(-2.55, 5);
        }
      } else {
        // BRAESS TRAP: EVERY car selfishly takes Start -> A -> Shortcut -> B -> Finish!
        if (u < 0.36) {
          const t = u / 0.36;
          cx = -5.0 + t * 5.0;
          cz = -t * 2.55;
          yaw = -Math.atan2(-2.55, 5);
        } else if (u < 0.64) {
          const t = (u - 0.36) / 0.28;
          cx = 0;
          cz = -2.55 + t * 5.1;
          yaw = Math.PI;
        } else {
          const t = (u - 0.64) / 0.36;
          cx = t * 5.0;
          cz = 2.55 - t * 2.55;
          yaw = -Math.atan2(-2.55, 5);
        }
      }
      const car = buildToyCar3D(colors[i % colors.length], isOpen, 0.34);
      car.position.set(cx, 0.38, cz);
      car.rotation.y = yaw + Math.PI / 2;
      root.add(car);
    }

    // Crisp diegetic highway board at rear showing real Braess math (flat PlaneGeometry = zero UV crop!)
    const boardBack = new THREE.Mesh(bevelBox(7.0, 1.85, 0.2, 0.05), concreteM);
    boardBack.position.set(0, 2.55, -4.1);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(6.7, 1.65),
      makeBoardMat(
        isOpen ? "PINTAS 0 MNT: 80 MENIT!" : "2 JALUR SEIMBANG: 65 MENIT",
        isOpen ? "4.000 MOBIL NUMPUK (+15 MNT)" : "2.000 ATAS  |  2.000 BAWAH",
        isOpen ? "#ef4444" : "#22c55e"
      )
    );
    board.position.set(0, 2.55, -3.98);
    const bPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.2, 8), concreteM);
    bPostL.position.set(-2.6, 1.1, -4.1);
    const bPostR = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.2, 8), concreteM);
    bPostR.position.set(2.6, 1.1, -4.1);
    root.add(boardBack, board, bPostL, bPostR);

    // Real 360° camera-tracking characters reacting beside the 3D diamond!
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    root.add(chars);
    root.updateMatrixWorld(true);
    const camD = chars.worldToLocal(camera.position.clone());
    const env: Env = {
      cam: [camD.x, camD.y, camD.z],
      light: [0.45, 0.72, 0.52],
      shadow: "#1e293b",
      shadowStrength: 0.48,
      shadowLength: 1.2,
      site: { color: "#fff1d0", ambient: "#b8c7ea", lamps: [] },
    };
    const engAct = evalAutoActing({ role: "lead", frame, fps, seed: 1, beats: [{ f0, mood: isOpen ? "panic" : "explain" }] });
    const eng = buildWardrobeCharacter({
      wardrobe: "rail_engineer",
      x: -5.45,
      y: 0.16,
      z: 3.15,
      yaw: 0.65,
      faceCamera: 0.82,
      clip: isOpen ? "facepalm" : "point_explain",
      frame,
      fps,
      seed: 1,
      env,
      face: engAct.face,
    });
    const budiAct = evalAutoActing({ role: "secondary", frame, fps, seed: 4, beats: [{ f0, mood: isOpen ? "shock" : "smug" }] });
    const budi = buildWardrobeCharacter({
      wardrobe: "mall_visitor",
      x: 5.45,
      y: 0.16,
      z: 3.15,
      yaw: -0.65,
      lookAt: [0, 0.8, 0],
      clip: isOpen ? "shock" : "arms_crossed_smug",
      frame,
      fps,
      seed: 4,
      env,
      face: budiAct.face,
    });
    chars.add(eng.group, budi.group);

    scene.add(root);
    return () => {
      scene.remove(root);
      disposeCharacter(eng.group);
      disposeCharacter(budi.group);
      root.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, camera, origin, f0, f1, shortcutF, frame, fps]);

  return null;
};
