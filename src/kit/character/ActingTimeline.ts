// Reusable @RicksClips3000 Deterministic Acting, Word-Synced Lip-Sync & Chain-Reaction Engine.
// Implements acting_and_poses.md §2–§4 & character_sheet.md §6 without per-episode boilerplate:
// - 9-shape syllable lip-sync synced 0..+1f to words.json (listeners strictly closed!)
// - 1-frame face swaps (12-25f on lead, 60-110f on secondary)
// - 2-frame closed-eyes passing blinks before major emotion changes + loose blink every ~15s (2-4f)
// - Anger 3-step escalation (contempt -> ring eyes -> red cross-vein mark + V brows)
// - Laugh 3-pose cycling (~6f phases) & listener chain-reaction lag (+3..+6f, sweat +8f)
import type { TimedWord } from "../../../kit/captions";
import type { Eyes, Face, Mouth, MouthShape } from "../../../kit/character/skeleton";

export type ActingBeatMood =
  | "neutral"
  | "smug"
  | "explain"
  | "shock"
  | "panic"
  | "angry"
  | "contempt"
  | "laugh"
  | "happy"
  | "wink"
  | "thinking"
  | "bugged"
  | "dizzy"
  | "ko"
  | "skeptical"
  | "evil_grin"
  | "whistle"
  | "blush_embarrassed"
  | "rage_peak"
  | "cry_laugh"
  | "sus"
  | "glow_rage"
  | "glow_focus"
  | "happy_eyes"
  | "eye_roll"
  | "unhinged"
  | "dazed_floor";

export interface ActingBeat {
  f0: number;
  f1?: number;
  mood: ActingBeatMood;
  /** Optional eye patch slide (-1 = right eye, +1 = left eye, interpolated across `patchDur` frames). */
  patch?: number;
  patchDur?: number;
  /** Optional pupil gaze target [-1..1, -1..1]. */
  look?: [number, number];
  /** Optional comic sweat drop intensity (0..1, auto-ramped if omitted on shock/panic). */
  sweat?: number;
  /** Optional extra head tilt (radians) on stressed words. */
  tilt?: number;
  /** Optional 2-frame closed-eyes passing blink right before this beat (default true on big mood shifts). */
  passingBlink?: boolean;
}

export type CharacterPersonality =
  | "calm_engineer"
  | "cocky_boss"
  | "hyper_bystander"
  | "nervous_rookie"
  | "grumpy_veteran";

export interface AutoActingOpts {
  role: "lead" | "secondary";
  /** Studio v9.5 Per-Character Personality Profile: unique blink cadence, saccades, brow habits & conversational sway! */
  personality?: CharacterPersonality;
  frame: number;
  fps?: number;
  seed?: number;
  words?: TimedWord[];
  /** Frame ranges [startF, endF] when THIS character is actively speaking quoted dialogue. */
  speakingRanges?: Array<[number, number]>;
  /** Shorthand: set true when THIS character is currently speaking `words` (fixes silent lip-sync when speakingRanges omitted!). */
  speaking?: boolean;
  /** Enable natural free @RicksClips3000 micro-acting (organic eye saccades, asymmetric brow lifts, mouth tilt variety; default true). */
  naturalLife?: boolean;
  /** Ordered story acting beats anchored on unique words.json frames. */
  beats?: ActingBeat[];
  /** Base face style for rest pose. */
  baseFace?: Partial<Face>;
  /** Chain reaction lag (frames, e.g. +3..+6f on secondary characters reacting to lead). */
  reactionLagF?: number;
  /** Straight-man comic non-reactor (acting_and_poses.md §4: "one of them does not react (the joke)"). */
  deadpan?: boolean;
}

