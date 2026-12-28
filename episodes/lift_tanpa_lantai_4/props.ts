import * as THREE from "three";
import { clearcoatPaint, neonGlow } from "../../kit/assets/materials";
import { buildSign3D } from "../../kit/sets/diegetic";
import { bevelBox } from "../../kit/world/clutter";

function stdMat(params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) clean[k] = v;
  }
  return new THREE.MeshStandardMaterial(clean as THREE.MeshStandardMaterialParameters);
}

/**
 * Helper to create a glowing circular elevator button with a crisp CanvasTexture digit/label.
 */
function buildElevatorButton3D(
  label: string,
  opts: {
    radius?: number;
    bg?: string;
    fg?: string;
    ring?: string;
    emissive?: number;
    pressed?: boolean;
    crossed?: boolean;
  } = {}
): THREE.Group {
  const r = opts.radius ?? 0.24;
  const g = new THREE.Group();

  // Outer bezel ring
  const ringMat = stdMat({
    color: opts.ring ?? "#94A3B8",
    roughness: 0.28,
    metalness: 0.85,
  });
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.14, r * 1.18, 0.08, 24), ringMat);
  bezel.rotation.x = Math.PI / 2;
  g.add(bezel);

  // Crisp button face texture
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = opts.bg ?? "#1E293B";
  ctx.beginPath();
  ctx.arc(128, 128, 126, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = opts.ring ?? "#E2E8F0";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = opts.fg ?? "#F8FAFC";
  ctx.font = `900 ${label.length >= 2 ? 104 : 138}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 134);

  if (opts.crossed) {
    ctx.strokeStyle = "#EF4444";
    ctx.lineWidth = 22;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(46, 46);
    ctx.lineTo(210, 210);
    ctx.moveTo(210, 46);
    ctx.lineTo(46, 210);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const sideMat = stdMat({
    color: opts.ring ?? "#475569",
    roughness: 0.3,
    metalness: 0.72,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.06, 24), sideMat);
  body.rotation.x = Math.PI / 2;
  body.position.z = opts.pressed ? 0.025 : 0.05;
  g.add(body);

  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.25,
    metalness: 0.12,
    emissive: new THREE.Color(opts.bg ?? "#1E293B"),
    emissiveMap: tex,
    emissiveIntensity: opts.emissive ?? 0.55,
  });
  const cap = new THREE.Mesh(new THREE.CircleGeometry(r, 24), faceMat);
  cap.position.z = (opts.pressed ? 0.025 : 0.05) + 0.032;
  g.add(cap);

  return g;
}

/**
 * 1. Authentic Japanese Hospital/Hotel Lobby with sliding stainless steel elevator doors,
 * warm oak wainscoting, readable indicator sign, side button panel & lit cabin interior.
 * Floor sits cleanly at y = 0.0.
 */
export function buildJapanLobbyStage3D(opts: {
  doorOpen?: number; // 0 = closed, 1 = wide open
  floorLabel?: string; // e.g. "1F", "3F -> 5F", "5F"
  panelMode?: "skip4" | "skip49" | "modern";
  timeF?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "japan_elevator_lobby";

  const floorMat = stdMat({ color: "#E2DDD2", roughness: 0.72, metalness: 0.04, envMapIntensity: 0.18 });
  const groutMat = stdMat({ color: "#B8B0A0", roughness: 0.9, metalness: 0.0 });
  const wallCream = stdMat({ color: "#F1ECE1", roughness: 0.84, metalness: 0.02 });
  const woodMat = stdMat({ color: "#8B5A2B", roughness: 0.62, metalness: 0.04 });
  const darkWood = stdMat({ color: "#5C3A1E", roughness: 0.68, metalness: 0.05 });
  const steelFrame = stdMat({ color: "#334155", roughness: 0.34, metalness: 0.78 });
  const steelDoor = stdMat({ color: "#CBD5E1", roughness: 0.28, metalness: 0.82, envMapIntensity: 0.45 });
  const cabinWall = stdMat({ color: "#E2E8F0", roughness: 0.45, metalness: 0.22 });
  const goldMat = stdMat({ color: "#D97706", roughness: 0.26, metalness: 0.78 });

  // Broad lobby marble floor + subtle tile grid lines
  const floor = new THREE.Mesh(new THREE.BoxGeometry(28, 0.25, 24), floorMat);
  floor.position.set(0, -0.125, 0);
  floor.receiveShadow = true;
  g.add(floor);
  for (let gx = -10; gx <= 10; gx += 2.0) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 18), groutMat);
    line.position.set(gx, 0.004, 1);
    g.add(line);
  }
  for (let gz = -4; gz <= 10; gz += 2.0) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(22, 0.01, 0.03), groutMat);
    line.position.set(0, 0.004, gz);
    g.add(line);
  }

  // Left & Right Lobby Cream Walls + Oak Wainscoting + Shoji Slats
  const backWallL = new THREE.Mesh(bevelBox(6.8, 6.2, 0.5, 0.04), wallCream);
  backWallL.position.set(-4.95, 3.1, -2.5);
  const backWallR = new THREE.Mesh(bevelBox(6.8, 6.2, 0.5, 0.04), wallCream);
  backWallR.position.set(4.95, 3.1, -2.5);
  const backHeader = new THREE.Mesh(bevelBox(3.4, 2.7, 0.5, 0.04), wallCream);
  backHeader.position.set(0, 4.85, -2.5);
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(22, 0.35, 16), stdMat({ color: "#F8FAFC", roughness: 0.9 }));
  ceiling.position.set(0, 6.15, 2.0);
  g.add(backWallL, backWallR, backHeader, ceiling);

  // Side walls to enclose lobby completely
  for (const sx of [-8.2, 8.2]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.45, 6.2, 16), wallCream);
    sw.position.set(sx, 3.1, 3.0);
    g.add(sw);
    const wain = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.35, 16), woodMat);
    wain.position.set(sx, 0.675, 3.0);
    g.add(wain);
  }

  // Rear oak wainscoting & vertical architectural wood slats
  for (const wx of [-4.95, 4.95]) {
    const wain = new THREE.Mesh(bevelBox(6.6, 1.35, 0.56, 0.03), woodMat);
    wain.position.set(wx, 0.675, -2.48);
    g.add(wain);
  }
  for (const sx of [-4.8, -4.2, -3.6, -3.0, -2.4, 2.4, 3.0, 3.6, 4.2, 4.8]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.5, 0.16), darkWood);
    slat.position.set(sx, 3.6, -2.2);
    g.add(slat);
  }

  // Ceiling recessed warm LED strips
  const ledWarm = neonGlow("#FFF7ED", 1.25);
  for (const lz of [-0.6, 2.6, 5.8]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.06, 0.34), ledWarm);
    strip.position.set(0, 5.95, lz);
    g.add(strip);
  }

  // Elevator doorway outer dark steel frame (opening x: -1.4..1.4, y: 0..3.45)
  const jambL = new THREE.Mesh(bevelBox(0.32, 3.6, 0.72, 0.03), steelFrame);
  jambL.position.set(-1.55, 1.8, -2.45);
  const jambR = new THREE.Mesh(bevelBox(0.32, 3.6, 0.72, 0.03), steelFrame);
  jambR.position.set(1.55, 1.8, -2.45);
  const lintel = new THREE.Mesh(bevelBox(3.45, 0.32, 0.72, 0.03), steelFrame);
  lintel.position.set(0, 3.55, -2.45);
  g.add(jambL, jambR, lintel);

  // Sliding brushed steel elevator doors
  const openFrac = THREE.MathUtils.clamp(opts.doorOpen ?? 0, 0, 1);
  const doorSlide = openFrac * 1.28;
  const doorL = new THREE.Mesh(bevelBox(1.38, 3.38, 0.12, 0.015), steelDoor);
  doorL.position.set(-0.7 - doorSlide, 1.69, -2.36);
  const doorR = new THREE.Mesh(bevelBox(1.38, 3.38, 0.12, 0.015), steelDoor);
  doorR.position.set(0.7 + doorSlide, 1.69, -2.36);
  g.add(doorL, doorR);

  // Lit elevator cabin box behind doors so opening reveals warm depth!
  const cabBack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.6, 0.2), cabinWall);
  cabBack.position.set(0, 1.8, -5.0);
  const cabL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.6, 2.7), cabinWall);
  cabL.position.set(-1.55, 1.8, -3.7);
  const cabR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.6, 2.7), cabinWall);
  cabR.position.set(1.55, 1.8, -3.7);
  const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 2.7), steelFrame);
  cabFloor.position.set(0, 0.02, -3.7);
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.7, 10), goldMat);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(0, 1.15, -4.75);
  const cabLamp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 1.2), neonGlow("#FEF3C7", 1.1));
  cabLamp.position.set(0, 3.46, -3.7);
  g.add(cabBack, cabL, cabR, cabFloor, rail, cabLamp);

  // Interior mini button panel inside elevator right side (readable when doors open)
  const cabPanel = new THREE.Mesh(bevelBox(0.55, 1.55, 0.08, 0.02), steelFrame);
  cabPanel.position.set(1.22, 1.55, -3.0);
  cabPanel.rotation.y = -0.35;
  g.add(cabPanel);

  // Overhead digital floor display above elevator doors
  const floorSign = buildSign3D({
    width: 2.35,
    height: 0.68,
    lines: [opts.floorLabel ?? "3 -> 5F"],
    bg: "#0F172A",
    fg: "#F59E0B",
    border: "#D97706",
  });
  floorSign.position.set(0, 4.18, -2.18);
  g.add(floorSign);

  // Japanese Clinic / Hotel name plaque on left wall
  const lobbySign = buildSign3D({
    width: 2.6,
    height: 0.72,
    lines: ["SAKURA HOTEL", "TOKYO"],
    bg: "#1E1B18",
    fg: "#FDE68A",
    border: "#D97706",
  });
  lobbySign.position.set(-3.75, 3.15, -2.12);
  g.add(lobbySign);

  // Large hero elevator call/floor indicator board mounted beside right jamb
  const panelBox = new THREE.Mesh(bevelBox(1.18, 2.55, 0.14, 0.04), steelFrame);
  panelBox.position.set(2.35, 1.95, -2.12);
  g.add(panelBox);
  const pMode = opts.panelMode ?? "skip4";
  const nums =
    pMode === "modern"
      ? ["1", "2", "3", "4", "5", "6"]
      : pMode === "skip49"
        ? ["3", "5", "8", "10"]
        : ["1", "2", "3", "5", "6", "7"];
  nums.forEach((lbl, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const isHi = lbl === "5" || (pMode === "modern" && lbl === "4");
    const btn = buildElevatorButton3D(lbl, {
      radius: 0.19,
      bg: isHi ? (pMode === "modern" ? "#065F46" : "#92400E") : "#1E293B",
      fg: isHi ? "#FEF08A" : "#F8FAFC",
      ring: isHi ? "#F59E0B" : "#CBD5E1",
      emissive: isHi ? 0.95 : 0.45,
    });
    btn.position.set(2.08 + col * 0.54, 2.58 - row * 0.56, -2.04);
    g.add(btn);
  });

  // Grounded potted bamboo planter on left corner for warm Japanese hospitality vibe
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.72, 16), darkWood);
  pot.position.set(-3.35, 0.36, -1.45);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 14), stdMat({ color: "#3B2F2F", roughness: 0.95 }));
  soil.position.set(-3.35, 0.72, -1.45);
  const stalkMat = stdMat({ color: "#15803D", roughness: 0.55 });
  const leafMat = stdMat({ color: "#22C55E", roughness: 0.65 });
  for (let i = 0; i < 3; i++) {
    const ox = -3.35 + (i - 1) * 0.14;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 1.55 + i * 0.22, 8), stalkMat);
    stalk.position.set(ox, 1.45 + i * 0.11, -1.45 + (i % 2) * 0.08);
    g.add(stalk);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), leafMat);
    leaf.scale.set(1.2, 0.65, 0.7);
    leaf.position.set(ox + (i - 1) * 0.12, 2.25 + i * 0.2, -1.45);
    g.add(leaf);
  }
  g.add(pot, soil);

  // Subtle floor warning/guide mat centered before elevator
  const rug = new THREE.Mesh(bevelBox(3.1, 0.03, 1.35, 0.01), stdMat({ color: "#7C2D12", roughness: 0.92 }));
  rug.position.set(0, 0.015, -1.2);
  g.add(rug);

  return g;
}

/**
 * 2. Hero Macro Elevator Button Board (for crystal-clear close-up of missing 4 & 9, 3A/3B/F, or modern full).
 */
export function buildButtonMacroPanel3D(opts: {
  mode: "skip_4_9" | "rename_3a_f" | "modern_full";
  timeF?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "macro_elevator_panel";

  const plateMat = stdMat({ color: "#334155", roughness: 0.32, metalness: 0.8 });
  const trimMat = stdMat({ color: "#94A3B8", roughness: 0.26, metalness: 0.88 });
  const backing = new THREE.Mesh(bevelBox(4.3, 6.2, 0.34, 0.1), trimMat);
  backing.position.set(0, 2.6, 0);
  const face = new THREE.Mesh(bevelBox(3.96, 5.86, 0.38, 0.08), plateMat);
  face.position.set(0, 2.6, 0.04);
  g.add(backing, face);

  const pulse = 0.72 + 0.28 * Math.sin((opts.timeF ?? 0) * 0.16);

  if (opts.mode === "skip_4_9") {
    const topSign = buildSign3D({
      width: 3.6,
      height: 0.82,
      lines: ["3 -> 5", "TANPA 4 & 9"],
      bg: "#7F1D1D",
      fg: "#FEF08A",
      border: "#F87171",
    });
    topSign.position.set(0, 6.25, 0.18);
    g.add(topSign);

    const grid: Array<{ lbl: string; bg?: string; fg?: string; ring?: string; crossed?: boolean; em?: number }> = [
      { lbl: "9", bg: "#450A0A", fg: "#FCA5A5", ring: "#EF4444", crossed: true, em: pulse * 1.1 },
      { lbl: "10", bg: "#1E293B", fg: "#F8FAFC" },
      { lbl: "7", bg: "#1E293B", fg: "#F8FAFC" },
      { lbl: "8", bg: "#1E293B", fg: "#F8FAFC" },
      { lbl: "5", bg: "#92400E", fg: "#FEF08A", ring: "#FACC15", em: pulse },
      { lbl: "6", bg: "#1E293B", fg: "#F8FAFC" },
      { lbl: "3", bg: "#0C4A6E", fg: "#BAE6FD", ring: "#38BDF8", em: 0.8 },
      { lbl: "4", bg: "#450A0A", fg: "#FCA5A5", ring: "#EF4444", crossed: true, em: pulse * 1.25 },
      { lbl: "1", bg: "#1E293B", fg: "#F8FAFC" },
      { lbl: "2", bg: "#1E293B", fg: "#F8FAFC" },
    ];
    grid.forEach((b, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const btn = buildElevatorButton3D(b.lbl, {
        radius: 0.44,
        bg: b.bg,
        fg: b.fg,
        ring: b.ring,
        crossed: b.crossed,
        emissive: b.em ?? 0.5,
      });
      btn.position.set(-0.92 + col * 1.84, 4.72 - row * 1.08, 0.25);
      g.add(btn);
    });
  } else if (opts.mode === "rename_3a_f") {
    const topSign = buildSign3D({
      width: 3.7,
      height: 0.82,
      lines: ["TRIK LABEL", "3A • 3B • F"],
      bg: "#064E3B",
      fg: "#A7F3D0",
      border: "#34D399",
    });
    topSign.position.set(0, 6.25, 0.18);
    g.add(topSign);

    const grid: Array<{ lbl: string; bg?: string; fg?: string; ring?: string; em?: number }> = [
      { lbl: "6", bg: "#1E293B" },
      { lbl: "7", bg: "#1E293B" },
      { lbl: "F", bg: "#92400E", fg: "#FEF08A", ring: "#FACC15", em: pulse * 1.1 },
      { lbl: "5", bg: "#1E293B" },
      { lbl: "3A", bg: "#065F46", fg: "#A7F3D0", ring: "#34D399", em: pulse * 1.15 },
      { lbl: "3B", bg: "#065F46", fg: "#A7F3D0", ring: "#34D399", em: pulse * 1.15 },
      { lbl: "2", bg: "#1E293B" },
      { lbl: "3", bg: "#0C4A6E", fg: "#BAE6FD", ring: "#38BDF8", em: 0.8 },
      { lbl: "G", bg: "#1E293B" },
      { lbl: "1", bg: "#1E293B" },
    ];
    grid.forEach((b, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const btn = buildElevatorButton3D(b.lbl, {
        radius: 0.44,
        bg: b.bg,
        fg: b.fg,
        ring: b.ring,
        emissive: b.em ?? 0.5,
      });
      btn.position.set(-0.92 + col * 1.84, 4.72 - row * 1.08, 0.25);
      g.add(btn);
    });
  } else {
    const topSign = buildSign3D({
      width: 3.7,
      height: 0.82,
      lines: ["GEDUNG MODERN", "LENGKAP 1-10"],
      bg: "#0C4A6E",
      fg: "#E0F2FE",
      border: "#38BDF8",
    });
    topSign.position.set(0, 6.25, 0.18);
    g.add(topSign);

    const nums = ["9", "10", "7", "8", "5", "6", "3", "4", "1", "2"];
    nums.forEach((lbl, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const isFocus = lbl === "4" || lbl === "9";
      const btn = buildElevatorButton3D(lbl, {
        radius: 0.44,
        bg: isFocus ? "#065F46" : "#1E293B",
        fg: isFocus ? "#FEF08A" : "#F8FAFC",
        ring: isFocus ? "#34D399" : "#CBD5E1",
        emissive: isFocus ? pulse * 1.15 : 0.48,
      });
      btn.position.set(-0.92 + col * 1.84, 4.72 - row * 1.08, 0.25);
      g.add(btn);
    });
  }

  return g;
}

/**
 * 3. Architectural Building & Elevator Shaft Cutaway (dramatic_dark optical/engineering diagram).
 * Shows the 5 physical concrete levels ALWAYS exist (L1..L5) while the elevator labels skip 4 -> 5F!
 */
export function buildShaftCutaway3D(opts: {
  carProgress: number; // 0..1 moving from physical L3 up to physical L4 ("5F")
  mode: "homophone" | "tricks_shaft" | "fire_code";
  timeF?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "elevator_shaft_cutaway";

  const baseMat = stdMat({ color: "#0F172A", roughness: 0.65, metalness: 0.3 });
  const concMat = stdMat({ color: "#475569", roughness: 0.8, metalness: 0.15 });
  const glassShaft = new THREE.MeshPhysicalMaterial({
    color: "#38BDF8",
    transparent: true,
    opacity: 0.18,
    roughness: 0.15,
    metalness: 0.2,
    depthWrite: false,
  });
  const railMat = stdMat({ color: "#94A3B8", roughness: 0.3, metalness: 0.85 });

  // Ground pedestal
  const base = new THREE.Mesh(bevelBox(10.8, 0.32, 4.4, 0.06), baseMat);
  base.position.set(0, -0.16, 0);
  g.add(base);

  if (opts.mode === "homophone") {
    // Bold side-by-side homophone cards explaining Japanese readings "shi" (4/death) & "ku" (9/suffering)
    const card4 = buildSign3D({
      width: 3.9,
      height: 1.95,
      lines: ["4 = SHI", "BUNYI: MATI"],
      bg: "#450A0A",
      fg: "#FEE2E2",
      border: "#EF4444",
    });
    card4.position.set(-2.35, 3.65, 0.1);
    const card9 = buildSign3D({
      width: 3.9,
      height: 1.95,
      lines: ["9 = KU", "SENGSARA"],
      bg: "#431407",
      fg: "#FFEDD5",
      border: "#F97316",
    });
    card9.position.set(2.35, 3.65, 0.1);
    const botSign = buildSign3D({
      width: 6.4,
      height: 0.9,
      lines: ["TAKUT ANGKA SIAL", "RS • HOTEL • APARTEMEN"],
      bg: "#1E293B",
      fg: "#FACC15",
      border: "#F59E0B",
    });
    botSign.position.set(0, 1.35, 0.15);
    g.add(card4, card9, botSign);
    return g;
  }

  // Structural steel building cutaway columns (left + shaft + right room bay)
  for (const cx of [-4.2, -1.65, 1.65, 4.2]) {
    const col = new THREE.Mesh(bevelBox(0.28, 7.2, 1.6, 0.03), concMat);
    col.position.set(cx, 3.6, 0);
    g.add(col);
  }
  // 5 concrete floor slabs (Physical #1 .. #5)
  const physLabels = ["FISIK 1", "FISIK 2", "FISIK 3", "FISIK 4", "FISIK 5"];
  const dispLabels = ["1F", "2F", "3F", "5F (3A/F)", "6F"];
  for (let i = 0; i < 5; i++) {
    const fy = 0.08 + i * 1.44;
    const isFour = i === 3;
    const slab = new THREE.Mesh(
      bevelBox(8.7, 0.16, 1.75, 0.02),
      isFour ? stdMat({ color: "#B45309", roughness: 0.65, emissive: "#D97706", emissiveIntensity: 0.25 }) : concMat
    );
    slab.position.set(0, fy, 0);
    g.add(slab);

    // Physical count badge on LEFT bay
    const lBadge = buildSign3D({
      width: 2.15,
      height: 0.56,
      lines: [physLabels[i]],
      bg: isFour ? "#065F46" : "#1E293B",
      fg: isFour ? "#A7F3D0" : "#E2E8F0",
      border: isFour ? "#34D399" : "#64748B",
    });
    lBadge.position.set(-2.92, fy + 0.72, 0.85);
    g.add(lBadge);

    // Display label badge on RIGHT bay
    const rBadge = buildSign3D({
      width: 2.15,
      height: 0.56,
      lines: [dispLabels[i]],
      bg: isFour ? "#7F1D1D" : "#1E293B",
      fg: isFour ? "#FEF08A" : "#38BDF8",
      border: isFour ? "#F87171" : "#38BDF8",
    });
    rBadge.position.set(2.92, fy + 0.72, 0.85);
    g.add(rBadge);
  }

  // Transparent glass elevator shaft + guide rails
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.9, 7.1, 1.3), glassShaft);
  shaft.position.set(0, 3.6, 0);
  g.add(shaft);
  for (const rx of [-1.25, 1.25]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 7.1, 8), railMat);
    rail.position.set(rx, 3.6, 0.1);
    g.add(rail);
  }

  // Moving elevator car climbing cleanly from Physical #3 (y=3.4) to Physical #4 (y=4.84)
  const carY = 2.96 + THREE.MathUtils.clamp(opts.carProgress, 0, 1) * 1.44;
  const carMat = clearcoatPaint("#F59E0B", 0.22);
  const car = new THREE.Mesh(bevelBox(1.9, 1.16, 1.05, 0.06), carMat);
  car.position.set(0, carY + 0.65, 0.05);
  const carWin = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.62, 0.08),
    neonGlow("#FEF9C3", 0.9)
  );
  carWin.position.set(0, carY + 0.68, 0.56);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 7.4 - (carY + 1.2), 6), railMat);
  cable.position.set(0, (carY + 1.2 + 7.4) * 0.5, 0.05);
  g.add(car, carWin, cable);

  // Header badge summarizing shaft mode
  const headText =
    opts.mode === "fire_code"
      ? ["KOMPUTER & PEMADAM", "TETAP HITUNG FISIK 4"]
      : ["BETON SAMA PERSIS", "CUMA GANTI LABEL"];
  const headSign = buildSign3D({
    width: 4.9,
    height: 0.92,
    lines: headText,
    bg: opts.mode === "fire_code" ? "#0C4A6E" : "#064E3B",
    fg: "#FEF9C3",
    border: opts.mode === "fire_code" ? "#38BDF8" : "#34D399",
  });
  headSign.position.set(0, 7.9, 0.25);
  g.add(headSign);

  return g;
}
