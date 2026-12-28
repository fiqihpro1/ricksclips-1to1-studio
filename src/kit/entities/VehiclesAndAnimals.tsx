// Step 3.4 (Upgraded): Detailed @RicksClips3000 Vehicles & Fauna with Painted Materials,
// Ink Accents, Multi-Tier Details, Spinning Rotors/Wheels & Ocean Buoyancy.
import React, { useLayoutEffect } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { cloneGameModel } from "../../../kit/sets/glb";
import { buildStylizedCar } from "../../../kit/sets/street";
import { bevelBox } from "../../../kit/world/clutter";
import { makeHaloSprite } from "../../../kit/vfx3d";
import { spawnRiggedActor } from "../../../kit/assets/animation";
import { pickRiggedClip } from "../../../kit/assets/cast";
import type { V3 } from "../../../kit/director";
import {
  applyWorldInk,
  paintedDeckMat,
  paintedSailMat,
  paintedSciFiPanelMat,
  paintedWoodMat,
} from "../materials/paintedTextures";
import { sampleOceanBuoyancy, sampleOceanHeight, type OceanMode } from "../world/TerrainAndWeather";
import { buildSculptedAnimal } from "../world/OrganicNatureAndFauna";
import { solveAxleGroundLock } from "../physics/VehicleTerrainRig";

export type VehicleKind =
  | "horse_carriage"
  | "pirate_ship"
  | "classic_car"
  | "modern_car"
  | "suv_patrol"
  | "motorcycle"
  | "airplane"
  | "helicopter"
  | "tank"
  | "spaceship";

export type AnimalKind = "horse" | "bird" | "parrot" | "flamingo" | "fox" | "dog" | "cat" | "shark" | "fish_school" | "livestock";

export interface VehicleDriverSpec {
  shirtColor?: string;
  hatColor?: string;
  hairColor?: string;
  glasses?: boolean;
  mustache?: boolean;
  expression?: "calm" | "panic" | "angry" | "happy" | "robot";
}

export interface VehiclePlacement {
  kind: VehicleKind;
  catalogKey?: string;
  pos: V3;
  rotY?: number;
  speed?: number;
  color?: string;
  trimColor?: string;
  oceanMode?: OceanMode;
  scale?: number;
  /** Studio v8.2 showroom vehicle options (lightbar, bullbar, license plate, crash crumple, wipers, cab pine freshener!) */
  livery?: "civilian" | "police_suv" | "taxi" | "delivery";
  lightbar?: boolean;
  bullbar?: boolean;
  roofRack?: boolean;
  headlights?: boolean;
  airFreshener?: boolean;
  plateText?: string;
  frontDamage?: number;
  rearDamage?: number;
  /** Studio v9.8 Terrain-Conforming Multi-Axle Ground Lock sampler `y = surfaceYAt(x, z)` (0.000m floating tires on slopes!). */
  surfaceYAt?: (x: number, z: number) => number;
  /** Studio v10.0 Visible 2.5D Stylized Driver seated inside cabin windshield (pass false to leave parked car empty!). */
  driver?: VehicleDriverSpec | false;
}

export interface AnimalPlacement {
  kind: AnimalKind;
  catalogKey?: string;
  pos: V3;
  rotY?: number;
  scale?: number;
  seed?: number;
  oceanMode?: OceanMode;
}

function makeWheel(radius: number, width: number, tireColor = "#1f242d", rimColor = "#d6dde8", spin = 0): THREE.Group {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 18).rotateZ(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: tireColor, roughness: 0.8 })
  );
  tire.castShadow = true;
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.02, 12).rotateZ(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.35, metalness: 0.55 })
  );
  const s1 = new THREE.Mesh(bevelBox(width + 0.04, radius * 1.45, 0.05, 0.01), hub.material);
  const s2 = s1.clone();
  s2.rotation.x = Math.PI / 2;
  g.add(tire, hub, s1, s2);
  g.rotation.x = spin;
  return g;
}

