"""Generate the first two narration sentences in several voices, so a voice can be chosen.

Usage: .venv/bin/python scripts/voice_samples.py
Output: audio/samples/<voice>.mp3
"""
import asyncio
import json
import os
import subprocess
import tempfile
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
VOICES = ["ar-YE-SalehNeural", "ar-SA-HamedNeural", "ar-AE-HamdanNeural"]


async def synth(text: str, voice: str, out: Path) -> None:
    # HTTPS_PROXY is set in cloud sessions; edge-tts (aiohttp) ignores it unless passed in
    proxy = os.environ.get("HTTPS_PROXY") or None
    await edge_tts.Communicate(text, voice, proxy=proxy).save(str(out))


async def main() -> None:
    props = json.loads((ROOT / "props/souly.json").read_text(encoding="utf-8"))
    pause = props["voice"]["pauseBetweenSentences"]
    lines = [s["spoken"] for s in props["narration"][:2]]
    out_dir = ROOT / "audio/samples"
    out_dir.mkdir(parents=True, exist_ok=True)

    for voice in VOICES:
        with tempfile.TemporaryDirectory() as tmp:
            parts = []
            for i, line in enumerate(lines):
                p = Path(tmp) / f"{i}.mp3"
                await synth(line, voice, p)
                parts.append(p)
            # join: line1 + pause + line2
            inputs = []
            for p in parts:
                inputs += ["-i", str(p)]
            out = out_dir / f"{voice}.mp3"
            subprocess.run(
                ["ffmpeg", "-y", "-v", "error", *inputs, "-f", "lavfi", "-t", str(pause),
                 "-i", "anullsrc=r=24000:cl=mono",
                 "-filter_complex", "[0:a][2:a][1:a]concat=n=3:v=0:a=1[a]",
                 "-map", "[a]", "-c:a", "libmp3lame", "-q:a", "2", str(out)],
                check=True,
            )
            print("wrote", out.relative_to(ROOT))


asyncio.run(main())
