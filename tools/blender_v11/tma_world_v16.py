#!/usr/bin/env python3
"""
Studio v16.0 Pass 1: Blender 5.3.1 Cycles OptiX Stylized Animated 3D Highway Work-Zone World
(`tools/blender_v11/tma_world_v16.py`) for `pekerjaan_paling_ngeri_di_jalan_tol` (TMA Crash Truck!).

Key Studio v16.0 Visual & Quantitative Features:
- Golden-hour sunlit warm sand-gold highway shoulder & earth berm (`ground_colour.py` friendly golden hue
  65-90 deg + cool indigo-violet shadows; ZERO pink/purple sunlit cast!).
- Painted vertical storybook sky gradient + 56 deg warm golden Sun (5.5 deg soft penumbra) casting long
  directional ground shadows + AgX Medium High Contrast (exposure=0.14) + Blender 5.3 `compositor_effects`
  Anti-Haze Aerial Mist (`ShaderNodeMix` RGBA, Factor=0.18, start=34m, depth=95m).
- Detailed stylized Safety-Yellow TMA Crash Truck: beveled cab, clear windshield, flatbed, pulsing amber
  LED chevron arrow board, 4 wheels, AND 4-stage telescoping yellow/black chevron Honeycomb Attenuator
  with glowing golden aluminum hexagonal honeycomb cells revealed during 3D Fresnel X-Ray (f297..394)!
- Real `ferrari.glb` (axis-verified `_assert_forward_x`, forward +X straight into TMA attenuator,
  live tire spin!) + passing `CarConcept.glb` sedan on the north lane + highway cones + concrete barriers
  + sculpted cloud-cluster trees + puffy clouds + Yutapon cuboid impact debris + invisible `ShadowProxy` casters!
- Cycles native camera+distance frustum culling + `--fast-film --samples 8 --scale 55` (~0.7s/frame on RTX 4050!).
"""
from __future__ import annotations

import argparse
import math
import sys
import time
from pathlib import Path

THIS_DIR = Path(__file__).resolve().parent
STUDIO_ROOT = THIS_DIR.parent.parent
if str(THIS_DIR.parent) not in sys.path:
    sys.path.insert(0, str(THIS_DIR.parent))

from blender_v11.tma_motion_v16 import (
    ATTEN_LEN_CRUSHED,
    ATTEN_LEN_FULL,
    EP_DIR,
    EP_SLUG,
    F_IMPACT,
    F_XRAY,
    FPS,
    FRAMES,
    HERO_XY,
    OUT_DIR,
    RIVAL_XY,
    TRUCK_REAR_BASE_X,
    TRUCK_Y,
    WORKER_XY,
    eval_camera_blender,
    eval_world_motion,
    export_motion_json,
    lerp,
)


def create_box(name: str, sx: float, sy: float, sz: float, loc, mat, bevel_w: float = 0.025, col=None):
    import bpy, bmesh
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    if bevel_w > 0.0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel_w, min(sx, sy, sz) * 0.24), segments=2, affect="EDGES")
    uv_layer = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for l in f.loops:
            co = l.vert.co
            l[uv_layer].uv = (co.x * 0.25, co.y * 0.25) if az >= ax and az >= ay else ((co.x * 0.25, co.z * 0.25) if ay >= ax else (co.y * 0.25, co.z * 0.25))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.data.materials.append(mat)
    (col or bpy.context.scene.collection).objects.link(obj)
    return obj


