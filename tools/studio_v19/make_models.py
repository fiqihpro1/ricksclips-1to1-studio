#!/usr/bin/env python3
"""Packs Poly Haven models (CC0) that are already in public/ into small .glb files for the renderer.
Node transforms are baked, numbers are stored in 16 bits and pictures are reduced, so a 6 MB model becomes about 0.5 MB."""
import io, json, struct, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
ROOT = Path(__file__).resolve().parents[2]; OUT = Path(__file__).resolve().parent / "pack/models"; A, B, C = ROOT / "public/game_assets/models", ROOT / "public/game_assets/meshes", ROOT / "public/photoreal_assets/models"
# name in the studio: (folder, picture size)
M = dict(barrel_wood=(A / "Barrel_01", 512), coffee_cart=(A / "CoffeeCart_01", 512), chair_green=(A / "GreenChair_01", 512), wet_floor=(A / "WetFloorSign_01", 256), road_block=(A / "concrete_road_barrier_02", 512), desk_lamp=(A / "desk_lamp_arm_01", 512), extinguisher=(A / "korean_fire_extinguisher_01", 512), desk_metal=(A / "metal_office_desk", 512), trash_can=(A / "metal_trash_can", 512), ceiling_lamp=(A / "modern_ceiling_lamp_01", 256), street_seat=(A / "modular_street_seating", 512), tyre=(A / "old_tyre", 512), cafe_set=(A / "outdoor_table_chair_set_01", 512), bench=(A / "painted_wooden_bench", 512), planter=(A / "planter_box_01", 512), power_box=(A / "power_box_01", 512), wheel_rim=(A / "rusted_wheel_rim_01", 512), security_cam=(A / "security_camera_01", 256), chalkboard=(A / "standing_chalkboard_01", 512), shelf_steel=(A / "steel_frame_shelves_01", 512), street_lamp=(A / "street_lamp_01", 512), manhole=(A / "water_manhole_cover", 512),
         armchair=(B / "interior/ArmChair_01", 512), chandelier=(B / "interior/Chandelier_01", 512), coffee_table=(B / "interior/CoffeeTable_01", 512), school_chair=(B / "interior/SchoolChair_01", 512), sofa=(B / "interior/Sofa_01", 512), sofa_modern=(B / "interior/sofa_02", 512), television=(B / "interior/Television_01", 512), wall_lamp=(B / "interior/industrial_wall_lamp", 512), bookshelf=(B / "interior/wooden_bookshelf_worn", 1024), fern=(B / "nature/fern_02", 512), shrub=(B / "nature/shrub_02", 512), film_camera=(B / "props/Camera_01", 512), megaphone=(B / "props/Megaphone_01", 512), alarm_clock=(B / "props/alarm_clock_01", 512), notebook=(B / "props/binder_notebook", 512), cardboard=(B / "props/cardboard_box_01", 512), chemistry=(B / "props/chemistry_set", 512), laptop=(B / "props/classic_laptop", 512), clipboard=(B / "props/clipboard", 512), microscope=(B / "props/industrial_microscope", 512), tool_cart=(B / "props/tool_cart", 512), horse_statue=(B / "urban/horse_statue_01", 512), bust=(B / "urban/marble_bust_01", 512), street_lamp_old=(B / "urban/street_lamp_02", 512), trashbag=(B / "urban/trashbag", 512), wheelchair=(B / "urban/wheelchair_01", 512), picnic_table=(B / "urban/wooden_picnic_table", 512), boulder=(C / "boulder_01", 512), mossy_rocks=(C / "rock_moss_set_01", 512), dead_trunk=(C / "dead_tree_trunk_02", 512))
T = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; N = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)


def local(n):
    if "matrix" in n: return np.array(n["matrix"], float).reshape(4, 4).T
    t, r, s = n.get("translation", (0, 0, 0)), n.get("rotation", (0, 0, 0, 1)), n.get("scale", (1, 1, 1)); x, y, z, w = r; R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]); m = np.eye(4); m[:3, :3] = R * np.array(s); m[:3, 3] = t; return m


