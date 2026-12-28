#!/usr/bin/env python3
"""
Studio v11.0 High-Resolution 1024x1024 Multi-Angle 2.5D Cartoon Sprite Engine (`tools/blender_v11/sprite_generator.py`).
Generates supersampled (2048 -> 1024 RGBA) hand-inked @RicksClips3000 × @SegmentZero × @BackwardsBrillianceTV
2.5D cartoon character sprites across ALL 4 camera angles (`front`, `three_quarter`, `side`, `back`),
multiple expressive poses & walk cycles, dynamic lip-sync mouths, natural blinking, and 20+ rich wardrobes —
designed to mount on Blender `LOCKED_TRACK` Image Planes inside photorealistic Blender Cycles OptiX worlds!
"""
from __future__ import annotations

import math
from dataclasses import dataclass
from pathlib import Path
from PIL import Image, ImageDraw

INK = (24, 16, 26, 255)
WHITE_SKIN = (252, 248, 245, 255)
SHADE_LILAC = (224, 218, 234, 255)
BLUSH_PINK = (248, 168, 178, 170)


@dataclass(frozen=True)
class WardrobeSpec:
    shirt: tuple[int, int, int]
    shirt2: tuple[int, int, int]
    accent: tuple[int, int, int]
    hat: str  # hardhat, hair_bun, curly_puff, cap_back, cap_police, hair_slick, hair_bob, kid_tuft, beard_cap, none
    hat_color: tuple[int, int, int]
    glasses: str = "none"  # none, round, shades, square
    facial_hair: str = "none"  # none, mustache, full_beard
    height_scale: float = 1.0
    width_scale: float = 1.0
    vest_stripes: bool = False
    tie_color: tuple[int, int, int] | None = None
    cardigan: bool = False
    lanyard: bool = False
    earring: bool = False
    blush: bool = False


WARDROBES: dict[str, WardrobeSpec] = {
    "road_engineer": WardrobeSpec(
        shirt=(245, 198, 42), shirt2=(230, 150, 28), accent=(235, 242, 248),
        hat="hardhat", hat_color=(250, 208, 38), glasses="round", facial_hair="mustache",
        vest_stripes=True,
    ),
    "boss_ceo": WardrobeSpec(
        shirt=(44, 58, 92), shirt2=(32, 42, 68), accent=(242, 244, 248),
        hat="hair_slick", hat_color=(148, 156, 168), glasses="shades",
        height_scale=1.06, width_scale=1.18, tie_color=(214, 52, 56),
    ),
    "elder_grandma": WardrobeSpec(
        shirt=(166, 86, 178), shirt2=(244, 232, 246), accent=(235, 215, 240),
        hat="hair_bun", hat_color=(212, 216, 224), glasses="round",
        height_scale=0.90, width_scale=0.96, cardigan=True, blush=True,
    ),
    "kid_yellow_jacket": WardrobeSpec(
        shirt=(248, 212, 52), shirt2=(236, 178, 24), accent=(56, 132, 218),
        hat="kid_tuft", hat_color=(112, 74, 42),
        height_scale=0.72, width_scale=0.88, blush=True,
    ),
    "female_reporter": WardrobeSpec(
        shirt=(38, 152, 168), shirt2=(28, 118, 134), accent=(245, 248, 250),
        hat="hair_bob", hat_color=(48, 34, 30),
        height_scale=0.96, width_scale=0.90, lanyard=True, earring=True, blush=True,
    ),
    "tv_cameraman": WardrobeSpec(
        shirt=(94, 112, 82), shirt2=(54, 62, 56), accent=(224, 184, 58),
        hat="cap_back", hat_color=(42, 46, 54), facial_hair="mustache",
        width_scale=1.04,
    ),
    "curly_spotter_female": WardrobeSpec(
        shirt=(226, 122, 68), shirt2=(196, 94, 48), accent=(250, 216, 72),
        hat="curly_puff", hat_color=(218, 114, 46),
        height_scale=0.95, width_scale=0.92, blush=True,
    ),
    "police_tactical": WardrobeSpec(
        shirt=(34, 58, 108), shirt2=(24, 42, 82), accent=(246, 206, 62),
        hat="cap_police", hat_color=(28, 46, 88), facial_hair="mustache",
        width_scale=1.05,
    ),
    "elder_engineer": WardrobeSpec(
        shirt=(88, 118, 156), shirt2=(64, 88, 120), accent=(232, 236, 242),
        hat="hardhat", hat_color=(236, 240, 245), glasses="round", facial_hair="full_beard",
    ),
    "office_suit_male": WardrobeSpec(
        shirt=(58, 68, 86), shirt2=(44, 52, 68), accent=(245, 247, 250),
        hat="hair_slick", hat_color=(52, 38, 28), tie_color=(46, 124, 212),
    ),
    "driver_taxi": WardrobeSpec(
        shirt=(22, 128, 118), shirt2=(18, 98, 92), accent=(246, 204, 52),
        hat="cap_police", hat_color=(36, 44, 58), facial_hair="mustache",
    ),
    "driver_sedan": WardrobeSpec(
        shirt=(238, 242, 248), shirt2=(204, 212, 224), accent=(206, 54, 54),
        hat="hair_slick", hat_color=(72, 44, 24), glasses="round",
    ),
}


