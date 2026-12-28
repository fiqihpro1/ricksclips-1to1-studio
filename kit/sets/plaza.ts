// Dedicated Civic Plaza set: raised pedestrian stone terrace, Classical City Hall, flanking trees/lamps/benches & transverse avenue.
import * as THREE from "three";
import { Builder } from "../builder";
import { getStudioMaterial } from "../assets/materials";
import { roundedBox } from "../materials";
import { makeHaloSprite } from "../vfx3d";
import { cloneGameModel, makePbrMaterial } from "./glb";

export interface PlazaOpts {
  night?: boolean;
  seed?: number;
}

/** Classical stone City Hall building with stepped marble stairs, fluted columns & triangular pediment. */
export function buildClassicalCityHall(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = getStudioMaterial("city_hall_stone", {
    texPrefix: "Marble012",
    color: "#F2ECE2",
    repeat: [4, 2],
    roughness: 0.72,
    normalScale: 0.75,
  });
  const trimMat = getStudioMaterial("city_hall_trim", {
    texPrefix: "concrete_wall_001",
    color: "#CEC6B8",
    repeat: [4, 2],
    roughness: 0.82,
    normalScale: 0.85,
  });
  const darkDoorMat = new THREE.MeshStandardMaterial({ color: "#2d3340", roughness: 0.55 });
  const brassMat = new THREE.MeshStandardMaterial({ color: "#d6a438", roughness: 0.25, metalness: 0.85 });

  // Main building block (width 7.2m, z centered around -0.8 relative to portico front)
  const block = new THREE.Mesh(roundedBox(7.2, 3.8, 1.8, 0.08), stoneMat);
  block.position.set(0, 2.0, -0.75);
  block.castShadow = true;
  block.receiveShadow = true;
  g.add(block);

  // Three stepped marble entrance stairs
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(roundedBox(7.6 - i * 0.25, 0.14, 2.2 - i * 0.25, 0.025), trimMat);
    step.position.set(0, 0.07 + i * 0.14, 0.0);
    step.receiveShadow = true;
    g.add(step);
  }

  // Recessed double doors + brass handles
  const door = new THREE.Mesh(roundedBox(1.4, 2.1, 0.18, 0.03), darkDoorMat);
  door.position.set(0, 1.45, 0.16);
  g.add(door);
  for (const sx of [-0.14, 0.14]) {
    const knob = new THREE.Mesh(roundedBox(0.05, 0.28, 0.06, 0.01), brassMat);
    knob.position.set(sx, 1.25, 0.26);
    g.add(knob);
  }

  // Fluted classical columns with beveled square plinth & capital rings
  const shaftGeo = new THREE.CylinderGeometry(0.17, 0.2, 3.1, 20);
  const plinthGeo = roundedBox(0.52, 0.22, 0.52, 0.03);
  const capGeo = new THREE.CylinderGeometry(0.26, 0.19, 0.18, 20);
  for (const px of [-2.85, -1.45, 1.45, 2.85]) {
    const pl = new THREE.Mesh(plinthGeo, trimMat);
    pl.position.set(px, 0.45, 0.32);
    const sh = new THREE.Mesh(shaftGeo, stoneMat);
    sh.position.set(px, 2.1, 0.32);
    sh.castShadow = true;
    const cap = new THREE.Mesh(capGeo, trimMat);
    cap.position.set(px, 3.7, 0.32);
    g.add(pl, sh, cap);
  }

  // Entablature beam + triangular classical pediment roof
  const beam = new THREE.Mesh(roundedBox(7.6, 0.36, 2.15, 0.05), trimMat);
  beam.position.set(0, 3.95, -0.35);
  g.add(beam);

  const pedShape = new THREE.Shape();
  pedShape.moveTo(-3.9, 0);
  pedShape.lineTo(0, 1.25);
  pedShape.lineTo(3.9, 0);
  pedShape.closePath();
  const pedGeo = new THREE.ExtrudeGeometry(pedShape, {
    depth: 2.2,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  const ped = new THREE.Mesh(pedGeo, stoneMat);
  ped.position.set(0, 4.13, -1.45);
  ped.castShadow = true;
  g.add(ped);

  return g;
}

/** Complete pedestrian Civic Plaza with Classical City Hall, stone square, protective curb, flanking trees/lamps & avenue in front. */
export function buildCivicPlaza(opts: PlazaOpts = {}): {
  group: THREE.Group;
  lamps: { pos: [number, number, number]; color: string; strength: number; reach: number }[];
} {
  const night = opts.night ?? false;
  const g = new THREE.Group();
  const lamps: { pos: [number, number, number]; color: string; strength: number; reach: number }[] = [];

  const plazaMat = makePbrMaterial("sidewalk", {
    color: night ? "#7c89a6" : "#d8dfe8",
    repeat: [6, 5],
    roughness: 0.78,
    normalScale: 0.75,
  });
  const trimMat = makePbrMaterial("concrete", {
    color: night ? "#626d8a" : "#c2cad8",
    repeat: [4, 2],
    roughness: 0.75,
    normalScale: 0.5,
  });
  const roadMat = makePbrMaterial("asphalt", {
    color: night ? "#62708c" : "#8d98ad",
    repeat: [8, 3],
    roughness: 0.86,
    normalScale: 0.9,
  });
  const stripeMat = new THREE.MeshStandardMaterial({ color: "#f6d148", roughness: 0.5 });
  const bollardMat = new THREE.MeshStandardMaterial({ color: "#2d3342", roughness: 0.42, metalness: 0.55 });

  const b = new Builder();

  // Raised pedestrian square (x in [-14, +14], z in [-10, +5.4], top at y = 0.0)
  b.box(28, 0.24, 15.4, plazaMat, 0, -0.12, -2.3, 0);
  // Decorative stone border walkway leading up to City Hall steps
  b.box(4.8, 0.02, 7.2, trimMat, 0, 0.01, 0.5, 0);
  // Curb separating plaza (z = +5.4) from transverse avenue
  b.box(28, 0.18, 0.34, trimMat, 0, 0.05, 5.55, 0.02);

  // Transverse Avenue running cleanly horizontally IN FRONT of the plaza (z in [+5.7, +15.0])
  b.box(36, 0.18, 9.4, roadMat, 0, -0.15, 10.4, 0);
  for (let x = -14; x <= 14; x += 4.2) {
    b.box(2.0, 0.015, 0.18, stripeMat, x, -0.05, 10.4, 0);
  }

  // Protective bollards along plaza front edge
  for (let bx = -9; bx <= 9; bx += 2.25) {
    b.cyl(0.08, 0.78, bollardMat, bx, 0.39, 5.15, [0, 0, 0], 14);
  }

  // Flanking urban backdrop buildings far left & right (|x| >= 11.8) framing the square
  const sideColors = ["#cf855e", "#7697c2", "#c8ab80", "#84a182"];
  let idx = 0;
  for (const sx of [-1, 1]) {
    for (const bz of [-4.5, 1.5]) {
      const h = 7.2 + (idx % 3) * 1.8;
      const mat = makePbrMaterial(idx % 2 === 0 ? "brick" : "plaster", {
        color: sideColors[idx % sideColors.length],
        repeat: [2, 3],
        roughness: 0.78,
      });
      b.box(5.6, h, 5.4, mat, sx * 12.2, h / 2, bz, 0.08);
      b.box(5.85, 0.24, 5.65, trimMat, sx * 12.2, h + 0.1, bz, 0.04);
      idx++;
    }
  }
  g.add(b.done());

  // Classical City Hall resting squarely on the rear plaza terrace (steps end at z = -2.9)
  const hall = buildClassicalCityHall();
  hall.position.set(0, 0, -4.0);
  g.add(hall);

  // Symmetric Poly Haven plaza trees, streetlamps, benches & trash cans
  for (const [tx, tz, ry] of [
    [-6.2, -2.6, 0.3],
    [6.2, -2.6, 1.9],
    [-7.6, 2.8, 1.1],
    [7.6, 2.8, 2.7],
  ] as const) {
    const planter = cloneGameModel("planter_box_01", 0.58, { pos: [tx, 0, tz], rotY: ry });
    if (planter) g.add(planter);
    const tree = cloneGameModel("tree_small_02", 4.35, { pos: [tx, 0.14, tz], rotY: ry * 1.5 });
    if (tree) g.add(tree);
  }

  for (const sx of [-1, 1]) {
    const lamp = cloneGameModel("street_lamp_01", 4.45, {
      pos: [sx * 5.2, 0, 4.3],
      rotY: sx > 0 ? Math.PI : 0,
    });
    if (lamp) g.add(lamp);
    if (night) {
      const pos: [number, number, number] = [sx * 4.85, 4.15, 4.3];
      lamps.push({ pos, color: "#ffc970", strength: 0.82, reach: 7.0 });
      const sp = makeHaloSprite("#ffcf78", 2.2, 0.58);
      sp.position.set(...pos);
      g.add(sp);
    }

    const bench = cloneGameModel("modular_street_seating", 0.78, {
      pos: [sx * 5.4, 0, 0.8],
      rotY: sx > 0 ? -Math.PI / 2 : Math.PI / 2,
    });
    if (bench) g.add(bench);
  }

  const bin = cloneGameModel("metal_trash_can", 0.92, { pos: [6.0, 0, 4.1], rotY: -0.4 });
  if (bin) g.add(bin);

  return { group: g, lamps };
}
