"""Voice STT endpoint smoke tests (no model download)."""

from __future__ import annotations

from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from gateway.server import build_app


@pytest.fixture
def client():
    app = build_app(initial_model=None)
    with TestClient(app) as c:
        yield c


def test_voice_status_without_engine(client, monkeypatch):
    monkeypatch.setattr(
        "gateway.server.get_engine",
        lambda: type("E", (), {"status": lambda self: {"available": False, "engine": "whisper.cpp", "error": "missing"}})(),
    )
    r = client.get("/api/voice/status")
    assert r.status_code == 200
    body = r.json()
    assert body["ok"] is True
    assert body["available"] is False


def test_voice_transcribe_requires_session_for_partial(client):
    r = client.post(
        "/api/voice/transcribe",
        content=b"\x00\x01",
        headers={"X-Voice-Final": "0"},
    )
    assert r.status_code == 400


def test_voice_transcribe_final_empty(client, monkeypatch):
    engine = MagicMock()
    engine.feed_pcm = MagicMock()
    engine.finalize_session = MagicMock(return_value="你好")
    monkeypatch.setattr("gateway.server.get_engine", lambda: engine)

    r = client.post(
        "/api/voice/transcribe",
        content=b"",
        headers={
            "X-Voice-Session": "sess1",
            "X-Voice-Final": "1",
            "X-Lang": "zh",
        },
    )
    assert r.status_code == 200
    assert r.json() == {"text": "你好", "partial": False}
    engine.finalize_session.assert_called_once_with("sess1")