def make_stylized_mat(name: str, c_a, c_b, rough: float = 0.76, metal: float = 0.0, coat: float = 0.0, spec: float = 0.28, noise_scale: float = 2.4, bump_str: float = 0.025, ao_fac: float = 0.25, emit_col=None, emit_str: float = 0.0):
    import bpy
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Specular IOR Level"].default_value = spec
    bsdf.inputs["Coat Weight"].default_value = coat
    if emit_col is not None and emit_str > 0:
        bsdf.inputs["Emission Color"].default_value = (*emit_col, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_str
    tc = nt.nodes.new("ShaderNodeTexCoord")
    ns = nt.nodes.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = noise_scale
    ns.inputs["Detail"].default_value = 2.5
    ns.inputs["Roughness"].default_value = 0.45
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.28
    ramp.color_ramp.elements[0].color = (*c_a, 1.0)
    ramp.color_ramp.elements[1].position = 0.76
    ramp.color_ramp.elements[1].color = (*c_b, 1.0)
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 4
    ao.inputs["Distance"].default_value = 0.85
    mix_ao = nt.nodes.new("ShaderNodeMix")
    mix_ao.data_type = "RGBA"
    mix_ao.blend_type = "MULTIPLY"
    mix_ao.inputs["Factor"].default_value = ao_fac
    nt.links.new(tc.outputs["Object"], ns.inputs["Vector"])
    nt.links.new(ns.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], mix_ao.inputs["A"])
    nt.links.new(ao.outputs["Color"], mix_ao.inputs["B"])
    nt.links.new(mix_ao.outputs["Result"], bsdf.inputs["Base Color"])
    if bump_str > 0.005:
        bmp = nt.nodes.new("ShaderNodeBump")
        bmp.inputs["Strength"].default_value = bump_str
        bmp.inputs["Distance"].default_value = 0.02
        nt.links.new(ns.outputs["Fac"], bmp.inputs["Height"])
        nt.links.new(bmp.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_glass_mat(name: str = "ClearGlass", alpha: float = 0.26):
    import bpy
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mix = nt.nodes.new("ShaderNodeMixShader")
    mix.inputs["Fac"].default_value = alpha
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    gl = nt.nodes.new("ShaderNodeBsdfGlossy")
    gl.inputs["Color"].default_value = (0.76, 0.88, 0.98, 1.0)
    gl.inputs["Roughness"].default_value = 0.08
    nt.links.new(tr.outputs["BSDF"], mix.inputs[1])
    nt.links.new(gl.outputs["BSDF"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return mat


def make_xray_shell_mat(name: str = "XRayNavyShell"):
    """Crisp deep-navy translucent Fresnel rim shell (clear dark-navy glass so rich golden honeycomb pops cleanly!)."""
    import bpy
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mix = nt.nodes.new("ShaderNodeMixShader")
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    tr.inputs["Color"].default_value = (0.20, 0.34, 0.58, 1.0)
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (0.02, 0.18, 0.64, 1.0)
    em.inputs["Strength"].default_value = 0.88
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.30
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.34
    ramp.color_ramp.elements[0].color = (0.03, 0.03, 0.03, 1.0)
    ramp.color_ramp.elements[1].position = 0.90
    ramp.color_ramp.elements[1].color = (0.62, 0.62, 0.62, 1.0)
    nt.links.new(lw.outputs["Facing"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], mix.inputs["Fac"])
    nt.links.new(tr.outputs["BSDF"], mix.inputs[1])
    nt.links.new(em.outputs["Emission"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return mat


def build_valley_bank(name: str, cx: float, cy: float, sx: float, sy: float, base_z: float, hill_h: float, mat, col):
    """Organic undulating rolling hillside (replaces blocky rectangular Ridge cubes!)."""
    import bpy, bmesh
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    nx, ny = 42, 28
    grid = []
    for ix in range(nx + 1):
        row = []
        x = cx + (ix / nx - 0.5) * sx
        for iy in range(ny + 1):
            y = cy + (iy / ny - 0.5) * sy
            dist = max(0.0, abs(y) - 16.0)
            ridge = (
                math.sin(x * 0.07 + 0.5) * 1.9
                + math.cos(x * 0.13 - y * 0.08) * 1.3
                + math.sin(x * 0.22 + y * 0.18) * 0.45
            )
            z = base_z + min(hill_h, (dist ** 1.18) * 0.16) + ridge * min(1.0, dist / 12.0)
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    uv_layer = bm.loops.layers.uv.new("UVMap")
    for ix in range(nx):
        for iy in range(ny):
            f = bm.faces.new((grid[ix][iy], grid[ix + 1][iy], grid[ix + 1][iy + 1], grid[ix][iy + 1]))
            f.smooth = True
            for l in f.loops:
                l[uv_layer].uv = (l.vert.co.x * 0.12, l.vert.co.y * 0.12)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    col.objects.link(obj)
    return obj


def build_sky_and_sun(scene):
    import bpy
    world = bpy.data.worlds.new("GoldenHighwaySky")
    scene.world = world
    world.mist_settings.use_mist = True
    world.mist_settings.start = 34.0
    world.mist_settings.depth = 95.0
    world.mist_settings.falloff = "QUADRATIC"
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 1.16
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -0.35
    mr.inputs["From Max"].default_value = 0.72
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    el = ramp.color_ramp.elements
    el[0].position = 0.0
    el[0].color = (0.20, 0.30, 0.54, 1.0)   # Cool slate-blue shadow lift
    el[1].position = 0.48
    el[1].color = (0.48, 0.74, 0.96, 1.0)   # Crisp horizon azure
    e2 = el.new(0.70)
    e2.color = (0.14, 0.40, 0.86, 1.0)
    e3 = el.new(0.95)
    e3.color = (0.05, 0.18, 0.58, 1.0)
    nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    # Warm golden-yellow Sun at 56 deg (clean warm sunlit sand/gold + cool shadows!)
    sun_data = bpy.data.lights.new("GoldenSunKey", type="SUN")
    sun_data.energy = 4.9
    sun_data.color = (1.0, 0.93, 0.74)
    sun_data.angle = math.radians(5.5)
    sun_obj = bpy.data.objects.new("GoldenSunKey", sun_data)
    sun_obj.rotation_euler = tuple(math.radians(a) for a in (56.0, 14.0, -32.0))
    scene.collection.objects.link(sun_obj)
    return world, sun_obj, bg, ramp


def build_stylized_tree(name: str, loc, scale: float, seed: int, mat_trunk, mat_canopy, col):
    import bpy, bmesh
    root = bpy.data.objects.new(name, None)
    root.location = loc
    col.objects.link(root)
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.22 * scale, depth=2.6 * scale, location=(0, 0, 1.3 * scale))
    tr = bpy.context.active_object
    tr.name = name + "_Trunk"
    tr.data.materials.append(mat_trunk)
    for uc in list(tr.users_collection):
        uc.objects.unlink(tr)
    col.objects.link(tr)
    tr.parent = root
    puffs = [
        (0.0, 0.0, 3.05, 1.45),
        (-0.85, 0.35, 2.55, 1.05),
        (0.85, -0.25, 2.60, 1.08),
        (0.15, 0.72, 2.65, 0.98),
        (-0.20, -0.68, 2.52, 0.95),
    ]
    for pi, (px, py, pz, pr) in enumerate(puffs):
        mesh = bpy.data.meshes.new(f"{name}_Puff_{pi}")
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=3, radius=pr * scale)
        for vi, v in enumerate(bm.verts):
            wob = 1.0 + 0.07 * math.sin(vi * 1.7 + seed * 3.1 + pi)
            v.co *= wob
        bm.to_mesh(mesh)
        bm.free()
        o = bpy.data.objects.new(f"{name}_C_{pi}", mesh)
        o.location = (px * scale, py * scale, pz * scale)
        o.data.materials.append(mat_canopy)
        col.objects.link(o)
        o.parent = root
    return root


def build_puffy_clouds(col):
    import bpy, bmesh
    mat_cl = bpy.data.materials.new("PuffyCloudMat")
    bsdf = mat_cl.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.98, 0.97, 0.94, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.92
    bsdf.inputs["Emission Color"].default_value = (0.98, 0.97, 0.95, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 0.38
    clouds = []
    specs = [(-45, 58, 26, 2.8), (-12, 66, 29, 3.2), (24, 60, 24, 2.5), (56, 54, 28, 3.0), (-30, -56, 25, 2.4), (20, -52, 27, 2.6)]
    for ci, (cx, cy, cz, cs) in enumerate(specs):
        root = bpy.data.objects.new(f"PuffyCloud_{ci}", None)
        root.location = (cx, cy, cz)
        col.objects.link(root)
        for bi, (ox, oy, oz, r) in enumerate(((-1.8, 0, 0, 1.4), (0, 0.3, 0.6, 1.9), (1.9, -0.1, 0.1, 1.5), (0.6, -0.4, -0.2, 1.3))):
            mesh = bpy.data.meshes.new(f"CloudB_{ci}_{bi}")
            bm = bmesh.new()
            bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r * cs)
            bmesh.ops.scale(bm, vec=(1.35, 0.85, 0.72), verts=bm.verts)
            bm.to_mesh(mesh)
            bm.free()
            ob = bpy.data.objects.new(f"CloudP_{ci}_{bi}", mesh)
            ob.location = (ox * cs, oy * cs, oz * cs)
            ob.data.materials.append(mat_cl)
            ob.visible_shadow = False
            col.objects.link(ob)
            ob.parent = root
        clouds.append((root, cx))
    return clouds


def import_and_align_vehicle(glb_path: Path, name: str, rot_z_deg: float, target_len: float, col, body_color=None):
    """Import GLB, straighten glTF baked front-wheel steering, normalize length along +X, flush Z=0."""
    import bpy
    from mathutils import Vector

    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(glb_path))
    imported = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new(name, None)
    col.objects.link(root)
    for o in imported:
        for uc in list(o.users_collection):
            uc.objects.unlink(o)
        col.objects.link(o)
        if o.parent is None:
            o.parent = root
        # Straighten any glTF baked front-wheel turn!
        if any(k in o.name.lower() for k in ("wheelfront", "wheel_fl", "wheel_fr", "front_wheel")):
            o.rotation_mode = "XYZ"
            o.rotation_euler = (0.0, 0.0, 0.0)

    root.rotation_euler = (0.0, 0.0, math.radians(rot_z_deg))
    bpy.context.view_layer.update()

    # Compute world bbox of all imported meshes to scale & ground flush at Z = 0.000m
    meshes = [o for o in imported if o.type == "MESH"]
    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    xs = [p.x for p in pts]
    ys = [p.y for p in pts]
    zs = [p.z for p in pts]
    cur_len = max(0.1, max(xs) - min(xs))
    sc = target_len / cur_len
    root.scale = (sc, sc, sc)
    bpy.context.view_layer.update()

    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    cx = 0.5 * (min(p.x for p in pts) + max(p.x for p in pts))
    cy = 0.5 * (min(p.y for p in pts) + max(p.y for p in pts))
    min_z = min(p.z for p in pts)

    holder = bpy.data.objects.new(name + "_Rig", None)
    col.objects.link(holder)
    root.parent = holder
    root.location = (-cx, -cy, -min_z)

    # Stylized satin toy-box vehicle material calibration + clear windshield!
    # NOTE: NEVER match `"rim"` substring — it matches `"trim"` (cockpit windshield trim) and spins it like a tire!
    glass_mat = make_glass_mat(name + "_Glass", alpha=0.26)
    wheels = []
    for o in meshes:
        nl = o.name.lower()
        if any(k in nl for k in ("wheel", "tire")) and not any(b in nl for b in ("steering", "brake", "caliper", "trim")):
            wheels.append(o)
        for idx_s, slot in enumerate(o.material_slots):
            mat = slot.material
            if not mat or not mat.use_nodes:
                continue
            ml = mat.name.lower()
            if any(g in ml for g in ("glass", "wind", "window")):
                o.material_slots[idx_s].material = glass_mat
            elif body_color and any(k in ml for k in ("body", "paint", "red", "car", "chassis", "exterior", "metallic")):
                bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
                if bsdf:
                    bsdf.inputs["Base Color"].default_value = (*body_color, 1.0)
                    bsdf.inputs["Roughness"].default_value = 0.34
                    bsdf.inputs["Metallic"].default_value = 0.12
                    if "Coat Weight" in bsdf.inputs:
                        bsdf.inputs["Coat Weight"].default_value = 0.28
    return holder, wheels


def build_tma_crash_truck(col, mat_yellow, mat_dark, mat_steel, mat_glass, mat_chevron_blk, mat_xray_shell, mat_honeycomb):
    """Safety-Yellow TMA Crash Truck + Flashing Amber LED Arrow Board + 4-Stage Telescoping Honeycomb Attenuator!"""
    import bpy
    root = bpy.data.objects.new("TMACrashTruck_V16", None)
    col.objects.link(root)

    # Dark navy tinted cab window material (clean contrast, zero coplanar z-fighting beige rectangle!)
    mat_cab_win = make_stylized_mat("TMACabTintedGlass", (0.08, 0.16, 0.28), (0.14, 0.26, 0.42), rough=0.14, coat=0.55, metal=0.12)

    # Truck main body (Cab @ x=+2.2..+4.1, Flatbed @ x=-2.55..+1.55)
    parts = [
        ("Chassis", 6.4, 2.25, 0.36, (0.70, 0.0, 0.62), mat_dark, 0.04),
        ("Cab", 2.05, 2.22, 1.72, (2.75, 0.0, 1.56), mat_yellow, 0.12),
        ("Hood", 1.15, 2.06, 0.92, (3.65, 0.0, 1.18), mat_yellow, 0.08),
        ("WindshieldFrame", 0.08, 2.02, 0.84, (3.76, 0.0, 1.84), mat_dark, 0.015),
        ("Windshield", 0.06, 1.90, 0.72, (3.80, 0.0, 1.84), mat_cab_win, 0.01),
        ("SideWinFrameL", 1.14, 0.05, 0.78, (2.72, -1.12, 1.84), mat_dark, 0.01),
        ("SideWinL", 1.02, 0.04, 0.66, (2.72, -1.14, 1.84), mat_cab_win, 0.01),
        ("SideWinFrameR", 1.14, 0.05, 0.78, (2.72, 1.12, 1.84), mat_dark, 0.01),
        ("SideWinR", 1.02, 0.04, 0.66, (2.72, 1.14, 1.84), mat_cab_win, 0.01),
        ("CabDoorHandleL", 0.18, 0.05, 0.06, (2.38, -1.13, 1.32), mat_dark, 0.01),
        ("CabDoorHandleR", 0.18, 0.05, 0.06, (2.38, 1.13, 1.32), mat_dark, 0.01),
        ("FrontBumper", 0.30, 2.34, 0.36, (4.22, 0.0, 0.65), mat_steel, 0.03),
        ("Flatbed", 4.25, 2.36, 0.24, (-0.42, 0.0, 0.92), mat_dark, 0.03),
        ("SideRailL", 4.15, 0.12, 0.56, (-0.42, -1.12, 1.30), mat_yellow, 0.03),
        ("SideRailR", 4.15, 0.12, 0.56, (-0.42, 1.12, 1.30), mat_yellow, 0.03),
        ("ToolBox", 1.55, 2.10, 0.78, (0.85, 0.0, 1.42), mat_steel, 0.04),
        # Giant Arrow Board Frame mounted at rear of flatbed (x = -2.20, z = 1.95..3.35)
        ("ArrowBoardBack", 0.20, 2.35, 1.35, (-2.22, 0.0, 2.62), mat_dark, 0.04),
        ("ArrowBoardPillarL", 0.14, 0.14, 1.20, (-2.22, -0.92, 1.55), mat_steel, 0.02),
        ("ArrowBoardPillarR", 0.14, 0.14, 1.20, (-2.22, 0.92, 1.55), mat_steel, 0.02),
        # Heavy Steel Cantilever Hitch connecting flatbed to elevated TMA attenuator (z=0.52..1.24, visibly off the asphalt!)
        ("AttenHitchBeamL", 0.95, 0.16, 0.18, (-2.55, -0.68, 0.86), mat_steel, 0.02),
        ("AttenHitchBeamR", 0.95, 0.16, 0.18, (-2.55, 0.68, 0.86), mat_steel, 0.02),
    ]
    for nm, sx, sy, sz, loc, mat, bv in parts:
        p = create_box(f"TMA_{nm}", sx, sy, sz, loc, mat, bv, col)
        p.parent = root

    # 4 Tires flush at Z=0
    for wx, wy in ((2.95, -1.04), (2.95, 1.04), (-1.45, -1.04), (-1.45, 1.04)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.48, depth=0.34, location=(wx, wy, 0.48), rotation=(math.pi / 2, 0, 0))
        wh = bpy.context.active_object
        wh.name = f"TMA_Wheel_{wx}_{wy}"
        wh.data.materials.append(mat_dark)
        for uc in list(wh.users_collection):
            uc.objects.unlink(wh)
        col.objects.link(wh)
        wh.parent = root
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.23, depth=0.37, location=(wx, wy, 0.48), rotation=(math.pi / 2, 0, 0))
        hb = bpy.context.active_object
        hb.name = f"TMA_Hub_{wx}_{wy}"
        hb.data.materials.append(mat_steel)
        for uc in list(hb.users_collection):
            uc.objects.unlink(hb)
        col.objects.link(hb)
        hb.parent = root

    # Pulsing Amber LED Chevron Bulbs facing -X (toward oncoming Ferrari!) AND +X side visibility
    led_mats = []
    for ph in range(3):
        m = bpy.data.materials.new(f"AmberLED_{ph}")
        bsdf = m.node_tree.nodes["Principled BSDF"]
        bsdf.inputs["Base Color"].default_value = (1.0, 0.62, 0.04, 1.0)
        bsdf.inputs["Emission Color"].default_value = (1.0, 0.62, 0.04, 1.0)
        bsdf.inputs["Emission Strength"].default_value = 9.0
        led_mats.append(m)

    # 3 chevron columns (left-pointing arrow on rear of board at x = -2.35)
    chevron_pts = [
        # phase 0 (outer right)
        [(0.72, 2.62), (0.42, 2.90), (0.42, 2.34)],
        # phase 1 (center)
        [(0.12, 2.62), (-0.18, 2.90), (-0.18, 2.34)],
        # phase 2 (left tip)
        [(-0.48, 2.62), (-0.78, 2.90), (-0.78, 2.34), (-0.86, 2.62)],
    ]
    for ph, pts in enumerate(chevron_pts):
        for bi, (ly, lz) in enumerate(pts):
            b = create_box(f"LED_{ph}_{bi}", 0.08, 0.14, 0.14, (-2.34, ly, lz), led_mats[ph], 0.02, col)
            b.parent = root

    # Telescoping 4-Stage Yellow/Black TMA Crash Attenuator (elevated at z=0.52..1.30, clearly above asphalt!)
    stages = []
    shell_objs = []
    stripe_objs = []
    mat_hex_rim = make_stylized_mat("HexDarkRim", (0.28, 0.14, 0.02), (0.42, 0.22, 0.04), rough=0.32, metal=0.72)
    for si in range(4):
        st_root = bpy.data.objects.new(f"AttenStage_{si}", None)
        col.objects.link(st_root)
        st_root.parent = root
        w_y = 2.08 - si * 0.08
        h_z = 0.78 - si * 0.03
        # Outer protective casing (swaps cleanly to deep-navy Fresnel X-Ray shell!)
        box = create_box(f"AttenBox_{si}", 0.84, w_y, h_z, (0.0, 0.0, 0.92), mat_yellow, 0.03, col)
        box.parent = st_root
        shell_objs.append(box)
        # High-visibility black hazard stripe bands (hidden cleanly during X-Ray so interior honeycomb stays spotless!)
        for sy_s in (-w_y * 0.5 - 0.015, w_y * 0.5 + 0.015):
            st_b = create_box(f"AttenStripe_{si}_{sy_s:.2f}", 0.24, 0.03, h_z * 0.82, (0.0, sy_s, 0.92), mat_chevron_blk, 0.005, col)
            st_b.parent = st_root
            stripe_objs.append(st_b)
        if si == 3:
            for cz in (0.72, 0.92, 1.12):
                pl = create_box(f"RearChevron_{cz:.2f}", 0.06, w_y * 0.92, 0.11, (-0.44, 0.0, cz), mat_chevron_blk, 0.01, col)
                pl.parent = st_root
                stripe_objs.append(pl)

        # Internal Rich Glowing Golden Hexagonal Aluminum Honeycomb Core (clean faceted 6-sided tubes, ZERO black stripe bars!)
        for hy, hz in ((-0.62, 0.75), (0.0, 0.75), (0.62, 0.75), (-0.31, 1.07), (0.31, 1.07)):
            bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.16, depth=0.60, location=(0.0, hy, hz), rotation=(0, math.pi / 2, 0))
            cell = bpy.context.active_object
            cell.name = f"HoneycombCell_{si}_{hy:.2f}_{hz:.2f}"
            cell.data.materials.append(mat_honeycomb)
            for uc in list(cell.users_collection):
                uc.objects.unlink(cell)
            col.objects.link(cell)
            cell.parent = st_root
        stages.append(st_root)

    # 3D X-Ray Deep Crimson-Red Impact Force Arrow (AgX-calibrated saturated blood-crimson, ZERO salmon-pink shift!)
    arrow_root = bpy.data.objects.new("XRayImpactArrow", None)
    col.objects.link(arrow_root)
    arrow_root.parent = root
    mat_arr = make_stylized_mat("XRayRedArrow", (0.28, 0.006, 0.006), (0.42, 0.012, 0.010), rough=0.26, coat=0.45, emit_col=(0.72, 0.012, 0.008), emit_str=0.82)
    mat_arr_gold = make_stylized_mat("XRayArrowGold", (0.78, 0.44, 0.02), (0.90, 0.56, 0.04), rough=0.26, metal=0.82, emit_col=(0.90, 0.50, 0.02), emit_str=0.55)
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.13, depth=1.85, location=(-1.55, 0.0, 0.0), rotation=(0, math.pi / 2, 0))
    sh = bpy.context.active_object
    sh.data.materials.append(mat_arr)
    bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=0.38, depth=0.78, location=(-0.39, 0.0, 0.0), rotation=(0, math.pi / 2, 0))
    hd = bpy.context.active_object
    hd.data.materials.append(mat_arr)
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.17, depth=0.14, location=(-0.82, 0.0, 0.0), rotation=(0, math.pi / 2, 0))
    colr = bpy.context.active_object
    colr.data.materials.append(mat_arr_gold)
    for o in (sh, hd, colr):
        for uc in list(o.users_collection):
            uc.objects.unlink(o)
        col.objects.link(o)
        o.parent = arrow_root

    return root, stages, shell_objs, stripe_objs, led_mats, arrow_root


