// Studio v8.4 Signature Visual Storytelling Engine — Merging @SegmentZero (6.4M Shorts / 425K Long) + @RicksClips3000 (37M Shorts)!
// 1. `buildXRayCutawayShell`: SegmentZero glowing translucent cyan holographic shell revealing an amber-orange glowing internal mechanism (NO slow transmission passes!).
// 2. `createThermalStressMaterial`: @RicksClips3000 iridescent rainbow heat/stress material shifting steel -> gold -> crimson -> violet under physical load!
// 3. `buildDiegeticGroundDecal`: @RicksClips3000 chalk-white / stencil in-world labels painted flush on rails, roads, crates or lab jars ("39 FT", "AQUA REGIA 3:1", "600 KM").
// 4. `buildAnthropomorphicParticle`: SegmentZero glossy 3D science metaphor sphere (gold atom, acid molecule, neuron, AI node) with sleepy/shocked/smug eyes!
// 5. `<AnimeSpeedLines />`: @RicksClips3000 razor-sharp radial anime edge speed-lines on shock/impact/whip-zoom frames (ZERO center haze!).
// 6. `<DocumentaryProgressHUD />`: SegmentZero sleek top-center dark translucent telemetry pill (3-hill race elevation graph, Day 1..30 survival bar, or live speed/temp readout).
// 7. `<WhipBlurTransition />`: 3-frame kinetic motion-blur zoom/pan snap across high-energy cuts!
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { bevelBox } from "../../../kit/world/clutter";

const _fxTexCache = new Map<string, THREE.MeshBasicMaterial>();

function makeDecalMat(
  key: string,
  text: string,
  fg = "#f8fafc",
  bg = "transparent",
  border = "none"
): THREE.MeshBasicMaterial {
  const hit = _fxTexCache.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") {
    const fb = new THREE.MeshBasicMaterial({ color: fg, transparent: bg === "transparent", opacity: 0.92 });
    fb.userData.sharedAsset = true;
    _fxTexCache.set(key, fb);
    return fb;
  }
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 160;
  const g = c.getContext("2d")!;
  if (bg !== "transparent") {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 160);
  }
  if (border !== "none") {
    g.strokeStyle = border;
    g.lineWidth = 10;
    g.strokeRect(8, 8, 496, 144);
  }
  g.fillStyle = fg;
  let fontSz = 72;
  g.font = `900 ${fontSz}px 'Arial Black', Arial, sans-serif`;
  const measured = g.measureText(text).width;
  if (measured > 456) {
    fontSz = Math.max(24, Math.floor((fontSz * 456) / measured));
    g.font = `900 ${fontSz}px 'Arial Black', Arial, sans-serif`;
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 256, 84);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.userData.sharedAsset = true;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: bg === "transparent",
    depthWrite: bg !== "transparent",
    toneMapped: false,
  });
  mat.userData.sharedAsset = true;
  _fxTexCache.set(key, mat);
  return mat;
}

export type XRayShellKind =
  | "locomotive_sand"
  | "tank_trap"
  | "chemistry_flask"
  | "ai_core"
  | "coaster_loop"
  | "plane_window"
  | "ancient_jar"
  | "generic_box";

/**
 * Studio v8.6 True GLSL Fresnel Hologram Shader (@SegmentZero 5.1M X-Ray 1:1 — ZERO triangulated wireframe!):
 * Transparent center with luminous cyan-blue grazing rim-glow + subtle horizontal blueprint scanlines!
 */
