import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clearcoatPaint, getStudioMaterial, neonGlow } from "../assets/materials";

const _bevelCache = new Map<string, THREE.BufferGeometry>();

function markShared<T extends THREE.Object3D>(obj: T): T {
  obj.userData.sharedAsset = true;
  obj.traverse((c) => {
    c.userData.sharedAsset = true;
    const m = c as THREE.Mesh;
    if (m.isMesh) {
      if (m.geometry) m.geometry.userData.sharedAsset = true;
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mat of mats) {
        if (!mat) continue;
        mat.userData.sharedAsset = true;
        for (const k of Object.keys(mat)) {
          const v = (mat as unknown as Record<string, unknown>)[k];
          if (v && (v as THREE.Texture).isTexture) {
            (v as THREE.Texture).anisotropy = 16;
            (v as THREE.Texture).userData.sharedAsset = true;
          }
        }
      }
    }
  });
  return obj;
}

/**
 * Studio v8.7 Film-Grade Triplanar World-Space Box UV Projection:
 * Projects UVs in real metres (`metersPerTile`) along each vertex's dominant face normal so 2K PBR textures
 * (bricks, weathered planks, riveted steel, concrete) NEVER stretch across wide or tall walls/cabs/floors!
 */
export function applyWorldBoxUV(geo: THREE.BufferGeometry, metersPerTile = 1.8): void {
  const pos = geo.attributes.position as THREE.BufferAttribute | undefined;
  const norm = geo.attributes.normal as THREE.BufferAttribute | undefined;
  if (!pos || !norm) return;
  const inv = 1.0 / Math.max(0.1, metersPerTile);
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    if (nx >= ny && nx >= nz) {
      uvs[i * 2] = z * inv;
      uvs[i * 2 + 1] = y * inv;
    } else if (ny >= nx && ny >= nz) {
      uvs[i * 2] = x * inv;
      uvs[i * 2 + 1] = z * inv;
    } else {
      uvs[i * 2] = x * inv;
      uvs[i * 2 + 1] = y * inv;
    }
  }
  const attr = new THREE.BufferAttribute(uvs, 2);
  geo.setAttribute("uv", attr);
  geo.setAttribute("uv1", attr);
  geo.setAttribute("uv2", attr);
}

/** Shared cached RoundedBoxGeometry so edges catch realistic specular highlights instead of razor-sharp 90° corners. */
export function bevelBox(w: number, h: number, d: number, r = 0.04, segments = 2): THREE.BufferGeometry {
  const safeR = Math.min(r, Math.min(w, h, d) * 0.24);
  const key = `${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}_${safeR.toFixed(3)}_${segments}`;
  const hit = _bevelCache.get(key);
  if (hit) return hit;
  const geo = new RoundedBoxGeometry(w, h, d, segments, safeR);
  if (geo.attributes.uv && !geo.attributes.uv1) {
    geo.setAttribute("uv1", geo.attributes.uv);
    geo.setAttribute("uv2", geo.attributes.uv);
  }
  geo.userData.sharedAsset = true;
  _bevelCache.set(key, geo);
  return geo;
}

/** Studio v8.7 RoundedBoxGeometry with automatic isotropic world-metric box UVs (use with repeat=[1,1] for ZERO PBR stretching!). */
export function bevelBoxWorldUV(w: number, h: number, d: number, r = 0.04, metersPerTile = 1.8, segments = 2): THREE.BufferGeometry {
  const safeR = Math.min(r, Math.min(w, h, d) * 0.24);
  const key = `wuv_${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}_${safeR.toFixed(3)}_${metersPerTile.toFixed(2)}_${segments}`;
  const hit = _bevelCache.get(key);
  if (hit) return hit;
  const geo = new RoundedBoxGeometry(w, h, d, segments, safeR);
  applyWorldBoxUV(geo, metersPerTile);
  geo.userData.sharedAsset = true;
  _bevelCache.set(key, geo);
  return geo;
}

