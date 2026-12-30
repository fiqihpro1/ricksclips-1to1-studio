#!/usr/bin/env python3
"""
Studio v14.1 TRUE 2-PASS FILM HYBRID — Pass 1: Blender 5.3.1 Cycles OptiX Stylized Animated 3D Mall Plaza!
(`tools/blender_v11/troli_world_v13.py`)

Episode: `kenapa_roda_troli_selalu_oleng` ("Kenapa Roda Troli Mall Selalu Oleng?")
- Painted vertical sky gradient + soft 5.5° Sun penumbra + puffy 3D clouds + Blender 5.3 Aerial Mist (`compositor_effects`)
- Chunky Pixar cloud-cluster trees & shrubs around all 4 horizons (ZERO alpha foliage cards!)
- Terracotta brick mall plaza promenade + pastel HyperPlaza Mart 24H facade + awnings + planters + benches + signboards
- Hero glossy chrome & cobalt-blue 3D shopping cart with absurd cargo (giant bouncing yellow rubber duck,
  striped watermelon, soda cans, baguette, apples, shifting heavy water jug!) & 4 articulated wheels
  (FR swivel caster shimmies violently ±32..45° with golden vibration ring!)
- Deep-Navy Fresnel X-Ray Caster Cutaway (`F_XRAY_0..F_EXPLODE_0`):
  offset kingpin vs axle ("TRAIL"), pebble impact, red/gold pendulum arrows, twin caster comparison,
  and cracked raceway with 1 mm wobbly bearing balls!
- Dynamic camera-frustum + Cycles native ray culling + invisible ShadowProxy actors!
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

from blender_v11.bridge_world_v13 import (
    build_puffy_clouds,
    build_stylized_shrub,
    build_stylized_sky_world,
    build_stylized_tree,
    create_box,
    make_stylized_material,
    make_stylized_paver_material,
    setup_mist_compositor,
)
from blender_v11.troli_motion_v13 import (
    BOCAH_XY,
    ENGINEER_XY,
    F_EXPLODE_0,
    F_FIX_0,
    F_LOOP_0,
    F_PEBBLE_0,
    F_SWING_0,
    F_TWIN_0,
    F_WHY_0,
    F_XRAY_0,
    FPS,
    FRAMES,
    GRANDMA_XY,
    MANAJER_XY,
    PLAZA_Z,
    SECURITY_XY,
    SHOT_CUTS,
    eval_camera_blender,
    eval_cart_state,
)

EP_SLUG = "kenapa_roda_troli_selalu_oleng"
EP_DIR = STUDIO_ROOT / "episodes" / EP_SLUG
OUT_DIR = EP_DIR / "out"
SIGN_DIR = OUT_DIR / "_v13_signs"

# Dedicated clean 0-HUD thumbnail camera matching HybridTroliThumbV13!
THUMB_CAM = ((2.15, -2.35, 0.96), (0.35, -0.05, 0.56), 56.0)


def _link_clean(obj, col):
    for uc in list(obj.users_collection):
        uc.objects.unlink(obj)
    col.objects.link(obj)
    return obj


def _solid(name: str, rgba, rough: float = 0.42, metal: float = 0.0, coat: float = 0.12, emit: float = 0.0):
    import bpy
    m = bpy.data.materials.new(name)
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgba
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    if emit > 0.0:
        b.inputs["Emission Color"].default_value = rgba
        b.inputs["Emission Strength"].default_value = emit
    return m


def _make_sign_plane(name: str, w: float, h: float, loc, mat, col, rot_z_deg: float = 0.0):
    import bpy, bmesh
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    f = bm.faces.new((
        bm.verts.new((-w * 0.5, 0, 0)),
        bm.verts.new((w * 0.5, 0, 0)),
        bm.verts.new((w * 0.5, 0, h)),
        bm.verts.new((-w * 0.5, 0, h)),
    ))
    uv = bm.loops.layers.uv.new("UVMap")
    for l, c_uv in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        l[uv].uv = c_uv
    bm.to_mesh(mesh)
    bm.free()
    o = bpy.data.objects.new(name, mesh)
    o.location = loc
    o.rotation_euler = (0.0, 0.0, math.radians(rot_z_deg))
    o.data.materials.append(mat)
    col.objects.link(o)
    return o


def build_caster_unit(name: str, mat_chrome, mat_tire, mat_rim, mat_bolt, col, scale: float = 1.0):
    """Articulated swivel caster: origin = vertical kingpin swivel center at floor top bracket z=0.26*scale."""
    import bpy
    piv = bpy.data.objects.new(name, None)
    piv.scale = (scale, scale, scale)
    col.objects.link(piv)

    # Top plate & kingpin collar
    plate = create_box(f"{name}_Plate", 0.14, 0.14, 0.025, (0, 0, 0.25), mat_chrome, 0.008, col)
    plate.parent = piv
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.048, depth=0.048, location=(0, 0, 0.218))
    collar = _link_clean(bpy.context.active_object, col)
    collar.name = f"{name}_Collar"
    bpy.ops.object.shade_smooth()
    collar.data.materials.append(mat_bolt)
    collar.parent = piv

    # Offset angled fork arms (creates real visible TRAIL offset: axle trails at local X = -0.085!)
    for sy in (-0.046, 0.046):
        arm = create_box(f"{name}_Arm_{sy:+.2f}", 0.11, 0.018, 0.15, (-0.045, sy, 0.145), mat_chrome, 0.004, col)
        arm.rotation_euler = (0.0, 0.36, 0.0)
        arm.parent = piv

    # Rotating wheel hub + rubber tire at trailing axle (-0.085, 0.0, 0.105)
    wheel_grp = bpy.data.objects.new(f"{name}_Wheel", None)
    wheel_grp.location = (-0.085, 0.0, 0.105)
    col.objects.link(wheel_grp)
    wheel_grp.parent = piv

    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.105, depth=0.052, location=(0, 0, 0), rotation=(math.pi / 2, 0, 0))
    tire = _link_clean(bpy.context.active_object, col)
    tire.name = f"{name}_Tire"
    bpy.ops.object.shade_smooth()
    tire.data.materials.append(mat_tire)
    tire.parent = wheel_grp

    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.062, depth=0.058, location=(0, 0, 0), rotation=(math.pi / 2, 0, 0))
    rim = _link_clean(bpy.context.active_object, col)
    rim.name = f"{name}_Rim"
    bpy.ops.object.shade_smooth()
    rim.data.materials.append(mat_rim)
    rim.parent = wheel_grp

    # Wheel spoke bar so spin reads unmistakably!
    spoke = create_box(f"{name}_Spoke", 0.10, 0.064, 0.020, (0, 0, 0), mat_bolt, 0.004, col)
    spoke.parent = wheel_grp

    return piv, wheel_grp


def build_shopping_cart(col, mat_chrome, mat_cobalt, mat_tire, mat_rim, mat_bolt):
    """Chunky Pixar-style gleaming chrome & cobalt shopping cart with absurd cargo!"""
    import bpy
    root = bpy.data.objects.new("TroliBelanja_Hero", None)
    col.objects.link(root)

    # Lower tubular frame chassis (z=0.255)
    for sy in (-0.31, 0.31):
        rail = create_box(f"CartBaseRail_{sy:+.2f}", 1.12, 0.042, 0.042, (0.0, sy, 0.255), mat_chrome, 0.01, col)
        rail.parent = root
        # Angled rear push-upright posts
        post = create_box(f"CartPost_{sy:+.2f}", 0.046, 0.046, 0.86, (-0.58, sy, 0.65), mat_chrome, 0.01, col)
        post.rotation_euler = (0.0, -0.18, 0.0)
        post.parent = root
        # Front basket support strut
        fst = create_box(f"CartFrontStrut_{sy:+.2f}", 0.040, 0.040, 0.34, (0.48, sy, 0.42), mat_chrome, 0.01, col)
        fst.parent = root

    for sx in (-0.50, 0.50):
        xbar = create_box(f"CartCross_{sx:+.2f}", 0.042, 0.64, 0.042, (sx, 0.0, 0.255), mat_chrome, 0.01, col)
        xbar.parent = root

    # Glossy cobalt-blue push handle bar at (-0.67, 0.0, 1.05) — exact target for Pembeli's hands!
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.036, depth=0.72, location=(-0.67, 0.0, 1.05), rotation=(math.pi / 2, 0, 0))
    hbar = _link_clean(bpy.context.active_object, col)
    hbar.name = "CartHandleCobalt"
    bpy.ops.object.shade_smooth()
    hbar.data.materials.append(mat_cobalt)
    hbar.parent = root

    # Wire-frame basket cage (bottom floor + top cobalt rim + crisp vertical chrome bars + horizontal rings)
    b_floor = create_box("CartBasketFloor", 0.94, 0.62, 0.030, (0.03, 0.0, 0.50), mat_chrome, 0.008, col)
    b_floor.parent = root
    for rz, mat_r, th in ((0.52, mat_chrome, 0.026), (0.72, mat_chrome, 0.022), (0.92, mat_cobalt, 0.036)):
        sc_f = 1.0 + (rz - 0.52) * 0.24
        lx, ly = 0.94 * sc_f, 0.62 * sc_f
        for sy in (-ly * 0.5, ly * 0.5):
            r1 = create_box(f"BRimY_{rz}_{sy:+.2f}", lx, th, th, (0.04, sy, rz), mat_r, 0.008, col)
            r1.parent = root
        for sx in (-lx * 0.5, lx * 0.5):
            r2 = create_box(f"BRimX_{rz}_{sx:+.2f}", th, ly, th, (0.04 + sx, 0.0, rz), mat_r, 0.008, col)
            r2.parent = root
    # Side vertical wire ribs (reads unmistakably as a shopping cart!)
    for ix in range(-4, 5):
        wx = 0.04 + ix * 0.115
        for sy in (-0.34, 0.34):
            wrib = create_box(f"RibY_{ix}_{sy:+.2f}", 0.014, 0.014, 0.42, (wx, sy, 0.72), mat_chrome, 0.003, col)
            wrib.rotation_euler = (-0.11 if sy > 0 else 0.11, 0.0, 0.0)
            wrib.parent = root
    for iy in range(-2, 3):
        wy = iy * 0.135
        for sx in (-0.48, 0.56):
            wrib2 = create_box(f"RibX_{iy}_{sx:+.2f}", 0.014, 0.014, 0.42, (sx, wy, 0.72), mat_chrome, 0.003, col)
            wrib2.rotation_euler = (0.0, 0.12 if sx > 0 else -0.10, 0.0)
            wrib2.parent = root

    # Child seat front flap (cobalt accent)
    seat = create_box("CartChildSeat", 0.04, 0.56, 0.24, (-0.38, 0.0, 0.78), mat_cobalt, 0.01, col)
    seat.parent = root

    # --- Absurd Comedic Shopping Cargo ---
    mat_duck = _solid("RubberDuckYellow", (0.98, 0.78, 0.05, 1.0), rough=0.32, coat=0.35)
    mat_beak = _solid("RubberDuckBeak", (0.96, 0.32, 0.04, 1.0), rough=0.36)
    mat_eye = _solid("RubberDuckEye", (0.05, 0.05, 0.07, 1.0), rough=0.18)
    mat_melon = _solid("WatermelonGreen", (0.08, 0.44, 0.10, 1.0), rough=0.36, coat=0.25)
    mat_apple = _solid("AppleRed", (0.82, 0.09, 0.09, 1.0), rough=0.30, coat=0.30)
    mat_bread = _solid("BaguetteGold", (0.76, 0.48, 0.18, 1.0), rough=0.78)
    mat_can = _solid("SodaCanRed", (0.84, 0.12, 0.16, 1.0), rough=0.26, metal=0.65)
    mat_jug = _solid("WaterJugCyan", (0.14, 0.58, 0.88, 1.0), rough=0.22, coat=0.45)

    # Giant Yellow Rubber Duck (bounces dynamically!)
    duck_rt = bpy.data.objects.new("CargoRubberDuck", None)
    duck_rt.location = (0.12, 0.06, 0.88)
    col.objects.link(duck_rt)
    duck_rt.parent = root
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.18, location=(0, 0, 0))
    d_body = _link_clean(bpy.context.active_object, col)
    d_body.scale = (1.18, 0.92, 0.78)
    bpy.ops.object.shade_smooth()
    d_body.data.materials.append(mat_duck)
    d_body.parent = duck_rt
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.125, location=(0.14, 0, 0.16))
    d_head = _link_clean(bpy.context.active_object, col)
    bpy.ops.object.shade_smooth()
    d_head.data.materials.append(mat_duck)
    d_head.parent = duck_rt
    bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=0.055, depth=0.11, location=(0.27, 0, 0.14), rotation=(0, math.pi / 2, 0))
    d_beak = _link_clean(bpy.context.active_object, col)
    bpy.ops.object.shade_smooth()
    d_beak.data.materials.append(mat_beak)
    d_beak.parent = duck_rt
    for ey in (-0.065, 0.065):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.022, location=(0.22, ey, 0.21))
        de = _link_clean(bpy.context.active_object, col)
        de.data.materials.append(mat_eye)
        de.parent = duck_rt

    # Big Green Watermelon
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.185, location=(-0.10, -0.08, 0.72))
    melon = _link_clean(bpy.context.active_object, col)
    melon.name = "CargoWatermelon"
    melon.scale = (1.16, 0.94, 0.94)
    bpy.ops.object.shade_smooth()
    melon.data.materials.append(mat_melon)
    melon.parent = root

    # Baguette + apples + soda cans
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.055, depth=0.58, location=(-0.22, 0.18, 0.92), rotation=(0.35, -0.45, 0.2))
    bread = _link_clean(bpy.context.active_object, col)
    bpy.ops.object.shade_smooth()
    bread.data.materials.append(mat_bread)
    bread.parent = root
    for i, (ax, ay, az) in enumerate([(0.34, 0.18, 0.70), (0.36, -0.02, 0.68), (0.28, 0.12, 0.78)]):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.065, location=(ax, ay, az))
        ap = _link_clean(bpy.context.active_object, col)
        bpy.ops.object.shade_smooth()
        ap.data.materials.append(mat_apple)
        ap.parent = root
    for cx_c, cy_c in [(0.34, -0.22), (0.22, -0.24)]:
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.048, depth=0.15, location=(cx_c, cy_c, 0.62))
        cn = _link_clean(bpy.context.active_object, col)
        bpy.ops.object.shade_smooth()
        cn.data.materials.append(mat_can)
        cn.parent = root

    # Heavy Blue Water Jug (causes uneven corner load -> slides smoothly to center during F_FIX_0!)
    jug_rt = bpy.data.objects.new("CargoWaterJug", None)
    jug_rt.location = (0.18, -0.26, 0.68)
    col.objects.link(jug_rt)
    jug_rt.parent = root
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.14, depth=0.34, location=(0, 0, 0.02))
    jg = _link_clean(bpy.context.active_object, col)
    bpy.ops.object.shade_smooth()
    jg.data.materials.append(mat_jug)
    jg.parent = jug_rt
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.045, depth=0.09, location=(0, 0, 0.22))
    jn = _link_clean(bpy.context.active_object, col)
    jn.data.materials.append(mat_cobalt)
    jn.parent = jug_rt

    # Rear Fixed Wheels (`RL`, `RR`)
    rear_wheels = []
    for sy in (-0.31, 0.31):
        wg = bpy.data.objects.new(f"RearWheel_{sy:+.2f}", None)
        wg.location = (-0.48, sy, 0.115)
        col.objects.link(wg)
        wg.parent = root
        bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.115, depth=0.056, location=(0, 0, 0), rotation=(math.pi / 2, 0, 0))
        t = _link_clean(bpy.context.active_object, col)
        bpy.ops.object.shade_smooth()
        t.data.materials.append(mat_tire)
        t.parent = wg
        bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.068, depth=0.062, location=(0, 0, 0), rotation=(math.pi / 2, 0, 0))
        r = _link_clean(bpy.context.active_object, col)
        bpy.ops.object.shade_smooth()
        r.data.materials.append(mat_rim)
        r.parent = wg
        sp = create_box(f"RSpoke_{sy:+.2f}", 0.11, 0.066, 0.022, (0, 0, 0), mat_bolt, 0.004, col)
        sp.parent = wg
        rear_wheels.append(wg)

    # Front Swivel Casters (`FL` smooth, `FR` possessed wobbler!)
    fl_piv, fl_wh = build_caster_unit("CasterFL", mat_chrome, mat_tire, mat_rim, mat_bolt, col, scale=1.0)
    fl_piv.location = (0.48, 0.31, 0.0)
    fl_piv.parent = root
    fr_piv, fr_wh = build_caster_unit("CasterFR", mat_chrome, mat_tire, mat_rim, mat_bolt, col, scale=1.0)
    fr_piv.location = (0.48, -0.31, 0.0)
    fr_piv.parent = root

    # Glowing comic vibration warning ring directly around FR wheel contact patch!
    mat_ring = _solid("WobbleRingAmber", (1.0, 0.56, 0.06, 1.0), rough=0.3, emit=1.6)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.22, minor_radius=0.018, major_segments=32, minor_segments=8, location=(0.40, -0.31, 0.025))
    wob_ring = _link_clean(bpy.context.active_object, col)
    wob_ring.name = "WobbleRingFR"
    wob_ring.data.materials.append(mat_ring)
    wob_ring.parent = root

    return root, fl_piv, fr_piv, [fl_wh, fr_wh] + rear_wheels, duck_rt, melon, jug_rt, wob_ring


def build_xray_caster_stage(col, mat_xray, mat_chrome, mat_tire, mat_rim, mat_bolt):
    """Macro 3.2x Deep-Navy Fresnel X-Ray Caster Cutaway explaining TRAIL, overshoot & 1 mm worn bearing!"""
    import bpy
    xr_root = bpy.data.objects.new("XRayCasterCutaway", None)
    col.objects.link(xr_root)

    mat_kingpin = _solid("XR_KingpinAmber", (1.0, 0.72, 0.08, 1.0), rough=0.22, emit=1.8)
    mat_axle = _solid("XR_AxleCyan", (0.12, 0.80, 1.0, 1.0), rough=0.22, emit=1.8)
    mat_red_em = _solid("XR_DangerRed", (0.96, 0.14, 0.14, 1.0), rough=0.25, emit=1.9)
    mat_green_em = _solid("XR_SmoothGreen", (0.10, 0.90, 0.42, 1.0), rough=0.25, emit=1.8)
    mat_floor = _solid("XR_FloorGrid", (0.06, 0.12, 0.24, 1.0), rough=0.65)
    mat_pebble = _solid("XR_Pebble", (0.95, 0.48, 0.10, 1.0), rough=0.50, emit=0.9)

    # Dark blueprint deck pad beneath cutaway caster
    pad = create_box("XR_BasePad", 10.5, 6.2, 0.12, (0.0, 0.0, -0.06), mat_floor, 0.04, col)
    pad.parent = xr_root

    # Subtle glowing backdrop plate so X-Ray contrasts starkly against deep navy (ZERO BLK crush!)
    wall = create_box("XR_BackWall", 14.0, 0.16, 7.5, (0.0, 3.8, 3.2), _solid("XR_NavyWall", (0.05, 0.10, 0.22, 1.0), rough=0.85), 0.04, col)
    wall.parent = xr_root

    # --- Hero Single Cutaway Caster (centered x=0, scale=4.2!) ---
    hero_piv, hero_wh = build_caster_unit("XR_HeroCaster", mat_xray, mat_tire, mat_rim, mat_bolt, col, scale=4.2)
    hero_piv.location = (0.35, 0.0, 0.0)
    hero_piv.parent = xr_root

    # Glowing vertical KINGPIN axis rod + sleek horizontal trailing AXLE rod + TRAIL bridge bar
    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.042, depth=1.68, location=(0.35, 0.0, 0.84))
    kp = _link_clean(bpy.context.active_object, col)
    kp.data.materials.append(mat_kingpin)
    kp.parent = xr_root

    # NOTE: hero_piv is scaled 4.2x! Keep local axle radius/depth crisp so it reads as a sleek axle rod, NOT a lightsaber!
    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.015, depth=0.19, location=(0.0, 0.0, 0.0), rotation=(math.pi / 2, 0, 0))
    ax = _link_clean(bpy.context.active_object, col)
    ax.data.materials.append(mat_axle)
    ax.parent = hero_piv
    ax.location = (-0.085, 0.0, 0.105)

    trail_bar = create_box("XR_TrailBar", 0.088, 0.016, 0.016, (-0.042, 0.0, 0.105), mat_green_em, 0.003, col)
    trail_bar.parent = hero_piv

    # Oncoming pebble sphere (`F_PEBBLE_0..F_SWING_0`)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.14, location=(1.2, -0.18, 0.14))
    pebble = _link_clean(bpy.context.active_object, col)
    pebble.name = "XR_Pebble"
    pebble.data.materials.append(mat_pebble)
    pebble.parent = xr_root

    # Pendulum Oscillation Curved Arrows (sleek radius 0.72, ONLY visible during F_SWING_0..F_TWIN_0!)
    pend_grp = bpy.data.objects.new("XR_PendulumArrows", None)
    pend_grp.location = (0.35, 0.0, 0.48)
    col.objects.link(pend_grp)
    pend_grp.parent = xr_root
    bpy.ops.mesh.primitive_torus_add(major_radius=0.72, minor_radius=0.028, major_segments=36, minor_segments=10, location=(0, 0, 0))
    ring_p = _link_clean(bpy.context.active_object, col)
    ring_p.data.materials.append(mat_red_em)
    ring_p.parent = pend_grp
    for sx_a in (-0.72, 0.72):
        bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.11, depth=0.28, location=(sx_a, 0, 0), rotation=(math.pi / 2, 0, 0 if sx_a > 0 else math.pi))
        ch = _link_clean(bpy.context.active_object, col)
        ch.data.materials.append(mat_red_em)
        ch.parent = pend_grp

    # --- Top Cracked Raceway & 10 Loose Chrome Bearing Balls (`F_WHY_0..F_EXPLODE_0`) ---
    brg_grp = bpy.data.objects.new("XR_BearingMacro", None)
    brg_grp.location = (0.35, 0.0, 1.48)
    col.objects.link(brg_grp)
    brg_grp.parent = xr_root
    bpy.ops.mesh.primitive_torus_add(major_radius=0.56, minor_radius=0.075, major_segments=36, minor_segments=14, location=(0, 0, 0))
    race_ring = _link_clean(bpy.context.active_object, col)
    race_ring.data.materials.append(mat_red_em)
    race_ring.parent = brg_grp
    balls = []
    for i in range(10):
        ang = (i / 10.0) * math.pi * 2.0
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.072, location=(math.cos(ang) * 0.44, math.sin(ang) * 0.44, 0.0))
        b = _link_clean(bpy.context.active_object, col)
        bpy.ops.object.shade_smooth()
        b.data.materials.append(mat_chrome)
        b.parent = brg_grp
        balls.append((b, ang))
    # Heavy downward weight arrow pressing on the right raceway edge!
    wt_shaft = create_box("XR_WeightShaft", 0.14, 0.14, 0.65, (0.32, 0.0, 0.72), mat_red_em, 0.02, col)
    wt_shaft.parent = brg_grp
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.22, depth=0.32, location=(0.32, 0.0, 0.30), rotation=(math.pi, 0, 0))
    wt_hd = _link_clean(bpy.context.active_object, col)
    wt_hd.data.materials.append(mat_red_em)
    wt_hd.parent = brg_grp

    # --- Twin Comparison Casters (`F_TWIN_0..F_WHY_0`) — centered inside 9:16 portrait frame! ---
    twin_grp = bpy.data.objects.new("XR_TwinComparison", None)
    col.objects.link(twin_grp)
    twin_grp.parent = xr_root
    l_piv, l_wh = build_caster_unit("XR_SmoothLeft", mat_green_em, mat_tire, mat_rim, mat_bolt, col, scale=2.9)
    l_piv.location = (-0.78, 0.0, 0.0)
    l_piv.parent = twin_grp
    r_piv, r_wh = build_caster_unit("XR_WobbleRight", mat_red_em, mat_tire, mat_rim, mat_bolt, col, scale=2.9)
    r_piv.location = (0.78, 0.0, 0.0)
    r_piv.parent = twin_grp

    # X-Ray Emissive Diagram Signs lifted cleanly ABOVE kingpin shaft!
    from blender_v11.cycles_engine import make_emissive_sign_material
    s_trail = _make_sign_plane("XR_SignTrail", 1.72, 1.02, (0.0, 2.5, 2.22), make_emissive_sign_material("XR_TrailMat", SIGN_DIR / "trail_axis.png", 0.9), col)
    s_trail.parent = xr_root
    s_celah = _make_sign_plane("XR_SignCelah", 1.72, 1.02, (0.0, 2.5, 2.22), make_emissive_sign_material("XR_CelahMat", SIGN_DIR / "celah_1mm.png", 0.9), col)
    s_celah.parent = xr_root

    return xr_root, hero_piv, hero_wh, kp, pebble, pend_grp, brg_grp, balls, twin_grp, l_piv, r_piv, l_wh, r_wh, s_trail, s_celah


def build_v14_troli_world(
    qa_frames: list[int] | None = None,
    render_anim: bool = False,
    samples: int = 10,
    scale_pct: int = 55,
    thumb_world: bool = False,
    fast_film: bool = True,
) -> None:
    import bpy
    from mathutils import Quaternion, Vector
    from blender_v11.cycles_engine import (
        clear_scene,
        create_shadow_proxy_actor,
        make_emissive_sign_material,
        make_xray_fresnel_material,
        setup_cycles_optix_scene,
    )

    clear_scene()
    scene = setup_cycles_optix_scene(
        width=1080, height=1920, fps=FPS, frame_start=0, frame_end=FRAMES - 1,
        samples=samples, adaptive_threshold=0.055 if fast_film else 0.038, fast_film=fast_film,
    )
    scene.render.resolution_percentage = scale_pct
    scene.cycles.transparent_max_bounces = 4
    scene.cycles.use_camera_cull = True
    scene.cycles.camera_cull_margin = 0.28
    scene.cycles.use_distance_cull = True
    scene.cycles.distance_cull_margin = 148.0

    world, sun_obj, sky_ramp = build_stylized_sky_world(scene, sun_energy=4.3, sun_rot_deg=(48.0, 14.0, -34.0))
    mist_mix_node = setup_mist_compositor(scene)

    cam_data = bpy.data.cameras.new("MainCamera")
    cam_data.sensor_fit = "VERTICAL"
    cam_data.sensor_height = 36.0
    cam_data.clip_start = 0.1
    cam_data.clip_end = 400.0
    cam_data.dof.use_dof = True
    cam_data.dof.aperture_fstop = 4.2
    cam_obj = bpy.data.objects.new("MainCamera", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    world_col = bpy.data.collections.new("MallPlazaWorldV14")
    scene.collection.children.link(world_col)
    dyn_col = bpy.data.collections.new("DynamicStoryV14")
    scene.collection.children.link(dyn_col)
    shad_col = bpy.data.collections.new("ShadowProxiesV14")
    scene.collection.children.link(shad_col)

    # Studio v14.1 Low-Frequency Stylized Materials (bright, clean Pixar miniature look!)
    mat_paver = make_stylized_paver_material("MallBrickPaver")
    mat_cream = make_stylized_material("MallCream", (0.76, 0.69, 0.56), (0.86, 0.79, 0.68), rough=0.78, noise_scale=1.2, bump_str=0.015)
    mat_slate = make_stylized_material("MallSlate", (0.44, 0.54, 0.68), (0.58, 0.68, 0.80), rough=0.76, noise_scale=1.2, bump_str=0.015)
    mat_terra = make_stylized_material("MallTerra", (0.62, 0.27, 0.20), (0.74, 0.36, 0.26), rough=0.78, noise_scale=1.4, bump_str=0.02)
    mat_glass = make_stylized_material("MallStoreGlass", (0.04, 0.09, 0.20), (0.08, 0.17, 0.32), rough=0.14, metal=0.45, coat=0.38, noise_scale=2.0, bump_str=0.0)
    mat_meadow = make_stylized_material("MallGrass", (0.13, 0.37, 0.06), (0.24, 0.52, 0.10), rough=0.84, noise_scale=0.18, bump_str=0.02)
    mat_trunk = make_stylized_material("PixarTrunk", (0.22, 0.12, 0.07), (0.31, 0.18, 0.10), rough=0.84, noise_scale=2.0, bump_str=0.02)
    mat_leaf_a = make_stylized_material("PixarLeafA", (0.10, 0.31, 0.05), (0.18, 0.44, 0.08), rough=0.76, noise_scale=1.2, bump_str=0.02)
    mat_leaf_b = make_stylized_material("PixarLeafB", (0.18, 0.46, 0.08), (0.32, 0.62, 0.13), rough=0.72, noise_scale=1.4, bump_str=0.02)
    mat_chrome = _solid("CartChrome", (0.78, 0.82, 0.88, 1.0), rough=0.22, metal=0.88, coat=0.20)
    mat_cobalt = _solid("CartCobalt", (0.08, 0.30, 0.82, 1.0), rough=0.28, metal=0.12, coat=0.35)
    mat_tire = _solid("CasterRubber", (0.14, 0.15, 0.18, 1.0), rough=0.76)
    mat_rim = _solid("CasterRimRed", (0.82, 0.18, 0.14, 1.0), rough=0.32, metal=0.20)
    mat_bolt = _solid("BoltGold", (0.86, 0.62, 0.10, 1.0), rough=0.28, metal=0.82)
    mat_awning_b = _solid("AwningCobalt", (0.10, 0.34, 0.78, 1.0), rough=0.58)
    mat_awning_w = _solid("AwningCream", (0.94, 0.92, 0.88, 1.0), rough=0.62)
    mat_dark = _solid("MallDarkIron", (0.20, 0.24, 0.30, 1.0), rough=0.42, metal=0.65)
    mat_seam = _solid("TileSeamDark", (0.18, 0.16, 0.18, 1.0), rough=0.90)
    mat_xray = make_xray_fresnel_material("XRayCasterNavy")

    # Sunlit Terracotta Brick Mall Plaza + decorative limestone borders + tile expansion grooves!
    plaza_floor = create_box("MallPlazaFloor", 56.0, 26.0, 0.40, (0.0, 0.0, -0.20), mat_paver, 0.02, world_col)
    for sy_b in (-3.6, 3.6):
        create_box(f"CurbStrip_{sy_b}", 56.0, 0.42, 0.04, (0.0, sy_b, 0.015), mat_cream, 0.01, world_col)
    for gx in range(-12, 13, 3):
        create_box(f"TileGroove_{gx}", 0.055, 7.2, 0.016, (float(gx), 0.0, 0.002), mat_seam, 0.0, world_col)

    # Surrounding bright green meadow base so ZERO void ever peeks under the horizon!
    create_box("MeadowGroundBase", 220.0, 220.0, 0.40, (0.0, 0.0, -0.45), mat_meadow, 0.0, world_col)

    # Stylized Pastel HyperPlaza Mall Facade (north y=+6.2..+13.0)
    mall_root = bpy.data.objects.new("HyperPlazaFacade", None)
    world_col.objects.link(mall_root)
    fac_specs = [
        (-11.5, 9.2, 8.6, 5.2, 8.8, mat_terra),
        (0.0, 9.4, 14.2, 5.6, 10.6, mat_cream),
        (11.8, 9.2, 9.2, 5.2, 9.2, mat_slate),
    ]
    for idx_b, (bx, by, bw, bd, bh, bmat) in enumerate(fac_specs):
        blk = create_box(f"MallWing_{idx_b}", bw, bd, bh, (bx, by, bh * 0.5), bmat, 0.14, world_col)
        blk.parent = mall_root
        trim = create_box(f"MallRoofTrim_{idx_b}", bw + 0.5, bd + 0.5, 0.55, (bx, by, bh + 0.25), mat_dark, 0.05, world_col)
        trim.parent = mall_root
        # Storefront glass windows + protruding mullions
        win = create_box(f"MallWin_{idx_b}", bw - 1.4, 0.35, 3.0, (bx, by - bd * 0.5 - 0.12, 1.85), mat_glass, 0.03, world_col)
        win.parent = mall_root
        for mx in (-bw * 0.30, 0.0, bw * 0.30):
            mul = create_box(f"MallMul_{idx_b}_{mx:.1f}", 0.28, 0.46, 3.3, (bx + mx, by - bd * 0.5 - 0.15, 1.90), mat_cream, 0.02, world_col)
            mul.parent = mall_root
        # Upper-floor windows
        if bh > 8.0:
            uwin = create_box(f"MallUWin_{idx_b}", bw - 1.8, 0.32, 2.2, (bx, by - bd * 0.5 - 0.12, 6.2), mat_glass, 0.02, world_col)
            uwin.parent = mall_root
    # Striped cobalt/cream awning lowered cleanly into 9:16 portrait view!
    for ai in range(-6, 7):
        aw = create_box(f"MallAwning_{ai}", 1.05, 1.95, 0.22, (ai * 1.06, 5.75, 2.95), mat_awning_b if ai % 2 == 0 else mat_awning_w, 0.04, world_col)
        aw.rotation_euler = (0.24, 0.0, 0.0)
        aw.parent = mall_root
    # Roof logo sign `HYPERPLAZA MART 24H` lowered into visible upper third!
    mat_logo = make_emissive_sign_material("MallLogoMat", SIGN_DIR / "mall_logo.png", 0.38)
    logo_s = _make_sign_plane("MallLogoSign", 6.8, 2.12, (0.0, 6.45, 3.85), mat_logo, world_col)
    logo_s.parent = mall_root

    # Flanking background towers (East, West, South) so all 4 directions feel like a lively miniature town!
    cull_entries = []
    for ti, (tx, ty, tw, td, th, tm) in enumerate([
        (-24, 18, 10, 9, 18, mat_slate), (25, 17, 11, 9, 21, mat_cream),
        (-22, -20, 10, 9, 16, mat_terra), (0, -24, 14, 10, 14, mat_cream), (22, -20, 10, 9, 17, mat_slate),
    ]):
        rt = create_box(f"BgTower_{ti}", tw, td, th, (tx, ty, th * 0.5), tm, 0.16, world_col)
        cull_entries.append((rt, (tx, ty, th * 0.5), max(tw, td, th) * 0.65, 0.0, 95.0))

    # Plaza concrete planters, bollards & clean `TROLI BARU • 100% MULUS` A-frame stand!
    for px, py in [(-5.8, 4.2), (5.8, 4.2), (-5.8, -4.2), (5.8, -4.2)]:
        pl = create_box(f"Planter_{px}_{py}", 1.35, 1.35, 0.62, (px, py, 0.31), mat_cream, 0.06, world_col)
        cull_entries.append((pl, (px, py, 0.31), 1.0, 4.0, 65.0))
    for bx_p in (-6.5, -3.5, 3.5, 6.5):
        bl = create_box(f"Bollard_{bx_p}", 0.18, 0.18, 0.72, (bx_p, -3.65, 0.36), mat_dark, 0.04, world_col)
        cull_entries.append((bl, (bx_p, -3.65, 0.36), 0.6, 2.0, 55.0))

    mat_baru = make_emissive_sign_material("TroliBaruMat", SIGN_DIR / "troli_baru.png", 0.25)
    sign_post1 = create_box("BaruPostL", 0.06, 0.06, 1.45, (-3.95, 3.25, 0.72), mat_dark, 0.01, world_col)
    sign_post2 = create_box("BaruPostR", 0.06, 0.06, 1.45, (-2.75, 3.25, 0.72), mat_dark, 0.01, world_col)
    baru_sign = _make_sign_plane("TroliBaruSign", 1.55, 0.96, (-3.35, 3.20, 0.95), mat_baru, world_col)

    # Chunky Pixar Cloud-Cluster Trees & Shrubs around all 4 edges!
    puffy_clouds = build_puffy_clouds(world_col)
    for cl_rt, cl_x, cl_y, cl_z, _ in puffy_clouds:
        cull_entries.append((cl_rt, (cl_x, cl_y, cl_z), 18.0, 0.0, 155.0))

    swaying_trees = []
    for i, (tx, ty, tvar, tsc, trz) in enumerate([
        (-13.5, 5.2, 0, 0.95, 25), (13.8, 5.2, 1, 1.0, 110), (-18.5, 3.0, 1, 1.15, 210),
        (19.0, 2.5, 0, 1.10, 60), (-11.0, -7.8, 0, 1.05, 140), (11.5, -8.2, 1, 1.08, 300),
        (-3.2, -10.5, 1, 1.15, 80), (4.5, -10.2, 0, 1.10, 195), (-19.5, -8.5, 0, 1.35, 35),
        (19.5, -9.0, 1, 1.30, 260),
    ]):
        t_ob = build_stylized_tree(f"MallTree_{i:02d}", (tx, ty, -0.25), tsc, trz, tvar, mat_trunk, mat_leaf_a, mat_leaf_b, world_col)
        swaying_trees.append((t_ob, math.radians(trz), i * 0.88))
        cull_entries.append((t_ob, (tx, ty, 4.4 * tsc), 4.5 * tsc, 8.0, 105.0))

    swaying_shrubs = []
    for i, (sx, sy, ssc) in enumerate([
        (-5.8, 4.2, 0.95), (5.8, 4.2, 0.95), (-5.8, -4.2, 0.95), (5.8, -4.2, 0.95),
        (-8.6, 4.8, 1.1), (8.6, 4.8, 1.1),
    ]):
        sz_b = 0.45 if abs(sx) == 5.8 and abs(sy) == 4.2 else -0.10
        sh = build_stylized_shrub(f"MallShrub_{i:02d}", (sx, sy, sz_b), ssc, mat_leaf_b if i % 2 == 0 else mat_leaf_a, world_col)
        swaying_shrubs.append((sh, 0.0, i * 1.2))
        cull_entries.append((sh, (sx, sy, sz_b + 0.5), 1.6 * ssc, 5.0, 80.0))

    # Hero 3D Shopping Cart + Macro X-Ray Cutaway
    cart_root, fl_piv, fr_piv, cart_wheels, duck_rt, melon_obj, jug_rt, wob_ring = build_shopping_cart(
        dyn_col, mat_chrome, mat_cobalt, mat_tire, mat_rim, mat_bolt
    )
    (xr_root, xr_hero_piv, xr_hero_wh, xr_kp, xr_pebble, xr_pend, xr_brg, xr_balls,
     xr_twin, xr_l_piv, xr_r_piv, xr_l_wh, xr_r_wh, xr_s_trail, xr_s_celah) = build_xray_caster_stage(
        dyn_col, mat_xray, mat_chrome, mat_tire, mat_rim, mat_bolt
    )

    # Invisible ShadowProxy 3D mannequins casting real Cycles diagonal ground shadows!
    sh_pembeli = create_shadow_proxy_actor("Shadow_Pembeli", (-1.02, 0.0, 0.0), 1.62, shad_col)
    sh_manajer = create_shadow_proxy_actor("Shadow_Manajer", (*MANAJER_XY, 0.0), 1.72, shad_col)
    sh_eng = create_shadow_proxy_actor("Shadow_Insinyur", (*ENGINEER_XY, 0.0), 1.68, shad_col)
    sh_grandma = create_shadow_proxy_actor("Shadow_Nenek", (*GRANDMA_XY, 0.0), 1.50, shad_col)
    sh_bocah = create_shadow_proxy_actor("Shadow_Bocah", (*BOCAH_XY, 0.0), 1.22, shad_col)
    sh_sec = create_shadow_proxy_actor("Shadow_Security", (*SECURITY_XY, 0.0), 1.72, shad_col)
    all_shadows = (sh_pembeli, sh_manajer, sh_eng, sh_grandma, sh_bocah, sh_sec)

    def _set_vis(obj, vis: bool):
        if obj.hide_render == (not vis):
            return
        obj.hide_render = not vis
        obj.hide_viewport = not vis
        for ch in obj.children:
            _set_vis(ch, vis)

    def _cull(c_pos, c_tgt, vfov_deg: float, is_xray: bool):
        if is_xray:
            for obj, *_ in cull_entries:
                _set_vis(obj, False)
            return len(cull_entries), len(cull_entries)
        c_v, t_v = Vector(c_pos), Vector(c_tgt)
        fwd = t_v - c_v
        if fwd.length < 1e-4:
            return len(cull_entries), 0
        fwd.normalize()
        right = fwd.cross(Vector((0.0, 0.0, 1.0)))
        if right.length < 1e-4:
            right = Vector((1.0, 0.0, 0.0))
        right.normalize()
        up = right.cross(fwd).normalized()
        tan_v = math.tan(math.radians(min(130.0, vfov_deg * 1.40)) * 0.5)
        tan_h = tan_v * (1080.0 / 1920.0) * 1.35
        culled = 0
        for obj, ctr, rad, shad_r, max_d in cull_entries:
            cv = Vector(ctr)
            rel = cv - c_v
            if (shad_r > 0.0) and ((cv - t_v).length < (shad_r + rad)):
                _set_vis(obj, True)
                continue
            if rel.length_squared > (max_d + rad) ** 2:
                _set_vis(obj, False)
                culled += 1
                continue
            zc = rel.dot(fwd)
            if zc < -(rad + shad_r * 0.5):
                _set_vis(obj, False)
                culled += 1
                continue
            zs = max(0.25, zc)
            vis = (abs(rel.dot(right)) <= zs * tan_h + rad) and (abs(rel.dot(up)) <= zs * tan_v + rad)
            _set_vis(obj, vis)
            if not vis:
                culled += 1
        return len(cull_entries), culled

    last_cull = [0, 0]

    def update_frame(f_global: int, cam_override=None) -> None:
        st = eval_cart_state(f_global)
        is_xr = bool(st["isXray"])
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
        cam_data.dof.focus_distance = max(1.4, direction.length)

        # World toggle: Mall Plaza vs Deep-Navy Fresnel X-Ray Studio!
        _set_vis(plaza_floor, not is_xr)
        _set_vis(mall_root, not is_xr)
        _set_vis(sign_post1, not is_xr)
        _set_vis(sign_post2, not is_xr)
        _set_vis(baru_sign, not is_xr)
        _set_vis(cart_root, not is_xr)
        _set_vis(xr_root, is_xr)
        for sh in all_shadows:
            _set_vis(sh, not is_xr)

        # Sky mood shift (cheerful sunlit blue plaza <-> crisp cobalt blueprint during X-Ray!)
        if sky_ramp is not None:
            el = sky_ramp.color_ramp.elements
            if is_xr:
                el[0].color = (0.04, 0.08, 0.20, 1.0)
                el[1].color = (0.06, 0.14, 0.34, 1.0)
                el[2].color = (0.03, 0.09, 0.26, 1.0)
                el[3].color = (0.02, 0.05, 0.16, 1.0)
                sun_obj.data.energy = 2.6
                mist_mix_node.inputs[0].default_value = 0.08
            else:
                el[0].color = (0.20, 0.32, 0.56, 1.0)
                el[1].color = (0.42, 0.67, 0.96, 1.0)
                el[2].color = (0.12, 0.36, 0.84, 1.0)
                el[3].color = (0.04, 0.16, 0.56, 1.0)
                sun_obj.data.energy = 4.3
                mist_mix_node.inputs[7].default_value = (0.48, 0.69, 0.95, 1.0)

        # Ambient world motion
        for cl_rt, cl_x, cl_y, cl_z, cl_ph in puffy_clouds:
            cl_rt.location = (cl_x + math.sin(f_global * 0.009 + cl_ph) * 4.2, cl_y, cl_z)
        for t_ob, t_rz, t_ph in swaying_trees:
            t_ob.rotation_euler = (0.020 * math.sin(f_global * 0.075 + t_ph), 0.014 * math.cos(f_global * 0.062 + t_ph), t_rz)
        for s_ob, s_rz, s_ph in swaying_shrubs:
            s_ob.rotation_euler = (0.035 * math.sin(f_global * 0.10 + s_ph), 0.022 * math.cos(f_global * 0.09 + s_ph), s_rz)

        if not is_xr:
            cart_root.location = (st["cartX"], 0.0, st["cartJiggleZ"])
            cart_root.rotation_euler = (st["cartRoll"], 0.0, 0.0)
            fl_piv.rotation_euler = (0.0, 0.0, st["casterFLYaw"])
            fr_piv.rotation_euler = (0.0, 0.0, st["casterFRYaw"])
            w_ang = st["wheelDist"] / 0.105
            for wh in cart_wheels:
                wh.rotation_euler = (0.0, w_ang, 0.0)
            duck_rt.location = (0.12, 0.06, 0.88 + st["duckZ"])
            duck_rt.rotation_euler = (st["melonRoll"] * 0.6, st["melonRoll"] * 0.4, 0.12 * math.sin(f_global * 0.35))
            melon_obj.rotation_euler = (st["melonRoll"], 0.0, 0.0)
            jug_rt.location = (0.18, st["jugY"], 0.68)
            _set_vis(wob_ring, st["shimmyAmp"] > 0.12)
            sc_w = 0.88 + 0.32 * abs(math.sin(f_global * 0.72)) * (st["shimmyAmp"] / 0.6)
            wob_ring.scale = (sc_w, sc_w, 1.0)
            sh_pembeli.location = (st["shopperX"], 0.0, 0.0)
        else:
            show_twin = bool(st["showTwin"])
            show_why = bool(st["showWhyBearing"])
            show_peb = bool(st["showPebble"])
            _set_vis(xr_hero_piv, not show_twin)
            _set_vis(xr_kp, not show_twin)
            _set_vis(xr_twin, show_twin)
            _set_vis(xr_pebble, show_peb)
            _set_vis(xr_pend, F_SWING_0 <= f_global < F_TWIN_0)
            _set_vis(xr_brg, show_why)
            _set_vis(xr_s_trail, not show_why)
            _set_vis(xr_s_celah, show_why)

            xr_hero_piv.rotation_euler = (0.0, 0.0, st["xrCasterYaw"])
            xr_hero_wh.rotation_euler = (0.0, f_global * 0.24, 0.0)
            xr_pebble.location = (st["xrPebbleX"], -0.18, 0.14)
            xr_pend.rotation_euler = (0.0, 0.0, st["xrCasterYaw"] * 0.9)
            if show_why:
                for b, ang in xr_balls:
                    rad_w = 0.44 + 0.08 * math.sin(f_global * 0.95 + ang * 3.0)
                    b.location = (math.cos(ang + f_global * 0.14) * rad_w, math.sin(ang + f_global * 0.14) * rad_w, 0.0)
            if show_twin:
                xr_l_piv.rotation_euler = (0.0, 0.0, 0.0)
                xr_r_piv.rotation_euler = (0.0, 0.0, st["xrCasterYaw"] * 1.15)
                xr_l_wh.rotation_euler = (0.0, f_global * 0.24, 0.0)
                xr_r_wh.rotation_euler = (0.0, f_global * 0.24, 0.0)

        tot_c, hid_c = _cull(c_pos, c_tgt, vfov_deg, is_xr)
        last_cull[0], last_cull[1] = tot_c, hid_c
        bpy.context.view_layer.update()

    blend_out = OUT_DIR / f"{EP_SLUG}_v13_world.blend"
    update_frame(0)
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_out))
    print(f"[v14.1 Troli Pass 1] Saved Stylized World -> {blend_out}")

    if qa_frames:
        stills_dir = OUT_DIR / "qa_stills_v13"
        stills_dir.mkdir(parents=True, exist_ok=True)
        rendered = []
        t0 = time.time()
        for idx, fr in enumerate(qa_frames):
            scene.frame_set(fr)
            update_frame(fr)
            out_p = stills_dir / f"s{idx:02d}_f{fr}.png"
            scene.render.filepath = str(out_p)
            bpy.ops.render.render(write_still=True)
            rendered.append(out_p)
            pct = 100.0 * last_cull[1] / max(1, last_cull[0])
            print(f"  [v14.1 Troli QA {idx+1}/{len(qa_frames)}] f={fr} culled={last_cull[1]}/{last_cull[0]} ({pct:.0f}%) -> {out_p.name}", flush=True)
        print(f"  [QA AVG] {(time.time()-t0)/max(1,len(qa_frames)):.2f}s/f", flush=True)
        sheet_p = OUT_DIR / "qa_sheet_v13_world.jpg"
        cmd = ["ffmpeg", "-y", "-v", "error"]
        for rp in rendered:
            cmd += ["-i", str(rp)]
        cmd += ["-filter_complex", f"concat=n={len(rendered)}:v=1:a=0,tile=4x{max(1, math.ceil(len(rendered)/4))}:margin=6:padding=6", "-frames:v", "1", "-q:v", "2", str(sheet_p)]
        subprocess.run(cmd, check=True)
        print(f"[v14.1 Troli Pass 1] QA Sheet -> {sheet_p}")

    if thumb_world:
        scene.render.resolution_percentage = 100
        scene.cycles.samples = max(samples, 32)
        scene.frame_set(12)
        update_frame(12, cam_override=THUMB_CAM)
        hero_p = OUT_DIR / "_thumb_world_v13.png"
        scene.render.filepath = str(hero_p)
        bpy.ops.render.render(write_still=True)
        print(f"[v14.1 Troli Pass 1] Clean Thumbnail World -> {hero_p}")

    if render_anim:
        raw_dir = OUT_DIR / "_v13_world_frames"
        raw_dir.mkdir(parents=True, exist_ok=True)
        scene.render.resolution_percentage = scale_pct
        scene.cycles.samples = samples
        t0 = time.time()
        rendered_now = 0
        # Full 30 FPS (ZERO smart_stride ghosting on camera glides per Studio v14.1!)
        for fr in range(0, FRAMES):
            out_p = raw_dir / f"frame_{fr:04d}.png"
            if out_p.exists() and out_p.stat().st_size > 12_000:
                continue
            scene.frame_set(fr)
            update_frame(fr)
            scene.render.filepath = str(out_p)
            bpy.ops.render.render(write_still=True)
            rendered_now += 1
            if fr % 50 == 0 or fr == FRAMES - 1:
                dt = max(0.1, time.time() - t0)
                spf = dt / max(1, rendered_now)
                eta_m = (FRAMES - 1 - fr) * spf / 60.0
                print(f"  [v14.1 World Render] {fr+1}/{FRAMES} ({spf:.2f}s/f, ETA {eta_m:.1f}m)", flush=True)


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    ap = argparse.ArgumentParser()
    ap.add_argument("--qa-frames", default="")
    ap.add_argument("--render-anim", action="store_true")
    ap.add_argument("--thumb-world", action="store_true")
    ap.add_argument("--samples", type=int, default=10)
    ap.add_argument("--scale", type=int, default=55)
    ap.add_argument("--fast-film", action="store_true")
    args = ap.parse_args(argv)
    q_list = [int(x.strip()) for x in args.qa_frames.split(",") if x.strip()] if args.qa_frames else None
    build_v14_troli_world(
        qa_frames=q_list, render_anim=args.render_anim, samples=args.samples,
        scale_pct=args.scale, thumb_world=args.thumb_world, fast_film=args.fast_film,
    )


if __name__ == "__main__":
    main()
