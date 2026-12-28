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
  snapMix,
  snapMix3,
  socialChat,
  talk,
  type Word,
} from "../../kit/character/motion";
import { ANIM_CLIPS } from "../../kit/assets";
import { makeStance } from "../../kit/character/presets";
import type { Face, HeldProp, Pose3 } from "../../kit/character/skeleton";
import {
  D_SCALE,
  F_BESOK,
  F_DISERANG,
  F_GELAS,
  F_HASILNYA,
  F_HOEEEK,
  F_JAMUR,
  F_KIPASNYA,
  F_KOLONG,
  F_MASALAHNYA,
  F_MATIIN,
  F_PADAHAL,
  F_PANIK,
  F_SOLUSINYA,
  F_TAPI,
  F_WAKTU,
  FRAMES,
  HERO_CAR_POS,
  WORDS,
  m2D,
} from "./layout";

export type CastKey = "driver" | "mechanic" | "scientist" | "friend" | "bystander" | "barista";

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

const DRIVER_GAG_SPEECH = makeSpeechSlice(F_HOEEEK + 2, F_PANIK - 2);

/** Seat character cleanly in hollow left or right bucket seat of buildStylizedCar. */
export function makeSeatedCarPose(opts: {
  carWorld: [number, number, number];
  seat?: "driver" | "passenger";
  face: Face;
  leanForward?: number;
  headTurn?: number;
  headTilt?: number;
  hatY?: number;
  squash?: [number, number];
  handRW?: [number, number, number];
  handLW?: [number, number, number];
  propR?: HeldProp | null;
  propL?: HeldProp | null;
}): Pose3 {
  const cx = opts.carWorld[0];
  const cz = opts.carWorld[2];
  const sx = opts.seat === "passenger" ? 0.36 : -0.36;
  const hx = m2D(cx + sx);
  const hz = m2D(cz - 0.1);
  const hy = m2D(0.45);

  const rimRW: [number, number, number] = opts.handRW ?? [cx + sx - 0.14, 1.075, cz + 0.39];
  const rimLW: [number, number, number] = opts.handLW ?? [cx + sx + 0.14, 1.075, cz + 0.39];

  return {
    hips: [hx, hy, hz],
    turn: 0,
    lean: [0, opts.leanForward ?? 0.06],
    head: { turn: opts.headTurn ?? 0, tilt: opts.headTilt ?? 0, hatY: opts.hatY, squash: opts.squash },
    footR: { p: [hx - 0.2, m2D(0.28), hz + m2D(0.36)], heading: 0, toe: -0.3 },
    footL: { p: [hx + 0.2, m2D(0.28), hz + m2D(0.36)], heading: 0, toe: -0.3 },
    kneePoleR: [-0.22, 0.72, 1.0],
    kneePoleL: [0.22, 0.72, 1.0],
    elbowPoleR: [-0.85, -0.35, -0.35],
    elbowPoleL: [0.85, -0.35, -0.35],
    handR: [m2D(rimRW[0]), m2D(rimRW[1]), m2D(rimRW[2])],
    handL: [m2D(rimLW[0]), m2D(rimLW[1]), m2D(rimLW[2])],
    propR: opts.propR,
    propL: opts.propL,
    face: opts.face,
  };
}

