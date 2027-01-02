"""What makes people click and stay: topics with evidence, a gate for ideas, the rules of a story that is watched to the
end, sources that really exist, and lessons from the own channel.

The numbers in this file were measured on 2027-01-02: 116 Shorts of three English channels and 367 Shorts of eight
Indonesian ones (views divided by the channel's own median), 50 Shorts with their length, the spoken text of three
Indonesian Shorts with 6 to 9 million views, and the retention figures that a Shorts channel published about nine of its
own videos. `topics` measures the titles again every time. They show what goes together, not what causes it, and nobody
can promise views."""
import html, json, math, re, statistics, subprocess, tempfile, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
H = Path(__file__).resolve().parent; ROOT = H.parents[1]; PLANS = ROOT / "plans"; BOARD, LESSONS, MINE = PLANS / "topic_board.json", PLANS / "lessons.json", PLANS / "my_channel.json"
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36"}; BOT = {"User-Agent": "studio-source-check/1.0"}
CHANNELS = {
    "id": {"ceritapantesan": "Pantesan", "JadiBeginiClip": "Jadi Begini", "kononkatanyaya": "konon", "UCV85jRF-mrDz0s9vHoHTA4A": "Wait, Really", "UCzc44wSkNOXAS0YH_XE47Rw": "60 Detik", "UC4jU_Qtxlu3A0CCdJKwu7kg": "KoToons", "UCJPl9OregsyHZk3cotWkmig": "Toonimasi"},
    "en": {"RicksClips3000": "RicksClips", "SegmentZero": "SegmentZero", "BackwardsBrillianceTV": "BackwardsBrilliance"}}
# patterns a program can recognise in a title; how strong each one is right now is measured on the page of every channel
PATTERNS = {
    "id": {
        "orang lain marah, melarang, atau menertawakan": r"ngamuk|dimarah|marah|dimaki|ngetaw|tertaw|ketawa|klakson|larang|diusir|ngusir|bilang gila|mubazir|berantem|dituduh|menyindir|kesal|ditolak|tolak|dicegat|disetop|rebutan|ngomel|protes|diprotes",
        "orang biasa atau satu kampung": r"\b(bapak|pak|ibu|bu|istri|suami|guru|sopir|kakek|nenek|petani|montir|murid|bocah|anak|tetangga|penjual|juragan|kepala|pelatih|ketua|warga|pemuda|abang|tukang|bos|penjaga|satpam|nelayan|kurir|ojol|kasir|satu (?:kampung|gang|desa|kelas|jalan|rombongan|kota|pasar))(?:nya|ku)?\b",
        "satu kelompok bergerak bersama (satu kampung, satu kelas)": r"\bsatu (?:kampung|gang|desa|kelas|pasar|rombongan|kota|sekolah|jalan|pabrik|kantor|keluarga|rt|kapal|stasiun)\b",
        "demi satu orang (satu anak, seorang nenek)": r"\b(?:satu|seorang) (?:anak|nenek|kakek|murid|orang|ibu|bapak|guru|pria|gadis|bayi|siswa|penumpang)\b",
        "kebiasaan atau aturan aneh yang belum dijelaskan": r"\b(?:tak|tidak|nggak|gak) pernah\b|\bselalu\b|\bhanya mau\b|\brahasia\b|\baturan\b|\bsekaligus\b|^jangan\b|\bdilarang\b|\b(?:se)?tiap (?:malam|hari|pagi|senja|sore)\b",
        "melakukan hal yang kelihatan salah (kok, malah)": r"\bkok\b|\bmalah\b|\bsengaja\b|\bjustru\b",
        "nyawa, uang, atau waktu dipertaruhkan": r"mati|nyawa|selamat|telat|dipecat|hilang|rugi|lahir|sakit|tenggelam|terbakar|kebakar|jebol|roboh|mogok|banjir|juta|ribu|nyetrum|amblas",
        "mulai dengan Kenapa": r"^(?:kenapa|mengapa)",
        "penjelasan (cara kerja, begini cara, fakta)": r"cara kerja|begini cara|penjelasan|sains di balik|fakta|cara membuat|sejarah"},
    "en": {
        "something loses, stops or cannot": r"\b(?:lose|lost|beat|stop\w*|can't|couldn't|never|without|don't|nobody|refus\w+|only|removed|against|vs)\b",
        "a big machine everybody knows": r"\b(?:trains?|railroads?|tank|jet|plane|ship|truck|bridge|submarine|roller coasters?|bus|boat|warship|helicopter)\b",
        "ordinary person or job": r"\b(?:job|men|man|driver|pilot|sailors?|cashiers?|town|soldiers?|teacher|burglar|prisoner|emperor|farmer)\b",
        "starts with Why": r"^why",
        "explains (how X works, science behind, what if)": r"science behind|actually work|how .* works?\b|levels of|explained|effect\b|what if|would you"}}
