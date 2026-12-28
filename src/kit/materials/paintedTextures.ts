// Stylized @RicksClips3000 "Clean Detailed Drawing" procedural canvas textures & materials.
// Follows references/look_and_light.md §6 and kit/painted_wood.ts:
// clean base hues, crisp seams, subtle painted light edges, zero muddy photo-noise.
// All canvas creation is guarded for Node (esbuild checks.ts) compatibility.
import * as THREE from "three";
import { woodTex } from "../../../kit/painted_wood";
import { inkOutline } from "../../../kit/ink";

const _matCache = new Map<string, THREE.Material>();

function seeded(seed: number): () => number {
  let s = (Math.abs(seed) * 7919) % 2147483646 || 1337;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  return [c, ctx];
}

function toTex(c: HTMLCanvasElement, repeat: [number, number], srgb = true, maxAniso = 16): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = maxAniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.userData.sharedAsset = true;
  return t;
}

function cachedMat(key: string, build: () => THREE.Material): THREE.Material {
  const hit = _matCache.get(key);
  if (hit) return hit;
  const m = build();
  m.userData.sharedAsset = true;
  _matCache.set(key, m);
  return m;
}

/** Subtle @RicksClips3000 set ink outline matching look_and_light.md §5 (minimal lines so characters pop!). */
export function applyWorldInk(obj: THREE.Object3D, width = 0.0068, maxPx = 1.3): void {
  if (typeof document === "undefined") return;
  try {
    inkOutline(obj, { width: Math.min(width, 0.009), min: 0.65, max: Math.min(maxPx, 1.65) });
  } catch {
    // Ignore on non-standard geometries
  }
}

/** Procedural roughness variation map so wood, stone & sand catch organic specular glint instead of flat plastic. */
function makeRoughnessJitterTex(base = 0.72, amp = 0.14, repeat: [number, number] = [2, 2]): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const img = g.createImageData(128, 128);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const n = Math.sin(x * 0.21 + y * 0.07) * 0.5 + Math.cos(y * 0.34 - x * 0.09) * 0.5;
      const v = Math.max(20, Math.min(245, Math.round((base + n * amp) * 255)));
      const i = (y * 128 + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.userData.sharedAsset = true;
  return t;
}

/** Painted honey-gold deck planks (exact style of docs/example_still.jpg). */
export function paintedDeckMat(base = "#dba86a", repeat: [number, number] = [3, 3]): THREE.Material {
  return cachedMat(`deck_${base}_${repeat.join("x")}`, () => {
    if (typeof document === "undefined") {
      return new THREE.MeshStandardMaterial({ color: base, roughness: 0.72 });
    }
    const T = woodTex({
      base,
      width: 0.22,
      len: 2.2,
      metres: 2.2,
      grain: 0.85,
      variation: 0.06,
      edge: 0.2,
      nails: true,
      knots: 2,
      seam: "#472714",
      seamWidth: 0.014,
      box: false,
      seed: 17,
      px: 512,
    });
    const col = T.col.clone();
    col.repeat.set(repeat[0], repeat[1]);
    col.anisotropy = 16;
    col.userData.sharedAsset = true;
    const bmp = T.bump.clone();
    bmp.repeat.set(repeat[0], repeat[1]);
    bmp.userData.sharedAsset = true;
    const rgh = makeRoughnessJitterTex(0.68, 0.14, repeat);
    return new THREE.MeshStandardMaterial({ map: col, bumpMap: bmp, bumpScale: 0.035, roughnessMap: rgh ?? undefined, roughness: 1.0, metalness: 0.0 });
  });
}

/** Painted warm chestnut/mahogany hull & rail wood. */
export function paintedWoodMat(base = "#9c532d", repeat: [number, number] = [2, 2], vertical = false): THREE.Material {
  return cachedMat(`pwood_${base}_${repeat.join("x")}_${vertical}`, () => {
    if (typeof document === "undefined") {
      return new THREE.MeshStandardMaterial({ color: base, roughness: 0.72 });
    }
    const T = woodTex({
      base,
      width: 0.2,
      len: 2.4,
      metres: 2.0,
      grain: 0.75,
      variation: 0.07,
      edge: 0.16,
      nails: true,
      vertical,
      seam: "#3d1e10",
      seamWidth: 0.012,
      box: false,
      seed: 31,
      px: 512,
    });
    const col = T.col.clone();
    col.repeat.set(repeat[0], repeat[1]);
    col.anisotropy = 16;
    col.userData.sharedAsset = true;
    return new THREE.MeshStandardMaterial({ map: col, roughness: 0.66, metalness: 0.02 });
  });
}