const _driverFaceCache = new Map<string, THREE.CanvasTexture>();
function makeDriverFaceTex(expr: string, glasses: boolean, mustache: boolean): THREE.CanvasTexture | null {
  const key = `drv_${expr}_${glasses ? 1 : 0}_${mustache ? 1 : 0}`;
  const hit = _driverFaceCache.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fef9f6";
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#190e15";
  g.fillStyle = "#190e15";
  g.lineWidth = 11;
  g.lineCap = "round";
  // Eyes
  if (expr === "panic") {
    for (const ex of [92, 164]) {
      g.fillStyle = "#ffffff";
      g.beginPath(); g.arc(ex, 114, 24, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = "#190e15";
      g.beginPath(); g.arc(ex, 114, 7, 0, Math.PI * 2); g.fill();
    }
    // Screaming O mouth
    g.fillStyle = "#7f1d1d";
    g.beginPath(); g.ellipse(128, 178, 28, 34, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  } else if (expr === "robot") {
    for (const ex of [94, 162]) {
      g.fillStyle = "#ef4444";
      g.beginPath(); g.arc(ex, 114, 16, 0, Math.PI * 2); g.fill();
      g.stroke();
    }
    g.beginPath(); g.moveTo(96, 174); g.lineTo(160, 174); g.stroke();
  } else if (expr === "angry") {
    for (const ex of [94, 162]) {
      g.beginPath(); g.arc(ex, 120, 11, 0, Math.PI * 2); g.fill();
    }
    g.beginPath(); g.moveTo(72, 92); g.lineTo(116, 108); g.moveTo(184, 92); g.lineTo(140, 108); g.stroke();
    g.beginPath(); g.moveTo(96, 180); g.quadraticCurveTo(128, 158, 160, 180); g.stroke();
  } else {
    for (const ex of [94, 162]) {
      g.beginPath(); g.arc(ex, 118, 12, 0, Math.PI * 2); g.fill();
    }
    if (expr === "happy") {
      g.beginPath(); g.arc(128, 156, 30, 0.15, Math.PI - 0.15); g.stroke();
    } else {
      g.beginPath(); g.moveTo(104, 172); g.quadraticCurveTo(128, 182, 152, 170); g.stroke();
    }
  }
  if (glasses) {
    g.lineWidth = 7;
    for (const ex of [94, 162]) {
      g.beginPath(); g.arc(ex, 116, 26, 0, Math.PI * 2); g.stroke();
    }
    g.beginPath(); g.moveTo(120, 116); g.lineTo(136, 116); g.stroke();
  }
  if (mustache) {
    g.fillStyle = "#190e15";
    g.beginPath();
    g.ellipse(110, 148, 22, 8, -0.15, 0, Math.PI * 2);
    g.ellipse(146, 148, 22, 8, 0.15, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.sharedAsset = true;
  _driverFaceCache.set(key, tex);
  return tex;
}

/** Studio v10.0 Visible Stylized 2.5D Driver seated behind car steering wheel (zero driverless ghost cars!). */
function buildSeatedVehicleDriver(spec: VehicleDriverSpec, frame: number): THREE.Group {
  const g = new THREE.Group();
  g.name = "v10_seated_vehicle_driver";
  const inkM = new THREE.MeshBasicMaterial({ color: "#190e15", side: THREE.BackSide });
  const shirtM = new THREE.MeshStandardMaterial({ color: spec.shirtColor ?? "#2563eb", roughness: 0.78 });
  const skinM = new THREE.MeshStandardMaterial({ color: "#fef9f6", roughness: 0.72 });
  const faceTex = makeDriverFaceTex(spec.expression ?? "calm", Boolean(spec.glasses), Boolean(spec.mustache));

  // Seated torso + shoulders (offset to driver-left seat inside cabin: x = +0.34, y = 0.88, z = 0.12)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.24, 6, 12), shirtM);
  torso.position.set(0, 0.16, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.195, 18, 14), skinM);
  const bobY = Math.sin(frame * 0.22) * 0.012;
  head.position.set(0, 0.46 + bobY, 0.02);
  const headInk = new THREE.Mesh(new THREE.SphereGeometry(0.212, 18, 14), inkM);
  headInk.position.copy(head.position);
  if (faceTex) {
    const facePlane = new THREE.Mesh(
      new THREE.CircleGeometry(0.168, 20),
      new THREE.MeshBasicMaterial({ map: faceTex, transparent: true })
    );
    facePlane.position.set(0, 0.46 + bobY, 0.218);
    g.add(facePlane);
  }
  if (spec.hatColor) {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: spec.hatColor, roughness: 0.72 })
    );
    cap.position.set(0, 0.48 + bobY, 0.02);
    const brim = new THREE.Mesh(bevelBox(0.26, 0.03, 0.18, 0.01), new THREE.MeshStandardMaterial({ color: "#18181b", roughness: 0.65 }));
    brim.position.set(0, 0.54 + bobY, 0.18);
    g.add(cap, brim);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.206, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
      new THREE.MeshStandardMaterial({ color: spec.hairColor ?? "#3b2314", roughness: 0.82 })
    );
    hair.position.set(0, 0.48 + bobY, 0.0);
    g.add(hair);
  }
  // White cartoon hands gripping steering wheel rim!
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 18), new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.6 }));
  wheel.position.set(0, 0.26, 0.34);
  wheel.rotation.x = 0.42;
  const handM = new THREE.MeshStandardMaterial({ color: "#fef9f6", roughness: 0.7 });
  for (const sx of [-0.13, 0.13]) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), handM);
    h.position.set(sx, 0.28 + bobY * 0.5, 0.33);
    g.add(h);
  }
  g.add(torso, headInk, head, wheel);
  g.position.set(0.32, 0.84, 0.06);
  return g;
}

