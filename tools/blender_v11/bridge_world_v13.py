#!/usr/bin/env python3
"""
Studio v13.0 TRUE 2-PASS FILM HYBRID — Pass 1: Blender 5.3.1 Cycles OptiX Photoreal World!
(`tools/blender_v11/bridge_world_v13.py`)

Fixes every single P0/P1/P2 world defect identified in audit_v12_hybrid_vs_references.md:
- Reads camera/deck/traffic/walk paths from `bridge_motion_v13.py` (1:1 locked to Three.js Pass 2!).
- AgX Base Contrast + exposure 0.28 + HDRI 1.35 + gentle bump/normal -> ZERO shadow crush (`BLK <= 2.5%`).
- Calibrated Ferrari metallic crimson `(0.58, 0.08, 0.06)` -> ZERO oversaturation (`C90 <= 62`).
- Clear Taxi `CarConcept.glb` glass (`Alpha=0.24`) so seated driver shines cleanly through windshield!
- Replaces orange `CesiumMilkTruck` with beveled procedural Highway Utility/Dump Truck at `x=-11.0`.
- Splits `HighwayAsphaltDeck` into 2 slabs with recessed concrete seam + flush steel expansion comb & hex bolts.
- Pulls `SouthValleyHills` closer + lush south hillside trees/shrubs (eliminates blank void behind Bos CEO!).
- Detailed `SkylineTower` skyscrapers (recessed mullioned windows + spandrel bands + rooftop AC + antennas).
- Jagged fractured asphalt buckle rubble + dark crack fissure + concrete dust puffs!
- Deep-navy Fresnel X-Ray revealing steel I-beams + hex bolt plates + elastomer pads + blue->amber->red heat gradient!
- Invisible `ShadowProxy` 3D silhouettes casting real diagonal ground shadows (ZERO blurry denoised actor sprites!).
"""
from __future__ import annotations

import argparse
import math
import subprocess
import sys
import time
from pathlib import Path

THIS_DIR = Path(__file__).resolve().parent
STUDIO_ROOT = THIS_DIR.parent.parent
if str(THIS_DIR.parent) not in sys.path:
    sys.path.insert(0, str(THIS_DIR.parent))

from blender_v11.bridge_motion_v13 import (
    BOS_XY,
    CAMMAN_XY,
    ENG_SAFE_XY,
    ENG_WORK_XY,
    F_BUCKLE_POP,
    F_BUCKLE_SHOT,
    F_COMB_0,
    F_HEATWAVE_0,
    F_LOOP_0,
    F_PRESSURE_0,
    F_SEAMLESS_0,
    F_XRAY_0,
    FPS,
    FRAMES,
    POL_XY,
    REP_XY,
    SHOT_CUTS,
    SPOT_XY,
    WALKWAY_Z,
    eval_bridge_deck_z,
    eval_camera_blender,
    eval_traffic,
    eval_walk_positions,
)

EP_SLUG = "kenapa_jembatan_melengkung_panas"
EP_DIR = STUDIO_ROOT / "episodes" / EP_SLUG
OUT_DIR = EP_DIR / "out"
SIGN_DIR = OUT_DIR / "_v11_signs"

# Exact dedicated clean thumbnail camera (matches THUMB_CAM_BLENDER in HybridBridgeActorsV13.tsx!)
THUMB_CAM = ((1.45, -3.28, 1.32), (-0.18, -1.48, 0.85), 58.0)


def create_box(name: str, sx: float, sy: float, sz: float, loc, mat, bevel_w: float = 0.025, col=None):
    import bpy, bmesh
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    if bevel_w > 0.0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel_w, min(sx, sy, sz) * 0.25), segments=2, affect="EDGES")
    uv_layer = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for l in f.loops:
            co = l.vert.co
            if az >= ax and az >= ay:
                l[uv_layer].uv = (co.x * 0.25, co.y * 0.25)
            elif ay >= ax and ay >= az:
                l[uv_layer].uv = (co.x * 0.25, co.z * 0.25)
            else:
                l[uv_layer].uv = (co.y * 0.25, co.z * 0.25)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.data.materials.append(mat)
    (col or bpy.context.scene.collection).objects.link(obj)
    return obj


def create_yutapon_debris_cube(name: str, sx: float, sy: float, sz: float, seed: int, mat, col):
    """Studio v15.0 Yutapon-Cube stylized faceted cuboid debris (Pierrick Picaut 2D-in-3D anime energy!)."""
    import bpy, bmesh
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    # Slight asymmetric chisel shear so cuboids feel hand-carved, never sterile math primitives
    for i, v in enumerate(bm.verts):
        v.co.x *= 0.88 + 0.24 * abs(math.sin(i * 1.9 + seed * 2.7))
        v.co.y *= 0.88 + 0.22 * abs(math.cos(i * 2.3 + seed * 1.5))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(sx, sy, sz) * 0.12, segments=1, affect="EDGES")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    col.objects.link(obj)
    return obj


def create_jagged_slab(name: str, rx: float, ry: float, rz: float, seed: int, mat, col):
    """Organic fractured asphalt/concrete chunk with displaced rugged corners."""
    import bpy, bmesh
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
    for i, v in enumerate(bm.verts):
        n = 0.72 + 0.42 * abs(math.sin(i * 1.7 + seed * 3.1) * math.cos(v.co.x * 4.2 + seed))
        v.co.x *= rx * n
        v.co.y *= ry * n
        v.co.z *= rz * (0.65 + 0.5 * abs(math.sin(v.co.y * 3.5 + seed * 2.3)))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    col.objects.link(obj)
    return obj


def build_split_asphalt_slab(name: str, x0: float, x1: float, mat, col):
    """Subdivided bridge asphalt slab spanning [x0..x1] so the center expansion joint cuts cleanly through!"""
    import bpy, bmesh
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    nx, ny = 42, 8
    ly = 7.6
    grid = []
    for ix in range(nx + 1):
        row = []
        x = x0 + (ix / nx) * (x1 - x0)
        for iy in range(ny + 1):
            y = -ly * 0.5 + (iy / ny) * ly
            z = eval_bridge_deck_z(x, 0)
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    uv_layer = bm.loops.layers.uv.new("UVMap")
    for ix in range(nx):
        for iy in range(ny):
            f = bm.faces.new((grid[ix][iy], grid[ix + 1][iy], grid[ix + 1][iy + 1], grid[ix][iy + 1]))
            f.smooth = True
            for l in f.loops:
                l[uv_layer].uv = (l.vert.co.x * 0.35, l.vert.co.y * 0.35)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    col.objects.link(obj)
    base_xy = [(v.co.x, v.co.y) for v in mesh.vertices]
    return obj, base_xy


def build_valley_bank(name: str, cx: float, cy: float, sx: float, sy: float, base_z: float, hill_h: float, mat, col):
    import bpy, bmesh
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    nx, ny = 42, 34
    grid = []
    for ix in range(nx + 1):
        row = []
        x = cx + (ix / nx - 0.5) * sx
        for iy in range(ny + 1):
            y = cy + (iy / ny - 0.5) * sy
            dist = max(0.0, abs(y) - 8.5)
            ridge = (
                math.sin(x * 0.08 + 0.6) * 2.1
                + math.cos(x * 0.14 - y * 0.09) * 1.4
                + math.sin(x * 0.25 + y * 0.22) * 0.5
            )
            z = base_z + min(hill_h, (dist ** 1.24) * 0.24) + ridge * min(1.0, dist / 9.0)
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


def build_detailed_skyscraper(idx: int, bx: float, by: float, bw: float, bd: float, bh: float, mat_frame, mat_glass, mat_dark, col):
    """Architectural skyscraper with sub-boxes parented to root so ONE frustum cull hides ~45+ meshes cleanly!"""
    root = create_box(f"SkylineTower_{idx:02d}", bw, bd, bh, (bx, by, 4.5 + bh * 0.5), mat_frame, 0.14, col)
    rx, ry, rz = bx, by, 4.5 + bh * 0.5

    def _att(ob):
        ob.parent = root
        ob.location = (ob.location.x - rx, ob.location.y - ry, ob.location.z - rz)

    floors = max(6, int(bh // 4.2))
    for fl in range(floors):
        fz = 4.5 + 3.0 + fl * (bh - 4.0) / floors
        _att(create_box(f"SkyWin_{idx}_{fl}", bw - 1.2, 0.65, 2.3, (bx, by - bd * 0.5 - 0.15, fz), mat_glass, 0.02, col))
        _att(create_box(f"SkySpand_{idx}_{fl}", bw + 0.35, 0.78, 0.55, (bx, by - bd * 0.5 - 0.18, fz - 1.45), mat_frame, 0.02, col))
    for mx in (-bw * 0.34, -bw * 0.11, bw * 0.11, bw * 0.34):
        _att(create_box(f"SkyMul_{idx}_{mx:.1f}", 0.55, 0.90, bh - 1.5, (bx + mx, by - bd * 0.5 - 0.22, 4.5 + bh * 0.5), mat_frame, 0.02, col))
    top_z = 4.5 + bh
    _att(create_box(f"SkyTrim_{idx}", bw + 0.8, bd + 0.8, 1.2, (bx, by, top_z + 0.6), mat_dark, 0.06, col))
    _att(create_box(f"SkyHVAC_{idx}", bw * 0.44, bd * 0.42, 3.4, (bx - bw * 0.16, by, top_z + 2.6), mat_dark, 0.08, col))
    _att(create_box(f"SkyPent_{idx}", bw * 0.26, bd * 0.26, 2.4, (bx + bw * 0.22, by, top_z + 2.1), mat_frame, 0.06, col))
    _att(create_box(f"SkyAnt_{idx}", 0.38, 0.38, 11.5, (bx + bw * 0.22, by, top_z + 8.2), mat_dark, 0.02, col))
    return root


def _truck_head_mat(col):
    import bpy
    m = bpy.data.materials.get("TruckHeadlight") or bpy.data.materials.new("TruckHeadlight")
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (1.0, 0.96, 0.82, 1.0)
    b.inputs["Emission Color"].default_value = (1.0, 0.96, 0.82, 1.0)
    b.inputs["Emission Strength"].default_value = 2.4
    return m


def _truck_tail_mat(col):
    import bpy
    m = bpy.data.materials.get("TruckTaillight") or bpy.data.materials.new("TruckTaillight")
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.95, 0.08, 0.06, 1.0)
    b.inputs["Emission Color"].default_value = (0.95, 0.08, 0.06, 1.0)
    b.inputs["Emission Strength"].default_value = 1.8
    return m


def build_highway_utility_truck(col, mat_yellow, mat_steel, mat_dark, mat_glass, mat_amber):
    """Beveled realistic Highway Maintenance Dump Truck (replaces orange CesiumMilkTruck!)."""
    import bpy
    root = bpy.data.objects.new("HighwayWorkTruck_V13", None)
    col.objects.link(root)

    parts = [
        ("Chassis", 5.6, 2.05, 0.34, (0.0, 0.0, 0.58), mat_dark, 0.04),
        ("Cab", 1.85, 2.08, 1.55, (1.85, 0.0, 1.48), mat_yellow, 0.10),
        ("Hood", 1.15, 1.96, 0.85, (2.45, 0.0, 1.12), mat_yellow, 0.08),
        ("Windshield", 0.08, 1.82, 0.72, (2.32, 0.0, 1.72), mat_glass, 0.015),
        ("Bumper", 0.26, 2.18, 0.32, (3.02, 0.0, 0.62), mat_steel, 0.03),
        ("DumpBed", 3.65, 2.22, 1.25, (-0.98, 0.0, 1.38), mat_yellow, 0.06),
        ("DumpRim", 3.74, 2.30, 0.14, (-0.98, 0.0, 1.98), mat_dark, 0.02),
        ("Beacon", 0.55, 0.22, 0.18, (1.85, 0.0, 2.34), mat_amber, 0.04),
        ("HeadlightL", 0.08, 0.38, 0.20, (3.04, -0.68, 0.96), _truck_head_mat(col), 0.02),
        ("HeadlightR", 0.08, 0.38, 0.20, (3.04, 0.68, 0.96), _truck_head_mat(col), 0.02),
        ("TaillightL", 0.08, 0.34, 0.16, (-2.82, -0.78, 0.78), _truck_tail_mat(col), 0.02),
        ("TaillightR", 0.08, 0.34, 0.16, (-2.82, 0.78, 0.78), _truck_tail_mat(col), 0.02),
    ]
    for nm, sx, sy, sz, loc, mat, bv in parts:
        p = create_box(f"Truck_{nm}", sx, sy, sz, loc, mat, bv, col)
        p.parent = root
    # 4 Tires + steel hubs flush at Z = 0.000m!
    for wx, wy in ((2.05, -0.96), (2.05, 0.96), (-1.45, -0.96), (-1.45, 0.96)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.46, depth=0.30, location=(wx, wy, 0.46), rotation=(math.pi / 2, 0, 0))
        wh = bpy.context.active_object
        wh.name = f"TruckWheel_{wx}_{wy}"
        wh.data.materials.append(mat_dark)
        for uc in list(wh.users_collection):
            uc.objects.unlink(wh)
        col.objects.link(wh)
        wh.parent = root
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.22, depth=0.33, location=(wx, wy, 0.46), rotation=(math.pi / 2, 0, 0))
        hub = bpy.context.active_object
        hub.name = f"TruckHub_{wx}_{wy}"
        hub.data.materials.append(mat_steel)
        for uc in list(hub.users_collection):
            uc.objects.unlink(hub)
        col.objects.link(hub)
        hub.parent = root
    return root


