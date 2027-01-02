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
        put = lambda x: x["lines"][0]["shots"][0]["put"]["insinyur"]; s.has(lambda x: put(x).update(do=[dict(act="slap", word=1)]), "needs somebody"); s.has(lambda x: put(x).update(do=[{"act": "slap", "with": "kakek", "word": 1}]), "is not in this shot"); s.assertEqual(s.errs(lambda x: put(x).update(do=[{"act": "pat", "with": "gajah", "word": 1, "feel": "fear"}])), [])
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


    def test_everybody_has_a_voice_of_their_own(s):
        """Three men once quarrelled with one and the same voice."""
        import voice as V; C = {f"p{i}": dict(person={}, voice=v) for i, v in enumerate(["man"] * 6 + ["old man", "Algenib, gruff", "woman", "woman", "child"])}; x = dict(slug="t", cast=C, lines=[dict(who=w) for w in ("Narrator", *C)]); L = [V.voice_for(x, w, "Puck") for w in C]; s.assertEqual(len({*L, "Puck"}), len(L) + 1); s.assertEqual(L[7], "Algenib"); s.assertTrue({L[8], L[9]} <= {*V.WOMEN}); s.assertEqual(V.sort_of(C["p7"])[1], "gruff"); s.assertEqual([V.voice_for(EX | {"slug": "gajah_penguji_jembatan"}, "juragan", "Puck")], ["Umbriel"])
    def test_numbers_are_compared_by_value(s):
        import voice as V
        for a, b in (("lebih dari dua puluh dua kilogram", "22 kg"), ("seratus dua puluh lima mil", "125 mil"), ("seribu sembilan ratus enam belas", "1916"), ("batas sembilan puluh kilogram", "90 kg"), ("two hundred and five tons", "205 tons")): s.assertEqual(V.numbers(a.split()), V.numbers(b.split()), a)
        s.assertNotEqual(V.numbers("batas sembilan puluh kilogram".split()), V.numbers("batas 9 kg".split()))
    def test_every_word_gets_its_own_time(s):
        """Words the recogniser spells in another way keep their time; before, several sentences once got one second together."""
        import voice as V; say = lambda *L: [dict(w=w, a=a, b=b) for w, a, b in L]; o, q = V.match(say(("Pria", 0, .3), ("ini", .3, .5), ("pakai", .5, .9), ("perangko", .9, 1.5), ("22", 2.0, 2.9), ("kilo", 2.9, 3.4)), "Pria ini pakai prangko dua puluh dua kilo")
        s.assertGreater(q, .6); s.assertEqual(len(o), 8); T = {w["w"]: round(w["a"], 2) for w in o}; s.assertAlmostEqual(T["prangko"], .9, delta=.1); s.assertAlmostEqual(T["puluh"], 2.3, delta=.35); s.assertAlmostEqual(T["kilo"], 2.9, delta=.1); s.assertTrue(all(a["a"] <= b["a"] for a, b in zip(o, o[1:])))
    def test_a_word_starts_where_it_is_heard(s):
        import voice as V; x = np.zeros(int(2 * V.SR), np.float32); n = np.random.default_rng(1).normal(0, .2, len(x)).astype(np.float32); a, b = slice(0, int(.6 * V.SR)), slice(int(.9 * V.SR), int(1.6 * V.SR)); x[a], x[b] = n[a], n[b]
        W = V.snap([dict(w="satu", a=0., b=.75), dict(w="dua", a=.75, b=1.6)], x); s.assertAlmostEqual(W[0]["b"], .6, delta=.03); s.assertAlmostEqual(W[1]["a"], .9, delta=.03)
    def test_no_waiting_for_tomorrow(s):
        """When the free requests of a day are used up, the next model is asked at once; a short limit is waited for."""
        import voice as V
        with mock.patch.object(V, "SPENT", set()): s.assertIsNone(V.refused("m", RuntimeError("429 limit: 10 requests per day on Free Tier). Please retry in 14h4m59s"))); s.assertIn("m", V.SPENT); s.assertEqual(V.refused("n", RuntimeError("429 please retry in 12.5s")), 13.5); s.assertNotIn("n", V.SPENT); s.assertEqual(V.refused("n", RuntimeError("503 overloaded")), 6.); s.assertIsNone(V.refused("n", RuntimeError("400 bad voice")))


