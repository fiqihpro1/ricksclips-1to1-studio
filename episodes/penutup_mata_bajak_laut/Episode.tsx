import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GpuTextureWarmup, RemotionAssetGate } from "../../src/glb";
import { getPresetAssetManifest, getUniversalPreset } from "../../src/data/universalPresets";
import {
  attachPrecisionGrip,
  buildWardrobeCharacter,
  D_SCALE,
  FloraFurnitureScatter,
  ModularBuildings,
  TerrainAndWeather,
  VehiclesAndAnimals,
  type AnimalPlacement,
  type BuildingPlacement,
  type FurniturePlacement,
  type UniversalPropKind,
  type VehiclePlacement,
  type WardrobeId,
} from "../../src/kit";
import { disposeCharacter, type Env } from "../../kit/character/build";
import type { ProceduralClipName } from "../../kit/assets/animation";
import type { Face } from "../../kit/character/skeleton";
import { applySceneMood, MOODS, StudioEnvironment, StudioPostFX } from "../../kit/sets";
import { evalActiveShots, type V3 } from "../../kit/director";
import { RicksCaptions, type TimedWord } from "../../kit/captions";
import { bevelBox } from "../../kit/world/clutter";
import { paintedSignMat } from "../../src/kit/materials/paintedTextures";
import rawWords from "./audio/words.json";
import {
  DECK_TOP_Y,
  F_BOOM,
  F_GESER,
  F_MAKANYA,
  F_MATA,
  F_PEDANG,
  F_RAHASIANYA,
  F_RUANG,
  F_SALAH,
  F_SALAH_GESER,
  FPS,
  FRAMES,
  HEIGHT,
  SHOTS,
  WIDTH,
  type StoryShot,
} from "./layout";

