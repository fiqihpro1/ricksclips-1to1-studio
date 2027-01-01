#!/usr/bin/env python3
"""python tools/studio_v19/test_v19.py            story checks and sound (no browser, no internet)
   python tools/studio_v19/test_v19.py --draw     also draws: every name in the vocabulary, one small film, one wide shot"""
import copy, json, random, re, sys, unittest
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
    def test_a_slap_needs_somebody(s):
        put = lambda x: x["lines"][0]["shots"][0]["put"]["insinyur"]; s.has(lambda x: put(x).update(do=[dict(act="slap", word=1)]), "needs somebody"); s.has(lambda x: put(x).update(do=[{"act": "slap", "with": "kakek", "word": 1}]), "is not in this shot"); s.assertEqual(s.errs(lambda x: put(x).update(do=[{"act": "pat", "with": "gajah", "word": 1}])), [])
    def test_parts_of_invented_things_are_checked(s):
        b = lambda x: x["objects"]["loket"]["build"]; s.has(lambda x: b(x).append(dict(s="label", look="sparkly", text="A", at=[0, 0, 1], size=[.5, .2])), "Choose: plate"); s.has(lambda x: b(x).append(dict(s="kit", kind="warp_core", at=[0, 0, 1])), "Choose: gauge"); s.has(lambda x: b(x)[0].update(m="unobtainium"), "Use a colour like"); s.has(lambda x: b(x).append(dict(s="label", look="plate", at=[0, 0, 1], size=[.5, .2])), "needs text"); s.has(lambda x: b(x)[0].update(move=dict(lidd=3)), "move.lidd is unknown")
        s.has(lambda x: x["lines"][11]["shots"][1]["put"]["timbangan"]["do"][1].update(part="ekor"), "It has: lengan")
    def test_every_story_has_things_of_its_own(s):
        def plain(x):
            for k, v in x["objects"].items():
                if "build" in v: v["build"] = [q for q in v["build"] if q["s"] not in ("label", "kit")] + [dict(s="box", m="wood", at=[0, 0, .5], size=[1, 1, 1])] * 4
        s.has(plain, "nothing in this story was made for it")
    def test_every_story_has_movement_jokes(s):
        def dull(x):
            for l in x["lines"]:
                for q in l["shots"]:
                    for v in q["put"].values():
                        for d in v["do"] if isinstance(v.get("do"), list) else []: d["act"] = "nod" if d["act"] in S.V["gag"] + S.V["duo"] else d["act"]
                        if v.get("do") in S.V["gag"] + S.V["duo"]: v["do"] = "nod"
        s.has(dull, "no movement joke")
    def test_named_things_must_be_visible(s):
        u = lambda t, *saw, lang="id": [a for a, _ in S.unseen(t, set(saw), lang)]; s.assertEqual(u("Dia membuka korannya, lalu lari."), ["koran"]); s.assertEqual(u("Dia membuka korannya.", "news"), []); s.assertEqual(u("He locked the doors.", lang="en"), ["door"]); s.assertEqual(u("Tertawa paling keras."), []); s.assertEqual(u("Puluhan ton batu bata dikirim."), ["batu-bata"]); s.assertEqual(u("Batu batanya jatuh.", "brick"), []); s.assertEqual(u("Tiga jam kemudian, jam lima pagi."), []); s.assertEqual(u("Jamnya berhenti."), ["jam"]); s.assertEqual(u("I saw him.", lang="en"), []); s.assertIn("elephant", S.said("🐘")); s.assertEqual(u("Seekor gajah lewat.", *S.said("🐘")), []); known = {x for L in S.V.values() for x in L}; s.assertEqual([w for w, (K, _) in S.NOUNS.items() if not known & set(K)], [])
    def test_every_example_word_exists(s): s.assertFalse([k for k in S.FEELS if k not in S.V["feel"]])