// Studio v8.8 True Syllable-Phoneme-Viseme Lip-Sync Map (Indonesian + English — ZERO charCodeAt hash!)
const VISEME_MAP: Record<"closed" | "M" | "F" | "L" | "A" | "E" | "I" | "O" | "U", MouthShape> = {
  closed: { w: 0.12, h: 0.01, teeth: 0, tongue: 0, round: 0 },
  M: { w: 0.09, h: 0.015, teeth: 0, tongue: 0, round: 0 },       // M, B, P bilabial press
  F: { w: 0.16, h: 0.045, teeth: 1, tongue: 0, round: 0 },      // F, V upper teeth on lip
  L: { w: 0.18, h: 0.11, teeth: 1, tongue: 1, round: 0 },       // L, N, T, D, R tongue tap
  A: { w: 0.23, h: 0.175, teeth: 1, tongue: 1, round: 0 },      // A wide open jaw
  E: { w: 0.24, h: 0.095, teeth: 1, tongue: 0, round: 0 },      // E mid-wide spread
  I: { w: 0.21, h: 0.058, teeth: 1, tongue: 0, round: 0 },      // I, Y tight grin vowel
  O: { w: 0.145, h: 0.15, teeth: 0, tongue: 0, round: 1 },      // O rounded open
  U: { w: 0.095, h: 0.095, teeth: 0, tongue: 0, round: 1 },     // U, W tight puckered
};

function parseWordVisemes(word: string): Array<{ close?: "M" | "F" | "L"; vowel: "A" | "E" | "I" | "O" | "U" }> {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!clean) return [{ vowel: "E" }];
  const out: Array<{ close?: "M" | "F" | "L"; vowel: "A" | "E" | "I" | "O" | "U" }> = [];
  const re = /([^aeiouy]*)([aeiouy]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(clean))) {
    const cons = m[1];
    const vCh = m[2][0];
    const vowel: "A" | "E" | "I" | "O" | "U" =
      vCh === "a" ? "A" : vCh === "e" ? "E" : vCh === "i" || vCh === "y" ? "I" : vCh === "o" ? "O" : "U";
    const close: "M" | "F" | "L" | undefined = /[mbp]/.test(cons)
      ? "M"
      : /[fv]/.test(cons)
      ? "F"
      : /[lntdr]/.test(cons)
      ? "L"
      : undefined;
    out.push({ close, vowel });
  }
  return out.length ? out : [{ vowel: "E" }];
}

/** Evaluate true phoneme-viseme syllable lip-sync anchored strictly inside active word timings. */
export function evalWordLipSync(
  words: TimedWord[],
  frame: number,
  fps = 30,
  speakingRanges?: Array<[number, number]>,
  speaking = false
): Partial<Face> | null {
  if (!words.length) return null;
  if (!speaking) {
    if (!speakingRanges?.length) return null;
    const inRange = speakingRanges.some(([a, b]) => frame >= a && frame < b);
    if (!inRange) return null;
  }
  const t = frame / Math.max(1, fps);
  const wordIdx = words.findIndex((w) => t >= w.a && t <= w.b);
  if (wordIdx < 0) {
    return { mouth: "line" };
  }
  const w = words[wordIdx];
  const visemes = parseWordVisemes(w.w);
  const durS = Math.max(0.05, w.b - w.a);
  const prog = Math.max(0, Math.min(0.999, (t - w.a) / durS));
  const sylFloat = prog * visemes.length;
  const sylIdx = Math.min(visemes.length - 1, Math.floor(sylFloat));
  const localSylProg = sylFloat - sylIdx;
  const syl = visemes[sylIdx];
  const sylFrames = (durS / visemes.length) * fps;
  // Hold leading consonant viseme (M/B/P, F/V, L/N/T/D) cleanly for first ~28% of syllable (min 1 frame)!
  const key = syl.close && sylFrames >= 2.2 && localSylProg < 0.28 ? syl.close : syl.vowel;
  return { mouth: "talk", talk: VISEME_MAP[key] };
}

