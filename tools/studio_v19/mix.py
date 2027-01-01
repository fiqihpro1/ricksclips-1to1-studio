#!/usr/bin/env python3
"""mix.py <slug> <workdir> <out.wav> : voice, ducked music by mood, and the sounds named in the story, each on its word.

<workdir>/cues.json comes from the renderer, so sound and picture share one clock."""
import hashlib, json, os, sys
from pathlib import Path
import numpy as np
H = Path(__file__).resolve().parent; ROOT = H.parents[1]; sys.path[:0] = [str(H), str(H.parent / "studio_v17")]
from audio import SFX, SR, band, duck, fade, load, master, noise, peak, put
PLACE = json.loads((H / 'vocab.json').read_text(encoding='utf-8'))['place']
K = SFX / "kenney-impact"
TUNES = {"funny": ("bgm-sneaky-snitch", "bgm-scheming-weasel-faster", "bgm-quirky-dog", "bgm-marty-gots-a-plan"), "tense": ("bgm-cipher", "bgm-investigations", "bgm-volatile-reaction"), "thoughtful": ("bgm-decisions", "bgm-investigations")}


def tone(f0, f1, d, harm=(1, .5, .3), dec=3.): n = int(d * SR); t = np.arange(n) / SR; ph = 2 * np.pi * np.cumsum(np.linspace(f0, f1, n)) / SR; return (sum(a * np.sin(ph * (i + 1)) for i, a in enumerate(harm)) * np.exp(-t * dec))[:, None] * np.ones((1, 2))
def find(*names, d=None, a=0., rate=1.):
    if not LIB or not SFX.exists(): return None
    for n in names:
        L = sorted(p for p in SFX.rglob("*") if p.suffix in (".wav", ".ogg", ".flac", ".mp3") and n in str(p.relative_to(SFX)).replace("\\", "/"))
        if L: return load(L[0], a, d, rate)
    return None