export function createFresnelXRayMaterial(colorHex = "#38bdf8", opacity = 0.82): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uRimColor: { value: new THREE.Color("#bae6fd") },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec3 vN;
      varying vec3 vV;
      varying vec3 vW;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        vN = normalize(mat3(modelMatrix) * normal + vec3(1e-6));
        vV = normalize(cameraPosition - wp.xyz + vec3(1e-6));
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uRimColor;
      uniform float uOpacity;
      varying vec3 vN;
      varying vec3 vV;
      varying vec3 vW;
      void main() {
        float ndv = clamp(abs(dot(normalize(vN + vec3(1e-6)), normalize(vV + vec3(1e-6)))), 0.0, 1.0);
        float fresnel = pow(max(1e-5, 1.0 - ndv), 2.15);
        float scan = 0.92 + 0.08 * sin(vW.y * 42.0);
        vec3 col = mix(uColor, uRimColor, fresnel) * scan;
        float alpha = clamp((0.12 + fresnel * 0.78) * uOpacity, 0.08, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Helper adding a clean Fresnel translucent shell + architectural `THREE.EdgesGeometry` contour seams ONLY
 * (permanently eliminates ugly diagonal triangle wireframes!).
 */
export function addCleanXRayMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  pos: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
  fresnelMat?: THREE.Material,
  edgeMat?: THREE.LineBasicMaterial,
  edgeThresholdDeg = 22
): THREE.Mesh {
  const fMat = fresnelMat ?? createFresnelXRayMaterial("#38bdf8", 0.82);
  const eMat = edgeMat ?? new THREE.LineBasicMaterial({ color: "#bae6fd", transparent: true, opacity: 0.72 });
  const mesh = new THREE.Mesh(geo, fMat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, edgeThresholdDeg), eMat);
  mesh.add(edges);
  parent.add(mesh);
  return mesh;
}

/**
 * SegmentZero Signature Clean Fresnel Cyan/Orange X-Ray Cutaway Shell (Studio v8.6 — ZERO wireframe triangles!):
 * Supports ALL 8 @RicksClips3000 × @SegmentZero viral niches with smooth Fresnel rim-glow + EdgesGeometry contours!
 */
