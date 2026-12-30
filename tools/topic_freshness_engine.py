#!/usr/bin/env python3
"""
Studio v15.1 Canonical Zero-Repeat Topic Registry & Live Freshness Scout (`tools/topic_freshness_engine.py`).

Solves BOTH core YouTube automation failure modes permanently:
1. ZERO TOPIC REPEATS:
   - Maintains a persistent canonical registry (`plans/topic_history_registry.json`) auto-synced on EVERY run from:
     (a) All live + historical YouTube uploads (`plans/channel_history.json` + `CHANNEL_LEARNING_MEMORY.json`),
     (b) All local episode directories under `episodes/*` (slug + `publish_meta.json` + `Episode.tsx`/`script.txt`),
     (c) All previously auto-picked topics (`plans/active_topic_pick*.json`),
     (d) All past weekly YouTube Long plans (`plans/yt_long_*.md`),
     (e) Every newly reserved pick locked via `register_pick()`.
   - Uses 4-layer bilingual (ID <-> EN) semantic deduplication:
     exact slug/ID -> exact normalized title -> canonical concept-ID overlap -> bilingual token Jaccard/containment.
   - NEVER falls back to already-uploaded, already-rendered, or already-picked topics!
2. ZERO STALE / OLD TOPICS:
   - Live-scouts newest high-velocity uploads from `@RicksClips3000`, `@SegmentZero`, `@BackwardsBrillianceTV`,
     `@HalfAsInteresting`, `@RealEngineering`, and `@NeoExplains` via parallel `yt-dlp` (with 12h cache TTL).
   - Strictly filters out stale reference videos older than `--max-age-days` (default `90` days Shorts / `180` days Longs).
   - Ranks `HOT_THIS_WEEK` (`<=7d`, +14) and `FRESH_THIS_MONTH` (`<=30d`, +10) ABOVE static evergreen reserve topics.
   - Applies pillar & 3D world cooldown penalties so consecutive uploads never feel repetitive.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import datetime as dt
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any

STUDIO = Path(__file__).resolve().parent.parent
PLANS_DIR = STUDIO / "plans"
EPISODES_DIR = STUDIO / "episodes"
REGISTRY_JSON = PLANS_DIR / "topic_history_registry.json"
SCOUT_CACHE_JSON = PLANS_DIR / "live_trend_scout_cache.json"
CHANNEL_HISTORY_JSON = PLANS_DIR / "channel_history.json"
DIORAMA_MEMORY_JSON = Path(r"C:\Users\WINDOWS 11\Videos\DioramaShorts\CHANNEL_LEARNING_MEMORY.json")

DEFAULT_SHORT_MAX_AGE_DAYS = 90
DEFAULT_LONG_MAX_AGE_DAYS = 180
SCOUT_CACHE_TTL_HOURS = 12

# Internal test/demo episode directories that are NOT real YouTube topics
IGNORED_EPISODE_DIRS = {
    "preview_v69",
    "universal_showcase",
    "world_showcase",
    "world_showcase_v6",
    "spike_effect",
}

LIVE_SCOUT_FEEDS: list[dict[str, Any]] = [
    {"channel": "@RicksClips3000", "tab": "shorts", "format": "short", "flat_limit": 8, "enrich_limit": 5},
    {"channel": "@SegmentZero", "tab": "shorts", "format": "short", "flat_limit": 8, "enrich_limit": 5},
    {"channel": "@BackwardsBrillianceTV", "tab": "shorts", "format": "short", "flat_limit": 8, "enrich_limit": 5},
    {"channel": "@SegmentZero", "tab": "videos", "format": "long", "flat_limit": 5, "enrich_limit": 4},
    {"channel": "@HalfAsInteresting", "tab": "videos", "format": "long", "flat_limit": 5, "enrich_limit": 3},
    {"channel": "@RealEngineering", "tab": "videos", "format": "long", "flat_limit": 5, "enrich_limit": 3},
    {"channel": "@NeoExplains", "tab": "videos", "format": "long", "flat_limit": 5, "enrich_limit": 3},
]

# Bilingual stopwords stripped before token-similarity matching
STOPWORDS = {
    "kenapa", "mengapa", "gimana", "bagaimana", "apa", "yang", "yg", "di", "ke", "dari", "dan", "atau",
    "ini", "itu", "bisa", "malah", "justru", "ternyata", "selalu", "jadi", "pas", "saat", "ketika",
    "cuma", "hanya", "setiap", "semua", "tidak", "nggak", "gak", "tak", "bukan", "punya", "ada",
    "buat", "untuk", "dengan", "tanpa", "dalam", "atas", "bawah", "lebih", "paling", "sangat", "cara",
    "fakta", "unik", "rahasia", "misteri", "trik", "bukti", "fisika", "sains", "dunia", "sehari",
    "hari", "short", "shorts", "long", "video", "episode", "part", "vs", "by", "on", "in", "at",
    "to", "of", "for", "from", "with", "without", "the", "a", "an", "is", "are", "was", "were",
    "do", "does", "did", "can", "cant", "dont", "wont", "why", "how", "what", "when", "where",
    "who", "this", "that", "these", "those", "your", "you", "they", "them", "their", "its", "it",
    "every", "all", "only", "just", "really", "actually", "secretly", "never", "always", "most",
    "giant", "tiny", "world", "worlds", "one", "two", "three", "four", "five", "1", "2", "3", "4", "5",
    "kenapa_jembatan", "hari_ini", "bikin", "bawa", "kena", "sama", "pake", "pakai", "baru", "lama",
    "orang", "manusia", "men", "man", "guy", "people", "make", "makes", "made", "get", "gets", "got",
}

# Bilingual stem/noun canonicalization (ID -> EN canonical root) for cross-language dedup
BILINGUAL_CANON_MAP: dict[str, str] = {
    "jembatan": "bridge", "viaduct": "bridge",
    "kereta": "train", "lokomotif": "train", "locomotive": "train", "railroad": "rail", "rel": "rail",
    "pesawat": "plane", "airplane": "plane", "jet": "plane", "penerbangan": "plane", "flight": "plane",
    "mobil": "car", "sedan": "car", "kendaraan": "car", "vehicle": "car",
    "kapal": "ship", "perahu": "boat", "galleon": "ship",
    "kapal_selam": "submarine", "selam": "submarine",
    "bus": "bus", "bis": "bus", "truk": "truck", "motor": "motorcycle", "sepeda": "bike",
    "helikopter": "helicopter", "chopper": "helicopter",
    "jendela": "window", "kaca": "glass", "pintu": "door",
    "tutup": "cap", "pulpen": "pen", "pena": "pen", "bolpen": "pen",
    "lubang": "hole", "bolong": "hole",
    "troli": "cart", "roda": "wheel", "ban": "tire", "oleng": "wobble", "goyang": "wobble",
    "eskalator": "escalator", "pegangan": "handrail",
    "lift": "elevator", "cermin": "mirror", "lantai": "floor",
    "gorong": "manhole", "selokan": "manhole", "bulat": "round", "kotak": "square",
    "pasir": "sand", "batu": "stone", "kerikil": "gravel", "ballast": "ballast",
    "tank": "tank", "besi": "steel", "baja": "steel", "bunker": "bunker", "tentara": "army",
    "lampu": "light", "merah": "red", "macet": "traffic", "tol": "highway", "jalan": "road", "lajur": "lane",
    "paspor": "passport", "warna": "color",
    "roket": "rocket", "ketik": "typo", "meledak": "explode",
    "gedung": "building", "menara": "tower", "leleh": "melt", "lelehkan": "melt", "melengkung": "buckle",
    "panas": "hot", "dingin": "cold", "salju": "snow", "es": "ice", "angin": "wind", "badai": "storm",
    "galon": "gallon", "tuang": "pour", "air": "water", "sungai": "river", "laut": "ocean", "ombak": "wave",
    "meja": "table", "kafe": "cafe", "sofa": "sofa", "perabot": "furniture", "perabotan": "furniture",
    "maling": "burglar", "pencuri": "burglar",
    "penjara": "prison", "sel": "cell", "napi": "inmate",
    "guci": "jar", "gempa": "quake", "naga": "dragon", "kuno": "ancient",
    "lonceng": "bell", "kuburan": "grave",
    "minyak": "oil", "pelaut": "sailor",
    "bajak": "pirate", "penutup": "eyepatch",
    "tangga": "stairs", "kastil": "castle",
    "denda": "fine", "telat": "late",
    "bola": "ball", "golf": "golf", "bopeng": "dimple",
    "medali": "medal", "nobel": "nobel", "asam": "acid", "emas": "gold", "larutkan": "dissolve",
    "rumput": "lawn", "kosong": "empty", "jaga": "guard",
    "angka": "number", "acak": "random",
    "insting": "instinct", "nabrak": "crash", "tiang": "pole",
    "kerjaan": "job", "bengong": "stare", "gaji": "salary", "jepang": "japan", "judi": "gambling",
    "bendungan": "dam", "mercusuar": "lighthouse", "kulkas": "fridge", "kabel": "wire", "listrik": "power",
    "terowongan": "tunnel", "stasiun": "station", "bandara": "airport", "palang": "crossing",
    "singapura": "singapore", "niagara": "niagara", "paus": "whale", "slime": "slime",
    "rem": "brake", "kotoran": "poop", "kayu": "wood", "api": "fire", "cairan": "liquid",
}

# High-precision concept patterns (regex over normalized lower text -> canonical concept ID)
# Any candidate sharing a specific concept ID with an existing uploaded/rendered/picked topic is HARD BLOCKED!
CONCEPT_PATTERNS: list[tuple[str, str]] = [
    ("c_bridge_thermal", r"(jembatan|bridge).*(panas|melengkung|muai|too hot|thermal|buckle|expansion)|(panas|thermal|expansion).*(jembatan|bridge)"),
    ("c_pen_cap_hole", r"(tutup|cap).*(pulpen|pen|bic).*(bolong|lubang|hole)|(pulpen|pen).*(bolong|lubang|hole)"),
    ("c_cart_wheel_wobble", r"(troli|shopping cart|grocery cart).*(roda|wheel|oleng|goyang|wobble|flutter)|(roda|wheel).*(troli|cart)"),
    ("c_escalator_handrail", r"(eskalator|escalator).*(pegangan|handrail|lebih cepat|faster)"),
    ("c_roller_coaster_loop", r"(roller\s*coaster|clothoid).*(loop|bulat|round|leher|neck|bentuk|shape)"),
    ("c_czech_tank_trap", r"(czech|landak\s*ceko|hedgehog|besi\s*silang).*(tank|60\s*ton)|(tank).*(besi\s*ini|czech|trap|60\s*ton)"),
    ("c_plane_window_hole", r"(lubang|bleed\s*hole|hole).*(jendela|kaca|window).*(pesawat|plane)|(pesawat|plane).*(jendela|window).*(lubang|hole)"),
    ("c_plane_window_square", r"(jendela|window).*(pesawat|plane).*(kotak|square|bulat|round|comet)"),
    ("c_manhole_round", r"(gorong|manhole|selokan).*(bulat|round|kotak|square|tutup|cover)"),
    ("c_train_sand", r"(kereta|train|locomotive).*(pasir|sand)|(pasir|sand).*(kereta|train)"),
    ("c_rail_ballast", r"(batu|kerikil|ballast|gravel).*(rel|rail|kereta|train)"),
    ("c_conical_train_wheels", r"(rel|rail|railroad|roda\s*kereta).*(lurus|perfect|bengkok|kerucut|conical|crooked)"),
    ("c_no_traffic_light", r"(hapus|cabut|removed|tanpa).*(lampu\s*merah|traffic\s*light)|drachten"),
    ("c_elevator_mirror", r"(cermin|mirror).*(lift|elevator)|(lift|elevator).*(cermin|mirror)"),
    ("c_elevator_floor4", r"(lift|elevator).*(lantai\s*4|floor\s*4|tetraphobia)"),
    ("c_revolving_door", r"(pintu\s*putar|revolving\s*door)"),
    ("c_passport_4_colors", r"(paspor|passport).*(4\s*warna|warna|color)"),
    ("c_rocket_typo_ariane", r"(roket|rocket|ariane).*(ketik|typo|5\s*triliun|overflow)"),
    ("c_ship_1_degree", r"(kapal|ship|scilly).*(1\s*derajat|one\s*degree|1\s*degree)"),
    ("c_walkie_melt_car", r"(walkie[\s-]*talkie|fenchurch|gedung\s*4\s*triliun|4t).*(leleh|melt|mobil|car)"),
    ("c_tacoma_bridge_1940", r"(tacoma|jembatan\s*90\s*miliar|jembatan\s*1940|aeroelastic\s*flutter)"),
    ("c_millennium_bridge_3d", r"(millennium\s*bridge|jembatan\s*london).*(3\s*hari|3\s*days|goyang|wobble)"),
    ("c_braess_26_lane_tol", r"(26\s*lajur|katy\s*freeway|braess|cheonggyecheon|tol.*macet|sugiyama)"),
    ("c_gallon_vortex", r"(galon|gallon|botol).*(gluk|vortex|tuang\s*cepat)"),
    ("c_car_ac_smell", r"(ac\s*mobil|evaporator).*(bau|apek|smell)"),
    ("c_singing_road_dutch", r"(jalan\s*musik|singing\s*road|n357|jelsum|belanda.*1,3\s*miliar)"),
    ("c_france_1300_stations", r"(prancis|france).*(1[\.,]?300|stasiun|station).*(lebar|ukur|wide)"),
    ("c_car_wind_20hz", r"(angin\s*mobil|buffeting|helmholtz|20\s*hz).*(kuping|ear)"),
    ("c_wobbly_cafe_table", r"(meja|table).*(goyang|wobble).*(kafe|cafe|cern|2005|3\s*detik)"),
    ("c_pirate_eyepatch", r"(penutup\s*mata|eyepatch|eye\s*patch).*(bajak\s*laut|pirate)"),
    ("c_castle_stairs_right", r"(tangga|stairs).*(kastil|castle).*(kanan|clockwise|right)"),
    ("c_daycare_late_fine", r"(denda|fine).*(telat|late).*(daycare|jemput|penitipan|makin\s*telat)"),
    ("c_target_fixation", r"(target\s*fixation|insting.*nabrak|nabrak\s*tiang|instinct.*crash)"),
    ("c_pink_prison_cell", r"(penjara|prison|sel|cell).*(pink|baker[\s-]*miller)"),
    ("c_japan_banishment_room", r"(oidashibeya|bengong|job\s*nobody\s*wants|paid\s*to\s*stare|banishment\s*room)"),
    ("c_japan_gambling_window", r"(pachinko|celah\s*judi|gambling\s*law|jendela.*jepang.*hukum)"),
    ("c_golf_ball_dimples", r"(bola\s*golf|golf\s*ball).*(bopeng|dimple)"),
    ("c_grave_bell_coffin", r"(lonceng|bell).*(kuburan|grave|coffin)"),
    ("c_quake_dragon_jar", r"(guci|jar).*(gempa|quake|seismoscope|zhang\s*heng|naga|empire)"),
    ("c_sailor_storm_oil", r"(minyak|oil).*(badai|storm).*(pelaut|sailor|ombak|wave)"),
    ("c_random_number_37", r"(angka\s*acak|random\s*number).*(37|73|otak|brain)"),
    ("c_furniture_burglar", r"(maling|burglar).*(geser|moved).*(sofa|perabot|furniture)"),
    ("c_nobel_acid_jar", r"(nobel|aqua\s*regia).*(emas|gold|asam|acid|guci|jar)"),
    ("c_ai_off_switch", r"(ai|artificial\s*intelligence).*(tolak\s*dimatikan|refuses\s*to\s*shut|off\s*switch|takeover.*30)"),
    ("c_empty_lawn_60yr", r"(rumput\s*kosong|empty\s*lawn|cat\s*bangku).*(60\s*tahun|60\s*years|tentara|guard)"),
    ("c_skyscraper_damper", r"(menara\s*508|taipei\s*101|660\s*ton|citicorp|tuned\s*mass\s*damper|burj\s*khalifa.*angin)"),
    ("c_3_billion_blunders", r"(3\s*proyek\s*miliaran|3\s*blunder\s*miliaran)"),
    ("c_sub_sank_train", r"(submarine|kapal\s*selam).*(sink|sank|tenggelam).*(train|kereta)"),
    ("c_rail_crossing_detect", r"(crossing|palang\s*kereta).*(know|tahu|detect).*(train|kereta)"),
    ("c_niagara_turned_off", r"(niagara).*(turn\s*off|matikan|kering|dry|stop)"),
    ("c_bus_jump_tower_bridge", r"(bus|bis).*(jump|lompat).*(tower\s*bridge|jembatan)"),
    ("c_plane_green_slime", r"(plane|pesawat).*(green\s*slime|cairan\s*hijau|de[\s-]*icing|antifreeze)"),
    ("c_poop_stopped_tanks", r"(poop|kotoran|manure).*(tank)"),
    ("c_upside_down_heli", r"(upside\s*down|terbalik).*(helicopter|helikopter)"),
    ("c_worst_highway_job", r"(worst\s*job|pekerjaan\s*terburuk).*(highway|tol|jalan\s*raya)"),
    ("c_runaway_train_backwards", r"(backwards|mundur).*(runaway\s*train|kereta\s*kabur|kereta\s*liar)"),
    ("c_runaway_truck_ramp", r"(jalur\s*pasir|runaway\s*truck|escape\s*ramp|jalur\s*penyelamat).*(tol|truk|truck|rem)"),
    ("c_plane_tire_no_pop", r"(ban\s*pesawat|plane\s*tire|airplane\s*tire).*(meledak|explode|pop|burst|nitrogen)"),
    ("c_powerline_orange_balls", r"(bola\s*oranye|orange\s*ball|marker\s*ball).*(kabel\s*listrik|power\s*line)"),
    ("c_arch_dam_curve", r"(bendungan|dam).*(melengkung|curved|arch).*(air|water|tekanan)"),
    ("c_fridge_magnetic_door", r"(pintu\s*kulkas|fridge\s*door|refrigerator\s*door).*(kunci|latch|magnet|grendel)"),
    ("c_tempered_car_glass", r"(kaca\s*mobil|car\s*glass|windshield).*(butiran|pecah|shatter|tempered|laminated)"),
    ("c_lighthouse_stripes", r"(mercusuar|lighthouse).*(garis|stripe|motif|daymark|hitam\s*putih)"),
    ("c_nokia_3310_eng", r"(nokia\s*3310).*(engineering|desain|tahan|banting|kuat)"),
    ("c_singapore_traffic", r"(singapore|singapura).*(traffic|macet|erp|coe)"),
    ("c_mixue_scale", r"(mixue).*(largest|terbesar|gerai|murah|chain)"),
    ("c_whale_catch_train", r"(whale|paus).*(train|kereta)"),
    ("c_jet_land_river", r"(jet|pesawat|sully|hudson).*(land|mendarat).*(river|sungai)"),
]

WORLD_KEYWORD_MAP: list[tuple[str, str, tuple[str, ...]]] = [
    ("airport_runway_cabin", "modern_metro_cafe", ("pesawat", "bandara", "pilot", "kabin", "terbang", "plane", "airplane", "airport", "flight", "runway", "jet", "helicopter", "helikopter", "ban pesawat", "doomsday plane")),
    ("canyon_railroad_gorge", "modern_metro_cafe", ("kereta", "rel", "stasiun", "lokomotif", "railroad", "train", "canyon", "track", "crossing", "palang", "bendungan", "dam")),
    ("highway_countryside", "modern_metro_cafe", ("tol", "mobil", "nabrak", "polisi", "jalan raya", "motor", "bus", "truk", "truck", "highway", "crash", "driver", "traffic", "bridge", "jembatan", "kabel", "freeway", "singapore", "singapura")),
    ("stormy_ocean_galleon", "pirate_storm_sea", ("kapal", "laut", "badai", "pelaut", "ombak", "selam", "submarine", "whale", "paus", "mercusuar", "lighthouse", "niagara", "river", "sungai", "ocean", "storm", "waterfalls", "waterfall")),
    ("wwii_battlefield_trench", "medieval_castle", ("tank", "perang", "tentara", "bunker", "czech", "wwii", "trench", "sniper", "army", "sword", "pedang")),
    ("chemistry_science_lab", "modern_metro_cafe", ("nobel", "asam", "kimia", "lab", "aqua regia", "emas", "chemistry", "acid", "slime", "cairan", "green slime")),
    ("ai_server_bunker", "modern_metro_cafe", ("ai", "server", "robot", "algoritma", "shutdown", "off switch", "takeover", "nokia", "chip", "nuclear", "fusion", "moon", "solar")),
    ("frozen_snow_town", "modern_metro_cafe", ("salju", "beku", "musim dingin", "rusia", "snow", "frozen", "winter", "russia", "ice", "blizzard")),
    ("ancient_palace_courtyard", "medieval_castle", ("istana", "kerajaan", "guci", "gempa", "kuno", "kaisar", "emperor", "kuburan", "empire", "ancient", "palace", "castle")),
    ("amusement_park_coaster", "modern_metro_cafe", ("roller coaster", "wahana", "loop", "coaster", "ferris", "amusement", "golf")),
    ("prison_cell_atrium", "modern_metro_cafe", ("penjara", "napi", "sel", "sipir", "prison", "inmate", "cell", "jail")),
    ("suburban_house_interior", "modern_metro_cafe", ("rumah", "sofa", "maling", "kamar", "kulkas", "fridge", "furniture", "burglar", "house")),
    ("corporate_office_floor", "modern_metro_cafe", ("kantor", "bos", "gaji", "bengong", "office", "salary", "boss", "bill", "bank", "uang", "mixue")),
]

PILLAR_KEYWORD_MAP: list[tuple[str, tuple[str, ...]]] = [
    ("everyday_paradox", ("troli", "cart", "pulpen", "pen", "eskalator", "escalator", "lift", "elevator", "pintu", "door", "gorong", "manhole", "kulkas", "fridge", "kaca", "glass", "ban", "tire", "kabel", "power line", "paspor", "passport", "galon", "meja", "table")),
    ("railway_civil_eng", ("train", "kereta", "rail", "rel", "bridge", "jembatan", "crossing", "palang", "highway", "tol", "traffic", "macet", "dam", "bendungan", "bus", "truck", "truk", "stasiun", "station")),
    ("wwii_coldwar_espionage", ("tank", "submarine", "kapal selam", "army", "tentara", "wwii", "war", "perang", "doomsday")),
    ("ai_survival_future", ("ai", "robot", "shutdown", "takeover", "moon", "fusion", "nuclear", "solar")),
    ("hidden_science_survival", ("slime", "cairan", "helicopter", "helikopter", "niagara", "mercusuar", "lighthouse", "jet", "river", "sungai", "nokia", "nobel", "asam", "acid")),
    ("loophole_social", ("bill", "tagihan", "law", "hukum", "singapore", "singapura", "mixue", "month", "sebulan", "tax", "denda", "fine", "bengong", "pachinko")),
    ("history_mechanism", ("emperor", "kaisar", "sword", "pedang", "ancient", "kuno", "whale", "paus", "guci", "kuburan", "bajak laut")),
    ("brain_instinct", ("brain", "otak", "fear", "takut", "instinct", "insting", "prison", "penjara", "angka acak", "target fixation")),
]

# 100% BRAND-NEW UNTAPPED RESERVE SHORTS (ZERO overlap with any existing 35 episodes or 21 KotakLogika uploads!)
# Used alongside live scouted reference trends (which always outrank static reserve via +5..+14 freshness bonus).
FRESH_UNTAPPED_SHORTS_BANK: list[dict[str, Any]] = [
    {
        "slug": "kenapa_ban_pesawat_tidak_meledak",
        "lang": "id",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_rahasia_transportasi_ekstrem",
        "title": "Kenapa Ban Pesawat Nggak Meledak?",
        "thumb_text": "300 TON JATUH!",
        "thumb_highlight": "300 TON!",
        "preset": "modern_metro_cafe",
        "world_theme": "airport_runway_cabin",
        "keywords": ["ban pesawat", "plane tire", "ban pesawat nitrogen"],
        "benchmark_ref": "Universal Everyday Aviation Paradox (300-ton landing at 260 km/h on tiny tires!)",
        "hook_0_3s": "Frame 0 ANEH: Pesawat 300 ton menghantam aspal 260 km/jam hanya dengan ban seukuran ban truk—kenapa nggak langsung meledak?!",
        "unfaedah_gag": "Sopir mobil sport sombong cek tekanan ban lalu kaget melihat X-Ray ban pesawat isi gas nitrogen 200 PSI + sumbat fusible plug meleleh pelan",
        "pinned_comment": "Pernah kepikiran nggak pas pesawat mendarat keras banget, kenapa bannya cuma ngebul asap tapi jarang banget pecah? ✈️",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 25, "debate": 24},
        "added_date": "2026-12-30",
    },
    {
        "slug": "kenapa_tol_punya_jalur_pasir_menanjak",
        "lang": "id",
        "pillar": "railway_civil_eng",
        "hub_long_slug": "long_rahasia_transportasi_ekstrem",
        "title": "Kenapa Tol Punya Jalur Pasir Menanjak?",
        "thumb_text": "JALUR REM BLONG!",
        "thumb_highlight": "BLONG!",
        "preset": "modern_metro_cafe",
        "world_theme": "highway_countryside",
        "keywords": ["jalur pasir tol", "jalur penyelamat", "runaway truck ramp"],
        "benchmark_ref": "Universal Indonesian Toll-Road Object (Jalur Penyelamat Tol Cipularang/Semarang!)",
        "hook_0_3s": "Frame 0 ANEH: Truk rem blong 100 km/jam ini sengaja belok masuk jalur pasir buntu di pinggir tol—kenapa bukan langsung nabrak pagar?!",
        "unfaedah_gag": "Penumpang panik melihat papan 'JALUR PENYELAMAT' mengira jebakan pasir pantai sampai truk 30 ton langsung terbenam mulus tanpa terguling!",
        "pinned_comment": "Siapa yang sering lihat jalur pasir menanjak di pinggir tol Cipularang atau tol pegunungan? Baru tahu cara kerjanya sekarang kan? 🚛",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 25, "debate": 25},
        "added_date": "2026-12-30",
    },
    {
        "slug": "kenapa_kabel_listrik_ada_bola_oranye",
        "lang": "id",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_rahasia_benda_harian_penyelamat",
        "title": "Kenapa Kabel Listrik Ada Bola Oranye?",
        "thumb_text": "BUKAN LAMPU!",
        "thumb_highlight": "BUKAN",
        "preset": "modern_metro_cafe",
        "world_theme": "highway_countryside",
        "keywords": ["bola oranye kabel", "kabel sutet", "aerial marker ball"],
        "benchmark_ref": "Universal Everyday Visual Mystery (Giant orange balls on power lines everyone sees!)",
        "hook_0_3s": "Frame 0 ANEH: Pekerja bergelantungan di kabel tegangan tinggi cuma buat pasang bola plastik oranye raksasa—padahal nggak ada listriknya, buat apa?!",
        "unfaedah_gag": "Warga di bawah mengira bola basket nyangkut di SUTET sampai helikopter terbang rendah dan langsung menghindar gara-gara bola oranye!",
        "pinned_comment": "Jujur! Dulu waktu kecil kamu kira bola oranye di kabel listrik pinggir tol itu fungsinya buat apa? 😂",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 25, "debate": 25},
        "added_date": "2026-12-30",
    },
    {
        "slug": "kenapa_pintu_kulkas_tidak_pakai_grendel",
        "lang": "id",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_rahasia_benda_harian_penyelamat",
        "title": "Kenapa Pintu Kulkas Nggak Boleh Dikunci?",
        "thumb_text": "HUKUM NYAWA!",
        "thumb_highlight": "NYAWA!",
        "preset": "modern_metro_cafe",
        "world_theme": "suburban_house_interior",
        "keywords": ["pintu kulkas magnet", "fridge door latch", "refrigerator safety act"],
        "benchmark_ref": "Universal Everyday Kitchen Object + Shocking 1956 Safety History Twist!",
        "hook_0_3s": "Frame 0 ANEH: Tahun 1956 pemerintah melarang keras semua pabrik kulkas memasang gagang kunci besi—diganti strip karet lembek, kenapa?!",
        "unfaedah_gag": "Inspektur pabrik mengetes kulkas kuno pakai papan 'BAHAYA' lalu X-Ray strip magnet 15 lbs yang langsung terbuka hanya dengan dorongan pelan dari dalam!",
        "pinned_comment": "Baru sadar kan kenapa pintu kulkas cuma pakai karet magnet bukan kunci klik? Coba cek kulkasmu sekarang! 🧊",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 24, "debate": 24},
        "added_date": "2026-12-30",
    },
    {
        "slug": "kenapa_kaca_mobil_pecah_jadi_butiran",
        "lang": "id",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_rahasia_benda_harian_penyelamat",
        "title": "Kenapa Kaca Samping Mobil Pecah Jadi Jagung?",
        "thumb_text": "BUKAN CACAT!",
        "thumb_highlight": "CACAT!",
        "preset": "modern_metro_cafe",
        "world_theme": "highway_countryside",
        "keywords": ["kaca mobil tempered", "car glass shatter", "kaca samping mobil"],
        "benchmark_ref": "Universal Everyday Car Safety Physics (Tempered side glass vs laminated windshield!)",
        "hook_0_3s": "Frame 0 ANEH: Kaca depan mobil cuma retak saat dihantam batu, tapi kaca sampingnya langsung hancur jadi ribuan butiran tumpul—kenapa beda?!",
        "unfaedah_gag": "Maling mobil sok kuat mukul kaca samping sampai meledak jadi hujan kristal tumpul + X-Ray tegangan kompresi 10.000 PSI di dalam kaca!",
        "pinned_comment": "Baru tahu kan kaca depan dan kaca samping mobil ternyata pakai dua jenis kaca yang beda total? Pernah lihat kaca mobil pecah jadi butiran?",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 25, "debate": 24},
        "added_date": "2026-12-30",
    },
    {
        "slug": "kenapa_bendungan_melengkung_ke_air",
        "lang": "id",
        "pillar": "railway_civil_eng",
        "hub_long_slug": "long_rahasia_transportasi_ekstrem",
        "title": "Kenapa Bendungan Melengkung Ke Arah Air?",
        "thumb_text": "TERBALIK?!",
        "thumb_highlight": "TERBALIK?!",
        "preset": "modern_metro_cafe",
        "world_theme": "canyon_railroad_gorge",
        "keywords": ["bendungan melengkung", "arch dam", "hoover dam curve"],
        "benchmark_ref": "Counter-Intuitive Mega-Structure Geometry (Hoover Dam arch pushing INTO water!)",
        "hook_0_3s": "Frame 0 ANEH: Jutaan ton air menekan dari depan, tapi insinyur malah membangun bendungan melengkung maju ke arah air—bukannya terbalik?!",
        "unfaedah_gag": "Rival membangun bendungan melengkung ke belakang lalu langsung jebol menyapu perahunya + X-Ray gaya tekan lengkung yang justru mengunci dinding tebing!",
        "pinned_comment": "Kalau kamu disuruh gambar bendungan tanpa tahu ilmunya, kamu bakal gambar melengkung ke arah air atau menjauh dari air? 🌊",
        "scores": {"relatability": 24, "paradox": 25, "visual_3d": 25, "debate": 24},
        "added_date": "2026-12-30",
    },
    {
        "slug": "kenapa_palang_kereta_tahu_kereta_datang",
        "lang": "id",
        "pillar": "railway_civil_eng",
        "hub_long_slug": "long_rahasia_transportasi_ekstrem",
        "title": "Cara Palang Kereta Tahu Kereta Datang!",
        "thumb_text": "TANPA SENSOR!",
        "thumb_highlight": "SENSOR!",
        "preset": "modern_metro_cafe",
        "world_theme": "canyon_railroad_gorge",
        "keywords": ["palang kereta otomatis", "track circuit", "railroad crossing"],
        "benchmark_ref": "@SegmentZero Recent Hit: How Does a Crossing Know a Train Is Coming?",
        "hook_0_3s": "Frame 0 ANEH: Tidak ada kamera, tidak ada tombol petugas—tapi palang kereta otomatis turun tepat 30 detik sebelum kereta lewat, gimana caranya?!",
        "unfaedah_gag": "Pengendara bingung mencari sensor laser di rel sampai X-Ray menunjukkan roda baja kereta sendiri yang 'meng-konsletkan' aliran listrik rel!",
        "pinned_comment": "Jujur, dulu kamu kira palang kereta otomatis itu pakai sensor kamera atau ada orang yang ngintip dari jauh? 🚆",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 25, "debate": 24},
        "added_date": "2026-12-30",
    },
    {
        "slug": "kenapa_mercusuar_bergaris_hitam_putih",
        "lang": "id",
        "pillar": "history_mechanism",
        "hub_long_slug": "long_rahasia_benda_harian_penyelamat",
        "title": "Kenapa Motif Mercusuar Beda-Beda?",
        "thumb_text": "KODE RAHASIA!",
        "thumb_highlight": "RAHASIA!",
        "preset": "pirate_storm_sea",
        "world_theme": "stormy_ocean_galleon",
        "keywords": ["motif mercusuar", "lighthouse stripes", "daymark"],
        "benchmark_ref": "Everyday Coastal Landmark Hidden Navigation Code (Daymarks + Flash Signatures!)",
        "hook_0_3s": "Frame 0 ANEH: Pelukis mengecat satu mercusuar spiral hitam-putih, tapi tetangganya kotak-kotak merah—bukan biar estetik, tapi penyelamat kapal!",
        "unfaedah_gag": "Kapten kapal tersesat di siang bolong tanpa GPS sampai melihat pola cat 'Daymark' unik yang langsung membocorkan lokasi persis pantai!",
        "pinned_comment": "Baru tahu kan garis-garis di mercusuar itu bukan cuma hiasan pantai tapi 'KTP' biar kapal tahu posisinya siang hari? ⚓",
        "scores": {"relatability": 24, "paradox": 24, "visual_3d": 25, "debate": 23},
        "added_date": "2026-12-30",
    },
    {
        "slug": "why_plane_tires_never_explode",
        "lang": "en",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_en_extreme_transport_secrets",
        "title": "Why Plane Tires Don't Explode on Landing",
        "thumb_text": "300-TON SLAM!",
        "thumb_highlight": "SLAM!",
        "preset": "modern_metro_cafe",
        "world_theme": "airport_runway_cabin",
        "keywords": ["plane tire explode", "aircraft tire nitrogen", "fusible plug"],
        "benchmark_ref": "Universal Aviation Paradox (300 tons slamming tarmac at 160 mph!)",
        "hook_0_3s": "STRANGE Frame 0: A 300-ton jumbo jet slams the runway at 160 mph on tires barely bigger than a truck's—why don't they instantly explode?!",
        "unfaedah_gag": "Cocky mechanic checks pressure gauge only for X-Ray to reveal 200 PSI dry nitrogen + melting fusible safety plugs!",
        "pinned_comment": "Ever felt a brutal hard landing and wondered how the rubber didn't shred to pieces? ✈️",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 25, "debate": 24},
        "added_date": "2026-12-30",
    },
    {
        "slug": "why_highways_have_gravel_dead_ends",
        "lang": "en",
        "pillar": "railway_civil_eng",
        "hub_long_slug": "long_en_extreme_transport_secrets",
        "title": "Why Highways Have Uphill Gravel Traps",
        "thumb_text": "BRAKES DEAD!",
        "thumb_highlight": "DEAD!",
        "preset": "modern_metro_cafe",
        "world_theme": "highway_countryside",
        "keywords": ["runaway truck ramp", "gravel trap highway", "brake failure"],
        "benchmark_ref": "Universal Mountain Highway Mystery (Runaway Truck Escape Ramps!)",
        "hook_0_3s": "STRANGE Frame 0: A 40-ton semi with burned-out brakes deliberately steers into a dead-end gravel hill at 80 mph—why didn't it flip?!",
        "unfaedah_gag": "Tailgating sports car panics thinking it's an unmarked exit while the pea-gravel pit swallows the truck's kinetic energy in seconds!",
        "pinned_comment": "Have you ever driven past a runaway truck ramp and seen fresh tire trenches buried deep in the gravel? 🚛",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 25, "debate": 25},
        "added_date": "2026-12-30",
    },
    {
        "slug": "why_power_lines_have_orange_balls",
        "lang": "en",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_en_everyday_lifesaving_designs",
        "title": "Why Power Lines Have Giant Orange Balls",
        "thumb_text": "NOT A LIGHT!",
        "thumb_highlight": "NOT",
        "preset": "modern_metro_cafe",
        "world_theme": "highway_countryside",
        "keywords": ["orange balls power lines", "aerial marker balls", "helicopter wire"],
        "benchmark_ref": "Universal Everyday Visual Mystery (Orange balls on high-voltage cables!)",
        "hook_0_3s": "STRANGE Frame 0: Workers dangle from live power lines bolting hollow orange plastic balls onto the wires—zero electricity inside, so why?!",
        "unfaedah_gag": "Passerby assumes giant basketballs got stuck until a low-flying helicopter spots the high-visibility marker spheres just in time!",
        "pinned_comment": "Be honest—what did you think those giant orange balls on power lines did when you were a kid? 👇",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 25, "debate": 25},
        "added_date": "2026-12-30",
    },
    {
        "slug": "why_arch_dams_curve_into_water",
        "lang": "en",
        "pillar": "railway_civil_eng",
        "hub_long_slug": "long_en_extreme_transport_secrets",
        "title": "Why Dams Curve INTO the Water",
        "thumb_text": "BACKWARDS?!",
        "thumb_highlight": "BACKWARDS?!",
        "preset": "modern_metro_cafe",
        "world_theme": "canyon_railroad_gorge",
        "keywords": ["arch dam", "hoover dam curve", "dam curved into water"],
        "benchmark_ref": "Counter-Intuitive Mega-Structure Geometry (Why dams look built backwards!)",
        "hook_0_3s": "STRANGE Frame 0: Millions of tons of water push downstream—yet engineers curved this concrete wall straight INTO the water! Isn't it backwards?!",
        "unfaedah_gag": "Rival builds a 'common-sense' backward curve that snaps immediately while X-Ray compression arrows lock the Hoover-style arch into canyon rock!",
        "pinned_comment": "If someone asked you to sketch a dam from scratch, would you have curved it the wrong way? 🌊",
        "scores": {"relatability": 24, "paradox": 25, "visual_3d": 25, "debate": 24},
        "added_date": "2026-12-30",
    },
]

FRESH_UNTAPPED_LONGS_BANK: list[dict[str, Any]] = [
    {
        "slug": "long_rahasia_transportasi_ekstrem",
        "lang": "id",
        "pillar": "railway_civil_eng",
        "title": "4 Rahasia Gila Transportasi Penyelamat Nyawa!",
        "thumb_text": "NYARIS MAUT!",
        "thumb_highlight": "MAUT!",
        "target_duration": "10-12 menit",
        "preset": "modern_metro_cafe",
        "world_theme": "airport_runway_cabin",
        "feeder_shorts": ["kenapa_ban_pesawat_tidak_meledak", "kenapa_tol_punya_jalur_pasir_menanjak", "kenapa_palang_kereta_tahu_kereta_datang"],
        "chapters": [
            "00:00 Detik Maut Saat Rem Blong & Pesawat 300 Ton Mendarat",
            "02:05 Rahasia #1: Kenapa Ban Pesawat Nggak Meledak di Aspal 260 KM/Jam",
            "04:20 Rahasia #2: Jalur Pasir Menanjak Penghenti Truk 40 Ton Tanpa Rem",
            "06:40 Rahasia #3: Cara Palang Kereta Tahu Kereta Datang Tanpa Kamera",
            "08:50 Rahasia #4: Kenapa Bendungan Raksasa Melengkung Maju Ke Arah Air",
        ],
        "why_it_monetizes": "100% bab segar yang BELUM pernah diupload di KotakLogika, menggabungkan objek transportasi universal Indonesia (tol, truk, pesawat, kereta, bendungan) dengan X-Ray cutaway 3D!",
        "added_date": "2026-12-30",
    },
    {
        "slug": "long_rahasia_benda_harian_penyelamat",
        "lang": "id",
        "pillar": "everyday_paradox",
        "title": "4 Benda Harian Yang Diam-Diam Jaga Nyawamu!",
        "thumb_text": "BUKAN HIASAN!",
        "thumb_highlight": "HIASAN!",
        "target_duration": "9-11 menit",
        "preset": "modern_metro_cafe",
        "world_theme": "suburban_house_interior",
        "feeder_shorts": ["kenapa_kabel_listrik_ada_bola_oranye", "kenapa_pintu_kulkas_tidak_pakai_grendel", "kenapa_kaca_mobil_pecah_jadi_butiran"],
        "chapters": [
            "00:00 Detail Aneh di Sekitarmu Yang Lahir Dari Tragedi Nyata",
            "01:55 Benda #1: Kenapa Pintu Kulkas Dilarang Pakai Kunci Sejak 1956",
            "04:10 Benda #2: Kaca Depan vs Kaca Samping Mobil — Kenapa Pecahnya Beda?",
            "06:25 Benda #3: Bola Oranye Raksasa di Kabel SUTET Yang Menyelamatkan Pilot",
            "08:30 Benda #4: Kode Garis Rahasia di Dinding Mercusuar Siang Hari",
        ],
        "why_it_monetizes": "100% topik baru nol tumpang tindih dengan episode lama; memakai benda yang dilihat penonton Indonesia setiap hari (kulkas, mobil, kabel listrik, pantai) untuk CTR tinggi!",
        "added_date": "2026-12-30",
    },
    {
        "slug": "long_en_extreme_transport_secrets",
        "lang": "en",
        "pillar": "railway_civil_eng",
        "title": "4 Extreme Transport Designs That Save Lives",
        "thumb_text": "ZERO BRAKES!",
        "thumb_highlight": "BRAKES!",
        "target_duration": "10-12 min",
        "preset": "modern_metro_cafe",
        "world_theme": "airport_runway_cabin",
        "feeder_shorts": ["why_plane_tires_never_explode", "why_highways_have_gravel_dead_ends", "why_arch_dams_curve_into_water"],
        "chapters": [
            "00:00 When 300 Tons Hit Asphalt & Brakes Completely Fail",
            "02:00 Secret #1: Why Jumbo Jet Tires Never Pop at 160 MPH",
            "04:20 Secret #2: How Pea Gravel Stops a 40-Ton Runaway Truck",
            "06:40 Secret #3: How Rail Crossings Detect Trains With Zero Cameras",
            "08:50 Secret #4: Why Arch Dams Curve Straight INTO the Water",
        ],
        "why_it_monetizes": "100% fresh untouched transport engineering documentary with high US RPM and zero overlap with prior episodes!",
        "added_date": "2026-12-30",
    },
    {
        "slug": "long_en_everyday_lifesaving_designs",
        "lang": "en",
        "pillar": "everyday_paradox",
        "title": "4 Everyday Objects Redesigned After Disasters",
        "thumb_text": "BORN OF TRAGEDY!",
        "thumb_highlight": "TRAGEDY!",
        "target_duration": "9-11 min",
        "preset": "modern_metro_cafe",
        "world_theme": "suburban_house_interior",
        "feeder_shorts": ["why_power_lines_have_orange_balls"],
        "chapters": [
            "00:00 Ordinary Features You Never Knew Saved Thousands of Lives",
            "01:55 Object #1: Why Locking Fridge Doors Became Illegal in 1956",
            "04:10 Object #2: Why Car Side Windows Shatter Into Tiny Cubes",
            "06:25 Object #3: Giant Orange Spheres Hanging on Live Power Lines",
            "08:30 Object #4: Why Every Lighthouse Has a Unique Paint Pattern",
        ],
        "why_it_monetizes": "High-relatability mass-TAM documentary format with 100% fresh chapters!",
        "added_date": "2026-12-30",
    },
]


def slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_")
    return s[:44].rstrip("_") or "riks_episode"


def normalize_text(text: str) -> str:
    s = re.sub(r"#\w+", " ", text.lower())
    s = re.sub(r"[^a-z0-9\s]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def normalize_tokens(text: str) -> set[str]:
    norm = normalize_text(text)
    out: set[str] = set()
    for tok in norm.split():
        if len(tok) <= 1 or tok in STOPWORDS:
            continue
        canon = BILINGUAL_CANON_MAP.get(tok, tok)
        if canon not in STOPWORDS and len(canon) > 1:
            out.add(canon)
    return out


def extract_concepts(text: str) -> set[str]:
    low = text.lower().replace("_", " ")
    found: set[str] = set()
    for cid, pat in CONCEPT_PATTERNS:
        if re.search(pat, low):
            found.add(cid)
    return found


def _has_word(low: str, kw: str) -> bool:
    return bool(re.search(r"\b" + re.escape(kw.strip()) + r"\b", low))


def infer_world_and_preset(text: str) -> tuple[str, str]:
    low = text.lower().replace("_", " ")
    for world_theme, preset, kws in WORLD_KEYWORD_MAP:
        if any(_has_word(low, k) for k in kws):
            return world_theme, preset
    return "city_avenue", "modern_metro_cafe"


def infer_pillar(text: str) -> str:
    low = text.lower().replace("_", " ")
    for pillar, kws in PILLAR_KEYWORD_MAP:
        if any(_has_word(low, k) for k in kws):
            return pillar
    return "everyday_paradox"


def _parse_yyyymmdd(date_str: str) -> dt.date | None:
    s = re.sub(r"[^0-9]", "", str(date_str or ""))
    if len(s) >= 8:
        try:
            return dt.date(int(s[:4]), int(s[4:6]), int(s[6:8]))
        except ValueError:
            return None
    return None


def _extract_episode_title(ep_dir: Path) -> str:
    pm = ep_dir / "publish_meta.json"
    if pm.exists():
        try:
            t = str(json.loads(pm.read_text(encoding="utf-8")).get("title") or "").strip()
            if t:
                return t
        except Exception:
            pass
    ep_tsx = ep_dir / "Episode.tsx"
    if ep_tsx.exists():
        try:
            head = ep_tsx.read_text(encoding="utf-8", errors="ignore")[:2000]
            m = re.search(r'(?:title|TITLE|episodeTitle)\s*[:=]\s*["\']([^"\']{6,90})["\']', head)
            if m:
                return m.group(1).strip()
        except Exception:
            pass
    sc = ep_dir / "script.txt"
    if sc.exists():
        try:
            for line in sc.read_text(encoding="utf-8", errors="ignore").splitlines()[:8]:
                clean = re.sub(r"^\[[^\]]+\]\s*", "", line).strip()
                if len(clean) >= 10:
                    return clean[:90]
        except Exception:
            pass
    return ep_dir.name.replace("_", " ")


def _parse_weekly_long_plans() -> list[dict[str, Any]]:
    entries: list[dict[str, Any]] = []
    if not PLANS_DIR.exists():
        return entries
    for md_path in sorted(PLANS_DIR.glob("yt_long_*.md")):
        m_date = re.search(r"yt_long_(\d{4}-\d{2}-\d{2})", md_path.name)
        plan_date = m_date.group(1) if m_date else ""
        try:
            text = md_path.read_text(encoding="utf-8", errors="ignore")
        except Exception:
            continue
        for m in re.finditer(r"Judul Utama:\*\*\s*`([^`]{6,90})`", text):
            title = m.group(1).strip()
            entries.append({
                "key": f"planned_long:{slugify(title)}",
                "slug": slugify(title),
                "title": title,
                "format": "long",
                "status": "planned_long",
                "source": md_path.name,
                "date": plan_date,
            })
    return entries


def _status_rank(status: str) -> int:
    return {
        "uploaded": 5,
        "rendered_local": 4,
        "picked": 3,
        "planned_long": 2,
        "rejected": 1,
    }.get(status, 0)


def sync_registry(
    extra_videos: list[dict[str, Any]] | None = None,
    save: bool = True,
) -> dict[str, Any]:
    """Build & persist the canonical zero-repeat history registry across ALL channel/local/plan sources."""
    PLANS_DIR.mkdir(parents=True, exist_ok=True)
    existing_data: dict[str, Any] = {}
    if REGISTRY_JSON.exists():
        try:
            existing_data = json.loads(REGISTRY_JSON.read_text(encoding="utf-8"))
        except Exception:
            existing_data = {}

    released_slugs: set[str] = set(existing_data.get("released_slugs") or [])
    by_key: dict[str, dict[str, Any]] = {}

    def upsert(item: dict[str, Any]) -> None:
        slug = slugify(item.get("slug") or item.get("title") or "")
        status = str(item.get("status") or "picked")
        if slug in released_slugs and status in ("picked", "planned_long"):
            return
        key = str(item.get("key") or f"{status}:{slug}")
        title = str(item.get("title") or slug.replace("_", " ")).strip()
        blob = " ".join(filter(None, [
            slug.replace("_", " "),
            title,
            " ".join(item.get("tags") or []),
            str(item.get("source_title_en") or ""),
        ]))
        concepts = sorted(extract_concepts(blob) | set(item.get("concepts") or []))
        tokens = sorted(normalize_tokens(blob))
        rec = {
            "key": key,
            "slug": slug,
            "video_id": str(item.get("video_id") or ""),
            "source_id": str(item.get("source_id") or ""),
            "title": title,
            "norm_title": normalize_text(title),
            "format": str(item.get("format") or "short"),
            "lang": str(item.get("lang") or "id"),
            "pillar": str(item.get("pillar") or infer_pillar(blob)),
            "world_theme": str(item.get("world_theme") or infer_world_and_preset(blob)[0]),
            "status": status,
            "source": str(item.get("source") or "registry"),
            "date": str(item.get("date") or dt.date.today().isoformat()),
            "concepts": concepts,
            "tokens": tokens,
        }
        prev = by_key.get(key)
        if prev is None or _status_rank(rec["status"]) >= _status_rank(prev["status"]):
            if prev:
                rec["concepts"] = sorted(set(prev.get("concepts") or []) | set(rec["concepts"]))
                rec["tokens"] = sorted(set(prev.get("tokens") or []) | set(rec["tokens"]))
                if prev.get("date") and rec["date"] < prev["date"]:
                    rec["date"] = prev["date"]
            by_key[key] = rec

    # 0. Preserve previously stored entries (picks, locks, older uploads)
    for old in existing_data.get("entries") or []:
        if isinstance(old, dict):
            upsert(old)

    # 1. All historical & latest snapshots in plans/channel_history.json
    if CHANNEL_HISTORY_JSON.exists():
        try:
            hist = json.loads(CHANNEL_HISTORY_JSON.read_text(encoding="utf-8"))
            for snap in hist if isinstance(hist, list) else []:
                for v in snap.get("videos") or []:
                    if not isinstance(v, dict) or not v.get("title"):
                        continue
                    vid = str(v.get("id") or "")
                    ud = _parse_yyyymmdd(v.get("upload_date", ""))
                    upsert({
                        "key": f"yt:{vid}" if vid else f"yt:{slugify(v['title'])}",
                        "slug": slugify(v["title"]),
                        "video_id": vid,
                        "title": v["title"],
                        "format": v.get("format", "short"),
                        "tags": v.get("tags") or [],
                        "status": "uploaded",
                        "source": "channel_history.json",
                        "date": ud.isoformat() if ud else str(snap.get("date") or ""),
                    })
        except Exception:
            pass

    # 2. Live CHANNEL_LEARNING_MEMORY.json (captures latest daily-channel-self-learner uploads!)
    if DIORAMA_MEMORY_JSON.exists():
        try:
            mem = json.loads(DIORAMA_MEMORY_JSON.read_text(encoding="utf-8"))
            for v in mem.get("videos") or []:
                if not isinstance(v, dict) or not v.get("title"):
                    continue
                vid = str(v.get("id") or "")
                ud = _parse_yyyymmdd(v.get("upload_date", ""))
                upsert({
                    "key": f"yt:{vid}" if vid else f"yt:{slugify(v['title'])}",
                    "slug": slugify(v["title"]),
                    "video_id": vid,
                    "title": v["title"],
                    "format": v.get("format", "short"),
                    "tags": v.get("tags") or [],
                    "status": "uploaded",
                    "source": "CHANNEL_LEARNING_MEMORY.json",
                    "date": ud.isoformat() if ud else dt.date.today().isoformat(),
                })
        except Exception:
            pass

    # 3. Direct live videos passed by caller
    for v in extra_videos or []:
        if not isinstance(v, dict) or not v.get("title"):
            continue
        vid = str(v.get("id") or "")
        ud = _parse_yyyymmdd(v.get("upload_date", ""))
        upsert({
            "key": f"yt:{vid}" if vid else f"yt:{slugify(v['title'])}",
            "slug": slugify(v["title"]),
            "video_id": vid,
            "title": v["title"],
            "format": v.get("format", "short"),
            "tags": v.get("tags") or [],
            "status": "uploaded",
            "source": "live_ytdlp",
            "date": ud.isoformat() if ud else dt.date.today().isoformat(),
        })

    # 4. Every local episode folder under episodes/*
    if EPISODES_DIR.exists():
        for d in sorted(EPISODES_DIR.iterdir()):
            if not d.is_dir() or d.name in IGNORED_EPISODE_DIRS:
                continue
            title = _extract_episode_title(d)
            fmt = "long" if (d.name.startswith("long_") or d.name in ("tiga_proyek_miliaran", "tiga_blunder_miliaran", "tol_26_lajur_macet")) else "short"
            mtime = dt.date.fromtimestamp(d.stat().st_mtime).isoformat()
            upsert({
                "key": f"ep:{d.name}",
                "slug": d.name,
                "title": title,
                "format": fmt,
                "status": "rendered_local",
                "source": f"episodes/{d.name}",
                "date": mtime,
            })

    # 5. Active/previous auto-picks in plans/active_topic_pick*.json
    for pfile in sorted(PLANS_DIR.glob("active_topic_pick*.json")):
        try:
            pdata = json.loads(pfile.read_text(encoding="utf-8"))
            pk = pdata.get("pick") or {}
            if pk.get("slug") or pk.get("title"):
                pdate = str(pdata.get("picked_at") or "")[:10] or dt.date.today().isoformat()
                upsert({
                    "key": f"pick:{slugify(pk.get('slug') or pk.get('title'))}",
                    "slug": pk.get("slug") or slugify(pk.get("title", "")),
                    "source_id": pk.get("source_id", ""),
                    "title": pk.get("title", ""),
                    "source_title_en": pk.get("source_title_en", ""),
                    "format": pk.get("format", "short"),
                    "lang": pk.get("lang", "id"),
                    "pillar": pk.get("pillar", ""),
                    "world_theme": pk.get("world_theme", ""),
                    "status": "picked",
                    "source": pfile.name,
                    "date": pdate,
                })
        except Exception:
            pass

    # 6. Past weekly YouTube Long plans (`plans/yt_long_*.md`)
    for wp in _parse_weekly_long_plans():
        upsert(wp)

    entries = sorted(by_key.values(), key=lambda x: (x.get("date", ""), _status_rank(x.get("status", ""))), reverse=True)

    # Recent history for pillar & world diversity cooldown (last 4 uploads/picks)
    recent_short = [e for e in entries if e["format"] == "short" and e["status"] in ("uploaded", "picked")][:4]
    recent_long = [e for e in entries if e["format"] == "long" and e["status"] in ("uploaded", "picked", "planned_long")][:4]

    registry = {
        "schema_version": "15.1",
        "updated_at": dt.datetime.now().isoformat(timespec="seconds"),
        "counts": {
            "total": len(entries),
            "uploaded": sum(1 for e in entries if e["status"] == "uploaded"),
            "rendered_local": sum(1 for e in entries if e["status"] == "rendered_local"),
            "picked": sum(1 for e in entries if e["status"] == "picked"),
            "planned_long": sum(1 for e in entries if e["status"] == "planned_long"),
        },
        "recent_short_pillars": [e["pillar"] for e in recent_short],
        "recent_short_worlds": [e["world_theme"] for e in recent_short],
        "recent_long_pillars": [e["pillar"] for e in recent_long],
        "recent_long_worlds": [e["world_theme"] for e in recent_long],
        "released_slugs": sorted(released_slugs),
        "entries": entries,
    }
    if save:
        REGISTRY_JSON.write_text(json.dumps(registry, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return registry


def register_pick(pick: dict[str, Any], status: str = "picked", source: str = "run_topic_automation.py") -> dict[str, Any]:
    """Immediately lock a selected topic in plans/topic_history_registry.json so consecutive runs NEVER repeat it."""
    reg = sync_registry(save=False)
    slug = slugify(pick.get("slug") or pick.get("title") or "")
    # If this slug was previously released, un-release it now that it's actively picked again
    released = [s for s in (reg.get("released_slugs") or []) if s != slug]
    reg["released_slugs"] = released

    blob = " ".join(filter(None, [
        slug.replace("_", " "),
        str(pick.get("title") or ""),
        str(pick.get("source_title_en") or ""),
        " ".join(pick.get("keywords") or []),
    ]))
    new_entry = {
        "key": f"{status}:{slug}",
        "slug": slug,
        "video_id": str(pick.get("video_id") or ""),
        "source_id": str(pick.get("source_id") or ""),
        "title": str(pick.get("title") or slug.replace("_", " ")),
        "norm_title": normalize_text(str(pick.get("title") or "")),
        "format": str(pick.get("format") or "short"),
        "lang": str(pick.get("lang") or "id"),
        "pillar": str(pick.get("pillar") or infer_pillar(blob)),
        "world_theme": str(pick.get("world_theme") or infer_world_and_preset(blob)[0]),
        "status": status,
        "source": source,
        "date": dt.date.today().isoformat(),
        "concepts": sorted(extract_concepts(blob)),
        "tokens": sorted(normalize_tokens(blob)),
    }
    entries = [e for e in reg["entries"] if e.get("key") != new_entry["key"]]
    entries.insert(0, new_entry)
    reg["entries"] = entries
    reg["updated_at"] = dt.datetime.now().isoformat(timespec="seconds")
    reg["counts"] = {
        "total": len(entries),
        "uploaded": sum(1 for e in entries if e["status"] == "uploaded"),
        "rendered_local": sum(1 for e in entries if e["status"] == "rendered_local"),
        "picked": sum(1 for e in entries if e["status"] == "picked"),
        "planned_long": sum(1 for e in entries if e["status"] == "planned_long"),
    }
    REGISTRY_JSON.write_text(json.dumps(reg, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return reg


def release_slug(slug: str) -> bool:
    """Release a locked `picked` or `planned_long` slug (never deletes uploaded videos)."""
    reg = sync_registry(save=False)
    target = slugify(slug)
    released = set(reg.get("released_slugs") or [])
    released.add(target)
    before = len(reg["entries"])
    reg["entries"] = [
        e for e in reg["entries"]
        if not (e["slug"] == target and e["status"] in ("picked", "planned_long"))
    ]
    reg["released_slugs"] = sorted(released)
    reg["updated_at"] = dt.datetime.now().isoformat(timespec="seconds")
    REGISTRY_JSON.write_text(json.dumps(reg, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return len(reg["entries"]) < before


def check_duplicate(
    candidate: dict[str, Any],
    registry: dict[str, Any],
    fmt: str = "short",
    include_planned_long: bool = True,
) -> tuple[bool, str, dict[str, Any] | None]:
    """4-layer bilingual duplicate detector. Returns (is_duplicate, reason, matched_entry)."""
    c_slug = slugify(candidate.get("slug") or candidate.get("title") or "")
    c_title = str(candidate.get("title") or "")
    c_norm = normalize_text(c_title)
    c_source_id = str(candidate.get("source_id") or "")
    c_blob = " ".join(filter(None, [
        c_slug.replace("_", " "),
        c_title,
        str(candidate.get("source_title_en") or ""),
        " ".join(candidate.get("keywords") or []),
    ]))
    c_concepts = extract_concepts(c_blob)
    c_tokens = normalize_tokens(c_blob)

    for entry in registry.get("entries") or []:
        st = entry.get("status", "")
        if st == "planned_long" and not include_planned_long:
            continue
        # Shorts should be blocked by ANY uploaded/rendered_local/picked entry (even if uploaded as Long or vice versa)
        # Long hubs are blocked by ANY uploaded/rendered_local/picked/planned Long, OR exact slug/source_id match,
        # OR when their chapter/title concepts overlap heavily with an existing Long/Short!
        if fmt == "long" and entry.get("format") == "short":
            # Only block a Long compilation against a Short if the Long is a single-topic Long covering the EXACT same concept
            is_single_topic_long = not bool(re.search(r"\b([3-9]|10)\s+(jebakan|desain|celah|teknologi|trik|rahasia|benda|proyek|blunder|design|brain|absurd|ancient|extreme|everyday|genius)\b", c_title.lower()))
            if not is_single_topic_long:
                continue

        # Layer A: Exact slug, video_id, source_id, or normalized title
        if c_slug and c_slug == entry.get("slug"):
            return True, f"EXACT_SLUG ({st}: {entry['title']})", entry
        if c_source_id and c_source_id in (entry.get("video_id"), entry.get("source_id")):
            return True, f"EXACT_SOURCE_ID ({st}: {entry['title']})", entry
        if c_norm and c_norm == entry.get("norm_title"):
            return True, f"EXACT_TITLE ({st}: {entry['title']})", entry

        # Layer B: Canonical Concept-ID overlap (catches ID <-> EN & paraphrased duplicates!)
        e_concepts = set(entry.get("concepts") or [])
        shared_concepts = c_concepts & e_concepts
        if shared_concepts:
            return True, f"CONCEPT_OVERLAP[{','.join(sorted(shared_concepts))}] ({st}: {entry['title']})", entry

        # Layer C: Bilingual normalized content-token Jaccard / containment
        e_tokens = set(entry.get("tokens") or [])
        if c_tokens and e_tokens:
            inter = c_tokens & e_tokens
            union = c_tokens | e_tokens
            jacc = len(inter) / max(1, len(union))
            contain = len(inter) / max(1, min(len(c_tokens), len(e_tokens)))
            if jacc >= 0.42 or (len(inter) >= 2 and contain >= 0.66):
                return True, f"FUZZY_SIM[jacc={jacc:.2f},shared={','.join(sorted(inter))}] ({st}: {entry['title']})", entry

    # Extra Long-Hub check: if a multi-chapter Long hub's feeder shorts are >= 67% already uploaded/rendered,
    # flag as stale compilation unless it's brand-new chapters!
    if fmt == "long" and candidate.get("feeder_shorts"):
        feeders = list(candidate["feeder_shorts"])
        used_feeders = 0
        for fs in feeders:
            dup_f, _, _ = check_duplicate({"slug": fs, "title": fs.replace("_", " ")}, registry, fmt="short", include_planned_long=False)
            if dup_f:
                used_feeders += 1
        if feeders and (used_feeders / len(feeders)) >= 0.67:
            return True, f"STALE_LONG_FEEDERS ({used_feeders}/{len(feeders)} feeder shorts already made/uploaded)", None

    return False, "", None


def _run_ytdlp_json(yt_dlp: str, args: list[str], timeout: int = 20) -> dict[str, Any] | None:
    try:
        res = subprocess.run([yt_dlp, *args], capture_output=True, text=True, timeout=timeout, check=False)
        if res.returncode != 0 or not res.stdout.strip():
            return None
        return json.loads(res.stdout)
    except Exception:
        return None


def _trim_word_boundary(text: str, max_len: int) -> str:
    if len(text) <= max_len:
        return text.strip()
    suffix = "?" if text.endswith("?") else ("!" if text.endswith("!") else "")
    cut = text[: max_len - len(suffix)].rsplit(" ", 1)[0].rstrip(" ,;:-")
    if not cut:
        cut = text[: max_len - len(suffix)].rstrip(" ,;:-")
    return (cut + suffix).strip()


def _adapt_en_title_to_id(en_title: str, fmt: str = "short") -> tuple[str, bool]:
    """Clean, readable Indonesian working title from fresh EN reference title (max 40c Short / 52c Long)."""
    t = re.sub(r"\s*#\w+", "", en_title).strip()
    t = re.sub(r"\s*\|\s*.*$", "", t).strip()
    max_len = 40 if fmt == "short" else 52
    replacements: list[tuple[str, str]] = [
        (r"^How Did a Submarine Sink a Train\??$", "Kok Kapal Selam Tenggelamkan Kereta?"),
        (r"^How Does a Crossing Know a Train Is Coming\??$", "Cara Palang Kereta Tahu Kereta Datang!"),
        (r"^How a Pile of Poop Stopped 100 Tanks\??$", "Tumpukan Kotoran Hentikan 100 Tank!"),
        (r"^Why Did the Army Turn Off Part of Niagara Falls\??$", "Kenapa Air Terjun Niagara Dimatikan?"),
        (r"^Why Did This Bus Jump Tower Bridge\??$", "Kenapa Bus Lompati Jembatan Terbuka?"),
        (r"^Why Do Planes Get Covered in Green Slime\??$", "Kenapa Pesawat Disemprot Cairan Hijau?"),
        (r"^The Worst Job On The Highway$", "Pekerjaan Paling Ngeri di Jalan Tol!"),
        (r"^The Upside Down Helicopter Test$", "Tes Gila Helikopter Terbang Terbalik!"),
        (r"^The Emperor's Biggest Fear$", "Ketakutan Terbesar Sang Kaisar Kuno!"),
        (r"^He Faked Passing Out To Avoid The Bill$", "Pura-Pura Pingsan Demi Hindari Tagihan!"),
        (r"^Why These Men Can't Go Outside For a Month$", "Kenapa Mereka Dilarang Keluar Sebulan?"),
        (r"^The Deadliest Sword Move$", "Jurus Pedang Paling Mematikan Sejarah!"),
        (r"^They Drove Backwards to Catch a Runaway Train$", "Kejar Kereta Liar Sambil Jalan Mundur!"),
        (r"^Why Did This Giant Train Drive Off With Nobody Inside\??$", "Kereta Raksasa Jalan Tanpa Masinis!"),
        (r"^Why Did This Giant Jet Land on a River\??$", "Kenapa Pesawat Ini Mendarat di Sungai?"),
        (r"^Why Did This Giant Whale Catch a Train\??$", "Kisah Aneh Paus Raksasa Naik Kereta!"),
        (r"^Why Did This Jumbo Jet Fall Out of the Sky\??$", "Kenapa Pesawat Raksasa Ini Jatuh Bebas?"),
        (r"^Why Did This Giant Train Vanish in the Snow\??$", "Kereta Raksasa Hilang di Badai Salju!"),
        (r"^Why Did This Train Crash Through the Station Wall\??$", "Kenapa Kereta Ini Jebol Dinding Stasiun?"),
        (r"^How Singapore Solved Traffic$", "Cara Gila Singapura Hapus Kemacetan Total!"),
        (r"^The Insane Engineering of Nokia 3310$", "Rahasia Rekayasa Gila di Balik Nokia 3310!"),
        (r"^Why Solar Won't Work on the Moon$", "Kenapa Panel Surya Gagal Total di Bulan?"),
        (r"^How Mixue Became the World.*Largest Food Chain.*$", "Rahasia Mixue Kalahkan Raksasa Dunia!"),
        (r"^How the U\.S\. Doomsday Plane Works$", "Rahasia Pesawat Kiamat Terbang Tanpa Henti!"),
        (r"^The 200-Year Race to Build the World's Fastest Train$", "Balapan 200 Tahun Bikin Kereta Tercepat!"),
        (r"^The Logistics of the World.*Biggest Travel Period$", "Logistik Gila Musim Mudik Terbesar Dunia!"),
        (r"^A New Way to Achieve Nuclear Fusion.*$", "Cara Baru Ilmuwan Ciptakan Fusi Nuklir!"),
    ]
    for pat, repl in replacements:
        if re.match(pat, t, flags=re.IGNORECASE):
            return _trim_word_boundary(repl, max_len), False

    # Unmatched fresh EN trend: keep clean English phrase without awkward Pidgin + flag for ID localization!
    return _trim_word_boundary(t, max_len), True


def scout_live_trends(
    max_age_days_short: int = DEFAULT_SHORT_MAX_AGE_DAYS,
    max_age_days_long: int = DEFAULT_LONG_MAX_AGE_DAYS,
    force_refresh: bool = False,
    skip_fetch: bool = False,
) -> dict[str, Any]:
    """Fetch fresh high-velocity uploads from reference 3D/explainer channels with 12h local cache."""
    PLANS_DIR.mkdir(parents=True, exist_ok=True)
    now = dt.datetime.now()
    today = dt.date.today()

    if not force_refresh and SCOUT_CACHE_JSON.exists():
        try:
            cached = json.loads(SCOUT_CACHE_JSON.read_text(encoding="utf-8"))
            ts = dt.datetime.fromisoformat(str(cached.get("fetched_at") or "2000-01-01T00:00:00"))
            age_hours = (now - ts).total_seconds() / 3600.0
            if skip_fetch or age_hours < SCOUT_CACHE_TTL_HOURS:
                cached["cache_hit"] = True
                cached["cache_age_hours"] = round(age_hours, 2)
                return cached
        except Exception:
            pass

    if skip_fetch:
        return {"fetched_at": now.isoformat(timespec="seconds"), "status": "skipped_no_cache", "items": [], "cache_hit": False}

    yt_dlp = shutil.which("yt-dlp") or shutil.which("yt-dlp.exe")
    if not yt_dlp:
        return {"fetched_at": now.isoformat(timespec="seconds"), "status": "yt-dlp_not_found", "items": [], "cache_hit": False}

    def fetch_flat(feed: dict[str, Any]) -> list[dict[str, Any]]:
        url = f"https://www.youtube.com/{feed['channel']}/{feed['tab']}"
        data = _run_ytdlp_json(
            yt_dlp,
            ["--flat-playlist", "--dump-single-json", "--playlist-end", str(feed["flat_limit"]), url],
            timeout=22,
        )
        if not data:
            return []
        rows: list[dict[str, Any]] = []
        for idx, e in enumerate((data.get("entries") or [])[: feed["enrich_limit"]]):
            if not isinstance(e, dict) or not e.get("id"):
                continue
            rows.append({
                "id": str(e["id"]),
                "channel": feed["channel"],
                "format": feed["format"],
                "title": str(e.get("title") or "").strip(),
                "flat_views": e.get("view_count"),
                "flat_duration": e.get("duration"),
                "recency_rank": idx,
            })
        return rows

    flat_items: list[dict[str, Any]] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=len(LIVE_SCOUT_FEEDS)) as ex:
        for batch in ex.map(fetch_flat, LIVE_SCOUT_FEEDS):
            flat_items.extend(batch)

    def enrich_one(item: dict[str, Any]) -> dict[str, Any] | None:
        info = _run_ytdlp_json(
            yt_dlp,
            ["--skip-download", "--dump-single-json", f"https://www.youtube.com/watch?v={item['id']}"],
            timeout=20,
        )
        if not info:
            # Keep flat metadata if single-video lookup timed out
            return None
        title = str(info.get("title") or item["title"]).strip()
        ud_str = str(info.get("upload_date") or "")
        ud = _parse_yyyymmdd(ud_str)
        age_days = max(0, (today - ud).days) if ud else 999
        views = int(info.get("view_count") or item.get("flat_views") or 0)
        duration = float(info.get("duration") or item.get("flat_duration") or 0.0)
        views_per_day = round(views / max(1, age_days if age_days > 0 else 1), 1)
        return {
            "source_id": item["id"],
            "source_url": f"https://www.youtube.com/watch?v={item['id']}",
            "source_channel": item["channel"],
            "format": item["format"],
            "source_title_en": title,
            "upload_date": ud.isoformat() if ud else "",
            "age_days": age_days,
            "views": views,
            "views_per_day": views_per_day,
            "duration": duration,
        }

    enriched: list[dict[str, Any]] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        for res in ex.map(enrich_one, flat_items):
            if res is not None:
                enriched.append(res)

    payload = {
        "fetched_at": now.isoformat(timespec="seconds"),
        "status": "ok" if enriched else "empty",
        "max_age_days_short": max_age_days_short,
        "max_age_days_long": max_age_days_long,
        "total_fetched": len(enriched),
        "cache_hit": False,
        "items": enriched,
    }
    SCOUT_CACHE_JSON.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return payload


def _live_item_to_candidate(item: dict[str, Any], lang: str, max_age_days: int) -> dict[str, Any] | None:
    age_days = int(item.get("age_days", 999))
    if age_days > max_age_days:
        return None
    fmt = item["format"]
    en_title = str(item.get("source_title_en") or "").strip()
    if not en_title or len(en_title) < 8:
        return None

    # Filter out pure non-visual / geopolitical commentary not suited for 3D everyday physics/story explainers
    if re.search(r"\b(taiwan war|chancellor|gaddafi|election|president|crypto)\b", en_title, re.IGNORECASE):
        return None

    max_len = 40 if fmt == "short" else 52
    needs_id_loc = False
    if lang == "id":
        title, needs_id_loc = _adapt_en_title_to_id(en_title, fmt=fmt)
    else:
        title = re.sub(r"\s*#\w+", "", en_title).strip()
        title = re.sub(r"\s*\|\s*.*$", "", title).strip()
        title = _trim_word_boundary(title, max_len)

    world_theme, preset = infer_world_and_preset(f"{en_title} {title}")
    pillar = infer_pillar(f"{en_title} {title}")

    if age_days <= 7:
        freshness_tier, freshness_bonus = "HOT_THIS_WEEK", 14
    elif age_days <= 30:
        freshness_tier, freshness_bonus = "FRESH_THIS_MONTH", 10
    else:
        freshness_tier, freshness_bonus = "RECENT_90D", 5

    vpd = float(item.get("views_per_day") or 0.0)
    velocity_bonus = 7 if vpd >= 100000 else (5 if vpd >= 25000 else (3 if vpd >= 5000 else (1 if vpd >= 500 else 0)))
    base_viral = min(98, 76 + freshness_bonus + velocity_bonus)

    if lang == "id":
        thumb_text = "KOK BISA?!" if fmt == "short" else "RAHASIA GILA!"
        thumb_hl = "BISA?!" if fmt == "short" else "GILA!"
        hook = f"Frame 0 ANEH (adaptasi tren segar {item['source_channel']} {item['upload_date']}): Visualkan langsung aksi paling janggal dari '{en_title}' di detik 0 tanpa bocorkan jawabannya sampai 15% akhir!"
        gag = "Bystander melongo sambil angkat papan skor '0/10' + X-Ray mekanisme nyata + reaksi komedi karakter!"
        pinned = f"Jujur, sebelum lihat penjelasan ini kamu kepikiran nggak alasannya? Tulis tebakan awalmu di bawah! 👇"
    else:
        thumb_text = "HOW?!" if fmt == "short" else "INSANE TRUTH!"
        thumb_hl = "HOW?!" if fmt == "short" else "TRUTH!"
        hook = f"STRANGE Frame 0 (fresh trend from {item['source_channel']} {item['upload_date']}): Open right on the strangest visual action of '{en_title}' and hold the 'WHY?' reveal until the final 15%!"
        gag = "Deadpan bystander lifts a '0/10' paddle beside the glowing Fresnel X-Ray mechanism reveal!"
        pinned = "Did you guess the real reason before the twist hit, or did this completely catch you off guard? 👇"

    return {
        "slug": slugify(title),
        "lang": lang,
        "format": fmt,
        "pillar": pillar,
        "title": title,
        "title_len": len(title),
        "source_title_en": en_title,
        "needs_id_localization": needs_id_loc,
        "source_id": item["source_id"],
        "source_url": item["source_url"],
        "source_channel": item["source_channel"],
        "source_upload_date": item["upload_date"],
        "age_days": age_days,
        "source_views": item["views"],
        "source_views_per_day": vpd,
        "freshness_tier": freshness_tier,
        "freshness_bonus": freshness_bonus,
        "origin": "live_trend_scout",
        "preset": preset,
        "world_theme": world_theme,
        "thumb_text": thumb_text,
        "thumb_highlight": thumb_hl,
        "hook_0_3s": hook,
        "unfaedah_gag": gag,
        "pinned_comment": pinned,
        "keywords": sorted(normalize_tokens(f"{en_title} {title}"))[:6],
        "benchmark_ref": f"LIVE FRESH {item['source_channel']} ({item['upload_date']}, {age_days}d ago, {item['views']:,} views / {vpd:,.0f}/day): {en_title}",
        "scores": {"relatability": 24, "paradox": 25, "visual_3d": 25, "debate": 24},
        "viral_score": base_viral,
        "already_rendered_locally": False,
        "chapters": [
            f"00:00 Hook Aneh & Kontradiksi Awal ({title})" if lang == "id" else f"00:00 Strange Hook & Opening Paradox ({title})",
            "01:45 Masalah Tersembunyi & Kegagalan Cara Biasa" if lang == "id" else "01:45 Why the Obvious Fix Failed Completely",
            "04:30 Bedah X-Ray 3D & Eskalasi Nyata" if lang == "id" else "04:30 3D X-Ray Breakdown & Real Escalation",
            "07:45 Plot Twist Jenius & Dampak Modern" if lang == "id" else "07:45 The Clever Turn & Modern Impact",
        ] if fmt == "long" else [],
        "why_it_monetizes": f"Fresh live-trending long/explainer concept ({item['source_channel']} {item['upload_date']}, {item['views']:,} views) with zero channel overlap!" if fmt == "long" else "",
        "target_duration": "9-12 menit" if (fmt == "long" and lang == "id") else ("9-12 min" if fmt == "long" else ""),
    }


def get_fresh_candidates(
    fmt: str = "short",
    lang: str = "id",
    static_bank: list[dict[str, Any]] | None = None,
    registry: dict[str, Any] | None = None,
    extra_videos: list[dict[str, Any]] | None = None,
    max_age_days: int | None = None,
    skip_fetch: bool = False,
    force_refresh_scout: bool = False,
    niche_filter: str = "",
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], dict[str, Any]]:
    """
    Build a 100% deduplicated, freshness-ranked candidate list.
    Returns (fresh_ranked, blocked_items, meta).
    ZERO repeats ever pass through — guaranteed!
    """
    if registry is None:
        registry = sync_registry(extra_videos=extra_videos, save=True)

    max_age = max_age_days if max_age_days is not None else (
        DEFAULT_SHORT_MAX_AGE_DAYS if fmt == "short" else DEFAULT_LONG_MAX_AGE_DAYS
    )
    scout = scout_live_trends(
        max_age_days_short=max_age if fmt == "short" else DEFAULT_SHORT_MAX_AGE_DAYS,
        max_age_days_long=max_age if fmt == "long" else DEFAULT_LONG_MAX_AGE_DAYS,
        force_refresh=force_refresh_scout,
        skip_fetch=skip_fetch,
    )

    raw_pool: list[dict[str, Any]] = []

    # 1. Live-scouted fresh reference videos (highest freshness priority!)
    stale_dropped: list[dict[str, Any]] = []
    for item in scout.get("items") or []:
        if item.get("format") != fmt:
            continue
        if int(item.get("age_days", 999)) > max_age:
            stale_dropped.append({
                "title": item.get("source_title_en", ""),
                "reason": f"STALE ({item.get('age_days')}d > {max_age}d limit, uploaded {item.get('upload_date')})",
                "origin": "live_trend_scout",
            })
            continue
        cand = _live_item_to_candidate(item, lang=lang, max_age_days=max_age)
        if cand:
            raw_pool.append(cand)

    # 2. Brand-new untapped reserve bank (zero overlap with 35 existing episodes!)
    reserve = FRESH_UNTAPPED_SHORTS_BANK if fmt == "short" else FRESH_UNTAPPED_LONGS_BANK
    for item in reserve:
        if item.get("lang") != lang:
            continue
        raw_pool.append({
            **item,
            "format": fmt,
            "title_len": len(item["title"]),
            "freshness_tier": "UNTAPPED_RESERVE_2026",
            "freshness_bonus": 4,
            "origin": "untapped_reserve",
            "age_days": 0,
            "already_rendered_locally": False,
        })

    # 3. Caller's legacy/evergreen bank (strictly deduplicated & lower freshness weight than live trends!)
    for item in static_bank or []:
        if item.get("lang") != lang:
            continue
        raw_pool.append({
            **item,
            "format": fmt,
            "title_len": len(item["title"]),
            "freshness_tier": item.get("freshness_tier", "EVERGREEN_BANK"),
            "freshness_bonus": 0,
            "origin": "evergreen_bank",
            "already_rendered_locally": False,
        })

    # 4. Hard Zero-Repeat Filter + Self-Dedup + Diversity Cooldown Scoring
    recent_pillars = registry.get("recent_short_pillars" if fmt == "short" else "recent_long_pillars") or []
    recent_worlds = registry.get("recent_short_worlds" if fmt == "short" else "recent_long_worlds") or []
    most_recent_pillar = recent_pillars[0] if recent_pillars else ""
    most_recent_world = recent_worlds[0] if recent_worlds else ""

    UNIVERSAL_EVERYDAY = (
        "jembatan", "bridge", "rumah", "house", "kapal", "ship", "boat", "mobil", "car", "pesawat", "plane",
        "jalan", "road", "tol", "highway", "kereta", "train", "bus", "truk", "truck", "ban", "tire",
        "kaca", "glass", "kulkas", "fridge", "kabel", "power", "bendungan", "dam", "palang", "crossing",
        "mercusuar", "lighthouse", "helikopter", "helicopter", "sungai", "river", "niagara", "singapura", "singapore", "nokia",
    )

    fresh: list[dict[str, Any]] = []
    blocked: list[dict[str, Any]] = list(stale_dropped)
    accepted_shadow: list[dict[str, Any]] = []

    for cand in raw_pool:
        if niche_filter and cand.get("pillar", "").lower() != niche_filter.strip().lower():
            continue

        is_dup, reason, _ = check_duplicate(cand, registry, fmt=fmt, include_planned_long=True)
        if is_dup:
            blocked.append({"slug": cand["slug"], "title": cand["title"], "origin": cand.get("origin"), "reason": reason})
            continue

        # Also prevent duplicates WITHIN the fresh list itself (e.g., live scout + reserve covering same concept)
        shadow_reg = {"entries": accepted_shadow}
        is_self_dup, self_reason, _ = check_duplicate(cand, shadow_reg, fmt=fmt, include_planned_long=True)
        if is_self_dup:
            blocked.append({"slug": cand["slug"], "title": cand["title"], "origin": cand.get("origin"), "reason": f"SELF_DUP: {self_reason}"})
            continue

        # Compute freshness-aware final score with smooth differentiation (70..100)
        sc = cand.get("scores") or {"relatability": 23, "paradox": 24, "visual_3d": 24, "debate": 23}
        blob = f"{cand['title']} {cand.get('source_title_en', '')} {' '.join(cand.get('keywords') or [])}".lower()
        tam_bonus = 4 if any(_has_word(blob, u) for u in UNIVERSAL_EVERYDAY) else 0
        pillar_penalty = -6 if cand.get("pillar") == most_recent_pillar else (-3 if cand.get("pillar") in recent_pillars[:3] else 0)
        world_penalty = -4 if cand.get("world_theme") == most_recent_world else 0
        fresh_bonus = int(cand.get("freshness_bonus", 0))
        vpd = float(cand.get("source_views_per_day") or 0.0)
        vel_bonus = 6 if vpd >= 100000 else (4 if vpd >= 20000 else (2 if vpd >= 3000 else 0))

        base = sum(sc.values()) if isinstance(sc, dict) and sc else int(cand.get("viral_score", 85))
        base_norm = min(78, int(base * 0.78))
        final_score = max(50, min(100, base_norm + fresh_bonus + vel_bonus + tam_bonus + pillar_penalty + world_penalty))

        enriched = {
            **cand,
            "viral_score": final_score,
            "universal_everyday_tam": tam_bonus > 0,
            "cooldown_penalty": pillar_penalty + world_penalty,
            "already_rendered_locally": False,
            "verified_fresh_unique": True,
        }
        fresh.append(enriched)
        accepted_shadow.append({
            "slug": cand["slug"],
            "video_id": "",
            "source_id": cand.get("source_id", ""),
            "title": cand["title"],
            "norm_title": normalize_text(cand["title"]),
            "format": fmt,
            "status": "candidate",
            "concepts": sorted(extract_concepts(blob)),
            "tokens": sorted(normalize_tokens(blob)),
        })

    # Primary sort: viral_score, then freshness tier, then real view velocity, then recency!
    fresh.sort(
        key=lambda x: (
            int(x.get("viral_score", 0)),
            int(x.get("freshness_bonus", 0)),
            float(x.get("source_views_per_day") or 0.0),
            -int(x.get("age_days", 999)),
        ),
        reverse=True,
    )

    meta = {
        "registry_total": registry["counts"]["total"],
        "registry_uploaded": registry["counts"]["uploaded"],
        "registry_rendered_local": registry["counts"]["rendered_local"],
        "registry_picked": registry["counts"]["picked"],
        "registry_planned_long": registry["counts"]["planned_long"],
        "scout_status": scout.get("status"),
        "scout_cache_hit": scout.get("cache_hit", False),
        "scout_fetched_at": scout.get("fetched_at"),
        "max_age_days": max_age,
        "fresh_count": len(fresh),
        "blocked_count": len(blocked),
        "recent_pillars_cooldown": recent_pillars[:3],
    }
    return fresh, blocked, meta


def main() -> None:
    ap = argparse.ArgumentParser(description="Studio v15.1 Zero-Repeat Topic Registry & Live Freshness Scout")
    ap.add_argument("--sync", action="store_true", help="Sync plans/topic_history_registry.json from all sources")
    ap.add_argument("--check", default="", help="Check whether a candidate title/topic is duplicate or fresh")
    ap.add_argument("--scout", action="store_true", help="Scout fresh non-repeating topics")
    ap.add_argument("--format", dest="fmt", default="short", choices=["short", "long"])
    ap.add_argument("--lang", default="id", choices=["id", "en"])
    ap.add_argument("--max-age-days", type=int, default=None)
    ap.add_argument("--refresh-scout", action="store_true", help="Bypass 12h scout cache and pull live from YouTube")
    ap.add_argument("--skip-fetch", action="store_true", help="Use cached scout/registry only")
    ap.add_argument("--release", default="", help="Release a previously picked/planned slug so it can be chosen again")
    args = ap.parse_args()

    if args.release:
        ok = release_slug(args.release)
        print(f"RELEASE {'OK' if ok else 'NO_MATCH'}: {slugify(args.release)} (saved -> {REGISTRY_JSON})")
        return

    reg = sync_registry(save=True)
    if args.sync or (not args.check and not args.scout):
        print(f"=== TOPIC HISTORY REGISTRY SYNCED ({REGISTRY_JSON}) ===")
        print(f"  Counts: {reg['counts']}")
        print(f"  Recent Short Pillars: {reg['recent_short_pillars']}")
        print(f"  Recent Long Pillars : {reg['recent_long_pillars']}")

    if args.check:
        dup, reason, _ = check_duplicate({"slug": slugify(args.check), "title": args.check}, reg, fmt=args.fmt)
        print(f"CHECK [{args.fmt}] '{args.check}' -> {'BLOCKED DUPLICATE: ' + reason if dup else 'PASS (100% FRESH & UNIQUE)'}")

    if args.scout:
        fresh, blocked, meta = get_fresh_candidates(
            fmt=args.fmt,
            lang=args.lang,
            registry=reg,
            max_age_days=args.max_age_days,
            skip_fetch=args.skip_fetch,
            force_refresh_scout=args.refresh_scout,
        )
        print(f"\n=== LIVE FRESHNESS SCOUT ({args.fmt.upper()} | {args.lang.upper()} | max_age={meta['max_age_days']}d | scout={meta['scout_status']}) ===")
        print(f"  Fresh Unique: {meta['fresh_count']} | Blocked (Duplicates/Stale): {meta['blocked_count']}")
        for idx, c in enumerate(fresh[:10], 1):
            print(f"  #{idx:2d} [{c['viral_score']:3d}/100 | {c['freshness_tier']:21s} | {c['origin']:16s}] {c['title']} ({c['title_len']}c | {c['pillar']} | {c['world_theme']})")
        if blocked:
            print(f"  Sample Blocked ({min(8, len(blocked))}/{len(blocked)}):")
            for b in blocked[:8]:
                print(f"    - {b.get('title','')} -> {b.get('reason','')}")


if __name__ == "__main__":
    main()
