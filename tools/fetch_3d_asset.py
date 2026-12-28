#!/usr/bin/env python3
"""
Multi-source high-detail CC0/open 3D asset fetcher & catalog indexer for RicksClips Studio v5.
Sources:
  - Poly Haven API (--polyhaven <id>, --polyhaven-hdr <id>)
  - ambientCG 1K PBR API (--ambientcg <AssetId>)
  - Three.js official GLBs (--three <relpath> --name <key>)
  - Khronos glTF-Sample-Assets (--khronos <ModelName>)
  - BabylonJS Assets (--babylon <relpath> --name <key>)
  - Direct GLB/GLTF URL (--url <url> --name <key>)
  - Full Studio v5 6-pillar world pack (--sync-world)
"""
from __future__ import annotations

import argparse
import io
import json
import shutil
import socket
import struct
import subprocess
import urllib.parse
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

socket.setdefaulttimeout(25)

STUDIO = Path(__file__).resolve().parent.parent
PUBLIC_DIR = STUDIO / "public"
ASSETS_ROOT = PUBLIC_DIR / "game_assets"
MODELS_DIR = ASSETS_ROOT / "models"
MESHES_DIR = ASSETS_ROOT / "meshes"
CHARS_DIR = ASSETS_ROOT / "characters"
TEX_DIR = ASSETS_ROOT / "textures"
SKY_DIR = PUBLIC_DIR / "sky"
MANIFEST_PATH = ASSETS_ROOT / "manifest.json"
CATALOG_PATH = ASSETS_ROOT / "catalog.json"

THREE_LIBS = STUDIO / "node_modules" / "three" / "examples" / "jsm" / "libs"
DRACO_SRC = THREE_LIBS / "draco" / "gltf"
DRACO_DST = PUBLIC_DIR / "draco"
BASIS_SRC = THREE_LIBS / "basis"
BASIS_DST = PUBLIC_DIR / "basis"

UA = {"User-Agent": "RicksClipsStudio/5.0"}

V4_LEGACY_POLYHAVEN = [
    "tree_small_02",
    "planter_box_01",
    "metal_trash_can",
    "water_manhole_cover",
    "modular_street_seating",
    "outdoor_table_chair_set_01",
    "standing_chalkboard_01",
    "old_tyre",
    "rusted_wheel_rim_01",
    "concrete_road_barrier_02",
]

WORLD_POLYHAVEN: dict[str, list[str]] = {
    "nature": [
        "jacaranda_tree",
        "pine_tree_01",
        "shrub_01",
        "shrub_02",
        "fern_02",
        "pachira_aquatica_01",
    ],
    "urban": [
        "horse_statue_01",
        "marble_bust_01",
        "street_lamp_02",
        "modular_chainlink_fence",
        "wooden_picnic_table",
    ],
    "interior": [
        "Sofa_01",
        "ArmChair_01",
        "CoffeeTable_01",
        "Television_01",
        "wooden_bookshelf_worn",
    ],
    "props": [
        "industrial_microscope",
        "Megaphone_01",
    ],
}

WORLD_POLYHAVEN_HDRIS = [
    "canary_wharf",
    "shanghai_bund",
    "neon_photostudio",
    "modern_evening_street",
    "hangar_interior",
    "events_hall_interior",
    "poly_haven_studio",
]

WORLD_AMBIENTCG = [
    "Facade021A",
    "Facade024A",
    "Facade023A",
    "Metal049A",
    "Metal064",
    "CorrugatedSteel009",
    "SolarPanel003",
    "Fabric004",
    "Marble012",
    "Onyx015",
    "PavingStones153",
    "Tiles141",
    "Grass005",
    "Asphalt033",
]

WORLD_THREE: dict[str, tuple[str, str]] = {
    "space_ship_hallway": ("environment", "space_ship_hallway.glb"),
    "littlest_tokyo": ("environment", "LittlestTokyo.glb"),
    "primary_ion_drive": ("scifi", "PrimaryIonDrive.glb"),
    "carbon_bike": ("vehicles", "CarbonFrameBike.glb"),
    "espresso_machine": ("interior", "coffeemat.glb"),
    "sheen_chair": ("interior", "SheenChair.glb"),
    "iridescence_lamp": ("interior", "IridescenceLamp.glb"),
    "coffee_mug": ("props", "coffeeMug.glb"),
    "robot_expressive": ("characters", "RobotExpressive/RobotExpressive.glb"),
    "xbot": ("characters", "Xbot.glb"),
    "soldier": ("characters", "Soldier.glb"),
    "flamingo": ("characters", "Flamingo.glb"),
    "parrot": ("characters", "Parrot.glb"),
}

WORLD_KHRONOS: dict[str, tuple[str, str]] = {
    "car_concept": ("vehicles", "CarConcept"),
    "milk_truck": ("vehicles", "CesiumMilkTruck"),
    "damaged_helmet": ("scifi", "DamagedHelmet"),
    "glam_velvet_sofa": ("interior", "GlamVelvetSofa"),
    "glass_vase_flowers": ("props", "GlassVaseFlowers"),
    "fox": ("characters", "Fox"),
}

WORLD_BABYLON: dict[str, tuple[str, str]] = {
    "aerobatic_plane": ("vehicles", "aerobatic_plane.glb"),
    "exploding_barrel": ("scifi", "ExplodingBarrel.glb"),
    "mini_bar": ("interior", "miniBar2.glb"),
    "traffic_cone": ("urban", "TrafficCone/TrafficCone.gltf"),
}

WORLD_THREE_V6: dict[str, tuple[str, str]] = {
    "michelle": ("characters", "Michelle.glb"),
    "rpm_avatar": ("characters", "readyplayer.me.glb"),
    "kira": ("characters", "kira.glb"),
    "nemetona": ("characters", "nemetona.glb"),
    "stork": ("characters", "Stork.glb"),
    "horse": ("characters", "Horse.glb"),
    "boombox_three": ("props", "BoomBox.glb"),
    "steampunk_camera": ("props", "steampunk_camera.glb"),
    "gears": ("props", "gears.glb"),
    "rolex": ("props", "rolex.glb"),
    "tennyson_bust": ("props", "tennyson-bust.glb"),
    "dragon_glass": ("props", "DragonAttenuation.glb"),
    "barn_lamp": ("interior", "AnisotropyBarnLamp.glb"),
}

