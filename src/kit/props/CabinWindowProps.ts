// Cabin window with breather (bleed) hole + 3-layer side cutaway.
import * as THREE from "three";

const std = (color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });

const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, rz = 0) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.rotation.z = rz;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};

export const WIN_CY = 1.45;
export const HOLE_Y = 0.92;

/** Cabin wall (z=0 local) with a real oval opening, trim, inner pane and breather hole.
 *  cover: 0..1 = plasters, 1..2 = gum, 2..3 = parcel stickers (all on the INNER pane). */
export function buildBleedWindow(wallMat: THREE.Material, cover = 0): THREE.Group {
  const g = new THREE.Group();
  const wall = new THREE.Shape();
  wall.moveTo(-6, -1); wall.lineTo(6, -1); wall.lineTo(6, 6); wall.lineTo(-6, 6); wall.closePath();
  const hole = new THREE.Path();
  hole.absellipse(0, WIN_CY, 0.56, 0.74, 0, Math.PI * 2, true, 0);
  wall.holes.push(hole);
  const wallMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(wall, { depth: 0.2, bevelEnabled: false, curveSegments: 48 }), wallMat);
  wallMesh.position.z = -0.2;
  wallMesh.receiveShadow = true;
  g.add(wallMesh);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.11, 16, 64), std("#f4efe2"));
  trim.scale.set(1, 1.3, 1);
  trim.position.set(0, WIN_CY, 0.02);
  const seal = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.035, 12, 64), std("#475569"));
  seal.scale.set(1, 1.32, 1);
  seal.position.set(0, WIN_CY, 0.03);
  const pane = new THREE.Mesh(new THREE.CircleGeometry(0.56, 48), std("#bfe6ff", { transparent: true, opacity: 0.13, roughness: 0.1, depthWrite: false }));
  pane.scale.set(1, 1.32, 1);
  pane.position.set(0, WIN_CY, -0.02);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 10, 24), std("#1e293b"));
  ring.position.set(0, HOLE_Y, 0.0);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.035, 20), new THREE.MeshBasicMaterial({ color: "#0f172a" }));
  dot.position.set(0, HOLE_Y, 0.001);
  const glint = box(0.035, 0.6, 0.004, std("#ffffff", { transparent: true, opacity: 0.45 }), -0.26, WIN_CY + 0.14, 0.0, -0.45);
  g.add(trim, seal, pane, ring, dot, glint);

  const plaster = std("#e8b48a");
  const pad = std("#f7d9bd");
  const plasters: Array<[number, number, number]> = [[0, HOLE_Y, 0.5], [0.02, HOLE_Y + 0.02, -0.55], [-0.01, HOLE_Y + 0.05, 1.5]];
  plasters.forEach(([x, y, r], i) => {
    if (cover <= i / 3) return;
    g.add(box(0.48, 0.13, 0.02, plaster, x, y, 0.05 + i * 0.012, r), box(0.13, 0.1, 0.022, pad, x, y, 0.052 + i * 0.012, r));
  });
  const gum = std("#ff6fae", { roughness: 0.35 });
  const gums: Array<[number, number, number]> = [[-0.2, 1.2, 0.13], [0.22, 1.12, 0.11], [0.05, 1.42, 0.15], [-0.14, 1.7, 0.1]];
  gums.forEach(([x, y, r], i) => {
    if (cover <= 1 + i / gums.length) return;
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), gum);
    b.scale.set(1.2, 0.9, 0.35);
    b.position.set(x, y, 0.07);
    g.add(b);
  });
  const stickers: Array<[number, number, number, string]> = [[0.17, 1.66, 0.3, "#facc15"], [-0.2, 1.45, -0.25, "#f8fafc"], [0.14, 1.38, 0.12, "#fb923c"], [-0.02, 1.92, -0.1, "#c8a27a"]];
  stickers.forEach(([x, y, r, c], i) => {
    if (cover <= 2 + i / stickers.length) return;
    g.add(box(0.4, 0.27, 0.015, std(c), x, y, 0.1 + i * 0.01, r));
    for (let k = 0; k < 3; k++) g.add(box(0.26 - k * 0.05, 0.022, 0.004, std("#1e293b"), x, y + 0.06 - k * 0.055, 0.112 + i * 0.01, r));
  });
  return g;
}