EXPLAINS = re.compile(r"cara kerja|begini cara|penjelasan|sains di balik|^fakta|science behind|how .{2,30} works?\b|explained$", re.I)
# how long the strong Shorts are: 16 Indonesian ones above 3 million views 71-142 s (middle 124), 8 English ones 55-66 s
LENGTH = {("short", "id"): (75, 150, 124), ("short", "en"): (50, 75, 61), ("long", "id"): (470, 1320, 590), ("long", "en"): (470, 1200, 600)}
BEATS = {
    "act": "somebody does something; the story moves", "back": "who and where, in the same moment, at most two short lines", "stake": "what is lost if it fails",
    "doubt": "somebody laughs, forbids or is angry", "lose": "he loses, or it gets worse", "turn": "a new idea or a clue, not explained yet", "test": "the moment of truth",
    "answer": "why it works", "like": "the same thing at home, in the kitchen or on the street", "ask": "somebody asks what the viewer would ask now", "proof": "the result is seen",
    "hook": "long films: the next question is opened", "end": "the last line: the first line or the mockery comes back reversed"}
MOVES = {"act", "doubt", "lose", "test", "turn"}
BACKWARDS = re.compile(r"\b(?:(?:beberapa|dua|tiga|empat|lima|se)?\s*(?:jam|hari|minggu|bulan|tahun) (?:sebelumnya|sebelum itu|yang lalu|lalu|silam)|sebelum itu|awalnya|dulunya|semua (?:ini )?(?:berawal|bermula)|mundur ke|kilas balik|kembali ke tahun|(?:hours?|days?|weeks?|months?|years?) (?:earlier|before|ago)|flashback|it all (?:began|started)|back in (?:\d{4}|the)|originally)\b", re.I)
YEAR = re.compile(r"\b(?:1[0-9]{3}|20[0-9]{2})\b|\bseribu (?:delapan|sembilan) ratus\b|\b(?:eighteen|nineteen) (?:\w+ty|hundred)\b", re.I)
RATE = {"id": 2.75, "en": 3.0}                                               # spoken words per second in a story with several voices


def words(t): return re.findall(r"[^\s]+", t or "")
def plain(t): return re.sub(r"\s+", " ", re.sub(r"[#@]\S+|[^\w\s]", " ", (t or "").lower())).strip()
def stem(w): return re.sub(r"(?:nya|ku|mu|lah|kah|pun)$", "", plain(w))
def has(text, part): t = [stem(w) for w in plain(text).split()]; p = [stem(w) for w in plain(part).split()]; return bool(p) and any(all(a.startswith(b[:max(4, len(b) - 2)]) for a, b in zip(t[i:i + len(p)], p)) for i in range(len(t) - len(p) + 1))
def load(p, d): return json.loads(p.read_text(encoding="utf-8")) if p.exists() else d
def save(p, o): p.parent.mkdir(exist_ok=True); p.write_text(json.dumps(o, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
def n_(v, idn=True): return f"{v / 1e6:.1f} {'jt' if idn else 'M'}" if v >= 1e6 else f"{v / 1e3:.0f} {'rb' if idn else 'K'}" if v >= 1e4 else f"{v:,.0f}"


# ---------------------------------------------------------------- topics: what breaks out right now
def page(url, lang="en", seconds=30, most=6_000_000):
    """(status, text, final address) of a public page. Status 0: no connection."""
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={**(BOT if "wikipedia.org" in url else UA), "Accept-Language": "id-ID,id;q=.9,en;q=.5" if lang == "id" else "en-US,en;q=.9"}), timeout=seconds) as r: return r.status, r.read(most), r.headers.get("Content-Type", "")
    except urllib.error.HTTPError as e: return e.code, b"", ""
    except Exception as e: return 0, str(e)[:160].encode(), ""


def home(c): return "https://www.youtube.com/" + ("channel/" + c if re.match(r"UC[\w-]{22}$", c) else "@" + c)


def shorts(c, lang="id"):
    """Titles and views on the public Shorts page of a channel (the newest 48 or so)."""
    U = {"ribu": 1e3, "juta": 1e6, "miliar": 1e9, "thousand": 1e3, "million": 1e6, "billion": 1e9}; s, b, _ = page(f"{home(c)}/shorts?hl={lang}&gl={'ID' if lang == 'id' else 'US'}", lang); h = b.decode("utf-8", "replace"); L, seen = [], set()
    for m in re.finditer(r'"accessibilityText":"((?:[^"\\]|\\.)*?), ([\d.,]+)\s?(ribu|juta|miliar|thousand|million|billion)?\s*(?:x )?(?:kali )?(?:ditonton|penayangan|views?)[^"]*"(.{0,1500}?)"videoId":"([\w-]{11})"', h):
        if m[5] in seen: continue
        seen.add(m[5]); v = m[2].replace(".", "").replace(",", ".") if lang == "id" else m[2].replace(",", ""); L.append(dict(id=m[5], title=json.loads('"' + m[1] + '"'), views=int(float(v) * U.get(m[3] or "", 1))))
    return L


def longs(c, n=40, lang="id"):
    """Titles, views and length of the long videos of a channel (needs yt-dlp). The views come from the English page: yt-dlp reads "744 rb" as 744."""
    def ask(l):
        try: r = subprocess.run(["yt-dlp", "--flat-playlist", "-J", "--extractor-args", f"youtube:lang={l}", "--playlist-end", str(n), home(c) + "/videos"], capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=80); return json.loads(r.stdout)["entries"]
        except Exception: return []
    with ThreadPoolExecutor(2) as ex: E, O = [f.result() for f in [ex.submit(ask, "en"), ex.submit(ask, lang) if lang != "en" else ex.submit(list)]]
    T = {e["id"]: e.get("title") for e in O}; return [dict(id=e["id"], title=T.get(e["id"]) or e.get("title") or "", views=e.get("view_count") or 0, seconds=int(e.get("duration") or 0)) for e in E]