function moodFace(mood: ActingBeatMood, ageF: number, seed: number): Partial<Face> {
  switch (mood) {
    case "smug":
      return { eyes: "moon", lid: 0.44, mouth: "smug_grin", brows: { ang: -0.18, height: 0.04 } };
    case "explain": {
      const cycle: Array<{ e: Eyes; m: Mouth }> = [
        { e: "moon", m: "smirk" },
        { e: "O", m: "open_smile" },
        { e: "moon", m: "smile" },
      ];
      const pick = cycle[(Math.floor(ageF / 18) + seed) % cycle.length];
      return { eyes: pick.e, lid: 0.36, mouth: pick.m, brows: { ang: 0.08, height: 0.03 } };
    }
    case "shock":
      return { eyes: "O", mouth: "o", brows: { ang: 0.24, height: 0.09 }, sweat: Math.min(1, Math.max(0, (ageF - 4) / 10)) };
    case "panic":
      return { eyes: "panic", mouth: ageF % 14 < 7 ? "jaw_drop" : "scream", brows: { ang: 0.28, height: 0.1 }, sweat: Math.min(1, Math.max(0, (ageF - 2) / 10)) };
    case "contempt":
      return { eyes: "side_eye", mouth: "frown", brows: { ang: -0.2, height: -0.02 } };
    case "angry": {
      // 3-step anger escalation (acting_and_poses.md §4): contempt 40f -> ring eyes 18f -> red mark 3f early + V brows + head pop +8%
      if (ageF < 16) return { eyes: "glare", mouth: "grimace", brows: { ang: -0.24, height: -0.02 } };
      if (ageF < 27) return { eyes: "ring", mouth: "teeth", brows: { ang: -0.28, height: 0.0 } };
      if (ageF < 30) return { eyes: "ring", mouth: "teeth", brows: { ang: -0.28, height: 0.0 }, anger: 1.0 };
      return { eyes: "glare", mouth: "scream", brows: { ang: -0.34, height: 0.02 }, anger: 1.0 };
    }
    case "laugh": {
      // 3-pose laugh cycle (~6f phases)
      const ph = (Math.floor(ageF / 6) + seed) % 3;
      const mouths: Mouth[] = ["laugh", "open_smile", "chuckle"];
      return { eyes: ph === 2 ? "chevron" : "laugh_squint", mouth: mouths[ph], brows: { ang: 0.16, height: 0.06 } };
    }
    case "happy":
      return { eyes: "O", mouth: "open_smile", brows: { ang: 0.14, height: 0.05 } };
    case "wink":
      return { eyes: "wink", mouth: "smirk", brows: { ang: -0.08, height: 0.06 } };
    case "thinking":
      return { eyes: "side_eye", mouth: "wavy", brows: { ang: 0.12, height: 0.04 }, look: [0.35, -0.2] };
    case "bugged":
      return { eyes: "bugged", mouth: "jaw_drop", brows: { ang: 0.28, height: 0.12 }, sweat: 1.0, faceTint: "#DDF0FF" };
    case "dizzy":
      return { eyes: "spiral", mouth: "tongue", brows: { ang: 0.18, height: 0.06 }, faceTint: "#EAE0FF" };
    case "ko":
      return { eyes: "x", mouth: "tongue", brows: { ang: 0.14, height: 0.03 }, sweat: 0.85, faceTint: "#E2E8F0" };
    case "skeptical":
      return {
        eyes: "side_eye",
        browL: { ang: -0.28, height: -0.01 },
        browR: { ang: 0.14, height: 0.11 },
        mouth: "wavy",
        mouthTilt: 0.12,
        look: [-0.45, -0.1],
      };
    case "evil_grin":
      return { eyes: "glare", mouth: "teeth", brows: { ang: -0.32, height: -0.02 }, faceTint: "#FFE4DC" };
    case "whistle":
      return { eyes: "chill", mouth: "whistle", brows: { ang: 0.05, height: 0.05 }, look: [0.55, -0.35] };
    case "blush_embarrassed":
      return { eyes: "arc", mouth: "wavy", brows: { ang: 0.18, height: 0.04 }, blush: 0.95, sweat: 0.75 };
    case "rage_peak":
      return { eyes: "glare", mouth: "scream", brows: { ang: -0.38, height: 0.02 }, anger: 1.0, faceTint: "#FFD2CC" };
    case "cry_laugh": {
      const ph = (Math.floor(ageF / 5) + seed) % 3;
      const mouths: Mouth[] = ["laugh", "jaw_drop", "open_smile"];
      return { eyes: ph === 1 ? "chevron" : "laugh_squint", mouth: mouths[ph], brows: { ang: 0.22, height: 0.08 }, sweat: 0.95 };
    }
    case "sus":
      return { eyes: "moon", lid: 0.65, mouth: "line", brows: { ang: -0.14, height: 0.01 }, look: [0.75, 0.0] };
    case "glow_rage":
      return {
        eyes: "glow_red",
        mouth: ageF % 10 < 5 ? "scream" : "teeth",
        browL: { ang: 0.36, height: 0.0 },
        browR: { ang: -0.36, height: 0.0 },
        anger: 1.0,
        faceTint: "#FFD6D0",
      };
    case "glow_focus":
      return {
        eyes: "glow_blue",
        mouth: "smirk",
        browL: { ang: 0.16, height: 0.02 },
        browR: { ang: -0.22, height: 0.04 },
      };
    case "happy_eyes":
      return {
        eyes: "happy_carrot",
        mouth: ageF % 20 < 10 ? "open_smile" : "smile",
        brows: { ang: 0.14, height: 0.06 },
        blush: 0.45,
      };
    case "eye_roll":
      return {
        eyes: "eye_roll",
        mouth: "wavy",
        mouthTilt: -0.14,
        browL: { ang: -0.12, height: 0.09 },
        browR: { ang: 0.18, height: 0.03 },
      };
    case "unhinged":
      return {
        eyes: "unhinged",
        mouth: ageF % 12 < 6 ? "jaw_drop" : "grimace",
        browL: { ang: -0.24, height: 0.14 },
        browR: { ang: 0.28, height: 0.01 },
        sweat: 1.0,
      };
    case "dazed_floor":
      return {
        eyes: ageF % 26 < 18 ? "spiral" : "x",
        mouth: ageF % 26 < 14 ? "wavy" : "tongue",
        brows: { ang: 0.22, height: 0.07 },
        scuff: 0.92,
        sweat: 0.85,
        eyeBags: 0.6,
      };
    default:
      return { eyes: "moon", lid: 0.38, mouth: "smirk", brows: { ang: -0.1, height: 0.02 } };
  }
}

