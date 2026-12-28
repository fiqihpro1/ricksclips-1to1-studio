// Studio v4 Relaxed, Free-Spirited Social Cartoon Acting & Zero-Clipping Choreography (Spike Effect ID).
import {
  aliveBody,
  blinkAt,
  cartoonHop,
  doubleTake,
  eyeDart,
  gestureTalk,
  organicNoise,
  ramp,
  relaxedPose,
  rubberArc,
  smooth,
  snapMix,
  snapMix3,
  socialChat,
  strollWalk,
  talk,
  tiptoeWalk,
  type Word,
} from "../../kit/character/motion";
import { makeStance } from "../../kit/character/presets";
import type { Face, HeldProp, Pose3, V3 } from "../../kit/character/skeleton";
import {
  D_SCALE,
  F_BANTENG,
  F_BESOK,
  F_BUKANNYA,
  F_DISALIP,
  F_DUA,
  F_EH,
  F_KALI,
  F_KOTA,
  F_LHO,
  F_MASANG,
  F_MERAH,
  F_PAKU_HOOK,
  F_POLISI,
  F_SAKING,
  F_SATU,
  F_SOALNYA,
  F_TAPI,
  F_TIGA,
  F_WOI,
  FRAMES,
  WORDS,
  m2D,
  s02CrashState,
} from "./layout";

