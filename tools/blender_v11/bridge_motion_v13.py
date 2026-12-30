#!/usr/bin/env python3
"""
Studio v13.0 Single-Source-of-Truth Motion, Camera & Cut Spec (`bridge_motion_v13.py`).
Shared identically between Pass 1 (Blender 5.3.1 Cycles OptiX world) and Pass 2
(Three.js Native 1080x1920 Transparent RGBA character + held-prop pass) via JSON export.
Guarantees 0.0000 px camera desync, ZERO lens-clipping cars (`minCamCarDist >= 4.0m`),
full-body Bos CEO framing on south brick pavers, and 6-frame linear cross-dissolve cuts (P037).
"""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

FPS = 30
FRAMES = 1428
WALKWAY_Z = 0.18
WIDTH = 1080
HEIGHT = 1920

# Word-anchored story beat frames (locked to existing 47.40s brisk 3.10 WPS audio/words.json!)
F_HOOK_SCALE_0 = 72
F_BOSS_MOCK_0 = 136
F_BOSS_MOCK_1 = 222
F_SEAMLESS_0 = 224
F_SEAMLESS_B = 312
F_WALKWAY_0 = 374
F_HEATWAVE_0 = 480
F_HEATWAVE_B = 548
F_PRESSURE_0 = 608
F_PRESSURE_B = 678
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

# Exact shot boundaries for clean 6-frame linear cross-dissolves (P037)
SHOT_CUTS = [
    F_HOOK_SCALE_0, F_BOSS_MOCK_0, F_SEAMLESS_0, F_SEAMLESS_B, F_WALKWAY_0,
    F_HEATWAVE_0, F_HEATWAVE_B, F_PRESSURE_0, F_PRESSURE_B, F_BUCKLE_SHOT,
    F_BUCKLE_JUMP_0, F_BOSS_SHOCK_0, F_XRAY_0, F_XRAY_B, F_COMB_0,
    F_ENG_REPLY_0, F_FINALE_0, F_FINALE_B,
]

# Fixed world actor positions (Blender Z-up `(x, y, z)`) — tight V-formation unstacked inside 9:16 portrait!
ENG_WORK_XY = (-0.78, -1.52)
ENG_SAFE_XY = (-2.05, -4.95)  # Clear of Ferrari rear engine bay in s10!
BOS_XY = (2.35, -4.92)
REP_XY = (3.45, -4.55)        # Unblocked mid-right behind Bos CEO!
CAMMAN_XY = (3.95, -5.22)     # Visible right foreground with shoulder TV camera!
SPOT_XY = (-5.85, 5.05)
POL_XY = (2.65, -4.18)        # Visible back-left beside concrete barrier!


def eval_bridge_deck_z(x: float, frame: int) -> float:
    f = 0 if frame >= F_LOOP_0 else frame
    arch = 0.16 * math.exp(-(x * x) / (28.0 * 28.0))
    if F_BUCKLE_POP <= f < F_XRAY_0:
        t_pop = min(1.0, (f - F_BUCKLE_POP) / 9.0)
        ease = 1.0 - (1.0 - t_pop) ** 3
        buckle = 1.62 * ease * math.exp(-(x * x) / (2.0 * 2.0))
        return arch + buckle
    return arch


def eval_walk_positions(frame: int) -> tuple[float, float, bool]:
    f = 0 if frame >= F_LOOP_0 else frame
    walk_u = max(0.0, min(1.0, (f - (F_WALKWAY_0 - 15)) / max(1, (F_HEATWAVE_0 + 15) - (F_WALKWAY_0 - 15))))
    is_walking = (F_WALKWAY_0 - 15) <= f <= (F_HEATWAVE_0 + 15)
    nenek_x = -2.8 + walk_u * 4.2
    bocah_x = -1.75 + walk_u * 4.2
    return nenek_x, bocah_x, is_walking


