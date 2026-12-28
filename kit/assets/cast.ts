import catalogJson from "../../public/game_assets/catalog.json";

export interface RiggedCastEntry {
  key: string;
  label: string;
  category: "humanoid" | "scifi" | "creature" | "fantasy";
  defaultHeight: number;
  clips: {
    idle?: string;
    walk?: string;
    run?: string;
    action?: string;
  };
}

export const RIGGED_CAST: Record<string, RiggedCastEntry> = {
  robot_expressive: {
    key: "robot_expressive",
    label: "Expressive Cyber Robot",
    category: "scifi",
    defaultHeight: 1.75,
    clips: { idle: "Idle", walk: "Walking", run: "Running", action: "Dance" },
  },
  xbot: {
    key: "xbot",
    label: "Mannequin Bot X",
    category: "humanoid",
    defaultHeight: 1.72,
    clips: { idle: "idle", walk: "walk", run: "run", action: "agree" },
  },
  soldier: {
    key: "soldier",
    label: "Tactical Trooper",
    category: "humanoid",
    defaultHeight: 1.8,
    clips: { idle: "Idle", walk: "Walk", run: "Run", action: "Walk" },
  },
  michelle: {
    key: "michelle",
    label: "Michelle Casual",
    category: "humanoid",
    defaultHeight: 1.68,
    clips: { idle: "SambaDance", walk: "SambaDance", run: "SambaDance", action: "SambaDance" },
  },
  hv_girl: {
    key: "hv_girl",
    label: "Heroine Runner",
    category: "humanoid",
    defaultHeight: 1.68,
    clips: { idle: "Idle", walk: "Walking", run: "Running", action: "Samba" },
  },
  cesium_man: {
    key: "cesium_man",
    label: "Cesium Commuter",
    category: "humanoid",
    defaultHeight: 1.72,
    clips: { idle: "clip_0", walk: "clip_0", run: "clip_0", action: "clip_0" },
  },
  brainstem: {
    key: "brainstem",
    label: "BrainStem Android",
    category: "scifi",
    defaultHeight: 1.75,
    clips: { idle: "clip_0", walk: "clip_0", action: "clip_0" },
  },
  rpm_avatar: {
    key: "rpm_avatar",
    label: "Stylized Metro Avatar",
    category: "humanoid",
    defaultHeight: 1.74,
    clips: { idle: "Idle", walk: "Walk", action: "Wave" },
  },
  kira: {
    key: "kira",
    label: "Kira Cyber",
    category: "scifi",
    defaultHeight: 1.68,
    clips: { idle: "Idle", walk: "Walk", action: "Idle" },
  },
  nemetona: {
    key: "nemetona",
    label: "Nemetona Warden",
    category: "fantasy",
    defaultHeight: 1.74,
    clips: { idle: "Idle", walk: "Walk", action: "Idle" },
  },
  nasa_astronaut: {
    key: "nasa_astronaut",
    label: "NASA EVA Astronaut",
    category: "scifi",
    defaultHeight: 1.82,
    clips: {},
  },
  alien: {
    key: "alien",
    label: "Extraterrestrial Scout",
    category: "scifi",
    defaultHeight: 1.7,
    clips: { idle: "Idle", walk: "Walk", action: "Idle" },
  },
  yeti: {
    key: "yeti",
    label: "Friendly Yeti",
    category: "creature",
    defaultHeight: 2.1,
    clips: { idle: "Idle", walk: "Walk", action: "Wave" },
  },
  elf: {
    key: "elf",
    label: "Stylized Elf",
    category: "fantasy",
    defaultHeight: 1.72,
    clips: { idle: "Idle", walk: "Run", run: "Run", action: "Idle" },
  },
  fox: {
    key: "fox",
    label: "Arctic/Red Fox",
    category: "creature",
    defaultHeight: 0.72,
    clips: { idle: "Survey", walk: "Walk", run: "Run", action: "Survey" },
  },
  flamingo: {
    key: "flamingo",
    label: "Flying Flamingo",
    category: "creature",
    defaultHeight: 1.0,
    clips: { idle: "flamingo_flyA_", walk: "flamingo_flyA_", action: "flamingo_flyA_" },
  },
  parrot: {
    key: "parrot",
    label: "Tropical Parrot",
    category: "creature",
    defaultHeight: 0.65,
    clips: { idle: "parrot_A_", walk: "parrot_A_", action: "parrot_A_" },
  },
  stork: {
    key: "stork",
    label: "Soaring Stork",
    category: "creature",
    defaultHeight: 1.05,
    clips: { idle: "storkFly_B_", walk: "storkFly_B_", action: "storkFly_B_" },
  },
  horse: {
    key: "horse",
    label: "Galloping Horse",
    category: "creature",
    defaultHeight: 1.65,
    clips: { idle: "horse_A_", walk: "horse_A_", run: "horse_A_", action: "horse_A_" },
  },
};

export type RiggedCastId = keyof typeof RIGGED_CAST;

interface MinCatalog {
  models?: Record<string, { animations?: string[] }>;
}

export function getAvailableRiggedCast(): RiggedCastEntry[] {
  const models = (catalogJson as unknown as MinCatalog).models ?? {};
  return Object.values(RIGGED_CAST).filter((e) => Boolean(models[e.key]));
}

/** Resolve best matching clip name from catalog animations (or fallback first available clip). */
export function pickRiggedClip(
  key: string,
  intent: "idle" | "walk" | "run" | "action" = "idle"
): string | undefined {
  const models = (catalogJson as unknown as MinCatalog).models ?? {};
  const anims = models[key]?.animations ?? [];
  const entry = RIGGED_CAST[key];
  const preferred = entry?.clips[intent] ?? entry?.clips.idle ?? entry?.clips.action;
  if (preferred && anims.some((a) => a.toLowerCase() === preferred.toLowerCase())) {
    return preferred;
  }
  if (preferred) {
    const partial = anims.find((a) => a.toLowerCase().includes(preferred.toLowerCase()));
    if (partial) return partial;
  }
  const intentHit = anims.find((a) => a.toLowerCase().includes(intent));
  return intentHit ?? anims[0];
}
