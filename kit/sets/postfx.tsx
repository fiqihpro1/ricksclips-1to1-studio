// Studio v3.1 Post-Processing & Declarative HDRI Environment:
// - <StudioEnvironment mood={...} /> applies preloaded Poly Haven 2K HDRI PMREM + ACESFilmicToneMapping
// - <StudioPostFX /> runs EffectComposer + RenderPass + filtered GTAOPass (opaque geometry only) + OutputPass
import React, { useEffect, useLayoutEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { BokehPass } from "three/examples/jsm/postprocessing/BokehPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { FXAAShader } from "three/examples/jsm/shaders/FXAAShader.js";
import { syncMaxAnisotropy } from "./glb";
import { bindSceneEnvironment, type SceneMood } from "./lighting";

/**
 * Studio v8.8 SegmentZero Directional Cinema Motion Blur Shader:
 * Adds velocity-locked directional streak (0..1) weighted subtly toward screen edges so the hero
 * stays tack-sharp while foreground tracks, poles, grass & fast pans blur like real 180° cinema shutter!
 */
const DirectionalMotionBlurShader = {
  uniforms: {
    tDiffuse: { value: null },
    strength: { value: 0.0 },
    angle: { value: 0.0 },
    edgeProtect: { value: 0.32 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float strength;
    uniform float angle;
    uniform float edgeProtect;
    varying vec2 vUv;
    void main() {
      if (strength <= 0.001) {
        gl_FragColor = texture2D(tDiffuse, vUv);
        return;
      }
      vec2 dir = vec2(cos(angle), sin(angle));
      float centerDist = distance(vUv, vec2(0.5, 0.46));
      float mask = mix(1.0, smoothstep(0.12, 0.56, centerDist), edgeProtect);
      vec2 stepUv = dir * (strength * 0.018 * mask);
      vec4 acc = vec4(0.0);
      float wSum = 0.0;
      for (int i = -4; i <= 4; i++) {
        float fi = float(i);
        float w = exp(-0.18 * fi * fi);
        vec2 uvS = clamp(vUv + stepUv * (fi / 4.0), vec2(0.001), vec2(0.999));
        acc += texture2D(tDiffuse, uvS) * w;
        wSum += w;
      }
      gl_FragColor = acc / max(wSum, 0.0001);
    }
  `,
};

const ColorGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    saturation: { value: 1.05 },
    contrast: { value: 1.06 },
    splitTone: { value: 0.52 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float saturation;
    uniform float contrast;
    uniform float splitTone;
    varying vec2 vUv;
    void main() {
      // Runs AFTER OutputPass ACESFilmicToneMapping in true display sRGB [0..1] space!
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 c = clamp(texel.rgb, vec3(0.0), vec3(1.0));
      // Studio v8.8 Filmic Shadow-Floor Protection (prevents WebGL shadow crush BLK > 3% while keeping rich navy-slate shadows!)
      float baseLum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float crushLift = (1.0 - smoothstep(0.0, 0.16, baseLum));
      c += crushLift * vec3(0.032, 0.036, 0.048);
      vec3 sc = mix(c, c * c * (3.0 - 2.0 * c), clamp((contrast - 1.0) * 0.95, 0.0, 0.28));
      float lum = dot(sc, vec3(0.2126, 0.7152, 0.0722));
      float highlightGuard = 1.0 - smoothstep(0.78, 0.96, lum);
      float shadowMask = (1.0 - smoothstep(0.06, 0.42, lum)) * smoothstep(0.015, 0.06, lum);
      float warmMask = smoothstep(0.34, 0.78, lum) * highlightGuard;
      // Subtle cool slate-blue shadows + warm golden-hour highlights (SegmentZero cinema grade)
      sc += splitTone * shadowMask * vec3(-0.006, 0.001, 0.022);
      sc += splitTone * warmMask * vec3(0.018, 0.007, -0.012);
      float sat = 1.0 + (saturation - 1.0) * highlightGuard;
      vec3 outC = clamp(mix(vec3(dot(sc, vec3(0.2126, 0.7152, 0.0722))), sc, sat), vec3(0.0), vec3(1.0));
      gl_FragColor = vec4(outC, texel.a);
    }
  `,
};

const CinematicVignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    offset: { value: 0.36 },
    darkness: { value: 0.3 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float offset;
    uniform float darkness;
    varying vec2 vUv;
    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      float d = distance(vUv, vec2(0.5));
      float falloff = smoothstep(offset, 0.78, d);
      texel.rgb *= (1.0 - falloff * darkness);
      gl_FragColor = texel;
    }
  `,
};

class FilteredGTAOPass extends GTAOPass {
  override overrideVisibility(): void {
    const self = this as unknown as {
      scene: THREE.Scene;
      _visibilityCache: Map<THREE.Object3D, boolean>;
    };
    const scene = self.scene;
    const cache = self._visibilityCache;

    scene.traverse((obj) => {
      cache.set(obj, obj.visible);
      if (!obj.visible) return;
      if ((obj as THREE.Points).isPoints || (obj as THREE.Line).isLine || (obj as THREE.Sprite).isSprite) {
        obj.visible = false;
        return;
      }
      if (obj.renderOrder < 0 || obj.userData?.noAO === true) {
        obj.visible = false;
        return;
      }
      const m = obj as THREE.Mesh;
      if (m.isMesh && m.material) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        if (
          mats.length > 0 &&
          mats.every(
            (mat) =>
              mat.transparent === true ||
              mat.depthWrite === false ||
              mat.side === THREE.BackSide ||
              ((mat as THREE.MeshPhysicalMaterial).transmission ?? 0) > 0.05
          )
        ) {
          obj.visible = false;
        }
      }
    });
  }
}

function disposePassTexturesAndMats(pass: GTAOPass) {
  const p = pass as unknown as Record<string, unknown>;
  for (const key of [
    "gtaoRenderTarget",
    "normalRenderTarget",
    "pdRenderTarget",
    "gtaoNoiseTexture",
    "pdNoiseTexture",
    "gtaoMaterial",
    "normalMaterial",
    "pdMaterial",
    "depthRenderMaterial",
    "copyMaterial",
    "blendMaterial",
  ]) {
    const val = p[key] as { dispose?: () => void } | undefined;
    val?.dispose?.();
  }
}

export const StudioEnvironment: React.FC<{ mood: SceneMood; intensity?: number }> = ({ mood, intensity }) => {
  const { scene, gl } = useThree();
  useLayoutEffect(() => {
    bindSceneEnvironment(scene, gl, mood, intensity);
  }, [scene, gl, mood, intensity]);
  return null;
};

export interface StudioPostFXProps {
  enabled?: boolean;
  aoIntensity?: number;
  aoRadius?: number;
  aoSamples?: number;
  bloom?: boolean;
  bloomStrength?: number;
  bloomThreshold?: number;
  saturation?: number;
  contrast?: number;
  /** Studio v8.8 filmic warm-highlight / cool-shadow split-tone strength (0..1, default 0.52; runs post-ACES in sRGB!). */
  splitTone?: number;
  /** Studio v8.8 optical shallow Depth-of-Field / creamy distant bokeh. */
  dof?: boolean;
  /** Depth-of-Field focal plane distance in metres (default 4.8m). */
  dofFocus?: number;
  /** Depth-of-Field aperture strength (default 0.00024 — sharp hero, creamy SegmentZero bokeh!). */
  dofAperture?: number;
  /** Maximum bokeh blur radius (default 0.0068). */
  dofMaxBlur?: number;
  /** Studio v8.8 SegmentZero directional cinema motion blur strength (0..1, default 0). */
  motionBlur?: number;
  /** Directional motion blur angle in radians (0 = horizontal train/pan streak). */
  motionBlurAngle?: number;
  /** Post-ACES FXAA anti-shimmer pass (default true — kills 2K PBR & ink flicker!). */
  fxaa?: boolean;
  vignette?: boolean;
  vignetteOffset?: number;
  vignetteDarkness?: number;
  exposure?: number;
  useOutputPass?: boolean;
}

export const StudioPostFX: React.FC<StudioPostFXProps> = ({
  enabled = true,
  aoIntensity = 0.88,
  aoRadius = 0.82,
  aoSamples = 14,
  bloom = false,
  bloomStrength = 0.28,
  bloomThreshold = 1.22,
  saturation = 1.03,
  contrast = 1.06,
  splitTone = 0.52,
  dof = false,
  dofFocus = 4.8,
  dofAperture = 0.00024,
  dofMaxBlur = 0.0068,
  motionBlur = 0,
  motionBlurAngle = 0,
  fxaa = true,
  vignette = true,
  vignetteOffset = 0.5,
  vignetteDarkness = 0.12,
  exposure,
  useOutputPass = true,
}) => {
  const { gl, scene, camera, size } = useThree();

  const pipeline = useMemo(() => {
    const w = Math.max(1, size.width);
    const h = Math.max(1, size.height);
    const rt = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      samples: 4,
    });
    const composer = new EffectComposer(gl, rt);
    const renderPass = new RenderPass(scene, camera);
    const gtaoPass = new FilteredGTAOPass(scene, camera, w, h);
    gtaoPass.output = GTAOPass.OUTPUT.Default;
    gtaoPass.blendIntensity = aoIntensity;
    gtaoPass.updateGtaoMaterial({
      radius: aoRadius,
      distanceExponent: 1.55,
      thickness: 1.45,
      scale: 1.2,
      samples: aoSamples,
      distanceFallOff: 1.0,
    });
    gtaoPass.updatePdMaterial({
      lumaPhi: 10,
      depthPhi: 2,
      normalPhi: 3,
      radius: 5,
      radiusExponent: 2,
      rings: 2,
      samples: 12,
    });
    const bokehPass = new BokehPass(scene, camera, {
      focus: dofFocus,
      aperture: dofAperture,
      maxblur: dofMaxBlur,
    });
    bokehPass.enabled = dof;
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), bloomStrength, 0.45, bloomThreshold);
    bloomPass.enabled = bloom;
    const outputPass = new OutputPass();
    outputPass.enabled = useOutputPass;
    // Post-ACES sRGB passes: Directional Motion Blur -> Film Color Grade -> Vignette -> FXAA anti-shimmer!
    const motionBlurPass = new ShaderPass(DirectionalMotionBlurShader);
    motionBlurPass.enabled = motionBlur > 0.001;
    const gradePass = new ShaderPass(ColorGradeShader);
    gradePass.uniforms.saturation.value = saturation;
    gradePass.uniforms.contrast.value = contrast;
    gradePass.uniforms.splitTone.value = splitTone;
    const vignettePass = new ShaderPass(CinematicVignetteShader);
    vignettePass.enabled = vignette;
    const fxaaPass = new ShaderPass(FXAAShader);
    fxaaPass.enabled = fxaa;

    composer.addPass(renderPass);
    composer.addPass(gtaoPass);
    composer.addPass(bokehPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);
    composer.addPass(motionBlurPass);
    composer.addPass(gradePass);
    composer.addPass(vignettePass);
    composer.addPass(fxaaPass);

    return {
      composer,
      renderPass,
      gtaoPass,
      bokehPass,
      bloomPass,
      outputPass,
      motionBlurPass,
      gradePass,
      vignettePass,
      fxaaPass,
      rt,
    };
    // Recreate only if renderer/scene/buffer-sample parameters change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, aoSamples]);

  useLayoutEffect(() => {
    syncMaxAnisotropy(gl);
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    if (exposure !== undefined) {
      gl.toneMappingExposure = exposure;
    }
    const pr = gl.getPixelRatio();
    const w = Math.max(1, size.width);
    const h = Math.max(1, size.height);
    pipeline.renderPass.camera = camera;
    pipeline.gtaoPass.camera = camera;
    pipeline.bokehPass.camera = camera;
    pipeline.bokehPass.enabled = dof;
    const bu = pipeline.bokehPass.uniforms as Record<string, { value: number }>;
    if (bu.focus) bu.focus.value = dofFocus;
    if (bu.aperture) bu.aperture.value = dofAperture;
    if (bu.maxblur) bu.maxblur.value = dofMaxBlur;
    pipeline.gtaoPass.blendIntensity = aoIntensity;
    pipeline.gtaoPass.updateGtaoMaterial({ radius: aoRadius });
    pipeline.bloomPass.enabled = bloom;
    pipeline.bloomPass.strength = bloomStrength;
    pipeline.bloomPass.threshold = bloomThreshold;
    pipeline.outputPass.enabled = useOutputPass;
    pipeline.motionBlurPass.enabled = motionBlur > 0.001;
    pipeline.motionBlurPass.uniforms.strength.value = motionBlur;
    pipeline.motionBlurPass.uniforms.angle.value = motionBlurAngle;
    pipeline.gradePass.uniforms.saturation.value = saturation;
    pipeline.gradePass.uniforms.contrast.value = contrast;
    pipeline.gradePass.uniforms.splitTone.value = splitTone;
    pipeline.vignettePass.enabled = vignette;
    pipeline.vignettePass.uniforms.offset.value = vignetteOffset;
    pipeline.vignettePass.uniforms.darkness.value = vignetteDarkness;
    pipeline.fxaaPass.enabled = fxaa;
    if (pipeline.fxaaPass.uniforms.resolution) {
      pipeline.fxaaPass.uniforms.resolution.value.set(1 / (w * pr), 1 / (h * pr));
    }
    pipeline.composer.setPixelRatio(pr);
    pipeline.composer.setSize(w, h);
  }, [
    gl,
    camera,
    size.width,
    size.height,
    aoIntensity,
    aoRadius,
    bloom,
    bloomStrength,
    bloomThreshold,
    saturation,
    contrast,
    splitTone,
    dof,
    dofFocus,
    dofAperture,
    dofMaxBlur,
    motionBlur,
    motionBlurAngle,
    fxaa,
    vignette,
    vignetteOffset,
    vignetteDarkness,
    exposure,
    useOutputPass,
    pipeline,
  ]);

  useEffect(() => {
    return () => {
      pipeline.fxaaPass.dispose();
      pipeline.motionBlurPass.dispose();
      pipeline.gradePass.dispose();
      pipeline.vignettePass.dispose();
      pipeline.outputPass.dispose();
      pipeline.bloomPass.dispose();
      pipeline.bokehPass.dispose();
      disposePassTexturesAndMats(pipeline.gtaoPass);
      pipeline.composer.dispose();
      pipeline.rt.dispose();
    };
  }, [pipeline]);

  useFrame(() => {
    if (!enabled) return;
    pipeline.composer.render();
  }, 1);

  return null;
};