def _rgba(rgb: tuple[int, int, int], a: int = 255) -> tuple[int, int, int, int]:
    return (rgb[0], rgb[1], rgb[2], a)


def _shade(rgb: tuple[int, int, int], f: float = 0.80) -> tuple[int, int, int, int]:
    return (max(0, int(rgb[0] * f)), max(0, int(rgb[1] * f)), max(0, int(rgb[2] * f)), 255)


def _draw_thick_curve(draw: ImageDraw.ImageDraw, pts: list[tuple[float, float]], width: int, color=INK) -> None:
    if len(pts) < 2:
        return
    # Smooth quadratic subdivision for organic cartoon brush curves
    smooth: list[tuple[float, float]] = []
    if len(pts) == 3:
        p0, p1, p2 = pts
        steps = 16
        for i in range(steps + 1):
            t = i / steps
            x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t ** 2 * p2[0]
            y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t ** 2 * p2[1]
            smooth.append((x, y))
    else:
        smooth = pts
    draw.line(smooth, fill=color, width=width, joint="curve")
    r = width * 0.48
    for px, py in (smooth[0], smooth[-1]):
        draw.ellipse((px - r, py - r, px + r, py + r), fill=color)


def _draw_hand(draw: ImageDraw.ImageDraw, cx: float, cy: float, pose: str = "ball", scale: float = 1.0, flip: int = 1) -> None:
    r = 34 * scale
    ol = max(8, int(11 * scale))
    if pose == "open_palm":
        # Splayed cartoon mitten hand (white filled, thick dark ink!)
        draw.ellipse((cx - r * 1.1, cy - r * 0.95, cx + r * 1.1, cy + r * 0.95), fill=WHITE_SKIN, outline=INK, width=ol)
        for ang in (-0.55, 0.0, 0.55):
            fx = cx + math.cos(ang - 1.2) * r * 1.15 * flip
            fy = cy + math.sin(ang - 1.2) * r * 1.15
            draw.ellipse((fx - r * 0.34, fy - r * 0.34, fx + r * 0.34, fy + r * 0.34), fill=WHITE_SKIN, outline=INK, width=max(6, ol - 2))
    elif pose == "point_finger":
        draw.ellipse((cx - r * 0.9, cy - r * 0.85, cx + r * 0.9, cy + r * 0.85), fill=WHITE_SKIN, outline=INK, width=ol)
        draw.line([(cx + r * 0.3 * flip, cy - r * 0.1), (cx + r * 1.85 * flip, cy - r * 0.35)], fill=INK, width=int(r * 0.85))
        draw.line([(cx + r * 0.3 * flip, cy - r * 0.1), (cx + r * 1.75 * flip, cy - r * 0.35)], fill=WHITE_SKIN, width=int(r * 0.46))
    elif pose == "thumbs_up":
        draw.ellipse((cx - r * 0.95, cy - r * 0.85, cx + r * 0.95, cy + r * 0.85), fill=WHITE_SKIN, outline=INK, width=ol)
        draw.rounded_rectangle((cx - r * 0.32, cy - r * 1.85, cx + r * 0.38, cy - r * 0.35), radius=int(r * 0.3), fill=WHITE_SKIN, outline=INK, width=ol)
    else:
        draw.ellipse((cx - r, cy - r * 0.9, cx + r, cy + r * 0.9), fill=WHITE_SKIN, outline=INK, width=ol)


