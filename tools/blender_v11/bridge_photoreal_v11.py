#!/usr/bin/env python3
"""
Studio v11.0 Flagship Photoreal Blender 5.3 Cycles OptiX + Locked-Track Multi-Angle 2.5D Sprite Scene:
`kenapa_jembatan_melengkung_panas` ("Kenapa Jembatan Melengkung Pas Panas?", 47.53s, 1428 frames, 19 snappy cuts!).

Demonstrates 1:1 @RicksClips3000 × @SegmentZero × @BackwardsBrillianceTV visual architecture:
1. 100% Photorealistic Blender 5.3.1 Cycles OptiX (RTX 4050) + AgX Filmic grading + 4K PureSky HDRI.
2. Full 5-map Poly Haven 2K PBR (asphalt_02, concrete_wall_008, concrete_pavers_02, aerial_grass_rock, rusty_metal_04).
3. Real high-poly photogrammetry models: Ferrari & CarConcept vehicles, Poly Haven concrete_road_barrier_02,
   street_lamp_01, TrafficCone, jacaranda_tree & island_tree_02 (real individual textured leaves!),
   coast_land_rocks & boulder_01, Camera_01, plus Geometry Nodes scattering thousands of real 3D grass tufts & rocks!
4. User's Exact 2.5D Character System:
   - `LOCKED_TRACK` constraint (`TRACK_NEGATIVE_Y`, `LOCK_Z`) -> ZERO paper-thin edge flattening across 360° orbits!
   - Automatic frame-by-frame Multi-Angle Sprite Swapper (`front` / `three_quarter` / `side` / `back`)
     + live lip-sync (`audio/words.json`), blinking, walk cycles, and REAL Cycles cast ground shadows!
"""
from __future__ import annotations

import argparse
import json
import math
import subprocess
import sys
from pathlib import Path

# Allow running cleanly inside BOTH host Python (--prep-only) AND Blender's bundled Python!
THIS_DIR = Path(__file__).resolve().parent
STUDIO_ROOT = THIS_DIR.parent.parent
if str(THIS_DIR.parent) not in sys.path:
    sys.path.insert(0, str(THIS_DIR.parent))

EP_SLUG = "kenapa_jembatan_melengkung_panas"
EP_DIR = STUDIO_ROOT / "episodes" / EP_SLUG
OUT_DIR = EP_DIR / "out"
SPRITE_DIR = EP_DIR / "out" / "_v11_sprites"
SIGN_DIR = EP_DIR / "out" / "_v11_signs"
SPRITE_INDEX_JSON = SPRITE_DIR / "index.json"

SPRITE_MANIFEST = [
    {
        "wardrobe": "road_engineer",
        "states": [
            ("work_saw_0", "happy", "smile", None),
            ("work_saw_1", "happy", "talk_a", None),
            ("idle", "skeptical", "smile", "wrench"),
            ("point_explain", "shock", "gasp", "wrench"),
            ("thumbs_up", "wink", "talk_a", "wrench"),
            ("thumbs_up", "wink", "talk_o", "wrench"),
            ("thumbs_up", "wink", "smile", "wrench"),
            ("wave_hi", "happy", "smile", "wrench"),
        ],
    },
    {
        "wardrobe": "boss_ceo",
        "states": [
            ("idle", "smug", "smile", None),
            ("laugh_0", "laugh", "talk_a", "paddle_neg99"),
            ("laugh_1", "laugh", "talk_o", "paddle_neg99"),
            ("laugh_0", "laugh", "smile", "paddle_neg99"),
            ("shock_0", "panic", "gasp", None),
            ("shock_0", "panic", "talk_o", None),
            ("shock_1", "panic", "gasp", None),
            ("shock_1", "panic", "talk_o", None),
            ("cower_duck", "thinking", "smile", "paddle_0_10"),
        ],
    },
    {
        "wardrobe": "elder_grandma",
        "states": [
            ("idle", "happy", "smile", "basket"),
            ("walk_0", "happy", "smile", "basket"),
            ("walk_1", "happy", "smile", "basket"),
            ("walk_2", "happy", "smile", "basket"),
            ("walk_3", "happy", "smile", "basket"),
            ("shock_0", "shock", "gasp", "basket"),
            ("wave_hi", "happy", "smile", "basket"),
        ],
    },
    {
        "wardrobe": "kid_yellow_jacket",
        "states": [
            ("idle", "happy", "smile", "ice_cream"),
            ("walk_0", "happy", "smile", "ice_cream"),
            ("walk_1", "happy", "smile", "ice_cream"),
            ("walk_2", "happy", "smile", "ice_cream"),
            ("walk_3", "happy", "smile", "ice_cream"),
            ("shock_0", "shock", "gasp", "ice_cream"),
            ("wave_hi", "happy", "talk_a", "ice_cream"),
        ],
    },
    {
        "wardrobe": "female_reporter",
        "states": [
            ("point_explain", "happy", "talk_a", "mic"),
            ("shock_0", "shock", "gasp", "mic"),
        ],
    },
    {
        "wardrobe": "tv_cameraman",
        "states": [("idle", "happy", "smile", None), ("shock_0", "shock", "gasp", None)],
    },
    {
        "wardrobe": "curly_spotter_female",
        "states": [("wave_hi", "happy", "smile", None), ("shock_0", "shock", "gasp", None)],
    },
    {
        "wardrobe": "police_tactical",
        "states": [("point_explain", "skeptical", "smile", None), ("shock_0", "shock", "gasp", None)],
    },
    {
        "wardrobe": "driver_sedan",
        "angles": ["front", "three_quarter", "side"],
        "states": [
            ("seated_driver", "happy", "smile", None),
            ("seated_driver", "panic", "gasp", None),
        ],
    },
    {
        "wardrobe": "driver_taxi",
        "angles": ["front", "three_quarter", "side"],
        "states": [
            ("seated_driver", "happy", "smile", None),
            ("seated_driver", "panic", "gasp", None),
        ],
    },
]

FPS = 30
FRAMES = 1428
WALKWAY_Z = 0.18

# Exact Studio v10.1 brisk 3.10 WPS beat frames (19 snappy cuts across 47.53s!)
F_HOOK_SCALE_0 = 72
F_BOSS_MOCK_0 = 136
F_BOSS_MOCK_1 = 222
F_SEAMLESS_0 = 224
F_SEAMLESS_B = 312
F_WALKWAY_0 = 374
F_HEATWAVE_0 = 480
F_HEATWAVE_B = 548
F_PRESSURE_0 = 608
F_PRESSURE_B = 672
F_BUCKLE_SHOT = 732
F_BUCKLE_POP = 772
F_BUCKLE_JUMP_0 = 804
F_BOSS_SHOCK_0 = 884
F_BOSS_SHOCK_1 = 922
F_XRAY_0 = 926
F_XRAY_B = 1014
F_COMB_0 = 1092
F_ENG_REPLY_0 = 1212
F_ENG_REPLY_1 = 1280
F_FINALE_0 = 1284
F_FINALE_B = 1344
F_LOOP_0 = 1374


def eval_bridge_deck_z(x: float, frame: int) -> float:
    f = 0 if frame >= F_LOOP_0 else frame
    arch = 0.16 * math.exp(-(x * x) / (28.0 * 28.0))
    if F_BUCKLE_POP <= f < F_XRAY_0:
        t_pop = min(1.0, (f - F_BUCKLE_POP) / 12.0)
        ease = 1.0 - (1.0 - t_pop) ** 3
        buckle = 1.18 * ease * math.exp(-(x * x) / (2.5 * 2.5))
        return arch + buckle
    return arch


def eval_traffic(frame: int) -> dict:
    f = 0 if frame >= F_LOOP_0 else frame
    red_x = -24.0
    red_jump_z = 0.0
    red_pitch = 0.0
    if F_SEAMLESS_0 <= f < F_WALKWAY_0:
        red_x = -9.5 + ((f - F_SEAMLESS_0) / (F_WALKWAY_0 - F_SEAMLESS_0)) * 19.5
    elif F_WALKWAY_0 <= f < F_HEATWAVE_0:
        red_x = -6.0 + ((f - F_WALKWAY_0) / (F_HEATWAVE_0 - F_WALKWAY_0)) * 15.0
    elif F_HEATWAVE_0 <= f < F_PRESSURE_0:
        red_x = -5.5 + ((f - F_HEATWAVE_0) / (F_PRESSURE_0 - F_HEATWAVE_0)) * 13.0
    elif F_PRESSURE_0 <= f < F_BUCKLE_SHOT:
        red_x = 6.5 + ((f - F_PRESSURE_0) / (F_BUCKLE_SHOT - F_PRESSURE_0)) * 9.0
    elif F_BUCKLE_SHOT <= f < F_XRAY_0:
        u = max(0.0, min(1.0, (f - F_BUCKLE_SHOT) / 145.0))
        red_x = -9.1 + u * 15.6
        if F_BUCKLE_POP + 12 <= f < F_BUCKLE_POP + 86:
            jt = (f - (F_BUCKLE_POP + 12)) / 74.0
            red_jump_z = math.sin(jt * math.pi) * 1.05
            red_pitch = (0.55 - jt) * 0.36
    elif F_COMB_0 <= f < F_ENG_REPLY_0:
        # Roll cleanly across expansion teeth in background without obstructing the close-up camera!
        red_x = -12.5 + ((f - F_COMB_0) / (F_ENG_REPLY_0 - F_COMB_0)) * 22.0
    elif f >= F_ENG_REPLY_0:
        red_x = -9.5 + (((f - F_ENG_REPLY_0) * 0.16) % 22.0)

    if f < F_BOSS_MOCK_0:
        taxi_x = 8.5 - (f / F_BOSS_MOCK_0) * 14.5
    elif F_SEAMLESS_0 <= f < F_WALKWAY_0:
        taxi_x = 9.2 - ((f - F_SEAMLESS_0) / (F_WALKWAY_0 - F_SEAMLESS_0)) * 18.5
    elif F_WALKWAY_0 <= f < F_HEATWAVE_0:
        taxi_x = 6.2 - ((f - F_WALKWAY_0) / (F_HEATWAVE_0 - F_WALKWAY_0)) * 13.5
    elif F_BUCKLE_SHOT <= f < F_XRAY_0:
        # Keep yellow taxi safely west of the exploding buckle peak so it never clips under the asphalt hump!
        taxi_x = -7.2 - ((f - F_BUCKLE_SHOT) / (F_XRAY_0 - F_BUCKLE_SHOT)) * 8.5
    else:
        taxi_x = 12.0 - (((f + 30) * 0.13) % 24.0)

    return {"red_x": red_x, "red_jump_z": red_jump_z, "red_pitch": red_pitch, "taxi_x": taxi_x}


