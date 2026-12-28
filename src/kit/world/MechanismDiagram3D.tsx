// Reusable @RicksClips3000 3D Scientific Cutaway / Mechanism Diagram (Studio v7.2).
// Implements script.md I2/G11 ("shown from inside: cutaway, exploded view, path, X-ray").
// Mount inside a clean slate-blue cutaway beat (never pure #000 void!) during "You see..." / mechanism block.
import React, { useLayoutEffect } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { INK, inkMat } from "../../../kit/character/paint";
import { bevelBox } from "../../../kit/world/clutter";
import { paintedSignMat } from "../materials/paintedTextures";

export type MechanismKind = "eye_adaptation" | "pressure_bars";

export interface MechanismDiagram3DProps {
  kind?: MechanismKind;
  origin?: [number, number, number];
  /** Trigger frame when animation reveals (0..1 across 24 frames). */
  f0: number;
  f1: number;
  leftTitle?: string;
  rightTitle?: string;
  leftValue?: string;
  rightValue?: string;
}

function buildEyeHalf(opts: {
  x: number;
  isDarkAdapted: boolean;
  label: string;
  badge: string;
  progress: number;
  frame: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.position.set(opts.x, 0, 0);

  // Clean cutaway eyeball shell (cream sclera + navy rim)
  const sclera = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 24, 18, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.42, side: THREE.DoubleSide })
  );
  sclera.rotation.y = Math.PI;
  const hull = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 24, 18, 0, Math.PI),
    inkMat(INK, THREE.BackSide)
  );
  hull.rotation.y = Math.PI;
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.06, 10, 32),
    new THREE.MeshStandardMaterial({ color: "#93c5fd", roughness: 0.4 })
  );
  g.add(sclera, hull, rim);

  // Iris + Pupil (constricted in bright deck light, wide-open dilated behind eyepatch!)
  const pupilR = opts.isDarkAdapted ? 0.36 + Math.sin(opts.frame * 0.25) * 0.02 : 0.14;
  const iris = new THREE.Mesh(
    new THREE.CircleGeometry(0.56, 28),
    new THREE.MeshBasicMaterial({ color: opts.isDarkAdapted ? "#38bdf8" : "#f59e0b" })
  );
  iris.position.z = 0.08;
  const pupil = new THREE.Mesh(
    new THREE.CircleGeometry(pupilR, 24),
    new THREE.MeshBasicMaterial({ color: "#0f172a" })
  );
  pupil.position.z = 0.11;
  g.add(iris, pupil);

  // Incoming light rays (bright yellow sun arrows vs soft blue moonlight arrows)
  const rayCol = opts.isDarkAdapted ? "#7dd3fc" : "#fde047";
  const rayMat = new THREE.MeshBasicMaterial({ color: rayCol, toneMapped: false });
  const rayCount = opts.isDarkAdapted ? 5 : 3;
  const stopX = opts.isDarkAdapted ? -0.44 : -0.22;
  for (let i = 0; i < rayCount; i++) {
    const oy = (i - (rayCount - 1) / 2) * (opts.isDarkAdapted ? 0.14 : 0.12);
    const len = 0.72 * Math.min(1, Math.max(0.1, opts.progress * 1.3 - i * 0.08));
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, len, 8).rotateZ(Math.PI / 2), rayMat);
    shaft.position.set(stopX - 0.16 - len * 0.5, oy, 0.16);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.16, 6).rotateZ(-Math.PI / 2), rayMat);
    head.position.set(stopX - 0.08, oy, 0.16);
    g.add(shaft, head);
  }

  // Diegetic crisp painted title & metric badge (NEVER washed out by lighting!)
  const titleSign = new THREE.Mesh(
    bevelBox(1.85, 0.44, 0.08, 0.02),
    paintedSignMat(opts.label, opts.isDarkAdapted ? "#0c2e5c" : "#78350f", "#ffffff", true)
  );
  titleSign.position.set(0, 1.48, 0.08);
  const valSign = new THREE.Mesh(
    bevelBox(1.65, 0.5, 0.09, 0.02),
    paintedSignMat(opts.badge, opts.isDarkAdapted ? "#0369a1" : "#c2410c", "#ffffff", true)
  );
  valSign.position.set(0, -1.42, 0.12);
  g.add(titleSign, valSign);

  return g;
}