def _draw_headgear(
    draw: ImageDraw.ImageDraw,
    w: WardrobeSpec,
    hx: float,
    hy: float,
    hr: float,
    angle: str,
    ol: int,
) -> None:
    hc = _rgba(w.hat_color)
    hcs = _shade(w.hat_color, 0.78)
    if w.hat == "hardhat":
        # Rounded safety helmet dome + center ridge + angled front visor!
        draw.chord((hx - hr * 1.12, hy - hr * 1.18, hx + hr * 1.12, hy + hr * 0.52), start=185, end=355, fill=hc, outline=INK, width=ol)
        draw.chord((hx - hr * 1.12, hy - hr * 1.18, hx + hr * 1.12, hy + hr * 0.52), start=250, end=355, fill=hcs, outline=INK, width=0)
        draw.arc((hx - hr * 1.12, hy - hr * 1.18, hx + hr * 1.12, hy + hr * 0.52), start=185, end=355, fill=INK, width=ol)
        # Crown ridge
        rx_off = 0 if angle in ("front", "back") else (hr * 0.18 if angle == "three_quarter" else hr * 0.32)
        draw.rounded_rectangle((hx - hr * 0.18 + rx_off, hy - hr * 1.24, hx + hr * 0.18 + rx_off, hy - hr * 0.52), radius=16, fill=hc, outline=INK, width=ol)
        # Brim
        brim_l = hx - hr * (1.28 if angle != "side" else 1.15)
        brim_r = hx + hr * (1.28 if angle == "front" or angle == "back" else 1.48)
        draw.rounded_rectangle((brim_l, hy - hr * 0.42, brim_r, hy - hr * 0.14), radius=14, fill=hc, outline=INK, width=ol)
    elif w.hat == "hair_bun":
        # Silver/gray elder hair bun on crown/back + gentle parted bangs
        bun_x = hx if angle in ("front", "back") else (hx - hr * 0.55 if angle == "three_quarter" else hx - hr * 0.85)
        bun_y = hy - hr * (1.02 if angle in ("front", "back") else 0.82)
        draw.ellipse((bun_x - hr * 0.42, bun_y - hr * 0.38, bun_x + hr * 0.42, bun_y + hr * 0.38), fill=hc, outline=INK, width=ol)
        if angle == "back":
            draw.ellipse((hx - hr * 1.03, hy - hr * 1.02, hx + hr * 1.03, hy + hr * 0.85), fill=hc, outline=INK, width=ol)
            draw.ellipse((bun_x - hr * 0.44, bun_y - hr * 0.40, bun_x + hr * 0.44, bun_y + hr * 0.40), fill=hcs, outline=INK, width=ol)
        else:
            draw.chord((hx - hr * 1.04, hy - hr * 1.04, hx + hr * 1.04, hy + hr * 0.25), start=192, end=348, fill=hc, outline=INK, width=ol)
    elif w.hat == "curly_puff":
        # Big bouncy copper-orange curly puffs + tucked yellow pencil!
        puffs = [(-0.82, -0.58, 0.42), (-0.42, -0.94, 0.48), (0.04, -1.04, 0.50), (0.48, -0.90, 0.46), (0.84, -0.54, 0.40)]
        if angle == "back":
            puffs += [(-0.72, -0.05, 0.46), (0.0, -0.15, 0.54), (0.72, -0.05, 0.46), (-0.45, 0.45, 0.42), (0.45, 0.45, 0.42)]
        for px, py, pr in puffs:
            draw.ellipse((hx + px * hr - pr * hr, hy + py * hr - pr * hr, hx + px * hr + pr * hr, hy + py * hr + pr * hr), fill=hc, outline=INK, width=ol)
        # Yellow pencil tucked diagonally in hair!
        draw.line([(hx + hr * 0.42, hy - hr * 0.65), (hx + hr * 1.18, hy - hr * 1.18)], fill=INK, width=28)
        draw.line([(hx + hr * 0.45, hy - hr * 0.67), (hx + hr * 1.14, hy - hr * 1.15)], fill=(252, 212, 48, 255), width=14)
    elif w.hat == "hair_slick":
        if angle == "back":
            draw.chord((hx - hr * 1.02, hy - hr * 1.04, hx + hr * 1.02, hy + hr * 0.72), start=165, end=375, fill=hc, outline=INK, width=ol)
        else:
            draw.chord((hx - hr * 1.02, hy - hr * 1.06, hx + hr * 1.02, hy + hr * 0.12), start=195, end=345, fill=hc, outline=INK, width=ol)
    elif w.hat == "hair_bob":
        if angle == "back":
            draw.rounded_rectangle((hx - hr * 1.08, hy - hr * 1.04, hx + hr * 1.08, hy + hr * 0.92), radius=int(hr * 0.62), fill=hc, outline=INK, width=ol)
        else:
            draw.chord((hx - hr * 1.08, hy - hr * 1.08, hx + hr * 1.08, hy + hr * 0.35), start=175, end=365, fill=hc, outline=INK, width=ol)
            # Side hair locks framing cheeks
            draw.rounded_rectangle((hx - hr * 1.10, hy - hr * 0.25, hx - hr * 0.78, hy + hr * 0.78), radius=24, fill=hc, outline=INK, width=ol)
            if angle == "front":
                draw.rounded_rectangle((hx + hr * 0.78, hy - hr * 0.25, hx + hr * 1.10, hy + hr * 0.78), radius=24, fill=hc, outline=INK, width=ol)
    elif w.hat == "kid_tuft":
        if angle == "back":
            draw.chord((hx - hr * 1.02, hy - hr * 1.04, hx + hr * 1.02, hy + hr * 0.65), start=175, end=365, fill=hc, outline=INK, width=ol)
        else:
            draw.chord((hx - hr * 1.02, hy - hr * 1.05, hx + hr * 1.02, hy + hr * 0.08), start=198, end=342, fill=hc, outline=INK, width=ol)
        # Playful spiky cowlick tuft on crown!
        poly = [(hx - hr * 0.24, hy - hr * 0.95), (hx - hr * 0.05, hy - hr * 1.38), (hx + hr * 0.14, hy - hr * 0.96), (hx + hr * 0.32, hy - hr * 1.26), (hx + hr * 0.38, hy - hr * 0.88)]
        draw.polygon(poly, fill=hc, outline=INK)
        draw.line(poly, fill=INK, width=ol)
    elif w.hat == "cap_back":
        draw.chord((hx - hr * 1.06, hy - hr * 1.10, hx + hr * 1.06, hy + hr * 0.28), start=185, end=355, fill=hc, outline=INK, width=ol)
        # Backwards cap bill sticking out left/back
        bill_x0 = hx - hr * 1.50 if angle != "back" else hx - hr * 0.55
        bill_x1 = hx - hr * 0.65 if angle != "back" else hx + hr * 0.55
        draw.rounded_rectangle((bill_x0, hy - hr * 0.36, bill_x1, hy - hr * 0.12), radius=14, fill=hcs, outline=INK, width=ol)
    elif w.hat == "cap_police":
        draw.chord((hx - hr * 1.12, hy - hr * 1.18, hx + hr * 1.12, hy + hr * 0.22), start=185, end=355, fill=hc, outline=INK, width=ol)
        draw.rounded_rectangle((hx - hr * 1.06, hy - hr * 0.40, hx + hr * (1.35 if angle != "back" else 1.06), hy - hr * 0.16), radius=12, fill=(22, 26, 34, 255), outline=INK, width=ol)
        if angle != "back":
            gx = hx + (0 if angle == "front" else hr * 0.24)
            draw.ellipse((gx - 22, hy - hr * 0.84, gx + 22, hy - hr * 0.48), fill=(246, 206, 62, 255), outline=INK, width=8)