/** Clean stylized medieval limestone/granite masonry courses with warm/cool variation & mortar joints. */
export function paintedAshlarMat(baseHex = "#7f8799", repeat: [number, number] = [3, 2]): THREE.Material {
  return cachedMat(`ashlar_${baseHex}_${repeat.join("x")}`, () => {
    const pair = makeCanvas(512, 512);
    if (!pair) return new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.85 });
    const [c, g] = pair;
    const rand = seeded(41);
    const base = new THREE.Color(baseHex);
    const hsl = { h: 0, s: 0, l: 0 };
    base.getHSL(hsl);

    g.fillStyle = "#484d5e"; // cool plum-slate mortar (never mud)
    g.fillRect(0, 0, 512, 512);

    const rows = 8;
    const rowH = 512 / rows;
    const cols = 4;
    const colW = 512 / cols;
    const gap = 5;

    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 0 ? 0 : colW * 0.5;
      for (let i = -1; i <= cols; i++) {
        const x = i * colW + off + gap * 0.5;
        const y = r * rowH + gap * 0.5;
        const w = colW - gap;
        const h = rowH - gap;
        const col = base.clone().setHSL(
          hsl.h + (rand() - 0.5) * 0.03,
          Math.max(0.03, hsl.s * (0.85 + rand() * 0.3)),
          Math.max(0.28, Math.min(0.84, hsl.l + (rand() - 0.5) * 0.11))
        );
        g.fillStyle = `#${col.getHexString()}`;
        g.beginPath();
        g.roundRect(x, y, w, h, 6);
        g.fill();
        // Painted top highlight lip + bottom shade
        g.fillStyle = "rgba(255,250,240,0.22)";
        g.fillRect(x + 4, y + 3, w - 8, 5);
        g.fillStyle = "rgba(40,44,68,0.18)";
        g.fillRect(x + 4, y + h - 8, w - 8, 5);
      }
    }
    return new THREE.MeshStandardMaterial({ map: toTex(c, repeat), roughness: 0.84, metalness: 0.02 });
  });
}