/** Build a detailed, painted, animated cross-era vehicle anchored cleanly on terrain or buoyant waves. */
export function buildAnimatedVehicle(spec: VehiclePlacement, frame: number, fps = 30): THREE.Group {
  const t = frame / Math.max(1, fps);
  const root = new THREE.Group();
  root.name = `vehicle_${spec.kind}`;
  const spd = spec.speed ?? 0;
  const travel = spd * t;
  const fwdX = Math.sin(spec.rotY ?? 0);
  const fwdZ = Math.cos(spec.rotY ?? 0);
  const px = spec.pos[0] + fwdX * travel;
  const py = spec.pos[1];
  const pz = spec.pos[2] + fwdZ * travel;
  const spin = travel / 0.45;

  if (spec.catalogKey) {
    const targetH =
      spec.kind === "modern_car" || spec.kind === "classic_car" ? 1.32 :
      spec.kind === "motorcycle" ? 1.05 :
      spec.kind === "airplane" ? 2.1 :
      spec.kind === "spaceship" ? 2.4 : 1.5;
    const cat = cloneGameModel(spec.catalogKey, targetH, {
      maxDim: spec.kind === "airplane" || spec.kind === "spaceship" ? 4.8 : undefined,
    });
    if (cat) {
      root.add(cat);
      if (spec.kind === "airplane") {
        root.position.set(px + Math.sin(t * 0.9) * 2.0, py + Math.sin(t * 1.4) * 0.4, pz);
        root.rotation.set(0.08 * Math.sin(t * 1.2), (spec.rotY ?? 0) + 0.15 * Math.cos(t * 0.9), -0.18 * Math.cos(t * 0.9));
      } else if (spec.kind === "spaceship") {
        root.position.set(px, py + Math.sin(t * 2.2) * 0.3, pz);
        root.rotation.y = spec.rotY ?? 0;
      } else {
        root.position.set(px, py, pz);
        root.rotation.y = spec.rotY ?? 0;
      }
      if (spec.scale && spec.scale !== 1) root.scale.setScalar(spec.scale);
      return root;
    }
  }

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: spec.color ?? "#d97706",
    roughness: 0.28,
    metalness: 0.18,
    clearcoat: 0.75,
  });
  const woodMat = paintedWoodMat("#9e552e", [2, 1]);
  const deckMat = paintedDeckMat("#dba86a", [2, 1]);
  const metalMat = new THREE.MeshStandardMaterial({ color: "#4e5e75", roughness: 0.38, metalness: 0.55 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: "#1e3a5f", roughness: 0.08, clearcoat: 1.0 });
  const glowWarm = new THREE.MeshBasicMaterial({ color: "#fde047", toneMapped: false });

  const applyGroundLock = (frontOff: number, rearOff: number, halfTrack: number) => {
    const yawV = spec.rotY ?? 0;
    if (spec.surfaceYAt) {
      const lock = solveAxleGroundLock({
        x: px,
        z: pz,
        yaw: yawV,
        forwardAxis: "z",
        frontAxleOffset: frontOff,
        rearAxleOffset: rearOff,
        halfTrackWidth: halfTrack,
        surfaceYAt: spec.surfaceYAt,
        frame,
        speedMps: spd,
      });
      root.position.set(px, lock.y + lock.suspensionBounceM, pz);
      root.rotation.order = "YXZ";
      root.rotation.set(-lock.pitchRad, yawV, lock.rollRad);
    } else {
      root.position.set(px, py, pz);
      root.rotation.y = yawV;
    }
  };

  if (spec.kind === "horse_carriage") {
    const body = new THREE.Mesh(bevelBox(1.55, 1.3, 2.2, 0.12), woodMat);
    body.position.set(0, 1.15, 0);
    body.castShadow = true;
    const roof = new THREE.Mesh(bevelBox(1.75, 0.22, 2.5, 0.08), paintMat);
    roof.position.set(0, 1.9, 0);
    const windowStrip = new THREE.Mesh(bevelBox(1.6, 0.5, 0.95, 0.04), new THREE.MeshBasicMaterial({ color: "#fef08a", toneMapped: false }));
    windowStrip.position.set(0, 1.35, -0.05);
    root.add(body, roof, windowStrip);
    for (const sx of [-0.88, 0.88]) {
      const lan = new THREE.Mesh(bevelBox(0.14, 0.22, 0.14, 0.03), glowWarm);
      lan.position.set(sx, 1.45, 0.85);
      const h = makeHaloSprite("#ffbb55", 0.65, 0.4);
      h.position.copy(lan.position);
      root.add(lan, h);
    }
    for (const wx of [-0.88, 0.88]) {
      for (const wz of [-0.8, 0.8]) {
        const r = wz > 0 ? 0.42 : 0.52;
        const w = makeWheel(r, 0.1, "#451a03", "#d97706", spin);
        w.position.set(wx, r, wz);
        root.add(w);
      }
    }
    applyWorldInk(root, 0.011, 2.0);
    applyGroundLock(0.8, 0.8, 0.88);
  } else if (spec.kind === "pirate_ship") {
    // Rich painted galleon silhouette (NO dark floating rectangle!)
    const hull = new THREE.Mesh(bevelBox(3.4, 2.0, 9.8, 0.35), woodMat);
    hull.position.set(0, 0.6, 0);
    hull.castShadow = true;
    const stripe = new THREE.Mesh(bevelBox(3.48, 0.32, 9.6, 0.06), new THREE.MeshStandardMaterial({ color: "#f5b82e", roughness: 0.45 }));
    stripe.position.set(0, 1.15, 0);
    const deck = new THREE.Mesh(bevelBox(3.2, 0.14, 9.4, 0.04), deckMat);
    deck.position.set(0, 1.62, 0);
    const stern = new THREE.Mesh(bevelBox(3.2, 1.8, 3.2, 0.16), woodMat);
    stern.position.set(0, 2.4, -3.2);
    const win = new THREE.Mesh(bevelBox(2.2, 0.72, 0.16, 0.03), glowWarm);
    win.position.set(0, 2.55, -4.82);
    const mast1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 7.6, 12), woodMat);
    mast1.position.set(0, 5.0, 0.6);
    const mast2 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 5.8, 12), woodMat);
    mast2.position.set(0, 4.1, 3.2);
    const sailMat = paintedSailMat("#b91c1c");
    const sail1 = new THREE.Mesh(bevelBox(3.8, 3.3, 0.16, 0.06), sailMat);
    sail1.position.set(0, 5.5, 0.85);
    const sail2 = new THREE.Mesh(bevelBox(2.8, 2.3, 0.14, 0.05), paintedSailMat());
    sail2.position.set(0, 4.6, 3.4);
    const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 3.6, 10), woodMat);
    bowsprit.position.set(0, 1.85, 5.6);
    bowsprit.rotation.x = Math.PI * 0.36;
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), new THREE.MeshStandardMaterial({ color: "#b91c1c", side: THREE.DoubleSide }));
    flag.position.set(0.55, 8.75, 0.6);
    root.add(hull, stripe, deck, stern, win, mast1, mast2, sail1, sail2, bowsprit, flag);
    applyWorldInk(root, 0.014, 2.0);
    const buoy = sampleOceanBuoyancy(px, pz, spec.rotY ?? 0, 9.8, 3.4, frame, fps, spec.oceanMode ?? "stormy");
    root.position.set(px, buoy.y, pz);
    root.rotation.set(buoy.rx, spec.rotY ?? 0, buoy.rz);
  } else if (spec.kind === "classic_car" || spec.kind === "modern_car" || spec.kind === "suv_patrol") {
    const isPatrol = spec.kind === "suv_patrol" || spec.livery === "police_suv";
    root.add(
      buildStylizedCar({
        color: spec.color ?? (isPatrol ? "#166534" : "#e54826"),
        trimColor: spec.trimColor ?? "#f8fafc",
        livery: spec.livery ?? (isPatrol ? "police_suv" : "civilian"),
        isTaxi: spec.livery === "taxi",
        lightbar: spec.lightbar ?? isPatrol,
        bullbar: spec.bullbar ?? isPatrol,
        roofRack: spec.roofRack,
        headlights: spec.headlights,
        airFreshener: spec.airFreshener ?? true,
        plateText: spec.plateText ?? (isPatrol ? "SD 1942" : "RC-3000"),
        wheelSpin: travel / 0.35,
        frame,
        frontDamage: spec.frontDamage,
        rearDamage: spec.rearDamage,
      })
    );
    if (spec.driver !== false && (spec.driver !== undefined || Math.abs(spec.speed ?? 0) > 0.05)) {
      const drvSpec: VehicleDriverSpec =
        spec.driver && typeof spec.driver === "object"
          ? spec.driver
          : {
              shirtColor: isPatrol ? "#1e3a8a" : "#2563eb",
              hatColor: isPatrol ? "#172554" : undefined,
              hairColor: "#3b2314",
              mustache: isPatrol,
              expression: "calm",
            };
      root.add(buildSeatedVehicleDriver(drvSpec, frame));
    }
    applyGroundLock(1.15, 1.15, 0.78);
  } else if (spec.kind === "motorcycle") {
    // Studio v8.2 Showroom Motorcycle: sculpted tank, twin front forks, handlebars + mirrors, mudguards, exhaust, tail/headlamp & plate!
    const darkRubber = new THREE.MeshStandardMaterial({ color: "#181c24", roughness: 0.84 });
    const chromeM = new THREE.MeshStandardMaterial({ color: "#e8eef8", roughness: 0.18, metalness: 0.88 });
    const tailRed = new THREE.MeshBasicMaterial({ color: "#ff3838", toneMapped: false });
    const frameCh = new THREE.Mesh(bevelBox(0.32, 0.34, 1.12, 0.06), metalMat);
    frameCh.position.set(0, 0.5, -0.04);
    const fuelTank = new THREE.Mesh(bevelBox(0.38, 0.24, 0.58, 0.09), paintMat);
    fuelTank.position.set(0, 0.78, 0.2);
    fuelTank.castShadow = true;
    const seat = new THREE.Mesh(bevelBox(0.3, 0.12, 0.62, 0.05), darkRubber);
    seat.position.set(0, 0.78, -0.34);
    const tailCowl = new THREE.Mesh(bevelBox(0.28, 0.16, 0.42, 0.05), paintMat);
    tailCowl.position.set(0, 0.74, -0.68);
    // Twin angled telescopic front forks + front mudguard
    for (const sx of [-0.11, 0.11]) {
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.76, 10), chromeM);
      fork.position.set(sx, 0.68, 0.54);
      fork.rotation.x = 0.34;
      root.add(fork);
    }
    const fFender = new THREE.Mesh(bevelBox(0.18, 0.05, 0.44, 0.02), paintMat);
    fFender.position.set(0, 0.69, 0.66);
    fFender.rotation.x = 0.22;
    // Handlebars + rubber grips + twin side mirrors + gauge pod
    const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.74, 10).rotateZ(Math.PI / 2), chromeM);
    hbar.position.set(0, 0.99, 0.42);
    for (const sx of [-0.34, 0.34]) {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 10).rotateZ(Math.PI / 2), darkRubber);
      grip.position.set(sx, 0.99, 0.42);
      const mStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), chromeM);
      mStem.position.set(sx * 0.75, 1.07, 0.42);
      const mirror = new THREE.Mesh(bevelBox(0.11, 0.065, 0.03, 0.015), darkRubber);
      mirror.position.set(sx * 0.85, 1.14, 0.42);
      root.add(grip, mStem, mirror);
    }
    // Headlight bezel + glowing lens + rear taillight + license plate + chrome exhaust muffler
    const lampBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.12, 14).rotateX(Math.PI / 2), darkRubber);
    lampBezel.position.set(0, 0.87, 0.66);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), glowWarm);
    lamp.position.set(0, 0.87, 0.71);
    const tLamp = new THREE.Mesh(bevelBox(0.16, 0.07, 0.05, 0.015), tailRed);
    tLamp.position.set(0, 0.74, -0.9);
    const plate = new THREE.Mesh(bevelBox(0.18, 0.1, 0.015, 0.004), chromeM);
    plate.position.set(0, 0.62, -0.91);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, 0.78, 12).rotateX(Math.PI / 2), chromeM);
    exhaust.position.set(0.22, 0.38, -0.34);
    exhaust.rotation.x = -0.14;
    root.add(frameCh, fuelTank, seat, tailCowl, fFender, hbar, lampBezel, lamp, tLamp, plate, exhaust);
    for (const wz of [-0.64, 0.66]) {
      const w = makeWheel(0.34, 0.14, "#111827", "#cbd5e1", spin);
      w.position.set(0, 0.34, wz);
      root.add(w);
    }
    applyWorldInk(root, 0.01, 1.8);
    applyGroundLock(0.66, 0.64, 0.14);
  } else if (spec.kind === "helicopter") {
    const body = new THREE.Mesh(bevelBox(1.5, 1.32, 3.3, 0.28), paintMat);
    body.position.set(0, 1.15, 0);
    const canopy = new THREE.Mesh(bevelBox(1.32, 0.78, 1.35, 0.2), glassMat);
    canopy.position.set(0, 1.32, 1.1);
    const tail = new THREE.Mesh(bevelBox(0.28, 0.34, 2.8, 0.08), paintMat);
    tail.position.set(0, 1.25, -2.55);
    const fin = new THREE.Mesh(bevelBox(0.12, 0.9, 0.65, 0.03), paintMat);
    fin.position.set(0, 1.55, -3.85);
    const hub = new THREE.Group();
    hub.position.set(0, 1.98, 0);
    hub.rotation.y = t * 24.0;
    hub.add(new THREE.Mesh(bevelBox(4.8, 0.05, 0.2, 0.01), metalMat), new THREE.Mesh(bevelBox(0.2, 0.05, 4.8, 0.01), metalMat));
    for (const sx of [-0.68, 0.68]) {
      const skid = new THREE.Mesh(bevelBox(0.1, 0.1, 2.5, 0.03), metalMat);
      skid.position.set(sx, 0.15, 0.1);
      root.add(skid);
    }
    root.add(body, canopy, tail, fin, hub);
    applyWorldInk(root, 0.011, 2.0);
    root.position.set(px, py + Math.sin(t * 2.4) * 0.24, pz);
    root.rotation.set(0.08, spec.rotY ?? 0, Math.sin(t * 1.4) * 0.04);
  } else if (spec.kind === "tank") {
    // Detailed desert/combat tank with road wheels, armored skirts, cupola & muzzle brake!
    const hull = new THREE.Mesh(bevelBox(2.4, 0.88, 4.2, 0.09), paintMat);
    hull.position.set(0, 0.72, 0);
    hull.castShadow = true;
    const glacis = new THREE.Mesh(bevelBox(2.2, 0.45, 1.1, 0.05), paintMat);
    glacis.position.set(0, 0.74, 1.85);
    glacis.rotation.x = 0.35;
    for (const sx of [-1.22, 1.22]) {
      const skirt = new THREE.Mesh(bevelBox(0.42, 0.28, 4.35, 0.04), metalMat);
      skirt.position.set(sx, 0.68, 0);
      root.add(skirt);
      for (let wi = -1.6; wi <= 1.61; wi += 0.8) {
        const w = makeWheel(0.32, 0.32, "#22252d", "#78716c", spin);
        w.position.set(sx, 0.34, wi);
        root.add(w);
      }
    }
    const turret = new THREE.Group();
    turret.position.set(0, 1.38, -0.1);
    turret.rotation.y = Math.sin(t * 0.8) * 0.25;
    const tBox = new THREE.Mesh(bevelBox(1.58, 0.62, 1.95, 0.1), paintMat);
    const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.26, 12), metalMat);
    cupola.position.set(-0.28, 0.42, -0.2);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 2.8, 12).rotateX(Math.PI / 2), metalMat);
    barrel.position.set(0, 0.04, 1.95);
    const brake = new THREE.Mesh(bevelBox(0.28, 0.22, 0.32, 0.03), metalMat);
    brake.position.set(0, 0.04, 3.35);
    turret.add(tBox, cupola, barrel, brake);
    root.add(hull, glacis, turret);
    applyWorldInk(root, 0.011, 2.0);
    applyGroundLock(1.6, 1.6, 1.22);
  } else if (spec.kind === "airplane") {
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 4.0, 14).rotateX(Math.PI / 2), paintMat);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.75, 14).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.35 }));
    nose.position.z = 2.35;
    const wings = new THREE.Mesh(bevelBox(4.8, 0.1, 0.92, 0.03), new THREE.MeshStandardMaterial({ color: "#fef3c7", roughness: 0.4 }));
    wings.position.set(0, 0.08, 0.25);
    const vTail = new THREE.Mesh(bevelBox(0.1, 0.85, 0.75, 0.03), paintMat);
    vTail.position.set(0, 0.45, -1.75);
    const hTail = new THREE.Mesh(bevelBox(1.8, 0.08, 0.55, 0.02), paintMat);
    hTail.position.set(0, 0.08, -1.75);
    const canopy = new THREE.Mesh(bevelBox(0.54, 0.42, 1.1, 0.15), glassMat);
    canopy.position.set(0, 0.36, 0.2);
    const prop = new THREE.Mesh(bevelBox(1.5, 0.12, 0.04, 0.01), metalMat);
    prop.position.set(0, 0, 2.76);
    prop.rotation.z = t * 32.0;
    root.add(fuse, nose, wings, vTail, hTail, canopy, prop);
    applyWorldInk(root, 0.01, 1.8);
    root.position.set(px + Math.sin(t * 0.9) * 1.8, py + Math.sin(t * 1.4) * 0.35, pz);
    root.rotation.set(0.06, (spec.rotY ?? 0) + 0.18 * Math.cos(t * 0.9), -0.18 * Math.cos(t * 0.9));
  } else {
    // Sleek futuristic delta starfighter with glowing cyan ion thrusters
    const scifiM = paintedSciFiPanelMat("#6a82a8", [2, 2]);
    const body = new THREE.Mesh(bevelBox(1.7, 0.72, 4.4, 0.18), scifiM);
    const wings = new THREE.Mesh(bevelBox(5.0, 0.16, 1.85, 0.05), paintMat);
    wings.position.set(0, -0.05, -0.4);
    const fins = new THREE.Mesh(bevelBox(0.14, 0.85, 1.1, 0.03), paintMat);
    const fL = fins.clone();
    fL.position.set(-2.4, 0.3, -0.8);
    const fR = fins.clone();
    fR.position.set(2.4, 0.3, -0.8);
    const canopy = new THREE.Mesh(bevelBox(1.05, 0.52, 1.65, 0.18), glassMat);
    canopy.position.set(0, 0.46, 0.75);
    const cyan = new THREE.MeshBasicMaterial({ color: "#38bdf8", toneMapped: false });
    for (const sx of [-0.58, 0.58]) {
      const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.45, 14).rotateX(Math.PI / 2), cyan);
      eng.position.set(sx, 0, -2.25);
      const halo = makeHaloSprite("#00e5ff", 1.2, 0.65);
      halo.position.set(sx, 0, -2.5);
      root.add(eng, halo);
    }
    root.add(body, wings, fL, fR, canopy);
    applyWorldInk(root, 0.011, 1.8);
    root.position.set(px, py + Math.sin(t * 2.1) * 0.28, pz);
    root.rotation.set(0.05 * Math.sin(t * 1.8), spec.rotY ?? 0, 0.08 * Math.cos(t * 1.5));
  }

  if (spec.scale && spec.scale !== 1) root.scale.setScalar(spec.scale);
  return root;
}