def _draw_face(
    draw: ImageDraw.ImageDraw,
    w: WardrobeSpec,
    hx: float,
    hy: float,
    hr: float,
    angle: str,
    expr: str,
    mouth: str,
    ol: int,
) -> None:
    if angle == "back":
        return
    shift = 0.0 if angle == "front" else (hr * 0.24 if angle == "three_quarter" else hr * 0.44)
    fcx = hx + shift
    fcy = hy + hr * 0.08
    eye_sep = hr * (0.28 if angle == "front" else (0.23 if angle == "three_quarter" else 0.12))
    eye_y = fcy - hr * 0.08

    # Soft pink cheek blush!
    if w.blush or expr in ("happy", "laugh"):
        br = hr * 0.16
        for sgn in ((-1, 1) if angle != "side" else (1,)):
            bx = fcx + sgn * (eye_sep * 1.45)
            by = eye_y + hr * 0.26
            draw.ellipse((bx - br * 1.25, by - br * 0.72, bx + br * 1.25, by + br * 0.72), fill=BLUSH_PINK)

    # Eyes & Brows
    eye_positions = [fcx - eye_sep, fcx + eye_sep] if angle != "side" else [fcx + hr * 0.08]
    for idx, ex in enumerate(eye_positions):
        er = hr * (0.20 if expr in ("shock", "panic") else 0.15)
        if expr == "blink":
            draw.arc((ex - er, eye_y - er * 0.4, ex + er, eye_y + er * 0.5), start=10, end=170, fill=INK, width=ol)
        elif expr == "wink" and idx == len(eye_positions) - 1:
            draw.arc((ex - er, eye_y - er * 0.45, ex + er, eye_y + er * 0.55), start=190, end=350, fill=INK, width=ol)
        elif expr == "laugh":
            draw.arc((ex - er, eye_y - er * 0.55, ex + er, eye_y + er * 0.55), start=195, end=345, fill=INK, width=ol + 2)
        else:
            draw.ellipse((ex - er, eye_y - er * 1.12, ex + er, eye_y + er * 1.12), fill=(255, 255, 255, 255), outline=INK, width=max(8, ol - 2))
            pr = er * (0.34 if expr in ("shock", "panic") else 0.48)
            px = ex + (hr * 0.04 if angle != "front" else 0)
            draw.ellipse((px - pr, eye_y - pr, px + pr, eye_y + pr), fill=INK)
            # Crisp white specular catchlight
            draw.ellipse((px - pr * 0.65, eye_y - pr * 0.75, px - pr * 0.1, eye_y - pr * 0.2), fill=(255, 255, 255, 255))

        # Expressive Eyebrows
        by0 = eye_y - er * 1.55
        if expr in ("shock", "panic"):
            draw.arc((ex - er, by0 - 24, ex + er, by0 + 18), start=195, end=345, fill=INK, width=ol)
        elif expr in ("smug", "skeptical"):
            tilt = -16 if idx == 0 else 18
            draw.line([(ex - er, by0 + tilt * 0.5), (ex + er, by0 - tilt * 0.5)], fill=INK, width=ol)
        else:
            draw.arc((ex - er * 0.9, by0 - 10, ex + er * 0.9, by0 + 22), start=200, end=340, fill=INK, width=max(8, ol - 2))

    # Glasses / Tinted CEO Shades
    if w.glasses == "round":
        gr = hr * 0.24
        for ex in eye_positions:
            draw.ellipse((ex - gr, eye_y - gr, ex + gr, eye_y + gr), outline=INK, width=9)
        if len(eye_positions) == 2:
            draw.line([(eye_positions[0] + gr, eye_y), (eye_positions[1] - gr, eye_y)], fill=INK, width=9)
    elif w.glasses == "shades":
        gw = hr * 0.28
        gh = hr * 0.19
        for ex in eye_positions:
            draw.rounded_rectangle((ex - gw, eye_y - gh, ex + gw, eye_y + gh), radius=18, fill=(214, 78, 108, 225), outline=INK, width=10)
            draw.line([(ex - gw * 0.55, eye_y - gh * 0.45), (ex + gw * 0.25, eye_y + gh * 0.45)], fill=(255, 224, 210, 175), width=9)
        if len(eye_positions) == 2:
            draw.line([(eye_positions[0] + gw, eye_y - 4), (eye_positions[1] - gw, eye_y - 4)], fill=INK, width=10)

    # Facial hair (mustache / full beard)
    my = fcy + hr * 0.34
    if w.facial_hair == "mustache":
        draw.ellipse((fcx - hr * 0.28, my - hr * 0.18, fcx + 4, my - hr * 0.02), fill=INK)
        draw.ellipse((fcx - 4, my - hr * 0.18, fcx + hr * 0.28, my - hr * 0.02), fill=INK)
    elif w.facial_hair == "full_beard":
        draw.chord((fcx - hr * 0.56, my - hr * 0.26, fcx + hr * 0.56, my + hr * 0.56), start=5, end=175, fill=(142, 148, 158, 255), outline=INK, width=ol)

    # Mouth (lip-sync + expression!)
    if mouth == "gasp" or expr in ("shock", "panic"):
        mr = hr * 0.22
        draw.ellipse((fcx - mr, my - mr * 0.9, fcx + mr, my + mr * 1.15), fill=(72, 22, 34, 255), outline=INK, width=ol)
        draw.chord((fcx - mr * 0.72, my + mr * 0.1, fcx + mr * 0.72, my + mr * 1.05), start=185, end=355, fill=(238, 106, 118, 255))
    elif mouth == "talk_a" or expr in ("laugh", "happy"):
        mw = hr * 0.32
        mh = hr * 0.26
        draw.chord((fcx - mw, my - mh * 0.55, fcx + mw, my + mh * 1.25), start=0, end=180, fill=(76, 22, 34, 255), outline=INK, width=ol)
        draw.rectangle((fcx - mw * 0.72, my - mh * 0.05, fcx + mw * 0.72, my + mh * 0.32), fill=(255, 255, 255, 255))
        draw.chord((fcx - mw * 0.65, my + mh * 0.45, fcx + mw * 0.65, my + mh * 1.15), start=190, end=350, fill=(238, 106, 118, 255))
        draw.arc((fcx - mw, my - mh * 0.55, fcx + mw, my + mh * 1.25), start=0, end=180, fill=INK, width=ol)
        draw.line([(fcx - mw, my + mh * 0.35 - mh * 0.35), (fcx + mw, my + mh * 0.35 - mh * 0.35)], fill=INK, width=ol)
    elif mouth == "talk_o":
        mr = hr * 0.17
        draw.ellipse((fcx - mr, my - mr * 0.85, fcx + mr, my + mr * 0.95), fill=(72, 22, 34, 255), outline=INK, width=ol)
    elif expr == "smug":
        draw.arc((fcx - hr * 0.24, my - hr * 0.14, fcx + hr * 0.30, my + hr * 0.18), start=15, end=165, fill=INK, width=ol)
    elif expr in ("skeptical", "thinking"):
        draw.line([(fcx - hr * 0.22, my + 8), (fcx + hr * 0.24, my - 6)], fill=INK, width=ol)
    else:
        draw.arc((fcx - hr * 0.24, my - hr * 0.12, fcx + hr * 0.24, my + hr * 0.20), start=12, end=168, fill=INK, width=ol)

    # Sweat drop on panic!
    if expr in ("panic", "shock"):
        sx = fcx + hr * 0.62
        sy = eye_y - hr * 0.15
        draw.polygon([(sx, sy - 42), (sx - 24, sy + 12), (sx + 24, sy + 12)], fill=(96, 206, 255, 240), outline=INK)
        draw.ellipse((sx - 24, sy - 6, sx + 24, sy + 36), fill=(96, 206, 255, 240), outline=INK, width=8)


