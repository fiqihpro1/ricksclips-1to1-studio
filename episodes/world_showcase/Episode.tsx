import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { ROLE_PRESETS, type RoleId } from "../../kit/character/presets";
import {
  ANIM_CLIPS,
  getWorldAssetManifest,
  sampleRiggedClip,
  spawnRiggedActor,
  type AssetPack,
} from "../../kit/assets";
import {
  applySceneMood,
  buildStylizedCar,
  cloneGameModel,
  StudioEnvironment,
  StudioPostFX,
  useGameAssets,
} from "../../kit/sets";
import { buildMasterWorld, buildWorldInterior } from "../../kit/world";
import { evalActiveShots } from "../../kit/director";
import { FPS, HEIGHT, SHOTS, WIDTH, type ShowcaseScene, type ShowcaseShotSpec } from "./layout";

export const EPISODE_META = {
  title: "Studio v5 Master World Showcase (@RicksClips3000)",
  frames: 360,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

const D_SCALE = 0.45;
const m2D = (m: number) => m / D_SCALE;

function packsForScene(scene: ShowcaseScene): AssetPack[] {
  switch (scene) {
    case "world_day":
      return ["core", "downtown", "cafe", "civic", "park", "tokyo", "vehicles", "rigged", "hdris_day"];
    case "world_golden":
      return ["core", "downtown", "cafe", "civic", "tokyo", "hdris_day"];
    case "world_night":
      return ["core", "downtown", "cafe", "vehicles", "hdris_night"];
    case "world_evening":
      return ["core", "downtown", "civic", "park", "scifi", "vehicles", "hdris_night"];
    case "world_scifi":
      return ["core", "scifi", "vehicles", "hdris_scifi"];
    case "interior_scifi":
      return ["interior", "scifi", "rigged", "hdris_scifi"];
    case "interior_cafe":
      return ["interior", "cafe", "rigged", "hdris_day"];
    case "interior_hq":
      return ["interior", "hdris_day"];
    case "studio_lineup":
      return ["rigged", "hdris_scifi"];
  }
}

function disposeNonShared(root: THREE.Object3D) {
  if (root.userData?.sharedAsset) return;
  root.traverse((obj) => {
    if (obj.userData?.sharedAsset) return;
    const m = obj as THREE.Mesh;
    if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mat of mats) {
      if (!mat || mat.userData?.sharedAsset) continue;
      for (const k of Object.keys(mat)) {
        const val = (mat as unknown as Record<string, unknown>)[k];
        if (val && (val as THREE.Texture).isTexture && !(val as THREE.Texture).userData?.sharedAsset) {
          (val as THREE.Texture).dispose();
        }
      }
      mat.dispose();
    }
  });
}

