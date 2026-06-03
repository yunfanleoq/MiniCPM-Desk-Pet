"""Speech-to-text engine selector."""

from __future__ import annotations

import os
from typing import Protocol


class SttEngine(Protocol):
    def status(self) -> dict: ...
    def feed_pcm(self, session_id: str, pcm: bytes, lang: str) -> dict: ...
    def finalize_session(self, session_id: str) -> str: ...
    def discard_session(self, session_id: str) -> None: ...
    def transcribe_once(self, pcm: bytes, lang: str) -> str: ...


def get_engine() -> SttEngine:
    kind = os.environ.get("MINICPM_STT_ENGINE", "whisper").strip().lower()
    if kind == "vosk":
        from .stt_vosk import get_engine as get_vosk

        return get_vosk()
    from .stt_whisper import get_engine as get_whisper

    return get_whisper()
