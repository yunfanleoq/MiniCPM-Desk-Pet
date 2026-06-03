"""Unit tests for whisper STT helpers (no binary/model)."""

from __future__ import annotations

from gateway.stt_whisper import WhisperSttEngine, _whisper_lang


def test_whisper_lang_mapping():
    assert _whisper_lang("zh") == "zh"
    assert _whisper_lang("zh-TW") == "zh"
    assert _whisper_lang("en") == "en"
    assert _whisper_lang("xx") == "auto"


def test_session_accumulates_pcm():
    eng = WhisperSttEngine()
    sid = "s1"
    r1 = eng.feed_pcm(sid, b"\x00" * 100, "zh")
    assert r1["partial"] is True
    assert eng._sessions[sid].pcm  # noqa: SLF001 — intentional


def test_finalize_empty_session():
    eng = WhisperSttEngine()
    assert eng.finalize_session("missing") == ""