/** Smooth golden wind-rippled desert sand dunes (replaces cobblestone desert bug!). */
export function paintedSandMat(repeat: [number, number] = [10, 10]): THREE.Material {
  return cachedMat(`sand_${repeat.join("x")}`, () => {
    const pair = makeCanvas(512, 512);
    if (!pair) return new THREE.MeshStandardMaterial({ color: "#dcb06b", roughness: 0.88 });
    const [c, g] = pair;
    g.fillStyle = "#d9a95e";
    g.fillRect(0, 0, 512, 512);
    // Soft organic dune shadow ripples (subtle, never harsh stripes)
    for (let i = 0; i < 12; i++) {
      const y0 = (i / 12) * 512;
      g.strokeStyle = i % 2 === 0 ? "rgba(255,240,200,0.18)" : "rgba(164,108,46,0.16)";
      g.lineWidth = 22 + (i % 3) * 8;
      g.beginPath();
      for (let x = 0; x <= 512; x += 16) {
        const y = y0 + Math.sin((x / 512) * Math.PI * 2 + i * 1.1) * 26;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
    return new THREE.MeshStandardMaterial({ map: toTex(c, repeat), roughness: 0.88, metalness: 0.0 });
  });
}

/** Crisp winter alpine snow with pale-blue drift shadows & sparkle flecks. */
export function paintedSnowMat(repeat: [number, number] = [8, 8]): THREE.Material {
  return cachedMat(`snow_${repeat.join("x")}`, () => {
    const pair = makeCanvas(512, 512);
    if (!pair) return new THREE.MeshStandardMaterial({ color: "#c9ddf2", roughness: 0.62 });
    const [c, g] = pair;
    // Cool winter ice-blue base so snow has real shaded relief instead of blowing out to L*=94 flat white!
    g.fillStyle = "#c8dcf0";
    g.fillRect(0, 0, 512, 512);
    const rand = seeded(88);
    for (let i = 0; i < 20; i++) {
      const y = rand() * 512;
      g.fillStyle = i % 2 === 0 ? "rgba(128,168,216,0.32)" : "rgba(248,252,255,0.52)";
      g.beginPath();
      g.ellipse(rand() * 512, y, 115 + rand() * 95, 22 + rand() * 20, (rand() - 0.5) * 0.18, 0, Math.PI * 2);
      g.fill();
    }
    for (let s = 0; s < 140; s++) {
      g.fillStyle = "rgba(255,255,255,0.85)";
      g.fillRect(rand() * 512, rand() * 512, 2.5, 2.5);
    }
    return new THREE.MeshStandardMaterial({ map: toTex(c, repeat), roughness: 0.6, metalness: 0.04 });
  });
}

/** Stylized lush meadow / jungle grass with painted brushstroke tufts. */
export function paintedGrassMat(baseHex = "#4f9a44", repeat: [number, number] = [12, 12]): THREE.Material {
  return cachedMat(`grass_${baseHex}_${repeat.join("x")}`, () => {
    const pair = makeCanvas(512, 512);
    if (!pair) return new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.88 });
    const [c, g] = pair;
    const rand = seeded(63);
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 512, 512);
    // Soft value dapple patches
    for (let i = 0; i < 36; i++) {
      g.fillStyle = i % 2 === 0 ? "rgba(130,210,95,0.18)" : "rgba(42,92,48,0.18)";
      g.beginPath();
      g.ellipse(rand() * 512, rand() * 512, 42 + rand() * 55, 28 + rand() * 35, rand() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    // Clean stylized grass strokes
    for (let i = 0; i < 220; i++) {
      const bx = rand() * 512;
      const by = rand() * 512;
      g.strokeStyle = i % 3 === 0 ? "rgba(176,232,120,0.4)" : "rgba(38,82,42,0.3)";
      g.lineWidth = 3;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(bx, by);
      g.quadraticCurveTo(bx + (rand() - 0.5) * 14, by - 12, bx + (rand() - 0.5) * 20, by - 22);
      g.stroke();
    }
    return new THREE.MeshStandardMaterial({ map: toTex(c, repeat), roughness: 0.86, metalness: 0.0 });
  });
}

/** Stylized warm-grey / cream market cobblestone plaza. */
export function paintedCobbleMat(repeat: [number, number] = [8, 8]): THREE.Material {
  return cachedMat(`cobble_${repeat.join("x")}`, () => {
    const pair = makeCanvas(512, 512);
    if (!pair) return new THREE.MeshStandardMaterial({ color: "#8f8578", roughness: 0.84 });
    const [c, g] = pair;
    const rand = seeded(97);
    g.fillStyle = "#4d453d";
    g.fillRect(0, 0, 512, 512);
    const palette = ["#a69886", "#968574", "#b0a492", "#887d70"];
    const rows = 8;
    const cols = 8;
    const cw = 512 / cols;
    const ch = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 0 ? 0 : cw * 0.5;
      for (let i = -1; i <= cols; i++) {
        g.fillStyle = palette[Math.floor(rand() * palette.length)];
        g.beginPath();
        g.roundRect(i * cw + off + 4, r * ch + 4, cw - 8, ch - 8, 12);
        g.fill();
        g.fillStyle = "rgba(255,250,235,0.2)";
        g.fillRect(i * cw + off + 10, r * ch + 7, cw - 20, 4);
      }
    }
    return new THREE.MeshStandardMaterial({ map: toTex(c, repeat), roughness: 0.82, metalness: 0.0 });
  });
}

/** Clean slate-blue urban asphalt with subtle aggregate (NOT brown clay!). */
export function paintedAsphaltMat(repeat: [number, number] = [6, 6]): THREE.Material {
  return cachedMat(`asphalt_${repeat.join("x")}`, () => {
    const pair = makeCanvas(512, 512);
    if (!pair) return new THREE.MeshStandardMaterial({ color: "#3b4354", roughness: 0.78 });
    const [c, g] = pair;
    const rand = seeded(51);
    g.fillStyle = "#3a4254";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 600; i++) {
      g.fillStyle = i % 2 === 0 ? "rgba(180,198,225,0.06)" : "rgba(22,26,38,0.12)";
      g.fillRect(rand() * 512, rand() * 512, 3, 3);
    }
    return new THREE.MeshStandardMaterial({ map: toTex(c, repeat), roughness: 0.72, metalness: 0.06 });
  });
}

