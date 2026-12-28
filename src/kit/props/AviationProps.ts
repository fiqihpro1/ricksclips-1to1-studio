// Brand-new Reusable Aviation 3D Props & Vehicles (Studio v7.6 Asset-First!).
// Zero slow transmission shaders, 100% cached shared materials, continuous animated parts:
// - Vintage silver-cobalt jetliner with spinning turbine fans & blinking red beacons
// - Waving airport windsock on striped mast
// - Rolling cabin drink/coffee trolley with spinning wheels & cups
// - Rounded hardshell suitcase, plush blue airline seat row, diegetic airport gate sign
import * as THREE from "three";
import { bevelBox } from "../../../kit/world/clutter";
import { paintedSciFiPanelMat } from "../materials/paintedTextures";

const _shared: Record<string, THREE.Material | THREE.BufferGeometry> = {};

function mat(key: string, fn: () => THREE.Material): THREE.Material {
  if (!_shared[key]) {
    const m = fn();
    m.userData.sharedAsset = true;
    _shared[key] = m;
  }
  return _shared[key] as THREE.Material;
}

/** Cached diegetic airport gate sign texture (GATE 04 • JAKARTA). */
function getGateSignMat(): THREE.Material {
  return mat("gate_sign", () => {
    if (typeof document === "undefined") {
      return new THREE.MeshStandardMaterial({ color: "#1e3a8a", roughness: 0.45 });
    }
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 192;
    const g = c.getContext("2d")!;
    g.fillStyle = "#0f2a5e";
    g.fillRect(0, 0, 512, 192);
    g.strokeStyle = "#facc15";
    g.lineWidth = 10;
    g.strokeRect(10, 10, 492, 172);
    g.fillStyle = "#facc15";
    g.font = "900 58px 'Segoe UI', Arial, sans-serif";
    g.fillText("GATE 04", 36, 86);
    g.fillStyle = "#f8fafc";
    g.font = "700 40px 'Segoe UI', Arial, sans-serif";
    g.fillText("JAKARTA  CGK", 36, 148);
    // Tiny yellow plane silhouette arrow
    g.fillStyle = "#facc15";
    g.beginPath();
    g.moveTo(410, 60); g.lineTo(465, 96); g.lineTo(410, 132); g.lineTo(426, 96);
    g.closePath();
    g.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.userData.sharedAsset = true;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, emissive: "#1e3a8a", emissiveIntensity: 0.25 });
  });
}

/** Diegetic tarmac airport gate sign on dual steel posts. */
export function buildAirportSignBoard(): THREE.Group {
  const g = new THREE.Group();
  const steel = mat("av_steel", () => new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.4, metalness: 0.65 }));
  const board = new THREE.Mesh(bevelBox(2.5, 0.94, 0.14, 0.03), steel);
  board.position.set(0, 2.35, 0);
  board.castShadow = true;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 0.84), getGateSignMat());
  face.position.set(0, 2.35, 0.08);
  g.add(board, face);
  for (const sx of [-0.95, 0.95]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.35, 10), steel);
    post.position.set(sx, 1.175, 0);
    post.castShadow = true;
    g.add(post);
  }
  return g;
}

/** Animated waving airport windsock fluttering organically in wind. */
export function buildWavingWindsock(frame: number, windSpeed = 1.0): THREE.Group {
  const g = new THREE.Group();
  const poleMat = mat("av_pole", () => new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.42, metalness: 0.6 }));
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 3.6, 10), poleMat);
  pole.position.y = 1.8;
  pole.castShadow = true;
  g.add(pole);

  const orangeM = mat("av_sock_o", () => new THREE.MeshStandardMaterial({ color: "#f97316", roughness: 0.72, side: THREE.DoubleSide }));
  const whiteM = mat("av_sock_w", () => new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.72, side: THREE.DoubleSide }));
  let x = 0.08;
  for (let i = 0; i < 5; i++) {
    const r0 = 0.24 - i * 0.028;
    const r1 = 0.24 - (i + 1) * 0.028;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 0.34, 14, 1, true).rotateZ(-Math.PI / 2), i % 2 === 0 ? orangeM : whiteM);
    const wave = Math.sin(frame * 0.22 * windSpeed - i * 0.85) * (0.04 + i * 0.035);
    seg.position.set(x + 0.17, 3.48 + wave, Math.cos(frame * 0.16 - i * 0.6) * 0.03 * i);
    seg.rotation.z = wave * 0.65;
    g.add(seg);
    x += 0.33;
  }
  return g;
}

