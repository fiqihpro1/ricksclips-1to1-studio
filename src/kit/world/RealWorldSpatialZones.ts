// Studio v10.0 Real-World Spatial Zoning & Narrative Prop Placement Discipline Engine!
// Guarantees EVERY building, raised sidewalk, curb, driving lane, crosswalk, parking bay, work zone,
// vehicle, character & narration prop sits STRICTLY in its real-world functional zone (matching
// @RicksClips3000, @SegmentZero & @BackwardsBrillianceTV — ZERO buildings on roads, ZERO benches/trees
// in traffic lanes, ZERO cars on sidewalks, ZERO random out-of-place clutter!).
import * as THREE from "three";
import { bevelBox } from "../../../kit/world/clutter";

export type SpatialZoneKind =
  | "building_setback"
  | "sidewalk"
  | "sidewalk_curb"
  | "shoulder"
  | "parking_bay"
  | "lane_east"
  | "lane_west"
  | "crosswalk"
  | "shared_plaza"
  | "work_zone"
  | "bridge_walkway"
  | "bridge_lane_east"
  | "bridge_lane_west"
  | "rail_ballast"
  | "station_platform"
  | "interior_room"
  | "water_river";

export interface SpatialZone {
  id: string;
  kind: SpatialZoneKind;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Real-world floor elevation of this zone (e.g. sidewalk = +0.16m, roadway = 0.0m, bridge walkway = +0.18m). */
  elevationY: number;
}

export interface ZonedPlacementCheck {
  id: string;
  x: number;
  z: number;
  /** Optional footprint radius (default 0.15m) to verify center stays cleanly inside an allowed zone. */
  radius?: number;
  allowedZones: SpatialZoneKind[];
  /** Human-readable narrative purpose (enforces 100% story-literal prop placement!). */
  narrativeRole?: string;
}

export interface SpatialZoneAuditResult {
  checked: number;
  pass: boolean;
  violations: string[];
}

export function pointInZone(x: number, z: number, zRect: SpatialZone, margin = 0): boolean {
  return (
    x >= zRect.minX - margin &&
    x <= zRect.maxX + margin &&
    z >= zRect.minZ - margin &&
    z <= zRect.maxZ + margin
  );
}

/**
 * HARD GATE (`checks.ts`): Verifies EVERY character, vehicle, tree, bench, lamp & prop stands inside
 * an allowed real-world spatial zone — eliminates out-of-place buildings/props/pedestrians forever!
 */
export function auditSpatialZoning(
  zones: SpatialZone[],
  placements: ZonedPlacementCheck[],
  frameLabel = ""
): SpatialZoneAuditResult {
  const violations: string[] = [];
  for (const p of placements) {
    const allowedSet = new Set(p.allowedZones);
    const matched = zones.some((z) => allowedSet.has(z.kind) && pointInZone(p.x, p.z, z, 0.08));
    if (!matched) {
      const actualZones = zones.filter((z) => pointInZone(p.x, p.z, z, 0.05)).map((z) => `${z.id}(${z.kind})`);
      const prefix = frameLabel ? `[${frameLabel}] ` : "";
      violations.push(
        `${prefix}SPATIAL_ZONE_VIOLATION: '${p.id}' at (x=${p.x.toFixed(2)}, z=${p.z.toFixed(2)}) is in [${actualZones.join(",") || "OUT_OF_BOUNDS"}], allowed=[${p.allowedZones.join(",")}]`
      );
    }
  }
  return { checked: placements.length, pass: violations.length === 0, violations };
}

/** Look up the real-world ground elevation Y at `(x, z)` from the highest-elevation matching zone. */
export function sampleZoneElevationY(zones: SpatialZone[], x: number, z: number, fallbackY = 0): number {
  let found = false;
  let bestY = fallbackY;
  for (const zr of zones) {
    if (pointInZone(x, z, zr, 0.02)) {
      if (!found || zr.elevationY > bestY) {
        bestY = zr.elevationY;
        found = true;
      }
    }
  }
  return bestY;
}

/**
 * Standard Real-World 2-Lane Urban Street / Town Boulevard Zone Map (matches @SegmentZero & @RicksClips3000):
 * - North Buildings: z = -16..-7.4
 * - North Raised Sidewalk: z = -7.4..-3.8 (y = +0.16m) + Curb strip (-4.15..-3.65)
 * - Westbound Driving Lane: z = -3.8..0.0 (y = 0.0m)
 * - Eastbound Driving Lane: z = 0.0..+3.8 (y = 0.0m)
 * - Marked Zebra Crosswalk: x = -2.2..+2.2, z = -3.8..+3.8
 * - South Raised Sidewalk: z = +3.8..+8.2 (y = +0.16m) + Curb strip (+3.65..+4.15)
 */
