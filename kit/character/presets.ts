// Reusable RicksClips3000 role presets & pose helpers (P061, P063, P065, P177).
// All characters share the exact oversized white head + bean torso + curved stick limb construction,
// differentiated cleanly by hat/hair, saturated garment colors, and at most 1 facial mark.
import { local, type Face, type HeldProp, type Pose3, type V3 } from "./skeleton";
import type { Style3 } from "./build";

export interface RolePreset {
  id: string;
  style: Style3;
  face: Face;
}

const BASE_SKIN = {
  stripeA: "#E54826",
  stripeB: "#F9F0E7",
  bandana: "#E13525",
  dots: "#FBEDE6",
  skin: "#FEF9F6",
  skinShade: [0.916, 0.89, 0.946] as [number, number, number], // cool lilac shadow (character_sheet §8)
  headScale: 0.80,
};

export const ROLE_PRESETS = {
  police_chief: {
    id: "police_chief",
    style: {
      ...BASE_SKIN,
      width: 1.08,
      clothes: [
        { t: "plain", color: "#164BA8" },
        { t: "open", s0: 0.78, s1: 1.28, a0: 0.06, a1: 0.24, inner: "#DCE6F8" },
        { t: "band", s0: 0.26, s1: 0.4, color: "#231922" },
        { t: "buttons", ang: 0.34, s0: 0.56, s1: 0.9, n: 3, r: 0.036, color: "#F2B92E" },
      ],
      hat: { t: "cap", color: "#123980", brim: "#191522", badge: "#F2B92E" },
      hair: { color: "#3B2B26", theta: 0.78 },
      mark: { t: "mustache" },
    },
    face: { eyes: "moon", lid: 0.55, mouth: "line", brows: { ang: -0.16, height: 0 }, eyesY: 0.02, featureScale: 1.2 },
  },

  driver: {
    id: "driver",
    style: {
      ...BASE_SKIN,
      width: 0.96,
      clothes: [{ t: "plain", color: "#E54826" }],
      hat: null,
      hair: { color: "#4D342A", theta: 0.96, amp: 0.14, spikes: 5, tufts: 3, vol: 0.04 },
    },
    face: { eyes: "moon", lid: 0.48, mouth: "smirk", eyesY: 0.02, featureScale: 1.2 },
  },

  citizen_teal: {
    id: "citizen_teal",
    style: {
      ...BASE_SKIN,
      width: 0.98,
      clothes: [{ t: "plain", color: "#0A97A3" }],
      hat: { t: "beanie", color: "#D96030", cuff: "#B5451D" },
      hair: { color: "#2C201C", theta: 0.8 },
    },
    face: { eyes: "O", mouth: "line", eyesY: 0.02, featureScale: 1.2 },
  },

  office_worker: {
    id: "office_worker",
    style: {
      ...BASE_SKIN,
      width: 1.0,
      clothes: [
        { t: "plain", color: "#ECEEF2" },
        { t: "tail", ang: 0.0, s0: 0.46, s1: 1.02, width: 0.13, color: "#C9322B" },
      ],
      hat: null,
      hair: { color: "#31231F", theta: 0.92, amp: 0.08, spikes: 4, vol: 0.03 },
    },
    face: { eyes: "moon", lid: 0.5, mouth: "line", glasses: "round", eyesY: 0.02, featureScale: 1.2 },
  },

  worker: {
    id: "worker",
    style: {
      ...BASE_SKIN,
      width: 1.05,
      clothes: [
        { t: "plain", color: "#2F62C9" },
        { t: "panel", s0: 0.16, s1: 0.98, a: 0.42, color: "#D68228" },
      ],
      hat: { t: "helmet", color: "#F5B72A", stripe: "#D99414" },
      hair: { color: "#3A2820", theta: 0.78 },
    },
    face: { eyes: "moon", lid: 0.45, mouth: "smirk", eyesY: 0.02, featureScale: 1.2 },
  },

  rich_boss: {
    id: "rich_boss",
    style: {
      ...BASE_SKIN,
      width: 1.12,
      clothes: [
        { t: "plain", color: "#2D293B" },
        { t: "open", s0: 0.42, s1: 1.28, a0: 0.08, a1: 0.25, inner: "#F7F5F2" },
        { t: "tail", ang: 0.0, s0: 0.52, s1: 1.02, width: 0.12, color: "#D4A024" },
      ],
      hat: { t: "tophat", color: "#231E2E", band: "#C9322B" },
      hair: { color: "#2A2120", theta: 0.72 },
    },
    face: { eyes: "moon", lid: 0.42, mouth: "smirk", glasses: "sunset", eyesY: 0.02, featureScale: 1.2 },
  },
  scientist: {
    id: "scientist",
    style: {
      ...BASE_SKIN,
      width: 0.96,
      clothes: [
        { t: "plain", color: "#2D6A8E" },
        { t: "open", s0: 0.25, s1: 1.38, a0: 0.05, a1: 0.2, inner: "#F4F7FA" },
        { t: "band", s0: 0.54, s1: 0.62, color: "#1F2937" },
      ],
      hair: { color: "#D6DCE5", theta: 0.85 },
    },
    face: { eyes: "big", mouth: "o", glasses: "round", eyesY: 0.03, featureScale: 1.05 },
  },
  barista: {
    id: "barista",
    style: {
      ...BASE_SKIN,
      width: 0.98,
      clothes: [
        { t: "plain", color: "#EFE6DA" },
        { t: "panel", s0: 0.0, s1: 0.92, a: 0.85, color: "#3A5A40" },
      ],
      hat: { t: "cap", color: "#2B3A2E", brim: "#1E2920" },
      hair: { color: "#4A2E1B", theta: 0.68 },
    },
    face: { eyes: "O", mouth: "open_smile", eyesY: 0.02, featureScale: 1.0 },
  },
  astronaut: {
    id: "astronaut",
    style: {
      ...BASE_SKIN,
      width: 1.14,
      clothes: [
        { t: "plain", color: "#F1F5F9" },
        { t: "band", s0: 0.35, s1: 0.44, color: "#EA580C" },
        { t: "band", s0: 0.68, s1: 0.82, color: "#334155" },
      ],
      hat: { t: "helmet", color: "#E2E8F0", stripe: "#EA580C", visor: "#38BDF8" },
    },
    face: { eyes: "O", mouth: "smirk", glasses: "sunset", eyesY: 0.02, featureScale: 1.05 },
  },
  detective: {
    id: "detective",
    style: {
      ...BASE_SKIN,
      width: 1.02,
      clothes: [
        { t: "plain", color: "#8C6D46" },
        { t: "open", s0: 0.28, s1: 1.36, a0: 0.04, a1: 0.22, inner: "#ECE7DE" },
        { t: "band", s0: 0.6, s1: 0.7, color: "#5C4428" },
      ],
      hat: { t: "fedora", color: "#6E5536", band: "#2A1F14" },
      hair: { color: "#3B2820", theta: 0.5 },
    },
    face: { eyes: "moon", lid: 0.28, mouth: "grimace", brows: { ang: -0.35, height: 0.02 }, eyesY: 0.02, featureScale: 1.0 },
  },
  ceo_futuristic: {
    id: "ceo_futuristic",
    style: {
      ...BASE_SKIN,
      width: 1.06,
      clothes: [
        { t: "plain", color: "#141824" },
        { t: "band", s0: 0.2, s1: 0.26, color: "#00E5FF" },
        { t: "open", s0: 0.35, s1: 1.25, a0: 0.05, a1: 0.18, inner: "#0F172A" },
      ],
      hair: { color: "#94A3B8", theta: 0.65 },
    },
    face: { eyes: "moon", lid: 0.38, mouth: "smirk", glasses: "sunset", eyesY: 0.02, featureScale: 1.1 },
  },
  doctor: {
    id: "doctor",
    style: {
      ...BASE_SKIN,
      width: 1.0,
      clothes: [
        { t: "plain", color: "#0D9488" },
        { t: "open", s0: 0.24, s1: 1.4, a0: 0.04, a1: 0.2, inner: "#F8FAFC" },
      ],
      hair: { color: "#2D2420", theta: 0.62 },
    },
    face: { eyes: "O", mouth: "smile", glasses: "round", eyesY: 0.02, featureScale: 1.0 },
  },
  courier: {
    id: "courier",
    style: {
      ...BASE_SKIN,
      width: 0.96,
      clothes: [
        { t: "plain", color: "#F59E0B" },
        { t: "band", s0: 0.55, s1: 0.66, color: "#1E293B" },
      ],
      hat: { t: "cap", color: "#D97706", brim: "#92400E" },
      hair: { color: "#241914", theta: 0.6 },
    },
    face: { eyes: "big", mouth: "whistle", eyesY: 0.02, featureScale: 1.0 },
  },
  skater: {
    id: "skater",
    style: {
      ...BASE_SKIN,
      width: 0.94,
      clothes: [
        { t: "plain", color: "#7C3AED" },
        { t: "band", s0: 0.3, s1: 0.42, color: "#FDE047" },
      ],
      hat: { t: "cap", color: "#EC4899", brim: "#BE185D", back: true },
      hair: { color: "#1F1715", theta: 0.7 },
    },
    face: { eyes: "O", mouth: "smug_grin", glasses: "sunset", eyesY: 0.02, featureScale: 1.05 },
  },
  mayor: {
    id: "mayor",
    style: {
      ...BASE_SKIN,
      width: 1.15,
      clothes: [
        { t: "plain", color: "#1E293B" },
        { t: "open", s0: 0.36, s1: 1.28, a0: 0.06, a1: 0.22, inner: "#F8FAFC" },
        { t: "tail", ang: 0.0, s0: 0.52, s1: 1.05, width: 0.13, color: "#B91C1C" },
      ],
      hat: { t: "tophat", color: "#0F172A", band: "#EAB308" },
      hair: { color: "#CBD5E1", theta: 0.72 },
    },
    face: { eyes: "O", mouth: "open_smile", brows: { ang: 0.15, height: 0.08 }, eyesY: 0.02, featureScale: 1.05 },
  },
  mechanic: {
    id: "mechanic",
    style: {
      ...BASE_SKIN,
      width: 1.08,
      clothes: [
        { t: "plain", color: "#374151" },
        { t: "panel", s0: 0.0, s1: 0.92, a: 0.85, color: "#1D4ED8" },
      ],
      hat: { t: "cap", color: "#B45309", brim: "#78350F" },
      hair: { color: "#2D1F18", theta: 0.6 },
    },
    face: { eyes: "moon", lid: 0.25, mouth: "chuckle", brows: { ang: 0.15, height: 0.08 }, eyesY: 0.02, featureScale: 1.0 },
  },
  cyber_hacker: {
    id: "cyber_hacker",
    style: {
      ...BASE_SKIN,
      width: 0.94,
      clothes: [
        { t: "plain", color: "#111827" },
        { t: "band", s0: 0.44, s1: 0.56, color: "#06B6D4" },
        { t: "open", s0: 0.2, s1: 1.25, a0: 0.06, a1: 0.22, inner: "#EC4899" },
      ],
      hat: { t: "cyber_visor", color: "#0F172A", glow: "#00E5FF" },
      hair: { color: "#7C3AED", theta: 0.8, amp: 0.12, spikes: 6, tufts: 3 },
    },
    face: { eyes: "side_eye", mouth: "smug_grin", glasses: "cyber", eyesY: 0.02, featureScale: 1.05 },
  },
  drone_pilot: {
    id: "drone_pilot",
    style: {
      ...BASE_SKIN,
      width: 0.98,
      clothes: [
        { t: "plain", color: "#1E293B" },
        { t: "band", s0: 0.3, s1: 0.42, color: "#F97316" },
        { t: "band", s0: 0.72, s1: 0.82, color: "#38BDF8" },
      ],
      hat: { t: "cap", color: "#0F172A", brim: "#F97316" },
      hair: { color: "#1F1715", theta: 0.6 },
    },
    face: { eyes: "O", mouth: "smirk", glasses: "goggles", eyesY: 0.02, featureScale: 1.05 },
  },
  space_commander: {
    id: "space_commander",
    style: {
      ...BASE_SKIN,
      width: 1.12,
      clothes: [
        { t: "plain", color: "#E2E8F0" },
        { t: "band", s0: 0.28, s1: 0.4, color: "#1D4ED8" },
        { t: "band", s0: 0.68, s1: 0.82, color: "#F59E0B" },
      ],
      hat: { t: "helmet", color: "#F8FAFC", stripe: "#2563EB", visor: "#38BDF8" },
      coatTail: { color: "#1E3A8A", lining: "#00E5FF", length: 0.7 },
    },
    face: { eyes: "glare", mouth: "smirk", brows: { ang: -0.2, height: 0.04 }, eyesY: 0.02, featureScale: 1.05 },
  },
  ai_engineer: {
    id: "ai_engineer",
    style: {
      ...BASE_SKIN,
      width: 0.96,
      clothes: [
        { t: "plain", color: "#0F172A" },
        { t: "stripes", a: "#312E81", b: "#1E1B4B" },
        { t: "tail", ang: 0.0, s0: 0.45, s1: 1.0, width: 0.11, color: "#22D3EE" },
      ],
      hat: null,
      hair: { color: "#38BDF8", theta: 0.85, amp: 0.1, spikes: 5, vol: 0.05 },
      earring: { side: 1, color: "#22D3EE" },
    },
    face: { eyes: "O", mouth: "open_smile", glasses: "round", eyesY: 0.02, featureScale: 1.05 },
  },
  chef: {
    id: "chef",
    style: {
      ...BASE_SKIN,
      width: 1.1,
      clothes: [
        { t: "plain", color: "#FFFFFF" },
        { t: "buttons", ang: 0.16, s0: 0.35, s1: 1.05, n: 4, r: 0.032, color: "#1F2937" },
        { t: "band", s0: 0.16, s1: 0.28, color: "#DC2626" },
      ],
      hat: { t: "chef", color: "#FFFFFF" },
      hair: { color: "#3B2820", theta: 0.55 },
    },
    face: { eyes: "O", mouth: "chuckle", brows: { ang: 0.12, height: 0.06 }, eyesY: 0.02, featureScale: 1.08 },
  },
  nurse: {
    id: "nurse",
    style: {
      ...BASE_SKIN,
      width: 0.94,
      clothes: [
        { t: "plain", color: "#F472B6" },
        { t: "panel", s0: 0.05, s1: 0.95, a: 0.72, color: "#FDF2F8" },
      ],
      hat: null,
      ponytail: { color: "#4A2E1B", band: "#EC4899", length: 0.45 },
      hair: { color: "#4A2E1B", theta: 0.78 },
    },
    face: { eyes: "O", mouth: "smile", blush: 0.4, eyesY: 0.02, featureScale: 1.05 },
  },
  surgeon: {
    id: "surgeon",
    style: {
      ...BASE_SKIN,
      width: 1.0,
      clothes: [
        { t: "plain", color: "#0284C7" },
        { t: "panel", s0: 0.1, s1: 1.0, a: 0.8, color: "#E0F2FE" },
      ],
      hat: { t: "beanie", color: "#0369A1", cuff: "#38BDF8" },
    },
    face: { eyes: "moon", lid: 0.22, mouth: "line", glasses: "round", eyesY: 0.02, featureScale: 1.05 },
  },
  firefighter: {
    id: "firefighter",
    style: {
      ...BASE_SKIN,
      width: 1.12,
      clothes: [
        { t: "plain", color: "#991B1B" },
        { t: "band", s0: 0.3, s1: 0.44, color: "#FACC15" },
        { t: "band", s0: 0.72, s1: 0.84, color: "#FDE047" },
      ],
      hat: { t: "helmet", color: "#DC2626", stripe: "#FACC15" },
    },
    face: { eyes: "big", mouth: "grimace", brows: { ang: -0.25, height: 0.03 }, eyesY: 0.02, featureScale: 1.05 },
  },
  judge: {
    id: "judge",
    style: {
      ...BASE_SKIN,
      width: 1.14,
      clothes: [
        { t: "plain", color: "#111827" },
        { t: "panel", s0: 0.6, s1: 1.18, a: 0.22, color: "#F8FAFC" },
      ],
      hat: null,
      hair: { color: "#E5E7EB", theta: 0.9, vol: 0.14 },
      furCollar: { color: "#F1F5F9", s: 1.05, thick: 0.12 },
    },
    face: { eyes: "glare", mouth: "frown", glasses: "round", brows: { ang: -0.32, height: 0.02 }, eyesY: 0.02, featureScale: 1.05 },
  },
  lawyer: {
    id: "lawyer",
    style: {
      ...BASE_SKIN,
      width: 1.0,
      clothes: [
        { t: "plain", color: "#1E293B" },
        { t: "open", s0: 0.35, s1: 1.32, a0: 0.06, a1: 0.22, inner: "#FFFFFF" },
        { t: "tail", ang: 0.0, s0: 0.5, s1: 1.05, width: 0.1, color: "#2563EB" },
      ],
      hat: null,
      hair: { color: "#241914", theta: 0.68, spikes: 3 },
    },
    face: { eyes: "side_eye", mouth: "smirk", glasses: "shades", eyesY: 0.02, featureScale: 1.05 },
  },
  news_anchor: {
    id: "news_anchor",
    style: {
      ...BASE_SKIN,
      width: 1.02,
      clothes: [
        { t: "plain", color: "#BE123C" },
        { t: "open", s0: 0.36, s1: 1.3, a0: 0.06, a1: 0.2, inner: "#FFF1F2" },
        { t: "buttons", ang: 0.0, s0: 0.35, s1: 0.85, n: 3, r: 0.03, color: "#FDE047" },
      ],
      hat: null,
      hair: { color: "#3B2314", theta: 0.82, vol: 0.06 },
      earring: { side: -1, color: "#FDE047" },
    },
    face: { eyes: "big", mouth: "open_smile", eyesY: 0.02, featureScale: 1.08 },
  },
  streamer_dj: {
    id: "streamer_dj",
    style: {
      ...BASE_SKIN,
      width: 0.96,
      clothes: [
        { t: "plain", color: "#4C1D95" },
        { t: "band", s0: 0.25, s1: 0.36, color: "#EC4899" },
        { t: "band", s0: 0.6, s1: 0.7, color: "#22D3EE" },
      ],
      hat: { t: "headphones", color: "#1E1B4B", accent: "#00F0FF" },
      hair: { color: "#F472B6", theta: 0.78, spikes: 5, tufts: 2 },
    },
    face: { eyes: "wink", mouth: "smug_grin", glasses: "cyber", eyesY: 0.02, featureScale: 1.08 },
  },
  influencer: {
    id: "influencer",
    style: {
      ...BASE_SKIN,
      width: 0.92,
      clothes: [
        { t: "plain", color: "#EC4899" },
        { t: "band", s0: 0.72, s1: 0.88, color: "#FDE047" },
      ],
      hat: { t: "beret", color: "#9D174D" },
      hair: { color: "#78350F", theta: 0.85, fall: { phi: 0.6, width: 0.45, length: 0.65 } },
      earring: { side: 1, color: "#FDE047" },
    },
    face: { eyes: "O", mouth: "open_smile", glasses: "cat_eye", blush: 0.35, eyesY: 0.02, featureScale: 1.08 },
  },
  professor: {
    id: "professor",
    style: {
      ...BASE_SKIN,
      width: 1.04,
      clothes: [
        { t: "plain", color: "#78553A" },
        { t: "open", s0: 0.32, s1: 1.32, a0: 0.06, a1: 0.24, inner: "#FEF3C7" },
        { t: "tail", ang: 0.0, s0: 0.65, s1: 1.05, width: 0.14, color: "#B91C1C" },
      ],
      hat: null,
      hair: { color: "#D1D5DB", theta: 0.9, vol: 0.08, tufts: 3 },
    },
    face: { eyes: "moon", lid: 0.3, mouth: "smile", glasses: "round", eyesY: 0.02, featureScale: 1.05 },
  },
  student: {
    id: "student",
    style: {
      ...BASE_SKIN,
      width: 0.94,
      clothes: [
        { t: "plain", color: "#2563EB" },
        { t: "stripes", a: "#1D4ED8", b: "#93C5FD" },
      ],
      hat: { t: "beanie", color: "#EA580C", cuff: "#FDBA74" },
      hair: { color: "#241914", theta: 0.7 },
    },
    face: { eyes: "big", mouth: "o", brows: { ang: 0.15, height: 0.07 }, eyesY: 0.02, featureScale: 1.05 },
  },
  artist: {
    id: "artist",
    style: {
      ...BASE_SKIN,
      width: 0.96,
      clothes: [
        { t: "stripes", a: "#1E293B", b: "#F8FAFC" },
        { t: "panel", s0: 0.0, s1: 0.9, a: 0.78, color: "#D97706" },
      ],
      hat: { t: "beret", color: "#E11D48" },
      hair: { color: "#451A03", theta: 0.8 },
    },
    face: { eyes: "chill", mouth: "whistle", eyesY: 0.02, featureScale: 1.05 },
  },
  athlete: {
    id: "athlete",
    style: {
      ...BASE_SKIN,
      width: 1.06,
      clothes: [
        { t: "plain", color: "#16A34A" },
        { t: "band", s0: 0.46, s1: 0.62, color: "#FACC15" },
      ],
      hat: { t: "cap", color: "#15803D", brim: "#FACC15" },
      hair: { color: "#1F1715", theta: 0.58 },
    },
    face: { eyes: "big", mouth: "laugh", eyesY: 0.02, featureScale: 1.05 },
  },
  construction: {
    id: "construction",
    style: {
      ...BASE_SKIN,
      width: 1.1,
      clothes: [
        { t: "plain", color: "#F97316" },
        { t: "band", s0: 0.32, s1: 0.44, color: "#E2E8F0" },
        { t: "band", s0: 0.74, s1: 0.84, color: "#FACC15" },
      ],
      hat: { t: "hardhat", color: "#FACC15", stripe: "#FFFFFF" },
    },
    face: { eyes: "O", mouth: "chuckle", eyesY: 0.02, featureScale: 1.05 },
  },
  security_guard: {
    id: "security_guard",
    style: {
      ...BASE_SKIN,
      width: 1.12,
      clothes: [
        { t: "plain", color: "#0F172A" },
        { t: "band", s0: 0.56, s1: 0.68, color: "#475569" },
        { t: "buttons", ang: 0.0, s0: 0.35, s1: 1.0, n: 3, r: 0.032, color: "#CBD5E1" },
      ],
      hat: { t: "cap", color: "#0F172A", badge: "#CBD5E1" },
    },
    face: { eyes: "glare", mouth: "line", glasses: "shades", eyesY: 0.02, featureScale: 1.05 },
  },
  royalty_vip: {
    id: "royalty_vip",
    style: {
      ...BASE_SKIN,
      width: 1.08,
      clothes: [
        { t: "plain", color: "#6D28D9" },
        { t: "open", s0: 0.3, s1: 1.32, a0: 0.05, a1: 0.2, inner: "#FEF3C7" },
        { t: "tail", ang: 0.0, s0: 0.48, s1: 1.05, width: 0.14, color: "#F59E0B" },
      ],
      hat: { t: "crown", color: "#FBBF24", gem: "#EC4899" },
      furCollar: { color: "#FFFFFF", s: 1.06, thick: 0.15 },
      coatTail: { color: "#5B21B6", lining: "#FDE047", length: 0.85 },
    },
    face: { eyes: "moon", lid: 0.35, mouth: "smug_grin", eyesY: 0.02, featureScale: 1.1 },
  },
} satisfies Record<string, RolePreset>;