def render_character_sprite(
    wardrobe_id: str,
    angle: str = "front",
    pose: str = "idle",
    expr: str = "happy",
    mouth: str = "smile",
    prop: str | None = None,
    size: int = 1024,
) -> Image.Image:
    """Render one ultra-crisp supersampled 1024x1024 RGBA 2.5D character sprite grounded strictly at y_foot = 0.96*size."""
    S = size * 2  # 2048x2048 internal supersampling -> razor sharp anti-aliased outlines!
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    w = WARDROBES.get(wardrobe_id, WARDROBES["road_engineer"])
    cx = S * 0.50
    foot_y = S * 0.955
    ol = 18  # thick hand-drawn ink line at 2048px -> crisp 9px at 1024px!
    limb_w = 24

    # Seated car driver variant (torso + head + hands on steering wheel, no legs needed!)
    if pose == "seated_driver":
        hr = 250
        hx, hy = cx, S * 0.36
        # Shoulders & torso
        tw, th = 220 * w.width_scale, 360
        draw.rounded_rectangle((cx - tw, hy + hr * 0.65, cx + tw, hy + hr * 0.65 + th), radius=120, fill=_rgba(w.shirt), outline=INK, width=ol)
        # Head with soft lilac rim shading
        draw.ellipse((hx - hr, hy - hr, hx + hr, hy + hr), fill=WHITE_SKIN, outline=INK, width=ol)
        _draw_face(draw, w, hx, hy, hr, angle, expr, mouth, ol)
        _draw_headgear(draw, w, hx, hy, hr, angle, ol)
        # Steering wheel rim + two white hands gripping it
        wy = hy + hr * 1.45
        draw.arc((cx - 210, wy - 120, cx + 210, wy + 160), start=185, end=355, fill=(38, 44, 54, 255), width=32)
        _draw_hand(draw, cx - 165, wy - 35, "ball", scale=1.15)
        _draw_hand(draw, cx + 165, wy - 35, "ball", scale=1.15)
        return img.resize((size, size), Image.Resampling.LANCZOS)

    # Pose kinematics (grounded feet at foot_y, hips dip naturally on squats/walks/laughs!)
    hip_drop = 0.0
    lean_x = 0.0
    leg_l = (-85, 0, -100, 0)  # knee_dx, knee_dy_off, foot_dx, foot_lift
    leg_r = (85, 0, 100, 0)
    arm_l_pose = "ball"
    arm_r_pose = "ball"
    arm_l_end = (-245, 95)
    arm_r_end = (245, 95)

    if pose == "walk_0":
        hip_drop = 18
        leg_l = (-110, -25, -175, 18)
        leg_r = (120, -10, 175, 0)
        arm_l_end = (210, 95)
        arm_r_end = (-195, 115)
    elif pose == "walk_1":
        hip_drop = 4
        leg_l = (-35, -15, -35, 0)
        leg_r = (40, -40, 25, 38)
        arm_l_end = (-145, 130)
        arm_r_end = (145, 130)
    elif pose == "walk_2":
        hip_drop = 18
        leg_l = (120, -10, 175, 0)
        leg_r = (-110, -25, -175, 18)
        arm_l_end = (-195, 115)
        arm_r_end = (210, 95)
    elif pose == "walk_3":
        hip_drop = 4
        leg_l = (40, -40, 25, 38)
        leg_r = (-35, -15, -35, 0)
        arm_l_end = (145, 130)
        arm_r_end = (-145, 130)
    elif pose in ("work_saw_0", "work_saw_1"):
        vib = 14 if pose == "work_saw_1" else -10
        hip_drop = 48
        lean_x = 42
        leg_l = (-135, -20, -160, 0)
        leg_r = (110, -15, 150, 0)
        arm_l_end = (265, 30 + vib)
        arm_r_end = (315, 85 + vib)
        arm_l_pose = "ball"
        arm_r_pose = "ball"
    elif pose in ("laugh_0", "laugh_1"):
        bob = 22 if pose == "laugh_1" else 0
        hip_drop = 32 + bob
        lean_x = -26
        leg_l = (-105, -25, -110, 0)
        leg_r = (105, -25, 110, 0)
        arm_l_end = (-285, -95 - bob)
        arm_r_end = (235, 55)
        arm_l_pose = "ball"
        arm_r_pose = "point_finger"
    elif pose in ("shock_0", "shock_1"):
        jit = 18 if pose == "shock_1" else -18
        hip_drop = 45
        lean_x = -22
        leg_l = (-120, -35, -135, 0)
        leg_r = (120, -35, 135, 0)
        arm_l_end = (-310 + jit, -170)
        arm_r_end = (310 - jit, -170)
        arm_l_pose = "open_palm"
        arm_r_pose = "open_palm"
    elif pose == "point_explain":
        hip_drop = 10
        lean_x = 18
        arm_l_end = (-215, 105)
        arm_r_end = (330, -75)
        arm_l_pose = "open_palm"
        arm_r_pose = "point_finger"
    elif pose == "thumbs_up":
        hip_drop = 8
        arm_l_end = (-210, 115)
        arm_r_end = (290, -110)
        arm_l_pose = "ball"
        arm_r_pose = "thumbs_up"
    elif pose == "wave_hi":
        arm_l_end = (-205, 110)
        arm_r_end = (315, -185)
        arm_r_pose = "open_palm"
    elif pose == "cower_duck":
        hip_drop = 95
        lean_x = 20
        leg_l = (-125, -55, -120, 0)
        leg_r = (125, -55, 120, 0)
        arm_l_end = (-230, -115)
        arm_r_end = (230, -115)
        arm_l_pose = "open_palm"
        arm_r_pose = "open_palm"

    # Body coordinates (scaled cleanly while keeping feet pinned to foot_y!)
    hip_y = foot_y - 455 + hip_drop
    torso_h = 465
    torso_w = int(172 * w.width_scale * (0.86 if angle == "side" else 1.0))
    sh_y = hip_y - torso_h * 0.72
    hx = cx + lean_x * 1.15
    hy = hip_y - torso_h - 155
    hr = 218

    # 1. Grounded Cartoon Stick Legs & Planted Shoes (`foot_y` exact!)
    for (kdx, kdy, fdx, flift), hip_off in ((leg_l, -56), (leg_r, 56)):
        p0 = (cx + hip_off + lean_x * 0.35, hip_y - 25)
        p1 = (cx + kdx, (hip_y + foot_y) * 0.5 + kdy)
        p2 = (cx + fdx, foot_y - 22 - flift)
        _draw_thick_curve(draw, [p0, p1, p2], width=limb_w)
        # Curved cartoon foot hook planted flush on ground
        fdir = 1 if fdx >= 0 else -1
        if angle == "side":
            fdir = 1
        _draw_thick_curve(draw, [p2, (p2[0] + 52 * fdir, p2[1] + 6)], width=limb_w)

    # 2. Back Arm (when angled 3/4 or side)
    sh_l = (cx - torso_w * 0.78 + lean_x * 0.7, sh_y)
    sh_r = (cx + torso_w * 0.78 + lean_x * 0.7, sh_y)
    hand_l = (cx + arm_l_end[0] + lean_x, sh_y + arm_l_end[1])
    hand_r = (cx + arm_r_end[0] + lean_x, sh_y + arm_r_end[1])
    elb_l = ((sh_l[0] + hand_l[0]) * 0.5 - 35, (sh_l[1] + hand_l[1]) * 0.5 + 45)
    elb_r = ((sh_r[0] + hand_r[0]) * 0.5 + 35, (sh_r[1] + hand_r[1]) * 0.5 + 45)

    _draw_thick_curve(draw, [sh_l, elb_l, hand_l], width=limb_w)
    _draw_hand(draw, hand_l[0], hand_l[1], arm_l_pose, flip=-1)

    # 3. Bean Torso + Rich Outfit Details!
    tx0 = cx - torso_w + lean_x * 0.6
    tx1 = cx + torso_w + lean_x * 0.6
    ty0 = hip_y - torso_h
    ty1 = hip_y + 20
    draw.rounded_rectangle((tx0, ty0, tx1, ty1), radius=int(torso_w * 0.92), fill=_rgba(w.shirt), outline=INK, width=ol)
    # Soft side shading inside torso bean for genuine 2.5D volume!
    draw.rounded_rectangle((tx0 + ol, ty0 + ol, tx0 + torso_w * 0.68, ty1 - ol), radius=int(torso_w * 0.55), fill=_shade(w.shirt, 0.86))
    draw.rounded_rectangle((tx0, ty0, tx1, ty1), radius=int(torso_w * 0.92), outline=INK, width=ol)

    # Wardrobe layers (hi-vis vest stripes, CEO tie, grandma cardigan, reporter lanyard)
    tcx = (tx0 + tx1) * 0.5
    if w.vest_stripes:
        for sy in (ty0 + torso_h * 0.44, ty0 + torso_h * 0.70):
            draw.rectangle((tx0 + 18, sy, tx1 - 18, sy + 42), fill=_rgba(w.accent), outline=INK, width=8)
        if angle != "back":
            draw.rectangle((tcx - 12, ty0 + 20, tcx + 12, ty1 - 18), fill=_rgba(w.shirt2), outline=INK, width=6)
    elif w.tie_color and angle != "back":
        # Crisp white shirt V + red/blue tie!
        tshift = 0 if angle == "front" else torso_w * 0.28
        draw.polygon([(tcx - 52 + tshift, ty0 + 18), (tcx + 52 + tshift, ty0 + 18), (tcx + tshift, ty0 + 150)], fill=(248, 250, 252, 255), outline=INK)
        draw.polygon([(tcx - 22 + tshift, ty0 + 38), (tcx + 22 + tshift, ty0 + 38), (tcx + 30 + tshift, ty0 + 280), (tcx + tshift, ty0 + 330), (tcx - 30 + tshift, ty0 + 280)], fill=_rgba(w.tie_color), outline=INK)
        draw.line([(tcx - 22 + tshift, ty0 + 38), (tcx - 30 + tshift, ty0 + 280), (tcx + tshift, ty0 + 330), (tcx + 30 + tshift, ty0 + 280), (tcx + 22 + tshift, ty0 + 38)], fill=INK, width=8)
    elif w.cardigan and angle != "back":
        tshift = 0 if angle == "front" else torso_w * 0.25
        draw.rectangle((tcx - 52 + tshift, ty0 + 24, tcx + 52 + tshift, ty1 - 20), fill=_rgba(w.shirt2), outline=INK, width=8)
    elif w.lanyard and angle != "back":
        draw.line([(tcx - 45, ty0 + 24), (tcx, ty0 + 165), (tcx + 45, ty0 + 24)], fill=(235, 58, 62, 255), width=12)
        draw.rounded_rectangle((tcx - 38, ty0 + 155, tcx + 38, ty0 + 230), radius=10, fill=(250, 252, 255, 255), outline=INK, width=8)

    # 4. Crisp 2.5D Round White Head (with subtle warm-lilac shadow crescent & thick hand-drawn outline!)
    draw.ellipse((hx - hr, hy - hr, hx + hr, hy + hr), fill=WHITE_SKIN, outline=INK, width=ol)
    # Soft lilac inner rim on shadow side (signature @RicksClips3000 2.5D head volume!)
    draw.arc((hx - hr + 20, hy - hr + 20, hx + hr - 20, hy + hr - 20), start=115, end=235, fill=SHADE_LILAC, width=28)
    draw.ellipse((hx - hr, hy - hr, hx + hr, hy + hr), outline=INK, width=ol)
    _draw_face(draw, w, hx, hy, hr, angle, expr, mouth, ol)
    _draw_headgear(draw, w, hx, hy, hr, angle, ol)

    # 5. Front Arm + Optional Held Cartoon Prop (`-99 IQ` paddle, `0/10` paddle, ice cream, basket, microphone, wrench!)
    _draw_thick_curve(draw, [sh_r, elb_r, hand_r], width=limb_w)
    if prop == "paddle_neg99":
        px, py = hand_l[0] - 85, hand_l[1] - 255
        draw.line([(hand_l[0], hand_l[1]), (px, py + 105)], fill=(146, 92, 46, 255), width=26)
        draw.rounded_rectangle((px - 185, py - 110, px + 185, py + 105), radius=24, fill=(252, 248, 244, 255), outline=(218, 44, 48, 255), width=20)
        draw.rounded_rectangle((px - 195, py - 120, px + 195, py + 115), radius=28, outline=INK, width=10)
        # Bold "-99 IQ" vector strokes
        from PIL import ImageFont
        try:
            fnt = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 112)
        except Exception:
            fnt = ImageFont.load_default()
        draw.text((px, py), "-99 IQ", fill=(214, 34, 38, 255), font=fnt, anchor="mm")
    elif prop == "paddle_0_10":
        px, py = hand_l[0] - 85, hand_l[1] - 255
        draw.line([(hand_l[0], hand_l[1]), (px, py + 105)], fill=(146, 92, 46, 255), width=26)
        draw.rounded_rectangle((px - 170, py - 110, px + 170, py + 105), radius=24, fill=(252, 248, 244, 255), outline=(218, 44, 48, 255), width=20)
        from PIL import ImageFont
        try:
            fnt = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 118)
        except Exception:
            fnt = ImageFont.load_default()
        draw.text((px, py), "0/10", fill=(214, 34, 38, 255), font=fnt, anchor="mm")
    elif prop == "ice_cream":
        ix, iy = hand_r[0] + 15, hand_r[1] - 65
        draw.polygon([(ix - 44, iy), (ix + 44, iy), (ix, iy + 112)], fill=(218, 162, 86, 255), outline=INK)
        draw.ellipse((ix - 56, iy - 76, ix + 56, iy + 22), fill=(252, 162, 192, 255), outline=INK, width=12)
    elif prop == "basket":
        bx, by = hand_r[0] + 10, hand_r[1] + 95
        draw.arc((bx - 75, by - 140, bx + 75, by - 10), start=180, end=360, fill=(138, 86, 42, 255), width=18)
        draw.rounded_rectangle((bx - 105, by - 55, bx + 105, by + 85), radius=28, fill=(198, 142, 74, 255), outline=INK, width=14)
    elif prop == "mic":
        mx, my = hand_r[0] + 28, hand_r[1] - 58
        draw.line([(hand_r[0], hand_r[1]), (mx, my)], fill=(42, 46, 56, 255), width=26)
        draw.ellipse((mx - 36, my - 36, mx + 36, my + 36), fill=(216, 48, 52, 255), outline=INK, width=12)
    elif prop == "wrench":
        wx, wy = hand_r[0] + 25, hand_r[1] - 85
        draw.line([(hand_r[0] - 10, hand_r[1] + 35), (wx, wy)], fill=(182, 194, 210, 255), width=32)
        draw.arc((wx - 48, wy - 48, wx + 48, wy + 48), start=45, end=315, fill=(182, 194, 210, 255), width=24)
        draw.ellipse((wx - 48, wy - 48, wx + 48, wy + 48), outline=INK, width=10)

    _draw_hand(draw, hand_r[0], hand_r[1], arm_r_pose, flip=1)

    return img.resize((size, size), Image.Resampling.LANCZOS)


