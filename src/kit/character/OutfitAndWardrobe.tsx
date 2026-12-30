// Step 3.3 (Upgraded): @RicksClips3000 Cross-Era Modular Wardrobe with Painted Shading & #321D26 Ink Shells.
// Eliminates boxy un-inked slabs so every outfit harmonizes 1:1 with docs/example_still.jpg & character_sheet.md.
import React, { useLayoutEffect } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env, type Style3 } from "../../../kit/character/build";
import { applySiteLight, INK, inkMat, paintMat } from "../../../kit/character/paint";
import { ANIM_CLIPS, type ProceduralClipName } from "../../../kit/assets/animation";
import { ROLE_PRESETS, type RoleId } from "../../../kit/character/presets";
import type { Face, HandPose, Joints, Pose3 } from "../../../kit/character/skeleton";
import { bevelBox } from "../../../kit/world/clutter";
import type { CharacterPersonality } from "./ActingTimeline";
import type { GroundedLocomotionResult } from "../physics/LocomotionAndCollision";

export const D_SCALE = 0.45;
export const m2D = (m: number) => m / D_SCALE;

export type WardrobeId =
  | "knight_armor"
  | "pirate_captain"
  | "royal_monarch"
  | "traditional_merchant"
  | "police_tactical"
  | "military_soldier"
  | "doctor_medic"
  | "casual_modern"
  | "astronaut_eva"
  | "cyberpunk_runner"
  | "airline_pilot"
  | "flight_attendant"
  | "rail_engineer"
  | "station_master"
  | "casual_commuter"
  | "mall_visitor"
  | "mall_security"
  | "hvac_engineer"
  | "road_engineer"
  | "city_biker"
  | "elder_engineer"
  | "elder_grandma"
  | "kid_yellow_jacket"
  | "female_reporter"
  | "tv_cameraman"
  | "boss_ceo"
  | "curly_spotter_female"
  | "sheriff_officer"
  | "mechanic_trucker"
  | "office_suit_male"
  | "office_blazer_female"
  | "cafe_barista"
  | "tourist_summer"
  | "winter_passenger";

export interface WardrobePreset {
  id: WardrobeId;
  baseRole: RoleId;
  styleOverrides: Partial<Style3>;
  faceOverrides?: Partial<Face>;
  gear: {
    pauldrons?: { color: string; trim?: string };
    cape?: { color: string; lengthD?: number };
    chestBadge?: { color: string; size?: number };
    tacticalPouches?: { color: string; badgeColor?: string };
    backpack?: { kind: "field" | "plss" | "jetpack"; color: string; glowColor?: string };
    knightCrest?: { color: string };
    stethoscope?: boolean;
    cyberTrim?: { glowColor: string };
    /** Studio v8.6 @RicksClips3000 × @SegmentZero inked 3D neckerchief at collar! */
    neckerchief?: { color: string };
    /** Studio v10.0 @SegmentZero wrapped knit scarf with hanging tail (elder engineer / winter cast!). */
    scarf?: { color: string; stripeColor?: string };
    /** Studio v8.6 @SegmentZero brass/leather engineer goggles perched on hat brim! */
    capGoggles?: { frameColor?: string; lensColor?: string };
    /** Studio v8.6 @SegmentZero rounded cartoon shoes/boots with white soles! */
    shoes?: { color: string; soleColor?: string };
  };
}

const BASE_SKIN_DEFAULTS = {
  stripeA: "#E54826",
  stripeB: "#F9F0E7",
  bandana: "#E13525",
  dots: "#FBEDE6",
  // Studio v15.0 luminous warm-cream face center + soft neutral-warm 3D-ball edge/chin shade (no purple half/half split!)
  skin: "#F9F4EA",
  skinShade: [0.89, 0.86, 0.91] as [number, number, number],
  headScale: 1.12,
};