WORLD_KHRONOS_V6: dict[str, tuple[str, str]] = {
    "virtual_city": ("environment", "VirtualCity"),
    "brainstem": ("characters", "BrainStem"),
    "cesium_man": ("characters", "CesiumMan"),
    "scifi_helmet": ("scifi", "SciFiHelmet"),
    "flight_helmet": ("scifi", "FlightHelmet"),
    "commercial_fridge": ("interior", "CommercialRefrigerator"),
    "wood_leather_sofa": ("interior", "SheenWoodLeatherSofa"),
    "damask_chair": ("interior", "ChairDamaskPurplegold"),
    "punctual_lamp": ("interior", "LightsPunctualLamp"),
    "stained_glass_lamp": ("interior", "StainedGlassLamp"),
    "silk_pouf": ("interior", "SpecularSilkPouf"),
    "transmission_plant": ("interior", "DiffuseTransmissionPlant"),
    "chess_luxury": ("interior", "ABeautifulGame"),
    "watch_chrono": ("props", "ChronographWatch"),
    "antique_camera": ("props", "AntiqueCamera"),
    "lantern_khronos": ("props", "Lantern"),
    "water_bottle": ("props", "WaterBottle"),
}

WORLD_BABYLON_V6: dict[str, tuple[str, str]] = {
    "hv_girl": ("characters", "HVGirl.glb"),
    "alien": ("characters", "alien.glb"),
    "yeti": ("characters", "YetiSmall.glb"),
    "elf": ("characters", "Elf/Elf_allAnimations.gltf"),
    "car_babylon": ("vehicles", "car.glb"),
    "highpoly_plane": ("vehicles", "highPolyPlane.glb"),
    "hex_tile": ("scifi", "hexTile.glb"),
    "carbon_wheel": ("scifi", "CarbonFiberWheel.glb"),
    "house_scene": ("environment", "house_scene.glb"),
    "both_houses": ("environment", "both_houses_scene.glb"),
    "mod_bldg_straight": ("environment", "Buildings/straight.glb"),
    "mod_bldg_corner": ("environment", "Buildings/corner.glb"),
    "mod_bldg_window": ("environment", "Buildings/window.glb"),
    "mod_bldg_window2": ("environment", "Buildings/window2.glb"),
}

WORLD_NASA_V6: dict[str, tuple[str, str, str]] = {
    "nasa_astronaut": ("characters", "Astronaut", "Astronaut.glb"),
    "mars_ingenuity": ("scifi", "Ingenuity Mars Helicopter", "Ingenuity Mars Helicopter.glb"),
    "hubble": ("scifi", "Hubble Space Telescope (A)", "Hubble Space Telescope (A).glb"),
    "jwst": ("scifi", "James Webb Space Telescope (A)", "James Webb Space Telescope (A).glb"),
    "apollo_lander": ("scifi", "Apollo Lunar Module", "Apollo Lunar Module.glb"),
    "nasa_base_station": ("scifi", "Base Station", "Base Station.glb"),
}

WORLD_POLYHAVEN_V6: dict[str, list[str]] = {
    "props": [
        "classic_laptop",
        "clipboard",
        "gamepad",
        "gaming_console",
        "circuit_board",
        "chemistry_set",
        "Camera_01",
        "alarm_clock_01",
        "wall_clock",
        "vintage_video_camera",
        "tool_cart",
        "chess_set",
        "adjustable_wrench",
        "crowbar_01",
        "binoculars",
        "signal_flashlight",
    ],
    "urban": [
        "flood_lights",
        "security_camera_02",
        "security_light",
        "portable_generator",
        "portable_searchlight",
        "planter_box_02",
        "planter_box_03",
        "plastic_crate_01",
        "plastic_crate_02",
        "wooden_crate_01",
        "wheelchair_01",
        "covered_car",
        "bronze_whale_statue",
        "bronze_shark_statue",
        "concrete_cat_statue",
    ],
    "interior": [
        "BarberShopChair_01",
        "SchoolChair_01",
        "SchoolDesk_01",
        "dining_chair_02",
        "dining_table",
        "coffee_table_round_01",
        "bar_chair_round_01",
        "drawer_cabinet",
        "Shelf_01",
        "Ottoman_01",
        "electric_stove",
        "sofa_02",
        "sofa_03",
        "steel_frame_shelves_02",
        "side_table_01",
        "standing_picture_frame_01",
        "Chandelier_01",
        "projector_screen",
        "ceiling_fan",
        "caged_hanging_light",
        "vintage_microwave",
    ],
    "nature": [
        "fir_sapling",
        "anthurium_botany_01",
        "calathea_orbifolia_01",
        "potted_plant_01",
        "potted_plant_04",
        "wild_rooibos_bush",
    ],
}

WORLD_AMBIENTCG_V6 = [
    "Facade022A",
    "Facade025A",
    "Facade025B",
    "Facade021B",
    "Facade024B",
    "Road012A",
    "Road007",
    "Asphalt031",
    "Concrete042A",
    "Concrete048",
    "Tiles143",
    "Tiles140",
    "Tiles107",
    "Onyx013",
    "Marble016",
    "Travertine009",
    "Leather037",
    "Plastic013A",
]

WORLD_POLYHAVEN_HDRIS_V6 = [
    "comfy_cafe",
    "cinema_lobby",
    "dresden_station_night",
    "hotel_rooftop_balcony",
    "homecoming_center_rooftop",
    "dikhololo_night",
    "industrial_sunset_02_puresky",
    "concrete_tunnel_02",
    "garage",
    "colorful_studio",
]


def http_get_json(url: str) -> dict:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=25) as resp:
        return json.loads(resp.read().decode("utf-8"))


