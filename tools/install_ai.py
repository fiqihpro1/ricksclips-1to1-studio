"""Puts the rules, skills and automations of this studio into the AI tools of this computer: Antigravity and Claude.

  python studio.py install          write everything (the originals are kept in out/ai_backup_<time>)
  python studio.py install --dry    only say what would change

One source for everybody: docs/PENONTON_BERTAHAN.md (people click and stay), autopilot-plugin/rules/AGENTS.md (the studio)
and autopilot-plugin/automations/*.md (the scheduled tasks). Nothing else on the computer is touched. Antigravity starts a
new automation switched off: only the owner can switch it on."""
import json, re, shutil, time
from pathlib import Path
from urllib.parse import quote
ROOT = Path(__file__).resolve().parents[1]; HOME = Path.home(); G = HOME / ".gemini/config"; C = HOME / ".claude"; PLUG = ROOT / "autopilot-plugin"
GENERAL = ("Aturan supaya orang mengeklik lalu menonton sampai habis, untuk SEMUA video: Short dan panjang, bahasa Indonesia dan Inggris, gaya dan alat apa pun (3D, kartun, stickman, diorama, dokumenter, wawancara, video AI). "
           "Pakai SEBELUM menulis ide, judul, naskah, hook, thumbnail, storyboard, atau prompt video, dan saat menilai video yang sudah terbit.")
STUDIO = ("Membuat video animasi 3D gaya @RicksClips3000, @SegmentZero, dan @BackwardsBrillianceTV (Short 9:16 dan panjang 16:9) dengan RicksClips Studio v19. Pakai untuk perintah ricksclips id/en, ricksclips long id/en, bikin short, viral short id, ricks clips, "
          "segmentzero, backwards brilliance, what-if style, paper cutout, atau analisis channel.")
ROUTERS = {"ricks-clips-auto": "Meneruskan perintah ricks clips, ricks clips sejarah, ricks clips unik, buatkan short ricks clips, gaya ricks clips, segmentzero, dan backwards brilliance ke RicksClips Studio v19.",
           "claude-3d-animated-shorts": "Meneruskan permintaan video pendek animasi 3D gaya RicksClips, SegmentZero, dan BackwardsBrilliance ke RicksClips Studio v19."}


def skill(name, about, body): return f"---\nname: {name}\ndescription: >-\n  {about}\n---\n\n{body.strip()}\n"
def text(p): return p.read_text(encoding="utf-8").replace("\r\n", "\n")
def section(): return re.search(r"## Studio v19: one command for every AI.*?(?=\n#{2,3} |\nWhenever |\nAll triggers )", text(PLUG / "rules/AGENTS.md"), re.S)[0]


def general():
    """The rules for every kind of video, with the commands that check them."""
    return text(ROOT / "docs/PENONTON_BERTAHAN.md") + f"""
## Perintah yang membantu

Folder studio: `{ROOT}`. Jalankan dari sana; berlaku juga untuk video yang dibuat dengan alat lain.

- `python studio.py topics --lang id --format short` : pola judul yang meledak hari ini (`--lang en`, `--format long`)
- `python studio.py ideas <berkas.json>` : memberi nilai pada ide, menolak tiruan, judul lemah, dan sumber yang tidak ada
- `python studio.py read <alamat> --find <kata>` : membaca sebuah halaman untuk memeriksa sumber
- `python studio.py learn` : angka kanal sendiri dan satu hal yang diubah

Kalau petunjuk lain bertentangan dengan dokumen ini (misalnya "38 sampai 54 detik", "suka di atas 4 %", "judul paling banyak 40 karakter", "jangan pakai Kenapa", "jangan pakai tagar"), dokumen ini yang berlaku: aturan lama itu sudah diuji dan tidak terbukti.
"""