def trumpet(): x = tone(230, 520, .34, (1, .8, .7, .6, .5, .4), .6); y = tone(520, 640, .42, (1, .8, .7, .6, .5, .4), 1.4); z = np.concatenate([x, y]); w = 1 + .35 * np.sin(2 * np.pi * 27 * np.arange(len(z)) / SR); return np.tanh(z * w[:, None] * 1.3) + .15 * noise(len(z) / SR, 600, 4000, 2)[:len(z)]
def crowd(up=True): n = noise(1.7, 300, 3200, 4); m = np.interp(np.arange(len(n)) / len(n), [0, .2, .6, 1], [0, 1, .8, 0]); g = 1 + .5 * np.sin(2 * np.pi * 5.3 * np.arange(len(n)) / SR) * np.sin(2 * np.pi * 1.7 * np.arange(len(n)) / SR); return n * (m * g)[:, None]
S = {  # name: (maker, gain)
    "splash": (lambda: find("rubberduck-water", d=1.2) if find("rubberduck-water", d=.1) is not None else noise(.8, 400, 6000), .30), "crash": (lambda: load(K / "impactMetal_heavy_000.ogg", rate=.65), .62), "thud": (lambda: load(K / "impactPunch_heavy_000.ogg", rate=.7), .40), "bell": (lambda: load(K / "impactBell_heavy_000.ogg"), .30), "whistle": (lambda: find("steam_whistle", "slide-whistle", d=1.4), .16), "steam": (lambda: find("steam_hiss", d=1.2), .15), "engine": (lambda: find("engine-start", d=1.6), .22),
    "horn": (lambda: np.tanh(tone(146, 146, 1.0, (1, .7, .6, .4), .8) + tone(184, 184, 1.0, (1, .7, .5, .3), .8)), .17), "horse": (lambda: find("horse-trotting", "horse-gallop", d=1.8), .24), "dog": (lambda: find("dog", d=1.0), .26), "cat": (lambda: find("cat", d=1.0), .22), "bird": (lambda: find("birds", "antoine-nature", d=1.8), .16), "elephant": (trumpet, .20), "crowd": (crowd, .15), "applause": (lambda: find("applause", d=2.2), .20), "laugh": (lambda: find("supergeek-laughter/ogalaughter_2", "laughter", d=1.15), .22), "boing": (lambda: find("boing", "bounce", d=.8), .20), "pop": (lambda: tone(420, 950, .09, (1, .3), 22), .20),
    "creak": (lambda: np.tanh(tone(150, 235, .55, (1, .9, .8, .7, .5), 1.2) * (1 + np.sign(np.sin(2 * np.pi * 31 * np.arange(int(.55 * SR)) / SR)))[:, None]) * .7, .10), "wind": (lambda: noise(2.0, 180, 900, 6), .10), "rain": (lambda: find("rain", d=2.5), .16), "fire": (lambda: find("fire", d=2.0), .16), "coins": (lambda: sum((np.pad(tone(2100 + 330 * i, 2100 + 330 * i, .25, (1, .4), 16), ((int(.07 * i * SR), int((.28 - .07 * i) * SR)), (0, 0))) for i in range(4))), .11), "door": (lambda: find("car-door", d=.8), .25), "footsteps": (lambda: np.concatenate([np.concatenate([load(K / f"footstep_wood_00{i % 5}.ogg")[:int(.22 * SR)], np.zeros((int(.06 * SR), 2))]) for i in range(6)]), .26), "train": (lambda: find("train_wheels_clack", d=2.4), .22), "glass": (lambda: load(K / "impactGlass_heavy_001.ogg"), .30), "metal": (lambda: load(K / "impactMetal_heavy_003.ogg"), .30),
    "wood": (lambda: load(K / "impactWood_heavy_001.ogg") if (K / "impactWood_heavy_001.ogg").exists() else load(K / "footstep_wood_000.ogg", rate=.7), .34), "swish": (lambda: find("swish-5", "swish", d=.5), .16), "explosion": (lambda: tone(95, 30, .9, (1, .4), 4) + .5 * noise(.9, 90, 3500, 8) * np.exp(-np.arange(int(.9 * SR)) / SR * 5)[:, None], .62), "cow": (lambda: np.tanh(tone(175, 130, .9, (1, .8, .6, .5), 1.1) * 1.2), .16), "heartbeat": (lambda: np.concatenate([tone(62, 46, .16, (1, .3), 14), np.zeros((int(.10 * SR), 2)), tone(56, 42, .2, (1, .3), 12), np.zeros((int(.42 * SR), 2)), tone(62, 46, .16, (1, .3), 14), np.zeros((int(.10 * SR), 2)), tone(56, 42, .2, (1, .3), 12)]), .48), "gasp": (lambda: fade(noise(.32, 900, 5200, 3) * np.linspace(.1, 1, int(.32 * SR))[:, None], .1, .04), .10), "drumroll": (lambda: np.concatenate([tone(190, 120, .055, (1, .5), 30) + .5 * noise(.055, 900, 6000, i)[:int(.055 * SR)] for i in range(22)]), .16)}


