#!/usr/bin/env python3
"""
Studio v11.0 Photorealistic Blender Cycles Asset & 2K/4K PBR Fetcher (`tools/fetch_photoreal_cycles_assets.py`).
Downloads verified CC0 photoreal textures (Diffuse + NormalGL + Roughness + AO + Displacement),
4K PureSky HDRIs, and photogrammetry 3D models (real alpha-leaf trees, 3D grass tufts, rocks/pebbles,
concrete barriers, vehicles) from Poly Haven official API + Sketchfab CC API into `public/photoreal_assets/`.
"""
from __future__ import annotations

import json
import os
import sys
import urllib.parse
import urllib.request
from pathlib import Path

STUDIO = Path(__file__).resolve().parent.parent
OUT_ROOT = STUDIO / "public" / "photoreal_assets"
TEX_DIR = OUT_ROOT / "textures"
HDRI_DIR = OUT_ROOT / "hdri"
MODEL_DIR = OUT_ROOT / "models"
HEADERS = {"User-Agent": "RicksClipsStudioV11/1.0"}

# Verified Poly Haven CC0 2K PBR textures (with full Diffuse, NormalGL, Roughness, AO, Displacement!)
PH_TEXTURES = [
    "asphalt_02",
    "concrete_wall_008",
    "concrete_pavers_02",
    "aerial_grass_rock",
    "gravel_road",
    "rusty_metal_04",
    "red_brick_03",
    "wood_planks",
    "bark_brown_02",
]

# Verified Poly Haven 4K PureSky HDRIs (crisp natural clouds + real sunlit reflections!)
PH_HDRIS = [
    "kloofendal_48d_partly_cloudy_puresky",
    "kloppenheim_06_puresky",
    "sunflowers_puresky",
]

# Photogrammetry Poly Haven CC0 3D models (real foliage cards, grass tufts, boulders, roadside props!)
PH_MODEL_CANDIDATES = [
    "jacaranda_tree",
    "island_tree_02",
    "dead_quiver_tree",
    "grass_medium_01",
    "wild_grass",
    "fern_02",
    "shrub_01",
    "boulder_01",
    "rock_moss_set_01",
    "concrete_road_barrier",
    "concrete_road_barrier_02",
    "street_lamp_01",
    "traffic_cone",
]


def http_json(url: str, extra_headers: dict[str, str] | None = None, timeout: int = 25) -> dict:
    hdrs = dict(HEADERS)
    if extra_headers:
        hdrs.update(extra_headers)
    req = urllib.request.Request(url, headers=hdrs)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def download_file(url: str, dest: Path, extra_headers: dict[str, str] | None = None, timeout: int = 60) -> bool:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 1024:
        return True
    hdrs = dict(HEADERS)
    if extra_headers:
        hdrs.update(extra_headers)
    req = urllib.request.Request(url, headers=hdrs)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = resp.read()
    dest.write_bytes(data)
    return True


def fetch_polyhaven_textures() -> dict[str, dict[str, str]]:
    manifest: dict[str, dict[str, str]] = {}
    map_keys = [
        ("Diffuse", "diff"),
        ("nor_gl", "nor_gl"),
        ("Rough", "rough"),
        ("AO", "ao"),
        ("Displacement", "disp"),
    ]
    for tid in PH_TEXTURES:
        try:
            files = http_json(f"https://api.polyhaven.com/files/{tid}")
        except Exception as exc:
            print(f"[WARN] Poly Haven texture {tid} lookup failed: {exc}")
            continue
        entry: dict[str, str] = {}
        t_folder = TEX_DIR / tid
        for ph_k, short_k in map_keys:
            node = files.get(ph_k)
            if not isinstance(node, dict):
                continue
            res_node = node.get("2k") or node.get("1k")
            if not isinstance(res_node, dict):
                continue
            fmt = "png" if (short_k in ("nor_gl", "disp") and "png" in res_node) else ("jpg" if "jpg" in res_node else next(iter(res_node.keys()), None))
            if not fmt or not isinstance(res_node.get(fmt), dict) or "url" not in res_node[fmt]:
                continue
            url = res_node[fmt]["url"]
            dest = t_folder / f"{tid}_{short_k}_2k.{fmt}"
            try:
                download_file(url, dest)
                entry[short_k] = str(dest.relative_to(OUT_ROOT)).replace("\\", "/")
            except Exception as exc:
                print(f"  [WARN] Failed {tid}/{short_k}: {exc}")
        if entry:
            manifest[tid] = entry
            print(f"[TEX OK] {tid}: {sorted(entry.keys())}")
    return manifest


def fetch_polyhaven_hdris() -> dict[str, str]:
    manifest: dict[str, str] = {}
    for hid in PH_HDRIS:
        try:
            files = http_json(f"https://api.polyhaven.com/files/{hid}")
            h_node = files.get("hdri", {})
            res_node = h_node.get("4k") or h_node.get("2k")
            if not isinstance(res_node, dict):
                continue
            fmt = "hdr" if "hdr" in res_node else ("exr" if "exr" in res_node else None)
            if not fmt:
                continue
            url = res_node[fmt]["url"]
            dest = HDRI_DIR / f"{hid}_4k.{fmt}"
            download_file(url, dest, timeout=90)
            manifest[hid] = str(dest.relative_to(OUT_ROOT)).replace("\\", "/")
            print(f"[HDRI OK] {hid} -> {dest.name} ({dest.stat().st_size // 1024} KB)")
        except Exception as exc:
            print(f"[WARN] HDRI {hid} failed: {exc}")
    return manifest