const Stage3D: React.FC<{ shot: ShowcaseShotSpec; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const localF = Math.max(0, globalF - shot.f0);
  const durF = Math.max(1, shot.f1 - shot.f0);
  const timeSec = localF / FPS;
  const isExterior = shot.scene.startsWith("world_");

  const worldBundle = useMemo(() => {
    if (isExterior) {
      return buildMasterWorld({ night: Boolean(shot.night) });
    }
    if (shot.scene === "interior_scifi") {
      return { group: buildWorldInterior("scifi_corridor"), lamps: [] };
    }
    if (shot.scene === "interior_cafe") {
      return { group: buildWorldInterior("cafe_interior"), lamps: [] };
    }
    if (shot.scene === "interior_hq") {
      return { group: buildWorldInterior("hq_office"), lamps: [] };
    }
    return { group: buildWorldInterior("studio_void"), lamps: [] };
  }, [isExterior, shot.scene, shot.night]);

  const { light, config } = useMemo(
    () => applySceneMood(scene, gl, shot.mood, worldBundle.lamps),
    [scene, gl, shot.mood, worldBundle.lamps]
  );

  useLayoutEffect(() => {
    scene.add(worldBundle.group);
    return () => {
      scene.remove(worldBundle.group);
    };
  }, [scene, worldBundle.group]);

  const cf = shot.cam(localF, durF, globalF);
  cam.position.set(cf.pos[0], cf.pos[1], cf.pos[2]);
  cam.fov = cf.fov;
  cam.near = 0.15;
  cam.far = 360;
  cam.lookAt(cf.target[0], cf.target[1], cf.target[2]);
  if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  light.fit(cam, 65, 14);

  useLayoutEffect(() => {
    const stageGroup = new THREE.Group();
    stageGroup.name = `dynamic_${shot.id}_f${localF}`;

    const chars = new THREE.Group();
    chars.scale.setScalar(D_SCALE);
    const camD = chars.worldToLocal(cam.position.clone());
    const env: Env = {
      cam: [camD.x, camD.y, camD.z],
      light: config.keyDir,
      ...config.character,
    };

    const builtChars: THREE.Group[] = [];
    const spawnRole = (
      role: RoleId,
      x: number,
      y: number,
      z: number,
      yaw: number,
      clip: Parameters<typeof ANIM_CLIPS>[0],
      seed = 1
    ) => {
      const pose = ANIM_CLIPS(clip, m2D(x), m2D(z), yaw, localF, {
        fps: FPS,
        seed,
        groundD: m2D(y),
        face: ROLE_PRESETS[role].face,
      });
      const ch = buildCharacter(pose, ROLE_PRESETS[role].style, env);
      chars.add(ch);
      builtChars.push(ch);
    };

    if (shot.id === "s01_aerial_city") {
      const car1 = buildStylizedCar({ color: "#E54826", trimColor: "#FFFFFF" });
      car1.position.set(-2.4, 0, -28 + (localF / durF) * 20);
      stageGroup.add(car1);

      const car2 = buildStylizedCar({ color: "#F5B82E", trimColor: "#1E293B" });
      car2.position.set(2.4, 0, 28 - (localF / durF) * 20);
      car2.rotation.y = Math.PI;
      stageGroup.add(car2);

      const plane = cloneGameModel("aerobatic_plane", 2.4, {
        pos: [-18 + localF * 1.1, 16, -24 + localF * 0.7],
        rotY: Math.PI * 0.35,
      });
      if (plane) stageGroup.add(plane);
    } else if (shot.id === "s02_downtown_cafe") {
      spawnRole("barista", -13.8, 0.12, -16.8, 0.6, "sip_coffee", 1);
      spawnRole("office_worker", -12.2, 0.12, -16.2, -2.4, "chat_speak", 2);
      spawnRole("courier", -10.8, 0.12, -19.5, 0.2, "wave_hi", 3);
    } else if (shot.id === "s03_littlest_tokyo") {
      const district = worldBundle.group.getObjectByName("district_downtown");
      if (district) {
        district.traverse((o) => {
          if (o.name === "littlest_tokyo") {
            sampleRiggedClip(o as THREE.Group, "littlest_tokyo", { timeSec });
          }
        });
      }
      spawnRole("skater", -49.0, 0.12, -11.5, 0.25, "cheer_jump", 4);
      spawnRole("detective", -51.2, 0.12, -11.8, -0.35, "film_phone", 5);
    } else if (shot.id === "s04_civic_plaza") {
      spawnRole("mayor", 30.5, 0.12, -24.5, -0.3, "chat_speak", 6);
      spawnRole("police_chief", 28.8, 0.12, -24.2, 1.2, "chat_listen", 7);
      spawnRole("citizen_teal", 21.0, 0.12, -15.5, 0.8, "laugh", 8);
    } else if (shot.id === "s05_central_park") {
      spawnRole("doctor", -27.5, 0.12, 31.5, 0.9, "stroll", 9);
      spawnRole("citizen_teal", -29.2, 0.12, 32.8, -0.4, "wave_hi", 10);
      const fox = spawnRiggedActor("fox", { height: 0.72, pos: [-33.5, 0.12, 31.2], rotY: 0.7, clipName: "Run", timeSec });
      if (fox) stageGroup.add(fox);
      const flamingo = spawnRiggedActor("flamingo", { height: 1.0, pos: [-35.5, 1.9, 36.5], rotY: -0.4, timeSec });
      if (flamingo) stageGroup.add(flamingo);
      const parrot = spawnRiggedActor("parrot", { height: 0.65, pos: [-29.0, 2.2, 36.0], rotY: 0.4, timeSec });
      if (parrot) stageGroup.add(parrot);
    } else if (shot.id === "s06_scifi_campus") {
      spawnRole("astronaut", 30.5, 0.12, 23.0, 1.1, "shock", 11);
      spawnRole("scientist", 32.2, 0.12, 24.4, -1.3, "chat_speak", 12);
    } else if (shot.id === "s07_night_neon") {
      const zPos = -12 - (localF / durF) * 8;
      const ferrari = cloneGameModel("ferrari", 1.25, { pos: [0, 0.02, zPos], rotY: Math.PI });
      const heroCar = ferrari ?? buildStylizedCar({ color: "#EF4444", trimColor: "#FACC15" });
      if (!ferrari) {
        heroCar.position.set(0, 0.02, zPos);
        heroCar.rotation.y = Math.PI;
      }
      stageGroup.add(heroCar);
      spawnRole("detective", -7.8, 0.12, -16.5, 1.2, "idle_nervous", 13);
    } else if (shot.id === "s08_scifi_corridor") {
      const robot = spawnRiggedActor("robot_expressive", {
        height: 1.75,
        pos: [-0.8, 0, -1.2],
        rotY: 0.25,
        clipName: "Dance",
        timeSec,
      });
      if (robot) stageGroup.add(robot);
      const soldier = spawnRiggedActor("soldier", {
        height: 1.8,
        pos: [1.0, 0, -2.0],
        rotY: -0.2,
        clipName: "Run",
        timeSec,
      });
      if (soldier) stageGroup.add(soldier);
      spawnRole("astronaut", 0.1, 0, 0.2, 0.35, "shock", 14);
    } else if (shot.id === "s09_cafe_interior") {
      spawnRole("barista", -1.2, 0, -0.6, 0.3, "sip_coffee", 15);
      const xbot = spawnRiggedActor("xbot", {
        height: 1.72,
        pos: [0.8, 0, -0.8],
        rotY: -0.35,
        clipName: "walk",
        timeSec,
      });
      if (xbot) stageGroup.add(xbot);
    } else if (shot.id === "s10_hq_office") {
      spawnRole("ceo_futuristic", -0.8, 0, -0.5, 0.5, "chat_speak", 16);
      spawnRole("rich_boss", 0.9, 0, -0.7, -0.6, "laugh", 17);
    } else if (shot.id === "s11_cast_lineup") {
      const roles = Object.keys(ROLE_PRESETS) as RoleId[];
      const frontRoles = roles.slice(0, 8);
      const backRoles = roles.slice(8, 16);
      frontRoles.forEach((r, idx) => {
        const x = -2.1 + idx * 0.6;
        spawnRole(r, x, 0, 0.7, 0, idx % 2 === 0 ? "wave_hi" : "idle_chill", idx + 1);
      });
      backRoles.forEach((r, idx) => {
        const x = -2.1 + idx * 0.6;
        spawnRole(r, x, 0, -0.8, 0, idx % 2 === 0 ? "cheer_jump" : "chat_speak", idx + 20);
      });
      const robot = spawnRiggedActor("robot_expressive", {
        height: 1.7,
        pos: [-2.95, 0, 0.1],
        rotY: 0.25,
        clipName: "Wave",
        timeSec,
      });
      if (robot) stageGroup.add(robot);
      const fox = spawnRiggedActor("fox", {
        height: 0.72,
        pos: [2.95, 0, 0.2],
        rotY: -0.35,
        clipName: "Survey",
        timeSec,
      });
      if (fox) stageGroup.add(fox);
    } else if (shot.id === "s12_sunset_panorama") {
      const car = buildStylizedCar({ color: "#38BDF8", trimColor: "#FFFFFF" });
      car.position.set(2.4, 0, -24 + (localF / durF) * 18);
      stageGroup.add(car);
    }

    scene.add(stageGroup);
    scene.add(chars);
    invalidate();

    return () => {
      scene.remove(chars);
      for (const ch of builtChars) disposeCharacter(ch);
      scene.remove(stageGroup);
      disposeNonShared(stageGroup);
    };
  });

  return null;
};

