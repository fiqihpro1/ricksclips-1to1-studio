import {
  blinkAt,
  cartoonHop,
  doubleTake,
  eyeDart,
  gestureTalk,
  organicNoise,
  ramp,
  relaxedPose,
  smooth,
  snapMix3,
  socialChat,
  talk,
  type Word,
} from "../../kit/character/motion";
import { makeStance } from "../../kit/character/presets";
import type { Pose3 } from "../../kit/character/skeleton";
import {
  D_SCALE,
  F_BIANG,
  F_GLUK,
  F_HADEEH,
  F_KARENA,
  F_LORONG,
  F_MAKIN,
  F_NGEPEL,
  F_NYEMBUR,
  F_PUSARAN2,
  F_TRIKNYA,
  F_WAKTU,
  F_WIH,
  WORDS,
  m2D,
} from "./layout";

export type CastKey = "warga" | "emak" | "scientist" | "barista";

export interface ActorInstance {
  key: CastKey;
  pose: Pose3;
}

function makeSpeechSlice(fStart: number, fEnd: number): Word[] {
  const out: Word[] = [];
  for (const w of WORDS) {
    const f0 = Math.round(w.a * 30);
    const f1 = Math.max(f0 + 2, Math.round(w.b * 30));
    if (f1 >= fStart && f0 <= fEnd) {
      out.push({ t: w.w.replace(/[^a-zA-Z]/g, "") || "a", f0, f1 });
    }
  }
  return out;
}

const WARGA_FLOOD_SPEECH = makeSpeechSlice(F_HADEEH, F_MAKIN - 2);
const WARGA_END_SPEECH = makeSpeechSlice(F_WIH, F_NGEPEL + 10);

