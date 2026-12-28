// Reusable subtle volumetric light shafts + slow drifting motes for window/opening reveal shots
// (references/look_and_light.md §4: "1-3 shots, hook or reveal, only where there is a window or opening").
import React, { useLayoutEffect } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { seededRand } from "../noise";

export interface LightShaftsProps {
  /** World origin of the light opening (window, gunport, doorway, canopy gap). */
  origin: [number, number, number];
  /** Unit-like ray direction pointing into the room/stage. */
  direction?: [number, number, number];
  color?: string;
  length?: number;
  width?: number;
  opacity?: number;
  motes?: number;
  seed?: number;
}

export const LightShafts: React.FC<LightShaftsProps> = ({
  origin,
  direction = [-0.35, -0.55, 0.72],
  color = "#dbeafe",
  length = 8.5,
  width = 1.6,
  opacity = 0.14,
  motes = 22,
  seed = 77,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { scene } = useThree();

  useLayoutEffect(() => {
    const g = new THREE.Group();
    g.name = "volumetric_light_shafts";
    g.userData.noAO = true;
    g.userData.noInk = true;

    const dir = new THREE.Vector3(...direction).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);

    const beamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: opacity },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform vec3 uColor;
        uniform float uOpacity;
        void main() {
          float along = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
          float edge = sin(vUv.x * 3.14159265);
          float a = along * edge * edge * uOpacity;
          gl_FragColor = vec4(uColor, a);
        }
      `,
    });

    const beamGeo = new THREE.CylinderGeometry(width * 0.42, width * 1.15, length, 14, 1, true);
    beamGeo.translate(0, -length * 0.5, 0);
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(...origin);
    beam.quaternion.copy(quat);
    beam.userData.noAO = true;
    beam.userData.noInk = true;
    g.add(beam);

    // Few big, soft circular slow-drifting motes (never sharp square GL points!)
    if (motes > 0) {
      let circleTex: THREE.CanvasTexture | null = null;
      if (typeof document !== "undefined") {
        const cv = document.createElement("canvas");
        cv.width = cv.height = 64;
        const ctx = cv.getContext("2d")!;
        const gr = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
        gr.addColorStop(0, "rgba(255,255,255,0.95)");
        gr.addColorStop(0.45, "rgba(255,255,255,0.45)");
        gr.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = gr;
        ctx.fillRect(0, 0, 64, 64);
        circleTex = new THREE.CanvasTexture(cv);
      }
      const rand = seededRand(seed);
      const t = frame / Math.max(1, fps);
      const pos = new Float32Array(motes * 3);
      for (let i = 0; i < motes; i++) {
        const u = 0.15 + rand() * 0.75;
        const spread = (rand() - 0.5) * width * (0.4 + u * 0.7);
        const spreadZ = (rand() - 0.5) * width * (0.3 + u * 0.5);
        const p = new THREE.Vector3(...origin)
          .addScaledVector(dir, u * length)
          .add(new THREE.Vector3(spread + Math.sin(t * 0.65 + i) * 0.18, Math.cos(t * 0.5 + i * 1.7) * 0.14, spreadZ));
        pos[i * 3] = p.x;
        pos[i * 3 + 1] = p.y;
        pos[i * 3 + 2] = p.z;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const pMat = new THREE.PointsMaterial({
        color,
        map: circleTex ?? undefined,
        size: 0.13,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const pts = new THREE.Points(pGeo, pMat);
      pts.userData.noAO = true;
      pts.userData.noInk = true;
      g.add(pts);
    }

    scene.add(g);
    return () => {
      scene.remove(g);
      g.traverse((obj) => {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose?.();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) mat?.dispose?.();
      });
    };
  }, [scene, origin, direction, color, length, width, opacity, motes, seed, frame, fps]);

  return null;
};
