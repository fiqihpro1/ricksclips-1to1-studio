#!/usr/bin/env python3
"""
Chapter-by-chapter Google AI Studio Gemini 2.5 Multi-Speaker TTS builder for tol_26_lajur_macet (Long 16:9, ~10:15).
Strictly Gemini 2.5 TTS (flash-preview-tts, fallback pro-preview-tts — NO silent edge-tts fallback!).
"""
from __future__ import annotations

import base64
import json
import subprocess
import sys
import time
from pathlib import Path

STUDIO = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(STUDIO / "tools"))

from make_voice import (
    VOICE_PRESENCE_EQ,
    align_words_to_script,
    decode_audio_bytes_to_wav,
    load_gemini_api_key,
    strip_tags,
    synthesize_gemini_direct,
)

EP_DIR = Path(__file__).resolve().parent
CH_DIR = EP_DIR / "chapters"
AUDIO_DIR = EP_DIR / "audio"
CH_AUDIO = AUDIO_DIR / "chapters"

CHAPTER_META = [
    ("ch0_hook.txt", "Bongkar Tol Malah Lancar?", "Fenrir", "heboh, kesal lucu, dan kaget banget melihat tol 26 lajur tetap macet"),
    ("ch1_braess_stuttgart.txt", "Jebakan Matematika Jalan Pintas", "Fenrir", "sombong lalu panik pas jalan pintas malah macet"),
    ("ch2_sugiyama_ring.txt", "Eksperimen 22 Mobil Melingkar", "Charon", "heran, kesal lucu karena mobil depan ngerem tanpa sebab"),
    ("ch3_katy_vs_seoul.txt", "Misteri Tol 26 Lajur", "Fenrir", "nyindir sarkas dan heran melihat tol 45 triliun jadi parkiran"),
    ("ch4_solusi_kota.txt", "Solusi Nyata Bikin Lancar", "Fenrir", "tenang"),
    ("ch5_outro.txt", "Pertanyaan Debat Macet", "Fenrir", "sadar lucu dan santai"),
]


def wav_dur(path: Path) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(path)],
        text=True,
    ).strip()
    return float(out)


def main() -> None:
    CH_AUDIO.mkdir(parents=True, exist_ok=True)
    unified_lines: list[str] = []
    for fname, *_ in CHAPTER_META:
        unified_lines.append((CH_DIR / fname).read_text(encoding="utf-8").strip())
    (EP_DIR / "script.txt").write_text("\n\n".join(unified_lines) + "\n", encoding="utf-8")

    total_w = len(strip_tags("\n".join(unified_lines)).split())
    print(f"Unified script words: {total_w} (target ~10:15 @ 3.25-3.45 wps)")

    chunk_wavs: list[Path] = []
    chapters_out = []
    t_cursor = 0.0
    gap_s = 0.24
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
                    print(f"[{idx+1}/{len(CHAPTER_META)}] Generating Gemini TTS for {fname} (char={char_voice}, attempt={attempt})...", flush=True)
                    try:
                        synthesize_gemini_direct(src_txt, out_mp3, work_dir, "id", "Puck", char_voice, char_dir)
                    except Exception as g_exc:
                        if "429" in str(g_exc) or "RESOURCE_EXHAUSTED" in str(g_exc):
                            from google import genai
                            from google.genai import types
                            print("  flash-tts 429 -> trying gemini-2.5-pro-preview-tts...", flush=True)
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
                            print("  Gemini 2.5 PRO TTS OK!", flush=True)
                        else:
                            raise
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
                    print(f"  WARN attempt {attempt} failed: {exc}", flush=True)
                    if attempt == 3:
                        raise
                    time.sleep(8 * attempt)
        else:
            print(f"[{idx+1}/{len(CHAPTER_META)}] Reusing cached {out_wav.name}", flush=True)

        dur = wav_dur(out_wav)
        clean_ch_txt = strip_tags(src_txt)
        wc = len(clean_ch_txt.split())
        print(f"  -> {fname}: {dur:.2f}s ({wc}w, {wc/max(0.1,dur):.2f} wps raw)", flush=True)
        chapters_out.append({
            "id": Path(fname).stem,
            "title": title,
            "raw_start_s": round(t_cursor, 3),
            "raw_dur_s": round(dur, 3),
            "word_count": wc,
        })
        t_cursor += dur + (gap_s if idx < len(CHAPTER_META) - 1 else 0.0)
        chunk_wavs.append(out_wav)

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
    print(f"Stitched raw VO -> {raw_mp3} ({total_raw:.2f}s = {total_raw/60:.2f}m)", flush=True)

    clean_txt = strip_tags((EP_DIR / "script.txt").read_text(encoding="utf-8"))
    clean_file = AUDIO_DIR / "_clean_script.txt"
    clean_file.write_text(clean_txt, encoding="utf-8")

    voice_wav = AUDIO_DIR / "voice.wav"
    words_json = AUDIO_DIR / "words.json"
    # Use 3.25 wps target for crisp Indonesian documentary clarity (~9-10 min range!)
    cmd = [
        sys.executable, "-u", str(STUDIO / "audio" / "voice_prep.py"),
        str(raw_mp3),
        "--out", str(voice_wav),
        "--lang", "id",
        "--text", str(clean_file),
        "--wps", "3.28",
        "--cut", "0.28",
        "--hold", "0.22",
        "--hold-long", "0.36",
        "--model", "small",
        "--words-out", str(words_json),
    ]
    print("Running voice_prep.py (Whisper CUDA alignment + loudness)...", flush=True)
    subprocess.run(cmd, check=True)

    raw_words = json.loads(words_json.read_text(encoding="utf-8"))
    aligned = align_words_to_script(raw_words, clean_txt)
    words_json.write_text(json.dumps(aligned, indent=1, ensure_ascii=False), encoding="utf-8")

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

    print(f"\nDONE! {len(aligned)} words, dur={final_dur:.2f}s ({final_dur/60:.2f}m, {meta['final_frames']}f), wps={meta['wps']}", flush=True)
    for ch in chapters_out:
        print(f"  {ch['mmss']} ({ch['start_f']}f..{ch['end_f']}f) {ch['title']} [{ch['word_count']}w]", flush=True)


if __name__ == "__main__":
    main()