def measure(rows, lang):
    """How strong every pattern is on these pages: middle of (views / channel median) with and without it, and how many reach 3 times."""
    o = []
    for name, rx in PATTERNS[lang].items():
        a = [r["times"] for r in rows if re.search(rx, r["title"], re.I)]; b = [r["times"] for r in rows if not re.search(rx, r["title"], re.I)]
        if len(a) < 5 or len(b) < 5: continue
        big = lambda L: (sum(x >= 3 for x in L) + .5) / (len(L) + 1); ma, mb = statistics.median(a), statistics.median(b); o.append(dict(pattern=name, n=len(a), middle=round(ma, 2), without=round(mb, 2), reach3=round(big(a), 2), reach3_without=round(big(b), 2), power=round(math.sqrt(max(.05, ma) / max(.05, mb) * big(a) / big(b)) ** (len(a) / (len(a) + 8)), 2)))      # a handful of titles proves little: pulled towards 1
    return sorted(o, key=lambda x: -x["power"])


def board(lang="id", fmt="short", extra=()):
    """Reads the public pages, measures what breaks out, and keeps it in plans/topic_board.json."""
    C = {**CHANNELS[lang], **{c: c for c in extra}}; get = (lambda c: shorts(c, lang)) if fmt == "short" else (lambda c: longs(c, 40, lang))
    with ThreadPoolExecutor(6) as ex: got = dict(zip(C, ex.map(get, C)))
    rows, chan = [], []
    for c, L in got.items():
        v = [x["views"] for x in L if x["views"]]
        if len(v) < 3: chan.append(dict(channel=C[c], read=len(v))); continue
        m = statistics.median(v); chan.append(dict(channel=C[c], read=len(v), median=m)); rows += [dict(x, channel=C[c], times=round(x["views"] / m, 2)) for x in L if x["views"]]
    o = dict(at=time.strftime("%Y-%m-%d %H:%M"), lang=lang, format=fmt, channels=chan, patterns=measure(rows, lang), top=sorted(rows, key=lambda r: -r["views"])[:60], titles=sorted({r["title"] for r in rows}))
    D = load(BOARD, {}); D[f"{fmt}_{lang}"] = o; save(BOARD, D); return o


def titles_known(skip=None):
    """Every title that must not be copied or repeated: the boards, the own channel, the episodes, the old registry, and what was proposed in the last three weeks (not in the file 'skip'). [(title, where)]"""
    o = [(t, "kanal acuan") for b in load(BOARD, {}).values() for t in b.get("titles", [])]; o += [(v["title"], "kanalmu") for v in load(LESSONS, {}).get("videos", [])]
    for p in (ROOT / "episodes").glob("*/story.json"):
        try: o.append((json.loads(p.read_text(encoding="utf-8")).get("title", ""), "episodes/" + p.parent.name))
        except Exception: pass
    for x in (lambda r: r if isinstance(r, list) else [v for q in r.values() if isinstance(q, list) for v in q])(load(PLANS / "topic_history_registry.json", [])):
        if isinstance(x, dict) and x.get("title"): o.append((x["title"], "riwayat topik"))
    for p in PLANS.glob("ideas_*.json"):
        m = re.search(r"(\d{4})-(\d\d)-(\d\d)", p.name); age = (time.time() - time.mktime((*map(int, m.groups()), 12, 0, 0, 0, 0, -1))) / 86400 if m else 99
        if age > 21 or skip and p.resolve() == Path(skip).resolve(): continue
        try: L = json.loads(p.read_text(encoding="utf-8")); o += [(x.get("title", ""), "sudah diusulkan " + m[0]) for x in (L if isinstance(L, list) else L.get("ideas", []))]
        except Exception: pass
    return [(t, w) for t, w in o if t]


COMMON = set("yang dan di ke dari ini itu kenapa mengapa kok malah satu dua tiga semua tapi karena untuk dengan pakai saat pas lagi sudah udah belum nggak tidak ada bisa jadi the a an of to in on and why did this that how do does with for is was it his her shorts".split())
GROUP = {}
for _n, _l in enumerate(L for L in (H / "kamus.txt").read_text(encoding="utf-8").splitlines() if L and L[0] != "#"):
    for _w in _l.split(): GROUP.setdefault(_w, _n)
def root(w):
    """One spelling for the forms of an Indonesian verb: menutup, nutup, ditutup and tutup are the same."""
    for p, q in (("menge", ""), ("meng", ""), ("meny", "s"), ("mem", "p"), ("men", "t"), ("me", ""), ("nge", ""), ("ng", ""), ("ny", "s"), ("di", ""), ("ter", ""), ("ber", ""), ("ke", "")):
        r = w[len(p):]
        if w.startswith(p) and len(r) > 3: w = (q if r[0] in "aiueo" or p in ("meny", "ny") else "") + r; break
    w = next((w[:-len(x)] for x in ("kan", "an", "in", "i") if w.endswith(x) and len(w) - len(x) > 3), w); return {"m": "p", "n": "t"}[w[0]] + w[1:] if len(w) > 3 and w[0] in "mn" and w[1] in "aiueo" else w
