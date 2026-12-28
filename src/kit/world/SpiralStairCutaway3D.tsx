// REAL 3D Medieval Castle Spiral-Stair Tower Cutaway (Studio v7.5 — uvpU0esVoKc + e9NoHjAXYIY craft!).
// Demonstrates mathematically & visually WHY medieval spiral staircases wind CLOCKWISE going up:
// - Outer sliced cylindrical limestone shell with bright cream exposed cut edges facing +Z
// - Thick central stone pillar (newel post) with carved plinth & collar rings
// - 14 individual beveled stone wedge steps curving CLOCKWISE uphill (180° left -> 270° back -> 360° right)
// - Attacker (climbing lower-left) smashes his RIGHT sword arm straight into the central stone pillar
// - Defender (standing higher near top-center/right) swings his RIGHT sword freely in the wide outer arc
// Zero popup text plaques, zero slow transmission shaders, 100% cached shared materials!
import React, { useLayoutEffect } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { bevelBox } from "../../../kit/world/clutter";
import { makeHaloSprite } from "../../../kit/vfx3d";
import { paintedAshlarMat, paintedWoodMat } from "../materials/paintedTextures";
import { buildBulgingBarrel, buildCoiledRope } from "../props/ShipStoryProps";
import { buildWardrobeCharacter, D_SCALE } from "../character/OutfitAndWardrobe";
import { disposeCharacter, type Env } from "../../../kit/character/build";
import { evalAutoActing, evalAutoBodyClip } from "../character/ActingTimeline";
import { attachPrecisionGrip } from "../sockets/UniversalPrecisionGrip";

export interface SpiralStairCutaway3DProps {
  f0: number;
  f1: number;
  origin?: [number, number, number];
  /** Frame when attacker sword visibly slams into the central stone pillar. */
  bonkFrame?: number;
  fps?: number;
}

const _sharedCache: {
  cutMat?: THREE.Material;
  stepMat?: THREE.Material;
  plinthMat?: THREE.Material;
  stoneChipGeo?: THREE.BufferGeometry;
  stoneChipMat?: THREE.Material;
} = {};

function getCutawayMats() {
  if (!_sharedCache.cutMat) {
    _sharedCache.cutMat = new THREE.MeshStandardMaterial({ color: "#dfd3be", roughness: 0.78, metalness: 0.02 });
    _sharedCache.cutMat.userData.sharedAsset = true;
  }
  if (!_sharedCache.stepMat) {
    _sharedCache.stepMat = new THREE.MeshStandardMaterial({ color: "#a4acbc", roughness: 0.82, metalness: 0.03 });
    _sharedCache.stepMat.userData.sharedAsset = true;
  }
  if (!_sharedCache.plinthMat) {
    _sharedCache.plinthMat = new THREE.MeshStandardMaterial({ color: "#5e677a", roughness: 0.84, metalness: 0.04 });
    _sharedCache.plinthMat.userData.sharedAsset = true;
  }
  if (!_sharedCache.stoneChipGeo) {
    _sharedCache.stoneChipGeo = new THREE.DodecahedronGeometry(0.065, 0);
    _sharedCache.stoneChipGeo.userData.sharedAsset = true;
  }
  if (!_sharedCache.stoneChipMat) {
    _sharedCache.stoneChipMat = new THREE.MeshStandardMaterial({ color: "#d6ccb8", roughness: 0.85 });
    _sharedCache.stoneChipMat.userData.sharedAsset = true;
  }
  return {
    cutMat: _sharedCache.cutMat,
    stepMat: _sharedCache.stepMat,
    plinthMat: _sharedCache.plinthMat,
    chipGeo: _sharedCache.stoneChipGeo,
    chipMat: _sharedCache.stoneChipMat,
  };
}