export const WARDROBE_PRESETS: Record<WardrobeId, WardrobePreset> = {
  knight_armor: {
    id: "knight_armor",
    baseRole: "worker",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 1.0,
      clothes: [
        { t: "plain", color: "#cbd5e1" },
        { t: "band", s0: 0.24, s1: 0.36, color: "#7f1d1d" },
        { t: "panel", s0: 0.42, s1: 1.02, a: 0.56, color: "#e2e8f0" },
        { t: "buttons", ang: 0, s0: 0.58, s1: 0.88, n: 2, r: 0.045, color: "#dc2626" },
      ],
      hat: { t: "helmet", color: "#cbd5e1", stripe: "#b91c1c", visor: "#334155" },
      hair: undefined,
    },
    faceOverrides: { eyes: "moon", lid: 0.35, brows: { ang: -0.26, height: 0 }, mouth: "grimace", featureScale: 1.06 },
    gear: {
      pauldrons: { color: "#e2e8f0", trim: "#f59e0b" },
      cape: { color: "#dc2626", lengthD: 1.2 },
      knightCrest: { color: "#dc2626" },
    },
  },
  pirate_captain: {
    id: "pirate_captain",
    baseRole: "driver",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 0.98,
      clothes: [
        { t: "plain", color: "#164ba8" },
        { t: "open", s0: 0.32, s1: 1.24, a0: 0.08, a1: 0.26, inner: "#f8fafc" },
        { t: "band", s0: 0.24, s1: 0.39, color: "#dc2626" },
        { t: "buttons", ang: 0.32, s0: 0.5, s1: 0.94, n: 4, r: 0.04, color: "#fbbf24" },
      ],
      hat: { t: "tricorn", color: "#1c2d6e", trim: "#f5b82e" },
      coatTail: { color: "#164ba8", lining: "#0e2963", length: 0.65 },
      earring: { side: -1, color: "#fbbf24" },
      hair: undefined,
    },
    faceOverrides: { eyes: "moon", lid: 0.42, mouth: "smirk", brows: { ang: -0.18, height: 0 }, patch: { p: -1 }, featureScale: 1.06 },
    gear: {},
  },
  royal_monarch: {
    id: "royal_monarch",
    baseRole: "rich_boss",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 1.04,
      clothes: [
        { t: "plain", color: "#6d28d9" },
        { t: "open", s0: 0.28, s1: 1.26, a0: 0.07, a1: 0.24, inner: "#f5b82e" },
        { t: "band", s0: 0.3, s1: 0.42, color: "#fbbf24" },
      ],
      hat: { t: "crown", color: "#f5b82e", gem: "#ef4444" },
      coatTail: { color: "#5b21b6", lining: "#fef3c7", length: 0.72 },
      hair: undefined,
    },
    faceOverrides: { eyes: "moon", lid: 0.45, mouth: "smug_grin", brows: { ang: 0.14, height: 0.06 }, featureScale: 1.06 },
    gear: {
      pauldrons: { color: "#f5b82e", trim: "#fef3c7" },
      cape: { color: "#b91c1c", lengthD: 1.32 },
    },
  },
  traditional_merchant: {
    id: "traditional_merchant",
    baseRole: "citizen_teal",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 0.96,
      clothes: [
        { t: "plain", color: "#0d9488" },
        { t: "band", s0: 0.26, s1: 0.42, color: "#dc2626" },
        { t: "panel", s0: 0.48, s1: 1.05, a: 0.36, color: "#f59e0b" },
      ],
      hat: { t: "straw", color: "#f2c968", band: "#dc2626" },
      hair: undefined,
    },
    faceOverrides: { eyes: "O", mouth: "open_smile", brows: { ang: 0.12, height: 0.04 }, featureScale: 1.04 },
    gear: {},
  },
  police_tactical: {
    id: "police_tactical",
    baseRole: "police_chief",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 1.0,
      clothes: [
        { t: "plain", color: "#164ba8" },
        { t: "open", s0: 0.78, s1: 1.28, a0: 0.06, a1: 0.24, inner: "#dce6f8" },
        { t: "band", s0: 0.25, s1: 0.39, color: "#1e1b24" },
        { t: "buttons", ang: 0.34, s0: 0.56, s1: 0.9, n: 3, r: 0.036, color: "#f2b92e" },
      ],
      hat: { t: "cap", color: "#123980", brim: "#191522", badge: "#f2b92e" },
      mark: { t: "mustache" },
      hair: undefined,
    },
    faceOverrides: { eyes: "moon", lid: 0.48, mouth: "grimace", brows: { ang: -0.22, height: 0 }, featureScale: 1.06 },
    gear: {
      tacticalPouches: { color: "#1e293b", badgeColor: "#f2b92e" },
    },
  },
  military_soldier: {
    id: "military_soldier",
    baseRole: "worker",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 1.0,
      clothes: [
        { t: "plain", color: "#3f6212" },
        { t: "band", s0: 0.26, s1: 0.4, color: "#292524" },
        { t: "panel", s0: 0.44, s1: 0.95, a: 0.6, color: "#57534e" },
      ],
      hat: { t: "helmet", color: "#4d5e3c", stripe: "#84a98c", visor: "#1e293b" },
      hair: undefined,
    },
    faceOverrides: { eyes: "moon", lid: 0.36, mouth: "line", brows: { ang: -0.24, height: 0 }, featureScale: 1.06 },
    gear: {
      tacticalPouches: { color: "#44403c", badgeColor: "#eab308" },
      backpack: { kind: "field", color: "#57534e" },
    },
  },
  doctor_medic: {
    id: "doctor_medic",
    baseRole: "scientist",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 0.96,
      clothes: [
        { t: "plain", color: "#0d9488" },
        { t: "open", s0: 0.24, s1: 1.38, a0: 0.06, a1: 0.24, inner: "#f8fafc" },
      ],
      hat: { t: "beanie", color: "#0f766e", cuff: "#f8fafc" },
      hair: undefined,
    },
    faceOverrides: { eyes: "O", mouth: "open_smile", glasses: "round", featureScale: 1.04 },
    gear: {
      stethoscope: true,
    },
  },
  casual_modern: {
    id: "casual_modern",
    baseRole: "driver",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 0.96,
      clothes: [
        { t: "plain", color: "#e54826" },
        { t: "band", s0: 0.24, s1: 0.34, color: "#1e293b" },
        { t: "open", s0: 0.4, s1: 1.25, a0: 0.06, a1: 0.2, inner: "#fef3c7" },
      ],
      hat: { t: "headphones", color: "#1e293b", accent: "#38bdf8" },
    },
    faceOverrides: { eyes: "moon", lid: 0.4, mouth: "smirk", featureScale: 1.06 },
    gear: {
      backpack: { kind: "field", color: "#2563eb" },
    },
  },
  astronaut_eva: {
    id: "astronaut_eva",
    baseRole: "astronaut",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 1.04,
      clothes: [
        { t: "plain", color: "#f1f5f9" },
        { t: "band", s0: 0.34, s1: 0.45, color: "#ea580c" },
        { t: "band", s0: 0.72, s1: 0.84, color: "#0284c7" },
      ],
      hat: { t: "helmet", color: "#f1f5f9", stripe: "#ea580c", visor: "#f59e0b" },
      hair: undefined,
    },
    faceOverrides: { eyes: "big", mouth: "open_smile", featureScale: 1.04 },
    gear: {
      pauldrons: { color: "#e2e8f0", trim: "#ea580c" },
      backpack: { kind: "plss", color: "#cbd5e1", glowColor: "#38bdf8" },
    },
  },
  cyberpunk_runner: {
    id: "cyberpunk_runner",
    baseRole: "office_worker",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 0.96,
      clothes: [
        { t: "plain", color: "#312e81" },
        { t: "band", s0: 0.7, s1: 0.82, color: "#00e5ff" },
        { t: "open", s0: 0.28, s1: 1.28, a0: 0.08, a1: 0.24, inner: "#ec4899" },
      ],
      hat: { t: "cyber_visor", color: "#1e293b", glow: "#00e5ff" },
    },
    faceOverrides: { eyes: "moon", lid: 0.38, mouth: "smug_grin", featureScale: 1.06 },
    gear: {
      pauldrons: { color: "#1e293b", trim: "#00e5ff" },
      cyberTrim: { glowColor: "#00e5ff" },
    },
  },
  airline_pilot: {
    id: "airline_pilot",
    baseRole: "police_chief",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 0.98,
      clothes: [
        { t: "plain", color: "#0f2247" },
        { t: "open", s0: 0.42, s1: 1.28, a0: 0.08, a1: 0.24, inner: "#f8fafc" },
        { t: "band", s0: 0.25, s1: 0.36, color: "#09152e" },
        { t: "buttons", ang: 0.26, s0: 0.56, s1: 0.92, n: 3, r: 0.036, color: "#f5b82e" },
      ],
      hat: { t: "cap", color: "#0f2247", brim: "#18121e", badge: "#f5b82e" },
      mark: { t: "mustache" },
      hair: undefined,
    },
    faceOverrides: { eyes: "moon", lid: 0.44, mouth: "smirk", brows: { ang: -0.1, height: 0.02 }, featureScale: 1.05 },
    gear: {
      chestBadge: { color: "#f5b82e", size: 0.08 },
    },
  },
  flight_attendant: {
    id: "flight_attendant",
    baseRole: "citizen_teal",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 0.94,
      clothes: [
        { t: "plain", color: "#c81e2f" },
        { t: "open", s0: 0.44, s1: 1.24, a0: 0.08, a1: 0.22, inner: "#fef3c7" },
        { t: "band", s0: 0.26, s1: 0.36, color: "#0f2247" },
      ],
      hat: { t: "beanie", color: "#0f2247", cuff: "#f5b82e" },
      hair: undefined,
    },
    faceOverrides: { eyes: "O", mouth: "open_smile", brows: { ang: 0.14, height: 0.05 }, featureScale: 1.05 },
    gear: {
      chestBadge: { color: "#f5b82e", size: 0.07 },
    },
  },
  rail_engineer: {
    id: "rail_engineer",
    baseRole: "construction",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 1.0,
      whiteHands: true,
      clothes: [
        { t: "stripes", a: "#2563eb", b: "#e2e8f0" },
        { t: "panel", s0: 0.14, s1: 0.96, a: 0.56, color: "#1d4ed8" },
        { t: "band", s0: 0.28, s1: 0.39, color: "#92400e" },
        { t: "buttons", ang: 0.28, s0: 0.72, s1: 0.88, n: 2, r: 0.042, color: "#facc15" },
      ],
      hat: { t: "cap", color: "#2563eb", brim: "#1e3a8a", badge: "#facc15" },
      mark: { t: "mustache" },
      hair: undefined,
    },
    faceOverrides: { eyes: "O", mouth: "smug_grin", brows: { ang: -0.14, height: 0.02 }, featureScale: 1.08 },
    gear: {
      neckerchief: { color: "#dc2626" },
      capGoggles: { frameColor: "#b45309", lensColor: "#7dd3fc" },
      shoes: { color: "#6b3e26", soleColor: "#f8fafc" },
    },
  },
  station_master: {
    id: "station_master",
    baseRole: "police_chief",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 1.02,
      whiteHands: true,
      clothes: [
        { t: "plain", color: "#172554" },
        { t: "open", s0: 0.42, s1: 1.26, a0: 0.07, a1: 0.22, inner: "#f8fafc" },
        { t: "band", s0: 0.25, s1: 0.36, color: "#c2410c" },
        { t: "buttons", ang: 0.28, s0: 0.54, s1: 0.92, n: 3, r: 0.038, color: "#facc15" },
      ],
      hat: { t: "cap", color: "#172554", brim: "#18121e", badge: "#facc15" },
      mark: { t: "mustache" },
      hair: undefined,
    },
    faceOverrides: { eyes: "O", mouth: "laugh", brows: { ang: -0.14, height: 0.02 }, featureScale: 1.08 },
    gear: {
      chestBadge: { color: "#facc15", size: 0.08 },
      neckerchief: { color: "#f59e0b" },
      shoes: { color: "#27272a", soleColor: "#e2e8f0" },
    },
  },
  casual_commuter: {
    id: "casual_commuter",
    baseRole: "student",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 0.96,
      whiteHands: true,
      clothes: [
        { t: "stripes", a: "#0d9488", b: "#f8fafc" },
        { t: "band", s0: 0.22, s1: 0.32, color: "#1e293b" },
      ],
      hat: { t: "beanie", color: "#dc2626", cuff: "#facc15" },
      hair: undefined,
    },
    faceOverrides: { eyes: "O", mouth: "open_smile", featureScale: 1.08 },
    gear: {
      backpack: { kind: "field", color: "#1d4ed8" },
      shoes: { color: "#dc2626", soleColor: "#ffffff" },
    },
  },
  mall_visitor: {
    id: "mall_visitor",
    baseRole: "student",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 0.96,
      clothes: [
        { t: "plain", color: "#ef4444" },
        { t: "open", s0: 0.25, s1: 1.24, a0: 0.08, a1: 0.2, inner: "#fef9c3" },
        { t: "band", s0: 0.22, s1: 0.34, color: "#1e293b" },
      ],
      hat: { t: "cap", color: "#facc15", brim: "#18121e", back: true },
      hair: undefined,
    },
    faceOverrides: { eyes: "moon", lid: 0.44, mouth: "smug_grin", featureScale: 1.08 },
    gear: {},
  },
  mall_security: {
    id: "mall_security",
    baseRole: "police_chief",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 1.04,
      clothes: [
        { t: "plain", color: "#1e3a8a" },
        { t: "band", s0: 0.24, s1: 0.36, color: "#0f172a" },
        { t: "buttons", ang: 0.22, s0: 0.56, s1: 0.94, n: 3, r: 0.036, color: "#e2e8f0" },
      ],
      hat: { t: "cap", color: "#0f172a", brim: "#18121e", badge: "#38bdf8" },
      hair: undefined,
    },
    faceOverrides: { eyes: "chill", mouth: "line", featureScale: 1.06 },
    gear: {
      chestBadge: { color: "#38bdf8", size: 0.075 },
    },
  },
  hvac_engineer: {
    id: "hvac_engineer",
    baseRole: "worker",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 1.0,
      clothes: [
        { t: "plain", color: "#0284c7" },
        { t: "band", s0: 0.32, s1: 0.44, color: "#f8fafc" },
        { t: "band", s0: 0.72, s1: 0.82, color: "#38bdf8" },
      ],
      hat: { t: "helmet", color: "#f8fafc", stripe: "#0284c7", visor: "#38bdf8" },
      hair: undefined,
    },
    faceOverrides: { eyes: "happy_carrot", mouth: "open_smile", featureScale: 1.08 },
    gear: {
      tacticalPouches: { color: "#1e293b", badgeColor: "#38bdf8" },
    },
  },
  road_engineer: {
    id: "road_engineer",
    baseRole: "construction",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 1.0,
      clothes: [
        { t: "plain", color: "#f97316" },
        { t: "band", s0: 0.28, s1: 0.4, color: "#e2e8f0" },
        { t: "band", s0: 0.68, s1: 0.78, color: "#e2e8f0" },
        { t: "open", s0: 0.42, s1: 1.24, a0: 0.08, a1: 0.22, inner: "#1e3a8a" },
      ],
      hat: { t: "hardhat", color: "#facc15", stripe: "#eab308" },
      mark: { t: "mustache" },
      hair: undefined,
    },
    faceOverrides: { eyes: "moon", lid: 0.4, mouth: "open_smile", featureScale: 1.08 },
    gear: {
      tacticalPouches: { color: "#1e293b", badgeColor: "#facc15" },
      shoes: { color: "#221e26", soleColor: "#141118" },
    },
  },
  city_biker: {
    id: "city_biker",
    baseRole: "driver",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      width: 0.98,
      clothes: [
        { t: "plain", color: "#15803d" },
        { t: "open", s0: 0.3, s1: 1.25, a0: 0.08, a1: 0.22, inner: "#18181b" },
        { t: "band", s0: 0.24, s1: 0.34, color: "#facc15" },
      ],
      hat: { t: "helmet", color: "#16a34a", stripe: "#f8fafc", visor: "#1e293b" },
      hair: undefined,
    },
    faceOverrides: { eyes: "moon", lid: 0.44, mouth: "smug_grin", featureScale: 1.08 },
    gear: {
      backpack: { kind: "field", color: "#18181b" },
    },
  },
  // ==================== STUDIO v10.0 DIVERSE LIVING CAST (@RicksClips3000 × @SegmentZero × @BackwardsBrillianceTV) ====================
  elder_engineer: {
    id: "elder_engineer",
    baseRole: "professor",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      size: 1.03,
      width: 1.04,
      whiteHands: true,
      clothes: [
        { t: "plain", color: "#1e3a5f" },
        { t: "open", s0: 0.34, s1: 1.28, a0: 0.07, a1: 0.22, inner: "#f1f5f9" },
        { t: "buttons", ang: 0.24, s0: 0.52, s1: 0.9, n: 3, r: 0.036, color: "#cbd5e1" },
      ],
      hat: null,
      hair: { color: "#e2e8f0", theta: 0.88, amp: 0.1, spikes: 6, tufts: 4, vol: 0.09 },
      mark: { t: "full_beard", color: "#e2e8f0" },
    },
    faceOverrides: { eyes: "O", mouth: "smile", glasses: "round", featureScale: 1.12 },
    gear: {
      scarf: { color: "#ea580c", stripeColor: "#fde047" },
      shoes: { color: "#451a03", soleColor: "#e2e8f0" },
    },
  },
  elder_grandma: {
    id: "elder_grandma",
    baseRole: "citizen_teal",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      size: 0.92,
      width: 1.02,
      whiteHands: true,
      clothes: [
        { t: "plain", color: "#7e22ce" },
        { t: "open", s0: 0.28, s1: 1.25, a0: 0.07, a1: 0.2, inner: "#f3e8ff" },
        { t: "band", s0: 0.04, s1: 0.32, color: "#581c87" },
      ],
      hat: { t: "hair_bun", color: "#cbd5e1", pinColor: "#c084fc" },
      hair: { color: "#cbd5e1", theta: 0.85, vol: 0.05 },
    },
    faceOverrides: { eyes: "O", mouth: "smile", glasses: "round", blush: 0.45, featureScale: 1.1 },
    gear: {
      shoes: { color: "#581c87", soleColor: "#f8fafc" },
    },
  },
  kid_yellow_jacket: {
    id: "kid_yellow_jacket",
    baseRole: "student",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      size: 0.72,
      width: 0.92,
      headScale: 1.04,
      whiteHands: true,
      clothes: [
        { t: "plain", color: "#facc15" },
        { t: "band", s0: 0.22, s1: 0.34, color: "#2563eb" },
        { t: "buttons", ang: 0, s0: 0.48, s1: 0.86, n: 3, r: 0.04, color: "#1e293b" },
      ],
      hat: null,
      hair: { color: "#5c3a21", theta: 0.92, amp: 0.14, spikes: 7, tufts: 4, vol: 0.05 },
    },
    faceOverrides: { eyes: "big", mouth: "open_smile", blush: 0.5, featureScale: 1.15 },
    gear: {
      backpack: { kind: "field", color: "#ef4444" },
      shoes: { color: "#2563eb", soleColor: "#ffffff" },
    },
  },
  female_reporter: {
    id: "female_reporter",
    baseRole: "news_anchor",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      size: 0.96,
      width: 0.93,
      whiteHands: true,
      clothes: [
        { t: "plain", color: "#0f766e" },
        { t: "open", s0: 0.36, s1: 1.28, a0: 0.06, a1: 0.2, inner: "#f8fafc" },
        { t: "buttons", ang: 0.22, s0: 0.5, s1: 0.86, n: 2, r: 0.032, color: "#facc15" },
      ],
      hat: null,
      hair: { color: "#1c1917", theta: 0.84, vol: 0.04 },
      ponytail: { color: "#1c1917", band: "#14b8a6", length: 0.52 },
      earring: { side: -1, color: "#facc15" },
    },
    faceOverrides: { eyes: "big", mouth: "open_smile", blush: 0.32, featureScale: 1.12 },
    gear: {
      chestBadge: { color: "#facc15", size: 0.065 },
      shoes: { color: "#1e293b", soleColor: "#f8fafc" },
    },
  },
  tv_cameraman: {
    id: "tv_cameraman",
    baseRole: "courier",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      size: 1.02,
      width: 1.04,
      whiteHands: true,
      clothes: [
        { t: "plain", color: "#3f6212" },
        { t: "band", s0: 0.26, s1: 0.38, color: "#1c1917" },
        { t: "panel", s0: 0.44, s1: 1.0, a: 0.52, color: "#334155" },
      ],
      hat: { t: "cap", color: "#1e293b", brim: "#0f172a", back: true },
      mark: { t: "stubble" },
    },
    faceOverrides: { eyes: "moon", lid: 0.36, mouth: "line", featureScale: 1.08 },
    gear: {
      tacticalPouches: { color: "#1e293b", badgeColor: "#ef4444" },
      shoes: { color: "#27272a", soleColor: "#d6d3d1" },
    },
  },
  boss_ceo: {
    id: "boss_ceo",
    baseRole: "rich_boss",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      size: 1.06,
      width: 1.15,
      whiteHands: true,
      clothes: [
        { t: "plain", color: "#1e293b" },
        { t: "open", s0: 0.36, s1: 1.28, a0: 0.07, a1: 0.24, inner: "#f8fafc" },
        { t: "tail", ang: 0.0, s0: 0.5, s1: 1.05, width: 0.14, color: "#dc2626" },
      ],
      hat: null,
      hair: { color: "#94a3b8", theta: 0.84, amp: 0.06, spikes: 4, vol: 0.05 },
      mark: { t: "mustache" },
    },
    faceOverrides: { eyes: "moon", lid: 0.42, mouth: "smug_grin", brows: { ang: -0.18, height: 0.03 }, featureScale: 1.12 },
    gear: {
      chestBadge: { color: "#facc15", size: 0.065 },
      shoes: { color: "#18181b", soleColor: "#475569" },
    },
  },
  curly_spotter_female: {
    id: "curly_spotter_female",
    baseRole: "artist",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      size: 0.95,
      width: 0.94,
      whiteHands: true,
      clothes: [
        { t: "plain", color: "#0d9488" },
        { t: "panel", s0: 0.14, s1: 0.96, a: 0.62, color: "#d97706" },
        { t: "band", s0: 0.05, s1: 0.26, color: "#1e3a5f" },
      ],
      hat: { t: "curly_puff", color: "#c2410c", pencil: true },
      hair: { color: "#c2410c", theta: 0.88, vol: 0.08 },
    },
    faceOverrides: { eyes: "O", mouth: "open_smile", glasses: "round", blush: 0.36, featureScale: 1.1 },
    gear: {
      shoes: { color: "#78350f", soleColor: "#fef3c7" },
    },
  },
  sheriff_officer: {
    id: "sheriff_officer",
    baseRole: "police_chief",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      size: 1.04,
      width: 1.06,
      whiteHands: true,
      clothes: [
        { t: "plain", color: "#b08956" },
        { t: "open", s0: 0.74, s1: 1.24, a0: 0.06, a1: 0.22, inner: "#78350f" },
        { t: "band", s0: 0.24, s1: 0.36, color: "#422006" },
        { t: "buttons", ang: 0.3, s0: 0.56, s1: 0.9, n: 3, r: 0.036, color: "#facc15" },
      ],
      hat: { t: "sheriff", color: "#a17548", band: "#422006", shades: true },
      mark: { t: "mustache" },
    },
    faceOverrides: { eyes: "moon", lid: 0.44, mouth: "grimace", brows: { ang: -0.2, height: 0.01 }, featureScale: 1.1 },
    gear: {
      chestBadge: { color: "#facc15", size: 0.08 },
      shoes: { color: "#422006", soleColor: "#1c1917" },
    },
  },
  mechanic_trucker: {
    id: "mechanic_trucker",
    baseRole: "mechanic",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      size: 1.02,
      width: 1.05,
      whiteHands: true,
      clothes: [
        { t: "plain", color: "#0f766e" },
        { t: "open", s0: 0.3, s1: 1.24, a0: 0.08, a1: 0.22, inner: "#f8fafc" },
        { t: "band", s0: 0.24, s1: 0.36, color: "#1e293b" },
      ],
      hat: { t: "cap", color: "#dc2626", brim: "#991b1b", badge: "#ffffff" },
      hair: { color: "#451a03", theta: 0.78, tufts: 2 },
      mark: { t: "stubble" },
    },
    faceOverrides: { eyes: "O", mouth: "smirk", featureScale: 1.1 },
    gear: {
      shoes: { color: "#3f3f46", soleColor: "#e2e8f0" },
    },
  },
  office_suit_male: {
    id: "office_suit_male",
    baseRole: "office_worker",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      size: 1.0,
      width: 0.98,
      whiteHands: true,
      clothes: [
        { t: "plain", color: "#3b82f6" },
        { t: "tail", ang: 0.0, s0: 0.44, s1: 1.04, width: 0.13, color: "#1e3a8a" },
        { t: "band", s0: 0.22, s1: 0.32, color: "#1e293b" },
      ],
      hat: null,
      hair: { color: "#3b2314", theta: 0.9, amp: 0.08, spikes: 4, vol: 0.035 },
    },
    faceOverrides: { eyes: "O", mouth: "line", glasses: "round", featureScale: 1.08 },
    gear: {
      chestBadge: { color: "#f8fafc", size: 0.065 },
      shoes: { color: "#1e293b", soleColor: "#475569" },
    },
  },
  office_blazer_female: {
    id: "office_blazer_female",
    baseRole: "lawyer",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      size: 0.95,
      width: 0.92,
      whiteHands: true,
      clothes: [
        { t: "plain", color: "#9f1239" },
        { t: "open", s0: 0.34, s1: 1.28, a0: 0.07, a1: 0.2, inner: "#fff1f2" },
      ],
      hat: null,
      hair: { color: "#292524", theta: 0.96, vol: 0.05, fall: { phi: 0.65, width: 0.42, length: 0.58 } },
    },
    faceOverrides: { eyes: "O", mouth: "smile", glasses: "cat_eye", blush: 0.3, featureScale: 1.1 },
    gear: {
      shoes: { color: "#4c0519", soleColor: "#fda4af" },
    },
  },
  cafe_barista: {
    id: "cafe_barista",
    baseRole: "barista",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      size: 0.97,
      width: 0.96,
      whiteHands: true,
      clothes: [
        { t: "plain", color: "#f5efe6" },
        { t: "panel", s0: 0.06, s1: 0.94, a: 0.82, color: "#15803d" },
      ],
      hat: { t: "cap", color: "#14532d", brim: "#052e16" },
      hair: { color: "#451a03", theta: 0.72 },
    },
    faceOverrides: { eyes: "O", mouth: "open_smile", blush: 0.32, featureScale: 1.1 },
    gear: {
      shoes: { color: "#1c1917", soleColor: "#f8fafc" },
    },
  },
  tourist_summer: {
    id: "tourist_summer",
    baseRole: "skater",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      size: 1.0,
      width: 1.0,
      whiteHands: true,
      clothes: [
        { t: "stripes", a: "#f97316", b: "#fef08a" },
        { t: "band", s0: 0.16, s1: 0.3, color: "#0284c7" },
      ],
      hat: { t: "sun_hat", color: "#f5d796", band: "#0284c7" },
    },
    faceOverrides: { eyes: "O", mouth: "open_smile", glasses: "sunset", featureScale: 1.1 },
    gear: {
      backpack: { kind: "field", color: "#0ea5e9" },
      shoes: { color: "#f97316", soleColor: "#ffffff" },
    },
  },
  winter_passenger: {
    id: "winter_passenger",
    baseRole: "student",
    styleOverrides: {
      ...BASE_SKIN_DEFAULTS,
      size: 0.97,
      width: 1.02,
      whiteHands: true,
      clothes: [
        { t: "plain", color: "#1d4ed8" },
        { t: "band", s0: 0.56, s1: 0.78, color: "#dc2626" },
        { t: "band", s0: 0.64, s1: 0.7, color: "#f8fafc" },
      ],
      hat: { t: "pom_beanie", color: "#dc2626", cuff: "#f8fafc", pomColor: "#f8fafc" },
    },
    faceOverrides: { eyes: "O", mouth: "smile", glasses: "round", blush: 0.42, featureScale: 1.1 },
    gear: {
      scarf: { color: "#dc2626", stripeColor: "#f8fafc" },
      shoes: { color: "#78350f", soleColor: "#f8fafc" },
    },
  },
};

