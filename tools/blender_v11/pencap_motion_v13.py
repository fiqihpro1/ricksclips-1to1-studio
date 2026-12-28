#!/usr/bin/env python3
"""
Studio v13.4 Single-Source-of-Truth Motion & Cinema Camera Spec for `kenapa_tutup_pulpen_bolong`.
Shared identically between Pass 1 (Blender 5.3.1 Cycles OptiX desk diorama) and Pass 2
(Three.js Native 1080x1920 Transparent RGBA character + held-prop pass).
"""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

FPS = 30
FRAMES = 1294
DESK_Z = 0.0
WIDTH = 1080
HEIGHT = 1920

# Exact word-anchored story beat frames synced 1:1 to 42.72s Gemini 2.5 TTS words.json!
F_MYTH_0 = 97          # "Padahal banyak yang mengira..."
F_BOS_0 = 181          # Bos: "Cacat pabrik! Tutup rapat biar tintanya awet!"
F_BOS_1 = 266
F_MURID_0 = 269        # "Dulu banyak murid suka menggigit..."
F_CHOKE_0 = 382        # "Sampai suatu hari, tutup rapat itu malah ketelan..."
F_STAT_0 = 491         # "Sembilan anak di Inggris pernah meninggal..."
F_REDESIGN_0 = 605     # "Makanya tahun sembilan satu..."
F_SIDEHOLE_0 = 706     # "Lah, terus lubang kecil di samping badan pulpen..."
F_INK_0 = 778          # "Nah, yang samping itu baru buat tekanan udara tinta."
F_XRAY_0 = 855         # "Sekarang lihat X-Ray tenggorokan ini..."
F_BLOCK_0 = 942        # "Tutup rapat langsung menyumbat napas total..."
F_DOKTER_0 = 1030      # Dokter: "Yang berlubang masih lolos delapan liter udara per menit!"
F_DOKTER_1 = 1108
F_SAVE_0 = 1109        # "Cukup buat menyelamatkan nyawa..."
F_LOOP_0 = 1190        # "Jadi wajar pekerja ini tetap mengebor..."

SHOT_CUTS = [
    F_MYTH_0, F_BOS_0, F_MURID_0, F_CHOKE_0, F_STAT_0, F_REDESIGN_0,
    F_SIDEHOLE_0, F_INK_0, F_XRAY_0, F_BLOCK_0, F_DOKTER_0, F_SAVE_0, F_LOOP_0,
]

# Fixed world actor positions on the sunlit oak desk (Blender Z-up `(x, y, z)`!)
CAP_XY = (-0.28, 0.0)
BARREL_XY = (2.15, 0.65)
WORKER_XY = (-0.28, -1.08)
BOS_XY = (1.58, -1.22)
MURID_XY = (-1.92, -0.78)
DOKTER_XY = (1.42, -1.05)


def lerp3(a: tuple[float, float, float], b: tuple[float, float, float], t: float) -> tuple[float, float, float]:
    t = max(0.0, min(1.0, t))
    s = t * t * (3.0 - 2.0 * t)
    return (a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s)


