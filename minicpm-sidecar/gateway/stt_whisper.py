"""Offline speech-to-text via whisper.cpp ``whisper-cli`` (no torch).

Binary: ``minicpm-sidecar/bin/<triple>/whisper-cli[.exe]`` (see
``scripts/fetch-whisper-release.*``).

Model: ``ggml-base-q5_1.bin`` (~57 MB) downloaded on first use into
``<MINICPM_MODEL_DIR>/whisper/``.
"""

from __future__ import annotations

import json
import os
import platform
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
import wave
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

from .log_setup import get_logger

log = get_logger()

SAMPLE_RATE = 16_000

# Multilingual quantised model — good CN/EN balance without small.en.
DEFAULT_MODEL = os.environ.get("MINICPM_WHISPER_MODEL", "base-q5_1").strip()
MODEL_FILES: dict[str, tuple[str, str]] = {
    "base-q5_1": (
        "ggml-base-q5_1.bin",
        "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base-q5_1.bin",
    ),
    "base": (
        "ggml-base.bin",
        "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin",
    ),
    "small-q5_1": (
        "ggml-small-q5_1.bin",
        "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin",
    ),
}

WHISPER_LANG = {
    "zh": "zh",
    "zh-TW": "zh",
    "en": "en",
    "ja": "ja",
    "ko": "ko",
}


def _platform_triple() -> str:
    sys_name = platform.system()
    machine = platform.machine().lower()
    if sys_name == "Windows":
        return "win-arm64" if machine in ("arm64", "aarch64") else "win-x64"
    if sys_name == "Darwin":
        return "mac-arm64" if machine in ("arm64", "aarch64") else "mac-x64"
    return "linux-arm64" if machine in ("arm64", "aarch64") else "linux-x64"


def _resolve_models_root() -> Path:
    env = os.environ.get("MINICPM_MODEL_DIR", "").strip()
    if env:
        return Path(env).expanduser() / "whisper"
    return Path.home() / ".minicpm" / "whisper-models"


def _whisper_lang(lang: str) -> str:
    lang = (lang or "zh").strip()
    if lang in WHISPER_LANG:
        return WHISPER_LANG[lang]
    base = lang.split("-")[0]
    return WHISPER_LANG.get(base, "auto")


def _candidate_binary_paths() -> list[Path]:
    sys_name = platform.system()
    exe = "whisper-cli.exe" if sys_name == "Windows" else "whisper-cli"
    out: list[Path] = []
    override = os.environ.get("MINICPM_WHISPER_CLI", "").strip()
    if override:
        out.append(Path(override).expanduser())
    if getattr(sys, "frozen", False):
        base = Path(sys.executable).resolve().parent
        out.append(base / exe)
    pkg_root = Path(__file__).resolve().parent.parent
    triple = _platform_triple()
    out.append(pkg_root / "bin" / triple / exe)
    out.append(pkg_root / "bin" / triple / "Release" / exe)
    which = shutil_which(exe)
    if which:
        out.append(Path(which))
    return out


def shutil_which(name: str) -> Optional[str]:
    from shutil import which

    return which(name)


def _resolve_binary() -> Path:
    for cand in _candidate_binary_paths():
        try:
            if cand.is_file():
                return cand.resolve()
        except OSError:
            continue
    triple = _platform_triple()
    raise RuntimeError(
        "找不到 whisper-cli。请运行：cd minicpm-sidecar && "
        f"./scripts/fetch-whisper-release.ps1（Windows）或 ./scripts/fetch-whisper-release.sh"
        f" — 期望路径 bin/{triple}/whisper-cli"
    )


@dataclass
class _Session:
    pcm: bytearray = field(default_factory=bytearray)
    lang: str = "zh"
    last_partial_at: float = 0.0
    last_partial_text: str = ""