/** Stylized warm city brick wall with pale mortar seams. */
export function paintedBrickMat(baseHex = "#b85543", repeat: [number, number] = [3, 3]): THREE.Material {
  return cachedMat(`pbrick_${baseHex}_${repeat.join("x")}`, () => {
    const pair = makeCanvas(512, 512);
    if (!pair) return new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.82 });
    const [c, g] = pair;
    const rand = seeded(29);
    const base = new THREE.Color(baseHex);
    const hsl = { h: 0, s: 0, l: 0 };
    base.getHSL(hsl);
    g.fillStyle = "#e3d6c4";
    g.fillRect(0, 0, 512, 512);
    const rows = 12;
    const cols = 6;
    const cw = 512 / cols;
    const ch = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 0 ? 0 : cw * 0.5;
      for (let i = -1; i <= cols; i++) {
        const col = base.clone().setHSL(hsl.h + (rand() - 0.5) * 0.025, hsl.s, Math.min(0.7, hsl.l + (rand() - 0.5) * 0.1));
        g.fillStyle = `#${col.getHexString()}`;
        g.beginPath();
        g.roundRect(i * cw + off + 3, r * ch + 3, cw - 6, ch - 6, 4);
        g.fill();
      }
    }
    return new THREE.MeshStandardMaterial({ map: toTex(c, repeat), roughness: 0.82, metalness: 0.02 });
  });
}

/** Warm sunlit adobe sandstone plaster with subtle horizontal trowel bands. */
export function paintedAdobeMat(baseHex = "#d9a268", repeat: [number, number] = [2, 2]): THREE.Material {
  return cachedMat(`adobe_${baseHex}_${repeat.join("x")}`, () => {
    const pair = makeCanvas(512, 512);
    if (!pair) return new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.88 });
    const [c, g] = pair;
    const rand = seeded(73);
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 24; i++) {
      g.fillStyle = i % 2 === 0 ? "rgba(255,236,204,0.10)" : "rgba(148,92,42,0.09)";
      g.beginPath();
      g.ellipse(rand() * 512, rand() * 512, 85 + rand() * 90, 32 + rand() * 34, 0, 0, Math.PI * 2);
      g.fill();
    }
    return new THREE.MeshStandardMaterial({ map: toTex(c, repeat), roughness: 0.88, metalness: 0.0 });
  });
}

/** Clean horizontal stacked timber logs for alpine cabins & jungle outposts. */
export function paintedLogMat(baseHex = "#a16236", repeat: [number, number] = [2, 2]): THREE.Material {
  return cachedMat(`logs_${baseHex}_${repeat.join("x")}`, () => {
    const pair = makeCanvas(512, 512);
    if (!pair) return new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.78 });
    const [c, g] = pair;
    const rows = 8;
    const rh = 512 / rows;
    const base = new THREE.Color(baseHex);
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const grad = g.createLinearGradient(0, y, 0, y + rh);
      grad.addColorStop(0, `#${base.clone().multiplyScalar(0.55).getHexString()}`);
      grad.addColorStop(0.22, `#${base.clone().lerp(new THREE.Color("#ffdcb0"), 0.18).getHexString()}`);
      grad.addColorStop(0.58, `#${base.getHexString()}`);
      grad.addColorStop(0.9, `#${base.clone().multiplyScalar(0.68).getHexString()}`);
      grad.addColorStop(1, "#331a0d");
      g.fillStyle = grad;
      g.fillRect(0, y, 512, rh);
    }
    return new THREE.MeshStandardMaterial({ map: toTex(c, repeat), roughness: 0.74, metalness: 0.0 });
  });
}