export type RoleId = keyof typeof ROLE_PRESETS;

export type RoleCategory = "city_service" | "tech_scifi" | "corporate_civic" | "media_street" | "medical_trade";

export const ROLE_CATEGORIES: Record<RoleCategory, RoleId[]> = {
  city_service: ["police_chief", "driver", "barista", "courier", "firefighter", "security_guard"],
  tech_scifi: ["scientist", "astronaut", "ceo_futuristic", "cyber_hacker", "drone_pilot", "space_commander", "ai_engineer"],
  corporate_civic: ["office_worker", "rich_boss", "mayor", "detective", "judge", "lawyer", "royalty_vip"],
  media_street: ["citizen_teal", "skater", "news_anchor", "streamer_dj", "influencer", "professor", "student", "artist", "athlete"],
  medical_trade: ["worker", "mechanic", "doctor", "nurse", "surgeon", "chef", "construction"],
};

/** Deep-clone any RolePreset and apply non-mutating color/hat/glasses overrides for instant crowd diversity. */
export function makeRoleVariant(
  roleId: RoleId,
  seed: number,
  overrides: {
    primaryColor?: string;
    accentColor?: string;
    skin?: string;
    hairColor?: string;
    hat?: Style3["hat"];
    glasses?: Face["glasses"];
  } = {}
): RolePreset {
  const base: RolePreset = ROLE_PRESETS[roleId];
  const clothes = (base.style.clothes ?? [{ t: "plain", color: "#2F62C9" }]).map((layer, idx) => {
    const copy = { ...layer };
    if (idx === 0 && overrides.primaryColor && copy.t === "plain") {
      copy.color = overrides.primaryColor;
    }
    if (idx > 0 && overrides.accentColor && "color" in copy) {
      (copy as { color: string }).color = overrides.accentColor;
    }
    return copy;
  });
  return {
    id: `${base.id}_v${seed}`,
    style: {
      ...base.style,
      seed: (base.style.seed ?? 10) + seed,
      skin: overrides.skin ?? base.style.skin,
      clothes,
      hat: overrides.hat !== undefined ? overrides.hat : base.style.hat,
      hair: base.style.hair
        ? { ...base.style.hair, color: overrides.hairColor ?? base.style.hair.color }
        : undefined,
    },
    face: {
      ...base.face,
      glasses: overrides.glasses !== undefined ? overrides.glasses : base.face.glasses,
    },
  };
}

