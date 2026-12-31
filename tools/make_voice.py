#!/usr/bin/env python3
"""
Unified Voiceover + RicksClips Word Timing Generator (v3: Mandatory Google AI Studio Gemini 2.5 Multi-Speaker TTS).
1. Detects Narrator / Character speaker labels in script.txt (supporting Multi-Speaker dialogue or Single-Speaker).
2. Calls Google AI Studio Gemini 2.5 TTS directly (`gemini-2.5-flash-preview-tts`, fallback `pro-preview-tts`),
   with speaker-aware chunking for 8-12 min YouTube Long scripts and crisp @RicksClips3000 deadpan/witty Director's Notes.
   Refuses silent fallback to edge-tts unless `--allow-edge-fallback` or `--engine edge` is explicitly passed.
3. Masters presence EQ + feeds `audio/voice_prep.py` (RTX 4050 CUDA Whisper word timestamps + -18 LUFS + tight pause trimming).
4. Aligns Whisper timestamps back onto clean script tokens (stripping speaker tags like Narrator: / Driver:).
"""
from __future__ import annotations

import argparse
import asyncio
import base64
import difflib
import hashlib
import json
import os
import re
import subprocess
import sys
import time
import wave
from pathlib import Path

STUDIO = Path(__file__).resolve().parent.parent
PRIVATE_ENV_FILE = Path(r"C:\Users\WINDOWS 11\.gemini\config\skills\diorama-story-studio\.env")

GEMINI_TTS_MODELS = ("gemini-2.5-flash-preview-tts", "gemini-2.5-pro-preview-tts")

VOICE_PRESENCE_EQ = (
    "highpass=f=85,"
    "equalizer=f=340:width_type=o:width=1.0:g=-1.6,"
    "equalizer=f=2900:width_type=o:width=1.4:g=2.4,"
    "equalizer=f=5200:width_type=o:width=1.2:g=1.2,"
    "acompressor=threshold=-18dB:ratio=2.2:attack=6:release=85:makeup=1.5"
)

EDGE_VOICES = {
    "en": "en-US-AndrewNeural",
    "id": "id-ID-ArdiNeural",
}

SPEAKER_LINE_RE = re.compile(r"^\s*([A-Za-z][A-Za-z0-9_ ]{0,20}):\s*(.+)$")


def load_gemini_api_key() -> str | None:
    for env_name in ("GEMINI_API_KEY", "GOOGLE_API_KEY"):
        val = (os.environ.get(env_name) or "").strip().strip('"').strip("'")
        if val:
            return val
    for env_file in (STUDIO / ".env", PRIVATE_ENV_FILE):
        if env_file.exists():
            for raw_line in env_file.read_text(encoding="utf-8").splitlines():
                line = raw_line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                if k.strip() in ("GEMINI_API_KEY", "GOOGLE_API_KEY"):
                    cleaned = v.strip().strip('"').strip("'")
                    if cleaned:
                        return cleaned
    return None


def parse_script(raw: str) -> tuple[list[tuple[str, str]], list[str]]:
    """Parse script lines into (speaker, clean_line) tuples and ordered unique speakers."""
    lines: list[tuple[str, str]] = []
    speakers: list[str] = []
    for raw_ln in raw.splitlines():
        ln = re.sub(r"\[[A-Z0-9_ -]+\]", " ", raw_ln).strip()
        if not ln:
            continue
        m = SPEAKER_LINE_RE.match(ln)
        if m:
            spk = m.group(1).strip()
            txt = m.group(2).strip()
        else:
            spk = "Narrator"
            txt = ln
        if spk not in speakers:
            speakers.append(spk)
        if txt:
            lines.append((spk, txt))
    return lines, speakers


def strip_tags(raw: str) -> str:
    """Extract clean spoken text without [TAGS] or Speaker: prefixes for captions & Whisper."""
    lines, _ = parse_script(raw)
    return re.sub(r"\s+", " ", " ".join(txt for _, txt in lines)).strip()