function makeTorsoBasis(jt: Joints): { origin: THREE.Vector3; right: THREE.Vector3; up: THREE.Vector3; fwd: THREE.Vector3 } {
  const sMid = jt.shoulderL.clone().add(jt.shoulderR).multiplyScalar(0.5);
  const hipsPos = jt.spine(0).p;
  const up = sMid.clone().sub(hipsPos).normalize();
  const fwd = jt.front.clone().addScaledVector(up, -jt.front.dot(up));
  if (fwd.lengthSq() < 1e-5) fwd.set(0, 0, 1);
  else fwd.normalize();
  const orthRight = new THREE.Vector3().crossVectors(up, fwd).normalize();
  return { origin: jt.spine(0.55).p.clone(), right: orthRight, up, fwd };
}

/** Helper adding a painted shape + matching #321D26 BackSide ink outline shell. */
function addInked(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, inkPad = 0.035): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  const hull = new THREE.Mesh(geo, inkMat(INK, THREE.BackSide));
  hull.scale.setScalar(1 + inkPad * 2.2);
  mesh.add(hull);
  parent.add(mesh);
  return mesh;
}

/** Layer slim, ink-outlined, painted 3D wardrobe accents onto a built @RicksClips3000 character. */
export function attachModularOutfit(
  charGroup: THREE.Group,
  wardrobeId: WardrobeId,
  frame = 0,
  lightDir: [number, number, number] = [0.5, 0.7, 0.4]
): THREE.Group {
  const preset = WARDROBE_PRESETS[wardrobeId];
  const jt = charGroup.userData.joints as Joints | undefined;
  if (!jt || !preset) return charGroup;

  const gearGroup = new THREE.Group();
  gearGroup.name = `wardrobe_${wardrobeId}`;
  const basis = makeTorsoBasis(jt);
  const torsoMat = new THREE.Matrix4().makeBasis(basis.right, basis.up, basis.fwd);
  const { gear } = preset;

  const pMat = (color: string) =>
    paintMat({ color, shade: [0.68, 0.62, 0.74], bright: 0.06, rim: 0.14, sheen: 0.35, paint: 0.8, light: lightDir });

  // Compact contoured shoulder pauldrons with ink shell
  if (gear.pauldrons) {
    const capMat = pMat(gear.pauldrons.color);
    const rimMat = pMat(gear.pauldrons.trim ?? gear.pauldrons.color);
    for (const sPos of [jt.shoulderL, jt.shoulderR]) {
      const cap = addInked(gearGroup, new THREE.SphereGeometry(0.18, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), capMat, 0.08);
      cap.position.copy(sPos).addScaledVector(basis.up, 0.04);
      cap.quaternion.setFromRotationMatrix(torsoMat);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 8, 18), rimMat);
      rim.rotation.x = Math.PI / 2;
      cap.add(rim);
    }
  }

  // Compact chest pouches & badge (never obscures the rounded bean silhouette!)
  if (gear.tacticalPouches) {
    const pouchMat = pMat(gear.tacticalPouches.color);
    for (const px of [-0.14, 0, 0.14]) {
      const pouch = addInked(gearGroup, bevelBox(0.1, 0.12, 0.07, 0.02), pouchMat, 0.08);
      pouch.position
        .copy(basis.origin)
        .addScaledVector(basis.right, px)
        .addScaledVector(basis.up, -0.1)
        .addScaledVector(basis.fwd, 0.35);
      pouch.quaternion.setFromRotationMatrix(torsoMat);
    }
    if (gear.tacticalPouches.badgeColor) {
      const badge = addInked(gearGroup, new THREE.CylinderGeometry(0.06, 0.06, 0.03, 10).rotateX(Math.PI / 2), pMat(gear.tacticalPouches.badgeColor), 0.08);
      badge.position
        .copy(basis.origin)
        .addScaledVector(basis.right, -0.15)
        .addScaledVector(basis.up, 0.16)
        .addScaledVector(basis.fwd, 0.36);
      badge.quaternion.setFromRotationMatrix(torsoMat);
    }
  }

  // Flowing rear cape tucked BEHIND shoulders with dark ink rim
  if (gear.cape) {
    const cLen = gear.cape.lengthD ?? 1.15;
    const sway = Math.sin(frame * 0.22) * 0.12;
    const cGeo = new THREE.PlaneGeometry(0.72, cLen, 6, 8);
    const cPos = cGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cPos.count; i++) {
      const vx = cPos.getX(i);
      const vy = cPos.getY(i);
      const dropT = Math.max(0, 0.5 - vy / cLen);
      cPos.setX(i, vx * (0.68 + 0.52 * dropT));
      cPos.setZ(i, -0.1 - dropT * (0.28 + sway * 0.4));
    }
    cGeo.computeVertexNormals();
    const capeMat = paintMat({ color: gear.cape.color, shade: [0.6, 0.5, 0.68], bright: 0.05, rim: 0.12, paint: 0.85, light: lightDir, side: THREE.DoubleSide });
    const cape = new THREE.Mesh(cGeo, capeMat);
    const neckAnchor = jt.shoulderL.clone().add(jt.shoulderR).multiplyScalar(0.5).addScaledVector(basis.fwd, -0.3);
    cape.position.copy(neckAnchor).addScaledVector(basis.up, -cLen * 0.42);
    cape.quaternion.setFromRotationMatrix(torsoMat);
    cape.castShadow = true;
    gearGroup.add(cape);
  }

  // Medical Stethoscope
  if (gear.stethoscope) {
    const neckMid = jt.shoulderL.clone().add(jt.shoulderR).multiplyScalar(0.5).addScaledVector(basis.up, 0.04);
    const pts = [
      neckMid.clone().addScaledVector(basis.right, -0.2).addScaledVector(basis.fwd, 0.22).addScaledVector(basis.up, -0.24),
      neckMid.clone().addScaledVector(basis.right, -0.26).addScaledVector(basis.fwd, 0.1),
      neckMid.clone().addScaledVector(basis.fwd, -0.24),
      neckMid.clone().addScaledVector(basis.right, 0.26).addScaledVector(basis.fwd, 0.1),
      neckMid.clone().addScaledVector(basis.right, 0.18).addScaledVector(basis.fwd, 0.24).addScaledVector(basis.up, -0.3),
    ];
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.03, 8, false),
      inkMat("#242029")
    );
    gearGroup.add(tube);
  }

  // Compact ink-outlined backpack tucked strictly behind spine
  if (gear.backpack) {
    const pack = addInked(gearGroup, bevelBox(0.42, 0.56, 0.22, 0.06), pMat(gear.backpack.color), 0.06);
    pack.position.copy(basis.origin).addScaledVector(basis.up, 0.12).addScaledVector(basis.fwd, -0.38);
    pack.quaternion.setFromRotationMatrix(torsoMat);
    if (gear.backpack.glowColor) {
      const led = new THREE.Mesh(
        bevelBox(0.24, 0.09, 0.05, 0.02),
        new THREE.MeshBasicMaterial({ color: gear.backpack.glowColor, toneMapped: false })
      );
      led.position.copy(pack.position).addScaledVector(basis.fwd, -0.12).addScaledVector(basis.up, 0.1);
      led.quaternion.copy(pack.quaternion);
      gearGroup.add(led);
    }
  }

  // Curved knight helmet crest plume (NOT a rectangular red brick!)
  if (gear.knightCrest) {
    const plume = addInked(
      gearGroup,
      new THREE.TorusGeometry(0.32, 0.075, 10, 18, Math.PI * 0.72),
      pMat(gear.knightCrest.color),
      0.08
    );
    plume.position.copy(jt.head).addScaledVector(jt.headAxis, 0.38);
    plume.quaternion.setFromRotationMatrix(torsoMat);
    plume.rotateY(Math.PI * 0.5);
    plume.rotateZ(0.45);
  }

  // Cyberpunk neon collar ring
  if (gear.cyberTrim) {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.33, 0.028, 8, 24),
      new THREE.MeshBasicMaterial({ color: gear.cyberTrim.glowColor, toneMapped: false })
    );
    collar.position.copy(jt.shoulderL).add(jt.shoulderR).multiplyScalar(0.5).addScaledVector(basis.up, 0.05);
    collar.quaternion.setFromRotationMatrix(torsoMat);
    collar.rotateX(Math.PI / 2);
    gearGroup.add(collar);
  }

  // Studio v8.6 @RicksClips3000 × @SegmentZero Inked 3D Neckerchief (triangle bib + collar band!)
  if (gear.neckerchief) {
    const neckMid = jt.shoulderL.clone().add(jt.shoulderR).multiplyScalar(0.5).addScaledVector(basis.up, 0.06);
    const scarfMat = pMat(gear.neckerchief.color);
    const band = addInked(gearGroup, new THREE.TorusGeometry(0.28, 0.052, 8, 20), scarfMat, 0.06);
    band.position.copy(neckMid);
    band.quaternion.setFromRotationMatrix(torsoMat);
    band.rotateX(Math.PI / 2);
    const bib = addInked(gearGroup, new THREE.ConeGeometry(0.22, 0.34, 4), scarfMat, 0.06);
    bib.position.copy(neckMid).addScaledVector(basis.fwd, 0.28).addScaledVector(basis.up, -0.17);
    bib.quaternion.setFromRotationMatrix(torsoMat);
    bib.rotateX(Math.PI);
    bib.scale.set(1.0, 1.0, 0.35);
  }

  // Studio v10.0 @SegmentZero Wrapped Knit Scarf with hanging striped tail!
  if (gear.scarf) {
    const neckMid = jt.shoulderL.clone().add(jt.shoulderR).multiplyScalar(0.5).addScaledVector(basis.up, 0.06);
    const scMat = pMat(gear.scarf.color);
    const wrap = addInked(gearGroup, new THREE.TorusGeometry(0.31, 0.072, 10, 22), scMat, 0.06);
    wrap.position.copy(neckMid);
    wrap.quaternion.setFromRotationMatrix(torsoMat);
    wrap.rotateX(Math.PI / 2);
    const tail = addInked(gearGroup, bevelBox(0.18, 0.52, 0.08, 0.03), scMat, 0.05);
    tail.position.copy(neckMid).addScaledVector(basis.fwd, 0.28).addScaledVector(basis.right, 0.14).addScaledVector(basis.up, -0.26);
    tail.quaternion.setFromRotationMatrix(torsoMat);
    tail.rotateZ(-0.14);
    if (gear.scarf.stripeColor) {
      const st = new THREE.Mesh(bevelBox(0.19, 0.08, 0.09, 0.015), pMat(gear.scarf.stripeColor));
      st.position.copy(tail.position).addScaledVector(basis.up, -0.14);
      st.quaternion.copy(tail.quaternion);
      gearGroup.add(st);
    }
  }

  // Studio v8.6 @SegmentZero Inked 3D Brass Engineer Goggles perched on cap forehead!
  if (gear.capGoggles) {
    const frameMat = pMat(gear.capGoggles.frameColor ?? "#b45309");
    const lensMat = new THREE.MeshStandardMaterial({ color: gear.capGoggles.lensColor ?? "#7dd3fc", roughness: 0.16, metalness: 0.35 });
    const gogCenter = jt.head.clone().addScaledVector(jt.headAxis, 0.31).addScaledVector(basis.fwd, 0.36);
    for (const sx of [-0.14, 0.14]) {
      const rim = addInked(gearGroup, new THREE.TorusGeometry(0.095, 0.028, 8, 16), frameMat, 0.06);
      rim.position.copy(gogCenter).addScaledVector(basis.right, sx);
      rim.quaternion.setFromRotationMatrix(torsoMat);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.082, 14), lensMat);
      lens.position.copy(rim.position).addScaledVector(basis.fwd, 0.015);
      lens.quaternion.copy(rim.quaternion);
      gearGroup.add(lens);
    }
  }

  // Studio v13.0 Solid Matte Rounded Capsule Boots (ZERO pale-blue/white sole fringe!)
  if (gear.shoes) {
    const shoeMat = paintMat({ color: gear.shoes.color, shade: [0.80, 0.78, 0.82], bright: 0.0, rim: 0.0, sheen: 0.0, paint: 0.0, light: lightDir });
    const soleMat = inkMat("#16121c");
    const footPairs: [THREE.Vector3, THREE.Vector3][] = [
      [jt.ankleL, jt.toeL],
      [jt.ankleR, jt.toeR],
    ];
    for (const [ank, toe] of footPairs) {
      const dir = toe.clone().sub(ank);
      dir.y = 0;
      const len = Math.max(0.24, Math.min(0.32, dir.length() * 1.08));
      if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1);
      else dir.normalize();
      const mid = ank.clone().lerp(toe, 0.48);
      const footBottomY = Math.min(ank.y, toe.y) - 0.015;
      const yawF = Math.atan2(dir.x, dir.z);
      const bootR = 0.095;
      const upper = addInked(gearGroup, new THREE.CapsuleGeometry(bootR, len * 0.55, 8, 16).rotateX(Math.PI * 0.5), shoeMat, 0.065);
      upper.position.set(mid.x, footBottomY + bootR * 0.82, mid.z);
      upper.rotation.y = yawF;
      upper.scale.set(0.95, 0.78, 1.0);
      // Slim matte dark charcoal sole tucked flush under boot (zero white/blue rim!)
      const sole = new THREE.Mesh(new THREE.CapsuleGeometry(bootR * 0.90, len * 0.52, 4, 12).rotateX(Math.PI * 0.5), soleMat);
      sole.position.set(mid.x, footBottomY + 0.020, mid.z);
      sole.rotation.y = yawF;
      sole.scale.set(0.94, 0.22, 0.96);
      gearGroup.add(sole);
    }
  }

  charGroup.add(gearGroup);
  return charGroup;
}