export interface ActorInstance {
  key: "chief" | "driver" | "office" | "teal" | "taxi" | "citA" | "citB" | "citC" | "citD";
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

const CHIEF_HQ_SPEECH = makeSpeechSlice(F_POLISI + 4, F_BUKANNYA - 6);
const DRIVER_YELL_SPEECH = makeSpeechSlice(F_WOI + 2, F_EH - 2);

/** Seat driver cleanly on hollow bucket seat (y = 0.45m, feet on floorboard). */
export function makeSeatedDriverPose(opts: {
  carWorld: [number, number, number];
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
  const hx = m2D(cx - 0.36);
  const hz = m2D(cz - 0.10);
  const hy = m2D(0.45);

  const rimRW: [number, number, number] = opts.handRW ?? [cx - 0.498, 1.075, cz + 0.393];
  const rimLW: [number, number, number] = opts.handLW ?? [cx - 0.222, 1.075, cz + 0.393];

  return {
    hips: [hx, hy, hz],
    turn: 0,
    lean: [0, opts.leanForward ?? 0.08],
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
  const b1 = blinkAt(F, [18, 92, 165, 255, 392, 468, 574, 660, 725, 830, 910, 1005, 1120, 1260]);
  const b2 = blinkAt(F, [42, 178, 315, 444, 595, 705, 865, 985, 1110, 1290]);

  if (shotId === "s01_hook_spike") {
    const dt = doubleTake(F, F_PAKU_HOOK - 4);
    const rx = relaxedPose(F, 1, dt.startled ? 1.35 : 1.0);
    const look = eyeDart(F, [
      { f: 0, look: [0.28, 0.04] },
      { f: F_PAKU_HOOK - 4, look: [-0.45, -0.35] },
      { f: F_PAKU_HOOK + 35, look: [0.22, -0.1] },
    ]);
    const sweat = dt.startled ? 0.1 + 0.84 * smooth(ramp(F, F_PAKU_HOOK, F_KOTA)) : 0;
    const hRaise = dt.startled ? snapMix(0, 0.25, F, F_PAKU_HOOK - 4, 4, 0.28) : 0;
    const wave = dt.startled ? Math.sin(F * 0.75) * 0.07 : rx.armR[1] * 0.4;

    // Background social pedestrian casually strolling along sidewalk
    const ped = strollWalk({ f0: 0, origin: [m2D(5.35), m2D(-3.2)], heading: 0.12, steps: 10 }, F);

    return [
      {
        key: "driver",
        pose: makeSeatedDriverPose({
          carWorld: [-0.15, 0, 0],
          leanForward: snapMix(-0.04, -0.18, F, F_PAKU_HOOK - 4, 5, 0.26) + rx.leanZ * 0.85,
          headTurn: 0.18 + rx.headTurn * 0.8,
          headTilt: dt.headTilt + rx.headTilt * 0.75,
          squash: [dt.squash[0] * rx.squash[0], dt.squash[1] * rx.squash[1]],
          handRW: [-0.62 + rx.armR[0] * 0.25, 1.04 + hRaise + wave, 0.34],
          handLW: [-0.39 - rx.armL[0] * 0.25, 0.96 + hRaise - wave, 0.34],
          face: {
            eyes: dt.startled ? "bugged" : "chill",
            blink: dt.startled ? 0 : b1,
            look,
            mouth: dt.startled ? "jaw_drop" : "whistle",
            mouthOpen: 0.78,
            brows: dt.startled ? { ang: -0.34, height: 0.06 } : { ang: -0.06, height: 0.02 },
            faceTint: dt.startled ? "#DDF2FF" : undefined,
            sweat,
            eyesY: 0.015,
            featureScale: 1.22,
          },
        }),
      },
      {
        key: "citA",
        pose: {
          hips: ped.hips,
          turn: 0.12,
          lean: [0, 0.03],
          head: { turn: ped.headLook - 0.3, tilt: Math.sin(F * 0.12) * 0.05 },
          footR: ped.footR,
          footL: ped.footL,
          handR: [ped.hips[0] - 0.36, ped.hips[1] + 0.12 + ped.armSwing, ped.hips[2] + 0.22],
          handL: [ped.hips[0] + 0.36, ped.hips[1] + 0.12 - ped.armSwing, ped.hips[2] + 0.22],
          face: { eyes: "chill", blink: b2, look: [-0.4, 0], mouth: "smile", eyesY: 0.02, featureScale: 1.2 },
        },
      },
    ];
  }

  if (shotId === "s02_reckless_crash") {
    const cs = s02CrashState(F);
    const rxDrv = relaxedPose(F, 2, 1.2);
    const dtFriends = doubleTake(F, F_BANTENG);
    const hop1 = cartoonHop(F, [F_BANTENG + 1], 0.38, 15);
    const hop2 = cartoonHop(F, [F_BANTENG + 4], 0.32, 15);

    const chatTeal = socialChat(F, 21, (Math.floor(F / 24) % 2) === 0);
    const chatB = socialChat(F, 22, (Math.floor(F / 24) % 2) === 1);

    const driverFace: Face = cs.crashed
      ? { eyes: "x", mouth: "tongue", brows: { ang: 0.25, height: -0.02 }, eyesY: 0.02, featureScale: 1.24 }
      : { eyes: "chill", blink: b2, look: [0.35, 0.25], mouth: "chuckle", brows: { ang: 0.06, height: 0.01 }, eyesY: 0.02, featureScale: 1.2 };

    const phonePos: [number, number, number] = [1.4 - 0.54, 1.09 + rxDrv.armR[1] * 0.15, cs.sedanZ + 0.26];
    const shockHands = snapMix3([0.52, 0.3, 0.22], [0.7, 1.32, 0.36], F, F_BANTENG, 4, 0.32);

    return [
      {
        key: "driver",
        pose: makeSeatedDriverPose({
          carWorld: [1.4, 0, cs.sedanZ],
          leanForward: cs.crashed ? snapMix(0.0, 0.3, F, F_BANTENG, 4, 0.25) : -0.04 + rxDrv.leanZ,
          headTurn: -0.14 + rxDrv.headTurn,
          headTilt: cs.crashed ? 0.24 + organicNoise(F, 4) * 0.08 : rxDrv.headTilt,
          squash: cs.crashed ? [1.14, 0.86] : rxDrv.squash,
          handRW: phonePos,
          propR: cs.crashed ? null : "phone",
          face: driverFace,
        }),
      },
      {
        key: "teal",
        pose: cs.crashed
          ? makeStance({
              at: [m2D(5.35), m2D(0.15)],
              turn: -1.35,
              ground: m2D(0.09 + hop1.jumpY * D_SCALE),
              lean: [-0.08, -0.2],
              head: { tilt: dtFriends.headTilt, squash: hop1.squash, hatY: dtFriends.hatY },
              handR: shockHands,
              handL: [-shockHands[0], shockHands[1], shockHands[2]],
              face: {
                eyes: "bugged",
                look: [-0.6, 0.1],
                mouth: "jaw_drop",
                mouthOpen: 0.85,
                brows: { ang: -0.34, height: 0.06 },
                faceTint: "#DFF2FF",
                eyesY: 0.02,
                featureScale: 1.24,
              },
            })
          : makeStance({
              at: [m2D(5.35), m2D(0.15)],
              turn: 0.38,
              ground: m2D(0.09),
              lean: [0, chatTeal.leanZ],
              head: { turn: chatTeal.headTurn, tilt: chatTeal.headTilt },
              handR: chatTeal.handR,
              handL: chatTeal.handL,
              face: { eyes: "chill", blink: b1, look: [0.3, 0.05], mouth: "open_smile", eyesY: 0.02, featureScale: 1.22 },
            }),
      },
      {
        key: "citB",
        pose: cs.crashed
          ? makeStance({
              at: [m2D(5.65), m2D(1.45)],
              turn: -1.45,
              weight: -1,
              ground: m2D(0.09 + hop2.jumpY * D_SCALE),
              lean: [0.06, -0.18],
              head: { tilt: -dtFriends.headTilt, squash: hop2.squash },
              handR: [0.58, 1.15, 0.25],
              handL: [-0.45, 0.88, 0.26],
              propL: "coffee",
              face: {
                eyes: "panic",
                look: [-0.7, 0.15],
                mouth: "scream",
                mouthOpen: 0.85,
                brows: { ang: -0.3, height: 0.05 },
                eyesY: 0.02,
                featureScale: 1.22,
              },
            })
          : makeStance({
              at: [m2D(5.65), m2D(1.45)],
              turn: -2.65,
              weight: -1,
              ground: m2D(0.09),
              lean: [0, chatB.leanZ],
              head: { turn: chatB.headTurn, tilt: chatB.headTilt },
              handR: chatB.handR,
              handL: [-0.42, 0.65, 0.28],
              propL: "coffee",
              face: { eyes: "laugh_squint", blink: b2, mouth: "chuckle", eyesY: 0.02, featureScale: 1.22 },
            }),
      },
    ];
  }

  if (shotId === "s03_chief_hq_gag") {
    const tk = talk(F, CHIEF_HQ_SPEECH);
    const rx = relaxedPose(F, 3, 1.15);
    const gt = gestureTalk(F, tk.talking, 3, 0.24);
    const hop = cartoonHop(F, [F_POLISI + 22, F_KALI - 16], 0.12, 10);
    const look = eyeDart(F, [
      { f: F_POLISI, look: [0.1, 0] },
      { f: F_KALI - 18, look: [0.85, -0.1] },
    ]);
    const shR: V3 = [m2D(-0.58) + 0.24, 1.21 + 0.97, m2D(0.18)];
    const tgtSign = snapMix3(
      [m2D(-0.58) + 0.55 + gt.armR[0] + rx.armR[0], 1.52 + gt.armR[1] + rx.armR[1], m2D(0.18) + 0.25],
      [m2D(-0.58) + 0.72 + gt.armR[0] + rx.armR[0], 1.84 + gt.armR[1] + rx.armR[1], m2D(0.18) + 0.42],
      F,
      F_POLISI + 18,
      6,
      0.28
    );
    const sipT = ramp(F, F_KALI - 18, F_KALI - 2);
    const sipPos: V3 = [
      m2D(-0.58) - 0.42 + sipT * 0.28 + rx.armL[0] * 0.4,
      1.38 + sipT * 0.5 + rx.armL[1] * 0.5,
      m2D(0.18) + 0.24 + sipT * 0.14,
    ];

    return [
      {
        key: "chief",
        pose: makeStance({
          at: [m2D(-0.58), m2D(0.18)],
          turn: 0.35,
          weight: 1,
          ground: hop.jumpY * D_SCALE,
          bend: [0, -rx.hipDip],
          lean: [rx.swayX * 0.4, rx.leanZ + gt.leanDelta],
          head: {
            turn: 0.12 + rx.headTurn,
            tilt: 0.06 * smooth(sipT) + gt.headTilt + rx.headTilt,
            squash: [hop.squash[0] * rx.squash[0], hop.squash[1] * rx.squash[1]],
          },
          handLAt: sipPos,
          propL: "coffee",
          rubber: { R: rubberArc(shR, tgtSign, [0.1, -0.2, 0.22], 0.22), r: 1.08 },
          face: {
            eyes: sipT > 0.45 ? "side_eye" : "chill",
            lid: 0.55,
            blink: b1,
            look,
            mouth: tk.talking ? "talk" : sipT > 0.45 ? "chuckle" : "open_smile",
            talk: tk.mouth,
            browL: { ang: -0.22, height: 0.04 },
            browR: { ang: 0.16, height: -0.01 },
            eyesY: 0.02,
            featureScale: 1.22,
          },
        }),
      },
    ];
  }

  if (shotId === "s04_crashes_crazy") {
    const al1 = aliveBody(F, 4, 1.5);
    const rx2 = relaxedPose(F, 5, 1.3);
    const rx3 = relaxedPose(F, 6, 1.0);
    const tantrum = cartoonHop(F, [F_BUKANNYA + 10, F_BUKANNYA + 40, F_BUKANNYA + 72], 0.26, 12);
    const fistShake = Math.sin(F * 0.82) * 0.22;
    const tremor = organicNoise(F, 3) * 0.12;

    return [
      {
        key: "chief",
        pose: makeStance({
          at: [m2D(-1.05), m2D(1.45)],
          turn: 0.48,
          weight: -1,
          ground: tantrum.jumpY * D_SCALE,
          lean: [al1.swayX * 0.5, -0.12 + Math.sin(F * 0.55) * 0.08],
          head: {
            turn: 0.18 + tremor,
            tilt: -0.08 + al1.headTilt,
            squash: [tantrum.squash[0] * al1.squash[0], tantrum.squash[1] * al1.squash[1]],
          },
          handR: [0.48, 1.38 + fistShake, 0.2],
          handL: [-0.48, 1.38 - fistShake, 0.2],
          face: {
            eyes: "chevron",
            mouth: "scream",
            mouthOpen: 0.92,
            brows: { ang: 0.36, height: -0.02 },
            anger: 1.0,
            faceTint: "#FFD6D0",
            sweat: 0.1 + 0.8 * smooth(ramp(F, F_BUKANNYA, F_SAKING)),
            eyesY: 0.02,
            featureScale: 1.24,
          },
        }),
      },
      {
        key: "taxi",
        pose: makeStance({
          at: [m2D(1.25), m2D(1.15)],
          turn: -0.85,
          weight: 1,
          lean: [rx2.swayX * 0.6, rx2.leanZ],
          head: { turn: rx2.headTurn, tilt: rx2.headTilt, squash: rx2.squash },
          handR: [0.35 + rx2.armR[0], 1.38 + rx2.armR[1], -0.12], // scratching back of head sheepishly!
          handL: [-0.55 + rx2.armL[0], 0.65 + rx2.armL[1], 0.25],
          face: { eyes: "spiral", mouth: "chuckle", brows: { ang: -0.18, height: 0.02 }, eyesY: 0.02, featureScale: 1.22 },
        }),
      },
      {
        key: "citC",
        pose: makeStance({
          at: [m2D(5.25), m2D(-1.65)],
          turn: -2.45,
          weight: -1,
          ground: m2D(0.09),
          lean: [rx3.swayX * 0.35, -0.06],
          head: { turn: 0.15 + rx3.headTurn * 0.5, tilt: 0.14 + rx3.headTilt * 0.5 },
          handR: [0.22, 1.22 + rx3.armR[1] * 0.4, 0.42],
          handL: [-0.42, 0.4, 0.15],
          propR: "phone",
          face: { eyes: "chill", mouth: "chuckle", glasses: "shades", eyesY: 0.02, featureScale: 1.2 },
        }),
      },
    ];
  }

  if (shotId === "s05_night_heist") {
    const walkDur = 45;
    const walkP = tiptoeWalk(
      { f0: F_SAKING, origin: [m2D(-1.95), m2D(0.28)], heading: 1.48, L: 0.48, width: 0.22, steps: 3, height: 1.21, drop: 0.18 },
      F
    );
    const doneWalk = F >= F_SAKING + walkDur;
    const rx = relaxedPose(F, 6, 1.2);
    const boltSnap = snapMix(0, 1, F, F_MASANG - 8, 5, 0.28);
    const isShush = F >= F_SAKING + walkDur && F < F_MASANG - 8;
    const look = eyeDart(F, [
      { f: F_SAKING, look: [-0.7, 0] },
      { f: F_SAKING + 34, look: [0.85, 0] },
      { f: F_MASANG - 10, look: [-0.08, 0.28] },
    ]);
    const crankTilt = F >= F_MASANG - 8 ? Math.sin((F - F_MASANG) * 0.68) * 0.28 : rx.headTilt;

    if (!doneWalk) {
      return [
        {
          key: "chief",
          pose: {
            hips: walkP.hips,
            turn: 1.48,
            lean: [0, 0.24],
            head: { turn: 0.3 + rx.headTurn, tilt: -0.05 + rx.headTilt },
            footR: walkP.footR,
            footL: walkP.footL,
            handR: [walkP.hips[0] + 0.45, walkP.hips[1] + 0.55, walkP.hips[2] + 0.25],
            handL: [walkP.hips[0] - 0.45, walkP.hips[1] + 0.35, walkP.hips[2] + 0.15],
            propR: "wrench",
            face: {
              eyes: "wink",
              look,
              mouth: "chuckle",
              browL: { ang: 0.26, height: -0.01 },
              browR: { ang: -0.18, height: 0.03 },
              eyesY: 0.02,
              featureScale: 1.22,
            },
          },
        },
      ];
    }

    return [
      {
        key: "chief",
        pose: makeStance({
          at: [m2D(-0.92), m2D(0.28)],
          turn: 1.45,
          weight: 1,
          bend: [0, -rx.hipDip],
          lean: [rx.swayX * 0.4, 0.22 + crankTilt * 0.28],
          head: { turn: isShush ? -0.25 : 0.26 + rx.headTurn, tilt: crankTilt * 0.32, squash: rx.squash },
          handR: [0.42, 0.85 + boltSnap * 0.25 + crankTilt, 0.72],
          handL: isShush ? [-0.05, 1.38, 0.32] : [-0.28 + rx.armL[0], 0.72 + rx.armL[1], 0.62],
          propR: "wrench",
          face: {
            eyes: isShush ? "wink" : "glare",
            blink: b1,
            look,
            mouth: isShush ? "chuckle" : "smug_grin",
            browL: { ang: 0.26, height: -0.01 },
            browR: { ang: -0.2, height: 0.03 },
            eyesY: 0.02,
            featureScale: 1.22,
          },
        }),
      },
    ];
  }

  if (shotId === "s06_morning_shock") {
    const dtD = doubleTake(F, F_BESOK + 14);
    const dtO = doubleTake(F, F_BESOK + 20);
    const peerLook = F >= F_BESOK + 44;
    const rxD = relaxedPose(F, 7, 1.15);
    const rxO = relaxedPose(F, 8, 1.15);
    const stepIn = smooth(ramp(F, F_BESOK, F_BESOK + 16));
    const lookD = eyeDart(F, [
      { f: F_BESOK, look: [0.1, 0.1] },
      { f: F_BESOK + 14, look: [-0.25, 0.35] },
      { f: F_BESOK + 44, look: [0.75, 0.05] }, // glances directly at Office friend across the hood!
    ]);
    const lookO = eyeDart(F, [
      { f: F_BESOK, look: [-0.1, 0.1] },
      { f: F_BESOK + 20, look: [-0.35, 0.35] },
      { f: F_BESOK + 44, look: [-0.75, 0.05] }, // glances directly back at Driver!
    ]);
    const pedFar = strollWalk({ f0: F_BESOK, origin: [m2D(-5.35), m2D(-3.5)], heading: 0.1, steps: 6 }, F);

    return [
      {
        key: "driver",
        pose: makeStance({
          at: [m2D(-1.52), m2D(0.22)],
          turn: 1.48,
          ground: 0,
          bend: [0, -rxD.hipDip],
          lean: [rxD.swayX * 0.4, 0.12 + 0.18 * stepIn],
          head: {
            turn: (peerLook ? 0.12 : -0.22) + rxD.headTurn,
            tilt: dtD.headTilt + rxD.headTilt,
            squash: [dtD.squash[0] * rxD.squash[0], dtD.squash[1] * rxD.squash[1]],
          },
          handR: [0.46 + rxD.armR[0], 0.8 + dtD.jumpY + rxD.armR[1], 0.42],
          handL: [-0.42 + rxD.armL[0], 0.65 + dtD.jumpY + rxD.armL[1], 0.38],
          face: {
            eyes: peerLook ? "side_eye" : dtD.startled ? "bugged" : "O",
            look: lookD,
            blink: dtD.startled && !peerLook ? 0 : b1,
            mouth: peerLook ? "wavy" : dtD.startled ? "jaw_drop" : "o",
            mouthOpen: 0.78,
            brows: { ang: -0.28, height: 0.05 },
            faceTint: dtD.startled ? "#DFF2FF" : undefined,
            sweat: 0.08 + 0.85 * smooth(ramp(F, F_BESOK, F_WOI)),
            eyesY: 0.015,
            featureScale: 1.24,
          },
        }),
      },
      {
        key: "office",
        pose: makeStance({
          at: [m2D(1.52), m2D(0.28)],
          turn: -1.35,
          weight: -1,
          ground: dtO.jumpY * D_SCALE,
          lean: [rxO.swayX * 0.35, 0.16 * stepIn],
          head: { turn: (peerLook ? -0.14 : 0.18) + rxO.headTurn, tilt: -dtO.headTilt * 0.7, squash: dtO.squash },
          handR: [0.38 + rxO.armR[0], 0.94 + rxO.armR[1], 0.24],
          handL: [-0.46, 0.28 + rxO.armL[1], 0.2],
          propL: "clipboard",
          face: {
            eyes: peerLook ? "side_eye" : dtO.startled ? "panic" : "O",
            glasses: "round",
            look: lookO,
            blink: dtO.startled && !peerLook ? 0 : b2,
            mouth: peerLook ? "grimace" : dtO.startled ? "jaw_drop" : "o",
            mouthOpen: 0.72,
            brows: { ang: -0.24, height: 0.05 },
            eyesY: 0.02,
            featureScale: 1.22,
          },
        }),
      },
      {
        key: "citA",
        pose: {
          hips: pedFar.hips,
          turn: 0.1,
          lean: [0, 0.03],
          head: { turn: 0.45 + pedFar.headLook, tilt: 0.05 },
          footR: pedFar.footR,
          footL: pedFar.footL,
          handR: [pedFar.hips[0] - 0.34, pedFar.hips[1] + 0.12 + pedFar.armSwing, pedFar.hips[2] + 0.2],
          handL: [pedFar.hips[0] + 0.34, pedFar.hips[1] + 0.12 - pedFar.armSwing, pedFar.hips[2] + 0.2],
          face: { eyes: "side_eye", look: [0.65, 0], mouth: "o", mouthOpen: 0.45, eyesY: 0.02, featureScale: 1.2 },
        },
      },
    ];
  }

  if (shotId === "s07_yell_vs_deadpan") {
    const tk = talk(F, DRIVER_YELL_SPEECH);
    const gt = gestureTalk(F, tk.talking, 9, 0.24);
    const rxC = relaxedPose(F, 10, 1.0);
    const hop = cartoonHop(F, [F_WOI + 4, F_WOI + 26], 0.2, 11);
    const shR: V3 = [m2D(-0.9) + 0.22, 1.21 + 0.96, m2D(0.35)];
    const tgtChief: V3 = [
      m2D(-0.9) + 0.74 + gt.armR[0],
      1.21 + 1.08 + organicNoise(F, 7) * 0.1 + gt.armR[1],
      m2D(0.35) - 0.15,
    ];
    const shake = organicNoise(F, 9) * 0.07;

    return [
      {
        key: "driver",
        pose: makeStance({
          at: [m2D(-0.9), m2D(0.35)],
          turn: 0.48,
          weight: 1,
          ground: hop.jumpY * D_SCALE,
          lean: [0, 0.18 + gt.leanDelta],
          head: { turn: 0.14, tilt: shake + gt.headTilt, squash: hop.squash },
          handL: [-0.58 + gt.armL[0], 0.96 + gt.armL[1], 0.28],
          rubber: { R: rubberArc(shR, tgtChief, [0, 0.15, 0.25], 0.18), fist: 1.25, r: 1.15 },
          face: {
            eyes: "bugged",
            mouth: tk.talking ? "talk" : "scream",
            talk: tk.mouth,
            mouthOpen: 0.92,
            brows: { ang: 0.38, height: -0.01 },
            anger: 1.0,
            faceTint: "#FFD6D0",
            eyesY: 0.015,
            featureScale: 1.25,
          },
        }),
      },
      {
        key: "chief",
        pose: makeStance({
          at: [m2D(0.68), m2D(-0.22)],
          turn: -0.58,
          weight: -1,
          lean: [rxC.swayX * 0.5, -0.05 + rxC.leanZ * 0.5],
          head: { turn: 0.08 + rxC.headTurn * 0.5, tilt: rxC.headTilt * 0.6, squash: rxC.squash },
          handR: [0.35 + rxC.armR[0] * 0.5, 0.64 + ramp(F, F_WOI + 8, F_EH) * 0.32, 0.36],
          handL: [-0.46, 0.24 + rxC.armL[1] * 0.5, 0.16],
          propR: "coffee",
          face: {
            eyes: "chill",
            blink: b2,
            look: [-0.45, 0.0],
            mouth: "chuckle",
            eyeBags: 0.65,
            brows: { ang: 0.04, height: 0.0 },
            eyesY: 0.02,
            featureScale: 1.22,
          },
        }),
      },
    ];
  }

  if (shotId === "s08_cityhall_count") {
    const hT = cartoonHop(F, [F_SATU, F_TIGA], 0.34, 14);
    const hO = cartoonHop(F, [F_DUA, F_TIGA + 4], 0.32, 14);
    const hC = cartoonHop(F, [F_SATU + 5, F_TIGA + 2], 0.28, 14);
    const hB = cartoonHop(F, [F_DUA + 3, F_TIGA + 6], 0.3, 14);
    const rxT = relaxedPose(F, 11, 1.2);
    const rxO = relaxedPose(F, 12, 1.2);
    const rxA = relaxedPose(F, 13, 1.2);
    const rxB = relaxedPose(F, 14, 1.2);

    return [
      {
        key: "teal",
        pose: makeStance({
          at: [m2D(-2.05), m2D(0.4)],
          turn: 2.35,
          ground: hT.jumpY * D_SCALE,
          head: { turn: 0.65 + rxT.headTurn, tilt: 0.22 + rxT.headTilt, squash: hT.squash },
          handR: [0.58 + rxT.armR[0], 1.02 + hT.jumpY * 0.8 + rxT.armR[1], 0.3],
          handL: [-0.58 + rxT.armL[0], 1.02 + hT.jumpY * 0.8 + rxT.armL[1], 0.3],
          face: { eyes: "laugh_squint", blink: b1, mouth: "open_smile", mouthOpen: 0.8, eyesY: 0.02, featureScale: 1.22 },
        }),
      },
      {
        key: "office",
        pose: makeStance({
          at: [m2D(1.95), m2D(0.55)],
          turn: -2.4,
          weight: -1,
          ground: hO.jumpY * D_SCALE,
          head: { turn: -0.6 + rxO.headTurn, tilt: 0.2 + rxO.headTilt, squash: hO.squash },
          handR: [0.46 + rxO.armR[0], 0.54 + hO.jumpY * 0.5, 0.22],
          handL: [-0.58 + rxO.armL[0], 0.96 + hO.jumpY * 0.8, 0.28],
          propR: "clipboard",
          face: { eyes: "laugh_squint", glasses: "round", blink: b2, mouth: "open_smile", mouthOpen: 0.72, eyesY: 0.02, featureScale: 1.22 },
        }),
      },
      {
        key: "citA",
        pose: makeStance({
          at: [m2D(-0.55), m2D(1.15)],
          turn: 2.85,
          ground: hC.jumpY * D_SCALE,
          head: { turn: rxA.headTurn, tilt: rxA.headTilt, squash: hC.squash },
          handR: [0.54 + rxA.armR[0], 1.08 + hC.jumpY, 0.26],
          handL: [-0.54 + rxA.armL[0], 1.08 + hC.jumpY, 0.26],
          face: { eyes: "arc", blink: b1, mouth: "open_smile", eyesY: 0.02, featureScale: 1.22 },
        }),
      },
      {
        key: "citB",
        pose: makeStance({
          at: [m2D(0.68), m2D(1.05)],
          turn: -2.9,
          weight: -1,
          ground: hB.jumpY * D_SCALE,
          head: { turn: rxB.headTurn, tilt: rxB.headTilt, squash: hB.squash },
          handR: [0.52 + rxB.armR[0], 0.98 + hB.jumpY, 0.28],
          handL: [-0.52 + rxB.armL[0], 0.72 + rxB.armL[1], 0.24],
          propL: "coffee",
          face: { eyes: "chill", blink: b2, mouth: "chuckle", eyesY: 0.02, featureScale: 1.22 },
        }),
      },
    ];
  }

  if (shotId === "s09_cutaway_paradox") {
    const rx = relaxedPose(F, 15, 1.25);
    const look = eyeDart(F, [
      { f: F_LHO, look: [0.55, -0.1] },
      { f: F_SOALNYA, look: [-0.45, 0.15] },
      { f: F_SOALNYA + 55, look: [0.7, 0.05] },
    ]);
    const pointAt = snapMix3(
      [0.45 + rx.armR[0], 0.74 + rx.armR[1], 0.35],
      [0.62 + rx.armR[0], 1.0 + rx.armR[1] * 1.3, 0.56],
      F,
      F_LHO + 20,
      5,
      0.28
    );
    return [
      {
        key: "driver",
        pose: makeStance({
          at: [m2D(-0.95), m2D(-0.15)],
          turn: 1.45,
          weight: 1,
          bend: [0, -rx.hipDip],
          lean: [rx.swayX * 0.45, -0.1 + rx.leanZ],
          head: { turn: -0.22 + rx.headTurn, tilt: rx.headTilt, squash: rx.squash },
          handR: pointAt,
          handL: [-0.44 + rx.armL[0], 0.92 + rx.armL[1] * 1.2, 0.42],
          face: {
            eyes: "side_eye",
            blink: b1,
            look,
            mouth: "grimace",
            mouthOpen: 0.85,
            browL: { ang: -0.26, height: 0.04 },
            browR: { ang: 0.2, height: -0.01 },
            sweat: 0.08 + 0.82 * smooth(ramp(F, F_LHO, F_TAPI)),
            eyesY: 0.015,
            featureScale: 1.24,
          },
        }),
      },
    ];
  }

  // s10_snail_finale: Sweating driver locked at 10-and-2 while strolling pedestrian + bouncy snail overtake!
  const carCrawlZ = 0.24 * smooth(ramp(F, F_TAPI, F_MERAH + 10));
  const lookFinal = eyeDart(F, [
    { f: F_TAPI, look: [0, -0.05] },
    { f: F_DISALIP - 16, look: [0.85, 0.25] },
  ]);
  const isSeeingSnail = F >= F_DISALIP - 16;
  const rxF = relaxedPose(F, 16, isSeeingSnail ? 1.4 : 1.1);
  const shiver = organicNoise(F, 12) * (isSeeingSnail ? 0.045 : 0.025);
  const commuter = strollWalk({ f0: F_MERAH - 12, origin: [m2D(2.25), m2D(-3.4)], heading: 0.05, stride: 0.5, steps: 9 }, F);

  return [
    {
      key: "driver",
      pose: makeSeatedDriverPose({
        carWorld: [-0.15, 0, carCrawlZ],
        leanForward: -0.04 + rxF.leanZ * 0.65,
        headTurn: (isSeeingSnail ? 0.22 : 0.0) + rxF.headTurn * 0.5,
        headTilt: shiver + rxF.headTilt * 0.5,
        squash: rxF.squash,
        face: {
          eyes: isSeeingSnail ? "deadpan" : "panic",
          blink: blinkAt(F, [F_TAPI + 40, F_MERAH + 25]),
          look: lookFinal,
          mouth: isSeeingSnail ? "frown" : "grimace",
          mouthOpen: 0.82,
          brows: isSeeingSnail ? { ang: 0.14, height: -0.02 } : { ang: -0.28, height: 0.05 },
          faceTint: "#DFF2FF",
          sweat: 0.08 + 0.88 * smooth(ramp(F, F_TAPI, FRAMES)),
          eyesY: 0.015,
          featureScale: 1.24,
        },
      }),
    },
    {
      key: "citD",
      pose: {
        hips: commuter.hips,
        turn: 0.05,
        lean: [0, 0.04],
        head: { turn: -0.65 + commuter.headLook * 0.3, tilt: 0.06 },
        footR: commuter.footR,
        footL: commuter.footL,
        handR: [commuter.hips[0] - 0.36, commuter.hips[1] + 0.28, commuter.hips[2] + 0.26],
        handL: [commuter.hips[0] + 0.36, commuter.hips[1] + 0.1 + commuter.armSwing, commuter.hips[2] + 0.2],
        propR: "coffee",
        face: { eyes: "side_eye", look: [-0.7, 0.05], mouth: "chuckle", blink: b2, eyesY: 0.02, featureScale: 1.2 },
      },
    },
  ];
}
