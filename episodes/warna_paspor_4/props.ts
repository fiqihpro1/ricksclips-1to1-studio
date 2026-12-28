import * as THREE from "three";
import { neonGlow } from "../../kit/assets/materials";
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
 * Generates an upright, high-contrast passport booklet front cover texture.
 */
function makePassportCoverTexture(opts: {
  bg: string;
  foil: string;
  topText: string;
  bottomText: string;
  emblem?: "globe" | "eagle" | "crescent" | "fern" | "question";
  dirty?: boolean;
}): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 720;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = opts.bg;
  ctx.fillRect(0, 0, 512, 720);

  // Subtle leather grain border
  ctx.strokeStyle = opts.foil;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, 464, 672);
  ctx.globalAlpha = 1;

  // Dirt smudges for the "bright yellow passport hides zero dirt" gag
  if (opts.dirty) {
    for (const [dx, dy, r, a] of [
      [110, 180, 62, 0.36],
      [390, 290, 74, 0.32],
      [180, 510, 88, 0.38],
      [360, 590, 58, 0.3],
      [256, 360, 44, 0.24],
    ]) {
      ctx.fillStyle = `rgba(68, 45, 22, ${a})`;
      ctx.beginPath();
      ctx.ellipse(dx, dy, r, r * 0.62, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(40, 25, 10, 0.45)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(60, 420);
    ctx.lineTo(440, 390);
    ctx.moveTo(90, 260);
    ctx.lineTo(310, 300);
    ctx.stroke();
  }

  // Top title
  ctx.fillStyle = opts.foil;
  ctx.font = "900 44px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(opts.topText, 256, 118);

  // Center emblem medallion
  ctx.strokeStyle = opts.foil;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(256, 340, 96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = opts.foil;
  if (opts.emblem === "question") {
    ctx.font = "900 128px sans-serif";
    ctx.fillText("?", 256, 348);
  } else if (opts.emblem === "crescent") {
    ctx.beginPath();
    ctx.arc(248, 340, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = opts.bg;
    ctx.beginPath();
    ctx.arc(270, 326, 46, 0, Math.PI * 2);
    ctx.fill();
  } else if (opts.emblem === "fern") {
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(256, 412);
    ctx.quadraticCurveTo(232, 330, 276, 264);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const y = 390 - i * 26;
      ctx.beginPath();
      ctx.moveTo(252, y);
      ctx.lineTo(208, y - 16);
      ctx.moveTo(256, y - 4);
      ctx.lineTo(304, y - 18);
      ctx.stroke();
    }
  } else {
    // Classic globe meridian emblem
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(256, 340, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(256, 340, 28, 58, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(198, 340);
    ctx.lineTo(314, 340);
    ctx.moveTo(208, 308);
    ctx.lineTo(304, 308);
    ctx.moveTo(208, 372);
    ctx.lineTo(304, 372);
    ctx.stroke();
  }

  // Bottom region label
  ctx.fillStyle = opts.foil;
  ctx.font = "800 36px sans-serif";
  ctx.fillText(opts.bottomText, 256, 515);

  // ICAO Biometric e-passport symbol at bottom center
  ctx.strokeStyle = opts.foil;
  ctx.lineWidth = 7;
  ctx.strokeRect(204, 578, 104, 58);
  ctx.beginPath();
  ctx.arc(256, 607, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(204, 607);
  ctx.lineTo(241, 607);
  ctx.moveTo(271, 607);
  ctx.lineTo(308, 607);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a crisp upright 3D passport booklet with gold page edge block & front cover graphic.
 */
export function buildPassportBook3D(opts: {
  bg: string;
  foil?: string;
  topText?: string;
  bottomText: string;
  emblem?: "globe" | "eagle" | "crescent" | "fern" | "question";
  dirty?: boolean;
  scale?: number;
}): THREE.Group {
  const s = opts.scale ?? 1.0;
  const g = new THREE.Group();
  const w = 1.05 * s;
  const h = 1.48 * s;
  const t = 0.14 * s;

  // Back & spine cover shell
  const coverMat = stdMat({ color: opts.bg, roughness: opts.dirty ? 0.88 : 0.42, metalness: 0.08 });
  const body = new THREE.Mesh(bevelBox(w, h, t, 0.02 * s), coverMat);
  g.add(body);

  // Cream paper block visible slightly on right edge
  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.96, h * 0.95, t * 0.72),
    stdMat({ color: "#FEFCE8", roughness: 0.92 })
  );
  pages.position.set(0.03 * s, 0, -0.002 * s);
  g.add(pages);

  // Upright PlaneGeometry front cover graphic
  const tex = makePassportCoverTexture({
    bg: opts.bg,
    foil: opts.foil ?? "#FDE68A",
    topText: opts.topText ?? "PASPOR",
    bottomText: opts.bottomText,
    emblem: opts.emblem ?? "globe",
    dirty: opts.dirty,
  });
  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.96, h * 0.96),
    stdMat({
      map: tex,
      roughness: opts.dirty ? 0.88 : 0.36,
      metalness: 0.14,
      emissive: new THREE.Color("#FFFFFF"),
      emissiveMap: tex,
      emissiveIntensity: 0.16,
    })
  );
  front.position.set(0, 0, t * 0.5 + 0.004 * s);
  g.add(front);

  return g;
}

/**
 * 1. Bright International Airport Immigration Hall with counter, glass partition,
 * passport scanner bed, header signage, and the 4 classic passports displayed cleanly.
 */
export function buildImmigrationCounterStage3D(opts: {
  showNeonJoke?: boolean;
  showIndoTosca?: boolean;
  timeF?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "airport_immigration_hall";

  const floorMat = stdMat({ color: "#CBD5E1", roughness: 0.72, metalness: 0.06, envMapIntensity: 0.16 });
  const tileLine = stdMat({ color: "#94A3B8", roughness: 0.9 });
  const wallMat = stdMat({ color: "#E2E8F0", roughness: 0.82 });
  const navyAccent = stdMat({ color: "#1E3A8A", roughness: 0.55, metalness: 0.12 });
  const deskWood = stdMat({ color: "#475569", roughness: 0.45, metalness: 0.25 });
  const deskTop = stdMat({ color: "#0F172A", roughness: 0.38, metalness: 0.35 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#BAE6FD",
    transparent: true,
    opacity: 0.2,
    roughness: 0.1,
    metalness: 0.1,
    depthWrite: false,
  });

  // Floor & subtle airport hall tile grid
  const floor = new THREE.Mesh(new THREE.BoxGeometry(30, 0.24, 24), floorMat);
  floor.position.set(0, -0.12, 0);
  floor.receiveShadow = true;
  g.add(floor);
  for (let x = -10; x <= 10; x += 2.2) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 18), tileLine);
    l.position.set(x, 0.004, 1);
    g.add(l);
  }
  for (let z = -6; z <= 8; z += 2.2) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(22, 0.01, 0.03), tileLine);
    l.position.set(0, 0.004, z);
    g.add(l);
  }

  // Terminal back wall + navy architectural header fascia + side walls
  const backW = new THREE.Mesh(bevelBox(22, 6.8, 0.5, 0.04), wallMat);
  backW.position.set(0, 3.4, -3.6);
  const navyBand = new THREE.Mesh(new THREE.BoxGeometry(22, 1.3, 0.56), navyAccent);
  navyBand.position.set(0, 4.95, -3.56);
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(24, 0.35, 18), stdMat({ color: "#F8FAFC", roughness: 0.9 }));
  ceiling.position.set(0, 6.6, 2.0);
  g.add(backW, navyBand, ceiling);

  for (const sx of [-9.5, 9.5]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.45, 6.8, 18), wallMat);
    sw.position.set(sx, 3.4, 2.5);
    g.add(sw);
  }

  // Ceiling recessed cool LED strips
  for (const lz of [-1.2, 2.4, 5.8]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.06, 0.3), neonGlow("#E0F2FE", 1.15));
    strip.position.set(0, 6.38, lz);
    g.add(strip);
  }

  // Big readable airport header sign
  const sign = buildSign3D({
    width: 4.9,
    height: 0.9,
    lines: ["IMIGRASI BANDARA", "CEK PASPOR"],
    bg: "#0F172A",
    fg: "#FACC15",
    border: "#38BDF8",
  });
  sign.position.set(0, 4.95, -3.15);
  g.add(sign);

  // World-map blue accent pillars flanking booth
  for (const px of [-3.6, 3.6]) {
    const pillar = new THREE.Mesh(bevelBox(0.65, 6.6, 0.65, 0.04), navyAccent);
    pillar.position.set(px, 3.3, -2.5);
    g.add(pillar);
  }

  // Immigration booth counter centered behind/beside characters
  const counter = new THREE.Mesh(bevelBox(4.8, 1.02, 1.15, 0.05), deskWood);
  counter.position.set(0, 0.51, -1.25);
  const topSlab = new THREE.Mesh(bevelBox(5.0, 0.1, 1.32, 0.03), deskTop);
  topSlab.position.set(0, 1.05, -1.25);
  const shield = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.88, 0.06), glassMat);
  shield.position.set(0, 1.54, -0.78);
  g.add(counter, topSlab, shield);

  // Cyan passport MRZ scanner pad sitting flat on counter
  const scanner = new THREE.Mesh(bevelBox(0.75, 0.08, 0.58, 0.02), neonGlow("#0EA5E9", 0.55));
  scanner.position.set(0, 1.13, -1.05);
  g.add(scanner);

  // 4 Iconic dark passports displayed upright across top of immigration counter!
  const specs: Array<{ x: number; bg: string; foil: string; lbl: string; em: "globe" | "crescent" | "fern" }> = [
    { x: -1.65, bg: "#7F1D1D", foil: "#FDE68A", lbl: "UNI EROPA", em: "globe" },
    { x: -0.58, bg: "#1E3A8A", foil: "#FDE68A", lbl: "AMERIKA", em: "globe" },
    { x: 0.58, bg: "#14532D", foil: "#FDE68A", lbl: "MUSLIM", em: "crescent" },
    { x: 1.65, bg: "#111827", foil: "#E2E8F0", lbl: "LANGKA", em: "fern" },
  ];
  const bob = Math.sin((opts.timeF ?? 0) * 0.08) * 0.04;
  for (const s of specs) {
    const book = buildPassportBook3D({
      bg: s.bg,
      foil: s.foil,
      bottomText: s.lbl,
      emblem: s.em,
      scale: 0.82,
    });
    book.position.set(s.x, 1.85 + bob, -1.32);
    book.rotation.y = -s.x * 0.14;
    g.add(book);
  }

  // Optional comical Neon Pink/Yellow passport joke
  if (opts.showNeonJoke) {
    const neonBook = buildPassportBook3D({
      bg: "#EC4899",
      foil: "#FEF08A",
      topText: "NEON?",
      bottomText: "BIAR KETEMU",
      emblem: "question",
      scale: 0.92,
    });
    neonBook.position.set(-1.1, 2.25 + bob * 1.4, 0.25);
    neonBook.rotation.y = 0.22;
    neonBook.rotation.z = -0.1;
    g.add(neonBook);
  }

  // Optional Indonesia Hijau Tosca vs "Merah Putih Ditunda" joke prop
  if (opts.showIndoTosca) {
    const tosca = buildPassportBook3D({
      bg: "#0F766E",
      foil: "#FDE68A",
      topText: "INDONESIA",
      bottomText: "HIJAU TOSCA",
      emblem: "globe",
      scale: 1.0,
    });
    tosca.position.set(-1.25, 2.18, 0.15);
    tosca.rotation.y = 0.18;
    const mpSign = buildSign3D({
      width: 2.5,
      height: 0.92,
      lines: ["MERAH PUTIH", "DITUNDA!"],
      bg: "#991B1B",
      fg: "#FFFFFF",
      border: "#FCA5A5",
    });
    mpSign.position.set(1.25, 2.25, 0.15);
    g.add(tosca, mpSign);
  }

  return g;
}

