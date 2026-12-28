import * as THREE from "three";
import { getStudioMaterial, neonGlow } from "../assets/materials";
import { cloneGameModel, makePbrMaterial } from "../sets/glb";
import { buildInteriorRoom } from "../sets/interior";
import { buildSign3D } from "../sets/diegetic";
import { buildHologramBillboard } from "./architecture";
import { bevelBox, buildBeveledPedestal, buildCatenaryCable, buildDesktopMonitor, buildMediaConsole } from "./clutter";

export type InteriorKind =
  | "scifi_corridor"
  | "scifi_command_lab"
  | "cafe_interior"
  | "hq_office"
  | "police_station"
  | "hospital_clinic"
  | "podcast_tv_studio"
  | "cyber_apartment"
  | "studio_void";

function markShared<T extends THREE.Object3D>(obj: T): T {
  obj.userData.sharedAsset = true;
  obj.traverse((c) => {
    c.userData.sharedAsset = true;
  });
  return obj;
}

function tryAddModel(
  parent: THREE.Group,
  key: string,
  targetHeight: number,
  pos: [number, number, number],
  rotY = 0,
  opts: { maxDim?: number; castShadow?: boolean } = {}
): THREE.Group | null {
  const m = cloneGameModel(key, targetHeight, {
    pos,
    rotY,
    maxDim: opts.maxDim,
    castShadow: opts.castShadow ?? true,
  });
  if (!m) return null;
  parent.add(m);
  return m;
}

/**
 * 9 Pre-Dressed Modular Interior Stages ready for instant camera & actor staging.
 */