export const EPISODE_META = {
  title: "Kenapa Bajak Laut Pakai Penutup Mata? (Studio v6.6 1:1 Parity)",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

const WORDS = rawWords as TimedWord[];

// Deterministic lip-sync mouth shape driven directly by words.json intervals (acting_and_poses.md §3)
function kaptenTalkAt(gf: number): Partial<Face> | null {
  const t = gf / FPS;
  const active = WORDS.find((w) => t >= w.a && t <= w.b);
  if (!active) return null;
  const isKaptenLine = (gf >= F_SALAH && gf < F_RAHASIANYA) || gf >= F_BOOM;
  if (!isKaptenLine) return null;
  const phase = Math.floor(gf / 2.5);
  const open = 0.25 + 0.55 * Math.abs(Math.sin(phase * 1.9));
  return {
    mouth: "talk",
    talk: { w: 0.24, h: 0.14 * open + 0.04, teeth: open > 0.45 ? 1 : 0, tongue: open > 0.65 ? 1 : 0 },
  };
}

// Smooth animated eyepatch slide p (-1 = right eye, +1 = left eye) anchored to story beats!
function eyepatchAt(gf: number): number {
  if (gf < F_GESER) return -1;
  if (gf < F_GESER + 8) return -1 + 2 * ((gf - F_GESER) / 8); // slide to dark-adapted eye on "geser!"
  if (gf < F_SALAH_GESER) return 1;
  if (gf < F_SALAH_GESER + 8) return 1 - 2 * ((gf - F_SALAH_GESER) / 8); // comedy oops: slides back to WRONG eye!
  return -1;
}

// 1-frame @RicksClips3000 face swaps + 2-frame passing blink + loose 15s blink!
function kaptenFaceAt(gf: number): Partial<Face> {
  const patchP = eyepatchAt(gf);
  const isPassBlink =
    (gf >= F_SALAH - 2 && gf < F_SALAH) ||
    (gf >= F_GESER - 2 && gf < F_GESER) ||
    (gf >= F_SALAH_GESER - 2 && gf < F_SALAH_GESER) ||
    (gf >= 445 && gf < 448); // loose ~15s blink
  const talk = kaptenTalkAt(gf);
  const base: Partial<Face> = { patch: { p: patchP }, blink: isPassBlink ? 1 : 0, featureScale: 1.24 };
  if (gf >= F_SALAH_GESER + 4) {
    return { ...base, eyes: "panic", mouth: "jaw_drop", brows: { ang: 0.28, height: 0.1 }, sweat: Math.min(1, (gf - F_SALAH_GESER) / 14), ...(talk ?? {}) };
  }
  if (gf >= F_BOOM && gf < F_BOOM + 24) {
    return { ...base, eyes: "O", mouth: "smug_grin", brows: { ang: -0.25, height: 0.05 }, anger: 0.85, ...(talk ?? {}) };
  }
  if (gf >= F_GESER && gf < F_BOOM) {
    return { ...base, eyes: "wink", mouth: "smirk", brows: { ang: -0.1, height: 0.06 } };
  }
  if (gf >= F_RUANG && gf < F_MATA) {
    return { ...base, eyes: "O", mouth: "o", brows: { ang: 0.22, height: 0.09 }, sweat: 0.65 };
  }
  if (gf >= F_SALAH && gf < F_RAHASIANYA) {
    return { ...base, eyes: "moon", lid: 0.45, brows: { ang: -0.18, height: 0.04 }, ...(talk ?? { mouth: "smug_grin" }) };
  }
  if (gf >= F_PEDANG && gf < F_SALAH) {
    return { ...base, eyes: "panic", mouth: "scream", brows: { ang: 0.26, height: 0.08 } };
  }
  return { ...base, eyes: "moon", lid: 0.36, mouth: "smirk", brows: { ang: -0.16, height: 0.02 } };
}

function mateFaceAt(gf: number): Partial<Face> {
  const isBlink = gf >= 210 && gf < 213;
  if (gf >= F_SALAH_GESER) return { eyes: "laugh_squint", mouth: "laugh", brows: { ang: 0.16, height: 0.06 }, blink: isBlink ? 1 : 0, featureScale: 1.2 };
  if (gf >= F_BOOM && gf < F_SALAH_GESER) return { eyes: "panic", mouth: "jaw_drop", sweat: 0.85, blink: isBlink ? 1 : 0, featureScale: 1.2 };
  if (gf >= F_SALAH && gf < F_RAHASIANYA) return { eyes: "O", mouth: "o", brows: { ang: 0.2, height: 0.08 }, blink: isBlink ? 1 : 0, featureScale: 1.2 };
  return { eyes: "O", mouth: "open_smile", brows: { ang: 0.1, height: 0.04 }, blink: isBlink ? 1 : 0, featureScale: 1.2 };
}

// Huge 3D Cutaway Diagram showing bright constricted pupil vs dark dilated pupil + 30-min clock!
function buildPupilCutawayBoard(gf: number): THREE.Group {
  const g = new THREE.Group();
  g.name = "pupil_cutaway_board";
  const prog = Math.max(0, Math.min(1, (gf - F_MATA) / Math.max(1, F_MAKANYA - F_MATA)));

  const frame = new THREE.Mesh(bevelBox(4.3, 2.75, 0.22, 0.08), new THREE.MeshStandardMaterial({ color: "#364769", roughness: 0.45, metalness: 0.3 }));
  frame.position.set(0, 1.85, -1.85);
  frame.castShadow = true;
  g.add(frame);

  // Left half: SUN DECK (bright yellow-blue backdrop + tiny constricted pupil)
  const leftBg = new THREE.Mesh(bevelBox(1.9, 2.05, 0.08, 0.02), new THREE.MeshBasicMaterial({ color: "#38bdf8" }));
  leftBg.position.set(-1.02, 1.88, -1.72);
  g.add(leftBg);

  const eyeWhiteL = new THREE.Mesh(new THREE.SphereGeometry(0.66, 28, 22), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
  eyeWhiteL.scale.set(1, 1, 0.35);
  eyeWhiteL.position.set(-1.02, 1.82, -1.62);
  const pupilL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), new THREE.MeshBasicMaterial({ color: "#2c2438" }));
  pupilL.scale.set(1, 1, 0.4);
  pupilL.position.set(-1.02, 1.82, -1.4);
  g.add(eyeWhiteL, pupilL);

  const signL = new THREE.Mesh(bevelBox(1.72, 0.38, 0.08, 0.02), paintedSignMat("SUN DECK", "#0c4a6e", "#fde047", true));
  signL.position.set(-1.02, 2.75, -1.62);
  g.add(signL);

  // Right half: GUN DECK (rich slate-navy backdrop, never crushed #000 + HUGE dilated pupil expanding across progress!)
  const rightBg = new THREE.Mesh(bevelBox(1.9, 2.05, 0.08, 0.02), new THREE.MeshBasicMaterial({ color: "#1d3566" }));
  rightBg.position.set(1.02, 1.88, -1.72);
  g.add(rightBg);

  const eyeWhiteR = eyeWhiteL.clone();
  eyeWhiteR.position.set(1.02, 1.82, -1.62);
  const dilateR = 0.16 + prog * 0.32;
  const pupilR = new THREE.Mesh(new THREE.SphereGeometry(dilateR, 24, 18), new THREE.MeshBasicMaterial({ color: "#2c2438" }));
  pupilR.scale.set(1, 1, 0.4);
  pupilR.position.set(1.02, 1.82, -1.4);
  const glowR = new THREE.Mesh(new THREE.RingGeometry(dilateR * 0.92, dilateR * 1.15, 28), new THREE.MeshBasicMaterial({ color: "#38bdf8", side: THREE.DoubleSide }));
  glowR.position.set(1.02, 1.82, -1.36);
  g.add(eyeWhiteR, pupilR, glowR);

  const signR = new THREE.Mesh(bevelBox(1.72, 0.38, 0.08, 0.02), paintedSignMat("30 MIN DARK", "#1e1b4b", "#38bdf8", true));
  signR.position.set(1.02, 2.75, -1.62);
  g.add(signR);

  // Top center glowing 30-min clock dial sweeping with adaptation progress!
  const clockRing = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.12, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#fef9c3" }));
  clockRing.position.set(0, 3.22, -1.68);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.05, 8, 24), new THREE.MeshStandardMaterial({ color: "#f5b82e", roughness: 0.3, metalness: 0.6 }));
  rim.position.set(0, 3.22, -1.65);
  const hand = new THREE.Mesh(bevelBox(0.05, 0.3, 0.04, 0.01), new THREE.MeshBasicMaterial({ color: "#dc2626" }));
  hand.position.set(Math.sin(prog * Math.PI * 1.5) * 0.11, 3.22 + Math.cos(prog * Math.PI * 1.5) * 0.11, -1.58);
  hand.rotation.z = -prog * Math.PI * 1.5;
  g.add(clockRing, rim, hand);

  return g;
}