/**
 * Evaluate deterministic @RicksClips3000 face, passing blink, loose ~15s blink,
 * dynamic eyepatch slide, anger head-pop (+8%), head tilt & word-synced lip-sync.
 */
export function evalAutoActing(opts: AutoActingOpts): { face: Partial<Face>; headTilt: number; headScale: number } {
  const fps = opts.fps ?? 30;
  const seed = opts.seed ?? 1;
  const lag = opts.reactionLagF ?? (opts.role === "secondary" ? 4 : 0);
  const effF = Math.max(0, opts.frame - lag);

  // Deadpan straight-man non-reactor (the classic @RicksClips3000 background joke!)
  if (opts.deadpan) {
    const loosePeriod = Math.round(fps * 15);
    const isBlink = ((opts.frame + (seed * 73) % loosePeriod) % loosePeriod) >= 120 && ((opts.frame + (seed * 73) % loosePeriod) % loosePeriod) < 123;
    return {
      face: {
        featureScale: 1.08,
        ...(opts.baseFace ?? {}),
        eyes: "deadpan",
        lid: 0.52,
        mouth: "line",
        brows: { ang: 0, height: 0 },
        blink: isBlink ? 1 : 0,
      },
      headTilt: 0,
      headScale: 1.0,
    };
  }

  const beats = [...(opts.beats ?? [])].sort((a, b) => a.f0 - b.f0);
  let activeIdx = -1;
  for (let i = 0; i < beats.length; i++) {
    if (effF >= beats[i].f0 && (beats[i].f1 === undefined || effF < beats[i].f1!)) {
      activeIdx = i;
    }
  }
  const active = activeIdx >= 0 ? beats[activeIdx] : undefined;
  const prev = activeIdx > 0 ? beats[activeIdx - 1] : undefined;
  const ageF = active ? effF - active.f0 : effF;

  // Periodic subtle 1-frame face refresh when holding rest state (lead: 18-24f, secondary: 72-96f)
  const swapPeriod = opts.role === "lead" ? 21 : 84;
  const subMood: ActingBeatMood =
    active?.mood ??
    (opts.role === "lead"
      ? (["smug", "explain", "thinking"] as const)[(Math.floor(effF / swapPeriod) + seed) % 3]
      : "neutral");

  const core = moodFace(subMood, ageF, seed);

  // Studio v9.5 Smooth Brow-Lead + Passing Blink Expression Transition (brows anticipate 3f early -> 2f blink -> crisp swap!)
  let passingBlink = false;
  let anticipateBrows: Partial<Face> | null = null;
  for (const b of beats) {
    if (b.passingBlink === false) continue;
    if (effF >= b.f0 - 3 && effF < b.f0) {
      const nextPreview = moodFace(b.mood, 0, seed);
      if (nextPreview.brows || nextPreview.browL || nextPreview.browR) {
        anticipateBrows = {
          ...(nextPreview.brows ? { brows: nextPreview.brows } : {}),
          ...(nextPreview.browL ? { browL: nextPreview.browL } : {}),
          ...(nextPreview.browR ? { browR: nextPreview.browR } : {}),
        };
      }
    }
    if (effF >= b.f0 - 2 && effF < b.f0) passingBlink = true;
  }

  // Personality-tailored natural blink period, saccade tempo & micro-habits!
  const pProf = opts.personality;
  const blinkSec =
    pProf === "nervous_rookie"
      ? 5.5
      : pProf === "hyper_bystander"
        ? 8.0
        : pProf === "cocky_boss"
          ? 16.5
          : pProf === "grumpy_veteran"
            ? 18.0
            : 13.5;
  const loosePeriod = Math.round(fps * blinkSec);
  const looseOffset = (seed * 73) % loosePeriod;
  const looseMod = (opts.frame + looseOffset) % loosePeriod;
  const isLooseBlink = looseMod >= 90 && looseMod < (pProf === "cocky_boss" ? 94 : 93);

  // Smooth eyepatch slide when beat specifies `patch`
  let patchVal = opts.baseFace?.patch?.p;
  if (active?.patch !== undefined) {
    const dur = Math.max(1, active.patchDur ?? 8);
    const fromP = prev?.patch ?? opts.baseFace?.patch?.p ?? -1;
    const t = Math.max(0, Math.min(1, ageF / dur));
    patchVal = fromP + (active.patch - fromP) * t;
  }

  // Lip-sync ONLY when speaking (listeners stay strictly closed!)
  const talk = evalWordLipSync(opts.words ?? [], opts.frame, fps, opts.speakingRanges, Boolean(opts.speaking));

  // Studio v9.5 Personality-Driven Natural Micro-Acting: every character has its OWN rhythm, eye habits & head cadence!
  const free = opts.naturalLife !== false;
  const sacStep =
    pProf === "hyper_bystander"
      ? 12
      : pProf === "nervous_rookie"
        ? 10
        : pProf === "cocky_boss"
          ? 24
          : pProf === "grumpy_veteran"
            ? 30
            : 20;
  const sacSlot = Math.floor((effF + seed * 11) / sacStep);
  const saccades: Array<[number, number]> =
    pProf === "hyper_bystander"
      ? [[0.42, -0.12], [-0.45, -0.05], [0.22, 0.14], [-0.28, -0.16], [0.5, 0.04], [0.0, -0.1]]
      : pProf === "cocky_boss"
        ? [[0.24, -0.14], [-0.18, -0.1], [0.36, -0.06], [0.0, -0.12], [-0.26, -0.08], [0.15, -0.04]]
        : pProf === "nervous_rookie"
          ? [[-0.52, 0.08], [0.48, -0.06], [-0.36, 0.14], [0.55, 0.05], [-0.44, -0.12], [0.2, 0.1]]
          : [[0.0, 0.0], [0.34, -0.06], [-0.28, 0.04], [0.18, -0.14], [-0.36, -0.05], [0.05, 0.08]];
  const organicLook = free && !active?.look && !core.look ? saccades[(sacSlot + seed) % saccades.length] : undefined;
  const microMouthTilt =
    free && core.mouthTilt === undefined
      ? (((sacSlot + seed) % 3) - 1) * (pProf === "cocky_boss" ? 0.085 : 0.055)
      : undefined;
  const microEyeAsym =
    free &&
    (pProf === "cocky_boss" ||
      pProf === "hyper_bystander" ||
      subMood === "skeptical" ||
      subMood === "smug" ||
      subMood === "thinking" ||
      subMood === "shock")
      ? { eyeScaleL: 1.0 + ((sacSlot + seed) % 2 ? 0.09 : -0.04), eyeScaleR: 1.0 + ((sacSlot + seed) % 2 ? -0.05 : 0.09) }
      : {};
  const personalitySweat =
    pProf === "nervous_rookie" && core.sweat === undefined && active?.sweat === undefined
      ? { sweat: 0.38 + 0.25 * Math.abs(Math.sin(effF * 0.18)) }
      : {};

  // Head tilt on beat hits (~3-6° = 0.05-0.10 rad) + personality-unique organic conversational head sway!
  const tiltFreq = pProf === "hyper_bystander" ? 0.24 : pProf === "cocky_boss" ? 0.16 : pProf === "grumpy_veteran" ? 0.08 : 0.12;
  const tiltAmp = pProf === "hyper_bystander" ? 0.075 : pProf === "cocky_boss" ? 0.062 : pProf === "grumpy_veteran" ? 0.025 : 0.042;
  const organicTilt = free ? Math.sin(effF * tiltFreq + seed * 1.9) * tiltAmp : 0;
  const beatTilt =
    (active?.tilt ??
      (subMood === "shock" || subMood === "panic" || subMood === "unhinged"
        ? -0.08
        : subMood === "wink" || subMood === "smug"
          ? 0.08
          : subMood === "laugh"
            ? Math.sin(ageF * 0.45) * 0.07
            : 0)) + organicTilt;

  // Anger step 3 head pop (+8%), peak rage pop (+12%), or subtle 3-frame cartoon settle pop on fresh expression entry!
  const freshPop = active && ageF < 3 && prev && prev.mood !== active.mood ? 1 + 0.035 * (1 - ageF / 3) : 1.0;
  const headPop =
    subMood === "rage_peak" || subMood === "glow_rage"
      ? 1.0 + 0.12 * Math.min(1, (ageF + 1) / 3)
      : subMood === "angry" && ageF >= 30 && ageF < 65
        ? 1.0 + 0.08 * Math.min(1, (ageF - 29) / 3)
        : freshPop;

  const face: Partial<Face> = {
    featureScale: opts.role === "lead" ? 1.19 : 1.14,
    ...(opts.baseFace ?? {}),
    ...core,
    ...(anticipateBrows ?? {}),
    ...microEyeAsym,
    ...personalitySweat,
    ...(organicLook ? { look: organicLook } : {}),
    ...(microMouthTilt !== undefined ? { mouthTilt: microMouthTilt } : {}),
    ...(active?.look ? { look: active.look } : {}),
    ...(active?.sweat !== undefined ? { sweat: active.sweat } : {}),
    ...(patchVal !== undefined ? { patch: { p: patchVal } } : {}),
    ...(talk ?? {}),
    blink: passingBlink || isLooseBlink ? 1 : 0,
  };

  return { face, headTilt: beatTilt, headScale: headPop };
}

