// THE FILM: a worked example. 6 seconds, 4 shots: rule, proof with two witnesses, insert, reaction. Replace it with your own shot list.
// Read it top to bottom once: every line of your own film is made of the same few pieces.
import { act, live, push, say, still, type Pop } from "../anim";
import { head, hero, pill, popAt, sec, shot, to, word, type Actor, type Cam, type Film, type Script, type V3 } from "../direct";
import { WOW, hop } from "../gestures";
import { clockFace } from "../inserts";
import { pose, stance } from "../puppet";
import { CLASSMATE, FRIEND, HERO } from "./cast";
import json from "./script.json";
const S = json as Script;

// 1. TIMING: cuts and growths hang from words, never from loose seconds. With the real voice only script.json changes.
const c2 = sec(word(S, 0, 4)), c3 = sec(word(S, 1, 0)) - 2, c4 = sec(word(S, 2, 0)) - 3;      // cut on "a", on "It", on "Long"
const POPS: Pop[] = [popAt(word(S, 0, 7), 2.4)], up = POPS[0].f + 4;                    // the growth on "yawn": 1.4 m to 2.4 m; up = first frame of the stretch

// 2. PLACES in metres. The school door is at z = 3, the street at z = 26. Headings: 0 looks to the street, 180 to the school.
const A: V3 = [-3.7, 0, 14.4], B: V3 = [-5.3, 0, 13.8], C: V3 = [-2.55, 0, 13.6];

// 3. ACTING: a base pose and a list of moves { at: first frame, d: length, p: what changes }.
const yawn = (at: number) => [
  { at, d: 7, p: { headTilt: -7, head: [0, 0.03] as [number, number], face: { lid: 0.92, browL: { h: 0.06, r: 6 }, browR: { h: 0.06, r: 6 } } } },
  { at: at + 20, d: 7, p: { headTilt: 0, head: [0, 0] as [number, number], face: { lid: 0.4, browL: { h: 0.02, r: 3 }, browR: { h: -0.01, r: -3 } } } },
];
const star = (f: number, c: Cam) => hero(f, { spec: HERO, at: A, h0: 1.4, pops: POPS, blinks: [16, c4 + 14], pose: say(act(stance(HERO)({ yaw: head(A, c, 44), face: { lid: 0.4, gaze: [-0.2, 0] } }), [
  { at: 8, d: 9, p: { headYaw: 12, face: { gaze: [0.4, 0] } } }, { at: 27, d: 9, p: { headYaw: 0, headTilt: -3, face: { gaze: [0, 0] } } },
  ...yawn(up - 13),
  { at: c4 + 4, d: 8, p: { headYaw: -14, headTilt: 5, face: { gaze: [-0.5, -0.9], lid: 0.5 } } },               // one look down at the friend. That is all he does
], f), f, [[up - 11, "half"], [up - 8, "open"], [up + 9, "half"], [up + 12, "rest"]]) });
/** witnesses open the mouth first; the second one is 5 frames later than the first */
const friend = (f: number, c: Cam): Actor => ({ spec: FRIEND, at: [B[0], hop(f - up, 2), B[2]], pose: say(live(act(pose({ yaw: to(B, c, A), face: { lid: 0.2, gaze: [0, 0.2] } }), [
  { at: 6, d: 8, p: { headTilt: 4 } }, { at: 30, d: 8, p: { headTilt: -3 } },
  { at: up + 3, d: 6, over: 0.06, p: { face: { ...WOW, gaze: [0, 1] }, head: [0, 0.05], headTilt: -4, armL: { a: 30, f: 30, a2: 40, f2: 70, hand: "open" }, armR: { a: 30, f: 30, a2: 40, f2: 70, hand: "open" } } },
  { at: c4 + 10, d: 9, p: { headTilt: 6, armR: { a: 24, f: 20, a2: 10, f2: 40 } } },
], f), f, 1, [18, c4 + 20]), f, [[up + 2, "shock"]]) });
const mate = (f: number, c: Cam): Actor => ({ spec: CLASSMATE, at: [C[0], hop(f - up, 4), C[2]], pose: say(live(act(pose({ yaw: to(C, c, A), face: { lid: 0.3, gaze: [0, 0.2] } }), [
  { at: 14, d: 8, p: { headTilt: -4 } }, { at: 38, d: 8, p: { headTilt: 3 } },
  { at: up + 8, d: 6, over: 0.06, p: { face: { ...WOW, gaze: [0, 1] }, lean: -5, headTilt: 4 } }, { at: up + 14, d: 8, p: { armR: { a: 30, f: 60, a2: 30, f2: 120, hand: "point" } } },
], f), f, 2, [30]), f, [[up + 7, "o"], [up + 16, "open"]]) });

// 4. SHOTS: name, first frame, what it is for, camera, picture. About 4 in 10 push in slowly; the rest only breathe (still).
// The sun, the shadows and the shadow box are automatic. src/shots.ts has ready cameras: close, medium, wide, insert, over, giant.
export const FILM: Film = { dur: sec(S.seconds), pill: pill(1.4, POPS), cuts: [
  shot("the rule", 0, { push: 2, on: "What", size: "full" }, (_f, t) => push({ pos: [-2.0, 0.85, 17.9], look: [-4.1, 1.12, 13.2], fov: 37 }, 2, t), (f, _t, c) => ({ sat: 1.2, actors: [...star(f, c), friend(f, c)] })),
  shot("the proof, from kid height", c2, { on: "a", size: "full" }, (f) => still({ pos: [-3.0, 0.4, 18.3], look: [-3.85, 1.42, 14], fov: 47 }, f), (f, _t, c) => ({ sat: 1.2, actors: [...star(f, c), friend(f, c), mate(f, c)] })),
  shot("insert: the clock", c3, { on: "It", size: "insert", quiet: true }, (f) => still({ pos: [-1.5, 5.75, 6.3], look: [0.05, 7.0, 1.8], fov: 36 }, f), (_f, t) => ({ sat: 1.2, actors: [clockFace([-0.12, 6.94, 2.3], t / 30)] })),
  shot("one look down", c4, { push: 2, on: "Long", size: "close" }, (_f, t) => push({ pos: [-2.9, 1.25, 17.4], look: [-4.15, 1.62, 14], fov: 40 }, 2, t), (f, _t, c) => ({ sat: 1.2, actors: [...star(f, c), friend(f, c)] })),
] };
