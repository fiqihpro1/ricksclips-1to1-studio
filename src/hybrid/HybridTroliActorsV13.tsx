/**
 * Studio v14.1 TRUE 2-PASS FILM HYBRID — Pass 2: Native 1080x1920 Transparent RGBA @ 30 FPS!
 * Episode: `kenapa_roda_troli_selalu_oleng` ("Kenapa Roda Troli Mall Selalu Oleng?")
 * - 1:1 perspective camera mirror from `_v13_scene_motion.json` (`b2t(bx,by,bz) = (bx,bz,-by)` + `rollDeg`)
 * - World-space `THREE.Box3` frustum culling (+1.6m pad)
 * - Invisible WebGL depth-occluders matching shopping cart lower chassis & basket
 * - 6 diverse wardrobes: `mall_visitor`, `boss_ceo`, `road_engineer`, `kid_yellow_jacket`, `elder_grandma`, `mall_security`
 * - Locked held props (cart push hands, `0/10` paddle, wrench, grocery basket, flying red shades!)
 * - Zero-Blender-cost Pass-2 ambient life: soaring V-wing birds, tumbling leaves & caster vibration sparks!
 */
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  attachCustomPropToHand,
  attachPrecisionGrip,
  buildScorecardPaddle,
  buildWardrobeCharacter,
  D_SCALE,
  evalAutoActing,
  evalNarrationChoreography,
  evalSquashStretch,
} from "../kit";
import { bevelBox } from "../../kit/world/clutter";
import { disposeCharacter, type Env } from "../../kit/character/build";
import type { TimedWord } from "../../kit/captions";
import rawWords from "../../episodes/kenapa_roda_troli_selalu_oleng/audio/words.json";
import rawMotion from "../../episodes/kenapa_roda_troli_selalu_oleng/out/_v13_scene_motion.json";

export const TROLI_V13_WIDTH = 1080;
export const TROLI_V13_HEIGHT = 1920;
export const TROLI_V13_FPS = 30;
export const TROLI_V13_FRAMES = 1380;

const WORDS = rawWords as TimedWord[];
const F_PEMBELI_0 = 119;
const F_PEMBELI_1 = 196;
const F_MANAJER_0 = 199;
const F_MANAJER_1 = 298;
const F_PUSH_0 = 302;
const F_CHAOS_0 = 409;
const F_XRAY_0 = 567;
const F_EXPLODE_0 = 1093;
const F_MGR_SHOCK_0 = 1133;
const F_MGR_SHOCK_1 = 1185;
const F_FIX_0 = 1189;
const F_LOOP_0 = 1362;

export const TROLI_THUMB_CAM = {
  pos: [2.15, -2.35, 0.96] as [number, number, number],
  tgt: [0.35, -0.05, 0.56] as [number, number, number],
  vfov: 56.0,
};

interface MotionFrame {
  f: number;
  cpos: [number, number, number];
  ctgt: [number, number, number];
  vfov: number;
  rollDeg?: number;
  cartX: number;
  cartRoll: number;
  cartJiggleZ: number;
  casterFRYaw: number;
  shimmyAmp: number;
  duckZ: number;
  isXray: boolean;
  shopperX: number;
  showSmoothFix: boolean;
}

const MOTION = rawMotion as unknown as {
  actors: {
    manajerXY: [number, number];
    engineerXY: [number, number];
    grandmaXY: [number, number];
    bocahXY: [number, number];
    securityXY: [number, number];
  };
  data: MotionFrame[];
};

function b2t(bx: number, by: number, bz: number): [number, number, number] {
  return [bx, bz, -by];
}

function makeOccluderMat(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: true,
    depthTest: true,
    side: THREE.DoubleSide,
  });
}

function buildFlyingShades(): THREE.Group {
  const g = new THREE.Group();
  const frameM = new THREE.MeshBasicMaterial({ color: "#18111c" });
  const lensM = new THREE.MeshBasicMaterial({ color: "#ea4d6d", toneMapped: false });
  for (const sx of [-0.075, 0.075]) {
    const f = new THREE.Mesh(bevelBox(0.11, 0.075, 0.018, 0.012), frameM);
    f.position.x = sx;
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.052), lensM);
    l.position.set(sx, 0, 0.011);
    g.add(f, l);
  }
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.014, 0.014), frameM));
  return g;
}

