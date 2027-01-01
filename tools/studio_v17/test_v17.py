#!/usr/bin/env python3
"""python tools/studio_v17/test_v17.py  (needs ffmpeg, not Blender)"""
import contextlib, io, json, subprocess, sys, tempfile, unittest
from pathlib import Path
from unittest import mock
import cv2, numpy as np, soundfile as sf
HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[1]; sys.path.insert(0, str(HERE))
import audio, charpaint, post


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


if __name__ == "__main__": unittest.main()