def build_glossy_arrow_v13(name: str, direction_x: float, col):
    """Deep wine-crimson & antique gold 3D compression arrow (prevents AgX salmon-pink highlight shift!)."""
    import bpy
    root = bpy.data.objects.new(name, None)
    col.objects.link(root)
    mat_red = bpy.data.materials.new(name + "_Red")
    b = mat_red.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.19, 0.010, 0.014, 1.0)
    b.inputs["Roughness"].default_value = 0.30
    b.inputs["Specular IOR Level"].default_value = 0.35
    b.inputs["Coat Weight"].default_value = 0.45
    b.inputs["Emission Strength"].default_value = 0.0
    mat_gold = bpy.data.materials.new(name + "_Gold")
    bg = mat_gold.node_tree.nodes["Principled BSDF"]
    bg.inputs["Base Color"].default_value = (0.68, 0.42, 0.04, 1.0)
    bg.inputs["Metallic"].default_value = 0.85
    bg.inputs["Roughness"].default_value = 0.26

    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.095, depth=3.1, location=(0, 0, 0), rotation=(0, math.pi / 2, 0))
    shaft = bpy.context.active_object
    shaft.name = name + "_Shaft"
    shaft.data.materials.append(mat_red)
    bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=0.29, depth=0.72, location=(1.82 * direction_x, 0, 0), rotation=(0, (math.pi / 2) * direction_x, 0))
    head = bpy.context.active_object
    head.name = name + "_Head"
    head.data.materials.append(mat_red)
    for o in (shaft, head):
        for uc in list(o.users_collection):
            uc.objects.unlink(o)
        col.objects.link(o)
        o.parent = root
    for ox in (-0.8, 0.2, 1.15):
        band = create_box(f"{name}_Band_{ox}", 0.14, 0.23, 0.23, (ox * direction_x, 0.0, 0.0), mat_gold, 0.02, col)
        band.parent = root
    return root


def build_stylized_sky_world(scene, sun_energy: float = 4.6, sun_rot_deg=(58.0, 16.0, -34.0)):
    """Studio v15.0 Painted Storybook Gradient Sky + Lower Sun for Long Ground Shadows + Anti-Haze Mist!"""
    import bpy
    world = bpy.data.worlds.new("StylizedStorybookWorld")
    scene.world = world
    world.mist_settings.use_mist = True
    world.mist_settings.start = 30.0
    world.mist_settings.depth = 95.0
    world.mist_settings.falloff = "QUADRATIC"

    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 1.18
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.name = "SkyGradRamp"
    # Ground bounce (cool slate-blue lifting shadows!) -> Horizon sky blue -> Vivid azure -> Deep cobalt zenith
    el = ramp.color_ramp.elements
    el[0].position = 0.0
    el[0].color = (0.20, 0.32, 0.56, 1.0)
    el[1].position = 0.50
    el[1].color = (0.42, 0.67, 0.96, 1.0)
    e_mid = el.new(0.68)
    e_mid.color = (0.12, 0.36, 0.84, 1.0)
    e_top = el.new(0.95)
    e_top.color = (0.04, 0.16, 0.56, 1.0)
    # Remap Z (-1..1) -> (0..1)
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -0.35
    mr.inputs["From Max"].default_value = 0.72
    nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    # Soft animated-film Sun penumbra (5.5 deg wide angle instead of razor-sharp 1.6 deg!)
    sun_data = bpy.data.lights.new("SunKey", type="SUN")
    sun_data.energy = sun_energy
    sun_data.color = (1.0, 0.93, 0.78)
    sun_data.angle = math.radians(5.5)
    sun_obj = bpy.data.objects.new("SunKey", sun_data)
    sun_obj.rotation_euler = tuple(math.radians(a) for a in sun_rot_deg)
    scene.collection.objects.link(sun_obj)
    return world, sun_obj, ramp


def make_stylized_material(name: str, c_a, c_b, rough: float = 0.76, metal: float = 0.0, coat: float = 0.0, spec: float = 0.30, noise_scale: float = 2.6, bump_str: float = 0.03, ao_fac: float = 0.26):
    """Low-frequency painted miniature/Pixar shader (broad clean color planes + soft crevice AO, ZERO photo grain!)."""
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
    ao.inputs["Distance"].default_value = 0.9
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


def make_stylized_paver_material(name: str = "StylizedBrickPaver"):
    """Clean storybook terracotta/sandstone brick walkway pavers (zero muddy photo dirt!)."""
    import bpy
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.78
    bsdf.inputs["Specular IOR Level"].default_value = 0.28
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.6, 1.6, 1.0)
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.offset = 0.5
    br.inputs["Color1"].default_value = (0.45, 0.30, 0.23, 1.0)
    br.inputs["Color2"].default_value = (0.35, 0.23, 0.18, 1.0)
    br.inputs["Mortar"].default_value = (0.21, 0.18, 0.21, 1.0)
    br.inputs["Scale"].default_value = 1.9
    br.inputs["Mortar Size"].default_value = 0.025
    br.inputs["Mortar Smooth"].default_value = 0.25
    br.inputs["Brick Width"].default_value = 0.55
    br.inputs["Row Height"].default_value = 0.28
    bmp = nt.nodes.new("ShaderNodeBump")
    bmp.inputs["Strength"].default_value = 0.045
    bmp.inputs["Distance"].default_value = 0.015
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], br.inputs["Vector"])
    nt.links.new(br.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(br.outputs["Fac"], bmp.inputs["Height"])
    nt.links.new(bmp.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_stylized_tree(name: str, loc, scale: float, rot_z_deg: float, variant: int, mat_trunk, mat_leaf_a, mat_leaf_b, col):
    """Chunky Pixar/@BackwardsBrillianceTV sculpted cloud-cluster tree (ZERO heavy alpha foliage cards!)."""
    import bpy, bmesh
    root = bpy.data.objects.new(name, None)
    root.location = loc
    root.rotation_euler = (0.0, 0.0, math.radians(rot_z_deg))
    root.scale = (scale, scale, scale)
    col.objects.link(root)

    # Tapered warm cartoon trunk
    mesh_t = bpy.data.meshes.new(name + "_TrM")
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=10, radius1=0.58, radius2=0.28, depth=4.4)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0.0, 0.0, 2.2))
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(mesh_t)
    bm.free()
    tr = bpy.data.objects.new(name + "_Trunk", mesh_t)
    tr.data.materials.append(mat_trunk)
    col.objects.link(tr)
    tr.parent = root

    # Plump overlapping canopy blobs catching warm top sunlight!
    blobs = [
        ((0.0, 0.0, 5.4), (2.45, 2.35, 2.05), mat_leaf_a),
        ((1.45, 0.65, 4.7), (1.75, 1.65, 1.45), mat_leaf_b),
        ((-1.40, -0.55, 4.8), (1.85, 1.70, 1.50), mat_leaf_a),
        ((0.35, -1.35, 5.1), (1.65, 1.60, 1.38), mat_leaf_b),
        ((-0.55, 1.25, 6.2), (1.70, 1.65, 1.42), mat_leaf_b),
    ]
    if variant % 2 == 1:
        blobs.append(((0.95, -0.45, 6.55), (1.50, 1.45, 1.25), mat_leaf_b))
    for bi, (bp, bs, bm_mat) in enumerate(blobs):
        m = bpy.data.meshes.new(f"{name}_L{bi}")
        bm2 = bmesh.new()
        bmesh.ops.create_icosphere(bm2, subdivisions=3, radius=1.0)
        for vi, v in enumerate(bm2.verts):
            wob = 0.94 + 0.08 * math.sin(vi * 0.8 + variant * 1.7 + bi)
            v.co.x *= bs[0] * wob
            v.co.y *= bs[1] * wob
            v.co.z *= bs[2] * (0.92 + 0.08 * math.cos(v.co.z * 2.5 + bi))
        for f in bm2.faces:
            f.smooth = True
        bm2.to_mesh(m)
        bm2.free()
        lo = bpy.data.objects.new(f"{name}_Canopy{bi}", m)
        lo.location = bp
        lo.data.materials.append(bm_mat)
        col.objects.link(lo)
        lo.parent = root
    return root


