"""Offline speech-to-text via Vosk (no torch).

Models are downloaded on first use into ``<MINICPM_MODEL_DIR>/vosk/``.
"""

from __future__ import annotations

import json
import os
import threading
import urllib.request
import zipfile
from pathlib import Path
from typing import Any, Optional

from .log_setup import get_logger

log = get_logger()

# Small offline models — ~40–50 MB each.
MODEL_CATALOG: dict[str, tuple[str, str]] = {
    "zh": (
        "vosk-model-small-cn-0.22",
        "https://alphacephei.com/vosk/models/vosk-model-small-cn-0.22.zip",
    ),
    "zh-TW": (
        "vosk-model-small-cn-0.22",
        "https://alphacephei.com/vosk/models/vosk-model-small-cn-0.22.zip",
    ),
    "en": (
        "vosk-model-small-en-us-0.15",
        "https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip",
    ),
    "ja": (
        "vosk-model-small-ja-0.22",
        "https://alphacephei.com/vosk/models/vosk-model-small-ja-0.22.zip",
    ),
    "ko": (
        "vosk-model-small-ko-0.22",
        "https://alphacephei.com/vosk/models/vosk-model-small-ko-0.22.zip",
    ),
}

SAMPLE_RATE = 16_000


def _resolve_models_root() -> Path:
    env = os.environ.get("MINICPM_MODEL_DIR", "").strip()
    if env:
        return Path(env).expanduser() / "vosk"
    return Path.home() / ".minicpm" / "vosk-models"


def _lang_key(lang: str) -> str:
    lang = (lang or "zh").strip()
    if lang in MODEL_CATALOG:
        return lang
    base = lang.split("-")[0]
    return base if base in MODEL_CATALOG else "zh"


class VoiceSttEngine:
    """Streaming + one-shot PCM (16 kHz mono s16le) transcription."""

    def __init__(self, models_root: Optional[Path] = None) -> None:
        self.models_root = Path(models_root or _resolve_models_root())
        self._vosk: Any = None
        self._models: dict[str, Any] = {}
        self._sessions: dict[str, Any] = {}
        self._lock = threading.Lock()
        self._download_lock = threading.Lock()

    def _ensure_vosk(self) -> Any:
        if self._vosk is not None:
            return self._vosk
        try:
            import vosk  # type: ignore

            vosk.SetLogLevel(-1)
            self._vosk = vosk
            return vosk
        except ImportError as exc:
            raise RuntimeError(
                "vosk is not installed — run `uv sync` in minicpm-sidecar"
            ) from exc

    def status(self) -> dict:
        try:
            self._ensure_vosk()
            vosk_ok = True
            err = None
        except RuntimeError as exc:
            vosk_ok = False
            err = str(exc)
        return {
            "available": vosk_ok,
            "engine": "vosk",
            "sample_rate": SAMPLE_RATE,
            "models_dir": str(self.models_root),
            "error": err,
        }

    def _model_path(self, lang: str) -> Path:
        key = _lang_key(lang)
        name, _url = MODEL_CATALOG[key]
        return self.models_root / name

    def _download_model(self, lang: str) -> Path:
        key = _lang_key(lang)
        name, url = MODEL_CATALOG[key]
        target = self.models_root / name
        if target.exists() and any(target.iterdir()):
            return target
        with self._download_lock:
            if target.exists() and any(target.iterdir()):
                return target
            self.models_root.mkdir(parents=True, exist_ok=True)
            zip_path = self.models_root / f"{name}.zip"
            log.info("downloading vosk model %s …", name)
            urllib.request.urlretrieve(url, zip_path)
            with zipfile.ZipFile(zip_path, "r") as zf:
                zf.extractall(self.models_root)
            zip_path.unlink(missing_ok=True)
            # Archives unpack to a folder named like the model.
            if not target.exists():
                for child in self.models_root.iterdir():
                    if child.is_dir() and child.name.startswith("vosk-model"):
                        if child.name != name:
                            child.rename(target)
                        break
            if not target.exists():
                raise RuntimeError(f"vosk model extract failed: {name}")
            log.info("vosk model ready at %s", target)
            return target

    def _get_model(self, lang: str) -> Any:
        key = _lang_key(lang)
        if key in self._models:
            return self._models[key]
        vosk = self._ensure_vosk()
        path = self._download_model(lang)
        model = vosk.Model(str(path))
        self._models[key] = model
        return model

    def _get_recognizer(self, session_id: str, lang: str) -> Any:
        if not session_id:
            raise ValueError("session_id required")
        if session_id in self._sessions:
            return self._sessions[session_id]
        vosk = self._ensure_vosk()
        model = self._get_model(lang)
        rec = vosk.KaldiRecognizer(model, SAMPLE_RATE)
        rec.SetWords(False)
        self._sessions[session_id] = rec
        return rec

    def feed_pcm(self, session_id: str, pcm: bytes, lang: str) -> dict:
        if not pcm:
            return {"text": "", "partial": True}
        rec = self._get_recognizer(session_id, lang)
        with self._lock:
            if rec.AcceptWaveform(pcm):
                result = json.loads(rec.Result())
                text = (result.get("text") or "").strip()
                return {"text": text, "partial": False}
            partial = json.loads(rec.PartialResult())
            text = (partial.get("partial") or "").strip()
            return {"text": text, "partial": True}

    def finalize_session(self, session_id: str) -> str:
        rec = self._sessions.pop(session_id, None)
        if not rec:
            return ""
        with self._lock:
            result = json.loads(rec.FinalResult())
        return (result.get("text") or "").strip()

    def discard_session(self, session_id: str) -> None:
        self._sessions.pop(session_id, None)

    def transcribe_once(self, pcm: bytes, lang: str) -> str:
        if not pcm:
            return ""
        vosk = self._ensure_vosk()
        model = self._get_model(lang)
        rec = vosk.KaldiRecognizer(model, SAMPLE_RATE)
        rec.SetWords(False)
        with self._lock:
            rec.AcceptWaveform(pcm)
            result = json.loads(rec.FinalResult())
        return (result.get("text") or "").strip()


# Module singleton — lazy, safe to import without vosk installed at import time.
_engine: Optional[VoiceSttEngine] = None


def get_engine() -> VoiceSttEngine:
    global _engine
    if _engine is None:
        _engine = VoiceSttEngine()
    return _engine