/** Retro 1950s polished aluminum + cobalt jet airliner with spinning turbine fans & blinking beacon! */
export function buildVintageJetAirliner(frame: number, opts: { squareWindows?: boolean; scale?: number } = {}): THREE.Group {
  const g = new THREE.Group();
  const alu = mat("av_alu", () => new THREE.MeshStandardMaterial({ color: "#dde4ee", roughness: 0.28, metalness: 0.58 }));
  const cobalt = mat("av_cobalt", () => new THREE.MeshStandardMaterial({ color: "#1d4ed8", roughness: 0.38, metalness: 0.25 }));
  const darkMetal = mat("av_dark", () => new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.42, metalness: 0.62 }));
  const redM = mat("av_red", () => new THREE.MeshStandardMaterial({ color: "#ef4444", roughness: 0.4, emissive: "#ef4444", emissiveIntensity: (frame % 22) < 6 ? 1.8 : 0.1 }));
  const winGlow = mat("av_win", () => new THREE.MeshBasicMaterial({ color: "#bfe6ff", toneMapped: false }));
  const cockpitM = mat("av_cockpit", () => new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.15, metalness: 0.65 }));

  // Sleek tapered fuselage cylinder along X axis
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 8.2, 24).rotateZ(Math.PI / 2), alu);
  body.castShadow = true;
  body.receiveShadow = true;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.12, 20, 16), alu);
  nose.scale.set(1.45, 0.96, 0.96);
  nose.position.x = 4.1;
  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(1.12, 3.2, 20).rotateZ(Math.PI / 2), alu);
  tailCone.position.x = -5.7;
  // Classic cobalt cheatline stripe along sides
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.135, 1.135, 8.15, 24).rotateZ(Math.PI / 2), cobalt);
  stripe.scale.set(1, 0.18, 1.01);
  stripe.position.y = -0.14;
  // Cockpit windshield
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 1.48), cockpitM);
  glass.position.set(4.55, 0.46, 0);
  glass.rotation.z = -0.32;
  g.add(body, nose, tailCone, stripe, glass);

  // Swept wings
  for (const sz of [-1, 1]) {
    const wing = new THREE.Mesh(bevelBox(2.4, 0.18, 5.2, 0.06), alu);
    wing.position.set(0.1, -0.32, sz * 3.4);
    wing.rotation.y = sz * 0.28;
    wing.castShadow = true;
    const tipBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), redM);
    tipBeacon.position.set(-0.55, -0.22, sz * 5.85);
    g.add(wing, tipBeacon);

    // Spinning jet turbine engine pod mounted under each wing!
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 2.0, 16).rotateZ(Math.PI / 2), darkMetal);
    pod.position.set(0.55, -0.78, sz * 2.2);
    const intake = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.05, 8, 18).rotateY(Math.PI / 2), alu);
    intake.position.set(1.55, -0.78, sz * 2.2);
    const blades = new THREE.Group();
    blades.position.set(1.48, -0.78, sz * 2.2);
    for (let b = 0; b < 6; b++) {
      const blade = new THREE.Mesh(bevelBox(0.06, 0.68, 0.1, 0.01), alu);
      blade.rotation.x = (b / 6) * Math.PI * 2 + frame * 0.65;
      blades.add(blade);
    }
    g.add(pod, intake, blades);
  }

  // Tall vertical cobalt tail fin + horizontal stabilizers
  const vFin = new THREE.Mesh(bevelBox(2.1, 2.35, 0.16, 0.05), cobalt);
  vFin.position.set(-4.85, 1.55, 0);
  vFin.rotation.z = 0.26;
  const hStab = new THREE.Mesh(bevelBox(1.3, 0.12, 3.8, 0.04), alu);
  hStab.position.set(-4.95, 0.32, 0);
  g.add(vFin, hStab);

  // Side fuselage windows (SQUARE 1950s vs ROUNDED modern!)
  for (const sz of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const wx = -2.2 + i * 0.92;
      const win = opts.squareWindows
        ? new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.08), winGlow)
        : new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.08, 14).rotateX(Math.PI / 2), winGlow);
      win.position.set(wx, 0.24, sz * 1.11);
      g.add(win);
    }
  }

  if (opts.scale) g.scale.setScalar(opts.scale);
  return g;
}