/**
 * 2. Studio Cutaway: 4 Classic Colors vs Neon/Rainbow Allowed + ICAO Doc 9303 Blueprint.
 */
export function buildPassportQuadShowcase3D(opts: {
  mode: "rainbow_vs_4" | "icao_doc9303" | "red_blue" | "green_black";
  timeF?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = "passport_showcase";
  const baseMat = stdMat({ color: "#0F172A", roughness: 0.65, metalness: 0.3 });
  const base = new THREE.Mesh(bevelBox(11.4, 0.32, 4.6, 0.06), baseMat);
  base.position.set(0, -0.16, 0);
  g.add(base);

  const bob = Math.sin((opts.timeF ?? 0) * 0.1) * 0.06;

  if (opts.mode === "rainbow_vs_4") {
    const top = buildSign3D({
      width: 6.2,
      height: 0.9,
      lines: ["TIDAK ADA LARANGAN", "WARNA BEBAS!"],
      bg: "#064E3B",
      fg: "#A7F3D0",
      border: "#34D399",
    });
    top.position.set(0, 5.15, 0.1);
    g.add(top);

    const b1 = buildPassportBook3D({ bg: "#FACC15", foil: "#1E293B", topText: "KUNING", bottomText: "BOLEH!", emblem: "globe", scale: 1.48 });
    b1.position.set(-2.55, 2.35 + bob, 0.05);
    b1.rotation.y = 0.2;
    const b2 = buildPassportBook3D({ bg: "#EC4899", foil: "#FFFFFF", topText: "PINK", bottomText: "BOLEH!", emblem: "globe", scale: 1.48 });
    b2.position.set(0, 2.35 - bob, 0.2);
    const b3 = buildPassportBook3D({ bg: "#F8FAFC", foil: "#0F172A", topText: "PUTIH", bottomText: "BOLEH!", emblem: "globe", scale: 1.48 });
    b3.position.set(2.55, 2.35 + bob, 0.05);
    b3.rotation.y = -0.2;
    g.add(b1, b2, b3);
  } else if (opts.mode === "icao_doc9303") {
    const card = buildSign3D({
      width: 6.8,
      height: 4.1,
      lines: [
        "ATURAN ICAO DOC 9303",
        "✓ UKURAN & LENTUR",
        "✓ CHIP BIOMETRIK",
        "✓ BARIS PEMINDAI MRZ",
        "WARNA: BEBAS!",
      ],
      bg: "#0C4A6E",
      fg: "#E0F2FE",
      border: "#38BDF8",
    });
    card.position.set(0, 2.9, 0.15);
    g.add(card);
  } else if (opts.mode === "red_blue") {
    const red = buildPassportBook3D({ bg: "#7F1D1D", foil: "#FDE68A", topText: "MERAH MARUN", bottomText: "UNI EROPA", emblem: "globe", scale: 1.72 });
    red.position.set(-2.15, 2.5 + bob, 0.1);
    red.rotation.y = 0.16;
    const rTag = buildSign3D({ width: 3.1, height: 0.72, lines: ["EROPA & SOSIALIS"], bg: "#450A0A", fg: "#FEE2E2", border: "#EF4444" });
    rTag.position.set(-2.15, 4.45, 0.12);

    const blue = buildPassportBook3D({ bg: "#1E3A8A", foil: "#FDE68A", topText: "BIRU DONGKER", bottomText: "PALING POPULER", emblem: "globe", scale: 1.72 });
    blue.position.set(2.15, 2.5 - bob, 0.1);
    blue.rotation.y = -0.16;
    const bTag = buildSign3D({ width: 3.2, height: 0.72, lines: ["SIMBOL DUNIA BARU"], bg: "#172554", fg: "#DBEAFE", border: "#60A5FA" });
    bTag.position.set(2.15, 4.45, 0.12);
    g.add(red, rTag, blue, bTag);
  } else {
    const green = buildPassportBook3D({ bg: "#14532D", foil: "#FDE68A", topText: "HIJAU", bottomText: "MUSLIM & ECOWAS", emblem: "crescent", scale: 1.72 });
    green.position.set(-2.15, 2.5 + bob, 0.1);
    green.rotation.y = 0.16;
    const gTag = buildSign3D({ width: 3.1, height: 0.72, lines: ["ISLAM & AFRIKA BRT"], bg: "#064E3B", fg: "#A7F3D0", border: "#34D399" });
    gTag.position.set(-2.15, 4.45, 0.12);

    const black = buildPassportBook3D({ bg: "#111827", foil: "#E2E8F0", topText: "HITAM", bottomText: "SELANDIA BARU", emblem: "fern", scale: 1.72 });
    black.position.set(2.15, 2.5 - bob, 0.1);
    black.rotation.y = -0.16;
    const kTag = buildSign3D({ width: 3.0, height: 0.72, lines: ["PALING LANGKA"], bg: "#1E293B", fg: "#F8FAFC", border: "#94A3B8" });
    kTag.position.set(2.15, 4.45, 0.12);
    g.add(green, gTag, black, kTag);
  }

  return g;
}

/**
 * 3. Durability Cutaway: Dirty Bright Yellow Passport vs Clean Dark Navy Passport under glowing cyan MRZ scanner.
 */
export function buildDurabilityScanner3D(opts: { scanU: number }): THREE.Group {
  const g = new THREE.Group();
  g.name = "durability_scanner_cutaway";

  const base = new THREE.Mesh(bevelBox(10.8, 0.32, 4.8, 0.06), stdMat({ color: "#0F172A", roughness: 0.6 }));
  base.position.set(0, -0.16, 0);
  g.add(base);

  const dirtyBook = buildPassportBook3D({
    bg: "#FACC15",
    foil: "#422006",
    topText: "TERANG",
    bottomText: "CEPAT KOTOR",
    emblem: "globe",
    dirty: true,
    scale: 1.72,
  });
  dirtyBook.position.set(-2.15, 2.45, 0.0);
  dirtyBook.rotation.y = 0.14;
  const badSign = buildSign3D({ width: 3.1, height: 0.72, lines: ["TERANG: KUSAM"], bg: "#7F1D1D", fg: "#FEF08A", border: "#EF4444" });
  badSign.position.set(-2.15, 4.4, 0.15);

  const cleanBook = buildPassportBook3D({
    bg: "#1E3A8A",
    foil: "#FDE68A",
    topText: "GELAP",
    bottomText: "TAHAN NODA",
    emblem: "globe",
    dirty: false,
    scale: 1.72,
  });
  cleanBook.position.set(2.15, 2.45, 0.0);
  cleanBook.rotation.y = -0.14;
  const goodSign = buildSign3D({ width: 3.1, height: 0.72, lines: ["GELAP: AWET"], bg: "#064E3B", fg: "#A7F3D0", border: "#34D399" });
  goodSign.position.set(2.15, 4.4, 0.15);

  // Sweeping glowing cyan airport scanner laser bar across both passports
  const sweepY = 1.3 + Math.sin(opts.scanU * Math.PI * 2) * 1.0 + 1.0;
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 0.08, 0.16),
    neonGlow("#38BDF8", 2.1)
  );
  bar.position.set(0, sweepY, 0.36);

  g.add(dirtyBook, badSign, cleanBook, goodSign, bar);
  return g;
}