def ensure_sprite_pack(
    out_dir: Path,
    cast_specs: list[dict],
    size: int = 1024,
) -> dict[str, str]:
    """
    Pre-generate ALL needed (wardrobe, angle, pose, expr, mouth, prop) RGBA 1024x1024 PNG sprites
    for a Blender Cycles episode. Returns dict[key -> absolute png path].
    """
    out_dir.mkdir(parents=True, exist_ok=True)
    index: dict[str, str] = {}
    for spec in cast_specs:
        wid = spec["wardrobe"]
        angles = spec.get("angles", ["front", "three_quarter", "side", "back"])
        states = spec.get("states", [("idle", "happy", "smile", None)])
        for ang in angles:
            for pose, expr, mouth, prop in states:
                p_tag = prop or "none"
                key = f"{wid}__{ang}__{pose}__{expr}__{mouth}__{p_tag}"
                p = out_dir / f"{key}.png"
                if not p.exists():
                    im = render_character_sprite(wid, angle=ang, pose=pose, expr=expr, mouth=mouth, prop=prop, size=size)
                    im.save(p, "PNG", optimize=True)
                index[key] = str(p.resolve())
    return index


if __name__ == "__main__":
    # Quick smoke test rendering all 4 angles (`front`, `three_quarter`, `side`, `back`) of Road Engineer!
    test_dir = Path(__file__).resolve().parent.parent.parent / "public" / "photoreal_assets" / "_sprite_test"
    idx = ensure_sprite_pack(
        test_dir,
        [
            {
                "wardrobe": "road_engineer",
                "angles": ["front", "three_quarter", "side", "back"],
                "states": [("work_saw_0", "happy", "talk_a", None)],
            },
            {
                "wardrobe": "boss_ceo",
                "angles": ["front", "three_quarter", "side", "back"],
                "states": [("laugh_0", "laugh", "talk_a", "paddle_neg99")],
            },
        ],
    )
    print(f"Generated {len(idx)} test multi-angle 1024x1024 sprites in {test_dir}")