export function buildXRayCutawayShell(opts: {
  kind?: XRayShellKind;
  frame?: number;
  scale?: number;
  pos?: [number, number, number];
  rotY?: number;
}): THREE.Group {
  const g = new THREE.Group();
  g.name = `xray_cutaway_${opts.kind ?? "generic_box"}`;
  const [px, py, pz] = opts.pos ?? [0, 0, 0];
  g.position.set(px, py, pz);
  g.rotation.y = opts.rotY ?? 0;
  g.scale.setScalar(opts.scale ?? 1.0);
  const frame = opts.frame ?? 0;
  const pulse = 0.88 + Math.sin(frame * 0.25) * 0.12;

  const fresnelShell = createFresnelXRayMaterial("#38bdf8", 0.82);
  const edgeLine = new THREE.LineBasicMaterial({ color: "#bae6fd", transparent: true, opacity: 0.74 });
  const amberCore = new THREE.MeshBasicMaterial({
    color: "#fb923c",
    transparent: true,
    opacity: 0.94 * pulse,
    toneMapped: false,
  });
  const hotSpark = new THREE.MeshBasicMaterial({ color: "#fde047", toneMapped: false });

  const kind = opts.kind ?? "locomotive_sand";
  if (kind === "locomotive_sand") {
    addCleanXRayMesh(g, new THREE.CylinderGeometry(0.85, 0.85, 4.4, 24).rotateZ(Math.PI / 2), [0, 1.45, 0], [0, 0, 0], fresnelShell, edgeLine);
    const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.32, 0.95, 18), amberCore);
    hopper.position.set(0.35, 2.05, 0);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.85, 10), hotSpark);
    pipe.position.set(0.65, 1.05, 0.58);
    pipe.rotation.z = -0.25;
    const pipeR = pipe.clone();
    pipeR.position.z = -0.58;
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), hotSpark);
      const u = (frame * 0.14 + i * 0.17) % 1;
      sp.position.set(0.85 - u * 1.1, 0.12 + u * 0.35, i % 2 === 0 ? 0.62 : -0.62);
      g.add(sp);
    }
    g.add(hopper, pipe, pipeR);
  } else if (kind === "tank_trap") {
    // WWII Tank Fresnel X-Ray showing vulnerable thin lower belly armor being wedged up by Czech Hedgehog!
    addCleanXRayMesh(g, bevelBox(3.4, 1.15, 2.1, 0.08), [0, 1.2, 0], [0, 0, 0.14], fresnelShell, edgeLine);
    addCleanXRayMesh(g, new THREE.CylinderGeometry(0.75, 0.85, 0.65, 18), [-0.15, 2.05, 0], [0, 0, 0.14], fresnelShell, edgeLine);
    const bellyGlow = new THREE.Mesh(bevelBox(2.4, 0.16, 1.6, 0.03), amberCore);
    bellyGlow.position.set(0, 0.68, 0);
    bellyGlow.rotation.z = 0.14;
    for (const [rx, rz] of [[0.7, 0.5], [-0.7, 0.5], [0, -0.8]]) {
      const beam = new THREE.Mesh(bevelBox(0.14, 1.45, 0.14, 0.02), hotSpark);
      beam.position.set(0.1, 0.55, 0);
      beam.rotation.set(rx, 0, rz);
      g.add(beam);
    }
    g.add(bellyGlow);
  } else if (kind === "chemistry_flask") {
    addCleanXRayMesh(g, new THREE.CylinderGeometry(0.22, 0.62, 1.35, 24), [0, 0.72, 0], [0, 0, 0], fresnelShell, edgeLine);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.54, 0.74, 20), amberCore);
    core.position.y = 0.44;
    for (let i = 0; i < 6; i++) {
      const u = (frame * 0.08 + i * 0.17) % 1;
      const bub = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), hotSpark);
      bub.position.set(Math.sin(i * 2.1) * 0.24, 0.2 + u * 0.65, Math.cos(i * 1.7) * 0.24);
      g.add(bub);
    }
    g.add(core);
  } else if (kind === "ai_core") {
    addCleanXRayMesh(g, new THREE.IcosahedronGeometry(1.15, 1), [0, 1.45, 0], [0, frame * 0.03, 0], fresnelShell, edgeLine, 12);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), amberCore);
    core.position.y = 1.45;
    core.rotation.set(frame * 0.05, -frame * 0.04, 0);
    g.add(core);
  } else if (kind === "plane_window") {
    // 3-pane pressurized airplane window revealing outer/middle acrylic + tiny glowing bleed hole airflow!
    addCleanXRayMesh(g, bevelBox(1.25, 1.65, 0.08, 0.02), [0, 1.15, -0.22], [0, 0, 0], fresnelShell, edgeLine);
    addCleanXRayMesh(g, bevelBox(1.25, 1.65, 0.08, 0.02), [0, 1.15, 0.22], [0, 0, 0], fresnelShell, edgeLine);
    const bleedRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 18), amberCore);
    bleedRing.position.set(0, 0.56, 0.26);
    for (let i = 0; i < 5; i++) {
      const u = (frame * 0.12 + i * 0.2) % 1;
      const air = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), hotSpark);
      air.position.set(0, 0.56 + u * 0.45, 0.22 - u * 0.38);
      g.add(air);
    }
    g.add(bleedRing);
  } else if (kind === "ancient_jar") {
    // Zhang Heng bronze earthquake seismoscope Fresnel X-Ray showing inverted central brass pendulum & bronze ball!
    addCleanXRayMesh(g, new THREE.SphereGeometry(0.95, 24, 18), [0, 1.15, 0], [0, 0, 0], fresnelShell, edgeLine, 26);
    const pend = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.05, 1.35, 14), amberCore);
    pend.position.set(Math.sin(frame * 0.14) * 0.22, 1.15, 0);
    pend.rotation.z = Math.sin(frame * 0.14) * 0.26;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), hotSpark);
    ball.position.set(1.05, 1.05 - ((frame * 0.06) % 1) * 0.7, 0);
    g.add(pend, ball);
  } else {
    addCleanXRayMesh(g, bevelBox(2.4, 1.5, 1.6, 0.08), [0, 0.9, 0], [0, 0, 0], fresnelShell, edgeLine);
    const core = new THREE.Mesh(bevelBox(1.15, 0.78, 0.82, 0.06), amberCore);
    core.position.y = 0.9;
    g.add(core);
  }
  return g;
}

/**
 * @RicksClips3000 Film-Calibrated Molten Thermal / Mechanical Stress Material (36M "Perfect Railroads" 0:45!):
 * Smoothly shifts steel/iron from brushed iron (0.0) -> heated bronze (0.35) -> glowing cherry red (0.7) ->
 * incandescent molten orange-gold (1.0) while staying film-calibrated (C90 <= 56, ZERO neon magenta blowouts!).
 */