/** Clean brushed titanium-slate sci-fi bulkhead panels (bright enough to NEVER crush pure black!). */
export function paintedSciFiPanelMat(baseHex = "#516480", repeat: [number, number] = [3, 3]): THREE.Material {
  return cachedMat(`scifi_${baseHex}_${repeat.join("x")}`, () => {
    const pair = makeCanvas(512, 512);
    if (!pair) return new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.42, metalness: 0.35 });
    const [c, g] = pair;
    g.fillStyle = "#2b374d";
    g.fillRect(0, 0, 512, 512);
    const grid = 2;
    const sz = 512 / grid;
    for (let r = 0; r < grid; r++) {
      for (let col = 0; col < grid; col++) {
        const x = col * sz + 6;
        const y = r * sz + 6;
        const w = sz - 12;
        const h = sz - 12;
        g.fillStyle = (r + col) % 2 === 0 ? baseHex : "#465672";
        g.beginPath();
        g.roundRect(x, y, w, h, 14);
        g.fill();
        g.strokeStyle = "rgba(180,215,255,0.22)";
        g.lineWidth = 3;
        g.strokeRect(x + 16, y + 16, w - 32, h - 32);
        // Corner rivets
        g.fillStyle = "#232e42";
        for (const rx of [x + 12, x + w - 12]) {
          for (const ry of [y + 12, y + h - 12]) {
            g.beginPath();
            g.arc(rx, ry, 5, 0, Math.PI * 2);
            g.fill();
          }
        }
        // Subtle cyan accent stripe on one corner
        if (r === 0 && col === 0) {
          g.fillStyle = "#38bdf8";
          g.fillRect(x + 24, y + h - 22, w - 48, 6);
        }
      }
    }
    return new THREE.MeshStandardMaterial({ map: toTex(c, repeat), roughness: 0.46, metalness: 0.32 });
  });
}

/** Stitched canvas sail cloth with panel seams and optional subtle emblem stripe. */
export function paintedSailMat(stripeColor?: string): THREE.Material {
  return cachedMat(`sail_${stripeColor ?? "plain"}`, () => {
    const pair = makeCanvas(256, 256);
    if (!pair) return new THREE.MeshStandardMaterial({ color: "#f6ebd4", roughness: 0.85, side: THREE.DoubleSide });
    const [c, g] = pair;
    g.fillStyle = "#f5e8cf";
    g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 32) {
      g.fillStyle = x % 64 === 0 ? "rgba(255,252,240,0.22)" : "rgba(170,140,102,0.1)";
      g.fillRect(x, 0, 32, 256);
      g.fillStyle = "rgba(110,82,56,0.35)";
      g.fillRect(x, 0, 2, 256);
    }
    if (stripeColor) {
      g.fillStyle = stripeColor;
      g.fillRect(0, 102, 256, 48);
    }
    return new THREE.MeshStandardMaterial({ map: toTex(c, [1, 1]), roughness: 0.84, side: THREE.DoubleSide });
  });
}

/** Crisp framed painted sign canvas with generous padding so text NEVER clips. */
export function paintedSignMat(text: string, bg: string, fg: string, glow = false): THREE.Material {
  return cachedMat(`sign_${text}_${bg}_${fg}_${glow}`, () => {
    const pair = makeCanvas(768, 192);
    if (!pair) return new THREE.MeshStandardMaterial({ color: bg, roughness: 0.4 });
    const [c, g] = pair;
    g.fillStyle = bg;
    g.fillRect(0, 0, 768, 192);
    g.strokeStyle = fg;
    g.lineWidth = 10;
    g.beginPath();
    g.roundRect(14, 14, 740, 164, 18);
    g.stroke();
    g.fillStyle = fg;
    let fontSize = 72;
    g.font = `900 ${fontSize}px 'Segoe UI', Arial, sans-serif`;
    while (g.measureText(text).width > 660 && fontSize > 32) {
      fontSize -= 4;
      g.font = `900 ${fontSize}px 'Segoe UI', Arial, sans-serif`;
    }
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 384, 98);
    const tex = toTex(c, [1, 1]);
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    if (glow) {
      return new THREE.MeshStandardMaterial({
        map: tex,
        emissive: "#ffffff",
        emissiveMap: tex,
        emissiveIntensity: 1.45,
        roughness: 0.35,
      });
    }
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.52 });
  });
}

export type WindowStyle =
  | "castle_leaded"
  | "cabin_cozy"
  | "market_open"
  | "cafe_storefront"
  | "cafe_upper"
  | "scifi_hud"
  | "adobe_arch";

