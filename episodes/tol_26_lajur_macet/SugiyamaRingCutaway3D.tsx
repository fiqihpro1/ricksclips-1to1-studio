// REAL 3D Sugiyama (2008) 22-Car 230m Circular Ring Phantom Traffic Jam Cutaway (Studio v7.8!)
// All 22 cars cruise forward around the ring at 30 km/h while a glowing crimson stop-and-go brake wave
// travels BACKWARD around the loop at ~20 km/h!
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
import { buildToyCar3D } from "./highwayAssets";

export interface SugiyamaRingCutaway3DProps {
  f0: number;
  f1: number;
  jamStartF: number;
  origin?: [number, number, number];
  fps?: number;
}

const _ringSignCache = new Map<boolean, THREE.Material>();
function makeRingSignMat(jamActive: boolean): THREE.Material {
  const hit = _ringSignCache.get(jamActive);
  if (hit) return hit;
  if (typeof document === "undefined") {
    const fb = new THREE.MeshStandardMaterial({ color: "#0f172a" });
    fb.userData.sharedAsset = true;
    _ringSignCache.set(jamActive, fb);
    return fb;
  }
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 192;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0f172a";
  g.fillRect(0, 0, 640, 192);
  g.strokeStyle = jamActive ? "#ef4444" : "#38bdf8";
  g.lineWidth = 10;
  g.strokeRect(10, 10, 620, 172);
  g.fillStyle = "#fefefe";
  g.textAlign = "center";
  g.font = "900 36px Arial, sans-serif";
  g.fillText("22 MOBIL · LINGKARAN 230 M", 320, 78);
  g.fillStyle = jamActive ? "#ef4444" : "#22c55e";
  g.font = "900 28px Arial, sans-serif";
  g.fillText(jamActive ? "WAVE REM MUNDUR 20 KM/JAM!" : "LANCAR STABIL 30 KM/JAM", 320, 142);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData.sharedAsset = true;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 });
  m.userData.sharedAsset = true;
  _ringSignCache.set(jamActive, m);
  return m;
}

export const SugiyamaRingCutaway3D: React.FC<SugiyamaRingCutaway3DProps> = ({
  f0,
  f1,
  jamStartF,
  origin = [0, 0, 0],
  fps = 30,
}) => {
  const frame = useCurrentFrame();
  const { scene, camera } = useThree();

  useLayoutEffect(() => {
    if (frame < f0 || frame >= f1) return;
    const jamActive = frame >= jamStartF;
    const jamStrength = jamActive ? Math.min(1, (frame - jamStartF) / 70) : 0;

    const root = new THREE.Group();
    root.name = `sugiyama_ring_f${frame}`;
    root.position.set(...origin);

    const R = 5.4;
    const asphalt = paintedPbrSurface("wet_asphalt", [10, 3]);
    const concrete = paintedPbrSurface("platform_concrete", [6, 6]);
    const earth = paintedPbrSurface("earth_cross_section", [6, 2]);

    // Circular raised test pad cutaway
    const baseEarth = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.4, 1.3, 36), earth);
    baseEarth.position.y = -0.65;
    const grass = new THREE.Mesh(
      new THREE.CylinderGeometry(4.35, 4.35, 0.24, 36),
      new THREE.MeshStandardMaterial({ color: "#3f7d4c", roughness: 0.92 })
    );
    grass.position.y = 0.08;
    const track = new THREE.Mesh(
      new THREE.RingGeometry(4.38, 6.42, 48).rotateX(-Math.PI / 2),
      asphalt
    );
    track.position.y = 0.16;
    track.receiveShadow = true;
    const curbOut = new THREE.Mesh(new THREE.TorusGeometry(6.48, 0.18, 8, 48).rotateX(Math.PI / 2), concrete);
    curbOut.position.y = 0.22;
    const curbIn = new THREE.Mesh(new THREE.TorusGeometry(4.32, 0.16, 8, 48).rotateX(Math.PI / 2), concrete);
    curbIn.position.y = 0.22;
    root.add(baseEarth, grass, track, curbOut, curbIn);

    // Center observation tower podium with signboard
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.9, 18), concrete);
    tower.position.y = 0.55;
    tower.castShadow = true;
    const boardBack = new THREE.Mesh(bevelBox(5.4, 1.72, 0.18, 0.05), concrete);
    boardBack.position.set(0, 3.05, -0.4);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(5.15, 1.52), makeRingSignMat(jamActive));
    board.position.set(0, 3.05, -0.29);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.2, 8), concrete);
    pole.position.set(0, 1.7, -0.4);
    root.add(tower, boardBack, board, pole);

    // Backward-moving crimson phantom brake shockwave arc (counter-direction to forward cars!)
    const waveAngle = -frame * 0.022;
    if (jamStrength > 0.08) {
      const waveArc = new THREE.Mesh(
        new THREE.RingGeometry(4.35, 6.45, 24, 1, waveAngle - 0.55, 1.1).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({
          color: "#ef4444",
          transparent: true,
          opacity: 0.48 * jamStrength,
          side: THREE.DoubleSide,
          toneMapped: false,
        })
      );
      waveArc.position.y = 0.19;
      root.add(waveArc);
    }

    // EXACTLY 22 painted 3D cars cruising forward (+theta) with density clustering inside backward shockwave!
    const N = 22;
    const palette = ["#ef4444", "#3b82f6", "#f8fafc", "#facc15", "#10b981", "#f97316"];
    for (let i = 0; i < N; i++) {
      const baseTheta = (i / N) * Math.PI * 2 + frame * 0.018;
      // Smooth wave bunching around waveAngle when jam active!
      const dRaw = Math.atan2(Math.sin(baseTheta - waveAngle), Math.cos(baseTheta - waveAngle));
      const bunchShift = jamStrength * -0.42 * Math.sin(dRaw) * Math.exp(-dRaw * dRaw * 1.4);
      const theta = baseTheta + bunchShift;
      const inJam = jamStrength > 0.15 && Math.abs(dRaw) < 0.72;

      const car = buildToyCar3D(palette[i % palette.length], inJam, 0.36);
      car.position.set(Math.cos(theta) * R, 0.16, Math.sin(theta) * R);
      // Tangent heading facing forward (+theta)
      car.rotation.y = -theta;
      root.add(car);
    }

    // Researcher watching inside the center circle!
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    root.add(chars);
    root.updateMatrixWorld(true);
    const camD = chars.worldToLocal(camera.position.clone());
    const env: Env = {
      cam: [camD.x, camD.y, camD.z],
      light: [0.45, 0.75, 0.45],
      shadow: "#1e293b",
      shadowStrength: 0.46,
      shadowLength: 1.1,
      site: { color: "#fff1d0", ambient: "#b8c7ea", lamps: [] },
    };
    const sciAct = evalAutoActing({ role: "lead", frame, fps, seed: 2, beats: [{ f0, mood: jamActive ? "shock" : "explain" }] });
    const sci = buildWardrobeCharacter({
      wardrobe: "hvac_engineer",
      x: 0.0,
      y: 1.0,
      z: 0.65,
      yaw: 0.0,
      faceCamera: 0.85,
      clip: jamActive ? "point_explain" : "idle_chill",
      frame,
      fps,
      seed: 2,
      env,
      face: sciAct.face,
    });
    chars.add(sci.group);

    scene.add(root);
    return () => {
      scene.remove(root);
      disposeCharacter(sci.group);
      root.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, camera, origin, f0, f1, jamStartF, frame, fps]);

  return null;
};