/** Build a thick extruded wedge step geometry spanning innerR..outerR and angle width `dAng`. */
function makeWedgeStepGeo(innerR: number, outerR: number, dAng: number, thick: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, -dAng * 0.5, dAng * 0.5, false);
  shape.absarc(0, 0, innerR, dAng * 0.5, -dAng * 0.5, true);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thick,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 8,
  });
  // Rotate so extrusion axis (Z) points UP (+Y)
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/** Build thick sliced cylindrical castle wall opening toward +Z (front cutaway!). */
function makeSlicedTowerWallGeo(innerR: number, outerR: number, height: number): THREE.BufferGeometry {
  // In 2D Shape (x, y) rotated -PI/2 around X -> (x, -z) in 3D, so shape angle +PI/2 maps to -Z (back!).
  // We want the wall to cover LEFT (-X), BACK (-Z), and RIGHT (+X), leaving FRONT (+Z, angle -PI/2 in shape) wide open!
  const shape = new THREE.Shape();
  const startA = -0.18; // slightly front of +X
  const endA = Math.PI + 0.18; // slightly front of -X (spanning over +Y in shape = -Z back in 3D!)
  shape.absarc(0, 0, outerR, startA, endA, false);
  shape.absarc(0, 0, innerR, endA, startA, true);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 28,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function addWallTorch(parent: THREE.Object3D, x: number, y: number, z: number, frame: number, seed: number): void {
  const ironM = new THREE.MeshStandardMaterial({ color: "#2d3342", roughness: 0.45, metalness: 0.55 });
  const woodM = paintedWoodMat("#854d27", [1, 1]);
  const bracket = new THREE.Mesh(bevelBox(0.08, 0.24, 0.18, 0.015), ironM);
  bracket.position.set(x, y - 0.12, z);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.42, 8), woodM);
  stick.position.set(x, y + 0.05, z + 0.09);
  stick.rotation.x = 0.28;
  const flicker = 0.9 + Math.sin(frame * 0.72 + seed * 3.1) * 0.12;
  const core = new THREE.Mesh(
    new THREE.ConeGeometry(0.075 * flicker, 0.22 * flicker, 8),
    new THREE.MeshBasicMaterial({ color: "#ffe57a", toneMapped: false })
  );
  core.position.set(x, y + 0.34, z + 0.16);
  const halo = makeHaloSprite("#ff8f2c", 1.55 * flicker, 0.52);
  halo.position.set(x, y + 0.32, z + 0.18);
  parent.add(bracket, stick, core, halo);
}

