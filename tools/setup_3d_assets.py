#!/usr/bin/env python3
"""Stage curated CC0 Poly Haven 3D models (.gltf) and 1K PBR texture maps into public/game_assets/."""
from __future__ import annotations

import json
import shutil
from pathlib import Path

STUDIO = Path(__file__).resolve().parent.parent
OUT_ROOT = STUDIO / "public" / "game_assets"

CACHE_ROOTS = [
    Path(r"C:\Users\WINDOWS 11\.gemini\config\skills\ricks-clips-auto\assets\polyhaven"),
    Path(r"C:\Users\WINDOWS 11\Videos\DioramaShorts\_asset_cache\polyhaven"),
]

MODELS = [
    # Street / Urban
    "street_lamp_01",
    "fire_hydrant",
    "painted_wooden_bench",
    "concrete_road_barrier",
    "CoffeeCart_01",
    "power_box_01",
    "security_camera_01",
    "WetFloorSign_01",
    "Barrel_01",
    # Interior / Office / HQ
    "metal_office_desk",
    "GreenChair_01",
    "desk_lamp_arm_01",
    "book_encyclopedia_set_01",
    "potted_plant_02",
    "steel_frame_shelves_01",
    "korean_fire_extinguisher_01",
    "modern_ceiling_lamp_01",
]

TEXTURES = [
    "asphalt_02",
    "brick_pavement_02",
    "brushed_concrete",
    "castle_brick_02_red",
    "grey_plaster_02",
    "weathered_brown_planks",
    "blue_metal_plate",
    "rusty_metal_02",
]


def find_asset_dir(kind: str, name: str) -> Path | None:
    for root in CACHE_ROOTS:
        cand = root / kind / name
        if cand.is_dir():
            return cand
    return None


def main() -> None:
    models_out = OUT_ROOT / "models"
    textures_out = OUT_ROOT / "textures"
    models_out.mkdir(parents=True, exist_ok=True)
    textures_out.mkdir(parents=True, exist_ok=True)

    manifest: dict[str, object] = {"models": {}, "textures": {}, "missing": []}
    missing: list[str] = []
    models_map: dict[str, str] = {}
    textures_map: dict[str, dict[str, str]] = {}

    for name in MODELS:
        src = find_asset_dir("models", name)
        if not src:
            missing.append(f"model:{name}")
            continue
        dst = models_out / name
        if dst.exists():
            shutil.rmtree(dst)
        shutil.copytree(src, dst)
        gltf_files = sorted(dst.glob("*.gltf"))
        if not gltf_files:
            missing.append(f"model_gltf:{name}")
            continue
        models_map[name] = f"game_assets/models/{name}/{gltf_files[0].name}"

    for name in TEXTURES:
        src = find_asset_dir("textures", name)
        if not src:
            missing.append(f"texture:{name}")
            continue
        dst = textures_out / name
        dst.mkdir(parents=True, exist_ok=True)
        entry: dict[str, str] = {}
        for channel in ("diff", "nor", "rough"):
            cand = src / f"{channel}.jpg"
            if cand.exists():
                shutil.copy2(cand, dst / cand.name)
                entry[channel] = f"game_assets/textures/{name}/{cand.name}"
        if not entry:
            missing.append(f"texture_maps:{name}")
            continue
        textures_map[name] = entry

    manifest["models"] = models_map
    manifest["textures"] = textures_map
    manifest["missing"] = missing

    manifest_path = OUT_ROOT / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(
        f"Staged {len(models_map)}/{len(MODELS)} models and "
        f"{len(textures_map)}/{len(TEXTURES)} texture sets -> {manifest_path}"
    )
    if missing:
        raise SystemExit(f"Missing assets: {missing}")


if __name__ == "__main__":
    main()