def norm_tok(t: str) -> str:
    return re.sub(r"[^a-z0-9']+", "", t.lower())


def align_words_to_script(whisper_words: list[dict], script_text: str) -> list[dict]:
    """Preserve exact script spelling, capitalization, and punctuation on Whisper timestamps."""
    script_tokens = [t for t in script_text.split() if t.strip()]
    if not whisper_words or not script_tokens:
        return whisper_words

    w_norm = [norm_tok(w.get("w", "")) for w in whisper_words]
    s_norm = [norm_tok(t) for t in script_tokens]

    sm = difflib.SequenceMatcher(a=s_norm, b=w_norm, autojunk=False)
    aligned: list[dict] = []

    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for si, wi in zip(range(i1, i2), range(j1, j2)):
                aligned.append({
                    "w": script_tokens[si],
                    "a": round(float(whisper_words[wi]["a"]), 3),
                    "b": round(float(whisper_words[wi]["b"]), 3),
                })
        elif tag == "replace":
            t_start = float(whisper_words[j1]["a"])
            t_end = float(whisper_words[j2 - 1]["b"])
            n = max(1, i2 - i1)
            step = max(0.06, (t_end - t_start) / n)
            for k, si in enumerate(range(i1, i2)):
                a = t_start + k * step
                b = t_end if k == n - 1 else a + step
                aligned.append({"w": script_tokens[si], "a": round(a, 3), "b": round(max(a + 0.04, b), 3)})
        elif tag == "insert":
            continue
        elif tag == "delete":
            prev_end = aligned[-1]["b"] if aligned else float(whisper_words[min(j1, len(whisper_words) - 1)]["a"])
            next_start = float(whisper_words[j1]["a"]) if j1 < len(whisper_words) else prev_end + 0.22 * (i2 - i1)
            span = max(0.14 * (i2 - i1), next_start - prev_end)
            step = span / max(1, i2 - i1)
            for k, si in enumerate(range(i1, i2)):
                a = prev_end + k * step
                b = a + step
                aligned.append({"w": script_tokens[si], "a": round(a, 3), "b": round(b, 3)})

    if aligned and aligned[0]["a"] <= 0.25:
        aligned[0]["a"] = 0.0
    for item in aligned:
        if item["b"] < item["a"] + 0.06:
            item["b"] = round(item["a"] + 0.06, 3)

    return aligned


def decode_audio_bytes_to_wav(raw_bytes: bytes, mime: str, out_wav: Path) -> None:
    mime_l = (mime or "").lower()
    if raw_bytes[:4] == b"RIFF":
        raw_wav = out_wav.with_suffix(".src.wav")
        raw_wav.write_bytes(raw_bytes)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw_wav), "-ar", "48000", "-ac", "1", str(out_wav)], check=True)
        return
    if not mime_l or "pcm" in mime_l or "l16" in mime_l:
        m_rate = re.search(r"rate=(\d+)", mime_l)
        src_sr = int(m_rate.group(1)) if m_rate else 24000
        tmp_pcm = out_wav.with_suffix(".pcm.wav")
        with wave.open(str(tmp_pcm), "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(src_sr)
            wf.writeframes(raw_bytes)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp_pcm), "-ar", "48000", "-ac", "1", str(out_wav)], check=True)
        return
    tmp_bin = out_wav.with_suffix(".bin")
    tmp_bin.write_bytes(raw_bytes)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp_bin), "-ar", "48000", "-ac", "1", str(out_wav)], check=True)