def download_file(url: str, dest: Path, max_mb: float | None = 28, timeout_sec: int = 180) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 0:
        return dest
    tmp = dest.with_suffix(dest.suffix + ".part")
    curl = shutil.which("curl.exe")
    if curl:
        cmd = [
            curl, "-sSL", "--fail", "--ssl-no-revoke",
            "--connect-timeout", "15",
            "--max-time", str(timeout_sec),
            "--retry", "1",
            "-A", UA["User-Agent"],
        ]
        if max_mb is not None:
            cmd.extend(["--max-filesize", str(int(max_mb * 1024 * 1024))])
        cmd.extend(["-o", str(tmp), url])
        try:
            proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout_sec + 20)
            if proc.returncode == 0 and tmp.exists() and tmp.stat().st_size > 0:
                tmp.replace(dest)
                return dest
            err = (proc.stderr or f"curl rc={proc.returncode}").strip()
        except Exception as exc:
            err = str(exc)
        if tmp.exists():
            tmp.unlink(missing_ok=True)
        raise RuntimeError(f"download failed ({url}): {err}")

    for attempt in range(2):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=25) as resp:
                data = resp.read()
            if max_mb is not None and len(data) > int(max_mb * 1024 * 1024):
                raise RuntimeError(f"skipped >{max_mb}MB: {url}")
            tmp.write_bytes(data)
            tmp.replace(dest)
            return dest
        except Exception:
            if tmp.exists():
                tmp.unlink(missing_ok=True)
            if attempt == 1:
                raise
    return dest


def copy_decoders() -> None:
    DRACO_DST.mkdir(parents=True, exist_ok=True)
    for fname in ("draco_decoder.js", "draco_decoder.wasm", "draco_wasm_wrapper.js"):
        src = DRACO_SRC / fname
        if src.exists():
            dst = DRACO_DST / fname
            if not dst.exists() or dst.stat().st_size != src.stat().st_size:
                shutil.copy2(src, dst)
    BASIS_DST.mkdir(parents=True, exist_ok=True)
    for fname in ("basis_transcoder.js", "basis_transcoder.wasm"):
        src = BASIS_SRC / fname
        if src.exists():
            dst = BASIS_DST / fname
            if not dst.exists() or dst.stat().st_size != src.stat().st_size:
                shutil.copy2(src, dst)


def target_dir_for(category: str, key: str, legacy_root: bool = False) -> Path:
    if legacy_root:
        return MODELS_DIR / key
    if category == "characters":
        return CHARS_DIR / key
    return MESHES_DIR / category / key


def rel_from_public(path: Path) -> str:
    return path.relative_to(PUBLIC_DIR).as_posix()


def inspect_gltf_meta(model_path: Path) -> dict:
    doc: dict = {}
    try:
        if model_path.suffix.lower() == ".glb":
            raw = model_path.read_bytes()
            if len(raw) >= 20 and raw[:4] == b"glTF":
                chunk_len, chunk_type = struct.unpack("<II", raw[12:20])
                if chunk_type == 0x4E4F534A:  # JSON
                    doc = json.loads(raw[20 : 20 + chunk_len].decode("utf-8"))
        elif model_path.suffix.lower() == ".gltf":
            doc = json.loads(model_path.read_text(encoding="utf-8"))
    except Exception:
        pass
    anims = [a.get("name") or f"clip_{i}" for i, a in enumerate(doc.get("animations") or [])]
    has_skins = bool(doc.get("skins"))
    ext_req = list(doc.get("extensionsRequired") or [])
    ext_used = list(doc.get("extensionsUsed") or [])
    total_bytes = sum(f.stat().st_size for f in model_path.parent.rglob("*") if f.is_file())
    return {
        "animations": anims,
        "rigged": has_skins or len(anims) > 0,
        "hasSkins": has_skins,
        "extensionsRequired": ext_req,
        "extensionsUsed": ext_used,
        "sizeKB": round(total_bytes / 1024),
    }


def fetch_polyhaven_model(
    model_id: str,
    category: str = "urban",
    res: str = "1k",
    legacy_root: bool = False,
    max_mb: float | None = 28,
) -> Path:
    out_dir = target_dir_for(category, model_id, legacy_root=legacy_root)
    existing = sorted(out_dir.glob("*.gltf")) if out_dir.is_dir() else []
    if existing and (out_dir / ".complete").exists():
        return existing[0]

    data = http_get_json(f"https://api.polyhaven.com/files/{model_id}")
    gltf_res = data.get("gltf", {})
    chosen = gltf_res.get(res) or gltf_res.get("1k") or next(iter(gltf_res.values()), None)
    if not chosen or "gltf" not in chosen:
        raise RuntimeError(f"Poly Haven '{model_id}' has no glTF entry")

    main_info = chosen["gltf"]
    limit_bytes = int(max_mb * 1024 * 1024) if max_mb is not None else None
    if limit_bytes and (main_info.get("size", 0) > limit_bytes):
        raise RuntimeError(f"skipped >{max_mb}MB: {model_id} gltf")
    main_url = main_info["url"]
    main_name = Path(urllib.parse.urlparse(main_url).path).name
    tasks: list[tuple[str, Path]] = [(main_url, out_dir / main_name)]

    for rel_path, info in (main_info.get("include") or {}).items():
        if isinstance(info, dict) and info.get("url"):
            if limit_bytes and (info.get("size", 0) > limit_bytes):
                raise RuntimeError(f"skipped >{max_mb}MB: {model_id}/{rel_path} ({round(info.get('size',0)/1e6,1)}MB)")
            tasks.append((info["url"], out_dir / rel_path))

    with ThreadPoolExecutor(max_workers=2) as pool:
        futs = [pool.submit(download_file, u, d, max_mb) for u, d in tasks]
        for fut in as_completed(futs):
            fut.result()

    (out_dir / ".complete").write_text("ok", encoding="utf-8")
    return out_dir / main_name


