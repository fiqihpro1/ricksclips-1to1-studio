#!/usr/bin/env python3
"""python tools/studio_v19/test_v19.py            story checks and sound (no browser, no internet)
   python tools/studio_v19/test_v19.py --draw     also draws: every name in the vocabulary, one small film, one wide shot"""
import copy, json, random, sys, unittest
from pathlib import Path
from unittest import mock
H = Path(__file__).resolve().parent; ROOT = H.parents[1]; sys.path[:0] = [str(H)]
import mix, numpy as np, story as S
EX = json.loads((ROOT / "episodes/gajah_penguji_jembatan/story.json").read_text(encoding="utf-8")); DRAW = "--draw" in sys.argv


class Story(unittest.TestCase):
    def errs(s, f, hist=None):
        x = copy.deepcopy(EX); f(x)
        with mock.patch.object(S, "used", lambda: hist or {"episodes": []}): return S.check(x, "new")[0]
    def has(s, f, t, hist=None): e = s.errs(f, hist); s.assertTrue(any(t in q for q in e), (t, e[:4]))
    def test_example_passes(s): s.assertEqual(s.errs(lambda x: None), [])
    def test_repeat_is_refused(s):
        h = {"episodes": [dict(slug="old", title="t", sig=S.signatures(EX))]}
        for k in ("insinyur", "gajah", "steam_train", "river_bridge"): s.has(lambda x: None, k, h)
    def test_copying_a_reference_is_refused(s): s.has(lambda x: x.update(title="Why Perfect Railroads Don't Work"), "too close to a reference")
    def test_two_sources_are_needed(s): s.has(lambda x: x["research"].update(sources=x["research"]["sources"][:1]), "at least 2 different websites")
    def test_opening_question_is_refused(s): s.has(lambda x: x["lines"][0].update(text="Kenapa jembatan ini diuji seekor gajah besar?"), "not on a question")
    def test_worn_out_words_are_refused(s): s.has(lambda x: x["lines"][4].update(text="Siapa sangka hitungannya tidak pernah dibaca orang."), "worn-out")
    def test_somebody_must_doubt(s):
        def calm(x):
            for l in x["lines"][:5]:
                for q in l["shots"]:
                    for v in q["put"].values(): v.update(feel="calm", do="stand")
        s.has(calm, "doubt or mock")
    def test_unknown_words_are_named_with_the_choices(s):
        s.has(lambda x: x["lines"][0]["shots"][0]["cam"].update(type="zoomy"), "Choose: close"); s.has(lambda x: x["lines"][0]["shots"][0]["put"]["insinyur"].update(do="teleport"), "'teleport' is unknown"); s.has(lambda x: x["cast"]["ibu"]["person"].update(hat="ufo"), "'ufo' is unknown"); s.has(lambda x: x["places"]["kantor"].update(time="noonish"), "'noonish' is unknown")
    def test_word_numbers_are_checked(s): s.has(lambda x: x["lines"][0]["shots"][2]["marks"][0].update(word=40), "marks.word=40"); s.has(lambda x: x["lines"][0]["shots"][0]["put"]["insinyur"]["do"][1].update(word=99), ".word=99")
    def test_camera_must_look_at_somebody_present(s): s.has(lambda x: x["lines"][0]["shots"][0]["cam"].update(on="kakek"), "is not in this shot")
    def test_pictures_must_follow_the_voice(s):
        def loose(x):
            for l in x["lines"]:
                l["shots"] = [{**q, "marks": [], "fx": [], "put": {k: {**v, "do": "stand"} for k, v in q["put"].items()}} for q in l["shots"][:1]]
        e = s.errs(loose); s.assertTrue(any("nothing that happens on a word" in q for q in e)); s.assertTrue(any("marks" in q for q in e))
    def test_places_must_be_used_for_more_than_one_shot(s):
        def hop(x):
            P = list(x["places"]); i = 0
            for l in x["lines"]:
                for q in l["shots"]: q.update(place=P[i % len(P)], put={"ibu": {"at": [0, 0], "do": "stand"}}, cam={"type": q["cam"]["type"], "on": "ibu"}, marks=[], fx=[]); i += 1
        s.has(hop, "the place changes at")
    def test_every_example_word_exists(s): s.assertFalse([k for k in S.FEELS if k not in S.V["feel"]])


class Sound(unittest.TestCase):
    def test_every_sound_exists(s): s.assertEqual([k for k in S.SFX if k not in mix.S], [])
    def test_sounds_and_music_exist_without_the_library(s):
        with mock.patch.object(mix, "LIB", False):
            for k in S.SFX: x = mix.sound(k); s.assertGreater(np.abs(x).max(), .01, k); s.assertTrue(np.isfinite(x).all(), k); s.assertLess(len(x) / 48000, 4, k)
            a, b = (mix.tune("funny", 4, i) for i in (1, 2)); s.assertEqual(len(a), 5 * 48000); s.assertGreater(np.abs(a - b).max(), .05)