def chunk_script_lines(lines: list[tuple[str, str]], max_words: int = 260) -> list[list[tuple[str, str]]]:
    """Split script (speaker, text) lines into speaker-respecting chunks for Long (8-12 min) Gemini TTS synthesis."""
    if max_words <= 0:
        return [lines] if lines else []
    chunks: list[list[tuple[str, str]]] = []
    cur: list[tuple[str, str]] = []
    cur_words = 0
    for spk, txt in lines:
        wcount = len(txt.split())
        if cur and cur_words + wcount > max_words:
            chunks.append(cur)
            cur = []
            cur_words = 0
        # Split a single giant monologue line on sentence boundaries if it exceeds max_words
        if wcount > max_words:
            sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+", txt) if s.strip()]
            buf: list[str] = []
            bw = 0
            for s in sents:
                sw = len(s.split())
                if buf and bw + sw > max_words:
                    chunks.append([(spk, " ".join(buf))])
                    buf = []
                    bw = 0
                buf.append(s)
                bw += sw
            if buf:
                cur.append((spk, " ".join(buf)))
                cur_words += bw
        else:
            cur.append((spk, txt))
            cur_words += wcount
    if cur:
        chunks.append(cur)
    return chunks


def concat_wavs_with_gap(wavs: list[Path], out_wav: Path, gap_s: float = 0.15) -> None:
    """Concatenate 48 kHz mono WAV chunks seamlessly with a short natural breath gap."""
    if len(wavs) == 1:
        out_wav.write_bytes(wavs[0].read_bytes())
        return
    gap_wav = out_wav.with_name("_gemini_gap.wav")
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y",
            "-f", "lavfi", "-i", f"anullsrc=r=48000:cl=mono:d={gap_s:.3f}",
            "-ar", "48000", "-ac", "1", str(gap_wav),
        ],
        check=True,
    )
    list_file = out_wav.with_name("_gemini_concat.txt")
    entries: list[str] = []
    for i, w in enumerate(wavs):
        esc = w.resolve().as_posix().replace("'", "'\\''")
        entries.append(f"file '{esc}'")
        if i < len(wavs) - 1:
            gesc = gap_wav.resolve().as_posix().replace("'", "'\\''")
            entries.append(f"file '{gesc}'")
    list_file.write_text("\n".join(entries) + "\n", encoding="utf-8")
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y",
            "-f", "concat", "-safe", "0", "-i", str(list_file),
            "-ar", "48000", "-ac", "1", str(out_wav),
        ],
        check=True,
    )


def trim_turn_silence(in_wav: Path, out_wav: Path) -> None:
    """Trim leading/trailing dead air from a single Gemini speaker turn without cutting soft consonants."""
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y", "-i", str(in_wav),
            "-af",
            "silenceremove=start_periods=1:start_duration=0.02:start_threshold=-46dB,"
            "afade=t=in:d=0.008,"
            "areverse,silenceremove=start_periods=1:start_duration=0.02:start_threshold=-46dB,"
            "afade=t=in:d=0.008,areverse",
            "-ar", "48000", "-ac", "1", str(out_wav),
        ],
        check=True,
    )


def concat_wavs_with_gaps(wavs: list[Path], out_wav: Path, gaps: list[float]) -> None:
    """Concatenate 48 kHz mono WAV turns seamlessly with per-boundary natural comedic beat gaps."""
    if len(wavs) == 1:
        out_wav.write_bytes(wavs[0].read_bytes())
        return
    list_file = out_wav.with_name("_gemini_concat.txt")
    entries: list[str] = []
    for i, w in enumerate(wavs):
        esc = w.resolve().as_posix().replace("'", "'\\''")
        entries.append(f"file '{esc}'")
        if i < len(wavs) - 1:
            g_s = max(0.04, float(gaps[i]) if i < len(gaps) else 0.12)
            gap_wav = out_wav.with_name(f"_gemini_gap_{i:03d}.wav")
            subprocess.run(
                [
                    "ffmpeg", "-v", "error", "-y",
                    "-f", "lavfi", "-i", f"anullsrc=r=48000:cl=mono:d={g_s:.3f}",
                    "-ar", "48000", "-ac", "1", str(gap_wav),
                ],
                check=True,
            )
            gesc = gap_wav.resolve().as_posix().replace("'", "'\\''")
            entries.append(f"file '{gesc}'")
    list_file.write_text("\n".join(entries) + "\n", encoding="utf-8")
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y",
            "-f", "concat", "-safe", "0", "-i", str(list_file),
            "-ar", "48000", "-ac", "1", str(out_wav),
        ],
        check=True,
    )


