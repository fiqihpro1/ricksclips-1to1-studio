import * as THREE from "three";
import type { SiteLight } from "../character/paint";
import {
  buildCentralParkDistrict,
  buildCivicPlazaDistrict,
  buildDowntownDistrict,
  buildOuterHorizonRing,
  buildRoadNetwork,
  buildSciFiCampusDistrict,
} from "./districts";

export type WorldDistrictFilter = "all" | "roads" | "downtown" | "civic" | "park" | "scifi";

export interface BuildMasterWorldOpts {
  districts?: WorldDistrictFilter[];
  night?: boolean;
  lite?: boolean;
}

export interface BuiltWorld {
  group: THREE.Group;
  lamps: NonNullable<SiteLight["lamps"]>;
}

export function buildMasterWorld(opts: BuildMasterWorldOpts = {}): BuiltWorld {
  const night = opts.night ?? false;
  const lite = opts.lite ?? false;
  const active = new Set<WorldDistrictFilter>(opts.districts ?? ["all"]);
  const wantAll = active.has("all");

  const root = new THREE.Group();
  root.name = "master_world_160m";

  root.add(buildRoadNetwork(night, lite));
  if (wantAll || active.has("downtown")) root.add(buildDowntownDistrict(night, lite));
  if (wantAll || active.has("civic")) root.add(buildCivicPlazaDistrict(night, lite));
  if (wantAll || active.has("park")) root.add(buildCentralParkDistrict(lite, night));
  if (wantAll || active.has("scifi")) root.add(buildSciFiCampusDistrict(night, lite));
  root.add(buildOuterHorizonRing(night));

  const lamps: NonNullable<SiteLight["lamps"]> = [];
  if (night) {
    for (const [lx, ly, lz, color, intensity] of [
      [-8, 4.4, -24, "#FFD280", 18],
      [8, 4.4, 24, "#FFD280", 18],
      [36, 4.0, 22, "#00E5FF", 26],
      [-14, 3.4, -17, "#FFB060", 14],
    ] as [number, number, number, string, number][]) {
      const pt = new THREE.PointLight(color, intensity, 28, 1.8);
      pt.position.set(lx, ly, lz);
      root.add(pt);
      lamps.push({ pos: [lx, ly, lz], color, strength: 0.85, reach: 24 });
    }
  }

  return { group: root, lamps };
}
