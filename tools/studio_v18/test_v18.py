#!/usr/bin/env python3
"""python tools/studio_v18/test_v18.py   (no Blender, no internet)"""
import copy, json, math, random, sys, unittest
from pathlib import Path
from unittest import mock
H = Path(__file__).resolve().parent; ROOT = H.parents[1]; sys.path[:0] = [str(H), str(H.parent / "studio_v17")]
import animals as AN, compile as C, mix18, numpy as np, recipes as R, story as S
C.UNIT = C._units(); EX = json.loads((ROOT / "episodes/gajah_penguji_jembatan/story.json").read_text(encoding="utf-8")); NONE = mock.patch.object(S, "used", lambda: {"episodes": []})


class T(unittest.TestCase):
    def errs(s, f, hist=None):
        x = copy.deepcopy(EX); f(x)
        with mock.patch.object(S, "used", lambda: hist or {"episodes": []}): return S.check(x, "new")[0]
    def test_example_passes(s): s.assertEqual(s.errs(lambda x: None), [])
    def test_every_catalogue_item_builds(s):
        for seed in range(4):
            for k, f in R.VEHICLES.items(): lo, hi = C.bounds(f(random.Random(seed), k)); s.assertTrue(all(0 < b - a < 40 for a, b in zip(lo, hi)), k)
            for k in R.OBJECTS: s.assertTrue(R.thing(random.Random(seed), k))
            for k in R.PLACES: R.place(random.Random(seed), k)
    def test_every_animal_draws(s):
        for k in AN.KINDS: s.assertGreater(np.asarray(AN.paint(AN.Animal(k), AN.APose(walk=.3, stride=1), 30, 1))[..., 3].mean(), 2, k)
    def test_every_sound_exists(s): s.assertEqual([k for k in S.SFX if k not in mix18.S], [])
    def test_sounds_and_music_exist_without_the_library(s):
        with mock.patch.object(mix18, "LIB", False):
            for k in S.SFX: x = mix18.sound(k); s.assertGreater(np.abs(x).max(), .01, k); s.assertTrue(np.isfinite(x).all(), k); s.assertLess(len(x) / 48000, 4, k)
            a, b = (mix18.tune("funny", 4, i) for i in (1, 2)); s.assertEqual(len(a), 5 * 48000); s.assertGreater(np.abs(a - b).max(), .05)
    def test_repeat_is_refused(s):
        e = s.errs(lambda x: None, {"episodes": [dict(slug="old", title="t", sig=S.signatures(EX))]}); s.assertTrue(any("insinyur" in q for q in e)); s.assertTrue(any("gajah" in q for q in e)); s.assertTrue(any("steam_train" in q for q in e)); s.assertTrue(any("river_bridge" in q for q in e))
    def test_slop_is_refused(s):
        s.assertTrue(any("references" in q or "reference" in q for q in s.errs(lambda x: x.update(title="Why Perfect Railroads Don't Work")))); s.assertTrue(any("sources" in q for q in s.errs(lambda x: x["research"].update(sources=x["research"]["sources"][:1]))))
        s.assertTrue(any("question" in q for q in s.errs(lambda x: x["lines"][0].update(text="Kenapa jembatan ini diuji seekor gajah besar?")))); s.assertTrue(any("worn-out" in q for q in s.errs(lambda x: x["lines"][4].update(text="Siapa sangka hitungannya tidak pernah dibaca orang."))))
        s.assertTrue(any("doubt or mock" in q for q in s.errs(lambda x: [v.update(feel="calm", do="stand") for l in x["lines"][:5] for q in l["shots"] for v in q["put"].values()])))
    def test_bad_words_are_named(s): e = s.errs(lambda x: x["lines"][0]["shots"][0]["cam"].update(type="zoomy")); s.assertTrue(any("zoomy" in q and "Choose" in q for q in e))
    def test_camera_is_smooth_for_every_type(s):
        t = C.things({**EX, "slug": "x"})
        for asp in (9 / 16, 16 / 9):
            for ty in S.CAMS:
                for L in (24, 60, 120):
                    q = dict(cam=dict(type=ty, on="gajah"), a=0, b=L, put={"gajah": {"at": [-2, 1], "to": [2, 1], "do": "walk"}, "ibu": {"at": [1, 0]}}); P = [C.camera(q, 1, f, t, asp, 0) for f in range(L)]; v = np.array([np.array(b) - np.array(a) for a, b, _, _ in P]); l = np.linalg.norm(v, axis=1); u = v / l[:, None]; a = np.degrees(np.arccos(np.clip((u[1:] * u[:-1]).sum(1), -1, 1))); m = np.linalg.norm(np.diff([p for p, *_ in P], axis=0), axis=1) / l[1:] * 57.3; j = max(np.abs(np.diff(a)).max(), np.abs(np.diff(m)).max()); s.assertLess(j, .42 if L > 40 else 1.6, (ty, L, asp))
    def test_camera_stays_clear_of_posts_and_walls(s):
        t = C.things({**EX, "slug": "x"})
        for ty in S.CAMS:
            for who in ("insinyur", "gajah", "lok_satu"):
                q = dict(cam=dict(type=ty, on=who), a=0, b=80, put={who: {"at": [-3, 1], "to": [3, 1], "do": "walk"}}); P = [C.camera(q, 1, f, t, 9 / 16, 0, 3.3)[0][0] for f in range(80)]; s.assertLess(max(map(abs, P)), 3.3, (ty, who)); s.assertLess(np.abs(np.diff(P, 3)).max(), .02, (ty, who))
    def test_subject_is_inside_the_frame(s):
        t = C.things({**EX, "slug": "x"})
        for asp in (9 / 16, 16 / 9):
            for ty in ("close", "medium", "wide", "low", "orbit", "insert", "over", "follow"):
                for who in ("insinyur", "gajah", "lok_satu"):
                    q = dict(cam=dict(type=ty, on=who), a=0, b=60, put={who: {"at": [0, 1]}})
                    for f in (0, 59): p, g, fov, _ = C.camera(q, 0, f, t, asp, 0); x, y, z, w, h = C.frame_of(q, [who], f, (0, 60), t, ty == "close"); V = 2 * math.dist(p, g) * math.tan(math.radians(fov) / 2); s.assertLess(abs(x - g[0]) + w * .35, V * asp / 2 * 1.02, (ty, who, asp))


if __name__ == "__main__": unittest.main()