/** One big exaggeration curve per video (acting_and_poses.md §5): stillness -> 1-2f ignition -> hold (no blink) -> 1f anticlimax. */
export function evalBigExaggeration(
  frame: number,
  peakWordF: number,
  opts: { stillF?: number; holdF?: number } = {}
): { phase: "none" | "still" | "ignite" | "hold" | "drop"; intensity: number; allowBlink: boolean } {
  const stillF = opts.stillF ?? 9;
  const holdF = opts.holdF ?? 30;
  const ig0 = peakWordF - 2;
  if (frame >= ig0 - stillF && frame < ig0) return { phase: "still", intensity: 0, allowBlink: false };
  if (frame >= ig0 && frame < peakWordF) return { phase: "ignite", intensity: (frame - ig0 + 1) / 2, allowBlink: false };
  if (frame >= peakWordF && frame < peakWordF + holdF) return { phase: "hold", intensity: 1.0, allowBlink: false };
  if (frame === peakWordF + holdF) return { phase: "drop", intensity: 0, allowBlink: true };
  return { phase: "none", intensity: 0, allowBlink: true };
}

/** Phased big-emotion transition (character_techniques.md §4): brows f0-f3, eyes inside 4f blink f2-f6, mouth f4-f8. */
export function evalPhasedFaceSwap(
  from: Partial<Face>,
  to: Partial<Face>,
  frame: number,
  f0: number
): Partial<Face> {
  const df = frame - f0;
  if (df < 0) return from;
  if (df >= 8) return to;
  return {
    ...from,
    brows: df >= 2 ? to.brows : from.brows,
    eyes: df >= 4 ? to.eyes : from.eyes,
    blink: df >= 2 && df < 6 ? 1 : to.blink ?? 0,
    mouth: df >= 6 ? to.mouth : from.mouth,
  };
}

