import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { makeStance } from "../../kit/character/presets";
import { addSkeletonOverlay, skeletonDebugDefault } from "../../kit/character/debug";
import { RicksCaptions } from "../../kit/captions";
import { ShotCrossDissolve } from "../../kit/transitions";
import type { ShotSpec } from "../../kit/director";
import { applySceneMood, buildCityStreet, buildInteriorRoom } from "../../kit/sets";
import { HERO } from "./cast";
import { SHOTS, WORDS, FRAMES, FPS, WIDTH, HEIGHT, D_SCALE, type SceneKey } from "./layout";

export const EPISODE_META = { title: "Efek Denda Telat (@RicksClips3000 v2 ID)", frames: FRAMES, fps: FPS, width: WIDTH, height: HEIGHT };

const Stage3D: React.FC<{ shot: ShotSpec<SceneKey>; globalF: number; skeleton: boolean }> = ({ shot, globalF, skeleton }) => {
  const { scene, camera, gl, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const mood = shot.scene === "street_day" ? "day_street" : "day_interior";
  const { light, config } = useMemo(() => applySceneMood(scene, gl, mood), [scene, gl, mood]);
  const setGroup = useMemo(() => (shot.scene === "street_day" ? buildCityStreet().group : buildInteriorRoom()), [shot.scene]);
  useLayoutEffect(() => { scene.add(setGroup); return () => { scene.remove(setGroup); }; }, [scene, setGroup]);

  const cf = shot.cam(globalF - shot.f0, Math.max(1, shot.f1 - shot.f0), globalF);
  cam.position.set(...cf.pos);
  cam.lookAt(...cf.target);
  cam.fov = cf.fov; cam.near = 0.05; cam.far = 600; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  light.fit(cam, 40, 10);

  useLayoutEffect(() => {
    const chars = new THREE.Group(); chars.scale.setScalar(D_SCALE);
    const camD = chars.worldToLocal(cam.position.clone());
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: config.keyDir, ...config.character };
    const pose = makeStance({ at: [0, 0], turn: 0.15, face: { ...HERO.face, mouth: globalF % 20 < 10 ? "smirk" : "line" } });
    const ch = buildCharacter(pose, HERO.style, env);
    if (skeleton) addSkeletonOverlay(ch);
    chars.add(ch); scene.add(chars); invalidate();
    return () => { scene.remove(chars); disposeCharacter(ch); };
  });
  return null;
};

export const Episode: React.FC<{ captions?: boolean; skeleton?: boolean }> = ({ captions = true, skeleton }) => (
  <AbsoluteFill style={{ backgroundColor: "#141c33" }}>
    <ShotCrossDissolve
      shots={SHOTS}
      renderShot={(shot, gf) => (
        <ThreeCanvas width={WIDTH} height={HEIGHT} shadows gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: 86, near: 0.05, far: 600 }}>
          <Stage3D shot={shot} globalF={gf} skeleton={skeleton ?? skeletonDebugDefault()} />
        </ThreeCanvas>
      )}
    />
    {captions && <RicksCaptions words={WORDS} fps={FPS} totalFrames={FRAMES} />}
  </AbsoluteFill>
);