class WhisperSttEngine:
    """PCM buffer per session; whisper runs on pause or throttled partial."""

    def __init__(self, models_root: Optional[Path] = None) -> None:
        self.models_root = Path(models_root or _resolve_models_root())
        self._sessions: dict[str, _Session] = {}
        self._lock = threading.Lock()
        self._download_lock = threading.Lock()
        self._cli: Optional[Path] = None
        self._model_path: Optional[Path] = None
        # Partial whisper passes are CPU-heavy — throttle (~1.8s) and need ≥1s audio.
        self._partial_interval_s = float(os.environ.get("MINICPM_WHISPER_PARTIAL_S", "1.8"))
        self._partial_min_bytes = int(SAMPLE_RATE * 2 * 1.0)

    def _ensure_cli(self) -> Path:
        if self._cli is None:
            self._cli = _resolve_binary()
        return self._cli

    def _ensure_model(self) -> Path:
        if self._model_path is not None and self._model_path.is_file():
            return self._model_path
        key = DEFAULT_MODEL if DEFAULT_MODEL in MODEL_FILES else "base-q5_1"
        filename, url = MODEL_FILES[key]
        target = self.models_root / filename
        if target.is_file() and target.stat().st_size > 1_000_000:
            self._model_path = target
            return target
        with self._download_lock:
            if target.is_file() and target.stat().st_size > 1_000_000:
                self._model_path = target
                return target
            self.models_root.mkdir(parents=True, exist_ok=True)
            log.info("downloading whisper model %s …", filename)
            tmp = target.with_suffix(".bin.part")
            urllib.request.urlretrieve(url, tmp)
            tmp.replace(target)
            log.info("whisper model ready at %s", target)
            self._model_path = target
            return target

    def status(self) -> dict:
        try:
            cli = self._ensure_cli()
            model_name = MODEL_FILES.get(DEFAULT_MODEL, MODEL_FILES["base-q5_1"])[0]
            model_path = self.models_root / model_name
            return {
                "available": True,
                "engine": "whisper.cpp",
                "sample_rate": SAMPLE_RATE,
                "binary": str(cli),
                "model": str(model_path),
                "model_ready": model_path.is_file(),
                "models_dir": str(self.models_root),
                "error": None,
            }
        except RuntimeError as exc:
            return {
                "available": False,
                "engine": "whisper.cpp",
                "sample_rate": SAMPLE_RATE,
                "models_dir": str(self.models_root),
                "error": str(exc),
            }

    def _session(self, session_id: str, lang: str) -> _Session:
        if session_id not in self._sessions:
            self._sessions[session_id] = _Session(lang=_whisper_lang(lang))
        sess = self._sessions[session_id]
        if lang:
            sess.lang = _whisper_lang(lang)
        return sess

    def _pcm_to_wav(self, pcm: bytes, wav_path: Path) -> None:
        with wave.open(str(wav_path), "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(SAMPLE_RATE)
            wf.writeframes(pcm)

    def _run_whisper(self, pcm: bytes, lang: str) -> str:
        if not pcm:
            return ""
        cli = self._ensure_cli()
        model = self._ensure_model()
        threads = os.environ.get("MINICPM_WHISPER_THREADS", "4")
        with tempfile.TemporaryDirectory(prefix="minicpm-whisper-") as tmpdir:
            tmp = Path(tmpdir)
            wav = tmp / "utt.wav"
            out_prefix = tmp / "out"
            self._pcm_to_wav(pcm, wav)
            cmd = [
                str(cli),
                "-m", str(model),
                "-f", str(wav),
                "-l", _whisper_lang(lang),
                "-nt", "-np",
                "-oj", "-of", str(out_prefix),
                "-t", str(threads),
            ]
            proc = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                timeout=int(os.environ.get("MINICPM_WHISPER_TIMEOUT_S", "120")),
                cwd=str(cli.parent),
            )
            if proc.returncode != 0:
                err = (proc.stderr or proc.stdout or "").strip()
                raise RuntimeError(err or "whisper-cli failed")
            json_path = Path(str(out_prefix) + ".json")
            if json_path.is_file():
                data = json.loads(json_path.read_text(encoding="utf-8"))
                parts: list[str] = []
                for seg in data.get("transcription") or []:
                    if isinstance(seg, dict):
                        t = (seg.get("text") or "").strip()
                        if t:
                            parts.append(t)
                text = " ".join(parts).strip()
                if text:
                    return text
            # Fallback: stdout may contain the transcript with -np.
            return (proc.stdout or "").strip()

    def feed_pcm(self, session_id: str, pcm: bytes, lang: str) -> dict:
        if not session_id:
            raise ValueError("session_id required")
        sess = self._session(session_id, lang)
        if pcm:
            sess.pcm.extend(pcm)
        now = time.time()
        if (
            len(sess.pcm) >= self._partial_min_bytes
            and (now - sess.last_partial_at) >= self._partial_interval_s
        ):
            with self._lock:
                text = self._run_whisper(bytes(sess.pcm), sess.lang)
            sess.last_partial_at = now
            sess.last_partial_text = text
            return {"text": text, "partial": True}
        return {"text": sess.last_partial_text, "partial": True}

    def finalize_session(self, session_id: str) -> str:
        sess = self._sessions.pop(session_id, None)
        if not sess or not sess.pcm:
            return ""
        with self._lock:
            return self._run_whisper(bytes(sess.pcm), sess.lang)

    def discard_session(self, session_id: str) -> None:
        self._sessions.pop(session_id, None)

    def transcribe_once(self, pcm: bytes, lang: str) -> str:
        if not pcm:
            return ""
        with self._lock:
            return self._run_whisper(pcm, lang)


_engine: Optional[WhisperSttEngine] = None


def get_engine() -> WhisperSttEngine:
    global _engine
    if _engine is None:
        _engine = WhisperSttEngine()
    return _engine