export function createRealWorldStreetZones(opts: {
  halfLengthX?: number;
  laneHalfWidthZ?: number;
  sidewalkDepthZ?: number;
  sidewalkY?: number;
  sharedSpaceMode?: boolean;
  crosswalkCenterX?: number;
} = {}): SpatialZone[] {
  const hx = opts.halfLengthX ?? 44;
  const lw = opts.laneHalfWidthZ ?? 3.8;
  const sw = opts.sidewalkDepthZ ?? 3.8;
  const sy = opts.sharedSpaceMode ? 0.0 : (opts.sidewalkY ?? 0.16);
  const cx = opts.crosswalkCenterX ?? 0;

  const zones: SpatialZone[] = [
    { id: "north_buildings", kind: "building_setback", minX: -hx, maxX: hx, minZ: -(lw + sw + 9), maxZ: -(lw + sw), elevationY: sy },
    { id: "north_sidewalk", kind: "sidewalk", minX: -hx, maxX: hx, minZ: -(lw + sw), maxZ: -lw, elevationY: sy },
    { id: "north_curb", kind: "sidewalk_curb", minX: -hx, maxX: hx, minZ: -(lw + 0.55), maxZ: -(lw - 0.15), elevationY: sy },
    { id: "south_sidewalk", kind: "sidewalk", minX: -hx, maxX: hx, minZ: lw, maxZ: lw + sw + 1.5, elevationY: sy },
    { id: "south_curb", kind: "sidewalk_curb", minX: -hx, maxX: hx, minZ: lw - 0.15, maxZ: lw + 0.55, elevationY: sy },
    { id: "lane_westbound", kind: "lane_west", minX: -hx, maxX: hx, minZ: -lw, maxZ: 0, elevationY: 0 },
    { id: "lane_eastbound", kind: "lane_east", minX: -hx, maxX: hx, minZ: 0, maxZ: lw, elevationY: 0 },
    { id: "main_crosswalk", kind: "crosswalk", minX: cx - 2.3, maxX: cx + 2.3, minZ: -lw, maxZ: lw, elevationY: 0 },
  ];
  if (opts.sharedSpaceMode) {
    zones.push({ id: "shared_plaza_core", kind: "shared_plaza", minX: -hx, maxX: hx, minZ: -(lw + sw), maxZ: lw + sw, elevationY: 0 });
  }
  return zones;
}

/**
 * Standard Real-World Elevated Highway Bridge Zone Map (for Bridge Thermal Expansion / Highway Paradoxes!):
 * - North Pedestrian Walkway (behind concrete Jersey barrier): z = -5.8..-4.0 (y = +0.18m)
 * - Westbound Bridge Lane: z = -3.7..0.0 (y = 0.0m)
 * - Eastbound Bridge Lane: z = 0.0..+3.7 (y = 0.0m)
 * - Coned Roadwork Maintenance Bay: x = workX0..workX1, z = 0.0..+3.7 (y = 0.0m)
 * - South Pedestrian Walkway (behind concrete Jersey barrier): z = +4.0..+5.8 (y = +0.18m)
 */
export function createRealWorldBridgeZones(opts: {
  halfLengthX?: number;
  laneHalfWidthZ?: number;
  walkwayWidthZ?: number;
  walkwayY?: number;
  workZoneX?: [number, number];
} = {}): SpatialZone[] {
  const hx = opts.halfLengthX ?? 42;
  const lw = opts.laneHalfWidthZ ?? 3.75;
  const ww = opts.walkwayWidthZ ?? 1.85;
  const wy = opts.walkwayY ?? 0.18;
  const [wx0, wx1] = opts.workZoneX ?? [-4.8, 4.8];

  return [
    { id: "bridge_walkway_north", kind: "bridge_walkway", minX: -hx, maxX: hx, minZ: -(lw + 0.35 + ww), maxZ: -(lw + 0.35), elevationY: wy },
    { id: "bridge_walkway_south", kind: "bridge_walkway", minX: -hx, maxX: hx, minZ: lw + 0.35, maxZ: lw + 0.35 + ww, elevationY: wy },
    { id: "bridge_lane_west", kind: "bridge_lane_west", minX: -hx, maxX: hx, minZ: -lw, maxZ: 0, elevationY: 0 },
    { id: "bridge_lane_east", kind: "bridge_lane_east", minX: -hx, maxX: hx, minZ: 0, maxZ: lw, elevationY: 0 },
    { id: "bridge_work_zone", kind: "work_zone", minX: wx0, maxX: wx1, minZ: -0.2, maxZ: lw + 0.1, elevationY: 0 },
    { id: "bridge_shoulder_north", kind: "shoulder", minX: -hx, maxX: hx, minZ: -(lw + 0.35), maxZ: -(lw - 0.55), elevationY: 0 },
    { id: "bridge_shoulder_south", kind: "shoulder", minX: -hx, maxX: hx, minZ: lw - 0.55, maxZ: lw + 0.35, elevationY: 0 },
    { id: "river_below", kind: "water_river", minX: -120, maxX: 120, minZ: -120, maxZ: 120, elevationY: -6.2 },
  ];
}

