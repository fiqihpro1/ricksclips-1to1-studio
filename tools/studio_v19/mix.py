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
def heard(x, part=.15):
    """Seconds until a sound is really there; recordings often begin with silence."""
    e = np.convolve(np.abs(x).max(1), np.ones(240) / 240, "same"); return int(np.argmax(e > e.max() * part)) / SR if len(x) and e.max() > 0 else 0.
def find(*names, d=None, a=0., rate=1.):
    if not LIB or not SFX.exists(): return None
    for n in names:
        L = sorted(p for p in SFX.rglob("*") if p.suffix in (".wav", ".ogg", ".flac", ".mp3") and n in str(p.relative_to(SFX)).replace("\\", "/"))
        if L: x = load(L[0], a, d and d + 1.5, rate); i = int(max(0, heard(x) - .01) * SR); return x[i:i + int(d * SR)] if d else x[i:]      # on its word, not after it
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
# sounds of movement jokes and of things that change; made here, so they exist on every computer
glide = lambda a, b, d, v=6: (lambda n: (np.sin(2 * np.pi * np.cumsum(np.geomspace(a, b, n) * (1 + .012 * np.sin(2 * np.pi * v * np.arange(n) / SR))) / SR) * np.interp(np.arange(n) / n, [0, .06, .8, 1], [0, 1, .8, 0]))[:, None] * np.ones((1, 2)))(int(d * SR))
def mixd(*L): o = np.zeros((max(int(t * SR) + len(x) for t, x in L), 2)); [o.__setitem__(slice(int(t * SR), int(t * SR) + len(x)), o[int(t * SR):int(t * SR) + len(x)] + x) for t, x in L]; return o
S.update({
    "slap": (lambda: mixd((0, burst(.11, 1100, 9500, 42)), (.006, burst(.09, 700, 5000, 50, 3)), (0, tone(210, 110, .09, (1, .3), 30))), .34), "scribble": (lambda: hits(6, .075, lambda i: fade(noise(.062, 2600, 8200, i) * (.55 + .45 * (i % 2)), .012, .03)), .075), "zip": (lambda: glide(260, 2100, .26, 0) * .8 + fade(noise(.26, 900, 7000, 2), .05, .12) * .5, .15), "slide_up": (lambda: glide(420, 1500, .48), .13), "slide_down": (lambda: glide(1400, 330, .62), .13), "squeak": (lambda: mixd((0, glide(760, 1180, .12, 0)), (.16, glide(900, 1400, .14, 0))), .10),
    "gulp": (lambda: mixd((0, tone(120, 215, .10, (1, .5, .2), 9)), (.11, tone(210, 88, .15, (1, .5, .2), 12))), .30), "sneeze": (lambda: mixd((.0, fade(noise(.22, 700, 3000, 5), .12, .05) * .35), (.34, fade(noise(.24, 800, 3600, 6), .14, .05) * .5), (.84, burst(.34, 500, 8500, 11, 7)), (.84, tone(330, 180, .2, (1, .7, .4), 10) * .6)), .26), "sizzle": (lambda: fade(noise(1.3, 3200, 12000, 4) * (.5 + .5 * np.abs(noise(1.3, 9, 60, 8))), .12, .4), .10), "shatter": (lambda: mixd((0, burst(.5, 150, 6500, 9)), *[(.04 + .055 * i + .03 * ((i * 7) % 3), ring((300 + 140 * ((i * 5) % 7), 700 + 210 * (i % 4)), .10, 26) * (.8 - .05 * i) + burst(.10, 300, 5200, 34, i) * .5) for i in range(10)]), .40),
    "siren": (lambda: np.tanh(np.concatenate([glide(620, 1280, .62, 0), glide(1280, 620, .62, 0), glide(620, 1280, .62, 0), glide(1280, 700, .5, 0)]) * 1.4) + .25 * np.tanh(np.concatenate([glide(1240, 2560, .62, 0), glide(2560, 1240, .62, 0), glide(1240, 2560, .62, 0), glide(2560, 1400, .5, 0)])), .085),
    "crossing": (lambda: hits(5, .36, lambda i: ring((988 if i % 2 else 1175, 2093, 3322), .5, 7)), .11), "honks": (lambda: mixd(*[(t, np.tanh(sum(tone(f * k, f * k, d, (1, .7, .6, .5, .3), .4) for k in (1, 1.26)) * 1.2) * g) for t, f, d, g in ((0, 349, .34, .9), (.26, 440, .22, .7), (.46, 311, .62, .8), (.62, 523, .16, .6), (.86, 523, .18, .6), (1.02, 392, .55, .8), (1.2, 349, .3, .7))]), .12),
    "train_pass": (lambda: mixd((0, noise(2.5, 70, 2600, 11) * np.interp(np.arange(int(2.5 * SR)) / (2.5 * SR), [0, .12, .3, .7, 1], [0, .8, 1, .75, 0])[:, None]), *[(.12 + .115 * i, burst(.07, 180, 2400, 38, i) * (.9 if i % 4 < 2 else .35)) for i in range(18)]), .34),
    "click": (lambda: mixd((0, burst(.03, 1500, 9000, 120)), (.07, burst(.03, 900, 6000, 130, 2) * .7)), .22), "ratchet": (lambda: hits(9, .062, lambda i: burst(.028, 1200, 7000, 120, i)), .14), "clink": (lambda: ring((1850, 3120, 4890), .6, 7), .14), "ding": (lambda: ring((1318, 2637, 3951), 1.1, 3.4), .13)})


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


def under(V, F, db=6.5):
    """Effects step back while a word is spoken, at least db below it where speech is understood (400-5000 Hz); thumps and sparkle lose half of that. In the pauses they keep their full level."""
    w = SR // 50; k = len(V) // w + 1; mid = band(F, 400, 5000); E = lambda x: np.sqrt((np.pad(x.mean(1), (0, k * w - len(x))).reshape(k, w) ** 2).mean(1) + 1e-12); v, f = E(band(V, 400, 5000)), E(mid)
    v = np.array([v[max(0, i - 3):i + 4].max() for i in range(k)]); g = np.where(v > v.max() * .06, np.minimum(1, v * 10 ** (-(db + 4) / 20) / f), 1)      # the loudest moment of a syllable lies about 4 dB above its average
    g = np.array([g[max(0, i - 2):i + 3].min() for i in range(k)]); h = np.hanning(9)[1:-1]; g = np.convolve(np.pad(g, 3, mode="edge"), h / h.sum(), "valid"); g = np.interp(np.arange(len(F)), (np.arange(k) + .5) * w, g)[:, None]; return F * (1 + g) / 2 - mid * (1 - g) / 2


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
    g = duck(V); print("LUFS", round(master(V + B * g + under(V, F), out), 2), "mood", mood)


if __name__ == "__main__": main()
