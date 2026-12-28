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
  type FloraClusterSpec,
  type FurniturePlacement,
  type UniversalPropKind,
  type VehiclePlacement,
  type WardrobeId,
} from "../../src/kit";
import { disposeCharacter, type Env } from "../../kit/character/build";
import type { ProceduralClipName } from "../../kit/assets/animation";
import { applySceneMood, MOODS, StudioEnvironment, StudioPostFX } from "../../kit/sets";
import { evalActiveShots, type V3 } from "../../kit/director";
import { FPS, FRAMES, HEIGHT, SHOTS, WIDTH, type UniversalShot } from "./layout";

export const EPISODE_META = {
  title: "Universal 3D World & Story Engine QA Showcase (8 Eras × 9 Categories)",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

interface EraStagingConfig {
  buildings: BuildingPlacement[];
  cables?: Array<{ from: V3; to: V3; sag?: number; color?: string }>;
  vehicles: VehiclePlacement[];
  animals: AnimalPlacement[];
  flora: FloraClusterSpec[];
  furniture: FurniturePlacement[];
  actors: Array<{
    wardrobe: WardrobeId;
    pos: V3;
    yaw: number;
    clip: ProceduralClipName;
    propR?: UniversalPropKind;
    propL?: UniversalPropKind;
    seed?: number;
  }>;
}

const ERA_STAGING: Record<string, EraStagingConfig> = {
  s01_pirate_storm: {
    buildings: [{ archetype: "sailing_ship_deck", pos: [0, -1.05, -1.0], rotY: 0.04 }],
    vehicles: [{ kind: "pirate_ship", pos: [6.8, 0, -12.5], rotY: 0.55, speed: 0.5, oceanMode: "stormy", scale: 0.9 }],
    animals: [
      { kind: "shark", pos: [-4.0, 0, -7.2], oceanMode: "stormy", seed: 11 },
      { kind: "bird", catalogKey: "parrot", pos: [1.4, 4.1, -1.8], seed: 12 },
    ],
    flora: [],
    furniture: [
      { archetype: "crates", catalogKey: "Barrel_01", pos: [-2.15, 0.75, -1.1] },
      { archetype: "treasure_chest", pos: [2.05, 0.75, -0.75], rotY: -0.42 },
    ],
    actors: [
      { wardrobe: "pirate_captain", pos: [-0.88, 0.75, 0.15], yaw: 0.28, clip: "cheer_jump", propR: "sword", propL: "lantern", seed: 1 },
      { wardrobe: "traditional_merchant", pos: [1.02, 0.75, -0.18], yaw: -0.35, clip: "shock", propR: "pistol", propL: "torch", seed: 2 },
    ],
  },
  s02_medieval_castle: {
    buildings: [
      { archetype: "stone_castle", pos: [0, 0, -11.5], rotY: 0.04 },
      { archetype: "fortress_wall", pos: [-12.5, 0, -9.5], rotY: 0.3 },
    ],
    vehicles: [{ kind: "horse_carriage", pos: [-4.4, 0, -4.0], rotY: 0.65, speed: 0.3, color: "#7f1d1d" }],
    animals: [
      { kind: "horse", catalogKey: "horse", pos: [3.1, 0, -2.5], rotY: -0.6, seed: 21 },
      { kind: "bird", catalogKey: "stork", pos: [-2.2, 4.8, -5.0], seed: 22 },
    ],
    flora: [
      { archetype: "leafy_tree", count: 14, bounds: [-32, 32, -32, 12] },
      { archetype: "bushes", count: 28, bounds: [-28, 28, -28, 12] },
      { archetype: "grass", count: 440, bounds: [-26, 26, -24, 14] },
    ],
    furniture: [
      { archetype: "royal_throne", pos: [-2.15, 0, -2.0], rotY: 0.45 },
      { archetype: "torch_stand", pos: [2.15, 0, -1.6] },
    ],
    actors: [
      { wardrobe: "knight_armor", pos: [-0.9, 0, 0.3], yaw: 0.32, clip: "chat_speak", propR: "sword", propL: "shield", seed: 3 },
      { wardrobe: "royal_monarch", pos: [0.95, 0, -0.08], yaw: -0.32, clip: "wave_hi", propR: "spear", propL: "torch", seed: 4 },
    ],
  },
  s03_traditional_market: {
    buildings: [
      { archetype: "traditional_market", pos: [-0.8, 0, -7.2], rotY: 0.14, signText: "WARUNG MINYAK", accentColor: "#dc2626" },
      { archetype: "ancient_timber_house", pos: [6.8, 0, -8.8], rotY: -0.25 },
    ],
    cables: [{ from: [-6.5, 4.0, -4.4], to: [7.5, 4.2, -5.2], sag: 0.45 }],
    vehicles: [
      { kind: "horse_carriage", pos: [4.2, 0, -2.8], rotY: -0.8, speed: 0.2, color: "#92400e" },
      { kind: "motorcycle", catalogKey: "carbon_bike", pos: [-3.8, 0, -2.0], rotY: 0.85 },
    ],
    animals: [
      { kind: "dog", pos: [-2.2, 0, 0.4], rotY: 0.5, seed: 31 },
      { kind: "livestock", pos: [2.5, 0, -1.4], rotY: -0.7, seed: 32 },
    ],
    flora: [
      { archetype: "leafy_tree", count: 10, bounds: [-30, 30, -30, 12] },
      { archetype: "flowers", count: 60, bounds: [-20, 20, -20, 10] },
    ],
    furniture: [
      { archetype: "antique_table", pos: [0, 0, -1.7] },
      { archetype: "crates", catalogKey: "Barrel_01", pos: [-2.0, 0, -2.4] },
    ],
    actors: [
      { wardrobe: "traditional_merchant", pos: [-0.82, 0, 0.18], yaw: 0.24, clip: "chat_speak", propR: "oil_bottle", propL: "lantern", seed: 5 },
      { wardrobe: "casual_modern", pos: [0.95, 0, -0.12], yaw: -0.32, clip: "laugh", propR: "hammer", propL: "jerrycan", seed: 6 },
    ],
  },
  s04_rainforest_jungle: {
    buildings: [{ archetype: "ancient_timber_house", pos: [0, 0, -9.6], rotY: 0.08 }],
    vehicles: [{ kind: "horse_carriage", pos: [-4.6, 0, -4.6], rotY: 0.5, color: "#4d7c0f" }],
    animals: [
      { kind: "parrot", catalogKey: "parrot", pos: [-1.8, 3.0, -1.6], seed: 41 },
      { kind: "fox", catalogKey: "fox", pos: [2.25, 0, -1.1], rotY: -0.6, seed: 42 },
      { kind: "flamingo", catalogKey: "flamingo", pos: [3.2, 0, -3.8], rotY: -0.4, seed: 43 },
    ],
    flora: [
      { archetype: "palm_tree", count: 22, bounds: [-24, 24, -26, 6] },
      { archetype: "leafy_tree", count: 16, bounds: [-26, 26, -28, 8] },
      { archetype: "bushes", count: 44, bounds: [-22, 22, -22, 8] },
      { archetype: "grass", count: 520, bounds: [-24, 24, -22, 12] },
      { archetype: "flowers", count: 72, bounds: [-22, 22, -20, 10] },
    ],
    furniture: [
      { archetype: "crates", pos: [-2.0, 0, -1.6] },
      { archetype: "torch_stand", pos: [2.95, 0, -3.6] },
    ],
    actors: [
      { wardrobe: "casual_modern", pos: [-0.85, 0, 0.2], yaw: 0.28, clip: "chat_speak", propR: "bow", propL: "torch", seed: 7 },
      { wardrobe: "traditional_merchant", pos: [0.95, 0, -0.18], yaw: -0.32, clip: "shock", propR: "spear", seed: 8 },
    ],
  },
  s05_desert_caravan: {
    buildings: [{ archetype: "desert_adobe", pos: [0, 0, -10.2], rotY: -0.05 }],
    vehicles: [
      { kind: "tank", pos: [-4.0, 0, -4.6], rotY: 0.62, color: "#b5965e" },
      { kind: "helicopter", pos: [-0.85, 6.25, -9.0], rotY: -0.42, color: "#475569", scale: 0.65 },
    ],
    animals: [
      { kind: "horse", catalogKey: "horse", pos: [3.1, 0, -1.8], rotY: -0.65, seed: 51 },
      { kind: "bird", catalogKey: "stork", pos: [-2.5, 4.4, -4.2], seed: 52 },
    ],
    flora: [
      { archetype: "cactus", count: 24, bounds: [-32, 32, -32, 12] },
      { archetype: "rocks", count: 32, bounds: [-30, 30, -30, 12] },
    ],
    furniture: [
      { archetype: "crates", catalogKey: "exploding_barrel", pos: [-2.4, 0, -3.5] },
      { archetype: "antique_table", pos: [2.2, 0, -2.2] },
    ],
    actors: [
      { wardrobe: "military_soldier", pos: [-0.85, 0, 0.2], yaw: 0.22, clip: "chat_speak", propR: "rifle", propL: "jerrycan", seed: 9 },
      { wardrobe: "traditional_merchant", pos: [0.95, 0, -0.1], yaw: -0.32, clip: "shock", propR: "wrench", seed: 10 },
    ],
  },
  s06_snow_mountain: {
    buildings: [{ archetype: "alpine_cabin", pos: [0, 0, -9.2], rotY: 0.06 }],
    vehicles: [{ kind: "airplane", pos: [1.5, 7.3, -14.5], rotY: -0.95, color: "#dc2626", scale: 0.62 }],
    animals: [
      { kind: "dog", pos: [-2.2, 0, -0.9], rotY: 0.45, seed: 61 },
      { kind: "fox", catalogKey: "fox", pos: [2.25, 0, -1.0], rotY: -0.5, seed: 62 },
    ],
    flora: [
      { archetype: "snow_pine", count: 28, bounds: [-32, 32, -32, 12] },
      { archetype: "rocks", count: 26, bounds: [-28, 28, -28, 12] },
    ],
    furniture: [
      { archetype: "crates", pos: [-2.3, 0, -2.2], rotY: 0.4 },
      { archetype: "torch_stand", pos: [2.25, 0, -2.0] },
    ],
    actors: [
      { wardrobe: "doctor_medic", pos: [-0.88, 0, 0.2], yaw: 0.25, clip: "wave_hi", propR: "axe", propL: "lantern", seed: 11 },
      { wardrobe: "casual_modern", pos: [0.95, 0, -0.1], yaw: -0.3, clip: "cheer_jump", propR: "mug", propL: "torch", seed: 12 },
    ],
  },
  s07_modern_cafe: {
    buildings: [{ archetype: "modern_cafe", pos: [0.5, 0, -9.8], signText: "RICKS CAFE", accentColor: "#38bdf8" }],
    cables: [{ from: [-7.0, 5.4, -5.8], to: [7.5, 5.6, -5.8], sag: 0.5 }],
    vehicles: [
      { kind: "modern_car", catalogKey: "ferrari", pos: [3.8, 0, -4.8], rotY: -0.68 },
      { kind: "motorcycle", catalogKey: "carbon_bike", pos: [-3.8, 0, -2.6], rotY: 0.72 },
    ],
    animals: [{ kind: "cat", pos: [-2.0, 0, 0.4], rotY: 0.5, seed: 71 }],
    flora: [
      { archetype: "leafy_tree", count: 8, bounds: [-30, 30, -30, 12] },
      { archetype: "bushes", count: 22, bounds: [-24, 24, -22, 10] },
    ],
    furniture: [
      { archetype: "modern_sofa", catalogKey: "Sofa_01", pos: [-2.6, 0, -2.8], rotY: 0.35 },
      { archetype: "cafe_chair", catalogKey: "GreenChair_01", pos: [2.0, 0, -2.1], rotY: -0.4 },
    ],
    actors: [
      { wardrobe: "police_tactical", pos: [-0.9, 0, 0.25], yaw: 0.28, clip: "angry_rant", propR: "pistol", propL: "phone", seed: 13 },
      { wardrobe: "casual_modern", pos: [0.95, 0, -0.1], yaw: -0.35, clip: "sip_coffee", propR: "mug", propL: "laptop", seed: 14 },
    ],
  },
  s08_scifi_space_lab: {
    buildings: [{ archetype: "scifi_lab", pos: [0, 0, -11.2], accentColor: "#38bdf8" }],
    cables: [{ from: [-6.5, 4.8, -7.8], to: [6.5, 4.8, -7.8], sag: 0.42, color: "#0ea5e9" }],
    vehicles: [{ kind: "spaceship", pos: [2.0, 3.05, -6.4], rotY: -0.58, color: "#38bdf8", scale: 0.70 }],
    animals: [{ kind: "bird", catalogKey: "robot_expressive", pos: [-3.1, 0, -1.8], rotY: 0.45, seed: 81 }],
    flora: [{ archetype: "rocks", count: 14, bounds: [-18, 18, -18, 10] }],
    furniture: [
      { archetype: "scifi_console", pos: [-2.15, 0, -2.3], rotY: 0.35 },
      { archetype: "crates", pos: [2.3, 0, -2.5], rotY: -0.4 },
    ],
    actors: [
      { wardrobe: "astronaut_eva", pos: [-0.9, 0, 0.25], yaw: 0.32, clip: "cheer_jump", propR: "laser_sword", propL: "laptop", seed: 15 },
      { wardrobe: "cyberpunk_runner", pos: [0.95, 0, -0.1], yaw: -0.32, clip: "chat_speak", propR: "plasma_rifle", propL: "wrench", seed: 16 },
    ],
  },
};

const UNIVERSAL_EXCLUSIONS = [
  { x: 0, z: 0, radius: 5.5 },     // Central character & hero stage
  { x: 0, z: 4.5, radius: 4.2 },   // Clear camera sightline corridor (no tree trunks blocking signs!)
  { x: 0, z: -9.0, radius: 7.5 },   // Hero building footprint
  { x: -4.2, z: -3.2, radius: 3.4 }, // Left vehicle zone
  { x: 4.0, z: -2.6, radius: 3.4 },  // Right vehicle zone
];

const Stage3D: React.FC<{ shot: UniversalShot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const localF = Math.max(0, globalF - shot.f0);
  const durF = Math.max(1, shot.f1 - shot.f0);
  const preset = getUniversalPreset(shot.scene);
  const staging = ERA_STAGING[shot.id];

  const config = MOODS[preset.atmosphere.mood];

  useLayoutEffect(() => {
    const before = new Set(scene.children);
    const applied = applySceneMood(scene, gl, preset.atmosphere.mood, []);
    scene.background = new THREE.Color(preset.atmosphere.bgColor);
    scene.fog = new THREE.FogExp2(preset.atmosphere.fogColor, preset.atmosphere.fogDensity);
    // Boost cool slate fill on dark/night/space eras so shadows NEVER crush to #000000 black (look_and_light.md §2)
    const isDark = shot.scene === "pirate_stormy_sea" || shot.scene === "modern_metro_cafe" || shot.scene === "scifi_space_station";
    if (isDark) {
      const isCafe = shot.scene === "modern_metro_cafe";
      const isSpace = shot.scene === "scifi_space_station";
      applied.light.sky.intensity = Math.max(applied.light.sky.intensity, isCafe ? 2.1 : 1.55);
      applied.light.sky.color.set(isSpace ? "#88b4ff" : isCafe ? "#8db2ff" : "#7fa4ed");
      applied.light.sky.groundColor.set(isCafe ? "#5a6f9c" : "#435682");
      if (isCafe) {
        scene.background = new THREE.Color("#1d3158");
      }
      const frontFill = new THREE.DirectionalLight("#d4e7ff", isCafe ? 1.65 : isSpace ? 1.55 : 1.15);
      frontFill.position.set(10, 14, 22);
      scene.add(frontFill);
    }
    const rim = new THREE.DirectionalLight(preset.atmosphere.rimLight.color, preset.atmosphere.rimLight.intensity);
    rim.position.set(
      preset.atmosphere.rimLight.dir[0] * 35,
      preset.atmosphere.rimLight.dir[1] * 35,
      preset.atmosphere.rimLight.dir[2] * 35
    );
    scene.add(rim);
    const added = scene.children.filter((c) => !before.has(c));
    return () => {
      if (applied.light?.sun?.shadow?.map) {
        applied.light.sun.shadow.map.dispose();
      }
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
  }, [scene, gl, preset, shot.scene]);

  const cf = shot.cam(localF, durF, globalF);
  cam.position.set(cf.pos[0], cf.pos[1], cf.pos[2]);
  cam.fov = cf.fov;
  cam.near = 0.15;
  cam.far = 520;
  cam.lookAt(cf.target[0], cf.target[1], cf.target[2]);
  if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  // Mount cross-era precision-gripped Wardrobe characters in D-space
  useLayoutEffect(() => {
    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    const camD = chars.worldToLocal(cam.position.clone());
    const env: Env = {
      cam: [camD.x, camD.y, camD.z],
      light: config.keyDir,
      ...config.character,
    };

    const built: THREE.Group[] = [];
    for (const actor of staging.actors) {
      const res = buildWardrobeCharacter({
        wardrobe: actor.wardrobe,
        x: actor.pos[0],
        y: actor.pos[1],
        z: actor.pos[2],
        yaw: actor.yaw,
        clip: actor.clip,
        frame: localF,
        fps: FPS,
        seed: actor.seed ?? 1,
        env,
      });
      if (actor.propR) attachPrecisionGrip(res.group, actor.propR, { hand: "R", frame: localF });
      if (actor.propL) attachPrecisionGrip(res.group, actor.propL, { hand: "L", frame: localF });
      chars.add(res.group);
      built.push(res.group);
    }

    scene.add(chars);
    invalidate();
    return () => {
      scene.remove(chars);
      for (const g of built) disposeCharacter(g);
    };
  }, [scene, staging, cam, config, localF, invalidate]);

  return (
    <>
      <TerrainAndWeather
        locationType={preset.location_type}
        weather={preset.atmosphere.weather.type}
        weatherIntensity={preset.atmosphere.weather.intensity}
        windSpeed={preset.atmosphere.weather.windSpeed}
        lightning={Boolean(preset.atmosphere.weather.lightning)}
        focusCenter={[0, 0, 0]}
        seed={shot.f0 + 42}
      />
      <ModularBuildings buildings={staging.buildings} cables={staging.cables} />
      <VehiclesAndAnimals vehicles={staging.vehicles} animals={staging.animals} />
      <FloraFurnitureScatter
        locationType={preset.location_type}
        floraClusters={staging.flora}
        furniture={staging.furniture}
        exclusionZones={UNIVERSAL_EXCLUSIONS}
        foregroundFraming={{ camPos: cf.pos, camTarget: cf.target }}
      />
    </>
  );
};

export const Episode: React.FC = () => {
  const globalF = useCurrentFrame();
  const active = evalActiveShots(SHOTS, globalF);
  const shot = active.primary as UniversalShot;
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
    // Remove external mesh with missing sidecar texture not used in this showcase
    delete models.nasa_base_station;
    return { models, textures, hdris };
  }, []);

  return (
    <AbsoluteFill style={{ backgroundColor: preset.atmosphere.bgColor }}>
      <RemotionAssetGate manifest={manifest} fallback={<AbsoluteFill style={{ backgroundColor: "#060914" }} />}>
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
          camera={{ fov: 56, near: 0.15, far: 520 }}
          dpr={1}
        >
          <GpuTextureWarmup manifest={manifest} />
          <Stage3D shot={shot} globalF={globalF} />
          <StudioEnvironment mood={preset.atmosphere.mood} />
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

      <div
        style={{
          position: "absolute",
          top: 72,
          left: 44,
          right: 44,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          pointerEvents: "none",
          fontFamily: "'Inter', 'Segoe UI', sans-serif",
        }}
      >
        <div
          style={{
            background: "rgba(9, 14, 28, 0.84)",
            color: "#38BDF8",
            padding: "10px 18px",
            borderRadius: 12,
            border: "1px solid rgba(56,189,248,0.4)",
            fontSize: 21,
            fontWeight: 800,
          }}
        >
          UNIVERSAL 3D ENGINE • 9 KATEGORI
        </div>
        <div
          style={{
            background: "rgba(250, 204, 21, 0.94)",
            color: "#0F172A",
            padding: "10px 16px",
            borderRadius: 12,
            fontSize: 20,
            fontWeight: 900,
          }}
        >
          SHOT {shot.id.slice(1, 3)} / 08
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 105,
          left: 44,
          right: 44,
          background: "rgba(9, 14, 28, 0.86)",
          borderRadius: 18,
          padding: "18px 24px",
          border: "1px solid rgba(255,255,255,0.2)",
          pointerEvents: "none",
          fontFamily: "'Inter', 'Segoe UI', sans-serif",
        }}
      >
        <div style={{ color: "#FDE047", fontSize: 29, fontWeight: 900 }}>{shot.label}</div>
        <div style={{ color: "#E2E8F0", fontSize: 20, fontWeight: 600, marginTop: 6 }}>{shot.sublabel}</div>
      </div>
    </AbsoluteFill>
  );
};
