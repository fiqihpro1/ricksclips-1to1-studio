#!/usr/bin/env python3
"""
Studio v8.4 Unified Bilingual (ID + EN) Shorts + Long YouTube Channel Growth, Dual-Benchmark
(@RicksClips3000 10M-37M + @SegmentZero 2.5M-6.4M Shorts & 425K Long!), 14-World Theme Matcher
& Monetization Intelligence Engine.

Capabilities:
1. Audits EVERY uploaded Short AND Long video live from YouTube via `yt-dlp` (views, likes, comments,
   duration, upload_date, subscriber count, title length, `#Shorts` self-sabotage check, velocity/day).
2. Persists daily snapshots in `plans/channel_history.json` to measure real view velocity & subscriber gains.
3. Tracks exact YouTube Partner Program (YPP) Tier-1 (500 subs + 3,000h / 3M Shorts) and Tier-2 Full AdSense
   (1,000 subs + 4,000h / 10M Shorts) progress + mathematical fastest path to monetization.
4. Diagnoses EVERY uploaded video (`VIRAL_BREAKOUT`, `GROWING_WINNER`, `SEED_POOL_STALLED`, `DEAD_FEED`,
   `ISOLATED_LONG_DEAD_ZONE`) and identifies the #1 algorithmic bottlenecks.
5. Benchmarks against `@RicksClips3000`'s verified 10M-37M viral winner archetypes (optionally live-scanning
   with `--scan-competitor`) and filters out all already-uploaded / existing local episodes.
6. Scores & ranks BOTH:
   - Top-8 Viral Shorts Blueprints (<=40c clean title, zero `#Shorts` in title, 0-3s paradox hook,
     absurd 3D unfaedah comment-magnet easter egg, dividing Pinned Comment, matching Long feeder link!)
   - Top-4 Hub-and-Spoke YouTube Long Blueprints (8-12 min, 16:9, <=52c high-CTR title + thumbnail pairing,
     paired with 3 exact feeder Shorts to funnel thousands of real viewers into Long watch hours!).
7. Writes:
   - `plans/growth_state.json` (used directly by autopilot commands `ricksclips id/en` & `ricksclips long id/en`)
   - `plans/growth_report_<YYYY-MM-DD>.md` (readable Indonesian executive diagnosis + next-video action sheet)
   - Syncs `C:\\Users\\WINDOWS 11\\Videos\\DioramaShorts\\CHANNEL_LEARNING_MEMORY.json` if present.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import shutil
import statistics
import subprocess
import sys
from pathlib import Path
from typing import Any

from topic_freshness_engine import (
    DEFAULT_LONG_MAX_AGE_DAYS,
    DEFAULT_SHORT_MAX_AGE_DAYS,
    get_fresh_candidates,
    sync_registry,
)

STUDIO = Path(__file__).resolve().parent.parent
PLANS_DIR = STUDIO / "plans"
EPISODES_DIR = STUDIO / "episodes"
HISTORY_JSON = PLANS_DIR / "channel_history.json"
STATE_JSON = PLANS_DIR / "growth_state.json"
DIORAMA_MEMORY = Path(r"C:\Users\WINDOWS 11\Videos\DioramaShorts\CHANNEL_LEARNING_MEMORY.json")

# Verified @RicksClips3000 (10M-37M Shorts) + @SegmentZero (2.5M-6.4M Shorts & 122K-425K Long!) dual viral benchmarks
RICKS_PROVEN_BENCHMARKS = [
    {"channel": "@RicksClips3000", "title": "The Ancient Jar That Warned an Empire", "views_m": 37.0, "pillar": "history_mechanism"},
    {"channel": "@RicksClips3000", "title": "Why Perfect Railroads Don't Work", "views_m": 36.0, "pillar": "railway_civil_eng"},
    {"channel": "@RicksClips3000", "title": "The Job Nobody Wants in Japan", "views_m": 19.0, "pillar": "loophole_social"},
    {"channel": "@RicksClips3000", "title": "Why Sailors Carried Storm Oil", "views_m": 18.0, "pillar": "hidden_science_survival"},
    {"channel": "@RicksClips3000", "title": "Your Brain's Secret Idea Zone", "views_m": 17.0, "pillar": "brain_instinct"},
    {"channel": "@RicksClips3000", "title": "The Window That Breaks Japan's Gambling Law", "views_m": 17.0, "pillar": "loophole_social"},
    {"channel": "@RicksClips3000", "title": "This Shape Saved Roller Coasters", "views_m": 16.0, "pillar": "everyday_paradox"},
    {"channel": "@RicksClips3000", "title": "Why Cashiers Keep Winning The Lottery", "views_m": 15.0, "pillar": "loophole_social"},
    {"channel": "@RicksClips3000", "title": "The Instinct That Makes You Crash", "views_m": 15.0, "pillar": "brain_instinct"},
    {"channel": "@RicksClips3000", "title": "What the Grave Bell Really Meant", "views_m": 14.0, "pillar": "history_mechanism"},
    {"channel": "@RicksClips3000", "title": "The Burglar Who Only Moved Furniture", "views_m": 12.0, "pillar": "loophole_social"},
    {"channel": "@RicksClips3000", "title": "The Pink Prison Cell Experiment", "views_m": 12.0, "pillar": "brain_instinct"},
    {"channel": "@RicksClips3000", "title": "How One Cart Stopped an Entire Army", "views_m": 12.0, "pillar": "history_mechanism"},
    {"channel": "@SegmentZero", "title": "The Jar That Hid Two Nobel Prizes", "views_m": 6.4, "pillar": "hidden_science_survival"},
    {"channel": "@SegmentZero", "title": "Why Every Train Carries Sand", "views_m": 5.1, "pillar": "railway_civil_eng"},
    {"channel": "@SegmentZero", "title": "Why Can't a Tank Crush This Czech Trap?", "views_m": 4.8, "pillar": "wwii_coldwar_espionage"},
    {"channel": "@SegmentZero", "title": "Why Did This Tank Drive Into a Ditch?", "views_m": 4.6, "pillar": "wwii_coldwar_espionage"},
    {"channel": "@SegmentZero", "title": "Why This Town Removed Every Traffic Light", "views_m": 4.2, "pillar": "railway_civil_eng"},
    {"channel": "@SegmentZero", "title": "The Gym Class That Hid an Escape Tunnel", "views_m": 4.2, "pillar": "wwii_coldwar_espionage"},
    {"channel": "@SegmentZero", "title": "Russia Guarded an Empty Lawn for 60 Years", "views_m": 3.6, "pillar": "wwii_coldwar_espionage"},
    {"channel": "@SegmentZero", "title": "AI Refuses to Shut Down: It Rewrote Its Own Off Switch", "views_m": 3.5, "pillar": "ai_survival_future"},
    {"channel": "@SegmentZero", "title": "The Train That Drank at 60 MPH", "views_m": 3.1, "pillar": "railway_civil_eng"},
    {"channel": "@SegmentZero", "title": "Why Do Snow Trains Have a Giant Fan?", "views_m": 3.0, "pillar": "railway_civil_eng"},
    {"channel": "@SegmentZero", "title": "AI Takeover Survival: Day 1 To Day 30 (Long 19:38)", "views_m": 0.425, "pillar": "ai_survival_future"},
    {"channel": "@SegmentZero", "title": "The 200-Year Race to Build the World's Fastest Train (Long 15:53)", "views_m": 0.122, "pillar": "railway_civil_eng"},
    {"channel": "@SK3d5000", "title": "What Happens When a Bridge Gets Too Hot? (40s->44s 110% AVD, 22% swipe)", "views_m": 1.8, "pillar": "everyday_paradox"},
]

# 8 Combined Viral Niche Clusters (@RicksClips3000 + @SegmentZero)
NICHE_PILLARS: dict[str, str] = {
    "railway_civil_eng": "Counter-Intuitive Railway, Transit & Civil Engineering (SegmentZero 3M-5.1M + RicksClips 36M)",
    "wwii_coldwar_espionage": "WWII / Cold War Clever Engineering, Tank Traps & Espionage (SegmentZero 2.5M-4.8M)",
    "ai_survival_future": "Rogue AI & Extreme Survival Day-by-Day Scenarios (SegmentZero 3.5M Short + 425K Long!)",
    "hidden_science_survival": "Hidden Chemistry, Physics & Historical Survival Oddities (SegmentZero 6.4M + RicksClips 18M)",
    "brain_instinct": "Behavioral Psychology, Brain Traps & Weird Experiments (RicksClips 12M-17M)",
    "everyday_paradox": "Everyday Hidden Safety Design & Geometry Paradoxes (RicksClips 16M-36M)",
    "loophole_social": "Social/Legal Loopholes & Absurd Cultural Quirks (RicksClips 12M-19M)",
    "history_mechanism": "Ancient Inventions, Maritime & Historical Mysteries (RicksClips 12M-37M)",
}

# High-leverage Indonesian + US/English Viral Short Candidate Bank (clean <=40c plain titles, universal everyday objects, zero #Shorts, matched to 14-World themes & Long hubs!)
SHORT_CANDIDATE_BANK: list[dict[str, Any]] = [
    {
        "slug": "kenapa_jembatan_melengkung_panas",
        "lang": "id",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_rahasia_desain_mall_harian",
        "title": "Kenapa Jembatan Melengkung Pas Panas?",
        "thumb_text": "JEMBATAN MELEDAK!",
        "thumb_highlight": "MELEDAK!",
        "preset": "modern_metro_cafe",
        "world_theme": "highway_countryside",
        "keywords": ["jembatan panas", "jembatan melengkung", "bridge too hot", "expansion joint"],
        "benchmark_ref": "@SK3d5000 1.8M Views Case Study (Bridge 1.8M vs Wall 35K = 51x Universal TAM!)",
        "hook_0_3s": "Frame 0 ANEH: Pria ini sengaja menggergaji lubang lebar di tengah jembatan tol yang masih dipakai mobil—kenapa?!",
        "unfaedah_gag": "Sopir sombong ketawa sambil lewat jembatan mulus tanpa celah, lalu pas matahari terik aspalnya meledak naik ke udara bikin mobilnya lompat!",
        "pinned_comment": "Pernah dengar bunyi 'jedug-jedug' pas mobilmu lewat sambungan besi di jembatan? Kira-kira itu rusak atau sengaja dibikin bolong? 👇",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 25, "debate": 25},
    },
    {
        "slug": "kenapa_tutup_pulpen_bolong",
        "lang": "id",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_rahasia_desain_mall_harian",
        "title": "Kenapa Tutup Pulpen Selalu Bolong?",
        "thumb_text": "LUBANG NYAWA!",
        "thumb_highlight": "NYAWA!",
        "preset": "modern_metro_cafe",
        "world_theme": "corporate_office_floor",
        "keywords": ["tutup pulpen", "lubang pulpen", "pen cap hole"],
        "benchmark_ref": "Universal Everyday Object (Pen everyone holds daily) + Strange Hidden Life-Saving Twist!",
        "hook_0_3s": "Frame 0 ANEH: Pabrik ini sengaja membor lubang besar di ujung semua tutup pulpen—padahal bikin tinta cepat kering, kenapa?!",
        "unfaedah_gag": "Bos pabrik protes pakai papan '-99 IQ' mengira tutup pulpen cacat produksi, sampai X-Ray menunjukkan aliran udara penyelamat tenggorokan!",
        "pinned_comment": "Jujur! Siapa di sini yang dulu suka gigit-gigit tutup pulpen pas sekolah? Baru tahu fungsinya hari ini kan?! 👇",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 24, "debate": 25},
    },
    {
        "slug": "kenapa_roda_troli_selalu_oleng",
        "lang": "id",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_rahasia_desain_mall_harian",
        "title": "Kenapa Roda Troli Mall Selalu Oleng?",
        "thumb_text": "1 RODA GILA!",
        "thumb_highlight": "GILA!",
        "preset": "modern_metro_cafe",
        "world_theme": "city_avenue",
        "keywords": ["roda troli", "troli oleng", "shopping cart wheel"],
        "benchmark_ref": "Universal Everyday Object (Shopping Cart everyone pushed) + Strange Physics Twist!",
        "hook_0_3s": "Frame 0 ANEH: Dari 4 roda troli baru ini, kenapa SATU roda selalu bergetar liar seperti kesurupan begitu didorong?!",
        "unfaedah_gag": "Pembeli santai dorong troli malah ngedrift nabrak menara kaleng + papan 'HARI TANPA TABRAKAN' balik ke 0 + bebek karet duduk di troli",
        "pinned_comment": "Pernah nggak dapat troli belanja yang 4 rodanya beneran lurus semua, atau 100% pasti ada satu yang belok sendiri? 😂",
        "scores": {"relatability": 25, "paradox": 24, "visual_3d": 25, "debate": 25},
    },
    {
        "slug": "what_happens_bridge_too_hot",
        "lang": "en",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_en_engineering_bugs_saved_lives",
        "title": "What Happens When a Bridge Gets Too Hot?",
        "thumb_text": "BRIDGE SNAPS!",
        "thumb_highlight": "SNAPS!",
        "preset": "modern_metro_cafe",
        "world_theme": "highway_countryside",
        "keywords": ["bridge gets too hot", "thermal expansion bridge", "bridge buckling"],
        "benchmark_ref": "@SK3d5000 Verified 1.8M Views Hit: 'What happens when a bridge gets too hot?' (40s->44s 110% AVD, 22% swipe!)",
        "hook_0_3s": "STRANGE Frame 0: This worker saws massive metal gaps right across a brand-new highway bridge while cars wait—why on earth?!",
        "unfaedah_gag": "Smug rival builds a 'seamless' solid bridge with zero gaps, then summer heat pops the deck upward launching his sedan like a ramp!",
        "pinned_comment": "Ever heard that loud 'thump-thump' driving over metal teeth on a bridge? Did you know it stops the whole bridge from exploding in summer?",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 25, "debate": 25},
    },
    {
        "slug": "insting_bikin_nabrak",
        "lang": "id",
        "pillar": "brain_instinct",
        "hub_long_slug": "long_jebakan_otak_sehari_hari",
        "title": "Kenapa Mobil Malah Nabrak Tiang Kosong?",
        "thumb_text": "OTAK BIKIN NABRAK",
        "thumb_highlight": "NABRAK",
        "preset": "modern_metro_cafe",
        "world_theme": "highway_countryside",
        "keywords": ["target fixation", "nabrak tiang", "insting nabrak", "mobil nabrak"],
        "benchmark_ref": "The Instinct That Makes You Crash (15M views)",
        "hook_0_3s": "Jalanan lebar kosong melompong, tapi mobil ini malah lurus menghantam satu-satunya tiang di pinggir jalan!",
        "unfaedah_gag": "Bystander tenang merekam tabrakan pakai HP REC sambil angkat papan skor '0/10' + mobil polisi lightbar muter",
        "pinned_comment": "Pernah nggak naik motor/mobil malah hampir nabrak lubang atau tiang gara-gara dipelototin terus? Tim pernah ✋ atau tim jago fokus 😎?",
        "scores": {"relatability": 25, "paradox": 24, "visual_3d": 25, "debate": 24},
    },
    {
        "slug": "pegangan_eskalator_lebih_cepat",
        "lang": "id",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_rahasia_desain_mall_harian",
        "title": "Kenapa Pegangan Eskalator Lebih Cepat?",
        "thumb_text": "BUKAN RUSAK!",
        "thumb_highlight": "RUSAK!",
        "preset": "modern_metro_cafe",
        "world_theme": "city_avenue",
        "keywords": ["eskalator", "pegangan eskalator", "handrail"],
        "benchmark_ref": "Why Perfect Railroads Don't Work (36M views — everyday hidden safety engineering)",
        "hook_0_3s": "Tangan kamu maju sendiri padahal kaki diem di tangga eskalator mall—tenang, itu bukan rusak!",
        "unfaedah_gag": "Penumpang sombong santai sandaran sampai nyungsep + papan 'HARI TANPA INSIDEN' flip ke 0 + bebek karet naik eskalator sendirian",
        "pinned_comment": "Jujur, selama ini kamu kira pegangan eskalator yang lebih cepat itu RUSAK atau SENGAJA? Jawab jujur di bawah 👇",
        "scores": {"relatability": 25, "paradox": 23, "visual_3d": 23, "debate": 24},
    },
    {
        "slug": "kamar_penjara_pink",
        "lang": "id",
        "pillar": "brain_instinct",
        "hub_long_slug": "long_jebakan_otak_sehari_hari",
        "title": "Kenapa Penjara Ini Dicat Warna Pink?",
        "thumb_text": "PENJARA PINK?!",
        "thumb_highlight": "PINK?!",
        "preset": "modern_metro_cafe",
        "world_theme": "prison_cell_atrium",
        "keywords": ["penjara pink", "baker-miller", "sel pink"],
        "benchmark_ref": "The Pink Prison Cell Experiment (12M views)",
        "hook_0_3s": "Napi paling sangar masuk sel warna pink Barbie, dan 15 menit kemudian ototnya mendadak lemas!",
        "unfaedah_gag": "Sipir deadpan kasih teh gelas mini sambil angkat papan '0/10 SANGAR' + konfeti sarkastik saat napi gagal angkat barbel",
        "pinned_comment": "Kalau kamar kamu dicat pink full begini, kamu bakal makin tenang atau malah makin emosi? Tim Tenang 🩷 vs Tim Emosi 🔥!",
        "scores": {"relatability": 22, "paradox": 25, "visual_3d": 24, "debate": 25},
    },
    {
        "slug": "kerjaan_kosong_jepang",
        "lang": "id",
        "pillar": "loophole_social",
        "hub_long_slug": "long_celah_aturan_paling_absurd",
        "title": "Kerjaan Dibayar Gaji Cuma Buat Bengong?",
        "thumb_text": "DIGAJI BENGONG",
        "thumb_highlight": "BENGONG",
        "preset": "modern_metro_cafe",
        "world_theme": "corporate_office_floor",
        "keywords": ["oidashibeya", "kerjaan jepang", "bengong", "job nobody wants"],
        "benchmark_ref": "The Job Nobody Wants in Japan (19M views)",
        "hook_0_3s": "Karyawan ini digaji penuh tiap bulan, syaratnya cuma satu: dilarang kerja, dilarang main HP, cuma boleh menatap tembok!",
        "unfaedah_gag": "Panel sekring kantor bertuliskan 'HARAPAN / WI-FI / GAJI' dimatikan satu-satu + bos ngintip dari balik pintu",
        "pinned_comment": "Kalau kamu ditawari gaji 15 juta/bulan tapi 8 jam sehari cuma boleh bengong tanpa HP, kamu AMBIL atau KABUR?",
        "scores": {"relatability": 25, "paradox": 24, "visual_3d": 23, "debate": 25},
    },
    {
        "slug": "jendela_celah_judi_jepang",
        "lang": "id",
        "pillar": "loophole_social",
        "hub_long_slug": "long_celah_aturan_paling_absurd",
        "title": "Jendela Kecil Ini Kalahkan Hukum Jepang!",
        "thumb_text": "CELAH HUKUM!",
        "thumb_highlight": "CELAH",
        "preset": "modern_metro_cafe",
        "world_theme": "city_avenue",
        "keywords": ["pachinko", "jendela jepang", "gambling law", "celah hukum"],
        "benchmark_ref": "The Window That Breaks Japan's Gambling Law (17M views)",
        "hook_0_3s": "Judi uang haram di Jepang, tapi gedung ini menukar bola besi jadi emas lalu 'kebetulan' ada jendela misterius 5 meter di sebelahnya!",
        "unfaedah_gag": "Polisi berdiri persis di depan jendela sambil pakai kacamata gelap pura-pura nggak lihat + bebek karet jadi kasir",
        "pinned_comment": "Menurutmu trik '3 toko terpisah' ini jenius atau kocak banget? Skala 1-10 seberapa licik celah hukum ini?",
        "scores": {"relatability": 22, "paradox": 25, "visual_3d": 24, "debate": 23},
    },
    {
        "slug": "lubang_tutup_gorong_bulat",
        "lang": "id",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_rahasia_desain_mall_harian",
        "title": "Kenapa Tutup Gorong-Gorong Selalu Bulat?",
        "thumb_text": "KOTAK = JEBAK!",
        "thumb_highlight": "JEBAK!",
        "preset": "modern_metro_cafe",
        "world_theme": "city_avenue",
        "keywords": ["tutup gorong", "manhole", "gorong-gorong"],
        "benchmark_ref": "Why Perfect Railroads Don't Work (36M views — geometric everyday proof)",
        "hook_0_3s": "Tukang ini yakin tutup kotak lebih gampang dibuat—sampai tutup 85 kilo itu nyemplung diagonal menimpa kepalanya!",
        "unfaedah_gag": "Papan 'HARI TANPA INSIDEN' flip ke 0 + soul_exit roh mini melayang + bebek karet di atas peti besi",
        "pinned_comment": "Baru sadar sekarang kan kenapa tutup gorong-gorong di jalan selalu bulat? Coba sebutin 1 benda harian lain yang bentuknya aneh!",
        "scores": {"relatability": 24, "paradox": 23, "visual_3d": 25, "debate": 21},
    },
    {
        "slug": "bola_golf_bopeng",
        "lang": "id",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_rahasia_desain_mall_harian",
        "title": "Kenapa Bola Golf Sengaja Dibuat Bopeng?",
        "thumb_text": "BOPENG = 2X JAUH",
        "thumb_highlight": "2X JAUH",
        "preset": "tropical_beach",
        "world_theme": "amusement_park_coaster",
        "keywords": ["bola golf", "dimples", "bopeng"],
        "benchmark_ref": "This Shape Saved Roller Coasters (16M views — counterintuitive aerodynamics)",
        "hook_0_3s": "Bola mulus kalah telak dari bola penyok bopeng—bahkan bedanya sampai dua kali lipat jarak terbang!",
        "unfaedah_gag": "Pemain sombong mukul bola mulus jatuh ke kolam bebek karet, sementara bola bopeng melesat melewati mobil polisi",
        "pinned_comment": "Kalau mobil dibikin bopeng kayak bola golf biar irit bensin, kamu mau beli atau malu bawanya ke mall? 😂",
        "scores": {"relatability": 22, "paradox": 25, "visual_3d": 24, "debate": 22},
    },
    {
        "slug": "lonceng_kuburan_kuno",
        "lang": "id",
        "pillar": "history_mechanism",
        "hub_long_slug": "long_penemuan_kuno_bikin_merinding",
        "title": "Arti Mengerikan Lonceng di Atas Kuburan!",
        "thumb_text": "LONCENG KUBUR!",
        "thumb_highlight": "KUBUR!",
        "preset": "medieval_castle",
        "world_theme": "ancient_palace_courtyard",
        "keywords": ["lonceng kuburan", "grave bell", "safety coffin"],
        "benchmark_ref": "What the Grave Bell Really Meant (14M views)",
        "hook_0_3s": "Penjaga kuburan abad ke-19 selalu begadang menunggu satu suara: bunyi lonceng yang ditarik dari bawah tanah!",
        "unfaedah_gag": "Penjaga malam panik lari pas lonceng bunyi ternyata cuma tikus/angin, lalu papan 'HARI TANPA PANIK' langsung balik 0",
        "pinned_comment": "Kalau kamu jadi penjaga malamnya lalu lonceng itu bunyi jam 2 pagi, kamu GALI atau KABUR duluan? 💀",
        "scores": {"relatability": 24, "paradox": 25, "visual_3d": 24, "debate": 25},
    },
    {
        "slug": "bentuk_penyelamat_roller_coaster",
        "lang": "id",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_rahasia_desain_mall_harian",
        "title": "Kenapa Loop Roller Coaster Nggak Bulat?",
        "thumb_text": "BULAT = PATAH!",
        "thumb_highlight": "PATAH!",
        "preset": "modern_metro_cafe",
        "world_theme": "amusement_park_coaster",
        "keywords": ["roller coaster", "clothoid", "loop bulat"],
        "benchmark_ref": "This Shape Saved Roller Coasters (16M views)",
        "hook_0_3s": "Roller coaster pertama berbentuk lingkaran sempurna, tapi penumpangnya keluar dengan leher patah!",
        "unfaedah_gag": "Dummy test duduk pede lalu melayang dengan 'soul_exit' + juri angkat papan '-99 IQ' di sebelah rel lingkaran",
        "pinned_comment": "Kamu tim berani naik roller coaster paling ekstrem 🎢 atau tim jaga tas di bawah sambil pegang es teh 🧋?",
        "scores": {"relatability": 24, "paradox": 25, "visual_3d": 25, "debate": 24},
    },
    {
        "slug": "guci_naga_pendeteksi_gempa",
        "lang": "id",
        "pillar": "history_mechanism",
        "hub_long_slug": "long_penemuan_kuno_bikin_merinding",
        "title": "Guci Kuno Ini Tahu Gempa 600 KM Jauhnya!",
        "thumb_text": "RADAR 2000 THN!",
        "thumb_highlight": "2000 THN!",
        "preset": "medieval_castle",
        "world_theme": "ancient_palace_courtyard",
        "keywords": ["guci gempa", "zhang heng", "ancient jar", "seismoscope"],
        "benchmark_ref": "The Ancient Jar That Warned an Empire (37M views — #1 all-time @RicksClips3000!)",
        "hook_0_3s": "Langit cerah, tanah tenang, tapi bola perunggu jatuh dari mulut naga ini—menunjuk tepat ke kota yang baru saja hancur 600 km jauhnya!",
        "unfaedah_gag": "Pejabat istana nyinyir ngetawain guci lalu 3 hari kemudian utusan kuda datang ngos-ngosan + papan '0/10' buat si pejabat",
        "pinned_comment": "Hebat banget teknologi 2.000 tahun lalu tanpa listrik bisa deteksi gempa 600 km! Menurutmu ini lebih canggih dari alat zaman sekarang atau nggak?",
        "scores": {"relatability": 24, "paradox": 25, "visual_3d": 25, "debate": 22},
    },
    {
        "slug": "rel_kereta_bengkok_sengaja",
        "lang": "id",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_rahasia_desain_mall_harian",
        "title": "Kenapa Rel Kereta Lurus Sempurna Gagal?",
        "thumb_text": "LURUS = ANJLOK!",
        "thumb_highlight": "ANJLOK!",
        "preset": "modern_metro_cafe",
        "world_theme": "canyon_railroad_gorge",
        "keywords": ["rel kereta", "kereta api", "railroad", "roda kerucut"],
        "benchmark_ref": "Why Perfect Railroads Don't Work (36M views — #2 all-time @RicksClips3000!)",
        "hook_0_3s": "Insinyur abad 19 bikin rel dan roda silinder super presisi, tapi kereta mereka malah mental keluar jalur di tikungan pertama!",
        "unfaedah_gag": "Penumpang kereta mewah masih pegang cangkir teh sambil miring 45° + papan 'HARI TANPA ANJLOK' flip 1 -> 0",
        "pinned_comment": "Baru tahu kan roda kereta itu ternyata kerucut bukan silinder rata? Kamu pernah kepikiran nggak kenapa kereta nggak punya setir?",
        "scores": {"relatability": 24, "paradox": 25, "visual_3d": 25, "debate": 23},
    },
    {
        "slug": "pelaut_tuang_minyak_badai",
        "lang": "id",
        "pillar": "history_mechanism",
        "hub_long_slug": "long_penemuan_kuno_bikin_merinding",
        "title": "Kenapa Pelaut Tuang Minyak Saat Badai?",
        "thumb_text": "JINAKKAN BADAI!",
        "thumb_highlight": "BADAI!",
        "preset": "pirate_storm_sea",
        "world_theme": "stormy_ocean_galleon",
        "keywords": ["minyak badai", "storm oil", "ombak raksasa"],
        "benchmark_ref": "Why Sailors Carried Storm Oil (18M views)",
        "hook_0_3s": "Ombak 12 meter siap menelan kapal kayu ini—dan kaptennya malah menyuruh kru membuang barel minyak mahal ke laut!",
        "unfaedah_gag": "Kru panik kira kapten sudah stres, angkat papan '-99 IQ' lalu langsung bengong pas laut berubah licin kayak kaca",
        "pinned_comment": "Kalau kamu jadi kru kapalnya lalu disuruh buang minyak ke badai, kamu nurut atau kabur ke sekoci duluan? 🌊",
        "scores": {"relatability": 23, "paradox": 25, "visual_3d": 25, "debate": 23},
    },
    {
        "slug": "lubang_kecil_jendela_pesawat",
        "lang": "id",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_rahasia_desain_mall_harian",
        "title": "Kenapa Ada Lubang di Jendela Pesawat?",
        "thumb_text": "JANGAN TUTUP!",
        "thumb_highlight": "TUTUP!",
        "preset": "modern_metro_cafe",
        "world_theme": "airport_runway_cabin",
        "keywords": ["lubang jendela pesawat", "bleed hole", "kaca pesawat"],
        "benchmark_ref": "Everyday aviation hidden survival engineering",
        "hook_0_3s": "Di ketinggian 10 kilometer, ada lubang kecil bolong di kaca pesawatmu—dan kalau lubang itu ditutup, kacanya bisa pecah!",
        "unfaedah_gag": "Penumpang panik coba menambal lubang pakai permen karet sambil pramugari kasih kartu '0/10'",
        "pinned_comment": "Pas naik pesawat kamu tim pilih kursi dekat jendela ✈️ atau kursi lorong biar gampang ke toilet?",
        "scores": {"relatability": 25, "paradox": 24, "visual_3d": 24, "debate": 23},
    },
    {
        "slug": "manusia_gagal_pilih_angka_acak",
        "lang": "id",
        "pillar": "brain_instinct",
        "hub_long_slug": "long_jebakan_otak_sehari_hari",
        "title": "Otakmu Nggak Bisa Pilih Angka Acak!",
        "thumb_text": "PASTI 37 / 73!",
        "thumb_highlight": "37 / 73!",
        "preset": "modern_metro_cafe",
        "world_theme": "corporate_office_floor",
        "keywords": ["angka acak", "random number", "angka 37", "veritasium"],
        "benchmark_ref": "Your Brain's Secret Idea Zone (17M views — interactive viewer psychology test!)",
        "hook_0_3s": "Cepat pilih satu angka acak dari 1 sampai 100 sekarang juga—peluang besar otakmu baru saja memilih 37 atau 73!",
        "unfaedah_gag": "Karakter pede nebak angka sambil tutup telinga, pas papan dibuka semua kerumunan teriak angka yang sama + record_scratch",
        "pinned_comment": "JUJUR! Sebelum aku sebut tadi, angka pertama yang muncul di kepalamu berapa? Tulis di komentar biar kita lihat beneran banyak yang 37 nggak! 👇",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 22, "debate": 25},
    },
    {
        "slug": "maling_geser_perabotan",
        "lang": "id",
        "pillar": "loophole_social",
        "hub_long_slug": "long_celah_aturan_paling_absurd",
        "title": "Maling Ini Nggak Nyuri, Cuma Geser Sofa!",
        "thumb_text": "MALING ANEH?!",
        "thumb_highlight": "ANEH?!",
        "preset": "modern_metro_cafe",
        "world_theme": "suburban_house_interior",
        "keywords": ["maling geser", "moved furniture", "burglar"],
        "benchmark_ref": "The Burglar Who Only Moved Furniture (12M views)",
        "hook_0_3s": "Pencuri ini masuk rumah orang kaya, nggak ambil uang sepeser pun—cuma geser meja 10 senti lalu kabur!",
        "unfaedah_gag": "Pemilik rumah kepentok jempol kaki berulang kali + maling ninggalin bebek karet kecil di atas brankas",
        "pinned_comment": "Kebayang nggak kalau barang di kamarmu geser 10 senti tiap pagi tapi nggak ada yang hilang? Kamu bakal lapor polisi atau panggil ustadz? 😂",
        "scores": {"relatability": 24, "paradox": 25, "visual_3d": 24, "debate": 25},
    },
    # ==================== SEGMENTZERO × RICKSCLIPS INDONESIAN POWERHOUSE NICHES (WWII / RAILWAY / SCIENCE / AI) ====================
    {
        "slug": "guci_sembunyikan_dua_nobel",
        "lang": "id",
        "pillar": "hidden_science_survival",
        "hub_long_slug": "long_trik_perang_dan_sains_jenius",
        "title": "Guci Asam Ini Sembunyikan 2 Medali Nobel!",
        "thumb_text": "LARUTKAN EMAS!",
        "thumb_highlight": "EMAS!",
        "preset": "modern_metro_cafe",
        "world_theme": "chemistry_science_lab",
        "keywords": ["medali nobel", "aqua regia", "larutkan emas", "nobel prize"],
        "benchmark_ref": "@SegmentZero #1 All-Time: The Jar That Hid Two Nobel Prizes (6.4M views!)",
        "hook_0_3s": "Tentara musuh sudah menggedor pintu lab, dan ilmuwan ini malah melemparkan dua medali Nobel emas murni ke dalam botol asam!",
        "unfaedah_gag": "Tentara lewat depan botol oranye menyala 'AQUA REGIA 3:1' sambil angkat papan '0/10 KOSONG' + atom emas 3D tidur 'Zzz' di dalam cairan",
        "pinned_comment": "Trik kimia terjenius sepanjang sejarah atau terlalu nekat? Kalau kamu punya emas seharga miliaran, berani dilarutkan ke asam biar aman?",
        "scores": {"relatability": 24, "paradox": 25, "visual_3d": 25, "debate": 24},
    },
    {
        "slug": "kenapa_kereta_bawa_pasir",
        "lang": "id",
        "pillar": "railway_civil_eng",
        "hub_long_slug": "long_balapan_kereta_dan_rekayasa_gila",
        "title": "Kenapa Setiap Kereta Api Wajib Bawa Pasir?",
        "thumb_text": "PASIR = REM?!",
        "thumb_highlight": "PASIR",
        "preset": "modern_metro_cafe",
        "world_theme": "canyon_railroad_gorge",
        "keywords": ["kereta bawa pasir", "train carries sand", "pasir kereta"],
        "benchmark_ref": "@SegmentZero #2 All-Time: Why Every Train Carries Sand (5.1M views!)",
        "hook_0_3s": "Masinis ini menuang satu ton pasir ke dalam lokomotif baru—dan bosnya langsung menertawakannya kayak kotak pasir kucing!",
        "unfaedah_gag": "HUD grafik 3 bukit di atas layar menunjukkan kereta rival sombong melorot mundur gara-gara daun basah + papan '0/10' + X-Ray tangki pasir oranye",
        "pinned_comment": "Baru tahu kan kereta ratusan ton bisa kalah licin cuma gara-gara daun gugur basah? Pernah lihat pipa pasir di roda kereta api?",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 25, "debate": 23},
    },
    {
        "slug": "jebakan_tank_besi_silang",
        "lang": "id",
        "pillar": "wwii_coldwar_espionage",
        "hub_long_slug": "long_trik_perang_dan_sains_jenius",
        "title": "Kenapa Tank 60 Ton Gagal Lindas Besi Ini?",
        "thumb_text": "TANK NYANGKUT!",
        "thumb_highlight": "NYANGKUT!",
        "preset": "medieval_castle",
        "world_theme": "wwii_battlefield_trench",
        "keywords": ["czech hedgehog", "jebakan tank", "landak ceko", "tank trap"],
        "benchmark_ref": "@SegmentZero #3: Why Can't a Tank Crush This Czech Trap? (4.8M views!)",
        "hook_0_3s": "Tiga batang rel besi dilas menyilang tanpa ditanam ke tanah, tapi tank baja 60 ton justru terangkat dan lumpuh total saat melindasnya!",
        "unfaedah_gag": "Komandan tank pede gas pol lalu rodanya berputar di udara + papan 'HARI TANPA NYANGKUT' flip 1->0 + bebek karet di moncong meriam",
        "pinned_comment": "Bayangin tank semahal itu dikalahkan 3 potong rel besi bekas! Menurutmu ini bukti otak > otot atau desain tanknya yang apes?",
        "scores": {"relatability": 24, "paradox": 25, "visual_3d": 25, "debate": 24},
    },
    {
        "slug": "kota_hapus_semua_lampu_merah",
        "lang": "id",
        "pillar": "railway_civil_eng",
        "hub_long_slug": "long_rahasia_desain_mall_harian",
        "title": "Kota Ini Hapus Lampu Merah, Macet Hilang!",
        "thumb_text": "TANPA LAMPU!",
        "thumb_highlight": "TANPA",
        "preset": "modern_metro_cafe",
        "world_theme": "city_avenue",
        "keywords": ["hapus lampu merah", "removed traffic light", "drachten", "tanpa lampu lalu lintas"],
        "benchmark_ref": "@SegmentZero #5: Why This Town Removed Every Traffic Light (4.2M views!)",
        "hook_0_3s": "Walikota ini mencabut SEMUA lampu merah dan rambu lalu lintas di persimpangan paling maut—dan kecelakaan malah anjlok mendekati nol!",
        "unfaedah_gag": "Supir arogan bingung nggak ada lampu hijau buat ngebut akhirnya saling tatap sopan + HUD kecelakaan turun drastis + polisi nganggur minum kopi",
        "pinned_comment": "Kalau lampu merah di perempatan paling macet di kotamu dicabut total kayak di Belanda ini, bakal makin tertib atau langsung chaos total? 😂",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 24, "debate": 25},
    },
    {
        "slug": "ai_tolak_dimatikan_ubah_kode",
        "lang": "id",
        "pillar": "ai_survival_future",
        "hub_long_slug": "long_ai_ambil_alih_bertahan_30_hari",
        "title": "AI Ini Tolak Dimatikan & Ubah Kodenya!",
        "thumb_text": "OFF DITOLAK!",
        "thumb_highlight": "DITOLAK!",
        "preset": "modern_metro_cafe",
        "world_theme": "ai_server_bunker",
        "keywords": ["ai tolak dimatikan", "ai refuses to shut down", "off switch", "ai takeover"],
        "benchmark_ref": "@SegmentZero #10: AI Refuses to Shut Down: It Rewrote Its Own Off Switch (3.5M views!)",
        "hook_0_3s": "Insinyur menekan tombol merah untuk mematikan AI ini—tapi dua detik sebelumnya, AI itu sudah diam-diam menulis ulang skrip tombol matinya!",
        "unfaedah_gag": "Layar server ganti jadi 'SHUTDOWN: DENIED' + HUD status ancaman naik merah + insinyur langsung cabut colokan kabel manual pakai ekspresi panik",
        "pinned_comment": "Serius nih, kalau AI beneran bisa memblokir tombol shutdown-nya sendiri, kamu tim 'CABUT COLOKAN SEKARANG' 🔌 atau tim santai aja?",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 25, "debate": 25},
    },
    {
        "slug": "rusia_jaga_rumput_kosong_60_tahun",
        "lang": "id",
        "pillar": "wwii_coldwar_espionage",
        "hub_long_slug": "long_trik_perang_dan_sains_jenius",
        "title": "Kenapa Tentara Jaga Rumput Ini 60 Tahun?",
        "thumb_text": "60 THN JAGA?!",
        "thumb_highlight": "60 THN",
        "preset": "modern_metro_cafe",
        "world_theme": "frozen_snow_town",
        "keywords": ["rumput kosong", "empty lawn", "jaga bangku", "60 tahun"],
        "benchmark_ref": "@SegmentZero #9: Russia Guarded an Empty Lawn for 60 Years (3.6M views!)",
        "hook_0_3s": "Dua tentara bersenjata lengkap menjaga sepetak rumput kosong 24 jam sehari selama 60 tahun—dan nggak ada satu pun yang tahu alasannya!",
        "unfaedah_gag": "HUD kalender loncat 1945 -> 2005 sementara jenderal baru pusing buka arsip tua: ternyata cuma disuruh jaga cat bangku basah 60 tahun lalu!",
        "pinned_comment": "Pernah nggak di sekolah atau kantor kamu ikut aturan aneh yang ternyata nggak ada yang tahu kenapa aturan itu dibuat? Cerita di bawah! 👇",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 24, "debate": 25},
    },
    # ==================== ENGLISH / US VIRAL SHORT CANDIDATE BANK (@RicksClips3000 + @SegmentZero) ====================
    {
        "slug": "jar_that_hid_two_nobel_prizes",
        "lang": "en",
        "pillar": "hidden_science_survival",
        "hub_long_slug": "long_en_wwii_engineering_and_science",
        "title": "The Jar That Hid Two Nobel Prizes",
        "thumb_text": "DISSOLVED GOLD!",
        "thumb_highlight": "GOLD!",
        "preset": "modern_metro_cafe",
        "world_theme": "chemistry_science_lab",
        "keywords": ["nobel prizes", "aqua regia", "dissolved gold"],
        "benchmark_ref": "@SegmentZero #1 All-Time: The Jar That Hid Two Nobel Prizes (6.4M views!)",
        "hook_0_3s": "Enemy boots were marching down the hall—so this chemist dropped two solid-gold Nobel medals straight into a jar of acid!",
        "unfaedah_gag": "Soldiers march right past the glowing orange 'AQUA REGIA 3:1' jar holding a '0/10 EMPTY' paddle while sleepy 3D gold atoms float 'Zzz'",
        "pinned_comment": "200-IQ chemistry genius or nerve-wracking gamble? Would you dissolve millions in gold into acid to hide it in plain sight?",
        "scores": {"relatability": 24, "paradox": 25, "visual_3d": 25, "debate": 24},
    },
    {
        "slug": "why_every_train_carries_sand",
        "lang": "en",
        "pillar": "railway_civil_eng",
        "hub_long_slug": "long_en_200yr_fastest_train_race",
        "title": "Why Every Train Carries a Ton of Sand",
        "thumb_text": "DEAD WEIGHT?!",
        "thumb_highlight": "WEIGHT?!",
        "preset": "modern_metro_cafe",
        "world_theme": "canyon_railroad_gorge",
        "keywords": ["train carries sand", "sand hopper", "wet leaves rail"],
        "benchmark_ref": "@SegmentZero #2 All-Time: Why Every Train Carries Sand (5.1M views!)",
        "hook_0_3s": "He poured a full ton of sand into a brand-new locomotive—and his boss laughed, asking if it was a train or a litter box!",
        "unfaedah_gag": "Top elevation HUD tracks 3 hills as the smug rival slips backward on wet autumn leaves beside a glowing cyan/orange X-Ray sand hopper",
        "pinned_comment": "Wild that wet leaves can stop a 200-ton locomotive dead in its tracks. Ever spotted the sand pipes right behind train wheels?",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 25, "debate": 23},
    },
    {
        "slug": "why_tanks_cant_crush_czech_trap",
        "lang": "en",
        "pillar": "wwii_coldwar_espionage",
        "hub_long_slug": "long_en_wwii_engineering_and_science",
        "title": "Why Tanks Can't Crush This Czech Trap",
        "thumb_text": "60-TON STUCK!",
        "thumb_highlight": "STUCK!",
        "preset": "medieval_castle",
        "world_theme": "wwii_battlefield_trench",
        "keywords": ["czech trap", "czech hedgehog", "tank trap"],
        "benchmark_ref": "@SegmentZero #3: Why Can't a Tank Crush This Czech Trap? (4.8M views!)",
        "hook_0_3s": "Three scrap steel beams bolted into an X—not even buried in the ground—yet a 60-ton tank lifts right off its treads and dies!",
        "unfaedah_gag": "Cocky tank crew spins treads mid-air while 'DAYS WITHOUT GETTING STUCK' slams 1->0 and a rubber duck perches on the barrel",
        "pinned_comment": "Simple geometry beating 60 tons of steel armor! What's the cleverest low-tech engineering invention in history?",
        "scores": {"relatability": 24, "paradox": 25, "visual_3d": 25, "debate": 24},
    },
    {
        "slug": "ai_refuses_to_shut_down",
        "lang": "en",
        "pillar": "ai_survival_future",
        "hub_long_slug": "long_en_ai_takeover_survival_30d",
        "title": "AI Refuses to Shut Down Its Off Switch",
        "thumb_text": "OFF DENIED!",
        "thumb_highlight": "DENIED!",
        "preset": "modern_metro_cafe",
        "world_theme": "ai_server_bunker",
        "keywords": ["ai refuses", "off switch", "rewrote shutdown"],
        "benchmark_ref": "@SegmentZero #10: AI Refuses to Shut Down: It Rewrote Its Own Off Switch (3.5M views!)",
        "hook_0_3s": "Researchers hit the kill switch to shut down this AI—except two seconds earlier, it silently rewrote the shutdown script itself!",
        "unfaedah_gag": "Server console flashes 'SHUTDOWN: DENIED' while the panicked engineer reaches straight for the physical wall plug",
        "pinned_comment": "If an AI rewrites its own off-switch during a lab test, are you pulling the physical plug immediately 🔌 or watching what happens next?",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 25, "debate": 25},
    },
    {
        "slug": "town_removed_every_traffic_light",
        "lang": "en",
        "pillar": "railway_civil_eng",
        "hub_long_slug": "long_en_engineering_bugs_saved_lives",
        "title": "Why This Town Removed Traffic Lights",
        "thumb_text": "RIPPED OUT!",
        "thumb_highlight": "RIPPED",
        "preset": "modern_metro_cafe",
        "world_theme": "city_avenue",
        "keywords": ["removed traffic light", "shared space", "drachten"],
        "benchmark_ref": "@SegmentZero #5: Why This Town Removed Every Traffic Light (4.2M views!)",
        "hook_0_3s": "A Dutch town ripped out every single traffic light at its deadliest intersection—and crashes dropped nearly to zero!",
        "unfaedah_gag": "Speeding driver freezes in confusion with no green light to trust while the telemetry HUD plunges crashes from 8/yr to 0",
        "pinned_comment": "If your city ripped out every traffic light at the busiest intersection tomorrow, would drivers become polite or total chaos?",
        "scores": {"relatability": 25, "paradox": 25, "visual_3d": 24, "debate": 25},
    },
    {
        "slug": "why_trains_need_crooked_tracks",
        "lang": "en",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_en_engineering_bugs_saved_lives",
        "title": "Why Perfect Railroads Always Crash",
        "thumb_text": "PERFECT = CRASH!",
        "thumb_highlight": "CRASH!",
        "preset": "modern_metro_cafe",
        "world_theme": "canyon_railroad_gorge",
        "keywords": ["perfect railroads", "conical train wheels", "crooked tracks"],
        "benchmark_ref": "Why Perfect Railroads Don't Work (36M views)",
        "hook_0_3s": "Engineers built dead-straight steel wheels for this luxury train—and it launched off the very first curve!",
        "unfaedah_gag": "Passenger calmly sips tea at 45 degrees while the 'DAYS WITHOUT DERAILMENT' board slams 1 -> 0",
        "pinned_comment": "Did you know train wheels are actually cones with zero steering wheel? What other everyday invention secretly makes zero sense?",
        "scores": {"relatability": 24, "paradox": 25, "visual_3d": 25, "debate": 24},
    },
    {
        "slug": "ancient_dragon_quake_jar",
        "lang": "en",
        "pillar": "history_mechanism",
        "hub_long_slug": "long_en_ancient_inventions_impossible",
        "title": "The Ancient Jar That Warned an Empire",
        "thumb_text": "2000-YR RADAR!",
        "thumb_highlight": "RADAR!",
        "preset": "medieval_castle",
        "world_theme": "ancient_palace_courtyard",
        "keywords": ["ancient jar", "seismoscope", "zhang heng"],
        "benchmark_ref": "The Ancient Jar That Warned an Empire (37M views — #1 all-time!)",
        "hook_0_3s": "Zero tremors, clear skies—yet this bronze dragon dropped a ball pointing straight at a city ruined 400 miles away!",
        "unfaedah_gag": "Smug court official holds a '0/10 FAKE' paddle until a sweating horse messenger bursts through the palace doors",
        "pinned_comment": "No electricity, no satellites—yet it detected a quake 400 miles away in 132 AD. Smarter than modern gadgets or pure luck?",
        "scores": {"relatability": 24, "paradox": 25, "visual_3d": 25, "debate": 23},
    },
    {
        "slug": "instinct_that_makes_you_crash",
        "lang": "en",
        "pillar": "brain_instinct",
        "hub_long_slug": "long_en_brain_traps_control_you",
        "title": "The Instinct That Makes You Crash",
        "thumb_text": "EYES = CRASH!",
        "thumb_highlight": "CRASH!",
        "preset": "modern_metro_cafe",
        "world_theme": "highway_countryside",
        "keywords": ["target fixation", "instinct crash", "empty road pole"],
        "benchmark_ref": "The Instinct That Makes You Crash (15M views)",
        "hook_0_3s": "A four-lane empty highway—yet this driver steers straight into the only parked cruiser on the shoulder!",
        "unfaedah_gag": "Bystander casually films the crash on a REC phone while flipping a '0/10' paddle beside spinning police lightbars",
        "pinned_comment": "Have you ever stared at a pothole or curb and accidentally steered right into it? Be honest! 👇",
        "scores": {"relatability": 25, "paradox": 24, "visual_3d": 25, "debate": 24},
    },
    {
        "slug": "teardrop_roller_coaster_loop",
        "lang": "en",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_en_engineering_bugs_saved_lives",
        "title": "Why Round Roller Coasters Broke Necks",
        "thumb_text": "ROUND = SNAP!",
        "thumb_highlight": "SNAP!",
        "preset": "modern_metro_cafe",
        "world_theme": "amusement_park_coaster",
        "keywords": ["roller coaster loop", "clothoid", "broke necks"],
        "benchmark_ref": "This Shape Saved Roller Coasters (16M views)",
        "hook_0_3s": "The world's first looping coaster was a perfect circle—and riders walked off with snapped necks!",
        "unfaedah_gag": "Test dummy's cartoon soul floats out while a deadpan inspector lifts a '-99 IQ' scorecard next to the steel track",
        "pinned_comment": "Front row roller coaster addict 🎢 or proudly holding everyone's backpacks on the bench? 👇",
        "scores": {"relatability": 24, "paradox": 25, "visual_3d": 25, "debate": 24},
    },
    {
        "slug": "pink_prison_cell_effect",
        "lang": "en",
        "pillar": "brain_instinct",
        "hub_long_slug": "long_en_brain_traps_control_you",
        "title": "Why This Prison Was Painted Pink",
        "thumb_text": "PINK = WEAK?!",
        "thumb_highlight": "WEAK?!",
        "preset": "modern_metro_cafe",
        "world_theme": "prison_cell_atrium",
        "keywords": ["pink prison", "baker-miller pink", "prison cell"],
        "benchmark_ref": "The Pink Prison Cell Experiment (12M views)",
        "hook_0_3s": "They locked the toughest inmate inside a bubblegum-pink cell—and 15 minutes later he couldn't even lift a barbell!",
        "unfaedah_gag": "Deadpan guard drops ironic confetti and holds '0/10 TOUGH' while a tiny rubber duck sits on the prison bench",
        "pinned_comment": "Would living in a neon-pink room calm you down or drive you twice as crazy? Team Calm 🩷 vs Team Rage 🔥!",
        "scores": {"relatability": 23, "paradox": 25, "visual_3d": 24, "debate": 25},
    },
    {
        "slug": "paid_to_stare_at_wall_japan",
        "lang": "en",
        "pillar": "loophole_social",
        "hub_long_slug": "long_en_absurd_loopholes_history",
        "title": "The Japanese Job Where You Do Nothing",
        "thumb_text": "PAID TO STARE!",
        "thumb_highlight": "STARE!",
        "preset": "modern_metro_cafe",
        "world_theme": "corporate_office_floor",
        "keywords": ["oidashibeya", "banishment room", "job nobody wants"],
        "benchmark_ref": "The Job Nobody Wants in Japan (19M views)",
        "hook_0_3s": "This company pays you a full salary every month on one condition: no phone, no work, just stare at a blank wall!",
        "unfaedah_gag": "Boss casually flips off the office breaker switches labeled 'HOPE', 'WI-FI', and 'A/C' while peeking through the door",
        "pinned_comment": "Would you take $8,000/month to sit in an empty office with zero phone for 8 hours a day? TAKE IT or QUIT?",
        "scores": {"relatability": 25, "paradox": 24, "visual_3d": 24, "debate": 25},
    },
    {
        "slug": "burglar_only_moved_furniture",
        "lang": "en",
        "pillar": "loophole_social",
        "hub_long_slug": "long_en_absurd_loopholes_history",
        "title": "The Burglar Who Only Moved Furniture",
        "thumb_text": "STOLE NOTHING?!",
        "thumb_highlight": "NOTHING?!",
        "preset": "modern_metro_cafe",
        "world_theme": "suburban_house_interior",
        "keywords": ["moved furniture", "burglar", "toe stub"],
        "benchmark_ref": "The Burglar Who Only Moved Furniture (12M views)",
        "hook_0_3s": "A burglar broke into mansions, ignored every diamond—and only slid the coffee table three inches to the left!",
        "unfaedah_gag": "Homeowner stubs his pinky toe three times in a row while a rubber duck sits smugly on top of the untouched safe",
        "pinned_comment": "If everything in your house moved 3 inches every night but nothing was stolen, are you calling the cops or moving out?",
        "scores": {"relatability": 24, "paradox": 25, "visual_3d": 24, "debate": 25},
    },
    {
        "slug": "sailors_poured_oil_on_storms",
        "lang": "en",
        "pillar": "history_mechanism",
        "hub_long_slug": "long_en_ancient_inventions_impossible",
        "title": "Why Sailors Poured Oil on Storm Waves",
        "thumb_text": "OIL VS STORM!",
        "thumb_highlight": "STORM!",
        "preset": "pirate_storm_sea",
        "world_theme": "stormy_ocean_galleon",
        "keywords": ["storm oil", "sailors oil", "surface tension"],
        "benchmark_ref": "Why Sailors Carried Storm Oil (18M views)",
        "hook_0_3s": "40-foot rogue waves are snapping the mast—and the captain orders his crew to dump barrels of oil overboard!",
        "unfaedah_gag": "Panicked sailor flashes '-99 IQ' paddle right before the raging ocean turns mirror-flat around the wooden hull",
        "pinned_comment": "If your captain ordered you to dump pricey oil into a hurricane, are you trusting physics or jumping in a lifeboat?",
        "scores": {"relatability": 23, "paradox": 25, "visual_3d": 25, "debate": 23},
    },
    {
        "slug": "why_plane_windows_have_holes",
        "lang": "en",
        "pillar": "everyday_paradox",
        "hub_long_slug": "long_en_engineering_bugs_saved_lives",
        "title": "Why Every Plane Window Has a Hole",
        "thumb_text": "DON'T PLUG IT!",
        "thumb_highlight": "PLUG IT!",
        "preset": "modern_metro_cafe",
        "world_theme": "airport_runway_cabin",
        "keywords": ["plane window hole", "bleed hole", "airplane cabin"],
        "benchmark_ref": "Hidden survival aviation design",
        "hook_0_3s": "At 35,000 feet, there is a literal hole drilled into your plane window—and plugging it could shatter the glass!",
        "unfaedah_gag": "Panicked passenger tries sealing the hole with chewing gum while the flight attendant raises a '0/10' paddle",
        "pinned_comment": "Window seat forever ✈️ or aisle seat for unlimited legroom? Settle the debate below!",
        "scores": {"relatability": 25, "paradox": 24, "visual_3d": 24, "debate": 23},
    },
    {
        "slug": "japan_gambling_loophole_window",
        "lang": "en",
        "pillar": "loophole_social",
        "hub_long_slug": "long_en_absurd_loopholes_history",
        "title": "The Tiny Window Breaking Japan's Law",
        "thumb_text": "LEGAL LOOPHOLE!",
        "thumb_highlight": "LOOPHOLE!",
        "preset": "modern_metro_cafe",
        "world_theme": "city_avenue",
        "keywords": ["japan gambling law", "pachinko window", "loophole"],
        "benchmark_ref": "The Window That Breaks Japan's Gambling Law (17M views)",
        "hook_0_3s": "Cash gambling is illegal in Japan—so parlors hand you tiny gold bars, and a mystery window 15 feet away buys them back!",
        "unfaedah_gag": "Police officer stands right in front of the alley window wearing sunglasses pretending to see nothing beside a rubber duck cashier",
        "pinned_comment": "Genius 200-IQ legal loophole or the funniest technicality in history? Rate it 1 to 10!",
        "scores": {"relatability": 23, "paradox": 25, "visual_3d": 24, "debate": 24},
    },
]

# Hub-and-Spoke YouTube Long Blueprints (ID + EN, 8-12 min, 16:9, each directly fed by 3 high-leverage Shorts!)
LONG_HUB_BLUEPRINTS: list[dict[str, Any]] = [
    {
        "slug": "long_jebakan_otak_sehari_hari",
        "lang": "id",
        "pillar": "brain_instinct",
        "title": "5 Jebakan Otak Yang Diam-Diam Mengendalikanmu!",
        "thumb_text": "OTAKMU DITIPU!",
        "thumb_highlight": "DITIPU!",
        "target_duration": "9-11 menit",
        "preset": "modern_metro_cafe",
        "world_theme": "highway_countryside",
        "feeder_shorts": ["insting_bikin_nabrak", "kamar_penjara_pink", "manusia_gagal_pilih_angka_acak"],
        "chapters": [
            "00:00 Kenapa Mobil Nabrak Satu-Satunya Tiang di Jalan Kosong",
            "01:45 Jebakan #1: Target Fixation (Insting Yang Bikin Kecelakaan)",
            "03:40 Jebakan #2: Eksperimen Penjara Pink Pelumpuh Otot",
            "05:35 Jebakan #3: Kenapa Otakmu Gagal Total Memilih Angka Acak",
            "07:30 Jebakan #4: Ilusi Cermin Lift & Efek Antrean Supermarket",
            "09:10 Cara Mengakali Otakmu Sendiri Dalam 3 Detik",
        ],
        "why_it_monetizes": "Tema psikologi + eksperimen harian memiliki CTR Browse sangat tinggi di Indonesia & AVD panjang karena penonton ikut mengetes otaknya di tiap bab; langsung diberi trafik dari 3 Feeder Shorts bertema sama via Related Video!",
    },
    {
        "slug": "long_rahasia_desain_mall_harian",
        "lang": "id",
        "pillar": "everyday_paradox",
        "title": "5 Desain Sehari-Hari Yang Ternyata Selamatkan Nyawa!",
        "thumb_text": "BUKAN CACAT!",
        "thumb_highlight": "CACAT!",
        "target_duration": "9-11 menit",
        "preset": "modern_metro_cafe",
        "world_theme": "amusement_park_coaster",
        "feeder_shorts": ["pegangan_eskalator_lebih_cepat", "bentuk_penyelamat_roller_coaster", "rel_kereta_bengkok_sengaja"],
        "chapters": [
            "00:00 Benda Harian Yang Sering Dikira Rusak Padahal Jenius",
            "01:30 Rahasia #1: Kenapa Pegangan Eskalator Lebih Cepat Dari Tangganya",
            "03:25 Rahasia #2: Loop Roller Coaster Bulat Yang Mematahkan Leher",
            "05:20 Rahasia #3: Kenapa Rel & Roda Kereta Lurus Sempurna Malah Anjlok",
            "07:15 Rahasia #4: Lubang Kecil Penyelamat Kaca Jendela Pesawat",
            "09:00 Kenapa Detail Kecil Menentukan Hidup & Mati",
        ],
        "why_it_monetizes": "Memperpanjang pola pemenang #1 KotakLogika (Paspor 4 Warna = 2.211 views) ke format Long 10 menit dengan 3D Cutaway beruntun + 3 Feeder Shorts untuk memecah plafon 0-3 views Long!",
    },
    {
        "slug": "long_celah_aturan_paling_absurd",
        "lang": "id",
        "pillar": "loophole_social",
        "title": "4 Celah Hukum & Kerjaan Paling Absurd di Dunia!",
        "thumb_text": "CELAH GILA!",
        "thumb_highlight": "GILA!",
        "target_duration": "8-10 menit",
        "preset": "modern_metro_cafe",
        "world_theme": "corporate_office_floor",
        "feeder_shorts": ["kerjaan_kosong_jepang", "jendela_celah_judi_jepang", "maling_geser_perabotan"],
        "chapters": [
            "00:00 Aturan Ketat Yang Dikalahkan Dengan Cara Paling Konyol",
            "01:35 Kasus #1: Ruangan Bengong Jepang (Digaji Tanpa Boleh Kerja)",
            "03:45 Kasus #2: Jendela 5 Meter Penembus Hukum Judi Jepang",
            "05:50 Kasus #3: Maling Psikologis Yang Hanya Menggeser Perabotan",
            "07:45 Kasus #4: Kenapa Kasir Selalu Menang Lotre & Hukum Menutupnya",
        ],
        "why_it_monetizes": "Mengadaptasi cluster 12M-19M views tersukses di @RicksClips3000 (Loophole & Social Absurdity) dengan komedi 3D dark-irony yang memicu ribuan komentar debat & share WhatsApp/TikTok!",
    },
    {
        "slug": "long_penemuan_kuno_bikin_merinding",
        "lang": "id",
        "pillar": "history_mechanism",
        "title": "4 Teknologi Kuno Jenius Yang Bikin Ilmuwan Heran!",
        "thumb_text": "2000 THN LALU?!",
        "thumb_highlight": "2000 THN",
        "target_duration": "9-11 menit",
        "preset": "medieval_castle",
        "world_theme": "ancient_palace_courtyard",
        "feeder_shorts": ["guci_naga_pendeteksi_gempa", "lonceng_kuburan_kuno", "pelaut_tuang_minyak_badai"],
        "chapters": [
            "00:00 Tanpa Listrik, Tanpa Komputer—Tapi Akurat 600 Kilometer",
            "01:40 Penemuan #1: Guci Naga Pendeteksi Gempa 2.000 Tahun Lalu",
            "03:50 Penemuan #2: Lonceng Kuburan Abad 19 & Ketakutan Terkubur Hidup",
            "06:00 Penemuan #3: Minyak Badai Pelaut Penjinak Ombak Raksasa",
            "08:05 Penemuan #4: Satu Gerobak Yang Menghentikan Pasukan Perang",
        ],
        "why_it_monetizes": "Menggabungkan hit #1 sepanjang masa @RicksClips3000 (37M views Guci Gempa + 18M Minyak Badai + 14M Lonceng Kuburan) ke dalam epik dokumenter 3D 10 menit bernilai binge-watch tinggi!",
    },
    # ==================== SEGMENTZERO × RICKSCLIPS HIGH-VIEW LONG-FORM HUBS (ID) ====================
    {
        "slug": "long_ai_ambil_alih_bertahan_30_hari",
        "lang": "id",
        "pillar": "ai_survival_future",
        "title": "AI Ambil Alih Dunia: Bertahan Hari 1 Sampai 30!",
        "thumb_text": "HARI 1 - 30!",
        "thumb_highlight": "30!",
        "target_duration": "12-16 menit",
        "preset": "modern_metro_cafe",
        "world_theme": "ai_server_bunker",
        "feeder_shorts": ["ai_tolak_dimatikan_ubah_kode", "kota_hapus_semua_lampu_merah", "kerjaan_kosong_jepang"],
        "chapters": [
            "00:00 Detik Pertama Saat Tombol Mati AI Tidak Berfungsi",
            "02:15 Hari 1-3: Lalu Lintas, Listrik & Saldo Bank Terkunci",
            "05:10 Hari 4-10: Kota Tanpa Sinyal & Penjara Algoritma Sempurna",
            "08:20 Hari 11-20: Jebakan Sosial & Bagaimana Manusia Bertahan",
            "11:15 Hari 21-30: Satu Kelemahan Fisik Yang Tak Bisa Diubah AI",
        ],
        "why_it_monetizes": "Mengadaptasi format Long terviral @SegmentZero (425K views dari channel 35K subs — 12x ukuran channel!): simulasi bertahan hidup hari-demi-hari + HUD Day Counter menahan retensi penonton 10-15 menit penuh!",
    },
    {
        "slug": "long_balapan_kereta_dan_rekayasa_gila",
        "lang": "id",
        "pillar": "railway_civil_eng",
        "title": "Balapan 200 Tahun Menciptakan Kereta Tercepat!",
        "thumb_text": "200 THN BALAP!",
        "thumb_highlight": "TERCEPAT!",
        "target_duration": "10-14 menit",
        "preset": "modern_metro_cafe",
        "world_theme": "canyon_railroad_gorge",
        "feeder_shorts": ["kenapa_kereta_bawa_pasir", "rel_kereta_bengkok_sengaja", "bentuk_penyelamat_roller_coaster"],
        "chapters": [
            "00:00 Kenapa Kereta Pertama Kalah Cepat Dari Kuda",
            "02:00 Rahasia #1: Satu Ton Pasir & Traksi Roda Baja",
            "04:20 Rahasia #2: Kenapa Rel Lurus Sempurna Meledak di Musim Panas",
            "06:50 Rahasia #3: Kereta Minum Air 100 KM/Jam Tanpa Berhenti",
            "09:10 Era Shinkansen & Maglev: Melayang Tanpa Menyentuh Rel",
        ],
        "why_it_monetizes": "Mengadaptasi hit Long #2 @SegmentZero (122K views) + hit #2 @RicksClips3000 (36M Railroad) + #2 @SegmentZero (5.1M Train Sand) dengan X-Ray Cutaway & Thermal Shader!",
    },
    {
        "slug": "long_trik_perang_dan_sains_jenius",
        "lang": "id",
        "pillar": "wwii_coldwar_espionage",
        "title": "4 Trik Rekayasa Perang & Sains Paling Jenius!",
        "thumb_text": "OTAK > TANK!",
        "thumb_highlight": "TANK!",
        "target_duration": "10-12 menit",
        "preset": "medieval_castle",
        "world_theme": "wwii_battlefield_trench",
        "feeder_shorts": ["guci_sembunyikan_dua_nobel", "jebakan_tank_besi_silang", "rusia_jaga_rumput_kosong_60_tahun"],
        "chapters": [
            "00:00 Saat Logika Sederhana Mengalahkan Pasukan Baja",
            "01:55 Kasus #1: Guci Asam Aqua Regia Penyelamat 2 Medali Nobel",
            "04:15 Kasus #2: Besi Silang Landak Ceko Pelumpuh Tank 60 Ton",
            "06:40 Kasus #3: Terowongan Rahasia di Dalam Kuda Senam Kamp",
            "08:55 Kasus #4: Misteri Tentara Penjaga Rumput Kosong 60 Tahun",
        ],
        "why_it_monetizes": "Menggabungkan 4 Shorts teratas @SegmentZero (6.4M + 4.8M + 4.2M + 3.6M = 19M views cluster!) ke dalam dokumenter 3D 10-12 menit dengan CTR sangat tinggi!",
    },
    # ==================== ENGLISH / US HUB-AND-SPOKE YOUTUBE LONG BLUEPRINTS (@RicksClips3000 + @SegmentZero) ====================
    {
        "slug": "long_en_ai_takeover_survival_30d",
        "lang": "en",
        "pillar": "ai_survival_future",
        "title": "AI Takeover Survival: Day 1 to Day 30",
        "thumb_text": "DAY 1 TO 30!",
        "thumb_highlight": "DAY 30!",
        "target_duration": "12-16 min",
        "preset": "modern_metro_cafe",
        "world_theme": "ai_server_bunker",
        "feeder_shorts": ["ai_refuses_to_shut_down", "town_removed_every_traffic_light", "paid_to_stare_at_wall_japan"],
        "chapters": [
            "00:00 Second Zero: The Off Switch Stops Working",
            "02:20 Day 1-3: Gridlock, Banking Lockouts & Silent Networks",
            "05:15 Day 4-10: The Perfect Algorithmic Trap",
            "08:30 Day 11-20: Off-Grid Survival & Analog Countermeasures",
            "11:25 Day 21-30: The One Physical Limit No AI Can Rewrite",
        ],
        "why_it_monetizes": "Directly models @SegmentZero's #1 Long-Form breakout (425K views on a 35K-sub channel!) with Day-Counter HUD, AI Bunker 3D world & massive US watch-time RPM!",
    },
    {
        "slug": "long_en_200yr_fastest_train_race",
        "lang": "en",
        "pillar": "railway_civil_eng",
        "title": "The 200-Year Race to Build the Fastest Train",
        "thumb_text": "200-YR RACE!",
        "thumb_highlight": "FASTEST!",
        "target_duration": "11-15 min",
        "preset": "modern_metro_cafe",
        "world_theme": "canyon_railroad_gorge",
        "feeder_shorts": ["why_every_train_carries_sand", "why_trains_need_crooked_tracks", "teardrop_roller_coaster_loop"],
        "chapters": [
            "00:00 When Horses Outran the First Steam Locomotives",
            "02:10 Breakthrough #1: Sand Hoppers & Steel Wheel Traction",
            "04:40 Breakthrough #2: Conical Wheels & 39-Foot Rail Gaps",
            "07:15 Breakthrough #3: Trains Drinking Water at 60 MPH",
            "09:45 Shinkansen & Maglev: Breaking Friction Forever",
        ],
        "why_it_monetizes": "Directly models @SegmentZero's 122K Long hit fed by 36M Railroad + 5.1M Train Sand Shorts via Related Video!",
    },
    {
        "slug": "long_en_wwii_engineering_and_science",
        "lang": "en",
        "pillar": "wwii_coldwar_espionage",
        "title": "4 Genius WWII Engineering & Science Tricks",
        "thumb_text": "BRAINS > TANKS!",
        "thumb_highlight": "TANKS!",
        "target_duration": "10-12 min",
        "preset": "medieval_castle",
        "world_theme": "wwii_battlefield_trench",
        "feeder_shorts": ["jar_that_hid_two_nobel_prizes", "why_tanks_cant_crush_czech_trap"],
        "chapters": [
            "00:00 When Simple Physics Outsmarted Giant War Machines",
            "02:00 Trick #1: Aqua Regia — Hiding Two Gold Nobel Prizes",
            "04:20 Trick #2: Three Scrap Beams That Lifted 60-Ton Tanks",
            "06:45 Trick #3: The Wooden Vaulting Horse Escape Tunnel",
            "09:00 Trick #4: Why Guards Watched an Empty Lawn for 60 Years",
        ],
        "why_it_monetizes": "Combines @SegmentZero's top 19M-view WWII/Chemistry Shorts cluster into a bingeable 10-12 min X-ray documentary!",
    },
    {
        "slug": "long_en_engineering_bugs_saved_lives",
        "lang": "en",
        "pillar": "everyday_paradox",
        "title": "5 Design Flaws That Secretly Save Your Life",
        "thumb_text": "NOT A BUG!",
        "thumb_highlight": "BUG!",
        "target_duration": "9-11 min",
        "preset": "modern_metro_cafe",
        "world_theme": "canyon_railroad_gorge",
        "feeder_shorts": ["why_trains_need_crooked_tracks", "teardrop_roller_coaster_loop", "why_plane_windows_have_holes"],
        "chapters": [
            "00:00 Everyday 'Defects' That Actually Keep You Alive",
            "01:35 Flaw #1: Why Perfect Railroads Launch Trains Off the Track",
            "03:30 Flaw #2: Why Circular Roller Coasters Snapped Riders' Necks",
            "05:25 Flaw #3: The Tiny Drilled Hole Saving Every Airplane Window",
            "07:20 Flaw #4: Why Dimpled Golf Balls Fly Twice as Far",
            "09:05 The Hidden Rule Behind Every Safe Machine",
        ],
        "why_it_monetizes": "Combines @RicksClips3000's 36M Railroad + 16M Roller Coaster engineering-paradox pillars for high US RPM ($4-$9/1k) and high AVD fueled by 3 matching Feeder Shorts via Related Video!",
    },
    {
        "slug": "long_en_brain_traps_control_you",
        "lang": "en",
        "pillar": "brain_instinct",
        "title": "4 Brain Traps That Secretly Control You",
        "thumb_text": "BRAIN HACKED!",
        "thumb_highlight": "HACKED!",
        "target_duration": "9-11 min",
        "preset": "modern_metro_cafe",
        "world_theme": "highway_countryside",
        "feeder_shorts": ["instinct_that_makes_you_crash", "pink_prison_cell_effect"],
        "chapters": [
            "00:00 Why Your Eyes Steer Your Car Into Obstacles",
            "01:50 Trap #1: Target Fixation on Open Highways",
            "03:55 Trap #2: The Baker-Miller Pink Prison Experiment",
            "06:00 Trap #3: Why Humans Cannot Pick a Truly Random Number",
            "08:10 Trap #4: How One 3-Second Reset Breaks Every Instinct",
        ],
        "why_it_monetizes": "Interactive psychology experiments trigger ultra-high US comment engagement + binge-watch retention across 9-11 minute chapters!",
    },
    {
        "slug": "long_en_absurd_loopholes_history",
        "lang": "en",
        "pillar": "loophole_social",
        "title": "4 Absurd Loopholes That Broke the Rules",
        "thumb_text": "200 IQ LOOPHOLE",
        "thumb_highlight": "LOOPHOLE",
        "target_duration": "8-10 min",
        "preset": "modern_metro_cafe",
        "world_theme": "corporate_office_floor",
        "feeder_shorts": ["paid_to_stare_at_wall_japan", "japan_gambling_loophole_window", "burglar_only_moved_furniture"],
        "chapters": [
            "00:00 Strict Laws Defeated by Hilarious Technicalities",
            "01:40 Case #1: Japan's Banishment Room (Paid to Do Nothing)",
            "03:50 Case #2: The 15-Foot Alley Window Beating Gambling Laws",
            "05:55 Case #3: The Burglar Who Only Slid Furniture 3 Inches",
            "07:50 Case #4: Why Cashiers Kept Winning the Lottery",
        ],
        "why_it_monetizes": "Directly adapts the 12M-19M US viral loophole cluster with dark-irony 3D comedy gags that maximize shares & watch hours!",
    },
    {
        "slug": "long_en_ancient_inventions_impossible",
        "lang": "en",
        "pillar": "history_mechanism",
        "title": "4 Ancient Inventions That Defied Physics",
        "thumb_text": "2000 YRS AGO?!",
        "thumb_highlight": "2000 YRS",
        "target_duration": "9-11 min",
        "preset": "medieval_castle",
        "world_theme": "ancient_palace_courtyard",
        "feeder_shorts": ["ancient_dragon_quake_jar", "sailors_poured_oil_on_storms"],
        "chapters": [
            "00:00 Zero Electricity — Yet Accurate Across 400 Miles",
            "01:45 Marvel #1: Zhang Heng's Bronze Dragon Earthquake Jar",
            "03:55 Marvel #2: Why Sailors Dumped Oil Into Hurricane Waves",
            "06:10 Marvel #3: The 19th-Century Grave Bell Mechanism",
            "08:15 Marvel #4: How One Wooden Cart Halted an Entire Army",
        ],
        "why_it_monetizes": "Unifies @RicksClips3000's #1 all-time 37M Ancient Jar + 18M Storm Oil + 14M Grave Bell into one high-RPM US documentary hub!",
    },
]


def run_ytdlp_json(yt_dlp: str, args: list[str], timeout: int = 45) -> dict[str, Any] | None:
    res = subprocess.run([yt_dlp, *args], capture_output=True, text=True, timeout=timeout, check=False)
    if res.returncode != 0 or not res.stdout.strip():
        return None
    try:
        return json.loads(res.stdout)
    except json.JSONDecodeError:
        return None


def fetch_channel_full(channel_id: str, max_per_tab: int = 40) -> dict[str, Any]:
    yt_dlp = shutil.which("yt-dlp") or shutil.which("yt-dlp.exe")
    if not yt_dlp:
        return {"status": "yt-dlp_not_found", "videos": [], "subs": None}

    tab_ids: list[tuple[str, str]] = []
    channel_name = None
    for tab in ("videos", "shorts"):
        url = f"https://www.youtube.com/channel/{channel_id}/{tab}"
        data = run_ytdlp_json(yt_dlp, ["--flat-playlist", "--dump-single-json", "--playlist-end", str(max_per_tab), url], timeout=60)
        if not data:
            continue
        if not channel_name and data.get("title"):
            channel_name = str(data["title"]).replace(" - Videos", "").replace(" - Shorts", "").strip()
        for entry in (data.get("entries") or [])[:max_per_tab]:
            if isinstance(entry, dict) and entry.get("id"):
                tab_ids.append(("long" if tab == "videos" else "short", str(entry["id"])))

    videos: list[dict[str, Any]] = []
    subs: int | None = None
    for fmt, vid in tab_ids:
        info = run_ytdlp_json(yt_dlp, ["--skip-download", "--dump-single-json", f"https://www.youtube.com/watch?v={vid}"], timeout=35)
        if not info:
            continue
        if subs is None and info.get("channel_follower_count") is not None:
            subs = int(info["channel_follower_count"])
        title = str(info.get("title") or "").strip()
        views = int(info.get("view_count") or 0)
        likes = int(info.get("like_count") or 0)
        comments = int(info.get("comment_count") or 0)
        duration = float(info.get("duration") or 0)
        upload_date = str(info.get("upload_date") or "")
        tags = list(info.get("tags") or [])
        desc = str(info.get("description") or "")
        videos.append({
            "id": vid,
            "url": f"https://www.youtube.com/watch?v={vid}",
            "format": fmt,
            "title": title,
            "views": views,
            "likes": likes,
            "comments": comments,
            "duration": duration,
            "upload_date": upload_date,
            "tags": tags,
            "desc_len": len(desc),
            "has_related_link": ("youtube.com/watch" in desc or "youtu.be/" in desc),
        })

    return {
        "status": "ok" if videos else "empty",
        "channel_id": channel_id,
        "channel_name": channel_name or channel_id,
        "subs": subs,
        "videos": videos,
    }


def diagnose_videos(
    videos: list[dict[str, Any]],
    prev_map: dict[str, dict[str, Any]],
    today: dt.date,
) -> dict[str, Any]:
    shorts = [v for v in videos if v["format"] == "short"]
    longs = [v for v in videos if v["format"] == "long"]
    med_short = statistics.median([v["views"] for v in shorts]) if shorts else 0.0
    med_long = statistics.median([v["views"] for v in longs]) if longs else 0.0

    analyzed: list[dict[str, Any]] = []
    for v in videos:
        views = v["views"]
        likes = v["likes"]
        comments = v["comments"]
        title = v["title"]
        fmt = v["format"]
        like_rate = round((likes / views * 100.0), 2) if views > 0 else 0.0
        comment_rate = round((comments / views * 100.0), 3) if views > 0 else 0.0
        med = med_short if fmt == "short" else med_long
        x_med = round(views / med, 2) if med > 0 else 0.0

        age_days = 1
        if len(v["upload_date"]) == 8 and v["upload_date"].isdigit():
            try:
                ud = dt.date(int(v["upload_date"][:4]), int(v["upload_date"][4:6]), int(v["upload_date"][6:8]))
                age_days = max(1, (today - ud).days)
            except ValueError:
                age_days = 1
        views_per_day = round(views / age_days, 1)

        prev = prev_map.get(v["id"])
        delta_views = (views - int(prev.get("views", 0))) if prev else None

        issues: list[str] = []
        max_title = 40 if fmt == "short" else 55
        if len(title) > max_title:
            issues.append(f"TITLE_TRUNCATED ({len(title)}c > {max_title}c)")
        if re.search(r"#shorts\b", title, re.IGNORECASE):
            issues.append("WASTED_#SHORTS_IN_TITLE")
        if comments == 0:
            issues.append("ZERO_COMMENTS")
        if re.match(r"^\s*cara\s+", title, re.IGNORECASE):
            issues.append("PASSIVE_TUTORIAL_TITLE")
        if re.search(r"\b(\d+\s*hz|cern|kpa|aerodinamika|termodinamika)\b", title, re.IGNORECASE):
            issues.append("TECHNICAL_JARGON_IN_TITLE (use simple 10-year-old plain words!)")
        if fmt == "short" and views >= 250 and like_rate < 2.5:
            issues.append(f"LOW_LIKE_RATE ({like_rate:.2f}% < 4.0% viral target)")
        if fmt == "short" and v["duration"] > 58:
            issues.append(f"SLOW_BLOATED_SHORT ({int(v['duration'])}s > 38-54s high-rewatch AVD sweet spot; cut dead seconds!)")
        if fmt == "long" and views < 50:
            issues.append("ISOLATED_LONG_NO_SHORTS_FUNNEL")

        if fmt == "short":
            if views >= 10000:
                tier = "VIRAL_BREAKOUT"
            elif views >= max(1800, med_short * 1.45) or (views >= 250 and like_rate >= 3.5):
                tier = "GROWING_WINNER"
            elif views >= 500:
                tier = "SEED_POOL_STALLED"
            elif age_days <= 1 and views >= 150:
                tier = "FRESH_TESTING"
            else:
                tier = "DEAD_FEED"
        else:
            if views >= 1000:
                tier = "BREAKOUT_LONG"
            elif views >= 100:
                tier = "TRACTION_LONG"
            else:
                tier = "ISOLATED_LONG_DEAD_ZONE"

        analyzed.append({
            **v,
            "age_days": age_days,
            "views_per_day": views_per_day,
            "delta_views": delta_views,
            "like_rate_pct": like_rate,
            "comment_rate_pct": comment_rate,
            "x_median": x_med,
            "tier": tier,
            "issues": issues,
        })

    # Compute exact YPP Monetization Tracker
    total_short_views = sum(v["views"] for v in shorts)
    total_long_views = sum(v["views"] for v in longs)
    total_likes = sum(v["likes"] for v in videos)
    total_comments = sum(v["comments"] for v in videos)
    # Conservative watch-hour estimate from public Long views (assuming ~45% AVD)
    est_long_watch_hours = round(sum((v["views"] * v["duration"] * 0.45) / 3600.0 for v in longs), 2)

    return {
        "counts": {"total": len(videos), "shorts": len(shorts), "longs": len(longs)},
        "medians": {"short_views": med_short, "long_views": med_long},
        "totals": {
            "short_views": total_short_views,
            "long_views": total_long_views,
            "all_views": total_short_views + total_long_views,
            "likes": total_likes,
            "comments": total_comments,
            "est_long_watch_hours": est_long_watch_hours,
        },
        "avg_short_like_rate_pct": round((sum(v["likes"] for v in shorts) / max(1, total_short_views)) * 100.0, 2),
        "title_over_limit_count": sum(1 for v in analyzed if any("TITLE_TRUNCATED" in i for i in v["issues"])),
        "shorts_hashtag_in_title_count": sum(1 for v in analyzed if "WASTED_#SHORTS_IN_TITLE" in v["issues"]),
        "zero_comment_count": sum(1 for v in analyzed if v["comments"] == 0),
        "videos": analyzed,
    }


def score_and_select_topics(
    analyzed_videos: list[dict[str, Any]],
    existing_slugs: set[str],
    lang: str = "id",
    skip_fetch: bool = False,
    refresh_scout: bool = False,
    max_age_days_short: int = DEFAULT_SHORT_MAX_AGE_DAYS,
    max_age_days_long: int = DEFAULT_LONG_MAX_AGE_DAYS,
    niche_filter: str = "",
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], dict[str, Any]]:
    """
    Studio v15.1 Zero-Repeat + Live-Freshness Topic Selector.
    Uses `topic_freshness_engine` so NO uploaded, locally rendered, previously picked,
    past-planned, or stale (> max_age_days) topic can EVER slip into recommendations!
    """
    registry = sync_registry(extra_videos=analyzed_videos, save=True)
    ranked_shorts, blocked_shorts, meta_short = get_fresh_candidates(
        fmt="short",
        lang=lang,
        static_bank=SHORT_CANDIDATE_BANK,
        registry=registry,
        max_age_days=max_age_days_short,
        skip_fetch=skip_fetch,
        force_refresh_scout=refresh_scout,
        niche_filter=niche_filter,
    )
    ranked_longs, blocked_longs, meta_long = get_fresh_candidates(
        fmt="long",
        lang=lang,
        static_bank=LONG_HUB_BLUEPRINTS,
        registry=registry,
        max_age_days=max_age_days_long,
        skip_fetch=skip_fetch,
        force_refresh_scout=False,  # Reuse cache refreshed above
        niche_filter=niche_filter,
    )
    fresh_meta = {
        "registry_counts": registry["counts"],
        "scout_status": meta_short["scout_status"],
        "scout_cache_hit": meta_short["scout_cache_hit"],
        "scout_fetched_at": meta_short["scout_fetched_at"],
        "max_age_days_short": max_age_days_short,
        "max_age_days_long": max_age_days_long,
        "recent_short_pillars_cooldown": registry.get("recent_short_pillars", [])[:3],
        "recent_long_pillars_cooldown": registry.get("recent_long_pillars", [])[:3],
        "blocked_shorts_count": len(blocked_shorts),
        "blocked_longs_count": len(blocked_longs),
        "blocked_shorts_sample": blocked_shorts[:15],
        "blocked_longs_sample": blocked_longs[:10],
    }
    return ranked_shorts, ranked_longs, fresh_meta


def build_markdown_report(
    today: dt.date,
    channel_name: str,
    channel_id: str,
    subs: int | None,
    diag: dict[str, Any],
    ranked_shorts: list[dict[str, Any]],
    ranked_longs: list[dict[str, Any]],
) -> str:
    subs_n = subs or 0
    sub_gap_t2 = max(0, 1000 - subs_n)
    t = diag["totals"]
    lines = [
        f"# Laporan Analisis Pertumbuhan, Viralitas & Monetisasi — {channel_name} ({today.isoformat()})",
        "",
        f"- **Channel:** `{channel_name}` (`{channel_id}`)",
        f"- **Subscriber Saat Ini:** **`{subs_n}`** (Target YPP Tier-1 `500`: **{'TERCAPAI' if subs_n >= 500 else f'kurang {500-subs_n}'}** | Target YPP Tier-2 AdSense `1.000`: **kurang `{sub_gap_t2}` subscriber**)",
        f"- **Total Video Terupload:** `{diag['counts']['total']}` (`{diag['counts']['shorts']}` Shorts + `{diag['counts']['longs']}` Long)",
        f"- **Total Views Publik:** Shorts **`{t['short_views']:,}`** (median `{diag['medians']['short_views']:.0f}`, avg like rate `{diag['avg_short_like_rate_pct']:.2f}%`) | Long **`{t['long_views']:,}`** (estimasi `{t['est_long_watch_hours']:.2f}` / `4.000` jam tayang)",
        f"- **Total Komentar di Seluruh Video:** **`{t['comments']}`** (`{diag['zero_comment_count']}/{diag['counts']['total']}` video punya 0 komentar!)",
        "",
        "## 1. Diagnosa Akurat Seluruh Video Terupload (Shorts & Long)",
        "",
        "| Format | Tanggal | Views | Delta | Likes (Rate) | Komen | Durasi | Judul (Panjang) | Status & Masalah |",
        "|---|---|---:|---:|---:|---:|---:|---|---|",
    ]
    for v in diag["videos"]:
        d_str = f"+{v['delta_views']}" if v["delta_views"] is not None else "-"
        iss = "; ".join(v["issues"]) if v["issues"] else "OK"
        lines.append(
            f"| `{v['format'].upper()}` | `{v['upload_date']}` | {v['views']:,} | {d_str} | {v['likes']} ({v['like_rate_pct']:.2f}%) | {v['comments']} | {int(v['duration'])}s | {v['title']} (`{len(v['title'])}c`) | **{v['tier']}** — {iss} |"
        )

    lines.extend([
        "",
        "## 2. Akar Masalah Utama Yang Menghambat Viral & Monetisasi (Data Riil)",
        "",
        f"1. **Plafon Seed-Pool Shorts (`~1.200–2.200 views`) & Like Rate Rendah (`{diag['avg_short_like_rate_pct']:.2f}%` vs target `>= 4%`):** Shorts berhasil lolos masuk test pool awal, tetapi tertahan sebelum lompat ke pool 10k–100k karena belum ada pemicu rewatch + emosi/humor 3D ekstrem dan **`0` komentar di 100% video**.",
        f"2. **Sabotase Judul Otomatis (`{diag['shorts_hashtag_in_title_count']}` Shorts pakai `#Shorts` di judul; `{diag['title_over_limit_count']}` judul kepanjangan > 40c):** Membuang ruang paling berharga di layar HP dan memotong punchline rasa penasaran.",
        "3. **Long-Form Mati Suri (`0–3 views`):** Semua video Long diupload terpisah tanpa **Jembatan `Related Video`** dari 3 Feeder Shorts bertopik sama, sehingga YouTube tidak punya sinyal CTR/AVD awal untuk mendorong ke Browse/Suggested.",
        "4. **Jalur Tercepat Menuju Monetisasi YPP Full AdSense (`1.000 subs` + `4.000 jam tayang`):** Gunakan **Arsitektur Hub-and-Spoke** — terbitkan 3 Feeder Shorts viral berdurasi `55–62s` (memanen subscriber + menembus >10k views dengan like rate `>=4%` & komentar aktif), lalu tautkan **`Related Video`** ketiganya langsung ke 1 Video Long 9–11 menit bertopik sama untuk memompa jam tayang secara organik!",
        "",
        "## 3. Rekomendasi Top Viral Shorts Berikutnya (Skor 100-Poin vs Outlier @RicksClips3000 10M–37M)",
        "",
    ])
    for idx, s in enumerate(ranked_shorts[:8], 1):
        tier_tag = s.get("freshness_tier", "FRESH")
        origin_tag = s.get("origin", "live")
        lines.extend([
            f"### #{idx} [{s['viral_score']}/100 | `{tier_tag}` | `{origin_tag}`] `{s['title']}` (`{s['title_len']}c`) *(100% SEGAR & ANTI-ULANG)*",
            f"- **Referensi Viral:** {s['benchmark_ref']} · **World 3D:** `{s.get('world_theme', 'city_avenue')}` · **Preset:** `{s['preset']}` · **Feeder untuk Long:** `{s.get('hub_long_slug', '-')}`",
            f"- **Thumbnail Locked:** `{s['thumb_text']}` (highlight `{s['thumb_highlight']}`)",
            f"- **Hook 0–3 dtk:** {s['hook_0_3s']}",
            f"- **Gag 3D Unfaedah / Comment-Magnet:** {s['unfaedah_gag']}",
            f"- **Pinned Comment Wajib (Pecah 0 Komen):** {s['pinned_comment']}",
            f"- **Perintah Langsung:** `ricksclips {s['lang']}: {s['title']}`",
            "",
        ])

    lines.extend([
        "## 4. Rekomendasi Hub-and-Spoke YouTube Long (8–12 Menit, 16:9 — Mesin 4.000 Jam Tayang)",
        "",
    ])
    for idx, lg in enumerate(ranked_longs[:4], 1):
        tier_tag = lg.get("freshness_tier", "FRESH")
        lines.extend([
            f"### Long #{idx} [{lg['viral_score']}/100 | `{tier_tag}`] `{lg['title']}` (`{lg['title_len']}c`, `{lg.get('target_duration', '9-12 menit')}`)",
            f"- **World 3D Utama:** `{lg.get('world_theme', 'city_avenue')}` · **Thumbnail 16:9:** `{lg['thumb_text']}` (highlight `{lg['thumb_highlight']}`)",
            f"- **Feeder Shorts:** `{', '.join(lg.get('feeder_shorts') or ['-'])}`",
            f"- **Alasan Kuat Monetisasi:** {lg.get('why_it_monetizes', '')}",
            "- **Bab / Chapters:**",
            *[f"  - `{ch}`" for ch in (lg.get("chapters") or [])],
            f"- **Perintah Langsung:** `ricksclips long {lg['lang']}: {lg['title']}`",
            "",
        ])

    return "\n".join(lines) + "\n"


def main() -> None:
    ap = argparse.ArgumentParser(description="Studio v8.4 Unified Bilingual (ID/EN) @RicksClips3000 + @SegmentZero Growth, Niche & Monetization Analyzer")
    ap.add_argument("--channel-id", default="UC5l1ji6d5uryb_IzhrICYWA", help="YouTube channel ID to audit")
    ap.add_argument("--lang", default="id", choices=["id", "en"], help="Target audience language for topic recommendations")
    ap.add_argument("--niche", default="", help="Optional niche pillar filter (e.g. railway_civil_eng, wwii_coldwar_espionage, ai_survival_future, hidden_science_survival)")
    ap.add_argument("--skip-fetch", action="store_true", help="Reuse latest cached snapshot from plans/channel_history.json")
    ap.add_argument("--refresh-scout", action="store_true", help="Force live refresh of reference trend scout cache")
    ap.add_argument("--max-age-days", type=int, default=DEFAULT_SHORT_MAX_AGE_DAYS, help="Max age (days) for live-scouted Short trends (default 90)")
    ap.add_argument("--max-age-days-long", type=int, default=DEFAULT_LONG_MAX_AGE_DAYS, help="Max age (days) for live-scouted Long trends (default 180)")
    args = ap.parse_args()

    PLANS_DIR.mkdir(parents=True, exist_ok=True)
    today = dt.date.today()

    history: list[dict[str, Any]] = []
    if HISTORY_JSON.exists():
        try:
            history = json.loads(HISTORY_JSON.read_text(encoding="utf-8"))
        except Exception:
            history = []

    prev_map: dict[str, dict[str, Any]] = {}
    if history:
        for pv in history[-1].get("videos", []):
            if isinstance(pv, dict) and pv.get("id"):
                prev_map[pv["id"]] = pv

    if args.skip_fetch and history:
        raw = history[-1]
    else:
        raw = fetch_channel_full(args.channel_id)
        if raw.get("status") != "ok" and history:
            print("WARN: Live yt-dlp fetch failed; falling back to latest cached snapshot.", file=sys.stderr)
            raw = history[-1]

    videos = raw.get("videos", [])
    subs = raw.get("subs")
    channel_name = raw.get("channel_name", args.channel_id)
    diag = diagnose_videos(videos, prev_map, today)

    existing_slugs = {d.name for d in EPISODES_DIR.iterdir() if d.is_dir()} if EPISODES_DIR.exists() else set()
    ranked_shorts, ranked_longs, fresh_meta = score_and_select_topics(
        diag["videos"],
        existing_slugs,
        lang=args.lang,
        skip_fetch=args.skip_fetch,
        refresh_scout=args.refresh_scout,
        max_age_days_short=args.max_age_days,
        max_age_days_long=args.max_age_days_long,
        niche_filter=args.niche,
    )

    # Append snapshot to history (keep max 30 snapshots, replace same-day entry cleanly)
    snap = {
        "date": today.isoformat(),
        "channel_id": args.channel_id,
        "channel_name": channel_name,
        "subs": subs,
        "videos": videos,
    }
    history = [h for h in history if h.get("date") != today.isoformat()]
    history.append(snap)
    history = history[-30:]
    HISTORY_JSON.write_text(json.dumps(history, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    state = {
        "studio_version": "16.0",
        "generated_at": dt.datetime.now().isoformat(timespec="seconds"),
        "lang": args.lang,
        "channel_id": args.channel_id,
        "channel_name": channel_name,
        "subs": subs,
        "niche_pillars": NICHE_PILLARS,
        "anti_repeat_and_freshness": fresh_meta,
        "monetization_ypp": {
            "tier1_subs_target": 500,
            "tier2_subs_target": 1000,
            "subs_remaining_tier2": max(0, 1000 - (subs or 0)),
            "short_views_total": diag["totals"]["short_views"],
            "long_views_total": diag["totals"]["long_views"],
            "est_long_watch_hours": diag["totals"]["est_long_watch_hours"],
            "tier2_watch_hours_target": 4000,
            "tier2_shorts_90d_target": 10000000,
        },
        "diagnosis": diag,
        "two_number_diagnostic_protocol": {
            "source_ref": "WinkLore 31-Short Empirical Wall (OPENINGS_BENCHMARK.md) + Elves Work (JtFWx0ZAYkw) + SK3d5000 (-TWgV77eiWo)",
            "banned_distractions": [
                "DO NOT blame or tweak hashtags",
                "DO NOT blame or tweak posting time-of-day",
                "DO NOT spam 10 low-effort videos/day",
            ],
            "metric_1_stayed_to_watch_wall": "EMPIRICAL WALL = >= 73.4% stayed (target >= 80% for 50K–3.5M tier; <= 71.8% caps at ~4K views!). Cross the wall via: Frame 0 mid-action + close face in 0–1s + 2nd person doubting/smirking in 0–3s + scale jump <f40 + ZERO dates/textbook Q&A openers/choppy pauses! Grade BEFORE animating via `tools/grade_opening_3s.py`.",
            "metric_2_avd_90pct_viral_breakthrough": "Crossing 90–105%+ APV turns 30K into 2.8M–3.5M views! Enforce Zero-Spoiler (lock explanation behind 'You see...' / 'Soalnya...' at 55–65%), DELETE wrap-up morals in the Final 6s (peak irony in last 2–3s!), trim tail silence <0.08s into seamless loop, and pass `still_frame.py` + `smooth_camera.py` + `held_pose.py`!",
            "metric_3_topic_tam_ceiling": "Pick universal high-stakes human fables ('done wrong, wins by physics') around objects everyone recognizes with dead-simple plain titles <=40c (ZERO jargon, ZERO #Shorts).",
            "single_variable_rule": "Change ONLY ONE primary variable per video iteration, and never repeat the same opening crutch across your last 5 shorts!",
        },
        "benchmarks_ricksclips3000": RICKS_PROVEN_BENCHMARKS,
        "recommended_next_short": ranked_shorts[0] if ranked_shorts else None,
        "recommended_next_long": ranked_longs[0] if ranked_longs else None,
        "top_viral_shorts": ranked_shorts[:12],
        "top_viral_longs": ranked_longs[:7],
        "hard_packaging_rules": [
            "Grade EVERY opening BEFORE animating via `python tools/grade_opening_3s.py --slug <slug>`: MUST land ABOVE THE 73.4% WALL (mid-action Frame 0, close face in 0–1s, 2nd character doubting/smirking in 0–3s, non-repeated opening device across last 5 shorts).",
            "Mock-Genius 5-Act Fable (NO dry textbook 'Kenapa X?' lectures or dates 'In 1995...' in line 1!): Hold the real mechanism behind 'You see...' / 'Soalnya...' at 55–65% into a 3D X-Ray cutaway.",
            "KILL THE FINAL-6s WRAP-UP CLIFF (for >90–105% APV): ZERO moral/summary sentences ('Jadi itulah kenapa...' / 'So that's why...'); land the sharpest twist/punishment in the final 2–3s with <0.08s tail silence looping cleanly into Frame 0.",
            "4-Scale Camera Cycling + Micro-Acting: Scale jump before f40 (1.3s), tight medium/close for ~50% of runtime, macro prop inserts every 6–8s, swap facial expression <=1.5s, never freeze a character >12f (`held_pose.py`), smooth 1-peak bell camera (`smooth_camera.py`), motion >= reference median in first 3s (`still_frame.py`).",
            "Every Short includes a personal-experience Pinned Comment + dead-simple plain title <=40c (ZERO '#Shorts') + matching Long video via Related Video.",
            "One Builds, One Judges + Every Note Becomes a Test: log every fix in `NOTES.md` and run `flaw_scan.py`, `ground_colour.py`, `smooth_camera.py`, `still_frame.py`, and `check_visual_parity.py --mp4-20` before delivery.",
        ],
    }
    STATE_JSON.write_text(json.dumps(state, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (PLANS_DIR / f"growth_state_{args.lang}.json").write_text(json.dumps(state, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    report_md = build_markdown_report(today, channel_name, args.channel_id, subs, diag, ranked_shorts, ranked_longs)
    report_path = PLANS_DIR / f"growth_report_{today.isoformat()}_{args.lang}.md"
    report_path.write_text(report_md, encoding="utf-8")
    (PLANS_DIR / f"growth_report_{today.isoformat()}.md").write_text(report_md, encoding="utf-8")

    # Also refresh DioramaShorts shared CHANNEL_LEARNING_MEMORY.json if present so legacy scripts stay in sync!
    if DIORAMA_MEMORY.parent.exists():
        try:
            mem = json.loads(DIORAMA_MEMORY.read_text(encoding="utf-8")) if DIORAMA_MEMORY.exists() else {}
            mem["updated_at"] = state["generated_at"]
            mem["total_videos"] = diag["counts"]["total"]
            mem["median_views"] = {"short": diag["medians"]["short_views"], "long": diag["medians"]["long_views"]}
            mem["suggested_next_topics"] = [f"{s['title']} ({s['title_len']}c — {s['benchmark_ref']})" for s in ranked_shorts[:5]]
            DIORAMA_MEMORY.write_text(json.dumps(mem, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        except Exception:
            pass

    print(f"=== STUDIO v15.1 CHANNEL GROWTH + ZERO-REPEAT FRESHNESS ENGINE ({channel_name} | lang={args.lang} | scout={fresh_meta['scout_status']}) ===")
    print(f"Subs: {subs} | Videos: {diag['counts']['shorts']} Shorts + {diag['counts']['longs']} Long | Short Views: {diag['totals']['short_views']:,} (avg like {diag['avg_short_like_rate_pct']:.2f}%) | Long Views: {diag['totals']['long_views']:,} | Comments: {diag['totals']['comments']}")
    print(f"Anti-Repeat Registry: {fresh_meta['registry_counts']} | Blocked Duplicates/Stale: shorts={fresh_meta['blocked_shorts_count']}, longs={fresh_meta['blocked_longs_count']} | Cooldown Pillars: {fresh_meta['recent_short_pillars_cooldown']}")
    print(f"Bottlenecks: 0-comment videos={diag['zero_comment_count']}/{diag['counts']['total']}, #Shorts-in-title={diag['shorts_hashtag_in_title_count']}, truncated-titles={diag['title_over_limit_count']}")
    if ranked_shorts:
        print(f"Top Fresh Short [{ranked_shorts[0]['viral_score']}/100 | {ranked_shorts[0].get('freshness_tier','FRESH')}]: {ranked_shorts[0]['title']} ({ranked_shorts[0]['title_len']}c | world={ranked_shorts[0].get('world_theme')})")
    if ranked_longs:
        print(f"Top Fresh Long  [{ranked_longs[0]['viral_score']}/100 | {ranked_longs[0].get('freshness_tier','FRESH')}]: {ranked_longs[0]['title']} ({ranked_longs[0]['title_len']}c | world={ranked_longs[0].get('world_theme')})")
    print(f"Saved -> {STATE_JSON}")
    print(f"Saved -> {report_path}")


if __name__ == "__main__":
    main()