class Sound(unittest.TestCase):
    def test_every_sound_exists(s): s.assertEqual([k for k in S.SFX if k not in mix.S], [])
    def test_every_sound_is_heard_on_its_word(s):
        """A laugh once came .7 s late, because its recording began with silence."""
        late = {}
        for lib in (True, False):
            with mock.patch.object(mix, "LIB", lib): late |= {(k, lib): round(t, 2) for k in S.SFX for t in [mix.heard(mix.sound(k))] if t > .15}
        s.assertEqual(late, {})
    def test_effects_never_cover_a_word(s):
        sr = 48000; n = 3 * sr; t = np.arange(n) / sr; on = ((t > 1) & (t < 2))[:, None]; V = np.stack([np.sin(2 * np.pi * 300 * t) + np.sin(2 * np.pi * 1200 * t)] * 2, 1) * .2 * on; F = mix.noise(3, 300, 6000, 1); F *= .5 / np.abs(F).max(); G = mix.under(V, F); r = lambda x, a, b: np.sqrt((mix.band(x, 400, 5000)[int(a * sr):int(b * sr)] ** 2).mean())
        s.assertGreater(20 * np.log10(r(V, 1.1, 1.9) / r(G, 1.1, 1.9)), 6); s.assertGreater(r(G, 0, .7) / r(F, 0, .7), .98); s.assertGreater(r(G, 2.4, 3) / r(F, 2.4, 3), .98)
    def test_sounds_and_music_exist_without_the_library(s):
        with mock.patch.object(mix, "LIB", False):
            for k in S.SFX: x = mix.sound(k); s.assertGreater(np.abs(x).max(), .01, k); s.assertTrue(np.isfinite(x).all(), k); s.assertLess(len(x) / 48000, 4, k)
            a, b = (mix.tune("funny", 4, i) for i in (1, 2)); s.assertEqual(len(a), 5 * 48000); s.assertGreater(np.abs(a - b).max(), .05)