export const Episode: React.FC = () => {
  const globalF = useCurrentFrame();
  const active = evalActiveShots(SHOTS, globalF);
  const shot = active.primary as ShowcaseShotSpec;
  const manifest = useMemo(() => getWorldAssetManifest(packsForScene(shot.scene)), [shot.scene]);
  const ready = useGameAssets(manifest);

  if (!ready) {
    return <AbsoluteFill style={{ backgroundColor: "#0B0F1A" }} />;
  }

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0F1A" }}>
      <ThreeCanvas
        key={`${shot.scene}_${shot.mood}`}
        width={WIDTH}
        height={HEIGHT}
        shadows
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
        }}
        camera={{ fov: 56, near: 0.15, far: 360 }}
        dpr={1}
      >
        <Stage3D shot={shot} globalF={globalF} />
        <StudioEnvironment mood={shot.mood} />
        <StudioPostFX
          aoIntensity={0.55}
          aoRadius={0.42}
          aoSamples={10}
          bloom={Boolean(shot.bloom)}
          bloomStrength={0.25}
          bloomThreshold={0.98}
        />
      </ThreeCanvas>

      <div
        style={{
          position: "absolute",
          top: 76,
          left: 48,
          right: 48,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          pointerEvents: "none",
          fontFamily: "'Inter', 'Segoe UI', sans-serif",
        }}
      >
        <div
          style={{
            background: "rgba(15, 23, 42, 0.78)",
            color: "#F8FAFC",
            padding: "10px 18px",
            borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.18)",
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: "0.04em",
          }}
        >
          STUDIO v5 • 160m OPEN WORLD
        </div>
        <div
          style={{
            background: "rgba(250, 204, 21, 0.92)",
            color: "#0F172A",
            padding: "10px 16px",
            borderRadius: 12,
            fontSize: 20,
            fontWeight: 900,
          }}
        >
          SHOT {shot.id.slice(1, 3)} / 12
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 110,
          left: 48,
          right: 48,
          background: "rgba(15, 23, 42, 0.82)",
          borderRadius: 18,
          padding: "18px 24px",
          border: "1px solid rgba(255,255,255,0.16)",
          pointerEvents: "none",
          fontFamily: "'Inter', 'Segoe UI', sans-serif",
        }}
      >
        <div style={{ color: "#FDE047", fontSize: 30, fontWeight: 900, letterSpacing: "0.02em" }}>
          {shot.label}
        </div>
        <div style={{ color: "#E2E8F0", fontSize: 21, fontWeight: 600, marginTop: 6 }}>
          {shot.sublabel}
        </div>
      </div>
    </AbsoluteFill>
  );
};