def group_contiguous_speaker_runs(lines: list[tuple[str, str]], max_words: int = 240) -> list[tuple[str, str]]:
    """Group consecutive lines spoken by the exact same speaker so each character gets 100% locked single-speaker voice synthesis."""
    runs: list[tuple[str, str]] = []
    for spk, txt in lines:
        if runs and runs[-1][0] == spk and len((runs[-1][1] + " " + txt).split()) <= max_words:
            runs[-1] = (spk, f"{runs[-1][1]} {txt}")
        else:
            runs.append((spk, txt))
    return runs


def parse_speaker_voice_map(spec: str | None) -> dict[str, str]:
    out: dict[str, str] = {}
    if not spec:
        return out
    for part in spec.split(","):
        part = part.strip()
        if not part:
            continue
        sep = "=" if "=" in part else (":" if ":" in part else None)
        if sep:
            k, v = part.split(sep, 1)
            if k.strip() and v.strip():
                out[k.strip().lower()] = v.strip()
    return out


def synthesize_gemini_direct(
    raw_script: str,
    out_mp3: Path,
    out_dir: Path,
    lang: str,
    voice: str | None,
    char_voice: str | None,
    char_direction: str | None = None,
    max_chunk_words: int = 260,
    speaker_voices_spec: str | None = None,
) -> None:
    from google import genai
    from google.genai import types

    api_key = load_gemini_api_key()
    if not api_key:
        raise RuntimeError(
            "Missing GEMINI_API_KEY / GOOGLE_API_KEY. Google AI Studio TTS is mandatory "
            "(set key in OS env or .env, or pass --allow-edge-fallback explicitly)."
        )

    lines, speakers = parse_script(raw_script)
    if not lines:
        raise RuntimeError("Empty script")

    # Studio v8.9 Gender-Locked 3+ Speaker Voice Registry (eliminates Bos female voice flip & 3rd-speaker collision!)
    narr_voice = voice if (voice and not voice.endswith("Neural")) else "Charon"
    sec_voice = char_voice if (char_voice and not char_voice.endswith("Neural")) else "Fenrir"
    default_pool = [narr_voice, sec_voice, "Puck", "Orus", "Alnilam", "Enceladus"]
    explicit_map = parse_speaker_voice_map(speaker_voices_spec)
    spk_voice: dict[str, str] = {}
    for idx, spk in enumerate(speakers):
        spk_voice[spk] = explicit_map.get(spk.lower(), default_pool[min(idx, len(default_pool) - 1)])

    cdir_id = char_direction or "suara PRIA dewasa ekspresif, spontan, bertenaga, BUKAN suara wanita"
    cdir_en = char_direction or "expressive adult male character voice, vivid and punchy"

    runs = group_contiguous_speaker_runs(lines, max_words=max_chunk_words)
    client = genai.Client(api_key=api_key, http_options=types.HttpOptions(api_version="v1beta"))
    turn_wavs: list[Path] = []
    turn_gaps: list[float] = []
    used_models: list[str] = []

    for ri, (spk, txt) in enumerate(runs):
        chosen_voice = spk_voice.get(spk, narr_voice)
        is_narr = (spk == speakers[0]) or (spk.lower() == "narrator")
        txt_l = txt.lower()
        is_hook = ri == 0
        is_climax = any(k in txt_l for k in ("meledak", "hancur", "bencana", "panik", "melompat", "meletus", "exploded", "panic", "disaster", "crash", "?!"))
        is_payoff = any(k in txt_l for k in ("ternyata", "jadi ", "penyelamat", "rahasia", "paham kan", "turns out", "that's why", "so without", "actually"))

        if lang == "id":
            if is_narr:
                if is_hook:
                    arc_hint = "Hook pembuka penuh rasa penasaran yang langsung menyambar — tempo lincah cepat (~195 WPM), naikkan nada bertanya secara tajam dan menggoda di akhir kalimat!"
                elif is_climax:
                    arc_hint = "Eskalasi ketegangan & kekacauan — tempo sigap bertenaga (~195 WPM), tekankan kata aksi ('meledak', 'melengkung', 'panik') dengan dinamika dramatis yang hidup!"
                elif is_payoff:
                    arc_hint = "Momen 'Aha!' dan penutup cerdas — tempo gesit mengalir (~190 WPM), intonasi hangat penuh wawasan dengan penekanan renyah pada jawaban kunci dan kalimat penutup!"
                else:
                    arc_hint = "Penceritaan gesit nan jenaka — tempo lincah mengalir (~190 WPM), penuh kontras intonasi naik-turun yang ekspresif, tanpa jeda lambat atau menyeret suku kata!"
                note = (
                    "Bacakan narasi Bahasa Indonesia berikut dengan suara PRIA pendongeng YouTube viral setara @RicksClips3000, @SegmentZero & @BackwardsBrillianceTV. "
                    f"Gaya & tempo WAJIB: {arc_hint} "
                    "Pelafalan tetap 100% jelas, artikulasi bersih mudah dipahami, JANGAN terlalu lambat seperti berita TV dan JANGAN datar seperti robot:\n"
                )
            else:
                if is_climax and ri > 1:
                    mood_hint = "kaget panik berteriak spontan penuh emosi, tempo cepat sigap"
                elif is_payoff:
                    mood_hint = "puas, jenaka, agak menyindir halus dengan senyum terdengar di suara, tempo lincah"
                else:
                    mood_hint = "sombong mengejek penuh percaya diri dengan nada skeptis tajam, tempo cepat natural"
                note = (
                    f"Perankan dialog karakter '{spk}' dalam Bahasa Indonesia menggunakan {cdir_id}, "
                    f"dengan akting suara kartun komedi yang sangat hidup ({mood_hint}), intonasi naik-turun natural, artikulasi jelas, tanpa jeda lambat:\n"
                )
        else:
            if is_narr:
                if is_hook:
                    arc_hint = "Punchy, brisk curiosity hook (~195 WPM) with an irresistible rising inflection on the mystery question!"
                elif is_climax:
                    arc_hint = "Rapid escalating chaos & comic tension (~198 WPM), punching action verbs with vivid dramatic contrast!"
                elif is_payoff:
                    arc_hint = "Crisp 'aha!' insight and witty deadpan closer (~190 WPM), upbeat clarity on the big reveal!"
                else:
                    arc_hint = "Brisk, conversational, playful storytelling (~192 WPM), expressive pitch swings, zero sluggish syllables!"
                note = (
                    "Perform the following narration in a charismatic adult male voice matching @RicksClips3000, @SegmentZero & @BackwardsBrillianceTV. "
                    f"Direction: {arc_hint} Every word stays 100% crisp and intelligible — never sluggish, never monotone, never slurred:\n"
                )
            else:
                mood_hint = (
                    "startled frantic comic panic, snappy delivery"
                    if is_climax and ri > 1
                    else "smug triumphant deadpan wit, brisk delivery"
                    if is_payoff
                    else "cocky mocking disbelief, brisk expressive timing"
                )
                note = (
                    f"Act out character '{spk}' using {cdir_en} with vivid {mood_hint} energy and crystal-clear comedic articulation:\n"
                )

        clean_wav = out_dir / f"_gemini_turn_{ri:03d}.wav"
        turn_hash_file = out_dir / f"_gemini_turn_{ri:03d}.sig"
        sig = hashlib.sha1(f"v10.1|{spk}|{chosen_voice}|{note}|{txt}".encode("utf-8")).hexdigest()[:16]
        # Reuse cached turn WAV ONLY when speaker, voice, acting note & text match 100%
        if clean_wav.exists() and clean_wav.stat().st_size > 8000 and (
            turn_hash_file.exists() and turn_hash_file.read_text(encoding="utf-8").strip() == sig
        ):
            turn_wavs.append(clean_wav)
            if ri < len(runs) - 1:
                next_spk = runs[ri + 1][0]
                turn_gaps.append(0.10 if next_spk != spk else 0.06)
            print(f"  [Gemini TTS turn {ri + 1}/{len(runs)} CACHED] spk={spk}({chosen_voice}) words={len(txt.split())}")
            continue

        speech_cfg = types.SpeechConfig(
            voice_config=types.VoiceConfig(prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=chosen_voice))
        )
        cfg = types.GenerateContentConfig(response_modalities=["AUDIO"], speech_config=speech_cfg)
        resp = None
        used_model = GEMINI_TTS_MODELS[0]
        last_err: Exception | None = None
        for attempt in range(3):
            for cand in GEMINI_TTS_MODELS:
                try:
                    resp = client.models.generate_content(model=cand, contents=f"{note}{txt}", config=cfg)
                    used_model = cand
                    break
                except Exception as exc:
                    last_err = exc
                    err_s = str(exc).lower()
                    if any(k in err_s for k in ("429", "resource_exhausted", "quota", "503", "unavailable")):
                        if cand == GEMINI_TTS_MODELS[0] and attempt < 2:
                            print(f"[make_voice] {cand} RPM limit on turn {ri + 1}/{len(runs)} — waiting 24s before retry {attempt + 2}/3...")
                            time.sleep(24)
                            break
                        continue
                    if "404" in err_s or "not_found" in err_s:
                        continue
                    raise
            if resp is not None:
                break

        if resp is None:
            raise RuntimeError(f"Gemini TTS failed on turn {ri + 1}/{len(runs)} ({spk}): {last_err}")

        buf = bytearray()
        mime = ""
        for part in resp.candidates[0].content.parts:
            inline = getattr(part, "inline_data", None)
            if inline and getattr(inline, "data", None):
                data = base64.b64decode(inline.data) if isinstance(inline.data, str) else inline.data
                buf.extend(data)
                if not mime and getattr(inline, "mime_type", None):
                    mime = str(inline.mime_type)
        if not buf:
            raise RuntimeError(f"Gemini TTS returned empty audio on turn {ri + 1}/{len(runs)} ({spk})")

        raw_wav = out_dir / f"_gemini_turn_{ri:03d}_raw.wav"
        decode_audio_bytes_to_wav(bytes(buf), mime, raw_wav)
        trim_turn_silence(raw_wav, clean_wav)
        turn_hash_file.write_text(sig, encoding="utf-8")
        turn_wavs.append(clean_wav)
        if ri < len(runs) - 1:
            next_spk = runs[ri + 1][0]
            # Crisp 0.10s beat on speaker switch (snappy dialogue comedy!), 0.06s within narrator (zero dead air!)
            turn_gaps.append(0.10 if next_spk != spk else 0.06)
            time.sleep(2.5)  # Gentle RPM pacing so multi-speaker never trips 429 burst!
        if used_model not in used_models:
            used_models.append(used_model)
        print(f"  [Gemini TTS turn {ri + 1}/{len(runs)}] spk={spk}({chosen_voice}) model={used_model} words={len(txt.split())}")

    tmp_wav = out_dir / "_gemini_raw.wav"
    concat_wavs_with_gaps(turn_wavs, tmp_wav, turn_gaps)
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(tmp_wav), "-af", VOICE_PRESENCE_EQ, "-b:a", "192k", str(out_mp3)],
        check=True,
    )
    print(f"Gemini 2.5 TTS OK: models={used_models} turns={len(runs)} speakers={spk_voice} -> {out_mp3}")