/** Side cross-section: cabin (left) -> inner pane -> middle pane with hole -> outer pane -> outside (right). */
export function buildBleedHoleCutaway3D(frame: number, stage: 0 | 1 | 2 | 3): THREE.Group {
  const g = new THREE.Group();
  const glass = (c: string, o: number) => std(c, { transparent: true, opacity: o, roughness: 0.15, depthWrite: false });
  const glow = 0.5 + Math.sin(frame * 0.2) * 0.5;
  const inner = glass("#e0f2fe", 0.5);
  const middle = glass("#5eead4", 0.66);
  const outer = glass("#60a5fa", 0.72);
  if (stage === 2) { outer.emissive.set("#f97316"); outer.emissiveIntensity = 0.35 + glow * 0.45; }
  // inner scratch pane (air passes under it), middle pane split around the hole, thick outer pane
  g.add(box(0.09, 2.1, 0.9, inner, -0.72, 1.95, 0));
  g.add(box(0.14, 0.42, 0.9, middle, -0.08, 0.66, 0), box(0.14, 2.0, 0.9, middle, -0.08, 2.05, 0));
  g.add(box(0.28, 2.75, 0.9, outer, 0.62, 1.82, 0));
  const lip = new THREE.MeshBasicMaterial({ color: "#facc15" });
  g.add(box(0.17, 0.035, 0.93, lip, -0.08, 0.89, 0), box(0.17, 0.035, 0.93, lip, -0.08, 1.04, 0));
  const frameM = std("#64748b", { metalness: 0.5, roughness: 0.4 });
  g.add(box(2.0, 0.3, 1.1, frameM, -0.02, 0.28, 0), box(2.0, 0.3, 1.1, frameM, -0.02, 3.33, 0));
  g.add(box(0.5, 0.13, 0.5, std("#e8b48a"), -0.8, 1.45, 0.1, Math.PI / 2 + 0.3));

  if (stage === 1 || stage === 2) {
    const air = new THREE.MeshBasicMaterial({ color: "#22d3ee" });
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.5, 0.95, 0.3), new THREE.Vector3(-0.72, 0.68, 0.3), new THREE.Vector3(-0.3, 0.96, 0.3),
      new THREE.Vector3(0.22, 0.97, 0.3), new THREE.Vector3(0.27, 1.9, 0.3), new THREE.Vector3(0.27, 2.85, 0.3),
    ]);
    for (let i = 0; i < 18; i++) {
      const p = path.getPointAt((frame * 0.009 + i / 18) % 1);
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), air);
      s.position.copy(p);
      s.position.z += (i % 3) * 0.06 - 0.06;
      g.add(s);
    }
  }
  if (stage === 2) {
    const arrow = std("#fb923c", { emissive: new THREE.Color("#ea580c"), emissiveIntensity: 0.6 });
    for (let i = 0; i < 4; i++) {
      const x = 0.2 + glow * 0.09;
      const y = 1.3 + i * 0.47;
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.17, 12), arrow);
      head.rotation.z = -Math.PI / 2;
      head.position.set(x + 0.1, y, 0.52);
      g.add(box(0.24, 0.08, 0.08, arrow, x - 0.08, y, 0.52), head);
    }
  }
  if (stage === 3) {
    const fog = std("#ffffff", { transparent: true, opacity: 0.38, depthWrite: false });
    for (let i = 0; i < 14; i++) {
      const u = (frame * 0.012 + i / 14) % 1;
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.08 * (1 - u) + 0.015, 12, 10), fog);
      s.position.set(0.27 - Math.max(0, u - 0.55) * 3.2, Math.max(0.97, 2.7 - u * 3.1), 0.35 + (i % 3) * 0.06);
      g.add(s);
    }
  }
  return g;
}