IDEA = dict(title="Sirene Ambulans Meraung, Penjaga Ini Malah Nutup Palang", fight=["ambulans", "palang"], who="penjaga palang kereta", does="menutup palang di depan ambulans yang membawa orang sakit", against=["sopir ambulans", "ojol"], lose=["semua orang memaki dia", "kereta sudah lewat tapi palang tetap ditutup, dia hampir dipecat"],
            clue="lampu panel yang masih merah", answer="ada kereta kedua dari arah lain", spoiler=["kedua"], like="menyeberang di belakang bus yang baru lewat", end="sopirnya sendiri yang menyuruh orang sabar", place="perlintasan", sources=["https://a.id/1", "https://b.id/2"], prove=["kereta"])


class Stay(unittest.TestCase):
    """People click and stay: topics, ideas, and the order of a story."""
    def rule(s, f, t, hist=None):
        """The story is refused for this reason, and it was not refused before the change."""
        x = copy.deepcopy(EX); f(x)
        with mock.patch.object(S, "used", lambda: hist or {"episodes": []}): e = S.check(x, "new")[0]
        s.assertTrue(any(t in q for q in e), (t, e[:5]))
    def idea(s, t=None, known=(), lang="id", fmt="short", **k):
        import viral as V; p, no, notes = V.judge({**IDEA, **k}, lang, fmt, list(known), net=False)
        s.assertTrue(any(t in q for q in no), (t, no)) if t else s.assertEqual(no, []); return p
    def test_a_translated_title_is_noticed(s):
        import viral as V
        for a, b in (("Ketakutan Terbesar Sang Kaisar Kuno!", "The Emperor's Biggest Fear"), ("Tumpukan Kotoran Hentikan 100 Tank!", "How a Pile of Poop Stopped 100 Tanks"), ("Kenapa Air Terjun Niagara Dimatikan?", "They Turned Off Niagara Falls")): s.assertGreaterEqual(V.near(a, b), .66, a)
        for L in (("menutup", "nutup", "ditutup", "tutup"), ("menolak", "nolak", "ditolak"), ("memukul", "mukul", "dipukul"), ("mengamuk", "ngamuk"), ("dimatikan", "mematikan", "mati"), ("kebakar", "terbakar", "dibakar")): s.assertEqual(len({V.root(w) for w in L}), 1, L)
        for a, b in (("Sirene Ambulans Meraung, Penjaga Ini Malah Nutup Palang", "Why Perfect Railroads Don't Work"), ("Kenapa Roda Troli Mall Selalu Oleng?", "Kenapa Kelas Malam Ini Tak Pernah Meluluskan Satu Murid Pun?")): s.assertLess(V.near(a, b), .5, a)
    def test_weak_ideas_are_refused(s):
        good = s.idea(); s.assertGreater(good, 20); s.idea("explains", title="Cara Kerja Palang Ambulans"); s.idea("gives the answer away", spoiler=["sirene"]); s.idea("both sides of the fight", fight=["ambulans", "kapal"]); s.idea("one person against one", against=["sopir"]); s.idea("two setbacks", lose=["dia dimaki"]); s.idea("'clue' is missing", clue="")
        s.idea("too close to", known=[("Penjaga Palang Menutup Jalan Ambulans", "kanal acuan")]); s.idea("'chapters' is missing", fmt="long"); s.idea("chapters: a list of four", fmt="long", chapters=[dict(question="a", lose="b", answer="c")] * 3); s.idea(fmt="long", chapters=[dict(question="a", lose="b", answer="c")] * 4)
    def test_sources_must_exist_and_say_so(s):
        import viral as V; U = IDEA["sources"]; r = lambda u, ok=True, seen=("kereta",): dict(url=u, status=200 if ok else 404, ok=ok, seen=list(seen))
        for R, t in (([r(U[0], False), r(U[1])], "does not exist"), ([r(u, seen=()) for u in U], "none of the pages"), ([r(u) for u in U], None)):
            with mock.patch.object(V, "sources", lambda *a, **k: R): no = V.judge(IDEA, "id", "short", [], True)[1]
            s.assertTrue(any(t in q for q in no), no) if t else s.assertEqual(no, [])
    def test_a_pdf_counts_as_a_source(s):
        """One program for PDFs cannot read from its input; every PDF then looked empty and good sources were refused."""
        import shutil, viral as V; pdf = b"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj 4 0 obj<</Length 44>>stream\nBT /F1 18 Tf 20 100 Td (Bank of Vernal) Tj ET\nendstream endobj 5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF"
        if not shutil.which("pdftotext"): s.skipTest("pdftotext is not installed")
        with mock.patch.object(V, "page", lambda *a, **k: (200, pdf, "application/pdf")): s.assertEqual(V.opened("https://x.id/a.pdf", ["vernal"])["seen"], ["vernal"])
    def test_a_story_keeps_its_viewers(s):
        L = lambda x, i, **k: x["lines"][i].update(k)
        s.rule(lambda x: x["lines"][3].pop("beat"), "'beat' is missing"); s.rule(lambda x: L(x, 0, beat="back"), "start inside the scene"); s.rule(lambda x: [L(x, i, beat="stake") for i in (2, 3, 4)], "seconds 5 to 15 decide"); s.rule(lambda x: L(x, 4, text="Dua minggu sebelumnya, dia tunjukkan hitungannya, tapi tidak ada yang membaca."), "back in time")
        s.rule(lambda x: L(x, 1, text="Soalnya pada 1874 dia belum pernah membangun jembatan satu pun."), "no year"); s.rule(lambda x: [L(x, i, beat="test") for i in (4, 5, 11)], "two setbacks"); s.rule(lambda x: (L(x, 5, beat="answer+like"), L(x, 13, beat="proof")), "Hold it back"); s.rule(lambda x: L(x, 3, text="Jembatan lengkungmu itu tidak kuat menahan seekor gajah!"), "gives the answer away")
        s.rule(lambda x: x.update(spoiler=["hitungan"]), "already say 'hitungan'"); s.rule(lambda x: x.update(clue="kakek"), "not visible in the first 10"); s.rule(lambda x: L(x, 13, beat="answer"), "no line has the beat 'like'"); s.rule(lambda x: L(x, 15, beat="proof"), "the last line has the beat 'end'")
    def test_title_and_first_picture_belong_together(s):
        y = lambda x: x["youtube"]; s.rule(lambda x: y(x).pop("fight"), "youtube.fight"); s.rule(lambda x: y(x).update(fight=["gajah", "kapal"]), "both sides of the fight"); s.rule(lambda x: y(x)["thumbnail"]["shot"].update(place="dermaga", cam=dict(type="close", on="juragan"), put={}), "must be the same scene"); s.rule(lambda x: y(x)["titles"].__setitem__(0, "Cara Kerja Jembatan dan Gajah"), "explains something")
        def blank(x):
            for v in x["lines"][0]["shots"][0]["put"].values(): v.update(feel="calm", do="stand")
        s.rule(blank, "needs a strong face")
    def test_a_finished_film_can_still_be_packed(s):
        """Films made before the rules about staying get notes instead of a refusal."""
        import tempfile; x = copy.deepcopy(EX); [l.pop("beat") for l in x["lines"]]
        with tempfile.TemporaryDirectory() as d, mock.patch.object(S, "ROOT", Path(d)), mock.patch.object(S, "used", lambda: {"episodes": []}):
            f = Path(d) / "episodes/lama/out/lama_final.mp4"; s.assertTrue(any("'beat' is missing" in q for q in S.check(x, "lama")[0])); f.parent.mkdir(parents=True); f.write_bytes(b""); e, w = S.check(x, "lama"); s.assertEqual(e, []); s.assertTrue(any("'beat' is missing" in q for q in w))
    def test_films_do_not_come_from_one_mould(s):
        import viral as V; h = {"episodes": [dict(slug="kemarin", title="t", sig={}, form=V.form(EX))]}; s.rule(lambda x: None, "built exactly like kemarin", h)
        with mock.patch.object(S, "used", lambda: h): s.assertEqual(S.check(copy.deepcopy(EX), "kemarin")[0], [])      # the finished film itself may be checked and packed again
    def test_few_titles_prove_little(s):
        import viral as V; n = lambda k, m: [dict(title="Sopir Ini Dimarahi", times=6.)] * k + [dict(title="Lampu", times=1.)] * m; few, many = (next(p["power"] for p in V.measure(n(k, 60), "id") if "marah" in p["pattern"]) for k in (5, 60)); s.assertLess(few, many * .7); s.assertGreater(few, 1)
    def test_pages_of_both_languages_are_read(s):
        import viral as V; q = lambda t: '"accessibilityText":"%s","x":1,"videoId":"abcdefghijk"' % t
        for lang, t, v in (("id", "Jangan nimbang, di pasar!, 24 juta x ditonton - putar Shorts", 24e6), ("id", "Tukang Las, 5,7 juta x ditonton - putar Shorts", 5.7e6), ("id", "Kabel, 744 ribu x ditonton", 744e3), ("en", "Why, really?, 1.4 million views - play Short", 1.4e6), ("en", "A, 12,345 views", 12345)):
            with mock.patch.object(V, "page", lambda *a, **k: (200, q(t).encode(), "")): r = V.shorts("x", lang); s.assertEqual([(len(r), round(r[0]["views"]))], [(1, round(v))], t)
    def test_long_videos_keep_their_thousands(s):
        """yt-dlp reads '744 rb' on the Indonesian page as 744: the number comes from the English page, the title from the Indonesian one."""
        import viral as V
        def run(c, **k): en = "lang=en" in " ".join(c); return mock.Mock(stdout=json.dumps(dict(entries=[dict(id="a", title="Six Stories" if en else "6 Cerita Sawah", view_count=744000 if en else 744, duration=900)])))
        with mock.patch.object(V.subprocess, "run", run): s.assertEqual(V.longs("x"), [dict(id="a", title="6 Cerita Sawah", views=744000, seconds=900)])
    def test_the_table_of_youtube_studio_is_read(s):
        import tempfile, viral as V
        for t, want in (("Konten,Judul video,Tetap menonton (%),Persentase rata-rata ditonton (%),Penayangan\nTotal,,,,9\nabcdefghijk,Kenapa Tank Kalah,\"61,5\",\"83,2\",2227\n", (61.5, 83.2)), ("Content,Video title,Stayed to watch (%),Average percentage viewed (%),Views\nabcdefghijk,Why Tanks Lose,61.5,83.2,2227\n", (61.5, 83.2))):
            with tempfile.TemporaryDirectory() as d: f = Path(d) / "t.csv"; f.write_text(t, encoding="utf-8-sig"); r = V.studio_csv(f); s.assertEqual([(x["stayed"], x["apv"], x["views"]) for x in r], [(*want, 2227)])
    def test_numbers_of_both_languages_are_read(s):
        """1.234 views once became 1.234, and 1.234.567 stopped the program."""
        import viral as V; s.assertEqual([V.number(x, True) for x in ("2227", "1.234", "1,234", "1.234.567", "1,234,567", "")], [2227, 1234, 1234, 1234567, 1234567, None]); s.assertEqual([V.number(x) for x in ("83.12", "83,12", "83,1 %", "1.234,5", "1,234.5", "100", "0,875", "-")], [83.12, 83.12, 83.1, 1234.5, 1234.5, 100, .875, None])
    def test_ideas_work_without_a_connection(s):
        """Picks that were saved with their points can be judged again, and --offline asks nobody."""
        import argparse, tempfile, viral as V; sys.path.append(str(ROOT)); import studio as O; no = lambda *a, **k: s.fail("the internet was asked")
        with tempfile.TemporaryDirectory() as d, mock.patch.object(V, "BOARD", Path(d) / "b.json"), mock.patch.object(V, "page", no), mock.patch.object(O, "topics", no), mock.patch.object(V, "titles_known", lambda skip=None: []), mock.patch.object(O, "ROOT", Path(d)), mock.patch("builtins.print"):
            f = Path(d) / "i.json"; f.write_text(json.dumps([{**IDEA, "points": 3}]), encoding="utf-8"); O.ideas(argparse.Namespace(file=str(f), lang="id", format="short", offline=True)); r = json.loads((Path(d) / "plans/idea_picks.json").read_text(encoding="utf-8")); s.assertEqual(r[0]["title"], IDEA["title"]); s.assertGreater(r[0]["points"], 3)
    def test_a_line_without_shots_is_reported(s): import viral as V; x = copy.deepcopy(EX); x["lines"][0]["shots"] = []; s.assertEqual(len(V.form(x)), 6); s.rule(lambda y: y["lines"][0].update(shots=[]), "lines[0] has no shots")
    def test_advice_follows_the_numbers(s):
        import viral as V; v = dict(format="short", title="Lampu", views=9); a = lambda **k: V.advise([{**v, **k}])[0]["change"]
        with mock.patch.object(V, "load", lambda p, d: d): s.assertIn("detik 5 sampai 15", a(s15=52)); s.assertIn("kalah dua kali", a(s15=88, apv=60)); s.assertIn("gambar pertama", a(s15=88, apv=80, stayed=50)); s.assertIn("--csv", a())
    def test_the_upload_sheet_says_everything(s):
        sys.path.append(str(ROOT)); import studio as O; a = O.upload_sheet(EX, "x"); b = O.upload_sheet({**EX, "format": "long", "lang": "en"}, "x"); [s.assertIn(t, a) for t in ("detik 15", "geser ke detik 0", "Tidak publik", "sintetis", "Indonesia")]; [s.assertIn(t, b) for t in ("Uji & bandingkan", "detik 30", "Layar akhir", "Inggris")]
    def test_the_automations_fit_antigravity(s):
        import tempfile; sys.path.append(str(ROOT / "tools")); import install_ai as I; T = tempfile.TemporaryDirectory(); s.addCleanup(T.cleanup); d = T.name
        for p in (ROOT / "autopilot-plugin/automations").glob("*.md"):
            a = I.automation(p); L = a["args"]; s.assertNotIn("note", a)
            with mock.patch.object(I, "G", Path(d)), mock.patch.object(I, "C", Path(d) / "none"): f = Path(d) / "sidecars" / p.stem / "sidecar.json"; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(json.dumps(dict(args=["CRON_TZ=Asia/Makassar 1 1 * * *"], note="mine")), encoding="utf-8"); j = json.loads(I.plan()[f]); s.assertEqual(j["note"], "mine"); s.assertTrue(j["args"][0].startswith("CRON_TZ=Asia/Makassar "))      # settings of the owner stay
            L = a["args"]; s.assertRegex(L[0], r"^CRON_TZ=Asia/Jakarta [\d*/,-]+( [\d*/,-]+){4}$"); s.assertEqual(L[1:3], ["agentapi", "new-conversation"]); s.assertEqual(L[-2], "--"); s.assertNotIn("{REPO}", L[-1]); s.assertIn(str(ROOT), L[-1]); s.assertEqual(a["restart_policy"], "always"); s.assertNotIn("Users", p.read_text(encoding="utf-8"))
            for c in re.findall(r"python studio\.py (\w+)", L[-1]): s.assertIn(f"  python studio.py {c}", (ROOT / "studio.py").read_text(encoding="utf-8"), c)


