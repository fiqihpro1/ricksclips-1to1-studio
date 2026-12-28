import * as THREE from "three";
import type { SiteLight } from "../character/paint";
import { architecturalGlass, getStudioMaterial, neonGlow } from "../assets/materials";
import { cloneGameModel, makePbrMaterial } from "../sets/glb";
import { buildHologramBillboard, buildSpaceportPad } from "./architecture";
import { bevelBox, buildBeveledPedestal, buildCatenaryCable, buildStreetSign, buildUtilityPole } from "./clutter";
import { buildMegaHorizonSkyline } from "./props";

function markShared<T extends THREE.Object3D>(obj: T): T {
  obj.userData.sharedAsset = true;
  obj.traverse((c) => {
    c.userData.sharedAsset = true;
  });
  return obj;
}

function makeEarthTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#0D3B66";
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = "#2E7D32";
  for (const [cx, cy, rx, ry] of [
    [130, 100, 48, 32],
    [175, 165, 28, 42],
    [290, 95, 58, 36],
    [315, 155, 34, 42],
    [410, 110, 46, 28],
    [435, 175, 26, 22],
  ]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  // Swirling white cloud bands
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.ellipse((i * 47) % 512, 30 + ((i * 31) % 190), 55, 9, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.sharedAsset = true;
  return tex;
}

export interface BuiltWorld {
  group: THREE.Group;
  lamps: NonNullable<SiteLight["lamps"]>;
}

/** Dedicated World 2: Orbital Space Station Deck overlooking glowing Earth, starfield & NASA spacecraft. */
export function buildSpaceStationWorld(opts: { lite?: boolean } = {}): BuiltWorld {
  const root = new THREE.Group();
  root.name = "world_space_station";
  const lamps: NonNullable<SiteLight["lamps"]> = [
    { pos: [0, 3.6, 0], color: "#80E5FF", strength: 0.9, reach: 18 },
    { pos: [-5, 3.0, -4], color: "#FFFFFF", strength: 0.75, reach: 16 },
  ];

  // Starfield dome (points)
  const starsGeo = new THREE.BufferGeometry();
  const starCount = 900;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const u = Math.sin(i * 12.9898) * 43758.5453;
    const v = Math.sin(i * 78.233) * 19341.123;
    const theta = (u - Math.floor(u)) * Math.PI * 2;
    const phi = Math.acos(2 * (v - Math.floor(v)) - 1);
    const r = 165;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  starsGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starsGeo,
    new THREE.PointsMaterial({ color: "#E0F2FE", size: 0.7, sizeAttenuation: true })
  );
  root.add(stars);

  // Glowing blue-green Earth sphere visible above the orbital horizon railing
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(28, 48, 36),
    new THREE.MeshStandardMaterial({
      map: makeEarthTexture(),
      roughness: 0.68,
      metalness: 0.05,
      emissive: "#0F3D75",
      emissiveIntensity: 0.55,
    })
  );
  earth.position.set(-10, -14, -52);
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(29.2, 48, 36),
    new THREE.MeshBasicMaterial({ color: "#38BDF8", transparent: true, opacity: 0.22, side: THREE.BackSide })
  );
  atmo.position.copy(earth.position);
  root.add(earth, atmo);

  // Main orbital titanium observation platform
  const deckMat = getStudioMaterial("space_station_deck", {
    texPrefix: "Metal064",
    color: "#5A6B82",
    metalness: 0.72,
    roughness: 0.36,
    repeat: [8, 8],
    normalScale: 1.15,
  });
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 12.2, 0.4, 16), deckMat);
  deck.position.y = -0.2;
  deck.receiveShadow = true;
  root.add(deck);

  const cyanRing = new THREE.Mesh(new THREE.TorusGeometry(11.1, 0.12, 10, 64), neonGlow("#00E5FF", 2.2));
  cyanRing.rotation.x = Math.PI * 0.5;
  cyanRing.position.y = 0.05;
  root.add(cyanRing);

  // Protective glass safety railing around open space edge
  const rail = new THREE.Mesh(
    new THREE.CylinderGeometry(11.2, 11.2, 1.05, 32, 1, true, Math.PI * 0.65, Math.PI * 0.7),
    architecturalGlass("#7DD3FC", 0.34)
  );
  rail.position.y = 0.55;
  root.add(rail);

  const pad = buildSpaceportPad(4.4, true);
  pad.position.set(0, 0.02, -4.5);
  root.add(pad);

  const holo = buildHologramBillboard("ORBITAL STATION 01", "ALTITUDE 408 KM • EARTH ORBIT", "#00E5FF", 4.6, 1.8);
  holo.position.set(0, 3.6, -9.8);
  root.add(holo);

  if (!opts.lite) {
    const hall = cloneGameModel("space_ship_hallway", 4.4, { pos: [0, 0, -14], maxDim: 14 });
    if (hall) root.add(hall);
    const ion = cloneGameModel("primary_ion_drive", 3.2, { pos: [0, 0.4, -4.5], maxDim: 4.8 });
    if (ion) root.add(ion);
    const hubble = cloneGameModel("hubble", 3.8, { pos: [-16, 4.5, -18], rotY: 0.5, maxDim: 5.5, castShadow: false });
    if (hubble) root.add(hubble);
    const jwst = cloneGameModel("jwst", 4.2, { pos: [17, 5.5, -22], rotY: -0.6, maxDim: 6.0, castShadow: false });
    if (jwst) root.add(jwst);
    const baseSt = cloneGameModel("nasa_base_station", 2.6, { pos: [-6.8, 0, -2.5], rotY: 0.7, maxDim: 3.5 });
    if (baseSt) root.add(baseSt);
    const marsH = cloneGameModel("mars_ingenuity", 1.1, { pos: [5.2, 0.05, -1.5], rotY: -0.4 });
    if (marsH) root.add(marsH);
    const p1 = buildBeveledPedestal(0.65, 0.9, 0.65, "#00E5FF");
    p1.position.set(4.8, 0, -4.5);
    root.add(p1);
    root.add(buildCatenaryCable([-6.5, 0.1, -2.5], [0, 0.08, -4.5], -0.05, 0.03, "#00E5FF"));
    root.add(buildCatenaryCable([4.8, 0.08, -4.5], [0, 0.08, -4.5], -0.04, 0.025, "#38BDF8"));
  }

  return { group: markShared(root), lamps };
}