def fetch_nasa_model(key: str, folder: str, filename: str, category: str = "scifi") -> Path:
    url = f"https://raw.githubusercontent.com/nasa/NASA-3D-Resources/master/3D%20Models/{urllib.parse.quote(folder)}/{urllib.parse.quote(filename)}"
    return fetch_direct_glb(key, url, category=category)


def fetch_polyhaven_hdr(hdr_id: str) -> Path:
    dest = SKY_DIR / f"{hdr_id}_2k.hdr"
    url = f"https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/{hdr_id}_2k.hdr"
    return download_file(url, dest)


def fetch_direct_glb(key: str, url: str, category: str = "props", legacy_root: bool = False) -> Path:
    fname = Path(urllib.parse.urlparse(url).path).name or f"{key}.glb"
    out_dir = target_dir_for(category, key, legacy_root=legacy_root)
    return download_file(url, out_dir / fname)


def fetch_babylon_asset(key: str, relpath: str, category: str) -> Path:
    base_raw = "https://raw.githubusercontent.com/BabylonJS/Assets/master/meshes/"
    url = base_raw + relpath
    out_dir = target_dir_for(category, key)
    if relpath.lower().endswith(".glb"):
        res = fetch_direct_glb(key, url, category=category)
        (out_dir / ".complete").write_text("ok", encoding="utf-8")
        return res
    main_name = Path(relpath).name
    gltf_path = download_file(url, out_dir / main_name)
    rel_folder = str(Path(relpath).parent).replace("\\", "/")
    doc = json.loads(gltf_path.read_text(encoding="utf-8"))
    deps: list[str] = []
    for buf in doc.get("buffers", []):
        uri = buf.get("uri", "")
        if uri and not uri.startswith("data:"):
            deps.append(uri)
    for img in doc.get("images", []):
        uri = img.get("uri", "")
        if uri and not uri.startswith("data:"):
            deps.append(uri)
    with ThreadPoolExecutor(max_workers=2) as pool:
        futs = [pool.submit(download_file, f"{base_raw}{rel_folder}/{uri}", out_dir / uri) for uri in deps]
        for fut in as_completed(futs):
            fut.result()
    (out_dir / ".complete").write_text("ok", encoding="utf-8")
    return gltf_path


def fetch_khronos_model(key: str, model_name: str, category: str = "props", max_mb: float | None = 28) -> Path:
    out_dir = target_dir_for(category, key)
    if (out_dir / ".complete").exists():
        found = sorted(list(out_dir.glob("*.glb")) + list(out_dir.glob("*.gltf")))
        if found:
            return found[0]
    base = f"https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/{model_name}"
    url_glb = f"{base}/glTF-Binary/{model_name}.glb"
    try:
        res = fetch_direct_glb(key, url_glb, category=category)
        (out_dir / ".complete").write_text("ok", encoding="utf-8")
        return res
    except Exception:
        gltf_path = download_file(f"{base}/glTF/{model_name}.gltf", out_dir / f"{model_name}.gltf", max_mb=max_mb)
        doc = json.loads(gltf_path.read_text(encoding="utf-8"))
        deps: list[str] = []
        for arr in (doc.get("buffers", []), doc.get("images", [])):
            for item in arr:
                uri = item.get("uri", "")
                if uri and not uri.startswith("data:"):
                    deps.append(uri)
        with ThreadPoolExecutor(max_workers=2) as pool:
            futs = [pool.submit(download_file, f"{base}/glTF/{urllib.parse.quote(uri)}", out_dir / uri, max_mb) for uri in deps]
            for fut in as_completed(futs):
                fut.result()
        (out_dir / ".complete").write_text("ok", encoding="utf-8")
        return gltf_path


def fetch_polyhaven_texture(tex_id: str, res: str = "2k", force: bool = False) -> dict[str, str]:
    out_dir = TEX_DIR / tex_id
    complete = out_dir / ".complete"
    if complete.exists() and not force and complete.read_text(encoding="utf-8").strip() == f"ok:{res}:ao":
        entry: dict[str, str] = {}
        for ch in ("diff", "nor", "rough", "ao"):
            p = out_dir / f"{ch}.jpg"
            if p.exists():
                entry[ch] = rel_from_public(p)
        if entry:
            return entry

    if force and out_dir.exists():
        for fn in ("diff.jpg", "nor.jpg", "rough.jpg", "ao.jpg", "metal.jpg", "emissive.jpg", ".complete"):
            (out_dir / fn).unlink(missing_ok=True)

    data = http_get_json(f"https://api.polyhaven.com/files/{tex_id}")
    out_dir.mkdir(parents=True, exist_ok=True)
    entry = {}
    tasks: list[tuple[str, str, Path]] = []
    for ph_key, ch in (("Diffuse", "diff"), ("nor_gl", "nor"), ("Rough", "rough"), ("AO", "ao")):
        by_res = data.get(ph_key) or {}
        chosen = by_res.get(res) or by_res.get("1k")
        if not isinstance(chosen, dict):
            continue
        fmt = chosen.get("jpg") or next(iter(chosen.values()), None)
        if isinstance(fmt, dict) and fmt.get("url"):
            tasks.append((ch, fmt["url"], out_dir / f"{ch}.jpg"))

    if not tasks:
        raise RuntimeError(f"Poly Haven texture '{tex_id}' has no JPG maps")

    with ThreadPoolExecutor(max_workers=2) as pool:
        futs = {pool.submit(download_file, url, dst, 40, 240): (ch, dst) for ch, url, dst in tasks}
        for fut in as_completed(futs):
            ch, dst = futs[fut]
            fut.result()
            entry[ch] = rel_from_public(dst)

    complete.write_text(f"ok:{res}:ao", encoding="utf-8")
    return entry


