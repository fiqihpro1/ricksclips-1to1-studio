#!/usr/bin/env python3
"""voice_gate.py <voice.wav> [words.json] - is the narration alive, or flat?

Same arithmetic as the measurement of the reference channels on 2027-01-01 (first 30 s, in the YouTube player):
pitch by autocorrelation on 40 ms windows every 10 ms. One video per channel, and theirs include music, so their
numbers are a little wide; treat the limits as orientation and listen as well. A longer period must fit clearly better
than a shorter one: otherwise a steady voice is read an octave too low now and then, and a flat take looks lively."""
import json, subprocess, sys
import numpy as np
REF = {}


def decode(p): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)


NONE = dict(f0med=0, range80=0., loud_range=0., pause=1.)                 # nothing that could be a voice


def measure(x, sec=30):
    x = x[:16000 * sec]; W, H = 640, 160; n = (len(x) - W) // H
    if n < 5: return dict(NONE)
    fr = np.lib.stride_tricks.sliding_window_view(x, W)[::H][:n].astype(np.float64); E = 10 * np.log10((fr ** 2).mean(1) + 1e-10); best = np.zeros(n); lag = np.zeros(n, int)
    for L in range(40, 214):
        a, b = fr[:, :W - L:2], fr[:, L:][:, ::2]; r = (a * b).sum(1) / np.sqrt((a * a).sum(1) * (b * b).sum(1) + 1e-9); m = r > best + .02; best[m] = r[m]; lag[m] = L
    F = np.where(best > .55, 16000 / np.maximum(lag, 1), 0); q = lambda a, p: float(np.sort(a)[int(p * (len(a) - 1))]); top = q(E, .95); V = F[(F > 0) & (E > top - 22)]
    if len(V) < 5 or top < -70: return dict(NONE)
    med = q(V, .5); st = 12 * np.log2(V / med); L = E[E > top - 30]
    return dict(f0med=round(med), range80=round(q(st, .9) - q(st, .1), 1), loud_range=round(q(L, .9) - q(L, .1), 1), pause=round(float((E < top - 25).mean()), 3))


if __name__ == "__main__":
    for p in [a for a in sys.argv[1:] if not a.endswith(".json")]: print(p, measure(decode(p)))