/** Detailed mullioned window / HUD display texture with emissiveMap (zero blank glowing squares!). */
export function paintedWindowMat(style: WindowStyle, accentHex = "#38bdf8"): THREE.Material {
  return cachedMat(`win_${style}_${accentHex}`, () => {
    const pair = makeCanvas(256, 256);
    if (!pair) return new THREE.MeshStandardMaterial({ color: "#ffd27a", emissive: "#ffd27a", emissiveIntensity: 1.2 });
    const [c, g] = pair;

    if (style === "castle_leaded") {
      g.fillStyle = "#3a2e38";
      g.fillRect(0, 0, 256, 256);
      const gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, "#ffe49e");
      gr.addColorStop(0.65, "#f59e0b");
      gr.addColorStop(1, "#9a3412");
      g.fillStyle = gr;
      g.fillRect(16, 16, 224, 224);
      // Diamond lead lattice
      g.strokeStyle = "#2b1f24";
      g.lineWidth = 6;
      for (let i = -256; i <= 512; i += 44) {
        g.beginPath();
        g.moveTo(i, 16);
        g.lineTo(i + 224, 240);
        g.stroke();
        g.beginPath();
        g.moveTo(i + 224, 16);
        g.lineTo(i, 240);
        g.stroke();
      }
      g.lineWidth = 14;
      g.beginPath();
      g.moveTo(128, 12);
      g.lineTo(128, 244);
      g.moveTo(12, 128);
      g.lineTo(244, 128);
      g.stroke();
    } else if (style === "cabin_cozy") {
      const gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, "#ffefc2");
      gr.addColorStop(1, "#f59e0b");
      g.fillStyle = gr;
      g.fillRect(0, 0, 256, 256);
      // Red side curtains
      g.fillStyle = "#991b1b";
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(66, 0);
      g.quadraticCurveTo(32, 128, 20, 256);
      g.lineTo(0, 256);
      g.fill();
      g.beginPath();
      g.moveTo(256, 0);
      g.lineTo(190, 0);
      g.quadraticCurveTo(224, 128, 236, 256);
      g.lineTo(256, 256);
      g.fill();
      // Timber cross frame
      g.strokeStyle = "#452312";
      g.lineWidth = 22;
      g.strokeRect(10, 10, 236, 236);
      g.lineWidth = 14;
      g.beginPath();
      g.moveTo(128, 0);
      g.lineTo(128, 256);
      g.moveTo(0, 128);
      g.lineTo(256, 128);
      g.stroke();
    } else if (style === "cafe_storefront") {
      const gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, "#1c2b48");
      gr.addColorStop(0.55, "#42342f");
      gr.addColorStop(1, "#2a1f1c");
      g.fillStyle = gr;
      g.fillRect(0, 0, 256, 256);
      // Warm hanging pendant lights inside cafe
      for (const px of [62, 128, 194]) {
        g.strokeStyle = "#1e1b24";
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(px, 0);
        g.lineTo(px, 72);
        g.stroke();
        const rad = g.createRadialGradient(px, 78, 4, px, 78, 62);
        rad.addColorStop(0, "#fff5cc");
        rad.addColorStop(0.35, "rgba(251,191,36,0.75)");
        rad.addColorStop(1, "rgba(251,191,36,0)");
        g.fillStyle = rad;
        g.fillRect(px - 62, 16, 124, 124);
      }
      // Subtle counter & plant silhouettes
      g.fillStyle = "#1e1616";
      g.fillRect(10, 186, 236, 70);
      // Crisp diagonal glass reflection
      g.fillStyle = "rgba(180,225,255,0.14)";
      g.beginPath();
      g.moveTo(20, 0);
      g.lineTo(80, 0);
      g.lineTo(14, 256);
      g.lineTo(0, 256);
      g.fill();
      g.strokeStyle = "#162033";
      g.lineWidth = 14;
      g.strokeRect(7, 7, 242, 242);
      g.beginPath();
      g.moveTo(128, 0);
      g.lineTo(128, 256);
      g.stroke();
    } else if (style === "cafe_upper") {
      const gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, "#7dd3fc");
      gr.addColorStop(0.6, "#1e3a5f");
      gr.addColorStop(1, "#0f172a");
      g.fillStyle = gr;
      g.fillRect(0, 0, 256, 256);
      // Horizontal blinds
      g.fillStyle = "rgba(220,242,255,0.28)";
      for (let y = 18; y < 120; y += 18) g.fillRect(12, y, 232, 6);
      g.strokeStyle = "#1e293b";
      g.lineWidth = 20;
      g.strokeRect(8, 8, 240, 240);
      g.lineWidth = 10;
      g.beginPath();
      g.moveTo(128, 0);
      g.lineTo(128, 256);
      g.moveTo(0, 128);
      g.lineTo(256, 128);
      g.stroke();
    } else if (style === "scifi_hud") {
      g.fillStyle = "#08142b";
      g.fillRect(0, 0, 256, 256);
      g.strokeStyle = "rgba(56,189,248,0.28)";
      g.lineWidth = 2;
      for (let k = 32; k < 256; k += 32) {
        g.beginPath();
        g.moveTo(k, 0);
        g.lineTo(k, 256);
        g.moveTo(0, k);
        g.lineTo(256, k);
        g.stroke();
      }
      // Orbit radar circle
      g.strokeStyle = accentHex;
      g.lineWidth = 5;
      g.beginPath();
      g.arc(92, 112, 52, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.ellipse(92, 112, 52, 18, 0.35, 0, Math.PI * 2);
      g.stroke();
      // Telemetry bars
      for (let b = 0; b < 5; b++) {
        g.fillStyle = b === 0 ? "#fde047" : accentHex;
        g.fillRect(162, 56 + b * 24, 42 + ((b * 37) % 36), 12);
      }
      // Waveform
      g.strokeStyle = "#22d3ee";
      g.lineWidth = 4;
      g.beginPath();
      for (let x = 20; x <= 236; x += 12) {
        const y = 206 + Math.sin(x * 0.14) * 18;
        if (x === 20) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
      g.strokeStyle = accentHex;
      g.lineWidth = 10;
      g.strokeRect(6, 6, 244, 244);
    } else if (style === "adobe_arch") {
      g.fillStyle = "#5a321a";
      g.fillRect(0, 0, 256, 256);
      const gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, "#ffe099");
      gr.addColorStop(1, "#c2410c");
      g.fillStyle = gr;
      g.fillRect(22, 22, 212, 212);
      // Mashrabiya lattice
      g.strokeStyle = "#451a03";
      g.lineWidth = 8;
      for (let k = 48; k < 220; k += 40) {
        g.beginPath();
        g.moveTo(k, 16);
        g.lineTo(k, 240);
        g.moveTo(16, k);
        g.lineTo(240, k);
        g.stroke();
      }
    } else {
      // market_open: rich wide-aspect wooden shelves, spice jars, rice sacks & ceramic jugs (NO stretched ovals!)
      const cw = 768;
      const ch = 256;
      const wPair = makeCanvas(cw, ch);
      const mc = wPair ? wPair[0] : c;
      const mg = wPair ? wPair[1] : g;
      const gr = mg.createLinearGradient(0, 0, 0, ch);
      gr.addColorStop(0, "#3b2314");
      gr.addColorStop(1, "#5c341a");
      mg.fillStyle = gr;
      mg.fillRect(0, 0, cw, ch);
      const jarCols = ["#ef4444", "#facc15", "#22c55e", "#f97316", "#38bdf8", "#a855f7"];
      for (let row = 0; row < 2; row++) {
        const sy = 96 + row * 94;
        mg.fillStyle = "#8c562c";
        mg.fillRect(16, sy, cw - 32, 14);
        mg.fillStyle = "#3a1f0e";
        mg.fillRect(16, sy + 14, cw - 32, 6);
        for (let i = 0; i < 10; i++) {
          const jx = 46 + i * 70;
          const col = jarCols[(i + row * 3) % jarCols.length];
          mg.fillStyle = col;
          mg.beginPath();
          mg.roundRect(jx, sy - 42, 34, 42, 8);
          mg.fill();
          mg.fillStyle = "#fde68a";
          mg.fillRect(jx + 6, sy - 48, 22, 8);
          mg.fillStyle = "rgba(255,255,255,0.45)";
          mg.fillRect(jx + 4, sy - 30, 26, 12);
        }
      }
      const wTex = toTex(mc, [1, 1]);
      wTex.wrapS = wTex.wrapT = THREE.ClampToEdgeWrapping;
      return new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.65 });
    }

    const tex = toTex(c, [1, 1]);
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color("#ffffff"),
      emissiveMap: tex,
      emissiveIntensity: style === "scifi_hud" ? 1.5 : style === "cafe_storefront" ? 0.95 : 1.15,
      roughness: 0.25,
    });
  });
}