/** Dedicated World 3: Rain-slick Cyberpunk Neo-Tokyo Night Street centered on animated LittlestTokyo.glb. */
export function buildNeoTokyoWorld(opts: { lite?: boolean } = {}): BuiltWorld {
  const root = new THREE.Group();
  root.name = "world_neo_tokyo";
  const lamps: NonNullable<SiteLight["lamps"]> = [
    { pos: [0, 4.5, 6], color: "#FF4D8D", strength: 0.9, reach: 18 },
    { pos: [0, 5.5, -4], color: "#00E5FF", strength: 0.85, reach: 20 },
  ];

  // Wet reflective midnight asphalt road + elevated beveled concrete sidewalk strip
  const wetRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2),
    getStudioMaterial("neo_tokyo_wet_asphalt", {
      texPrefix: "asphalt_02",
      color: "#64748B",
      repeat: [28, 28],
      roughness: 0.22,
      metalness: 0.2,
      clearcoat: 0.9,
      clearcoatRoughness: 0.06,
      normalScale: 1.25,
    })
  );
  wetRoad.receiveShadow = true;
  root.add(wetRoad);

  const sidewalkM = getStudioMaterial("neo_tokyo_sidewalk", {
    texPrefix: "PavingStones153",
    color: "#7C8BA1",
    repeat: [16, 6],
    roughness: 0.68,
    normalScale: 1.0,
  });
  const pad = new THREE.Mesh(bevelBox(34, 0.24, 16, 0.05), sidewalkM);
  pad.position.set(0, 0.0, -3.5);
  pad.receiveShadow = true;
  root.add(pad);

  const tokyo = cloneGameModel("littlest_tokyo", 11.2, { pos: [0, 0.12, -3.5], rotY: 0, maxDim: 11.5 });
  if (tokyo) {
    tokyo.name = "littlest_tokyo";
    root.add(tokyo);
  }

  const signL = buildHologramBillboard("NEO TOKYO", "SECTOR 07 • CYBER ALLEY", "#EC4899", 4.8, 2.0);
  signL.position.set(-10.5, 4.2, -3.0);
  signL.rotation.y = 0.35;
  const signR = buildHologramBillboard("RAMEN & DRIFT", "OPEN 24 HOURS", "#00E5FF", 4.8, 2.0);
  signR.position.set(10.5, 4.2, -3.0);
  signR.rotation.y = -0.35;
  root.add(signL, signR);

  if (!opts.lite) {
    for (const [key, h, x, y, z, ry] of [
      ["mod_bldg_window", 14, -14.5, 0.12, -4.5, 0],
      ["mod_bldg_corner", 14, 14.5, 0.12, -4.5, -Math.PI * 0.5],
      ["street_lamp_02", 4.8, -6.5, 0.12, 4.2, 0],
      ["street_lamp_02", 4.8, 6.5, 0.12, 4.2, Math.PI],
      ["lantern_khronos", 1.2, -3.2, 0.12, 3.6, 0],
      ["lantern_khronos", 1.2, 3.2, 0.12, 3.6, 0],
      ["carbon_bike", 1.05, 4.2, 0.12, 2.5, -0.7],
      ["ferrari", 1.28, -4.5, 0.02, 8.2, 0.9],
      ["metal_trash_can", 0.9, -5.2, 0.12, 3.8, 0.2],
      ["trashbag", 0.52, -5.6, 0.12, 4.1, 0.6],
      ["traffic_cone", 0.72, 5.4, 0.12, 4.6, 0],
      ["power_box_01", 1.2, 6.2, 0.12, 2.6, -Math.PI * 0.5],
    ] as [string, number, number, number, number, number][]) {
      const m = cloneGameModel(key, h, { pos: [x, y, z], rotY: ry, maxDim: key === "traffic_cone" || key === "trashbag" ? h : undefined });
      if (m) root.add(m);
    }
    const pL = buildUtilityPole(6.0, true);
    pL.position.set(-7.5, 0.12, 4.0);
    const pR = buildUtilityPole(6.0, true);
    pR.position.set(7.5, 0.12, 4.0);
    const signT = buildStreetSign("NO ENTRY", "#EC4899", "#FFFFFF", "oct", 2.5);
    signT.position.set(-4.8, 0.12, 4.6);
    root.add(pL, pR, signT, buildCatenaryCable([-7.5, 5.5, 4.0], [7.5, 5.5, 4.0], 0.55, 0.02));
  }

  root.add(buildMegaHorizonSkyline(true));
  return { group: markShared(root), lamps };
}