/** Beveled PBR desktop widescreen monitor (+ optional keyboard & mouse). Origin sits at y = 0. */
export function buildDesktopMonitor(
  w = 0.58,
  h = 0.34,
  accentHex = "#00E5FF",
  title = "SYS LIVE",
  withKeyboard = true
): THREE.Group {
  const g = new THREE.Group();
  const metalM = getStudioMaterial("clutter_monitor_body", {
    texPrefix: "Metal049A",
    color: "#2C3646",
    roughness: 0.34,
    metalness: 0.72,
  });

  const base = new THREE.Mesh(bevelBox(0.24, 0.018, 0.16, 0.006), metalM);
  base.position.set(0, 0.009, 0);
  base.castShadow = true;
  base.receiveShadow = true;

  const neck = new THREE.Mesh(bevelBox(0.055, 0.16, 0.036, 0.008), metalM);
  neck.position.set(0, 0.09, -0.02);
  neck.castShadow = true;

  const panelY = 0.14 + h * 0.5;
  const bezel = new THREE.Mesh(bevelBox(w + 0.04, h + 0.04, 0.032, 0.01), metalM);
  bezel.position.set(0, panelY, 0);
  bezel.castShadow = true;

  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 300;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 512, 300);
  grad.addColorStop(0, "#091224");
  grad.addColorStop(1, "#12213F");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 300);

  ctx.fillStyle = accentHex;
  ctx.fillRect(18, 18, 476, 36);
  ctx.fillStyle = "#08101E";
  ctx.font = "900 22px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(title, 30, 44);

  // Telemetry UI bars & waveform lines
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i <= 12; i++) {
    const px = 28 + i * 38;
    const py = 148 + Math.sin(i * 1.1) * 34;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  ctx.fillStyle = "rgba(255,255,255,0.14)";
  for (let b = 0; b < 4; b++) {
    ctx.fillRect(28, 206 + b * 20, 220 + ((b * 73) % 180), 10);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.userData.sharedAsset = true;

  const scrMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color("#ffffff"),
    emissiveMap: tex,
    emissiveIntensity: 1.65,
    roughness: 0.25,
    metalness: 0.05,
  });
  scrMat.userData.sharedAsset = true;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), scrMat);
  screen.position.set(0, panelY, 0.017);

  g.add(base, neck, bezel, screen);

  if (withKeyboard) {
    const padM = getStudioMaterial("clutter_desk_mat", { color: "#1E293B", roughness: 0.85 });
    const keyM = getStudioMaterial("clutter_kb", { color: "#334155", roughness: 0.45, metalness: 0.35 });
    const mat = new THREE.Mesh(bevelBox(0.56, 0.004, 0.22, 0.002), padM);
    mat.position.set(0.04, 0.002, 0.19);
    const kb = new THREE.Mesh(bevelBox(0.36, 0.016, 0.12, 0.005), keyM);
    kb.position.set(-0.02, 0.011, 0.19);
    kb.castShadow = true;
    const mouse = new THREE.Mesh(bevelBox(0.055, 0.022, 0.09, 0.01), clearcoatPaint("#475569", 0.25));
    mouse.position.set(0.24, 0.013, 0.2);
    mouse.castShadow = true;
    g.add(mat, kb, mouse);
  }

  return markShared(g);
}

/** Realistic messy stack of printed office papers resting in a colored folder sleeve. */
export function buildPaperStack(seed = 1, folderHex = "#38BDF8"): THREE.Group {
  const g = new THREE.Group();
  const folderM = getStudioMaterial(`clutter_folder_${folderHex}`, {
    color: folderHex,
    roughness: 0.65,
    metalness: 0.05,
  });
  const sheetM = getStudioMaterial("clutter_paper_sheet", { color: "#F8FAFC", roughness: 0.82 });

  const sleeve = new THREE.Mesh(bevelBox(0.24, 0.012, 0.31, 0.004), folderM);
  sleeve.position.y = 0.006;
  sleeve.castShadow = true;
  sleeve.receiveShadow = true;
  g.add(sleeve);

  for (let i = 0; i < 6; i++) {
    const sheet = new THREE.Mesh(bevelBox(0.21, 0.005, 0.285, 0.001), sheetM);
    const ang = Math.sin(seed * 3.1 + i * 1.7) * 0.08;
    sheet.position.set(Math.cos(seed + i) * 0.006, 0.015 + i * 0.0055, Math.sin(seed + i) * 0.006);
    sheet.rotation.y = ang;
    sheet.castShadow = true;
    g.add(sheet);
  }

  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 176;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, 128, 176);
  ctx.fillStyle = folderHex;
  ctx.fillRect(14, 14, 62, 10);
  ctx.fillStyle = "#64748B";
  for (let r = 0; r < 9; r++) {
    ctx.fillRect(14, 34 + r * 14, 70 + ((r * 19 + seed * 7) % 30), 4);
  }
  const topTex = new THREE.CanvasTexture(c);
  topTex.colorSpace = THREE.SRGBColorSpace;
  topTex.anisotropy = 16;
  const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.8 });
  const topSheet = new THREE.Mesh(new THREE.PlaneGeometry(0.208, 0.282).rotateX(-Math.PI / 2), topMat);
  topSheet.position.set(0, 0.049, 0);
  topSheet.rotation.y = Math.sin(seed) * 0.06;
  g.add(topSheet);

  return markShared(g);
}