export function buildWorldInterior(kind: InteriorKind): THREE.Group {
  const g = new THREE.Group();
  g.name = `interior_${kind}`;

  if (kind === "scifi_corridor") {
    const hall = tryAddModel(g, "space_ship_hallway", 4.6, [0, 0, 0], 0, { maxDim: 16 });
    if (hall) return markShared(g);
    g.add(buildInteriorRoom({ wallColor: "#1E293B", floorMode: "checker", width: 8, depth: 10, height: 4.2, night: true }));
    return markShared(g);
  }

  if (kind === "studio_void") {
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(9, 9, 0.12, 48),
      getStudioMaterial("studio_cyclorama_v6", {
        texPrefix: "Marble012",
        color: "#E8EEF5",
        repeat: [8, 8],
        roughness: 0.72,
        normalScale: 0.35,
      })
    );
    floor.position.set(0, -0.06, 0);
    floor.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(8.9, 0.08, 8, 64), neonGlow("#38BDF8", 1.8));
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.01;
    g.add(floor, rim);
    return markShared(g);
  }

  if (kind === "scifi_command_lab") {
    const room = buildInteriorRoom({
      wallColor: "#25344E",
      wallTex: "concrete",
      floorMode: "checker",
      width: 10.5,
      depth: 10,
      height: 4.4,
      monitors: true,
      dualMonitor: true,
      accentHex: "#00E5FF",
      night: true,
    });
    g.add(room);
    const tileFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(10.2, 9.6).rotateX(-Math.PI / 2),
      getStudioMaterial("scifi_lab_floor", {
        texPrefix: "Tiles140",
        color: "#52657D",
        repeat: [6, 6],
        roughness: 0.72,
        metalness: 0.38,
        normalScale: 1.1,
      })
    );
    tileFloor.position.y = 0.003;
    tileFloor.receiveShadow = true;
    g.add(tileFloor);

    const holo = buildHologramBillboard("COMMAND CORE", "ORBITAL TELEMETRY • LIVE", "#00E5FF", 3.6, 1.5);
    holo.position.set(0, 2.5, -4.7);
    g.add(holo);

    for (const yLed of [0.16, 4.05]) {
      const trim = new THREE.Mesh(bevelBox(10.1, 0.07, 0.07, 0.02), neonGlow("#00E5FF", 2.2));
      trim.position.set(0, yLed, -4.82);
      g.add(trim);
    }

    const pedIon = buildBeveledPedestal(1.1, 0.82, 1.1, "#00E5FF");
    pedIon.position.set(-2.5, 0, -2.5);
    const pedHelm = buildBeveledPedestal(0.7, 0.85, 0.7, "#38BDF8");
    pedHelm.position.set(2.4, 0, -2.6);
    g.add(pedIon, pedHelm);

    tryAddModel(g, "primary_ion_drive", 1.3, [-2.5, 0.82, -2.5], 0.4, { maxDim: 1.5 });
    tryAddModel(g, "damaged_helmet", 0.48, [2.4, 0.85, -2.6], -0.45, { maxDim: 0.52 });
    tryAddModel(g, "industrial_microscope", 0.52, [-0.95, 0.78, -1.25], 0.25, { maxDim: 0.52 });
    tryAddModel(g, "classic_laptop", 0.4, [0.15, 0.78, -1.1], -0.1, { maxDim: 0.4 });
    tryAddModel(g, "circuit_board", 0.26, [0.95, 0.78, -1.18], 0.15, { maxDim: 0.26 });
    tryAddModel(g, "modular_airduct_rectangular_01", 1.2, [0, 3.85, -4.5], 0, { maxDim: 2.2, castShadow: false });
    tryAddModel(g, "modular_electric_cables", 0.3, [-1.5, 0.02, -2.2], 0.4, { maxDim: 0.9, castShadow: false });
    g.add(buildCatenaryCable([-2.5, 0.7, -2.5], [-0.4, 0.72, -1.5], 0.18, 0.02, "#00E5FF"));
    return markShared(g);
  }

  if (kind === "cafe_interior") {
    g.add(
      buildInteriorRoom({
        wallColor: "#F3E5D0",
        wallTex: "plaster",
        floorMode: "wood",
        width: 9.5,
        depth: 9.5,
        height: 4.0,
        accentHex: "#F59E0B",
      })
    );
    const sign = buildSign3D({ width: 2.2, height: 0.7, lines: ["KOPI & CLIPS", "ESPRESSO BAR"], bg: "#1E1B2E", fg: "#FDE047" });
    sign.position.set(-2.0, 2.55, -4.5);
    g.add(sign);

    const counterBodyM = getStudioMaterial("cafe_counter_wood", {
      texPrefix: "oak_wood_planks",
      color: "#7C543A",
      repeat: [3, 1],
      roughness: 0.75,
    });
    const counterTopM = getStudioMaterial("cafe_counter_top", {
      texPrefix: "Marble012",
      color: "#F3EFE8",
      repeat: [3, 1],
      roughness: 0.4,
    });
    const counterBody = new THREE.Mesh(bevelBox(3.4, 0.82, 0.72, 0.03), counterBodyM);
    counterBody.position.set(-1.0, 0.41, -2.6);
    counterBody.castShadow = true;
    counterBody.receiveShadow = true;
    const counterTop = new THREE.Mesh(bevelBox(3.48, 0.06, 0.78, 0.02), counterTopM);
    counterTop.position.set(-1.0, 0.85, -2.6);
    counterTop.castShadow = true;
    counterTop.receiveShadow = true;
    g.add(counterBody, counterTop);

    tryAddModel(g, "espresso_machine", 0.62, [-1.4, 0.88, -2.6], 0, { maxDim: 0.62 });
    tryAddModel(g, "coffee_mug", 0.12, [-0.5, 0.88, -2.5], 0, { maxDim: 0.12 });
    tryAddModel(g, "mini_bar", 1.15, [2.6, 0, -2.8], -0.3);
    tryAddModel(g, "sheen_chair", 0.9, [1.5, 0, -1.5], -0.4);
    tryAddModel(g, "SchoolChair_01", 0.82, [-2.4, 0, -1.2], 0.3);
    tryAddModel(g, "pachira_aquatica_01", 1.6, [-3.3, 0, -2.9], 0);
    return markShared(g);
  }

  if (kind === "hq_office") {
    g.add(
      buildInteriorRoom({
        wallColor: "#E8E2D6",
        wallTex: "plaster",
        floorMode: "checker",
        rugTex: "Carpet012",
        rugColor: "#B8A99A",
        width: 10,
        depth: 9.5,
        height: 4.2,
        monitors: true,
        accentHex: "#F59E0B",
      })
    );
    const marble = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 9.0).rotateX(-Math.PI / 2),
      getStudioMaterial("hq_marble_floor", {
        texPrefix: "Marble016",
        color: "#EAE4DC",
        repeat: [6, 6],
        roughness: 0.55,
        normalScale: 0.75,
      })
    );
    marble.position.y = 0.003;
    marble.receiveShadow = true;
    g.add(marble);
    tryAddModel(g, "glam_velvet_sofa", 0.95, [-2.3, 0, -2.0], 0.45);
    tryAddModel(g, "wood_leather_sofa", 0.92, [2.4, 0, -2.6], -0.5);
    tryAddModel(g, "iridescence_lamp", 1.75, [2.1, 0, -1.5], 0);
    tryAddModel(g, "glass_vase_flowers", 0.42, [0.45, 0.78, -1.25], 0, { maxDim: 0.42 });
    tryAddModel(g, "chess_luxury", 0.14, [-0.15, 0.78, -1.22], 0.2, { maxDim: 0.44 });
    tryAddModel(g, "Chandelier_01", 1.1, [0, 3.0, -0.8], 0, { castShadow: false });
    return markShared(g);
  }

  if (kind === "police_station") {
    g.add(
      buildInteriorRoom({
        wallColor: "#DCE4EE",
        wallTex: "concrete",
        floorMode: "checker",
        width: 10,
        depth: 9.5,
        height: 4.0,
        monitors: true,
        accentHex: "#FACC15",
      })
    );
    const board = buildSign3D({
      width: 2.8,
      height: 1.2,
      lines: ["POLRES METRO", "KASUS HARI INI:", "ZERO CLIPPING"],
      bg: "#162447",
      fg: "#FACC15",
      border: "#0F172A",
    });
    board.position.set(0, 2.35, -4.5);
    g.add(board);
    tryAddModel(g, "classic_laptop", 0.4, [0.05, 0.78, -1.12], 0.15, { maxDim: 0.4 });
    tryAddModel(g, "clipboard", 0.04, [0.48, 0.78, -1.06], -0.2, { maxDim: 0.3 });
    tryAddModel(g, "binder_notebook", 0.06, [0.82, 0.78, -1.28], 0.25, { maxDim: 0.3 });
    tryAddModel(g, "Megaphone_01", 0.26, [1.05, 0.78, -1.35], 0.45, { maxDim: 0.36 });
    tryAddModel(g, "SchoolChair_01", 0.84, [2.2, 0, -1.9], -0.5);
    tryAddModel(g, "WetFloorSign_01", 0.62, [2.6, 0, -0.8], -0.35, { maxDim: 0.62 });
    return markShared(g);
  }

  if (kind === "hospital_clinic") {
    g.add(
      buildInteriorRoom({
        wallColor: "#F0F9FF",
        wallTex: "plaster",
        floorMode: "checker",
        width: 10,
        depth: 9.5,
        height: 4.0,
        monitors: true,
        accentHex: "#10B981",
      })
    );
    const floorM = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 9.0).rotateX(-Math.PI / 2),
      getStudioMaterial("hospital_tile_floor", {
        texPrefix: "Tiles143",
        color: "#E8F6FF",
        repeat: [6, 6],
        roughness: 0.68,
        normalScale: 0.9,
      })
    );
    floorM.position.y = 0.003;
    floorM.receiveShadow = true;
    g.add(floorM);
    const sign = buildHologramBillboard("BIO MEDLAB", "DIAGNOSTICS • SECTOR SW", "#10B981", 2.8, 1.15);
    sign.position.set(0, 2.45, -4.5);
    g.add(sign);
    const medPed = buildBeveledPedestal(0.75, 0.85, 0.75, "#10B981");
    medPed.position.set(2.4, 0, -2.5);
    const vitMon = buildDesktopMonitor(0.62, 0.38, "#10B981", "VITALS OK", false);
    vitMon.position.set(2.4, 0.85, -2.5);
    vitMon.rotation.y = -0.35;
    g.add(medPed, vitMon);

    tryAddModel(g, "wheelchair_01", 1.05, [-2.5, 0, -2.0], 0.55);
    tryAddModel(g, "chemistry_set", 0.48, [0.42, 0.78, -1.25], 0, { maxDim: 0.48 });
    tryAddModel(g, "clipboard", 0.04, [-0.1, 0.78, -1.06], 0.15, { maxDim: 0.3 });
    tryAddModel(g, "WetFloorSign_01", 0.6, [3.1, 0, -1.0], -0.4, { maxDim: 0.6 });
    return markShared(g);
  }

  if (kind === "podcast_tv_studio") {
    g.add(
      buildInteriorRoom({
        wallColor: "#24263B",
        wallTex: "concrete",
        floorMode: "wood",
        width: 9.5,
        depth: 9.0,
        height: 4.0,
        monitors: true,
        accentHex: "#EC4899",
        night: true,
      })
    );
    const onAir = buildHologramBillboard("ON AIR • LIVE", "RICKSCLIPS PODCAST STUDIO", "#EC4899", 3.2, 1.3);
    onAir.position.set(0, 2.45, -4.3);
    g.add(onAir);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 10, 32), neonGlow("#00E5FF", 2.4));
    ring.position.set(-2.3, 1.65, -2.2);
    g.add(ring);

    for (const [tx, tz] of [
      [-2.3, -2.2],
      [2.4, -2.2],
    ]) {
      const stand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.12, 1.15, 10),
        getStudioMaterial("studio_tripod", { texPrefix: "Metal049A", color: "#334155", metalness: 0.8, roughness: 0.3 })
      );
      stand.position.set(tx, 0.575, tz);
      stand.castShadow = true;
      g.add(stand);
    }

    for (const [bx, col] of [
      [-3.4, "#EC4899"],
      [3.4, "#00E5FF"],
    ] as [number, string][]) {
      const bar = new THREE.Mesh(bevelBox(0.08, 2.4, 0.08, 0.02), neonGlow(col, 2.3));
      bar.position.set(bx, 1.9, -4.35);
      g.add(bar);
    }

    tryAddModel(g, "Camera_01", 0.34, [-2.3, 1.15, -2.2], 0.3, { maxDim: 0.34 });
    tryAddModel(g, "steampunk_camera", 0.36, [2.4, 1.15, -2.2], -0.4, { maxDim: 0.36 });
    tryAddModel(g, "gaming_console", 0.14, [0.5, 0.78, -1.2], 0, { maxDim: 0.34 });
    tryAddModel(g, "boombox_three", 0.32, [-0.85, 0.78, -1.3], 0.25, { maxDim: 0.42 });
    g.add(buildCatenaryCable([-2.3, 1.15, -2.2], [-0.4, 0.78, -1.4], 0.35, 0.015, "#0F172A"));
    return markShared(g);
  }

  // cyber_apartment (proportional furniture & hand-sized gamepad — zero giant scaling)
  g.add(
    buildInteriorRoom({
      wallColor: "#2E2C47",
      wallTex: "concrete",
      floorMode: "wood",
      rugTex: "Carpet012",
      rugColor: "#6D5D8E",
      width: 9.5,
      depth: 9.0,
      height: 4.0,
      monitors: true,
      accentHex: "#A855F7",
      night: true,
    })
  );
  const neon = buildHologramBillboard("LOFT 42", "CYBER APARTMENT", "#A855F7", 2.6, 1.1);
  neon.position.set(0, 2.45, -4.3);
  g.add(neon);

  for (const [yLed, col] of [
    [3.88, "#A855F7"],
    [0.14, "#00E5FF"],
  ] as [number, string][]) {
    const strip = new THREE.Mesh(bevelBox(8.8, 0.06, 0.06, 0.015), neonGlow(col, 2.3));
    strip.position.set(0, yLed, -4.35);
    g.add(strip);
  }

  tryAddModel(g, "sofa_02", 0.92, [-2.3, 0, -2.5], 0.42);
  tryAddModel(g, "CoffeeTable_01", 0.46, [-1.55, 0, -1.65], 0, { maxDim: 1.0 });

  const mediaCons = buildMediaConsole(1.6, 0.52, 0.46, "#A855F7");
  mediaCons.position.set(2.45, 0, -2.65);
  mediaCons.rotation.y = -0.45;
  g.add(mediaCons);
  tryAddModel(g, "Television_01", 0.72, [2.45, 0.52, -2.65], -0.45, { maxDim: 0.92 });

  // Fixed proportional gamepad & console cleanly resting on desk top (y = 0.78)
  tryAddModel(g, "gamepad", 0.06, [0.22, 0.78, -1.08], 0.35, { maxDim: 0.24 });
  tryAddModel(g, "gaming_console", 0.14, [0.65, 0.78, -1.16], -0.2, { maxDim: 0.34 });
  g.add(buildCatenaryCable([2.45, 0.5, -2.65], [0.7, 0.76, -1.2], 0.32, 0.014, "#111827"));
  return markShared(g);
}
