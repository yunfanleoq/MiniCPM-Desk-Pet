"use strict";
// MiniCPM voice I/O — mic capture + VAD + sidecar Vosk STT + TTS.
//
// Web Speech API does not work in Electron (no Google speech keys). We
// capture PCM locally, stream partial transcripts from the sidecar while
// the user speaks, and auto-submit once they pause.

(function (global) {
  const SAMPLE_RATE = 16000;
  const SILENCE_THRESHOLD = 0.012;
  const SILENCE_MS = 850;
  const PARTIAL_INTERVAL_MS = 1800;
  const MIN_SPEECH_MS = 250;

  function langToSpeechLocale(lang) {
    const map = {
      en: "en-US",
      zh: "zh-CN",
      "zh-TW": "zh-TW",
      ko: "ko-KR",
      ja: "ja-JP",
    };
    return map[lang] || lang || "zh-CN";
  }

  function stripForTts(text) {
    if (!text) return "";
    return String(text)
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[#>*_~\-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function floatTo16BitPCM(float32) {
    const out = new Int16Array(float32.length);
    for (let i = 0; i < float32.length; i++) {
      const s = Math.max(-1, Math.min(1, float32[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }

  function downsampleTo16k(float32, fromRate) {
    if (fromRate === SAMPLE_RATE) return floatTo16BitPCM(float32);
    const ratio = fromRate / SAMPLE_RATE;
    const outLen = Math.max(1, Math.floor(float32.length / ratio));
    const out = new Int16Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const idx = Math.min(float32.length - 1, Math.floor(i * ratio));
      const s = Math.max(-1, Math.min(1, float32[idx]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }

  function concatInt16(chunks) {
    let total = 0;
    for (const c of chunks) total += c.length;
    const out = new Int16Array(total);
    let off = 0;
    for (const c of chunks) {
      out.set(c, off);
      off += c.length;
    }
    return out;
  }

  function newSessionId() {
    return "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  const voiceProfiles = global.ClawdMinicpmVoiceProfiles || null;

  function createVoiceController(opts) {
    const {
      getLang = () => "zh",
      getVoiceProfile = () => (voiceProfiles ? voiceProfiles.DEFAULT_VOICE_PROFILE : { gender: "female", style: "gentle" }),
      getSidecarUrl = () => "http://127.0.0.1:18765",
      onInterim = () => {},
      onSubmit = () => {},
      onStateChange = () => {},
      onError = () => {},
    } = opts || {};

    let wanted = false;
    let paused = false;
    let submitting = false;
    let ttsEnabled = true;
    let voiceProfileOverride = null;

    let stream = null;
    let audioCtx = null;
    let processor = null;
    let source = null;

    let speechActive = false;
    let speechStartedAt = 0;
    let silenceSince = null;
    let lastDisplayed = "";
    let pcmChunks = [];
    let sentSamples = 0;
    let voiceSessionId = null;
    let partialTimer = null;
    let currentUtterance = null;

    function setState(state) {
      try { onStateChange(state); } catch {}
    }

    function clearPartialTimer() {
      if (partialTimer) {
        clearInterval(partialTimer);
        partialTimer = null;
      }
    }

    async function apiTranscribe(pcmBytes, { final = false } = {}) {
      const url = getSidecarUrl().replace(/\/$/, "") + "/api/voice/transcribe";
      const headers = {
        "Content-Type": "application/octet-stream",
        "X-Lang": getLang(),
        "X-Voice-Session": voiceSessionId || "",
        "X-Voice-Final": final ? "1" : "0",
      };
      const r = await fetch(url, { method: "POST", headers, body: pcmBytes });
      if (!r.ok) {
        let msg = "transcribe-failed";
        try {
          const j = await r.json();
          msg = j.error || j.detail || msg;
        } catch {
          try { msg = await r.text(); } catch {}
        }
        throw new Error(msg);
      }
      return r.json();
    }

    function allPcmBytes() {
      return concatInt16(pcmChunks).buffer;
    }

    function unsentPcmBytes() {
      const all = concatInt16(pcmChunks);
      if (sentSamples >= all.length) return new ArrayBuffer(0);
      return all.subarray(sentSamples).buffer;
    }

    async function pushPartial() {
      if (!speechActive || !voiceSessionId || paused || submitting) return;
      const chunk = unsentPcmBytes();
      if (!chunk.byteLength) return;
      try {
        const res = await apiTranscribe(chunk, { final: false });
        sentSamples = concatInt16(pcmChunks).length;
        const text = (res && res.text) || "";
        if (text && text !== lastDisplayed) {
          lastDisplayed = text;
          onInterim(text);
          setState("listening");
        }
      } catch (err) {
        console.warn("[voice] partial transcribe:", err);
      }
    }

    function startPartialTimer() {
      clearPartialTimer();
      partialTimer = setInterval(() => { void pushPartial(); }, PARTIAL_INTERVAL_MS);
    }

    async function finalizeSpeech() {
      if (!speechActive || submitting) return;
      speechActive = false;
      silenceSince = null;
      clearPartialTimer();

      const duration = Date.now() - speechStartedAt;
      if (duration < MIN_SPEECH_MS) {
        pcmChunks = [];
        sentSamples = 0;
        voiceSessionId = null;
        lastDisplayed = "";
        onInterim("");
        return;
      }

      const pcm = allPcmBytes();
      pcmChunks = [];
      sentSamples = 0;

      if (!pcm.byteLength || !voiceSessionId) {
        voiceSessionId = null;
        lastDisplayed = "";
        onInterim("");
        return;
      }

      submitting = true;
      setState("transcribing");
      try {
        const tail = unsentPcmBytes();
        if (tail.byteLength) {
          await apiTranscribe(tail, { final: false });
        }
        const res = await apiTranscribe(new ArrayBuffer(0), { final: true });
        const text = ((res && res.text) || lastDisplayed || "").trim();
        lastDisplayed = "";
        voiceSessionId = null;
        onInterim(text);
        if (text) {
          onInterim("");
          await Promise.resolve(onSubmit(text));
        } else {
          onInterim("");
        }
      } catch (err) {
        onError(err && err.message ? err.message : "transcribe-failed");
        onInterim("");
      } finally {
        submitting = false;
        if (wanted && !paused) setState("listening");
      }
    }

    function handleVad(rms) {
      if (!wanted || paused || submitting) return;
      const now = Date.now();

      if (rms >= SILENCE_THRESHOLD) {
        silenceSince = null;
        if (!speechActive) {
          speechActive = true;
          speechStartedAt = now;
          voiceSessionId = newSessionId();
          pcmChunks = [];
          sentSamples = 0;
          lastDisplayed = "";
          startPartialTimer();
          setState("listening");
        }
      } else if (speechActive) {
        if (silenceSince == null) silenceSince = now;
        if (now - silenceSince >= SILENCE_MS) {
          void finalizeSpeech();
        }
      }
    }

    function appendPcm(int16) {
      if (!speechActive || paused || submitting) return;
      pcmChunks.push(int16);
    }

    async function startCapture() {
      if (stream) return;
      if (!global.navigator || !global.navigator.mediaDevices) {
        throw new Error("unsupported");
      }
      stream = await global.navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      audioCtx = new (global.AudioContext || global.webkitAudioContext)({
        sampleRate: SAMPLE_RATE,
      });
      const fromRate = audioCtx.sampleRate;
      source = audioCtx.createMediaStreamSource(stream);
      processor = audioCtx.createScriptProcessor(4096, 1, 1);
      processor.onaudioprocess = (event) => {
        if (!wanted || paused) return;
        const input = event.inputBuffer.getChannelData(0);
        let sum = 0;
        for (let i = 0; i < input.length; i++) sum += input[i] * input[i];
        const rms = Math.sqrt(sum / input.length);
        handleVad(rms);
        if (speechActive) {
          appendPcm(downsampleTo16k(input, fromRate));
        }
      };
      source.connect(processor);
      processor.connect(audioCtx.destination);
    }

    function stopCapture() {
      clearPartialTimer();
      speechActive = false;
      silenceSince = null;
      pcmChunks = [];
      sentSamples = 0;
      voiceSessionId = null;
      lastDisplayed = "";
      if (processor) {
        try { processor.disconnect(); } catch {}
        processor.onaudioprocess = null;
        processor = null;
      }
      if (source) {
        try { source.disconnect(); } catch {}
        source = null;
      }
      if (audioCtx) {
        try { audioCtx.close(); } catch {}
        audioCtx = null;
      }
      if (stream) {
        for (const t of stream.getTracks()) {
          try { t.stop(); } catch {}
        }
        stream = null;
      }
    }

    async function start() {
      wanted = true;
      paused = false;
      try {
        await startCapture();
        setState("listening");
        return true;
      } catch (err) {
        wanted = false;
        const msg = err && err.name === "NotAllowedError" ? "not-allowed" : (err.message || "start-failed");
        onError(msg);
        return false;
      }
    }

    function stop() {
      wanted = false;
      paused = false;
      stopCapture();
      onInterim("");
      setState("idle");
    }

    function pauseListening() {
      paused = true;
      clearPartialTimer();
      if (speechActive) {
        speechActive = false;
        silenceSince = null;
        pcmChunks = [];
        sentSamples = 0;
        voiceSessionId = null;
        lastDisplayed = "";
      }
      setState("paused");
    }

    async function resumeListening() {
      if (!wanted) return;
      paused = false;
      onInterim("");
      try {
        if (!stream) await startCapture();
        setState("listening");
      } catch (err) {
        onError(err && err.message ? err.message : "resume-failed");
      }
    }

    function cancelTts() {
      if (global.speechSynthesis) {
        try { global.speechSynthesis.cancel(); } catch {}
      }
      currentUtterance = null;
    }

    function resolveVoiceProfile() {
      if (voiceProfileOverride && voiceProfiles) {
        return voiceProfiles.normalizeProfile(voiceProfileOverride);
      }
      try {
        const fromCb = getVoiceProfile();
        if (voiceProfiles) return voiceProfiles.normalizeProfile(fromCb);
        return fromCb || { gender: "female", style: "gentle" };
      } catch {
        return voiceProfiles ? voiceProfiles.DEFAULT_VOICE_PROFILE : { gender: "female", style: "gentle" };
      }
    }

    async function loadVoicesForSpeak() {
      if (voiceProfiles && typeof voiceProfiles.ensureVoicesLoaded === "function") {
        return voiceProfiles.ensureVoicesLoaded();
      }
      return global.speechSynthesis ? (global.speechSynthesis.getVoices() || []) : [];
    }

    function speak(text, lang) {
      if (!ttsEnabled || !global.speechSynthesis) return Promise.resolve();
      const plain = stripForTts(text);
      if (!plain) return Promise.resolve();
      cancelTts();
      const resolvedLang = lang || getLang();
      const profile = resolveVoiceProfile();
      return loadVoicesForSpeak().then((voices) => new Promise((resolve) => {
        const utter = new SpeechSynthesisUtterance(plain);
        if (voiceProfiles) {
          voiceProfiles.applyProfileToUtterance(utter, profile, resolvedLang, voices);
        } else {
          utter.lang = langToSpeechLocale(resolvedLang);
          utter.rate = 1.0;
        }
        utter.onend = () => {
          currentUtterance = null;
          if (wanted && !paused) setState("listening");
          resolve();
        };
        utter.onerror = () => {
          currentUtterance = null;
          resolve();
        };
        currentUtterance = utter;
        setState("speaking");
        try { global.speechSynthesis.speak(utter); } catch { resolve(); }
      }));
    }

    function setVoiceProfile(profile) {
      if (voiceProfiles) voiceProfileOverride = voiceProfiles.normalizeProfile(profile);
      else voiceProfileOverride = profile || null;
    }

    function setTtsEnabled(on) {
      ttsEnabled = !!on;
      if (!ttsEnabled) cancelTts();
    }

    function isSupported() {
      return !!(global.navigator && global.navigator.mediaDevices
        && typeof global.navigator.mediaDevices.getUserMedia === "function");
    }

    function isActive() {
      return wanted;
    }

    return {
      isSupported,
      isActive,
      start,
      stop,
      pauseListening,
      resumeListening,
      speak,
      cancelTts,
      setTtsEnabled,
      setVoiceProfile,
    };
  }

  global.ClawdMinicpmVoice = {
    createVoiceController,
    langToSpeechLocale,
    stripForTts,
    isSupported: () => !!(global.navigator && global.navigator.mediaDevices
      && typeof global.navigator.mediaDevices.getUserMedia === "function"),
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