def idea_of(w):
    """One number for a word and its translation: 'kaisar' and 'emperor' are the same."""
    w = stem(w)
    for a in ("", "ter", "ber", "di", "ke", "me", "men", "mem", "meng", "pe", "pen", "peng"):
        for b in ("", "s", "ed", "ped", "est", "gest", "ing", "kan", "an", "i"):
            x = w[len(a):len(w) - len(b)] if w.startswith(a) and w.endswith(b) else ""
            if len(x) > 2 and x in GROUP: return GROUP[x]
    r = root(re.sub(r"s$", "", w)); return GROUP.get(r, r)
def near(a, b):
    """How much two titles share, 0 to 1, counting only words that carry the subject, in Indonesian or English."""
    A, B = ({idea_of(w) for w in plain(t.replace("'s", "")).split() if w not in COMMON and stem(w) not in COMMON and len(w) > 2} for t in (a, b)); k = len(A & B); return k / min(len(A), len(B)) if min(len(A), len(B)) > 2 or k > 1 else 0.


# ---------------------------------------------------------------- sources that really exist
def pdf_text(b):
    """Text of a PDF, with pdftotext or pypdf; empty when this computer has neither."""
    with tempfile.TemporaryDirectory() as d:
        f = Path(d) / "x.pdf"; f.write_bytes(b)
        try: t = subprocess.run(["pdftotext", "-enc", "UTF-8", str(f), "-"], capture_output=True, timeout=40).stdout.decode("utf-8", "replace")
        except Exception: t = ""
    if t.strip(): return t
    try: import io, pypdf; return "\n".join(p.extract_text() or "" for p in pypdf.PdfReader(io.BytesIO(b)).pages)
    except Exception: return ""


def text_of(url, got=None):
    """The readable text of a web page or PDF."""
    s, b, _ = got or page(url, seconds=25)
    if s != 200: return ""
    if b[:5] == b"%PDF-": t = pdf_text(b)
    else: t = html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"(?s)<(script|style|noscript).*?</\1>", " ", b.decode("utf-8", "replace"))))
    return re.sub(r"[ \t\xa0]+", " ", re.sub(r"\s*\n\s*", "\n", t)).strip()


def opened(url, prove=()):
    """Opens one source: dict(ok, status, seen). ok False: the page does not exist; None: it exists or may exist, but a program is kept out."""
    s, b, k = page(url, seconds=25); low = re.sub(r"\s+", " ", text_of(url, (s, b, k)).lower())
    return dict(url=url, status=s, ok=True if s == 200 else False if s in (404, 410) or s == 0 and b"getaddrinfo" in b else None, read=len(low), seen=[w for w in prove if w.lower() in low])


def sources(L, prove=(), cache=True):
    """The same for several addresses, remembered for a week."""
    F = ROOT / "out/v19/sources.json"; D = load(F, {}) if cache else {}; now = time.time(); need = [u for u in L if not (u in D and now - D[u]["at"] < 6e5 and D[u]["ok"] and set(D[u].get("asked", [])) >= set(prove))]
    with ThreadPoolExecutor(6) as ex:
        for r in ex.map(lambda u: opened(u, prove), need): D[r["url"]] = {**r, "at": now, "asked": list(prove)}
    if cache and need: F.parent.mkdir(parents=True, exist_ok=True); F.write_text(json.dumps(D, indent=1), encoding="utf-8")
    return [D[u] for u in L]


# ---------------------------------------------------------------- the gate for ideas
NEED = dict(title="the title", fight="two things from the title that do not fit together, as a list of two", who="an ordinary person with a job", does="what this person does that looks wrong", against="a list of two or more people who are angry, laugh or forbid", lose="a list of two setbacks, the second worse than the first", clue="what is visible from the first second and turns out to be the answer", answer="why it was right", spoiler="a list of one to three words that would give the answer away", like="the same thing at home or on the street", end="the last line: the first line comes back reversed", place="where it happens", sources="a list of two or more addresses that you opened", prove="a list of words that must be on these pages")

NEED_LONG = dict(chapters="a list of four or more chapters, each {question, lose, answer}: a question, a setback and a small answer of its own")