def build_stylized_shrub(name: str, loc, scale: float, mat_leaf, col):
    import bpy, bmesh
    root = bpy.data.objects.new(name, None)
    root.location = loc
    root.scale = (scale, scale, scale)
    col.objects.link(root)
    for bi, (bp, br) in enumerate([((0, 0, 0.6), 0.72), ((0.55, 0.2, 0.45), 0.52), ((-0.52, -0.15, 0.48), 0.55)]):
        m = bpy.data.meshes.new(f"{name}_S{bi}")
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=br)
        for f in bm.faces:
            f.smooth = True
        bm.to_mesh(m)
        bm.free()
        o = bpy.data.objects.new(f"{name}_P{bi}", m)
        o.location = bp
        o.scale = (1.15, 1.0, 0.78)
        o.data.materials.append(mat_leaf)
        col.objects.link(o)
        o.parent = root
    return root


def build_puffy_clouds(col):
    """Soft graphic puffy 3D clouds (cast_shadow=False -> cheerful sky depth without darkening bridge!)."""
    import bpy, bmesh
    mat_c = bpy.data.materials.new("StylizedPuffyCloud")
    b = mat_c.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.97, 0.98, 1.0, 1.0)
    b.inputs["Roughness"].default_value = 0.95
    b.inputs["Emission Color"].default_value = (0.90, 0.94, 1.0, 1.0)
    b.inputs["Emission Strength"].default_value = 0.38
    clouds = []
    specs = [
        (-52, 85, 42, 1.5), (-14, 96, 48, 1.8), (34, 88, 44, 1.6),
        (72, 62, 38, 1.3), (-68, 45, 36, 1.25), (18, -76, 42, 1.4),
    ]
    for ci, (cx, cy, cz, cs) in enumerate(specs):
        rt = bpy.data.objects.new(f"PuffyCloud_{ci}", None)
        rt.location = (cx, cy, cz)
        rt.scale = (cs, cs, cs * 0.62)
        col.objects.link(rt)
        for pi, (px, py, pz, pr) in enumerate([(0, 0, 0, 7.5), (6.2, 0.8, -0.8, 5.4), (-6.0, -0.5, -0.9, 5.2), (2.4, -1.0, 2.8, 4.8)]):
            m = bpy.data.meshes.new(f"CloudM_{ci}_{pi}")
            bm = bmesh.new()
            bmesh.ops.create_icosphere(bm, subdivisions=2, radius=pr)
            for f in bm.faces:
                f.smooth = True
            bm.to_mesh(m)
            bm.free()
            o = bpy.data.objects.new(f"CloudPuff_{ci}_{pi}", m)
            o.location = (px, py, pz)
            o.data.materials.append(mat_c)
            o.visible_shadow = False
            col.objects.link(o)
            o.parent = rt
        clouds.append((rt, cx, cy, cz, ci * 1.1))
    return clouds


def setup_mist_compositor(scene):
    """Blender 5.3 compositor_effects Aerial Mist pass separating foreground cast from distant skyline!"""
    import bpy
    scene.view_layers[0].use_pass_mist = True
    fx = scene.compositor_effects.new("AerialMist")
    fx.enable_for_render = True
    ng = bpy.data.node_groups.new("AerialMistTree", "CompositorNodeTree")
    ng.interface.new_socket("Image", in_out="INPUT", socket_type="NodeSocketColor")
    ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    fx.node_group = ng

    nt = ng.nodes
    lk = ng.links
    gi = nt.new("NodeGroupInput")
    go = nt.new("NodeGroupOutput")
    rl = nt.new("CompositorNodeRLayers")
    mul = nt.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = 0.20
    mix = nt.new("ShaderNodeMix")
    mix.name = "AerialMistMix"
    mix.data_type = "RGBA"
    mix.blend_type = "MIX"
    mix.clamp_factor = True
    mix.inputs[7].default_value = (0.46, 0.68, 0.95, 1.0)  # B_Color (crisp anti-haze sky mist tint)

    lk.new(rl.outputs["Mist"], mul.inputs[0])
    lk.new(mul.outputs["Value"], mix.inputs[0])  # Factor_Float
    lk.new(gi.outputs["Image"], mix.inputs[6])   # A_Color (render image)
    lk.new(mix.outputs[2], go.inputs["Image"])   # Result_Color
    return mix