export function actorsForShot(shotId: string, F: number): ActorInstance[] {
  const b1 = blinkAt(F, [18, 92, 175, 255, 345, 430, 520, 610, 700, 815, 920, 1020, 1130, 1245]);
  const b2 = blinkAt(F, [44, 150, 290, 395, 480, 575, 680, 770, 880, 990, 1090, 1210]);
  const [carX, , carZ] = HERO_CAR_POS;

  if (shotId === "s01_hook_blast") {
    const dt = doubleTake(F, F_DISERANG - 4);
    const rx = relaxedPose(F, 1, dt.startled ? 1.35 : 1.0);
    const stinkHit = F >= F_DISERANG;
    const hWave = stinkHit ? Math.sin(F * 0.7) * 0.14 : rx.armR[1] * 0.3;

    const pedPose = ANIM_CLIPS("stroll", m2D(7.6), m2D(-32.2), 0.15, F, {
      seed: 4,
      groundD: m2D(0.12),
      face: { eyes: stinkHit ? "O" : "chill", blink: b2, mouth: stinkHit ? "o" : "smile", eyesY: 0.02, featureScale: 1.2 },
    });
    pedPose.propR = "phone";

    return [
      {
        key: "driver",
        pose: makeSeatedCarPose({
          carWorld: HERO_CAR_POS,
          leanForward: snapMix(-0.03, -0.24, F, F_DISERANG - 4, 5, 0.24) + rx.leanZ * 0.6,
          headTurn: -0.22 + rx.headTurn * 0.6,
          headTilt: dt.headTilt + rx.headTilt * 0.6,
          squash: [dt.squash[0] * rx.squash[0], dt.squash[1] * rx.squash[1]],
          handRW: [carX - 0.56, 1.06 + (stinkHit ? 0.24 : 0) + hWave, carZ + 0.34],
          handLW: [carX - 0.16, 1.06 + (stinkHit ? 0.22 : 0) - hWave, carZ + 0.34],
          face: {
            eyes: stinkHit ? "bugged" : "chill",
            blink: stinkHit ? 0 : b1,
            look: stinkHit ? [0.1, -0.2] : [0.2, 0.05],
            mouth: stinkHit ? "jaw_drop" : "whistle",
            mouthOpen: 0.85,
            brows: stinkHit ? { ang: -0.32, height: 0.06 } : { ang: 0.04, height: 0.02 },
            faceTint: stinkHit ? "#ECFCCB" : undefined,
            sweat: stinkHit ? 0.2 + 0.7 * smooth(ramp(F, F_DISERANG, F_HOEEEK)) : 0,
            eyesY: 0.02,
            featureScale: 1.24,
          },
        }),
      },
      {
        key: "bystander",
        pose: pedPose,
      },
    ];
  }

  if (shotId === "s02_driver_gag") {
    const tk = talk(F, DRIVER_GAG_SPEECH);
    const gt = gestureTalk(F, tk.talking, 4, 0.24);
    const rxB = relaxedPose(F, 2, 1.3);
    const hop = cartoonHop(F, [F_HOEEEK + 6], 0.16, 10);

    return [
      {
        key: "driver",
        pose: makeSeatedCarPose({
          carWorld: HERO_CAR_POS,
          leanForward: -0.18 + gt.leanDelta,
          headTurn: 0.28 + gt.headTilt * 0.4,
          headTilt: organicNoise(F, 6) * 0.1 + gt.headTilt,
          squash: hop.squash,
          handRW: [carX - 0.56 + gt.armR[0] * 0.22, 1.18 + gt.armR[1] * 0.22, carZ + 0.36],
          handLW: [carX - 0.2, 1.22, carZ + 0.22],
          face: {
            eyes: "x",
            mouth: tk.talking ? "talk" : "tongue",
            talk: tk.mouth,
            mouthOpen: 0.9,
            brows: { ang: 0.34, height: -0.02 },
            faceTint: "#D9F99D",
            sweat: 0.8,
            eyesY: 0.02,
            featureScale: 1.25,
          },
        }),
      },
      {
        key: "bystander",
        pose: makeStance({
          at: [m2D(7.3), m2D(-31.5)],
          turn: -0.8,
          ground: m2D(0.12),
          lean: [rxB.swayX * 0.4, -0.14],
          head: { turn: -0.2, tilt: rxB.headTilt },
          handR: [0.22, 1.18, 0.44],
          handL: [-0.52 + rxB.armL[0], 0.95 + Math.sin(F * 0.65) * 0.18, 0.32],
          face: { eyes: "panic", mouth: "grimace", brows: { ang: -0.25, height: 0.05 }, eyesY: 0.02, featureScale: 1.22 },
        }),
      },
    ];
  }

  if (shotId === "s03_parfum_overkill") {
    const rxD = relaxedPose(F, 3, 1.35);
    const rxF = relaxedPose(F, 4, 1.25);
    const hopD = cartoonHop(F, [F_PANIK + 14, F_PANIK + 54, F_HASILNYA + 4], 0.22, 12);
    const isResult = F >= F_HASILNYA;
    const wave = Math.sin(F * 0.6) * 0.18;

    return [
      {
        key: "driver",
        pose: makeStance({
          at: [m2D(7.35), m2D(-29.8)],
          turn: -0.55,
          weight: 1,
          ground: m2D(0.12 + hopD.jumpY * D_SCALE),
          lean: [rxD.swayX * 0.4, isResult ? -0.14 : 0.12],
          head: { turn: isResult ? 0.15 : -0.3, tilt: rxD.headTilt, squash: hopD.squash },
          handR: isResult ? [0.46, 1.32, 0.22] : [0.58, 1.12 + wave, 0.36],
          handL: isResult ? [-0.46, 1.32, 0.22] : [-0.48, 0.88 - wave, 0.34],
          face: {
            eyes: isResult ? "deadpan" : "panic",
            blink: b1,
            mouth: isResult ? "frown" : "grimace",
            brows: isResult ? { ang: 0.18, height: -0.02 } : { ang: -0.28, height: 0.05 },
            sweat: 0.75,
            eyesY: 0.02,
            featureScale: 1.24,
          },
        }),
      },
      {
        key: "friend",
        pose: makeStance({
          at: [m2D(9.05), m2D(-28.7)],
          turn: -0.45,
          weight: -1,
          ground: m2D(0.12),
          lean: [rxF.swayX * 0.4, -0.18],
          head: { turn: -0.2 + rxF.headTurn * 0.5, tilt: -0.12 },
          handR: [0.18, 1.24, 0.42],
          handL: [-0.58 + rxF.armL[0], 0.76 + Math.sin(F * 0.5) * 0.14, 0.26],
          propL: "briefcase",
          face: { eyes: "x", mouth: "tongue", faceTint: "#ECFCCB", eyesY: 0.02, featureScale: 1.22 },
        }),
      },
    ];
  }

  if (shotId === "s04_dash_lab_reveal") {
    const sc = socialChat(F, 5, true);
    const mc = socialChat(F, 6, false);
    const rxS = relaxedPose(F, 5, 1.1);
    const rxM = relaxedPose(F, 6, 1.0);
    const pointAt = snapMix3([0.52, 0.85, 0.32], [0.68, 1.12, 0.48], F, F_PADAHAL + 18, 6, 0.28);

    return [
      {
        key: "scientist",
        pose: makeStance({
          at: [m2D(-1.12), m2D(0.65)],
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
        key: "mechanic",
        pose: makeStance({
          at: [m2D(1.12), m2D(0.65)],
          turn: -0.42,
          weight: -1,
          lean: [rxM.swayX * 0.3, mc.leanZ],
          head: { turn: mc.headTurn - 0.15, tilt: mc.headTilt, squash: rxM.squash },
          handR: [0.48 + rxM.armR[0], 0.84 + rxM.armR[1], 0.28],
          handL: [-0.52 + rxM.armL[0], 0.72 + rxM.armL[1], 0.32],
          propR: "wrench",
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

  if (shotId === "s05_evaporator_condense") {
    const rx = relaxedPose(F, 7, 1.15);
    const isTea = F >= F_GELAS - 4;
    const look = eyeDart(F, [
      { f: F_WAKTU, look: [0.55, 0.0] },
      { f: F_GELAS - 4, look: [0.75, -0.1] },
    ]);
    return [
      {
        key: "scientist",
        pose: makeStance({
          at: [m2D(-1.55), m2D(0.55)],
          turn: 0.55,
          weight: 1,
          lean: [rx.swayX * 0.35, rx.leanZ],
          head: { turn: rx.headTurn + (isTea ? 0.12 : 0), tilt: rx.headTilt, squash: rx.squash },
          handR: [0.62 + rx.armR[0], 1.08 + rx.armR[1], 0.42],
          handL: [-0.48 + rx.armL[0], 0.74 + rx.armL[1], 0.32],
          propL: "tablet",
          face: {
            eyes: "big",
            blink: b1,
            look,
            mouth: "open_smile",
            glasses: "round",
            eyesY: 0.02,
            featureScale: 1.2,
          },
        }),
      },
    ];
  }

  if (shotId === "s06_dark_trap") {
    const rx = relaxedPose(F, 8, 1.1);
    return [
      {
        key: "driver",
        pose: makeStance({
          at: [m2D(-1.55), m2D(0.55)],
          turn: 0.65,
          weight: 1,
          lean: [rx.swayX * 0.3, 0.14],
          head: { turn: 0.2 + rx.headTurn, tilt: -0.08 + rx.headTilt, squash: rx.squash },
          handR: [0.44 + rx.armR[0], 0.92 + rx.armR[1], 0.48],
          handL: [-0.48 + rx.armL[0], 0.65 + rx.armL[1], 0.25],
          propR: "scanner",
          face: {
            eyes: "side_eye",
            blink: b1,
            look: [0.65, -0.15],
            mouth: "wavy",
            sweat: 0.55,
            eyesY: 0.02,
            featureScale: 1.22,
          },
        }),
      },
    ];
  }

  if (shotId === "s07_bacteria_hotel") {
    const dt = doubleTake(F, F_JAMUR + 8);
    const hop = cartoonHop(F, [F_JAMUR + 10, F_JAMUR + 48], 0.25, 12);
    const rx = relaxedPose(F, 9, 1.25);

    return [
      {
        key: "scientist",
        pose: makeStance({
          at: [m2D(-1.55), m2D(0.55)],
          turn: 0.65,
          weight: -1,
          ground: hop.jumpY * D_SCALE,
          lean: [rx.swayX * 0.4, -0.16],
          head: { turn: 0.15 + rx.headTurn, tilt: dt.headTilt, squash: hop.squash },
          handR: [0.58, 1.28, 0.36],
          handL: [-0.52, 0.98, 0.38],
          propR: "scanner",
          face: {
            eyes: "bugged",
            look: [0.6, 0.05],
            mouth: "jaw_drop",
            mouthOpen: 0.85,
            glasses: "round",
            brows: { ang: -0.3, height: 0.06 },
            sweat: 0.75,
            eyesY: 0.02,
            featureScale: 1.24,
          },
        }),
      },
    ];
  }

  if (shotId === "s08_morning_stink") {
    const dtD = doubleTake(F, F_BESOK + 14);
    const dtF = doubleTake(F, F_BESOK + 18);
    const rxD = relaxedPose(F, 10, 1.3);
    const rxF = relaxedPose(F, 11, 1.3);
    const blast = F >= F_BESOK + 14;
    const wave = blast ? Math.sin(F * 0.75) * 0.16 : 0;

    return [
      {
        key: "driver",
        pose: makeSeatedCarPose({
          carWorld: HERO_CAR_POS,
          seat: "driver",
          leanForward: blast ? -0.22 : 0.05,
          headTurn: 0.12 + rxD.headTurn * 0.5,
          headTilt: dtD.headTilt,
          squash: dtD.squash,
          handRW: [carX - 0.54, 1.15 + (blast ? 0.25 : 0) + wave, carZ + 0.3],
          handLW: [carX - 0.18, 1.15 + (blast ? 0.25 : 0) - wave, carZ + 0.3],
          face: {
            eyes: blast ? "bugged" : "O",
            blink: blast ? 0 : b1,
            mouth: blast ? "scream" : "smile",
            mouthOpen: 0.9,
            brows: { ang: -0.3, height: 0.06 },
            faceTint: blast ? "#D9F99D" : undefined,
            sweat: blast ? 0.85 : 0,
            eyesY: 0.02,
            featureScale: 1.24,
          },
        }),
      },
      {
        key: "friend",
        pose: makeSeatedCarPose({
          carWorld: HERO_CAR_POS,
          seat: "passenger",
          leanForward: blast ? -0.26 : 0.02,
          headTurn: 0.18 + rxF.headTurn * 0.5,
          headTilt: -dtF.headTilt,
          squash: dtF.squash,
          handRW: [carX + 0.22, 1.16 + (blast ? 0.24 : 0) - wave, carZ + 0.28],
          handLW: [carX + 0.54, 1.16 + (blast ? 0.24 : 0) + wave, carZ + 0.28],
          face: {
            eyes: blast ? "panic" : "chill",
            glasses: "round",
            blink: blast ? 0 : b2,
            mouth: blast ? "jaw_drop" : "open_smile",
            mouthOpen: 0.85,
            faceTint: blast ? "#ECFCCB" : undefined,
            sweat: blast ? 0.9 : 0,
            eyesY: 0.02,
            featureScale: 1.22,
          },
        }),
      },
    ];
  }

  if (shotId === "s09_mechanic_trick") {
    const rxM = relaxedPose(F, 12, 1.15);
    const rxD = relaxedPose(F, 13, 1.0);
    const hopM = cartoonHop(F, [F_MATIIN, F_KIPASNYA], 0.2, 12);
    const fresh = F >= F_KIPASNYA - 4;

    return [
      {
        key: "mechanic",
        pose: makeStance({
          at: [m2D(7.15), m2D(-29.6)],
          turn: -0.45,
          weight: 1,
          ground: m2D(0.12 + hopM.jumpY * D_SCALE),
          lean: [rxM.swayX * 0.35, 0.06],
          head: { turn: -0.15 + rxM.headTurn * 0.6, tilt: rxM.headTilt, squash: hopM.squash },
          handR: [0.64 + rxM.armR[0], 1.24 + rxM.armR[1], 0.32],
          handL: [-0.52 + rxM.armL[0], 0.82 + rxM.armL[1], 0.34],
          propR: "wrench",
          face: {
            eyes: "laugh_squint",
            blink: b1,
            mouth: "open_smile",
            mouthOpen: 0.8,
            eyesY: 0.02,
            featureScale: 1.22,
          },
        }),
      },
      {
        key: "driver",
        pose: makeSeatedCarPose({
          carWorld: HERO_CAR_POS,
          leanForward: 0.04 + rxD.leanZ * 0.4,
          headTurn: 0.25 + rxD.headTurn * 0.5,
          headTilt: rxD.headTilt * 0.5,
          squash: rxD.squash,
          face: {
            eyes: fresh ? "chill" : "O",
            blink: b2,
            mouth: fresh ? "smug_grin" : "open_smile",
            eyesY: 0.02,
            featureScale: 1.22,
          },
        }),
      },
    ];
  }

  // s10_sock_twist: Driver freezes seeing the lost sock right beside passenger door while Mechanic chuckles!
  const isSock = F >= F_KOLONG - 4;
  const dtS = doubleTake(F, F_KOLONG - 2);
  const rxD = relaxedPose(F, 14, isSock ? 1.2 : 0.9);
  const rxM = relaxedPose(F, 15, 1.2);
  const hopM = cartoonHop(F, [F_KOLONG + 8, FRAMES - 28], 0.18, 12);

  return [
    {
      key: "driver",
      pose: makeSeatedCarPose({
        carWorld: HERO_CAR_POS,
        leanForward: isSock ? -0.14 : 0.04,
        headTurn: isSock ? 0.35 : 0.12,
        headTilt: dtS.headTilt + rxD.headTilt * 0.4,
        squash: dtS.squash,
        handRW: isSock ? [carX - 0.56, 1.24, carZ + 0.24] : undefined,
        handLW: isSock ? [carX - 0.18, 1.12, carZ + 0.36] : undefined,
        face: {
          eyes: isSock ? "deadpan" : "chill",
          blink: blinkAt(F, [F_TAPI + 25, F_KOLONG + 32]),
          look: isSock ? [0.65, 0.55] : [0, 0],
          mouth: isSock ? "wavy" : "smile",
          brows: isSock ? { ang: 0.18, height: -0.02 } : { ang: 0.02, height: 0.02 },
          sweat: isSock ? 0.15 + 0.78 * smooth(ramp(F, F_KOLONG, FRAMES)) : 0,
          eyesY: 0.02,
          featureScale: 1.24,
        },
      }),
    },
    {
      key: "mechanic",
      pose: makeStance({
        at: [m2D(6.95), m2D(-29.5)],
        turn: -0.85,
        weight: -1,
        ground: m2D(0.12 + hopM.jumpY * D_SCALE),
        lean: [rxM.swayX * 0.4, -0.08],
        head: { turn: -0.2 + rxM.headTurn * 0.5, tilt: -0.1 + rxM.headTilt, squash: hopM.squash },
        handR: isSock ? [0.58, 0.88, 0.55] : [0.52 + rxM.armR[0], 0.8 + rxM.armR[1], 0.28],
        handL: [-0.46, 0.72 + Math.sin(F * 0.4) * 0.08, 0.24],
        propL: "wrench",
        face: {
          eyes: isSock ? "laugh_squint" : "chill",
          blink: b1,
          mouth: isSock ? "laugh" : "chuckle",
          eyesY: 0.02,
          featureScale: 1.22,
        },
      }),
    },
  ];
}