def hits(n, gap, f): L = [f(i) for i in range(n)]; o = np.zeros((int((n - 1) * gap * SR) + max(map(len, L)), 2)); [o.__setitem__(slice(int(i * gap * SR), int(i * gap * SR) + len(x)), o[int(i * gap * SR):int(i * gap * SR) + len(x)] + x) for i, x in enumerate(L)]; return o
def burst(d, lo, hi, dec=14., seed=0): x = noise(d, lo, hi, seed); return x * np.exp(-np.arange(len(x)) / SR * dec)[:, None]
def ring(fs, d, dec): return sum(tone(f, f, d, (1,), dec * (1 + i * .25)) / (1 + i * .4) for i, f in enumerate(fs))
def wob(f, d, rate, depth, dec=1.5, harm=(1, .5, .3)): n = int(d * SR); t = np.arange(n) / SR; ph = 2 * np.pi * np.cumsum(f * (1 + depth * np.sin(2 * np.pi * rate * t))) / SR; return (sum(a * np.sin(ph * (i + 1)) for i, a in enumerate(harm)) * np.exp(-t * dec))[:, None] * np.ones((1, 2))
step = lambda i: burst(.09, 180, 2200, 45, i) + tone(95, 60, .09, (1,), 40)[:int(.09 * SR)]
MADE = {  # the sound library is not in the repository: these stand in for it on a fresh copy
    "crash": lambda: burst(.9, 120, 7000, 6) + ring((310, 487, 733, 1120), .9, 6) * .5, "thud": lambda: tone(110, 38, .35, (1, .3), 12) + burst(.35, 60, 700, 20), "bell": lambda: ring((660, 1320, 1584, 2640), 1.5, 2.6), "whistle": lambda: wob(2300, .9, 22, .03, .6, (1, .2)), "steam": lambda: burst(1.1, 2500, 11000, 2.4), "engine": lambda: np.tanh(wob(72, 1.5, 9, .06, .4, (1, .8, .7, .5, .4)) * 1.5), "horse": lambda: hits(8, .19, lambda i: ring((720 + 190 * (i % 2), 1500), .07, 50) + burst(.07, 400, 3000, 50, i)),
    "dog": lambda: hits(2, .26, lambda i: np.tanh(tone(470, 250, .15, (1, .9, .7, .5), 9) * 2)), "cat": lambda: np.concatenate([tone(560, 860, .22, (1, .6, .5, .3), .5), tone(860, 520, .38, (1, .6, .5, .3), 3)]), "bird": lambda: hits(7, .21, lambda i: tone(2900 + 420 * (i % 3), 3900 - 300 * (i % 2), .09, (1, .2), 12)), "applause": lambda: hits(150, .013, lambda i: burst(.03, 700, 5200, 110, i) * (.4 + .6 * ((i * 7) % 5) / 5)), "laugh": lambda: hits(6, .15, lambda i: np.tanh(tone(250 - 11 * i, 190 - 11 * i, .10, (1, .9, .8, .5), 9) * 1.6)), "boing": lambda: wob(210, .7, 11, .32, 4),
    "rain": lambda: noise(2.4, 1500, 9000, 7) * .7, "fire": lambda: noise(1.9, 120, 900, 9) * .6, "door": lambda: burst(.14, 90, 1600, 26) + tone(120, 70, .14, (1,), 18), "footsteps": lambda: hits(6, .28, step), "train": lambda: hits(10, .22, lambda i: burst(.08, 200, 2600, 34, i) * (1 if i % 4 < 2 else .35)), "glass": lambda: ring((2400, 3330, 4710, 6120), .5, 9), "metal": lambda: ring((520, 911, 1490, 2210), .6, 8), "wood": lambda: ring((260, 410), .12, 32) + burst(.12, 200, 1800, 40), "swish": lambda: fade(noise(.22, 900, 6000, 5), .08, .12)}
LIB = not os.environ.get("STUDIO_NO_LIBRARY")


def sound(name):
    if LIB:
        try:
            x = S[name][0]()
            if x is not None and len(x): return x
        except Exception: pass
    return MADE[name]() if name in MADE else S[name][0]()