/** Pick an expressive, physically matched @RicksClips3000 body clip for any acting mood beat. */
export function evalAutoBodyClip(
  mood: ActingBeatMood,
  opts: { speaking?: boolean; seed?: number } = {}
): import("../../../kit/assets/animation").ProceduralClipName {
  if (opts.speaking && (mood === "explain" || mood === "neutral")) return "point_explain";
  switch (mood) {
    case "smug": return (opts.seed ?? 0) % 2 === 0 ? "arms_crossed_smug" : "chat_speak";
    case "explain": return "point_explain";
    case "shock": return "shock";
    case "panic": return "panic_run";
    case "angry": return "angry_rant";
    case "contempt": return "arms_crossed_smug";
    case "laugh": return "laugh";
    case "cry_laugh": return "laugh";
    case "happy": return (opts.seed ?? 0) % 2 === 0 ? "celebrate_dance" : "cheer_jump";
    case "wink": return "wave_hi";
    case "thinking": return "shrug_confused";
    case "bugged": return "recoil_hit";
    case "dizzy": return "cower_duck";
    case "ko": return "recoil_hit";
    case "skeptical": return "arms_crossed_smug";
    case "evil_grin": return "inspect_lean";
    case "whistle": return "idle_chill";
    case "blush_embarrassed": return "facepalm";
    case "rage_peak": return "angry_rant";
    case "sus": return "inspect_lean";
    case "glow_rage": return "angry_rant";
    case "glow_focus": return "arms_crossed_smug";
    case "happy_eyes": return "wave_hi";
    case "eye_roll": return "shrug_confused";
    case "unhinged": return "shock";
    case "dazed_floor": return "fall_splat";
    default: return opts.speaking ? "chat_speak" : "nod_agree";
  }
}