/** Smooth hanging electrical / power / network catenary cable between two 3D anchor points. */
export function buildCatenaryCable(
  p0: [number, number, number],
  p1: [number, number, number],
  sag = 0.45,
  radius = 0.018,
  color = "#111827"
): THREE.Mesh {
  const mid: [number, number, number] = [
    (p0[0] + p1[0]) * 0.5,
    (p0[1] + p1[1]) * 0.5 - sag,
    (p0[2] + p1[2]) * 0.5,
  ];
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(...p0),
    new THREE.Vector3(...mid),
    new THREE.Vector3(...p1),
  ]);
  const geo = new THREE.TubeGeometry(curve, 16, radius, 6, false);
  const mat = getStudioMaterial(`clutter_cable_${color}`, { color, roughness: 0.55, metalness: 0.2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return markShared(mesh);
}

/** Detailed beveled outdoor condenser / indoor split AC unit. */
export function buildAcUnit(mode: "outdoor" | "indoor" = "outdoor"): THREE.Group {
  const g = new THREE.Group();
  if (mode === "indoor") {
    const casingM = clearcoatPaint("#F1F5F9", 0.26);
    const body = new THREE.Mesh(bevelBox(0.95, 0.28, 0.22, 0.04), casingM);
    body.position.y = 0.14;
    body.castShadow = true;
    const ventM = getStudioMaterial("clutter_ac_vent", { color: "#1E293B", roughness: 0.5 });
    const slit = new THREE.Mesh(bevelBox(0.84, 0.04, 0.06, 0.01), ventM);
    slit.position.set(0, 0.05, 0.095);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), neonGlow("#00E5FF", 1.8));
    led.position.set(0.36, 0.14, 0.112);
    g.add(body, slit, led);
    return markShared(g);
  }

  const metalM = getStudioMaterial("clutter_ac_metal", {
    texPrefix: "Metal049A",
    color: "#CBD5E1",
    roughness: 0.52,
    metalness: 0.45,
  });
  const darkM = getStudioMaterial("clutter_ac_dark", { color: "#1E293B", roughness: 0.65, metalness: 0.35 });
  const copperM = getStudioMaterial("clutter_ac_copper", { color: "#B45309", roughness: 0.35, metalness: 0.85 });

  const box = new THREE.Mesh(bevelBox(0.85, 0.56, 0.34, 0.035), metalM);
  box.position.y = 0.28;
  box.castShadow = true;
  box.receiveShadow = true;

  const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.03, 20), darkM);
  shroud.rotation.x = Math.PI * 0.5;
  shroud.position.set(-0.12, 0.29, 0.16);

  g.add(box, shroud);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(bevelBox(0.055, 0.17, 0.012, 0.003), metalM);
    blade.position.set(-0.12, 0.29, 0.172);
    blade.rotation.z = (i * Math.PI * 2) / 3 + 0.3;
    g.add(blade);
  }
  for (const r of [0.09, 0.16, 0.21]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 20), metalM);
    ring.position.set(-0.12, 0.29, 0.18);
    g.add(ring);
  }
  for (let i = 0; i < 4; i++) {
    const louver = new THREE.Mesh(bevelBox(0.18, 0.025, 0.03, 0.005), darkM);
    louver.position.set(0.24, 0.16 + i * 0.08, 0.165);
    g.add(louver);
  }
  for (const py of [0.14, 0.22]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 8), copperM);
    pipe.rotation.z = Math.PI * 0.5;
    pipe.position.set(0.47, py, -0.05);
    g.add(pipe);
  }
  for (const sx of [-0.28, 0.28]) {
    const br = new THREE.Mesh(bevelBox(0.05, 0.04, 0.36, 0.008), metalM);
    br.position.set(sx, -0.02, -0.01);
    g.add(br);
  }

  return markShared(g);
}