/** Build procedurally animated or catalog-rigged animal actor. */
export function buildAnimatedAnimal(spec: AnimalPlacement, frame: number, fps = 30): THREE.Group {
  const t = frame / Math.max(1, fps);
  const seed = spec.seed ?? 7;
  const root = new THREE.Group();
  root.name = `animal_${spec.kind}`;

  const catKey =
    spec.catalogKey ??
    (spec.kind === "horse" ? "horse" :
      spec.kind === "parrot" ? "parrot" :
      spec.kind === "flamingo" ? "flamingo" : undefined);

  if (catKey) {
    const height = spec.kind === "horse" ? 1.48 : spec.kind === "bird" || spec.kind === "parrot" ? 0.72 : 0.92;
    const actor = spawnRiggedActor(catKey, {
      height,
      pos: [0, 0, 0],
      rotY: 0,
      clipName: pickRiggedClip(catKey, spec.kind === "horse" ? "walk" : "action"),
      timeSec: t + seed * 0.3,
    });
    if (actor) {
      root.add(actor);
      if (spec.kind === "bird" || spec.kind === "parrot" || spec.kind === "flamingo") {
        root.position.set(
          spec.pos[0] + Math.sin(t * 1.2 + seed) * 1.6,
          spec.pos[1] + Math.cos(t * 1.8 + seed) * 0.3,
          spec.pos[2] + Math.cos(t * 1.1 + seed) * 1.1
        );
        root.rotation.y = (spec.rotY ?? 0) + Math.atan2(Math.cos(t * 1.2 + seed), -Math.sin(t * 1.1 + seed)) * 0.25;
      } else {
        root.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
        root.rotation.y = spec.rotY ?? 0;
      }
      if (spec.scale && spec.scale !== 1) root.scale.setScalar(spec.scale);
      return root;
    }
  }

  if (spec.kind === "bird" || spec.kind === "parrot" || spec.kind === "flamingo") {
    const scBird = buildSculptedAnimal({
      kind: spec.kind === "flamingo" ? "pelican" : "soaring_bird",
      frame,
      fps,
      seed,
      scale: spec.kind === "flamingo" ? 1.15 : 0.92,
      coatColor: spec.kind === "flamingo" ? "#fb7185" : spec.kind === "parrot" ? "#16a34a" : "#e2e8f0",
      accentColor: spec.kind === "flamingo" ? "#f43f5e" : spec.kind === "parrot" ? "#eab308" : "#475569",
      orbitCenter: spec.pos,
      orbitRadius: 2.2,
      flightHeight: 0,
    });
    root.add(scBird);
  } else if (spec.kind === "shark" || spec.kind === "fish_school") {
    const skinMat = new THREE.MeshPhysicalMaterial({
      color: spec.kind === "shark" ? "#4d6480" : "#f97316",
      roughness: 0.28,
      clearcoat: 0.75,
    });
    const scaleM = spec.kind === "shark" ? 1.55 : 0.45;
    const body = new THREE.Mesh(bevelBox(0.38 * scaleM, 0.42 * scaleM, 1.45 * scaleM, 0.16 * scaleM), skinMat);
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.22 * scaleM, 0.56 * scaleM, 4), skinMat);
    dorsal.position.set(0, 0.38 * scaleM, 0);
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.72 * scaleM);
    tailPivot.rotation.y = Math.sin(frame * 0.35 + seed) * 0.48;
    const tailFin = new THREE.Mesh(bevelBox(0.08 * scaleM, 0.56 * scaleM, 0.42 * scaleM, 0.02), skinMat);
    tailFin.position.set(0, 0, -0.22 * scaleM);
    tailPivot.add(tailFin);
    root.add(body, dorsal, tailPivot);
    applyWorldInk(root, 0.01, 1.8);
    const orbitAng = t * 0.7 + seed;
    const sx = spec.pos[0] + Math.cos(orbitAng) * 2.2;
    const sz = spec.pos[2] + Math.sin(orbitAng) * 2.2;
    const sy = sampleOceanHeight(sx, sz, frame, fps, spec.oceanMode ?? "stormy") - 0.08;
    root.position.set(sx, sy, sz);
    root.rotation.y = -orbitAng;
  } else {
    const mappedKind = spec.kind === "horse" ? "horse" : spec.kind === "cat" ? "cat" : "dog";
    const sculpted = buildSculptedAnimal({
      kind: mappedKind,
      frame,
      fps,
      seed,
      scale: spec.kind === "livestock" ? 1.15 : 1.0,
      coatColor: spec.kind === "livestock" ? "#f5f1e6" : spec.kind === "fox" ? "#d97706" : undefined,
    });
    root.add(sculpted);
    root.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    root.rotation.y = spec.rotY ?? 0;
  }

  if (spec.scale && spec.scale !== 1) root.scale.setScalar(spec.scale);
  return root;
}

export const VehiclesAndAnimals: React.FC<{
  vehicles?: VehiclePlacement[];
  animals?: AnimalPlacement[];
}> = ({ vehicles = [], animals = [] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { scene } = useThree();

  useLayoutEffect(() => {
    const g = new THREE.Group();
    g.name = `vehicles_animals_f${frame}`;
    for (const v of vehicles) g.add(buildAnimatedVehicle(v, frame, fps));
    for (const a of animals) g.add(buildAnimatedAnimal(a, frame, fps));
    scene.add(g);
    return () => {
      scene.remove(g);
      g.traverse((obj) => {
        if (obj.userData?.sharedAsset) return;
        const m = obj as THREE.Mesh;
        if (m.geometry && !m.geometry.userData?.sharedAsset) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) {
          if (mat && !mat.userData?.sharedAsset) mat.dispose();
        }
      });
    };
  }, [scene, vehicles, animals, frame, fps]);

  return null;
};