def ease_out_cubic(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return 1.0 - (1.0 - t) ** 3


def lerp_f(a: float, b: float, t: float) -> float:
    return a + (b - a) * max(0.0, min(1.0, t))


def eval_camera_blender(frame: int) -> tuple[tuple[float, float, float], tuple[float, float, float], float, float]:
    """
    Studio v13.4 Cinema Camera Grammar:
    Returns `(cpos, ctgt, vfov_deg, roll_deg)` with vertical angle whiplash, animated FOV punches,
    subtle Dutch tilts on panic/blockage, damped drill micro-buzz, and exact loop return!
    """
    HOOK_POS = (1.85, -3.65, 3.15)
    HOOK_TGT = (-0.28, -0.15, 1.42)
    HOOK_FOV = 58.0

    def _s(f0: int, f1: int) -> float:
        return max(0.0, min(1.0, (frame - f0) / max(1, f1 - f0)))

    roll = 0.0
    dx = dz = 0.0

    if frame < F_MYTH_0:
        # s01: STRANGE Frame 0 high 3/4 push-in onto worker drilling hole right into giant blue pen cap!
        u = ease_out_cubic(_s(0, F_MYTH_0))
        pos = lerp3(HOOK_POS, (1.42, -3.28, 2.15), u)
        tgt = HOOK_TGT
        fov = lerp_f(HOOK_FOV, 55.0, u)
        dx = math.sin(frame * 2.5) * 0.010
        dz = math.cos(frame * 3.1) * 0.008
    elif frame < F_BOS_0:
        # s02: Vertical whiplash low worm's-eye looking UP at spinning drill bit & flying blue plastic chips!
        u = ease_out_cubic(_s(F_MYTH_0, F_BOS_0))
        pos = lerp3((1.15, -2.95, 0.72), (0.82, -2.65, 0.85), u)
        tgt = (-0.28, -0.35, 1.48)
        fov = lerp_f(64.0, 58.0, u)
        roll = -3.8
    elif frame < F_MURID_0:
        # s03: Hero low 3/4 cast shot snapping onto outraged Bos CEO waving -99 IQ paddle!
        u = ease_out_cubic(_s(F_BOS_0, F_MURID_0))
        pos = lerp3((0.15, -4.35, 1.15), (0.55, -3.85, 1.24), u)
        tgt = (1.45, -1.15, 1.05)
        fov = lerp_f(62.0, 56.0, u)
    elif frame < F_CHOKE_0:
        # s04: Warm reverse push-in onto daydreaming Murid holding blue cap near mouth!
        u = ease_out_cubic(_s(F_MURID_0, F_CHOKE_0))
        pos = lerp3((-0.45, -3.75, 1.38), (-0.85, -3.25, 1.22), u)
        tgt = (-1.85, -0.78, 1.02)
        fov = lerp_f(62.0, 55.0, u)
    elif frame < F_STAT_0:
        # s05: Dramatic tilted crane watching solid cap drop in panic!
        u = ease_out_cubic(_s(F_CHOKE_0, F_STAT_0))
        pos = lerp3((-2.85, -4.25, 2.35), (-1.45, -3.65, 1.18), u)
        tgt = (-0.28, -0.35, 1.18)
        fov = lerp_f(64.0, 58.0, u)
        roll = 4.6
    elif frame < F_REDESIGN_0:
        # s06: Pullback framing crisp classroom warning board "HARI TANPA TERSEDAK 1 -> 0"!
        u = ease_out_cubic(_s(F_STAT_0, F_REDESIGN_0))
        pos = lerp3((-1.25, -4.15, 1.95), (-2.35, -3.45, 2.18), u)
        tgt = (-3.65, 3.65, 2.22)
        fov = lerp_f(58.0, 52.0, u)
    elif frame < F_SIDEHOLE_0:
        # s07: Hero gleaming orbit reveal of the 1991 redesigned vented blue cap!
        u = ease_out_cubic(_s(F_REDESIGN_0, F_SIDEHOLE_0))
        ang = lerp_f(-0.48, 0.38, u)
        rad = lerp_f(3.85, 3.15, u)
        pos = (-0.28 + math.sin(ang) * rad, -math.cos(ang) * rad, lerp_f(2.65, 2.12, u))
        tgt = (-0.28, 0.0, 1.55)
        fov = lerp_f(58.0, 52.0, u)
    elif frame < F_INK_0:
        # s08: Macro zoom right onto the tiny glowing side pressure-equalizer hole on the clear pen barrel!
        u = ease_out_cubic(_s(F_SIDEHOLE_0, F_INK_0))
        pos = lerp3((1.35, -2.95, 1.65), (1.72, -2.15, 1.38), u)
        tgt = (2.15, 0.65, 1.12)
        fov = lerp_f(56.0, 48.0, u)
    elif frame < F_XRAY_0:
        # s09: Slight pullback showcasing full translucent crystal pen barrel + ink tube + nib!
        u = ease_out_cubic(_s(F_INK_0, F_XRAY_0))
        pos = lerp3((2.85, -3.25, 1.75), (2.35, -3.75, 2.05), u)
        tgt = (1.65, 0.55, 1.15)
        fov = lerp_f(58.0, 54.0, u)
    elif frame < F_BLOCK_0:
        # s10: Entering Deep-Navy Fresnel X-Ray Airway Tube!
        u = ease_out_cubic(_s(F_XRAY_0, F_BLOCK_0))
        pos = lerp3((0.45, -5.85, 2.35), (0.0, -5.15, 2.05), u)
        tgt = (0.0, 0.0, 1.75)
        fov = lerp_f(60.0, 54.0, u)
    elif frame < F_DOKTER_0:
        # s11: Solid cap completely blocks trachea -> red STOP airflow bounce + tense Dutch tilt!
        u = ease_out_cubic(_s(F_BLOCK_0, F_DOKTER_0))
        pos = lerp3((-1.25, -4.75, 1.85), (-0.45, -4.25, 2.05), u)
        tgt = (0.0, 0.0, 1.85)
        fov = lerp_f(54.0, 50.0, u)
        roll = -4.0
        dt = max(0.0, (frame - F_BLOCK_0) / float(FPS))
        env = math.exp(-dt * 4.5)
        dx = math.sin(dt * 44.0) * 0.07 * env
    elif frame < F_SAVE_0:
        # s12: Vented cap swaps in! Glowing emerald 8 L/min airflow streams straight through + Dokter!
        u = ease_out_cubic(_s(F_DOKTER_0, F_SAVE_0))
        pos = lerp3((1.35, -4.95, 1.78), (0.65, -4.45, 1.98), u)
        tgt = (0.25, -0.15, 1.65)
        fov = lerp_f(58.0, 54.0, u)
    elif frame < F_LOOP_0:
        # s13: Warm triumphant pullback framing Dokter, amazed Bos & relieved Murid!
        u = ease_out_cubic(_s(F_SAVE_0, F_LOOP_0))
        pos = lerp3((0.45, -4.85, 1.92), (1.45, -4.25, 2.38), u)
        tgt = (-0.15, -0.45, 1.25)
        fov = lerp_f(62.0, 60.0, u)
    else:
        # s14: Seamless loop return straight back into HOOK_POS/HOOK_TGT/HOOK_FOV/0°!
        u = ease_out_cubic(_s(F_LOOP_0, FRAMES - 1))
        pos = lerp3((1.45, -4.25, 2.38), HOOK_POS, u)
        tgt = lerp3((-0.15, -0.45, 1.25), HOOK_TGT, u)
        fov = lerp_f(60.0, HOOK_FOV, u)

    return ((pos[0] + dx, pos[1], pos[2] + dz), tgt, fov, roll)


def export_motion_json(out_path: Path) -> dict:
    frames_data = []
    min_cap_dist = 999.0
    min_cap_f = 0

    for f in range(FRAMES):
        cpos, ctgt, vfov, roll_deg = eval_camera_blender(f)
        is_xray = F_XRAY_0 <= f < F_SAVE_0
        is_solid_cap = (F_BOS_0 <= f < F_REDESIGN_0) or (F_BLOCK_0 <= f < F_DOKTER_0)
        is_drilling = (f < F_BOS_0) or (f >= F_LOOP_0)
        d_cap = math.sqrt((cpos[0] - CAP_XY[0]) ** 2 + (cpos[1] - CAP_XY[1]) ** 2 + (cpos[2] - 1.2) ** 2)
        if d_cap < min_cap_dist:
            min_cap_dist = d_cap
            min_cap_f = f

        frames_data.append({
            "f": f,
            "cpos": [round(v, 4) for v in cpos],
            "ctgt": [round(v, 4) for v in ctgt],
            "vfov": round(vfov, 3),
            "rollDeg": round(roll_deg, 3),
            "isXray": is_xray,
            "isSolidCap": is_solid_cap,
            "isDrilling": is_drilling,
            "boardZero": f >= F_STAT_0 and f < F_LOOP_0,
            "showDokter": F_DOKTER_0 <= f < F_LOOP_0,
        })

    payload = {
        "fps": FPS,
        "frames": FRAMES,
        "width": WIDTH,
        "height": HEIGHT,
        "deskZ": DESK_Z,
        "shotCuts": SHOT_CUTS,
        "actors": {
            "capXY": list(CAP_XY),
            "barrelXY": list(BARREL_XY),
            "workerXY": list(WORKER_XY),
            "bosXY": list(BOS_XY),
            "muridXY": list(MURID_XY),
            "dokterXY": list(DOKTER_XY),
        },
        "audit": {
            "minCamCarDist": 9.99,
            "minCamCarFrame": 0,
            "minCamCapDist": round(min_cap_dist, 3),
            "minCamCapFrame": min_cap_f,
        },
        "data": frames_data,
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
        Path(__file__).resolve().parent.parent.parent / "episodes" / "kenapa_tutup_pulpen_bolong" / "out" / "_v13_scene_motion.json"
    )
    audit = export_motion_json(out_p)
    print(f"[PenCap v13 Motion Audit] {audit} -> {out_p} ({out_p.stat().st_size / 1024:.1f} KB)")
    if args.audit:
        assert audit["minCamCapDist"] >= 1.9, f"FAIL: camera too close to cap ({audit['minCamCapDist']}m at f={audit['minCamCapFrame']})"
        print("PASS: All pen-cap desk camera clearances clean!")


if __name__ == "__main__":
    main()