/** Urban concrete & steel utility pole with crossarm, ceramic insulators and transformer drum. */
export function buildUtilityPole(height = 6.2, night = false): THREE.Group {
  const g = new THREE.Group();
  const poleM = getStudioMaterial("clutter_pole_concrete", {
    texPrefix: "concrete_wall_001",
    color: "#94A3B8",
    repeat: [1, 5],
    roughness: 0.85,
  });
  const steelM = getStudioMaterial("clutter_pole_steel", {
    texPrefix: "Metal049A",
    color: "#475569",
    roughness: 0.45,
    metalness: 0.65,
  });
  const ceramM = clearcoatPaint("#E2E8F0", 0.2);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, height, 12), poleM);
  mast.position.y = height * 0.5;
  mast.castShadow = true;
  mast.receiveShadow = true;

  const arm = new THREE.Mesh(bevelBox(1.55, 0.1, 0.1, 0.02), steelM);
  arm.position.set(0, height - 0.55, 0);
  arm.castShadow = true;

  const xfrm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.62, 14), steelM);
  xfrm.position.set(0.28, height - 1.35, 0);
  xfrm.castShadow = true;

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 10),
    neonGlow("#F59E0B", night ? 2.2 : 0.7)
  );
  beacon.position.set(0.28, height - 1.0, 0.22);

  g.add(mast, arm, xfrm, beacon);
  for (const ix of [-0.62, 0, 0.62]) {
    const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.14, 10), ceramM);
    ins.position.set(ix, height - 0.43, 0);
    g.add(ins);
  }
  return markShared(g);
}

/** Crisp beveled street sign (STOP, speed limit, ONE WAY, METRO). */
export function buildStreetSign(
  label: string,
  bg = "#DC2626",
  fg = "#FFFFFF",
  shape: "rect" | "oct" | "circle" = "rect",
  height = 2.6
): THREE.Group {
  const g = new THREE.Group();
  const metalM = getStudioMaterial("clutter_sign_pole", {
    texPrefix: "Metal049A",
    color: "#64748B",
    roughness: 0.38,
    metalness: 0.75,
  });
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, height, 10), metalM);
  mast.position.y = height * 0.5;
  mast.castShadow = true;
  g.add(mast);

  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, 232, 232);
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = label.length > 5 ? "900 44px 'Arial Black', sans-serif" : "900 72px 'Arial Black', sans-serif";
  ctx.fillText(label, 128, 130);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.userData.sharedAsset = true;

  const faceM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.15 });
  faceM.userData.sharedAsset = true;

  if (shape === "oct" || shape === "circle") {
    const segs = shape === "oct" ? 8 : 24;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, segs), metalM);
    plate.rotation.x = Math.PI * 0.5;
    plate.position.set(0, height - 0.18, 0.035);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.29, segs), faceM);
    face.position.set(0, height - 0.18, 0.052);
    g.add(plate, face);
  } else {
    const pw = 0.62;
    const ph = 0.42;
    const plate = new THREE.Mesh(bevelBox(pw + 0.04, ph + 0.04, 0.03, 0.01), metalM);
    plate.position.set(0, height - 0.16, 0.035);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), faceM);
    face.position.set(0, height - 0.16, 0.052);
    g.add(plate, face);
  }
  return markShared(g);
}

/** Beveled metallic showcase pedestal with glowing neon collar (`y = 0..h`). */
export function buildBeveledPedestal(w = 0.9, h = 0.85, d = 0.9, accentHex = "#00E5FF"): THREE.Group {
  const g = new THREE.Group();
  const bodyM = getStudioMaterial("clutter_pedestal_body", {
    texPrefix: "Metal064",
    color: "#334155",
    roughness: 0.35,
    metalness: 0.72,
  });
  const glowM = neonGlow(accentHex, 1.9);

  const plinth = new THREE.Mesh(bevelBox(w + 0.08, 0.12, d + 0.08, 0.025), bodyM);
  plinth.position.y = 0.06;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const colH = Math.max(0.2, h - 0.2);
  const col = new THREE.Mesh(bevelBox(w, colH, d, 0.04), bodyM);
  col.position.y = 0.12 + colH * 0.5;
  col.castShadow = true;
  col.receiveShadow = true;

  const cap = new THREE.Mesh(bevelBox(w + 0.06, 0.08, d + 0.06, 0.02), bodyM);
  cap.position.y = h - 0.04;
  cap.castShadow = true;
  cap.receiveShadow = true;

  const trim = new THREE.Mesh(bevelBox(w + 0.08, 0.03, d + 0.08, 0.01), glowM);
  trim.position.y = h - 0.095;

  g.add(plinth, col, cap, trim);
  return markShared(g);
}

