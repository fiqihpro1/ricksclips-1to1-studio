// Diegetic in-world 3D props with readable typography & cutaway diagrams (P067, P108, P112).
// In RicksClips3000, information, jokes, counters, and X-rays live INSIDE the 3D scene rather than as screen overlays.
import * as THREE from "three";
import { Builder } from "../builder";

export interface BoardOpts {
  width?: number;
  height?: number;
  title?: string;
  value?: string;
  bg?: string;
  border?: string;
  titleColor?: string;
  valueColor?: string;
  emissive?: boolean;
}

/** Standing or wall-mounted scoreboard/counter (e.g. "DAYS SINCE LAST ACCIDENT: 3"). */
export function buildScoreboard3D(opts: BoardOpts = {}): THREE.Group {
  const w = opts.width ?? 2.6;
  const h = opts.height ?? 1.45;
  const g = new THREE.Group();

  const frameMat = new THREE.MeshStandardMaterial({ color: opts.border ?? "#2d3444", roughness: 0.55 });
  const poleMat = new THREE.MeshStandardMaterial({ color: "#4e5668", roughness: 0.65, metalness: 0.25 });
  const b = new Builder();
  b.box(w + 0.16, h + 0.16, 0.14, frameMat, 0, h / 2 + 1.1, 0, 0.03);
  b.cyl(0.06, 1.15, poleMat, -w * 0.34, 0.575, 0);
  b.cyl(0.06, 1.15, poleMat, w * 0.34, 0.575, 0);
  g.add(b.done());

  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 576;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = opts.bg ?? "#171c29";
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = "#f2b92e";
  ctx.lineWidth = 10;
  ctx.strokeRect(20, 20, c.width - 40, c.height - 40);

  ctx.fillStyle = opts.titleColor ?? "#f4f6fa";
  ctx.font = "800 54px 'Arial Black', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = (opts.title ?? "DAYS SINCE\nLAST ACCIDENT").split("\n");
  lines.forEach((ln, i) => ctx.fillText(ln, c.width / 2, 125 + i * 64));

  ctx.fillStyle = opts.valueColor ?? "#4fe38a";
  ctx.font = "900 180px 'Arial Black', Arial, sans-serif";
  ctx.fillText(opts.value ?? "0", c.width / 2, 395);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const faceMat = opts.emissive !== false
    ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  screen.position.set(0, h / 2 + 1.1, 0.076);
  g.add(screen);

  return g;
}

/** Crisp in-scene painted sign board (street sign, warning sign, office nameplate). */
export function buildSign3D(opts: {
  width?: number;
  height?: number;
  lines: string[];
  bg?: string;
  fg?: string;
  border?: string;
  emissive?: boolean;
}): THREE.Group {
  const w = opts.width ?? 1.8;
  const h = opts.height ?? 0.65;
  const g = new THREE.Group();

  const c = document.createElement("canvas");
  c.width = 768;
  c.height = Math.round((768 * h) / w);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = opts.bg ?? "#f7f3e8";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = opts.border ?? "#2a1612";
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);

  ctx.fillStyle = opts.fg ?? "#231922";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const baseSz = Math.round((c.height / (opts.lines.length + 0.5)) * 0.68);
  const maxTextW = c.width - 72;
  let sz = baseSz;
  ctx.font = `900 ${sz}px 'Arial Black', Arial, sans-serif`;
  const widest = Math.max(...opts.lines.map((ln) => ctx.measureText(ln).width), 1);
  if (widest > maxTextW) {
    sz = Math.max(24, Math.floor(sz * (maxTextW / widest)));
  }
  ctx.font = `900 ${sz}px 'Arial Black', Arial, sans-serif`;
  opts.lines.forEach((ln, idx) => {
    const y = ((idx + 0.5) / opts.lines.length) * (c.height - 40) + 20;
    ctx.fillText(ln, c.width / 2, y);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const backMat = new THREE.MeshStandardMaterial({ color: opts.border ?? "#323746", roughness: 0.65 });
  const b = new Builder();
  b.box(w + 0.06, h + 0.06, 0.08, backMat, 0, 0, 0, 0.015);
  g.add(b.done());

  const frontMat = opts.emissive
    ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), frontMat);
  face.position.z = 0.044;
  g.add(face);
  return g;
}

