"""Audio TTS generator using edge-tts / gTTS with graceful offline fallback."""

from __future__ import annotations

import io
from typing import Literal, Optional


async def synthesize_speech_mp3(
    text: str, language: Literal["en", "hi"] = "en"
) -> tuple[Optional[bytes], str, Optional[str]]:
    """Generate MP3 speech audio via edge-tts, falling back to gTTS or browser TTS signal."""
    clean_text = text.strip()
    if not clean_text:
        return None, "none", "Empty narration text."

    # 1. Try edge-tts (natural Indian English & Hindi neural voices)
    try:
        import edge_tts

        voice = "en-IN-NeerjaNeural" if language == "en" else "hi-IN-SwaraNeural"
        communicate = edge_tts.Communicate(clean_text, voice=voice, rate="-5%")
        buf = io.BytesIO()
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                buf.write(chunk["data"])
        audio_bytes = buf.getvalue()
        if audio_bytes:
            return audio_bytes, "edge-tts", None
    except Exception as exc:
        edge_err = str(exc)
    else:
        edge_err = "Empty audio stream from edge-tts"

    # 2. Fallback to gTTS
    try:
        from gtts import gTTS

        tts = gTTS(text=clean_text, lang="hi" if language == "hi" else "en", tld="co.in")
        buf = io.BytesIO()
        tts.write_to_fp(buf)
        audio_bytes = buf.getvalue()
        if audio_bytes:
            return audio_bytes, "gTTS", None
    except Exception as exc:
        gtts_err = str(exc)
    else:
        gtts_err = "Empty audio stream from gTTS"

    return None, "browser_fallback", f"Offline TTS fallback required (edge-tts: {edge_err}; gTTS: {gtts_err})"
