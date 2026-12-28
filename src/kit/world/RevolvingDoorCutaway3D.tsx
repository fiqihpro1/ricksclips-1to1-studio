// REAL 3D Architectural Thermal-Airlock Cutaway (Studio v7.8 Anti-Flatness + Zero-Clipping Craft!).
// Side-by-side 3D mall cross-section comparing:
// - LEFT ("PINTU BIASA"): Wide-open double glass doors -> glowing orange outdoor heat wave rushes inside,
//   cool cyan AC air blasts straight out, wall thermostat explodes into crimson red, security guard sweats/shivers!
// - RIGHT ("PINTU PUTAR"): Spinning 4-wing circular glass revolving door seals the thermal airlock cleanly ->
//   orange outdoor heat deflects away, cool cyan AC swirls calmly inside, thermostat stays cool 22°C,
//   and HVAC engineer smiles happily (`happy_eyes` `^ ^`)!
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
import { buildRevolvingDoor } from "../props/MallArchitectureProps";

export interface RevolvingDoorCutaway3DProps {
  f0: number;
  f1: number;
  origin?: [number, number, number];
  /** Frame when AC thermostat overheats / surges red on left side! */
  surgeFrame?: number;
  fps?: number;
}

export const RevolvingDoorCutaway3D: React.FC<RevolvingDoorCutaway3DProps> = ({
  f0,
  f1,
  origin = [0, 0, 0],
  surgeFrame,
  fps = 30,
}) => {
  const frame = useCurrentFrame();
  const { scene, camera } = useThree();

  useLayoutEffect(() => {
    if (frame < f0 || frame >= f1) return;
    const root = new THREE.Group();
    root.name = `revolving_door_cutaway_f${frame}`;
    root.position.set(...origin);

    const floorMat = paintedPbrSurface("platform_concrete", [4, 2]);
    const steelMat = paintedPbrSurface("brushed_steel", [2, 1]);
    const subFloorMat = paintedPbrSurface("earth_cross_section", [4, 2]);
    const dividerMat = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.5, metalness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({ color: "#bae6fd", roughness: 0.14, transparent: true, opacity: 0.4, side: THREE.DoubleSide });
    const hotMat = new THREE.MeshBasicMaterial({ color: "#f97316", toneMapped: false });
    const coldMat = new THREE.MeshBasicMaterial({ color: "#38bdf8", toneMapped: false });

    const df = frame - f0;
    const sf = surgeFrame ?? Math.floor((f0 + f1) * 0.5);
    const surged = frame >= sf;
    const surgeGrow = surged ? Math.min(1, (frame - sf) / 10) : 0;

    // Solid architectural foundation slab extending downward so lower 9:16 portrait frame is 100% rich!
    const foundation = new THREE.Mesh(bevelBox(6.8, 4.8, 3.2, 0.06), subFloorMat);
    foundation.position.set(0, -2.55, 0);
    const topDeck = new THREE.Mesh(bevelBox(6.8, 0.34, 3.2, 0.05), floorMat);
    topDeck.position.set(0, -0.17, 0);
    topDeck.receiveShadow = true;
    const divider = new THREE.Mesh(bevelBox(0.14, 3.4, 2.8, 0.025), dividerMat);
    divider.position.set(0, 1.35, -0.1);
    root.add(foundation, topDeck, divider);

    // --- LEFT HALF (-1.45): WIDE-OPEN DOUBLE DOOR ("PINTU BIASA") -> AC LEAKS OUT & HEAT RUSHES IN! ---
    const leftG = new THREE.Group();
    leftG.position.set(-1.45, 0, 0);
    // Open double glass doors swung wide
    for (const sd of [-1, 1]) {
      const post = new THREE.Mesh(bevelBox(0.12, 1.85, 0.14, 0.02), steelMat);
      post.position.set(sd * 0.82, 0.92, 0.15);
      const pane = new THREE.Mesh(bevelBox(0.68, 1.72, 0.04, 0.01), glassMat);
      pane.position.set(sd * 0.82, 0.9, 0.48);
      pane.rotation.y = sd * 1.15;
      leftG.add(post, pane);
    }
    // Animated orange outdoor heat arrows blasting INWARD from front-left -> back!
    for (let i = 0; i < 6; i++) {
      const p = ((df * 0.07 + i / 6) % 1);
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.32, 6).rotateX(-Math.PI / 2), hotMat);
      arrow.position.set(-0.35 + (i % 3) * 0.35, 0.52 + (i % 2) * 0.55 + Math.sin(p * 8 + i) * 0.08, 1.35 - p * 2.15);
      leftG.add(arrow);
    }
    // Animated cool cyan AC plumes escaping OUTWARD straight through the open gap!
    for (let i = 0; i < 5; i++) {
      const p = ((df * 0.065 + i / 5 + 0.3) % 1);
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11 * (1 - p * 0.3), 8, 6), coldMat);
      puff.position.set(-0.32 + (i % 3) * 0.32, 1.25 - p * 0.4, -0.85 + p * 2.25);
      leftG.add(puff);
    }
    // Glowing overheating 3D wall thermometer on left back wall!
    const thermoBack = new THREE.Mesh(bevelBox(0.28, 1.15, 0.1, 0.03), steelMat);
    thermoBack.position.set(-0.98, 1.45, -1.05);
    const mercuryH = 0.42 + surgeGrow * 0.52;
    const mercury = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, mercuryH, 10),
      new THREE.MeshBasicMaterial({ color: surged ? "#ef4444" : "#f97316", toneMapped: false })
    );
    mercury.position.set(-0.98, 0.96 + mercuryH * 0.5, -0.98);
    const hotHalo = makeHaloSprite("#ef4444", 0.95 + surgeGrow * 0.55, 0.72);
    hotHalo.position.set(-0.98, 1.65, -0.92);
    leftG.add(thermoBack, mercury, hotHalo);
    root.add(leftG);

    // --- RIGHT HALF (+1.45): SPINNING 4-WING REVOLVING DOOR ("PINTU PUTAR") -> SEALED AIRLOCK! ---
    const rightG = new THREE.Group();
    rightG.position.set(1.45, 0, 0);
    const rev = buildRevolvingDoor(frame, { speed: 0.055, radius: 0.78 });
    rev.scale.setScalar(0.66);
    rev.position.set(-0.22, 0, 0.16);
    rightG.add(rev);

    // Orange heat arrows bouncing/deflecting cleanly AWAY from the curved revolving glass drum!
    for (let i = 0; i < 4; i++) {
      const p = ((df * 0.06 + i * 0.25) % 1);
      const sd = i % 2 === 0 ? -1 : 1;
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.28, 6).rotateZ(sd * -Math.PI * 0.45), hotMat);
      arrow.position.set(sd * (0.18 + p * 0.85), 0.75 + (i % 2) * 0.35, 1.38 - Math.sin(p * Math.PI) * 0.36);
      rightG.add(arrow);
    }
    // Calm cool cyan AC air swirling gently INSIDE behind the sealed revolving door!
    for (let i = 0; i < 6; i++) {
      const a = df * 0.085 + (i * Math.PI * 2) / 6;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), coldMat);
      orb.position.set(Math.cos(a) * 0.58, 0.95 + Math.sin(a * 2) * 0.16, -0.82 + Math.sin(a) * 0.32);
      rightG.add(orb);
    }
    const coolHalo = makeHaloSprite("#38bdf8", 1.15, 0.45);
    coolHalo.position.set(0, 1.05, -0.85);
    rightG.add(coolHalo);
    root.add(rightG);

    // --- TWO ZERO-CLIPPING CHARACTERS COMPLETELY UNOBSTRUCTED BESIDE EACH DOOR (huge readable expressions!) ---
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE * 1.18);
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

    const secAct = evalAutoActing({
      role: "secondary",
      frame,
      fps,
      seed: 3,
      beats: [{ f0, mood: surged ? "unhinged" : "panic" }],
    });
    const sec = buildWardrobeCharacter({
      wardrobe: "mall_security",
      x: -1.68,
      y: 0,
      z: 0.65, // Clearly visible in front-left beside open door — ZERO overlap & 0.000m clipping!
      yaw: 0.35,
      faceCamera: 0.85,
      clip: surged ? "shock" : "idle_nervous",
      frame,
      fps,
      seed: 3,
      env,
      face: secAct.face,
      headTilt: secAct.headTilt,
    });

    const engAct = evalAutoActing({
      role: "lead",
      frame,
      fps,
      seed: 1,
      beats: [{ f0, mood: "happy_eyes" }, { f0: sf, mood: "smug" }],
    });
    const eng = buildWardrobeCharacter({
      wardrobe: "hvac_engineer",
      x: 1.95,
      y: 0,
      z: 0.65, // Clearly visible in front-right beside spinning revolving door — ZERO obstruction!
      yaw: -0.38,
      faceCamera: 0.88,
      clip: surged ? "arms_crossed_smug" : "point_explain",
      frame,
      fps,
      seed: 1,
      env,
      face: engAct.face,
      headTilt: engAct.headTilt,
    });
    chars.add(sec.group, eng.group);

    const warmKey = new THREE.PointLight("#ffe2a8", 10.0, 14.0, 1.3);
    warmKey.position.set(1.8, 3.8, 3.4);
    root.add(warmKey);

    scene.add(root);
    return () => {
      scene.remove(root);
      disposeCharacter(sec.group);
      disposeCharacter(eng.group);
      root.traverse((o) => {
        if (o.userData?.sharedAsset) return;
        const m = o as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) if (mat && !mat.userData?.sharedAsset) mat.dispose();
      });
    };
  }, [scene, camera, origin, f0, f1, surgeFrame, frame, fps]);

  return null;
};
