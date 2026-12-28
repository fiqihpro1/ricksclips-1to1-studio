#!/usr/bin/env python3
"""
Studio v13.4 TRUE 2-PASS FILM HYBRID — Pass 1: Blender 5.3.1 Cycles OptiX Photoreal Classroom/Desk World!
(`tools/blender_v11/pencap_world_v13.py`)

Features:
- Warm sunlit oak workshop/classroom desk (`wood_planks` 2K PBR) + green cutting mat + spiral notebook + mug + books!
- Giant iconic translucent BIC Cristal blue pen cap (with real hollow vent bore vs sealed solid plug)!
- Giant clear hexagonal crystal pen barrel (`Transparent+Glossy` Fresnel glass) with dark ink tube, brass nib, and highlighted side pressure-equalizer hole!
- Deep-navy Fresnel X-Ray airway/trachea cutaway (`F_XRAY_0..F_SAVE_0`):
  - Blocked phase: solid blue cap seals airway + red STOP bounce arrows!
  - Vented phase: hollow cap lets glowing emerald airflow beads stream straight down (8 L/min)!
- Crisp emissive wall boards: "HARI TANPA TERSEDAK" (1 -> 0) & "ISO 11540 • 8 L/MENIT"!
- Invisible `ShadowProxy` actor silhouettes casting real Cycles diagonal ground shadows!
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

from blender_v11.pencap_motion_v13 import (
    BARREL_XY,
    BOS_XY,
    CAP_XY,
    DESK_Z,
    DOKTER_XY,
    F_BLOCK_0,
    F_BOS_0,
    F_DOKTER_0,
    F_LOOP_0,
    F_REDESIGN_0,
    F_SAVE_0,
    F_SIDEHOLE_0,
    F_STAT_0,
    F_XRAY_0,
    FPS,
    FRAMES,
    MURID_XY,
    SHOT_CUTS,
    WORKER_XY,
    eval_camera_blender,
)

EP_SLUG = "kenapa_tutup_pulpen_bolong"
EP_DIR = STUDIO_ROOT / "episodes" / EP_SLUG
OUT_DIR = EP_DIR / "out"
SIGN_DIR = OUT_DIR / "_v13_signs"

# Dedicated hero 0-HUD thumbnail camera matching HybridPenCapThumbV13!
THUMB_CAM = ((1.65, -3.55, 3.05), (-0.28, -0.15, 1.42), 56.0)


def create_box(name: str, sx: float, sy: float, sz: float, loc, mat, bevel_w: float = 0.02, col=None, rot=(0.0, 0.0, 0.0)):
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
                l[uv_layer].uv = (co.x * 0.35, co.y * 0.35)
            elif ay >= ax and ay >= az:
                l[uv_layer].uv = (co.x * 0.35, co.z * 0.35)
            else:
                l[uv_layer].uv = (co.y * 0.35, co.z * 0.35)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    (col or bpy.context.scene.collection).objects.link(obj)
    return obj


def _make_sign_png(path: Path, bg_rgb, border_rgb, top_txt: str, big_txt: str, big_rgb, size=(640, 420)) -> Path:
    if path.exists():
        return path
    from PIL import Image, ImageDraw, ImageFont
    path.parent.mkdir(parents=True, exist_ok=True)
    im = Image.new("RGB", size, bg_rgb)
    d = ImageDraw.Draw(im)
    d.rectangle([8, 8, size[0] - 9, size[1] - 9], outline=border_rgb, width=14)
    def _f(sz):
        for p in ("C:/Windows/Fonts/ariblk.ttf", "C:/Windows/Fonts/arialbd.ttf"):
            if Path(p).exists():
                return ImageFont.truetype(p, sz)
        return ImageFont.load_default()
    d.text((size[0] // 2, int(size[1] * 0.24)), top_txt, fill=border_rgb, font=_f(44), anchor="mm")
    d.text((size[0] // 2, int(size[1] * 0.64)), big_txt, fill=big_rgb, font=_f(150 if len(big_txt) <= 2 else 68), anchor="mm")
    im.save(path, "PNG")
    return path


def build_giant_pen_cap(name: str, mat_blue, mat_dark_hole, mat_clip, col, is_solid: bool):
    import bpy
    grp = bpy.data.objects.new(name, None)
    col.objects.link(grp)
    # Tapered conical cap body (bottom r=0.46, top r=0.36, height=2.05) — SMOOTH SHADED!
    bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=0.46, radius2=0.36, depth=2.05, location=(0.0, 0.0, 1.025))
    body = bpy.context.active_object
    body.name = f"{name}_Body"
    bpy.ops.object.shade_smooth()
    body.data.materials.append(mat_blue)
    for uc in list(body.users_collection):
        uc.objects.unlink(body)
    col.objects.link(body)
    body.parent = grp

    # Iconic top rim ring (slightly proud ridge)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.30, minor_radius=0.068, major_segments=48, minor_segments=16, location=(0.0, 0.0, 2.04))
    rim = bpy.context.active_object
    rim.name = f"{name}_TopRim"
    bpy.ops.object.shade_smooth()
    rim.data.materials.append(mat_blue)
    for uc in list(rim.users_collection):
        uc.objects.unlink(rim)
    col.objects.link(rim)
    rim.parent = grp

    if is_solid:
        # Solid flat sealed cap plug
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.31, depth=0.10, location=(0.0, 0.0, 2.06))
        plug = bpy.context.active_object
        plug.name = f"{name}_SolidPlug"
        plug.data.materials.append(mat_blue)
        for uc in list(plug.users_collection):
            uc.objects.unlink(plug)
        col.objects.link(plug)
        plug.parent = grp
    else:
        # Deep concave hollow ventilation bore recessed cleanly inside top rim!
        bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.23, depth=0.32, location=(0.0, 0.0, 1.92))
        bore = bpy.context.active_object
        bore.name = f"{name}_VentHole"
        bpy.ops.object.shade_smooth()
        bore.data.materials.append(mat_dark_hole)
        for uc in list(bore.users_collection):
            uc.objects.unlink(bore)
        col.objects.link(bore)
        bore.parent = grp

    # Classic side pocket clip curving down -X
    clip_top = create_box(f"{name}_ClipTop", 0.34, 0.20, 0.14, (-0.42, 0.0, 1.88), mat_clip, 0.03, col)
    clip_arm = create_box(f"{name}_ClipArm", 0.10, 0.20, 1.55, (-0.58, 0.0, 1.15), mat_clip, 0.025, col, rot=(0.0, -0.05, 0.0))
    clip_tab = create_box(f"{name}_ClipTab", 0.18, 0.22, 0.14, (-0.52, 0.0, 0.38), mat_clip, 0.03, col)
    clip_top.parent = clip_arm.parent = clip_tab.parent = grp
    return grp


def build_giant_pen_barrel(name: str, mat_crystal, mat_ink, mat_brass, mat_silver, mat_hole_ring, mat_dark_hole, col):
    import bpy
    grp = bpy.data.objects.new(name, None)
    col.objects.link(grp)
    # Iconic hexagonal clear crystal barrel (6 sides!)
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.36, depth=3.15, location=(0.0, 0.0, 1.95))
    barrel = bpy.context.active_object
    barrel.name = f"{name}_HexCrystal"
    barrel.data.materials.append(mat_crystal)
    for uc in list(barrel.users_collection):
        uc.objects.unlink(barrel)
    col.objects.link(barrel)
    barrel.parent = grp

    # Inner dark navy ink cartridge tube
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.12, depth=2.95, location=(0.0, 0.0, 1.85))
    ink = bpy.context.active_object
    ink.name = f"{name}_InkTube"
    ink.data.materials.append(mat_ink)
    for uc in list(ink.users_collection):
        uc.objects.unlink(ink)
    col.objects.link(ink)
    ink.parent = grp

    # Brass cone nib + silver roller ball at bottom base stand
    bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=0.06, radius2=0.34, depth=0.45, location=(0.0, 0.0, 0.28))
    nib = bpy.context.active_object
    nib.name = f"{name}_BrassNib"
    nib.data.materials.append(mat_brass)
    for uc in list(nib.users_collection):
        uc.objects.unlink(nib)
    col.objects.link(nib)
    nib.parent = grp

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.068, location=(0.0, 0.0, 0.068))
    ball = bpy.context.active_object
    ball.name = f"{name}_RollerBall"
    ball.data.materials.append(mat_silver)
    for uc in list(ball.users_collection):
        uc.objects.unlink(ball)
    col.objects.link(ball)
    ball.parent = grp

    # Blue top plug cap on barrel
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.34, depth=0.22, location=(0.0, 0.0, 3.60))
    plug = bpy.context.active_object
    plug.name = f"{name}_TopEndPlug"
    plug.data.materials.append(mat_ink)
    for uc in list(plug.users_collection):
        uc.objects.unlink(plug)
    col.objects.link(plug)
    plug.parent = grp

    # TINY SIDE PRESSURE-EQUALIZER HOLE (front-facing -Y wall at z = 1.12m, highlighted with glowing ring!)
    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.085, depth=0.14, location=(0.0, -0.34, 1.12), rotation=(math.pi / 2, 0.0, 0.0))
    s_hole = bpy.context.active_object
    s_hole.name = f"{name}_SidePressureHole"
    s_hole.data.materials.append(mat_dark_hole)
    for uc in list(s_hole.users_collection):
        uc.objects.unlink(s_hole)
    col.objects.link(s_hole)
    s_hole.parent = grp

    bpy.ops.mesh.primitive_torus_add(major_radius=0.14, minor_radius=0.028, major_segments=24, minor_segments=10, location=(0.0, -0.37, 1.12), rotation=(math.pi / 2, 0.0, 0.0))
    s_ring = bpy.context.active_object
    s_ring.name = f"{name}_SideHoleRing"
    s_ring.data.materials.append(mat_hole_ring)
    for uc in list(s_ring.users_collection):
        uc.objects.unlink(s_ring)
    col.objects.link(s_ring)
    s_ring.parent = grp
    return grp, s_ring


def build_v13_world(
    qa_frames: list[int] | None = None,
    render_anim: bool = False,
    samples: int = 12,
    scale_pct: int = 55,
    thumb_world: bool = False,
    fast_film: bool = True,
    smart_stride: bool = True,
) -> None:
    import bpy
    from mathutils import Quaternion, Vector
    from blender_v11.cycles_engine import (
        clear_scene,
        create_shadow_proxy_actor,
        make_emissive_sign_material,
        make_pbr_material,
        make_xray_fresnel_material,
        set_hdri_world,
        setup_cycles_optix_scene,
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

    # Warm sunlit interior/studio HDRI with crisp stylized-photoreal contrast (AgX exposure -0.45!)
    scene.view_settings.exposure = -0.45
    hdri_path = STUDIO_ROOT / "public" / "sky" / "comfy_cafe_2k.hdr"
    if not hdri_path.exists():
        hdri_path = STUDIO_ROOT / "public" / "sky" / "poly_haven_studio_2k.hdr"
    world, sun_obj = set_hdri_world(scene, hdri_path, strength=0.88, rot_z_deg=20.0, sun_energy=3.4, sun_rot_deg=(48.0, 12.0, -34.0))
    world_map_node = next((nd for nd in world.node_tree.nodes if nd.type == "MAPPING"), None)

    cam_data = bpy.data.cameras.new("MainCamera")
    cam_data.sensor_fit = "VERTICAL"
    cam_data.sensor_height = 36.0
    cam_data.clip_start = 0.1
    cam_data.clip_end = 120.0
    cam_data.dof.use_dof = True
    cam_data.dof.aperture_fstop = 7.1
    cam_obj = bpy.data.objects.new("MainCamera", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    world_col = bpy.data.collections.new("DeskWorldV13")
    scene.collection.children.link(world_col)
    dyn_col = bpy.data.collections.new("DynamicStoryV13")
    scene.collection.children.link(dyn_col)
    xray_col = bpy.data.collections.new("XRayAirwayV13")
    scene.collection.children.link(xray_col)
    shad_col = bpy.data.collections.new("ActorShadowProxiesV13")
    scene.collection.children.link(shad_col)

    def _solid(n, rgba, rough=0.38, metal=0.0, emit=0.0, alpha=1.0):
        m = bpy.data.materials.new(n)
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = rgba
        b.inputs["Roughness"].default_value = rough
        b.inputs["Metallic"].default_value = metal
        if emit > 0:
            b.inputs["Emission Color"].default_value = rgba
            b.inputs["Emission Strength"].default_value = emit
        if alpha < 1.0:
            b.inputs["Alpha"].default_value = alpha
        return m

    # Calibrated rich filmic materials (punchy BIC royal blue, rich oak, emerald/crimson airflow under AgX!)
    mat_desk = make_pbr_material("PBR_OakDesk", "wood_planks", scale=(0.45, 0.45, 0.45), tint=(0.86, 0.66, 0.46), rough_scale=0.80, normal_strength=0.60, bump_strength=0.12)
    mat_wall = _solid("ClassroomWall", (0.76, 0.70, 0.61, 1.0), 0.88)
    mat_wall_trim = _solid("WallTrimOak", (0.36, 0.21, 0.12, 1.0), 0.66)
    mat_mat_green = _solid("CuttingMatGreen", (0.06, 0.24, 0.17, 1.0), 0.78)
    mat_cap_blue = _solid("BicCapBlue", (0.03, 0.14, 0.62, 1.0), 0.20, 0.08)
    mat_clip_blue = _solid("BicClipBlue", (0.02, 0.11, 0.50, 1.0), 0.22, 0.10)
    mat_dark_hole = _solid("VentHoleInterior", (0.02, 0.03, 0.06, 1.0), 0.94)
    mat_ink_navy = _solid("InkTubeNavy", (0.04, 0.07, 0.26, 1.0), 0.24, 0.10)
    mat_brass = _solid("NibBrass", (0.80, 0.58, 0.18, 1.0), 0.22, 0.92)
    mat_silver = _solid("NibSilver", (0.84, 0.87, 0.92, 1.0), 0.18, 0.95)
    mat_paper = _solid("NotebookPaper", (0.92, 0.89, 0.82, 1.0), 0.85)
    mat_cover_red = _solid("NotebookRed", (0.58, 0.12, 0.10, 1.0), 0.52)
    mat_cover_yel = _solid("BookYellow", (0.78, 0.56, 0.12, 1.0), 0.56)
    mat_cover_grn = _solid("BookGreen", (0.12, 0.40, 0.22, 1.0), 0.58)
    mat_mug = _solid("CeramicMugCream", (0.88, 0.82, 0.72, 1.0), 0.22)
    mat_pencil = _solid("PencilYellow", (0.88, 0.60, 0.08, 1.0), 0.42)
    mat_ring_glow = _solid("SideHoleHighlight", (1.0, 0.76, 0.08, 1.0), 0.22, 0.0, emit=3.6)
    mat_red_stop = _solid("AirBlockedRed", (0.95, 0.08, 0.05, 1.0), 0.20, 0.0, emit=3.2)
    mat_grn_flow = _solid("AirFlowEmerald", (0.04, 0.88, 0.34, 1.0), 0.18, 0.0, emit=3.6)
    mat_xray_tube = make_xray_fresnel_material("CyclesXRayTracheaNavy")
    mat_xray_bg = _solid("XRayBlueprintWall", (0.05, 0.12, 0.26, 1.0), 0.92)

    # Clear crystal Fresnel plastic barrel shader (Transparent + Glossy!)
    mat_crystal = bpy.data.materials.new("CrystalPenPlastic")
    nt = mat_crystal.node_tree
    nt.nodes.clear()
    out_n = nt.nodes.new("ShaderNodeOutputMaterial")
    mix_n = nt.nodes.new("ShaderNodeMixShader")
    tr_n = nt.nodes.new("ShaderNodeBsdfTransparent")
    tr_n.inputs["Color"].default_value = (0.84, 0.91, 0.98, 1.0)
    gl_n = nt.nodes.new("ShaderNodeBsdfGlossy")
    gl_n.inputs["Color"].default_value = (0.88, 0.94, 1.0, 1.0)
    gl_n.inputs["Roughness"].default_value = 0.06
    lw_n = nt.nodes.new("ShaderNodeLayerWeight")
    lw_n.inputs["Blend"].default_value = 0.26
    nt.links.new(lw_n.outputs["Fresnel"], mix_n.inputs["Fac"])
    nt.links.new(tr_n.outputs["BSDF"], mix_n.inputs[1])
    nt.links.new(gl_n.outputs["BSDF"], mix_n.inputs[2])
    nt.links.new(mix_n.outputs["Shader"], out_n.inputs["Surface"])

    # --- 1. Sunlit Classroom / Design Workshop Desk (zero empty voids on all 4 horizons!) ---
    create_box("OakDeskTop", 28.0, 22.0, 0.6, (0.0, 0.0, -0.30), mat_desk, 0.06, world_col)
    create_box("CuttingMat", 5.8, 3.6, 0.032, (0.35, 0.15, 0.016), mat_mat_green, 0.01, world_col)
    # Surrounding cream plaster walls + oak wainscoting trim
    create_box("BackWall", 28.0, 0.5, 14.0, (0.0, 6.2, 6.2), mat_wall, 0.02, world_col)
    create_box("LeftWall", 0.5, 22.0, 14.0, (-10.5, 0.0, 6.2), mat_wall, 0.02, world_col)
    create_box("RightWall", 0.5, 22.0, 14.0, (10.5, 0.0, 6.2), mat_wall, 0.02, world_col)
    create_box("WallTrimBack", 28.0, 0.24, 0.55, (0.0, 5.92, 0.275), mat_wall_trim, 0.03, world_col)
    # Bright sunlit window frame on right-back wall (cleanly clear of ISO 11540 sign!)
    win_glow = _solid("WindowDaylight", (0.98, 0.95, 0.86, 1.0), 0.1, emit=2.1)
    create_box("WindowGlass", 4.0, 0.12, 4.2, (4.85, 5.88, 3.65), win_glow, 0.01, world_col)
    for wx in (2.85, 4.85, 6.85):
        create_box(f"WinMullionV_{wx}", 0.16, 0.22, 4.4, (wx, 5.84, 3.65), mat_wall_trim, 0.02, world_col)
    for wz in (1.55, 3.65, 5.75):
        create_box(f"WinMullionH_{wz}", 4.2, 0.22, 0.16, (4.85, 5.84, wz), mat_wall_trim, 0.02, world_col)

    # Rich classroom/desk micro-props (bookshelf stacks, notebook, coffee mug, pencil!)
    create_box("NotebookBase", 2.25, 1.65, 0.16, (-2.85, 2.35, 0.08), mat_cover_red, 0.02, world_col, rot=(0, 0, 0.18))
    create_box("NotebookPages", 2.15, 1.55, 0.14, (-2.85, 2.35, 0.17), mat_paper, 0.01, world_col, rot=(0, 0, 0.18))
    # Colorful stacked books against back wall left
    for i, (bx, by, bz, bw, bd, bh, bm) in enumerate([
        (-5.2, 4.4, 0.35, 1.8, 1.3, 0.70, mat_cover_grn),
        (-5.1, 4.35, 1.02, 1.6, 1.2, 0.62, mat_cover_yel),
        (-5.3, 4.38, 1.56, 1.4, 1.1, 0.44, mat_cover_red),
    ]):
        create_box(f"BackBook_{i}", bw, bd, bh, (bx, by, bz), bm, 0.03, world_col, rot=(0, 0, (i - 1) * 0.12))
    # Giant ceramic mug on far right desk
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.68, depth=1.35, location=(4.85, 2.45, 0.675))
    mug = bpy.context.active_object
    mug.data.materials.append(mat_mug)
    for uc in list(mug.users_collection):
        uc.objects.unlink(mug)
    world_col.objects.link(mug)
    # Resting giant yellow pencil
    create_box("GiantPencil", 3.6, 0.22, 0.22, (-0.25, 2.85, 0.11), mat_pencil, 0.05, world_col, rot=(0, 0, -0.09))

    # Crisp Emissive Signs on back wall (`HARI TANPA TERSEDAK` 1 -> 0 + `ISO 11540`!)
    sign_1 = _make_sign_png(SIGN_DIR / "zero_1.png", (248, 250, 252), (22, 163, 74), "HARI TANPA TERSEDAK", "1", (21, 128, 61))
    sign_0 = _make_sign_png(SIGN_DIR / "zero_0.png", (254, 242, 242), (220, 38, 38), "HARI TANPA TERSEDAK", "0", (185, 28, 28))
    sign_iso = _make_sign_png(SIGN_DIR / "iso_8l.png", (20, 48, 86), (56, 189, 248), "STANDAR ISO 11540", "8 L / MENIT", (250, 204, 21))
    mat_z1 = make_emissive_sign_material("SignZero1", sign_1, emit_strength=0.9)
    mat_z0 = make_emissive_sign_material("SignZero0", sign_0, emit_strength=0.95)
    mat_iso = make_emissive_sign_material("SignIso", sign_iso, emit_strength=0.85)

    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(-3.65, 3.85, 2.28), rotation=(math.pi / 2, 0.0, 0.0))
    zero_board = bpy.context.active_object
    zero_board.name = "ZeroChokeBoard"
    zero_board.scale = (2.65, 1.74, 1.0)
    zero_board.data.materials.append(mat_z1)
    for uc in list(zero_board.users_collection):
        uc.objects.unlink(zero_board)
    world_col.objects.link(zero_board)
    create_box("ZeroBoardPostL", 0.08, 0.08, 2.35, (-4.6, 3.92, 1.17), mat_wall_trim, 0.01, world_col)
    create_box("ZeroBoardPostR", 0.08, 0.08, 2.35, (-2.7, 3.92, 1.17), mat_wall_trim, 0.01, world_col)

    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(-0.15, 5.75, 3.65), rotation=(math.pi / 2, 0.0, 0.0))
    iso_board = bpy.context.active_object
    iso_board.name = "IsoSpecBoard"
    iso_board.scale = (2.75, 1.72, 1.0)
    iso_board.data.materials.append(mat_iso)
    for uc in list(iso_board.users_collection):
        uc.objects.unlink(iso_board)
    world_col.objects.link(iso_board)

    # --- 2. Hero Giant BIC Pen Caps (Vented & Solid toggle!) + Giant Crystal Barrel ---
    cap_vented = build_giant_pen_cap("HeroCapVented", mat_cap_blue, mat_dark_hole, mat_clip_blue, dyn_col, is_solid=False)
    cap_solid = build_giant_pen_cap("HeroCapSolid", mat_cap_blue, mat_dark_hole, mat_clip_blue, dyn_col, is_solid=True)
    cap_vented.location = (CAP_XY[0], CAP_XY[1], 0.032)
    cap_solid.location = (CAP_XY[0], CAP_XY[1], 0.032)

    pen_barrel, side_ring = build_giant_pen_barrel(
        "HeroPenBarrel", mat_crystal, mat_ink_navy, mat_brass, mat_silver, mat_ring_glow, mat_dark_hole, dyn_col
    )
    pen_barrel.location = (BARREL_XY[0], BARREL_XY[1], 0.032)

    # --- 3. Deep-Navy Fresnel X-Ray Airway / Trachea Cutaway (`F_XRAY_0..F_SAVE_0`) ---
    xray_wall = create_box("XRayBackdrop", 24.0, 0.4, 16.0, (0.0, 4.5, 4.2), mat_xray_bg, 0.0, xray_col)
    xray_floor = create_box("XRayFloor", 24.0, 12.0, 0.4, (0.0, 0.0, -0.22), mat_xray_bg, 0.0, xray_col)
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.68, depth=4.4, location=(0.0, 0.0, 1.95))
    trachea_outer = bpy.context.active_object
    trachea_outer.name = "TracheaFresnelTube"
    trachea_outer.data.materials.append(mat_xray_tube)
    for uc in list(trachea_outer.users_collection):
        uc.objects.unlink(trachea_outer)
    xray_col.objects.link(trachea_outer)

    xr_cap_solid = build_giant_pen_cap("XRayCapSolid", mat_cap_blue, mat_dark_hole, mat_clip_blue, xray_col, is_solid=True)
    xr_cap_vented = build_giant_pen_cap("XRayCapVented", mat_cap_blue, mat_dark_hole, mat_clip_blue, xray_col, is_solid=False)
    xr_cap_solid.location = (0.0, 0.0, 0.92)
    xr_cap_vented.location = (0.0, 0.0, 1.02)
    xr_cap_solid.scale = (1.12, 1.12, 0.85)
    xr_cap_vented.scale = (1.12, 1.12, 0.78)
    # Glowing emerald central airway bore shaft inside vented cap so airflow path is 100% unmistakable!
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.14, depth=2.35, location=(0.0, -0.05, 1.15))
    vent_shaft = bpy.context.active_object
    vent_shaft.data.materials.append(mat_grn_flow)
    for uc in list(vent_shaft.users_collection):
        uc.objects.unlink(vent_shaft)
    xray_col.objects.link(vent_shaft)
    vent_shaft.parent = xr_cap_vented

    # Animated airflow beads (red bounce-back when blocked; emerald streaming down through vent hole!)
    air_red_beads = []
    air_grn_beads = []
    for i in range(10):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.12, location=(0.0, 0.0, 2.5))
        rb = bpy.context.active_object
        rb.data.materials.append(mat_red_stop)
        for uc in list(rb.users_collection):
            uc.objects.unlink(rb)
        xray_col.objects.link(rb)
        air_red_beads.append(rb)

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.11, location=(0.0, 0.0, 2.5))
        gb = bpy.context.active_object
        gb.data.materials.append(mat_grn_flow)
        for uc in list(gb.users_collection):
            uc.objects.unlink(gb)
        xray_col.objects.link(gb)
        air_grn_beads.append(gb)

    # Solid glowing STOP disc shown under blocked cap
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.60, depth=0.12, location=(0.0, 0.0, 0.84))
    stop_disc = bpy.context.active_object
    stop_disc.data.materials.append(mat_red_stop)
    for uc in list(stop_disc.users_collection):
        uc.objects.unlink(stop_disc)
    xray_col.objects.link(stop_disc)

    # Invisible 3D ShadowProxies matching exact Three.js character height casting real diagonal shadows!
    sh_worker = create_shadow_proxy_actor("ShadowProxy_Worker", (WORKER_XY[0], WORKER_XY[1], DESK_Z), height_m=1.18, parent_col=shad_col)
    sh_bos = create_shadow_proxy_actor("ShadowProxy_Bos", (BOS_XY[0], BOS_XY[1], DESK_Z), height_m=1.18, parent_col=shad_col)
    sh_murid = create_shadow_proxy_actor("ShadowProxy_Murid", (MURID_XY[0], MURID_XY[1], DESK_Z), height_m=1.10, parent_col=shad_col)

    def _set_vis(obj, vis: bool):
        obj.hide_render = not vis
        obj.hide_viewport = not vis
        for ch in obj.children:
            _set_vis(ch, vis)

    def update_frame(f_global: int, cam_override=None) -> None:
        f = 0 if f_global >= F_LOOP_0 else f_global
        is_xray = F_XRAY_0 <= f < F_SAVE_0
        is_solid = (F_BOS_0 <= f < F_REDESIGN_0) or (F_BLOCK_0 <= f < F_DOKTER_0)

        if cam_override:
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
        cam_data.dof.focus_distance = max(1.5, direction.length)

        if world_map_node is not None:
            world_map_node.inputs["Rotation"].default_value = (0.0, 0.0, math.radians(20.0 + f_global * 0.015))

        # Toggle Desk vs Luminous Deep-Navy X-Ray Airway Cutaway!
        for ob in world_col.objects:
            ob.hide_render = is_xray
            ob.hide_viewport = is_xray
        _set_vis(cap_vented, (not is_xray) and (not is_solid))
        _set_vis(cap_solid, (not is_xray) and is_solid)
        _set_vis(pen_barrel, not is_xray)
        _set_vis(sh_worker, not is_xray)
        _set_vis(sh_bos, not is_xray)
        _set_vis(sh_murid, not is_xray)

        # Pulse side pressure-equalizer hole ring brightly during s08!
        side_ring.scale = (1.18 + 0.14 * math.sin(f * 0.35),) * 3 if (F_SIDEHOLE_0 <= f < F_XRAY_0) else (0.95, 0.95, 0.95)
        # Flip Zero-Choke board 1 -> 0 at F_STAT_0, reset cleanly at F_LOOP_0!
        zero_board.data.materials[0] = mat_z0 if (f >= F_STAT_0 and f_global < F_LOOP_0) else mat_z1

        # X-Ray airway visibility & airflow animation
        for ob in xray_col.objects:
            ob.hide_render = not is_xray
            ob.hide_viewport = not is_xray
        if is_xray:
            blocked = f < F_DOKTER_0
            _set_vis(xr_cap_solid, blocked)
            _set_vis(xr_cap_vented, not blocked)
            _set_vis(stop_disc, blocked)
            for i, rb in enumerate(air_red_beads):
                _set_vis(rb, blocked)
                if blocked:
                    t = ((f * 0.065 + i * 0.14) % 1.0)
                    # Bounce off flat top cap at z = 2.75!
                    z = 3.95 - t * 1.18 if t < 0.5 else 2.77 + (t - 0.5) * 1.05
                    rb.location = (math.sin(i * 1.9 + f * 0.1) * 0.34, -0.15, z)
            for i, gb in enumerate(air_grn_beads):
                _set_vis(gb, not blocked)
                if not blocked:
                    t = ((f * 0.08 + i * 0.10) % 1.0)
                    # Stream cleanly RIGHT THROUGH the hollow top bore (x=0, y=0) all the way down into lungs!
                    z = 4.05 - t * 3.85
                    spread = 0.06 if 1.0 < z < 2.8 else 0.24
                    gb.location = (math.sin(i * 2.1 + f * 0.12) * spread, -0.12, z)

        bpy.context.view_layer.update()

    blend_out = OUT_DIR / f"{EP_SLUG}_v13_world.blend"
    update_frame(0)
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_out))
    print(f"[PenCap v13.4 Pass 1] Saved World -> {blend_out}")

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
            print(f"  [PenCap World QA {idx + 1}/{len(qa_frames)}] f={fr} -> {out_p.name}", flush=True)
        cols = 4
        rows = max(1, math.ceil(len(rendered) / cols))
        sheet_p = OUT_DIR / "qa_sheet_v13_world.jpg"
        cmd = ["ffmpeg", "-y", "-v", "error"]
        for rp in rendered:
            cmd += ["-i", str(rp)]
        cmd += ["-filter_complex", f"concat=n={len(rendered)}:v=1:a=0,tile={cols}x{rows}:margin=6:padding=6", "-frames:v", "1", "-q:v", "2", str(sheet_p)]
        subprocess.run(cmd, check=True)
        print(f"[PenCap v13.4 Pass 1] QA sheet -> {sheet_p}")

    if thumb_world:
        scene.render.resolution_percentage = 100
        scene.cycles.samples = max(samples, 32)
        scene.frame_set(12)
        update_frame(12, cam_override=THUMB_CAM)
        hero_p = OUT_DIR / "_thumb_world_v13.png"
        scene.render.filepath = str(hero_p)
        bpy.ops.render.render(write_still=True)
        print(f"[PenCap v13.4 Pass 1] Clean Thumbnail World -> {hero_p}")

    if render_anim:
        raw_dir = OUT_DIR / "_v13_world_frames"
        raw_dir.mkdir(parents=True, exist_ok=True)
        scene.render.resolution_percentage = scale_pct
        scene.cycles.samples = samples
        t0 = time.time()
        rendered_now = 0

        def _needs_frame(fr_i: int) -> bool:
            if not smart_stride or fr_i in (0, 12, 60, 185, 310, 540, 740, 980, 1065, FRAMES - 1):
                return True
            if any(abs(fr_i - c) <= 2 for c in SHOT_CUTS):
                return True
            # Full stride=1 during dynamic X-Ray bead airflow & hook drill; stride=2 on smooth desk pans!
            if (F_XRAY_0 <= fr_i <= F_SAVE_0) or (fr_i < 60):
                return True
            return (fr_i % 2) == 0

        todo = [fr_i for fr_i in range(FRAMES) if _needs_frame(fr_i)]
        print(f"[PenCap v13.4 Pass 1] Target frames: {len(todo)}/{FRAMES} (smart_stride={smart_stride})", flush=True)
        for idx_t, fr in enumerate(todo):
            out_p = raw_dir / f"frame_{fr:04d}.png"
            if out_p.exists() and out_p.stat().st_size > 15_000:
                continue
            scene.frame_set(fr)
            update_frame(fr)
            scene.render.filepath = str(out_p)
            bpy.ops.render.render(write_still=True)
            rendered_now += 1
            if idx_t % 50 == 0 or idx_t == len(todo) - 1:
                dt = max(0.1, time.time() - t0)
                spf = dt / max(1, rendered_now)
                eta_m = (len(todo) - 1 - idx_t) * spf / 60.0
                print(f"  [PenCap World] {idx_t + 1}/{len(todo)} (f={fr}, {spf:.2f}s/f, ETA {eta_m:.1f}m)", flush=True)


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    ap = argparse.ArgumentParser()
    ap.add_argument("--qa-frames", default="")
    ap.add_argument("--render-anim", action="store_true")
    ap.add_argument("--thumb-world", action="store_true")
    ap.add_argument("--samples", type=int, default=10)
    ap.add_argument("--scale", type=int, default=55)
    ap.add_argument("--fast-film", action="store_true")
    ap.add_argument("--smart-stride", action="store_true")
    args = ap.parse_args(argv)
    q_list = [int(x.strip()) for x in args.qa_frames.split(",") if x.strip()] if args.qa_frames else None
    build_v13_world(
        qa_frames=q_list,
        render_anim=args.render_anim,
        samples=args.samples,
        scale_pct=args.scale,
        thumb_world=args.thumb_world,
        fast_film=args.fast_film,
        smart_stride=args.smart_stride,
    )


if __name__ == "__main__":
    main()
