#!/usr/bin/env python3
"""
Studio v11.0 Core Photorealistic Blender 5.3 Cycles OptiX Engine + Locked-Track Multi-Angle 2.5D Sprite System
(`tools/blender_v11/cycles_engine.py`).

Reusable across EVERY episode, world, vehicle, building, and cast member:
1. RTX 4050 Cycles OptiX GPU ray-tracing + AgX filmic color management + 4K PureSky HDRI lighting.
2. Full 5-map 2K/4K Poly Haven PBR material builder (Diffuse * AO, NormalGL, Roughness, Bump/Displacement).
3. Normalized photogrammetry `.glb`/`.gltf` asset importer & low-VRAM instancer.
4. Native Blender 5.3 Geometry Nodes dense grass/fern/gravel/boulder scatterer (10,000+ instances!).
5. User's Exact 2.5D Character System:
   - `LOCKED_TRACK` constraint (`TRACK_NEGATIVE_Y`, `LOCK_Z`) -> NEVER paper-thin from ANY 360° camera orbit!
   - Automatic frame-by-frame Multi-Angle Sprite Swapper (`front` <35°, `three_quarter` 35-70°, `side` 70-120°, `back` >120°)
     with lip-sync (`words.json`), blinking, walk cycles, and real Cycles ground cast shadows!
6. Real Cycles Fresnel Hologram X-Ray & Molten Thermal Steel shaders.
"""
from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Callable

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

STUDIO_ROOT = Path(__file__).resolve().parent.parent.parent
PHOTOREAL_ROOT = STUDIO_ROOT / "public" / "photoreal_assets"
GAME_ASSETS_ROOT = STUDIO_ROOT / "public" / "game_assets"


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_cycles_optix_scene(
    width: int = 1080,
    height: int = 1920,
    fps: int = 30,
    frame_start: int = 0,
    frame_end: int = 1427,
    samples: int = 40,
    adaptive_threshold: float = 0.032,
    fast_film: bool = False,
) -> bpy.types.Scene:
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.fps = fps
    scene.frame_start = frame_start
    scene.frame_end = frame_end

    # Force RTX 4050 OptiX ray-tracing (fallback CUDA -> CPU only if absent)
    prefs = bpy.context.preferences.addons["cycles"].preferences
    gpu_enabled = False
    for backend in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
            for dev in prefs.devices:
                if dev.type == backend:
                    dev.use = True
                    gpu_enabled = True
                else:
                    dev.use = False
            if gpu_enabled:
                break
        except Exception:
            continue

    scene.cycles.device = "GPU" if gpu_enabled else "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = adaptive_threshold
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = "OPTIX" if gpu_enabled else "OPENIMAGEDENOISE"
        scene.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    except Exception:
        pass
    scene.cycles.max_bounces = 4 if fast_film else 6
    scene.cycles.diffuse_bounces = 2 if fast_film else 3
    scene.cycles.glossy_bounces = 2 if fast_film else 3
    scene.cycles.transmission_bounces = 2 if fast_film else 4
    scene.cycles.transparent_max_bounces = 8 if fast_film else 10  # Essential for real tree foliage cards!
    scene.cycles.sample_clamp_indirect = 6.0 if fast_film else 8.0
    # Keep static 4K HDRI + 2K PBR + tree BVHs cached in RTX 4050 VRAM across frames (3-4x faster animation render!)
    # Our world HDRI stays static while SunKey lamp, meshes, and sprite textures update cleanly each frame!
    scene.render.use_persistent_data = True
    # Keep motion blur off for discrete per-frame scripted camera cuts so cut frames never smear across shots!
    scene.render.use_motion_blur = False

    # Studio v14.0 Stylized Animated 3D AgX grading (vibrant storybook colors, luminous cool shadows!)
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast" if fast_film else "AgX - Base Contrast"
    except Exception:
        try:
            scene.view_settings.look = "None"
        except Exception:
            pass
    scene.view_settings.exposure = 0.12
    scene.view_settings.gamma = 1.0

    # Blender 5.x media_type before file_format
    if hasattr(scene.render.image_settings, "media_type"):
        scene.render.image_settings.media_type = "IMAGE"
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    return scene