def lerp3(a: tuple[float, float, float], b: tuple[float, float, float], t: float) -> tuple[float, float, float]:
    t = max(0.0, min(1.0, t))
    s = t * t * (3.0 - 2.0 * t)
    return (a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s)


def eval_camera_blender(frame: int) -> tuple[tuple[float, float, float], tuple[float, float, float], float]:
    """
    Exact 19-shot brisk Studio v10.1/v11.0 camera choreography converted cleanly to Blender Z-Up coordinates
    (Blender X = Three X, Blender Y = -Three Z, Blender Z = Three Y -> north = +Y, south = -Y!).
    Returns (cam_pos, cam_target, lens_mm_vertical_fov_equiv).
    """
    # Exact STRANGE Frame 0 & Loop-Return camera!
    HOOK_POS = (2.15, -3.55, 1.48)
    HOOK_TGT = (-0.25, -1.45, 0.92)

    def _fov_to_mm(vfov_deg: float) -> float:
        # In Blender with vertical sensor fit (portrait 1080x1920, sensor_height=36mm): f = 18 / tan(vfov/2)
        return 18.0 / math.tan(math.radians(vfov_deg) * 0.5)

    def _s(f0: int, f1: int) -> float:
        return max(0.0, min(1.0, (frame - f0) / max(1, f1 - f0)))

    if frame < F_HOOK_SCALE_0:
        u = _s(0, F_HOOK_SCALE_0)
        return lerp3(HOOK_POS, (1.55, -3.15, 1.42), u), HOOK_TGT, _fov_to_mm(66)
    if frame < F_BOSS_MOCK_0:
        u = _s(F_HOOK_SCALE_0, F_BOSS_MOCK_0)
        return lerp3((-2.15, -2.95, 0.98), (-1.45, -2.55, 0.96), u), (0.15, -1.55, 0.72), _fov_to_mm(58)
    if frame < F_SEAMLESS_0:
        u = _s(F_BOSS_MOCK_0, F_SEAMLESS_0)
        return lerp3((2.10, -2.40, 1.55), (2.50, -2.80, 1.52), u), (3.65, -4.98, 1.05), _fov_to_mm(63)
    if frame < F_SEAMLESS_B:
        u = _s(F_SEAMLESS_0, F_SEAMLESS_B)
        return lerp3((-5.2, -7.8, 5.1), (-0.8, -6.9, 3.0), u), (0.0, 0.0, 0.9), _fov_to_mm(72)
    if frame < F_WALKWAY_0:
        u = _s(F_SEAMLESS_B, F_WALKWAY_0)
        return lerp3((4.6, -3.65, 1.92), (3.3, -3.25, 1.75), u), (-0.4, -0.2, 0.85), _fov_to_mm(66)
    if frame < F_HEATWAVE_0:
        u = _s(F_WALKWAY_0, F_HEATWAVE_0)
        return lerp3((2.45, 3.55, 1.58), (4.55, 3.55, 1.56), u), lerp3((-1.45, 4.75, 0.98), (1.15, 4.75, 0.98), u), _fov_to_mm(64)
    if frame < F_HEATWAVE_B:
        u = _s(F_HEATWAVE_0, F_HEATWAVE_B)
        return lerp3((2.8, -5.6, 2.55), (0.5, -5.2, 2.20), u), (0.2, -0.4, 0.95), _fov_to_mm(69)
    if frame < F_PRESSURE_0:
        u = _s(F_HEATWAVE_B, F_PRESSURE_0)
        return lerp3((-1.95, 1.05, 1.92), (-1.15, 1.45, 1.85), u), (-2.35, 5.25, 1.45), _fov_to_mm(60)
    if frame < F_PRESSURE_B:
        u = _s(F_PRESSURE_0, F_PRESSURE_B)
        return lerp3((-4.2, -4.45, 2.05), (-2.9, -3.85, 1.85), u), (0.0, -0.2, 0.72), _fov_to_mm(68)
    if frame < F_BUCKLE_SHOT:
        u = _s(F_PRESSURE_B, F_BUCKLE_SHOT)
        return lerp3((3.65, -4.15, 1.95), (2.45, -3.45, 1.72), u), (0.0, -0.25, 0.75), _fov_to_mm(64)
    if frame < F_BUCKLE_JUMP_0:
        u = _s(F_BUCKLE_SHOT, F_BUCKLE_JUMP_0)
        return lerp3((-3.8, -4.55, 1.95), (-2.6, -3.95, 1.85), u), (0.0, -0.9, 1.12), _fov_to_mm(70)
    if frame < F_BOSS_SHOCK_0:
        u = _s(F_BUCKLE_JUMP_0, F_BOSS_SHOCK_0)
        return lerp3((5.1, -4.95, 2.25), (3.6, -4.45, 2.08), u), (0.25, -1.4, 1.55), _fov_to_mm(72)
    if frame < F_XRAY_0:
        u = _s(F_BOSS_SHOCK_0, F_XRAY_0)
        return lerp3((2.35, -2.55, 1.52), (2.65, -2.95, 1.48), u), (3.2, -4.95, 1.08), _fov_to_mm(60)
    if frame < F_XRAY_B:
        u = _s(F_XRAY_0, F_XRAY_B)
        return lerp3((-4.4, -5.8, 5.4), (-3.1, -5.0, 4.7), u), (0.0, 0.0, 0.65), _fov_to_mm(70)
    if frame < F_COMB_0:
        u = _s(F_XRAY_B, F_COMB_0)
        return lerp3((3.4, -4.4, 4.2), (2.2, -3.7, 3.5), u), (0.0, 0.0, 0.45), _fov_to_mm(64)
    if frame < F_ENG_REPLY_0:
        # High angled close-up straight down onto interlocking steel comb teeth (clear of passing cars!)
        u = _s(F_COMB_0, F_ENG_REPLY_0)
        return lerp3((1.95, -3.25, 1.95), (0.65, -2.95, 1.72), u), lerp3((-0.15, -0.25, 0.22), (0.15, 0.35, 0.22), u), _fov_to_mm(60)
    if frame < F_FINALE_0:
        u = _s(F_ENG_REPLY_0, F_FINALE_0)
        return lerp3((-1.80, -2.53, 1.52), (-1.50, -2.87, 1.48), u), (-0.85, -4.95, 1.05), _fov_to_mm(64)
    if frame < F_FINALE_B:
        u = _s(F_FINALE_0, F_FINALE_B)
        return lerp3((5.4, -6.4, 3.6), (4.1, -5.4, 3.0), u), (0.0, -0.2, 0.95), _fov_to_mm(72)
    if frame < F_LOOP_0:
        u = _s(F_FINALE_B, F_LOOP_0)
        return lerp3((-4.2, -5.2, 3.2), HOOK_POS, u), lerp3((0.0, -0.8, 0.95), HOOK_TGT, u), _fov_to_mm(66)
    return HOOK_POS, HOOK_TGT, _fov_to_mm(66)


def make_sign_pngs() -> dict[str, Path]:
    from PIL import Image, ImageDraw, ImageFont
    SIGN_DIR.mkdir(parents=True, exist_ok=True)
    try:
        f_big = ImageFont.truetype("C:/Windows/Fonts/ariblk.ttf", 72)
        f_med = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 44)
        f_num = ImageFont.truetype("C:/Windows/Fonts/ariblk.ttf", 190)
    except Exception:
        f_big = f_med = f_num = ImageFont.load_default()

    paths: dict[str, Path] = {}
    for label, num, bg, fg in (("zero_1", "1", (28, 36, 48), (22, 163, 74)), ("zero_0", "0", (28, 36, 48), (220, 38, 38))):
        im = Image.new("RGB", (640, 512), bg)
        d = ImageDraw.Draw(im)
        d.rectangle((16, 16, 624, 496), outline=(250, 204, 21), width=14)
        d.rectangle((30, 30, 610, 126), fill=(250, 204, 21))
        d.text((320, 78), "HARI TANPA CRASH", fill=(18, 22, 30), font=f_med, anchor="mm")
        d.rounded_rectangle((170, 160, 470, 456), radius=24, fill=(248, 250, 252), outline=(148, 163, 184), width=8)
        d.text((320, 312), num, fill=fg, font=f_num, anchor="mm")
        p = SIGN_DIR / f"{label}.png"
        im.save(p)
        paths[label] = p

    # 45°C Thermal Highway Sign
    im = Image.new("RGB", (960, 360), (127, 29, 29))
    d = ImageDraw.Draw(im)
    d.rectangle((14, 14, 946, 346), outline=(250, 204, 21), width=14)
    d.text((480, 126), "SUHU ASPAL 45°C", fill=(254, 240, 138), font=f_big, anchor="mm")
    d.text((480, 248), "BAHAYA PEMUAIAN BETON!", fill=(255, 255, 255), font=f_med, anchor="mm")
    p_heat = SIGN_DIR / "heat_45c.png"
    im.save(p_heat)
    paths["heat_45c"] = p_heat

    # Blue highway bridge stencil plate
    im = Image.new("RGB", (960, 320), (30, 58, 95))
    d = ImageDraw.Draw(im)
    d.rectangle((12, 12, 948, 308), outline=(248, 250, 252), width=10)
    d.text((480, 112), "JEMBATAN TOL 450M", fill=(253, 224, 71), font=f_big, anchor="mm")
    d.text((480, 226), "SAMBUNGAN MUAI BAJA", fill=(248, 250, 252), font=f_med, anchor="mm")
    p_br = SIGN_DIR / "bridge_plate.png"
    im.save(p_br)
    paths["bridge_plate"] = p_br
    return paths