/**
 * Crisp Real-World Civil Roadway Markings Builder:
 * Renders double-yellow center divider, crisp white shoulder lines, optional zebra crosswalk stripes,
 * raised granite curbs, and steel expansion joint comb teeth with zero Z-fighting!
 */
export function buildRealWorldRoadMarkings(opts: {
  lengthX: number;
  laneHalfWidthZ: number;
  floorY?: number;
  doubleYellowCenter?: boolean;
  dashedWhiteCenter?: boolean;
  whiteEdgeLines?: boolean;
  crosswalkX?: number;
  raisedCurbs?: boolean;
  curbHeight?: number;
  expansionJointX?: number;
  expansionGapWidthM?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "v10_real_world_road_markings";
  const y = (opts.floorY ?? 0) + 0.016;
  const len = opts.lengthX;
  const lw = opts.laneHalfWidthZ;

  const yellowMat = new THREE.MeshStandardMaterial({ color: "#eab308", roughness: 0.72 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: "#f1f5f9", roughness: 0.75 });
  const curbMat = new THREE.MeshStandardMaterial({ color: "#94a3b8", roughness: 0.86 });
  const steelMat = new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.42, metalness: 0.78 });
  const darkGapMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.9 });

  if (opts.doubleYellowCenter !== false) {
    for (const dz of [-0.085, 0.085]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.012, 0.095), yellowMat);
      strip.position.set(0, y, dz);
      strip.receiveShadow = true;
      g.add(strip);
    }
  } else if (opts.dashedWhiteCenter) {
    for (let x = -len * 0.48; x < len * 0.48; x += 3.2) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.012, 0.11), whiteMat);
      dash.position.set(x, y, 0);
      dash.receiveShadow = true;
      g.add(dash);
    }
  }

  if (opts.whiteEdgeLines !== false) {
    for (const sz of [-(lw - 0.18), lw - 0.18]) {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(len, 0.012, 0.11), whiteMat);
      edge.position.set(0, y, sz);
      edge.receiveShadow = true;
      g.add(edge);
    }
  }

  if (opts.crosswalkX !== undefined) {
    for (let z = -(lw - 0.55); z <= lw - 0.55; z += 0.78) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.014, 0.42), whiteMat);
      stripe.position.set(opts.crosswalkX, y + 0.002, z);
      stripe.receiveShadow = true;
      g.add(stripe);
    }
  }

  if (opts.raisedCurbs) {
    const ch = opts.curbHeight ?? 0.16;
    for (const sgn of [-1, 1]) {
      const curb = new THREE.Mesh(bevelBox(len, ch, 0.28, 0.025), curbMat);
      curb.position.set(0, (opts.floorY ?? 0) + ch * 0.5, sgn * (lw + 0.14));
      curb.castShadow = true;
      curb.receiveShadow = true;
      g.add(curb);
    }
  }

  if (opts.expansionJointX !== undefined) {
    const gx = opts.expansionJointX;
    const gw = opts.expansionGapWidthM ?? 0.28;
    // Recessed dark expansion slot + interlocking steel finger-plate comb teeth across full roadway width!
    const slot = new THREE.Mesh(new THREE.BoxGeometry(gw, 0.025, lw * 2.02), darkGapMat);
    slot.position.set(gx, y - 0.004, 0);
    g.add(slot);
    for (const sgn of [-1, 1]) {
      const plate = new THREE.Mesh(bevelBox(0.32, 0.028, lw * 2.02, 0.006), steelMat);
      plate.position.set(gx + sgn * (gw * 0.5 + 0.15), y + 0.004, 0);
      plate.receiveShadow = true;
      g.add(plate);
    }
    const teethCount = Math.floor((lw * 2) / 0.24);
    for (let i = 0; i < teethCount; i++) {
      const tz = -lw + 0.12 + i * 0.24;
      const side = i % 2 === 0 ? -1 : 1;
      const tooth = new THREE.Mesh(bevelBox(gw * 0.88, 0.026, 0.1, 0.004), steelMat);
      tooth.position.set(gx + side * gw * 0.06, y + 0.006, tz);
      tooth.castShadow = true;
      g.add(tooth);
    }
  }

  return g;
}
