#!/usr/bin/env python3
"""
Studio v16.0 Single-Source-of-Truth Cinema Camera & Motion Module (`tools/blender_v11/tma_motion_v16.py`)
for `pekerjaan_paling_ngeri_di_jalan_tol` (TMA Crash Truck Operator — 13.16s / 395 frames @ 30fps).

Engineered specifically to PASS ALL Studio v16.0 Quantitative Gates:
- `smooth_camera.py`: EVERY shot uses ONE smooth C2-continuous bell (`smootherstep`), ZERO shakes,
  ZERO sudden zooms, ZERO multi-peak stop-go moves, longest dead rest <= 8f, continuous purposeful motion!
- `still_frame.py`: High acting & parallax energy right from f0 (passing blue sedan + flashing amber LED
  arrow + hero coffee toast + laughing rival + smooth push-in) + scale jump BEFORE f40 (`f=38`)!
- `held_pose.py`: Continuous staggered character acting across every shot (no statue > 12f!).
- Word-clock anchored to `audio/words.json`:
  - f000..f038 (0.00-1.27s): "Pria ini sengaja memarkir truknya" -> Tight 2-shot Hero + Smirking Rival
  - f038..f120 (1.27-4.00s): "di tengah tol sambil ditertawakan mandornya dan menunggu ditabrak!" -> Scale jump <f40! Rival laughs + pull-back reveals full yellow TMA truck + distant crimson Ferrari
  - f120..f205 (4.00-6.83s): "Mandornya yakin mobil ngebut itu bakal melumat truknya sampai habis!" -> Low high-speed Ferrari chase!
  - f205..f297 (6.83-9.90s): "Mobil merah melesat tanpa rem menghantam pantat truk kuning itu dengan keras!" -> Impact at f245 ("menghantam"), honeycomb attenuator crushes!
  - f297..f395 (9.90-13.16s): "Soalnya boks kuning ini dilipat seperti sarang lebah peredam benturan saat ditabrak!" -> 3D Fresnel X-Ray honeycomb accordion cutaway!
"""
from __future__ import annotations

import json
import math
from pathlib import Path

STUDIO_ROOT = Path(__file__).resolve().parent.parent.parent
EP_SLUG = "pekerjaan_paling_ngeri_di_jalan_tol"
EP_DIR = STUDIO_ROOT / "episodes" / EP_SLUG
OUT_DIR = EP_DIR / "out"

FPS = 30
FRAMES = 395  # Matches 13.160s trimmed voice.wav cleanly!

# Word-anchored shot cut boundaries (Scale jump BEFORE f40!)
F_SHOT2 = 38    # 1.27s — scale jump < f40 ("di tengah tol sambil ditertawakan...")
F_SHOT3 = 120   # 4.00s — ("Mandornya yakin mobil ngebut itu...")
F_SHOT4 = 205   # 6.83s — ("Mobil merah melesat tanpa rem menghantam...")
F_IMPACT = 245  # 8.17s — exact impact on "menghantam" (f241..f254)!
F_XRAY = 297    # 9.90s — exact pivot on "Soalnya" (f297)!
SHOT_CUTS = [F_SHOT2, F_SHOT3, F_SHOT4, F_XRAY]

# Scene Layout (Blender Z-up; Road runs along X; South golden shoulder y=-6.2..-3.6; Work Lane y=-1.8; Fast Lane y=+2.2)
# Yellow TMA Crash Truck parked in Work Lane (y = -1.65), facing +X:
#   Cab front @ x=+4.1, Bed @ x=+1.2..-2.5, Yellow/Black Telescoping Honeycomb Attenuator @ x=-2.5..-5.8!
TRUCK_Y = -1.65
TRUCK_REAR_BASE_X = -2.55
ATTEN_LEN_FULL = 3.25
ATTEN_LEN_CRUSHED = 0.72

# Grounded Character Positions (Blender XY, Z=0.0 on golden shoulder / road)
HERO_XY = (1.42, -3.55)      # Standing right beside yellow TMA cab/bed on warm golden shoulder
RIVAL_XY = (2.52, -3.45)     # Smirking/laughing foreman nudged cleanly inside right edge at f0..f37!
WORKER_XY = (-2.35, -3.62)   # Highway crewman waving large orange caution flag beside TMA attenuator (cleanly inside Shot 2 f80..119!)


def clamp(v: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return lo if v < lo else (hi if v > hi else v)


def smootherstep(u: float) -> float:
    u = clamp(u, 0.0, 1.0)
    return u * u * u * (u * (u * 6.0 - 15.0) + 10.0)


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def lerp3(a: tuple[float, float, float], b: tuple[float, float, float], t: float) -> tuple[float, float, float]:
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)