/** Dedicated World 4: Khronos VirtualCity.glb animated megacity with street stage & horizon ring. */
export function buildVirtualCityWorld(opts: { night?: boolean } = {}): BuiltWorld {
  const root = new THREE.Group();
  root.name = "world_virtual_city";
  const lamps: NonNullable<SiteLight["lamps"]> = [];

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180).rotateX(-Math.PI / 2),
    getStudioMaterial("virtual_city_ground", {
      texPrefix: "asphalt_02",
      color: "#8E99A8",
      repeat: [44, 44],
      roughness: 0.88,
      normalScale: 1.2,
    })
  );
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  root.add(ground);

  const vc = cloneGameModel("virtual_city", 24, { pos: [0, 0, -4], maxDim: 48 });
  if (vc) {
    vc.name = "virtual_city";
    // Hide VirtualCity's baked internal cubemap skybox ('skbox') so Studio sky/HDRI & fog read cleanly
    vc.traverse((obj) => {
      if (/^skbox/i.test(obj.name)) obj.visible = false;
    });
    root.add(vc);
  }

  // Instanced glowing foreground street bollards framing the VirtualCity street stage
  const vBolGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.72, 10);
  const vBolMat = getStudioMaterial("vc_bol_mat", { texPrefix: "Metal049A", color: "#334155", metalness: 0.75, roughness: 0.35 });
  const vBolInst = new THREE.InstancedMesh(vBolGeo, vBolMat, 12);
  vBolInst.frustumCulled = false;
  const vCapInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.095, 0.095, 0.08, 10), neonGlow("#00E5FF", 2.2), 12);
  vCapInst.frustumCulled = false;
  const vDummy = new THREE.Object3D();
  let vbi = 0;
  for (const sx of [-6.0, 6.0]) {
    for (let z = 9; z <= 19; z += 2) {
      vDummy.position.set(sx, 0.36, z);
      vDummy.updateMatrix();
      vBolInst.setMatrixAt(vbi, vDummy.matrix);
      vDummy.position.set(sx, 0.74, z);
      vDummy.updateMatrix();
      vCapInst.setMatrixAt(vbi, vDummy.matrix);
      vbi++;
    }
  }
  vBolInst.instanceMatrix.needsUpdate = true;
  vCapInst.instanceMatrix.needsUpdate = true;
  root.add(vBolInst, vCapInst);

  const buggy = cloneGameModel("car_concept", 1.45, { pos: [3.8, 0.02, 13.5], rotY: -0.6, maxDim: 4.2 });
  if (buggy) root.add(buggy);

  for (const [k, h, x, z, ry] of [
    ["street_lamp_02", 4.6, -5.8, 12.0, 0.2],
    ["street_lamp_02", 4.6, 5.8, 12.0, Math.PI - 0.2],
    ["traffic_cone", 0.72, -3.5, 11.2, 0],
    ["metal_trash_can", 0.9, -4.8, 11.8, 0.4],
    ["power_box_01", 1.2, 5.6, 10.6, -Math.PI * 0.5],
  ] as [string, number, number, number, number][]) {
    const m = cloneGameModel(k, h, { pos: [x, 0, z], rotY: ry, maxDim: k === "traffic_cone" ? h : undefined });
    if (m) root.add(m);
  }
  const vSign = buildStreetSign("GRID 04", "#0284C7", "#FFFFFF", "rect", 2.5);
  vSign.position.set(-4.5, 0, 10.6);
  root.add(vSign);

  root.add(buildMegaHorizonSkyline(Boolean(opts.night)));
  return { group: markShared(root), lamps };
}