async def run_edge_tts(text: str, out_mp3: Path, voice: str, rate: str = "+8%") -> None:
    import edge_tts

    comm = edge_tts.Communicate(text, voice=voice, rate=rate)
    await comm.save(str(out_mp3))


def synthesize_raw(
    raw_script: str,
    out_dir: Path,
    lang: str,
    engine: str,
    voice: str | None,
    char_voice: str | None,
    char_direction: str | None = None,
    allow_edge_fallback: bool = False,
    max_chunk_words: int = 260,
    speaker_voices_spec: str | None = None,
) -> Path:
    raw_mp3 = out_dir / "vo_raw.mp3"
    clean_txt = strip_tags(raw_script)

    if engine in ("gemini", "auto"):
        try:
            synthesize_gemini_direct(
                raw_script, raw_mp3, out_dir, lang, voice, char_voice, char_direction,
                max_chunk_words=max_chunk_words, speaker_voices_spec=speaker_voices_spec,
            )
            return raw_mp3
        except Exception as exc:
            if not allow_edge_fallback:
                raise SystemExit(
                    f"ERROR: Google AI Studio Gemini TTS failed ({exc}). "
                    "Silent fallback to edge-tts is disabled; fix GEMINI_API_KEY/quota or pass --allow-edge-fallback explicitly."
                )
            print(f"Gemini TTS fallback -> edge-tts (explicitly allowed): {exc}")

    edge_voice = voice if (voice and voice.endswith("Neural")) else EDGE_VOICES.get(lang, "id-ID-ArdiNeural")
    asyncio.run(run_edge_tts(clean_txt, raw_mp3, edge_voice))
    print(f"Edge TTS OK: voice={edge_voice} -> {raw_mp3}")
    return raw_mp3


