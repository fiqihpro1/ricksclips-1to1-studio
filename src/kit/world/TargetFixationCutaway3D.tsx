// Studio v8.2 Asset-First Real Lit 3D Mechanical & Cognitive Cutaway:
// Target Fixation Brain-to-Wheel Steering Mechanism (`insting_bikin_nabrak`)!
// Shows side-by-side 3D asphalt road cross-sections with deep layered bedrock underneath (ZERO floating slab!),
// sculpted 3D steering wheels, front axle + rotating 5-spoke wheels, glowing red laser gaze line locked onto a
// roadside steel utility pole ("LIHAT TIANG = BELOK KE TIANG!") vs emerald green open-road gaze ("LIHAT JALAN = AMAN!"),
// animated deterministically by `frame` so viewers understand Target Fixation physics in 1 second!
import React, { useLayoutEffect } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bevelBox } from "../../../kit/world/clutter";
import { paintedPbrSurface } from "./WorldCraftKit";

const _tfMatCache = new Map<string, THREE.MeshBasicMaterial>();

function makeBannerMat(key: string, label: string, bg: string, border: string): THREE.MeshBasicMaterial {
  const hit = _tfMatCache.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") {
    const fb = new THREE.MeshBasicMaterial({ color: bg });
    fb.userData.sharedAsset = true;
    _tfMatCache.set(key, fb);
    return fb;
  }
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = border;
  g.lineWidth = 10;
  g.strokeRect(6, 6, 500, 116);
  g.fillStyle = "#ffffff";
  g.font = "900 32px Arial, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(label, 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.userData.sharedAsset = true;
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  mat.userData.sharedAsset = true;
  _tfMatCache.set(key, mat);
  return mat;
}

function buildMiniAxleAndWheel(steerRad: number, wheelColor: string, accentHex: string): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: "#94a3b8", roughness: 0.35, metalness: 0.78 });
  const tireMat = new THREE.MeshStandardMaterial({ color: "#181c24", roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.25, metalness: 0.82 });
  const accent = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.35, metalness: 0.25 });

  // Steering column + sculpted steering wheel rim with spokes & top marker band!
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.35, 12), steel);
  col.position.set(0, 0.72, 0.7);
  col.rotation.x = 0.55;
  g.add(col);

  const steerPivot = new THREE.Group();
  steerPivot.position.set(0, 1.32, 1.08);
  steerPivot.rotation.x = -0.35;
  steerPivot.rotation.z = -steerRad * 2.4;
  const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 12, 28), tireMat);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16).rotateX(Math.PI / 2), accent);
  const spokeH = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.055, 0.04), rimMat);
  const spokeV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.04), rimMat);
  spokeV.position.y = -0.17;
  const topMark = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.095), accent);
  topMark.position.y = 0.36;
  steerPivot.add(wheelRing, hub, spokeH, spokeV, topMark);
  g.add(steerPivot);

  // Front axle bar + tie rod + left/right steered wheels!
  const axle = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.09, 0.12), steel);
  axle.position.set(0, 0.34, -0.35);
  const bodyBlock = new THREE.Mesh(bevelBox(1.45, 0.22, 1.4, 0.05), new THREE.MeshStandardMaterial({ color: wheelColor, roughness: 0.32, metalness: 0.25 }));
  bodyBlock.position.set(0, 0.44, 0.05);
  bodyBlock.castShadow = true;
  g.add(axle, bodyBlock);

  for (const sx of [-0.95, 0.95]) {
    const wPivot = new THREE.Group();
    wPivot.position.set(sx, 0.34, -0.35);
    wPivot.rotation.y = -steerRad;
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 22).rotateZ(Math.PI / 2), tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.24, 14).rotateZ(Math.PI / 2), rimMat);
    wPivot.add(tire, rim);
    g.add(wPivot);
  }
  return g;
}