def judge(x, lang="id", fmt="short", known=None, net=True):
    """One idea: (points 0-100, reasons to refuse, notes)."""
    no, notes = [], []; B = load(BOARD, {}).get(f"{fmt}_{lang}", {}); t = x.get("title", ""); known = titles_known() if known is None else known
    for k, why in {**NEED, **(NEED_LONG if fmt == "long" else {})}.items():
        if not x.get(k): no.append(f"'{k}' is missing: {why}")
    if no: return 0, no, notes
    F = [f for f in x["fight"]] if isinstance(x["fight"], list) else []
    if len(F) != 2 or not all(has(t, f) for f in F): no.append(f"both sides of the fight must be in the title: {F}")
    for w in x["spoiler"]:
        if has(t, w): no.append(f"the title gives the answer away ('{w}')")
    if EXPLAINS.search(t): no.append("the title explains. Nobody clicks an explanation: say who does what")
    if len(t) > 90: no.append(f"the title has {len(t)} characters, 90 at most")
    if len(x["against"]) < 2: no.append("one person against one is not enough: two or more people must be angry, laugh or forbid")
    if len(x["lose"]) < 2: no.append("give two setbacks: he loses, then he loses worse")
    if fmt == "long" and (len(x["chapters"]) < 4 or not all(isinstance(c, dict) and c.get("question") and c.get("lose") and c.get("answer") for c in x["chapters"])): no.append("chapters: " + NEED_LONG["chapters"])
    q = max(((near(t, k), k, w) for k, w in known if k != t or w.startswith("kanal")), default=(0, "", ""))
    if q[0] >= .67: no.append(f"too close to '{q[1]}' ({q[2]}). Take the pattern, never the story")
    elif q[0] >= .5: notes.append(f"near '{q[1]}' ({q[2]})")
    P = {p["pattern"]: p for p in B.get("patterns", [])}; pts = 0; hit = []
    for name, rx in PATTERNS[lang].items():
        if re.search(rx, t, re.I): z = P.get(name, {}).get("power", 1.); pts += max(-12, min(22, 12 * math.log2(max(.3, z)))); hit.append(f"{name} ({z:.1f}x)")
    pts = max(0, min(40, pts)); notes.append("patterns: " + (", ".join(hit) or "none of the strong ones"))
    import story as S; thing = [w for w in plain(t).split() if w in S.NOUNS or stem(w) in S.NOUNS]; pts += 12 * bool(thing); notes.append("a thing everybody knows: " + (", ".join(dict.fromkeys(thing)) if thing else "none in the title"))
    risk = re.search(PATTERNS["id"]["nyawa, uang, atau waktu dipertaruhkan"] + r"|die|dead|life|late|fired|lost|money|drown|burn|crash|broke", " ".join([x["does"], *x["lose"]]).lower()); pts += 12 * bool(risk); risk or notes.append("nothing big is at stake: a life, money, a job or lost time")
    pts += 6 * (len(x["against"]) >= 3) + 6 * (len(x["like"]) > 12) + 4 * (len(x["clue"]) > 6)
    if net:
        R = sources(x["sources"], x["prove"]); dom = {re.sub(r"^https?://(www\.)?", "", r["url"]).split("/")[0] for r in R if r["ok"] is not False}
        for r in R:
            if r["ok"] is False: no.append(f"this source does not exist ({r['status'] or 'no such website'}): {r['url']}")
            elif r["ok"] is None: notes.append(f"a program is not let in ({r['status']}), open it yourself: {r['url']}")
        good = [r for r in R if len(r["seen"]) >= max(1, math.ceil(len(x["prove"]) / 2))]; pts += 20 if len(good) > 1 else 12 if good else 0
        if len(dom) < 2: no.append("two different websites are needed")
        if not good: no.append(f"none of the pages contains the words that prove it ({', '.join(x['prove'])}): either the source or the story is wrong")
    return round(min(100, pts)), no, notes


# ---------------------------------------------------------------- the rules of a story that is watched to the end
def clock(s, slug=""):
    """Seconds at which every line starts, and the end: from the recorded voice when it fits, otherwise estimated."""
    n = [len(words(l["text"])) for l in s["lines"]]; p = ROOT / "episodes" / slug / "audio/words.json" if slug else None
    if p and p.exists():
        W = json.loads(p.read_text(encoding="utf-8"))
        if len(W) == sum(n): i = 0; o = []; [(o.append(W[i]["a"]), i := i + k) for k in n]; return [*o, W[-1]["b"]], True
    r = RATE.get(s.get("lang"), 2.9); o = [0.]; [o.append(o[-1] + k / r + .12) for k in n]; return o, False