/** Build a complete @RicksClips3000 character with full 360° camera-tracking, 3D lookAt, pitch & cast shadows! */
export function buildWardrobeCharacter(opts: {
  wardrobe: WardrobeId;
  x: number;
  y?: number;
  z: number;
  yaw: number;
  clip: ProceduralClipName;
  /** Studio v8.8/v9.0 smooth spring-overshoot clip crossfade source (anticipation -> elastic settle!). */
  prevClip?: ProceduralClipName;
  clipBlendT?: number;
  /** Studio v9.0 2.5D cartoon motion smear / ghosting on rapid arm & body swings (`0..1` or object)! */
  motionSmear?: number | { side?: "R" | "L" | "both"; strength: number; sweepDir?: [number, number, number] };
  frame: number;
  fps?: number;
  seed?: number;
  env: Env;
  /** Optional 1-frame @RicksClips3000 face override (word-anchored emotion swap, lip-sync, eyepatch slide, blink, sweat, anger). */
  face?: Partial<Face>;
  /** Optional head tilt override (radians) for stressed words & double-takes. */
  headTilt?: number;
  /** Optional absolute or relative head yaw override (radians). */
  headTurn?: number;
  /** Optional vertical head look pitch (radians, + = looking up, - = looking down). */
  headPitch?: number;
  /**
   * Auto-turn head smoothly toward camera (0..1 or boolean; e.g. 0.72 lets a side-walking body glance 3/4 at the camera!).
   * Set false/0 for true rear/back-of-head OTS shots!
   */
  faceCamera?: boolean | number;
  /**
   * World-space 3D point [tx, ty, tz] (in metres) that this character's head & pupils actively look toward across 360°!
   */
  lookAt?: [number, number, number];
  /** Optional lean override ([x, z] radians) for dynamic acting beats. */
  lean?: [number, number];
  /** Optional head pop multiplier (e.g. 1.08 on anger step 3 per acting_and_poses.md §4). */
  headPop?: number;
  /** Optional head squash-and-stretch `[sx, sy]` (e.g. `[1.26, 0.74]` on hard ground impact!). */
  squash?: [number, number];
  /**
   * Studio v7.8 True Planted-Foot World Locomotion result (`evalGroundedLocomotion()`):
   * Automatically drives genuine world-space displacement, pinned stance feet (0.000 m sliding!),
   * natural knee bend, torso lean & arm swing so characters NEVER walk in place!
   */
  locomotion?: GroundedLocomotionResult;
  /**
   * Studio v8.0 True Physical World-Space Hand Contact IK (metres [wx, wy, wz]):
   * Pins the character's actual Right/Left ball-hands flush onto 3D props (rolling manhole covers, levers, crates,
   * steering wheels, tools) so hands genuinely TOUCH objects instead of waving or clipping through them!
   */
  handTargetR?: [number, number, number];
  handTargetL?: [number, number, number];
  /** Studio v9.5 Articulated 2.5D Hand Grip / Gesture Poses (auto-inferred from handTarget & clip when omitted!). */
  handPoseR?: HandPose;
  handPoseL?: HandPose;
  /** Studio v9.5 Per-Character Personality Profile driving subtle asymmetric body bounce & swagger! */
  personality?: CharacterPersonality;
  /**
   * Studio v8.0 Hat/Helmet Detachment on Hard Impacts:
   * Set `true` the exact frame a crash launches a ballistic hat/helmet prop so ZERO double-helmets appear!
   */
  detachHat?: boolean;
}): { group: THREE.Group; pose: Pose3; joints: Joints } {
  const preset = WARDROBE_PRESETS[opts.wardrobe];
  const base = ROLE_PRESETS[preset.baseRole];
  const effX = opts.locomotion ? opts.locomotion.x : opts.x;
  const effZ = opts.locomotion ? opts.locomotion.z : opts.z;
  const effYaw = opts.locomotion ? opts.locomotion.yaw : opts.yaw;

  // Compute 360° head yaw, vertical pitch & pupil gaze toward world `lookAt` or camera (`faceCamera`)!
  let autoHeadTurn: number | undefined = opts.headTurn;
  let autoHeadPitch: number | undefined = opts.headPitch;
  let autoLook: [number, number] | undefined;

  const headWorldY = (opts.y ?? 0) + 1.25;
  if (opts.lookAt) {
    const dx = opts.lookAt[0] - effX;
    const dy = opts.lookAt[1] - headWorldY;
    const dz = opts.lookAt[2] - effZ;
    const targetAz = Math.atan2(dx, dz);
    let deltaAz = Math.atan2(Math.sin(targetAz - effYaw), Math.cos(targetAz - effYaw));
    // Natural neck limit (±1.15 rad ~66°) relative to torso yaw so necks never snap backwards!
    const clampedAz = Math.max(-1.15, Math.min(1.15, deltaAz));
    autoHeadTurn = effYaw + clampedAz;
    const horiz = Math.max(0.25, Math.hypot(dx, dz));
    const el = Math.atan2(dy, horiz);
    autoHeadPitch = Math.max(-0.55, Math.min(0.55, el));
    autoLook = [
      Math.max(-1, Math.min(1, (deltaAz - clampedAz) * 1.4 + clampedAz * 0.35)),
      Math.max(-1, Math.min(1, -el * 1.2)),
    ];
  } else if (opts.faceCamera) {
    const w = typeof opts.faceCamera === "number" ? Math.max(0, Math.min(1, opts.faceCamera)) : 0.72;
    const camX = opts.env.cam[0] * D_SCALE;
    const camY = opts.env.cam[1] * D_SCALE;
    const camZ = opts.env.cam[2] * D_SCALE;
    const dx = camX - effX;
    const dy = camY - headWorldY;
    const dz = camZ - effZ;
    const camAz = Math.atan2(dx, dz);
    const delta = Math.atan2(Math.sin(camAz - effYaw), Math.cos(camAz - effYaw));
    const clamped = Math.max(-1.05, Math.min(1.05, delta * w));
    autoHeadTurn = effYaw + clamped;
    autoHeadPitch = Math.max(-0.4, Math.min(0.4, Math.atan2(dy, Math.max(0.3, Math.hypot(dx, dz))) * w));
  }

  const mergedFace: Face = {
    ...base.face,
    ...(preset.faceOverrides ?? {}),
    ...(autoLook ? { look: autoLook } : {}),
    ...(opts.face ?? {}),
  };
  // Studio v9.0 subtle warm cheek blush on upbeat/friendly expressions (@BackwardsBrillianceTV charm!)
  if (
    mergedFace.blush === undefined &&
    !mergedFace.sunkenCheeks &&
    (mergedFace.mouth === "smile" || mergedFace.mouth === "open_smile" || mergedFace.mouth === "laugh" || mergedFace.mouth === "smirk")
  ) {
    mergedFace.blush = 0.24;
  }
  const pose = ANIM_CLIPS(opts.clip, m2D(effX), m2D(effZ), effYaw, opts.frame, {
    fps: opts.fps ?? 30,
    seed: opts.seed ?? 1,
    groundD: m2D(opts.y ?? 0),
    face: mergedFace,
  });
  // Studio v9.0 Spring-Overshoot Joint Crossfading between consecutive clips (allows subtle [-0.1..1.14] cartoon anticipation & settle!)
  if (opts.prevClip && opts.prevClip !== opts.clip && opts.clipBlendT !== undefined && Math.abs(opts.clipBlendT - 1) > 0.001) {
    const bt = Math.max(-0.12, Math.min(1.14, opts.clipBlendT));
    const p0 = ANIM_CLIPS(opts.prevClip, m2D(effX), m2D(effZ), effYaw, opts.frame, {
      fps: opts.fps ?? 30,
      seed: opts.seed ?? 1,
      groundD: m2D(opts.y ?? 0),
      face: mergedFace,
    });
    const mixN = (a: number, b: number) => a + (b - a) * bt;
    const mixV = (a: [number, number, number], b: [number, number, number]): [number, number, number] => [
      mixN(a[0], b[0]),
      mixN(a[1], b[1]),
      mixN(a[2], b[2]),
    ];
    const l0 = p0.lean ?? [0, 0];
    const l1 = pose.lean ?? [0, 0];
    pose.hips = mixV(p0.hips, pose.hips);
    pose.lean = [mixN(l0[0], l1[0]), mixN(l0[1], l1[1])];
    pose.handR = mixV(p0.handR, pose.handR);
    pose.handL = mixV(p0.handL, pose.handL);
    pose.footR = {
      ...pose.footR,
      p: mixV(p0.footR.p, pose.footR.p),
      heading: mixN(p0.footR.heading, pose.footR.heading),
      toe: mixN(p0.footR.toe ?? 0, pose.footR.toe ?? 0),
    };
    pose.footL = {
      ...pose.footL,
      p: mixV(p0.footL.p, pose.footL.p),
      heading: mixN(p0.footL.heading, pose.footL.heading),
      toe: mixN(p0.footL.toe ?? 0, pose.footL.toe ?? 0),
    };
    pose.head = {
      ...(pose.head ?? {}),
      dy: mixN(p0.head?.dy ?? 0, pose.head?.dy ?? 0),
      tilt: mixN(p0.head?.tilt ?? 0, pose.head?.tilt ?? 0),
    };
  }
  // Apply TRUE world-pinned planted-foot locomotion patch when `locomotion` is supplied (ZERO treadmill walk!)
  if (opts.locomotion) {
    const lp = opts.locomotion.posePatch;
    pose.hips = lp.hips;
    pose.turn = lp.turn;
    pose.lean = lp.lean;
    pose.footR = lp.footR;
    pose.footL = lp.footL;
    pose.handR = lp.handR;
    pose.handL = lp.handL;
    pose.kneePoleR = lp.kneePoleR;
    pose.kneePoleL = lp.kneePoleL;
    pose.head = {
      ...(pose.head ?? {}),
      dy: (pose.head?.dy ?? 0) + lp.headDy,
      tilt: (pose.head?.tilt ?? 0) + lp.headTilt,
      hatY: (pose.head?.hatY ?? 0) + lp.hatY,
    };
  }
  if (opts.headTilt !== undefined) {
    pose.head = { ...(pose.head ?? {}), tilt: (pose.head?.tilt ?? 0) + opts.headTilt };
  }
  if (autoHeadTurn !== undefined) {
    pose.head = { ...(pose.head ?? {}), turn: autoHeadTurn };
  }
  if (autoHeadPitch !== undefined) {
    pose.head = { ...(pose.head ?? {}), pitch: (pose.head?.pitch ?? 0) + autoHeadPitch };
  }
  if (opts.squash) {
    pose.head = { ...(pose.head ?? {}), squash: opts.squash };
  }
  if (opts.lean) {
    pose.lean = [opts.lean[0], opts.lean[1]];
  }
  if (opts.motionSmear) {
    pose.motionSmear =
      typeof opts.motionSmear === "number"
        ? opts.motionSmear > 0.08
          ? { side: "both", strength: opts.motionSmear }
          : undefined
        : opts.motionSmear;
  }
  // Studio v8.0 World-Space Hand Contact IK: pin handR / handL directly onto physical 3D object surfaces!
  if (opts.handTargetR) {
    pose.handR = [m2D(opts.handTargetR[0]), m2D(opts.handTargetR[1]), m2D(opts.handTargetR[2])];
    // Push elbow naturally outward/downward away from torso so forearm bends cleanly onto the prop!
    const fx = Math.sin(effYaw);
    const fz = Math.cos(effYaw);
    pose.elbowPoleR = [-fz * 1.4 - fx * 0.4, -0.75, fx * 1.4 - fz * 0.4];
  }
  if (opts.handTargetL) {
    pose.handL = [m2D(opts.handTargetL[0]), m2D(opts.handTargetL[1]), m2D(opts.handTargetL[2])];
    const fx = Math.sin(effYaw);
    const fz = Math.cos(effYaw);
    pose.elbowPoleL = [fz * 1.4 - fx * 0.4, -0.75, -fx * 1.4 - fz * 0.4];
  }
  // Studio v9.5 Articulated 2.5D Hand Pose Auto-Inference (grip_fist on physical grips, open_palm on panic/waves, point_finger on explain!)
  const inferHandPose = (side: "R" | "L"): HandPose => {
    const explicit = side === "R" ? opts.handPoseR : opts.handPoseL;
    if (explicit) return explicit;
    if ((side === "R" && opts.handTargetR) || (side === "L" && opts.handTargetL)) return "grip_fist";
    if (opts.clip === "two_hand_wheel_turn" || opts.clip === "pull_tug" || opts.clip === "pour_tilt") return "grip_fist";
    if (opts.clip === "point_explain") return side === "R" ? "point_finger" : "open_palm";
    if (
      opts.clip === "wave_hi" ||
      opts.clip === "shock" ||
      opts.clip === "panic_run" ||
      opts.clip === "slip_flail_arc" ||
      opts.clip === "cower_duck" ||
      opts.clip === "recoil_hit" ||
      opts.clip === "shrug_confused"
    ) {
      return "open_palm";
    }
    if (opts.clip === "cheer_jump" || opts.clip === "celebrate_dance") return side === "R" ? "thumbs_up" : "open_palm";
    return "ball";
  };
  pose.handPoseR = inferHandPose("R");
  pose.handPoseL = inferHandPose("L");
  // Studio v9.8 Grounded Gravity Personality Cadence: hips dip DOWN into knees (NEVER stretching feet off ground!)
  if (opts.personality && !opts.locomotion) {
    const tP = opts.frame / Math.max(1, opts.fps ?? 30);
    const sd = opts.seed ?? 1;
    if (opts.personality === "hyper_bystander") {
      const groove = Math.sin(tP * 5.2 + sd) * 0.036;
      pose.hips = [pose.hips[0], pose.hips[1] - Math.abs(groove) * 0.72, pose.hips[2]];
      pose.lean = [(pose.lean?.[0] ?? 0) + groove * 1.15, pose.lean?.[1] ?? 0];
    } else if (opts.personality === "cocky_boss") {
      const swagger = Math.sin(tP * 2.4 + sd) * 0.035;
      pose.lean = [(pose.lean?.[0] ?? 0) + swagger, (pose.lean?.[1] ?? 0) - 0.04];
    } else if (opts.personality === "nervous_rookie") {
      const jitter = Math.sin(tP * 11.5 + sd) * 0.018;
      pose.lean = [(pose.lean?.[0] ?? 0) + jitter, pose.lean?.[1] ?? 0];
    }
  }
  const style: Style3 = {
    ...base.style,
    ...preset.styleOverrides,
    ...(opts.detachHat ? { hat: null } : {}),
    ...(opts.headPop && opts.headPop !== 1
      ? { headScale: (preset.styleOverrides.headScale ?? base.style.headScale ?? 0.94) * opts.headPop }
      : {}),
  };
  // Ensure contact shadow blob ALWAYS grounds at the character's deck/floor Y (never y=0 under elevated decks!)
  const groundedEnv: Env = {
    ...opts.env,
    ground: opts.env.ground !== undefined ? opts.env.ground : m2D(opts.y ?? 0),
  };
  const ch = buildCharacter(pose, style, groundedEnv);
  attachModularOutfit(ch, opts.wardrobe, opts.frame, groundedEnv.light);
  applySiteLight(ch, groundedEnv.site);
  // Studio v8.5 Elastic Subtle Body Squash-and-Stretch + Crisp Grounded Foot Contact Shadow!
  if (opts.squash && (Math.abs(opts.squash[0] - 1) > 0.005 || Math.abs(opts.squash[1] - 1) > 0.005)) {
    const bx = 1 + (opts.squash[0] - 1) * 0.45;
    const by = 1 + (opts.squash[1] - 1) * 0.45;
    const groundD = m2D(opts.y ?? 0);
    ch.scale.set(bx, by, bx);
    ch.position.y += groundD * (1 - by);
  }
  return { group: ch, pose, joints: ch.userData.joints as Joints };
}