export const MechanismDiagram3D: React.FC<MechanismDiagram3DProps> = ({
  kind = "eye_adaptation",
  origin = [0, 3.2, 0],
  f0,
  f1,
  leftTitle = "MATA TERANG",
  rightTitle = "MATA PENUTUP",
  leftValue = "BUTA 25 MNT",
  rightValue = "SIAP 0.1 DTK",
}) => {
  const frame = useCurrentFrame();
  const { scene } = useThree();

  useLayoutEffect(() => {
    if (frame < f0 || frame >= f1) return;
    const progress = Math.min(1, (frame - f0 + 1) / 14);
    const root = new THREE.Group();
    root.name = `mechanism_diagram_${kind}_f${frame}`;
    root.position.set(...origin);
    root.userData.noAO = true;
    root.userData.noInk = true;

    // Clean deep-cobalt cutaway board (NO #000 black void, high contrast OB/BV!)
    const board = new THREE.Mesh(
      bevelBox(5.6, 4.4, 0.18, 0.08),
      new THREE.MeshBasicMaterial({ color: "#1d3566" })
    );
    board.position.z = -0.35;
    const frameRim = new THREE.Mesh(
      bevelBox(5.82, 4.62, 0.12, 0.1),
      new THREE.MeshBasicMaterial({ color: "#38bdf8", toneMapped: false })
    );
    frameRim.position.z = -0.4;
    const vsBar = new THREE.Mesh(
      bevelBox(0.08, 3.2, 0.06, 0.02),
      new THREE.MeshBasicMaterial({ color: "#93c5fd", toneMapped: false })
    );
    vsBar.position.z = -0.15;
    root.add(frameRim, board, vsBar);

    if (kind === "eye_adaptation") {
      root.add(
        buildEyeHalf({ x: -1.35, isDarkAdapted: false, label: leftTitle, badge: leftValue, progress, frame }),
        buildEyeHalf({ x: 1.35, isDarkAdapted: true, label: rightTitle, badge: rightValue, progress, frame })
      );
    } else {
      // Reusable generic 2-column comparison bar chart cutaway
      const lh = 0.65 + 1.85 * progress;
      const rh = 0.45 + 0.55 * progress;
      const lBar = new THREE.Mesh(bevelBox(0.95, lh, 0.35, 0.05), new THREE.MeshBasicMaterial({ color: "#f97316", toneMapped: false }));
      lBar.position.set(-1.25, -1.0 + lh * 0.5, 0.1);
      const rBar = new THREE.Mesh(bevelBox(0.95, rh, 0.35, 0.05), new THREE.MeshBasicMaterial({ color: "#38bdf8", toneMapped: false }));
      rBar.position.set(1.25, -1.0 + rh * 0.5, 0.1);
      const lLbl = new THREE.Mesh(bevelBox(1.85, 0.44, 0.08, 0.02), paintedSignMat(leftValue, "#78350f", "#fde047", true));
      lLbl.position.set(-1.25, -1.42, 0.12);
      const rLbl = new THREE.Mesh(bevelBox(1.85, 0.44, 0.08, 0.02), paintedSignMat(rightValue, "#0c2e5c", "#7dd3fc", true));
      rLbl.position.set(1.25, -1.42, 0.12);
      root.add(lBar, rBar, lLbl, rLbl);
    }

    scene.add(root);
    return () => {
      scene.remove(root);
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) mat?.dispose?.();
      });
    };
  }, [scene, kind, origin, f0, f1, leftTitle, rightTitle, leftValue, rightValue, frame]);

  return null;
};