def keep(s, e, w, slug=""):
    """e: must be fixed; w: a note."""
    import story as S; L = s["lines"]; T, real = clock(s, slug); D = T[-1]; fmt, lang = s.get("format", "short"), s.get("lang", "id"); B = [str(l.get("beat") or "").split("+") for l in L]; short = fmt == "short"; y = s["youtube"]; title = (y.get("titles") or [s["title"]])[0]; sec = lambda i: f"{T[i]:.0f} s"; pc = lambda i: T[i] / D
    bad = [i for i, b in enumerate(B) if not set(b) <= set(BEATS)]
    if bad: return e(f"lines {', '.join(map(str, bad[:12]))}: 'beat' is missing or unknown. Every line has one job, or two joined by + (answer+like): " + "; ".join(f"{k} = {v}" for k, v in BEATS.items()))
    at = lambda *k: [i for i, b in enumerate(B) if set(b) & set(k)]; ans = (at("answer") or [None])[0]; lo, hi, mid = LENGTH[fmt, lang]
    if not lo * .97 <= D <= hi * 1.05: w(f"about {D:.0f} s. The strong {'Shorts' if short else 'long videos'} in this language last {lo} to {hi} s (middle {mid})")
    # the first second: inside the quarrel, never an introduction
    if not set(B[0]) & {"act", "doubt"}: e("lines[0]: start inside the scene. Its beat is 'act' (somebody does the strange thing) or 'doubt' (somebody shouts at him)")
    if short and lang == "id" and L[0]["who"] == "Narrator": w("lines[0] is spoken by the narrator. The Indonesian Shorts with 6 to 9 million views open with a shouted line of somebody in the scene")
    # seconds 5 to 15: here the flops lost half of their viewers
    win = [i for i in range(len(L)) if 4.5 <= T[i] < 15.5]; go = [i for i in win if set(B[i]) & MOVES]
    if len(go) < 2: e(f"seconds 5 to 15 decide. Lines {win} start there, but only {len(go)} of them move the story (beat act, doubt, lose, turn or test). Let two things happen; explain nothing")
    back = at("back")
    if len(back) > 2 or any(T[i] > 22 for i in back): e("beat 'back' (who and where): at most two lines, all before second 20")
    for i in range(len(L) - 2):
        if not any(set(B[j]) & (MOVES | {"ask", "proof"}) for j in (i, i + 1, i + 2)) and i < (ans or 99): e(f"lines {i} to {i + 2} only explain: the story stands still. Put something that happens between them"); break
    # never backwards, one thing at a time
    for i, l in enumerate(L):
        m = BACKWARDS.search(l["text"])
        if m and (ans is None or i < ans): e(f"lines[{i}]: '{m[0].strip()}' takes the story back in time. Tell only what happens next; what came before goes into half a sentence or is left out")
        if T[i] < 15 and YEAR.search(l["text"]): e(f"lines[{i}]: no year in the first 15 seconds. Put it into the description")
    early = [x for i, l in enumerate(L) if T[i] < 15 for j, x in enumerate(words(l["text"])) if j and re.match(r"[A-Z][a-z]{2,}", x.strip("\"'“”(")) and not re.search(r"[.!?…\"”]$", words(l["text"])[j - 1]) and not re.match(r"(?:Pak|Bu|Mas|Mbak|Bang|Jadi|Tapi|Allah|Mr|Mrs)\b", x)]; names = list(dict.fromkeys(stem(x) for x in early))
    if len(names) > 2: e(f"{len(names)} names in the first 15 seconds ({', '.join(names)}). One is enough: call the others by their job")
    # he loses, then he loses worse
    lose = at("lose"); before = [i for i in lose if ans is None or i < ans]; push = [i for i in at("doubt", "lose") if ans is None or i < ans]; need = 4 if D > 75 else 3
    if len(before) < 2 or pc(before[-1]) < .30: e(f"two setbacks before the answer: he loses, then he loses worse, the second one after a third of the film. Now: {[(i, sec(i)) for i in before] or 'none'} (beat 'lose')")
    if len(push) < need: e(f"only {len(push)} lines of people or things against him (beat doubt or lose) before the answer; {need} are needed. One person after another, each with a reason")
    # the answer is held back
    a, b = (.52, .86) if short else (.60, .97)
    if ans is None: e("no line has the beat 'answer': why was he right?")
    elif not a <= pc(ans) <= b: e(f"the answer starts at {sec(ans)} of {D:.0f} ({pc(ans):.0%}). Hold it back until {a:.0%} to {b:.0%}: the strong Shorts open it at 60 to 70 %")
    sp = s.get("spoiler") or []
    if not 1 <= len(sp) <= 4: e("spoiler: a list of one to four words that give the answer away. They may not be heard, read or shown in the title before the answer")
    for x in sp:
        h = [i for i, l in enumerate(L) if (ans is None or i < ans) and has(l["text"], x)]
        if h: e(f"lines {h} already say '{x}', which gives the answer away")
        for where, t in [(f"titles[{i}]", t) for i, t in enumerate(y.get("titles", []))] + [("thumbnail.text", y.get("thumbnail", {}).get("text", ""))]:
            if has(t, x): e(f"youtube.{where} says '{x}', which gives the answer away")
    if not at("like"): e("no line has the beat 'like': compare the answer with something from a kitchen, a bathroom or the street (a bath plug, an umbrella, an egg)")
    see = lambda q: S.visible(s, q) | {q.get("place"), s["places"].get(q.get("place"), {}).get("kind")}; c = s.get("clue")
    if not c: e("clue: the name of a thing, a person or a place that is visible in the first 10 seconds and turns out to be the answer")
    else:
        if not any(c in see(q) for i, l in enumerate(L) if T[i] < 10 for q in l.get("shots", [])): e(f"clue '{c}' is not visible in the first 10 seconds. The viewer must be able to say: it was there all the time")
        if ans is not None and not any(c in see(q) for i, l in enumerate(L) if i >= ans for q in l.get("shots", [])): e(f"clue '{c}' must be seen again when the answer is told")
    # the end
    if "end" not in B[-1]: e("the last line has the beat 'end': the first line or the mockery comes back reversed, so that the film can start again")
    if ans is not None and len(L) - 1 - ans > (9 if short else 14): w(f"{len(L) - 1 - ans} lines after the answer. People leave when they know it: question, proof, end")
    if not at("ask") and D > 75: w("no line has the beat 'ask': let somebody ask what every viewer asks now (why did he not put up a sign?)")
    say = sum(len(words(l["text"])) for l in L if l["who"] != "Narrator") / max(1, sum(len(words(l["text"])) for l in L))
    if short and lang == "id" and say < .35: w(f"{say:.0%} of the words are spoken by people in the scene. In the Indonesian Shorts with 6 to 9 million views it is more than half: let them quarrel, the narrator only connects")
    for i, l in enumerate(L):
        n = len(words(l["text"])); f = [q.get("from_word", 0) for q in l.get("shots", [])] + [n]; v = (T[i + 1] - T[i]) / max(1, n)
        for j in range(len(f) - 1):
            k = (f[j + 1] - f[j]) * v
            if k > (3.6 if short else 6.5): (e if T[i] < 15 else w)(f"lines[{i}].shots[{j}] stays for about {k:.1f} s. Change the picture every 1.3 to {3 if short else 5} s")
    if not short:
        ch = y.get("chapters") or []
        if len(ch) < 3: e("youtube.chapters: at least three, each {title, line}")
        g = [T[i] for i in at("hook", "lose", "test", "answer")]; gap = max((y_ - x_ for x_, y_ in zip([0, *g], [*g, D])), default=D)
        if gap > 75: e(f"{gap:.0f} s without a new question, setback or answer. In a long film something must turn at least every 75 s (beats hook, lose, test, answer)")
        if len(at("hook")) < max(1, len(ch) - 1): e("every chapter but the last ends with the beat 'hook': it opens the next question before the viewer can leave")
    packaging(s, e, w, title, short, see, slug)