def prep_sprites_and_signs_host() -> None:
    """Host-Python pre-step (uses Pillow): generates all 1024x1024 multi-angle RGBA sprites & sign PNGs."""
    from blender_v11.sprite_generator import ensure_sprite_pack
    print("[v11.0 Prep] Generating 1024x1024 Multi-Angle RGBA 2.5D Sprites...")
    sprite_index = ensure_sprite_pack(SPRITE_DIR, SPRITE_MANIFEST)
    SPRITE_INDEX_JSON.write_text(json.dumps(sprite_index, indent=2), encoding="utf-8")
    signs = make_sign_pngs()
    print(f"[v11.0 Prep] Ready: {len(sprite_index)} multi-angle sprites -> {SPRITE_INDEX_JSON.name}, {len(signs)} signs -> {SIGN_DIR}")


def create_box_mesh(name: str, sx: float, sy: float, sz: float, loc: tuple[float, float, float], mat, bevel_w: float = 0.025, col=None):
    import bpy, bmesh
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    if bevel_w > 0.0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel_w, min(sx, sy, sz) * 0.25), segments=2, affect="EDGES")
    # Clean box UV projection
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


def build_dynamic_asphalt_deck(mat, col):
    """Subdivided highway asphalt slab whose Z profile deforms smoothly into the +1.18m buckle peak!"""
    import bpy, bmesh
    mesh = bpy.data.meshes.new("HighwayAsphaltDeck_Mesh")
    bm = bmesh.new()
    nx, ny = 84, 8
    lx, ly = 86.0, 7.6
    verts_grid = []
    for ix in range(nx + 1):
        row = []
        x = -lx * 0.5 + (ix / nx) * lx
        for iy in range(ny + 1):
            y = -ly * 0.5 + (iy / ny) * ly
            z = eval_bridge_deck_z(x, 0)
            v = bm.verts.new((x, y, z))
            row.append(v)
        verts_grid.append(row)
    uv_layer = bm.loops.layers.uv.new("UVMap")
    for ix in range(nx):
        for iy in range(ny):
            f = bm.faces.new((verts_grid[ix][iy], verts_grid[ix + 1][iy], verts_grid[ix + 1][iy + 1], verts_grid[ix][iy + 1]))
            f.smooth = True
            for l in f.loops:
                co = l.vert.co
                l[uv_layer].uv = (co.x * 0.35, co.y * 0.35)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("HighwayAsphaltDeck", mesh)
    obj.data.materials.append(mat)
    col.objects.link(obj)
    base_xy = [(v.co.x, v.co.y) for v in mesh.vertices]
    return obj, base_xy


def build_displaced_valley_bank(name: str, cx: float, cy: float, sx: float, sy: float, base_z: float, hill_h: float, mat, col):
    """Organic undulating riverbank & distant mountain valley mesh with real PBR terrain + Geometry Nodes grass emitter!"""
    import bpy, bmesh
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    nx, ny = 42, 34
    grid = []
    for ix in range(nx + 1):
        row = []
        u = ix / nx - 0.5
        x = cx + u * sx
        for iy in range(ny + 1):
            v_f = iy / ny - 0.5
            y = cy + v_f * sy
            # Natural rolling hillside rising smoothly away from the river canyon!
            dist_from_bridge = max(0.0, abs(y) - 9.5)
            ridge = (
                math.sin(x * 0.08 + 0.6) * 2.2
                + math.cos(x * 0.15 - y * 0.09) * 1.45
                + math.sin(x * 0.27 + y * 0.22) * 0.55
            )
            z = base_z + min(hill_h, (dist_from_bridge ** 1.28) * 0.22) + ridge * min(1.0, dist_from_bridge / 10.0)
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


def build_concrete_saw_3d(col):
    """Sleek industrial Stihl-style cut-off concrete saw with steel guard, handle bar, diamond blade & glowing spark streaks!"""
    import bpy
    root = bpy.data.objects.new("ConcreteSaw3D", None)
    col.objects.link(root)

    def _solid(n, rgba, rough=0.36, metal=0.25, emit=0.0):
        m = bpy.data.materials.new(n)
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = rgba
        b.inputs["Roughness"].default_value = rough
        b.inputs["Metallic"].default_value = metal
        if emit > 0:
            b.inputs["Emission Color"].default_value = rgba
            b.inputs["Emission Strength"].default_value = emit
        return m

    m_org = _solid("SawOrange", (0.86, 0.24, 0.03, 1.0), rough=0.32, metal=0.18)
    m_drk = _solid("SawDark", (0.07, 0.08, 0.10, 1.0), rough=0.42, metal=0.72)
    m_grd = _solid("SawGuardSteel", (0.28, 0.31, 0.36, 1.0), rough=0.28, metal=0.85)
    m_bld = _solid("SawDiamondBlade", (0.76, 0.80, 0.85, 1.0), rough=0.20, metal=0.95)
    m_spk = _solid("SawSparks", (1.0, 0.42, 0.04, 1.0), emit=6.5)

    body = create_box_mesh("SawBody", 0.30, 0.16, 0.20, (0.0, 0.0, 0.0), m_org, 0.028, col)
    motor_cap = create_box_mesh("SawCap", 0.20, 0.17, 0.12, (-0.04, 0.0, 0.04), m_drk, 0.02, col)
    handle_top = create_box_mesh("SawHandleTop", 0.24, 0.20, 0.028, (0.06, 0.0, 0.15), m_drk, 0.008, col)
    handle_rear = create_box_mesh("SawHandleRear", 0.16, 0.035, 0.035, (-0.21, 0.0, 0.02), m_drk, 0.008, col)
    arm = create_box_mesh("SawArm", 0.42, 0.055, 0.075, (0.31, 0.0, -0.05), m_drk, 0.014, col)
    guard = create_box_mesh("SawGuard", 0.28, 0.065, 0.16, (0.50, 0.0, 0.02), m_grd, 0.018, col)
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=0.21, depth=0.014, location=(0.50, 0.0, -0.09), rotation=(math.pi / 2, 0, 0))
    blade = bpy.context.active_object
    blade.name = "SawBlade"
    blade.data.materials.append(m_bld)
    for uc in list(blade.users_collection):
        uc.objects.unlink(blade)
    col.objects.link(blade)

    for part in (body, motor_cap, handle_top, handle_rear, arm, guard, blade):
        part.parent = root

    # Fiery elongated hot-spark streaks spraying backwards from the steel cut slot!
    for i in range(18):
        ang = (i / 18.0) * 1.15 - 0.15
        r = 0.14 + (i % 5) * 0.10
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=6,
            radius=0.006,
            depth=0.065 + (i % 3) * 0.025,
            location=(0.44 - math.cos(ang) * r * 0.55, ((i % 3) - 1) * 0.07, -0.18 + math.sin(ang + 0.35) * r),
            rotation=(0.0, math.pi * 0.5 - ang, ((i % 3) - 1) * 0.18),
        )
        sp = bpy.context.active_object
        sp.name = f"SawSpark_{i:02d}"
        sp.data.materials.append(m_spk)
        for uc in list(sp.users_collection):
            uc.objects.unlink(sp)
        col.objects.link(sp)
        sp.parent = root

    return root


def build_glossy_arrow_3d(name: str, direction_x: float, col):
    """Saturated candy-red Cycles glossy 3D compression arrow (`>>> <<<`) calibrated for AgX!"""
    import bpy
    root = bpy.data.objects.new(name, None)
    col.objects.link(root)
    mat = bpy.data.materials.new(name + "_Mat")
    b = mat.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.86, 0.03, 0.03, 1.0)
    b.inputs["Roughness"].default_value = 0.16
    b.inputs["Coat Weight"].default_value = 0.95
    b.inputs["Emission Color"].default_value = (0.95, 0.04, 0.02, 1.0)
    b.inputs["Emission Strength"].default_value = 0.28

    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.085, depth=3.2, location=(0, 0, 0), rotation=(0, math.pi / 2, 0))
    shaft = bpy.context.active_object
    shaft.name = name + "_Shaft"
    shaft.data.materials.append(mat)
    bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=0.26, depth=0.68, location=(1.85 * direction_x, 0, 0), rotation=(0, (math.pi / 2) * direction_x, 0))
    head = bpy.context.active_object
    head.name = name + "_Head"
    head.data.materials.append(mat)
    for o in (shaft, head):
        for uc in list(o.users_collection):
            uc.objects.unlink(o)
        col.objects.link(o)
        o.parent = root
    return root