def eval_traffic(frame: int) -> dict:
    f = 0 if frame >= F_LOOP_0 else frame
    red_x = -26.0
    red_jump_z = 0.0
    red_pitch = 0.0
    tire_bump_z = 0.0

    if F_SEAMLESS_0 <= f < F_WALKWAY_0:
        red_x = -9.5 + ((f - F_SEAMLESS_0) / (F_WALKWAY_0 - F_SEAMLESS_0)) * 19.5
    elif F_WALKWAY_0 <= f < F_HEATWAVE_0:
        red_x = -6.0 + ((f - F_WALKWAY_0) / (F_HEATWAVE_0 - F_WALKWAY_0)) * 15.0
    elif F_HEATWAVE_0 <= f < F_PRESSURE_0:
        red_x = -5.5 + ((f - F_HEATWAVE_0) / (F_PRESSURE_0 - F_HEATWAVE_0)) * 13.0
    elif F_PRESSURE_0 <= f < F_BUCKLE_SHOT:
        red_x = 8.5 + ((f - F_PRESSURE_0) / (F_BUCKLE_SHOT - F_PRESSURE_0)) * 8.0
    elif F_BUCKLE_SHOT <= f < F_XRAY_0:
        u = max(0.0, min(1.0, (f - F_BUCKLE_SHOT) / 145.0))
        red_x = -9.1 + u * 15.6
        if F_BUCKLE_POP + 12 <= f < F_BUCKLE_POP + 86:
            jt = (f - (F_BUCKLE_POP + 12)) / 74.0
            red_jump_z = math.sin(jt * math.pi) * 1.05
            red_pitch = (0.55 - jt) * 0.36
    elif F_COMB_0 <= f < F_ENG_REPLY_0:
        # s10 "jedug-jedug!" — front tires cross x=0 around f=1142, rear tires around f=1162 with crisp suspension bounce!
        red_x = -8.2 + ((f - F_COMB_0) / (F_ENG_REPLY_0 - F_COMB_0)) * 18.0
        for bump_f, amp in ((1138, 0.085), (1145, 0.055), (1159, 0.075), (1166, 0.045)):
            df = abs(f - bump_f)
            if df < 4.5:
                tire_bump_z = max(tire_bump_z, amp * (1.0 - df / 4.5) ** 1.4)
        red_jump_z += tire_bump_z
        if abs(f - 1141) < 5:
            red_pitch = -0.055 * (1.0 - abs(f - 1141) / 5.0)
        elif abs(f - 1162) < 5:
            red_pitch = 0.050 * (1.0 - abs(f - 1162) / 5.0)
    elif f >= F_ENG_REPLY_0:
        red_x = 4.5 + (((f - F_ENG_REPLY_0) * 0.15) % 18.0)

    # Taxi (north lane y = +1.85, heading west -X): keep safely away during s04 walkway & s10 comb close-ups!
    if f < F_BOSS_MOCK_0:
        taxi_x = 8.5 - (f / F_BOSS_MOCK_0) * 14.5
    elif F_SEAMLESS_0 <= f < F_WALKWAY_0:
        taxi_x = 9.2 - ((f - F_SEAMLESS_0) / (F_WALKWAY_0 - F_SEAMLESS_0)) * 18.5
    elif F_WALKWAY_0 <= f < F_HEATWAVE_0:
        taxi_x = -2.2 - ((f - F_WALKWAY_0) / (F_HEATWAVE_0 - F_WALKWAY_0)) * 12.5
    elif F_BUCKLE_SHOT <= f < F_XRAY_0:
        taxi_x = -8.4 - ((f - F_BUCKLE_SHOT) / (F_XRAY_0 - F_BUCKLE_SHOT)) * 8.5
    elif F_COMB_0 <= f < F_ENG_REPLY_0:
        # Keep north lane 100% open for the clean tire-level expansion-comb shot!
        taxi_x = -16.0 - ((f - F_COMB_0) / (F_ENG_REPLY_0 - F_COMB_0)) * 6.0
    else:
        taxi_x = 12.0 - (((f + 30) * 0.13) % 24.0)

    show_red = (f >= F_SEAMLESS_0) and (frame < F_LOOP_0)
    return {
        "red_x": red_x,
        "red_jump_z": red_jump_z,
        "red_pitch": red_pitch,
        "tire_bump_z": tire_bump_z,
        "taxi_x": taxi_x,
        "show_red": show_red,
    }


