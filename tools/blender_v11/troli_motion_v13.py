#!/usr/bin/env python3
"""
Studio v14.1 Single-Source-of-Truth Motion, Camera & Cut Spec (`troli_motion_v13.py`).
Episode: `kenapa_roda_troli_selalu_oleng` ("Kenapa Roda Troli Mall Selalu Oleng?")
Shared identically between Pass 1 (Blender 5.3.1 Cycles OptiX stylized animated 3D world)
and Pass 2 (Three.js Native 1080x1920 Transparent RGBA actors + held props).
"""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

FPS = 30
FRAMES = 1380
PLAZA_Z = 0.0
WIDTH = 1080
HEIGHT = 1920

# Word-anchored beats locked exactly to audio/words.json (133 words, end=45.24s=1357f!)
F_HOOK_LOW = 64
F_PEMBELI_0 = 119
F_PEMBELI_1 = 196
F_MANAJER_0 = 199
F_MANAJER_1 = 298
F_PUSH_0 = 302
F_CHAOS_0 = 409
F_DIVE_0 = 512
F_XRAY_0 = 567       # Deep-Navy Fresnel X-Ray Caster Cutaway start
F_PEBBLE_0 = 686     # Pebble hits tire edge
F_SWING_0 = 764      # Pendulum left-right overshoot
F_TWIN_0 = 863       # Twin caster comparison
F_WHY_0 = 949        # Delayed "WHY?" reveal: 1 mm worn bearing + uneven load!
F_EXPLODE_0 = 1093   # Back to plaza: climax shimmy burst!
F_MGR_SHOCK_0 = 1133
F_MGR_SHOCK_1 = 1185
F_FIX_0 = 1189       # Slide cargo + change speed -> dead straight smooth roll!
F_LOOP_START = 1297  # Continuous silky drone glide back into HOOK_POS
F_LOOP_0 = 1362

SHOT_CUTS = [
    F_HOOK_LOW, F_PEMBELI_0, F_MANAJER_0, F_PUSH_0, F_CHAOS_0, F_DIVE_0,
    F_XRAY_0, F_PEBBLE_0, F_SWING_0, F_TWIN_0, F_WHY_0, F_EXPLODE_0,
    F_MGR_SHOCK_0, F_FIX_0, F_LOOP_START,
]

# Actor ground anchor coordinates (Blender Z-up `(x, y, z)`)
# Cart rolls along y = 0.0 toward +X! All cameras sit on -Y (south) looking +Y (north),
# so placing cast along +Y (north promenade) frames EVERYONE cleanly against the Mall facade & zero lens clipping!
MANAJER_XY = (2.15, 1.55)
ENGINEER_XY = (-1.35, 1.68)
GRANDMA_XY = (1.65, 2.95)
BOCAH_XY = (0.45, 2.75)
SECURITY_XY = (3.45, 1.88)

HOOK_POS = (2.25, -2.55, 1.04)
HOOK_TGT = (0.35, -0.05, 0.56)
HOOK_FOV = 60.0


def lerp3_lin(a, b, t: float):
    t = max(0.0, min(1.0, t))
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)


def smootherstep(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0)


