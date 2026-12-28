import { ROLE_PRESETS, makeCitizen, type RolePreset } from "../../kit/character/presets";

export const HERO = ROLE_PRESETS.police_chief;
export const CHIEF = ROLE_PRESETS.police_chief;
export const DRIVER = ROLE_PRESETS.driver;
export const OFFICE = ROLE_PRESETS.office_worker;
export const TEAL = ROLE_PRESETS.citizen_teal;

export const TAXI_DRIVER: RolePreset = {
  id: "taxi_driver",
  style: {
    stripeA: "#F2B92E",
    stripeB: "#F9F0E7",
    bandana: "#282D3B",
    dots: "#F2B92E",
    skin: "#FEF9F6",
    skinShade: [0.916, 0.89, 0.946],
    headScale: 0.80,
    width: 1.0,
    clothes: [
      { t: "plain", color: "#F2B92E" },
      { t: "band", s0: 0.44, s1: 0.56, color: "#282D3B" },
    ],
    hat: { t: "cap", color: "#282D3B", brim: "#181822", badge: "#F2B92E" },
    hair: { color: "#362721", theta: 0.82 },
  },
  face: { eyes: "chill", mouth: "smirk", eyesY: 0.02, featureScale: 1.2 },
};

export const CITIZEN_A = makeCitizen(1);
export const CITIZEN_B = makeCitizen(4);
export const CITIZEN_C: RolePreset = {
  ...makeCitizen(6),
  id: "citizen_filmer",
  face: { eyes: "chill", mouth: "chuckle", glasses: "shades", eyesY: 0.02, featureScale: 1.2 },
};
export const CITIZEN_D = makeCitizen(7);