/**
 * Studio v8.2 Narration-Synced Action Choreography Evaluator:
 * Fuses spoken narration beats directly into active, varied physical actions + moods + gaze targets
 * so characters NEVER stand frozen or repeat one stiff idle across multiple sentences!
 */
export interface NarrationActionCue {
  f0: number;
  clip: import("../../../kit/assets/animation").ProceduralClipName;
  mood: ActingBeatMood;
  speaking?: boolean;
  lookAt?: [number, number, number];
  yaw?: number;
  /** Optional 2-4f snappy lean impulse [leanX, leanZ] right at clause entry! */
  lean?: [number, number];
}

/**
 * Studio v9.0 Cartoon Anticipation + Spring Overshoot/Settle Easing (Disney 12 Principles!):
 * Replaces flat linear clip blends with a crisp 1-2f anticipation pull-back (-0.08), snappy acceleration,
 * elastic overshoot (+1.12) & smooth settle (1.0) so EVERY pose transition feels cartoon-fluid!
 */
export function evalSpringClipBlend(localCueF: number, blendFrames = 7): number {
  const dur = Math.max(2, blendFrames);
  const u = Math.max(0, Math.min(1, localCueF / dur));
  if (u >= 1) return 1;
  // Brief anticipation dip in first ~18%, then damped spring overshoot peaking at ~1.12!
  if (u < 0.18) {
    return -0.075 * Math.sin((u / 0.18) * Math.PI);
  }
  const s = (u - 0.18) / 0.82;
  const c4 = (2 * Math.PI) / 1.35;
  return 1 - Math.pow(2, -7.2 * s) * Math.cos(s * c4) + 0.06 * Math.sin(s * Math.PI);
}

const HIGH_ENERGY_SMEAR_CLIPS = new Set<string>([
  "panic_run", "pull_tug", "recoil_hit", "slip_flail_arc", "throw_windup", "hammer_slam", "sword_slash", "shock", "cheer_jump",
]);

