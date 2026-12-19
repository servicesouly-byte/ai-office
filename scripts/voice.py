"""Stage 1 + 2: build audio/clean.wav and data/words.json from props/souly.json.

voice.source in props/souly.json picks where the voice comes from:
  edge   - Microsoft Edge online voices (free, for drafts). Word timings from edge-tts.
  azure  - Azure Speech, same voice name (for publishing). Key read from .env:
           AZURE_SPEECH_KEY=...  AZURE_SPEECH_REGION=...
  file   - your own recording in input.mp3 (handled by scripts/voice_file.py:
           Auto-Editor + WhisperX).

The result is cached: if the spoken text, voice, source and pause have not changed
since the last run, nothing is generated again. Use --force to regenerate anyway.

Usage: .venv/bin/python scripts/voice.py [--force]
"""
import asyncio
import hashlib
import json
import math
import os
import re
import subprocess
import sys
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PROPS = ROOT / "props/souly.json"
SENT_DIR = ROOT / "audio/sentences"
CLEAN = ROOT / "audio/clean.wav"
WORDS = ROOT / "data/words.json"
SR = 48000  # sample rate of clean.wav

DIACRITICS = re.compile(r"[\u064B-\u0652\u0670\u0640]")  # tashkeel + tatweel
PUNCT = re.compile(r"[^\w\u0600-\u06FF]+")


def load_env() -> None:
    env = ROOT / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.strip().startswith("#"):
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))


def norm(word: str) -> str:
    """Compare words without tashkeel and punctuation."""
    return PUNCT.sub("", DIACRITICS.sub("", word))


def rate_str(pct: int) -> str:
    return f"{pct:+d}%"


# ---------------------------------------------------------------- engines

async def synth_edge(text: str, voice: str, rate: str):
    import edge_tts

    proxy = os.environ.get("HTTPS_PROXY") or None  # aiohttp ignores it unless passed
    com = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary", proxy=proxy)
    audio = bytearray()
    words = []
    async for chunk in com.stream():
        if chunk["type"] == "audio":
            audio += chunk["data"]
        elif chunk["type"] == "WordBoundary":
            start = chunk["offset"] / 1e7
            words.append({"spoken": chunk["text"], "start": start,
                          "end": start + chunk["duration"] / 1e7})
    return bytes(audio), words


def synth_azure(text: str, voice: str, rate: str):
    try:
        import azure.cognitiveservices.speech as speechsdk
    except ImportError:
        sys.exit("azure: install it first:  .venv/bin/pip install azure-cognitiveservices-speech")
    key, region = os.environ.get("AZURE_SPEECH_KEY"), os.environ.get("AZURE_SPEECH_REGION")
    if not key or not region:
        sys.exit("azure: put AZURE_SPEECH_KEY and AZURE_SPEECH_REGION in the .env file")
    cfg = speechsdk.SpeechConfig(subscription=key, region=region)
    cfg.set_speech_synthesis_output_format(
        speechsdk.SpeechSynthesisOutputFormat.Audio24Khz48KBitRateMonoMp3)
    synth = speechsdk.SpeechSynthesizer(speech_config=cfg, audio_config=None)
    words = []

    def on_word(evt):
        if evt.boundary_type == speechsdk.SpeechSynthesisBoundaryType.Word:
            start = evt.audio_offset / 1e7
            words.append({"spoken": evt.text, "start": start,
                          "end": start + evt.duration.total_seconds()})

    synth.synthesis_word_boundary.connect(on_word)
    lang = "-".join(voice.split("-")[:2])
    ssml = (f'<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="{lang}">'
            f'<voice name="{voice}"><prosody rate="{rate}">{text}</prosody></voice></speak>')
    res = synth.speak_ssml_async(ssml).get()
    if res.reason != speechsdk.ResultReason.SynthesizingAudioCompleted:
        sys.exit(f"azure: synthesis failed: {res.cancellation_details.error_details}")
    return res.audio_data, words


async def synth(source: str, text: str, voice: str, rate: str):
    if source == "edge":
        return await synth_edge(text, voice, rate)
    if source == "azure":
        return synth_azure(text, voice, rate)
    sys.exit(f"unknown voice.source: {source}")


# ---------------------------------------------------------------- helpers

def to_wav(mp3: Path, wav: Path) -> float:
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(mp3), "-ac", "1", "-ar", str(SR),
                    "-c:a", "pcm_s16le", str(wav)], check=True)
    with wave.open(str(wav)) as w:
        return w.getnframes() / SR


def map_display(display: str, words: list) -> list:
    """Put the caption (display) spelling on each timed spoken word."""
    disp = [w for w in display.split() if norm(w)]
    if len(disp) == len(words):
        for d, w in zip(disp, words):
            w["text"] = d
        return words
    # counts differ: match by letters, fall back to the spoken word
    j = 0
    for w in words:
        w["text"] = w["spoken"]
        for k in range(j, len(disp)):
            if norm(disp[k]) == norm(w["spoken"]):
                w["text"], j = disp[k], k + 1
                break
    return words


