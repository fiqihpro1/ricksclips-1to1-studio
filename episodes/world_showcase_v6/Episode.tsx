import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { ROLE_PRESETS, type RoleId } from "../../kit/character/presets";
import type { HeldProp } from "../../kit/character/skeleton";
import {
  ANIM_CLIPS,
  getWorldAssetManifest,
  pickRiggedClip,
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
import {
  buildMonorailTrain,
  buildWorld,
  WORLD_MONORAIL_PYLONS,
  WORLD_MONORAIL_Y,
} from "../../kit/world";
import { evalActiveShots } from "../../kit/director";
import { FPS, FRAMES, HEIGHT, SHOTS, WIDTH, type ShowcaseV6Shot } from "./layout";

export const EPISODE_META = {
  title: "Studio v6 Multi-World Showcase (@RicksClips3000)",
  frames: FRAMES,
  fps: FPS,
  width: WIDTH,
  height: HEIGHT,
};

const D_SCALE = 0.45;
const m2D = (m: number) => m / D_SCALE;

function packsForShot(shotId: string): AssetPack[] {
  switch (shotId) {
    case "s01_neo_metro_aerial":
      return ["core", "downtown", "civic", "park", "scifi", "vehicles", "hdris_day"];
    case "s02_downtown_blvd":
      return ["core", "downtown", "vehicles", "hdris_night"];
    case "s03_cafe_terrace":
      return ["core", "downtown", "cafe", "hdris_day"];
    case "s04_neo_tokyo_world":
      return ["tokyo", "vehicles", "rigged", "hdris_night"];
    case "s05_civic_plaza":
      return ["core", "civic", "hdris_day"];
    case "s06_ecopark_conservatory":
      return ["core", "park", "rigged", "hdris_day"];
    case "s07_scifi_spaceport":
      return ["core", "scifi", "space", "vehicles", "rigged", "hdris_scifi"];
    case "s08_space_station_world":
      return ["space", "scifi", "rigged", "hdris_scifi"];
    case "s09_virtual_city_world":
      return ["virtual_city", "vehicles", "rigged", "hdris_day"];
    case "s10_scifi_command_lab":
      return ["interior_scifi", "space", "rigged", "hdris_scifi"];
    case "s11_podcast_studio":
      return ["interior_studio", "hdris_scifi"];
    case "s12_hq_penthouse":
      return ["interior_hq", "hdris_interior"];
    case "s13_police_station":
      return ["interior_police", "hdris_interior"];
    case "s14_hospital_clinic":
      return ["interior_hospital", "hdris_interior"];
    case "s15_cyber_apartment":
      return ["interior_apt", "hdris_night"];
    default:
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

const Stage3D: React.FC<{ shot: ShowcaseV6Shot; globalF: number }> = ({ shot, globalF }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const localF = Math.max(0, globalF - shot.f0);
  const durF = Math.max(1, shot.f1 - shot.f0);
  const timeSec = localF / FPS;

  const worldBundle = useMemo(() => {
    const night = Boolean(shot.night);
    switch (shot.scene) {
      case "neo_metro_day":
      case "neo_metro_golden":
        return buildWorld("neo_metro", { night: false });
      case "neo_metro_night":
        return buildWorld("neo_metro", { night: true, districts: ["roads", "downtown", "civic"] });
      case "neo_metro_scifi":
        return buildWorld("neo_metro", { night, districts: ["roads", "scifi", "civic"] });
      case "neo_tokyo":
        return buildWorld("neo_tokyo", { night: true });
      case "space_station":
        return buildWorld("space_station");
      case "virtual_city":
        return buildWorld("virtual_city");
      case "interior_scifi_lab":
        return buildWorld("interiors_hub", { interior: "scifi_command_lab" });
      case "interior_podcast":
        return buildWorld("interiors_hub", { interior: "podcast_tv_studio" });
      case "interior_hq":
        return buildWorld("interiors_hub", { interior: "hq_office" });
      case "interior_police":
        return buildWorld("interiors_hub", { interior: "police_station" });
      case "interior_hospital":
        return buildWorld("interiors_hub", { interior: "hospital_clinic" });
      case "interior_apt":
        return buildWorld("interiors_hub", { interior: "cyber_apartment" });
      default:
        return buildWorld("interiors_hub", { interior: "studio_void" });
    }
  }, [shot.scene, shot.night]);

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
  cam.far = 420;
  cam.lookAt(cf.target[0], cf.target[1], cf.target[2]);
  if (cf.roll) cam.rotateZ((cf.roll * Math.PI) / 180);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  const isInterior = shot.scene.startsWith("interior_") || shot.scene === "studio_lineup";
  light.fit(cam, isInterior ? 20 : 95, isInterior ? 5 : 28);

  useLayoutEffect(() => {
    const stageGroup = new THREE.Group();
    stageGroup.name = `dyn_${shot.id}_f${localF}`;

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
      seed = 1,
      prop?: HeldProp | null
    ) => {
      const pose = ANIM_CLIPS(clip, m2D(x), m2D(z), yaw, localF, {
        fps: FPS,
        seed,
        groundD: m2D(y),
        face: ROLE_PRESETS[role].face,
      });
      if (prop !== undefined) pose.propR = prop;
      const ch = buildCharacter(pose, ROLE_PRESETS[role].style, env);
      chars.add(ch);
      builtChars.push(ch);
    };

    const spawnGlb = (
      key: string,
      height: number,
      pos: [number, number, number],
      rotY: number,
      intent: "idle" | "walk" | "run" | "action" = "idle"
    ) => {
      const clipName = pickRiggedClip(key, intent);
      const actor = spawnRiggedActor(key, { height, pos, rotY, clipName, timeSec });
      if (actor) stageGroup.add(actor);
    };

    if (shot.id === "s01_neo_metro_aerial") {
      // Animate futuristic monorail train gliding along perimeter guideway
      const curve = new THREE.CatmullRomCurve3(
        WORLD_MONORAIL_PYLONS.map((p) => new THREE.Vector3(p.x, WORLD_MONORAIL_Y, p.z)),
        true,
        "catmullrom",
        0.18
      );
      const u = ((globalF / 240) % 1 + 1) % 1;
      const pt = curve.getPointAt(u);
      const tan = curve.getTangentAt(u);
      const train = buildMonorailTrain();
      train.position.copy(pt);
      train.lookAt(pt.clone().add(tan));
      stageGroup.add(train);

      const car = buildStylizedCar({ color: "#E54826", trimColor: "#FFFFFF" });
      car.position.set(-3.2, 0, -28 + (localF / durF) * 20);
      stageGroup.add(car);

      const plane = cloneGameModel("aerobatic_plane", 2.4, {
        pos: [-16 + localF * 0.9, 17, -18 + localF * 0.5],
        rotY: 0.7,
        maxDim: 5.2,
      });
      if (plane) stageGroup.add(plane);
    } else if (shot.id === "s02_downtown_blvd") {
      spawnRole("cyber_hacker", -10.2, 0.12, -29.2, 0.9, "chat_speak", 1, "laptop");
      spawnRole("influencer", -11.8, 0.12, -31.5, 0.4, "film_phone", 2, "phone");
      const hero = cloneGameModel("ferrari", 1.28, {
        pos: [-3.2, 0.02, -20 - (localF / durF) * 10],
        rotY: Math.PI,
      });
      if (hero) stageGroup.add(hero);
    } else if (shot.id === "s03_cafe_terrace") {
      spawnRole("barista", -13.8, 0.12, -17.2, 2.6, "sip_coffee", 3, "coffee");
      spawnRole("chef", -12.0, 0.12, -17.0, -2.4, "chat_speak", 4);
      spawnRole("student", -15.6, 0.12, -18.8, 0.2, "wave_hi", 5, "tablet");
      spawnRole("streamer_dj", -10.8, 0.12, -19.2, -0.4, "cheer_jump", 6);
    } else if (shot.id === "s04_neo_tokyo_world") {
      const tokyoObj = worldBundle.group.getObjectByName("littlest_tokyo");
      if (tokyoObj) sampleRiggedClip(tokyoObj as THREE.Group, "littlest_tokyo", { timeSec });
      spawnRole("skater", -1.5, 0.12, 5.2, 0.3, "cheer_jump", 7);
      spawnGlb("hv_girl", 1.68, [1.6, 0.12, 5.2], -0.4, "action");
      spawnGlb("kira", 1.68, [3.2, 0.12, 6.2], -0.6, "idle");
    } else if (shot.id === "s05_civic_plaza") {
      spawnRole("mayor", 29.0, 0.12, -24.0, -0.4, "chat_speak", 8);
      spawnRole("judge", 30.8, 0.12, -24.5, 1.1, "chat_listen", 9, "clipboard");
      spawnRole("lawyer", 21.0, 0.12, -15.5, 0.8, "wave_hi", 10, "briefcase");
    } else if (shot.id === "s06_ecopark_conservatory") {
      spawnRole("artist", -41.5, 0.12, 26.5, 0.6, "stroll", 11);
      spawnRole("athlete", -43.5, 0.12, 28.0, -0.4, "cheer_jump", 12);
      spawnGlb("fox", 0.72, [-39.0, 0.12, 28.5], 0.7, "run");
      spawnGlb("flamingo", 1.0, [-37.0, 2.2, 31.5], -0.4, "idle");
      spawnGlb("parrot", 0.65, [-42.0, 2.4, 29.5], 0.4, "idle");
      spawnGlb("stork", 1.05, [-45.0, 3.2, 27.5], 0.5, "idle");
    } else if (shot.id === "s07_scifi_spaceport") {
      spawnRole("space_commander", 31.5, 0.12, 18.5, 0.6, "chat_speak", 13, "scanner");
      spawnRole("ai_engineer", 33.4, 0.12, 19.2, -0.8, "shock", 14, "tablet");
      spawnRole("drone_pilot", 29.8, 0.12, 20.5, 0.8, "film_phone", 15);
      spawnGlb("nasa_astronaut", 1.82, [34.5, 0.48, 22.0], -0.4, "idle");
    } else if (shot.id === "s08_space_station_world") {
      spawnRole("astronaut", -1.1, 0, 1.5, 0.4, "shock", 16, "scanner");
      spawnRole("space_commander", 1.1, 0, 1.2, -0.4, "chat_speak", 17);
      spawnGlb("robot_expressive", 1.75, [-2.0, 0, -0.6], 0.35, "action");
      spawnGlb("brainstem", 1.75, [2.0, 0, -0.8], -0.35, "walk");
      spawnGlb("nasa_astronaut", 1.82, [0, 0, -2.0], 0.15, "idle");
    } else if (shot.id === "s09_virtual_city_world") {
      const vc = worldBundle.group.getObjectByName("virtual_city");
      if (vc) sampleRiggedClip(vc as THREE.Group, "virtual_city", { timeSec });
      spawnRole("driver", -2.2, 0, 14.0, 0.3, "wave_hi", 18);
      spawnGlb("michelle", 1.68, [2.0, 0, 13.8], -0.4, "walk");
    } else if (shot.id === "s10_scifi_command_lab") {
      spawnRole("ai_engineer", -1.2, 0, -0.4, 0.45, "chat_speak", 19, "laptop");
      spawnRole("cyber_hacker", 1.2, 0, -0.6, -0.45, "idle_chill", 20, "scanner");
      spawnGlb("robot_expressive", 1.7, [1.9, 0, -2.2], -0.25, "action");
    } else if (shot.id === "s11_podcast_studio") {
      spawnRole("news_anchor", -1.1, 0, -0.4, 0.5, "chat_speak", 21, "mic");
      spawnRole("streamer_dj", 1.1, 0, -0.4, -0.5, "laugh", 22);
      spawnRole("professor", 2.0, 0, -0.9, -0.35, "chat_listen", 23, "camera");
    } else if (shot.id === "s12_hq_penthouse") {
      spawnRole("ceo_futuristic", -1.0, 0, -0.4, 0.45, "chat_speak", 24, "tablet");
      spawnRole("royalty_vip", 1.0, 0, -0.5, -0.55, "laugh", 25);
      spawnRole("rich_boss", -1.8, 0, -1.0, 0.35, "idle_chill", 26, "briefcase");
    } else if (shot.id === "s13_police_station") {
      spawnRole("police_chief", -1.2, 0, -0.4, 0.4, "angry_rant", 27, "megaphone");
      spawnRole("detective", 1.1, 0, -0.5, -0.5, "chat_listen", 28, "clipboard");
      spawnRole("firefighter", -1.9, 0, -1.1, 0.35, "idle_chill", 29);
      spawnGlb("soldier", 1.78, [2.4, 0, -1.1], -0.4, "idle");
    } else if (shot.id === "s14_hospital_clinic") {
      spawnRole("doctor", -1.1, 0, -0.3, 0.45, "chat_speak", 30, "clipboard");
      spawnRole("nurse", 1.0, 0, -0.6, -0.4, "wave_hi", 31, "tablet");
      spawnRole("surgeon", 2.0, 0, -1.0, -0.3, "idle_chill", 32);
    } else if (shot.id === "s15_cyber_apartment") {
      spawnRole("student", -0.9, 0, -0.3, 0.4, "laugh", 33);
      spawnRole("courier", 1.1, 0, -0.6, -0.5, "wave_hi", 34, "pizza_box");
      spawnRole("office_worker", -2.0, 0, -0.9, 0.6, "idle_chill", 35, "bag");
    } else if (shot.id === "s16_cast_36_lineup") {
      const roles = Object.keys(ROLE_PRESETS) as RoleId[];
      const clips = ["wave_hi", "idle_chill", "cheer_jump", "chat_speak"] as const;
      // Arrange all 36 roles cleanly in 3 staggered rows (12 per row, x in -3.3..+3.3)
      for (let r = 0; r < 3; r++) {
        const z = 1.4 - r * 1.4;
        for (let c = 0; c < 12; c++) {
          const idx = r * 12 + c;
          if (idx >= roles.length) break;
          const x = -3.3 + c * 0.6;
          spawnRole(roles[idx], x, 0, z, 0, clips[(idx + r) % clips.length], idx + 1);
        }
      }
      // Flanking external rigged GLBs brought clearly inside 9:16 portrait frame
      spawnGlb("robot_expressive", 1.75, [-3.3, 0, 2.5], 0.25, "action");
      spawnGlb("xbot", 1.72, [-2.1, 0, 2.7], 0.2, "walk");
      spawnGlb("hv_girl", 1.68, [2.1, 0, 2.7], -0.2, "idle");
      spawnGlb("nasa_astronaut", 1.82, [3.3, 0, 2.5], -0.25, "idle");
      spawnGlb("fox", 0.72, [-0.9, 0, 2.8], 0.35, "idle");
      spawnGlb("horse", 1.45, [0.9, 0, 2.8], -0.35, "idle");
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
  const shot = active.primary as ShowcaseV6Shot;
  const manifest = useMemo(() => getWorldAssetManifest(packsForShot(shot.id)), [shot.id]);
  const ready = useGameAssets(manifest);

  if (!ready) {
    return <AbsoluteFill style={{ backgroundColor: "#060914" }} />;
  }

  return (
    <AbsoluteFill style={{ backgroundColor: "#060914" }}>
      <ThreeCanvas
        key={shot.id}
        width={WIDTH}
        height={HEIGHT}
        shadows
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
        }}
        camera={{ fov: 58, near: 0.15, far: 420 }}
        dpr={1}
      >
        <Stage3D shot={shot} globalF={globalF} />
        <StudioEnvironment mood={shot.mood} />
        <StudioPostFX
          aoIntensity={0.78}
          aoRadius={0.55}
          aoSamples={12}
          bloom={Boolean(shot.bloom)}
          bloomStrength={shot.night ? 0.34 : 0.2}
          bloomThreshold={1.18}
          vignette
          vignetteOffset={0.38}
          vignetteDarkness={0.28}
          exposure={1.0}
          useOutputPass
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
            background: "rgba(10, 15, 32, 0.82)",
            color: "#38BDF8",
            padding: "10px 18px",
            borderRadius: 12,
            border: "1px solid rgba(56,189,248,0.35)",
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: "0.04em",
          }}
        >
          STUDIO v6 • MULTI-WORLD 3D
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
          SHOT {shot.id.slice(1, 3)} / 16
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 110,
          left: 48,
          right: 48,
          background: "rgba(10, 15, 32, 0.85)",
          borderRadius: 18,
          padding: "18px 24px",
          border: "1px solid rgba(255,255,255,0.18)",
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