interface ShotStaging {
  buildings: BuildingPlacement[];
  vehicles: VehiclePlacement[];
  animals: AnimalPlacement[];
  furniture: FurniturePlacement[];
  actors: Array<{
    wardrobe: WardrobeId;
    pos: V3;
    yaw: number;
    clip: ProceduralClipName;
    propR?: UniversalPropKind;
    propL?: UniversalPropKind;
    vfxActiveR?: boolean;
    eulerOffsetR?: [number, number, number];
    face?: Partial<Face>;
    headTilt?: number;
    seed?: number;
  }>;
}

function getShotStaging(shot: StoryShot, gf: number): ShotStaging {
  const boomFlash = gf >= F_BOOM && gf < F_BOOM + 12;
  const kFace = kaptenFaceAt(gf);
  const mFace = mateFaceAt(gf);

  if (shot.setKind === "sunny_deck") {
    return {
      // Same literal ship deck shifted to z=+1.0 so cameras stay strictly inside the front bulwark (z=+4.55)!
      buildings: [{ archetype: "sailing_ship_deck", pos: [0, -0.25, 1.0], rotY: 0.0 }],
      vehicles: [{ kind: "pirate_ship", pos: [7.2, 0, -13.5], rotY: 0.52, speed: 0.4, oceanMode: "calm_tropical", scale: 0.85 }],
      animals: [{ kind: "bird", catalogKey: "parrot", pos: [1.3, 4.9, -1.7], seed: 12 }],
      furniture: [
        { archetype: "crates", catalogKey: "Barrel_01", pos: [-2.3, DECK_TOP_Y, -1.65] },
        { archetype: "treasure_chest", pos: [2.05, DECK_TOP_Y, -1.35], rotY: -0.42 },
      ],
      actors: [
        { wardrobe: "pirate_captain", pos: [-0.82, DECK_TOP_Y, 0.15], yaw: 0.25, clip: "shock", propR: "sword", propL: "lantern", vfxActiveR: false, face: { ...kFace, eyes: "panic", mouth: "scream", sweat: 0.7 }, headTilt: -0.1, seed: 1 },
        { wardrobe: "traditional_merchant", pos: [0.92, DECK_TOP_Y, -0.15], yaw: -0.3, clip: "laugh", propR: "mug", propL: "lantern", vfxActiveR: false, face: mFace, seed: 2 },
      ],
    };
  }

  if (shot.setKind === "gun_deck" || shot.setKind === "pupil_cutaway") {
    const isCut = shot.setKind === "pupil_cutaway";
    return {
      buildings: [{ archetype: "cannon_deck_interior", pos: [0, 0, -0.8], rotY: 0, signText: isCut ? "EYE ADAPT" : "GUN DECK" }],
      vehicles: [],
      animals: [],
      furniture: [
        { archetype: "crates", catalogKey: "Barrel_01", pos: [-2.3, 0, -1.2] },
        { archetype: "torch_stand", pos: [2.35, 0, -1.1] },
      ],
      actors: [
        { wardrobe: "pirate_captain", pos: isCut ? [-1.55, 0, 0.2] : [-0.85, 0, 0.2], yaw: 0.25, clip: isCut ? "chat_speak" : "shock", propR: "torch", propL: "lantern", vfxActiveR: true, face: kFace, seed: 1 },
        { wardrobe: "traditional_merchant", pos: isCut ? [1.55, 0, 0.1] : [0.9, 0, -0.1], yaw: -0.28, clip: "chat_speak", propR: "lantern", vfxActiveR: true, face: mFace, seed: 2 },
      ],
    };
  }

  // Hero Storm Deck (Shots 1, 2, 3, 7, 8) — Deck top strictly at y=1.55m (> 1.22m peak storm surge => 0 clipping!)
  const isBoom = shot.id === "s08_boom_punchline";
  const isFlex = shot.id === "s02_kapten_flex";
  const isSwap = shot.id === "s07_simpan_gelap_geser";
  const swordSwing = gf >= F_PEDANG - 6 && gf < F_PEDANG + 6 ? -0.45 : 0;

  return {
    buildings: [{ archetype: "sailing_ship_deck", pos: [0, -0.25, 1.0], rotY: 0.0 }],
    vehicles: [{ kind: "pirate_ship", pos: [6.8, 0, -12.5], rotY: 0.55, speed: 0.5, oceanMode: "stormy", scale: 0.9 }],
    animals: [
      { kind: "shark", pos: [-4.0, 0, -7.2], oceanMode: "stormy", seed: 11 },
      { kind: "bird", catalogKey: "parrot", pos: [1.4, 4.9, -1.8], seed: 12 },
    ],
    furniture: [
      { archetype: "crates", catalogKey: "Barrel_01", pos: [-2.3, DECK_TOP_Y, -1.65] },
      { archetype: "treasure_chest", pos: [2.05, DECK_TOP_Y, -1.35], rotY: -0.42 },
    ],
    actors: [
      {
        wardrobe: "pirate_captain",
        pos: [isSwap ? -0.6 : -0.82, DECK_TOP_Y, 0.15],
        yaw: isFlex ? 0.1 : 0.25,
        clip: gf >= F_SALAH_GESER ? "shock" : isFlex || isBoom ? "cheer_jump" : isSwap ? "chat_speak" : "angry_rant",
        propR: isBoom ? "pistol" : "sword",
        propL: "lantern",
        vfxActiveR: isBoom ? boomFlash : gf >= F_PEDANG && gf < F_PEDANG + 10,
        eulerOffsetR: isBoom ? [0, 0, 0] : [swordSwing, 0, swordSwing * 0.4],
        face: kFace,
        headTilt: gf >= F_GESER && gf < F_GESER + 10 ? 0.12 : gf >= F_SALAH_GESER ? -0.1 : 0,
        seed: 1,
      },
      {
        wardrobe: "traditional_merchant",
        pos: [0.95, DECK_TOP_Y, -0.18],
        yaw: -0.3,
        clip: isBoom ? "laugh" : isFlex ? "shock" : "chat_speak",
        propR: "pistol",
        propL: "torch",
        vfxActiveR: false, // NEVER spam permanent muzzle flash on listener!
        face: mFace,
        seed: 2,
      },
    ],
  };
}