async def render_sentences(props: dict, rate_pct: int) -> list:
    v = props["voice"]
    SENT_DIR.mkdir(parents=True, exist_ok=True)
    out = []
    for i, s in enumerate(props["narration"]):
        key = hashlib.sha1(f'{v["source"]}|{v["name"]}|{rate_pct}|{s["spoken"]}'.encode()).hexdigest()[:12]
        mp3, wav, meta = (SENT_DIR / f"{i + 1:02d}_{key}.{ext}" for ext in ("mp3", "wav", "json"))
        if not meta.exists():
            audio, words = await synth(v["source"], s["spoken"], v["name"], rate_str(rate_pct))
            if not audio or not words:
                sys.exit(f"sentence {i + 1}: no audio or no word timings came back")
            mp3.write_bytes(audio)
            dur = to_wav(mp3, wav)
            meta.write_text(json.dumps({"duration": dur, "words": words}, ensure_ascii=False))
        m = json.loads(meta.read_text(encoding="utf-8"))
        out.append({"wav": wav, "duration": m["duration"], "words": m["words"]})
    return out


def total_len(parts: list, pause: float) -> float:
    return sum(p["duration"] for p in parts) + pause * (len(parts) - 1)


def write_outputs(props: dict, parts: list, rate_pct: int, digest: str) -> None:
    v = props["voice"]
    pause = v["pauseBetweenSentences"]
    silence = b"\x00\x00" * round(pause * SR)
    CLEAN.parent.mkdir(parents=True, exist_ok=True)
    WORDS.parent.mkdir(parents=True, exist_ok=True)

    sentences, pauses, t = [], [], 0.0
    with wave.open(str(CLEAN), "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(SR)
        for i, (p, s) in enumerate(zip(parts, props["narration"])):
            with wave.open(str(p["wav"])) as w:
                frames = w.readframes(w.getnframes())
            out.writeframes(frames)
            words = map_display(s["display"], [dict(w) for w in p["words"]])
            for w in words:
                w["start"] = round(t + w["start"], 3)
                w["end"] = round(t + w["end"], 3)
            sentences.append({
                "index": i + 1, "display": s["display"], "spoken": s["spoken"],
                "start": round(t, 3), "end": round(t + p["duration"], 3),
                "speechStart": words[0]["start"], "speechEnd": words[-1]["end"],
                "words": words,
            })
            t += p["duration"]
            if i < len(parts) - 1:
                out.writeframes(silence)
                pauses.append({"start": round(t, 3), "end": round(t + pause, 3)})
                t += pause

    WORDS.write_text(json.dumps({
        "source": v["source"], "voice": v["name"], "rate": rate_str(rate_pct),
        "pause": pause, "duration": round(t, 3), "hash": digest,
        "sentences": sentences, "pauses": pauses,
    }, ensure_ascii=False, indent=2), encoding="utf-8")


# ---------------------------------------------------------------- main

async def main() -> None:
    load_env()
    props = json.loads(PROPS.read_text(encoding="utf-8"))
    v = props["voice"]
    if v["source"] == "file":
        subprocess.run([sys.executable, str(ROOT / "scripts/voice_file.py"), *sys.argv[1:]], check=True)
        return

    digest = hashlib.sha1(json.dumps(
        [v["source"], v["name"], v["rate"], v["pauseBetweenSentences"], v["targetDuration"],
         v["maxRateChange"], [s["spoken"] for s in props["narration"]],
         [s["display"] for s in props["narration"]]], ensure_ascii=False).encode()).hexdigest()
    if "--force" not in sys.argv and CLEAN.exists() and WORDS.exists():
        if json.loads(WORDS.read_text(encoding="utf-8")).get("hash") == digest:
            print("voice: narration unchanged, keeping audio/clean.wav")
            return

    pause = v["pauseBetweenSentences"]
    lo, hi = v["targetDuration"]["min"], v["targetDuration"]["max"]
    cap = v["maxRateChange"]
    rate = int(v["rate"].rstrip("%"))

    parts = await render_sentences(props, rate)
    length = total_len(parts, pause)
    print(f"voice: {length:.1f}s at rate {rate_str(rate)}")

    # fit into [lo, hi] by changing speed, at most `cap` percent either way
    if not lo <= length <= hi:
        target = hi - 0.5 if length > hi else lo + 0.5
        speech = length - pause * (len(parts) - 1)
        need = speech / (target - pause * (len(parts) - 1))  # >1 = faster
        new = rate + (math.ceil((need - 1) * 100) if need > 1 else math.floor((need - 1) * 100))
        new = max(-cap, min(cap, new))
        if new != rate:
            rate = new
            parts = await render_sentences(props, rate)
            length = total_len(parts, pause)
            print(f"voice: {length:.1f}s at rate {rate_str(rate)}")

    write_outputs(props, parts, rate, digest)
    print(f"voice: wrote {CLEAN.relative_to(ROOT)} and {WORDS.relative_to(ROOT)} ({length:.1f}s)")
    if not lo <= length <= hi:
        print(f"voice: WARNING {length:.1f}s is outside {lo}-{hi}s even at the {cap}% speed limit. "
              "Shorten the narration text in props/souly.json.")


asyncio.run(main())