function buildGroceryBasket(): THREE.Group {
  const g = new THREE.Group();
  const wickerM = new THREE.MeshStandardMaterial({ color: "#c28848", roughness: 0.85 });
  const breadM = new THREE.MeshStandardMaterial({ color: "#d99b42", roughness: 0.78 });
  const appleM = new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.55 });
  const body = new THREE.Mesh(bevelBox(0.30, 0.20, 0.22, 0.03), wickerM);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 8, 16, Math.PI), wickerM);
  handle.position.set(0, 0.10, 0);
  const baguette = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.22, 6, 10), breadM);
  baguette.position.set(-0.06, 0.13, 0);
  baguette.rotation.z = 0.42;
  const apple = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), appleM);
  apple.position.set(0.06, 0.11, 0.02);
  g.add(body, handle, baguette, apple);
  return g;
}

function buildCasterRattleFX(cartX: number, frame: number, amp: number): THREE.Group {
  const g = new THREE.Group();
  if (amp < 0.12) return g;
  const [wx, wy, wz] = b2t(cartX + 0.40, -0.31, 0.12);
  g.position.set(wx, wy, wz);
  const sparkM = new THREE.MeshBasicMaterial({ color: "#fde047", transparent: true, opacity: 0.90, toneMapped: false });
  const orgM = new THREE.MeshBasicMaterial({ color: "#fb923c", transparent: true, opacity: 0.82, toneMapped: false });
  for (let i = 0; i < 16; i++) {
    const t = ((frame * 0.30 + i * 0.11) % 1.0);
    const side = i % 2 === 0 ? 1 : -1;
    const ang = side * (0.35 + (i % 5) * 0.22);
    const r = 0.12 + t * 0.44 * (amp / 0.56);
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.020, 0.085), i % 3 === 0 ? orgM : sparkM);
    sp.position.set(Math.cos(ang) * r * 0.55, Math.abs(Math.sin(ang)) * r * 0.35 + 0.02, Math.sin(ang) * r);
    sp.rotation.set(0.1, ang, t * 4);
    g.add(sp);
  }
  return g;
}

function buildAmbientBirds(frame: number): THREE.Group {
  const g = new THREE.Group();
  const birdM = new THREE.MeshBasicMaterial({ color: "#2b3042", side: THREE.DoubleSide });
  const specs = [
    { x0: -12, y0: 9.0, z0: -22, vx: 0.09, ph: 0.0, sc: 0.8 },
    { x0: -7, y0: 10.2, z0: -28, vx: 0.08, ph: 1.5, sc: 0.65 },
    { x0: 8, y0: 9.4, z0: -24, vx: -0.07, ph: 3.1, sc: 0.72 },
    { x0: 14, y0: 10.8, z0: -30, vx: -0.08, ph: 4.4, sc: 0.6 },
  ];
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.08, 0.46, 0.06, -0.08, 0, 0, -0.14], 3));
  wingGeo.computeVertexNormals();
  for (const b of specs) {
    const grp = new THREE.Group();
    const wrapX = ((b.x0 + frame * b.vx + 22) % 44) - 22;
    const flap = Math.sin(frame * 0.42 + b.ph) * 0.56;
    grp.position.set(wrapX, b.y0 + Math.sin(frame * 0.07 + b.ph) * 0.45, b.z0);
    grp.rotation.y = b.vx >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    grp.scale.setScalar(b.sc);
    const wR = new THREE.Mesh(wingGeo, birdM);
    wR.rotation.z = flap;
    const wL = new THREE.Mesh(wingGeo, birdM);
    wL.scale.x = -1;
    wL.rotation.z = -flap;
    grp.add(wR, wL);
    g.add(grp);
  }
  return g;
}