const CROWD_COLORS = ["#E54826", "#2F62C9", "#0A97A3", "#9C5E36", "#8B2338", "#D98A32", "#476C5E"];
const CROWD_HATS: Style3["hat"][] = [
  null,
  { t: "cap", color: "#384786" },
  { t: "beanie", color: "#C94828" },
  { t: "flatcap", color: "#6E523A" },
  null,
];

/** Deterministic bystander/crowd member generator (P065). */
export function makeCitizen(seed: number): RolePreset {
  const col = CROWD_COLORS[Math.abs(seed) % CROWD_COLORS.length];
  const hat = CROWD_HATS[Math.abs(seed * 3 + 1) % CROWD_HATS.length];
  return {
    id: `citizen_${seed}`,
    style: {
      ...BASE_SKIN,
      seed: 100 + seed,
      width: 0.92 + ((seed % 3) * 0.06),
      clothes: [{ t: "plain", color: col }],
      hat,
      hair: { color: seed % 2 ? "#3B2820" : "#5A4232", theta: 0.94, amp: 0.09, spikes: 4, tufts: hat ? 0 : 2 },
    },
    face: { eyes: "O", mouth: "line", eyesY: 0.02, featureScale: 1.2 },
  };
}

/** Clean, weight-shifted standing stance helper (sheet §10: never symmetric). */
export function makeStance(o: {
  at: [number, number];
  turn: number;
  weight?: 1 | -1;
  lean?: [number, number];
  bend?: [number, number];
  head?: Pose3["head"];
  handR?: V3;
  handL?: V3;
  handRAt?: V3;
  handLAt?: V3;
  propR?: HeldProp | null;
  propL?: HeldProp | null;
  rubber?: Pose3["rubber"];
  face: Face;
  ground?: number;
}): Pose3 {
  const g = o.turn;
  const w = o.weight ?? 1;
  const y0 = o.ground ?? 0;
  const c = local([o.at[0], y0 + 1.21, o.at[1]], g, 0.08 * w, 0, 0);
  const floor: V3 = [o.at[0], y0 + 0.034, o.at[1]];
  const support = { p: local(floor, g, 0.28 * w, 0, 0), heading: g - 0.55 * w };
  const free = { p: local(floor, g, -0.34 * w, 0.08, 0.18), heading: g + 0.5 * w, toe: 0.38 };
  const dl = (right: number, up: number, front: number): V3 => local([0, 0, 0], g, right, up, front);
  return {
    hips: c,
    turn: g,
    lean: o.lean,
    bend: o.bend,
    head: o.head,
    footR: w > 0 ? support : free,
    footL: w > 0 ? free : support,
    kneePoleR: w > 0 ? dl(0.8 * w, 0, 0.5) : dl(-0.25 * w, 0, 1),
    kneePoleL: w > 0 ? dl(-0.25 * w, 0, 1) : dl(0.8 * w, 0, 0.5),
    handR: o.handRAt ?? local(c, g, ...(o.handR ?? [0.54, 0.28, 0.14])),
    handL: o.handLAt ?? local(c, g, ...(o.handL ?? [-0.54, 0.28, 0.14])),
    propR: o.propR,
    propL: o.propL,
    rubber: o.rubber,
    elbowPoleR: dl(1, -0.25, -0.35),
    elbowPoleL: dl(-1, -0.25, -0.35),
    face: o.face,
  };
}