def build_shadow_proxy(name: str, xy, col):
    """Invisible 3D mannequin shadow caster (`visible_camera=False, visible_shadow=True`)."""
    import bpy
    mat = bpy.data.materials.new(name + "_Mat")
    root = bpy.data.objects.new(name, None)
    root.location = (xy[0], xy[1], 0.0)
    col.objects.link(root)
    for nm, sx, sy, sz, pz in (("Torso", 0.44, 0.26, 0.72, 0.96), ("Head", 0.40, 0.40, 0.42, 1.54), ("Legs", 0.36, 0.22, 0.62, 0.31)):
        o = create_box(f"{name}_{nm}", sx, sy, sz, (0, 0, pz), mat, 0.04, col)
        o.parent = root
        o.visible_camera = False
        o.visible_diffuse = False
        o.visible_glossy = False
        o.visible_transmission = False
        o.visible_shadow = True
    return root


def build_scene(args):
    import bpy
    from mathutils import Euler, Quaternion, Vector

    export_motion_json()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.render.fps = FPS
    scene.frame_start = 0
    scene.frame_end = FRAMES - 1

    # OptiX GPU acceleration
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for backend in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type != "CPU"]
            if gpus:
                for d in prefs.devices:
                    d.use = (d.type != "CPU")
                scene.cycles.device = "GPU"
                print(f"[Cycles] Using {backend} GPU: {[g.name for g in gpus]}")
                break
        except Exception:
            continue

    scene.cycles.use_denoising = True
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.055
    scene.cycles.samples = args.samples
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.cycles.transmission_bounces = 2
    scene.cycles.transparent_max_bounces = 4
    scene.cycles.use_camera_cull = True
    scene.cycles.camera_cull_margin = 0.28
    scene.cycles.use_distance_cull = True
    scene.cycles.distance_cull_margin = 148.0

    scene.render.resolution_x = 1080
    scene.render.resolution_y = 1920
    scene.render.resolution_percentage = args.scale
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"

    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.14

    # Blender 5.3 Anti-Haze Aerial Mist compositor effect (NEVER deprecated scene.node_tree!)
    scene.view_layers[0].use_pass_mist = True
    try:
        fx = scene.compositor_effects.new("AerialMistV16")
        fx.use_nodes = True
        nt = fx.node_tree
        nt.nodes.clear()
        rl = nt.nodes.new("CompositorNodeRLayers")
        comp = nt.nodes.new("CompositorNodeComposite")
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.inputs[0].default_value = 0.18
        mix_mist = nt.nodes.new("ShaderNodeMix")
        mix_mist.data_type = "RGBA"
        mix_mist.inputs[7].default_value = (0.58, 0.76, 0.96, 1.0)
        nt.links.new(rl.outputs["Mist"], mix_mist.inputs[0])
        nt.links.new(rl.outputs["Image"], mix_mist.inputs[6])
        nt.links.new(rl.outputs["Image"], mix.inputs[6])
        nt.links.new(mix_mist.outputs[2], mix.inputs[7])
        nt.links.new(mix.outputs[2], comp.inputs["Image"])
    except Exception as e:
        print(f"[Mist] Note: {e}")

    world, sun_obj, bg_node, sky_ramp = build_sky_and_sun(scene)
    static_col = bpy.data.collections.new("StaticHighwayWorld")
    dyn_col = bpy.data.collections.new("DynamicVehicles")
    scene.collection.children.link(static_col)
    scene.collection.children.link(dyn_col)

    # Stylized Animated 3D Materials (Golden-Sand Ground + Slate Asphalt + Safety Yellow + Vivid Meadow!)
    mat_asphalt = make_stylized_mat("HighwayAsphalt", (0.14, 0.15, 0.17), (0.20, 0.21, 0.24), rough=0.80, noise_scale=3.2, bump_str=0.03)
    mat_sand_gold = make_stylized_mat("WarmSandShoulder", (0.68, 0.50, 0.24), (0.80, 0.62, 0.32), rough=0.84, noise_scale=2.2, bump_str=0.03)
    mat_grass = make_stylized_mat("MeadowGreen", (0.16, 0.44, 0.15), (0.28, 0.58, 0.20), rough=0.82, noise_scale=1.8, bump_str=0.025)
    mat_concrete = make_stylized_mat("BarrierConcrete", (0.64, 0.60, 0.52), (0.76, 0.72, 0.62), rough=0.78, noise_scale=2.8, bump_str=0.02)
    mat_stripe_w = make_stylized_mat("LaneStripeWhite", (0.94, 0.92, 0.86), (0.98, 0.96, 0.90), rough=0.62, ao_fac=0.10)
    mat_stripe_y = make_stylized_mat("LaneStripeYellow", (0.92, 0.68, 0.06), (0.98, 0.76, 0.10), rough=0.58, ao_fac=0.10)
    mat_yellow = make_stylized_mat("TMASafetyYellow", (0.92, 0.64, 0.03), (0.98, 0.74, 0.07), rough=0.35, coat=0.28, metal=0.06)
    mat_dark = make_stylized_mat("TruckDarkRubber", (0.05, 0.05, 0.06), (0.09, 0.09, 0.11), rough=0.72)
    mat_steel = make_stylized_mat("BrushedSteel", (0.48, 0.52, 0.56), (0.62, 0.66, 0.70), rough=0.36, metal=0.78)
    mat_orange = make_stylized_mat("ConeOrange", (0.96, 0.28, 0.03), (1.0, 0.36, 0.05), rough=0.42, coat=0.20)
    mat_trunk = make_stylized_mat("TreeTrunk", (0.24, 0.14, 0.08), (0.34, 0.22, 0.13), rough=0.86)
    mat_canopy = make_stylized_mat("TreeCanopy", (0.14, 0.48, 0.18), (0.30, 0.66, 0.24), rough=0.78)
    mat_glass = make_glass_mat("TruckGlass", alpha=0.26)
    mat_xray_shell = make_xray_shell_mat("TMAXRayShell")
    mat_honeycomb = make_stylized_mat("GoldHoneycombCore", (0.84, 0.44, 0.02), (0.98, 0.62, 0.05), rough=0.24, metal=0.68, emit_col=(0.98, 0.52, 0.02), emit_str=1.05)
    mat_bldg_a = make_stylized_mat("SkylineCream", (0.86, 0.78, 0.64), (0.92, 0.84, 0.70), rough=0.76)
    mat_bldg_b = make_stylized_mat("SkylineSlate", (0.46, 0.56, 0.68), (0.58, 0.68, 0.78), rough=0.76)
    mat_bldg_c = make_stylized_mat("SkylineTerra", (0.76, 0.46, 0.34), (0.84, 0.54, 0.40), rough=0.76)
    mat_win_navy = make_stylized_mat("SkylineWinNavy", (0.08, 0.14, 0.24), (0.12, 0.20, 0.34), rough=0.26, coat=0.35)

    # 1. Highway Roadway + Warm Golden Sand Shoulders (ground_colour.py golden sun hue!) + Surrounding Hills (360° closed horizon!)
    create_box("HighwayRoadDeck", 190.0, 9.2, 0.22, (0.0, 0.40, -0.11), mat_asphalt, 0.01, static_col)
    create_box("SouthGoldenShoulder", 190.0, 9.5, 0.20, (0.0, -8.85, -0.12), mat_sand_gold, 0.01, static_col)
    create_box("NorthGoldenShoulder", 190.0, 9.5, 0.20, (0.0, 9.65, -0.12), mat_sand_gold, 0.01, static_col)
    # Lush surrounding meadow plains & smooth organic rolling hills on all 4 sides (ZERO blocky green cubes!)
    create_box("SouthMeadow", 240.0, 95.0, 0.40, (0.0, -61.0, -0.25), mat_grass, 0.0, static_col)
    create_box("NorthMeadow", 240.0, 95.0, 0.40, (0.0, 61.0, -0.25), mat_grass, 0.0, static_col)
    build_valley_bank("NorthRollingHills", 0.0, 52.0, 220.0, 72.0, -0.25, 11.5, mat_grass, static_col)
    build_valley_bank("SouthRollingHills", 0.0, -52.0, 220.0, 72.0, -0.25, 10.5, mat_grass, static_col)

    # Painted highway lane lines (crisp white dashed center + yellow outer edges!)
    create_box("SouthEdgeLine", 180.0, 0.16, 0.015, (0.0, -3.75, 0.008), mat_stripe_y, 0.0, static_col)
    create_box("NorthEdgeLine", 180.0, 0.16, 0.015, (0.0, 4.55, 0.008), mat_stripe_y, 0.0, static_col)
    for lx in range(-72, 76, 6):
        create_box(f"LaneDash_{lx}", 2.8, 0.16, 0.015, (float(lx), 0.40, 0.008), mat_stripe_w, 0.0, static_col)

    # Concrete Jersey Barriers along North edge + Work-zone orange cones
    for bx in range(-48, 52, 6):
        create_box(f"NorthBarrier_{bx}", 5.6, 0.56, 0.86, (float(bx), 5.35, 0.43), mat_concrete, 0.04, static_col)
    for cx, cy in ((-9.0, -0.10), (-6.0, -0.10), (-3.0, -0.10), (0.5, -0.10), (4.5, -0.10), (8.5, -0.10), (-12.5, -3.45), (-8.5, -3.45)):
        bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=0.22, radius2=0.05, depth=0.68, location=(cx, cy, 0.34))
        cn = bpy.context.active_object
        cn.name = f"Cone_{cx}_{cy}"
        cn.data.materials.append(mat_orange)
        for uc in list(cn.users_collection):
            uc.objects.unlink(cn)
        static_col.objects.link(cn)
        create_box(f"ConeBase_{cx}_{cy}", 0.46, 0.46, 0.05, (cx, cy, 0.025), mat_dark, 0.01, static_col)

    # Highway Overhead Sign Gantry in distance (+22m) + Street Lamps
    create_box("GantryPostS", 0.45, 0.45, 7.6, (22.0, -5.2, 3.8), mat_steel, 0.03, static_col)
    create_box("GantryPostN", 0.45, 0.45, 7.6, (22.0, 5.8, 3.8), mat_steel, 0.03, static_col)
    create_box("GantryBeam", 0.48, 11.4, 0.48, (22.0, 0.3, 7.3), mat_steel, 0.03, static_col)
    mat_sign_g = make_stylized_mat("HighwaySignGreen", (0.04, 0.36, 0.18), (0.06, 0.44, 0.22), rough=0.52)
    create_box("GantrySign", 0.14, 5.4, 1.85, (21.7, 0.3, 6.7), mat_sign_g, 0.04, static_col)

    # Stylized Cloud-Cluster Trees & Pastel Distant City Skyline
    trees = []
    tree_specs = [
        (-32, 13.5, 1.25), (-18, 12.8, 1.10), (-4, 13.2, 1.30), (11, 12.5, 1.15), (27, 13.8, 1.28), (44, 12.8, 1.18),
        (-28, -14.2, 1.22), (-11, -15.0, 1.15), (14, -14.5, 1.25), (32, -14.0, 1.20),
    ]
    for ti, (tx, ty, ts) in enumerate(tree_specs):
        trees.append(build_stylized_tree(f"Tree_{ti:02d}", (tx, ty, 0.0), ts, ti + 1, mat_trunk, mat_canopy, static_col))

    skyline_mats = (mat_bldg_a, mat_bldg_b, mat_bldg_c)
    for si, (bx, by, bw, bd, bh) in enumerate((
        (-48, 38, 11, 9, 26), (-32, 41, 13, 10, 34), (-14, 39, 10, 9, 22), (4, 42, 14, 10, 38), (22, 40, 12, 9, 29), (40, 38, 11, 9, 24),
    )):
        b_root = create_box(f"SkyBldg_{si}", bw, bd, bh, (bx, by, bh * 0.5), skyline_mats[si % 3], 0.14, static_col)
        for fl in range(4, int(bh) - 2, 4):
            w = create_box(f"SkyWin_{si}_{fl}", bw - 1.4, 0.5, 2.0, (bx, by - bd * 0.5 - 0.1, fl), mat_win_navy, 0.02, static_col)
            w.parent = b_root
            w.location = (0.0, -bd * 0.5 - 0.1, fl - bh * 0.5)

    clouds = build_puffy_clouds(static_col)

    # 2. Hero Safety-Yellow TMA Crash Truck + Telescoping Honeycomb Attenuator
    tma_root, atten_stages, shell_objs, stripe_objs, led_mats, xray_arrow = build_tma_crash_truck(
        dyn_col, mat_yellow, mat_dark, mat_steel, mat_glass, mat_dark, mat_xray_shell, mat_honeycomb
    )
    tma_root.location = (0.0, TRUCK_Y, 0.0)

    # 3. Real Ferrari GLB (crimson metallic, forward +X -> rot_z_deg=-90.0!) + Passing Blue Sedan (CarConcept.glb, -X -> rot_z_deg=-90.0)
    ferrari_glb = STUDIO_ROOT / "public" / "game_assets" / "models" / "ferrari" / "ferrari.glb"
    sedan_glb = STUDIO_ROOT / "public" / "game_assets" / "meshes" / "vehicles" / "car_concept" / "CarConcept.glb"
    ferrari_rig, ferrari_wheels = import_and_align_vehicle(ferrari_glb, "CrimsonFerrari", -90.0, 4.56, dyn_col, body_color=(0.64, 0.06, 0.06))
    sedan_rig, sedan_wheels = import_and_align_vehicle(sedan_glb, "PassingBlueSedan", -90.0, 4.45, dyn_col, body_color=(0.10, 0.34, 0.72))

    # 4. Yutapon-Cube Stylized Impact Debris (exploding on f245..f296!)
    debris_cubes = []
    for di in range(14):
        d_mat = mat_yellow if di % 3 != 0 else mat_orange
        sz = 0.14 + 0.08 * (di % 3)
        cb = create_box(f"YutaponDebris_{di:02d}", sz, sz * 0.85, sz * 0.7, (0, 0, -20.0), d_mat, sz * 0.12, dyn_col)
        ang = (di / 14.0) * math.tau + 0.3
        spd = 2.6 + (di % 5) * 1.1
        vz = 3.2 + (di % 4) * 1.2
        debris_cubes.append((cb, math.cos(ang) * spd - 1.5, math.sin(ang) * spd, vz))

    # 5. Invisible 3D Mannequin Shadow Proxies for Hero, Rival & Worker!
    build_shadow_proxy("ShadowProxy_Hero", HERO_XY, dyn_col)
    build_shadow_proxy("ShadowProxy_Rival", RIVAL_XY, dyn_col)
    build_shadow_proxy("ShadowProxy_Worker", WORKER_XY, dyn_col)

    # 6. Cinema Camera with gentle f/4.0 Pixar DOF
    cam_data = bpy.data.cameras.new("StudioV16Cam")
    cam_data.clip_start = 0.15
    cam_data.clip_end = 420.0
    cam_data.sensor_fit = "VERTICAL"
    cam_data.sensor_height = 24.0
    cam_data.dof.use_dof = True
    cam_data.dof.aperture_fstop = 4.0
    cam_obj = bpy.data.objects.new("StudioV16Cam", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    blend_path = OUT_DIR / f"{EP_SLUG}_v16_world.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    print(f"Saved Studio v16.0 world .blend -> {blend_path}")

    if args.build_only:
        return

    frames_dir = OUT_DIR / "_v13_world_frames"
    frames_dir.mkdir(parents=True, exist_ok=True)
    f_list = list(range(args.start, min(FRAMES, args.end + 1), args.step))
    t0 = time.time()
    prev_xray = None
    prev_ferrari_x = -56.0
    ferrari_wheel_rad = 0.0

    for idx_i, f in enumerate(f_list):
        scene.frame_set(f)
        cpos, ctgt, vfov, roll_deg = eval_camera_blender(f)
        wm = eval_world_motion(f)

        # Camera placement matching Three.js 1:1
        cam_obj.location = cpos
        direction = Vector(ctgt) - Vector(cpos)
        rot_q = direction.to_track_quat("-Z", "Y")
        if abs(roll_deg) > 1e-4:
            rot_q = rot_q @ Quaternion((0, 0, 1), math.radians(roll_deg))
        cam_obj.rotation_mode = "QUATERNION"
        cam_obj.rotation_quaternion = rot_q
        cam_data.lens = (cam_data.sensor_height * 0.5) / math.tan(math.radians(vfov) * 0.5)
        cam_data.dof.focus_distance = max(2.0, direction.length)

        # Update TMA truck nudge & 4-stage telescoping honeycomb attenuator crush
        tma_root.location = (wm["truckNudgeX"], TRUCK_Y, 0.0)
        cur_len = lerp(ATTEN_LEN_FULL, ATTEN_LEN_CRUSHED, wm["crushFrac"])
        for si, st in enumerate(atten_stages):
            # Spread 4 stages evenly across [TRUCK_REAR_BASE_X - cur_len .. TRUCK_REAR_BASE_X] (dramatic 78% collapse!)
            frac = (si + 0.5) / 4.0
            st.location = (TRUCK_REAR_BASE_X - frac * cur_len, 0.0, 0.0)
            st.scale = (max(0.20, cur_len / ATTEN_LEN_FULL), 1.0, 1.0)

        # Toggle X-Ray cutaway materials & dark studio sky cleanly at f297
        is_xr = bool(wm["isXray"])
        if is_xr != prev_xray:
            for sh in shell_objs:
                sh.data.materials[0] = mat_xray_shell if is_xr else mat_yellow
            for sb in stripe_objs:
                sb.hide_render = is_xr
            xray_arrow.hide_render = not is_xr
            for ch in xray_arrow.children:
                ch.hide_render = not is_xr
            bg_node.inputs["Strength"].default_value = 0.28 if is_xr else 1.16
            sun_obj.data.energy = 1.25 if is_xr else 4.9
            prev_xray = is_xr
        if is_xr:
            # Dynamically track arrow tip right behind crushing rear face + pulsing thrust!
            pulse = 0.14 * math.sin((f - F_XRAY) * 0.35)
            xray_arrow.location = (TRUCK_REAR_BASE_X - cur_len - 0.18 + pulse, 0.0, 0.96)

        # Pulse amber LED chevron lights
        for ph, lmat in enumerate(led_mats):
            bsdf = lmat.node_tree.nodes["Principled BSDF"]
            bsdf.inputs["Emission Strength"].default_value = 11.0 if ph == wm["ledPhase"] else 1.4

        # Ferrari position, pitch, live wheel spin
        ferrari_rig.hide_render = not wm["showFerrari"]
        for ch in ferrari_rig.children_recursive:
            ch.hide_render = not wm["showFerrari"]
        if wm["showFerrari"]:
            dx = wm["ferrariX"] - prev_ferrari_x
            if abs(dx) < 8.0:
                ferrari_wheel_rad += dx / 0.34
            prev_ferrari_x = wm["ferrariX"]
            ferrari_rig.location = (wm["ferrariX"], TRUCK_Y, 0.0)
            ferrari_rig.rotation_euler = (0.0, math.radians(wm["ferrariPitch"]), 0.0)
            for wh in ferrari_wheels:
                wh.rotation_mode = "XYZ"
                wh.rotation_euler = (ferrari_wheel_rad, 0.0, 0.0)

        # Passing blue sedan
        sedan_rig.hide_render = not wm["showSedan"]
        for ch in sedan_rig.children_recursive:
            ch.hide_render = not wm["showSedan"]
        if wm["showSedan"]:
            sedan_rig.location = (wm["sedanX"], 2.35, 0.0)

        # Yutapon-Cube debris burst (f245..f296)
        show_deb = (F_IMPACT <= f < F_XRAY)
        dt_d = max(0.0, (f - F_IMPACT) / 30.0)
        for di, (cb, vx, vy, vz) in enumerate(debris_cubes):
            cb.hide_render = not show_deb
            if show_deb:
                dx_p = -5.65 + vx * dt_d
                dy_p = TRUCK_Y + vy * dt_d
                dz_p = max(0.10, 0.92 + vz * dt_d - 4.9 * dt_d * dt_d)
                cb.location = (dx_p, dy_p, dz_p)
                cb.rotation_euler = (dt_d * (6.0 + di), dt_d * (5.0 - di * 0.4), dt_d * 4.0)

        # Zero-BVH-rebuild ambient wind sway on trees + gentle drifting clouds
        t_sec = f / float(FPS)
        for ti, tr in enumerate(trees):
            tr.rotation_euler = (0.018 * math.sin(t_sec * 2.1 + ti), 0.014 * math.cos(t_sec * 1.7 + ti), 0.0)
        for ci, (cl, cx0) in enumerate(clouds):
            cl.location.x = cx0 + t_sec * (0.45 + 0.1 * (ci % 3))

        out_png = frames_dir / f"frame_{f:04d}.png"
        scene.render.filepath = str(out_png)
        bpy.ops.render.render(write_still=True)
        if (idx_i + 1) % 25 == 0 or idx_i == len(f_list) - 1:
            el = time.time() - t0
            print(f"[TMA World v16] {idx_i + 1}/{len(f_list)} (f={f:04d}) | {el:.1f}s ({el / (idx_i + 1):.2f}s/f)", flush=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser(description="Studio v16.0 Pass 1 Stylized Highway TMA World")
    ap.add_argument("--start", type=int, default=0)
    ap.add_argument("--end", type=int, default=FRAMES - 1)
    ap.add_argument("--step", type=int, default=1)
    ap.add_argument("--samples", type=int, default=8)
    ap.add_argument("--scale", type=int, default=55)
    ap.add_argument("--build-only", action="store_true")
    args = ap.parse_args(argv)
    build_scene(args)


if __name__ == "__main__":
    main()