function buildDriftingLeaves(frame: number): THREE.Group {
  const g = new THREE.Group();
  const cols = ["#84cc16", "#facc15", "#4ade80", "#f59e0b"];
  const geo = new THREE.PlaneGeometry(0.095, 0.048);
  for (let i = 0; i < 10; i++) {
    const leaf = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide }));
    const ph = i * 1.9;
    leaf.position.set(
      ((i * 2.1 + frame * 0.02 + Math.sin(frame * 0.05 + ph) * 0.4 + 10) % 20) - 10,
      0.8 + ((3.6 - (frame * 0.011 + i * 0.45)) % 3.4 + 3.4) % 3.4,
      -4.5 - (i % 3) * 1.8
    );
    leaf.rotation.set(frame * 0.08 + ph, frame * 0.11 + ph * 0.7, Math.sin(frame * 0.14 + ph) * 1.2);
    g.add(leaf);
  }
  return g;
}

const HybridTroliScene: React.FC<{ isThumb?: boolean }> = ({ isThumb = false }) => {
  const rawFrame = useCurrentFrame();
  const globalF = isThumb ? 12 : rawFrame;
  const { scene, camera, gl } = useThree();

  useLayoutEffect(() => {
    gl.setClearColor(0x000000, 0);
    gl.localClippingEnabled = true;

    const row = MOTION.data[Math.min(MOTION.data.length - 1, Math.max(0, globalF))];
    const cpos = isThumb ? TROLI_THUMB_CAM.pos : row.cpos;
    const ctgt = isThumb ? TROLI_THUMB_CAM.tgt : row.ctgt;
    const vfov = isThumb ? TROLI_THUMB_CAM.vfov : row.vfov;
    const rollDeg = isThumb ? 0 : (row.rollDeg ?? 0);

    const pCam = camera as THREE.PerspectiveCamera;
    pCam.fov = vfov;
    pCam.aspect = TROLI_V13_WIDTH / TROLI_V13_HEIGHT;
    pCam.near = 0.1;
    pCam.far = 400;
    pCam.position.set(...b2t(cpos[0], cpos[1], cpos[2]));
    pCam.up.set(0, 1, 0);
    pCam.lookAt(...b2t(ctgt[0], ctgt[1], ctgt[2]));
    if (Math.abs(rollDeg) > 1e-4) {
      pCam.rotateZ(THREE.MathUtils.degToRad(rollDeg));
    }
    pCam.updateProjectionMatrix();
    pCam.updateMatrixWorld();

    const f = globalF >= F_LOOP_0 ? 0 : globalF;
    const root = new THREE.Group();
    root.name = isThumb ? "v14_troli_thumb" : "v14_troli_actors";

    if (row.isXray && !isThumb) {
      scene.add(root);
      return () => { scene.remove(root); };
    }

    const amb = new THREE.AmbientLight("#fffdf8", 1.15);
    const key = new THREE.DirectionalLight("#fff8ec", 1.55);
    key.position.set(10, 18, 12);
    const rim = new THREE.DirectionalLight("#dbeafe", 0.60);
    rim.position.set(-10, 8, -8);
    root.add(amb, key, rim);

    // Ambient plaza life + caster rattle burst sparks!
    root.add(buildAmbientBirds(globalF));
    root.add(buildDriftingLeaves(globalF));
    root.add(buildCasterRattleFX(row.cartX, globalF, isThumb ? 0.68 : row.shimmyAmp));

    // Invisible WebGL Z-buffer occluder for the cart frame so Pembeli's legs sit naturally behind it!
    const occMat = makeOccluderMat();
    const cartOcc = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.72, 0.68), occMat);
    cartOcc.position.set(...b2t(row.cartX + 0.04, 0.0, 0.54 + row.cartJiggleZ));
    cartOcc.renderOrder = -10;
    root.add(cartOcc);

    const camInD: [number, number, number] = [pCam.position.x / D_SCALE, pCam.position.y / D_SCALE, pCam.position.z / D_SCALE];
    const sharedEnv: Env = {
      cam: camInD,
      light: [0.45, 0.78, 0.48],
      ground: 0,
      shadowStrength: 0,
      site: { color: "#fffdf9", ambient: "#dcd8ea" },
    };

    const frustum = new THREE.Frustum();
    frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(pCam.projectionMatrix, pCam.matrixWorldInverse));
    const tmpBox = new THREE.Box3();
    const tmpSphere = new THREE.Sphere();
    const disposables: THREE.Object3D[] = [];

    const mount = (builtGroup: THREE.Group, extraObj?: THREE.Object3D) => {
      const holder = new THREE.Group();
      holder.scale.setScalar(D_SCALE);
      holder.add(builtGroup);
      holder.updateMatrixWorld(true);
      tmpBox.setFromObject(holder);
      if (!tmpBox.isEmpty()) {
        tmpBox.getBoundingSphere(tmpSphere);
        tmpSphere.radius += 1.6;
      }
      const inView = isThumb || tmpBox.isEmpty() || frustum.intersectsSphere(tmpSphere);
      holder.visible = inView;
      if (extraObj) extraObj.visible = inView;
      root.add(holder);
      if (extraObj) root.add(extraObj);
      disposables.push(builtGroup);
    };

    const isExplode = f >= F_EXPLODE_0 && f < F_FIX_0;
    const isManajerTalk = f >= F_MANAJER_0 && f < F_PUSH_0;
    const isFix = f >= F_FIX_0 && globalF < F_LOOP_0;

    // 1. PEMBELI (`mall_visitor`) — grips cart handle with both hands, shakes during buzz!
    const jig = Math.sin(globalF * 1.45) * 0.018 * (row.shimmyAmp / 0.56);
    const [ptx, pty, ptz] = b2t(row.shopperX, 0.0, 0.0);
    const [hxR, hyR, hzR] = b2t(row.cartX - 0.67, -0.22, 1.05 + row.cartJiggleZ);
    const [hxL, hyL, hzL] = b2t(row.cartX - 0.67, 0.22, 1.05 + row.cartJiggleZ);
    const pemCh = evalNarrationChoreography(f, [
      { f0: 0, clip: "pull_tug", mood: "panic", lean: [0.06, 0.14] },
      { f0: F_PEMBELI_0, clip: "pull_tug", mood: "shock", speaking: true, lean: [0.08, 0.12] },
      { f0: F_PUSH_0, clip: "walk_cycle", mood: "panic", lean: [0.06, 0.10] },
      { f0: F_EXPLODE_0, clip: "shock", mood: "bugged", lean: [-0.08, 0.10] },
      { f0: F_FIX_0, clip: "idle_chill", mood: "happy_eyes", lean: [0.02, 0.02] },
    ], { blendFrames: 5 });
    const pemAct = evalAutoActing({
      role: "lead", personality: "nervous_rookie", frame: f, fps: TROLI_V13_FPS, seed: 1,
      words: WORDS, speakingRanges: [[F_PEMBELI_0, F_PEMBELI_1]], naturalLife: true, beats: pemCh.beats,
    });
    const pemBuilt = buildWardrobeCharacter({
      wardrobe: "mall_visitor",
      personality: "nervous_rookie",
      x: ptx, y: pty + jig, z: ptz,
      yaw: Math.PI / 2,
      faceCamera: isThumb ? 0.85 : 0.62,
      handPoseR: "grip_fist", handPoseL: "grip_fist",
      handTargetR: [hxR, hyR + jig, hzR],
      handTargetL: [hxL, hyL + jig, hzL],
      clip: pemCh.clip, prevClip: pemCh.prevClip, clipBlendT: pemCh.clipBlendT,
      frame: f, fps: TROLI_V13_FPS, seed: 1, env: sharedEnv,
      face: isThumb
        ? { eyes: "bugged", mouth: "scream", sweat: 0.78, featureScale: 1.04 }
        : { ...pemAct.face, featureScale: 1.02 },
      headTilt: pemAct.headTilt, lean: pemCh.lean,
      squash: evalSquashStretch(f, F_EXPLODE_0, "shock_pop"),
    });
    mount(pemBuilt.group);

    // 2. MANAJER MALL (`boss_ceo`) — sunset shades + `0/10` paddle -> shades fly off at F_EXPLODE_0!
    const [mx, my] = MOTION.actors.manajerXY;
    const [mtx, mty, mtz] = b2t(mx, my, 0.0);
    const mgrCh = evalNarrationChoreography(f, [
      { f0: 0, clip: "arms_crossed_smug", mood: "smug", lean: [0.02, 0.02] },
      { f0: F_MANAJER_0, clip: "laugh", mood: "laugh", speaking: true, lean: [-0.03, 0.05] },
      { f0: F_EXPLODE_0, clip: "shock", mood: "bugged", lean: [-0.10, 0.10] },
      { f0: F_MGR_SHOCK_0, clip: "shock", mood: "panic", speaking: true, lean: [-0.06, 0.08] },
      { f0: F_FIX_0, clip: "cower_duck", mood: "thinking", lean: [0.02, 0.08] },
    ], { blendFrames: 5 });
    const mgrAct = evalAutoActing({
      role: "secondary", personality: "cocky_boss", frame: f, fps: TROLI_V13_FPS, seed: 2,
      words: WORDS, speakingRanges: [[F_MANAJER_0, F_MANAJER_1], [F_MGR_SHOCK_0, F_MGR_SHOCK_1]],
      naturalLife: true, beats: mgrCh.beats,
    });
    const mgrBuilt = buildWardrobeCharacter({
      wardrobe: "boss_ceo", personality: "cocky_boss",
      x: mtx, y: mty, z: mtz, yaw: -0.25, faceCamera: 0.72,
      handPoseR: isManajerTalk ? "grip_fist" : "open_palm",
      handPoseL: isManajerTalk ? "point_finger" : "open_palm",
      clip: mgrCh.clip, prevClip: mgrCh.prevClip, clipBlendT: mgrCh.clipBlendT,
      frame: f, fps: TROLI_V13_FPS, seed: 2, env: sharedEnv,
      face: isExplode
        ? { ...mgrAct.face, eyes: "bugged", mouth: (f >= F_MGR_SHOCK_0 && f % 6 < 3) ? "scream" : "jaw_drop", glasses: undefined, sweat: 0.9, featureScale: 1.04 }
        : { ...mgrAct.face, glasses: "sunset", featureScale: 1.02 },
      headTilt: mgrAct.headTilt, lean: mgrCh.lean,
      squash: evalSquashStretch(f, F_EXPLODE_0, "shock_pop"),
    });
    let shades: THREE.Group | undefined;
    if (isManajerTalk) {
      const pPad = buildScorecardPaddle("PIJAT!");
      pPad.scale.setScalar(0.78);
      attachCustomPropToHand(mgrBuilt.group, pPad, { hand: "R", offsetM: [0.0, -0.05, 0.04], euler: [0, 0.25, 0], avoidTorsoClip: true });
    } else if (!isThumb && f >= F_EXPLODE_0 && f < F_EXPLODE_0 + 36) {
      const dt = (f - F_EXPLODE_0) / TROLI_V13_FPS;
      shades = buildFlyingShades();
      shades.position.set(mtx - 0.12 - dt * 0.42, mty + 1.38 + dt * 1.4 - 2.2 * dt * dt, mtz + 0.16);
      shades.rotation.set(dt * 8.0, dt * 6.5, dt * 11.0);
    }
    mount(mgrBuilt.group, shades);

    // 3. INSINYUR (`road_engineer`) — calm deadpan with wrench -> thumbs up at fix!
    const [ex, ey] = MOTION.actors.engineerXY;
    const [etx, ety, etz] = b2t(ex, ey, 0.0);
    const engBuilt = buildWardrobeCharacter({
      wardrobe: "road_engineer", personality: "calm_engineer",
      x: etx, y: ety, z: etz, yaw: 0.32, faceCamera: 0.70,
      handPoseR: isFix ? "thumbs_up" : "point_finger", handPoseL: "grip_fist",
      clip: isFix ? "wave_hi" : f >= F_EXPLODE_0 ? "hand_on_hips" : "point_explain",
      frame: f, fps: TROLI_V13_FPS, seed: 3, env: sharedEnv,
      face: { eyes: isFix ? "happy_carrot" : "moon", mouth: isFix ? "open_smile" : "smirk", featureScale: 1.03 },
    });
    attachPrecisionGrip(engBuilt.group, "wrench", { hand: "L", frame: f, vfxActive: false });
    mount(engBuilt.group);

    if (!isThumb) {
      // 4. BOCAH (`kid_yellow_jacket`) — laughs/cheers at bouncing rubber duck!
      const [bx, by] = MOTION.actors.bocahXY;
      const [btx, bty, btz] = b2t(bx, by, 0.0);
      const bocahBuilt = buildWardrobeCharacter({
        wardrobe: "kid_yellow_jacket", personality: "hyper_bystander",
        x: btx, y: bty, z: btz, yaw: -0.15, faceCamera: 0.72,
        handPoseR: "thumbs_up", handPoseL: "open_palm",
        clip: (f >= F_CHAOS_0 && f < F_XRAY_0) || isExplode ? "cheer_jump" : "idle_chill",
        frame: f, fps: TROLI_V13_FPS, seed: 4, env: sharedEnv,
        face: { eyes: f >= F_CHAOS_0 ? "happy_carrot" : "big", mouth: "open_smile", blush: 0.56, featureScale: 1.04 },
      });
      mount(bocahBuilt.group);

      // 5. NENEK (`elder_grandma`) — holds wicker basket, amused/shocked!
      const [gx, gy] = MOTION.actors.grandmaXY;
      const [gtx, gty, gtz] = b2t(gx, gy, 0.0);
      const nenekBuilt = buildWardrobeCharacter({
        wardrobe: "elder_grandma", personality: "calm_engineer",
        x: gtx, y: gty, z: gtz, yaw: -0.22, faceCamera: 0.65,
        handPoseR: "grip_fist", handPoseL: "open_palm",
        clip: isExplode ? "shock" : "hand_on_hips",
        frame: f, fps: TROLI_V13_FPS, seed: 5, env: sharedEnv,
        face: isExplode
          ? { eyes: "O", mouth: "scream", glasses: "round", featureScale: 1.03 }
          : { eyes: "moon", mouth: "line", glasses: "round", featureScale: 1.02 },
      });
      attachCustomPropToHand(nenekBuilt.group, buildGroceryBasket(), { hand: "R", offsetM: [0.0, -0.20, 0.02] });
      mount(nenekBuilt.group);

      // 6. SECURITY (`mall_security`) — skeptical straight man beside Manajer!
      const [sx, sy] = MOTION.actors.securityXY;
      const [stx, sty, stz] = b2t(sx, sy, 0.0);
      const secBuilt = buildWardrobeCharacter({
        wardrobe: "mall_security", personality: "grumpy_veteran",
        x: stx, y: sty, z: stz, yaw: -0.35, faceCamera: 0.68,
        clip: isExplode ? "shock" : "arms_crossed_smug",
        frame: f, fps: TROLI_V13_FPS, seed: 6, env: sharedEnv,
        face: { eyes: isExplode ? "big" : "glare", mouth: isExplode ? "o" : "line", featureScale: 1.02 },
      });
      mount(secBuilt.group);
    }

    scene.add(root);
    return () => {
      scene.remove(root);
      for (const obj of disposables) disposeCharacter(obj);
      occMat.dispose();
    };
  }, [globalF, isThumb, scene, camera, gl]);

  return null;
};

export const HybridTroliActorsV13: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "transparent" }}>
    <ThreeCanvas
      width={TROLI_V13_WIDTH}
      height={TROLI_V13_HEIGHT}
      shadows={false}
      dpr={1}
      gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.02 }}
      style={{ width: TROLI_V13_WIDTH, height: TROLI_V13_HEIGHT, backgroundColor: "transparent" }}
      camera={{ position: [2.25, 1.04, 2.55], fov: 60, near: 0.1, far: 400 }}
    >
      <HybridTroliScene isThumb={false} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const HybridTroliThumbV13: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "transparent" }}>
    <ThreeCanvas
      width={TROLI_V13_WIDTH}
      height={TROLI_V13_HEIGHT}
      shadows={false}
      dpr={1}
      gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.04 }}
      style={{ width: TROLI_V13_WIDTH, height: TROLI_V13_HEIGHT, backgroundColor: "transparent" }}
      camera={{ position: [2.15, 0.96, 2.35], fov: 56, near: 0.1, far: 400 }}
    >
      <HybridTroliScene isThumb={true} />
    </ThreeCanvas>
  </AbsoluteFill>
);