export const TargetFixationCutaway3D: React.FC<{
  f0: number;
  f1: number;
  origin?: [number, number, number];
  fps?: number;
}> = ({ f0, f1, origin = [0, 0, 0] }) => {
  const frame = useCurrentFrame();
  const { scene } = useThree();

  useLayoutEffect(() => {
    const root = new THREE.Group();
    root.name = `target_fixation_cutaway_f${frame}`;
    root.position.set(...origin);

    const dur = Math.max(1, f1 - f0);
    const u = Math.max(0, Math.min(1, (frame - f0) / dur));
    const asphalt = paintedPbrSurface("asphalt_road", [4, 4]);
    const earth = paintedPbrSurface("earth_cross_section", [4, 2]);
    const steel = paintedPbrSurface("brushed_steel", [1, 2]);
    const iron = paintedPbrSurface("cast_iron", [1, 2]);
    const yellowLine = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.6 });
    const whiteLine = new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.6 });

    // 1. Massive solid bedrock + layered subterranean road cross-section (ZERO void gap!)
    const bedrock = new THREE.Mesh(new THREE.BoxGeometry(28, 3.6, 22), earth);
    bedrock.position.set(0, -1.9, -2.5);
    bedrock.receiveShadow = true;
    const roadSlab = new THREE.Mesh(bevelBox(12.8, 0.24, 14.0, 0.04), asphalt);
    roadSlab.position.set(0, -0.08, -2.0);
    roadSlab.receiveShadow = true;
    root.add(bedrock, roadSlab);

    // Center divider wall splitting LEFT (Target Fixation Fail) vs RIGHT (Open Road Safe)
    const divider = new THREE.Mesh(bevelBox(0.24, 0.42, 13.4, 0.03), steel);
    divider.position.set(0, 0.22, -2.0);
    divider.castShadow = true;
    root.add(divider);

    // Road lane dashes on both test bays
    for (const laneX of [-3.2, 3.2]) {
      for (let z = -7.2; z <= 3.2; z += 1.6) {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.8), laneX < 0 ? yellowLine : whiteLine);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(laneX, 0.05, z);
        root.add(dash);
      }
    }

    // 2. LEFT BAY (-3.0): TARGET FIXATION -> eyes lock RED onto pole -> steering unconsciously pulls +0.44 rad INTO pole!
    const failSteer = Math.min(0.46, u * 0.72);
    const leftChassis = buildMiniAxleAndWheel(failSteer, "#dc2626", "#ef4444");
    leftChassis.position.set(-3.0 + Math.pow(u, 1.5) * 1.15, 0.05, 1.85 - u * 4.4);
    leftChassis.rotation.y = -failSteer * 0.65;
    root.add(leftChassis);

    // Target steel utility pole on left shoulder + pulsing crimson target ring!
    const leftPole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.4, 14), iron);
    leftPole.position.set(-1.35, 1.7, -3.55);
    leftPole.castShadow = true;
    const redGlow = new THREE.MeshBasicMaterial({ color: "#ff3333", toneMapped: false });
    const ringPulse = 1 + Math.sin(frame * 0.45) * 0.14;
    const redRing = new THREE.Mesh(new THREE.TorusGeometry(0.42 * ringPulse, 0.045, 10, 24), redGlow);
    redRing.position.set(-1.35, 1.45, -3.55);
    root.add(leftPole, redRing);

    // Glowing RED gaze beam from driver eye position straight to the utility pole!
    const eyeL = new THREE.Vector3(leftChassis.position.x, 1.58, leftChassis.position.z + 0.85);
    const poleHit = new THREE.Vector3(-1.35, 1.45, -3.55);
    const gazeCurveL = new THREE.LineCurve3(eyeL, poleHit);
    const gazeBeamL = new THREE.Mesh(new THREE.TubeGeometry(gazeCurveL, 8, 0.045, 8, false), redGlow);
    root.add(gazeBeamL);

    // 3. RIGHT BAY (+3.0): SAFE GAZE -> eyes look GREEN down open lane -> steering smoothly dodges pole!
    const safeSteer = -0.24 * Math.sin(Math.min(1, u * 1.35) * Math.PI);
    const rightChassis = buildMiniAxleAndWheel(safeSteer, "#15803d", "#22c55e");
    rightChassis.position.set(3.25 - Math.sin(Math.min(1, u * 1.2) * Math.PI) * 0.55, 0.05, 1.85 - u * 5.2);
    rightChassis.rotation.y = -safeSteer * 0.55;
    root.add(rightChassis);

    const rightPole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.4, 14), iron);
    rightPole.position.set(4.85, 1.7, -3.55);
    rightPole.castShadow = true;
    const greenGlow = new THREE.MeshBasicMaterial({ color: "#22c55e", toneMapped: false });
    const eyeR = new THREE.Vector3(rightChassis.position.x, 1.58, rightChassis.position.z + 0.85);
    const safeGoal = new THREE.Vector3(2.85, 0.85, -6.4);
    const gazeBeamR = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(eyeR, safeGoal), 8, 0.045, 8, false), greenGlow);
    const greenGoalRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.045, 10, 24), greenGlow);
    greenGoalRing.position.copy(safeGoal);
    root.add(rightPole, gazeBeamR, greenGoalRing);

    // 4. Physical 3D mounted overhead test gantry signs (readable, non-floating!)
    const darkFrame = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.5, metalness: 0.6 });
    for (const [bx, key, txt, bg, bd] of [
      [-3.0, "tf_red", "LIHAT TIANG = NABRAK", "#b91c1c", "#fca5a5"],
      [3.0, "tf_grn", "LIHAT JALAN = AMAN", "#15803d", "#86efac"],
    ] as const) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.2, 8), darkFrame);
      post.position.set(bx, 1.6, -5.8);
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 0.92, 0.14),
        [darkFrame, darkFrame, darkFrame, darkFrame, makeBannerMat(key, txt, bg, bd), darkFrame]
      );
      sign.position.set(bx, 3.25, -5.8);
      root.add(post, sign);
    }

    // Crisp rim/overhead cutaway studio lights
    const keyL = new THREE.PointLight("#ffd6a5", 22, 24, 1.5);
    keyL.position.set(0, 6.2, 2.5);
    const redFill = new THREE.PointLight("#ef4444", 12, 12, 1.6);
    redFill.position.set(-2.5, 2.4, -2.8);
    const greenFill = new THREE.PointLight("#22c55e", 12, 12, 1.6);
    greenFill.position.set(3.2, 2.4, -3.5);
    root.add(keyL, redFill, greenFill);

    scene.add(root);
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
  }, [scene, frame, f0, f1, origin]);

  return null;
};
