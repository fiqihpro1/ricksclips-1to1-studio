import { makeStance } from "../character/presets";
import { local, type Face, type Pose3, type V3 } from "../character/skeleton";
import {
  aliveBody,
  blinkAt,
  cartoonHop,
  doubleTake,
  gestureTalk,
  relaxedPose,
  socialChat,
  strollWalk,
  tiptoeWalk,
} from "../character/motion";
import { cloneRiggedModel, getModelAnimations } from "../sets/glb";
import * as THREE from "three";

export interface SampleClipOpts {
  clipName?: string;
  clipIndex?: number;
  timeSec: number;
  loop?: boolean;
}

/**
 * Deterministic animation sampling on any rigged GLB via THREE.AnimationMixer.
 * Remotion renders arbitrary frames out of order, so we sample exact clip time on every frame.
 */
export function sampleRiggedClip(
  model: THREE.Group,
  key: string,
  opts: SampleClipOpts
): void {
  const clips = getModelAnimations(key);
  if (clips.length === 0) return;

  let clip = clips[opts.clipIndex ?? 0] ?? clips[0];
  if (opts.clipName) {
    const q = opts.clipName.toLowerCase();
    const found =
      clips.find((c) => c.name.toLowerCase() === q) ??
      clips.find((c) => c.name.toLowerCase().includes(q));
    if (found) clip = found;
  }

  const dur = Math.max(0.001, clip.duration);
  const t = opts.loop === false ? Math.min(opts.timeSec, dur - 0.001) : ((opts.timeSec % dur) + dur) % dur;

  const mixer = new THREE.AnimationMixer(model);
  const action = mixer.clipAction(clip);
  action.play();
  mixer.setTime(t);
  model.updateMatrixWorld(true);
}

export interface SpawnRiggedOpts {
  height?: number;
  pos?: [number, number, number];
  rotY?: number;
  clipName?: string;
  clipIndex?: number;
  timeSec?: number;
  loop?: boolean;
  castShadow?: boolean;
}

/**
 * Clone a rigged external humanoid/creature GLB via SkeletonUtils and pose it deterministically
 * at the given clip time (seconds). Returns null cleanly if asset is not loaded yet.
 */
export function spawnRiggedActor(key: string, opts: SpawnRiggedOpts = {}): THREE.Group | null {
  const model = cloneRiggedModel(key, opts.height ?? 1.75, {
    pos: opts.pos,
    rotY: opts.rotY,
    castShadow: opts.castShadow ?? true,
  });
  if (!model) return null;

  if (opts.timeSec !== undefined || opts.clipName !== undefined || opts.clipIndex !== undefined) {
    sampleRiggedClip(model, key, {
      clipName: opts.clipName,
      clipIndex: opts.clipIndex,
      timeSec: opts.timeSec ?? 0,
      loop: opts.loop ?? true,
    });
  }
  return model;
}

export type ProceduralClipName =
  | "idle_chill"
  | "idle_nervous"
  | "chat_speak"
  | "chat_listen"
  | "shock"
  | "laugh"
  | "angry_rant"
  | "wave_hi"
  | "film_phone"
  | "sip_coffee"
  | "cheer_jump"
  | "stroll"
  | "tiptoe"
  | "point_explain"
  | "shrug_confused"
  | "facepalm"
  | "panic_run"
  | "reach_grab"
  | "hammer_slam"
  | "sword_slash"
  | "cower_duck"
  | "recoil_hit"
  | "inspect_lean"
  | "celebrate_dance"
  | "nod_agree"
  | "arms_crossed_smug"
  | "sit_chair"
  | "sit_drive"
  | "lean_table"
  | "climb_ladder"
  | "walk_cycle"
  | "run_cycle"
  | "peek_over"
  | "slip_airborne"
  | "fall_splat"
  | "crash_skid"
  | "get_up_dazed"
  // Studio v8.2 12 expressive @RicksClips3000 action & interaction clips (45 total!)
  | "slouch_desk"
  | "door_peek"
  | "push_heavy"
  | "pull_tug"
  | "pour_tilt"
  | "stir_cook"
  | "throw_windup"
  | "hand_on_hips"
  | "shove_bump"
  | "high_five"
  | "crouch_inspect"
  | "brace_impact"
  // Studio v9.0 4 True 3D Foreshortened Cartoon Poses (@RicksClips3000 × @BackwardsBrillianceTV fluidity!)
  | "sit_bent_knees"
  | "sprawl_peek_down"
  | "two_hand_wheel_turn"
  | "slip_flail_arc";

/**
 * Named animation clip generator for native @RicksClips3000 characters.
 * Arguments `xD`, `zD`, `opts.groundD` are in head-width units D (`1 D = D_SCALE metres`).
 */
