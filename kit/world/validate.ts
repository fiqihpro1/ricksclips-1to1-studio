import type { OBB2D } from "../../checkers/contacts";
import { capsuleObbAir, obbObbAir } from "../../checkers/contacts";
import {
  WORLD_BUILDINGS,
  WORLD_MONORAIL_PYLONS,
  WORLD_ROAD_OBBS,
  WORLD_SPOTS,
  WORLD_TRAFFIC_POLES,
  buildingToOBB,
} from "./zones";

export interface WorldValidationReport {
  ok: boolean;
  errors: string[];
  checkedBuildings: number;
  checkedPoles: number;
  checkedPylons: number;
  checkedSpots: number;
  minBuildingClearance: number;
  minRoadClearance: number;
  minSpotClearance: number;
}

export function validateMasterWorld(): WorldValidationReport {
  const errors: string[] = [];
  const buildingObbs = WORLD_BUILDINGS.map((b) => ({ def: b, obb: buildingToOBB(b) }));
  const roadList = Object.entries(WORLD_ROAD_OBBS);

  let minBuildingClearance = Infinity;
  let minRoadClearance = Infinity;
  let minSpotClearance = Infinity;

  // 1. Zero overlap between buildings and roads (strictly >= 1.0 m buffer)
  for (const { def, obb } of buildingObbs) {
    for (const [rName, rObb] of roadList) {
      const air = obbObbAir(obb, rObb);
      if (air < minRoadClearance) minRoadClearance = air;
      if (air < 1.0) {
        errors.push(`BUILDING_ON_ROAD: ${def.id} (${def.district}) overlaps ${rName} (air=${air.toFixed(2)}m)`);
      }
    }
  }

  // 2. Zero overlap between buildings themselves (>= 1.5 m breathing room)
  for (let i = 0; i < buildingObbs.length; i++) {
    for (let j = i + 1; j < buildingObbs.length; j++) {
      const a = buildingObbs[i];
      const b = buildingObbs[j];
      const air = obbObbAir(a.obb, b.obb);
      if (air < minBuildingClearance) minBuildingClearance = air;
      if (air < 1.5) {
        errors.push(`BUILDING_OVERLAP: ${a.def.id} vs ${b.def.id} (air=${air.toFixed(2)}m)`);
      }
    }
  }

  // 3. Every traffic signal pole strictly outside roads (sidewalk mount >= 0.55 m)
  for (const pole of WORLD_TRAFFIC_POLES) {
    const poleObb: OBB2D = { cx: pole.x, cz: pole.z, hx: 0.25, hz: 0.25, y0: 0, y1: 3.4 };
    for (const [rName, rObb] of roadList) {
      const air = obbObbAir(poleObb, rObb);
      if (air < 0.55) {
        errors.push(`POLE_IN_ROAD: ${pole.id} overlaps ${rName} (air=${air.toFixed(2)}m)`);
      }
    }
  }

  // 4. Every monorail pylon strictly clear of roads (>= 0.80 m) and buildings (>= 1.0 m)
  for (const py of WORLD_MONORAIL_PYLONS) {
    const pyObb: OBB2D = { cx: py.x, cz: py.z, hx: 0.8, hz: 0.8, y0: 0, y1: 12 };
    for (const [rName, rObb] of roadList) {
      const air = obbObbAir(pyObb, rObb);
      if (air < 0.8) {
        errors.push(`PYLON_IN_ROAD: ${py.id} overlaps ${rName} (air=${air.toFixed(2)}m)`);
      }
    }
    for (const { def, obb } of buildingObbs) {
      const air = obbObbAir(pyObb, obb);
      if (air < 1.0) {
        errors.push(`PYLON_IN_BUILDING: ${py.id} overlaps ${def.id} (air=${air.toFixed(2)}m)`);
      }
    }
  }

  // 5. Every Neo-Metro staging spot must be unobstructed (buildings, and roads unless district==="roads")
  const neoSpots = Object.values(WORLD_SPOTS).filter((s) => s.world === "neo_metro");
  for (const spot of neoSpots) {
    // Only check spots near ground level (y < 5m); rooftop spots stand cleanly atop building roofs
    if (spot.y > 5) continue;
    const cap = { x: spot.x, z: spot.z, y0: spot.y, y1: spot.y + 1.85, r: 0.35 };
    for (const { def, obb } of buildingObbs) {
      const air = capsuleObbAir(cap, obb);
      if (air < minSpotClearance) minSpotClearance = air;
      if (air < 0.2) {
        errors.push(`SPOT_BLOCKED_BY_BLDG: ${spot.id} blocked by ${def.id} (air=${air.toFixed(2)}m)`);
      }
    }
    if (spot.district !== "roads") {
      for (const [rName, rObb] of roadList) {
        const air = capsuleObbAir(cap, rObb);
        if (air < 0.2) {
          errors.push(`SPOT_IN_ROAD: ${spot.id} encroaches ${rName} (air=${air.toFixed(2)}m)`);
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    checkedBuildings: buildingObbs.length,
    checkedPoles: WORLD_TRAFFIC_POLES.length,
    checkedPylons: WORLD_MONORAIL_PYLONS.length,
    checkedSpots: neoSpots.length,
    minBuildingClearance: Number.isFinite(minBuildingClearance) ? minBuildingClearance : 99,
    minRoadClearance: Number.isFinite(minRoadClearance) ? minRoadClearance : 99,
    minSpotClearance: Number.isFinite(minSpotClearance) ? minSpotClearance : 99,
  };
}

export type { OBB2D };