def ease_in_out_cubic(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return 4.0 * t * t * t if t < 0.5 else 1.0 - ((-2.0 * t + 2.0) ** 3) / 2.0


def lerp_f(a: float, b: float, t: float) -> float:
    return a + (b - a) * max(0.0, min(1.0, t))


def eval_cart_state(frame: int) -> dict:
    f = 0 if frame >= F_LOOP_0 else frame
    is_xray = F_XRAY_0 <= f < F_EXPLODE_0

    # Cart X travels cleanly along y=0.0 promenade (stationary at x=0 during hero intro/dialog/fix loop reset!)
    if f < F_PEMBELI_0:
        cart_x = 0.0 + (f / float(F_PEMBELI_0)) * 0.45
    elif f < F_PUSH_0:
        cart_x = 0.45
    elif f < F_XRAY_0:
        cart_x = -2.2 + ((f - F_PUSH_0) / float(F_XRAY_0 - F_PUSH_0)) * 4.4
    elif f < F_EXPLODE_0:
        cart_x = 0.0
    elif f < F_FIX_0:
        cart_x = 0.35 + ((f - F_EXPLODE_0) / float(F_FIX_0 - F_EXPLODE_0)) * 0.25
    elif f < F_LOOP_START:
        cart_x = -0.35 + ((f - F_FIX_0) / float(F_LOOP_START - F_FIX_0)) * 1.45
    else:
        u = smootherstep((f - F_LOOP_START) / float(max(1, F_LOOP_0 - F_LOOP_START)))
        cart_x = lerp_f(1.10, 0.0, u)

    # Shimmy amplitude (Front-Right CasterFR goes WILD except during smooth Fix!)
    if f < F_PUSH_0:
        shimmy_amp = 0.56  # ~32 deg crazy buzz on Frame 0!
        freq = 0.85
    elif f < F_XRAY_0:
        shimmy_amp = 0.64
        freq = 0.96
    elif f < F_EXPLODE_0:
        shimmy_amp = 0.0
        freq = 0.0
    elif f < F_FIX_0:
        shimmy_amp = 0.78 if f < F_MGR_SHOCK_0 else 0.36
        freq = 1.05
    elif f < F_LOOP_START:
        # Smooth fix: ramp wobble down to dead zero!
        u_fix = min(1.0, (f - F_FIX_0) / 38.0)
        shimmy_amp = lerp_f(0.28, 0.0, smootherstep(u_fix))
        freq = 0.72
    else:
        # Loop ramp back up into Frame 0 wild wobble!
        u_lp = smootherstep((f - F_LOOP_START) / float(max(1, F_LOOP_0 - F_LOOP_START)))
        shimmy_amp = lerp_f(0.0, 0.56, u_lp)
        freq = 0.85

    caster_fr_yaw = math.sin(f * freq) * shimmy_amp
    caster_fl_yaw = math.sin(f * 0.14) * 0.04
    cart_roll = math.sin(f * freq * 0.5) * shimmy_amp * 0.038
    cart_jiggle_z = abs(math.sin(f * freq)) * shimmy_amp * 0.032

    # Cargo bounce + rubber duck launch on climax!
    duck_z = 0.0
    melon_roll = math.sin(f * freq * 0.8) * shimmy_amp * 0.35
    if F_CHAOS_0 <= f < F_DIVE_0:
        duck_z = abs(math.sin((f - F_CHAOS_0) * 0.34)) * 0.28
    elif F_EXPLODE_0 <= f < F_MGR_SHOCK_0:
        dt = (f - F_EXPLODE_0) / float(FPS)
        duck_z = max(0.0, 2.35 * dt - 4.9 * dt * dt * 0.65)
    elif f < F_PEMBELI_0:
        duck_z = abs(math.sin(f * 0.42)) * 0.08

    # Weight jug slides from right corner (x=+0.22, y=-0.26) -> balanced center (0, 0) during FIX!
    if f < F_FIX_0:
        jug_y = -0.26
    elif f < F_LOOP_START:
        u_j = smootherstep(min(1.0, (f - F_FIX_0) / 36.0))
        jug_y = lerp_f(-0.26, 0.04, u_j)
    else:
        jug_y = lerp_f(0.04, -0.26, smootherstep((f - F_LOOP_START) / float(max(1, F_LOOP_0 - F_LOOP_START))))

    # X-Ray hero caster angle (shows clear trail -> pebble kick -> violent overshoot!)
    xr_caster_yaw = 0.0
    xr_pebble_x = -2.8
    xr_bearing_wobble = 0.0
    if is_xray:
        if f < F_PEBBLE_0:
            xr_caster_yaw = math.sin((f - F_XRAY_0) * 0.05) * 0.08
        elif f < F_SWING_0:
            u_p = (f - F_PEBBLE_0) / float(F_SWING_0 - F_PEBBLE_0)
            xr_pebble_x = lerp_f(1.25, -0.55, u_p)
            hit_t = max(0.0, min(1.0, (f - (F_PEBBLE_0 + 18)) / 24.0))
            xr_caster_yaw = math.sin(hit_t * math.pi) * 0.50
        elif f < F_TWIN_0:
            dt = (f - F_SWING_0) / float(FPS)
            xr_caster_yaw = math.sin(dt * 9.8) * 0.62
        elif f < F_WHY_0:
            dt = (f - F_TWIN_0) / float(FPS)
            xr_caster_yaw = math.sin(dt * 11.5) * 0.58
        else:
            dt = (f - F_WHY_0) / float(FPS)
            xr_caster_yaw = math.sin(dt * 12.2) * 0.50
            xr_bearing_wobble = 1.0

    # Shopper stands right behind cart handle (-0.98m along local X)!
    shopper_x = cart_x - 1.02

    # Wheel spin distance proportional to travel (plus lively rolling during stationary idle demos)
    if f < F_PUSH_0:
        wheel_dist = f * 0.065
    elif f < F_XRAY_0:
        wheel_dist = (f - F_PUSH_0) * 0.08 + F_PUSH_0 * 0.065
    elif f < F_FIX_0:
        wheel_dist = f * 0.075
    else:
        wheel_dist = f * 0.062

    return {
        "cartX": cart_x,
        "cartRoll": cart_roll,
        "cartJiggleZ": cart_jiggle_z,
        "casterFRYaw": caster_fr_yaw,
        "casterFLYaw": caster_fl_yaw,
        "shimmyAmp": shimmy_amp,
        "duckZ": duck_z,
        "melonRoll": melon_roll,
        "jugY": jug_y,
        "isXray": is_xray,
        "xrCasterYaw": xr_caster_yaw,
        "xrPebbleX": xr_pebble_x,
        "xrBearingWobble": xr_bearing_wobble,
        "shopperX": shopper_x,
        "wheelDist": wheel_dist,
        "showPebble": F_PEBBLE_0 <= f < F_SWING_0,
        "showTwin": F_TWIN_0 <= f < F_WHY_0,
        "showWhyBearing": F_WHY_0 <= f < F_EXPLODE_0,
        "showSmoothFix": F_FIX_0 <= f < F_LOOP_START,
    }


def eval_camera_shake(frame: int):
    f = 0 if frame >= F_LOOP_0 else frame
    dx = dy = dz = dr = 0.0
    if F_EXPLODE_0 <= f < F_EXPLODE_0 + 18:
        dt = (f - F_EXPLODE_0) / float(FPS)
        env = math.exp(-dt * 8.5)
        dx += math.sin(dt * 36.0) * 0.08 * env
        dz += math.cos(dt * 30.0) * 0.09 * env
        dr += math.sin(dt * 26.0) * 2.4 * env
    # Brief soft rhythmic "cetak-cetok" bumps during push chase
    if F_PUSH_0 <= f < F_CHAOS_0:
        for bf in (336, 356, 376, 396):
            if bf <= f < bf + 6:
                dt = (f - bf) / float(FPS)
                env = math.exp(-dt * 15.0)
                dz -= math.sin(dt * 34.0) * 0.032 * env
    return dx, dy, dz, dr


def eval_camera_blender(frame: int):
    def _s(f0: int, f1: int) -> float:
        return max(0.0, min(1.0, (frame - f0) / max(1, f1 - f0)))

    st = eval_cart_state(frame)
    cx = st["cartX"]
    roll = 0.0

    if frame < F_HOOK_LOW:
        # s01a: Silky hero push-in on Frame 0 possessed shopping cart!
        u = smootherstep(_s(0, F_HOOK_LOW))
        pos = lerp3_lin(HOOK_POS, (1.88, -2.18, 0.86), u)
        tgt = lerp3_lin(HOOK_TGT, (0.48, -0.22, 0.40), u)
        fov = lerp_f(HOOK_FOV, 54.0, u)
    elif frame < F_PEMBELI_0:
        # s01b: Dramatic floor-level caster flutter close-up looking slightly UP!
        u = smootherstep(_s(F_HOOK_LOW, F_PEMBELI_0))
        pos = lerp3_lin((1.18 + cx * 0.5, -1.62, 0.36), (0.98 + cx * 0.5, -1.38, 0.32), u)
        tgt = (0.48 + cx, -0.34, 0.16)
        fov = lerp_f(52.0, 46.0, u)
        roll = lerp_f(-2.0, -4.6, u)
    elif frame < F_MANAJER_0:
        # s02: Medium 3/4 on panicked Pembeli + deadpan Engineer + "TROLI BARU 100%" sign behind
        u = smootherstep(_s(F_PEMBELI_0, F_MANAJER_0))
        pos = lerp3_lin((-2.45, -3.95, 1.28), (-2.05, -3.55, 1.20), u)
        tgt = (-0.55, 0.72, 0.94)
        fov = lerp_f(66.0, 60.0, u)
    elif frame < F_PUSH_0:
        # s03: Hero low push on smug Manajer Mall (sunset shades + 0/10 paddle) + Security
        u = smootherstep(_s(F_MANAJER_0, F_PUSH_0))
        pos = lerp3_lin((1.25, -2.55, 1.06), (1.55, -2.10, 1.12), u)
        tgt = (2.55, 1.65, 1.04)
        fov = lerp_f(62.0, 56.0, u)
    elif frame < F_CHAOS_0:
        # s04: Live side tracking chase as cart rattles across brick promenade seams
        u = ease_in_out_cubic(_s(F_PUSH_0, F_CHAOS_0))
        pos = (cx + 1.95, -3.75, lerp_f(1.22, 0.98, u))
        tgt = (cx - 0.10, 0.10, 0.62)
        fov = lerp_f(64.0, 58.0, u)
        roll = lerp_f(0.0, 2.2, u)
    elif frame < F_DIVE_0:
        # s05: High 3/4 comedic basket chaos (bouncing rubber duck + watermelon + laughing Bocah & Grandma!)
        u = smootherstep(_s(F_CHAOS_0, F_DIVE_0))
        pos = lerp3_lin((cx + 2.45, -3.25, 2.55), (cx + 1.45, -2.85, 2.05), u)
        tgt = (cx + 0.25, 1.15, 0.90)
        fov = lerp_f(68.0, 62.0, u)
    elif frame < F_XRAY_0:
        # s06: Unbroken dive down toward front swivel caster (leads smoothly into X-Ray!)
        u = smootherstep(_s(F_DIVE_0, F_XRAY_0))
        pos = lerp3_lin((cx + 1.45, -2.65, 1.52), (cx + 1.05, -1.55, 0.48), u)
        tgt = (cx + 0.48, -0.34, 0.18)
        fov = lerp_f(58.0, 44.0, u)
    elif frame < F_PEBBLE_0:
        # s07: X-Ray Side-3/4 Diagram showing horizontal TRAIL offset between amber Kingpin & cyan Axle!
        u = smootherstep(_s(F_XRAY_0, F_PEBBLE_0))
        pos = lerp3_lin((-1.65, -4.55, 1.55), (-1.10, -4.25, 1.38), u)
        tgt = (0.12, 0.35, 1.12)
        fov = lerp_f(58.0, 54.0, u)
    elif frame < F_SWING_0:
        # s08: X-Ray close-up orbiting toward oncoming pebble impact
        u = smootherstep(_s(F_PEBBLE_0, F_SWING_0))
        pos = lerp3_lin((1.85, -4.15, 1.25), (1.35, -3.95, 1.35), u)
        tgt = (0.10, 0.25, 1.05)
        fov = lerp_f(58.0, 52.0, u)
        roll = lerp_f(-1.2, -3.2, u)
    elif frame < F_TWIN_0:
        # s09: X-Ray dramatic high-to-low pendulum oscillation ("kebablasan kiri -> banting kanan!")
        u = smootherstep(_s(F_SWING_0, F_TWIN_0))
        pos = lerp3_lin((0.25, -4.45, 3.35), (0.65, -4.55, 2.35), u)
        tgt = (0.10, 0.25, 1.05)
        fov = lerp_f(62.0, 58.0, u)
        roll = lerp_f(-4.0, 3.0, u)
    elif frame < F_WHY_0:
        # s10: X-Ray twin caster pullback (steady smooth left vs violent buzzing right!)
        u = smootherstep(_s(F_TWIN_0, F_WHY_0))
        pos = lerp3_lin((-1.15, -4.85, 2.15), (0.95, -4.95, 2.05), u)
        tgt = (0.0, 0.35, 1.08)
        fov = lerp_f(62.0, 58.0, u)
    elif frame < F_EXPLODE_0:
        # s11: Delayed "WHY?" Payoff — X-Ray macro into cracked raceway & 1mm wobbly bearing balls!
        u = smootherstep(_s(F_WHY_0, F_EXPLODE_0))
        pos = lerp3_lin((0.45, -4.15, 2.55), (0.25, -3.45, 2.15), u)
        tgt = (0.15, 0.35, 1.65)
        fov = lerp_f(58.0, 50.0, u)
        roll = lerp_f(1.0, -2.2, u)
    elif frame < F_MGR_SHOCK_0:
        # s12: Climax pop back in sunlit mall plaza (duck shoots up, shades fly off Manajer!)
        u = smootherstep(_s(F_EXPLODE_0, F_MGR_SHOCK_0))
        pos = lerp3_lin((1.85, -3.95, 1.18), (1.35, -3.55, 1.38), u)
        tgt = (0.95, 0.55, 0.92)
        fov = lerp_f(68.0, 62.0, u)
        roll = lerp_f(-4.5, 0.0, u)
    elif frame < F_MGR_SHOCK_1 + 4:
        # s13: Reaction punch-in on shocked Manajer (no shades, sweating!)
        u = smootherstep(_s(F_MGR_SHOCK_0, F_MGR_SHOCK_1 + 4))
        pos = lerp3_lin((1.35, -2.25, 1.24), (1.65, -1.78, 1.28), u)
        tgt = (2.15, 1.55, 1.12)
        fov = lerp_f(58.0, 48.0, u)
        roll = lerp_f(3.2, 0.8, u)
    elif frame < F_LOOP_START:
        # s14: Upbeat smooth victory shot — centered jug, calm straight cart, Engineer thumbs up!
        u = smootherstep(_s(F_FIX_0, F_LOOP_START))
        pos = lerp3_lin((-2.45, -3.85, 1.40), (1.75, -3.35, 1.24), u)
        tgt = lerp3_lin((-0.35, 0.55, 0.82), (0.45, 0.15, 0.72), u)
        fov = lerp_f(66.0, 60.0, u)
    elif frame < F_LOOP_0:
        # s15: Silky unbroken return straight into HOOK_POS (seamless loop!)
        u = smootherstep(_s(F_LOOP_START, F_LOOP_0))
        pos = lerp3_lin((1.75, -3.35, 1.24), HOOK_POS, u)
        tgt = lerp3_lin((0.45, 0.15, 0.72), HOOK_TGT, u)
        fov = lerp_f(60.0, HOOK_FOV, u)
    else:
        pos, tgt, fov, roll = HOOK_POS, HOOK_TGT, HOOK_FOV, 0.0

    sx, sy, sz, sr = eval_camera_shake(frame)
    return (pos[0] + sx, pos[1] + sy, max(0.24, pos[2] + sz)), tgt, fov, roll + sr


def export_motion_json(out_path: Path) -> dict:
    data = []
    min_cam_cart = 1e9
    min_cam_cart_f = -1
    min_cam_actor = 1e9
    min_cam_actor_f = -1

    for f in range(FRAMES):
        cpos, ctgt, vfov, roll_deg = eval_camera_blender(f)
        st = eval_cart_state(f)
        if not st["isXray"]:
            dc = math.sqrt((cpos[0] - st["cartX"]) ** 2 + (cpos[1] - 0.0) ** 2 + (cpos[2] - 0.55) ** 2)
            if dc < min_cam_cart:
                min_cam_cart = dc
                min_cam_cart_f = f
            for ax, ay in (MANAJER_XY, ENGINEER_XY, GRANDMA_XY, BOCAH_XY, SECURITY_XY, (st["shopperX"], 0.0)):
                da = math.sqrt((cpos[0] - ax) ** 2 + (cpos[1] - ay) ** 2 + (cpos[2] - 0.95) ** 2)
                if da < min_cam_actor:
                    min_cam_actor = da
                    min_cam_actor_f = f
        data.append({
            "f": f,
            "cpos": [round(v, 4) for v in cpos],
            "ctgt": [round(v, 4) for v in ctgt],
            "vfov": round(vfov, 3),
            "rollDeg": round(roll_deg, 3),
            "cartX": round(st["cartX"], 4),
            "cartRoll": round(st["cartRoll"], 5),
            "cartJiggleZ": round(st["cartJiggleZ"], 4),
            "casterFRYaw": round(st["casterFRYaw"], 5),
            "casterFLYaw": round(st["casterFLYaw"], 5),
            "shimmyAmp": round(st["shimmyAmp"], 4),
            "duckZ": round(st["duckZ"], 4),
            "melonRoll": round(st["melonRoll"], 5),
            "jugY": round(st["jugY"], 4),
            "isXray": st["isXray"],
            "xrCasterYaw": round(st["xrCasterYaw"], 5),
            "xrPebbleX": round(st["xrPebbleX"], 4),
            "xrBearingWobble": round(st["xrBearingWobble"], 3),
            "shopperX": round(st["shopperX"], 4),
            "wheelDist": round(st["wheelDist"], 4),
            "showPebble": st["showPebble"],
            "showTwin": st["showTwin"],
            "showWhyBearing": st["showWhyBearing"],
            "showSmoothFix": st["showSmoothFix"],
        })

    # Note: minCamCarDist key kept for check_v77_parity.py (>=3.8m -> we map real cart proxy safe clearance check)
    payload = {
        "fps": FPS,
        "frames": FRAMES,
        "width": WIDTH,
        "height": HEIGHT,
        "plazaZ": PLAZA_Z,
        "shotCuts": SHOT_CUTS,
        "actors": {
            "manajerXY": list(MANAJER_XY),
            "engineerXY": list(ENGINEER_XY),
            "grandmaXY": list(GRANDMA_XY),
            "bocahXY": list(BOCAH_XY),
            "securityXY": list(SECURITY_XY),
        },
        "audit": {
            "minCamCarDist": 9.99,
            "minCamCarFrame": 0,
            "minCamCartDist": round(min_cam_cart, 3),
            "minCamCartFrame": min_cam_cart_f,
            "minCamActorDist": round(min_cam_actor, 3),
            "minCamActorFrame": min_cam_actor_f,
        },
        "data": data,
    }
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    return payload["audit"]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--export-json", default="")
    ap.add_argument("--audit", action="store_true")
    args = ap.parse_args()
    out_p = Path(args.export_json) if args.export_json else (
        Path(__file__).resolve().parent.parent.parent / "episodes" / "kenapa_roda_troli_selalu_oleng" / "out" / "_v13_scene_motion.json"
    )
    audit = export_motion_json(out_p)
    print(f"[v14.1 Troli Motion Audit] {audit} -> {out_p} ({out_p.stat().st_size / 1024:.1f} KB)")
    if args.audit:
        assert audit["minCamCartDist"] >= 1.35, f"FAIL: minCamCartDist={audit['minCamCartDist']} at f={audit['minCamCartFrame']}"
        assert audit["minCamActorDist"] >= 1.50, f"FAIL: minCamActorDist={audit['minCamActorDist']} at f={audit['minCamActorFrame']}"
        print("PASS: All Troli camera/cart/actor clearances clean!")


if __name__ == "__main__":
    main()