def studio():
    s = section().replace("1. Run `python studio.py doctor`", f"Work in the folder `{ROOT}` (run every command there).\n\n1. Run `python studio.py doctor`", 1); return "# RicksClips Studio v19\n\n" + s.split("\n", 1)[1].strip() + "\n\nJawab pengguna dalam bahasa yang mereka pakai. `what-if style`, `paper cutout` dan `analisis channel`: lihat `AGENTS.md` di folder itu."


def automation(p, zone="Asia/Jakarta"):
    """One scheduled task of Antigravity from its text file."""
    head, body = text(p).split("\n---\n", 1); H = {k.strip(): v.strip() for k, _, v in (x.partition(":") for x in head.splitlines())}; repo = ROOT.as_posix()
    return dict(builtin="schedule", args=[f"CRON_TZ={zone} {H['when']}", "agentapi", "new-conversation", *([f"--model={H['model']}"] if H.get("model") else []), "--", body.strip().replace("{REPO}", str(ROOT))], restart_policy="always", display_name=H["name"], description=H["about"],
                agent_permissions=dict(workspace_uris=["file:///" + quote(repo.lstrip("/"), safe="/:")], access_grants=["command(python)", "command(yt-dlp)", f"read_file({repo})", f"write_file({repo}/plans)"]))


def plan():
    """{file: new text} for the tools that exist here."""
    o = {}
    if G.exists():
        r = G / "plugins/ricksclips-1to1-autopilot"; o[r / "plugin.json"] = text(PLUG / "plugin.json"); o[r / "rules/AGENTS.md"] = text(PLUG / "rules/AGENTS.md").replace("1. Run `python studio.py doctor`", f"Work in the folder `{ROOT}` (run every command there).\n\n1. Run `python studio.py doctor`", 1)
        o[G / "skills/ricksclips3000-3d-shorts/SKILL.md"] = skill("ricksclips3000-3d-shorts", STUDIO, studio()); o[G / "skills/penonton-bertahan/SKILL.md"] = skill("penonton-bertahan", GENERAL, general())
        for n, d in ROUTERS.items():
            if (G / "skills" / n).exists(): o[G / "skills" / n / "SKILL.md"] = skill(n, d, studio())
        for p in sorted((PLUG / "automations").glob("*.md")):
            f = G / "sidecars" / p.stem / "sidecar.json"; old = json.loads(text(f)) if f.exists() else {}; z = re.match(r"CRON_TZ=(\S+)", (old.get("args") or [""])[0]); o[f] = json.dumps({**old, **automation(p, z[1] if z else "Asia/Jakarta")}, indent=2, ensure_ascii=False) + "\n"
    if C.exists(): o[C / "skills/ricksclips3000-3d-shorts/SKILL.md"] = skill("ricksclips3000-3d-shorts", STUDIO, studio()); o[C / "skills/penonton-bertahan/SKILL.md"] = skill("penonton-bertahan", GENERAL, general())
    return o


def install(dry=False, only=None):
    P = {p: t for p, t in plan().items() if not only or only in p.as_posix()}; B = ROOT / "out" / time.strftime("ai_backup_%Y-%m-%d_%H%M%S"); new = []
    if not P: print("Neither Antigravity (~/.gemini/config) nor Claude (~/.claude) was found on this computer. Other tools read AGENTS.md in this folder by themselves."); return
    for p, t in P.items():
        old = text(p) if p.exists() else None; say = "same   " if old == t else "change " if old is not None else "new    "; print(say, "~/" + p.relative_to(HOME).as_posix())
        if old == t or dry: continue
        if old is not None: b = B / p.relative_to(HOME); b.parent.mkdir(parents=True, exist_ok=True); shutil.copy2(p, b)
        elif p.name == "sidecar.json": new.append(json.loads(t)["display_name"])
        p.parent.mkdir(parents=True, exist_ok=True); p.write_text(t, encoding="utf-8", newline="\n")
    if B.exists(): print("originals:", B.relative_to(ROOT).as_posix())
    if new: print("Switched off until you switch them on in Antigravity (Automations):", ", ".join(new))
