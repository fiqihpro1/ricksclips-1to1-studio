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
  F_AMBRUK,
  F_CELAH,
  F_INSINYUR,
  F_JOGET,
  F_KEBAL,
  F_KORUPSI,
  F_MELENGKUNG,
  F_PUTUS,
  F_RESONANSI,
  F_SALAH,
  F_TERBANG,
  F_WOI,
  PIER_Y,
  WORDS,
  m2D,
} from "./layout";

const PIER_D = m2D(PIER_Y);

export type CastKey = "warga" | "arsitek" | "insinyur" | "kontraktor";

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

const WARGA_JOGET_SPEECH = makeSpeechSlice(F_WOI, F_TERBANG + 12);

export function actorsForShot(shotId: string, F: number): ActorInstance[] {
  const b1 = blinkAt(F, [18, 88, 170, 255, 340, 425, 515, 605, 695, 785, 880, 975, 1055]);
  const b2 = blinkAt(F, [42, 130, 215, 300, 395, 480, 565, 650, 740, 835, 925, 1015]);

  if (shotId === "s01_hook_miliar") {
    const dt = doubleTake(F, F_MELENGKUNG - 4);
    const rxW = relaxedPose(F, 1, dt.startled ? 1.3 : 1.0);
    const rxA = relaxedPose(F, 2, 1.05);
    const shocked = F >= F_MELENGKUNG;

    return [
      {
        key: "warga",
        pose: makeStance({
          at: [m2D(-0.58), m2D(0.35)],
          ground: PIER_D,
          turn: 0.56,
          lean: [rxW.swayX * 0.35, shocked ? -0.14 : 0.05],
          head: { turn: 0.16, tilt: dt.headTilt, squash: dt.squash },
          handR: [0.46, shocked ? 1.24 : 0.94, 0.36],
          handL: [-0.42, 0.88, 0.32],
          propL: "coffee",
          face: {
            eyes: F >= F_AMBRUK ? "bugged" : shocked ? "panic" : "big",
            blink: shocked ? 0 : b1,
            look: [-0.35, 0.2],
            mouth: F >= F_AMBRUK ? "jaw_drop" : shocked ? "o" : "line",
            mouthOpen: 0.8,
            brows: shocked ? { ang: -0.28, height: 0.06 } : { ang: 0.05, height: 0.02 },
            sweat: shocked ? 0.35 + 0.5 * smooth(ramp(F, F_MELENGKUNG, F_WOI)) : 0,
            eyesY: 0.02,
            featureScale: 1.22,
          },
        }),
      },
      {
        key: "arsitek",
        pose: makeStance({
          at: [m2D(0.58), m2D(0.35)],
          ground: PIER_D,
          turn: -0.56,
          weight: -1,
          lean: [rxA.swayX * 0.3, shocked ? -0.1 : 0.04],
          head: { turn: -0.22, tilt: shocked ? -0.12 : 0.05 },
          handR: [0.44, 0.88, 0.34],
          handL: [-0.34, shocked ? 1.32 : 1.04, 0.38],
          propR: "clipboard",
          face: {
            eyes: shocked ? "panic" : "O",
            blink: b2,
            look: [0.45, 0.15],
            mouth: shocked ? "grimace" : "smirk",
            brows: { ang: -0.2, height: 0.04 },
            eyesY: 0.02,
            featureScale: 1.2,
          },
        }),
      },
    ];
  }

  if (shotId === "s02_joget_gag") {
    const tk = talk(F, WARGA_JOGET_SPEECH);
    const gt = gestureTalk(F, tk.talking, 3, 0.26);
    const hop = cartoonHop(F, [F_WOI + 4, F_JOGET + 6], 0.18, 11);

    return [
      {
        key: "warga",
        pose: makeStance({
          at: [m2D(-0.9), m2D(-0.38)],
          turn: 0.42,
          ground: PIER_D + hop.jumpY,
          lean: [gt.leanDelta, -0.16],
          head: { turn: 0.12, tilt: organicNoise(F, 4) * 0.09 + gt.headTilt, squash: hop.squash },
          handR: [0.42 + gt.armR[0] * 0.32, 1.18 + gt.armR[1] * 0.28, 0.42],
          handL: [-0.36, 1.26, 0.38],
          face: {
            eyes: F >= F_TERBANG ? "bugged" : "panic",
            mouth: tk.talking ? "talk" : "jaw_drop",
            talk: tk.mouth,
            mouthOpen: 0.88,
            brows: { ang: -0.32, height: 0.06 },
            sweat: 0.85,
            eyesY: 0.02,
            featureScale: 1.24,
          },
        }),
      },
    ];
  }

  if (shotId === "s03_angin_biasa") {
    const rxA = relaxedPose(F, 3, 1.08);
    const rxW = relaxedPose(F, 4, 1.04);

    return [
      {
        key: "arsitek",
        pose: makeStance({
          at: [m2D(-0.2), m2D(0.35)],
          ground: PIER_D,
          turn: 0.54,
          lean: [rxA.swayX * 0.3, 0.04],
          head: { turn: 0.2, tilt: rxA.headTilt + 0.06 },
          handR: [0.48, 1.06, 0.42],
          handL: [-0.46, 0.88, 0.32],
          propR: "scanner",
          face: {
            eyes: "side_eye",
            blink: b1,
            look: [0.35, 0.05],
            mouth: "line",
            brows: { ang: 0.18, height: 0.05 },
            eyesY: 0.02,
            featureScale: 1.22,
          },
        }),
      },
      {
        key: "warga",
        pose: makeStance({
          at: [m2D(0.9), m2D(0.35)],
          ground: PIER_D,
          turn: -0.54,
          weight: -1,
          lean: [rxW.swayX * 0.3, 0.02],
          head: { turn: -0.22, tilt: rxW.headTilt - 0.06 },
          handR: [0.44, 0.92, 0.32],
          handL: [-0.48, 1.05, 0.38],
          face: {
            eyes: "deadpan",
            blink: b2,
            look: [-0.45, 0.1],
            mouth: "frown",
            brows: { ang: 0.15, height: -0.02 },
            eyesY: 0.02,
            featureScale: 1.2,
          },
        }),
      },
    ];
  }

  if (shotId === "s04_blame_korupsi") {
    const kc = socialChat(F, 5, true);
    const ic = socialChat(F, 6, false);
    const rxK = relaxedPose(F, 5, 1.2);
    const rxI = relaxedPose(F, 6, 1.05);
    const pointAt = snapMix3([0.5, 0.84, 0.3], [0.66, 1.15, 0.48], F, F_RESONANSI - 16, 6, 0.28);
    const accused = F >= F_KORUPSI && F < F_INSINYUR;

    return [
      {
        key: "kontraktor",
        pose: makeStance({
          at: [m2D(-0.85), m2D(0.54)],
          turn: 0.48,
          lean: [rxK.swayX * 0.35, accused ? -0.16 : kc.leanZ],
          head: { turn: kc.headTurn + 0.12, tilt: accused ? -0.12 : kc.headTilt, squash: rxK.squash },
          handR: [0.42, accused ? 1.28 : 0.92, 0.36],
          handL: [-0.46, 0.78, 0.32],
          propL: "briefcase",
          face: {
            eyes: accused ? "panic" : "moon",
            blink: b1,
            look: [0.45, -0.04],
            mouth: accused ? "grimace" : "smirk",
            sweat: accused ? 0.85 : 0.25,
            eyesY: 0.02,
            featureScale: 1.2,
          },
        }),
      },
      {
        key: "insinyur",
        pose: makeStance({
          at: [m2D(0.85), m2D(0.52)],
          turn: -0.48,
          weight: -1,
          lean: [rxI.swayX * 0.3, ic.leanZ],
          head: { turn: ic.headTurn - 0.16, tilt: ic.headTilt, squash: rxI.squash },
          handR: pointAt,
          handL: [-0.44, 0.94, 0.38],
          propL: "tablet",
          face: {
            eyes: F >= F_RESONANSI ? "big" : "O",
            blink: b2,
            look: [-0.5, 0.0],
            mouth: F >= F_INSINYUR ? "talk" : "line",
            talk: { w: 0.16, h: 0.12, teeth: 1 },
            glasses: "round",
            eyesY: 0.02,
            featureScale: 1.2,
          },
        }),
      },
    ];
  }

  if (shotId === "s05_thin_deck_vortex" || shotId === "s06_flutter_lock") {
    const rx = relaxedPose(F, 7, 1.12);
    const isFlutter = shotId === "s06_flutter_lock";
    const look = eyeDart(F, [
      { f: 523, look: [0.55, 0.02] },
      { f: 651, look: [0.68, -0.08] },
    ]);
    return [
      {
        key: "insinyur",
        pose: makeStance({
          at: [m2D(-0.88), m2D(0.8)],
          turn: 0.56,
          lean: [rx.swayX * 0.3, isFlutter ? -0.1 : 0.05],
          head: { turn: 0.25, tilt: rx.headTilt },
          handR: [0.55, 1.08 + Math.sin(F * 0.32) * 0.09, 0.42],
          handL: [-0.46, 0.82, 0.34],
          propL: "tablet",
          face: {
            eyes: isFlutter ? "panic" : "big",
            blink: b1,
            look,
            mouth: isFlutter ? "o" : "talk",
            talk: { w: 0.16, h: 0.12, teeth: 1 },
            glasses: "round",
            eyesY: 0.02,
            featureScale: 1.2,
          },
        }),
      },
    ];
  }

  if (shotId === "s07_collapse_ocean") {
    const isSnap = F >= F_PUTUS;
    const recoil = isSnap ? -0.22 : -0.12;
    const hopC = cartoonHop(F, [F_PUTUS], 0.18, 12);
    return [
      {
        key: "warga",
        pose: makeStance({
          at: [m2D(-0.78), m2D(0.38)],
          turn: 0.54,
          ground: PIER_D + hopC.jumpY,
          lean: [0, recoil],
          head: { turn: 0.18, tilt: -0.16, squash: hopC.squash },
          handR: [0.34, 1.32, 0.4],
          handL: [-0.36, 1.34, 0.4],
          face: {
            eyes: "bugged",
            mouth: "jaw_drop",
            mouthOpen: 0.92,
            sweat: 0.95,
            eyesY: 0.02,
            featureScale: 1.24,
          },
        }),
      },
      {
        key: "arsitek",
        pose: makeStance({
          at: [m2D(0.28), m2D(0.35)],
          ground: PIER_D,
          turn: -0.54,
          weight: -1,
          lean: [0, recoil],
          head: { turn: -0.2, tilt: -0.14 },
          handR: [0.38, 1.28, 0.42],
          handL: [-0.42, 0.88, 0.34],
          propL: "clipboard",
          face: {
            eyes: "x",
            mouth: "grimace",
            sweat: 0.85,
            eyesY: 0.02,
            featureScale: 1.2,
          },
        }),
      },
    ];
  }

  if (shotId === "s08_celah_fix") {
    const rxI = relaxedPose(F, 8, 1.06);
    const rxA = relaxedPose(F, 9, 1.06);
    const cheers = F >= F_KEBAL;
    return [
      {
        key: "insinyur",
        pose: makeStance({
          at: [m2D(0.08), m2D(0.42)],
          ground: PIER_D,
          turn: 0.48,
          lean: [rxI.swayX * 0.25, 0.06],
          head: { turn: 0.2, tilt: rxI.headTilt },
          handR: [0.54, F >= F_CELAH ? 1.18 : 0.94, 0.44],
          handL: [-0.44, 0.84, 0.34],
          propL: "tablet",
          face: {
            eyes: "big",
            blink: b1,
            look: [0.3, 0.04],
            mouth: "open_smile",
            glasses: "round",
            eyesY: 0.02,
            featureScale: 1.22,
          },
        }),
      },
      {
        key: "arsitek",
        pose: makeStance({
          at: [m2D(1.12), m2D(0.4)],
          ground: PIER_D,
          turn: -0.48,
          weight: -1,
          lean: [rxA.swayX * 0.25, 0.06],
          head: { turn: -0.2, tilt: rxA.headTilt },
          handR: [0.42, cheers ? 1.24 : 0.92, 0.36],
          handL: [-0.46, 0.84, 0.34],
          propL: "clipboard",
          face: {
            eyes: cheers ? "laugh_squint" : "O",
            blink: b2,
            look: [-0.3, 0.04],
            mouth: "open_smile",
            eyesY: 0.02,
            featureScale: 1.2,
          },
        }),
      },
    ];
  }

  // s09_verdict_punchline: Deadpan stare into camera with "Salah arsitek atau alam?"
  const hopEnd = cartoonHop(F, [F_SALAH + 2], 0.14, 10);
  return [
    {
      key: "arsitek",
      pose: makeStance({
        at: [m2D(-0.62), m2D(0.48)],
        turn: 0.34,
        ground: PIER_D + hopEnd.jumpY,
        lean: [0, 0.04],
        head: { turn: -0.1, tilt: 0.06, squash: hopEnd.squash },
        handR: [0.48, 0.95, 0.42],
        handL: [-0.46, 0.88, 0.36],
        propL: "clipboard",
        face: {
          eyes: "side_eye",
          blink: b1,
          look: [0.55, 0.0],
          mouth: "line",
          brows: { ang: 0.22, height: 0.04 },
          sweat: 0.45,
          eyesY: 0.02,
          featureScale: 1.22,
        },
      }),
    },
    {
      key: "insinyur",
      pose: makeStance({
        at: [m2D(0.62), m2D(0.48)],
        ground: PIER_D,
        turn: -0.34,
        weight: -1,
        lean: [0, 0.04],
        head: { turn: 0.1, tilt: -0.05 },
        handR: [0.44, 0.92, 0.38],
        handL: [-0.52, 1.06, 0.42],
        propR: "tablet",
        face: {
          eyes: "deadpan",
          blink: b2,
          look: [0.0, 0.0],
          mouth: "smirk",
          glasses: "round",
          brows: { ang: -0.14, height: 0.03 },
          eyesY: 0.02,
          featureScale: 1.22,
        },
      }),
    },
    {
      key: "kontraktor",
      pose: makeStance({
        at: [m2D(0.0), m2D(-0.42)],
        ground: PIER_D,
        turn: 0.05,
        lean: [0, -0.06],
        head: { turn: 0.04, tilt: -0.06 },
        handR: [0.38, 0.82, 0.32],
        handL: [-0.38, 0.82, 0.32],
        propR: "briefcase",
        face: {
          eyes: "panic",
          mouth: "grimace",
          sweat: 0.75,
          eyesY: 0.02,
          featureScale: 1.18,
        },
      }),
    },
  ];
}

export { D_SCALE };