def fetch_ambientcg_material(asset_id: str, res: str = "1K", force: bool = False) -> dict[str, str]:
    out_dir = TEX_DIR / asset_id
    complete = out_dir / ".complete"
    if complete.exists() and not force:
        entry: dict[str, str] = {}
        for ch in ("diff", "nor", "rough", "metal", "ao", "emissive"):
            p = out_dir / f"{ch}.jpg"
            if p.exists():
                entry[ch] = rel_from_public(p)
        if entry:
            return entry

    if force and out_dir.exists():
        for fn in ("diff.jpg", "nor.jpg", "rough.jpg", "metal.jpg", "ao.jpg", "emissive.jpg", ".complete"):
            (out_dir / fn).unlink(missing_ok=True)

    api = f"https://ambientcg.com/api/v2/full_json?id={asset_id}&include=downloadData"
    data = http_get_json(api)
    assets = data.get("foundAssets") or []
    if not assets:
        raise RuntimeError(f"ambientCG asset not found: {asset_id}")
    dl_cats = assets[0].get("downloadFolders", {}).get("default", {}).get("downloadFiletypeCategories", {})
    zip_info = dl_cats.get("zip", {}).get("downloads", [])
    chosen = (
        next((z for z in zip_info if f"{res}-JPG" in (z.get("attribute") or "")), None)
        or next((z for z in zip_info if "1K-JPG" in (z.get("attribute") or "")), None)
        or (zip_info[0] if zip_info else None)
    )
    if not chosen:
        raise RuntimeError(f"ambientCG '{asset_id}' has no downloadable JPG zip")

    zip_tmp = out_dir / f"{asset_id}.zip"
    download_file(chosen["downloadLink"], zip_tmp, max_mb=60, timeout_sec=300)
    zbytes = zip_tmp.read_bytes()
    zip_tmp.unlink(missing_ok=True)
    out_dir.mkdir(parents=True, exist_ok=True)
    entry = {}
    with zipfile.ZipFile(io.BytesIO(zbytes)) as zf:
        for member in zf.namelist():
            low = member.lower()
            if "_color." in low:
                (out_dir / "diff.jpg").write_bytes(zf.read(member))
                entry["diff"] = rel_from_public(out_dir / "diff.jpg")
            elif "_normalgl." in low:
                (out_dir / "nor.jpg").write_bytes(zf.read(member))
                entry["nor"] = rel_from_public(out_dir / "nor.jpg")
            elif "_roughness." in low:
                (out_dir / "rough.jpg").write_bytes(zf.read(member))
                entry["rough"] = rel_from_public(out_dir / "rough.jpg")
            elif "_metalness." in low:
                (out_dir / "metal.jpg").write_bytes(zf.read(member))
                entry["metal"] = rel_from_public(out_dir / "metal.jpg")
            elif "_ambientocclusion." in low or "_ao." in low:
                (out_dir / "ao.jpg").write_bytes(zf.read(member))
                entry["ao"] = rel_from_public(out_dir / "ao.jpg")
            elif "_emission." in low or "_emissive." in low:
                (out_dir / "emissive.jpg").write_bytes(zf.read(member))
                entry["emissive"] = rel_from_public(out_dir / "emissive.jpg")
    complete.write_text(f"ok:{res}", encoding="utf-8")
    return entry


def infer_v4_meta(key: str, rel_path: str) -> tuple[str, str]:
    src = "threejs" if key == "ferrari" else "polyhaven"
    if key == "ferrari":
        cat = "vehicles"
    elif "tree" in key or "plant" in key:
        cat = "nature"
    elif any(k in key for k in ("desk", "chair", "lamp", "book", "shelves", "extinguisher")):
        cat = "interior"
    elif any(k in key for k in ("tyre", "rim", "wrench")):
        cat = "props"
    else:
        cat = "urban"
    return cat, src


def load_json_or(path: Path, default: dict) -> dict:
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return default


def rebuild_catalog_from_disk(extra_meta: dict[str, tuple[str, str, str]], failed: list[dict]) -> dict:
    manifest = load_json_or(MANIFEST_PATH, {"models": {}, "textures": {}, "missing": []})
    prev_catalog = load_json_or(CATALOG_PATH, {"models": {}})
    prev_models = prev_catalog.get("models") or {}
    catalog_models: dict[str, dict] = {}
    catalog_textures: dict[str, dict] = {}
    catalog_hdris: dict[str, dict] = {}

    # Index legacy models/ entries
    for k, rel in (manifest.get("models") or {}).items():
        p = PUBLIC_DIR / rel
        if not p.exists():
            continue
        cat, src = infer_v4_meta(k, rel)
        lic = "MIT" if src == "threejs" else "CC0"
        meta = inspect_gltf_meta(p)
        catalog_models[k] = {"path": rel, "category": cat, "source": src, "license": lic, **meta}

    # Index characters/ & meshes/<cat>/
    for base_dir in (CHARS_DIR, MESHES_DIR):
        if not base_dir.exists():
            continue
        for sub in sorted(base_dir.rglob("*")):
            if sub.is_file() and sub.suffix.lower() in (".glb", ".gltf"):
                key = sub.parent.name
                prev = prev_models.get(key) or {}
                default_cat = "characters" if base_dir == CHARS_DIR else sub.parent.parent.name
                cat, src, lic = extra_meta.get(
                    key,
                    (
                        prev.get("category", default_cat),
                        prev.get("source", "external"),
                        prev.get("license", "CC0"),
                    ),
                )
                # Guard incomplete .gltf folders missing .complete
                if sub.suffix.lower() == ".gltf" and src in ("polyhaven", "khronos", "babylonjs") and not (sub.parent / ".complete").exists():
                    continue
                rel = rel_from_public(sub)
                meta = inspect_gltf_meta(sub)
                catalog_models[key] = {"path": rel, "category": cat, "source": src, "license": lic, **meta}

    # Index textures
    if TEX_DIR.exists():
        for td in sorted(TEX_DIR.iterdir()):
            if not td.is_dir():
                continue
            maps: dict[str, str] = {}
            for ch in ("diff", "nor", "rough", "metal", "ao", "emissive"):
                f = td / f"{ch}.jpg"
                if f.exists():
                    maps[ch] = rel_from_public(f)
            if maps:
                src = "ambientcg" if td.name[0].isupper() else "polyhaven"
                catalog_textures[td.name] = {"source": src, "license": "CC0", "maps": maps}

    # Index HDRIs
    if SKY_DIR.exists():
        for hf in sorted(SKY_DIR.glob("*_2k.hdr")):
            key = hf.stem.removesuffix("_2k")
            catalog_hdris[key] = {
                "path": rel_from_public(hf),
                "source": "polyhaven",
                "license": "CC0",
                "sizeKB": round(hf.stat().st_size / 1024),
            }

    catalog = {
        "models": catalog_models,
        "textures": catalog_textures,
        "hdris": catalog_hdris,
        "failed": failed,
    }
    CATALOG_PATH.write_text(json.dumps(catalog, indent=2), encoding="utf-8")
    return catalog


