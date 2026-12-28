import { makeRoleVariant, ROLE_PRESETS } from "../../kit/character/presets";

export const MARTIN = makeRoleVariant("office_worker", 11, {
  primaryColor: "#1E293B",
});

export const WARGA = makeRoleVariant("citizen_teal", 23, {
  primaryColor: "#EA580C",
});

export const INSINYUR = ROLE_PRESETS.worker;

export const ARSITEK = ROLE_PRESETS.scientist;

export type CastKey = "martin" | "warga" | "insinyur" | "arsitek";