export interface CrowdMemberSpec {
  id: string;
  wardrobe: WardrobeId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  clip: ProceduralClipName;
  personality?: CharacterPersonality;
  face?: Partial<Face>;
  seed: number;
}

/**
 * Studio v10.0 Living Sidewalk / Walkway Crowd Builder (@SegmentZero & @BackwardsBrillianceTV density!):
 * Spawns multiple diverse onlookers/pedestrians (kids, elders, reporters, office workers, tourists)
 * cleanly grounded on their exact sidewalk/walkway elevation (`y`), with unique silhouettes & live reactions!
 */
export function buildLivingSidewalkCrowd(opts: {
  members: CrowdMemberSpec[];
  frame: number;
  fps?: number;
  env: Env;
  lookAt?: [number, number, number];
}): { group: THREE.Group; built: THREE.Group[] } {
  const root = new THREE.Group();
  root.name = "v10_living_sidewalk_crowd";
  const built: THREE.Group[] = [];
  for (const m of opts.members) {
    const res = buildWardrobeCharacter({
      wardrobe: m.wardrobe,
      personality: m.personality ?? "hyper_bystander",
      x: m.x,
      y: m.y,
      z: m.z,
      yaw: m.yaw,
      faceCamera: 0.62,
      lookAt: opts.lookAt,
      clip: m.clip,
      frame: opts.frame,
      fps: opts.fps ?? 30,
      seed: m.seed,
      env: opts.env,
      face: m.face,
    });
    root.add(res.group);
    built.push(res.group);
  }
  return { group: root, built };
}

export const WardrobeActor: React.FC<{
  wardrobe: WardrobeId;
  x: number;
  y?: number;
  z: number;
  yaw: number;
  clip: ProceduralClipName;
  seed?: number;
  env: Env;
  face?: Partial<Face>;
  headTilt?: number;
  lean?: [number, number];
}> = ({ wardrobe, x, y = 0, z, yaw, clip, seed = 1, env, face, headTilt, lean }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { scene } = useThree();

  useLayoutEffect(() => {
    const dContainer = new THREE.Group();
    dContainer.scale.setScalar(D_SCALE);
    const built = buildWardrobeCharacter({ wardrobe, x, y, z, yaw, clip, frame, fps, seed, env, face, headTilt, lean });
    dContainer.add(built.group);
    scene.add(dContainer);
    return () => {
      scene.remove(dContainer);
      disposeCharacter(built.group);
    };
  }, [scene, wardrobe, x, y, z, yaw, clip, frame, fps, seed, env, face, headTilt, lean]);

  return null;
};
