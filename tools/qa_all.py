#!/usr/bin/env python3
"""
Unified QA & Render Runner for any episode in episodes/<slug>/.
1. Runs TypeScript typecheck (`tsc --noEmit`).
2. Bundles & runs episode `checks.ts` (camera_check + contact_check).
3. Captures a contact sheet (`out/qa_sheet.jpg`) of key stills across shots before full render.
4. Optionally renders full silent video, muxes audio (`mix.wav`), and runs `checkers/flaw_scan.py`.
"""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

STUDIO = Path(__file__).resolve().parent.parent


def to_pascal(slug: str) -> str:
    return "".join(w.capitalize() for w in re.split(r"[^a-zA-Z0-9]+", slug) if w)


def run(cmd: list[str], cwd: Path = STUDIO) -> None:
    print(">>", " ".join(cmd))
    subprocess.run(cmd, cwd=str(cwd), check=True)


def ensure_win_high_perf_gpu() -> None:
    """Pin Remotion's chrome-headless-shell.exe to Windows High-Performance GPU (e.g. RTX 4050)."""
    if sys.platform != "win32":
        return
    try:
        import winreg

        rem_dir = STUDIO / "node_modules" / ".remotion"
        if not rem_dir.exists():
            return
        exes = list(rem_dir.rglob("chrome-headless-shell.exe"))
        if not exes:
            return
        key_path = r"Software\Microsoft\DirectX\UserGpuPreferences"
        with winreg.CreateKeyEx(winreg.HKEY_CURRENT_USER, key_path, 0, winreg.KEY_READ | winreg.KEY_SET_VALUE) as key:
            for exe in exes:
                exe_str = str(exe)
                try:
                    cur, _ = winreg.QueryValueEx(key, exe_str)
                except FileNotFoundError:
                    cur = None
                if cur != "GpuPreference=2;":
                    winreg.SetValueEx(key, exe_str, 0, winreg.REG_SZ, "GpuPreference=2;")
                    print(f"Pinned Windows High-Performance GPU (RTX) for {exe_str}")
    except Exception as exc:
        print(f"WARN: Could not pin Windows GPU preference: {exc}")