def tune(mood, seconds, seed):
    """Small plucked tune made on the spot; another seed is another tune. Used when assets/bgm is missing."""
    r = np.random.default_rng(seed % 2 ** 32); bpm = {"funny": 112, "tense": 84, "thoughtful": 76}.get(mood, 104) + r.integers(-6, 7); b = 60 / bpm; root = 45 + r.integers(0, 7); sc = (0, 2, 3, 5, 7, 8, 11) if mood != "thoughtful" else (0, 2, 4, 5, 7, 9, 11); hz = lambda m: 440 * 2 ** ((m - 69) / 12); deg = lambda d: root + 12 * (d // 7) + sc[d % 7]; n = int((seconds + 1) * SR); o = np.zeros((n, 2)); prog = [(0, 3, 4, 0), (0, 5, 3, 4), (0, 4, 5, 4)][r.integers(3)]; M = [r.integers(0, 5) for _ in range(8)]; on = r.random(8) < .72; beat = 0
    while beat * b < seconds:
        c = prog[(beat // 4) % 4]; put(o, tone(hz(deg(c)), hz(deg(c)), .30, (1, .5, .2), 9), beat * b, .55); beat % 2 and [put(o, tone(hz(deg(c + k) + 12), hz(deg(c + k) + 12), .14, (1, .4, .2), 18), beat * b, .16, .2) for k in (0, 2, 4)]
        for h in (0, .5):
            q = int((beat * 2 + h * 2) % 8)
            if on[q]: m = deg(c + M[q]) + 24; put(o, tone(hz(m), hz(m), .22, (1, .35, .25, .1), 12), (beat + h) * b, .30, -.2)
        beat += 1
    return o[:n]


AIR = {"room": None, "water": ("rubberduck-water",), "default": ("amb-outside",)}


def main():
    slug, work, out = sys.argv[1], Path(sys.argv[2]), sys.argv[3]; ep = ROOT / "episodes" / slug; s = json.loads((ep / "story.json").read_text(encoding="utf-8")); c = json.loads((work / "cues.json").read_text()); n = int(c["frames"] / 30 * SR); V, F = np.zeros((n, 2)), np.zeros((n, 2)); h = int(hashlib.sha1(slug.encode()).hexdigest(), 16)
    put(V, load(ep / "audio/voice.wav"), 0); V = band(V, 75, 15000); V += .22 * band(V, 2500, 6500); V = peak(np.tanh(V / (np.abs(V).max() + 1e-9) * 1.5), .80)
    tens = [l["feel"] in ("tense", "fear", "whisper", "urgent", "sad") for l in s["lines"]]; mood = s.get("music") or ("tense" if sum(tens) > len(tens) * .5 else "funny"); T = TUNES.get(mood, TUNES["funny"]); f = ROOT / f"assets/bgm/{T[h % len(T)]}.mp3"; b = (load(f, 0, n / SR + 1) if LIB and f.exists() else tune(mood, n / SR, h))[:n]
    while len(b) < n: b = np.concatenate([b, b[:n - len(b)]])
    B = b / (np.sqrt((b ** 2).mean()) + 1e-9) * .066; e = np.ones(n)
    for i, l in enumerate(s["lines"]):                   # the music steps back for the tense beat just before the turn
        if l["feel"] in ("tense", "whisper", "fear") and i > len(s["lines"]) * .35: a, z = (int(x * SR) for x in c["spans"][i]); e[a:z] = .30
    k = int(.18 * SR); e = np.convolve(np.pad(e, k, mode="edge"), np.ones(k) / k, "same")[k:k + n]; B *= e[:, None]
    for q in c["shots"]:
        p = PLACE[s["places"][q["place"]]["kind"]]; a, d = q["a"], q["b"] - q["a"]
        if p.get("room"): continue
        x = find("rubberduck-water" if p["sea"] else "amb-outside", d=d + .1); x = x if x is not None else noise(d + .1, 200, 1400, int(a * 30)) * .5; put(F, fade(peak(x, 1), .08, .10), a, .09)
    for x in c["sfx"]:
        g = S[x["name"]][1]; y = sound(x["name"]); put(F, fade(peak(y, 1), .002, .06), max(0, x["t"] - .02), g * x.get("gain", 1), .12 if int(x["t"] * 7) % 2 else -.12)
    g = duck(V); print("LUFS", round(master(V + B * g + F * (1 - (1 - g) * .40), out), 2), "mood", mood)


if __name__ == "__main__": main()