def main() -> None:
    ap = argparse.ArgumentParser(description="Generate voiceover + aligned words.json for RicksClips Studio")
    ap.add_argument("--episode", required=True, help="Episode slug under episodes/ or path to episode folder")
    ap.add_argument("--lang", default="id", choices=["en", "id"])
    ap.add_argument("--engine", default="gemini", choices=["gemini", "auto", "edge"], help="Mandatory default: gemini (Google AI Studio)")
    ap.add_argument("--allow-edge-fallback", action="store_true", help="Explicitly permit edge-tts fallback if Gemini TTS fails")
    ap.add_argument("--max-chunk-words", type=int, default=260, help="Max words per Gemini TTS chunk (for 8-12 min Long scripts)")
    ap.add_argument("--voice", default="Charon")
    ap.add_argument("--char-voice", default="Fenrir")
    ap.add_argument("--speaker-voices", default=None, help="Explicit per-speaker voice map, e.g. 'Narrator=Charon,Bos=Fenrir,Masinis=Puck'")
    ap.add_argument("--char-direction", default=None, help="Optional acting tone note for character dialogue")
    ap.add_argument("--wps", type=float, default=3.18, help="Target words per second (Studio v10.1 brisk sweet spot 3.05-3.35 matching @RicksClips3000/@SegmentZero/@BackwardsBrillianceTV)")
    ap.add_argument("--tmax", type=float, default=1.14, help="Max automatic WSOLA atempo cap (default 1.14 — snappy & 100% intelligible, never chipmunk!)")
    ap.add_argument("--speed", type=float, default=None, help="Explicit WSOLA atempo override")
    ap.add_argument("--whisper-model", default=None, help="faster-whisper model (default: base.en for en, small for id)")
    ap.add_argument("--trim-tail", type=float, default=0.06, help="Studio v16.0 seamless-loop max tail silence after last word in seconds (default 0.06s < 0.08s; 0=off)")
    ap.add_argument("--skip-tts", action="store_true", help="Reuse existing audio/vo_raw.mp3")
    args = ap.parse_args()

    ep_dir = Path(args.episode)
    if not ep_dir.exists():
        ep_dir = STUDIO / "episodes" / args.episode
    if not ep_dir.exists():
        raise SystemExit(f"Episode folder not found: {args.episode}")

    script_file = ep_dir / "script.txt"
    if not script_file.exists():
        raise SystemExit(f"Missing {script_file}")

    raw_script = script_file.read_text(encoding="utf-8-sig")
    audio_dir = ep_dir / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)
    raw_mp3 = audio_dir / "vo_raw.mp3"

    if not args.skip_tts or not raw_mp3.exists():
        raw_mp3 = synthesize_raw(
            raw_script,
            audio_dir,
            args.lang,
            args.engine,
            args.voice,
            args.char_voice,
            args.char_direction,
            allow_edge_fallback=args.allow_edge_fallback,
            max_chunk_words=args.max_chunk_words,
            speaker_voices_spec=args.speaker_voices,
        )

    clean_txt = strip_tags(raw_script)
    clean_file = audio_dir / "_clean_script.txt"
    clean_file.write_text(clean_txt, encoding="utf-8")
    # Export clean sentence-per-line voice_<lang>.txt (references/script.md §5)
    sents_txt = "\n".join(s.strip() for s in re.split(r"(?<=[.!?])\s+", clean_txt) if s.strip()) + "\n"
    (ep_dir / f"voice_{args.lang}.txt").write_text(sents_txt, encoding="utf-8")

    voice_wav = audio_dir / "voice.wav"
    words_json = audio_dir / "words.json"
    voice_prep = STUDIO / "audio" / "voice_prep.py"
    w_model = args.whisper_model or ("base.en" if args.lang == "en" else "small")

    cmd = [
        sys.executable,
        "-u",
        str(voice_prep),
        str(raw_mp3),
        "--out", str(voice_wav),
        "--lang", args.lang,
        "--text", str(clean_file),
        "--wps", str(args.wps),
        "--tmax", str(args.tmax),
        "--cut", "0.24",
        "--hold", "0.14",
        "--hold-long", "0.24",
        "--model", w_model,
        "--words-out", str(words_json),
    ]
    if args.speed:
        cmd.extend(["--speed", str(args.speed)])

    subprocess.run(cmd, check=True)

    raw_words = json.loads(words_json.read_text(encoding="utf-8"))
    aligned = align_words_to_script(raw_words, clean_txt)
    words_json.write_text(json.dumps(aligned, indent=1, ensure_ascii=False), encoding="utf-8")
    # Studio v16.0 Seamless-Loop Tail Trim (< 0.08s silence after final word -> prevents final-second swipe drop!)
    if aligned and args.trim_tail > 0 and voice_wav.exists():
        last_b = float(aligned[-1]["b"])
        target_end = round(last_b + args.trim_tail, 3)
        pr = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(voice_wav)],
            capture_output=True, text=True, check=False,
        )
        cur_dur = float(pr.stdout.strip()) if pr.returncode == 0 and pr.stdout.strip() else 0.0
        if cur_dur > target_end + 0.04:
            tmp_trim = audio_dir / "_voice_trim.wav"
            fade_st = max(0.0, target_end - 0.025)
            subprocess.run(
                ["ffmpeg", "-v", "error", "-y", "-i", str(voice_wav), "-t", f"{target_end:.3f}",
                 "-af", f"afade=t=out:st={fade_st:.3f}:d=0.025", str(tmp_trim)],
                check=True,
            )
            tmp_trim.replace(voice_wav)
            print(f"Seamless-loop tail trim: {cur_dur:.3f}s -> {target_end:.3f}s (tail={args.trim_tail:.2f}s <= 0.08s)")
    print(f"Aligned {len(aligned)} exact script tokens -> {words_json}")
    if aligned:
        first_a = float(aligned[0]["a"])
        hook5 = sum(1 for x in aligned if float(x["a"]) < 5.0)
        max_pause = max((float(aligned[i]["a"]) - float(aligned[i - 1]["b"]) for i in range(1, len(aligned))), default=0.0)
        print(f"Voice telemetry: first_sound={first_a:.3f}s (<=0.10s), words_0_5s={hook5} (>=19), max_gap={max_pause:.3f}s (<=0.70s)")


if __name__ == "__main__":
    main()