export function ANIM_CLIPS(
  clip: ProceduralClipName,
  xD: number,
  zD: number,
  yaw: number,
  localF: number,
  opts: {
    fps?: number;
    seed?: number;
    groundD?: number;
    face?: Face;
  } = {}
): Pose3 {
  const seed = opts.seed ?? 1;
  const groundD = opts.groundD ?? 0;
  const blink = blinkAt(localF, [14 + (seed % 9), 52 + (seed % 7)]);

  const baseFace = (f: Face): Face => ({ ...f, blink: Math.max(blink, f.blink ?? 0) });

  switch (clip) {
    case "idle_chill": {
      const r = relaxedPose(localF, seed, 1.0);
      const a = aliveBody(localF, seed, 0.85);
      const base = makeStance({
        at: [xD + a.swayX * 0.4, zD],
        turn: yaw,
        ground: groundD,
        lean: [a.leanZ * 0.4, r.leanZ * 0.4],
        head: {
          turn: yaw + r.headTurn + a.headTurn * 0.5,
          tilt: r.headTilt,
          dy: -a.hipDip,
          squash: a.squash,
        },
        handR: [0.54 + r.armR[0] + a.handShiftR[0], 0.28 + r.armR[1] + a.handShiftR[1], 0.14 + r.armR[2]],
        handL: [-0.54 + r.armL[0] + a.handShiftL[0], 0.28 + r.armL[1] + a.handShiftL[1], 0.14 + r.armL[2]],
        face: baseFace(opts.face ?? { eyes: "O", mouth: "smile", featureScale: 1.05 }),
      });
      return base;
    }

    case "idle_nervous": {
      const r = relaxedPose(localF, seed, 1.3);
      return makeStance({
        at: [xD + Math.sin(localF * 0.45 + seed) * 0.04, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, -0.06],
        head: {
          turn: yaw + Math.sin(localF * 0.25 + seed) * 0.24,
          tilt: r.headTilt,
          squash: r.squash,
        },
        handR: [0.46 + r.armR[0], 0.45 + Math.abs(r.armR[1]), 0.28],
        handL: [-0.46 + r.armL[0], 0.44 + Math.abs(r.armL[1]), 0.28],
        face: baseFace(opts.face ?? { eyes: "big", mouth: "grimace", brows: { ang: 0.15, height: 0.08 }, sweat: (localF % 24) / 24 }),
      });
    }

    case "chat_speak": {
      const sc = socialChat(localF, seed, true);
      const a = aliveBody(localF, seed, 1.15);
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, sc.leanZ],
        head: { turn: yaw + sc.headTurn, tilt: sc.headTilt, dy: -a.hipDip, squash: a.squash },
        handR: sc.handR,
        handL: sc.handL,
        face: baseFace(opts.face ?? { eyes: "O", mouth: localF % 8 < 4 ? "open_smile" : "talk", talk: { w: 0.18, h: 0.13, teeth: 1 } }),
      });
    }

    case "chat_listen": {
      const sc = socialChat(localF, seed, false);
      const a = aliveBody(localF, seed, 0.9);
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, sc.leanZ],
        head: { turn: yaw + sc.headTurn, tilt: sc.headTilt, dy: -a.hipDip, squash: a.squash },
        handR: sc.handR,
        handL: sc.handL,
        face: baseFace(opts.face ?? { eyes: "O", mouth: "smile" }),
      });
    }

    case "shock": {
      const dt = doubleTake(localF, 2);
      const hop = cartoonHop(localF, [2, 34], 0.24, 14);
      const yOff = groundD + dt.jumpY + hop.jumpY;
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: yOff,
        lean: [0, -0.1],
        head: { tilt: dt.headTilt, hatY: dt.hatY, squash: hop.squash },
        handR: [0.68, 0.92, 0.34],
        handL: [-0.68, 0.92, 0.34],
        face: baseFace(opts.face ?? { eyes: "bugged", mouth: "jaw_drop", brows: { ang: 0.15, height: 0.08 } }),
      });
    }

    case "laugh": {
      // Studio v9.8 Grounded Gravity Laugh: feet stay 100% welded on groundD while knees bend & torso rocks back!
      const a = aliveBody(localF, seed, 1.35);
      const dip = Math.abs(Math.sin(localF * 0.45 + seed)) * 0.1;
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, -0.14 - dip * 0.4],
        head: { tilt: -0.14 + Math.sin(localF * 0.5) * 0.08, dy: -dip * 0.35, squash: [1 + dip * 0.45, 1 - dip * 0.4] },
        handR: [0.48, 0.58 + Math.sin(localF * 0.5) * 0.12, 0.32],
        handL: [-0.52, 0.36, 0.24],
        face: baseFace(opts.face ?? { eyes: "laugh_squint", mouth: "laugh" }),
      });
      return { ...base, hips: [base.hips[0], base.hips[1] - dip, base.hips[2]] };
    }

    case "angry_rant": {
      const gt = gestureTalk(localF, true, seed, 0.24);
      const a = aliveBody(localF, seed, 1.3);
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, 0.12 + gt.leanDelta],
        head: { tilt: gt.headTilt, squash: a.squash },
        handR: [0.62 + gt.armR[0], 0.72 + gt.armR[1], 0.42 + gt.armR[2]],
        handL: [-0.62 + gt.armL[0], 0.66 + gt.armL[1], 0.36 + gt.armL[2]],
        face: baseFace(opts.face ?? { eyes: "glare", mouth: "scream", brows: { ang: -0.35, height: 0.02 }, anger: 0.8 }),
      });
    }

    case "wave_hi": {
      const a = aliveBody(localF, seed, 1.0);
      const w = Math.sin(localF * 0.42 + seed) * 0.22;
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        head: { turn: yaw + a.headTurn, tilt: a.headTilt, dy: -a.hipDip, squash: a.squash },
        handR: [0.76 + w, 1.35 + Math.abs(w) * 0.18, 0.24],
        handL: [-0.54 + a.handShiftL[0], 0.3 + a.handShiftL[1], 0.14],
        face: baseFace(opts.face ?? { eyes: "O", mouth: "open_smile" }),
      });
    }

    case "film_phone": {
      const a = aliveBody(localF, seed, 0.85);
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        head: { turn: yaw + a.headTurn * 0.5, tilt: 0.05, dy: -a.hipDip, squash: a.squash },
        handR: [0.34, 0.92 + a.handShiftR[1] * 0.3, 0.58],
        handL: [-0.48 + a.handShiftL[0], 0.34, 0.18],
        propR: "phone",
        face: baseFace(opts.face ?? { eyes: "big", mouth: "smirk" }),
      });
    }

    case "sip_coffee": {
      const a = aliveBody(localF, seed, 0.8);
      const lift = 0.5 + 0.5 * Math.sin(localF * 0.12 + seed);
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        head: { turn: yaw + a.headTurn * 0.6, tilt: a.headTilt, dy: -a.hipDip, squash: a.squash },
        handR: [0.32, 0.68 + lift * 0.28, 0.44],
        handL: [-0.52 + a.handShiftL[0], 0.3 + a.handShiftL[1], 0.14],
        propR: "coffee",
        face: baseFace(opts.face ?? { eyes: "chill", mouth: "whistle" }),
      });
    }

    case "cheer_jump": {
      const hop = cartoonHop(localF % 22, [2], 0.34, 16);
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD + hop.jumpY,
        lean: [0, -0.06],
        head: { tilt: -0.08, squash: hop.squash },
        handR: [0.68, 1.48, 0.18],
        handL: [-0.68, 1.48, 0.18],
        face: baseFace(opts.face ?? { eyes: "big", mouth: "smug_grin" }),
      });
    }

    case "stroll": {
      const st = strollWalk({ f0: 0, origin: [xD, zD], heading: yaw, stride: 0.48, steps: 12 }, localF % 72);
      const base = makeStance({
        at: [st.hips[0], st.hips[2]],
        turn: yaw,
        ground: groundD,
        head: { turn: yaw + st.headLook, squash: [1, 1] },
        handRAt: local([st.hips[0], st.hips[1] + groundD, st.hips[2]], yaw, 0.52, 0.26, 0.12 + st.armSwing) as V3,
        handLAt: local([st.hips[0], st.hips[1] + groundD, st.hips[2]], yaw, -0.52, 0.26, 0.12 - st.armSwing) as V3,
        face: baseFace(opts.face ?? { eyes: "O", mouth: "smile" }),
      });
      return {
        ...base,
        hips: [st.hips[0], st.hips[1] + groundD, st.hips[2]],
        footR: { ...st.footR, p: [st.footR.p[0], st.footR.p[1] + groundD, st.footR.p[2]] },
        footL: { ...st.footL, p: [st.footL.p[0], st.footL.p[1] + groundD, st.footL.p[2]] },
      };
    }

    case "tiptoe": {
      const tp = tiptoeWalk(
        { f0: 0, origin: [xD, zD], heading: yaw, L: 0.38, width: 0.18, steps: 10, height: 1.2, drop: 0.12 },
        localF % 60
      );
      const base = makeStance({
        at: [tp.hips[0], tp.hips[2]],
        turn: yaw,
        ground: groundD,
        lean: [0, 0.14],
        head: { turn: yaw + Math.sin(localF * 0.2) * 0.22 },
        handRAt: local([tp.hips[0], tp.hips[1] + groundD, tp.hips[2]], yaw, 0.56, 0.45, 0.26) as V3,
        handLAt: local([tp.hips[0], tp.hips[1] + groundD, tp.hips[2]], yaw, -0.56, 0.45, 0.26) as V3,
        face: baseFace(opts.face ?? { eyes: "side_eye", mouth: "wavy" }),
      });
      return {
        ...base,
        hips: [tp.hips[0], tp.hips[1] + groundD, tp.hips[2]],
        footR: { ...tp.footR, p: [tp.footR.p[0], tp.footR.p[1] + groundD, tp.footR.p[2]] },
        footL: { ...tp.footL, p: [tp.footL.p[0], tp.footL.p[1] + groundD, tp.footL.p[2]] },
      };
    }

    case "point_explain": {
      // Crisp pointing gesture toward prop/diagram with energetic bounce & lean (acting_and_poses.md §2)
      const pulse = Math.sin(localF * 0.26 + seed) * 0.08;
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0.06, 0.18 + pulse * 0.5],
        head: { turn: yaw + 0.16, tilt: 0.07 + pulse * 0.5 },
        handR: [0.78 + pulse, 1.08 + pulse * 0.8, 0.58],
        handL: [-0.46, 0.46, 0.22],
        face: baseFace(opts.face ?? { eyes: "O", mouth: "open_smile", brows: { ang: 0.12, height: 0.06 } }),
      });
    }

    case "shrug_confused": {
      const lift = 0.5 + 0.5 * Math.sin(localF * 0.18 + seed);
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, -0.05],
        head: { tilt: 0.15 * Math.sin(localF * 0.12 + seed + 0.8), dy: -0.03 * lift },
        handR: [0.68, 0.72 + lift * 0.22, 0.3],
        handL: [-0.68, 0.72 + lift * 0.22, 0.3],
        face: baseFace(opts.face ?? { eyes: "side_eye", mouth: "wavy", brows: { ang: 0.22, height: 0.09 } }),
      });
    }

    case "facepalm": {
      const slap = Math.min(1, localF / 5);
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, 0.14 * slap],
        head: { tilt: -0.18 * slap, dy: -0.08 * slap },
        handR: [0.18 + (1 - slap) * 0.36, 1.48 * slap + 0.45 * (1 - slap), 0.52],
        handL: [-0.52, 0.35, 0.18],
        face: baseFace(opts.face ?? { eyes: "x", mouth: "frown", brows: { ang: -0.22, height: -0.02 } }),
      });
    }

    case "panic_run": {
      // Fast 8f frantic running cycle with TRUE alternating high-knee foot lift & pumping arms (ZERO frozen static legs!)
      const ph = (localF * Math.PI) / 4.2 + seed;
      const stride = Math.sin(ph) * 0.46;
      const liftR = Math.max(0, Math.cos(ph)) * 0.44;
      const liftL = Math.max(0, -Math.cos(ph)) * 0.44;
      const hopY = Math.abs(Math.sin(ph)) * 0.16;
      const hips: V3 = [xD, groundD + 1.15 + hopY, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD + hopY,
        lean: [0.05, 0.34],
        head: { tilt: Math.sin(ph) * 0.12, hatY: hopY * 0.35 },
        handR: [0.6, 0.84 - stride * 0.48, 0.28 - stride * 0.65],
        handL: [-0.6, 0.84 + stride * 0.48, 0.28 + stride * 0.65],
        face: baseFace(opts.face ?? { eyes: "panic", mouth: "scream", sweat: 1.0 }),
      });
      return {
        ...base,
        hips,
        footR: { p: local([xD, groundD + 0.034 + liftR, zD], yaw, 0.22, 0, stride), heading: yaw, toe: liftR > 0.05 ? 0.45 : 0 },
        footL: { p: local([xD, groundD + 0.034 + liftL, zD], yaw, -0.22, 0, -stride), heading: yaw, toe: liftL > 0.05 ? 0.45 : 0 },
      };
    }

    case "reach_grab": {
      // Measured reach (character_sheet.md §11): 3f anticipation drop -> 2f fast 20° lean -> hold -> return
      const cyc = localF % 32;
      const ext = cyc < 3 ? -0.22 : cyc < 5 ? (cyc - 3) * 0.5 : cyc < 14 ? 1.0 : Math.max(0, 1 - (cyc - 14) / 6);
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, 0.35 * ext],
        head: { dy: ext < 0 ? -0.06 : 0, tilt: 0.08 * ext },
        handR: [0.58 + ext * 0.32, 0.65 + ext * 0.28, 0.25 + ext * 0.65],
        handL: [-0.52, 0.38 - ext * 0.1, 0.14 - ext * 0.18],
        face: baseFace(opts.face ?? { eyes: "O", mouth: "smirk" }),
      });
    }

    case "hammer_slam": {
      // Wind-up 5f -> hold top 7f -> slam down in 2f -> stillness on impact (acting_and_poses.md §2)
      const c = localF % 30;
      const armY = c < 5 ? 0.6 + (c / 5) * 1.1 : c < 12 ? 1.7 : c < 14 ? 1.7 - ((c - 12) / 2) * 1.45 : 0.25;
      const leanZ = c < 12 ? -0.22 : c < 14 ? 0.52 : 0.42;
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, leanZ],
        head: { tilt: c >= 12 ? 0.14 : -0.1, squash: c === 14 ? [1.08, 0.92] : [1, 1] },
        handR: [0.58, armY, c < 12 ? -0.05 : 0.66],
        handL: [-0.54, 0.45, 0.2],
        face: baseFace(opts.face ?? { eyes: c >= 12 ? "glare" : "O", mouth: c >= 12 ? "teeth" : "o" }),
      });
    }

    case "sword_slash": {
      // Dramatic diagonal windup -> sweeping arc slash -> hold
      const c = localF % 28;
      const u = c < 6 ? -c / 6 : c < 10 ? -1 + ((c - 6) / 4) * 2.2 : 1.2;
      return makeStance({
        at: [xD, zD],
        turn: yaw + u * 0.22,
        ground: groundD,
        lean: [u * 0.12, u > 0 ? 0.26 : -0.14],
        head: { tilt: u * 0.1 },
        handR: [0.68 - u * 0.22, 1.05 - u * 0.35, 0.38 + Math.max(0, u) * 0.32],
        handL: [-0.56, 0.42, 0.14],
        face: baseFace(opts.face ?? { eyes: "glare", mouth: "scream", brows: { ang: -0.28, height: 0 } }),
      });
    }

    case "cower_duck": {
      // Studio v9.8 Grounded Gravity Crouch: feet stay 100% planted on groundD, hips bend low into knees (ZERO sunken feet!)
      const shiv = Math.sin(localF * 1.4 + seed) * 0.03;
      const base = makeStance({
        at: [xD + shiv, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, 0.42],
        head: { dy: -0.14, tilt: -0.12 + shiv * 2 },
        handR: [0.36, 1.02, 0.38],
        handL: [-0.36, 1.02, 0.38],
        face: baseFace(opts.face ?? { eyes: "x", mouth: "grimace", sweat: 1.0 }),
      });
      return { ...base, hips: [base.hips[0], base.hips[1] - 0.24, base.hips[2]] };
    }

    case "recoil_hit": {
      // Sudden impact knockback stagger backward + flying hat bounce!
      const k = Math.max(0, Math.min(1, localF / 4));
      const settle = localF > 6 ? Math.max(0, 1 - (localF - 6) / 14) : 1;
      const recoil = k * settle;
      return makeStance({
        at: [xD - recoil * 0.18, zD - recoil * 0.22],
        turn: yaw,
        ground: groundD,
        lean: [-0.14 * recoil, -0.45 * recoil],
        head: { tilt: -0.22 * recoil, hatY: 0.48 * Math.sin(Math.min(1, localF / 12) * Math.PI) },
        handR: [0.85, 0.95 + 0.2 * recoil, -0.12],
        handL: [-0.85, 0.95 + 0.2 * recoil, -0.12],
        face: baseFace(opts.face ?? { eyes: "spiral", mouth: "jaw_drop" }),
      });
    }

    case "inspect_lean": {
      const bob = Math.sin(localF * 0.16 + seed) * 0.04;
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, 0.38 + bob],
        head: { tilt: 0.16, turn: yaw + Math.sin(localF * 0.1) * 0.15 },
        handR: [0.56, 0.56, 0.52],
        handL: [-0.48, 0.28, -0.18],
        face: baseFace(opts.face ?? { eyes: "O", mouth: "o", look: [0, 0.35] }),
      });
    }

    case "celebrate_dance": {
      // Studio v9.8 Grounded Weight-Transfer Groove: feet stay planted on groundD with knee-dip bounce!
      const p = localF * 0.42 + seed;
      const sway = Math.sin(p) * 0.15;
      const dip = Math.pow(Math.cos(p), 2) * 0.16;
      const base = makeStance({
        at: [xD + sway * 0.45, zD],
        turn: yaw + sway * 0.45,
        ground: groundD,
        lean: [sway * 0.8, -0.05],
        head: { tilt: -sway * 1.1, squash: [1 + dip * 0.35, 1 - dip * 0.3] },
        handR: [0.74, 1.24 + Math.sin(p) * 0.24, 0.22],
        handL: [-0.74, 1.24 - Math.sin(p) * 0.24, 0.22],
        face: baseFace(opts.face ?? { eyes: "laugh_squint", mouth: "open_smile" }),
      });
      return { ...base, hips: [base.hips[0], base.hips[1] - dip, base.hips[2]] };
    }

    case "nod_agree": {
      const nod = Math.max(0, Math.sin(localF * 0.48 + seed)) * 0.16;
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, nod * 0.6],
        head: { dy: -nod * 0.28, tilt: 0.05 },
        handR: [0.46, 0.36, 0.24],
        handL: [-0.52, 0.44, 0.26],
        face: baseFace(opts.face ?? { eyes: "moon", lid: 0.4, mouth: "smile" }),
      });
    }

    case "arms_crossed_smug": {
      const breath = Math.sin(localF * 0.12 + seed) * 0.03;
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0.05, -0.08 + breath],
        head: { tilt: -0.1, turn: yaw - 0.12 },
        handR: [-0.14, 0.56 + breath, 0.36],
        handL: [0.16, 0.5 + breath, 0.34],
        face: baseFace(opts.face ?? { eyes: "moon", lid: 0.46, mouth: "smug_grin", brows: { ang: -0.16, height: 0.04 } }),
      });
    }

    case "sit_chair": {
      // Authentic @RicksClips3000 seated pose (bottom on bench/seat at y = groundD + 0.78D, knees bent forward, feet planted!)
      const r = relaxedPose(localF, seed, 0.85);
      const hips: V3 = [xD, groundD + 0.76, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [r.leanZ * 0.4, -0.06],
        head: { turn: yaw + r.headTurn, tilt: r.headTilt, squash: r.squash },
        handRAt: local(hips, yaw, 0.46 + r.armR[0], 0.36 + r.armR[1], 0.44) as V3,
        handLAt: local(hips, yaw, -0.44 + r.armL[0], 0.24 + r.armL[1], 0.36) as V3,
        face: baseFace(opts.face ?? { eyes: "chill", mouth: "smirk" }),
      });
      return {
        ...base,
        hips,
        footR: { p: local([xD, groundD + 0.034, zD], yaw, 0.22, 0, 0.58), heading: yaw - 0.18, toe: 0.05 },
        footL: { p: local([xD, groundD + 0.034, zD], yaw, -0.24, 0, 0.66), heading: yaw + 0.18, toe: 0.05 },
      };
    }

    case "sit_drive": {
      // Seated driver/pilot hands gripping forward steering wheel / controls with road sway!
      const sway = Math.sin(localF * 0.22 + seed) * 0.06;
      const hips: V3 = [xD, groundD + 0.76, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [sway * 0.6, 0.1],
        head: { tilt: sway * 0.8, turn: yaw + Math.sin(localF * 0.09 + seed) * 0.12 },
        handRAt: local(hips, yaw, 0.28, 0.64 + sway * 0.8, 0.68) as V3,
        handLAt: local(hips, yaw, -0.28, 0.64 - sway * 0.8, 0.68) as V3,
        face: baseFace(opts.face ?? { eyes: "moon", lid: 0.44, mouth: "smirk" }),
      });
      return {
        ...base,
        hips,
        footR: { p: local([xD, groundD + 0.08, zD], yaw, 0.22, 0, 0.72), heading: yaw, toe: 0.2 },
        footL: { p: local([xD, groundD + 0.04, zD], yaw, -0.24, 0, 0.64), heading: yaw, toe: 0.05 },
      };
    }

    case "lean_table": {
      // Dramatic war-room / blueprint-table lean (matches ref_hq_grid2.jpg row 1 panels 2-3: both hands planted forward!)
      const bob = Math.sin(localF * 0.24 + seed) * 0.04;
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0.03, 0.34 + bob],
        head: { tilt: Math.sin(localF * 0.16 + seed) * 0.07, pitch: -0.22 },
        handR: [0.46, 0.42, 0.72],
        handL: [-0.46, 0.42, 0.72],
        face: baseFace(opts.face ?? { eyes: "glare", mouth: "smug_grin", brows: { ang: -0.22, height: 0.02 } }),
      });
    }

    case "climb_ladder": {
      // Alternating hands & feet climbing vertical ladder rungs!
      const ph = localF * 0.34 + seed;
      const rUp = Math.sin(ph);
      const hips: V3 = [xD, groundD + 1.15 + Math.abs(Math.sin(ph)) * 0.08, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [rUp * 0.06, 0.16],
        head: { pitch: 0.24, tilt: rUp * 0.08 },
        handRAt: local(hips, yaw, 0.34, 0.92 + rUp * 0.34, 0.36) as V3,
        handLAt: local(hips, yaw, -0.34, 0.92 - rUp * 0.34, 0.36) as V3,
        face: baseFace(opts.face ?? { eyes: "O", mouth: "grimace" }),
      });
      return {
        ...base,
        hips,
        footR: { p: local([xD, groundD + 0.24 - rUp * 0.22, zD], yaw, 0.22, 0, 0.18), heading: yaw, toe: 0.1 },
        footL: { p: local([xD, groundD + 0.24 + rUp * 0.22, zD], yaw, -0.22, 0, 0.18), heading: yaw, toe: 0.1 },
      };
    }

    case "walk_cycle": {
      // Continuous smooth 10.6f-per-step planted-feeling walk cycle at any 3D heading (position driven by caller x,z!)
      const ph = (localF * Math.PI) / 10.6 + seed;
      const stride = Math.sin(ph) * 0.48;
      const liftR = Math.max(0, Math.cos(ph)) * 0.34;
      const liftL = Math.max(0, -Math.cos(ph)) * 0.34;
      const bob = Math.abs(Math.sin(ph)) * 0.15;
      const hips: V3 = [xD, groundD + 1.21 - bob, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, 0.18],
        head: { tilt: Math.sin(ph) * 0.05, dy: -bob * 0.3 },
        handRAt: local(hips, yaw, 0.52, 0.28 + Math.abs(stride) * 0.12, 0.12 - stride * 0.72) as V3,
        handLAt: local(hips, yaw, -0.52, 0.28 + Math.abs(stride) * 0.12, 0.12 + stride * 0.72) as V3,
        face: baseFace(opts.face ?? { eyes: "O", mouth: "smile" }),
      });
      return {
        ...base,
        hips,
        footR: { p: local([xD, groundD + 0.034 + liftR, zD], yaw, 0.22, 0, stride), heading: yaw, toe: liftR > 0.05 ? 0.3 : 0 },
        footL: { p: local([xD, groundD + 0.034 + liftL, zD], yaw, -0.22, 0, -stride), heading: yaw, toe: liftL > 0.05 ? 0.3 : 0 },
      };
    }

    case "run_cycle": {
      // Fast athletic sprint cycle (high back knee + forward lean + vigorous arm pump!)
      const ph = (localF * Math.PI) / 5.5 + seed;
      const stride = Math.sin(ph) * 0.62;
      const liftR = Math.max(0, Math.cos(ph)) * 0.5;
      const liftL = Math.max(0, -Math.cos(ph)) * 0.5;
      const hopY = Math.abs(Math.sin(ph)) * 0.22;
      const hips: V3 = [xD, groundD + 1.14 + hopY, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD + hopY,
        lean: [0.04, 0.36],
        head: { tilt: Math.sin(ph) * 0.08, hatY: hopY * 0.28 },
        handRAt: local(hips, yaw, 0.56, 0.56 - stride * 0.35, 0.24 - stride * 0.8) as V3,
        handLAt: local(hips, yaw, -0.56, 0.56 + stride * 0.35, 0.24 + stride * 0.8) as V3,
        face: baseFace(opts.face ?? { eyes: "glare", mouth: "grimace" }),
      });
      return {
        ...base,
        hips,
        footR: { p: local([xD, groundD + 0.034 + liftR, zD], yaw, 0.22, 0, stride), heading: yaw, toe: liftR > 0.05 ? 0.5 : 0 },
        footL: { p: local([xD, groundD + 0.034 + liftL, zD], yaw, -0.22, 0, -stride), heading: yaw, toe: liftL > 0.05 ? 0.5 : 0 },
      };
    }

    case "peek_over": {
      // Studio v9.8 Grounded Peek: feet stay planted on groundD while hips crouch/rise smoothly!
      const crouch = 0.16 - Math.sin(localF * 0.18 + seed) * 0.06;
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, 0.22],
        head: { tilt: Math.sin(localF * 0.12 + seed) * 0.1, pitch: 0.06 },
        handR: [0.44, 0.96, 0.56],
        handL: [-0.44, 0.96, 0.56],
        face: baseFace(opts.face ?? { eyes: "O", mouth: "o", brows: { ang: 0.16, height: 0.08 } }),
      });
      return { ...base, hips: [base.hips[0], base.hips[1] - crouch, base.hips[2]] };
    }

    case "slip_airborne": {
      // Sudden slip / airborne knockback before ground impact: feet kicked high forward, arms windmilling, hat popping!
      const ph = localF * 0.55 + seed;
      const hips: V3 = [xD, groundD + 1.08, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [Math.sin(ph) * 0.18, -0.52],
        head: { tilt: -0.24 + Math.sin(ph) * 0.12, hatY: 0.34, hatRoll: 0.28, squash: [0.9, 1.12] },
        handRAt: local(hips, yaw, 0.78, 1.12 + Math.sin(ph) * 0.24, -0.22) as V3,
        handLAt: local(hips, yaw, -0.78, 1.06 - Math.sin(ph) * 0.24, 0.18) as V3,
        face: baseFace(opts.face ?? { eyes: "bugged", mouth: "scream", sweat: 1.0 }),
      });
      return {
        ...base,
        hips,
        footR: { p: local(hips, yaw, 0.28, -0.42, 0.92), heading: yaw + 0.3, toe: -0.4 },
        footL: { p: local(hips, yaw, -0.32, -0.68, 0.68), heading: yaw - 0.35, toe: -0.25 },
      };
    }

    case "fall_splat": {
      // TRUE horizontal collapsed/sprawled ground impact pose (matches LC8hYwUZ-kU 0:14!):
      // Hips flush near floor, limbs splayed cleanly on ground, askew hat, dirt scuff & dazed expression!
      const twitch = Math.sin(localF * 0.38 + seed) * 0.04;
      const hips: V3 = [xD, groundD + 0.36, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0.16, -1.26], // Torso sprawled flat backward onto floor!
        head: { tilt: 0.32 + twitch, hatX: 0.18, hatY: 0.06, hatRoll: 0.52, squash: [1.14, 0.86] },
        handRAt: local(hips, yaw, 0.92, -0.22 + twitch, -0.35) as V3,
        handLAt: local(hips, yaw, -0.88, -0.24 - twitch, -0.55) as V3,
        face: baseFace(opts.face ?? { eyes: "spiral", mouth: "tongue", scuff: 0.9, sweat: 0.85 }),
      });
      return {
        ...base,
        hips,
        footR: { p: local([xD, groundD + 0.06, zD], yaw, 0.38, 0, 1.05), heading: yaw + 0.65, toe: 0.45 },
        footL: { p: local([xD, groundD + 0.06, zD], yaw, -0.44, 0, 0.92), heading: yaw - 0.55, toe: 0.35 },
      };
    }

    case "crash_skid": {
      // High-velocity backward skid across floor after hard hit (matches LC8hYwUZ-kU 0:29!)
      const jitter = Math.sin(localF * 1.1 + seed) * 0.06;
      const hips: V3 = [xD, groundD + 0.44, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [jitter * 1.4, -1.12],
        head: { tilt: -0.28 + jitter, hatX: -0.22, hatY: 0.24, hatRoll: -0.55, squash: [1.18, 0.84] },
        handRAt: local(hips, yaw, 0.82, 0.22 + jitter, -0.62) as V3,
        handLAt: local(hips, yaw, -0.82, 0.14 - jitter, -0.58) as V3,
        face: baseFace(opts.face ?? { eyes: "x", mouth: "grimace", scuff: 0.85, sweat: 1.0 }),
      });
      return {
        ...base,
        hips,
        footR: { p: local([xD, groundD + 0.32, zD], yaw, 0.24, 0, 0.98), heading: yaw + 0.2, toe: -0.35 },
        footL: { p: local([xD, groundD + 0.14, zD], yaw, -0.34, 0, 1.08), heading: yaw - 0.25, toe: 0.2 },
      };
    }

    case "get_up_dazed": {
      // Groggy post-fall recovery: hands planted pushing off ground, wobbly knees, tilted askew hat!
      const wob = Math.sin(localF * 0.28 + seed) * 0.1;
      const lift = Math.min(1, (localF % 32) / 24);
      const hips: V3 = [xD, groundD + 0.56 + lift * 0.52, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [wob, 0.58 * (1 - lift * 0.65)],
        head: { tilt: -0.18 + wob * 1.4, hatX: 0.12, hatRoll: 0.34 },
        handRAt: local([xD, groundD + 0.08 + lift * 0.55, zD], yaw, 0.42, 0, 0.54) as V3,
        handLAt: local([xD, groundD + 0.08 + lift * 0.45, zD], yaw, -0.42, 0, 0.48) as V3,
        face: baseFace(opts.face ?? { eyes: "spiral", mouth: "wavy", scuff: 0.85, eyeBags: 0.65 }),
      });
      return {
        ...base,
        hips,
        footR: { p: local([xD, groundD + 0.04, zD], yaw, 0.26, 0, 0.15), heading: yaw + 0.25, toe: 0 },
        footL: { p: local([xD, groundD + 0.04, zD], yaw, -0.28, 0, -0.12), heading: yaw - 0.2, toe: 0 },
      };
    }

    // ---------- Studio v8.2: 12 Expressive @RicksClips3000 Action & Interaction Clips ----------

    case "slouch_desk": {
      // Reclined bored desk slouch with feet propped high onto desk edge (0m6G8pDtzNs 0:12 / 0:42!)
      const bob = Math.sin(localF * 0.14 + seed) * 0.03;
      const hips: V3 = [xD, groundD + 0.72, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0.05, -0.34 + bob],
        head: { tilt: -0.12 + bob, pitch: -0.15 },
        handRAt: local(hips, yaw, 0.36, 0.74 + bob, 0.42) as V3,
        handLAt: local(hips, yaw, -0.44, 0.48, 0.26) as V3,
        face: baseFace(opts.face ?? { eyes: "deadpan", lid: 0.55, mouth: "line" }),
      });
      return {
        ...base,
        hips,
        footR: { p: local(hips, yaw, 0.18, 0.36, 1.05), heading: yaw + 0.28, toe: 0.35 },
        footL: { p: local(hips, yaw, -0.14, 0.44, 1.02), heading: yaw - 0.35, toe: 0.4 },
      };
    }

    case "door_peek": {
      // Curious / suspicious leaning sideways around doorway/corner frame (0m6G8pDtzNs 0:30!)
      const sway = Math.sin(localF * 0.16 + seed) * 0.05;
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0.34 + sway, 0.12],
        head: { tilt: 0.24 + sway, turn: yaw + 0.22 },
        handR: [0.64, 0.92, 0.36],
        handL: [-0.36, 0.42, 0.18],
        face: baseFace(opts.face ?? { eyes: "side_eye", mouth: "smirk", look: [0.45, 0] }),
      });
    }

    case "push_heavy": {
      // Braced forward pushing against crate/car/door with straining shoulders & staggered planted stance!
      const strain = Math.sin(localF * 0.55 + seed) * 0.04;
      const hips: V3 = [xD, groundD + 1.12, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [strain * 0.5, 0.46 + strain],
        head: { tilt: 0.08 + strain, pitch: -0.14 },
        handRAt: local(hips, yaw, 0.36, 0.62, 0.86) as V3,
        handLAt: local(hips, yaw, -0.36, 0.62, 0.86) as V3,
        face: baseFace(opts.face ?? { eyes: "glare", mouth: "teeth", sweat: 0.75 }),
      });
      return {
        ...base,
        hips,
        footR: { p: local([xD, groundD + 0.034, zD], yaw, 0.24, 0, -0.44), heading: yaw, toe: 0.12 },
        footL: { p: local([xD, groundD + 0.034, zD], yaw, -0.24, 0, 0.32), heading: yaw, toe: 0 },
      };
    }

    case "pull_tug": {
      // Leaned sharply backward yanking rope/lever/door with braced front legs!
      const tug = Math.sin(localF * 0.48 + seed) * 0.08;
      const hips: V3 = [xD, groundD + 1.08, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, -0.38 - tug],
        head: { tilt: -0.14 - tug * 0.8, pitch: 0.12 },
        handRAt: local(hips, yaw, 0.28, 0.58, 0.72 - tug) as V3,
        handLAt: local(hips, yaw, -0.28, 0.58, 0.78 - tug) as V3,
        face: baseFace(opts.face ?? { eyes: "glare", mouth: "grimace", sweat: 0.8 }),
      });
      return {
        ...base,
        hips,
        footR: { p: local([xD, groundD + 0.034, zD], yaw, 0.24, 0, 0.46), heading: yaw, toe: -0.18 },
        footL: { p: local([xD, groundD + 0.034, zD], yaw, -0.24, 0, -0.28), heading: yaw, toe: 0 },
      };
    }

    case "pour_tilt": {
      // Two-handed container pour leaning over ship gunwale / table edge (Mz72MuPgnGY 0:00!)
      const pour = 0.5 + 0.5 * Math.sin(localF * 0.16 + seed);
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0.08, 0.28 + pour * 0.08],
        head: { tilt: 0.1, pitch: -0.24 },
        handR: [0.42, 0.78 + pour * 0.14, 0.68],
        handL: [-0.36, 0.62 - pour * 0.12, 0.72],
        face: baseFace(opts.face ?? { eyes: "O", mouth: "smirk" }),
      });
    }

    case "stir_cook": {
      // One hand steadying pot handle while right arm swirls ladle in lively circles (Mz72MuPgnGY 0:45!)
      const ph = localF * 0.36 + seed;
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [Math.cos(ph) * 0.04, 0.18],
        head: { tilt: Math.sin(ph) * 0.06, pitch: -0.2 },
        handR: [0.34 + Math.cos(ph) * 0.18, 0.76 + Math.sin(ph) * 0.05, 0.6 + Math.sin(ph) * 0.16],
        handL: [-0.46, 0.64, 0.54],
        face: baseFace(opts.face ?? { eyes: "happy_carrot", mouth: "open_smile" }),
      });
    }

    case "throw_windup": {
      // Dynamic roadside toss: wind-up back -> explosive whip release -> follow-through (aD73kaL_PtY 0:00!)
      const c = localF % 30;
      const p = c < 10 ? -c / 10 : c < 14 ? -1 + ((c - 10) / 4) * 2.1 : 1.1;
      const hips: V3 = [xD, groundD + 1.18, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw - p * 0.28,
        ground: groundD,
        lean: [p * 0.1, p * 0.26],
        head: { tilt: p * 0.08 },
        handRAt: local(hips, yaw, 0.62 - p * 0.15, 0.92 + Math.abs(p) * 0.22, p * 0.75) as V3,
        handLAt: local(hips, yaw, -0.58, 0.68, 0.35 - p * 0.28) as V3,
        face: baseFace(opts.face ?? { eyes: "O", mouth: p > 0.3 ? "o" : "smirk" }),
      });
      return {
        ...base,
        hips,
        footR: { p: local([xD, groundD + 0.034, zD], yaw, 0.28, 0, -0.34), heading: yaw + 0.2, toe: 0 },
        footL: { p: local([xD, groundD + 0.034, zD], yaw, -0.26, 0, 0.36), heading: yaw - 0.15, toe: 0 },
      };
    }

    case "hand_on_hips": {
      // Confident / skeptical inspector stance with hand(s) planted on hips & subtle weight shift (aD73kaL_PtY 0:35!)
      const sway = Math.sin(localF * 0.14 + seed) * 0.05;
      return makeStance({
        at: [xD + sway * 0.5, zD],
        turn: yaw,
        ground: groundD,
        lean: [sway, -0.04],
        head: { tilt: -0.09 + sway, turn: yaw + Math.sin(localF * 0.09 + seed) * 0.14 },
        handR: [0.42, 0.36, 0.08],
        handL: [-0.42, 0.36, 0.08],
        face: baseFace(opts.face ?? { eyes: "moon", lid: 0.44, mouth: "smirk" }),
      });
    }

    case "shove_bump": {
      // Quick character-to-character shoulder/chest shove burst!
      const c = localF % 24;
      const ext = c < 4 ? -0.25 : c < 8 ? (c - 4) / 4 : Math.max(0, 1 - (c - 8) / 10);
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, 0.34 * ext],
        head: { tilt: 0.1 * ext },
        handR: [0.36, 0.76, 0.28 + ext * 0.58],
        handL: [-0.36, 0.76, 0.28 + ext * 0.58],
        face: baseFace(opts.face ?? { eyes: "glare", mouth: "grimace" }),
      });
    }

    case "high_five": {
      // Energetic celebratory clap / high-five jump!
      const hop = cartoonHop(localF % 24, [4], 0.18, 12);
      const slap = localF % 24 >= 4 && localF % 24 < 12 ? 1 : 0.45;
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD + hop.jumpY,
        lean: [0.08, 0.14 * slap],
        head: { tilt: -0.08, squash: hop.squash },
        handR: [0.46, 1.38 * slap + 0.72 * (1 - slap), 0.52 * slap + 0.2 * (1 - slap)],
        handL: [-0.52, 0.44, 0.18],
        face: baseFace(opts.face ?? { eyes: "happy_carrot", mouth: "open_smile" }),
      });
    }

    case "crouch_inspect": {
      // Low squat close to ground inspecting tire, mechanism, tracks, or debris!
      const bob = Math.sin(localF * 0.18 + seed) * 0.03;
      const hips: V3 = [xD, groundD + 0.64 + bob, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, 0.34],
        head: { pitch: -0.28, tilt: 0.1 + bob },
        handRAt: local(hips, yaw, 0.38, 0.24, 0.64) as V3,
        handLAt: local(hips, yaw, -0.34, 0.05, 0.38) as V3,
        face: baseFace(opts.face ?? { eyes: "O", mouth: "o", look: [0, 0.3] }),
      });
      return {
        ...base,
        hips,
        footR: { p: local([xD, groundD + 0.034, zD], yaw, 0.26, 0, 0.24), heading: yaw - 0.2, toe: 0.1 },
        footL: { p: local([xD, groundD + 0.034, zD], yaw, -0.26, 0, -0.18), heading: yaw + 0.2, toe: 0.25 },
      };
    }

    case "brace_impact": {
      // Storm deck / braking bus bracing pose: wide feet countering horizontal sway!
      const sw = Math.sin(localF * 0.24 + seed) * 0.14;
      const hips: V3 = [xD, groundD + 1.1, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [-sw, 0.24],
        head: { tilt: sw * 0.8 },
        handRAt: local(hips, yaw, 0.68, 0.72 + sw, 0.36) as V3,
        handLAt: local(hips, yaw, -0.68, 0.72 - sw, 0.36) as V3,
        face: baseFace(opts.face ?? { eyes: "panic", mouth: "grimace", sweat: 0.7 }),
      });
      return {
        ...base,
        hips,
        footR: { p: local([xD, groundD + 0.034, zD], yaw, 0.38, 0, 0.18), heading: yaw - 0.25, toe: 0 },
        footL: { p: local([xD, groundD + 0.034, zD], yaw, -0.38, 0, -0.18), heading: yaw + 0.25, toe: 0 },
      };
    }

    case "sit_bent_knees": {
      // Studio v9.0 True Seated 3D Pose (bent knees forward over chair/bench/cab seat + lively conversational arms!)
      const bob = Math.sin(localF * 0.2 + seed) * 0.03;
      const hips: V3 = [xD, groundD + 0.72 + bob, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [Math.sin(localF * 0.14 + seed) * 0.05, 0.08],
        head: { tilt: Math.sin(localF * 0.16 + seed) * 0.08 },
        handRAt: local(hips, yaw, 0.42, 0.42 + Math.sin(localF * 0.28 + seed) * 0.12, 0.56) as V3,
        handLAt: local(hips, yaw, -0.42, 0.36 + Math.cos(localF * 0.24 + seed) * 0.08, 0.48) as V3,
        face: baseFace(opts.face ?? { eyes: "O", mouth: "smile", blush: 0.25 }),
      });
      return {
        ...base,
        hips,
        footR: { p: local([xD, groundD + 0.04, zD], yaw, 0.22, 0, 0.72), heading: yaw - 0.12, toe: 0.06 },
        footL: { p: local([xD, groundD + 0.04, zD], yaw, -0.22, 0, 0.68), heading: yaw + 0.12, toe: 0.06 },
        kneePoleR: local(hips, yaw, 0.26, 0.12, 1.45),
        kneePoleL: local(hips, yaw, -0.26, 0.12, 1.45),
      };
    }

    case "sprawl_peek_down": {
      // Studio v9.0 @RicksClips3000 Foreshortened Horizontal Sprawl (peering down into hatch/rail with kicked-up heels!)
      const kick = Math.sin(localF * 0.34 + seed) * 0.18;
      const hips: V3 = [xD, groundD + 0.46, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [0, 1.08],
        head: { pitch: -0.48, tilt: Math.sin(localF * 0.22 + seed) * 0.09 },
        handRAt: local(hips, yaw, 0.44, -0.18, 1.18) as V3,
        handLAt: local(hips, yaw, -0.44, -0.18, 1.18) as V3,
        face: baseFace(opts.face ?? { eyes: "bugged", mouth: "o", sweat: 0.75 }),
      });
      return {
        ...base,
        hips,
        footR: { p: local([xD, groundD + 0.48 + kick, zD], yaw, 0.26, 0, -0.96), heading: yaw, toe: 0.45 },
        footL: { p: local([xD, groundD + 0.48 - kick, zD], yaw, -0.26, 0, -0.96), heading: yaw, toe: 0.45 },
      };
    }

    case "two_hand_wheel_turn": {
      // Studio v9.0 Symmetric Two-Hand Valve / Steering Wheel Spin (@RicksClips3000 red valve hatch & driving!)
      const a = Math.sin(localF * 0.32 + seed) * 0.68;
      const rW = 0.34;
      const hips: V3 = [xD, groundD + 1.16, zD];
      return makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD,
        lean: [Math.sin(a) * 0.12, 0.14],
        head: { tilt: Math.sin(a) * 0.14 },
        handRAt: local(hips, yaw, Math.cos(a) * rW, 0.66 + Math.sin(a) * rW, 0.62) as V3,
        handLAt: local(hips, yaw, -Math.cos(a) * rW, 0.66 - Math.sin(a) * rW, 0.62) as V3,
        face: baseFace(opts.face ?? { eyes: "moon", lid: 0.4, mouth: "grimace" }),
      });
    }

    case "slip_flail_arc": {
      // Studio v9.0 Cartoon Slip-and-Flail Arc with Smear Arms & Kicked Legs (@BackwardsBrillianceTV / @SegmentZero socks!)
      const cyc = Math.sin(localF * 0.62 + seed);
      const lift = 0.22 + Math.abs(cyc) * 0.16;
      const hips: V3 = [xD, groundD + 1.05 + lift, zD];
      const base = makeStance({
        at: [xD, zD],
        turn: yaw,
        ground: groundD + lift,
        lean: [cyc * 0.22, -0.44],
        head: { tilt: -cyc * 0.26, hatY: 0.18 + Math.abs(cyc) * 0.14 },
        handRAt: local(hips, yaw, 0.72, 1.05 + cyc * 0.34, 0.24) as V3,
        handLAt: local(hips, yaw, -0.72, 1.05 - cyc * 0.34, 0.24) as V3,
        face: baseFace(opts.face ?? { eyes: "panic", mouth: "scream", sweat: 1.0 }),
      });
      return {
        ...base,
        hips,
        footR: { p: local([xD, groundD + 0.42 + Math.max(0, cyc) * 0.3, zD], yaw, 0.3, 0, 0.78), heading: yaw, toe: -0.35 },
        footL: { p: local([xD, groundD + 0.25 + Math.max(0, -cyc) * 0.25, zD], yaw, -0.28, 0, 0.54), heading: yaw, toe: -0.25 },
        motionSmear: { side: "both", strength: 0.85, sweepDir: [0, -0.28 * Math.sign(cyc || 1), -0.14] },
      };
    }
  }
}