def main() -> None:
    ap = argparse.ArgumentParser(description="Run QA checks, contact sheet, and optional full render for an episode")
    ap.add_argument("slug", help="Episode slug under episodes/")
    ap.add_argument("--frames", default="0,35,90,150,220,300,380,450", help="Comma-separated frame indices for QA stills")
    ap.add_argument("--render", action="store_true", help="Also render full 1080x1920 MP4 + mux audio")
    ap.add_argument("--scale", type=float, default=1.0, help="Render scale (0.5 for fast test, 1.0 for 1080x1920)")
    ap.add_argument("--concurrency", type=int, default=4, help="Parallel render tabs (default 4 for RTX 4050 6 GB + 20-thread CPU)")
    ap.add_argument("--hw-accel", default="if-possible", choices=["if-possible", "required", "disable"], help="Remotion hardware video encoding (h264_nvenc on RTX)")
    ap.add_argument("--video-bitrate", default="8M", help="Target H.264 bitrate when using NVENC (default 8M at 1080x1920)")
    ap.add_argument("--flaw-scan", action="store_true", help="Also render NoCaptions and run checkers/flaw_scan.py")
    ap.add_argument("--parity", action="store_true", help="Run automated CIELAB & loop-seam check (tools/check_visual_parity.py)")
    ap.add_argument("--thumb-frame", type=int, default=None, help="Render a dedicated 1080x1920 0-HUD/0-caption clean thumbnail hero still at this frame")
    args = ap.parse_args()

    ep_dir = STUDIO / "episodes" / args.slug
    if not ep_dir.exists():
        raise SystemExit(f"Missing {ep_dir}")

    comp = to_pascal(args.slug)
    out_dir = ep_dir / "out"
    qa_dir = out_dir / "qa_stills"
    qa_dir.mkdir(parents=True, exist_ok=True)

    npm = "npm.cmd" if sys.platform == "win32" else "npm"
    npx = "npx.cmd" if sys.platform == "win32" else "npx"

    # 1. TypeScript check + Font/G-list preflight
    run([npm, "run", "typecheck"])
    if not (STUDIO / "public" / "fonts" / "Montserrat-ExtraBold.ttf").exists():
        print("WARN: public/fonts/Montserrat-ExtraBold.ttf missing (captions fall back to Inter)")
    glist_py = STUDIO / "tools" / "check_script_glist.py"
    if glist_py.exists() and (ep_dir / "script.txt").exists():
        subprocess.run([sys.executable, str(glist_py), args.slug, "--format", "short"], cwd=str(STUDIO), check=False)
    v77_py = STUDIO / "tools" / "check_v77_parity.py"
    if v77_py.exists():
        run([sys.executable, str(v77_py), args.slug])

    # 2. Bundle & run episode checks.ts
    checks_js = out_dir / "checks.cjs"
    run([
        npx, "esbuild", str(ep_dir / "checks.ts"),
        "--bundle", "--platform=node", f"--outfile={checks_js}", "--log-level=error",
    ])
    run(["node", str(checks_js)])

    # 3. Ensure High-Performance GPU pin on Windows + pre-bundle once for fast stills & renders
    ensure_win_high_perf_gpu()
    frame_list = [s.strip() for s in args.frames.split(",") if s.strip()]
    bundle_dir = out_dir / "bundle"
    if frame_list or args.render or args.flaw_scan:
        run([npx, "remotion", "bundle", "src/index.ts", "--out-dir", str(bundle_dir)])

    # 4. Sample QA stills -> contact sheet (remove stale s*.jpg so visual_parity.json never mixes old runs!)
    if frame_list:
        for old_jpg in qa_dir.glob("s*.jpg"):
            old_jpg.unlink()
    stills = []
    for idx, f_str in enumerate(frame_list):
        still_p = qa_dir / f"s{idx:02d}_f{f_str}.jpg"
        run([
            npx, "remotion", "still", str(bundle_dir), comp, str(still_p),
            f"--frame={f_str}", "--scale=0.5", "--gl=angle", "--image-format=jpeg", "--timeout=120000",
        ])
        stills.append(still_p)

    if stills:
        sheet = out_dir / "qa_sheet.jpg"
        cols = min(4, len(stills))
        rows = (len(stills) + cols - 1) // cols
        # Build contact sheet via concat inputs + tile filter cleanly on Windows
        inputs = []
        for s in stills:
            inputs.extend(["-i", str(s)])
        filter_str = f"concat=n={len(stills)}:v=1:a=0,tile={cols}x{rows}:margin=6:padding=6"
        run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", filter_str, "-frames:v", "1", "-q:v", "3", str(sheet)])
        print(f"QA contact sheet -> {sheet}")

    # 5. Full render + audio mux
    if args.render:
        silent_mp4 = out_dir / f"{args.slug}_silent.mp4"
        final_mp4 = out_dir / f"{args.slug}_final.mp4"
        run([
            npx, "remotion", "render", str(bundle_dir), comp, str(silent_mp4),
            f"--scale={args.scale}", "--gl=angle",
            f"--concurrency={args.concurrency}",
            f"--hardware-acceleration={args.hw_accel}",
            f"--video-bitrate={args.video_bitrate}",
            "--timeout=180000",
        ])
        mix_wav = ep_dir / "audio" / "mix.wav"
        if mix_wav.exists():
            run([
                "ffmpeg", "-y", "-v", "error",
                "-i", str(silent_mp4), "-i", str(mix_wav),
                "-map", "0:v:0", "-map", "1:a:0",
                "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest",
                str(final_mp4),
            ])
            print(f"Final muxed MP4 -> {final_mp4}")
        else:
            print(f"WARN: {mix_wav} missing; silent video saved at {silent_mp4}")

    if args.flaw_scan:
        clean_mp4 = out_dir / f"{args.slug}_nocap.mp4"
        run([
            npx, "remotion", "render", str(bundle_dir), f"{comp}NoCaptions", str(clean_mp4),
            "--scale=0.5", "--gl=angle",
            f"--concurrency={args.concurrency}",
            f"--hardware-acceleration={args.hw_accel}",
            "--video-bitrate=3M",
            "--timeout=180000",
        ])
        meta = ep_dir / "flaw_meta.json"
        if not meta.exists():
            # Auto-populate declared shot cuts from layout/checks so planned hard cuts are skipped
            cuts = [0]
            layout_txt = (ep_dir / "layout.ts").read_text(encoding="utf-8") if (ep_dir / "layout.ts").exists() else ""
            for m in re.finditer(r"f0\s*:\s*(\d+)", layout_txt):
                cuts.append(int(m.group(1)))
            meta.write_text(
                __import__("json").dumps({"shots": [{"a": c} for c in sorted(set(cuts))], "xfade": [], "planned": []}, indent=2) + "\n",
                encoding="utf-8",
            )
        cmd = [sys.executable, str(STUDIO / "checkers" / "flaw_scan.py"), str(clean_mp4), str(out_dir / "flaws")]
        if meta.exists():
            cmd.extend(["--meta", str(meta)])
        print(">>", " ".join(cmd))
        flaw_rc = subprocess.run(cmd, cwd=str(STUDIO), check=False).returncode
        if flaw_rc != 0:
            print("NOTE: flaw_scan flagged motion/zoom review frames -> inspect out/flaws/flaw_00.jpg via read_file (continuing to parity check!).")

    if args.thumb_frame is not None:
        thumb_raw = out_dir / "_thumb_hero_clean.png"
        run([
            npx, "remotion", "still", str(bundle_dir), f"{comp}NoCaptions", str(thumb_raw),
            f"--frame={args.thumb_frame}", "--scale=1.0", "--gl=angle", "--image-format=png",
            '--props={"captions":false,"hud":false}', "--timeout=120000",
        ])
        print(f"Clean 0-HUD 1080x1920 thumbnail hero still -> {thumb_raw}")

    if args.parity:
        print(">>", sys.executable, str(STUDIO / "tools" / "check_visual_parity.py"), args.slug)
        subprocess.run([sys.executable, str(STUDIO / "tools" / "check_visual_parity.py"), args.slug], cwd=str(STUDIO), check=True)


if __name__ == "__main__":
    main()