export function evalNarrationChoreography(
  frame: number,
  cues: NarrationActionCue[],
  fallback?: { clip?: import("../../../kit/assets/animation").ProceduralClipName; mood?: ActingBeatMood; yaw?: number; blendFrames?: number }
): {
  clip: import("../../../kit/assets/animation").ProceduralClipName;
  prevClip?: import("../../../kit/assets/animation").ProceduralClipName;
  clipBlendT: number;
  /** Studio v9.0 automatic 2.5D cartoon motion smear strength (0..1) on rapid transitions & high-energy clips! */
  motionSmear: number;
  mood: ActingBeatMood;
  speaking: boolean;
  lookAt?: [number, number, number];
  yaw?: number;
  lean: [number, number];
  localCueF: number;
  beats: ActingBeat[];
} {
  const sorted = [...cues].sort((a, b) => a.f0 - b.f0);
  let activeIdx = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (frame >= sorted[i].f0) activeIdx = i;
  }
  const active = sorted[activeIdx];
  const prev = activeIdx > 0 ? sorted[activeIdx - 1] : undefined;
  const beats: ActingBeat[] = sorted.map((c) => ({ f0: c.f0, mood: c.mood }));
  if (!active) {
    return {
      clip: fallback?.clip ?? "point_explain",
      clipBlendT: 1,
      motionSmear: 0,
      mood: fallback?.mood ?? "explain",
      speaking: false,
      yaw: fallback?.yaw,
      lean: [0, 0],
      localCueF: frame,
      beats,
    };
  }
  const localCueF = Math.max(0, frame - active.f0);
  const blendF = Math.max(2, fallback?.blendFrames ?? 7);
  const switching = Boolean(prev && prev.clip !== active.clip);
  const clipBlendT = switching ? evalSpringClipBlend(localCueF, blendF) : 1;
  // Auto cartoon smear on crisp pose entry snaps (f1..f4) OR during active high-energy clips!
  const snapSmear = switching && localCueF >= 1 && localCueF <= 4 ? 0.65 * (1 - localCueF / 5) : 0;
  const clipSmear = HIGH_ENERGY_SMEAR_CLIPS.has(active.clip) ? 0.52 : 0;
  const motionSmear = Math.min(0.92, Math.max(snapSmear, clipSmear));
  const settle = evalSpringClipBlend(localCueF, 6);
  const prevLean = prev?.lean ?? [0, 0];
  const baseLean = active.lean ?? [0, 0];
  return {
    clip: active.clip,
    prevClip: switching && localCueF < blendF ? prev!.clip : undefined,
    clipBlendT,
    motionSmear,
    mood: active.mood,
    speaking: Boolean(active.speaking),
    lookAt: active.lookAt,
    yaw: active.yaw ?? fallback?.yaw,
    lean: [
      prevLean[0] + (baseLean[0] - prevLean[0]) * settle,
      prevLean[1] + (baseLean[1] - prevLean[1]) * settle,
    ],
    localCueF,
    beats,
  };
}

export type SquashStretchMode = "impact_squish" | "jump_stretch" | "shock_pop" | "snappy_settle";

/**
 * Studio v8.4 Elastic Cartoon Squash-and-Stretch Impulse (@RicksClips3000 & SegmentZero Snappy Timing!):
 * Returns volume-preserving `[sqx, sqy]` for `pose.head.squash` on crashes, jumps, shock gasps & clause entries
 * so characters feel elastic, snappy & alive — NEVER stiff plastic mannequins!
 */
export function evalSquashStretch(
  frame: number,
  triggerF: number,
  mode: SquashStretchMode = "snappy_settle"
): [number, number] {
  const df = frame - triggerF;
  if (df < 0 || df > 14) return [1, 1];
  const damp = Math.exp(-df * 0.28);
  if (mode === "impact_squish") {
    const w = Math.cos(df * 0.95) * damp;
    return [1 + 0.24 * w, Math.max(0.76, 1 - 0.22 * w)];
  }
  if (mode === "jump_stretch") {
    const w = Math.sin(Math.min(Math.PI, df * 0.45)) * damp;
    return [Math.max(0.84, 1 - 0.14 * w), 1 + 0.18 * w];
  }
  if (mode === "shock_pop") {
    const w = Math.sin(df * 0.85) * damp;
    return [1 + 0.14 * w, 1 + 0.16 * Math.abs(w)];
  }
  // snappy_settle: crisp 3-frame micro-pop on clause/pose transition
  const w = Math.cos(df * 1.1) * Math.exp(-df * 0.45);
  return [1 + 0.06 * w, 1 - 0.05 * w];
}