def build_scene_and_render(
    qa_frames: list[int] | None = None,
    render_anim: bool = False,
    samples: int = 36,
    scale_pct: int = 100,
    thumb_frame: int | None = None,
) -> None:
    import bpy, bmesh
    from mathutils import Euler, Vector
    from blender_v11.cycles_engine import (
        GAME_ASSETS_ROOT,
        PHOTOREAL_ROOT,
        clear_scene,
        compute_multi_angle_bucket,
        create_hybrid_atlas_actor,
        create_locked_track_sprite_actor,
        find_hero_asset,
        import_photoreal_asset,
        load_words_speaking_checker,
        make_emissive_sign_material,
        make_pbr_material,
        make_thermal_steel_material,
        make_water_material,
        make_xray_fresnel_material,
        scatter_geometry_nodes,
        set_hdri_world,
        setup_cycles_optix_scene,
        spawn_asset_instance,
        swap_hybrid_atlas_frame,
        swap_sprite_image,
    )
    clear_scene()
    scene = setup_cycles_optix_scene(
        width=1080,
        height=1920,
        fps=FPS,
        frame_start=0,
        frame_end=FRAMES - 1,
        samples=samples,
    )
    scene.render.resolution_percentage = scale_pct

    # 1. Real 4K PureSky HDRI + Crisp Cycles Physical Sun!
    hdri_day = PHOTOREAL_ROOT / "hdri" / "kloofendal_48d_partly_cloudy_puresky_4k.hdr"
    if not hdri_day.exists():
        hdri_day = PHOTOREAL_ROOT / "hdri" / "kloppenheim_06_puresky_4k.hdr"
    world, sun_obj = set_hdri_world(scene, hdri_day, strength=1.12, rot_z_deg=35.0, sun_energy=4.2, sun_rot_deg=(48.0, 14.0, -32.0))

    # 2. Active Camera (portrait vertical sensor fit -> matches exact vertical FOV!)
    cam_data = bpy.data.cameras.new("MainCamera")
    cam_data.sensor_fit = "VERTICAL"
    cam_data.sensor_height = 36.0
    cam_data.clip_start = 0.1
    cam_data.clip_end = 600.0
    cam_data.dof.use_dof = True
    cam_data.dof.aperture_fstop = 5.6
    cam_data.dof.focus_distance = 5.5
    cam_obj = bpy.data.objects.new("MainCamera", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    world_col = bpy.data.collections.new("PhotorealWorld")
    scene.collection.children.link(world_col)
    cast_col = bpy.data.collections.new("Cast25D_LockedTrack")
    scene.collection.children.link(cast_col)
    dyn_col = bpy.data.collections.new("DynamicStoryFX")
    scene.collection.children.link(dyn_col)

    # 3. Full 5-Map Poly Haven 2K PBR Materials!
    mat_asphalt = make_pbr_material("PBR_Asphalt", "asphalt_02", scale=(1.15, 1.15, 1.0), rough_scale=0.92, normal_strength=1.25, bump_strength=0.28)
    mat_concrete = make_pbr_material("PBR_Concrete", "concrete_wall_008", scale=(0.45, 0.45, 0.45), box_project=True, normal_strength=1.1, bump_strength=0.24)
    mat_paver = make_pbr_material("PBR_SidewalkPaver", "concrete_pavers_02", scale=(0.55, 0.55, 0.55), box_project=True, normal_strength=1.0, bump_strength=0.22)
    mat_terrain = make_pbr_material("PBR_Terrain", "aerial_grass_rock", scale=(1.2, 1.2, 1.0), normal_strength=1.15, bump_strength=0.35)
    mat_steel = make_pbr_material("PBR_SteelComb", "rusty_metal_04", scale=(1.2, 1.2, 1.2), box_project=True, tint=(0.45, 0.52, 0.62), metallic=0.82, rough_scale=0.68)
    mat_water = make_water_material("CyclesRiverWater")
    mat_xray = make_xray_fresnel_material("CyclesXRayDeck")
    mat_thermal = make_thermal_steel_material("CyclesHotGirder")

    def _paint_mat(n: str, rgba: tuple[float, float, float, float], rough: float = 0.55):
        m = bpy.data.materials.new(n)
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = rgba
        b.inputs["Roughness"].default_value = rough
        return m

    mat_yellow_line = _paint_mat("RoadYellowLine", (0.92, 0.72, 0.08, 1.0), 0.65)
    mat_white_line = _paint_mat("RoadWhiteLine", (0.90, 0.91, 0.93, 1.0), 0.68)
    mat_rail_dark = _paint_mat("GuardrailSteel", (0.18, 0.22, 0.26, 1.0), 0.38)
    mat_rail_dark.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = 0.78

    # 4. Import Real High-Poly Photogrammetry & Sketchfab/GLB Hero Assets!
    #    - Poly Haven CC0: surfaces, HDRI, trees, grass, ferns, rocks, concrete barriers, street lamps, tool cart!
    #    - Sketchfab / Local High-Poly Hero `.glb`: Ferrari sedan, Yellow Taxi, Construction Truck, Office Skyline!
    lib_barrier = import_photoreal_asset("barrier", PHOTOREAL_ROOT / "models" / "concrete_road_barrier_02" / "concrete_road_barrier_02.gltf", target_height=0.86)
    lib_lamp = import_photoreal_asset("lamp", PHOTOREAL_ROOT / "models" / "street_lamp_01" / "street_lamp_01.gltf", target_height=4.8)
    lib_cone = import_photoreal_asset("cone", GAME_ASSETS_ROOT / "meshes" / "urban" / "traffic_cone" / "TrafficCone.gltf", target_height=0.64)
    lib_tool_cart = import_photoreal_asset("tool_cart", GAME_ASSETS_ROOT / "meshes" / "props" / "tool_cart" / "tool_cart_1k.gltf", target_height=0.92)
    lib_tree_jac = import_photoreal_asset("jacaranda", PHOTOREAL_ROOT / "models" / "jacaranda_tree" / "jacaranda_tree.gltf", target_height=10.2)
    lib_tree_isl = import_photoreal_asset("island_tree", PHOTOREAL_ROOT / "models" / "island_tree_02" / "island_tree_02.gltf", target_height=9.8)
    lib_grass = import_photoreal_asset("grass", PHOTOREAL_ROOT / "models" / "grass_medium_01" / "grass_medium_01.gltf", target_height=0.52, split_variants=True)
    lib_fern = import_photoreal_asset("fern", PHOTOREAL_ROOT / "models" / "fern_02" / "fern_02.gltf", target_height=0.65, split_variants=True)
    lib_shrub = import_photoreal_asset("shrub", PHOTOREAL_ROOT / "models" / "shrub_01" / "shrub_01.gltf", target_height=1.55, split_variants=True)
    lib_boulder = import_photoreal_asset("boulder", PHOTOREAL_ROOT / "models" / "boulder_01" / "boulder_01.gltf", target_height=0.45)
    lib_rocks = import_photoreal_asset("rocks", PHOTOREAL_ROOT / "models" / "coast_land_rocks_02" / "coast_land_rocks_02.gltf", target_height=2.4)
    lib_moss_rock = import_photoreal_asset("moss_rock", PHOTOREAL_ROOT / "models" / "rock_moss_set_01" / "rock_moss_set_01.gltf", target_height=0.42, split_variants=True)
    lib_camera_prop = import_photoreal_asset("dslr", GAME_ASSETS_ROOT / "meshes" / "props" / "Camera_01" / "Camera_01_1k.gltf", target_height=0.26)
    lib_ferrari = import_photoreal_asset("red_sedan", find_hero_asset("realistic_sedan", GAME_ASSETS_ROOT / "models" / "ferrari" / "ferrari.glb"), target_length=4.45, rot_z_deg=90.0)
    lib_taxi_car = import_photoreal_asset("taxi_car", find_hero_asset("taxi_sedan", GAME_ASSETS_ROOT / "meshes" / "vehicles" / "car_concept" / "CarConcept.glb"), target_length=4.55, rot_z_deg=0.0)
    lib_work_truck = import_photoreal_asset("work_truck", find_hero_asset("construction_truck", GAME_ASSETS_ROOT / "meshes" / "vehicles" / "milk_truck" / "CesiumMilkTruck.glb"), target_length=5.20, rot_z_deg=0.0)

    # Recolor Construction Work Truck -> High-Visibility Highway Safety Orange-Yellow (unlink Cesium milk logo texture!)
    for o_tr in lib_work_truck.objects:
        if o_tr.type == "MESH":
            for m_tr in o_tr.data.materials:
                if m_tr and m_tr.node_tree and ("truck" in m_tr.name.lower() or "body" in m_tr.name.lower()):
                    nt = m_tr.node_tree
                    for nd in nt.nodes:
                        if nd.type == "BSDF_PRINCIPLED":
                            for lk in list(nd.inputs["Base Color"].links):
                                nt.links.remove(lk)
                            nd.inputs["Base Color"].default_value = (0.94, 0.50, 0.03, 1.0)
                            nd.inputs["Roughness"].default_value = 0.28
                            nd.inputs["Metallic"].default_value = 0.15
                            nd.inputs["Coat Weight"].default_value = 0.70

    # Recolor CarConcept (`LIB_taxi_car`) from carmine red -> vibrant Metropolitan Taxi Yellow so both cars contrast sharply!
    for m_name in ("Paint 1 Carmine", "Paint 2 Carmine"):
        m_paint = bpy.data.materials.get(m_name)
        if m_paint and m_paint.node_tree:
            for nd in m_paint.node_tree.nodes:
                if nd.type == "BSDF_PRINCIPLED":
                    nd.inputs["Base Color"].default_value = (0.96, 0.68, 0.03, 1.0)
                    nd.inputs["Roughness"].default_value = 0.16
                    nd.inputs["Metallic"].default_value = 0.22
                    nd.inputs["Coat Weight"].default_value = 0.90

    # 5. Build Photorealistic Highway Bridge + River Valley + Dense Geometry Nodes Micro-Nature!
    asphalt_obj, asphalt_base_xy = build_dynamic_asphalt_deck(mat_asphalt, world_col)

    # Reinforced concrete bridge underslab + piers standing in real Cycles ray-traced river!
    create_box_mesh("BridgeUnderslab", 88.0, 12.6, 1.05, (0.0, 0.0, -0.56), mat_concrete, 0.06, world_col)
    for px in (-26.0, -11.0, 11.0, 26.0):
        for py in (-3.6, 3.6):
            create_box_mesh(f"BridgePier_{px}_{py}", 1.9, 1.9, 6.8, (px, py, -3.6), mat_concrete, 0.08, world_col)
        create_box_mesh(f"CrossBeam_{px}", 2.1, 11.6, 0.82, (px, 0.0, -1.15), mat_concrete, 0.06, world_col)

    # Shimmering ray-traced river surface at Z = -6.2m
    bpy.ops.mesh.primitive_plane_add(size=420.0, location=(0.0, 0.0, -6.2))
    river = bpy.context.active_object
    river.name = "RiverWaterSurface"
    river.data.materials.append(mat_water)
    for uc in list(river.users_collection):
        uc.objects.unlink(river)
    world_col.objects.link(river)

    # Displaced Photoreal Valley Riverbanks & Rolling Mountains (gentler south slope so sky frames Bos CEO cleanly!)
    north_valley = build_displaced_valley_bank("NorthValleyHills", 0.0, 42.0, 160.0, 68.0, -3.4, 15.0, mat_terrain, world_col)
    south_valley = build_displaced_valley_bank("SouthValleyHills", 0.0, -56.0, 160.0, 66.0, -4.6, 11.5, mat_terrain, world_col)
    scatter_geometry_nodes(north_valley, lib_grass, "GN_NorthGrass", density=1.25, min_dist=0.65, scale_min=0.8, scale_max=1.6, seed=101, pick_instance=True)
    scatter_geometry_nodes(north_valley, lib_fern, "GN_NorthFerns", density=0.32, min_dist=1.4, scale_min=0.85, scale_max=1.45, seed=102, pick_instance=True)
    scatter_geometry_nodes(north_valley, lib_moss_rock, "GN_NorthRocks", density=0.22, min_dist=1.8, scale_min=0.75, scale_max=1.8, seed=103, pick_instance=True)
    scatter_geometry_nodes(south_valley, lib_grass, "GN_SouthGrass", density=0.85, min_dist=0.9, scale_min=0.8, scale_max=1.5, seed=104, pick_instance=True)

    # Real Photogrammetry Poly Haven Trees (lush canopies along BOTH foreground banks AND upper ridge crest!)
    tree_placements = [
        (-28, 14, lib_tree_jac, 1.15, 20), (-18, 17, lib_tree_isl, 1.05, 85), (-8, 19, lib_tree_jac, 1.2, 145),
        (4, 18, lib_tree_isl, 1.1, 210), (14, 16, lib_tree_jac, 1.15, 300), (25, 14, lib_tree_isl, 1.25, 45),
        (-30, 32, lib_tree_isl, 1.55, 70), (-16, 34, lib_tree_jac, 1.60, 130), (-2, 33, lib_tree_isl, 1.50, 210),
        (12, 34, lib_tree_jac, 1.55, 290), (26, 32, lib_tree_isl, 1.60, 40),
        (-24, -22, lib_tree_jac, 1.05, 60), (-10, -26, lib_tree_isl, 1.10, 190), (10, -25, lib_tree_jac, 1.05, 310), (24, -22, lib_tree_isl, 1.15, 95),
    ]
    for i, (tx, ty, tcol, tsc, trz) in enumerate(tree_placements):
        tz_base = -2.6 if abs(ty) < 28 else 2.2
        spawn_asset_instance(f"RealTree_{i:02d}", tcol, (tx, ty, tz_base), (0, 0, trz), tsc, world_col)

    for i, (rx, ry, rcol, rsc, rrz) in enumerate([
        (-16, 11.5, lib_rocks, 1.2, 25), (8, 12.2, lib_rocks, 1.1, 140), (22, 11.8, lib_boulder, 2.8, 60),
        (-6, 12.8, lib_shrub, 1.2, 12), (12, 12.5, lib_shrub, 1.15, 95), (-18, -14.5, lib_rocks, 1.2, 210),
    ]):
        spawn_asset_instance(f"RealRockShrub_{i:02d}", rcol, (rx, ry, -2.6), (0, 0, rrz), rsc, world_col)

    # Raised North (+Y) & South (-Y) Pedestrian Walkways (`concrete_pavers_02` 5-map PBR!) + Seamless End-to-End Jersey Barriers + Lamps!
    for sgn in (-1, 1):
        create_box_mesh(f"Walkway_{sgn}", 88.0, 2.25, WALKWAY_Z + 0.14, (0.0, sgn * 5.02, WALKWAY_Z - 0.07), mat_paver, 0.025, world_col)
        # Line real Poly Haven `concrete_road_barrier_02` (1.21m long @ h=0.86m) flush end-to-end every 1.22m!
        bx = -36.6
        b_idx = 0
        while bx <= 36.8:
            spawn_asset_instance(f"Barrier_{sgn}_{b_idx:02d}", lib_barrier, (bx, sgn * 3.88, 0.12), (0, 0, 0 if sgn > 0 else 180), 1.0, world_col)
            bx += 1.22
            b_idx += 1
        # Outer weathered steel bridge safety guardrails (`y = ±6.08`)
        create_box_mesh(f"RailTop_{sgn}", 88.0, 0.08, 0.08, (0.0, sgn * 6.08, WALKWAY_Z + 1.02), mat_rail_dark, 0.015, world_col)
        create_box_mesh(f"RailMid_{sgn}", 88.0, 0.06, 0.06, (0.0, sgn * 6.08, WALKWAY_Z + 0.56), mat_rail_dark, 0.012, world_col)
        for rx in range(-36, 38, 3):
            create_box_mesh(f"RailPost_{sgn}_{rx}", 0.08, 0.08, 1.04, (float(rx), sgn * 6.08, WALKWAY_Z + 0.52), mat_rail_dark, 0.01, world_col)
        # Real Poly Haven `street_lamp_01` mounted on outer piers!
        for lx in (-22.0, -8.0, 8.0, 22.0):
            spawn_asset_instance(f"StreetLamp_{sgn}_{int(lx)}", lib_lamp, (lx, sgn * 5.90, WALKWAY_Z), (0, 0, 180 if sgn > 0 else 0), 1.0, world_col)

    # Crisp Road Markings (Double-Yellow Center + White Shoulder Stripes) & Real 3D Steel Expansion-Joint Comb Teeth!
    road_markings_objs = []
    for y_off, mat_ln in ((-0.10, mat_yellow_line), (0.10, mat_yellow_line), (-3.48, mat_white_line), (3.48, mat_white_line)):
        road_markings_objs.append(create_box_mesh(f"Line_{y_off}", 82.0, 0.11, 0.014, (0.0, y_off, 0.172), mat_ln, 0.0, dyn_col))

    comb_root = bpy.data.objects.new("SteelExpansionComb", None)
    dyn_col.objects.link(comb_root)
    comb_plate_l = create_box_mesh("CombPlateL", 0.34, 7.35, 0.032, (-0.28, 0.0, 0.175), mat_steel, 0.008, dyn_col)
    comb_plate_r = create_box_mesh("CombPlateR", 0.34, 7.35, 0.032, (0.28, 0.0, 0.175), mat_steel, 0.008, dyn_col)
    comb_slot = create_box_mesh("CombDarkGap", 0.24, 7.32, 0.024, (0.0, 0.0, 0.168), mat_rail_dark, 0.0, dyn_col)
    comb_plate_l.parent = comb_plate_r.parent = comb_slot.parent = comb_root
    for iy in range(-14, 15):
        ty = iy * 0.24
        t_l = create_box_mesh(f"ToothL_{iy}", 0.22, 0.09, 0.036, (-0.06, ty, 0.178), mat_steel, 0.006, dyn_col)
        t_r = create_box_mesh(f"ToothR_{iy}", 0.22, 0.09, 0.036, (0.06, ty + 0.12, 0.178), mat_steel, 0.006, dyn_col)
        t_l.parent = t_r.parent = comb_root

    # Real Photogrammetry Traffic Cones + Construction Truck + Tool Cart inside `work_zone` during opening saw scene!
    work_cones_root = bpy.data.objects.new("WorkZoneCones", None)
    dyn_col.objects.link(work_cones_root)
    for idx, (cx, cy) in enumerate([(-3.2, -0.45), (-1.7, -0.45), (0.85, -1.15), (2.2, -0.45), (-2.1, -2.55)]):
        c_inst = spawn_asset_instance(f"WorkCone_{idx}", lib_cone, (cx, cy, eval_bridge_deck_z(cx, 0)), (0, 0, idx * 35), 1.0, dyn_col)
        c_inst.parent = work_cones_root
    work_truck_inst = spawn_asset_instance("HighwayWorkTruck", lib_work_truck, (-8.4, -1.85, eval_bridge_deck_z(-8.4, 0)), (0, 0, 0), 1.0, dyn_col)
    work_truck_inst.parent = work_cones_root
    tool_cart_inst = spawn_asset_instance("EngineerToolCart", lib_tool_cart, (-2.65, -2.95, eval_bridge_deck_z(-2.65, 0)), (0, 0, 22), 1.0, dyn_col)
    tool_cart_inst.parent = work_cones_root

    # Distant Modern Coastal City Office Skyline across the North Valley (adds photoreal scale & depth!)
    mat_sky_glass = bpy.data.materials.new("SkylineGlassPBR")
    bsg = mat_sky_glass.node_tree.nodes["Principled BSDF"]
    bsg.inputs["Base Color"].default_value = (0.14, 0.24, 0.34, 1.0)
    bsg.inputs["Roughness"].default_value = 0.08
    bsg.inputs["Metallic"].default_value = 0.55
    bsg.inputs["Coat Weight"].default_value = 0.90
    mat_brick = make_pbr_material("PBR_SkylineBrick", "red_brick_03", scale=(0.25, 0.25, 0.25), box_project=True, normal_strength=0.9, bump_strength=0.18)
    for idx_b, (bx, by, bw, bd, bh, bmat) in enumerate([
        (-48, 86, 11, 10, 34, mat_sky_glass), (-32, 92, 13, 11, 44, mat_concrete),
        (-15, 88, 10, 10, 28, mat_brick), (18, 94, 12, 11, 42, mat_sky_glass),
        (36, 89, 14, 11, 36, mat_concrete), (52, 84, 10, 10, 26, mat_brick),
    ]):
        create_box_mesh(f"SkylineTower_{idx_b:02d}", bw, bd, bh, (bx, by, 6.0 + bh * 0.5), bmat, 0.18, world_col)
        create_box_mesh(f"SkylineTrim_{idx_b:02d}", bw + 0.6, bd + 0.6, 0.85, (bx, by, 6.0 + bh + 0.4), mat_rail_dark, 0.08, world_col)

    # 3D Concrete Saw with glowing Cycles sparks!
    saw_3d = build_concrete_saw_3d(dyn_col)

    # 3D Signs (`HARI TANPA CRASH` 1->0 flip, `SUHU ASPAL 45°C`, `JEMBATAN TOL 450M`)
    sign_imgs = {
        "zero_1": SIGN_DIR / "zero_1.png",
        "zero_0": SIGN_DIR / "zero_0.png",
        "heat_45c": SIGN_DIR / "heat_45c.png",
        "bridge_plate": SIGN_DIR / "bridge_plate.png",
    }
    mat_zero_1 = make_emissive_sign_material("ZeroSign1", sign_imgs["zero_1"], 0.22)
    mat_zero_0 = make_emissive_sign_material("ZeroSign0", sign_imgs["zero_0"], 0.25)
    mat_heat_sign = make_emissive_sign_material("HeatSign45", sign_imgs["heat_45c"], 0.55)
    mat_bridge_plate = make_emissive_sign_material("BridgePlate", sign_imgs["bridge_plate"], 0.20)

    def _make_sign_board(n: str, w: float, h: float, loc: tuple[float, float, float], mat, col_t):
        mesh = bpy.data.meshes.new(n + "_Mesh")
        bm = bmesh.new()
        v0 = bm.verts.new((-w * 0.5, 0, 0))
        v1 = bm.verts.new((w * 0.5, 0, 0))
        v2 = bm.verts.new((w * 0.5, 0, h))
        v3 = bm.verts.new((-w * 0.5, 0, h))
        f = bm.faces.new((v0, v1, v2, v3))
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

    # Safety counter stand mounted strictly on north walkway verge (`y = +5.25`)!
    create_box_mesh("ZeroPostL", 0.08, 0.08, 1.45, (-5.1, 5.25, WALKWAY_Z + 0.72), mat_rail_dark, 0.01, world_col)
    create_box_mesh("ZeroPostR", 0.08, 0.08, 1.45, (-4.1, 5.25, WALKWAY_Z + 0.72), mat_rail_dark, 0.01, world_col)
    zero_board_obj = _make_sign_board("ZeroDaysBoardFace", 1.45, 1.12, (-4.6, 5.20, WALKWAY_Z + 0.92), mat_zero_1, dyn_col)
    _make_sign_board("BridgePlateSign", 1.65, 0.52, (-7.2, 3.72, WALKWAY_Z + 0.35), mat_bridge_plate, world_col)
    # Heat 45°C highway warning sign mounted cleanly behind north walkway guardrail (`y = +5.85`) clear of Nenek & Bocah!
    heat_root = bpy.data.objects.new("Heat45SignGroup", None)
    dyn_col.objects.link(heat_root)
    hp1 = create_box_mesh("HeatPostL", 0.07, 0.07, 1.65, (-3.15, 5.88, WALKWAY_Z + 0.82), mat_rail_dark, 0.01, dyn_col)
    hp2 = create_box_mesh("HeatPostR", 0.07, 0.07, 1.65, (-1.55, 5.88, WALKWAY_Z + 0.82), mat_rail_dark, 0.01, dyn_col)
    heat_board_obj = _make_sign_board("Heat45Sign", 2.05, 0.76, (-2.35, 5.82, WALKWAY_Z + 1.18), mat_heat_sign, dyn_col)
    hp1.parent = hp2.parent = heat_board_obj.parent = heat_root

    # Opposing crimson 3D compression arrows (`>>> <<<`) for `s06a`/`s06b`!
    arrow_l = build_glossy_arrow_3d("CompArrowL", 1.0, dyn_col)
    arrow_r = build_glossy_arrow_3d("CompArrowR", -1.0, dyn_col)

    # Flying Cracked Asphalt-Concrete Rubble Chunks (`s07a`/`s07b` buckle explosion — crisp real stone fragments!)
    rubble_chunks = []
    for i in range(14):
        ch = create_box_mesh(
            f"RubbleChunk_{i:02d}",
            0.22 + (i % 3) * 0.09,
            0.18 + ((i + 1) % 3) * 0.08,
            0.11 + (i % 2) * 0.06,
            (0.0, 0.0, -20.0),
            mat_asphalt,
            0.025,
            dyn_col,
        )
        rubble_chunks.append(ch)

    # In-World Cycles Fresnel X-Ray Cutaway Assembly (`f926..1092`)!
    xray_root = bpy.data.objects.new("CyclesXRayCutaway", None)
    dyn_col.objects.link(xray_root)
    xray_shell = create_box_mesh("XRayDeckShell", 9.4, 7.6, 0.92, (0.0, 0.0, 0.36), mat_xray, 0.06, dyn_col)
    xray_shell.parent = xray_root
    xray_girders = []
    for gy in (-2.2, -0.75, 0.75, 2.2):
        for sgn in (-1, 1):
            g_obj = create_box_mesh(f"HotGirder_{gy}_{sgn}", 3.85, 0.28, 0.40, (sgn * 2.15, gy, 0.24), mat_thermal, 0.03, dyn_col)
            g_obj.parent = xray_root
            xray_girders.append((g_obj, sgn, gy))

    # 6. High-Poly Photorealistic Vehicles (`Ferrari` Red Sedan + `CarConcept` Taxi) WITH Visible Seated 2.5D Drivers!
    red_sedan = spawn_asset_instance("RedSedan_Photoreal", lib_ferrari, (-18.0, -1.85, 0.16), (0, 0, 0), 1.0, dyn_col)
    taxi_car = spawn_asset_instance("TaxiCar_Photoreal", lib_taxi_car, (12.0, 1.85, 0.16), (0, 0, 180), 1.0, dyn_col)

    # 7. STUDIO v12.0 HYBRID THREE.JS 30 FPS ACTOR ATLAS (falls back to v11 Pillow sprites ONLY if atlas dir absent!)
    hybrid_atlas_dir = OUT_DIR / "_v12_actor_atlas"
    use_hybrid_atlas = hybrid_atlas_dir.exists() and any(hybrid_atlas_dir.glob("*.png"))
    sprite_index: dict[str, str] = {}
    if not use_hybrid_atlas:
        if not SPRITE_INDEX_JSON.exists():
            raise FileNotFoundError(f"Missing {SPRITE_INDEX_JSON} and {hybrid_atlas_dir}!")
        sprite_index = json.loads(SPRITE_INDEX_JSON.read_text(encoding="utf-8"))
        print(f"[v11.0 Fallback] Loaded {len(sprite_index)} static multi-angle sprites")
    else:
        atlas_files = sorted(hybrid_atlas_dir.glob("*.png"))
        print(f"[v12.0 HYBRID] Loaded Three.js 30 FPS Fluid Actor Atlas ({len(atlas_files)} frames) -> Blender Cycles OptiX!")

    def _find_atlas_png(fr_idx: int) -> Path:
        for pat in (f"element-{fr_idx:04d}.png", f"element-{fr_idx:03d}.png", f"element-{fr_idx}.png", f"frame_{fr_idx:04d}.png", f"atlas_f{fr_idx}.png"):
            p = hybrid_atlas_dir / pat
            if p.exists():
                return p
        hits = sorted(hybrid_atlas_dir.glob("*.png"))
        return hits[min(fr_idx, len(hits) - 1)]

    def _s_path(wid: str, ang: str, pose: str, expr: str, mouth: str, prop: str | None) -> str:
        k = f"{wid}__{ang}__{pose}__{expr}__{mouth}__{prop or 'none'}"
        if k in sprite_index:
            return sprite_index[k]
        for alt in (
            f"{wid}__{ang}__{pose}__{expr}__smile__{prop or 'none'}",
            f"{wid}__{ang}__{pose}__{expr}__gasp__{prop or 'none'}",
            f"{wid}__front__{pose}__{expr}__{mouth}__{prop or 'none'}",
            f"{wid}__front__{pose}__{expr}__gasp__{prop or 'none'}",
            f"{wid}__front__{pose}__{expr}__smile__{prop or 'none'}",
        ):
            if alt in sprite_index:
                return sprite_index[alt]
        for k_any, v_any in sprite_index.items():
            if k_any.startswith(f"{wid}__"):
                return v_any
        return next(iter(sprite_index.values()))

    # Mount all 8 Diverse Cast + 2 Seated Drivers using Blender `LOCKED_TRACK` Image Planes!
    if use_hybrid_atlas:
        act_eng = create_hybrid_atlas_actor("Actor_Insinyur", cam_obj, 0, 0, location=(-0.82, -1.58, 0.16), parent_col=cast_col)
        act_bos = create_hybrid_atlas_actor("Actor_BosCEO", cam_obj, 1, 0, location=(3.2, -4.95, WALKWAY_Z), parent_col=cast_col)
        act_nenek = create_hybrid_atlas_actor("Actor_Nenek", cam_obj, 2, 0, location=(-2.4, 4.95, WALKWAY_Z), parent_col=cast_col)
        act_bocah = create_hybrid_atlas_actor("Actor_Bocah", cam_obj, 3, 0, location=(-1.45, 4.82, WALKWAY_Z), parent_col=cast_col)
        act_rep = create_hybrid_atlas_actor("Actor_Reporter", cam_obj, 4, 0, location=(4.45, -5.05, WALKWAY_Z), parent_col=cast_col, top_trim_frac=0.14)
        act_cam = create_hybrid_atlas_actor("Actor_Cameraman", cam_obj, 0, 1, location=(5.45, -5.22, WALKWAY_Z), parent_col=cast_col)
        act_spot = create_hybrid_atlas_actor("Actor_Spotter", cam_obj, 1, 1, location=(-6.15, 5.05, WALKWAY_Z), parent_col=cast_col)
        act_pol = create_hybrid_atlas_actor("Actor_Polisi", cam_obj, 2, 1, location=(-3.35, -4.92, WALKWAY_Z), parent_col=cast_col)
        drv_red = create_hybrid_atlas_actor("Driver_RedSedan", cam_obj, 3, 1, location=(-0.48, -0.34, 0.56), parent_col=cast_col, scale_mult=0.78)
        drv_red["obj"].parent = red_sedan
        drv_taxi = create_hybrid_atlas_actor("Driver_Taxi", cam_obj, 4, 1, location=(-0.38, -0.38, 0.72), parent_col=cast_col, scale_mult=0.78)
        drv_taxi["obj"].parent = taxi_car
        all_hybrid_actors = [act_eng, act_bos, act_nenek, act_bocah, act_rep, act_cam, act_spot, act_pol, drv_red, drv_taxi]
        prev_atlas_ref: list = []
    else:
        act_eng = create_locked_track_sprite_actor("Actor_Insinyur", cam_obj, height_m=1.74, location=(-0.65, -1.65, 0.16), parent_col=cast_col)
        act_bos = create_locked_track_sprite_actor("Actor_BosCEO", cam_obj, height_m=1.84, location=(3.2, -4.95, WALKWAY_Z), parent_col=cast_col)
        act_nenek = create_locked_track_sprite_actor("Actor_Nenek", cam_obj, height_m=1.56, location=(-2.4, 4.95, WALKWAY_Z), parent_col=cast_col)
        act_bocah = create_locked_track_sprite_actor("Actor_Bocah", cam_obj, height_m=1.24, location=(-1.45, 4.82, WALKWAY_Z), parent_col=cast_col)
        act_rep = create_locked_track_sprite_actor("Actor_Reporter", cam_obj, height_m=1.68, location=(4.45, -5.05, WALKWAY_Z), parent_col=cast_col)
        act_cam = create_locked_track_sprite_actor("Actor_Cameraman", cam_obj, height_m=1.74, location=(5.45, -5.22, WALKWAY_Z), parent_col=cast_col)
        act_spot = create_locked_track_sprite_actor("Actor_Spotter", cam_obj, height_m=1.66, location=(-6.15, 5.05, WALKWAY_Z), parent_col=cast_col)
        act_pol = create_locked_track_sprite_actor("Actor_Polisi", cam_obj, height_m=1.76, location=(-3.35, -4.92, WALKWAY_Z), parent_col=cast_col)
        drv_red = create_locked_track_sprite_actor("Driver_RedSedan", cam_obj, height_m=0.86, location=(-0.50, -0.34, 0.46), parent_col=cast_col, use_locked_track=True)
        drv_red["obj"].parent = red_sedan
        drv_taxi = create_locked_track_sprite_actor("Driver_Taxi", cam_obj, height_m=0.84, location=(-0.38, -0.38, 0.62), parent_col=cast_col, use_locked_track=True)
        drv_taxi["obj"].parent = taxi_car
        all_hybrid_actors = []
        prev_atlas_ref = []

    # Real Poly Haven `Camera_01` DSLR/Broadcast Camera floating beside TV Cameraman!
    spawn_asset_instance("CameramanRealCamera", lib_camera_prop, (5.22, -4.95, WALKWAY_Z + 1.18), (0, 0, 120), 1.45, world_col)

    mouth_at = load_words_speaking_checker(EP_DIR / "audio" / "words.json", fps=FPS)

    # 8. Deterministic Frame-Update Engine (Camera, Deck Buckle, Vehicles, Multi-Angle Sprite Swaps, X-Ray!)
    def update_frame(f_global: int) -> None:
        f = 0 if f_global >= F_LOOP_0 else f_global
        in_work = f < F_SEAMLESS_0 or f_global >= F_LOOP_0
        is_heat = F_HEATWAVE_0 <= f < F_XRAY_0
        is_buckle = F_BUCKLE_POP <= f < F_XRAY_0
        is_xray = F_XRAY_0 <= f < F_COMB_0
        has_comb = in_work or is_xray or f >= F_COMB_0

        # A. Camera pose & focal length + DOF focus lock!
        c_pos, c_tgt, lens_mm = eval_camera_blender(f_global)
        cam_obj.location = c_pos
        direction = Vector(c_tgt) - Vector(c_pos)
        cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        cam_data.lens = lens_mm
        cam_data.dof.focus_distance = max(1.5, direction.length)

        # B. Dynamic Sun Mood (crisp vivid daylight vs warm blazing 45°C golden-hour!)
        sun_obj.data.color = (1.0, 0.80, 0.56) if is_heat else (1.0, 0.96, 0.88)
        sun_obj.data.energy = 5.2 if is_heat else 4.0
        sun_obj.rotation_euler = tuple(math.radians(a) for a in ((64.0, 18.0, -42.0) if is_heat else (48.0, 14.0, -32.0)))

        # C. Dynamic Asphalt Bridge Deck Buckle Deformation (force Cycles persistent BVH refresh when deformed!)
        mesh_d = asphalt_obj.data
        for idx, (vx, vy) in enumerate(asphalt_base_xy):
            mesh_d.vertices[idx].co.z = eval_bridge_deck_z(vx, f_global)
        mesh_d.update()
        asphalt_obj.update_tag(refresh={"DATA"})

        # Road markings & expansion comb visibility
        for ln_o in road_markings_objs:
            ln_o.hide_render = is_buckle or is_xray
            ln_o.hide_viewport = is_buckle or is_xray
        comb_root.hide_render = not has_comb
        comb_root.hide_viewport = not has_comb
        for ch in comb_root.children:
            ch.hide_render = not has_comb
            ch.hide_viewport = not has_comb

        # Work zone cones & concrete saw visibility
        work_cones_root.hide_render = not in_work
        for ch in work_cones_root.children:
            ch.hide_render = not in_work
        saw_3d.hide_render = not in_work
        for ch in saw_3d.children:
            ch.hide_render = not in_work
        if in_work:
            vib = math.sin(f_global * 1.9) * 0.018
            saw_3d.location = (-0.50, -1.48, eval_bridge_deck_z(-0.50, f_global) + 0.54 + vib)
            saw_3d.rotation_euler = (0.0, 0.28 + vib * 1.4, 0.14)

        # Zero-Days Sign flip (1 -> 0 on F_BUCKLE_POP!) & 45°C Sign
        zero_board_obj.data.materials[0] = mat_zero_0 if (f >= F_BUCKLE_POP and f_global < F_LOOP_0) else mat_zero_1
        heat_root.hide_render = not is_heat
        for ch in heat_root.children:
            ch.hide_render = not is_heat

        # Opposing Crimson Compression Arrows (`s06a`/`s06b`)
        show_arrows = F_PRESSURE_0 <= f < F_BUCKLE_SHOT
        pulse_in = math.sin(f * 0.35) * 0.22
        for a_obj, base_x in ((arrow_l, -2.55 + pulse_in), (arrow_r, 2.55 - pulse_in)):
            a_obj.location = (base_x, -0.35, 0.88)
            a_obj.hide_render = not show_arrows
            for ch in a_obj.children:
                ch.hide_render = not show_arrows

        # Flying Cracked Asphalt Rubble Chunks (`s07a`/`s07b` explosion — realistic spread along crack ridge!)
        for i, rc in enumerate(rubble_chunks):
            if is_buckle:
                dt = max(0.0, (f - F_BUCKLE_POP) / float(FPS))
                x0 = ((i % 7) - 3.0) * 0.42
                y0 = (((i // 7) % 2) - 0.5) * 1.65 - 0.65
                vx = ((i % 5) - 2.0) * 1.35
                vy = (((i // 5) % 3) - 1.0) * 1.15
                vz = 4.2 + (i % 4) * 0.95
                z_now = max(0.32, 0.85 + vz * dt - 4.9 * dt * dt)
                rc.location = (x0 + vx * dt, y0 + vy * dt, z_now)
                rc.rotation_euler = (dt * 4.5 + i, dt * 3.8 + i, dt * 2.9)
                rc.hide_render = False
            else:
                rc.hide_render = True

        # In-World Cycles Fresnel X-Ray Thermal Girders (`f926..1092`)
        xray_root.hide_render = not is_xray
        for ch in xray_root.children:
            ch.hide_render = not is_xray
        if is_xray:
            slide = (0.5 + 0.5 * math.sin(f * 0.16)) * 0.24
            for g_obj, sgn, gy in xray_girders:
                g_obj.location = (sgn * (2.22 - slide), gy, 0.24)

        # D. Real High-Poly Photoreal Vehicles + Terrain Pitch Lock + Airborne Launch!
        tr = eval_traffic(f_global)
        show_red = f >= F_SEAMLESS_0 and f_global < F_LOOP_0
        red_sedan.hide_render = not show_red
        drv_red["obj"].hide_render = not show_red
        if show_red:
            rz_front = eval_bridge_deck_z(tr["red_x"] + 1.25, f_global)
            rz_rear = eval_bridge_deck_z(tr["red_x"] - 1.25, f_global)
            pitch_r = math.atan2(rz_front - rz_rear, 2.5) + tr["red_pitch"]
            red_sedan.location = (tr["red_x"], -1.85, 0.5 * (rz_front + rz_rear) + tr["red_jump_z"])
            red_sedan.rotation_euler = (0.0, -pitch_r, 0.0)

        tz_front = eval_bridge_deck_z(tr["taxi_x"] - 1.25, f_global)
        tz_rear = eval_bridge_deck_z(tr["taxi_x"] + 1.25, f_global)
        pitch_t = math.atan2(tz_front - tz_rear, 2.5)
        taxi_car.location = (tr["taxi_x"], 1.85, 0.5 * (tz_front + tz_rear))
        taxi_car.rotation_euler = (0.0, pitch_t, math.pi)

        # E. Locked-Track 2.5D Actors (Studio v12.0 Three.js 30 FPS Fluid Actor Atlas OR v11 Fallback!)
        eng_xy = (-0.82, -1.58) if in_work else (-0.85, -4.95)
        eng_z = eval_bridge_deck_z(eng_xy[0], f_global) if in_work else WALKWAY_Z
        act_eng["obj"].location = (eng_xy[0], eng_xy[1], eng_z)

        walk_u = max(0.0, min(1.0, (f - (F_WALKWAY_0 - 15)) / max(1, (F_HEATWAVE_0 + 15) - (F_WALKWAY_0 - 15))))
        is_walking = (F_WALKWAY_0 - 15) <= f <= (F_HEATWAVE_0 + 15)
        nenek_x = -2.8 + walk_u * 4.2
        bocah_x = -1.85 + walk_u * 4.2
        act_nenek["obj"].location = (nenek_x, 4.95, WALKWAY_Z)
        act_bocah["obj"].location = (bocah_x, 4.82, WALKWAY_Z)

        if use_hybrid_atlas:
            swap_hybrid_atlas_frame(all_hybrid_actors, _find_atlas_png(f_global), prev_atlas_ref)
        else:
            eng_yaw = 0.05 if in_work else (math.pi * 0.5 - 0.18)
            ang_e, flip_e = compute_multi_angle_bucket(eng_xy, eng_yaw, (c_pos[0], c_pos[1]))
            if in_work:
                ep, ee, em, epr = ("work_saw_0" if (f_global // 4) % 2 == 0 else "work_saw_1"), "happy", ("talk_a" if (f_global // 4) % 2 == 1 else "smile"), None
            elif F_ENG_REPLY_0 <= f <= F_ENG_REPLY_1:
                ep, ee, em, epr = "thumbs_up", "wink", mouth_at(f), "wrench"
            elif f >= F_FINALE_0:
                ep, ee, em, epr = "wave_hi", "happy", "smile", "wrench"
            elif is_heat:
                ep, ee, em, epr = "point_explain", "shock", "gasp", "wrench"
            else:
                ep, ee, em, epr = "idle", "skeptical", "smile", "wrench"
            swap_sprite_image(act_eng, _s_path("road_engineer", ang_e, ep, ee, em, epr), flip_x=flip_e)

            bos_xy = (3.2, -4.95)
            bos_yaw = math.pi * 0.5 + 0.35
            ang_b, flip_b = compute_multi_angle_bucket(bos_xy, bos_yaw, (c_pos[0], c_pos[1]))
            if F_BOSS_MOCK_0 <= f <= F_BOSS_MOCK_1:
                bp = "laugh_0" if (f // 6) % 2 == 0 else "laugh_1"
                be, bm, bpr = "laugh", mouth_at(f), "paddle_neg99"
            elif F_BUCKLE_POP <= f < F_XRAY_0:
                bp = "shock_0" if (f // 5) % 2 == 0 else "shock_1"
                be, bm, bpr = "panic", ("talk_o" if F_BOSS_SHOCK_0 <= f <= F_BOSS_SHOCK_1 and (f // 4) % 2 == 0 else "gasp"), None
            elif f >= F_ENG_REPLY_0:
                bp, be, bm, bpr = "cower_duck", "thinking", "smile", "paddle_0_10"
            else:
                bp, be, bm, bpr = "idle", "smug", "smile", None
            swap_sprite_image(act_bos, _s_path("boss_ceo", ang_b, bp, be, bm, bpr), flip_x=flip_b)

            ang_n, flip_n = compute_multi_angle_bucket((nenek_x, 4.95), 0.0 if is_walking else -math.pi * 0.5, (c_pos[0], c_pos[1]))
            ang_k, flip_k = compute_multi_angle_bucket((bocah_x, 4.82), 0.0 if is_walking else -math.pi * 0.5, (c_pos[0], c_pos[1]))
            w_pose = f"walk_{(f // 5) % 4}"
            if is_buckle:
                swap_sprite_image(act_nenek, _s_path("elder_grandma", ang_n, "shock_0", "shock", "gasp", "basket"), flip_x=flip_n)
                swap_sprite_image(act_bocah, _s_path("kid_yellow_jacket", ang_k, "shock_0", "shock", "gasp", "ice_cream"), flip_x=flip_k)
            elif is_walking:
                swap_sprite_image(act_nenek, _s_path("elder_grandma", ang_n, w_pose, "happy", "smile", "basket"), flip_x=flip_n)
                swap_sprite_image(act_bocah, _s_path("kid_yellow_jacket", ang_k, w_pose, "happy", "smile", "ice_cream"), flip_x=flip_k)
            elif f >= F_COMB_0:
                swap_sprite_image(act_nenek, _s_path("elder_grandma", ang_n, "wave_hi", "happy", "smile", "basket"), flip_x=flip_n)
                swap_sprite_image(act_bocah, _s_path("kid_yellow_jacket", ang_k, "wave_hi", "happy", "talk_a", "ice_cream"), flip_x=flip_k)
            else:
                swap_sprite_image(act_nenek, _s_path("elder_grandma", ang_n, "idle", "happy", "smile", "basket"), flip_x=flip_n)
                swap_sprite_image(act_bocah, _s_path("kid_yellow_jacket", ang_k, "idle", "happy", "smile", "ice_cream"), flip_x=flip_k)

            for act_h, wid, xy, yaw_c, normal_pose, normal_expr, prop_c in (
                (act_rep, "female_reporter", (4.45, -5.05), math.pi * 0.5 + 0.55, "point_explain", "happy", "mic"),
                (act_cam, "tv_cameraman", (5.45, -5.22), math.pi * 0.5 + 0.85, "idle", "happy", None),
                (act_spot, "curly_spotter_female", (-6.15, 5.05), -math.pi * 0.4, "wave_hi", "happy", None),
                (act_pol, "police_tactical", (-3.35, -4.92), math.pi * 0.5 - 0.45, "point_explain", "skeptical", None),
            ):
                ang_c, flip_c = compute_multi_angle_bucket(xy, yaw_c, (c_pos[0], c_pos[1]))
                if is_buckle:
                    swap_sprite_image(act_h, _s_path(wid, ang_c, "shock_0", "shock", "gasp", prop_c), flip_x=flip_c)
                else:
                    m_c = "talk_a" if (wid == "female_reporter" and normal_pose == "point_explain") else "smile"
                    swap_sprite_image(act_h, _s_path(wid, ang_c, normal_pose, normal_expr, m_c, prop_c), flip_x=flip_c)

            swap_sprite_image(drv_red, _s_path("driver_sedan", "front", "seated_driver", "panic" if is_buckle else "happy", "gasp" if is_buckle else "smile", None))
            swap_sprite_image(drv_taxi, _s_path("driver_taxi", "front", "seated_driver", "panic" if is_buckle else "happy", "gasp" if is_buckle else "smile", None))

        bpy.context.view_layer.update()

    # Save reproducible .blend file for inspection & fast rerenders!
    blend_out = OUT_DIR / f"{EP_SLUG}_v11_cycles.blend"
    update_frame(0)
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_out))
    print(f"[v11.0] Saved Photoreal Cycles scene -> {blend_out}")

    # Mode 1: Fast QA Stills + Contact Sheet!
    if qa_frames:
        stills_dir = OUT_DIR / "qa_stills_v11"
        stills_dir.mkdir(parents=True, exist_ok=True)
        rendered_paths: list[Path] = []
        for idx, fr in enumerate(qa_frames):
            scene.frame_set(fr)
            update_frame(fr)
            out_p = stills_dir / f"s{idx:02d}_f{fr}.png"
            scene.render.filepath = str(out_p)
            bpy.ops.render.render(write_still=True)
            rendered_paths.append(out_p)
            print(f"  [Cycles OptiX QA {idx + 1}/{len(qa_frames)}] f={fr} -> {out_p.name}")

        # Build 4xN QA Contact Sheet via ffmpeg!
        cols = 4
        rows = max(1, math.ceil(len(rendered_paths) / cols))
        sheet_p = OUT_DIR / "qa_sheet_v11.jpg"
        cmd = ["ffmpeg", "-y", "-v", "error"]
        for rp in rendered_paths:
            cmd += ["-i", str(rp)]
        cmd += ["-filter_complex", f"concat=n={len(rendered_paths)}:v=1:a=0,tile={cols}x{rows}:margin=6:padding=6", "-frames:v", "1", "-q:v", "2", str(sheet_p)]
        subprocess.run(cmd, check=True)
        print(f"[v11.0] Photoreal Cycles QA Contact Sheet -> {sheet_p}")

    # Clean 0-HUD 1080x1920 Hero Thumbnail Still!
    if thumb_frame is not None:
        scene.render.resolution_percentage = 100
        scene.cycles.samples = max(samples, 64)
        scene.frame_set(thumb_frame)
        update_frame(thumb_frame)
        hero_p = OUT_DIR / "_thumb_hero_clean_v11.png"
        scene.render.filepath = str(hero_p)
        bpy.ops.render.render(write_still=True)
        print(f"[v11.0] Clean 0-HUD 1080x1920 Cycles Hero Still -> {hero_p}")

    # Mode 2: Full Animation Render (Cycles OptiX PNG sequence with resume + ETA!)
    if render_anim:
        import time
        raw_dir = OUT_DIR / ("_v12_raw_frames" if use_hybrid_atlas else "_v11_raw_frames")
        raw_dir.mkdir(parents=True, exist_ok=True)
        scene.render.resolution_percentage = scale_pct
        scene.cycles.samples = samples
        t0 = time.time()
        rendered_now = 0
        for fr in range(0, FRAMES):
            out_p = raw_dir / f"frame_{fr:04d}.png"
            if out_p.exists() and out_p.stat().st_size > 20_000:
                continue
            scene.frame_set(fr)
            update_frame(fr)
            scene.render.filepath = str(out_p)
            bpy.ops.render.render(write_still=True)
            rendered_now += 1
            if fr % 40 == 0 or fr == FRAMES - 1:
                dt = max(0.1, time.time() - t0)
                spf = dt / max(1, rendered_now)
                eta_m = (FRAMES - 1 - fr) * spf / 60.0
                print(f"  [Cycles OptiX Render] frame {fr + 1}/{FRAMES} ({spf:.2f}s/f, ETA {eta_m:.1f}m)", flush=True)


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    ap = argparse.ArgumentParser()
    ap.add_argument("--prep-only", action="store_true", help="Host-Python step: generate 1024x1024 RGBA sprites & signs")
    ap.add_argument("--qa-frames", default="", help="Comma-separated frames for fast visual QA")
    ap.add_argument("--render-anim", action="store_true")
    ap.add_argument("--samples", type=int, default=32)
    ap.add_argument("--scale", type=int, default=50)
    ap.add_argument("--thumb-frame", type=int, default=None)
    args = ap.parse_args(argv)
    if args.prep_only:
        prep_sprites_and_signs_host()
        return
    q_list = [int(x.strip()) for x in args.qa_frames.split(",") if x.strip()] if args.qa_frames else None
    build_scene_and_render(
        qa_frames=q_list,
        render_anim=args.render_anim,
        samples=args.samples,
        scale_pct=args.scale,
        thumb_frame=args.thumb_frame,
    )


if __name__ == "__main__":
    main()
