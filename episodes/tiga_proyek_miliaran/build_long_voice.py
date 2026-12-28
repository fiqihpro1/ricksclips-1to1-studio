#!/usr/bin/env python3
"""
Chapter-by-chapter Gemini 2.5 Multi-Speaker TTS builder for YouTube Long episodes.
Prevents single-call audio truncation, accent drift, and timeout errors on 8-12 min scripts.
Produces:
  - script.txt (unified clean script for check_script_glist.py)
  - audio/vo_raw.mp3 (stitched chapter audio, 48kHz mono presence EQ)
  - audio/voice.wav (processed via voice_prep.py at target wps & -18 LUFS)
  - audio/words.json (exact script tokens aligned to Whisper timestamps)
  - audio/chapters_meta.json (verified chapter start/end seconds & frames)
"""
from __future__ import annotations

import json
import subprocess
import sys
import time
from pathlib import Path

STUDIO = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(STUDIO / "tools"))

from make_voice import align_words_to_script, strip_tags, synthesize_gemini_direct

EP_DIR = Path(__file__).resolve().parent
CH_DIR = EP_DIR / "chapters"
AUDIO_DIR = EP_DIR / "audio"
CH_AUDIO = AUDIO_DIR / "chapters"

CHAPTER_META = [
    ("ch0_hook.txt", "Gedung 4 Triliun Lelehin Mobil", "Fenrir", "panik, kesal, dan kaget banget melihat mobilnya meleleh"),
    ("ch1_walkie_talkie.txt", "Efek Kaca Pembesar London", "Fenrir", "santai lalu mendadak syok melotot melihat spion meleleh"),
    ("ch2_tacoma_narrows.txt", "Jembatan 1940 Kalah Angin", "Charon", "heran, dramatis, dan agak takut sambil pegangan di dalam mobil"),
    ("ch3_jalan_musik.txt", "Jalan Musik Bikin Warga Stres", "Orus", "ngantuk berat, emosi tinggi, dan frustrasi gara-gara berisik subuh"),
    ("ch4_millennium_bridge.txt", "Jembatan London Tutup Tiga Hari", "Fenrir", "bingung, pusing, dan panik ketawa saat lantai goyang"),
    ("ch5_outro.txt", "Pola Sama Tiga Blunder", "Fenrir", "tenang"),
]


def wav_dur(path: Path) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(path)],
        text=True,
    ).strip()
    return float(out)


