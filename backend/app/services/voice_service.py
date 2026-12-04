"""Offline-first TTS voice alert generator (pyttsx3 -> gTTS -> synthetic WAV fallback)."""
from __future__ import annotations
import hashlib
import logging
import math
import struct
import wave
from pathlib import Path
from typing import Tuple
from app.config import settings

logger = logging.getLogger("siteguard.voice")

DEFAULT_MESSAGES = {
    "en": "Safety alert. Verify your safety harness and helmet, and step clear of the active crane swing zone immediately.",
    "hi": "Chetavni. Kripya apna safety harness aur helmet pehnein aur crane swing zone se turant bahar niklein.",
    "bho": "Savdhan. Safety belt aur helmet pahin lein aur crane zone se turant hat jaayein.",
    "bn": "Sotorkobarta. Doya kore safety harness o helmet porun ebong crane zone theke ekhuni shore jaan.",
}


def _generate_alert_wav(out_path: Path, duration_s: float = 1.2) -> Path:
    sample_rate = 22050
    n_samples = int(sample_rate * duration_s)
    with wave.open(str(out_path), "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        frames = bytearray()
        for i in range(n_samples):
            t = i / sample_rate
            freq = 880.0 if (int(t * 4) % 2 == 0) else 1175.0
            env = min(1.0, i / 500.0) * min(1.0, (n_samples - i) / 500.0)
            val = int(14000 * env * math.sin(2.0 * math.pi * freq * t))
            frames.extend(struct.pack("<h", val))
        wf.writeframes(bytes(frames))
    return out_path


class VoiceService:
    def __init__(self) -> None:
        self.audio_dir = settings.audio_dir

    def synthesize(self, text: str, lang: str = "en") -> Tuple[Path, str]:
        lang_key = (lang or "en").lower()[:2]
        message = (text or "").strip() or DEFAULT_MESSAGES.get(lang_key, DEFAULT_MESSAGES["en"])
        digest = hashlib.md5(f"{lang_key}:{message}".encode("utf-8")).hexdigest()[:12]

        wav_path = self.audio_dir / f"alert_{lang_key}_{digest}.wav"
        mp3_path = self.audio_dir / f"alert_{lang_key}_{digest}.mp3"

        if wav_path.exists():
            return wav_path, f"/static/audio/{wav_path.name}"
        if mp3_path.exists():
            return mp3_path, f"/static/audio/{mp3_path.name}"

        try:
            import pyttsx3  # type: ignore
            engine = pyttsx3.init()
            engine.setProperty("rate", 165)
            engine.save_to_file(message, str(wav_path))
            engine.runAndWait()
            if wav_path.exists() and wav_path.stat().st_size > 100:
                return wav_path, f"/static/audio/{wav_path.name}"
        except Exception as exc:
            logger.debug("pyttsx3 unavailable (%s); trying gTTS", exc)

        try:
            from gtts import gTTS  # type: ignore
            tts_lang = "hi" if lang_key in ("hi", "bh") else ("bn" if lang_key == "bn" else "en")
            tts = gTTS(text=message, lang=tts_lang, slow=False)
            tts.save(str(mp3_path))
            if mp3_path.exists() and mp3_path.stat().st_size > 100:
                return mp3_path, f"/static/audio/{mp3_path.name}"
        except Exception as exc:
            logger.debug("gTTS unavailable (%s); using offline WAV chime fallback", exc)

        _generate_alert_wav(wav_path)
        return wav_path, f"/static/audio/{wav_path.name}"


voice_service = VoiceService()