const EXCLUSIONS = [
  { x: 0, z: 0, radius: 5.5 },
  { x: 0, z: -9.5, radius: 7.5 },
];

const Stage3D: React.FC<{ shot: StoryShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const localF = Math.max(0, globalF - shot.f0);
  const durF = Math.max(1, shot.f1 - shot.f0);
  const preset = getUniversalPreset(shot.scene);
  const staging = getShotStaging(shot, globalF);
  const isGunDeck = shot.setKind === "gun_deck" || shot.setKind === "pupil_cutaway";
  const moodKey = shot.setKind === "sunny_deck" ? "day_street" : isGunDeck ? "night_street" : preset.atmosphere.mood;
  const config = MOODS[moodKey];

  useLayoutEffect(() => {
    const before = new Set(scene.children);
    const applied = applySceneMood(scene, gl, moodKey, []);
    if (isGunDeck) {
      scene.background = new THREE.Color("#1f2e4f");
      scene.fog = new THREE.FogExp2("#28395e", 0.006);
      applied.light.sky.intensity = 2.35;
      applied.light.sky.color.set("#a6caff");
      applied.light.sky.groundColor.set("#6b5646");
      const warmKey = new THREE.DirectionalLight("#ffdfad", 2.25);
      warmKey.position.set(2.5, 4.2, 6.0);
      scene.add(warmKey);
      const coolFill = new THREE.DirectionalLight("#9fc4ff", 1.15);
      coolFill.position.set(-4.0, 2.5, 4.5);
      scene.add(coolFill);
    } else if (shot.setKind === "sunny_deck") {
      scene.background = new THREE.Color("#6fc0f2");
      scene.fog = new THREE.FogExp2("#b8e2fa", 0.0018);
      applied.light.sky.intensity = 1.8;
    } else {
      scene.background = new THREE.Color(preset.atmosphere.bgColor);
      scene.fog = new THREE.FogExp2(preset.atmosphere.fogColor, preset.atmosphere.fogDensity);
      applied.light.sky.intensity = Math.max(applied.light.sky.intensity, 1.6);
      applied.light.sky.color.set("#8cb4ff");
      applied.light.sky.groundColor.set("#485c8a");
      const frontFill = new THREE.DirectionalLight("#dcecff", 1.3);
      frontFill.position.set(10, 14, 22);
      scene.add(frontFill);
    }
    const rim = new THREE.DirectionalLight(preset.atmosphere.rimLight.color, preset.atmosphere.rimLight.intensity);
    rim.position.set(preset.atmosphere.rimLight.dir[0] * 35, preset.atmosphere.rimLight.dir[1] * 35, preset.atmosphere.rimLight.dir[2] * 35);
    scene.add(rim);
    const added = scene.children.filter((c) => !before.has(c));
    return () => {
      if (applied.light?.sun?.shadow?.map) applied.light.sun.shadow.map.dispose();
      for (const obj of added) {
        scene.remove(obj);
        const m = obj as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) {
          if (mat && !mat.userData?.sharedAsset) mat.dispose();
        }
      }
    };
  }, [scene, gl, preset, moodKey, isGunDeck, shot.setKind]);

  const cf = shot.cam(localF, durF, globalF);
  cam.position.set(cf.pos[0], cf.pos[1], cf.pos[2]);
  cam.fov = cf.fov;
  cam.near = 0.15;
  cam.far = 420;
  cam.lookAt(cf.target[0], cf.target[1], cf.target[2]);
  if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  useLayoutEffect(() => {
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    const camD = chars.worldToLocal(cam.position.clone());
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character };
    const built: THREE.Group[] = [];
    for (const actor of staging.actors) {
      const res = buildWardrobeCharacter({
        wardrobe: actor.wardrobe,
        x: actor.pos[0],
        y: actor.pos[1],
        z: actor.pos[2],
        yaw: actor.yaw,
        clip: actor.clip,
        frame: globalF,
        fps: FPS,
        seed: actor.seed ?? 1,
        env,
        face: actor.face,
        headTilt: actor.headTilt,
      });
      if (actor.propR) {
        attachPrecisionGrip(res.group, actor.propR, {
          hand: "R",
          frame: globalF,
          vfxActive: actor.vfxActiveR,
          eulerOffset: actor.eulerOffsetR,
        });
      }
      if (actor.propL) {
        attachPrecisionGrip(res.group, actor.propL, { hand: "L", frame: globalF, vfxActive: true });
      }
      chars.add(res.group);
      built.push(res.group);
    }
    scene.add(chars);

    let board: THREE.Group | null = null;
    if (shot.setKind === "pupil_cutaway") {
      board = buildPupilCutawayBoard(globalF);
      scene.add(board);
    }

    invalidate();
    return () => {
      scene.remove(chars);
      for (const g of built) disposeCharacter(g);
      if (board) scene.remove(board);
    };
  }, [scene, staging, cam, config, globalF, invalidate, shot.setKind]);

  return (
    <>
      {!isGunDeck && (
        <TerrainAndWeather
          locationType="stormy_sea"
          weather={shot.setKind === "sunny_deck" ? "none" : "rain"}
          weatherIntensity={shot.setKind === "sunny_deck" ? 0 : 0.9}
          windSpeed={shot.setKind === "sunny_deck" ? 0.6 : 2.1}
          lightning={shot.setKind === "storm_deck" && globalF >= F_BOOM && globalF < F_BOOM + 8}
          focusCenter={[0, 0, 0]}
          seed={shot.f0 + 19}
        />
      )}
      <ModularBuildings buildings={staging.buildings} />
      <VehiclesAndAnimals vehicles={staging.vehicles} animals={staging.animals} />
      <FloraFurnitureScatter
        locationType={isGunDeck ? "castle_fortress" : "stormy_sea"}
        floraClusters={[]}
        furniture={staging.furniture}
        exclusionZones={EXCLUSIONS}
        foregroundFraming={isGunDeck ? undefined : { camPos: cf.pos, camTarget: cf.target }}
      />
    </>
  );
};