def fetch_polyhaven_models() -> dict[str, str]:
    manifest: dict[str, str] = {}
    # Query available Poly Haven models catalog first so we pick valid real vegetation/rock IDs cleanly
    try:
        all_models = http_json("https://api.polyhaven.com/assets?t=models")
    except Exception:
        all_models = {}

    targets = list(PH_MODEL_CANDIDATES)
    # Add first matching high-poly tree/grass/rock assets from live Poly Haven catalog if any candidate name changed
    for k, meta in all_models.items():
        cats = [c.lower() for c in (meta.get("categories") or [])]
        tags = [t.lower() for t in (meta.get("tags") or [])]
        if any(x in k.lower() for x in ("tree", "grass", "boulder", "rock", "bush", "pine")) and k not in targets:
            if len(targets) < 22 and ("nature" in cats or "tree" in tags or "grass" in tags or "rock" in tags):
                targets.append(k)

    for mid in targets:
        if all_models and mid not in all_models:
            continue
        try:
            files = http_json(f"https://api.polyhaven.com/files/{mid}")
            gltf_node = files.get("gltf")
            if not isinstance(gltf_node, dict):
                continue
            res_node = gltf_node.get("2k") or gltf_node.get("1k")
            if not isinstance(res_node, dict) or "gltf" not in res_node:
                continue
            ginfo = res_node["gltf"]
            m_dir = MODEL_DIR / mid
            main_gltf = m_dir / f"{mid}.gltf"
            download_file(ginfo["url"], main_gltf)
            includes = ginfo.get("include") or {}
            for rel_p, inc_info in includes.items():
                if isinstance(inc_info, dict) and "url" in inc_info:
                    download_file(inc_info["url"], m_dir / rel_p)
            manifest[mid] = str(main_gltf.relative_to(OUT_ROOT)).replace("\\", "/")
            print(f"[MODEL OK] {mid} ({len(includes) + 1} files)")
        except Exception as exc:
            print(f"[WARN] Model {mid} failed: {exc}")
    return manifest


def load_sketchfab_token() -> str | None:
    tok = (os.environ.get("SKETCHFAB_API_TOKEN") or "").strip()
    if tok:
        return tok
    env_p = STUDIO / ".env"
    if env_p.exists():
        for ln in env_p.read_text(encoding="utf-8", errors="ignore").splitlines():
            if ln.strip().startswith("SKETCHFAB_API_TOKEN="):
                return ln.split("=", 1)[1].strip().strip('"').strip("'")
    return None


def fetch_sketchfab_vehicles() -> dict[str, str]:
    manifest: dict[str, str] = {}
    token = load_sketchfab_token()
    if not token:
        print("[INFO] No SKETCHFAB_API_TOKEN found; using existing catalog vehicles.")
        return manifest
    auth = {"Authorization": f"Token {token}"}
    queries = [
        ("sedan_photoreal", "sedan car realistic"),
        ("taxi_photoreal", "yellow taxi cab car"),
        ("concrete_saw_photoreal", "concrete cut off saw power tool"),
    ]
    for save_id, q in queries:
        dest = MODEL_DIR / save_id / f"{save_id}.glb"
        if dest.exists() and dest.stat().st_size > 20_000:
            manifest[save_id] = str(dest.relative_to(OUT_ROOT)).replace("\\", "/")
            print(f"[SKETCHFAB CACHED] {save_id}")
            continue
        try:
            url = (
                "https://api.sketchfab.com/v3/search?type=models&downloadable=true"
                f"&q={urllib.parse.quote(q)}&sort_by=-likeCount&count=12"
            )
            res = http_json(url, extra_headers=auth)
            picked = None
            for item in res.get("results") or []:
                fc = int(item.get("faceCount") or 0)
                if 2000 <= fc <= 160000:
                    picked = item
                    break
            if not picked:
                continue
            uid = picked["uid"]
            dl = http_json(f"https://api.sketchfab.com/v3/models/{uid}/download", extra_headers=auth)
            glb_info = dl.get("glb")
            if glb_info and glb_info.get("url"):
                download_file(glb_info["url"], dest, timeout=120)
                manifest[save_id] = str(dest.relative_to(OUT_ROOT)).replace("\\", "/")
                print(f"[SKETCHFAB OK] {save_id} <- '{picked.get('name')}' (faces={picked.get('faceCount')}, {dest.stat().st_size // 1024} KB)")
        except Exception as exc:
            print(f"[WARN] Sketchfab {save_id} skipped: {exc}")
    return manifest


def main() -> None:
    OUT_ROOT.mkdir(parents=True, exist_ok=True)
    textures = fetch_polyhaven_textures()
    hdris = fetch_polyhaven_hdris()
    models = fetch_polyhaven_models()
    sf_models = fetch_sketchfab_vehicles()
    models.update(sf_models)
    out_manifest = {
        "textures": textures,
        "hdris": hdris,
        "models": models,
    }
    mp = OUT_ROOT / "manifest.json"
    mp.write_text(json.dumps(out_manifest, indent=2) + "\n", encoding="utf-8")
    print(f"=== Photoreal Cycles Asset Pack Ready: {len(textures)} PBR sets, {len(hdris)} 4K HDRIs, {len(models)} photogrammetry/high-poly models -> {mp} ===")


if __name__ == "__main__":
    main()
