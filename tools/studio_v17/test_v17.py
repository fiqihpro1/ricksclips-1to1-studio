#!/usr/bin/env python3
"""python tools/studio_v17/test_v17.py  (needs ffmpeg, not Blender)"""
import contextlib, io, json, subprocess, sys, tempfile, unittest
from pathlib import Path
from unittest import mock
import cv2, numpy as np, soundfile as sf
HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[1]; sys.path.insert(0, str(HERE))
import audio, charpaint, post, shotkit


class T(unittest.TestCase):
    def setUp(s): s.t = tempfile.TemporaryDirectory(); s.d = Path(s.t.name); s.addCleanup(s.t.cleanup)

    def test_short_audio_does_not_cut_the_video(s):
        (s.d / "png").mkdir(); [cv2.imwrite(str(s.d / "png" / f"{i:05d}.png"), np.full((64, 64, 3), i * 6, np.uint8)) for i in range(30)]
        sf.write(s.d / "a.wav", np.zeros((audio.SR // 3, 2)), audio.SR)
        for e in (ROOT / "templates/v17/encode.sh", ROOT / "episodes/pekerjaan_paling_ngeri_di_jalan_tol/v17/encode.sh"):
            subprocess.run(["sh", e.as_posix(), s.d.as_posix(), (s.d / "a.wav").as_posix(), (s.d / "o.mp4").as_posix()], check=True); c = cv2.VideoCapture(str(s.d / "o.mp4")); n = int(c.get(7)); c.release(); s.assertEqual(n, 30)

    def test_scripts_refuse_an_empty_workdir(s):
        for f in (ROOT / "templates/v17").glob("*.sh"): s.assertNotEqual(subprocess.run(["sh", f.as_posix(), ""], capture_output=True).returncode, 0, f.name); s.assertNotIn("rm -", f.read_text())

    def test_batch_mode_takes_fresh_frames(s):
        s.assertTrue(post.ready(100., 100.1, 0., 0)); s.assertFalse(post.ready(100., 100.1, 0., 5)); s.assertTrue(post.ready(100., 102., 50., 5)); s.assertFalse(post.ready(40., 102., 50., 5))

    def test_finisher_stops_when_workers_are_gone(s):
        s.assertFalse(post.workers_gone(s.d)); (s.d / "worker_0").write_text("exit 1\n"); (s.d / "worker_1").write_text("running\n"); s.assertFalse(post.workers_gone(s.d)); (s.d / "worker_1").write_text("exit 0\n"); s.assertTrue(post.workers_gone(s.d))

    def test_translucent_fill_shows_on_empty_canvas(s):
        b = charpaint.Brush(20, 1); b.fill([(-.5, 1), (.5, 1), (.5, 2), (-.5, 2)], (200, 10, 10), 128); s.assertEqual(np.asarray(b.im)[..., 3].max(), 128)

    def test_load_reports_why(s):
        (s.d / "x.wav").write_text("not audio")
        with s.assertRaisesRegex(RuntimeError, "x.wav: .+"): audio.load(s.d / "x.wav")

    def test_master_cleans_up_and_reports_a_miss(s):
        x = np.random.default_rng(0).normal(0, .05, (audio.SR * 2, 2)); run = subprocess.run
        def broken(cmd, **k):
            if k.get("check"): raise subprocess.CalledProcessError(1, cmd)
            return run(cmd, **k)
        with mock.patch.object(audio.subprocess, "run", broken), s.assertRaises(subprocess.CalledProcessError): audio.master(x, s.d / "m.wav")
        s.assertEqual(list(s.d.glob("*.tmp.wav")), []); e = io.StringIO()
        with contextlib.redirect_stderr(e): audio.master(x, s.d / "m.wav", lufs=-1., tp=-12.)
        s.assertIn("WARNING", e.getvalue()); e = io.StringIO()
        with contextlib.redirect_stderr(e): s.assertAlmostEqual(audio.master(x, s.d / "m.wav"), -14., delta=.2)
        s.assertEqual(e.getvalue(), "")

    def test_master_says_when_loudness_cannot_be_measured(s):
        run = subprocess.run; gone = lambda cmd, **k: subprocess.CompletedProcess(cmd, 1, "", "broken filter") if "ebur128" in cmd else run(cmd, **k)
        with mock.patch.object(audio.subprocess, "run", gone), s.assertRaisesRegex(RuntimeError, "broken filter"): audio.master(np.zeros((4800, 2)), s.d / "m.wav")

    def test_throttle_checks_only_waiting_frames_and_notices_a_stall(s):
        calls = []; t = shotkit.Throttle(lambda f: calls.append(f) or True, limit=2)
        for f in range(300): t.wait(); t.add(f)
        s.assertLessEqual(len(calls), 300)          # one look per frame; rescanning every earlier frame would need 44,850
        now = [0.]; t = shotkit.Throttle(lambda f: False, limit=1, patience=5, sleep=lambda x: now.__setitem__(0, now[0] + x), clock=lambda: now[0]); [t.add(f) for f in range(3)]
        with s.assertRaisesRegex(RuntimeError, "finisher"): t.wait()

    def test_numba_threads_are_limited(s):
        r = subprocess.run([sys.executable, "-c", f"import sys; sys.path.insert(0, {str(HERE)!r}); import post, numba; print(numba.config.NUMBA_NUM_THREADS)"], capture_output=True, text=True, env={k: v for k, v in __import__("os").environ.items() if k != "NUMBA_NUM_THREADS"}); s.assertEqual(r.returncode, 0, r.stderr); s.assertLessEqual(int(r.stdout), 3)

    def test_template_survives_empty_words(s):
        e = s.d / "a/b/v17"; e.mkdir(parents=True); (s.d / "a/b/audio").mkdir(); (s.d / "a/b/audio/words.json").write_text("[]"); c = (ROOT / "templates/v17/shots.py").read_text(encoding="utf-8").replace("__SIZE__", "1080, 1920").replace("ROOT = Path(__file__).resolve().parents[3]", f"ROOT = Path({str(ROOT)!r})"); (e / "shots.py").write_text(c, encoding="utf-8"); r = subprocess.run([sys.executable, str(e / "shots.py"), "--count"], capture_output=True, text=True); s.assertEqual(r.stdout.strip(), "150", r.stderr)

    def test_sheet_without_frames_is_a_clear_message(s):
        (s.d / "meta.json").write_text(json.dumps(dict(sprites={"0": {}})))
        for f in (ROOT / "templates/v17/sheet.py", ROOT / "episodes/pekerjaan_paling_ngeri_di_jalan_tol/v17/sheet.py"): r = subprocess.run([sys.executable, str(f), str(s.d / "o.png"), str(s.d)], capture_output=True, text=True); s.assertEqual(r.returncode, 1); s.assertIn("none of these frames", r.stderr)

    def test_master_cleans_up_when_the_file_cannot_be_written(s):
        def half(p, *a, **k): Path(p).write_bytes(b"half"); raise OSError("disk full")
        with mock.patch.object(audio.sf, "write", half), s.assertRaisesRegex(OSError, "disk full"): audio.master(np.zeros((4800, 2)), s.d / "m.wav")
        s.assertEqual(list(s.d.iterdir()), [])

    def test_sheet_has_at_most_40_pictures_and_skips_damaged_ones(s):
        (s.d / "png").mkdir(); [cv2.imwrite(str(s.d / "png" / f"{i:05d}.png"), np.full((64, 36, 3), 200, np.uint8)) for i in range(79)]; (s.d / "png/00000.png").write_bytes(b"half"); (s.d / "meta.json").write_text(json.dumps(dict(sprites={str(i): {} for i in range(79)})))
        for f in (ROOT / "templates/v17/sheet.py", ROOT / "episodes/pekerjaan_paling_ngeri_di_jalan_tol/v17/sheet.py"): subprocess.run([sys.executable, str(f), str(s.d / "o.png"), str(s.d)], check=True); h, w = cv2.imread(str(s.d / "o.png")).shape[:2]; s.assertEqual((w, h), (5 * 360, 8 * 640))

    def test_finished_frame_appears_whole(s):
        seen = []; real = post.os.replace
        with mock.patch.object(post, "finish", lambda e, m: np.zeros((32, 18, 3), np.uint8)), mock.patch.object(post.os, "replace", lambda a, b: (seen.append((Path(a).exists(), Path(b).exists())), real(a, b))): post._one(("x.exr", {}, str(s.d / "00001.png"), None, False))
        s.assertEqual(seen, [(True, False)]); s.assertIsNotNone(cv2.imread(str(s.d / "00001.png"))); s.assertEqual([p.name for p in s.d.iterdir()], ["00001.png"])

    def test_template_cuts_sit_on_words(s):
        e = s.d / "a/b/v17"; e.mkdir(parents=True); (s.d / "a/b/audio").mkdir(); W = [dict(w="x", a=i * .37, b=i * .37 + .3) for i in range(30)]; (s.d / "a/b/audio/words.json").write_text(json.dumps(W)); c = (ROOT / "templates/v17/shots.py").read_text(encoding="utf-8").replace("__SIZE__", "1080, 1920").replace("ROOT = Path(__file__).resolve().parents[3]", f"ROOT = Path({str(ROOT)!r})"); (e / "shots.py").write_text(c + "\n", encoding="utf-8"); r = subprocess.run([sys.executable, "-c", f"import sys; sys.path.insert(0, {str(e)!r}); import shots; print(shots.CUT['B'], shots.CUT['C'])"], capture_output=True, text=True); s.assertEqual(r.returncode, 0, r.stderr); [s.assertIn(int(x), [round(w["a"] * 30) for w in W]) for x in r.stdout.split()]


if __name__ == "__main__": unittest.main()