def build_v13_world(
    qa_frames: list[int] | None = None,
    render_anim: bool = False,
    samples: int = 20,
    scale_pct: int = 100,
    thumb_world: bool = False,
    fast_film: bool = False,
    smart_stride: bool = False,
    world_scale_check: bool = False,
    frame_ranges: list[tuple[int, int]] | None = None,
    out_subdir: str = "_v13_world_frames",
) -> None:
    import bpy, bmesh
    from mathutils import Vector
    from blender_v11.cycles_engine import (
        GAME_ASSETS_ROOT,
        PHOTOREAL_ROOT,
        clear_scene,
        create_shadow_proxy_actor,
        find_hero_asset,
        import_photoreal_asset,
        make_emissive_sign_material,
        make_pbr_material,
        make_thermal_gradient_steel_material,
        make_water_material,
        make_wispy_dust_material,
        make_xray_fresnel_material,
        scatter_geometry_nodes,
        set_hdri_world,
        setup_cycles_optix_scene,
        spawn_asset_instance,
    )

    clear_scene()
    scene = setup_cycles_optix_scene(
        width=1080,
        height=1920,
        fps=FPS,
        frame_start=0,
        frame_end=FRAMES - 1,
        samples=samples,
        adaptive_threshold=0.055 if fast_film else 0.038,
        fast_film=fast_film,
    )
    scene.render.resolution_percentage = scale_pct
    # No alpha foliage cards -> fast low transparent bounces!
    scene.cycles.transparent_max_bounces = 4
    # Studio v14.1 Cycles native camera-frustum & distance ray culling!
    scene.cycles.use_camera_cull = True
    scene.cycles.camera_cull_margin = 0.28
    scene.cycles.use_distance_cull = True
    scene.cycles.distance_cull_margin = 148.0

    # Studio v15.0 Painted Storybook Sky + Lower 58° Sun (long dramatic ground shadows!) + Anti-Haze Aerial Mist!
    world, sun_obj, sky_ramp = build_stylized_sky_world(scene, sun_energy=4.6, sun_rot_deg=(58.0, 16.0, -34.0))
    world_map_node = None
    mist_mix_node = setup_mist_compositor(scene)

    cam_data = bpy.data.cameras.new("MainCamera")
    cam_data.sensor_fit = "VERTICAL"
    cam_data.sensor_height = 36.0
    cam_data.clip_start = 0.1
    cam_data.clip_end = 600.0
    cam_data.dof.use_dof = True
    cam_data.dof.aperture_fstop = 4.0  # Soft Pixar background bokeh separating 2D stickmen!
    cam_obj = bpy.data.objects.new("MainCamera", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    world_col = bpy.data.collections.new("PhotorealWorldV13")
    scene.collection.children.link(world_col)
    dyn_col = bpy.data.collections.new("DynamicStoryV13")
    scene.collection.children.link(dyn_col)
    shad_col = bpy.data.collections.new("ActorShadowProxiesV13")
    scene.collection.children.link(shad_col)

    # Studio v14.0 Stylized Animated 3D Materials (rich painted Pixar diorama planes, zero gritty photo grain!)
    mat_asphalt = make_stylized_material("Stylized_Asphalt", (0.14, 0.17, 0.23), (0.20, 0.24, 0.30), rough=0.76, spec=0.28, noise_scale=1.6, bump_str=0.025, ao_fac=0.30)
    mat_concrete = make_stylized_material("Stylized_Concrete", (0.44, 0.48, 0.56), (0.56, 0.60, 0.68), rough=0.78, spec=0.25, noise_scale=1.4, bump_str=0.02, ao_fac=0.28)
    mat_paver = make_stylized_paver_material("Stylized_BrickPaver")
    mat_terrain = make_stylized_material("Stylized_Meadow", (0.12, 0.35, 0.05), (0.23, 0.49, 0.09), rough=0.84, spec=0.18, noise_scale=0.16, bump_str=0.03, ao_fac=0.24)
    mat_steel = make_stylized_material("Stylized_SteelComb", (0.26, 0.33, 0.44), (0.38, 0.46, 0.58), rough=0.38, metal=0.60, coat=0.16, noise_scale=4.5, bump_str=0.02, ao_fac=0.32)
    mat_trunk = make_stylized_material("Stylized_Trunk", (0.20, 0.11, 0.06), (0.29, 0.17, 0.09), rough=0.85, spec=0.18, noise_scale=2.2, bump_str=0.03)
    mat_leaf_a = make_stylized_material("Stylized_LeafDark", (0.09, 0.29, 0.05), (0.17, 0.42, 0.07), rough=0.76, spec=0.20, noise_scale=1.2, bump_str=0.02)
    mat_leaf_b = make_stylized_material("Stylized_LeafBright", (0.16, 0.44, 0.07), (0.30, 0.60, 0.12), rough=0.72, spec=0.22, noise_scale=1.4, bump_str=0.02)
    mat_water = make_water_material("CyclesRiverWater")
    wnt = mat_water.node_tree
    w_bsdf = next((nd for nd in wnt.nodes if nd.type == "BSDF_PRINCIPLED"), None)
    if w_bsdf:
        w_bsdf.inputs["Base Color"].default_value = (0.09, 0.40, 0.62, 1.0)
        w_bsdf.inputs["Roughness"].default_value = 0.14
        w_bsdf.inputs["Coat Weight"].default_value = 0.30
    w_tc = next((nd for nd in wnt.nodes if nd.type == "TEX_COORD"), None)
    w_noise = next((nd for nd in wnt.nodes if nd.type == "TEX_NOISE"), None)
    w_bump = next((nd for nd in wnt.nodes if nd.type == "BUMP"), None)
    if w_bump:
        w_bump.inputs["Strength"].default_value = 0.06
    if w_noise:
        w_noise.inputs["Scale"].default_value = 7.5
        w_noise.inputs["Detail"].default_value = 2.5
    water_map_node = None
    if w_tc and w_noise:
        water_map_node = wnt.nodes.new("ShaderNodeMapping")
        wnt.links.new(w_tc.outputs["Object"], water_map_node.inputs["Vector"])
        wnt.links.new(water_map_node.outputs["Vector"], w_noise.inputs["Vector"])
    puffy_clouds = build_puffy_clouds(world_col)
    mat_xray = make_xray_fresnel_material("CyclesXRayDeckNavy")
    mat_thermal = make_thermal_gradient_steel_material("CyclesThermalIBeam")

    def _solid(n, rgba, rough=0.45, metal=0.0, emit=0.0):
        m = bpy.data.materials.new(n)
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = rgba
        b.inputs["Roughness"].default_value = rough
        b.inputs["Metallic"].default_value = metal
        if emit > 0:
            b.inputs["Emission Color"].default_value = rgba
            b.inputs["Emission Strength"].default_value = emit
        return m

    mat_yellow_line = _solid("RoadYellowLine", (0.90, 0.70, 0.12, 1.0), 0.65)
    mat_white_line = _solid("RoadWhiteLine", (0.88, 0.90, 0.92, 1.0), 0.68)
    mat_rail_dark = _solid("GuardrailSteel", (0.24, 0.28, 0.34, 1.0), 0.40, 0.75)
    mat_crack_dark = _solid("CrackVoid", (0.06, 0.05, 0.06, 1.0), 0.95)
    mat_truck_yel = _solid("TruckSafetyYellow", (0.88, 0.56, 0.06, 1.0), 0.28, 0.18)
    mat_amber_led = _solid("TruckAmberBeacon", (1.0, 0.55, 0.04, 1.0), 0.20, 0.0, emit=2.6)
    mat_bearing_pad = _solid("ElastomerPad", (0.08, 0.08, 0.10, 1.0), 0.85)
    mat_bolt_silver = _solid("HexBoltSilver", (0.82, 0.85, 0.90, 1.0), 0.22, 0.92)
    mat_dust = make_wispy_dust_material("ConcreteDustWispy")

    # High-poly barriers/lamps/cones/cars (trees swapped to chunky stylized Pixar clusters below -> 3x faster & cohesive!)
    lib_barrier = import_photoreal_asset("barrier", PHOTOREAL_ROOT / "models" / "concrete_road_barrier_02" / "concrete_road_barrier_02.gltf", target_height=0.86)
    lib_lamp = import_photoreal_asset("lamp", PHOTOREAL_ROOT / "models" / "street_lamp_01" / "street_lamp_01.gltf", target_height=4.8)
    lib_cone = import_photoreal_asset("cone", GAME_ASSETS_ROOT / "meshes" / "urban" / "traffic_cone" / "TrafficCone.gltf", target_height=0.64)
    lib_tool_cart = import_photoreal_asset("tool_cart", GAME_ASSETS_ROOT / "meshes" / "props" / "tool_cart" / "tool_cart_1k.gltf", target_height=0.92)
    lib_boulder = import_photoreal_asset("boulder", PHOTOREAL_ROOT / "models" / "boulder_01" / "boulder_01.gltf", target_height=0.45)
    lib_rocks = import_photoreal_asset("rocks", PHOTOREAL_ROOT / "models" / "coast_land_rocks_02" / "coast_land_rocks_02.gltf", target_height=2.4)
    # Give concrete road barriers smooth stylized painted cream-gray tone!
    for o_b in lib_barrier.objects:
        if o_b.type == "MESH" and o_b.data:
            o_b.data.materials.clear()
            o_b.data.materials.append(mat_concrete)
    # EXACT PROBE-VERIFIED FORWARD AXES (local front bumper = +X for BOTH cars!):
    # - ferrari.glb: lights (front) = +Y (+1.85), lights_red (rear) = -Y (-0.91) => rot_z_deg = -90.0 maps +Y -> +X!
    # - CarConcept.glb: BodyHeadlights (front) = -Y (-2.18), BodyTaillights (rear) = +Y (+1.57) => rot_z_deg = +90.0 maps -Y -> +X!
    lib_ferrari = import_photoreal_asset("red_sedan", find_hero_asset("realistic_sedan", GAME_ASSETS_ROOT / "models" / "ferrari" / "ferrari.glb"), target_length=4.45, rot_z_deg=-90.0)
    lib_taxi_car = import_photoreal_asset("taxi_car", find_hero_asset("taxi_sedan", GAME_ASSETS_ROOT / "meshes" / "vehicles" / "car_concept" / "CarConcept.glb"), target_length=4.55, rot_z_deg=90.0)

    def _assert_forward_x(rig_obj, head_names, tail_names, label):
        bpy.context.view_layer.update()
        inv_rig = rig_obj.matrix_world.inverted()
        hx, tx = [], []
        stack = list(rig_obj.children)
        while stack:
            ob = stack.pop()
            stack.extend(ob.children)
            if ob.type != "MESH":
                continue
            nm = ob.name.lower()
            cx = sum((inv_rig @ ob.matrix_world @ Vector(c)).x for c in ob.bound_box) / 8.0
            if any(nm == h or nm.startswith(h + ".") for h in head_names):
                hx.append(cx)
            elif any(nm == t or nm.startswith(t + ".") for t in tail_names):
                tx.append(cx)
        assert hx and tx and (sum(hx) / len(hx)) > (sum(tx) / len(tx)), f"AXIS FAIL {label}: head_x={hx} <= tail_x={tx}!"
        print(f"  [AXIS VERIFIED] {label}: front headlights x={sum(hx)/len(hx):+.2f}m > rear taillights x={sum(tx)/len(tx):+.2f}m (+X forward!)")

    # Calibrate Ferrari to vibrant SATIN storybook crimson (soft animated sheen, zero harsh mirror!)
    for o_f in lib_ferrari.objects:
        if o_f.type != "MESH" or not o_f.data:
            continue
        for m in o_f.data.materials:
            if m and m.node_tree:
                for nd in m.node_tree.nodes:
                    if nd.type == "BSDF_PRINCIPLED":
                        bc = nd.inputs["Base Color"].default_value
                        if bc[0] > 0.45 and bc[1] < 0.25 and bc[2] < 0.25:
                            nd.inputs["Base Color"].default_value = (0.58, 0.08, 0.07, 1.0)
                            nd.inputs["Roughness"].default_value = 0.38
                            nd.inputs["Coat Weight"].default_value = 0.26
                            nd.inputs["Metallic"].default_value = 0.08

    # Recolor CarConcept Taxi -> cheerful SATIN storybook butter-gold + crisp sky-tinted Glass!
    for m in bpy.data.materials:
        ml = m.name.lower()
        if "carmine" in ml and m.node_tree:
            for nd in m.node_tree.nodes:
                if nd.type == "BSDF_PRINCIPLED":
                    nd.inputs["Base Color"].default_value = (0.86, 0.52, 0.04, 1.0)
                    nd.inputs["Roughness"].default_value = 0.34
                    nd.inputs["Metallic"].default_value = 0.08
                    nd.inputs["Coat Weight"].default_value = 0.28
        elif any(gk in ml for gk in ("glass", "window", "windshield", "glaze")) and "skyline" not in ml and m.node_tree:
            nt = m.node_tree
            nt.nodes.clear()
            out_n = nt.nodes.new("ShaderNodeOutputMaterial")
            mix_n = nt.nodes.new("ShaderNodeMixShader")
            tr_n = nt.nodes.new("ShaderNodeBsdfTransparent")
            tr_n.inputs["Color"].default_value = (0.88, 0.94, 0.98, 1.0)
            gl_n = nt.nodes.new("ShaderNodeBsdfGlossy")
            gl_n.inputs["Color"].default_value = (0.85, 0.92, 1.0, 1.0)
            gl_n.inputs["Roughness"].default_value = 0.04
            lw_n = nt.nodes.new("ShaderNodeLayerWeight")
            lw_n.inputs["Blend"].default_value = 0.18
            nt.links.new(lw_n.outputs["Fresnel"], mix_n.inputs["Fac"])
            nt.links.new(tr_n.outputs["BSDF"], mix_n.inputs[1])
            nt.links.new(gl_n.outputs["BSDF"], mix_n.inputs[2])
            nt.links.new(mix_n.outputs["Shader"], out_n.inputs["Surface"])

    # Split Highway Asphalt Deck (2 slabs separated cleanly by steel expansion joint slot!)
    slab_l, base_l = build_split_asphalt_slab("HighwaySlabL", -43.0, -0.18, mat_asphalt, world_col)
    slab_r, base_r = build_split_asphalt_slab("HighwaySlabR", 0.18, 43.0, mat_asphalt, world_col)
    # Recessed dark expansion trench bridging gap underneath steel comb
    trench_obj = create_box("ExpansionTrenchBase", 0.48, 7.6, 0.14, (0.0, 0.0, 0.08), mat_crack_dark, 0.0, world_col)

    create_box("BridgeUnderslab", 88.0, 12.6, 1.05, (0.0, 0.0, -0.58), mat_concrete, 0.06, world_col)
    for px in (-26.0, -11.0, 11.0, 26.0):
        for py in (-3.6, 3.6):
            create_box(f"BridgePier_{px}_{py}", 1.9, 1.9, 6.8, (px, py, -3.6), mat_concrete, 0.08, world_col)
        create_box(f"CrossBeam_{px}", 2.1, 11.6, 0.82, (px, 0.0, -1.15), mat_concrete, 0.06, world_col)

    bpy.ops.mesh.primitive_plane_add(size=420.0, location=(0.0, 0.0, -6.2))
    river = bpy.context.active_object
    river.name = "RiverWaterSurface"
    river.data.materials.append(mat_water)
    for uc in list(river.users_collection):
        uc.objects.unlink(river)
    world_col.objects.link(river)

    # Pulled-in lush North, South, AND East/West rolling storybook hills (smooth grass planes -> fast & clean!)
    north_valley = build_valley_bank("NorthValleyHills", 0.0, 42.0, 180.0, 68.0, -3.4, 15.0, mat_terrain, world_col)
    south_valley = build_valley_bank("SouthValleyHills", 0.0, -34.0, 180.0, 56.0, -3.2, 13.5, mat_terrain, world_col)
    east_ridge = build_valley_bank("EastValleyHills", 56.0, -2.0, 48.0, 110.0, -2.8, 16.0, mat_terrain, world_col)
    west_ridge = build_valley_bank("WestValleyHills", -56.0, -2.0, 48.0, 110.0, -2.8, 16.0, mat_terrain, world_col)

    cull_entries = []  # (root_obj, center_xyz, radius_m, keep_shadow_dist_m, max_dist_m)
    for cl_rt, cl_x, cl_y, cl_z, _ in puffy_clouds:
        cull_entries.append((cl_rt, (cl_x, cl_y, cl_z), 18.0, 0.0, 155.0))

    tree_placements = [
        (-28, 14, 0, 1.15, 20), (-18, 17, 1, 1.05, 85), (-8, 19, 0, 1.2, 145),
        (4, 18, 1, 1.1, 210), (14, 16, 0, 1.15, 300), (25, 14, 1, 1.25, 45),
        (-30, 32, 1, 1.55, 70), (-16, 34, 0, 1.60, 130), (-2, 33, 1, 1.50, 210),
        (12, 34, 0, 1.55, 290), (26, 32, 1, 1.60, 40),
        (-24, -17, 0, 1.15, 60), (-12, -19, 1, 1.10, 190), (-2, -20, 0, 1.20, 310),
        (9, -18, 1, 1.18, 95), (20, -17, 0, 1.25, 155), (30, -21, 1, 1.35, 220),
        (-16, -29, 0, 1.45, 40), (6, -30, 1, 1.50, 180), (18, -28, 0, 1.40, 275),
        (36, -9, 0, 1.45, 30), (42, -3, 1, 1.65, 110), (40, 6, 0, 1.55, 200),
        (32, -12, 1, 1.35, 80), (46, -11, 0, 1.75, 175), (48, 2, 1, 1.85, 260),
    ]
    swaying_trees = []
    for i, (tx, ty, tvar, tsc, trz) in enumerate(tree_placements):
        tz_base = -2.4 if abs(ty) < 25 else 1.8
        t_inst = build_stylized_tree(f"RealTree_{i:02d}", (tx, ty, tz_base), tsc, trz, tvar, mat_trunk, mat_leaf_a, mat_leaf_b, world_col)
        swaying_trees.append((t_inst, math.radians(trz), i * 0.91))
        cull_entries.append((t_inst, (tx, ty, tz_base + 4.8 * tsc), 4.6 * tsc, 12.0, 130.0))

    swaying_shrubs = []
    for i, (sx, sy, ssc, is_rock) in enumerate([
        (-16, 11.5, 1.2, True), (8, 12.2, 1.1, True), (22, 11.8, 2.2, True),
        (-6, 12.8, 1.4, False), (12, 12.5, 1.35, False), (-12, -13.5, 1.45, False),
        (4, -13.8, 1.35, False), (14, -13.2, 1.15, True), (-22, 13.0, 1.5, False), (19, 13.5, 1.5, False),
    ]):
        if is_rock:
            r_inst = spawn_asset_instance(f"RealRock_{i:02d}", lib_rocks if i < 2 else lib_boulder, (sx, sy, -2.5), (0, 0, i * 45), ssc, world_col)
            cull_entries.append((r_inst, (sx, sy, -1.5), 2.8 * ssc, 10.0, 115.0))
        else:
            s_inst = build_stylized_shrub(f"RealShrub_{i:02d}", (sx, sy, -2.5), ssc, mat_leaf_b if i % 2 == 0 else mat_leaf_a, world_col)
            swaying_shrubs.append((s_inst, 0.0, i * 1.37))
            cull_entries.append((s_inst, (sx, sy, -1.9), 1.8 * ssc, 10.0, 115.0))

    # Raised North & South Brick Walkways + Concrete Jersey Barriers + Guardrails + Street Lamps
    for sgn in (-1, 1):
        create_box(f"Walkway_{sgn}", 88.0, 2.25, WALKWAY_Z + 0.14, (0.0, sgn * 5.02, WALKWAY_Z - 0.07), mat_paver, 0.025, world_col)
        bx, b_idx = -36.6, 0
        while bx <= 36.8:
            b_inst = spawn_asset_instance(f"Barrier_{sgn}_{b_idx:02d}", lib_barrier, (bx, sgn * 3.88, 0.12), (0, 0, 0 if sgn > 0 else 180), 1.0, world_col)
            cull_entries.append((b_inst, (bx, sgn * 3.88, 0.55), 1.1, 8.0, 95.0))
            bx += 1.22
            b_idx += 1
        create_box(f"RailTop_{sgn}", 88.0, 0.08, 0.08, (0.0, sgn * 6.08, WALKWAY_Z + 1.02), mat_rail_dark, 0.015, world_col)
        create_box(f"RailMid_{sgn}", 88.0, 0.06, 0.06, (0.0, sgn * 6.08, WALKWAY_Z + 0.56), mat_rail_dark, 0.012, world_col)
        for rx in range(-36, 38, 3):
            rp = create_box(f"RailPost_{sgn}_{rx}", 0.08, 0.08, 1.04, (float(rx), sgn * 6.08, WALKWAY_Z + 0.52), mat_rail_dark, 0.01, world_col)
            cull_entries.append((rp, (float(rx), sgn * 6.08, WALKWAY_Z + 0.52), 0.7, 6.0, 80.0))
        for lx in (-22.0, -8.0, 8.0, 22.0):
            l_inst = spawn_asset_instance(f"StreetLamp_{sgn}_{int(lx)}", lib_lamp, (lx, sgn * 5.90, WALKWAY_Z), (0, 0, 180 if sgn > 0 else 0), 1.0, world_col)
            cull_entries.append((l_inst, (lx, sgn * 5.90, WALKWAY_Z + 2.4), 2.8, 12.0, 110.0))

    # Road Markings stopped cleanly at x = ±0.48 clear of steel expansion comb plate!
    road_markings_objs = []
    for y_off, mat_ln in ((-0.10, mat_yellow_line), (0.10, mat_yellow_line), (-3.48, mat_white_line), (3.48, mat_white_line)):
        road_markings_objs.append(create_box(f"LineL_{y_off}", 40.0, 0.11, 0.014, (-20.48, y_off, 0.168), mat_ln, 0.0, dyn_col))
        road_markings_objs.append(create_box(f"LineR_{y_off}", 40.0, 0.11, 0.014, (20.48, y_off, 0.168), mat_ln, 0.0, dyn_col))

    comb_root = bpy.data.objects.new("SteelExpansionComb", None)
    dyn_col.objects.link(comb_root)
    comb_plate_l = create_box("CombPlateL", 0.32, 7.35, 0.024, (-0.30, 0.0, 0.163), mat_steel, 0.006, dyn_col)
    comb_plate_r = create_box("CombPlateR", 0.32, 7.35, 0.024, (0.30, 0.0, 0.163), mat_steel, 0.006, dyn_col)
    comb_slot = create_box("CombDarkGap", 0.22, 7.32, 0.020, (0.0, 0.0, 0.155), mat_crack_dark, 0.0, dyn_col)
    comb_plate_l.parent = comb_plate_r.parent = comb_slot.parent = comb_root
    for iy in range(-14, 15):
        ty = iy * 0.24
        t_l = create_box(f"ToothL_{iy}", 0.20, 0.09, 0.028, (-0.06, ty, 0.166), mat_steel, 0.005, dyn_col)
        t_r = create_box(f"ToothR_{iy}", 0.20, 0.09, 0.028, (0.06, ty + 0.12, 0.166), mat_steel, 0.005, dyn_col)
        t_l.parent = t_r.parent = comb_root
        if iy % 3 == 0:
            bl = create_box(f"BoltL_{iy}", 0.04, 0.04, 0.018, (-0.34, ty, 0.178), mat_rail_dark, 0.004, dyn_col)
            br = create_box(f"BoltR_{iy}", 0.04, 0.04, 0.018, (0.34, ty, 0.178), mat_rail_dark, 0.004, dyn_col)
            bl.parent = br.parent = comb_root

    # Work Zone Cones + NEW Beveled Highway Utility/Dump Truck at x=-11.0 + Tool Cart!
    work_cones_root = bpy.data.objects.new("WorkZoneCones", None)
    dyn_col.objects.link(work_cones_root)
    work_cone_objs = []
    for idx, (cx, cy) in enumerate([(-3.2, -0.45), (-1.7, -0.45), (0.85, -1.15), (2.2, -0.45), (-2.1, -2.55)]):
        c_inst = spawn_asset_instance(f"WorkCone_{idx}", lib_cone, (cx, cy, eval_bridge_deck_z(cx, 0)), (0, 0, idx * 35), 1.0, dyn_col)
        c_inst.parent = work_cones_root
        work_cone_objs.append(c_inst)
    work_truck_inst = build_highway_utility_truck(dyn_col, mat_truck_yel, mat_steel, mat_rail_dark, _solid("TruckGlass", (0.16, 0.28, 0.42, 1.0), 0.08, 0.45), mat_amber_led)
    work_truck_inst.location = (-5.8, -1.85, eval_bridge_deck_z(-5.8, 0))
    work_truck_inst.parent = work_cones_root
    # Tuck tool cart neatly off north edge clear of f=95 macro camera!
    tool_cart_inst = spawn_asset_instance("EngineerToolCart", lib_tool_cart, (-3.15, 0.92, eval_bridge_deck_z(-3.15, 0)), (0, 0, 22), 1.0, dyn_col)
    tool_cart_inst.parent = work_cones_root
    # Fluttering work-zone safety pennant flag (instant lightweight wind storytelling!)
    flag_pole = create_box("WorkFlagPole", 0.036, 0.036, 1.75, (-3.55, -0.45, 0.16 + 0.875), mat_rail_dark, 0.006, dyn_col)
    flag_pivot = bpy.data.objects.new("WorkFlagPivot", None)
    flag_pivot.location = (-3.55, -0.45, 1.72)
    dyn_col.objects.link(flag_pivot)
    flag_cloth = create_box("WorkFlagCloth", 0.56, 0.025, 0.30, (0.28, 0.0, 0.0), _solid("FlagOrange", (0.94, 0.28, 0.06, 1.0), 0.72), 0.006, dyn_col)
    flag_stripe = create_box("WorkFlagStripe", 0.14, 0.032, 0.30, (0.28, 0.0, 0.0), mat_white_line, 0.004, dyn_col)
    flag_cloth.parent = flag_stripe.parent = flag_pivot
    flag_pole.parent = flag_pivot.parent = work_cones_root

    # Stylized Pastel Diorama City Skyline (warm cream, soft sky-slate & terracotta + crisp white mullions!)
    mat_sky_glass = make_stylized_material("SkylineGlassPBR", (0.08, 0.16, 0.30), (0.14, 0.26, 0.44), rough=0.18, metal=0.35, coat=0.25, noise_scale=2.0, bump_str=0.0)
    mat_sky_cream = make_stylized_material("SkyCream", (0.72, 0.63, 0.50), (0.82, 0.74, 0.62), rough=0.80, noise_scale=1.2, bump_str=0.015)
    mat_sky_slate = make_stylized_material("SkySlate", (0.44, 0.54, 0.68), (0.56, 0.66, 0.78), rough=0.78, noise_scale=1.2, bump_str=0.015)
    mat_brick = make_stylized_material("SkyTerracotta", (0.54, 0.24, 0.18), (0.66, 0.33, 0.24), rough=0.80, noise_scale=1.6, bump_str=0.02)
    for idx_b, (bx, by, bw, bd, bh, bmat) in enumerate([
        (-40, 68, 12, 10, 42, mat_sky_slate), (-24, 72, 14, 11, 56, mat_sky_cream),
        (-8, 66, 11, 10, 38, mat_brick), (12, 74, 13, 11, 54, mat_sky_slate),
        (29, 70, 14, 11, 46, mat_sky_cream), (44, 65, 11, 10, 36, mat_brick),
    ]):
        tw_rt = build_detailed_skyscraper(idx_b, bx, by, bw, bd, bh, bmat, mat_sky_glass, mat_rail_dark, world_col)
        cull_entries.append((tw_rt, (bx, by, 4.5 + bh * 0.5), max(bw, bd, bh) * 0.62, 0.0, 150.0))

    # 3D Signs (`HARI TANPA CRASH` 1->0 flip, `SUHU ASPAL 45°C`, `JEMBATAN TOL 450M`)
    mat_zero_1 = make_emissive_sign_material("ZeroSign1", SIGN_DIR / "zero_1.png", 0.22)
    mat_zero_0 = make_emissive_sign_material("ZeroSign0", SIGN_DIR / "zero_0.png", 0.25)
    mat_heat_sign = make_emissive_sign_material("HeatSign45", SIGN_DIR / "heat_45c.png", 0.50)
    mat_bridge_plate = make_emissive_sign_material("BridgePlate", SIGN_DIR / "bridge_plate.png", 0.20)

    def _sign(n: str, w: float, h: float, loc, mat, col_t):
        mesh = bpy.data.meshes.new(n + "_Mesh")
        bm = bmesh.new()
        f = bm.faces.new((bm.verts.new((-w * 0.5, 0, 0)), bm.verts.new((w * 0.5, 0, 0)), bm.verts.new((w * 0.5, 0, h)), bm.verts.new((-w * 0.5, 0, h))))
        uv = bm.loops.layers.uv.new("UVMap")
        for l, c_uv in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]):
            l[uv].uv = c_uv
        bm.to_mesh(mesh)
        bm.free()
        o = bpy.data.objects.new(n, mesh)
        o.location = loc
        o.data.materials.append(mat)
        col_t.objects.link(o)
        return o

    create_box("ZeroPostL", 0.08, 0.08, 1.45, (-5.1, 5.25, WALKWAY_Z + 0.72), mat_rail_dark, 0.01, world_col)
    create_box("ZeroPostR", 0.08, 0.08, 1.45, (-4.1, 5.25, WALKWAY_Z + 0.72), mat_rail_dark, 0.01, world_col)
    zero_board_obj = _sign("ZeroDaysBoardFace", 1.45, 1.12, (-4.6, 5.20, WALKWAY_Z + 0.92), mat_zero_1, dyn_col)
    _sign("BridgePlateSign", 1.65, 0.52, (-7.2, 3.72, WALKWAY_Z + 0.35), mat_bridge_plate, world_col)

    heat_root = bpy.data.objects.new("Heat45SignGroup", None)
    dyn_col.objects.link(heat_root)
    hp1 = create_box("HeatPostL", 0.07, 0.07, 1.65, (-3.15, 5.88, WALKWAY_Z + 0.82), mat_rail_dark, 0.01, dyn_col)
    hp2 = create_box("HeatPostR", 0.07, 0.07, 1.65, (-1.55, 5.88, WALKWAY_Z + 0.82), mat_rail_dark, 0.01, dyn_col)
    heat_board_obj = _sign("Heat45Sign", 2.05, 0.76, (-2.35, 5.82, WALKWAY_Z + 1.18), mat_heat_sign, dyn_col)
    hp1.parent = hp2.parent = heat_board_obj.parent = heat_root

    # Deep Crimson-Gold Compression Arrows (`>>> <<<`)
    arrow_l = build_glossy_arrow_v13("CompArrowL", 1.0, dyn_col)
    arrow_r = build_glossy_arrow_v13("CompArrowR", -1.0, dyn_col)

    # Jagged Fractured Asphalt Buckle Rubble + Protruding Dark Crack Fissure + Upturned Asphalt Flaps + Wispy Dust!
    fissure_obj = create_box("BuckleFissureCrack", 0.44, 7.2, 0.16, (0.0, 0.0, 1.72), mat_crack_dark, 0.01, dyn_col)
    flap_l = create_box("BuckleFlapL", 0.85, 6.8, 0.14, (-0.42, 0.0, 1.65), mat_asphalt, 0.02, dyn_col)
    flap_r = create_box("BuckleFlapR", 0.85, 6.8, 0.14, (0.42, 0.0, 1.65), mat_asphalt, 0.02, dyn_col)
    flap_l.rotation_euler = (0.0, -0.52, 0.0)
    flap_r.rotation_euler = (0.0, 0.52, 0.0)
    rubble_chunks = [
        (
            create_yutapon_debris_cube(f"RubbleCube_{i:02d}", 0.26 + (i % 3) * 0.11, 0.22 + ((i + 1) % 3) * 0.08, 0.14 + (i % 2) * 0.07, i * 5 + 3, mat_asphalt if i % 3 != 0 else mat_concrete, dyn_col)
            if i % 2 == 0
            else create_jagged_slab(f"RubbleChunk_{i:02d}", 0.18 + (i % 3) * 0.07, 0.15 + ((i + 1) % 3) * 0.06, 0.08 + (i % 2) * 0.05, i * 5 + 3, mat_asphalt, dyn_col)
        )
        for i in range(18)
    ]
    dust_puffs = []
    for i in range(6):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.48, location=(0.0, 0.0, -20.0))
        dp = bpy.context.active_object
        dp.name = f"BuckleDust_{i:02d}"
        dp.data.materials.append(mat_dust)
        for uc in list(dp.users_collection):
            uc.objects.unlink(dp)
        dyn_col.objects.link(dp)
        dust_puffs.append(dp)

    # True Engineered Steel I-Beam X-Ray Cutaway (`f926..1092`) inside Deep-Navy Fresnel Glass!
    xray_root = bpy.data.objects.new("CyclesXRayCutaway", None)
    dyn_col.objects.link(xray_root)
    xray_shell = create_box("XRayDeckShell", 9.4, 7.6, 0.96, (0.0, 0.0, 0.38), mat_xray, 0.06, dyn_col)
    xray_shell.parent = xray_root
    xray_girders = []
    for gy in (-2.2, -0.75, 0.75, 2.2):
        # Black elastomer bearing pads beneath each beam end
        for sx in (-3.85, 3.85):
            pad = create_box(f"ElastPad_{gy}_{sx}", 0.42, 0.42, 0.12, (sx, gy, -0.02), mat_bearing_pad, 0.02, dyn_col)
            pad.parent = xray_root
        for sgn in (-1, 1):
            beam_grp = bpy.data.objects.new(f"IBeam_{gy}_{sgn}", None)
            dyn_col.objects.link(beam_grp)
            beam_grp.parent = xray_root
            web = create_box(f"IWeb_{gy}_{sgn}", 3.75, 0.10, 0.36, (0.0, 0.0, 0.0), mat_thermal, 0.01, dyn_col)
            top_f = create_box(f"ITop_{gy}_{sgn}", 3.75, 0.32, 0.065, (0.0, 0.0, 0.18), mat_thermal, 0.01, dyn_col)
            bot_f = create_box(f"IBot_{gy}_{sgn}", 3.75, 0.32, 0.065, (0.0, 0.0, -0.18), mat_thermal, 0.01, dyn_col)
            bolt_p = create_box(f"IBoltPlate_{gy}_{sgn}", 0.28, 0.42, 0.46, (-sgn * 1.76, 0.0, 0.0), mat_bolt_silver, 0.015, dyn_col)
            for bz in (-0.13, 0.13):
                for by_b in (-0.12, 0.12):
                    st = create_box(f"HexStud_{gy}_{sgn}_{bz}_{by_b}", 0.34, 0.065, 0.065, (-sgn * 1.76, by_b, bz), mat_rail_dark, 0.01, dyn_col)
                    st.parent = beam_grp
            for part in (web, top_f, bot_f, bolt_p):
                part.parent = beam_grp
            xray_girders.append((beam_grp, sgn, gy))

    # Photorealistic Vehicles moved as DIRECT rig hierarchies (so ALL 4 tires spin live by distance / radius!)
    def _mount_direct_car(lib_col, name: str, is_taxi: bool = False):
        rig = bpy.data.objects.new(name, None)
        dyn_col.objects.link(rig)
        wheels = []
        wheel_empties = ("wheel_fl", "wheel_fr", "wheel_rl", "wheel_rr")
        taxi_empties = ("wheelfrontl", "wheelfrontr", "wheelrearl", "wheelrearr")
        for ob in list(lib_col.objects):
            if ob.parent is None:
                ob.parent = rig
            # Move cleanly into active render collection so wheel transforms animate per frame!
            lib_col.objects.unlink(ob)
            dyn_col.objects.link(ob)
            nl = ob.name.lower()
            par_l = ob.parent.name.lower() if ob.parent else ""
            if is_taxi:
                # Straighten CarConcept.glb baked -30 deg front-wheel steer & X-roll quaternions!
                if ob.type == "EMPTY" and nl in taxi_empties:
                    ob.rotation_mode = "XYZ"
                    ob.rotation_euler = (0.0, 0.0, 0.0)
                elif ob.type == "MESH" and par_l in taxi_empties and ("rim" in nl or "brakedisc" in nl):
                    ob.rotation_mode = "XYZ"
                    wheels.append(ob)
            else:
                # Ferrari: ONLY spin tire/rim/wheel meshes under wheel_fl/fr/rl/rr (NEVER steering_wheel or brake calipers!)
                if ob.type == "MESH" and par_l in wheel_empties and any(k in nl for k in ("tire", "rim", "wheel")):
                    ob.rotation_mode = "XYZ"
                    wheels.append(ob)
        return rig, wheels

    red_sedan, red_wheels = _mount_direct_car(lib_ferrari, "RedSedan_Photoreal", is_taxi=False)
    red_sedan.location = (-18.0, -1.85, 0.16)
    taxi_car, taxi_wheels = _mount_direct_car(lib_taxi_car, "TaxiCar_Photoreal", is_taxi=True)
    taxi_car.location = (12.0, 1.85, 0.16)
    taxi_car.rotation_euler = (0.0, 0.0, math.pi)
    # Transverse TAXI roof sign (narrow lengthwise X=0.28, wide side-to-side Y=0.72!)
    taxi_base = create_box("TaxiRoofBase", 0.34, 0.78, 0.10, (0.0, 0.0, 1.38), mat_rail_dark, 0.02, dyn_col)
    taxi_sign = create_box("TaxiRoofLight", 0.28, 0.70, 0.22, (0.0, 0.0, 1.51), _solid("TaxiBeacon", (1.0, 0.72, 0.02, 1.0), 0.18, 0.0, emit=2.6), 0.04, dyn_col)
    taxi_base.parent = taxi_sign.parent = taxi_car
    print(f"  [WHEELS] Ferrari spin={sorted(w.name for w in red_wheels)}")
    print(f"  [WHEELS] Taxi spin={sorted(w.name for w in taxi_wheels)}")
    _assert_forward_x(red_sedan, ("lights",), ("lights_red",), "Ferrari")
    _assert_forward_x(taxi_car, ("bodyheadlights",), ("bodytaillights",), "TaxiCar")

    # Invisible 3D Mannequin Shadow-Casters -> real diagonal ray-traced actor shadows parallel to SunKey!
    sh_eng = create_shadow_proxy_actor("Shadow_Insinyur", (*ENG_WORK_XY, 0.16), 1.68, shad_col)
    sh_bos = create_shadow_proxy_actor("Shadow_BosCEO", (*BOS_XY, WALKWAY_Z), 1.76, shad_col)
    sh_nenek = create_shadow_proxy_actor("Shadow_Nenek", (-2.8, 4.95, WALKWAY_Z), 1.52, shad_col)
    sh_bocah = create_shadow_proxy_actor("Shadow_Bocah", (-1.75, 4.82, WALKWAY_Z), 1.24, shad_col)
    sh_rep = create_shadow_proxy_actor("Shadow_Reporter", (*REP_XY, WALKWAY_Z), 1.62, shad_col)
    sh_cam = create_shadow_proxy_actor("Shadow_Cameraman", (*CAMMAN_XY, WALKWAY_Z), 1.68, shad_col)
    sh_spot = create_shadow_proxy_actor("Shadow_Spotter", (*SPOT_XY, WALKWAY_Z), 1.60, shad_col)
    sh_pol = create_shadow_proxy_actor("Shadow_Polisi", (*POL_XY, WALKWAY_Z), 1.70, shad_col)

    def _set_vis(obj, vis: bool):
        if obj.hide_render == (not vis):
            return
        obj.hide_render = not vis
        obj.hide_viewport = not vis
        for ch in obj.children:
            _set_vis(ch, vis)

    def _cull_by_camera_frustum(c_pos, c_tgt, vfov_deg: float, roll_deg: float) -> tuple[int, int]:
        """Dynamic camera-cone + shadow-margin culling: show what reaches the camera, hide what's passed/off-screen!"""
        c_v = Vector(c_pos)
        t_v = Vector(c_tgt)
        fwd = (t_v - c_v)
        if fwd.length < 1e-4:
            return len(cull_entries), 0
        fwd.normalize()
        world_up = Vector((0.0, 0.0, 1.0))
        right = fwd.cross(world_up)
        if right.length < 1e-4:
            right = Vector((1.0, 0.0, 0.0))
        right.normalize()
        up = right.cross(fwd).normalized()
        # Generous padding for Dutch tilt + reflections + soft penumbra shadow casters near target!
        tan_v = math.tan(math.radians(min(130.0, vfov_deg * 1.40)) * 0.5)
        tan_h = tan_v * (1080.0 / 1920.0) * 1.32
        culled = 0
        for obj, ctr, rad, shad_r, max_d in cull_entries:
            cv = Vector(ctr)
            rel = cv - c_v
            d_sq = rel.length_squared
            # Keep objects close to camera target so cast shadows never pop!
            in_shadow_keep = (shad_r > 0.0) and ((cv - t_v).length < (shad_r + rad))
            if in_shadow_keep:
                _set_vis(obj, True)
                continue
            if d_sq > (max_d + rad) ** 2:
                _set_vis(obj, False)
                culled += 1
                continue
            z_cam = rel.dot(fwd)
            if z_cam < -(rad + shad_r * 0.5):
                _set_vis(obj, False)
                culled += 1
                continue
            z_safe = max(0.25, z_cam)
            x_cam = abs(rel.dot(right))
            y_cam = abs(rel.dot(up))
            vis = (x_cam <= z_safe * tan_h + rad + shad_r * 0.35) and (y_cam <= z_safe * tan_v + rad + shad_r * 0.35)
            _set_vis(obj, vis)
            if not vis:
                culled += 1
        return len(cull_entries), culled

    prev_buckle_active = [True]  # Force initial write on frame 0
    last_cull_stat = [0, 0]

    def update_frame(f_global: int, cam_override=None, hide_front_cone: bool = False) -> None:
        f = 0 if f_global >= F_LOOP_0 else f_global
        in_work = f < F_SEAMLESS_0 or f_global >= F_LOOP_0
        is_heat = F_HEATWAVE_0 <= f < F_XRAY_0
        is_buckle = F_BUCKLE_POP <= f < F_XRAY_0
        is_xray = F_XRAY_0 <= f < F_COMB_0
        has_comb = in_work or is_xray or f >= F_COMB_0

        from mathutils import Quaternion
        if cam_override:
            if len(cam_override) == 4:
                c_pos, c_tgt, vfov_deg, roll_deg = cam_override
            else:
                c_pos, c_tgt, vfov_deg = cam_override
                roll_deg = 0.0
        else:
            c_pos, c_tgt, vfov_deg, roll_deg = eval_camera_blender(f_global)
        cam_obj.location = c_pos
        direction = Vector(c_tgt) - Vector(c_pos)
        base_q = direction.to_track_quat("-Z", "Y")
        if abs(roll_deg) > 1e-4:
            base_q = base_q @ Quaternion((0.0, 0.0, 1.0), math.radians(roll_deg))
        cam_obj.rotation_euler = base_q.to_euler()
        cam_data.lens = 18.0 / math.tan(math.radians(vfov_deg) * 0.5)
        cam_data.dof.focus_distance = max(2.0, direction.length)

        # Studio v15.0 Dynamic Sky & Long-Shadow Sun (Crisp Blue Midday <-> High-Contrast Amber/Cool-Indigo Heatwave — ZERO washed-out pastel pink!)
        sun_obj.data.color = (1.0, 0.72, 0.36) if is_heat else (1.0, 0.93, 0.78)
        sun_obj.data.energy = 5.2 if is_heat else 4.6
        sun_obj.rotation_euler = tuple(math.radians(a) for a in ((66.0, 18.0, -42.0) if is_heat else (58.0, 16.0, -34.0)))
        if sky_ramp is not None:
            el = sky_ramp.color_ramp.elements
            if is_heat:
                el[0].color = (0.18, 0.20, 0.38, 1.0)  # Deep cool-indigo bounce -> rich shadow contrast vs amber sun!
                el[1].color = (0.96, 0.52, 0.16, 1.0)  # Bold golden-amber horizon (zero milky pastel pink!)
                el[2].color = (0.38, 0.30, 0.58, 1.0)
                el[3].color = (0.09, 0.16, 0.42, 1.0)
            else:
                el[0].color = (0.20, 0.32, 0.56, 1.0)
                el[1].color = (0.42, 0.67, 0.96, 1.0)
                el[2].color = (0.12, 0.36, 0.84, 1.0)
                el[3].color = (0.04, 0.16, 0.56, 1.0)
        if mist_mix_node is not None:
            mist_mix_node.inputs[7].default_value = (0.76, 0.48, 0.32, 1.0) if is_heat else (0.46, 0.68, 0.95, 1.0)
        for cl_rt, cl_x, cl_y, cl_z, cl_ph in puffy_clouds:
            cl_rt.location = (cl_x + math.sin(f_global * 0.008 + cl_ph) * 4.5 + f_global * 0.015, cl_y, cl_z)

        # Lightweight zero-BVH-rebuild ambient world life: drifting clouds, flowing river, swaying trees/shrubs, fluttering flag!
        if world_map_node is not None:
            world_map_node.inputs["Rotation"].default_value = (0.0, 0.0, math.radians(35.0 + f_global * 0.012))
        if water_map_node is not None:
            water_map_node.inputs["Location"].default_value = (f_global * 0.032, f_global * 0.015, 0.0)
        for t_ob, t_rz, t_ph in swaying_trees:
            t_ob.rotation_euler = (0.022 * math.sin(f_global * 0.075 + t_ph), 0.016 * math.cos(f_global * 0.062 + t_ph * 1.3), t_rz)
        for s_ob, s_rz, s_ph in swaying_shrubs:
            s_ob.rotation_euler = (0.038 * math.sin(f_global * 0.11 + s_ph), 0.026 * math.cos(f_global * 0.09 + s_ph), s_rz)
        flag_pivot.rotation_euler = (0.06 * math.sin(f_global * 0.42), 0.04 * math.cos(f_global * 0.31), 0.28 * math.sin(f_global * 0.27))

        # Only rebuild & invalidate Cycles BVH when deck ACTUALLY deforms (3x faster static frames!)
        if is_buckle or prev_buckle_active[0]:
            for slab, bxy in ((slab_l, base_l), (slab_r, base_r)):
                md = slab.data
                for i, (vx, _) in enumerate(bxy):
                    md.vertices[i].co.z = eval_bridge_deck_z(vx, f_global)
                md.update()
                slab.update_tag(refresh={"DATA"})
            prev_buckle_active[0] = is_buckle
        _set_vis(trench_obj, not is_xray)
        trench_obj.location = (0.0, 0.0, eval_bridge_deck_z(0.0, f_global) - 0.08)

        for ln_o in road_markings_objs:
            _set_vis(ln_o, (not is_buckle) and (not is_xray))
        _set_vis(comb_root, has_comb)
        _set_vis(work_cones_root, in_work)
        if hide_front_cone and len(work_cone_objs) >= 3:
            # Keep ALL foreground sightline cones out of the hero thumbnail framing!
            for idx_c in (0, 1, 2):
                _set_vis(work_cone_objs[idx_c], False)

        zero_board_obj.data.materials[0] = mat_zero_0 if (f >= F_BUCKLE_POP and f_global < F_LOOP_0) else mat_zero_1
        _set_vis(heat_root, is_heat)

        show_arrows = F_PRESSURE_0 <= f < F_BUCKLE_SHOT
        pulse = math.sin(f * 0.35) * 0.22
        for a_obj, base_x in ((arrow_l, -2.55 + pulse), (arrow_r, 2.55 - pulse)):
            a_obj.location = (base_x, -0.35, 0.88)
            _set_vis(a_obj, show_arrows)

        _set_vis(fissure_obj, is_buckle)
        _set_vis(flap_l, is_buckle)
        _set_vis(flap_r, is_buckle)
        if is_buckle:
            z_cr = eval_bridge_deck_z(0.0, f_global)
            fissure_obj.location = (0.0, 0.0, z_cr + 0.06)
            flap_l.location = (-0.42, 0.0, z_cr + 0.02)
            flap_r.location = (0.42, 0.0, z_cr + 0.02)

        for i, rc in enumerate(rubble_chunks):
            if is_buckle:
                dt = max(0.0, (f - F_BUCKLE_POP) / float(FPS))
                x0 = ((i % 6) - 2.5) * 0.32
                y0 = (((i // 6) % 3) - 1.0) * 1.45 - 0.35
                vx = ((i % 5) - 2.0) * 1.15
                vy = (((i // 5) % 3) - 1.0) * 0.95
                vz = 3.8 + (i % 4) * 0.85
                z_crown = eval_bridge_deck_z(x0, f_global) + 0.06
                z_now = max(z_crown, z_crown + vz * dt - 4.9 * dt * dt)
                rc.location = (x0 + vx * dt, y0 + vy * dt, z_now)
                rc.rotation_euler = (dt * 4.2 + i, dt * 3.5 + i, dt * 2.8)
                _set_vis(rc, True)
            else:
                _set_vis(rc, False)

        for i, dp in enumerate(dust_puffs):
            if is_buckle and (f - F_BUCKLE_POP) < 85:
                dt = max(0.0, (f - F_BUCKLE_POP) / float(FPS))
                dp.location = (((i % 4) - 1.5) * 0.65, ((i // 4) - 0.5) * 1.35 - 0.5, 1.05 + dt * (0.85 + (i % 3) * 0.25))
                sc = 0.65 + dt * 0.95
                dp.scale = (sc, sc, sc * 0.72)
                _set_vis(dp, True)
            else:
                _set_vis(dp, False)

        _set_vis(xray_root, is_xray)
        if is_xray:
            slide = (0.5 + 0.5 * math.sin(f * 0.16)) * 0.24
            for beam_grp, sgn, gy in xray_girders:
                beam_grp.location = (sgn * (2.18 - slide), gy, 0.28)

        tr = eval_traffic(f_global)
        _set_vis(red_sedan, tr["show_red"] and not is_xray)
        if tr["show_red"] and not is_xray:
            rz_f = eval_bridge_deck_z(tr["red_x"] + 1.25, f_global)
            rz_r = eval_bridge_deck_z(tr["red_x"] - 1.25, f_global)
            pitch_r = math.atan2(rz_f - rz_r, 2.5) + tr["red_pitch"]
            susp_r = 0.010 * math.sin(f_global * 0.92) if not is_buckle else 0.0
            red_sedan.location = (tr["red_x"], -1.85, 0.5 * (rz_f + rz_r) + tr["red_jump_z"] + susp_r)
            # Local +X is Ferrari nose -> -pitch_r tilts nose UP when climbing!
            red_sedan.rotation_euler = (0.0, -pitch_r, 0.0)
            # Spin all Ferrari wheels forward strictly matching travel distance / 0.358m radius!
            # (ferrari rot_z=-90 maps wheel local +X -> car -Y right; negative X rot rolls top +Z toward +X forward!)
            w_ang_r = tr["red_x"] / 0.358
            for w_ob in red_wheels:
                w_ob.rotation_euler.x = -w_ang_r

        # Taxi drives -X with local +X nose rotated PI around Z -> -pitch_t tilts nose UP when climbing!
        # (CarConcept rot_z=+90 maps wheel local +X -> car +Y left; positive X rot rolls top +Z toward local +X forward!)
        _set_vis(taxi_car, not is_xray)
        tz_f = eval_bridge_deck_z(tr["taxi_x"] - 1.25, f_global)
        tz_r = eval_bridge_deck_z(tr["taxi_x"] + 1.25, f_global)
        pitch_t = math.atan2(tz_f - tz_r, 2.5)
        susp_t = 0.009 * math.sin(f_global * 0.85 + 1.4)
        taxi_car.location = (tr["taxi_x"], 1.85, 0.5 * (tz_f + tz_r) + susp_t)
        taxi_car.rotation_euler = (0.0, -pitch_t, math.pi)
        w_ang_t = -tr["taxi_x"] / 0.38
        for w_ob in taxi_wheels:
            w_ob.rotation_euler.x = w_ang_t

        ex, ey = ENG_WORK_XY if in_work else ENG_SAFE_XY
        sh_eng.location = (ex, ey, eval_bridge_deck_z(ex, f_global) if in_work else WALKWAY_Z)
        nx, bx, _ = eval_walk_positions(f_global)
        sh_nenek.location = (nx, 4.95, WALKWAY_Z)
        sh_bocah.location = (bx, 4.82, WALKWAY_Z)

        tot_c, hid_c = _cull_by_camera_frustum(c_pos, c_tgt, vfov_deg, roll_deg)
        last_cull_stat[0], last_cull_stat[1] = tot_c, hid_c

        bpy.context.view_layer.update()

    blend_out = OUT_DIR / f"{EP_SLUG}_v13_world.blend"
    update_frame(0)
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_out))
    print(f"[v13.0 Pass 1] Saved Photoreal World -> {blend_out}")

    if qa_frames:
        stills_dir = OUT_DIR / "qa_stills_v13"
        stills_dir.mkdir(parents=True, exist_ok=True)
        rendered: list[Path] = []
        for idx, fr in enumerate(qa_frames):
            scene.frame_set(fr)
            update_frame(fr)
            out_p = stills_dir / f"s{idx:02d}_f{fr}.png"
            scene.render.filepath = str(out_p)
            bpy.ops.render.render(write_still=True)
            rendered.append(out_p)
            pct = 100.0 * last_cull_stat[1] / max(1, last_cull_stat[0])
            print(f"  [v14.1 World QA {idx + 1}/{len(qa_frames)}] f={fr} culled={last_cull_stat[1]}/{last_cull_stat[0]} ({pct:.0f}%) -> {out_p.name}", flush=True)
        cols = 4
        rows = max(1, math.ceil(len(rendered) / cols))
        sheet_p = OUT_DIR / "qa_sheet_v13_world.jpg"
        cmd = ["ffmpeg", "-y", "-v", "error"]
        for rp in rendered:
            cmd += ["-i", str(rp)]
        cmd += ["-filter_complex", f"concat=n={len(rendered)}:v=1:a=0,tile={cols}x{rows}:margin=6:padding=6", "-frames:v", "1", "-q:v", "2", str(sheet_p)]
        subprocess.run(cmd, check=True)
        print(f"[v13.0 Pass 1] World QA sheet -> {sheet_p}")

    if world_scale_check:
        # Studio v15.0 3-Layer World Depth & Human Scale Test (`7tf-im_fLuw` Step 4: head-to-feet scale ref + 3 depth layers!)
        scale_man = bpy.data.objects.new("ScaleRef_168cm", None)
        dyn_col.objects.link(scale_man)
        m_ref = _solid("ScaleRefMagenta", (0.95, 0.22, 0.48, 1.0), 0.55)
        create_box("ScaleRefTorso", 0.36, 0.24, 1.24, (0.0, 0.0, 0.62), m_ref, 0.04, dyn_col).parent = scale_man
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.22, location=(0.0, 0.0, 1.46))
        sh = bpy.context.active_object
        sh.name = "ScaleRefHead"
        sh.data.materials.append(_solid("ScaleRefWhite", (0.98, 0.96, 0.92, 1.0), 0.7))
        for uc in list(sh.users_collection):
            uc.objects.unlink(sh)
        dyn_col.objects.link(sh)
        sh.parent = scale_man
        scale_man.location = (-0.78, -1.52, eval_bridge_deck_z(-0.78, 0))
        scene.render.resolution_percentage = 65
        scene.cycles.samples = max(samples, 16)
        scene.frame_set(0)
        update_frame(0, cam_override=((4.8, -5.8, 2.05), (-0.8, 1.2, 1.15), 62.0))
        sc_p = OUT_DIR / "_v15_world_scale_check.png"
        scene.render.filepath = str(sc_p)
        bpy.ops.render.render(write_still=True)
        _set_vis(scale_man, False)
        print(f"[v15.0 World Scale Check] Saved 3-layer depth & 1.68m human scale ref -> {sc_p}", flush=True)

    if thumb_world:
        scene.render.resolution_percentage = 100
        scene.cycles.samples = max(samples, 48)
        scene.frame_set(12)
        update_frame(12, cam_override=THUMB_CAM, hide_front_cone=True)
        hero_p = OUT_DIR / "_thumb_world_v13.png"
        scene.render.filepath = str(hero_p)
        bpy.ops.render.render(write_still=True)
        print(f"[v13.0 Pass 1] Clean Thumbnail World -> {hero_p}")

    if render_anim or frame_ranges:
        raw_dir = OUT_DIR / out_subdir
        raw_dir.mkdir(parents=True, exist_ok=True)
        scene.render.resolution_percentage = scale_pct
        scene.cycles.samples = samples
        t0 = time.time()
        rendered_now = 0
        def _needs_world_frame(fr_i: int) -> bool:
            if not smart_stride or fr_i in (0, 12, 95, 170, 772, 795, 835, 1145, FRAMES - 1):
                return True
            # Keep stride=1 on fast-action passing cars, buckle jump & comb thump; stride=2 on slow pans!
            if (224 <= fr_i <= 374) or (760 <= fr_i <= 884) or (1092 <= fr_i <= 1195):
                return True
            if any(abs(fr_i - c) <= 2 for c in SHOT_CUTS):
                return True
            return (fr_i % 2) == 0

        if frame_ranges:
            todo_frames = sorted({fr_i for a, b in frame_ranges for fr_i in range(max(0, a), min(FRAMES, b + 1))})
        else:
            todo_frames = [fr_i for fr_i in range(0, FRAMES) if _needs_world_frame(fr_i)]
        print(f"[v15.0 Pass 1] Target world frames: {len(todo_frames)}/{FRAMES} -> {raw_dir.name} (smart_stride={smart_stride}, fast_film={fast_film})", flush=True)
        for idx_t, fr in enumerate(todo_frames):
            out_p = raw_dir / f"frame_{fr:04d}.png"
            if out_p.exists() and out_p.stat().st_size > 15_000:
                continue
            scene.frame_set(fr)
            update_frame(fr)
            scene.render.filepath = str(out_p)
            bpy.ops.render.render(write_still=True)
            rendered_now += 1
            if idx_t % 40 == 0 or idx_t == len(todo_frames) - 1:
                dt = max(0.1, time.time() - t0)
                spf = dt / max(1, rendered_now)
                eta_m = (len(todo_frames) - 1 - idx_t) * spf / 60.0
                print(f"  [v13.2 World Render] {idx_t + 1}/{len(todo_frames)} (f={fr}, {spf:.2f}s/f, ETA {eta_m:.1f}m)", flush=True)


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    ap = argparse.ArgumentParser()
    ap.add_argument("--qa-frames", default="")
    ap.add_argument("--render-anim", action="store_true")
    ap.add_argument("--thumb-world", action="store_true")
    ap.add_argument("--samples", type=int, default=20)
    ap.add_argument("--scale", type=int, default=75)
    ap.add_argument("--fast-film", action="store_true")
    ap.add_argument("--smart-stride", action="store_true")
    ap.add_argument("--world-scale-check", action="store_true")
    ap.add_argument("--frame-ranges", default="", help="Optional comma-separated inclusive ranges e.g. 0-149,490-564")
    ap.add_argument("--out-subdir", default="_v13_world_frames", help="Output folder under out/ for rendered frames")
    args = ap.parse_args(argv)
    q_list = [int(x.strip()) for x in args.qa_frames.split(",") if x.strip()] if args.qa_frames else None
    fr_ranges = None
    if args.frame_ranges:
        fr_ranges = []
        for tok in args.frame_ranges.split(","):
            tok = tok.strip()
            if not tok:
                continue
            a, b = (tok.split("-") + [tok.split("-")[0]])[:2]
            fr_ranges.append((int(a), int(b)))
    build_v13_world(
        qa_frames=q_list,
        render_anim=args.render_anim,
        samples=args.samples,
        scale_pct=args.scale,
        thumb_world=args.thumb_world,
        fast_film=args.fast_film,
        smart_stride=args.smart_stride,
        world_scale_check=args.world_scale_check,
        frame_ranges=fr_ranges,
        out_subdir=args.out_subdir,
    )


if __name__ == "__main__":
    main()