/** Rolling airplane cabin galley drink & snack trolley with spinning wheels + coffee pot + soda cups! */
export function buildRollingDrinkCart(frame: number): THREE.Group {
  const g = new THREE.Group();
  const metal = mat("av_cart_m", () => paintedSciFiPanelMat("#9aa6ba", [1, 2]));
  const dark = mat("av_dark", () => new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.45, metalness: 0.55 }));
  const redCup = mat("av_cup_r", () => new THREE.MeshStandardMaterial({ color: "#ef4444", roughness: 0.5 }));
  const blueCup = mat("av_cup_b", () => new THREE.MeshStandardMaterial({ color: "#38bdf8", roughness: 0.5 }));

  const body = new THREE.Mesh(bevelBox(0.56, 0.86, 0.88, 0.03), metal);
  body.position.set(0, 0.52, 0);
  body.castShadow = true;
  const topRim = new THREE.Mesh(bevelBox(0.6, 0.06, 0.92, 0.015), dark);
  topRim.position.set(0, 0.96, 0);
  g.add(body, topRim);

  // Spinning caster wheels
  for (const wx of [-0.24, 0.24]) {
    for (const wz of [-0.34, 0.34]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 12).rotateZ(Math.PI / 2), dark);
      w.position.set(wx, 0.085, wz);
      w.rotation.x = frame * 0.45;
      g.add(w);
    }
  }
  // Coffee pot + wobbling snack cups on top!
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.22, 12), dark);
  pot.position.set(-0.1, 1.1, 0.14);
  const wobble = Math.sin(frame * 0.55) * 0.06;
  const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.038, 0.12, 10), redCup);
  cup1.position.set(0.14, 1.05, -0.14);
  cup1.rotation.z = wobble;
  const cup2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.038, 0.12, 10), blueCup);
  cup2.position.set(-0.08, 1.05, -0.22);
  cup2.rotation.x = -wobble;
  g.add(pot, cup1, cup2);
  return g;
}

/** Vintage rounded hardshell suitcase (for baggage cart, passenger hand & comic flying debris!). */
export function buildHardShellSuitcase(colorHex = "#eab308"): THREE.Group {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(bevelBox(0.58, 0.4, 0.22, 0.04), new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.42 }));
  shell.position.y = 0.2;
  shell.castShadow = true;
  const band = new THREE.Mesh(bevelBox(0.07, 0.42, 0.235, 0.01), new THREE.MeshStandardMaterial({ color: "#451a03", roughness: 0.72 }));
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: "#292524", roughness: 0.6 }));
  handle.position.set(0, 0.41, 0);
  g.add(shell, band, handle);
  return g;
}

/** Plush cobalt-blue airline passenger seat row (2 seats + cream headrests + armrests). */
export function buildAirlineSeatRow(): THREE.Group {
  const g = new THREE.Group();
  const fabric = mat("av_seat", () => new THREE.MeshStandardMaterial({ color: "#1d4ed8", roughness: 0.85 }));
  const cream = mat("av_headrest", () => new THREE.MeshStandardMaterial({ color: "#f8f4e8", roughness: 0.9 }));
  const arm = mat("av_arm", () => new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.45 }));

  for (const sx of [-0.34, 0.34]) {
    const cushion = new THREE.Mesh(bevelBox(0.56, 0.16, 0.56, 0.04), fabric);
    cushion.position.set(sx, 0.44, 0);
    cushion.castShadow = true;
    const back = new THREE.Mesh(bevelBox(0.56, 0.78, 0.14, 0.04), fabric);
    back.position.set(sx, 0.86, -0.24);
    back.rotation.x = -0.14;
    const cloth = new THREE.Mesh(bevelBox(0.46, 0.22, 0.04, 0.015), cream);
    cloth.position.set(sx, 1.12, -0.2);
    cloth.rotation.x = -0.14;
    const leg = new THREE.Mesh(bevelBox(0.08, 0.4, 0.36, 0.01), arm);
    leg.position.set(sx, 0.2, 0);
    g.add(cushion, back, cloth, leg);
  }
  for (const ax of [-0.64, 0, 0.64]) {
    const rest = new THREE.Mesh(bevelBox(0.08, 0.07, 0.46, 0.02), arm);
    rest.position.set(ax, 0.62, -0.02);
    g.add(rest);
  }
  return g;
}