def packaging(s, e, w, title, short, see, slug=""):
    """Title and first picture belong together: the picture proves at once what the title promised."""
    import story as S; y = s["youtube"]; F = y.get("fight") or []
    if len(F) != 2: e("youtube.fight: the two things in the title that do not fit together, for example [\"sirene\", \"palang\"]. Write title and first picture before the story")
    else:
        m = [f for f in F if not has(title, f)]
        if m: e(f"youtube.titles[0] must contain both sides of the fight; missing: {', '.join(m)}")
    if EXPLAINS.search(title): e("youtube.titles[0] explains something. Say who does what, and who is against it")
    first = (s["lines"][0].get("shots") or [{}])[0]; th = y.get("thumbnail", {}); q = th.get("shot")
    if q:
        A, B = s["places"].get(first.get("place"), {}).get("kind"), s["places"].get(q.get("place"), {}).get("kind"); on = S.lst(q.get("cam", {}).get("on")); lost = [k for k in on if k not in S.visible(s, first)]
        if A != B: e(f"thumbnail and first picture must be the same scene, or the click is wasted: the thumbnail is in '{B}', the film starts in '{A}'. Start the film there, or leave thumbnail.shot out (then the first picture is the thumbnail)")
        elif lost: e(f"the thumbnail shows {', '.join(lost)}, but the first picture of the film does not. Show the same person and thing at once")
    elif th.get("line"): w("thumbnail.line is not 0. The film should start with the picture of the thumbnail")
    f = [d.get("feel", v.get("feel")) for v in first.get("put", {}).values() for d in S.beats(v)]
    if not any(x in ("fear", "angry", "surprised", "mocking", "panic", "cry", "pain", "tense", "excited", "laugh", "sad", "disgust") for x in f): e("the first picture needs a strong face: fear, angry, surprised, mocking, pain or laugh")
    last = [h for h in S.used()["episodes"] if h.get("form") and h["slug"] != slug][-4:]; me = form(s); same = [h["slug"] for h in last if sum(a == b for a, b in zip(h["form"], me)) >= 5]
    if same: e(f"this film is built exactly like {same[-1]} (opening, order of beats, first camera, music, ending, voice). YouTube judges a channel as a whole: change at least two of them")


def form(s):
    """How a film is built, so that the next one is not made from the same mould."""
    L = s["lines"]; q = (L[0].get("shots") or [{}])[0]; B = [str(l.get("beat") or "-") for l in L]; return [L[0]["who"] == "Narrator", "".join(b[0] for i, b in enumerate(B) if not i or b != B[i - 1])[:14], q.get("cam", {}).get("type"), s.get("music") or "auto", L[-1]["who"] == "Narrator", s["places"].get(q.get("place"), {}).get("kind")]


# ---------------------------------------------------------------- lessons from the own channel
COLS = dict(title=r"judul video|video title", stayed=r"tetap menonton|stayed to watch|viewed \(vs", apv=r"persentase rata-rata|rata-rata persentase|average percentage", views=r"^penayangan$|^views$", ctr=r"rasio klik|click-through", id=r"^konten$|^content$")


def number(x, whole=False):
    """A number as YouTube Studio writes it, in either language: 1.234 or 1,234 views are 1234, while 83.12 and 83,12 percent are 83.12."""
    x = re.sub(r"[^\d.,]", "", x or ""); k = max(x.rfind("."), x.rfind(","))
    if not re.search(r"\d", x): return None
    if whole and re.fullmatch(r"\d{1,3}([.,]\d{3})+", x) or k >= 0 and x.count(x[k]) > 1 or k < 0: return float(re.sub(r"[.,]", "", x))
    return float((re.sub(r"[.,]", "", x[:k]) or "0") + "." + (x[k + 1:] or "0"))


