// RicksClips3000 Soft 3D Volumes & Halos Register (P096, P103, P106, P138, P182).
// - Soft additive halos on lamps/headlights/screens (~55px soft glow margin beyond source core)
// - Translucent volumetric light shafts from windows/streetlamps
// - Soft tan/grey dust puffs behind moving vehicles/impacts (P106)
// - Fireball-before-smoke explosion bursts (P103)
import * as THREE from "three";

let _puffTex: THREE.CanvasTexture | null = null;
export function softPuffTex(): THREE.CanvasTexture {
  if (_puffTex) return _puffTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, "rgba(255,255,255,0.95)");
  gr.addColorStop(0.42, "rgba(255,255,255,0.52)");
  gr.addColorStop(0.75, "rgba(255,255,255,0.14)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  _puffTex = new THREE.CanvasTexture(c);
  _puffTex.colorSpace = THREE.SRGBColorSpace;
  return _puffTex;
}

/** Soft radial glow sprite for practical lamps, headlights, and neon signs (P138, P182). */
export function makeHaloSprite(color = "#ffd588", size = 1.6, opacity = 0.55): THREE.Sprite {
  const mat = new THREE.SpriteMaterial({
    map: softPuffTex(),
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const s = new THREE.Sprite(mat);
  s.scale.set(size, size, 1);
  s.userData.noInk = true;
  return s;
}

/** Translucent conical light shaft (sunbeam through window or streetlamp cone, P074). */
export function makeLightShaft(opts: {
  topRadius?: number;
  bottomRadius?: number;
  length?: number;
  color?: string;
  opacity?: number;
} = {}): THREE.Mesh {
  const rTop = opts.topRadius ?? 0.35;
  const rBot = opts.bottomRadius ?? 1.8;
  const len = opts.length ?? 6.0;
  const geo = new THREE.CylinderGeometry(rTop, rBot, len, 24, 1, true);
  geo.translate(0, -len / 2, 0);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(opts.color ?? "#ffe2a8") },
      uOpacity: { value: opts.opacity ?? 0.14 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.4);
        float fadeY = smoothstep(0.0, 0.35, vUv.y) * (1.0 - 0.55 * smoothstep(0.75, 1.0, vUv.y));
        gl_FragColor = vec4(uColor, uOpacity * edge * fadeY);
      }
    `,
  });
  const m = new THREE.Mesh(geo, mat);
  m.userData.noInk = true;
  return m;
}

/** Deterministic soft dust cloud puff group for trailing vehicles or ground impacts (P106). */
export function buildDustBurst(
  origin: [number, number, number],
  progress: number, // 0..1
  opts: { count?: number; color?: string; spread?: number; maxScale?: number; seed?: number } = {}
): THREE.Group {
  const g = new THREE.Group();
  g.userData.noInk = true;
  if (progress <= 0 || progress >= 1) return g;
  const count = opts.count ?? 7;
  const spread = opts.spread ?? 1.1;
  const maxS = opts.maxScale ?? 0.9;
  const seed = opts.seed ?? 11;
  const tex = softPuffTex();
  const rnd = (i: number) => {
    const v = Math.sin((seed + i) * 12.9898) * 43758.5453;
    return v - Math.floor(v);
  };
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rnd(i) * 0.7;
    const rad = spread * (0.2 + 0.8 * progress) * (0.5 + 0.6 * rnd(i + 20));
    const op = Math.sin(progress * Math.PI) * 0.52 * (0.65 + 0.35 * rnd(i + 40));
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: opts.color ?? "#d8ccb8",
      transparent: true,
      opacity: op,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(
      origin[0] + Math.cos(a) * rad,
      origin[1] + 0.12 + progress * (0.35 + 0.45 * rnd(i + 60)),
      origin[2] + Math.sin(a) * rad
    );
    const s = maxS * (0.4 + 0.8 * progress) * (0.65 + 0.5 * rnd(i + 80));
    sp.scale.set(s, s, 1);
    g.add(sp);
  }
  return g;
}

/** Fireball-before-smoke impact cluster (P103: fireball leads smoke by 3-13 frames). */
export function buildExplosionCluster(
  origin: [number, number, number],
  localF: number,
  durF = 36,
  scale = 1.0
): THREE.Group {
  const g = new THREE.Group();
  g.userData.noInk = true;
  if (localF < 0 || localF >= durF) return g;
  const tex = softPuffTex();

  // Phase 1: Bright fireball core (starts at f=0, peaks fast)
  const fireP = Math.min(1, localF / Math.max(8, durF * 0.45));
  if (fireP < 1) {
    const op = (1 - Math.pow(fireP, 1.5)) * 0.95;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: fireP < 0.35 ? "#fff4c4" : "#ff8a2b",
      transparent: true,
      opacity: op,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(origin[0], origin[1] + 0.35 * scale, origin[2]);
    const s = scale * (1.2 + 2.6 * Math.sin(fireP * Math.PI * 0.6));
    sp.scale.set(s, s, 1);
    g.add(sp);
  }

  // Phase 2: Soft smoke puffs lagging by 4 frames (P103)
  const smokeF = localF - 4;
  if (smokeF > 0) {
    const smokeP = smokeF / Math.max(1, durF - 4);
    g.add(
      buildDustBurst([origin[0], origin[1] + 0.3 * scale, origin[2]], smokeP, {
        count: 9,
        color: "#6b666e",
        spread: 1.5 * scale,
        maxScale: 1.35 * scale,
        seed: 77,
      })
    );
  }
  return g;
}

/** Ballistic 3D crash debris: flying painted/metal/glass shards, glowing sparks, bouncing tire ring & rising engine smoke. */
export function buildCrashDebris(
  origin: [number, number, number],
  localF: number,
  opts: { seed?: number; scale?: number; color?: string } = {}
): THREE.Group {
  const g = new THREE.Group();
  g.userData.noInk = true;
  if (localF < 0) return g;

  const sc = opts.scale ?? 1.0;
  const seed = opts.seed ?? 23;
  const t = localF / 30;
  const rnd = (i: number) => {
    const v = Math.sin((seed + i * 1.37) * 19.31) * 43758.5453;
    return v - Math.floor(v);
  };

  const paintMat = new THREE.MeshStandardMaterial({ color: opts.color ?? "#e54826", roughness: 0.3, metalness: 0.25 });
  const metalMat = new THREE.MeshStandardMaterial({ color: "#bfc8d6", roughness: 0.25, metalness: 0.85 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: "#b6e3ff", roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.72 });
  const sparkMat = new THREE.MeshBasicMaterial({ color: "#ffcf48", toneMapped: false });

  // 12 tumbling vehicle & glass shards
  for (let i = 0; i < 12; i++) {
    const ang = rnd(i) * Math.PI * 2;
    const spd = (1.6 + rnd(i + 10) * 3.2) * sc;
    const vy = (2.8 + rnd(i + 20) * 3.4) * sc;
    const x = origin[0] + Math.cos(ang) * spd * t;
    const z = origin[2] + Math.sin(ang) * spd * t;
    const y = Math.max(0.05, origin[1] + vy * t - 4.9 * t * t);
    const mat = i % 3 === 0 ? paintMat : i % 3 === 1 ? metalMat : glassMat;
    const geo = new THREE.BoxGeometry((0.09 + rnd(i + 30) * 0.14) * sc, 0.03 * sc, (0.11 + rnd(i + 40) * 0.16) * sc);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(t * (7 + i), t * (5 + i * 0.8), t * (9 - i * 0.4));
    m.castShadow = true;
    g.add(m);
  }

  // Rolling & bouncing loose hubcap/tire rim
  const wheelRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.22 * sc, 0.065 * sc, 10, 20),
    new THREE.MeshStandardMaterial({ color: "#22252e", roughness: 0.82 })
  );
  const wx = origin[0] + (1.4 + t * 2.4) * sc;
  const wz = origin[2] + (0.3 - t * 1.1) * sc;
  const wy = 0.22 * sc + Math.abs(Math.sin(t * 7.5)) * 0.35 * Math.exp(-t * 1.4) * sc;
  wheelRing.position.set(wx, wy, wz);
  wheelRing.rotation.set(0.35, t * 4.2, -t * 9.5);
  wheelRing.castShadow = true;
  g.add(wheelRing);

  // Fast bright impact sparks during first 18 frames
  if (localF <= 18) {
    const spGeo = new THREE.BoxGeometry(0.025 * sc, 0.025 * sc, 0.24 * sc);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + rnd(i + 50) * 0.4;
      const dist = (0.4 + localF * 0.19 * (0.7 + rnd(i + 60) * 0.6)) * sc;
      const sp = new THREE.Mesh(spGeo, sparkMat);
      sp.position.set(
        origin[0] + Math.cos(a) * dist,
        Math.max(0.06, origin[1] + 0.18 + Math.sin(a * 2 + 0.5) * dist * 0.45),
        origin[2] + Math.sin(a) * dist
      );
      sp.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
      g.add(sp);
    }
  }

  // Rising dark smoke puffs from crumpled hood
  if (localF >= 3) {
    const pSmoke = ((localF - 3) % 28) / 28;
    g.add(
      buildDustBurst([origin[0], origin[1] + 0.35 * sc, origin[2] - 0.35 * sc], pSmoke, {
        count: 6,
        color: "#4a4e58",
        spread: 0.55 * sc,
        maxScale: 0.72 * sc,
        seed: seed + 19,
      })
    );
  }
  return g;
}