def pack(name):
    d, px = M[name]; f = next(iter(sorted(d.glob("*.gltf")))); g = json.loads(f.read_text(encoding="utf8")); bufs = [(f.parent / b["uri"].replace("%20", " ")).read_bytes() for b in g["buffers"]]
    def acc(i):
        a = g["accessors"][i]; v = g["bufferViews"][a["bufferView"]]; t = T[a["componentType"]]; n = N[a["type"]]; o = v.get("byteOffset", 0) + a.get("byteOffset", 0); st = v.get("byteStride", 0); raw = bufs[v["buffer"]]; sz = np.dtype(t).itemsize * n
        x = np.frombuffer(raw, t, a["count"] * n, o).reshape(-1, n) if not st or st == sz else np.stack([np.frombuffer(raw, t, n, o + k * st) for k in range(a["count"])]); x = x.astype(float); return x / np.iinfo(t).max if a.get("normalized") else x
    prims = []
    def walk(i, M0):
        n = g["nodes"][i]; m = M0 @ local(n)
        if "mesh" in n:
            for p in g["meshes"][n["mesh"]]["primitives"]:
                P = acc(p["attributes"]["POSITION"]) @ m[:3, :3].T + m[:3, 3]; Q = acc(p["attributes"]["NORMAL"]) @ np.linalg.inv(m[:3, :3]); Q /= np.linalg.norm(Q, axis=1, keepdims=True) + 1e-9; U = acc(p["attributes"]["TEXCOORD_0"]) if "TEXCOORD_0" in p["attributes"] else np.zeros((len(P), 2)); I = acc(p["indices"]).astype(int).ravel() if "indices" in p else np.arange(len(P)); prims.append((P, Q, U, I, p.get("material", 0)))
        for c in n.get("children", ()): walk(c, m)
    for r in g["scenes"][g.get("scene", 0)]["nodes"]: walk(r, np.eye(4))
    allP = np.concatenate([p[0] for p in prims]); lo, hi = allP.min(0), allP.max(0); mid = (lo + hi) / 2; mid[1] = lo[1]; half = max(abs(allP - mid).max(), 1e-6)     # stands on the ground, centred
    O = dict(asset=dict(version="2.0", generator="ricksclips studio v19, source Poly Haven CC0"), extensionsUsed=["KHR_mesh_quantization", "KHR_texture_transform"], extensionsRequired=["KHR_mesh_quantization"], scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0, scale=[float(half)] * 3)], meshes=[dict(primitives=[])], accessors=[], bufferViews=[], materials=[], textures=[], images=[], samplers=[dict(wrapS=10497, wrapT=10497, magFilter=9729, minFilter=9987)], buffers=[{}]); raw = bytearray()
    def view(b, target=None): raw.extend(b"\0" * (-len(raw) % 4)); o = len(raw); raw.extend(b); O["bufferViews"].append(dict(buffer=0, byteOffset=o, byteLength=len(b), **({"target": target} if target else {}))); return len(O["bufferViews"]) - 1
    def put(x, ct, ty, norm=False, mm=False, stride=None):
        v = view(x.tobytes(), 34963 if ty == "SCALAR" else 34962)
        if stride: O["bufferViews"][v]["byteStride"] = stride
        a = dict(bufferView=v, componentType=ct, count=len(x), type=ty); norm and a.update(normalized=True); mm and a.update(min=[float(q) / 32767 if norm else float(q) for q in x[:, :3].min(0)], max=[float(q) / 32767 if norm else float(q) for q in x[:, :3].max(0)]); O["accessors"].append(a); return len(O["accessors"]) - 1
    mats = {}; imgs = {}
    def tex(k, size, info):
        i = g["textures"][info["index"]].get("source"); uri = g["images"][i]["uri"].replace("%20", " ")
        if uri not in imgs:
            im = Image.open(f.parent / uri); alpha = im.mode == "RGBA" and k == "base"; im = im.convert("RGBA" if alpha else "RGB"); s = min(size, im.width); im = im.resize((s, max(4, round(im.height * s / im.width))), Image.LANCZOS); b = io.BytesIO(); im.save(b, "PNG") if alpha else im.save(b, "JPEG", quality=80, subsampling=0 if k == "nor" else 2); O["images"].append(dict(bufferView=view(b.getvalue()), mimeType="image/png" if alpha else "image/jpeg")); O["textures"].append(dict(source=len(O["images"]) - 1, sampler=0)); imgs[uri] = len(O["textures"]) - 1
        return imgs[uri]
    for P, Q, U, I, mi in prims:
        if mi not in mats:
            src = (g.get("materials") or [{}])[mi]; p = src.get("pbrMetallicRoughness", {}); o = dict(name=src.get("name", "m"), pbrMetallicRoughness={k: v for k, v in p.items() if k.endswith("Factor")}, doubleSided=src.get("doubleSided", False)); q = o["pbrMetallicRoughness"]
            if "baseColorTexture" in p: q["baseColorTexture"] = dict(index=tex("base", px, p["baseColorTexture"]))
            if "metallicRoughnessTexture" in p: q["metallicRoughnessTexture"] = dict(index=tex("arm", px // 2, p["metallicRoughnessTexture"]))
            if "normalTexture" in src: o["normalTexture"] = dict(index=tex("nor", px, src["normalTexture"]))
            if src.get("alphaMode", "OPAQUE") != "OPAQUE": o["alphaMode"] = "MASK"; o["alphaCutoff"] = .5
            if "emissiveFactor" in src: o["emissiveFactor"] = src["emissiveFactor"]
            O["materials"].append(o); mats[mi] = len(O["materials"]) - 1
        k = np.unique(I); rm = np.full(len(P), -1); rm[k] = np.arange(len(k)); P, Q, U, I = P[k], Q[k], U[k], rm[I]; n = len(P); p16 = np.zeros((n, 4), np.int16); p16[:, :3] = np.round((P - mid) / half * 32767); q8 = np.zeros((n, 4), np.int8); q8[:, :3] = np.round(Q * 127)
        O["meshes"][0]["primitives"].append(dict(attributes=dict(POSITION=put(p16, 5122, "VEC3", True, True, 8), NORMAL=put(q8, 5120, "VEC3", True, False, 4), TEXCOORD_0=put(U.astype(np.float32), 5126, "VEC2")), indices=put(I.astype(np.uint16 if n < 65536 else np.uint32), 5123 if n < 65536 else 5125, "SCALAR"), material=mats[mi]))
    raw.extend(b"\0" * (-len(raw) % 4)); O["buffers"][0]["byteLength"] = len(raw)
    for k in ("textures", "images"):
        if not O[k]: del O[k]
    j = json.dumps(O, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); (OUT / f"{name}.glb").write_bytes(b"glTF" + struct.pack("<II", 2, 12 + 8 + len(j) + 8 + len(raw)) + struct.pack("<I", len(j)) + b"JSON" + j + struct.pack("<I", len(raw)) + b"BIN\0" + bytes(raw)); s = (hi - lo); return name, [round(float(v), 3) for v in s], sum(len(p[3]) for p in prims) // 3


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True); names = [k for k in M if (not sys.argv[1:] or k in sys.argv[1:]) and M[k][0].exists()]
    with ProcessPoolExecutor(6) as ex: R = list(ex.map(pack, names))
    J = json.loads((OUT / "models.json").read_text()) if (OUT / "models.json").exists() else {}; J.update({n: dict(size=s, tris=t) for n, s, t in R}); (OUT / "models.json").write_text(json.dumps(dict(sorted(J.items())), indent=0)); print(len(R), "models", round(sum(f.stat().st_size for f in OUT.iterdir()) / 1e6, 1), "MB"); [print(n, s, t) for n, s, t in R]