/** Beveled media TV console with recessed shelf and glowing LED under-bar (`y = 0..h`). */
export function buildMediaConsole(w = 1.65, h = 0.52, d = 0.48, accentHex = "#A855F7"): THREE.Group {
  const g = new THREE.Group();
  const woodM = getStudioMaterial("clutter_console_wood", {
    texPrefix: "oak_wood_planks",
    color: "#6E5240",
    repeat: [2, 1],
    roughness: 0.65,
  });
  const metalM = getStudioMaterial("clutter_console_metal", {
    texPrefix: "Metal049A",
    color: "#273244",
    roughness: 0.35,
    metalness: 0.75,
  });
  const glowM = neonGlow(accentHex, 1.85);

  for (const sx of [-w * 0.42, w * 0.42]) {
    for (const sz of [-d * 0.38, d * 0.38]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.08, 8), metalM);
      leg.position.set(sx, 0.04, sz);
      leg.castShadow = true;
      g.add(leg);
    }
  }
  const body = new THREE.Mesh(bevelBox(w, h - 0.12, d, 0.03), woodM);
  body.position.y = 0.08 + (h - 0.12) * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;

  const topSlab = new THREE.Mesh(bevelBox(w + 0.04, 0.04, d + 0.03, 0.015), metalM);
  topSlab.position.y = h - 0.02;
  topSlab.castShadow = true;
  topSlab.receiveShadow = true;

  const led = new THREE.Mesh(bevelBox(w * 0.9, 0.024, d * 0.82, 0.008), glowM);
  led.position.y = 0.072;

  g.add(body, topSlab, led);
  return markShared(g);
}

/** Ergonomic beveled office swivel chair (`y = 0` base). */
export function buildOfficeChair(accentHex = "#1E293B"): THREE.Group {
  const g = new THREE.Group();
  const metalM = getStudioMaterial("clutter_chair_chrome", {
    texPrefix: "Metal049A",
    color: "#64748B",
    roughness: 0.25,
    metalness: 0.88,
  });
  const padM = getStudioMaterial(`clutter_chair_pad_${accentHex}`, {
    texPrefix: "Fabric004",
    color: accentHex,
    roughness: 0.82,
  });

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.36, 10), metalM);
  stem.position.y = 0.22;
  g.add(stem);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(bevelBox(0.035, 0.03, 0.28, 0.008), metalM);
    arm.position.set(Math.sin(a) * 0.14, 0.055, Math.cos(a) * 0.14);
    arm.rotation.y = a;
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.022, 10), metalM);
    wheel.rotation.z = Math.PI * 0.5;
    wheel.position.set(Math.sin(a) * 0.26, 0.024, Math.cos(a) * 0.26);
    g.add(arm, wheel);
  }

  const seat = new THREE.Mesh(bevelBox(0.46, 0.075, 0.44, 0.025), padM);
  seat.position.set(0, 0.44, 0);
  seat.castShadow = true;

  const spine = new THREE.Mesh(bevelBox(0.05, 0.42, 0.04, 0.012), metalM);
  spine.position.set(0, 0.64, -0.22);

  const back = new THREE.Mesh(bevelBox(0.42, 0.46, 0.065, 0.025), padM);
  back.position.set(0, 0.74, -0.2);
  back.rotation.x = -0.08;
  back.castShadow = true;

  g.add(seat, spine, back);
  for (const sx of [-0.24, 0.24]) {
    const rest = new THREE.Mesh(bevelBox(0.04, 0.025, 0.24, 0.008), padM);
    rest.position.set(sx, 0.62, -0.02);
    const post = new THREE.Mesh(bevelBox(0.028, 0.17, 0.03, 0.006), metalM);
    post.position.set(sx, 0.53, -0.04);
    g.add(rest, post);
  }
  return markShared(g);
}