/** Wheeled hazard-striped highway message trailer (physically grounded LED accident/warning board for street scenes). */
export function buildMessageTrailer3D(opts: BoardOpts = {}): THREE.Group {
  const w = opts.width ?? 2.4;
  const h = opts.height ?? 1.35;
  const g = new THREE.Group();

  const frameMat = new THREE.MeshStandardMaterial({ color: opts.border ?? "#252b38", roughness: 0.5 });
  const steelMat = new THREE.MeshStandardMaterial({ color: "#4e5769", roughness: 0.45, metalness: 0.55 });
  const hazardYellow = new THREE.MeshStandardMaterial({ color: "#f2b92e", roughness: 0.42 });
  const tireMat = new THREE.MeshStandardMaterial({ color: "#1c1f28", roughness: 0.88 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: "#e5ecf5", roughness: 0.2, metalness: 0.85 });
  const coneMat = new THREE.MeshStandardMaterial({ color: "#ff6e24", roughness: 0.45 });

  const b = new Builder();
  // Trailer deck + axle + tow tongue
  b.box(1.55, 0.14, 1.35, hazardYellow, 0, 0.36, 0, 0.02);
  b.box(1.62, 0.08, 1.42, frameMat, 0, 0.28, 0, 0.01);
  b.box(0.1, 0.08, 0.95, steelMat, 0, 0.28, 1.1, 0.01); // front tow bar
  b.cyl(0.07, 0.3, steelMat, 0, 0.15, 1.45, [0, 0, 0], 10); // stabilizer jack
  // 2 rubber trailer wheels on axle
  for (const wx of [-0.88, 0.88]) {
    b.cyl(0.28, 0.18, tireMat, wx, 0.28, 0, [0, 0, Math.PI / 2], 22);
    b.cyl(0.15, 0.19, chromeMat, wx, 0.28, 0, [0, 0, Math.PI / 2], 14);
  }
  // Vertical telescopic mast supporting the LED signboard
  b.cyl(0.065, 1.15, steelMat, 0, 0.95, -0.15, [0, 0, 0], 14);
  b.box(w + 0.18, h + 0.18, 0.14, frameMat, 0, h / 2 + 1.18, -0.15, 0.03);
  // Two flanking orange safety cones
  for (const cx of [-1.15, 1.15]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.42, 14), coneMat);
    cone.position.set(cx, 0.21, 0.72);
    cone.castShadow = true;
    g.add(cone);
  }
  g.add(b.done());

  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 576;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = opts.bg ?? "#171c29";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = "#f2b92e";
  ctx.lineWidth = 10;
  ctx.strokeRect(20, 20, c.width - 40, c.height - 40);

  ctx.fillStyle = opts.titleColor ?? "#f4f6fa";
  ctx.font = "800 54px 'Arial Black', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = (opts.title ?? "TABRAKAN\nMINGGU INI").split("\n");
  lines.forEach((ln, i) => ctx.fillText(ln, c.width / 2, 125 + i * 64));

  ctx.fillStyle = opts.valueColor ?? "#ff9f43";
  ctx.font = "900 180px 'Arial Black', Arial, sans-serif";
  ctx.fillText(opts.value ?? "99+", c.width / 2, 395);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const faceMat = opts.emissive !== false
    ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  screen.position.set(0, h / 2 + 1.18, -0.074);
  g.add(screen);
  return g;
}

/** Stylized car steering wheel with optional bolted steel spike (reusable cutaway/hero prop). */
export function buildSteeringWheelProp(opts: { withSpike?: boolean; spikeProgress?: number } = {}): THREE.Group {
  const g = new THREE.Group();
  const rimMat = new THREE.MeshStandardMaterial({ color: "#262832", roughness: 0.45 });
  const metalMat = new THREE.MeshStandardMaterial({ color: "#9da8ba", roughness: 0.25, metalness: 0.72 });
  const spikeMat = new THREE.MeshStandardMaterial({ color: "#d5dce8", roughness: 0.18, metalness: 0.85 });
  const dangerMat = new THREE.MeshStandardMaterial({ color: "#e54826", roughness: 0.4 });

  const b = new Builder();
  // Steering column
  b.cyl(0.055, 0.42, rimMat, 0, 0, -0.22, [Math.PI / 2, 0, 0], 16);
  // Center hub
  b.cyl(0.11, 0.08, metalMat, 0, 0, 0.02, [Math.PI / 2, 0, 0], 20);
  // Spokes
  b.box(0.46, 0.045, 0.035, metalMat, 0, -0.02, 0, 0.01);
  b.box(0.045, 0.22, 0.035, metalMat, 0, -0.14, 0, 0.01);
  g.add(b.done());

  // Outer wheel rim
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.032, 12, 36), rimMat);
  wheelRim.castShadow = true;
  g.add(wheelRim);

  if (opts.withSpike) {
    const p = Math.max(0, Math.min(1, opts.spikeProgress ?? 1));
    if (p > 0.01) {
      const boltBase = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.04, 12), dangerMat);
      boltBase.rotation.x = Math.PI / 2;
      boltBase.position.z = 0.07;
      g.add(boltBase);

      const spikeLen = 0.38 * p;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.036, spikeLen, 16), spikeMat);
      spike.rotation.x = Math.PI / 2;
      spike.position.z = 0.08 + spikeLen / 2;
      spike.castShadow = true;
      g.add(spike);
    }
  }
  return g;
}