/** Painted heraldic / market cloth banner material. */
export function paintedBannerMat(bgHex: string, emblemHex = "#fde047"): THREE.Material {
  return cachedMat(`banner_${bgHex}_${emblemHex}`, () => {
    const pair = makeCanvas(128, 256);
    if (!pair) return new THREE.MeshStandardMaterial({ color: bgHex, side: THREE.DoubleSide });
    const [c, g] = pair;
    g.fillStyle = bgHex;
    g.fillRect(0, 0, 128, 256);
    g.strokeStyle = emblemHex;
    g.lineWidth = 10;
    g.strokeRect(12, 12, 104, 212);
    g.fillStyle = emblemHex;
    g.beginPath();
    g.moveTo(64, 56);
    g.lineTo(94, 118);
    g.lineTo(64, 178);
    g.lineTo(34, 118);
    g.closePath();
    g.fill();
    const tex = toTex(c, [1, 1]);
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, side: THREE.DoubleSide });
  });
}

/** Painted @RicksClips3000 gradient sky dome with soft billowing cumulus clouds & sun/moon halo. */
export function buildPaintedSkyDome(opts: {
  topColor: string;
  midColor: string;
  horizonColor: string;
  sunDir: [number, number, number];
  cloudTint?: string;
  cloudShadow?: string;
  sunGlow?: number;
  cloudDensity?: number;
}): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(opts.topColor) },
      uMid: { value: new THREE.Color(opts.midColor) },
      uHor: { value: new THREE.Color(opts.horizonColor) },
      uCloud: { value: new THREE.Color(opts.cloudTint ?? "#fff8f0") },
      uCloudSh: { value: new THREE.Color(opts.cloudShadow ?? "#8ca4d4") },
      uSun: { value: new THREE.Vector3(...opts.sunDir).normalize() },
      uGlow: { value: opts.sunGlow ?? 0.65 },
      uCD: { value: opts.cloudDensity ?? 0.54 },
    },
    vertexShader: `
      varying vec3 vD;
      void main() {
        vD = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.z = gl_Position.w;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop, uMid, uHor, uCloud, uCloudSh, uSun;
      uniform float uGlow, uCD;
      varying vec3 vD;
      float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ns(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y);
      }
      float fbm(vec2 p){
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) { v += a * ns(p); p *= 2.04; a *= 0.5; }
        return v;
      }
      void main() {
        vec3 d = normalize(vD);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 sky = h < 0.22 ? mix(uHor, uMid, smoothstep(0.0, 0.22, h)) : mix(uMid, uTop, pow((h - 0.22) / 0.78, 0.7));
        vec2 uv = d.xz / max(d.y + 0.14, 0.06) * 1.15;
        float n = fbm(uv * 0.95 + vec2(2.4, 1.3));
        float m = smoothstep(uCD, uCD + 0.2, n) * smoothstep(0.02, 0.15, d.y);
        float topShade = smoothstep(0.35, 0.85, fbm(uv * 1.6 + 3.2));
        vec3 cl = mix(uCloudSh, uCloud, topShade);
        sky = mix(sky, cl, m * 0.86);
        float s = max(dot(d, normalize(uSun)), 0.0);
        sky += uGlow * (vec3(1.0, 0.84, 0.58) * (0.3 * pow(s, 10.0) + 0.7 * pow(s, 80.0)) + vec3(2.2, 1.9, 1.4) * smoothstep(0.9985, 0.9996, s));
        if (d.y < 0.0) sky = mix(uHor, uTop * 0.45, clamp(-d.y * 2.0, 0.0, 1.0));
        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(280, 32, 16), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -12;
  mesh.userData.noAO = true;
  mesh.userData.noInk = true;
  return mesh;
}
