import { makeRoleVariant, ROLE_PRESETS } from "../../kit/character/presets";

export const DRIVER = ROLE_PRESETS.driver;
export const MECHANIC = ROLE_PRESETS.mechanic;
export const SCIENTIST = ROLE_PRESETS.scientist;

export const FRIEND = makeRoleVariant("office_worker", 7, {
  primaryColor: "#0EA5E9",
  glasses: "round",
});

export const BYSTANDER = makeRoleVariant("influencer", 3, {
  primaryColor: "#EC4899",
});

export const BARISTA = ROLE_PRESETS.barista;
