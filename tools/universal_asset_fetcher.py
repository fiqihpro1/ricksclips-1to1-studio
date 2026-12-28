#!/usr/bin/env python3
"""
Step 4: 9-Category Universal 3D Asset Auto-Fetcher & Catalog Indexer.
Reads scenario JSON or src/data/universal_presets.json, verifies which assets across all 9 categories
already exist in public/game_assets/catalog.json, searches Poly Haven API & Sketchfab Data API v3
(via SKETCHFAB_API_TOKEN in .env), downloads CC-licensed GLBs, normalizes scale & bottom pivot,
optionally compresses via gltf-transform (Draco + KTX2), and registers entries into catalog.json.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import socket
import struct
import subprocess
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path
from typing import Any

socket.setdefaulttimeout(25)

STUDIO = Path(__file__).resolve().parent.parent
PUBLIC_DIR = STUDIO / "public"
ASSETS_ROOT = PUBLIC_DIR / "game_assets"
MODELS_DIR = ASSETS_ROOT / "models"
CATALOG_PATH = ASSETS_ROOT / "catalog.json"
PRESETS_PATH = STUDIO / "src" / "data" / "universal_presets.json"
ENV_PATH = STUDIO / ".env"

UA = {"User-Agent": "RicksClipsUniversalEngine/1.0"}

TARGET_HEIGHT_BY_CATEGORY = {
    "biome": 1.0,
    "buildings": 6.0,
    "vehicles": 1.8,
    "animals": 1.2,
    "outfits": 1.0,
    "flora": 2.4,
    "furniture": 1.0,
    "props": 0.45,
    "weapons": 0.85,
}


def load_dotenv(path: Path) -> dict[str, str]:
    env: dict[str, str] = {}
    if not path.exists():
        return env
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def http_get_json(url: str, headers: dict[str, str] | None = None) -> Any:
    hdrs = {**UA, **(headers or {})}
    req = urllib.request.Request(url, headers=hdrs)
    with urllib.request.urlopen(req, timeout=25) as resp:
        return json.loads(resp.read().decode("utf-8"))


def download_file_atomic(url: str, dest: Path, headers: dict[str, str] | None = None) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    part = dest.with_suffix(dest.suffix + ".part")
    curl = shutil.which("curl") or shutil.which("curl.exe")
    if curl:
        cmd = [curl, "-fL", "--retry", "2", "--max-time", "180", "-o", str(part), url]
        if os.name == "nt":
            cmd.insert(1, "--ssl-no-revoke")
        for k, v in (headers or {}).items():
            cmd.extend(["-H", f"{k}: {v}"])
        subprocess.run(cmd, check=True)
    else:
        req = urllib.request.Request(url, headers={**UA, **(headers or {})})
        with urllib.request.urlopen(req, timeout=180) as r, open(part, "wb") as f:
            shutil.copyfileobj(r, f)
    part.replace(dest)


def _mat4_mul(a: list[float], b: list[float]) -> list[float]:
    # Column-major 4x4 matrix multiply per glTF 2.0 spec
    out = [0.0] * 16
    for col in range(4):
        for row in range(4):
            out[col * 4 + row] = sum(a[k * 4 + row] * b[col * 4 + k] for k in range(4))
    return out


def _node_local_mat4(node: dict[str, Any]) -> list[float]:
    if "matrix" in node and len(node["matrix"]) == 16:
        return [float(v) for v in node["matrix"]]
    tx, ty, tz = [float(v) for v in node.get("translation", [0.0, 0.0, 0.0])]
    qx, qy, qz, qw = [float(v) for v in node.get("rotation", [0.0, 0.0, 0.0, 1.0])]
    sx, sy, sz = [float(v) for v in node.get("scale", [1.0, 1.0, 1.0])]
    xx, yy, zz = qx * qx, qy * qy, qz * qz
    xy, xz, yz = qx * qy, qx * qz, qy * qz
    wx, wy, wz = qw * qx, qw * qy, qw * qz
    return [
        (1 - 2 * (yy + zz)) * sx, (2 * (xy + wz)) * sx, (2 * (xz - wy)) * sx, 0.0,
        (2 * (xy - wz)) * sy, (1 - 2 * (xx + zz)) * sy, (2 * (yz + wx)) * sy, 0.0,
        (2 * (xz + wy)) * sz, (2 * (yz - wx)) * sz, (1 - 2 * (xx + yy)) * sz, 0.0,
        tx, ty, tz, 1.0,
    ]


def _mat4_point(m: list[float], x: float, y: float, z: float) -> tuple[float, float, float]:
    return (
        m[0] * x + m[4] * y + m[8] * z + m[12],
        m[1] * x + m[5] * y + m[9] * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14],
    )


def normalize_glb_pivot(glb_path: Path, target_height: float = 1.0) -> bool:
    """
    Studio v8.8 Hierarchy-Aware GLB v2 bottom-pivot & unit-scale normalizer.
    Accumulates full 4x4 glTF node-tree transforms (TRS/matrix) across all child nodes so multi-node
    Sketchfab GLBs never suffer mis-centered or floating pivots!
    """
    raw = glb_path.read_bytes()
    if len(raw) < 20 or raw[:4] != b"glTF":
        return False
    magic, version, total_len = struct.unpack_from("<4sII", raw, 0)
    if version != 2:
        return False

    offset = 12
    json_chunk: bytes | None = None
    bin_chunk: bytes | None = None
    while offset + 8 <= len(raw):
        clen, ctype = struct.unpack_from("<II", raw, offset)
        offset += 8
        cdata = raw[offset : offset + clen]
        offset += clen
        if ctype == 0x4E4F534A:  # JSON
            json_chunk = cdata
        elif ctype == 0x004E4942:  # BIN
            bin_chunk = cdata

    if json_chunk is None:
        return False

    gltf = json.loads(json_chunk.decode("utf-8").rstrip("\x00 "))
    mins = [float("inf"), float("inf"), float("inf")]
    maxs = [float("-inf"), float("-inf"), float("-inf")]

    accessors = gltf.get("accessors", [])
    meshes = gltf.get("meshes", [])
    nodes = gltf.setdefault("nodes", [])
    scenes = gltf.setdefault("scenes", [{"nodes": []}])
    active_scene = gltf.get("scene", 0)
    ident = [1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0]

    def visit_node(node_idx: int, parent_m: list[float]) -> None:
        if node_idx < 0 or node_idx >= len(nodes):
            return
        nd = nodes[node_idx]
        world_m = _mat4_mul(parent_m, _node_local_mat4(nd))
        mesh_idx = nd.get("mesh")
        if mesh_idx is not None and 0 <= mesh_idx < len(meshes):
            for prim in meshes[mesh_idx].get("primitives", []):
                pos_idx = prim.get("attributes", {}).get("POSITION")
                if pos_idx is None or pos_idx >= len(accessors):
                    continue
                acc = accessors[pos_idx]
                mn = acc.get("min")
                mx = acc.get("max")
                if mn and mx and len(mn) == 3 and len(mx) == 3:
                    for cx in (float(mn[0]), float(mx[0])):
                        for cy in (float(mn[1]), float(mx[1])):
                            for cz in (float(mn[2]), float(mx[2])):
                                wx, wy, wz = _mat4_point(world_m, cx, cy, cz)
                                mins[0] = min(mins[0], wx); maxs[0] = max(maxs[0], wx)
                                mins[1] = min(mins[1], wy); maxs[1] = max(maxs[1], wy)
                                mins[2] = min(mins[2], wz); maxs[2] = max(maxs[2], wz)
        for ch_idx in nd.get("children", []):
            visit_node(int(ch_idx), world_m)

    if active_scene < len(scenes):
        for root_idx in scenes[active_scene].get("nodes", []):
            visit_node(int(root_idx), ident)

    if mins[1] == float("inf") or maxs[1] == float("-inf"):
        return False

    height = max(1e-4, maxs[1] - mins[1])
    scale = target_height / height
    cx = (mins[0] + maxs[0]) * 0.5
    cz = (mins[2] + maxs[2]) * 0.5
    tx = -cx * scale
    ty = -mins[1] * scale
    tz = -cz * scale

    if active_scene < len(scenes):
        orig_nodes = list(scenes[active_scene].get("nodes", []))
        if orig_nodes:
            wrapper_idx = len(nodes)
            nodes.append(
                {
                    "name": "universal_normalized_root",
                    "children": orig_nodes,
                    "translation": [round(tx, 6), round(ty, 6), round(tz, 6)],
                    "scale": [round(scale, 6), round(scale, 6), round(scale, 6)],
                }
            )
            scenes[active_scene]["nodes"] = [wrapper_idx]

    new_json = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    pad_j = (4 - (len(new_json) % 4)) % 4
    new_json += b" " * pad_j

    chunks = [struct.pack("<II", len(new_json), 0x4E4F534A) + new_json]
    if bin_chunk is not None:
        pad_b = (4 - (len(bin_chunk) % 4)) % 4
        bin_padded = bin_chunk + (b"\x00" * pad_b)
        chunks.append(struct.pack("<II", len(bin_padded), 0x004E4942) + bin_padded)

    new_len = 12 + sum(len(c) for c in chunks)
    header = struct.pack("<4sII", b"glTF", 2, new_len)
    tmp = glb_path.with_suffix(".norm.glb")
    tmp.write_bytes(header + b"".join(chunks))
    tmp.replace(glb_path)
    return True


def compress_glb_draco_ktx2(glb_path: Path) -> bool:
    gt = shutil.which("gltf-transform") or shutil.which("gltf-transform.cmd")
    if not gt:
        print(f"[INFO] gltf-transform CLI tidak terpasang — menyimpan GLB ter-normalisasi apa adanya: {glb_path.name}")
        return False
    out_opt = glb_path.with_suffix(".opt.glb")
    subprocess.run(
        [gt, "optimize", str(glb_path), str(out_opt), "--compress", "draco", "--texture-compress", "ktx2"],
        check=True,
    )
    out_opt.replace(glb_path)
    return True


def search_polyhaven_models(terms: list[str], index_cache: dict[str, Any]) -> str | None:
    if "assets" not in index_cache:
        print("[POLYHAVEN] Mengambil indeks model CC0 dari api.polyhaven.com ...")
        index_cache["assets"] = http_get_json("https://api.polyhaven.com/assets?t=models")
    assets: dict[str, dict[str, Any]] = index_cache["assets"]
    best_id: str | None = None
    best_score = 0
    tokens = [w.lower() for term in terms for w in re.split(r"[^a-zA-Z0-9]+", term) if len(w) >= 3]
    for asset_id, meta in assets.items():
        hay = " ".join(
            [asset_id, meta.get("name", ""), *meta.get("tags", []), *meta.get("categories", [])]
        ).lower()
        score = sum(2 if tok in asset_id.lower() else 1 for tok in tokens if tok in hay)
        if score > best_score:
            best_score = score
            best_id = asset_id
    return best_id if best_score > 0 else None


def fetch_polyhaven_model(asset_id: str, category: str) -> dict[str, Any]:
    files = http_get_json(f"https://api.polyhaven.com/files/{asset_id}")
    gltf_1k = files.get("gltf", {}).get("1k", {}).get("gltf", {})
    if not gltf_1k:
        raise RuntimeError(f"Poly Haven {asset_id} has no 1k gltf")
    dst_dir = MODELS_DIR / asset_id
    main_dst = dst_dir / Path(urllib.parse.urlparse(gltf_1k["url"]).path).name
    download_file_atomic(gltf_1k["url"], main_dst)
    for rel, info in gltf_1k.get("include", {}).items():
        download_file_atomic(info["url"], dst_dir / rel)
    size_kb = max(1, sum(p.stat().st_size for p in dst_dir.rglob("*") if p.is_file()) // 1024)
    return {
        "path": str(main_dst.relative_to(PUBLIC_DIR)).replace("\\", "/"),
        "category": category,
        "source": "polyhaven",
        "license": "CC0",
        "animations": [],
        "rigged": False,
        "hasSkins": False,
        "extensionsRequired": [],
        "extensionsUsed": [],
        "sizeKB": size_kb,
    }


def search_and_fetch_sketchfab(terms: list[str], slug: str, category: str, token: str, do_compress: bool) -> dict[str, Any] | None:
    query = urllib.parse.quote_plus(" ".join(terms[:2]))
    url = f"https://api.sketchfab.com/v3/search?type=models&downloadable=true&licenses=cc0,by,by-sa&q={query}"
    headers = {"Authorization": f"Token {token}"}
    res = http_get_json(url, headers=headers)
    results = res.get("results", [])
    if not results:
        return None
    uid = results[0]["uid"]
    dl_info = http_get_json(f"https://api.sketchfab.com/v3/models/{uid}/download", headers=headers)
    glb_meta = dl_info.get("glb") or dl_info.get("gltf")
    if not glb_meta or not glb_meta.get("url"):
        return None

    dst_dir = MODELS_DIR / slug
    dst_dir.mkdir(parents=True, exist_ok=True)
    dl_url = glb_meta["url"]
    if ".zip" in dl_url.lower() or dl_info.get("glb") is None:
        zip_path = dst_dir / f"{slug}.zip"
        download_file_atomic(dl_url, zip_path)
        with zipfile.ZipFile(zip_path) as zf:
            zf.extractall(dst_dir)
        zip_path.unlink(missing_ok=True)
        glbs = list(dst_dir.rglob("*.glb")) or list(dst_dir.rglob("*.gltf"))
        if not glbs:
            return None
        model_file = glbs[0]
    else:
        model_file = dst_dir / f"{slug}.glb"
        download_file_atomic(dl_url, model_file)

    if model_file.suffix.lower() == ".glb":
        normalize_glb_pivot(model_file, TARGET_HEIGHT_BY_CATEGORY.get(category, 1.0))
        if do_compress:
            compress_glb_draco_ktx2(model_file)

    size_kb = max(1, model_file.stat().st_size // 1024)
    return {
        "path": str(model_file.relative_to(PUBLIC_DIR)).replace("\\", "/"),
        "category": category,
        "source": "sketchfab",
        "license": "CC",
        "animations": [],
        "rigged": False,
        "hasSkins": False,
        "extensionsRequired": ["KHR_draco_mesh_compression"] if do_compress else [],
        "extensionsUsed": [],
        "sizeKB": size_kb,
    }


def collect_requirements(preset_name: str, scenario_path: Path | None) -> list[tuple[str, str, str | None, list[str]]]:
    reqs: list[tuple[str, str, str | None, list[str]]] = []
    seen: set[tuple[str, str]] = set()

    if scenario_path:
        data = json.loads(scenario_path.read_text(encoding="utf-8"))
        presets_to_scan = [data] if "assets" in data else list(data.get("presets", {}).values())
    else:
        all_data = json.loads(PRESETS_PATH.read_text(encoding="utf-8"))
        presets = all_data.get("presets", {})
        if preset_name == "all":
            presets_to_scan = list(presets.values())
        else:
            if preset_name not in presets:
                raise SystemExit(f"Unknown preset '{preset_name}'. Valid: {', '.join(presets.keys())}")
            presets_to_scan = [presets[preset_name]]

    for preset in presets_to_scan:
        assets = preset.get("assets", {})
        for category, items in assets.items():
            if not isinstance(items, list):
                continue
            for entry in items:
                if isinstance(entry, str):
                    arch, cat_key, terms = entry, None, [entry.replace("_", " ")]
                else:
                    arch = entry.get("archetype", "unknown")
                    cat_key = entry.get("catalogKey")
                    terms = entry.get("searchTerms", [arch.replace("_", " ")])
                sig = (category, cat_key or arch)
                if sig in seen:
                    continue
                seen.add(sig)
                reqs.append((category, arch, cat_key, terms))
    return reqs


SMART_ALIAS_MAP: dict[str, str] = {
    "mug": "coffee_mug",
    "coffee_mug": "coffee_mug",
    "laptop": "classic_laptop",
    "barrel": "Barrel_01",
    "crates": "Barrel_01",
    "lantern": "lantern_khronos",
    "bush": "shrub_01",
    "bushes": "shrub_01",
    "fern": "fern_02",
    "leafy_tree": "pachira_aquatica_01",
    "palm_tree": "pachira_aquatica_01",
    "modern_sofa": "Sofa_01",
    "cafe_chair": "GreenChair_01",
    "antique_table": "CoffeeTable_01",
    "bookshelf": "wooden_bookshelf_worn",
    "bench": "painted_wooden_bench",
    "modern_car": "ferrari",
    "classic_car": "car_concept",
    "motorcycle": "carbon_bike",
    "airplane": "aerobatic_plane",
    "spaceship": "primary_ion_drive",
    "military_soldier": "soldier",
    "astronaut_eva": "nasa_astronaut",
}


def fuzzy_catalog_match(cat_key: str | None, arch: str, models: dict[str, Any]) -> str | None:
    if cat_key and cat_key in models:
        return cat_key
    if arch in models:
        return arch
    low_arch = arch.lower()
    if low_arch in SMART_ALIAS_MAP and SMART_ALIAS_MAP[low_arch] in models:
        return SMART_ALIAS_MAP[low_arch]
    # Strict whole-token exact equality only (no 'car' in 'carriage', 'phone' in 'megaphone', 'school' in 'SchoolChair'!)
    arch_tokens = {t for t in re.split(r"[^a-z0-9]+", low_arch) if len(t) >= 4}
    skip_generic = {"modern", "wall", "ship", "deck", "tree", "house", "chair", "table", "school", "light", "lamp", "wooden", "metal", "stone", "gold", "iron", "royal", "ancient"}
    arch_specific = arch_tokens - skip_generic
    if not arch_specific:
        return None
    for mk in models:
        mk_tokens = {t for t in re.split(r"[^a-z0-9]+", mk.lower()) if len(t) >= 4}
        if arch_specific == mk_tokens:
            return mk
    return None


def main() -> None:
    ap = argparse.ArgumentParser(description="Studio v8.7 Universal 9-Category + On-Demand High-Poly GLB Asset Auto-Fetcher")
    ap.add_argument("--preset", default="all", help="Preset ID from src/data/universal_presets.json or 'all'")
    ap.add_argument("--scenario", type=Path, help="Optional custom story scenario JSON path")
    ap.add_argument("--fetch-query", dest="fetch_query", help="On-demand search query for ANY brand-new 3D asset (e.g. 'vintage steam locomotive', 'medieval catapult', 'microscope') via Poly Haven + Sketchfab API!")
    ap.add_argument("--category", default="props", choices=list(TARGET_HEIGHT_BY_CATEGORY.keys()), help="Category for --fetch-query target scale normalization")
    ap.add_argument("--slug", help="Optional catalog key slug for --fetch-query (auto-generated from query if omitted)")
    ap.add_argument("--dry-run", action="store_true", help="Inspect gaps against catalog.json without downloading")
    ap.add_argument("--fetch", action="store_true", help="Download missing CC0/CC assets and register to catalog.json")
    ap.add_argument("--limit", type=int, default=6, help="Max missing assets to download per run")
    ap.add_argument("--compress", action="store_true", help="Compress downloaded GLBs via gltf-transform (Draco + KTX2)")
    ap.add_argument("--sources", default="polyhaven,sketchfab", help="Comma-separated source priority")
    args = ap.parse_args()

    dotenv = load_dotenv(ENV_PATH)
    sf_token = os.environ.get("SKETCHFAB_API_TOKEN") or dotenv.get("SKETCHFAB_API_TOKEN", "")
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    models: dict[str, Any] = catalog.setdefault("models", {})

    # Studio v8.7 On-Demand Universal New-Asset Mode: fetch ANY brand-new 3D object/vehicle/building/world prop!
    if args.fetch_query:
        slug = args.slug or re.sub(r"[^a-z0-9_]+", "_", args.fetch_query.lower()).strip("_")
        existing = fuzzy_catalog_match(slug, slug, models)
        if existing:
            print(f"[CACHED] '{args.fetch_query}' already available as catalog:{existing} ({models[existing]['path']})")
            return
        terms = [args.fetch_query]
        sources = [s.strip().lower() for s in args.sources.split(",") if s.strip()]
        ph_cache: dict[str, Any] = {}
        rec = None
        if "polyhaven" in sources:
            try:
                ph_id = search_polyhaven_models(terms, ph_cache)
                if ph_id:
                    rec = fetch_polyhaven_model(ph_id, args.category)
                    models[slug] = rec
                    print(f"[FETCHED PolyHaven] {slug} ({ph_id}) -> {rec['path']}")
            except Exception as exc:
                print(f"[WARN PolyHaven] {args.fetch_query}: {exc}")
        if rec is None and "sketchfab" in sources and sf_token:
            try:
                rec = search_and_fetch_sketchfab(terms, slug, args.category, sf_token, args.compress)
                if rec:
                    models[slug] = rec
                    print(f"[FETCHED Sketchfab] {slug} -> {rec['path']}")
            except Exception as exc:
                print(f"[WARN Sketchfab] {args.fetch_query}: {exc}")
        if rec:
            tmp = CATALOG_PATH.with_suffix(".tmp")
            tmp.write_text(json.dumps(catalog, indent=2) + "\n", encoding="utf-8")
            tmp.replace(CATALOG_PATH)
            print(f"Registered new high-poly GLB '{slug}' in {CATALOG_PATH} (total={len(models)} models).")
        else:
            print(f"[FALLBACK] No downloadable CC GLB matched '{args.fetch_query}' — build with beveled 2K PBR MasterCraftModels.")
        return

    reqs = collect_requirements(args.preset, args.scenario)

    print(f"=== UNIVERSAL 9-CATEGORY ASSET AUDIT (preset={args.preset}, total_items={len(reqs)}) ===")
    cached_hits = 0
    missing: list[tuple[str, str, list[str]]] = []
    for cat, arch, cat_key, terms in reqs:
        key_match = fuzzy_catalog_match(cat_key, arch, models)
        if key_match:
            cached_hits += 1
            print(f"  [CACHED]    {cat:<10} | {arch:<22} -> catalog:{key_match}")
        else:
            missing.append((cat, arch, terms))
            print(f"  [FALLBACK]  {cat:<10} | {arch:<22} -> query={terms} (painted beveled PBR ready)")

    print(f"\nSummary: cached={cached_hits}, procedural_or_missing={len(missing)}, total_catalog_models={len(models)}")
    if not sf_token:
        print("[INFO] SKETCHFAB_API_TOKEN not set in .env — Sketchfab API lookup skipped (Poly Haven + procedural active).")

    if args.dry_run or not args.fetch or len(missing) == 0:
        return

    sources = [s.strip().lower() for s in args.sources.split(",") if s.strip()]
    ph_cache: dict[str, Any] = {}
    fetched = 0

    for cat, arch, terms in missing:
        if fetched >= args.limit:
            break
        rec = None
        if "polyhaven" in sources and cat in ("buildings", "flora", "furniture", "props", "biome"):
            try:
                ph_id = search_polyhaven_models(terms, ph_cache)
                if ph_id and ph_id not in models:
                    rec = fetch_polyhaven_model(ph_id, cat)
                    models[ph_id] = rec
                    print(f"[FETCHED PolyHaven] {ph_id} -> {rec['path']}")
            except Exception as exc:
                print(f"[WARN PolyHaven] {arch}: {exc}")

        if rec is None and "sketchfab" in sources and sf_token:
            try:
                slug = re.sub(r"[^a-z0-9_]+", "_", arch.lower())
                rec = search_and_fetch_sketchfab(terms, slug, cat, sf_token, args.compress)
                if rec:
                    models[slug] = rec
                    print(f"[FETCHED Sketchfab] {slug} -> {rec['path']}")
            except Exception as exc:
                print(f"[WARN Sketchfab] {arch}: {exc}")

        if rec:
            fetched += 1

    if fetched > 0:
        tmp = CATALOG_PATH.with_suffix(".tmp")
        tmp.write_text(json.dumps(catalog, indent=2) + "\n", encoding="utf-8")
        tmp.replace(CATALOG_PATH)
        print(f"Updated {CATALOG_PATH} (+{fetched} models, total={len(models)}).")
    else:
        print("No new models downloaded; catalog.json left unchanged.")


if __name__ == "__main__":
    main()