export const Episode: React.FC<{ captions?: boolean; skeleton?: boolean }> = ({ captions = true }) => {
  const globalF = useCurrentFrame();
  const active = evalActiveShots(SHOTS, globalF);
  const shot = active.primary as StoryShot;
  const preset = getUniversalPreset(shot.scene);
  const manifest = useMemo(() => {
    const models: Record<string, string> = {};
    const textures: NonNullable<ReturnType<typeof getPresetAssetManifest>["textures"]> = {};
    const hdris: Record<string, string> = {};
    for (const s of SHOTS) {
      const m = getPresetAssetManifest(s.scene);
      Object.assign(models, m.models);
      Object.assign(textures, m.textures);
      Object.assign(hdris, m.hdris);
    }
    return { models, textures, hdris };
  }, []);

  // Brief bright-to-dark exposure dip simulating 6-frame light-jump cross-fade without duplicate WebGL contexts!
  const dissolveDip =
    active.outgoing && active.blend < 1 ? Math.sin(active.blend * Math.PI) * 0.45 : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: preset.atmosphere.bgColor }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#0c1b2e" }} />}>
        <ThreeCanvas
          width={WIDTH}
          height={HEIGHT}
          shadows
          gl={{
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
          }}
          camera={{ fov: 80, near: 0.15, far: 420 }}
          dpr={1}
        >
          <GpuTextureWarmup manifest={manifest} />
          <Stage3D shot={shot} globalF={globalF} />
          <StudioEnvironment mood={shot.setKind === "sunny_deck" ? "day_street" : preset.atmosphere.mood} />
          <StudioPostFX
            aoIntensity={0.62}
            aoRadius={0.48}
            aoSamples={12}
            bloom={Boolean(shot.bloom)}
            bloomStrength={0.26}
            bloomThreshold={1.22}
            vignette
            vignetteOffset={0.48}
            vignetteDarkness={0.14}
            exposure={1.0}
            useOutputPass
          />
        </ThreeCanvas>
      </RemotionAssetGate>
      {dissolveDip > 0.01 && (
        <AbsoluteFill style={{ backgroundColor: `rgba(10, 18, 34, ${dissolveDip.toFixed(3)})`, pointerEvents: "none", zIndex: 50 }} />
      )}
      {captions && <RicksCaptions words={WORDS} fps={FPS} totalFrames={FRAMES} yPercent={70.3} fontSize={68} />}
    </AbsoluteFill>
  );
};