def studio_csv(p):
    """Reads the table that YouTube Studio exports (Analytics, advanced mode, download as .csv); Indonesian or English."""
    import csv
    with open(p, encoding="utf-8-sig", newline="") as f: R = list(csv.reader(f))
    h = R[0]; C = {k: next((i for i, x in enumerate(h) if re.search(rx, x.strip(), re.I)), None) for k, rx in COLS.items()}
    if C["title"] is None: raise ValueError("no column with the video titles. Export the table of the tab 'Konten' (Content)")
    return [{k: (r[i] if k in ("title", "id") else number(r[i], k == "views")) for k, i in C.items() if i is not None and i < len(r)} for r in R[1:] if len(r) > C["title"] and r[C["title"]].strip()]


def learn(channel=None, csv_path=None, mark=None):
    """What the own channel shows, and the one thing to change next."""
    M = load(MINE, {}); c = channel or M.get("channel")
    if channel: save(MINE, {**M, "channel": channel})
    D = load(LESSONS, {"videos": [], "marks": {}}); old = {v["id"]: v for v in D["videos"]}; now = []
    if c:
        for fmt, L in (("short", shorts(c, "id")), ("long", longs(c, 30))): now += [{**old.get(x["id"], {}), **x, "format": fmt} for x in L]
    D["videos"] = now or D["videos"]; seen = {v["id"] for v in D["videos"]}; D["videos"] += [v for i, v in old.items() if i not in seen and now]
    if csv_path:
        for r in studio_csv(csv_path):
            v = next((v for v in D["videos"] if v["id"] == r.get("id") or plain(v["title"]) == plain(r["title"])), None)
            if v: v.update({k: r[k] for k in ("stayed", "apv", "ctr") if r.get(k)})
    if mark: key, vals = mark; v = next((v for v in D["videos"] if v["id"] == key or near(v["title"], key) >= .99 or plain(key) in plain(v["title"])), None); v and v.update({k: x for k, x in vals.items() if x is not None}); D["marks"][key] = vals
    D["at"] = time.strftime("%Y-%m-%d %H:%M"); D["advice"] = advise(D["videos"]); save(LESSONS, D); return D


def advise(V, lang="id"):
    """[{data, change, format}]: what the numbers say and what to change. The first one of a format is the change for its next video."""
    S = [v for v in V if v["format"] == "short"]; P = [v for v in V if v["format"] == "long"]; o = []; f = [v for v in S if v.get("s15") or v.get("apv") or v.get("stayed")]
    if f:
        mid = lambda k: statistics.median([v[k] for v in f if v.get(k)]) if any(v.get(k) for v in f) else None; s15, apv, st = mid("s15"), mid("apv"), mid("stayed")
        if s15 and s15 < 70: o.append((f"di detik 15 tinggal {s15:.0f} % penonton (video yang meledak di kanal pembanding: 85 %, yang gagal: 54 %)", "detik 5 sampai 15: dua kejadian baru, tanpa penjelasan, tanpa mundur ke masa lalu, satu nama saja"))
        if apv and apv < 74: o.append((f"rata-rata ditonton {apv:.0f} % (yang meledak di kanal pembanding: 74 % atau lebih, yang gagal: 66 % atau kurang)", "tahan jawabannya sampai 60-70 %, dan buat tokohnya kalah dua kali sebelum itu"))
        if st and st < 65: o.append((f"{st:.0f} % memilih menonton, sisanya menggeser", "gambar pertama: wajah kuat dan kejadian yang kelihatan salah, sudah berlangsung sejak bingkai pertama"))
    B = load(BOARD, {}).get(f"short_{lang}", {}).get("patterns", []); top = next((p for p in B if p["power"] > 1.3), None)
    if S and top:
        n = sum(bool(re.search(PATTERNS[lang][top["pattern"]], v["title"], re.I)) for v in S[:20]); k = min(20, len(S))
        if n < k * .4: o.append((f"{n} dari {k} judul terakhirmu memakai pola terkuat saat ini: {top['pattern']} ({top['middle']}x tengah kanal, tanpa itu {top['without']}x)", f"judul dan cerita berikutnya memakai pola itu: {top['pattern']}"))
    o = [(*x, "short") for x in o]; B = load(BOARD, {}).get(f"long_{lang}", {}).get("patterns", []); best = [p for p in B if p["power"] > 1.3]
    if P and best:
        n = sum(any(re.search(PATTERNS[lang][p["pattern"]], v["title"], re.I) for p in best[:3]) for v in P[:20]); o.append((f"{n} dari {min(20, len(P))} judul panjangmu memakai salah satu dari tiga pola terkuat video panjang", "judul panjang berikutnya: " + "; ".join(p["pattern"] for p in best[:3]), "long"))
    if not f: o.append(("belum ada angka retensi, jadi penyebab pastinya belum bisa dibaca", "ekspor tabel dari YouTube Studio (Analytics, Mode lanjutan, unduh CSV), lalu: python studio.py learn --csv <file>", "short"))
    return [dict(data=a, change=b, format=c) for a, b, c in o]