def main() -> None:
    ap = argparse.ArgumentParser(description="Fetch multi-source non-low-poly 3D assets into public/game_assets/")
    ap.add_argument("--sync-studio", action="store_true", help="Copy decoders & fetch Studio v4 models")
    ap.add_argument("--sync-world", action="store_true", help="Copy decoders & fetch full Studio v5 6-pillar world assets")
    ap.add_argument("--sync-v6", action="store_true", help="Copy decoders & fetch Studio v6 ~150+ asset multi-world catalog")
    ap.add_argument("--sync-v6-hero", action="store_true", help="Fetch curated Studio v6 marquee assets cleanly (~80MB)")
    ap.add_argument("--sync-v6-detail", action="store_true", help="Fetch Studio v6.1 2K PBR surface textures & clutter GLBs")
    ap.add_argument("--sync-v6-textures", action="store_true", help="Fetch user-requested Studio v6 2K PBR texture pack with AO maps (Poly Haven + ambientCG)")
    ap.add_argument("--polyhaven", help="Fetch single Poly Haven 3D model id")
    ap.add_argument("--polyhaven-tex", help="Fetch single Poly Haven PBR texture set id")
    ap.add_argument("--polyhaven-hdr", help="Fetch single Poly Haven 2K HDRI id")
    ap.add_argument("--ambientcg", help="Fetch single ambientCG PBR material id")
    ap.add_argument("--tex-res", default="2k", help="Texture resolution for Poly Haven/ambientCG (1k/2k)")
    ap.add_argument("--three", help="Fetch Three.js official GLB relpath under examples/models/gltf/")
    ap.add_argument("--khronos", help="Fetch Khronos glTF-Sample-Assets model name")
    ap.add_argument("--babylon", help="Fetch BabylonJS Assets relpath under meshes/")
    ap.add_argument("--nasa", help="Fetch NASA-3D-Resources model as 'Folder/File.glb'")
    ap.add_argument("--url", help="Fetch direct GLB/GLTF URL")
    ap.add_argument("--name", help="Asset key name override")
    ap.add_argument("--category", default="props", help="Asset category folder")
    ap.add_argument("--res", default="1k", help="Poly Haven texture resolution (1k/2k)")
    args = ap.parse_args()

    copy_decoders()
    manifest = load_json_or(MANIFEST_PATH, {"models": {}, "textures": {}, "missing": []})
    models_legacy: dict = manifest.setdefault("models", {})
    textures_legacy: dict = manifest.setdefault("textures", {})
    extra_meta: dict[str, tuple[str, str, str]] = {}
    failed: list[dict] = []

    def try_run(label: str, fn):
        try:
            res = fn()
            print(f"OK   [{label}]", flush=True)
            return res
        except Exception as exc:
            print(f"WARN [{label}]: {exc}", flush=True)
            failed.append({"asset": label, "error": str(exc)})
            return None

    if args.sync_studio or args.sync_world:
        for mid in V4_LEGACY_POLYHAVEN:
            p = try_run(f"polyhaven:{mid}", lambda m=mid: fetch_polyhaven_model(m, res=args.res, legacy_root=True))
            if p:
                models_legacy[mid] = rel_from_public(p)
        p_fer = try_run("three:ferrari", lambda: fetch_direct_glb("ferrari", "https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/ferrari.glb", legacy_root=True))
        if p_fer:
            models_legacy["ferrari"] = rel_from_public(p_fer)

    if args.sync_world:
        world_jobs: list[tuple[str, object]] = []
        # 1. Poly Haven categorized models
        for cat, ids in WORLD_POLYHAVEN.items():
            for mid in ids:
                extra_meta[mid] = (cat, "polyhaven", "CC0")
                world_jobs.append((f"polyhaven:{mid}", lambda m=mid, c=cat: fetch_polyhaven_model(m, category=c, res=args.res)))

        # 2. Poly Haven 2K HDRIs
        for hid in WORLD_POLYHAVEN_HDRIS:
            world_jobs.append((f"polyhaven_hdr:{hid}", lambda h=hid: fetch_polyhaven_hdr(h)))

        # 3. ambientCG PBR texture sets
        for aid in WORLD_AMBIENTCG:
            world_jobs.append((f"ambientcg:{aid}", lambda a=aid: fetch_ambientcg_material(a)))

        # 4. Three.js official GLBs (mit/cc0)
        three_base = "https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/"
        for key, (cat, relp) in WORLD_THREE.items():
            extra_meta[key] = (cat, "threejs", "MIT/CC0")
            world_jobs.append((f"threejs:{key}", lambda k=key, c=cat, rp=relp: fetch_direct_glb(k, three_base + rp, category=c)))

        # 5. Khronos glTF-Sample-Assets
        for key, (cat, mname) in WORLD_KHRONOS.items():
            extra_meta[key] = (cat, "khronos", "CC0/CC-BY")
            world_jobs.append((f"khronos:{key}", lambda k=key, m=mname, c=cat: fetch_khronos_model(k, m, category=c)))

        # 6. BabylonJS Assets
        for key, (cat, relp) in WORLD_BABYLON.items():
            extra_meta[key] = (cat, "babylonjs", "CC0/Apache-2.0")
            world_jobs.append((f"babylonjs:{key}", lambda k=key, rp=relp, c=cat: fetch_babylon_asset(k, rp, category=c)))

        with ThreadPoolExecutor(max_workers=6) as pool:
            futs = [pool.submit(try_run, lbl, fn) for lbl, fn in world_jobs]
            for fut in as_completed(futs):
                fut.result()

    if args.sync_v6:
        # Preserve v5 metadata so existing downloaded assets stay accurately tagged
        for cat, ids in WORLD_POLYHAVEN.items():
            for mid in ids:
                extra_meta[mid] = (cat, "polyhaven", "CC0")
        for key, (cat, _rp) in WORLD_THREE.items():
            extra_meta[key] = (cat, "threejs", "MIT/CC0")
        for key, (cat, _mn) in WORLD_KHRONOS.items():
            extra_meta[key] = (cat, "khronos", "CC0/CC-BY")
        for key, (cat, _rp) in WORLD_BABYLON.items():
            extra_meta[key] = (cat, "babylonjs", "CC0/Apache-2.0")

        v6_jobs: list[tuple[str, object]] = []
        for hid in WORLD_POLYHAVEN_HDRIS_V6:
            v6_jobs.append((f"polyhaven_hdr:{hid}", lambda h=hid: fetch_polyhaven_hdr(h)))

        for key, (cat, folder, fname) in WORLD_NASA_V6.items():
            extra_meta[key] = (cat, "nasa", "CC0/PublicDomain")
            v6_jobs.append((f"nasa:{key}", lambda k=key, fl=folder, fn=fname, c=cat: fetch_nasa_model(k, fl, fn, category=c)))

        for key, (cat, relp) in WORLD_BABYLON_V6.items():
            extra_meta[key] = (cat, "babylonjs", "CC0/Apache-2.0")
            v6_jobs.append((f"babylonjs:{key}", lambda k=key, rp=relp, c=cat: fetch_babylon_asset(k, rp, category=c)))

        three_base = "https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/"
        for key, (cat, relp) in WORLD_THREE_V6.items():
            extra_meta[key] = (cat, "threejs", "MIT/CC0")
            v6_jobs.append((f"threejs:{key}", lambda k=key, c=cat, rp=relp: fetch_direct_glb(k, three_base + urllib.parse.quote(rp), category=c)))

        for aid in WORLD_AMBIENTCG_V6:
            v6_jobs.append((f"ambientcg:{aid}", lambda a=aid: fetch_ambientcg_material(a)))

        for cat, ids in WORLD_POLYHAVEN_V6.items():
            for mid in ids:
                extra_meta[mid] = (cat, "polyhaven", "CC0")
                v6_jobs.append((f"polyhaven:{mid}", lambda m=mid, c=cat: fetch_polyhaven_model(m, category=c, res=args.res, max_mb=28)))

        for key, (cat, mname) in WORLD_KHRONOS_V6.items():
            extra_meta[key] = (cat, "khronos", "CC0/CC-BY")
            v6_jobs.append((f"khronos:{key}", lambda k=key, m=mname, c=cat: fetch_khronos_model(k, m, category=c)))

        with ThreadPoolExecutor(max_workers=2) as pool:
            futs = [pool.submit(try_run, lbl, fn) for lbl, fn in v6_jobs]
            for fut in as_completed(futs):
                fut.result()

    if args.sync_v6_hero:
        for cat, ids in WORLD_POLYHAVEN.items():
            for mid in ids:
                extra_meta[mid] = (cat, "polyhaven", "CC0")
        for key, (cat, _rp) in WORLD_THREE.items():
            extra_meta[key] = (cat, "threejs", "MIT/CC0")
        for key, (cat, _mn) in WORLD_KHRONOS.items():
            extra_meta[key] = (cat, "khronos", "CC0/CC-BY")
        for key, (cat, _rp) in WORLD_BABYLON.items():
            extra_meta[key] = (cat, "babylonjs", "CC0/Apache-2.0")
        for cat, ids in WORLD_POLYHAVEN_V6.items():
            for mid in ids:
                extra_meta[mid] = (cat, "polyhaven", "CC0")
        for key, (cat, _rp) in WORLD_THREE_V6.items():
            extra_meta[key] = (cat, "threejs", "MIT/CC0")
        for key, (cat, _mn) in WORLD_KHRONOS_V6.items():
            extra_meta[key] = (cat, "khronos", "CC0/CC-BY")
        for key, (cat, _rp) in WORLD_BABYLON_V6.items():
            extra_meta[key] = (cat, "babylonjs", "CC0/Apache-2.0")
        for key, (cat, _fl, _fn) in WORLD_NASA_V6.items():
            extra_meta[key] = (cat, "nasa", "CC0/PublicDomain")

        hero_jobs: list[tuple[str, object]] = []
        for hid in ("comfy_cafe", "cinema_lobby", "dresden_station_night", "dikhololo_night"):
            hero_jobs.append((f"polyhaven_hdr:{hid}", lambda h=hid: fetch_polyhaven_hdr(h)))
        for key, (cat, folder, fname) in WORLD_NASA_V6.items():
            hero_jobs.append((f"nasa:{key}", lambda k=key, fl=folder, fn=fname, c=cat: fetch_nasa_model(k, fl, fn, category=c)))
        for key in ("alien", "yeti"):
            cat, relp = WORLD_BABYLON_V6[key]
            hero_jobs.append((f"babylonjs:{key}", lambda k=key, rp=relp, c=cat: fetch_babylon_asset(k, rp, category=c)))
        for aid in ("Facade022A", "Facade025A", "Asphalt031", "Tiles140", "Tiles143", "Marble016"):
            hero_jobs.append((f"ambientcg:{aid}", lambda a=aid: fetch_ambientcg_material(a)))
        for key, cat in [
            ("classic_laptop", "props"),
            ("Camera_01", "props"),
            ("gaming_console", "props"),
            ("wheelchair_01", "urban"),
            ("chemistry_set", "props"),
            ("bronze_whale_statue", "urban"),
            ("sofa_02", "interior"),
            ("Chandelier_01", "interior"),
        ]:
            hero_jobs.append((f"polyhaven:{key}", lambda m=key, c=cat: fetch_polyhaven_model(m, category=c, res=args.res, max_mb=14)))
        for key in ("wood_leather_sofa", "lantern_khronos", "chess_luxury"):
            cat, mname = WORLD_KHRONOS_V6[key]
            hero_jobs.append((f"khronos:{key}", lambda k=key, m=mname, c=cat: fetch_khronos_model(k, m, category=c, max_mb=16)))

        with ThreadPoolExecutor(max_workers=2) as pool:
            futs = [pool.submit(try_run, lbl, fn) for lbl, fn in hero_jobs]
            for fut in as_completed(futs):
                fut.result()

    if args.sync_v6_detail:
        detail_jobs: list[tuple[str, object]] = []
        for tid in ("concrete_wall_001", "asphalt_02", "oak_wood_planks", "dirty_carpet"):
            force_dl = tid == "asphalt_02"
            detail_jobs.append(
                (f"polyhaven_tex:{tid}", lambda t=tid, f=force_dl: fetch_polyhaven_texture(t, res=args.tex_res, force=f))
            )
        detail_jobs.append(("ambientcg:Carpet012", lambda: fetch_ambientcg_material("Carpet012", res="2K")))
        extra_meta["traffic_cone"] = ("urban", "babylonjs", "CC0/Apache-2.0")
        detail_jobs.append(
            ("babylonjs:traffic_cone", lambda: fetch_babylon_asset("traffic_cone", "TrafficCone/TrafficCone.gltf", category="urban"))
        )
        for mid, cat in [
            ("clipboard", "props"),
            ("binder_notebook", "props"),
            ("cardboard_box_01", "props"),
            ("trashbag", "urban"),
            ("modular_airduct_rectangular_01", "urban"),
            ("modular_electric_cables", "props"),
            ("industrial_wall_lamp", "interior"),
            ("SchoolChair_01", "interior"),
        ]:
            extra_meta[mid] = (cat, "polyhaven", "CC0")
            detail_jobs.append(
                (f"polyhaven:{mid}", lambda m=mid, c=cat: fetch_polyhaven_model(m, category=c, res=args.res, max_mb=16))
            )

        with ThreadPoolExecutor(max_workers=2) as pool:
            futs = [pool.submit(try_run, lbl, fn) for lbl, fn in detail_jobs]
            for fut in as_completed(futs):
                fut.result()

    if args.sync_v6_textures:
        ph_tex_jobs = [
            (f"polyhaven_tex:{tid}", lambda t=tid: fetch_polyhaven_texture(t, res="2k", force=False))
            for tid in ("concrete_wall_008", "red_brick_03", "asphalt_02", "aerial_grass_rock")
        ]
        with ThreadPoolExecutor(max_workers=2) as pool:
            futs = [pool.submit(try_run, lbl, fn) for lbl, fn in ph_tex_jobs]
            for fut in as_completed(futs):
                fut.result()

        # Run ambientCG 2K zips sequentially so 10-22 MB downloads do not split bandwidth and time out
        for aid in ("WoodFloor041", "Tiles074", "Metal032"):
            try_run(f"ambientcg:{aid}", lambda a=aid: fetch_ambientcg_material(a, res="2K", force=False))

    if args.polyhaven:
        extra_meta[args.polyhaven] = (args.category, "polyhaven", "CC0")
        p = try_run(f"polyhaven:{args.polyhaven}", lambda: fetch_polyhaven_model(args.polyhaven, category=args.category, res=args.res))
        if p and args.category == "urban":
            models_legacy[args.polyhaven] = rel_from_public(p)
    if args.polyhaven_tex:
        try_run(f"polyhaven_tex:{args.polyhaven_tex}", lambda: fetch_polyhaven_texture(args.polyhaven_tex, res=args.tex_res))
    if args.polyhaven_hdr:
        try_run(f"polyhaven_hdr:{args.polyhaven_hdr}", lambda: fetch_polyhaven_hdr(args.polyhaven_hdr))
    if args.ambientcg:
        entry = try_run(f"ambientcg:{args.ambientcg}", lambda: fetch_ambientcg_material(args.ambientcg, res=args.tex_res.upper()))
        if entry:
            textures_legacy[args.ambientcg] = entry
    if args.three:
        key = args.name or Path(args.three).stem.lower()
        extra_meta[key] = (args.category, "threejs", "MIT/CC0")
        try_run(f"threejs:{key}", lambda: fetch_direct_glb(key, "https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/" + args.three, category=args.category))
    if args.khronos:
        key = args.name or args.khronos.lower()
        extra_meta[key] = (args.category, "khronos", "CC0/CC-BY")
        try_run(f"khronos:{key}", lambda: fetch_khronos_model(key, args.khronos, category=args.category))
    if args.babylon:
        key = args.name or Path(args.babylon).stem.lower()
        extra_meta[key] = (args.category, "babylonjs", "CC0/Apache-2.0")
        try_run(f"babylonjs:{key}", lambda: fetch_babylon_asset(key, args.babylon, category=args.category))
    if args.nasa:
        folder, fname = args.nasa.split("/", 1)
        key = args.name or Path(fname).stem.lower().replace(" ", "_")
        extra_meta[key] = (args.category, "nasa", "CC0/PublicDomain")
        try_run(f"nasa:{key}", lambda: fetch_nasa_model(key, folder, fname, category=args.category))
    if args.url:
        key = args.name or Path(urllib.parse.urlparse(args.url).path).stem
        extra_meta[key] = (args.category, "url", "external")
        try_run(f"url:{key}", lambda: fetch_direct_glb(key, args.url, category=args.category))

    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    catalog = rebuild_catalog_from_disk(extra_meta, failed)
    print(
        f"World Catalog Ready: {len(catalog['models'])} models, "
        f"{len(catalog['textures'])} PBR textures, "
        f"{len(catalog['hdris'])} 2K HDRIs, failed={len(failed)} -> {CATALOG_PATH}"
    )


if __name__ == "__main__":
    main()