export function actorsForShot(shotId: string, F: number): ActorInstance[] {
  const b1 = blinkAt(F, [22, 95, 178, 260, 350, 440, 530, 620, 710, 810, 910, 1015]);
  const b2 = blinkAt(F, [45, 145, 295, 390, 485, 580, 675, 765, 865, 965, 1075]);

  if (shotId === "s01_hook_glug") {
    const dt = doubleTake(F, F_GLUK - 6);
    const rx = relaxedPose(F, 1, dt.startled ? 1.35 : 1.0);
    const glugHit = F >= F_GLUK;
    const jolt = glugHit ? Math.sin(F * 0.85) * 0.14 : 0;

    return [
      {
        key: "warga",
        pose: makeStance({
          at: [m2D(-0.9), m2D(0.45)],
          turn: 0.62,
          lean: [rx.swayX * 0.35, glugHit ? -0.14 : 0.08],
          head: { turn: 0.18, tilt: dt.headTilt, squash: dt.squash },
          handR: [0.42, 1.08 + jolt, 0.38],
          handL: [-0.38, 1.15 - jolt, 0.36],
          face: {
            eyes: glugHit ? "bugged" : "big",
            blink: glugHit ? 0 : b1,
            look: [0.45, -0.05],
            mouth: glugHit ? "jaw_drop" : "o",
            mouthOpen: 0.85,
            brows: glugHit ? { ang: -0.3, height: 0.06 } : { ang: 0.05, height: 0.02 },
            sweat: glugHit ? 0.3 + 0.6 * smooth(ramp(F, F_GLUK, F_HADEEH)) : 0,
            eyesY: 0.02,
            featureScale: 1.24,
          },
        }),
      },
      {
        key: "emak",
        pose: makeStance({
          at: [m2D(0.96), m2D(0.15)],
          turn: -0.52,
          lean: [0, glugHit ? -0.18 : 0.04],
          head: { turn: -0.25, tilt: glugHit ? -0.12 : 0.04 },
          handR: [0.22, glugHit ? 1.26 : 0.88, 0.42],
          handL: [-0.42, 0.92, 0.32],
          face: {
            eyes: glugHit ? "panic" : "O",
            blink: b2,
            look: [-0.45, -0.08],
            mouth: glugHit ? "grimace" : "line",
            brows: { ang: -0.24, height: 0.05 },
            eyesY: 0.02,
            featureScale: 1.2,
          },
        }),
      },
    ];
  }

  if (shotId === "s02_flood_gag") {
    const tk = talk(F, WARGA_FLOOD_SPEECH);
    const gt = gestureTalk(F, tk.talking, 4, 0.24);
    const hop = cartoonHop(F, [F_HADEEH + 6], 0.16, 10);

    return [
      {
        key: "warga",
        pose: makeStance({
          at: [m2D(-0.9), m2D(0.45)],
          turn: 0.48,
          ground: hop.jumpY,
          lean: [gt.leanDelta, -0.12],
          head: { turn: 0.12, tilt: organicNoise(F, 5) * 0.08 + gt.headTilt, squash: hop.squash },
          handR: [0.36 + gt.armR[0] * 0.3, 0.96 + gt.armR[1] * 0.3, 0.42],
          handL: [-0.48, 0.82, 0.34],
          face: {
            eyes: "x",
            mouth: tk.talking ? "talk" : "frown",
            talk: tk.mouth,
            mouthOpen: 0.85,
            brows: { ang: 0.28, height: -0.02 },
            sweat: 0.8,
            eyesY: 0.02,
            featureScale: 1.24,
          },
        }),
      },
      {
        key: "emak",
        pose: makeStance({
          at: [m2D(0.96), m2D(0.15)],
          turn: -0.58,
          lean: [0, -0.14],
          head: { turn: -0.18, tilt: -0.08 },
          handR: [0.32, 0.94, 0.36],
          handL: [-0.36, 0.98, 0.36],
          face: {
            eyes: "deadpan",
            blink: b2,
            look: [-0.4, -0.15],
            mouth: "frown",
            brows: { ang: 0.22, height: -0.02 },
            eyesY: 0.02,
            featureScale: 1.2,
          },
        }),
      },
    ];
  }

  if (shotId === "s03_shake_spray") {
    const rxW = relaxedPose(F, 3, 1.35);
    const hopW = cartoonHop(F, [F_MAKIN + 12, F_NYEMBUR + 4], 0.18, 12);
    const isSpray = F >= F_NYEMBUR - 4;
    const shakeWave = Math.sin(F * 0.95) * 0.22;

    return [
      {
        key: "warga",
        pose: makeStance({
          at: [m2D(-0.9), m2D(0.45)],
          turn: 0.56,
          ground: hopW.jumpY,
          lean: [rxW.swayX * 0.45, isSpray ? -0.2 : 0.14],
          head: { turn: 0.22, tilt: isSpray ? -0.18 : 0.05, squash: hopW.squash },
          handR: [0.48, 1.16 + shakeWave, 0.38],
          handL: [-0.42, 0.96 - shakeWave, 0.36],
          face: {
            eyes: isSpray ? "x" : "panic",
            blink: b1,
            mouth: isSpray ? "jaw_drop" : "grimace",
            brows: { ang: -0.28, height: 0.05 },
            sweat: 0.9,
            eyesY: 0.02,
            featureScale: 1.24,
          },
        }),
      },
      {
        key: "emak",
        pose: makeStance({
          at: [m2D(0.96), m2D(0.15)],
          turn: -0.58,
          lean: [0, -0.22],
          head: { turn: -0.22, tilt: -0.14 },
          handR: [0.24, 1.32, 0.42],
          handL: [-0.26, 1.3, 0.42],
          face: {
            eyes: "panic",
            mouth: "o",
            mouthOpen: 0.75,
            sweat: 0.65,
            eyesY: 0.02,
            featureScale: 1.2,
          },
        }),
      },
    ];
  }

  if (shotId === "s04_lab_blame") {
    const sc = socialChat(F, 5, true);
    const wc = socialChat(F, 6, false);
    const rxS = relaxedPose(F, 5, 1.1);
    const rxW = relaxedPose(F, 6, 1.0);
    const pointAt = snapMix3([0.52, 0.85, 0.32], [0.68, 1.14, 0.48], F, F_BIANG + 16, 6, 0.28);

    return [
      {
        key: "scientist",
        pose: makeStance({
          at: [m2D(-1.14), m2D(0.55)],
          turn: 0.42,
          weight: 1,
          lean: [rxS.swayX * 0.3, sc.leanZ],
          head: { turn: sc.headTurn + 0.15, tilt: sc.headTilt, squash: rxS.squash },
          handR: pointAt,
          handL: [-0.46 + rxS.armL[0], 0.78 + rxS.armL[1], 0.34],
          propL: "clipboard",
          face: {
            eyes: "big",
            blink: b1,
            look: [0.45, -0.05],
            mouth: F % 10 < 5 ? "open_smile" : "talk",
            talk: { w: 0.18, h: 0.13, teeth: 1 },
            glasses: "round",
            eyesY: 0.02,
            featureScale: 1.2,
          },
        }),
      },
      {
        key: "warga",
        pose: makeStance({
          at: [m2D(1.14), m2D(0.55)],
          turn: -0.42,
          weight: -1,
          lean: [rxW.swayX * 0.3, wc.leanZ],
          head: { turn: wc.headTurn - 0.15, tilt: wc.headTilt, squash: rxW.squash },
          handR: [0.46 + rxW.armR[0], 0.84 + rxW.armR[1], 0.28],
          handL: [-0.5 + rxW.armL[0], 0.72 + rxW.armL[1], 0.32],
          face: {
            eyes: "O",
            blink: b2,
            look: [-0.45, -0.05],
            mouth: "o",
            mouthOpen: 0.55,
            eyesY: 0.02,
            featureScale: 1.2,
          },
        }),
      },
    ];
  }

  if (shotId === "s05_pressure_void" || shotId === "s06_choked_collision") {
    const rx = relaxedPose(F, 7, 1.12);
    const look = eyeDart(F, [
      { f: F_WAKTU, look: [0.55, 0.0] },
      { f: F_KARENA, look: [0.7, -0.1] },
    ]);
    const isCollision = shotId === "s06_choked_collision";
    return [
      {
        key: "scientist",
        pose: makeStance({
          at: [m2D(-1.12), m2D(0.42)],
          turn: 0.55,
          lean: [rx.swayX * 0.3, isCollision ? -0.1 : 0.06],
          head: { turn: 0.28, tilt: rx.headTilt },
          handR: [0.56, 1.04 + Math.sin(F * 0.3) * 0.08, 0.42],
          handL: [-0.46, 0.78, 0.34],
          propL: "tablet",
          face: {
            eyes: isCollision ? "panic" : "big",
            blink: b1,
            look,
            mouth: isCollision ? "o" : "talk",
            talk: { w: 0.16, h: 0.12, teeth: 1 },
            glasses: "round",
            eyesY: 0.02,
            featureScale: 1.2,
          },
        }),
      },
    ];
  }

  if (shotId === "s07_vortex_spin" || shotId === "s08_air_tunnel") {
    const rxS = relaxedPose(F, 8, 1.15);
    const rxW = relaxedPose(F, 9, 1.15);
    const spinCycle = F * 0.35;
    const isTunnel = shotId === "s08_air_tunnel";
    const swirlHand = isTunnel ? 0.05 : 0.18;

    return [
      {
        key: "scientist",
        pose: makeStance({
          at: [m2D(-1.12), m2D(0.42)],
          turn: 0.52,
          lean: [rxS.swayX * 0.3, 0.05],
          head: { turn: 0.25, tilt: rxS.headTilt },
          handR: [
            0.52 + Math.cos(spinCycle) * swirlHand,
            1.08 + Math.sin(spinCycle) * 0.08,
            0.44 + Math.sin(spinCycle) * swirlHand,
          ],
          handL: [-0.44, 0.82, 0.34],
          propL: "clipboard",
          face: {
            eyes: "chill",
            blink: b1,
            look: [0.5, 0.0],
            mouth: F >= F_LORONG ? "open_smile" : "smile",
            glasses: "round",
            eyesY: 0.02,
            featureScale: 1.22,
          },
        }),
      },
      {
        key: "warga",
        pose: makeStance({
          at: [m2D(1.12), m2D(0.42)],
          turn: -0.52,
          lean: [rxW.swayX * 0.3, 0.06],
          head: { turn: -0.25, tilt: rxW.headTilt },
          handR: [0.44, 1.18, 0.32],
          handL: [-0.52, 1.16, 0.38],
          face: {
            eyes: "big",
            blink: b2,
            look: [-0.5, 0.0],
            mouth: "open_smile",
            eyesY: 0.02,
            featureScale: 1.22,
          },
        }),
      },
    ];
  }

  // s09_fast_pour_punchline
  const tk = talk(F, WARGA_END_SPEECH);
  const gt = gestureTalk(F, tk.talking, 7, 0.22);
  const hopEnd = cartoonHop(F, [F_NGEPEL - 6], 0.16, 12);
  const isTwist = F >= F_NGEPEL - 8;

  return [
    {
      key: "warga",
      pose: makeStance({
        at: [m2D(-0.96), m2D(0.55)],
        turn: 0.45,
        ground: hopEnd.jumpY,
        lean: [gt.leanDelta, isTwist ? 0.08 : -0.04],
        head: { turn: 0.15, tilt: gt.headTilt, squash: hopEnd.squash },
        handR: [0.44 + gt.armR[0] * 0.22, 1.16 + gt.armR[1] * 0.22, 0.38],
        handL: [-0.46, 0.94, 0.34],
        face: {
          eyes: isTwist ? "deadpan" : "big",
          blink: b1,
          mouth: tk.talking ? "talk" : "smug_grin",
          talk: tk.mouth,
          brows: isTwist ? { ang: 0.15, height: -0.01 } : { ang: 0.08, height: 0.03 },
          sweat: isTwist ? 0.45 : 0,
          eyesY: 0.02,
          featureScale: 1.24,
        },
      }),
    },
    {
      key: "emak",
      pose: makeStance({
        at: [m2D(1.16), m2D(-0.08)],
        turn: -0.52,
        lean: [0, 0.05],
        head: { turn: -0.2, tilt: 0.06 },
        handR: [0.38, 1.28, 0.32],
        handL: [-0.42, 1.26, 0.32],
        face: {
          eyes: isTwist ? "O" : "laugh_squint",
          blink: b2,
          look: [-0.45, -0.04],
          mouth: isTwist ? "smirk" : "open_smile",
          eyesY: 0.02,
          featureScale: 1.22,
        },
      }),
    },
  ];
}

export { D_SCALE };