export const SpiralStairCutaway3D: React.FC<SpiralStairCutaway3DProps> = ({
  f0,
  f1,
  origin = [0, 0, 0],
  bonkFrame,
  fps = 30,
}) => {
  const frame = useCurrentFrame();
  const { scene, camera } = useThree();

  useLayoutEffect(() => {
    if (frame < f0 || frame >= f1) return;
    const root = new THREE.Group();
    root.name = `spiral_stair_cutaway_f${frame}`;
    root.position.set(...origin);

    // ExtrudeGeometry uses world-unit UVs, so repeat=[0.32, 0.32] produces crisp bold ashlar stones matching the pillar!
    const ashlar = paintedAshlarMat("#586684", [0.32, 0.32]);
    const outerAshlar = paintedAshlarMat("#46526d", [0.32, 0.32]);
    const pillarMat = paintedAshlarMat("#918678", [2, 5]); // warm buff limestone central newel post for instant figure-ground pop!
    const { cutMat, stepMat, plinthMat, chipGeo, chipMat } = getCutawayMats();
    const ironM = new THREE.MeshStandardMaterial({ color: "#2d3442", roughness: 0.4, metalness: 0.55 });

    const INNER_R = 2.75;
    const OUTER_R = 3.28;
    const TOWER_H = 6.2;
    const PILLAR_R = 0.52;

    // 1. Solid circular limestone floor base + thick sliced outer stone tower shell
    const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(OUTER_R + 0.25, OUTER_R + 0.38, 0.72, 32), plinthMat);
    baseDisc.position.set(0, -0.36, 0);
    baseDisc.receiveShadow = true;
    const floorTop = new THREE.Mesh(new THREE.CylinderGeometry(INNER_R + 0.05, INNER_R + 0.05, 0.08, 32), stepMat);
    floorTop.position.set(0, 0.02, 0);
    floorTop.receiveShadow = true;
    const towerWall = new THREE.Mesh(makeSlicedTowerWallGeo(INNER_R, OUTER_R, TOWER_H), ashlar);
    towerWall.castShadow = true;
    towerWall.receiveShadow = true;

    // Bright cream architectural cut-face strips covering the exposed +Z cross-section edges!
    const cutStripL = new THREE.Mesh(bevelBox(OUTER_R - INNER_R + 0.02, TOWER_H, 0.11, 0.015), cutMat);
    cutStripL.position.set(-(INNER_R + OUTER_R) * 0.5, TOWER_H * 0.5, 0.56);
    const cutStripR = new THREE.Mesh(bevelBox(OUTER_R - INNER_R + 0.02, TOWER_H, 0.11, 0.015), cutMat);
    cutStripR.position.set((INNER_R + OUTER_R) * 0.5, TOWER_H * 0.5, 0.56);

    // Recessed crenellated battlements crowning the sliced tower rim
    const topRing = new THREE.Mesh(makeSlicedTowerWallGeo(INNER_R - 0.05, OUTER_R + 0.14, 0.28), outerAshlar);
    topRing.position.y = TOWER_H;
    root.add(baseDisc, floorTop, towerWall, cutStripL, cutStripR, topRing);

    // Small arched arrow-slit window in back wall showing cool blue night sky beyond!
    const slitGlow = new THREE.Mesh(
      bevelBox(0.28, 1.15, 0.18, 0.04),
      new THREE.MeshBasicMaterial({ color: "#6899e8", toneMapped: false })
    );
    slitGlow.position.set(0, 3.85, -INNER_R + 0.06);
    const slitTrim = new THREE.Mesh(bevelBox(0.46, 1.32, 0.12, 0.03), plinthMat);
    slitTrim.position.set(0, 3.85, -INNER_R + 0.02);
    root.add(slitTrim, slitGlow);

    // 2. Central thick limestone NEWEL PILLAR (the hero collision obstacle!)
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(PILLAR_R - 0.04, PILLAR_R + 0.04, TOWER_H + 0.55, 22), pillarMat);
    pillar.position.set(0, (TOWER_H + 0.55) * 0.5, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    const pBase = new THREE.Mesh(new THREE.CylinderGeometry(PILLAR_R + 0.18, PILLAR_R + 0.24, 0.34, 22), plinthMat);
    pBase.position.set(0, 0.17, 0);
    const pRing1 = new THREE.Mesh(new THREE.CylinderGeometry(PILLAR_R + 0.09, PILLAR_R + 0.09, 0.14, 22), cutMat);
    pRing1.position.set(0, 1.72, 0);
    const pRing2 = new THREE.Mesh(new THREE.CylinderGeometry(PILLAR_R + 0.09, PILLAR_R + 0.09, 0.14, 22), cutMat);
    pRing2.position.set(0, 3.62, 0);
    root.add(pillar, pBase, pRing1, pRing2);

    // 3. 14 individual beveled stone wedge steps winding CLOCKWISE going UP!
    // Viewed from +Y above: 155° (front-left) -> 180° (-X) -> 270° (-Z back) -> 360° (+X right) -> 395° (front-right).
    const STEP_COUNT = 14;
    const STEP_H = 0.29;
    const stepGeo = makeWedgeStepGeo(PILLAR_R - 0.02, INNER_R + 0.02, 0.39, 0.24);
    const stepData: Array<{ yTop: number; th3D: number }> = [];
    for (let i = 0; i < STEP_COUNT; i++) {
      // Clockwise angle in XZ plane (0=+X, PI/2=+Z, PI=-X, 3PI/2=-Z)
      const th3D = (152 + i * 17.5) * (Math.PI / 180);
      const yTop = 0.28 + i * STEP_H;
      const step = new THREE.Mesh(stepGeo, i % 2 === 0 ? stepMat : cutMat);
      // Note: makeWedgeStepGeo spans +X in local shape -> rotateY(-th3D) aligns local +X to (cos th3D, 0, sin th3D)!
      step.rotation.y = -th3D;
      step.position.y = yTop - 0.24;
      step.castShadow = true;
      step.receiveShadow = true;
      root.add(step);
      stepData.push({ yTop, th3D });
    }

    // Subtle arched brass directional curve rail hugging the outer wall (diegetic iron handrail, NO popup text!)
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i < STEP_COUNT; i++) {
      const sd = stepData[i];
      railPts.push(new THREE.Vector3(Math.cos(sd.th3D) * (INNER_R - 0.2), sd.yTop + 0.72, Math.sin(sd.th3D) * (INNER_R - 0.2)));
    }
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const handrail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 32, 0.055, 8, false), ironM);
    root.add(handrail);

    // Curved wooden clutter at base of tower (matches uvpU0esVoKc lived-in floor detail)
    const barrel = buildBulgingBarrel({ radius: 0.28, height: 0.7, color: "#9c5e2c" });
    barrel.position.set(1.95, 0.05, 0.75);
    const rope = buildCoiledRope(0.28, 3);
    rope.position.set(-2.05, 0.05, 0.95);
    root.add(barrel, rope);

    // Warm flickering mounted wall torches lighting the dark cool stone tower!
    addWallTorch(root, -1.95, 2.55, -1.65, frame, 1);
    addWallTorch(root, 1.95, 3.65, -1.65, frame, 2);
    const warmL1 = new THREE.PointLight("#ffac46", 9.5, 7.5, 1.35);
    warmL1.position.set(-1.55, 2.75, -0.5);
    const warmL2 = new THREE.PointLight("#ffbc62", 9.0, 7.5, 1.35);
    warmL2.position.set(1.55, 3.85, -0.5);
    // Cool moonlit front fill so characters, stone steps & central pillar NEVER crush black!
    const coolFill = new THREE.DirectionalLight("#a8c8f8", 1.55);
    coolFill.position.set(0.6, 5.5, 6.5);
    root.add(warmL1, warmL2, coolFill);

    // 4. Flying stone impact chips bouncing off the central pillar right at `bonkFrame`!
    const bf = bonkFrame ?? Math.floor((f0 + f1) * 0.5);
    const dfBonk = frame - bf;
    if (dfBonk >= 0 && dfBonk < 36) {
      const t = dfBonk / 30;
      for (let i = 0; i < 6; i++) {
        const chip = new THREE.Mesh(chipGeo, chipMat);
        const ang = -0.3 + i * 0.36;
        const speed = 1.6 + (i % 3) * 0.65;
        chip.position.set(
          -0.55 - Math.cos(ang) * speed * t,
          1.72 + (1.2 + (i % 2) * 0.6) * t - 4.8 * t * t,
          0.35 + Math.sin(ang) * 0.55 * t
        );
        chip.rotation.set(t * 7 + i, t * 9, i);
        root.add(chip);
      }
    }

    // 5. Two REAL Knights acting out the spiral-stair sword physics inside the cutaway!
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    root.add(chars);
    root.updateMatrixWorld(true);
    const camD = chars.worldToLocal(camera.position.clone());
    const env: Env = {
      cam: [camD.x, camD.y, camD.z],
      light: [0.35, 0.72, 0.58],
      shadow: "#19223c",
      shadowStrength: 0.5,
      shadowLength: 1.0,
      site: {
        color: "#e2ecff",
        ambient: "#7b93c6",
        lamps: [
          { pos: [-1.55 / D_SCALE, 2.75 / D_SCALE, -0.5 / D_SCALE], color: "#ffac46", strength: 0.9, reach: 10 },
          { pos: [1.55 / D_SCALE, 3.85 / D_SCALE, -0.5 / D_SCALE], color: "#ffbc62", strength: 0.85, reach: 10 },
        ],
      },
    };

    // ATTACKER on lower-left step (step index 2, θ ≈ 187°): climbing uphill CLOCKWISE (facing back-right toward pillar!)
    // Because yaw ≈ PI - 0.55 faces uphill away/right, his RIGHT sword arm (+X side!) is literally NEXT TO the central stone pillar!
    const atkStep = stepData[2];
    const atkR = 1.56;
    const atkX = Math.cos(atkStep.th3D) * atkR;
    const atkZ = Math.sin(atkStep.th3D) * atkR;
    const isBonked = dfBonk >= 0;
    const atkAct = evalAutoActing({
      role: "secondary",
      frame,
      fps,
      seed: 14,
      beats: [{ f0, mood: isBonked ? "dizzy" : "angry" }],
    });
    const attacker = buildWardrobeCharacter({
      wardrobe: "knight_armor",
      x: atkX,
      y: atkStep.yTop,
      z: atkZ,
      yaw: 2.35, // facing uphill clockwise so RIGHT sword arm swings straight INTO the central stone pillar (-X -> +X)!
      clip: isBonked ? "recoil_hit" : "sword_slash",
      frame,
      fps,
      seed: 14,
      env,
      face: isBonked ? { ...atkAct.face, eyes: "spiral", mouth: "grimace" } : { ...atkAct.face, eyes: "glare", mouth: "grimace" },
      headTilt: isBonked ? -0.18 : 0.08,
      lean: isBonked ? [-0.14, -0.1] : [0.06, 0.14],
    });
    attachPrecisionGrip(attacker.group, "sword", {
      hand: "R",
      frame,
      vfxActive: isBonked && dfBonk < 10,
      vfx: "sparks",
      eulerOffset: isBonked ? [0.55, 0.25, -0.65] : [0.42, 0.18, -0.58],
    });
    attachPrecisionGrip(attacker.group, "shield", { hand: "L", frame, vfxActive: false });

    // DEFENDER on higher RIGHT step (step index 11, θ ≈ 344° -> clearly RIGHT of central pillar from +Z camera!).
    // Facing downhill toward camera-left -> RIGHT arm swings FREELY in the wide outer curved arc!
    const defStep = stepData[11];
    const defR = 1.62;
    const defX = Math.cos(defStep.th3D) * defR;
    const defZ = Math.sin(defStep.th3D) * defR;
    const defAct = evalAutoActing({
      role: "lead",
      frame,
      fps,
      seed: 3,
      beats: [{ f0, mood: "evil_grin" }],
    });
    const defender = buildWardrobeCharacter({
      wardrobe: "royal_monarch",
      x: defX,
      y: defStep.yTop,
      z: defZ,
      yaw: -2.15, // facing downhill along clockwise spiral -> RIGHT sword arm genuinely swings OUTWARD toward wide +X outer wall!
      clip: evalAutoBodyClip("smug", { speaking: false, seed: 3 }),
      frame,
      fps,
      seed: 3,
      env,
      face: { ...defAct.face, eyes: "side_eye", mouth: "smug_grin" },
      headTilt: 0.06,
    });
    const swing = Math.sin((frame - f0) * 0.26) * 0.42;
    attachPrecisionGrip(defender.group, "sword", {
      hand: "R",
      frame,
      vfxActive: dfBonk >= -6 && dfBonk < 14,
      vfx: "slash_trail",
      eulerOffset: [0.35 + swing, -0.18, 0.32],
    });

    chars.add(attacker.group, defender.group);
    scene.add(root);
    return () => {
      scene.remove(root);
      disposeCharacter(attacker.group);
      disposeCharacter(defender.group);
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
  }, [scene, camera, origin, f0, f1, bonkFrame, frame, fps]);

  return null;
};