class Voice(unittest.TestCase):
    def say(s, f0, f1, d):
        """A humming voice whose pitch moves from f0 to f1."""
        import voice as V; t = np.arange(int(d * V.SR)) / V.SR; ph = 2 * np.pi * np.cumsum(np.geomspace(f0, f1, len(t))) / V.SR; return (.2 * sum(np.sin(ph * k) / k for k in (1, 2, 3, 4))).astype(np.float32)
    def test_silence_and_scraps_do_not_stop_the_measurement(s):
        import voice_gate as G
        for n in (0, 300, 900, 16000): s.assertEqual(G.measure(np.zeros(n, np.float32))["range80"], 0)
    def test_a_flat_take_is_asked_again_however_short(s):
        import voice as V
        for d in (.6, 1.5): s.assertLess(V.alive(s.say(200, 204, d)), 11.5, d); s.assertGreater(V.alive(s.say(120, 330, d)), 11.5, d)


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
        for seeds in ((0, 1, 2, 3), (4, 5, 6, 7), (8, 9, 10)):
            with s.subTest(seeds=seeds):
                o = None
                for n in seeds:                                  # four stories in one film, with names of their own: one browser for all
                    x = json.loads(re.sub(r'"([pasvo])(\d{1,2})"', rf'"\1\2_{n}"', json.dumps(s.made(n))))
                    if o is None: o = x
                    else: [o[k].update(x[k]) for k in ("cast", "vehicles", "objects", "places")]; o["lines"] += x["lines"]
                got, _ = s.draw(o, mode="shots", at=[.6], w=128, h=224, bounce=int(seeds[0] == 0)); s.assertEqual(len(got), 8 * len(seeds)); [s.assertGreater(a.std(), 4) for a in s.light(got)]
    def test_every_face_is_free(s):
        """No hair and no hat may cover a face (an afro once did)."""
        H = [dict(hair=h) for h in S.V["hair"]] + [dict(hair=S.V["hair"][i * 7 % len(S.V["hair"])], hat=h, hat_color="#203040") for i, h in enumerate(S.V["hat"])]; L = [s.scene({}, {f"k{i}": dict(at=[0, 0], do="still")}, {f"k{i}": {"person": dict(hair_color="#20140c", top="shirt", top_color="#203040", **h)}}) for i, h in enumerate(H)]
        for x in L: x["lines"][0]["shots"][0]["cam"]["type"] = "close"
        got, _ = s.draw(s.many(L), mode="shots", at=[.5], w=120, h=213, bounce=0)
        for h, a in zip(H, s.light(got)): f = a[int(.41 * 213):int(.56 * 213), 42:78]; s.assertGreater((f > 150).mean(), .6, h)      # eyes and mouth: .73 and more when free
    def test_every_animal_has_eyes(s):
        """Wool once covered the eyes of a sheep. Everything but the eyes is painted dark here; swimmers would lie half in the ground."""
        A = [a for a in S.V["animal"] if a not in ("dolphin", "fish", "shark", "whale")]; L = []; dark = {k: "#4a3428" for k in ("color", "color2", "color3", "beak", "feet")}; BIRDS = ("chicken", "crow", "duck", "eagle", "goose", "ostrich", "parrot", "penguin", "pigeon")
        for i, a in enumerate(A): x = s.scene({}, {f"k{i}": dict(at=[0, 0], do="stand", face="right" if a in BIRDS else "front")}, {f"k{i}": {"animal": dict(kind=a, **dark)}}); x["lines"][0]["shots"][0]["cam"]["type"] = "close"; L.append(x)
        got, _ = s.draw(s.many(L), mode="shots", at=[.5], w=300, h=533, bounce=0, captions=False)
        for a, m in zip(A, s.light(got)): s.assertGreater(s.eye(m), 85, a)      # eyes half sunk into the skin gave 50 to 80
    def eye(s, a):
        """Size of the largest light spot in the upper half with dark all around it (below, the ground shines between the legs)."""
        from scipy import ndimage as N; L, n = N.label(a > 170); o = 0
        for k, q in enumerate(N.find_objects(L), 1):
            w = L[q] == k
            if 20 <= w.sum() <= 2500 and q[0].stop < a.shape[0] * .5: q = tuple(slice(max(0, z.start - 4), z.stop + 4) for z in q); w = L[q] == k; r = N.binary_dilation(w, iterations=3) & ~N.binary_dilation(w); o = max(o, int(w.sum()) if (a[q][r] < 125).mean() > .7 else 0)
        return o
    def scene(s, objects, put, cast=None, n=7):
        """One shot in a plain place: who or what does something there, on which word."""
        k = [*put]; return dict(title="t", slug="t", lang="id", format="short", cast=cast or {}, vehicles={}, objects=objects, places=dict(p=dict(kind="airfield", time="day", stage={})), lines=[dict(who="Narrator", feel="calm", text=" ".join(["kata"] * n), shots=[dict(place="p", cam={"type": "wide", "on": k[:3], "from": "front"}, put=put)])])
    def test_every_piece_and_label_draws(s):
        P = [dict(s="kit", kind=k, at=[i % 10 - 4.5, -.3, .3 + i // 10], pts=[[-.2, 0, 0], [.2, 0, .1]]) for i, k in enumerate(S.V["kit"])] + [dict(s="label", look=k, text="SATU|DUA", icon="🐘", at=[i % 10 - 4.5, -.2, 8.4 + i // 10], size=[.8, .5]) for i, k in enumerate(S.V["look"])] + [dict(s="box", m=m, at=[i % 12 - 5.5, .6, .4 + i // 12], size=[.8, .3, .7]) for i, m in enumerate(S.V["surface"])]
        got, _ = s.draw(s.scene(dict(semua=dict(build=P)), dict(semua=dict(at=[0, 2], turn=0, do=[dict(act=a, word=i) for i, a in enumerate(("open", "start", "fill", "press", "heat", "break"))]))), mode="shots", at=[.1, .5, .95], w=270, h=480); s.assertEqual(len(got), 3)
    def many(s, scenes):
        """Several such scenes as the lines of one film: one browser draws them all."""
        o = scenes[0]
        for i, x in enumerate(scenes[1:]): o["cast"] |= x["cast"]; o["objects"] |= x["objects"]; o["lines"] += x["lines"]
        return o
    def test_things_change_on_their_word(s):
        B = lambda *m: dict(build=[dict(s="box", m="#d8d0c0", at=[0, 0, 1], size=[2, 1, 2]), *m]); lid = dict(s="box", m="#202020", at=[0, 0, 2.2], size=[2, 1, .3], group="lid", move=dict(rise=1.2, on="open")); T = [("open", B(lid)), ("write", B(dict(s="label", look="plate", text="X", at=[0, -.6, 1], size=[1.6, 1.6], step=1, bg="#101010"))), ("heat", B()), ("break", B()), ("squash", B())]
        got, _ = s.draw(s.many([s.scene({f"k{i}": o}, {f"k{i}": dict(at=[0, 0], turn=0, do=[dict(act="still"), dict(act=a, word=3)])}) for i, (a, o) in enumerate(T)]), mode="shots", at=[.35, .9], w=90, h=160); L = s.light(got)
        for i, (act, _) in enumerate(T):
            with s.subTest(act=act): s.assertGreater(np.abs(L[2 * i] - L[2 * i + 1]).mean(), 1.5)
    def test_every_joke_draws(s):
        N = S.V["gag"] + S.V["duo"]; who = lambda i: {"person": dict(hair=S.V["hair"][i % len(S.V["hair"])], hair_color="#5a3a24", top=S.V["top"][i % len(S.V["top"])], top_color="#3a6a9a", hat=(S.V["hat"] + [""])[i % 5])}; J = []
        for a in range(0, len(N), 6): G = list(enumerate(N[a:a + 6])); J.append(s.scene({}, {f"a{i}": dict(at=[i * 2.4 - 6, 0], do=[{"act": g, "word": 1, "with": f"b{i}"}]) for i, g in G} | {f"b{i}": dict(at=[i * 2.4 - 5, .1]) for i, _ in G}, {f"{x}{i}": who(i * 2 + (x == "b")) for i in range(6) for x in "ab"}))
        got, _ = s.draw(s.many(J), mode="shots", at=[.3, .5, .8], w=270, h=160); s.assertEqual(len(got), 3 * len(J)); [s.assertGreater(a.std(), 4) for a in s.light(got)]
    def test_the_film_checks_itself(s):
        _, r = s.draw(s.made(2), mode="qa", w=90, h=160); s.assertEqual(len(r["shots"]), 8); s.assertIn("list", r["issues"]); s.assertEqual([x for x in r["issues"]["list"] if "jerks" in x["what"]], [])
    def test_nobody_and_no_writing_is_hidden(s):
        """A wide hat once covered the face behind it in an over-the-shoulder shot, and a helper stood before a sign."""
        P = lambda hat, **k: {"person": dict(hair="short", hat=hat, top="shirt", **k)}; L = []
        for i, hat in enumerate(("cowboy", "straw", "caping", "tophat")):
            a, b = f"a{i}", f"b{i}"; x = s.scene({}, {a: dict(at=[-.4, 0], do="talk", look=b), b: dict(at=[.9, 1.5], do="crossarms", look=a)}, {a: P(hat), b: P("cap")}); x["lines"][0]["shots"][0]["cam"] = {"type": "over", "on": [a, b]}; L.append(x)
        x = s.scene({"papan": dict(kind="sign", text="MAKS 22 KG")}, {"papan": dict(at=[1.6, 1.4]), "c": dict(at=[1.1, .3], do="look", look="papan"), "d": dict(at=[-1.2, 0], do="point", toward="papan")}, {"c": P("cap"), "d": P("tophat")}); x["lines"][0]["shots"][0]["cam"] = {"type": "close", "on": "papan"}; L.append(x)
        _, r = s.draw(s.many(L), mode="qa", w=270, h=480); s.assertEqual([(x["shot"], x["what"]) for x in r["issues"]["list"] if "hidden" in x["what"]], [])
    def test_same_story_same_pictures(s): a, b = (s.light(s.draw(s.made(5), mode="shots", at=[.5], w=90, h=160)[0]) for _ in range(2)); s.assertLess(max(np.abs(x - y).mean() for x, y in zip(a, b)), .6)


if __name__ == "__main__": sys.argv = [a for a in sys.argv if a != "--draw"]; unittest.main(verbosity=1)