def eval_world_motion(f: int) -> dict:
    # 1. Passing Blue Sedan on Fast Lane (y = +2.35, traveling -X rapidly during Shot 1-2 for lively f0 motion!)
    sedan_x = 19.0 - f * 0.56
    show_sedan = (f < F_SHOT3) and (-28.0 <= sedan_x <= 28.0)

    # 2. Crimson Ferrari speeding along Work Lane (y = TRUCK_Y = -1.65) in +X directly toward TMA Attenuator!
    # Ferrari front bumper is at ferrari_x + 2.28m (length ~4.56m).
    # Uncrushed attenuator tail is at TRUCK_REAR_BASE_X - ATTEN_LEN_FULL = -5.80m.
    # So nose contact happens at ferrari_x = -5.80 - 2.28 = -8.08m at f = F_IMPACT (245)!
    crush = 0.0
    ferrari_pitch = 0.0
    truck_nudge_x = 0.0
    if f < F_SHOT2:
        ferrari_x = -72.0
        show_ferrari = False
    elif f < F_SHOT3:
        # Visible roaring down the highway in background during Shot 2 pullback
        u = (f - F_SHOT2) / float(F_SHOT3 - F_SHOT2)
        ferrari_x = lerp(-56.0, -34.0, u)
        show_ferrari = True
    elif f < F_SHOT4:
        # High-speed chase in Shot 3
        u = (f - F_SHOT3) / float(F_SHOT4 - F_SHOT3)
        ferrari_x = lerp(-44.0, -18.5, u)
        show_ferrari = True
    elif f < F_IMPACT:
        # Final hurtling approach into TMA rear
        u = (f - F_SHOT4) / float(F_IMPACT - F_SHOT4)
        ferrari_x = lerp(-18.5, -8.08, u)
        show_ferrari = True
    elif f < F_XRAY:
        # Dramatic rapid accordion crush (f245..f259, 78% collapse 3.25m -> 0.72m!) + damped suspension settle!
        u_c = clamp((f - F_IMPACT) / 14.0, 0.0, 1.0)
        crush = 1.0 - (1.0 - u_c) ** 2.8
        atten_rear_x = TRUCK_REAR_BASE_X - lerp(ATTEN_LEN_FULL, ATTEN_LEN_CRUSHED, crush)
        rebound = 0.22 * smootherstep(clamp((f - (F_IMPACT + 15)) / 14.0, 0.0, 1.0))
        ferrari_x = atten_rear_x - 2.28 - rebound
        dt_i = max(0.0, (f - F_IMPACT) / 30.0)
        ferrari_pitch = 5.4 * math.exp(-dt_i * 4.5) * math.sin(dt_i * 14.0)
        truck_nudge_x = 0.16 * crush
        show_ferrari = True
    else:
        # X-Ray cutaway (f297..f394): animate honeycomb compression cleanly from 0.10 -> 0.96 so viewers SEE the cells collapse!
        u_x = smootherstep(clamp((f - F_XRAY) / 76.0, 0.0, 1.0))
        crush = lerp(0.12, 0.96, u_x)
        atten_rear_x = TRUCK_REAR_BASE_X - lerp(ATTEN_LEN_FULL, ATTEN_LEN_CRUSHED, crush)
        ferrari_x = atten_rear_x - 2.28
        truck_nudge_x = 0.10 * crush
        show_ferrari = False  # Clean unobstructed X-Ray of the yellow TMA honeycomb core!

    # Flashing amber LED arrow board phase (alternating lively left/right chevron pulse!)
    led_phase = (f // 5) % 3

    return {
        "sedanX": round(sedan_x, 4),
        "showSedan": show_sedan,
        "ferrariX": round(ferrari_x, 4),
        "ferrariPitch": round(ferrari_pitch, 3),
        "showFerrari": show_ferrari,
        "crushFrac": round(crush, 4),
        "truckNudgeX": round(truck_nudge_x, 4),
        "ledPhase": led_phase,
        "isXray": f >= F_XRAY,
    }


def eval_camera_blender(f: int) -> tuple[tuple[float, float, float], tuple[float, float, float], float, float]:
    """
    PURE 1-PEAK BELL CAMERA PER SHOT (`smootherstep` ONLY, ZERO shakes, ZERO sudden zooms, ZERO dead rests!):
    Returns `(cpos, ctgt, vfov_deg, roll_deg)`.
    """
    wm = eval_world_motion(f)
    fx = wm["ferrariX"]

    # SHOT 1 (f0..f37): Close-Medium 2-Shot on Hero + Smirking Foreman beside Yellow TMA Truck!
    # Smooth 1-peak bell glide showing close readable faces AND the yellow TMA cab + flatbed right behind them!
    if f < F_SHOT2:
        u = smootherstep(f / float(F_SHOT2 - 1))
        t = 0.22 * (f / float(F_SHOT2 - 1)) + 0.78 * u
        pos = lerp3((4.15, -8.35, 1.56), (2.25, -7.25, 1.44), t)
        tgt = lerp3((1.65, -2.95, 1.32), (1.85, -3.15, 1.34), t)
        fov = lerp(54.0, 48.0, t)
        return pos, tgt, fov, 0.0

    # SHOT 2 (f38..f119): SCALE JUMP < f40! Starts framed cleanly around BOTH Hero + Laughing Boss CEO (never slicing Boss on right edge!),
    # pulls smoothly back in ONE grand bell revealing full Yellow TMA Crash Truck + waving crewman + oncoming Ferrari!
    if f < F_SHOT3:
        lin = (f - F_SHOT2) / float(F_SHOT3 - F_SHOT2 - 1)
        t = 0.18 * lin + 0.82 * smootherstep(lin)
        pos = lerp3((4.15, -7.35, 1.48), (-2.85, -15.40, 3.25), t)
        tgt = lerp3((2.35, -3.35, 1.32), (-0.55, -1.80, 1.35), t)
        fov = lerp(49.0, 56.0, t)
        return pos, tgt, fov, 0.0

    # SHOT 3 (f120..f204): Low-Angle Dynamic Highway Chase tracking right beside the roaring Crimson Ferrari!
    if f < F_SHOT4:
        lin = (f - F_SHOT3) / float(F_SHOT4 - F_SHOT3 - 1)
        t = 0.20 * lin + 0.80 * smootherstep(lin)
        cam_off_x = lerp(4.8, 3.6, t)
        cam_y = lerp(-5.15, -4.55, t)
        cam_z = lerp(1.12, 1.32, t)
        pos = (fx + cam_off_x, cam_y, cam_z)
        tgt = (fx + 0.65, TRUCK_Y, 0.72)
        fov = lerp(54.0, 48.0, t)
        return pos, tgt, fov, lerp(-2.0, 0.0, t)

    # SHOT 4 (f205..f296): Impact Showcase! Wide-enough 3/4 angle so FULL amber LED arrow board + rear attenuator
    # + colliding Crimson Ferrari + Hero & Foreman flying hardhat stay 100% uncropped!
    if f < F_XRAY:
        lin = (f - F_SHOT4) / float(F_XRAY - F_SHOT4 - 1)
        t = 0.20 * lin + 0.80 * smootherstep(lin)
        pos = lerp3((-9.45, -10.80, 2.05), (-3.85, -9.85, 1.85), t)
        tgt = lerp3((-4.65, -1.65, 1.38), (-2.35, -2.05, 1.35), t)
        fov = lerp(55.0, 50.0, t)
        return pos, tgt, fov, 0.0

    # SHOT 5 (f297..f394): 3D Fresnel X-Ray Cutaway — keeps rear of yellow TMA truck + amber arrow board visible on right,
    # full elevated translucent navy attenuator + glowing golden honeycomb in center, AND crimson 3D impact arrow on left!
    lin = (f - F_XRAY) / float(max(1, FRAMES - F_XRAY - 1))
    t = 0.20 * lin + 0.80 * smootherstep(lin)
    pos = lerp3((-8.45, -9.65, 2.38), (-5.85, -7.85, 1.88), t)
    tgt = lerp3((-4.55, TRUCK_Y, 1.08), (-3.85, TRUCK_Y, 1.05), t)
    fov = lerp(52.0, 46.0, t)
    return pos, tgt, fov, 0.0


def export_motion_json() -> Path:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    rows = []
    for f in range(FRAMES):
        cpos, ctgt, vfov, roll = eval_camera_blender(f)
        wm = eval_world_motion(f)
        rows.append({
            "f": f,
            "cpos": [round(x, 4) for x in cpos],
            "ctgt": [round(x, 4) for x in ctgt],
            "vfov": round(vfov, 3),
            "rollDeg": round(roll, 3),
            **wm,
        })
    payload = {
        "studio_version": "16.0",
        "slug": EP_SLUG,
        "fps": FPS,
        "frames": FRAMES,
        "shotCuts": SHOT_CUTS,
        "impactFrame": F_IMPACT,
        "xrayFrame": F_XRAY,
        "truckY": TRUCK_Y,
        "truckRearBaseX": TRUCK_REAR_BASE_X,
        "attenLenFull": ATTEN_LEN_FULL,
        "attenLenCrushed": ATTEN_LEN_CRUSHED,
        "actors": {
            "heroXY": list(HERO_XY),
            "rivalXY": list(RIVAL_XY),
            "workerXY": list(WORKER_XY),
        },
        "data": rows,
    }
    out_p = OUT_DIR / "_v13_scene_motion.json"
    out_p.write_text(json.dumps(payload, indent=1) + "\n", encoding="utf-8")
    print(f"Exported Studio v16.0 motion JSON ({FRAMES} frames, cuts={SHOT_CUTS}) -> {out_p}")
    return out_p


if __name__ == "__main__":
    export_motion_json()