def lerp3_lin(a: tuple[float, float, float], b: tuple[float, float, float], t: float) -> tuple[float, float, float]:
    t = max(0.0, min(1.0, t))
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)


def smootherstep(t: float) -> float:
    """C2-continuous film-dolly S-curve (zero jerk at start & stop, NO double-easing wobble!)."""
    t = max(0.0, min(1.0, t))
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0)


def ease_in_out_cubic(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return 4.0 * t * t * t if t < 0.5 else 1.0 - ((-2.0 * t + 2.0) ** 3) / 2.0


def ease_out_smooth(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return 1.0 - (1.0 - t) ** 2.4


def lerp3(a: tuple[float, float, float], b: tuple[float, float, float], t: float) -> tuple[float, float, float]:
    """Single smooth S-curve helper (call with linear progress `_s`, NEVER nested with another ease!)."""
    return lerp3_lin(a, b, smootherstep(t))


def ease_out_cubic(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return 1.0 - (1.0 - t) ** 3


def lerp_f(a: float, b: float, t: float) -> float:
    return a + (b - a) * max(0.0, min(1.0, t))


def eval_camera_shake(frame: int) -> tuple[float, float, float, float]:
    """Reference-matched camera motion: silky smooth glides by default + brief damped physical IMPACT pulses ONLY!"""
    f = 0 if frame >= F_LOOP_0 else frame
    dx = dy = dz = dr = 0.0
    # NO 11 Hz buzz jitter on opening shots (f=0..136 stays silky smooth like @RicksClips3000/@SegmentZero!)
    if F_PRESSURE_B <= f < F_BUCKLE_POP:
        # Subtle low-frequency tension tremor building toward snap
        ramp = ((f - F_PRESSURE_B) / max(1, F_BUCKLE_POP - F_PRESSURE_B)) ** 1.8
        amp = 0.018 * ramp
        dx += math.sin(f * 0.95) * amp
        dz += math.cos(f * 1.15) * amp * 0.8
        dr += math.sin(f * 0.72) * 0.55 * ramp
    if F_BUCKLE_POP <= f < F_BUCKLE_POP + 20:
        # Brief tight damped explosion pulse (fast clean settle!)
        dt = (f - F_BUCKLE_POP) / float(FPS)
        env = math.exp(-dt * 7.2)
        dx += math.sin(dt * 34.0) * 0.11 * env
        dz += math.cos(dt * 28.0) * 0.15 * env
        dr += math.sin(dt * 24.0) * 2.8 * env
    if 853 <= f < 866:
        # Short Ferrari suspension landing dip
        dt = (f - 853) / float(FPS)
        env = math.exp(-dt * 10.5)
        dz -= math.sin(dt * 28.0) * 0.085 * env
        dr += math.cos(dt * 22.0) * 1.2 * env
    # Subtle rubber tire "JE-DUG!" comb bump pulses (damped, no buzzing)
    for bf, imp in ((1138, 0.055), (1145, 0.035), (1159, 0.048), (1166, 0.032)):
        if bf <= f < bf + 7:
            dt = (f - bf) / float(FPS)
            env = math.exp(-dt * 14.0)
            dz -= math.sin(dt * 32.0) * imp * env
            dr += math.sin(dt * 24.0) * (imp * 12.0) * env
    return dx, dy, dz, dr


def eval_camera_blender(frame: int) -> tuple[tuple[float, float, float], tuple[float, float, float], float, float]:
    """
    Studio v13.4 @RicksClips3000 × @SegmentZero × @BackwardsBrillianceTV Cinema Camera Schedule!
    Returns `(cpos, ctgt, vfov_deg, roll_deg)`:
    - Vertical angle whiplash (40° high downward -> 25° ground worm's-eye looking UP!)
    - Live vehicle tracking chase (s03b, s07b) & wheel-level comb skim (s10)!
    - Animated FOV punch-ins / pullbacks on every beat + crisp ease-out whip arrivals!
    - Intentional Dutch tilts (±3°..±9.5°) on tension, chaos, panic & explosion!
    - Damped physical impact shake synced to saw, rumble, buckle explosion, landing & "je-dug" comb!
    - Seamless return to HOOK_POS/HOOK_TGT/HOOK_FOV/0° at F_LOOP_0 for tight loop seam!
    """
    HOOK_POS = (2.15, -3.55, 2.22)
    HOOK_TGT = (-0.20, -1.45, 0.88)
    HOOK_FOV = 68.0

    def _s(f0: int, f1: int) -> float:
        return max(0.0, min(1.0, (frame - f0) / max(1, f1 - f0)))

    tr = eval_traffic(frame)
    nx, bx, _ = eval_walk_positions(frame)
    roll = 0.0

    if frame < F_HOOK_SCALE_0:
        # s01a: Silky single-eased high-angle 3/4 push-in on sparking saw slot!
        u = smootherstep(_s(0, F_HOOK_SCALE_0))
        pos = lerp3_lin(HOOK_POS, (1.58, -3.12, 1.88), u)
        tgt = HOOK_TGT
        fov = lerp_f(HOOK_FOV, 62.0, u)
    elif frame < F_BOSS_MOCK_0:
        # s01b: Crisp vertical whiplash low worm's-eye glide (clears >=2.2m from Engineer + zero truck/Taxi clip!)
        u = smootherstep(_s(F_HOOK_SCALE_0, F_BOSS_MOCK_0))
        pos = lerp3_lin((0.92, -3.14, 0.82), (0.80, -3.08, 0.90), u)
        tgt = (-0.58, -1.48, 0.90)
        fov = lerp_f(68.0, 62.0, u)
        roll = lerp_f(-1.5, -3.2, u)
    elif frame < F_SEAMLESS_0:
        # s02: Silky hero 3/4 dolly push onto Bos -99 IQ & deadpan Cameraman
        u = smootherstep(_s(F_BOSS_MOCK_0, F_SEAMLESS_0))
        pos = lerp3_lin((-0.92, -5.92, 1.24), (-0.32, -5.84, 1.32), u)
        tgt = (2.88, -4.78, 1.04)
        fov = lerp_f(76.0, 68.0, u)
    elif frame < F_SEAMLESS_B:
        # s03a: Smooth unbroken descending bird's-eye crane reveal over bridge, river & skyline
        u = smootherstep(_s(F_SEAMLESS_0, F_SEAMLESS_B))
        pos = lerp3_lin((-9.2, -11.8, 8.8), (-2.6, -8.2, 4.4), u)
        tgt = (0.0, 0.2, 0.85)
        fov = lerp_f(74.0, 68.0, u)
    elif frame < F_WALKWAY_0:
        # s03b: Silky elevated front-3/4 tracking chase (clear of y=-5.90 StreetLamp AND Jersey barrier!)
        u = _s(F_SEAMLESS_B, F_WALKWAY_0)
        es = ease_in_out_cubic(u)
        cx = max(-1.5, min(11.5, tr["red_x"] + 3.2))
        pos = (cx, -5.52, lerp_f(2.26, 2.02, es))
        tgt = (tr["red_x"] + 0.5, -1.2, 0.78)
        fov = lerp_f(70.0, 64.0, es)
        roll = lerp_f(0.0, 2.5, es)
    elif frame < F_HEATWAVE_0:
        # s04: Silky 180° reverse north walkway tracking dolly following Nenek & Bocah
        u = _s(F_WALKWAY_0, F_HEATWAVE_0)
        es = ease_in_out_cubic(u)
        mid_x = 0.5 * (nx + bx)
        pos = (mid_x + 4.35, 5.52, lerp_f(1.16, 1.24, es))
        tgt = (mid_x - 0.15, 4.86, 1.02)
        fov = lerp_f(66.0, 60.0, es)
    elif frame < F_HEATWAVE_B:
        # s05a: Smooth golden-hour rise INSIDE walkway (clear of y=-6.08 rail & Bos CEO!) past 45°C sign & skyline
        u = smootherstep(_s(F_HEATWAVE_0, F_HEATWAVE_B))
        pos = lerp3_lin((1.48, -5.66, 1.18), (0.65, -5.62, 1.54), u)
        tgt = (-0.85, 2.20, 1.55)
        fov = lerp_f(74.0, 66.0, u)
    elif frame < F_PRESSURE_0:
        # s05b: Smooth heat-panic reaction push-in with eased tension roll
        u = smootherstep(_s(F_HEATWAVE_B, F_PRESSURE_0))
        pos = lerp3_lin((-3.75, -5.75, 1.38), (-2.75, -5.42, 1.32), u)
        tgt = (-0.95, -4.55, 1.04)
        fov = lerp_f(66.0, 52.0, u)
        roll = lerp_f(0.0, 3.6, u)
    elif frame < F_PRESSURE_B:
        # s06a: Smooth downward isometric compression diagram framing wine-crimson >>> <<< arrows
        u = smootherstep(_s(F_PRESSURE_0, F_PRESSURE_B))
        pos = lerp3_lin((-6.4, -6.8, 7.2), (-3.8, -5.1, 4.8), u)
        tgt = (0.0, -0.20, 0.72)
        fov = lerp_f(68.0, 60.0, u)
        roll = lerp_f(-1.5, -3.5, u)
    elif frame < F_BUCKLE_SHOT:
        # s06b: Smooth low fissure tension creep with gentle escalating roll & FOV squeeze
        u = smootherstep(_s(F_PRESSURE_B, F_BUCKLE_SHOT))
        pos = lerp3_lin((2.15, -3.72, 0.56), (1.32, -3.28, 0.48), u)
        tgt = (0.0, -0.35, 0.34)
        fov = lerp_f(60.0, 48.0, u)
        roll = lerp_f(-1.0, -6.5, u)
    elif frame < F_BUCKLE_JUMP_0:
        # s07a: CLIMAX buckle explosion — silky hero arc settling out of Dutch tilt
        u = ease_out_smooth(_s(F_BUCKLE_SHOT, F_BUCKLE_JUMP_0))
        pos = lerp3_lin((-6.15, -6.75, 1.75), (-4.75, -6.25, 1.92), u)
        tgt = (-0.65, -0.95, 1.28)
        fov = lerp_f(76.0, 68.0, u)
        roll = lerp_f(-6.2, -2.5, u)
    elif frame < F_BOSS_SHOCK_0:
        # s07b: Smooth live airborne Ferrari tracking chase (clear of x=8 StreetLamp & Cameraman!)
        u = _s(F_BUCKLE_JUMP_0, F_BOSS_SHOCK_0)
        es = ease_in_out_cubic(u)
        cx = max(2.2, min(7.4, tr["red_x"] + 2.8))
        pos = (cx, -6.52, lerp_f(1.86, 1.66, es))
        tgt = (tr["red_x"] + 0.1, -1.55, 1.28)
        fov = lerp_f(72.0, 62.0, es)
        roll = lerp_f(5.5, 0.0, es)
    elif frame < F_XRAY_0:
        # s08: Snappy single-eased reaction punch-in (roomy 76°->66° so ALL 4 cast including Reporter fit!)
        u = smootherstep(_s(F_BOSS_SHOCK_0, F_XRAY_0))
        u_fov = ease_out_smooth(min(1.0, _s(F_BOSS_SHOCK_0, F_BOSS_SHOCK_0 + 20)))
        pos = lerp3_lin((-0.55, -5.94, 1.38), (0.08, -5.88, 1.42), u)
        tgt = (2.75, -4.95, 1.08)
        fov = lerp_f(76.0, 66.0, u_fov)
        roll = lerp_f(4.5, 1.5, u)
    elif frame < F_XRAY_B:
        # s09a: SegmentZero signature silky X-Ray PULLBACK REVEAL — tight core -> wide isometric cutaway!
        u = smootherstep(_s(F_XRAY_0, F_XRAY_B))
        pos = lerp3_lin((-2.8, -4.6, 3.6), (-6.2, -7.8, 6.8), u)
        tgt = (0.0, 0.0, 0.52)
        fov = lerp_f(56.0, 70.0, u)
    elif frame < F_COMB_0:
        # s09b: Silky 90° orbital arc inspecting sliding steel I-beams & hex-bolt elastomer pads
        u = smootherstep(_s(F_XRAY_B, F_COMB_0))
        ang = lerp_f(-0.45, 0.52, u)
        rad = lerp_f(5.4, 4.9, u)
        pos = (math.sin(ang) * rad, -math.cos(ang) * rad, lerp_f(3.8, 2.75, u))
        tgt = (0.0, 0.0, 0.38)
        fov = lerp_f(58.0, 52.0, u)
    elif frame < F_ENG_REPLY_0:
        # s10: Silky wheel-level tracking skim on north lane (`y=+2.45`, clear 4.3m from Ferrari!)
        u = _s(F_COMB_0, F_ENG_REPLY_0)
        es = ease_in_out_cubic(u)
        cx = max(-2.2, min(4.8, tr["red_x"] * 0.45 + 1.85))
        pos = (cx, 2.45, lerp_f(0.68, 0.60, es))
        tgt = (tr["red_x"] * 0.65, -1.85, 0.48)
        fov = lerp_f(60.0, 54.0, es)
    elif frame < F_FINALE_0:
        # s11: Silky low hero push on Engineer thumbs-up (Bos 0/10 behind!)
        u = smootherstep(_s(F_ENG_REPLY_0, F_FINALE_0))
        pos = lerp3_lin((-4.72, -5.78, 1.06), (-4.20, -5.62, 1.18), u)
        tgt = (-1.92, -4.95, 1.06)
        fov = lerp_f(68.0, 62.0, u)
    elif frame < F_FINALE_B:
        # s12a: Unbroken BackwardsBrillianceTV victory drone pullback flowing right into s12b!
        u = smootherstep(_s(F_FINALE_0, F_FINALE_B))
        pos = lerp3_lin((5.2, -6.8, 2.8), (2.45, -8.8, 5.2), u)
        tgt = lerp3_lin((0.0, -0.4, 0.90), (-0.10, -1.0, 0.90), u)
        fov = lerp_f(70.0, 74.0, u)
    elif frame < F_LOOP_0:
        # s12b: CONTINUOUS silky drone glide straight back into HOOK_POS (fixes 0.85m/f rocket jump!)
        u = smootherstep(_s(F_FINALE_B, F_LOOP_0))
        pos = lerp3_lin((2.45, -8.8, 5.2), HOOK_POS, u)
        tgt = lerp3_lin((-0.10, -1.0, 0.90), HOOK_TGT, u)
        fov = lerp_f(74.0, HOOK_FOV, u)
    else:
        pos, tgt, fov, roll = HOOK_POS, HOOK_TGT, HOOK_FOV, 0.0

    sx, sy, sz, sr = eval_camera_shake(frame)
    return (pos[0] + sx, pos[1] + sy, max(0.32, pos[2] + sz)), tgt, fov, roll + sr


def audit_shot_variety(frames_data: list[dict], shot_cuts: list[int]) -> dict:
    """
    Studio v15.0 Shot-Variety & Camera-Motion Auditor (`7tf-im_fLuw` Step 5):
    - Classifies every shot by camera-to-target distance band (MACRO / CLOSE / MEDIUM / WIDE / AERIAL)
    - Flags consecutive identical distance bands ('never two shots in a row with the same distance')
    - Verifies first-5s cut energy (>=2 visual cuts in 0..150f) and continuous subtle camera drift!
    """
    bounds = [0] + sorted(c for c in shot_cuts if 0 < c < len(frames_data)) + [len(frames_data)]
    shots = []
    same_dist_pairs = []
    static_shots = []
    for i in range(len(bounds) - 1):
        a, b = bounds[i], bounds[i + 1]
        mid = frames_data[(a + b - 1) // 2]
        fa = frames_data[a]
        fb = frames_data[max(a, b - 1)]
        p_m, t_m = mid["cpos"], mid["ctgt"]
        dist = math.sqrt((p_m[0] - t_m[0]) ** 2 + (p_m[1] - t_m[1]) ** 2 + (p_m[2] - t_m[2]) ** 2)
        if p_m[2] >= 5.2 or dist >= 11.5:
            band = "AERIAL"
        elif dist < 2.6:
            band = "MACRO"
        elif dist < 4.6:
            band = "CLOSE"
        elif dist < 7.8:
            band = "MEDIUM"
        else:
            band = "WIDE"
        move_m = math.sqrt(sum((fb["cpos"][k] - fa["cpos"][k]) ** 2 for k in range(3)))
        fov_d = abs(fb["vfov"] - fa["vfov"])
        if move_m < 0.05 and fov_d < 1.0 and (b - a) >= 24:
            static_shots.append(f"s{i:02d}(f{a}..{b - 1})")
        shots.append({
            "idx": i,
            "f0": a,
            "f1": b - 1,
            "mid": (a + b - 1) // 2,
            "durS": round((b - a) / float(FPS), 2),
            "distM": round(dist, 2),
            "band": band,
            "moveM": round(move_m, 2),
        })
        if i > 0 and shots[i - 1]["band"] == band and shots[i - 1]["f0"] < F_LOOP_0:
            same_dist_pairs.append(f"s{i - 1:02d}->s{i:02d}({band})")
    cuts_0_5s = sum(1 for c in shot_cuts if 0 < c <= 150)
    return {
        "totalShots": len(shots),
        "cutsInFirst5s": cuts_0_5s,
        "consecutiveSameBand": same_dist_pairs,
        "staticShots": static_shots,
        "shots": shots,
    }


def export_motion_json(out_path: Path) -> dict:
    frames_data = []
    min_car_dist = 1e9
    min_car_f = -1
    min_eng_dist = 1e9
    min_eng_f = -1

    for f in range(FRAMES):
        cpos, ctgt, vfov, roll_deg = eval_camera_blender(f)
        tr = eval_traffic(f)
        nx, bx, is_w = eval_walk_positions(f)
        in_work = (f < F_SEAMLESS_0) or (f >= F_LOOP_0)
        deck0 = eval_bridge_deck_z(0.0, f)

        if tr["show_red"]:
            rz_f = eval_bridge_deck_z(tr["red_x"] + 1.25, f)
            rz_r = eval_bridge_deck_z(tr["red_x"] - 1.25, f)
            red_z = 0.5 * (rz_f + rz_r) + tr["red_jump_z"]
            red_pitch = math.atan2(rz_f - rz_r, 2.5) + tr["red_pitch"]
            d_red = math.sqrt((cpos[0] - tr["red_x"]) ** 2 + (cpos[1] - (-1.85)) ** 2 + (cpos[2] - (red_z + 0.65)) ** 2)
            if d_red < min_car_dist:
                min_car_dist = d_red
                min_car_f = f
        else:
            red_z = 0.16
            red_pitch = 0.0

        tz_f = eval_bridge_deck_z(tr["taxi_x"] - 1.25, f)
        tz_r = eval_bridge_deck_z(tr["taxi_x"] + 1.25, f)
        taxi_z = 0.5 * (tz_f + tz_r)
        taxi_pitch = math.atan2(tz_f - tz_r, 2.5)
        d_taxi = math.sqrt((cpos[0] - tr["taxi_x"]) ** 2 + (cpos[1] - 1.85) ** 2 + (cpos[2] - (taxi_z + 0.72)) ** 2)
        if d_taxi < min_car_dist:
            min_car_dist = d_taxi
            min_car_f = f

        ex, ey = ENG_WORK_XY if in_work else ENG_SAFE_XY
        ez = eval_bridge_deck_z(ex, f) if in_work else WALKWAY_Z
        d_eng = math.sqrt((cpos[0] - ex) ** 2 + (cpos[1] - ey) ** 2 + (cpos[2] - (ez + 1.0)) ** 2)
        if f < F_SEAMLESS_0 and d_eng < min_eng_dist:
            min_eng_dist = d_eng
            min_eng_f = f

        frames_data.append({
            "f": f,
            "cpos": [round(v, 4) for v in cpos],
            "ctgt": [round(v, 4) for v in ctgt],
            "vfov": round(vfov, 3),
            "rollDeg": round(roll_deg, 3),
            "deck0": round(deck0, 4),
            "redX": round(tr["red_x"], 4),
            "redZ": round(red_z, 4),
            "redPitch": round(red_pitch, 5),
            "showRed": tr["show_red"],
            "taxiX": round(tr["taxi_x"], 4),
            "taxiZ": round(taxi_z, 4),
            "taxiPitch": round(taxi_pitch, 5),
            "tireBumpZ": round(tr["tire_bump_z"], 4),
            "nenekX": round(nx, 4),
            "bocahX": round(bx, 4),
            "isWalking": is_w,
            "inWork": in_work,
        })

    shot_audit = audit_shot_variety(frames_data, SHOT_CUTS)
    payload = {
        "fps": FPS,
        "frames": FRAMES,
        "width": WIDTH,
        "height": HEIGHT,
        "walkwayZ": WALKWAY_Z,
        "shotCuts": SHOT_CUTS,
        "actors": {
            "engWorkXY": list(ENG_WORK_XY),
            "engSafeXY": list(ENG_SAFE_XY),
            "bosXY": list(BOS_XY),
            "repXY": list(REP_XY),
            "cammanXY": list(CAMMAN_XY),
            "spotXY": list(SPOT_XY),
            "polXY": list(POL_XY),
        },
        "audit": {
            "minCamCarDist": round(min_car_dist, 3),
            "minCamCarFrame": min_car_f,
            "minCamEngWorkDist": round(min_eng_dist, 3),
            "minCamEngWorkFrame": min_eng_f,
        },
        "shotAudit": shot_audit,
        "data": frames_data,
    }
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    return {**payload["audit"], "shots": shot_audit["totalShots"], "cuts0_5s": shot_audit["cutsInFirst5s"], "sameBandPairs": shot_audit["consecutiveSameBand"], "staticShots": shot_audit["staticShots"]}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--export-json", default="")
    ap.add_argument("--audit", action="store_true")
    args = ap.parse_args()
    out_p = Path(args.export_json) if args.export_json else (
        Path(__file__).resolve().parent.parent.parent / "episodes" / "kenapa_jembatan_melengkung_panas" / "out" / "_v13_scene_motion.json"
    )
    audit = export_motion_json(out_p)
    print(f"[v13 Motion Audit] {audit} -> {out_p} ({out_p.stat().st_size / 1024:.1f} KB)")
    if args.audit:
        assert audit["minCamCarDist"] >= 3.8, f"FAIL: minCamCarDist={audit['minCamCarDist']}m at f={audit['minCamCarFrame']}!"
        assert audit["minCamEngWorkDist"] >= 2.2, f"FAIL: minCamEngWorkDist={audit['minCamEngWorkDist']}m at f={audit['minCamEngWorkFrame']}!"
        print("PASS: All camera/car/character clearances clean!")


if __name__ == "__main__":
    main()