export function createThermalStressMaterial(stress01: number): THREE.MeshStandardMaterial {
  const s = Math.max(0, Math.min(1, stress01));
  const c = new THREE.Color();
  if (s < 0.35) {
    c.lerpColors(new THREE.Color("#5b6576"), new THREE.Color("#b87c35"), s / 0.35);
  } else if (s < 0.72) {
    c.lerpColors(new THREE.Color("#b87c35"), new THREE.Color("#c44a2d"), (s - 0.35) / 0.37);
  } else {
    c.lerpColors(new THREE.Color("#c44a2d"), new THREE.Color("#e8842e"), (s - 0.72) / 0.28);
  }
  return new THREE.MeshStandardMaterial({
    color: c,
    emissive: c,
    emissiveIntensity: s * 0.58,
    roughness: 0.38 - s * 0.12,
    metalness: 0.64,
  });
}

/**
 * @RicksClips3000 Diegetic In-World Chalk / Stencil Measurement Decal (36M "39 FT" on wooden rail tie / SegmentZero "AQUA REGIA 3:1"):
 * Paints crisp physical typography flush onto surfaces — ZERO floating popup UI boxes!
 */
export function buildDiegeticGroundDecal(
  text: string,
  opts: {
    width?: number;
    height?: number;
    pos?: [number, number, number];
    rotX?: number;
    rotY?: number;
    fg?: string;
    bg?: string;
    border?: string;
  } = {}
): THREE.Mesh {
  const w = opts.width ?? 1.45;
  const h = opts.height ?? 0.45;
  const mat = makeDecalMat(`decal_${text}_${opts.fg ?? "w"}_${opts.bg ?? "t"}`, text, opts.fg ?? "#f8fafc", opts.bg ?? "transparent", opts.border ?? "none");
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  const [px, py, pz] = opts.pos ?? [0, 0.02, 0];
  mesh.position.set(px, py, pz);
  mesh.rotation.set(opts.rotX ?? -Math.PI / 2, opts.rotY ?? 0, 0);
  mesh.name = `diegetic_decal_${text}`;
  return mesh;
}

/**
 * SegmentZero Anthropomorphized 3D Science Metaphor Sphere (6.4M "The Jar That Hid Two Nobel Prizes" 0:45!):
 * Glossy 3D atom/molecule/neuron/AI sphere with expressive cartoon eyes (sleepy, shocked, smug) & gentle float animation.
 */
export function buildAnthropomorphicParticle(opts: {
  color?: string;
  radius?: number;
  mood?: "sleepy" | "shock" | "smug";
  frame?: number;
  pos?: [number, number, number];
}): THREE.Group {
  const g = new THREE.Group();
  const r = opts.radius ?? 0.24;
  const frame = opts.frame ?? 0;
  const [px, py, pz] = opts.pos ?? [0, 0.5, 0];
  g.position.set(px, py + Math.sin(frame * 0.14 + px * 2) * 0.05, pz);

  const body = new THREE.Mesh(
    new THREE.SphereGeometry(r, 20, 16),
    new THREE.MeshPhysicalMaterial({ color: opts.color ?? "#f5b82e", roughness: 0.18, metalness: 0.45, clearcoat: 0.9 })
  );
  body.castShadow = true;
  g.add(body);

  const inkM = new THREE.MeshBasicMaterial({ color: "#0f172a", toneMapped: false });
  const whtM = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
  const mood = opts.mood ?? "smug";
  for (const sx of [-1, 1]) {
    if (mood === "sleepy") {
      const lid = new THREE.Mesh(new THREE.BoxGeometry(r * 0.36, r * 0.07, 0.02), inkM);
      lid.position.set(sx * r * 0.34, r * 0.12, r * 0.96);
      g.add(lid);
    } else {
      const eyeW = new THREE.Mesh(new THREE.CircleGeometry(r * (mood === "shock" ? 0.22 : 0.16), 14), whtM);
      eyeW.position.set(sx * r * 0.34, r * 0.14, r * 0.97);
      const pupil = new THREE.Mesh(new THREE.CircleGeometry(r * 0.085, 10), inkM);
      pupil.position.set(sx * r * 0.34, r * 0.14, r * 0.99);
      g.add(eyeW, pupil);
    }
  }
  const mouth = new THREE.Mesh(
    mood === "shock" ? new THREE.CircleGeometry(r * 0.16, 12) : new THREE.BoxGeometry(r * 0.4, r * 0.07, 0.02),
    inkM
  );
  mouth.position.set(0, -r * 0.24, r * 0.97);
  g.add(mouth);
  return g;
}