def set_hdri_world(
    scene: bpy.types.Scene,
    hdri_path: Path,
    strength: float = 1.15,
    rot_z_deg: float = 25.0,
    sun_energy: float = 3.8,
    sun_rot_deg: tuple[float, float, float] = (52.0, 12.0, -35.0),
    sun_color: tuple[float, float, float] = (1.0, 0.96, 0.88),
) -> tuple[bpy.types.World, bpy.types.Object]:
    world = bpy.data.worlds.new("PhotorealWorld")
    scene.world = world
    nt = world.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = strength
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(str(hdri_path), check_existing=True)
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Rotation"].default_value = (0.0, 0.0, math.radians(rot_z_deg))
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")

    nt.links.new(tex_coord.outputs["Generated"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], env.inputs["Vector"])
    nt.links.new(env.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    # Dedicated crisp physical Sun lamp aligned to HDRI sun direction for sharp real-world shadows!
    sun_data = bpy.data.lights.new("SunKey", type="SUN")
    sun_data.energy = sun_energy
    sun_data.color = sun_color
    sun_data.angle = math.radians(1.6)  # Realistic crisp sunlight penumbra!
    sun_obj = bpy.data.objects.new("SunKey", sun_data)
    sun_obj.rotation_euler = tuple(math.radians(a) for a in sun_rot_deg)
    scene.collection.objects.link(sun_obj)
    return world, sun_obj


def make_pbr_material(
    name: str,
    tex_id: str,
    scale: tuple[float, float, float] = (4.0, 4.0, 1.0),
    box_project: bool = False,
    tint: tuple[float, float, float] | None = None,
    rough_scale: float = 1.0,
    normal_strength: float = 1.0,
    bump_strength: float = 0.22,
    metallic: float = 0.0,
) -> bpy.types.Material:
    """Build a full 5-map Poly Haven 2K PBR Cycles material (Diffuse*AO, Roughness, NormalGL, Displacement->Bump)."""
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = metallic
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    t_dir = PHOTOREAL_ROOT / "textures" / tex_id
    def _find(suffix: str) -> Path | None:
        for ext in ("jpg", "png", "exr"):
            p = t_dir / f"{tex_id}_{suffix}_2k.{ext}"
            if p.exists():
                return p
        return None

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = scale
    nt.links.new(tc.outputs["Object" if box_project else "UV"], mp.inputs["Vector"])

    def _img_node(p: Path, non_color: bool = False):
        node = nt.nodes.new("ShaderNodeTexImage")
        img = bpy.data.images.load(str(p), check_existing=True)
        img.colorspace_settings.name = "Non-Color" if non_color else "sRGB"
        node.image = img
        if box_project:
            node.projection = "BOX"
            node.projection_blend = 0.22
        nt.links.new(mp.outputs["Vector"], node.inputs["Vector"])
        return node

    diff_p = _find("diff")
    ao_p = _find("ao")
    rough_p = _find("rough")
    nor_p = _find("nor_gl")
    disp_p = _find("disp")

    color_out = None
    if diff_p:
        diff_n = _img_node(diff_p, non_color=False)
        color_out = diff_n.outputs["Color"]
        if ao_p:
            ao_n = _img_node(ao_p, non_color=True)
            mix_ao = nt.nodes.new("ShaderNodeMix")
            mix_ao.data_type = "RGBA"
            mix_ao.blend_type = "MULTIPLY"
            mix_ao.inputs["Factor"].default_value = 0.35
            nt.links.new(color_out, mix_ao.inputs["A"])
            nt.links.new(ao_n.outputs["Color"], mix_ao.inputs["B"])
            color_out = mix_ao.outputs["Result"]
        if tint is not None:
            mix_t = nt.nodes.new("ShaderNodeMix")
            mix_t.data_type = "RGBA"
            mix_t.blend_type = "MULTIPLY"
            mix_t.inputs["Factor"].default_value = 0.55
            nt.links.new(color_out, mix_t.inputs["A"])
            mix_t.inputs["B"].default_value = (tint[0], tint[1], tint[2], 1.0)
            color_out = mix_t.outputs["Result"]
        nt.links.new(color_out, bsdf.inputs["Base Color"])

    if rough_p:
        r_n = _img_node(rough_p, non_color=True)
        if abs(rough_scale - 1.0) > 0.02:
            m_r = nt.nodes.new("ShaderNodeMath")
            m_r.operation = "MULTIPLY"
            m_r.use_clamp = True
            m_r.inputs[1].default_value = rough_scale
            nt.links.new(r_n.outputs["Color"], m_r.inputs[0])
            nt.links.new(m_r.outputs["Value"], bsdf.inputs["Roughness"])
        else:
            nt.links.new(r_n.outputs["Color"], bsdf.inputs["Roughness"])

    nor_out = None
    if nor_p:
        n_img = _img_node(nor_p, non_color=True)
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = normal_strength
        nt.links.new(n_img.outputs["Color"], nmap.inputs["Color"])
        nor_out = nmap.outputs["Normal"]

    if disp_p and bump_strength > 0.01:
        d_img = _img_node(disp_p, non_color=True)
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = 0.035
        nt.links.new(d_img.outputs["Color"], bump.inputs["Height"])
        if nor_out is not None:
            nt.links.new(nor_out, bump.inputs["Normal"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    elif nor_out is not None:
        nt.links.new(nor_out, bsdf.inputs["Normal"])

    return mat


def make_water_material(name: str = "RiverWaterCycles") -> bpy.types.Material:
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (0.04, 0.22, 0.28, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.06
    bsdf.inputs["IOR"].default_value = 1.333
    bsdf.inputs["Specular IOR Level"].default_value = 0.65
    bsdf.inputs["Coat Weight"].default_value = 0.55

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 18.0
    noise.inputs["Detail"].default_value = 6.0
    noise.inputs["Roughness"].default_value = 0.52
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.14
    bump.inputs["Distance"].default_value = 0.05
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_xray_fresnel_material(
    name: str = "CyclesXRayFresnel",
    color: tuple[float, float, float] = (0.04, 0.20, 0.50),
    rim_strength: float = 0.58,
) -> bpy.types.Material:
    """Studio v13.0 Deep-Navy Blueprint Fresnel X-Ray Glass Shader (low sat C90<=55, crisp navy silhouette!)."""
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mix = nt.nodes.new("ShaderNodeMixShader")
    trans = nt.nodes.new("ShaderNodeBsdfTransparent")
    trans.inputs["Color"].default_value = (0.18, 0.28, 0.44, 1.0)
    emis = nt.nodes.new("ShaderNodeEmission")
    emis.inputs["Color"].default_value = (color[0], color[1], color[2], 1.0)
    emis.inputs["Strength"].default_value = rim_strength
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.36
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.20
    ramp.color_ramp.elements[0].color = (0.05, 0.05, 0.05, 1.0)
    ramp.color_ramp.elements[1].position = 0.88
    ramp.color_ramp.elements[1].color = (0.62, 0.62, 0.62, 1.0)

    nt.links.new(lw.outputs["Facing"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], mix.inputs["Fac"])
    nt.links.new(trans.outputs["BSDF"], mix.inputs[1])
    nt.links.new(emis.outputs["Emission"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return mat


def make_wispy_dust_material(name: str = "CyclesWispyConcreteDust") -> bpy.types.Material:
    """Soft edge-faded wispy concrete dust plume (ZERO solid glossy marshmallow spheres!)."""
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mix = nt.nodes.new("ShaderNodeMixShader")
    trans = nt.nodes.new("ShaderNodeBsdfTransparent")
    diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
    diff.inputs["Color"].default_value = (0.76, 0.72, 0.66, 1.0)
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.50
    inv = nt.nodes.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 5.5
    noise.inputs["Detail"].default_value = 4.0
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul2 = nt.nodes.new("ShaderNodeMath")
    mul2.operation = "MULTIPLY"
    mul2.inputs[1].default_value = 0.36
    nt.links.new(lw.outputs["Facing"], inv.inputs[1])
    nt.links.new(inv.outputs["Value"], mul.inputs[0])
    nt.links.new(noise.outputs["Fac"], mul.inputs[1])
    nt.links.new(mul.outputs["Value"], mul2.inputs[0])
    nt.links.new(mul2.outputs["Value"], mix.inputs["Fac"])
    nt.links.new(trans.outputs["BSDF"], mix.inputs[1])
    nt.links.new(diff.outputs["BSDF"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return mat


def make_thermal_gradient_steel_material(name: str = "CyclesThermalGradientSteel") -> bpy.types.Material:
    """Studio v13.0 Steel I-Beam Heat Gradient: cool steel blue outer ends -> amber -> blazing red center!"""
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = 0.55
    bsdf.inputs["Roughness"].default_value = 0.32

    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ab = nt.nodes.new("ShaderNodeMath")
    ab.operation = "ABSOLUTE"
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.0
    mr.inputs["From Max"].default_value = 3.8
    mr.inputs["To Min"].default_value = 0.0
    mr.inputs["To Max"].default_value = 1.0
    cr = nt.nodes.new("ShaderNodeValToRGB")
    e0 = cr.color_ramp.elements[0]
    e0.position = 0.0
    e0.color = (0.95, 0.14, 0.04, 1.0)   # Hot red-orange compressed center
    e_mid = cr.color_ramp.elements.new(0.45)
    e_mid.color = (0.96, 0.62, 0.10, 1.0)  # Amber mid-span
    e1 = cr.color_ramp.elements[2]
    e1.position = 0.92
    e1.color = (0.14, 0.38, 0.78, 1.0)   # Cool steel blue end

    nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["X"], ab.inputs[0])
    nt.links.new(ab.outputs["Value"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], cr.inputs["Fac"])
    nt.links.new(cr.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(cr.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 0.85
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def create_shadow_proxy_actor(
    name: str,
    location: tuple[float, float, float] = (0.0, 0.0, 0.0),
    height_m: float = 1.62,
    parent_col: bpy.types.Collection | None = None,
) -> bpy.types.Object:
    """
    Studio v13.0 Invisible 3D Mannequin Shadow-Caster (`visible_camera=False, visible_shadow=True`):
    Casts REAL ray-traced diagonal ground shadows parallel to SunKey (ZERO edge-on billboard vanishing!).
    """
    root = bpy.data.objects.new(name, None)
    root.location = location
    (parent_col or bpy.context.scene.collection).objects.link(root)

    s = height_m / 1.62
    parts = [
        ("Head", "sphere", (0.0, 0.0, 1.32 * s), (0.24 * s, 0.24 * s, 0.22 * s)),
        ("Torso", "cyl", (0.0, 0.0, 0.84 * s), (0.19 * s, 0.16 * s, 0.54 * s)),
        ("LegL", "cyl", (-0.09 * s, 0.0, 0.30 * s), (0.048 * s, 0.048 * s, 0.60 * s)),
        ("LegR", "cyl", (0.09 * s, 0.0, 0.30 * s), (0.048 * s, 0.048 * s, 0.60 * s)),
    ]
    mat = bpy.data.materials.new(f"{name}_ShadowMat")
    for sub, kind, loc, sc in parts:
        if kind == "sphere":
            bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=1.0, location=loc)
        else:
            bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=1.0, depth=1.0, location=loc)
        o = bpy.context.active_object
        o.name = f"{name}_{sub}"
        o.scale = sc
        o.data.materials.append(mat)
        # INVISIBLE to camera & bounces, ONLY casts crisp Cycles shadow!
        o.visible_camera = False
        o.visible_diffuse = False
        o.visible_glossy = False
        o.visible_transmission = False
        o.visible_volume_scatter = False
        o.visible_shadow = True
        for uc in list(o.users_collection):
            uc.objects.unlink(o)
        (parent_col or bpy.context.scene.collection).objects.link(o)
        o.parent = root
    return root


def make_thermal_steel_material(name: str = "CyclesThermalSteel") -> bpy.types.Material:
    """Saturated molten red-orange thermal girder shader calibrated for Blender AgX filmic tone mapping!"""
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (0.94, 0.10, 0.01, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.35
    bsdf.inputs["Roughness"].default_value = 0.28
    bsdf.inputs["Emission Color"].default_value = (1.0, 0.14, 0.01, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 1.65
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_emissive_sign_material(name: str, image_path: Path, emit_strength: float = 0.35) -> bpy.types.Material:
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.42
    bsdf.inputs["Emission Strength"].default_value = emit_strength
    tex = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(str(image_path), check_existing=True)
    img.colorspace_settings.name = "sRGB"
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def _get_or_create_collection(name: str, parent: bpy.types.Collection | None = None, exclude_view_layer: bool = False) -> bpy.types.Collection:
    if name in bpy.data.collections:
        c = bpy.data.collections[name]
    else:
        c = bpy.data.collections.new(name)
        (parent or bpy.context.scene.collection).children.link(c)
    if exclude_view_layer:
        # Exclude from View Layer so originals never render at (0,0,0), while Collection Instances & GN render 100%!
        for vl in bpy.context.scene.view_layers:
            lc = vl.layer_collection.children.get(name)
            if lc is not None:
                lc.exclude = True
    return c


def import_photoreal_asset(
    asset_name: str,
    file_path: Path,
    target_height: float | None = None,
    target_length: float | None = None,
    rot_z_deg: float = 0.0,
    drop_mesh_substrings: tuple[str, ...] = ("bulb", "groundplane", "backdrop"),
    split_variants: bool = False,
) -> bpy.types.Collection:
    """
    Import a photorealistic `.glb`/`.gltf` ONCE into a reusable View-Layer-excluded Collection whose origin sits
    at bottom-center `(0, 0, Z_min=0)` at exact real-world metre dimensions!
    - Automatically strips embedded studio CAMERA / LIGHT objects & stray backdrop/bulb meshes!
    - When `split_variants=True` (for multi-variant Poly Haven sets like `grass_medium_01` or `rock_moss_set_01`),
      each child mesh is individually centered to `(0, 0, Z_min=0)` so Geometry Nodes can `Pick Instance` one crisp tuft/rock!
    """
    lib_root = _get_or_create_collection("_PhotorealAssetLib", exclude_view_layer=True)
    col_name = f"LIB_{asset_name}"
    if col_name in bpy.data.collections:
        return bpy.data.collections[col_name]

    col = bpy.data.collections.new(col_name)
    lib_root.children.link(col)

    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(file_path))
    imported = [o for o in bpy.data.objects if o not in before]

    # Strip embedded cameras, lights, and stray studio meshes (like TrafficCone's floating Bulb & GroundPlane!)
    cleaned: list[bpy.types.Object] = []
    for o in imported:
        lname = o.name.lower()
        is_stray = (o.type in ("CAMERA", "LIGHT")) or (
            o.type == "MESH" and any(sub in lname for sub in drop_mesh_substrings)
        )
        if is_stray:
            bpy.data.objects.remove(o, do_unlink=True)
            continue
        cleaned.append(o)

    bpy.context.view_layer.update()

    if split_variants:
        # Individual variant mode: bake world transform, normalize each mesh's bottom-center to (0,0,0), drop empties!
        meshes = [o for o in cleaned if o.type == "MESH"]
        for o in cleaned:
            if o.type != "MESH":
                bpy.data.objects.remove(o, do_unlink=True)
        for m_obj in meshes:
            mw = m_obj.matrix_world.copy()
            m_obj.parent = None
            m_obj.matrix_world = mw
            # Bake transform directly into mesh vertices & recenter to bottom-center!
            m_obj.data = m_obj.data.copy()
            m_obj.data.transform(mw)
            m_obj.matrix_world = Matrix.Identity(4)
            verts = [v.co for v in m_obj.data.vertices]
            if not verts:
                continue
            min_v = Vector((min(v.x for v in verts), min(v.y for v in verts), min(v.z for v in verts)))
            max_v = Vector((max(v.x for v in verts), max(v.y for v in verts), max(v.z for v in verts)))
            sz = max_v - min_v
            sf = (target_height / sz.z) if (target_height is not None and sz.z > 1e-4) else 1.0
            cx, cy, cz = 0.5 * (min_v.x + max_v.x), 0.5 * (min_v.y + max_v.y), min_v.z
            m_obj.data.transform(Matrix.Scale(sf, 4) @ Matrix.Translation((-cx, -cy, -cz)))
            for uc in list(m_obj.users_collection):
                uc.objects.unlink(m_obj)
            col.objects.link(m_obj)
        print(f"  [ASSET] {asset_name} (split_variants): {len(meshes)} individual normalized meshes @ h={target_height}m")
        return col

    # Create normalized root parent inside this library collection
    root = bpy.data.objects.new(f"{asset_name}_root", None)
    col.objects.link(root)

    for o in cleaned:
        for uc in list(o.users_collection):
            uc.objects.unlink(o)
        col.objects.link(o)
        if o.parent is None:
            o.parent = root

    bpy.context.view_layer.update()

    # Compute exact world-space bounding box of imported meshes
    min_v = Vector((1e9, 1e9, 1e9))
    max_v = Vector((-1e9, -1e9, -1e9))
    has_mesh = False
    for o in cleaned:
        if o.type != "MESH":
            continue
        has_mesh = True
        for corner in o.bound_box:
            wc = o.matrix_world @ Vector(corner)
            min_v.x = min(min_v.x, wc.x); min_v.y = min(min_v.y, wc.y); min_v.z = min(min_v.z, wc.z)
            max_v.x = max(max_v.x, wc.x); max_v.y = max(max_v.y, wc.y); max_v.z = max(max_v.z, wc.z)

    if has_mesh:
        size = max_v - min_v
        scale_f = 1.0
        if target_height is not None and size.z > 1e-4:
            scale_f = target_height / size.z
        elif target_length is not None and max(size.x, size.y) > 1e-4:
            scale_f = target_length / max(size.x, size.y)
        cx = 0.5 * (min_v.x + max_v.x)
        cy = 0.5 * (min_v.y + max_v.y)
        cz = min_v.z
        root.scale = (scale_f, scale_f, scale_f)
        root.rotation_euler = (0.0, 0.0, math.radians(rot_z_deg))
        # Shift root so bottom-center lands at exact (0, 0, 0) after rotation & scale!
        rot_m = Euler((0.0, 0.0, math.radians(rot_z_deg)), "XYZ").to_matrix()
        offset = rot_m @ Vector((-cx * scale_f, -cy * scale_f, -cz * scale_f))
        root.location = offset
        s_rot = rot_m @ Vector((size.x * scale_f, size.y * scale_f, size.z * scale_f))
        print(f"  [ASSET] {asset_name}: raw=({size.x:.2f},{size.y:.2f},{size.z:.2f}) -> final=({abs(s_rot.x):.2f},{abs(s_rot.y):.2f},{abs(s_rot.z):.2f})m")

    return col


def spawn_asset_instance(
    name: str,
    lib_col: bpy.types.Collection,
    location: tuple[float, float, float] = (0.0, 0.0, 0.0),
    rotation_deg: tuple[float, float, float] = (0.0, 0.0, 0.0),
    scale: float | tuple[float, float, float] = 1.0,
    parent_col: bpy.types.Collection | None = None,
) -> bpy.types.Object:
    """Spawn a zero-copy Collection Instance of a normalized photoreal asset at exact world coords."""
    inst = bpy.data.objects.new(name, None)
    inst.instance_type = "COLLECTION"
    inst.instance_collection = lib_col
    inst.location = location
    inst.rotation_euler = tuple(math.radians(a) for a in rotation_deg)
    inst.scale = (scale, scale, scale) if isinstance(scale, (int, float)) else scale
    (parent_col or bpy.context.scene.collection).objects.link(inst)
    return inst


def scatter_geometry_nodes(
    emitter_obj: bpy.types.Object,
    asset_col: bpy.types.Collection,
    name: str = "GN_NatureScatter",
    density: float = 2.8,
    min_dist: float = 0.45,
    scale_min: float = 0.72,
    scale_max: float = 1.38,
    seed: int = 42,
    pick_instance: bool = True,
) -> bpy.types.NodesModifier:
    """
    Native Blender 5.3 Geometry Nodes dense scatterer for thousands of real 3D grass tufts, ferns,
    and photogrammetry rocks/pebbles across terrain & roadside verges!
    When `pick_instance=True` (paired with `split_variants=True`), each Poisson point picks ONE individual
    plant/rock variant cleanly instead of duplicating a wide multi-asset strip!
    """
    mod = emitter_obj.modifiers.new(name=name, type="NODES")
    ng = bpy.data.node_groups.new(f"{name}_Tree", "GeometryNodeTree")
    ng.interface.new_socket(name="Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    ng.interface.new_socket(name="Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    mod.node_group = ng

    nt = ng.nodes
    lk = ng.links
    n_in = nt.new("NodeGroupInput")
    n_out = nt.new("NodeGroupOutput")
    n_join = nt.new("GeometryNodeJoinGeometry")
    n_dist = nt.new("GeometryNodeDistributePointsOnFaces")
    n_dist.distribute_method = "POISSON"
    n_dist.inputs["Distance Min"].default_value = min_dist
    n_dist.inputs["Density Max"].default_value = density
    n_dist.inputs["Seed"].default_value = seed

    n_col = nt.new("GeometryNodeCollectionInfo")
    n_col.inputs["Collection"].default_value = asset_col
    n_col.inputs["Separate Children"].default_value = pick_instance
    n_col.inputs["Reset Children"].default_value = pick_instance

    n_inst = nt.new("GeometryNodeInstanceOnPoints")
    n_inst.inputs["Pick Instance"].default_value = pick_instance
    n_rz = nt.new("FunctionNodeRandomValue")
    n_rz.data_type = "FLOAT"
    n_rz.inputs["Min"].default_value = 0.0
    n_rz.inputs["Max"].default_value = math.tau
    n_rz.inputs["Seed"].default_value = seed + 7

    n_comb = nt.new("ShaderNodeCombineXYZ")
    lk.new(n_rz.outputs["Value"], n_comb.inputs["Z"])

    n_sc = nt.new("FunctionNodeRandomValue")
    n_sc.data_type = "FLOAT"
    n_sc.inputs["Min"].default_value = scale_min
    n_sc.inputs["Max"].default_value = scale_max
    n_sc.inputs["Seed"].default_value = seed + 13

    n_scv = nt.new("ShaderNodeCombineXYZ")
    lk.new(n_sc.outputs["Value"], n_scv.inputs["X"])
    lk.new(n_sc.outputs["Value"], n_scv.inputs["Y"])
    lk.new(n_sc.outputs["Value"], n_scv.inputs["Z"])

    lk.new(n_in.outputs["Geometry"], n_dist.inputs["Mesh"])
    lk.new(n_dist.outputs["Points"], n_inst.inputs["Points"])
    lk.new(n_col.outputs["Instances"], n_inst.inputs["Instance"])
    lk.new(n_comb.outputs["Vector"], n_inst.inputs["Rotation"])
    lk.new(n_scv.outputs["Vector"], n_inst.inputs["Scale"])

    lk.new(n_in.outputs["Geometry"], n_join.inputs["Geometry"])
    lk.new(n_inst.outputs["Instances"], n_join.inputs["Geometry"])
    lk.new(n_join.outputs["Geometry"], n_out.inputs["Geometry"])
    return mod


def create_locked_track_sprite_actor(
    name: str,
    cam_obj: bpy.types.Object,
    height_m: float = 1.72,
    init_image_path: str | None = None,
    location: tuple[float, float, float] = (0.0, 0.0, 0.0),
    parent_col: bpy.types.Collection | None = None,
    use_locked_track: bool = True,
) -> dict:
    """
    Create a vertical 2.5D character Image Plane grounded strictly at Z=0 (`feet flush = 0.000m`)
    with Blender's exact `LOCKED_TRACK` constraint (`TRACK_NEGATIVE_Y`, `LOCK_Z`) so it ALWAYS faces
    the active camera smoothly across 360° orbits without EVER showing a paper-thin edge!
    """
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm = bmesh.new()
    hw = height_m * 0.5
    # Plane lies in XZ, bottom at z=0, top at z=height_m; face normal points along -Y (toward camera!)
    v0 = bm.verts.new((-hw, 0.0, 0.0))
    v1 = bm.verts.new((hw, 0.0, 0.0))
    v2 = bm.verts.new((hw, 0.0, height_m))
    v3 = bm.verts.new((-hw, 0.0, height_m))
    face = bm.faces.new((v0, v1, v2, v3))
    uv_layer = bm.loops.layers.uv.new("UVMap")
    uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    for loop, uv in zip(face.loops, uvs):
        loop[uv_layer].uv = uv
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    (parent_col or bpy.context.scene.collection).objects.link(obj)

    # User's Exact Rule #1: Blender `LOCKED_TRACK` Constraint pointing straight at active Camera while locking Z upright!
    if use_locked_track:
        con = obj.constraints.new(type="LOCKED_TRACK", name="FaceCamera_LockedTrack")
        con.target = cam_obj
        con.track_axis = "TRACK_NEGATIVE_Y"
        con.lock_axis = "LOCK_Z"

    # Photoreal-Integrated 2.5D Material: receives real Cycles sunlight/shadows AND casts alpha-cutout shadows!
    mat = bpy.data.materials.new(f"{name}_SpriteMat")
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.88
    bsdf.inputs["Specular IOR Level"].default_value = 0.06
    bsdf.inputs["Emission Strength"].default_value = 0.16  # Keeps white cartoon faces clean & vibrant in backlit angles!

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.name = "SpriteFlipMap"
    mp.vector_type = "POINT"
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.name = "SpriteTex"
    tex.extension = "CLIP"
    if init_image_path:
        img = bpy.data.images.load(init_image_path, check_existing=True)
        img.colorspace_settings.name = "sRGB"
        tex.image = img

    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    obj.data.materials.append(mat)
    return {"obj": obj, "mat": mat, "tex_node": tex, "map_node": mp}


def compute_multi_angle_bucket(
    actor_pos_xy: tuple[float, float],
    actor_facing_yaw_rad: float,
    cam_pos_xy: tuple[float, float],
) -> tuple[str, bool]:
    """
    User's Exact Rule #2: Multi-Angle Sprite Texture Swap!
    Computes exact signed angle between character's world facing vector (cos(yaw), sin(yaw))
    and vector from character to active camera:
      - |angle| < 35°      -> 'front'
      - 35° <= |angle| < 70°  -> 'three_quarter' (mirrored left/right)
      - 70° <= |angle| <= 120° -> 'side' (mirrored left/right)
      - |angle| > 120°     -> 'back'
    """
    dx = cam_pos_xy[0] - actor_pos_xy[0]
    dy = cam_pos_xy[1] - actor_pos_xy[1]
    if dx * dx + dy * dy < 1e-6:
        return "front", False
    cam_ang = math.atan2(dy, dx)
    diff = (cam_ang - actor_facing_yaw_rad + math.pi) % math.tau - math.pi
    deg = math.degrees(diff)
    adeg = abs(deg)
    if adeg > 120.0:
        return "back", False
    # Sprite `side` & `three_quarter` are drawn facing screen-right (+X);
    # when deg < 0, character facing points to camera's RIGHT -> flip_x=False; when deg > 0 -> camera's LEFT -> flip_x=True!
    if adeg >= 70.0:
        return "side", deg > 0.0
    if adeg >= 35.0:
        return "three_quarter", deg > 0.0
    return "front", False


def swap_sprite_image(actor_handle: dict, image_path: str, flip_x: bool = False) -> None:
    """Swap a Locked-Track sprite actor's active RGBA texture and horizontal mirror cleanly."""
    tex_node = actor_handle["tex_node"]
    map_node = actor_handle["map_node"]
    img = bpy.data.images.load(image_path, check_existing=True)
    img.colorspace_settings.name = "sRGB"
    if tex_node.image != img:
        tex_node.image = img
    if flip_x:
        map_node.inputs["Scale"].default_value = (-1.0, 1.0, 1.0)
        map_node.inputs["Location"].default_value = (1.0, 0.0, 0.0)
    else:
        map_node.inputs["Scale"].default_value = (1.0, 1.0, 1.0)
        map_node.inputs["Location"].default_value = (0.0, 0.0, 0.0)


def find_hero_asset(sketchfab_slug: str, fallback_path: Path) -> Path:
    """
    Studio v12.0 Poly Haven (Surfaces/HDRI) + Sketchfab (Hero `.glb`/`.gltf`) Resolver:
    Automatically checks `public/photoreal_assets/sketchfab/<slug>/` for user/API-downloaded
    Sketchfab `.glb`/`.gltf` Hero Assets first, cleanly falling back to verified local catalog `.glb`!
    """
    sf_dir = PHOTOREAL_ROOT / "sketchfab" / sketchfab_slug
    if sf_dir.exists():
        for ext in ("*.glb", "*.gltf"):
            hits = sorted(sf_dir.rglob(ext))
            if hits:
                return hits[0]
    sf_single = PHOTOREAL_ROOT / "sketchfab" / f"{sketchfab_slug}.glb"
    if sf_single.exists():
        return sf_single
    return fallback_path


def create_hybrid_atlas_actor(
    name: str,
    cam_obj: bpy.types.Object,
    col_idx: int,
    row_from_bottom: int,
    atlas_cols: int = 5,
    atlas_rows: int = 2,
    cell_size_m: float = 2.36,
    foot_offset_m: float = 0.14,
    location: tuple[float, float, float] = (0.0, 0.0, 0.0),
    parent_col: bpy.types.Collection | None = None,
    use_locked_track: bool = True,
    scale_mult: float = 1.0,
    top_trim_frac: float = 0.0,
) -> dict:
    """
    Studio v12.0 HYBRID THREE.JS 30 FPS ACTOR -> BLENDER CYCLES OPTIX `LOCKED_TRACK` PLANE!
    Maps UV strictly to tile `(col_idx, row_from_bottom)` of the live per-frame Three.js 5x2 RGBA Atlas,
    placing the exact Three.js foot line (`v = foot_offset_m / cell_size_m`) at `Z = 0.000000 m`!
    """
    mesh = bpy.data.meshes.new(f"{name}_HybridMesh")
    bm = bmesh.new()
    s = cell_size_m * scale_mult
    hw = s * 0.5
    z0 = -foot_offset_m * scale_mult
    z1 = z0 + s * (1.0 - top_trim_frac)
    v0 = bm.verts.new((-hw, 0.0, z0))
    v1 = bm.verts.new((hw, 0.0, z0))
    v2 = bm.verts.new((hw, 0.0, z1))
    v3 = bm.verts.new((-hw, 0.0, z1))
    face = bm.faces.new((v0, v1, v2, v3))
    uv_layer = bm.loops.layers.uv.new("UVMap")
    eps = 0.0025
    u0 = col_idx / float(atlas_cols) + eps
    u1 = (col_idx + 1) / float(atlas_cols) - eps
    v_bot = row_from_bottom / float(atlas_rows) + eps
    v_top = (row_from_bottom + 1) / float(atlas_rows) - max(eps, top_trim_frac / float(atlas_rows))
    for loop, uv in zip(face.loops, [(u0, v_bot), (u1, v_bot), (u1, v_top), (u0, v_top)]):
        loop[uv_layer].uv = uv
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    (parent_col or bpy.context.scene.collection).objects.link(obj)

    if use_locked_track:
        con = obj.constraints.new(type="LOCKED_TRACK", name="FaceCamera_LockedTrack")
        con.target = cam_obj
        con.track_axis = "TRACK_NEGATIVE_Y"
        con.lock_axis = "LOCK_Z"

    mat = bpy.data.materials.new(f"{name}_HybridMat")
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.90
    bsdf.inputs["Specular IOR Level"].default_value = 0.04
    bsdf.inputs["Emission Strength"].default_value = 0.22

    tc = nt.nodes.new("ShaderNodeTexCoord")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.name = "HybridAtlasTex"
    tex.extension = "CLIP"
    nt.links.new(tc.outputs["UV"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    obj.data.materials.append(mat)
    return {"obj": obj, "mat": mat, "tex_node": tex}


def swap_hybrid_atlas_frame(actor_handles: list[dict], atlas_png: Path, prev_img_ref: list) -> None:
    """Swap ONE single 2560x1024 Three.js RGBA Atlas frame across ALL 10 Blender Cycles `LOCKED_TRACK` actors!"""
    img = bpy.data.images.load(str(atlas_png), check_existing=True)
    img.colorspace_settings.name = "sRGB"
    img.alpha_mode = "STRAIGHT"
    for h in actor_handles:
        h["tex_node"].image = img
    # Keep RAM clean during 1,428-frame animation renders by dropping old single-frame atlas images!
    if prev_img_ref and prev_img_ref[0] is not None and prev_img_ref[0] != img:
        old = prev_img_ref[0]
        if old.users == 0:
            bpy.data.images.remove(old)
    if prev_img_ref:
        prev_img_ref[0] = img
    else:
        prev_img_ref.append(img)


def load_words_speaking_checker(words_json: Path, fps: int = 30) -> Callable[[int], str]:
    """Return a deterministic mouth-viseme lookup `mouth_at(frame)` driven by audio/words.json!"""
    words = json.loads(words_json.read_text(encoding="utf-8")) if words_json.exists() else []
    def mouth_at(frame: int) -> str:
        t = frame / float(fps)
        for w in words:
            if float(w["a"]) <= t <= float(w["b"]):
                txt = str(w["w"]).lower()
                if any(v in txt for v in ("o", "u")):
                    return "talk_o"
                return "talk_a"
        return "smile"
    return mouth_at
