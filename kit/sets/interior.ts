// Game-grade 3D Interior Room (office, police HQ, lab) with PBR wood/plaster walls & Poly Haven furniture.
import * as THREE from "three";
import { Builder } from "../builder";
import { getStudioMaterial } from "../assets/materials";
import { bevelBox, buildAcUnit, buildCatenaryCable, buildDesktopMonitor, buildOfficeChair, buildPaperStack } from "../world/clutter";
import { makeHaloSprite, makeLightShaft } from "../vfx3d";
import { cloneGameModel, getGameTexture, makePbrMaterial } from "./glb";

export interface InteriorOpts {
  width?: number;
  depth?: number;
  height?: number;
  wallColor?: string;
  wallTex?: "plaster" | "concrete" | "brick";
  floorMode?: "wood" | "checker";
  rugTex?: "Carpet012" | "dirty_carpet" | null;
  rugColor?: string;
  monitors?: boolean;
  dualMonitor?: boolean;
  accentHex?: string;
  night?: boolean;
}

function makeWoodFloorTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d")!;
  const tones = ["#a56e43", "#98633a", "#b0784c", "#8f5b34"];
  const rows = 8;
  for (let r = 0; r < rows; r++) {
    x.fillStyle = tones[(r * 3) % tones.length];
    x.fillRect(0, (r * 512) / rows, 512, 512 / rows);
    x.fillStyle = "rgba(45, 24, 14, 0.35)";
    x.fillRect(0, (r * 512) / rows, 512, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.anisotropy = 16;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeCheckerFloorTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d")!;
  const n = 4;
  const s = 512 / n;
  for (let r = 0; r < n; r++) {
    for (let col = 0; col < n; col++) {
      x.fillStyle = (r + col) % 2 === 0 ? "#ebe6dc" : "#3a4254";
      x.fillRect(col * s, r * s, s, s);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.anisotropy = 16;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildInteriorRoom(opts: InteriorOpts = {}): THREE.Group {
  const w = opts.width ?? 8.5;
  const d = opts.depth ?? 7.5;
  const h = opts.height ?? 4.2;
  const night = opts.night ?? false;
  const accentHex = opts.accentHex ?? "#00E5FF";
  const g = new THREE.Group();

  const floorMat =
    opts.floorMode === "checker"
      ? new THREE.MeshStandardMaterial({
          map: makeCheckerFloorTex(),
          normalMap: getGameTexture("Tiles141_nor", [6, 6]) ?? undefined,
          normalScale: new THREE.Vector2(0.55, 0.55),
          roughnessMap: getGameTexture("Tiles141_rough", [6, 6]) ?? undefined,
          roughness: 0.62,
          metalness: 0.08,
        })
      : getStudioMaterial(`int_wood_floor_${night ? "n" : "d"}`, {
          texPrefix: "oak_wood_planks",
          color: "#E6CBB0",
          repeat: [4, 4],
          roughness: 0.88,
          normalScale: 0.95,
        });
  if (opts.floorMode !== "checker" && !(floorMat as THREE.MeshStandardMaterial).map) {
    (floorMat as THREE.MeshStandardMaterial).map = makeWoodFloorTex();
  }

  const wallTexPrefix =
    opts.wallTex === "concrete" ? "concrete_wall_001" : opts.wallTex === "brick" ? "brick" : "plaster";
  const wallColor = opts.wallColor ?? (night ? "#4E5F8E" : "#E6EBF3");
  const wallMat = getStudioMaterial(`int_wall_${wallTexPrefix}_${wallColor}`, {
    texPrefix: wallTexPrefix,
    color: wallColor,
    repeat: [5, 2.5],
    roughness: 0.96,
    normalScale: 0.95,
  });
  const wainscotMat = getStudioMaterial(`int_wainscot_${night ? "n" : "d"}`, {
    texPrefix: "oak_wood_planks",
    color: night ? "#5C5278" : "#9C7152",
    repeat: [5, 1],
    roughness: 0.8,
    normalScale: 0.75,
  });
  const trimMat = getStudioMaterial(`int_trim_${night ? "n" : "d"}`, {
    texPrefix: "wood",
    color: night ? "#323D63" : "#6D5241",
    repeat: [4, 1],
    roughness: 0.68,
  });
  const deskMat = getStudioMaterial("int_desk_fallback", {
    texPrefix: "oak_wood_planks",
    color: "#A6734D",
    repeat: [2, 1],
    roughness: 0.65,
  });
  const metalMat = getStudioMaterial("int_metal", {
    texPrefix: "Metal049A",
    color: "#606E85",
    roughness: 0.38,
    metalness: 0.65,
  });
  const winGlowMat = new THREE.MeshBasicMaterial({ color: night ? "#4a6cd4" : "#fff4d9", toneMapped: false });

  // Build structural envelope separately with castShadow = false so room ceiling never blocks directional sun shadows
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), floorMat);
  floorMesh.position.set(0, -0.1, 0);
  floorMesh.receiveShadow = true;
  floorMesh.castShadow = false;

  const ceilingMesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), wallMat);
  ceilingMesh.position.set(0, h + 0.1, 0);
  ceilingMesh.receiveShadow = true;
  ceilingMesh.castShadow = false;

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.2), wallMat);
  backWall.position.set(0, h / 2, -d / 2);
  backWall.receiveShadow = true;
  backWall.castShadow = false;

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, h, d), wallMat);
  leftWall.position.set(-w / 2, h / 2, 0);
  leftWall.receiveShadow = true;
  leftWall.castShadow = false;

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, h, d), wallMat);
  rightWall.position.set(w / 2, h / 2, 0);
  rightWall.receiveShadow = true;
  rightWall.castShadow = false;

  g.add(floorMesh, ceilingMesh, backWall, leftWall, rightWall);

  // Optional woven PBR area rug on floor
  if (opts.rugTex) {
    const rugMat = getStudioMaterial(`int_rug_${opts.rugTex}_${opts.rugColor ?? "def"}`, {
      texPrefix: opts.rugTex,
      color: opts.rugColor ?? "#CBD5E1",
      repeat: [4, 4],
      roughness: 0.98,
      normalScale: 1.0,
    });
    const rug = new THREE.Mesh(bevelBox(w * 0.48, 0.014, d * 0.38, 0.005), rugMat);
    rug.position.set(0, 0.007, -0.5);
    rug.receiveShadow = true;
    g.add(rug);
  }

  const b = new Builder();

  // Lower wainscoting + crown molding + baseboards (walls/ceiling are already placed above)
  b.box(w - 0.1, 0.92, 0.05, wainscotMat, 0, 0.46, -d / 2 + 0.11, 0.01);
  b.box(0.05, 0.92, d - 0.1, wainscotMat, -w / 2 + 0.11, 0.46, 0, 0.01);
  b.box(w, 0.16, 0.06, trimMat, 0, 0.08, -d / 2 + 0.14, 0.01);
  b.box(w, 0.12, 0.06, trimMat, 0, 0.94, -d / 2 + 0.14, 0.01);
  b.box(w, 0.14, 0.08, trimMat, 0, h - 0.07, -d / 2 + 0.14, 0.01);

  // Window on the left wall + Venetian blinds
  b.box(0.08, 1.85, 2.2, winGlowMat, -w / 2 + 0.12, 2.25, -0.4, 0.02);
  b.box(0.12, 0.08, 2.3, trimMat, -w / 2 + 0.13, 2.25, -0.4, 0.01);
  b.box(0.12, 1.9, 0.08, trimMat, -w / 2 + 0.13, 2.25, -0.4, 0.01);
  for (let by = 2.75; by <= 3.1; by += 0.11) {
    b.box(0.1, 0.022, 2.1, trimMat, -w / 2 + 0.16, by, -0.4, 0.005, [0.35, 0, 0]);
  }

  // Corkboard on back-left wall with colorful sticky notes
  const corkMat = new THREE.MeshStandardMaterial({ color: "#c28c59", roughness: 0.85 });
  const noteYellow = new THREE.MeshStandardMaterial({ color: "#ffe26a", roughness: 0.65 });
  const notePink = new THREE.MeshStandardMaterial({ color: "#ff7f75", roughness: 0.65 });
  const noteCyan = new THREE.MeshStandardMaterial({ color: "#79d8ff", roughness: 0.65 });
  b.box(1.9, 1.15, 0.06, trimMat, -1.9, 2.05, -d / 2 + 0.13, 0.02);
  b.box(1.76, 1.0, 0.04, corkMat, -1.9, 2.05, -d / 2 + 0.16, 0.01);
  b.box(0.28, 0.28, 0.02, noteYellow, -2.4, 2.22, -d / 2 + 0.19, 0.005, [0, 0, 0.08]);
  b.box(0.32, 0.26, 0.02, notePink, -1.9, 2.15, -d / 2 + 0.19, 0.005, [0, 0, -0.06]);
  b.box(0.28, 0.28, 0.02, noteCyan, -1.4, 1.95, -d / 2 + 0.19, 0.005, [0, 0, 0.05]);

  // Real Poly Haven Office Furniture (with clean procedural fallback)
  const deskModel = cloneGameModel("metal_office_desk", 0.78, { pos: [0.2, 0, -1.35], rotY: 0 });
  if (deskModel) {
    g.add(deskModel);
  } else {
    b.box(2.2, 0.1, 1.05, deskMat, 0.2, 0.78, -1.35, 0.02);
    for (const [lx, lz] of [[-0.75, -1.75], [1.15, -1.75], [-0.75, -0.95], [1.15, -0.95]]) {
      b.box(0.09, 0.76, 0.09, metalMat, lx, 0.38, lz, 0.01);
    }
  }

  const chair = cloneGameModel("GreenChair_01", 0.94, { pos: [0.2, 0, -2.08], rotY: 0.25 });
  if (chair) {
    g.add(chair);
  } else {
    const ch = buildOfficeChair("#1E293B");
    ch.position.set(0.2, 0, -2.08);
    ch.rotation.y = 0.25;
    g.add(ch);
  }

  const lamp = cloneGameModel("desk_lamp_arm_01", 0.56, { pos: [0.85, 0.78, -1.42], rotY: -0.6, maxDim: 0.54 });
  if (lamp) {
    g.add(lamp);
  } else {
    b.cyl(0.14, 0.05, metalMat, 0.85, 0.82, -1.42);
    b.cyl(0.025, 0.35, metalMat, 0.85, 1.0, -1.42);
    b.cyl(0.16, 0.16, winGlowMat, 0.79, 1.18, -1.42, [0, 0, 0.4], 16, 0.08);
  }

  const books = cloneGameModel("book_encyclopedia_set_01", 0.28, { pos: [-0.72, 0.78, -1.45], rotY: 0.32, maxDim: 0.36 });
  if (books) g.add(books);

  // Desk clutter: coffee mug, alarm clock, paper stacks & optional widescreen monitor(s) (keeping x in -0.25..+0.25 clear for rear-desk face)
  const mug = cloneGameModel("coffee_mug", 0.12, { pos: [0.62, 0.78, -1.06], rotY: 0.4, maxDim: 0.12 });
  if (mug) g.add(mug);
  const clock = cloneGameModel("alarm_clock_01", 0.14, { pos: [0.92, 0.78, -1.16], rotY: -0.2, maxDim: 0.14 });
  if (clock) g.add(clock);

  const papersL = buildPaperStack(1, "#38BDF8");
  papersL.position.set(-0.22, 0.78, -1.12);
  const papersR = buildPaperStack(2, "#F59E0B");
  papersR.position.set(-0.56, 0.78, -1.18);
  g.add(papersL, papersR);

  if (opts.monitors) {
    const monL = buildDesktopMonitor(0.56, 0.33, accentHex, "SYSTEM LIVE", true);
    monL.position.set(-0.48, 0.78, -1.46);
    monL.rotation.y = 0.22;
    g.add(monL);
    if (opts.dualMonitor) {
      const monR = buildDesktopMonitor(0.52, 0.31, "#EC4899", "TELEMETRY", false);
      monR.position.set(0.58, 0.78, -1.44);
      monR.rotation.y = -0.26;
      g.add(monR);
    }
  }

  const plant = cloneGameModel("potted_plant_02", 1.25, { pos: [-3.2, 0, -2.6], rotY: 0.4 });
  if (plant) {
    g.add(plant);
  } else {
    const potMat = new THREE.MeshStandardMaterial({ color: "#b66844", roughness: 0.7 });
    const leafMat = new THREE.MeshStandardMaterial({ color: "#3d9b58", roughness: 0.6 });
    b.cyl(0.22, 0.38, potMat, -3.2, 0.19, -2.6);
    b.cyl(0.34, 0.65, leafMat, -3.2, 0.68, -2.6, [0, 0, 0], 10, 0.16);
  }

  const shelves = cloneGameModel("steel_frame_shelves_01", 2.05, { pos: [2.85, 0, -3.15], rotY: -0.15 });
  if (shelves) g.add(shelves);

  const ext = cloneGameModel("korean_fire_extinguisher_01", 0.62, { pos: [1.9, 0, -3.25], rotY: 0.3 });
  if (ext) g.add(ext);

  const ceilLamp = cloneGameModel("modern_ceiling_lamp_01", 0.46, { pos: [0, h - 0.48, -0.8], rotY: 0 });
  if (ceilLamp) g.add(ceilLamp);

  // Room corners, wall AC, bookshelves, cables & props for lived-in density
  const acIndoor = buildAcUnit("indoor");
  acIndoor.position.set(2.6, h - 0.85, -d / 2 + 0.22);
  g.add(acIndoor);

  const bookshelf = cloneGameModel("wooden_bookshelf_worn", 1.95, { pos: [-3.5, 0, -d / 2 + 0.48], rotY: 0.1 });
  if (bookshelf) g.add(bookshelf);
  const cornerTree = cloneGameModel("pachira_aquatica_01", 1.55, { pos: [3.55, 0, -2.1], rotY: 0.2 });
  if (cornerTree) g.add(cornerTree);
  const fernCorner = cloneGameModel("fern_02", 0.55, { pos: [-2.25, 0, -3.15], rotY: 0.5, castShadow: false });
  if (fernCorner) g.add(fernCorner);
  const crate = cloneGameModel("cardboard_box_01", 0.48, { pos: [2.1, 0, -d / 2 + 0.55], rotY: -0.3, maxDim: 0.48 });
  if (crate) g.add(crate);
  const wallLampL = cloneGameModel("industrial_wall_lamp", 0.36, { pos: [-1.8, 2.75, -d / 2 + 0.22], rotY: 0, maxDim: 0.36 });
  if (wallLampL) g.add(wallLampL);
  const wallLampR = cloneGameModel("industrial_wall_lamp", 0.36, { pos: [1.8, 2.75, -d / 2 + 0.22], rotY: 0, maxDim: 0.36 });
  if (wallLampR) g.add(wallLampR);
  const camSec = cloneGameModel("security_camera_01", 0.34, { pos: [-w / 2 + 0.35, h - 0.5, -d / 2 + 0.35], rotY: 0.65, maxDim: 0.34 });
  if (camSec) g.add(camSec);

  g.add(buildCatenaryCable([0.2, 0.72, -1.65], [0.65, 0.16, -d / 2 + 0.2], 0.28, 0.014, "#0F172A"));
  g.add(buildCatenaryCable([-2.8, h - 0.55, -d / 2 + 0.24], [2.2, h - 0.8, -d / 2 + 0.24], 0.25, 0.016, "#1E293B"));

  g.add(b.done());

  // Sunbeam / moonlight shaft from window + halo on desk lamp
  const shaft = makeLightShaft({
    topRadius: 0.75,
    bottomRadius: 1.65,
    length: 5.5,
    color: night ? "#6f92ff" : "#ffe7b5",
    opacity: night ? 0.11 : 0.15,
  });
  shaft.position.set(-w / 2 + 0.3, 2.6, -0.4);
  shaft.rotation.z = -0.68;
  g.add(shaft);

  const lampHalo = makeHaloSprite(night ? "#ffd47e" : "#ffe9b8", 1.05, night ? 0.62 : 0.32);
  lampHalo.position.set(0.8, 1.24, -1.4);
  g.add(lampHalo);

  return g;
}