/**
 * @RicksClips3000 Razor-Sharp Radial Anime Speed-Line Overlay (37M "The Ancient Jar" 0:05!):
 * Fires ONLY on specified shock/impact/whip-zoom frame ranges, framing the outer border with zero fog over the subject!
 */
export const AnimeSpeedLines: React.FC<{
  activeRanges: Array<[number, number]>;
  color?: string;
  opacity?: number;
}> = ({ activeRanges, color = "#ffffff", opacity = 0.62 }) => {
  const frame = useCurrentFrame();
  const isActive = activeRanges.some(([a, b]) => frame >= a && frame < b);
  if (!isActive) return null;

  const rot = (frame % 4) * 3.5;
  const rays = Array.from({ length: 28 }, (_, i) => i * (360 / 28) + rot);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 65, overflow: "hidden" }}>
      <svg width="100%" height="100%" viewBox="0 0 1000 1000" preserveAspectRatio="none">
        {rays.map((deg, idx) => {
          const rad = (deg * Math.PI) / 180;
          const rIn = idx % 2 === 0 ? 345 : 385;
          const rOut = 760;
          const w = idx % 3 === 0 ? 0.018 : 0.01;
          const x1 = 500 + Math.cos(rad) * rIn;
          const y1 = 500 + Math.sin(rad) * rIn;
          const x2 = 500 + Math.cos(rad - w) * rOut;
          const y2 = 500 + Math.sin(rad - w) * rOut;
          const x3 = 500 + Math.cos(rad + w) * rOut;
          const y3 = 500 + Math.sin(rad + w) * rOut;
          return <polygon key={idx} points={`${x1},${y1} ${x2},${y2} ${x3},${y3}`} fill={color} fillOpacity={opacity} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

export interface DocumentaryHudProps {
  mode: "elevation_race" | "day_counter" | "telemetry";
  label: string;
  sublabel?: string;
  /** Progress 0..1 for primary bar/dot (blue/cyan). */
  progressA: number;
  /** Optional rival progress 0..1 (red/amber) for `elevation_race` mode! */
  progressB?: number;
  f0?: number;
  f1?: number;
}

/**
 * SegmentZero Clean Top-Center Documentary Telemetry & Progress HUD Pill (5.1M "Train Sand" 0:30 & 425K "AI Takeover"!):
 * Sleek dark rounded pill with crisp vector graph or progress bar — keeps complex physics/timeline crystal clear!
 */
export const DocumentaryProgressHUD: React.FC<DocumentaryHudProps> = ({
  mode,
  label,
  sublabel,
  progressA,
  progressB,
  f0 = 0,
  f1 = 999999,
}) => {
  const frame = useCurrentFrame();
  if (frame < f0 || frame >= f1) return null;
  const pA = Math.max(0, Math.min(1, progressA));
  const pB = progressB !== undefined ? Math.max(0, Math.min(1, progressB)) : undefined;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 80 }}>
      <div
        style={{
          position: "absolute",
          top: "4.6%",
          left: "50%",
          transform: "translateX(-50%)",
          minWidth: 320,
          maxWidth: "82%",
          background: "rgba(15, 23, 42, 0.84)",
          border: "2px solid rgba(148, 163, 184, 0.45)",
          borderRadius: 18,
          padding: "12px 20px",
          boxShadow: "0 10px 28px rgba(0, 0, 0, 0.42)",
          color: "#f8fafc",
          fontFamily: "'Montserrat', 'Arial Black', sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 18, marginBottom: 6, whiteSpace: "nowrap" }}>
          <span style={{ fontSize: 17, fontWeight: 900, letterSpacing: "0.04em", color: "#38bdf8" }}>{label}</span>
          {sublabel && <span style={{ fontSize: 15, fontWeight: 800, color: "#fde047" }}>{sublabel}</span>}
        </div>
        {mode === "elevation_race" ? (
          <svg width="100%" height="62" viewBox="0 0 320 62">
            {/* SegmentZero 1 | 2 | 3 Hill Zone Dividers & Yellow Active-Zone Highlight! */}
            <rect
              x={pA < 0.34 ? 6 : pA < 0.67 ? 108 : 212}
              y={4}
              width={100}
              height={46}
              rx={8}
              fill="rgba(250, 204, 21, 0.16)"
              stroke="rgba(250, 204, 21, 0.35)"
              strokeWidth="1.5"
            />
            <line x1="108" y1="6" x2="108" y2="50" stroke="rgba(148,163,184,0.35)" strokeDasharray="3,3" strokeWidth="1.5" />
            <line x1="212" y1="6" x2="212" y2="50" stroke="rgba(148,163,184,0.35)" strokeDasharray="3,3" strokeWidth="1.5" />
            <text x="56" y="59" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="900">1</text>
            <text x="160" y="59" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="900">2</text>
            <text x="262" y="59" textAnchor="middle" fill="#fde047" fontSize="11" fontWeight="900">3</text>
            <polygon
              fill="rgba(56, 189, 248, 0.14)"
              points="8,46 58,16 108,44 162,14 214,44 268,9 312,44 312,46"
            />
            <polyline
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="3.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              points="8,44 58,16 108,42 162,14 214,42 268,9 312,42"
            />
            <circle cx={10 + pA * 298} cy={42 - Math.abs(Math.sin(pA * Math.PI * 3)) * 28} r="7.8" fill="#38bdf8" stroke="#ffffff" strokeWidth="2.5" />
            {pB !== undefined && (
              <circle cx={10 + pB * 298} cy={42 - Math.abs(Math.sin(pB * Math.PI * 3)) * 28} r="7.8" fill="#ef4444" stroke="#ffffff" strokeWidth="2.5" />
            )}
          </svg>
        ) : (
          <div style={{ width: "100%", height: 12, background: "rgba(51, 65, 85, 0.9)", borderRadius: 999, overflow: "hidden" }}>
            <div
              style={{
                width: `${Math.round(pA * 100)}%`,
                height: "100%",
                background: mode === "telemetry" && pA > 0.75 ? "linear-gradient(90deg, #f59e0b, #ef4444)" : "linear-gradient(90deg, #38bdf8, #22d3ee)",
                borderRadius: 999,
              }}
            />
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

export interface SegmentZeroCalloutItem {
  text: string;
  subtext?: string;
  icon?: "sand_mound" | "no_coin" | "warning" | "bolt" | "shield" | "flask" | "brain";
  accent?: string;
  /** Screen position in percentage [x%, y%], safely clear of captions (y=70%). */
  pos: [number, number];
  rotDeg?: number;
  f0: number;
  f1: number;
}

/**
 * Studio v8.6 @SegmentZero Polished Rounded Slate Callout Pills ("1 TON" cyan-bordered pill with sand mound icon,
 * tilted "RP 0" red-bordered pill with crossed-out coin — directly observed in 5.1M "Why Every Train Carries Sand"!).
 */
export const SegmentZeroCalloutPill: React.FC<{ items: SegmentZeroCalloutItem[] }> = ({ items }) => {
  const frame = useCurrentFrame();
  const active = items.filter((it) => frame >= it.f0 && frame < it.f1);
  if (!active.length) return null;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 82 }}>
      {active.map((it, idx) => {
        const age = frame - it.f0;
        const pop = age === 0 ? 0.72 : age === 1 ? 1.12 : age === 2 ? 0.97 : 1.0;
        const accent = it.accent ?? "#38bdf8";
        return (
          <div
            key={`${it.text}_${idx}`}
            style={{
              position: "absolute",
              left: `${it.pos[0]}%`,
              top: `${it.pos[1]}%`,
              transform: `translate(-50%, -50%) rotate(${it.rotDeg ?? 0}deg) scale(${pop})`,
              display: "flex",
              alignItems: "center",
              gap: 12,
              background: "rgba(15, 23, 42, 0.9)",
              border: `3.5px solid ${accent}`,
              borderRadius: 18,
              padding: "10px 18px",
              boxShadow: `0 10px 26px rgba(0,0,0,0.45), 0 0 18px ${accent}44`,
              fontFamily: "'Montserrat', 'Arial Black', sans-serif",
              whiteSpace: "nowrap",
            }}
          >
            {it.icon && (
              <svg width="30" height="30" viewBox="0 0 32 32">
                {it.icon === "sand_mound" && (
                  <>
                    <path d="M3 25 Q16 5 29 25 Z" fill="#facc15" stroke="#ffffff" strokeWidth="2" />
                    <circle cx="13" cy="19" r="1.5" fill="#b45309" />
                    <circle cx="19" cy="21" r="1.5" fill="#b45309" />
                  </>
                )}
                {it.icon === "no_coin" && (
                  <>
                    <circle cx="16" cy="16" r="11" fill="#f59e0b" stroke="#ffffff" strokeWidth="2" />
                    <text x="16" y="21" textAnchor="middle" fill="#1e293b" fontSize="14" fontWeight="900">$</text>
                    <line x1="6" y1="6" x2="26" y2="26" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
                  </>
                )}
                {it.icon === "warning" && (
                  <>
                    <polygon points="16,4 29,27 3,27" fill="#facc15" stroke="#0f172a" strokeWidth="2.2" />
                    <text x="16" y="24" textAnchor="middle" fill="#0f172a" fontSize="15" fontWeight="900">!</text>
                  </>
                )}
                {it.icon === "bolt" && <polygon points="18,3 7,18 15,18 13,29 25,14 17,14" fill="#fde047" stroke="#0f172a" strokeWidth="1.5" />}
                {it.icon === "shield" && <path d="M16 3 L27 8 V16 C27 23 22 27 16 29 C10 27 5 23 5 16 V8 Z" fill="#38bdf8" stroke="#ffffff" strokeWidth="2" />}
                {it.icon === "flask" && <path d="M12 4 H20 V11 L27 25 Q28 28 25 28 H7 Q4 28 5 25 L12 11 Z" fill="#f59e0b" stroke="#ffffff" strokeWidth="2" />}
                {it.icon === "brain" && <circle cx="16" cy="16" r="11" fill="#f472b6" stroke="#ffffff" strokeWidth="2" />}
              </svg>
            )}
            <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.05 }}>
              <span style={{ fontSize: 28, fontWeight: 900, color: "#ffffff", letterSpacing: "0.02em" }}>{it.text}</span>
              {it.subtext && <span style={{ fontSize: 13, fontWeight: 800, color: accent }}>{it.subtext}</span>}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * Subtle corner channel brand mark (matches @SegmentZero's clean low-opacity `Ø SEGMENT ZERO` stamp!).
 */
export const StudioBrandWatermark: React.FC<{ brand?: string }> = ({ brand = "Ø KOTAK LOGIKA" }) => (
  <AbsoluteFill style={{ pointerEvents: "none", zIndex: 75 }}>
    <div
      style={{
        position: "absolute",
        top: "2.1%",
        left: "4.2%",
        fontFamily: "'Montserrat', 'Arial Black', sans-serif",
        fontSize: 16,
        fontWeight: 900,
        letterSpacing: "0.1em",
        color: "rgba(255,255,255,0.44)",
        textShadow: "0 2px 6px rgba(0,0,0,0.45)",
      }}
    >
      {brand}
    </div>
  </AbsoluteFill>
);

/**
 * SegmentZero (0:01) & @RicksClips3000 (0:05) Kinetic 3-Frame Whip-Zoom / Pan Motion-Blur Cut Pulse:
 * Adds crisp directional motion streak across high-energy shot transitions without dimming hero shots!
 */
export const WhipBlurTransition: React.FC<{ cutFrames: number[] }> = ({ cutFrames }) => {
  const frame = useCurrentFrame();
  const hit = cutFrames.find((cf) => Math.abs(frame - cf) <= 1);
  if (hit === undefined) return null;
  const dist = Math.abs(frame - hit);
  const alpha = dist === 0 ? 0.34 : 0.16;
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        zIndex: 70,
        background: `radial-gradient(circle at 50% 50%, rgba(255,255,255,0) 42%, rgba(255,255,255,${alpha}) 100%)`,
      }}
    />
  );
};

/**
 * Studio v8.9 @SegmentZero Painterly White Steam / Fog Wipe Transition:
 * Sweeps dense layered billowing steam clouds across the viewport over ±7 frames around each wipeFrame,
 * seamlessly hiding scene teleports & loop-state resets (zero visible pop!).
 */
export const SteamWipeTransition: React.FC<{ wipeFrames: number[]; halfDur?: number }> = ({
  wipeFrames,
  halfDur = 7,
}) => {
  const frame = useCurrentFrame();
  const hit = wipeFrames.find((wf) => Math.abs(frame - wf) <= halfDur);
  if (hit === undefined) return null;
  const u = (frame - (hit - halfDur)) / Math.max(1, halfDur * 2); // 0..1
  const env = Math.sin(Math.max(0, Math.min(1, u)) * Math.PI);
  const coreAlpha = Math.min(1, Math.pow(env, 0.65) * 1.15);
  const shiftX = (u - 0.5) * 34; // Smooth horizontal steam rush across frame
  const puffs = [
    { x: 18 + shiftX, y: 22, r: 46, a: 0.92 },
    { x: 78 + shiftX * 0.8, y: 28, r: 50, a: 0.9 },
    { x: 48 + shiftX * 1.1, y: 48, r: 58, a: 0.98 },
    { x: 16 + shiftX * 0.9, y: 68, r: 52, a: 0.92 },
    { x: 82 + shiftX * 1.2, y: 74, r: 50, a: 0.92 },
    { x: 50 + shiftX * 0.6, y: 88, r: 54, a: 0.9 },
  ];
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        zIndex: 88,
        background: `radial-gradient(circle at ${50 + shiftX * 0.4}% 50%, rgba(246,249,255,${(coreAlpha * 0.96).toFixed(3)}) 0%, rgba(226,235,248,${(coreAlpha * 0.88).toFixed(3)}) 58%, rgba(212,226,244,${(coreAlpha * 0.72).toFixed(3)}) 100%)`,
      }}
    >
      {puffs.map((pf, idx) => (
        <div
          key={idx}
          style={{
            position: "absolute",
            left: `${pf.x}%`,
            top: `${pf.y}%`,
            width: `${pf.r * 1.9}%`,
            height: `${pf.r * 1.25}%`,
            transform: "translate(-50%, -50%)",
            borderRadius: "50%",
            background: `radial-gradient(circle, rgba(255,255,255,${(coreAlpha * pf.a).toFixed(3)}) 0%, rgba(236,243,252,${(coreAlpha * pf.a * 0.75).toFixed(3)}) 55%, rgba(236,243,252,0) 100%)`,
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

/**
 * Studio v8.9 @SegmentZero Crisp Cyan X-Ray Bounding Box with Corner Ticks:
 * Frames in-world translucent cyan X-Ray subjects cleanly without cluttering the screen!
 */
export const XRayCornerBracket: React.FC<{
  ranges: [number, number][];
  box?: [number, number, number, number]; // [left%, top%, width%, height%]
  accent?: string;
}> = ({ ranges, box = [10, 23, 80, 40], accent = "#38bdf8" }) => {
  const frame = useCurrentFrame();
  const active = ranges.find(([a, b]) => frame >= a && frame < b);
  if (!active) return null;
  const age = frame - active[0];
  const fadeOut = Math.min(1, (active[1] - frame) / 5);
  const alpha = Math.min(1, age / 5) * fadeOut * 0.82;
  const [l, t, w, h] = box;
  const tick = 30;
  const border = `3px solid ${accent}`;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 76, opacity: alpha }}>
      <div
        style={{
          position: "absolute",
          left: `${l}%`,
          top: `${t}%`,
          width: `${w}%`,
          height: `${h}%`,
          border: `1.5px solid ${accent}44`,
          borderRadius: 6,
          boxShadow: `inset 0 0 24px ${accent}18`,
        }}
      >
        <div style={{ position: "absolute", left: -2, top: -2, width: tick, height: tick, borderLeft: border, borderTop: border }} />
        <div style={{ position: "absolute", right: -2, top: -2, width: tick, height: tick, borderRight: border, borderTop: border }} />
        <div style={{ position: "absolute", left: -2, bottom: -2, width: tick, height: tick, borderLeft: border, borderBottom: border }} />
        <div style={{ position: "absolute", right: -2, bottom: -2, width: tick, height: tick, borderRight: border, borderBottom: border }} />
      </div>
    </AbsoluteFill>
  );
};