class Join(unittest.TestCase):
    def test_shorts_become_one_long_video(s):
        """Names of the parts do not mix, the voices keep their words, and the whole passes the same checks."""
        import tempfile, join as J, soundfile as sf; n = [f"cerita{i}" for i in range(5)]; W = [w for l in EX["lines"] for w in l["text"].split()]
        with tempfile.TemporaryDirectory() as d, mock.patch.object(J, "ROOT", Path(d)):
            for i, k in enumerate(n):
                e = Path(d) / "episodes" / k; (e / "audio").mkdir(parents=True); (e / "story.json").write_text(json.dumps({**EX, "title": f"Cerita {i}"}), encoding="utf-8"); (e / "audio/words.json").write_text(json.dumps([dict(w=w, a=j * .34, b=j * .34 + .3) for j, w in enumerate(W)]), encoding="utf-8"); sf.write(e / "audio/voice.wav", np.zeros(int(len(W) * .34 * 24000), np.float32), 24000)
            x, sec = J.write("kumpulan", n); w = json.loads((Path(d) / "episodes/kumpulan/audio/words.json").read_text(encoding="utf-8")); s.assertRaises(ValueError, J.write, "dua", n[:2]); s.assertRaises(ValueError, J.write, "sama", [n[0]] * 3); s.assertRaisesRegex(ValueError, "name of its own", J.write, n[0], n); s.assertRaisesRegex(ValueError, "only 2.5 minutes", J.write, "pendek", n[:3]); sf.write(Path(d) / "episodes" / n[4] / "audio/voice.wav", np.zeros(48000, np.float32), 48000); s.assertRaisesRegex(ValueError, "samples per second", J.write, "campur", n)
        s.assertEqual(S.check(x, "kumpulan")[0], []); s.assertEqual((x["format"], len(x["lines"]), len(x["cast"]), len(w)), ("long", 5 * len(EX["lines"]), 5 * len(EX["cast"]), 5 * len(W))); s.assertTrue(all(p["b"] <= q["a"] + 1e-6 for p, q in zip(w, w[1:]))); s.assertAlmostEqual(sec, 5 * (len(W) * .34 + J.GAP), delta=.1); s.assertEqual([c["line"] for c in x["youtube"]["chapters"]], [i * len(EX["lines"]) for i in range(5)])
        t = json.dumps(x["lines"] + [x["places"]]); [s.assertNotRegex(t, rf'"{k}"') for k in EX["cast"]]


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
    def test_one_action_may_be_written_alone(s):
        """A single action without a list was once ignored without a word, and the person just stood there."""
        C = {"k": {"person": dict(hair="short", hair_color="#20140c", top="shirt", top_color="#203040")}}; L = [s.scene({}, {"k": dict(at=[0, 0], do=d)}, C) for d in ("stand", {"act": "panic", "feel": "fear"}, [{"act": "panic", "feel": "fear"}])]
        for x in L: x["lines"][0]["shots"][0]["cam"] = {"type": "medium", "on": "k", "from": 0}
        a, b, c = s.light(s.draw(s.many(L), mode="shots", at=[.5], w=120, h=213, bounce=0)[0]); d = lambda p, q: np.abs(p - q).mean(); s.assertGreater(d(a, b), 2.5); s.assertLess(d(b, c), d(a, b) * .6)
    def test_one_lamp_of_two_goes_out(s):
        lamps = dict(build=[dict(s="box", m="#202020", at=[0, .2, 1], size=[3, .2, 2]), *[dict(s="kit", kind="bulb", m="#ffe9a0", size=1.1, at=[x, -.3, 1], group=g) for x, g in ((-.8, "kiri"), (.8, "kanan"))], dict(s="box", m="#202020", at=[0, .2, .1], size=[1, .3, .2])])
        x = s.scene({"k": lamps}, {"k": dict(at=[0, 0], turn=0, do=[dict(act="dark", part="kiri", word=3)])}); x["lines"][0]["shots"][0]["cam"] = {"type": "medium", "on": "k", "from": 0}; a, b = s.light(s.draw(x, mode="shots", at=[.3, .95], w=160, h=160, bounce=0)[0]); f = a - b; s.assertGreater(f[:, :80].mean(), 3 * abs(f[:, 80:].mean())); s.assertGreater(f[:, :80].mean(), 2)
    def test_people_hurry_and_the_camera_flies(s):
        """Somebody who stands elsewhere in the next shot runs there; a thing that vanishes behind the camera does not stop the flight, one in the picture does."""
        C = {k: {"person": dict(hair="short", hair_color="#20140c", top="shirt", top_color=c)} for k, c in (("a", "#a04030"), ("b", "#3060a0"))}; kotak = lambda *at, **k: {"kotak": dict(at=list(at), **k)}; P = lambda ax, **k: {"a": dict(at=[ax, 0], do="talk"), "b": dict(at=[1.4, .2], do="nod"), **k}
        x = s.many([s.scene({"kotak": dict(kind="crate")}, q, C, 9) for q in (P(-1.6, **kotak(0, -40)), P(-.2, **kotak(0, -40)), P(-.2), P(-.2, **kotak(.6, -.9)))])
        for l, on in zip(x["lines"], ("a", "b", "a", "b")): l["shots"][0]["cam"] = {"type": "medium", "on": on, "from": 0}
        _, r = s.draw(x, mode="qa", w=90, h=160); s.assertEqual([q["move"].split()[0] == "fly" for q in r["shots"]], [False, True, True, False], [q["move"] for q in r["shots"]])
    def test_nobody_stands_inside_a_bus(s):
        """A passer-by once walked half inside the back of a bus."""
        C = {"k": {"person": dict(hair="short", hair_color="#20140c", top="shirt", top_color="#203040")}}; x = s.many([s.scene({}, {k: dict(at=[0, y], do="stand"), "b": dict(at=[0, 6], turn=180, do="still")}, {k: C["k"]}) for k, y in (("k", 1.6), ("m", .4))]); x["vehicles"] = {"b": dict(kind="bus")}
        for l in x["lines"]: l["shots"][0]["cam"] = {"type": "medium", "on": [*l["shots"][0]["put"]][0], "from": 0}
        _, r = s.draw(x, mode="qa", w=90, h=160); s.assertEqual([(i["shot"], i["what"]) for i in r["issues"]["list"] if "inside" in i["what"]], [(1, "k stands inside b")])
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