def main() -> None:
    CH_AUDIO.mkdir(parents=True, exist_ok=True)
    # 1. Build unified script.txt
    unified_lines: list[str] = []
    for fname, *_ in CHAPTER_META:
        txt = (CH_DIR / fname).read_text(encoding="utf-8").strip()
        unified_lines.append(txt)
    (EP_DIR / "script.txt").write_text("\n\n".join(unified_lines) + "\n", encoding="utf-8")

    # 2. Generate Gemini 2.5 TTS per chapter (cached — skips if wav already built)
    chunk_wavs: list[Path] = []
    chapters_out = []
    t_cursor = 0.0
    gap_s = 0.22
    # Create tiny silence separator
    sil_wav = CH_AUDIO / "_gap.wav"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", str(gap_s), str(sil_wav)],
        check=True,
    )

    for idx, (fname, title, char_voice, char_dir) in enumerate(CHAPTER_META):
        src_txt = (CH_DIR / fname).read_text(encoding="utf-8").strip()
        out_mp3 = CH_AUDIO / f"{Path(fname).stem}.mp3"
        out_wav = CH_AUDIO / f"{Path(fname).stem}.wav"
        work_dir = CH_AUDIO / f"_tmp_{idx}"
        work_dir.mkdir(exist_ok=True)

        if not out_wav.exists() or out_wav.stat().st_size < 10000:
            for attempt in range(1, 4):
                try:
                    print(f"[{idx+1}/{len(CHAPTER_META)}] Generating TTS for {fname} (char_voice={char_voice}, attempt={attempt})...")
                    try:
                        synthesize_gemini_direct(src_txt, out_mp3, work_dir, "id", "Puck", char_voice, char_dir)
                    except Exception as g_exc:
                        if "429" in str(g_exc) or "RESOURCE_EXHAUSTED" in str(g_exc):
                            # Try gemini-2.5-pro-preview-tts (separate quota pool) before edge-tts fallback
                            import asyncio, base64
                            from google import genai
                            from google.genai import types
                            from make_voice import VOICE_PRESENCE_EQ, decode_audio_bytes_to_wav, load_gemini_api_key, run_edge_tts
                            try:
                                print("  flash-tts 429 -> trying gemini-2.5-pro-preview-tts...")
                                api_key = load_gemini_api_key()
                                client = genai.Client(api_key=api_key, http_options=types.HttpOptions(api_version="v1beta"))
                                clean_body = strip_tags(src_txt)
                                note_id = "Ucapkan narasi berikut dalam Bahasa Indonesia santai, lincah, tajam seperti pendongeng animasi @RicksClips3000:\n"
                                resp = client.models.generate_content(
                                    model="gemini-2.5-pro-preview-tts",
                                    contents=f"{note_id}{clean_body}",
                                    config=types.GenerateContentConfig(
                                        response_modalities=["AUDIO"],
                                        speech_config=types.SpeechConfig(
                                            voice_config=types.VoiceConfig(
                                                prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name="Puck")
                                            )
                                        ),
                                    ),
                                )
                                buf = bytearray()
                                mime = ""
                                for part in resp.candidates[0].content.parts:
                                    inline = getattr(part, "inline_data", None)
                                    if inline and getattr(inline, "data", None):
                                        d = base64.b64decode(inline.data) if isinstance(inline.data, str) else inline.data
                                        buf.extend(d)
                                        if not mime and getattr(inline, "mime_type", None):
                                            mime = str(inline.mime_type)
                                tmp_w = work_dir / "_gemini_pro_raw.wav"
                                decode_audio_bytes_to_wav(bytes(buf), mime, tmp_w)
                                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp_w), "-af", VOICE_PRESENCE_EQ, "-b:a", "192k", str(out_mp3)], check=True)
                                print("  Gemini 2.5 PRO TTS OK!")
                            except Exception as p_exc:
                                print(f"  pro-tts unavailable ({p_exc}) -> edge-tts fallback (id-ID-ArdiNeural) for {fname}")
                                tmp_e = work_dir / "_edge_raw.mp3"
                                asyncio.run(run_edge_tts(strip_tags(src_txt), tmp_e, "id-ID-ArdiNeural", rate="+6%"))
                                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp_e), "-af", VOICE_PRESENCE_EQ, "-b:a", "192k", str(out_mp3)], check=True)
                        else:
                            raise
                    # Mild silence trim at start/end so chapter joins stay tight
                    subprocess.run(
                        [
                            "ffmpeg", "-v", "error", "-y", "-i", str(out_mp3),
                            "-af", "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.08,areverse",
                            "-ar", "48000", "-ac", "1", str(out_wav),
                        ],
                        check=True,
                    )
                    break
                except Exception as exc:
                    print(f"  WARN attempt {attempt} failed: {exc}")
                    if attempt == 3:
                        raise
                    time.sleep(5 * attempt)
        else:
            print(f"[{idx+1}/{len(CHAPTER_META)}] Reusing cached {out_wav.name}")

        dur = wav_dur(out_wav)
        clean_ch_txt = strip_tags(src_txt)
        word_count = len(clean_ch_txt.split())
        print(f"  -> {fname}: {dur:.2f}s ({word_count}w, {word_count/max(0.1,dur):.2f} wps raw)")
        chapters_out.append({
            "id": Path(fname).stem,
            "title": title,
            "raw_start_s": round(t_cursor, 3),
            "raw_dur_s": round(dur, 3),
            "word_count": word_count,
        })
        t_cursor += dur + (gap_s if idx < len(CHAPTER_META) - 1 else 0.0)
        chunk_wavs.append(out_wav)

    # 3. Concatenate chapters into vo_raw.mp3
    concat_list = CH_AUDIO / "concat.txt"
    lines = []
    for i, w in enumerate(chunk_wavs):
        lines.append(f"file '{w.as_posix()}'")
        if i < len(chunk_wavs) - 1:
            lines.append(f"file '{sil_wav.as_posix()}'")
    concat_list.write_text("\n".join(lines) + "\n", encoding="utf-8")

    raw_mp3 = AUDIO_DIR / "vo_raw.mp3"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list), "-ar", "48000", "-ac", "1", "-b:a", "192k", str(raw_mp3)],
        check=True,
    )
    total_raw = wav_dur(raw_mp3)
    print(f"Stitched raw VO -> {raw_mp3} ({total_raw:.2f}s = {total_raw/60:.2f}m)")

    # 4. Run voice_prep.py (RTX 4050 CUDA Whisper + tight pause trim + -18 LUFS)
    clean_txt = strip_tags((EP_DIR / "script.txt").read_text(encoding="utf-8"))
    clean_file = AUDIO_DIR / "_clean_script.txt"
    clean_file.write_text(clean_txt, encoding="utf-8")

    voice_wav = AUDIO_DIR / "voice.wav"
    words_json = AUDIO_DIR / "words.json"
    # Aim ~3.35-3.45 wps for YouTube Long clarity (still brisk, clears >8:15 comfortably!)
    cmd = [
        sys.executable, "-u", str(STUDIO / "audio" / "voice_prep.py"),
        str(raw_mp3),
        "--out", str(voice_wav),
        "--lang", "id",
        "--text", str(clean_file),
        "--wps", "3.42",
        "--cut", "0.26",
        "--hold", "0.20",
        "--hold-long", "0.34",
        "--model", "small",
        "--words-out", str(words_json),
    ]
    print("Running voice_prep.py (Whisper CUDA alignment + loudness)...")
    subprocess.run(cmd, check=True)

    # 5. Align exact script tokens onto Whisper timings
    raw_words = json.loads(words_json.read_text(encoding="utf-8"))
    aligned = align_words_to_script(raw_words, clean_txt)
    words_json.write_text(json.dumps(aligned, indent=1, ensure_ascii=False), encoding="utf-8")

    # 6. Compute exact final chapter timestamps from aligned word offsets!
    w_idx = 0
    for ch in chapters_out:
        n = ch["word_count"]
        start_w = aligned[w_idx] if w_idx < len(aligned) else aligned[-1]
        end_w = aligned[min(len(aligned) - 1, w_idx + n - 1)]
        ch["start_s"] = round(float(start_w["a"]), 3)
        ch["end_s"] = round(float(end_w["b"]), 3)
        ch["start_f"] = int(round(ch["start_s"] * 30))
        ch["end_f"] = int(round(ch["end_s"] * 30))
        ch["mmss"] = f"{int(ch['start_s'])//60:02d}:{int(ch['start_s'])%60:02d}"
        w_idx += n

    final_dur = wav_dur(voice_wav)
    meta = {
        "total_words": len(aligned),
        "final_dur_s": round(final_dur, 3),
        "final_frames": int(round(final_dur * 30)) + 10,
        "wps": round(len(aligned) / max(0.1, final_dur), 3),
        "chapters": chapters_out,
    }
    (AUDIO_DIR / "chapters_meta.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    first_a = float(aligned[0]["a"]) if aligned else 0.0
    hook5 = sum(1 for x in aligned if float(x["a"]) < 5.0)
    max_gap = max((float(aligned[i]["a"]) - float(aligned[i - 1]["b"]) for i in range(1, len(aligned))), default=0.0)
    print(f"\nDONE! {len(aligned)} words, dur={final_dur:.2f}s ({final_dur/60:.2f}m, {meta['final_frames']}f), wps={meta['wps']}")
    print(f"Voice telemetry: first_sound={first_a:.3f}s, words_0_5s={hook5}, max_gap={max_gap:.3f}s")
    for ch in chapters_out:
        print(f"  {ch['mmss']} ({ch['start_f']}f..{ch['end_f']}f) {ch['title']} [{ch['word_count']}w]")


if __name__ == "__main__":
    main()