@unittest.skipUnless(DRAW, "add --draw")
class Draw(unittest.TestCase):
    """Needs Chrome or Edge. Stories are made from the whole vocabulary, so a name that no longer works is found here."""
    def made(s, seed, fmt="short"):
        V = S.V; r = random.Random(seed); hx = lambda: "#%02x%02x%02x" % tuple(r.randrange(40, 230) for _ in range(3)); P = {}; L = []; k = lambda n, i, m: V[n][(seed * m + i) % len(V[n])]; PL = list(V["place"]); cast = {f"p{i}": {"person": dict(hair=k("hair", i, 3), hair_color=hx(), hat=k("hat", i, 3), hat_color=hx(), top=k("top", i, 3), top_color=hx(), accent=hx(), girth=r.uniform(.85, 1.3))} for i in range(3)}; cast |= {f"a{i}": {"animal": dict(kind=k("animal", i, 3), color=hx())} for i in range(3)}; veh, obj = {}, {}
        for i in range(4):
            kind = PL[(seed * 4 + i) % len(PL)]; p = V["place"][kind]; st = {"p0": {"at": [-1.2, 0]}, "p1": {"at": [1.1, .3]}, "p2": {"at": [0, 2.2]}, f"a{i % 3}": {"at": [-2.2, 2.6]}}
            for j in range(3): obj[f"o{i}{j}"] = dict(kind=V["object"][(seed * 12 + i * 3 + j) % len(V["object"])]); st[f"o{i}{j}"] = {"at": [2.2 - j * 2.1, 3.4 + j]}
            if not p["room"]:
                for j in range(3): veh[f"v{i}{j}"] = dict(kind=V["vehicle"][(seed * 12 + i * 3 + j) % len(V["vehicle"])]); st[f"v{i}{j}"] = {"at": [(j - 1) * 8, 13 if p["sea"] else 8], "turn": 40 * j}
            P[f"s{i}"] = dict(kind=kind, time=V["time"][(seed + i) % len(V["time"])], stage=st); w = lambda n, m: V[n][(seed * 8 + i * 2 + m) % len(V[n])]
            L.append(dict(who=r.choice(["Narrator", "p0"]), feel="calm", text="satu dua tiga empat lima enam", shots=[dict(place=f"s{i}", from_word=3 * j, cam=dict(type=w("camera", j), on=f"p{j}"), put={f"p{j}": dict(do=[w("act", j * 7), dict(word=3 * j + 1, act=w("act", j * 7 + 30), feel=w("feel", j))]), f"a{i % 3}": dict(do=w("animal_act", j)), **{x: dict(do=w("thing_act", j + n)) for n, x in enumerate(st) if x[0] in "vo"}}, marks=[dict(kind=w("mark", j), on=f"p{j}", text="12 TON", word=3 * j + 1)], fx=[dict(name=w("fx", j * 5), on=f"p{j}", word=3 * j + 1)]) for j in range(2)]))
        return dict(title="t", slug=f"t{seed}", lang="id", format=fmt, cast=cast, vehicles=veh, objects=obj, places=P, lines=L)
    def draw(s, story, **k):
        import engine; got = {}; r = None
        with engine.Session(dict(slug="t", story=story, words=False, samples=4, shadow=512, **k), on_file=got.__setitem__, quiet=True) as e: r = e.wait(110); bad = [x for x in e.lines if x.startswith(("WARN", "ERROR")) and "sign sheet" not in x]
        s.assertEqual(bad, []); return got, r
    def light(s, got):
        import io; from PIL import Image; return [np.asarray(Image.open(io.BytesIO(b)).convert("L"), np.float32) for b in got.values()]
    def test_vocabulary_matches_the_code(s):
        import engine; v = engine.ask(dict(dev="vocab"), 60, quiet=True); s.assertEqual({k: v[k] for k in v}, S.V, "run: python tools/studio_v19/make_vocab.py")
    def test_every_place_person_vehicle_and_thing_draws(s):
        for seed in range(11):
            with s.subTest(seed=seed): got, _ = s.draw(s.made(seed, "long" if seed % 4 == 3 else "short"), mode="shots", at=[.6], w=128, h=224); s.assertEqual(len(got), 8); [s.assertGreater(a.std(), 4) for a in s.light(got)]
    def test_the_film_checks_itself(s):
        _, r = s.draw(s.made(2), mode="qa", w=90, h=160); s.assertEqual(len(r["shots"]), 8); s.assertIn("list", r["issues"]); s.assertEqual([x for x in r["issues"]["list"] if "jerks" in x["what"]], [])
    def test_same_story_same_pictures(s): a, b = (s.light(s.draw(s.made(5), mode="shots", at=[.5], w=90, h=160)[0]) for _ in range(2)); s.assertLess(max(np.abs(x - y).mean() for x, y in zip(a, b)), .6)


if __name__ == "__main__": sys.argv = [a for a in sys.argv if a != "--draw"]; unittest.main(verbosity=1)
