"use strict";
// Shared TTS voice profile presets — gender + personality style.
// Used by minicpm-voice.js (chat bubble) and settings preview.

(function (global) {
  const VOICE_GENDERS = Object.freeze(["female", "male"]);
  const VOICE_STYLES = Object.freeze(["gentle", "lively", "cheerful", "sunny"]);
  const DEFAULT_VOICE_PROFILE = Object.freeze({ gender: "female", style: "gentle" });

  const STYLE_PRESETS = Object.freeze({
    gentle: { rate: 0.88, pitch: 0.92, volume: 1.0 },
    lively: { rate: 1.15, pitch: 1.12, volume: 1.0 },
    cheerful: { rate: 1.05, pitch: 1.06, volume: 1.0 },
    sunny: { rate: 1.12, pitch: 1.08, volume: 1.0 },
  });

  const FEMALE_HINTS = [
    /female/i, /woman/i, /girl/i, /女/, /huihui/i, /yaoyao/i, /xiaoxiao/i,
    /xiaoyi/i, /meijia/i, /hanhan/i, /zira/i, /samantha/i, /victoria/i,
    /karen/i, /moira/i, /tessa/i, /ayumi/i, /heami/i, /yuna/i,
  ];
  const MALE_HINTS = [
    /male/i, /man/i, /boy/i, /男/, /kangkang/i, /yunxi/i, /yunyang/i,
    /yunjian/i, /david/i, /mark/i, /daniel/i, /george/i, /james/i,
    /ichiro/i, /hirokazu/i,
  ];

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

  function normalizeProfile(input) {
    const out = { ...DEFAULT_VOICE_PROFILE };
    if (!input || typeof input !== "object") return out;
    if (VOICE_GENDERS.includes(input.gender)) out.gender = input.gender;
    if (VOICE_STYLES.includes(input.style)) out.style = input.style;
    return out;
  }

  function voiceHaystack(voice) {
    return `${voice.name || ""} ${voice.voiceURI || ""}`.toLowerCase();
  }

  function genderScore(voice, gender) {
    const hay = voiceHaystack(voice);
    const hints = gender === "male" ? MALE_HINTS : FEMALE_HINTS;
    for (const re of hints) {
      if (re.test(hay)) return 2;
    }
    const opposite = gender === "male" ? FEMALE_HINTS : MALE_HINTS;
    for (const re of opposite) {
      if (re.test(hay)) return -2;
    }
    return 0;
  }

  function langScore(voice, locale) {
    const vlang = (voice.lang || "").toLowerCase();
    const loc = (locale || "").toLowerCase();
    if (!vlang || !loc) return 0;
    if (vlang === loc) return 3;
    if (vlang.startsWith(loc.split("-")[0])) return 2;
    if (loc.startsWith(vlang.split("-")[0])) return 1;
    return 0;
  }

  function pickVoice(voices, profile, lang) {
    const list = Array.isArray(voices) ? voices.filter(Boolean) : [];
    if (!list.length) return null;
    const normalized = normalizeProfile(profile);
    const locale = langToSpeechLocale(lang);
    let best = null;
    let bestScore = -Infinity;
    for (const voice of list) {
      let score = langScore(voice, locale) * 10 + genderScore(voice, normalized.gender);
      if (voice.default) score += 0.5;
      if (score > bestScore) {
        bestScore = score;
        best = voice;
      }
    }
    return best;
  }

  function applyProfileToUtterance(utter, profile, lang, voices) {
    const normalized = normalizeProfile(profile);
    const preset = STYLE_PRESETS[normalized.style] || STYLE_PRESETS.gentle;
    utter.lang = langToSpeechLocale(lang);
    utter.rate = preset.rate;
    utter.pitch = preset.pitch;
    utter.volume = preset.volume;
    const voice = pickVoice(voices, normalized, lang);
    if (voice) utter.voice = voice;
    return normalized;
  }

  function previewSampleText(lang) {
    const map = {
      en: "Hi! I'm your desk pet. Nice to meet you.",
      zh: "你好，我是你的桌宠，很高兴认识你。",
      "zh-TW": "你好，我是你的桌寵，很高興認識你。",
      ko: "안녕! 나는 네 데스크 펫이야. 만나서 반가워.",
      ja: "こんにちは、デスクペットだよ。よろしくね。",
    };
    return map[lang] || map.zh;
  }

  let voicesCache = null;
  let voicesPromise = null;

  function readVoicesSync() {
    if (!global.speechSynthesis) return [];
    return global.speechSynthesis.getVoices() || [];
  }

  function ensureVoicesLoaded() {
    const current = readVoicesSync();
    if (current.length) {
      voicesCache = current;
      return Promise.resolve(current);
    }
    if (voicesPromise) return voicesPromise;
    voicesPromise = new Promise((resolve) => {
      if (!global.speechSynthesis) {
        resolve([]);
        return;
      }
      const finish = () => {
        voicesCache = readVoicesSync();
        resolve(voicesCache);
      };
      global.speechSynthesis.addEventListener("voiceschanged", finish, { once: true });
      setTimeout(finish, 250);
    });
    return voicesPromise;
  }

  function speakPreview(text, profile, lang) {
    if (!global.speechSynthesis) return Promise.resolve(false);
    const plain = String(text || "").trim();
    if (!plain) return Promise.resolve(false);
    return ensureVoicesLoaded().then((voices) => new Promise((resolve) => {
      try { global.speechSynthesis.cancel(); } catch {}
      const utter = new SpeechSynthesisUtterance(plain);
      applyProfileToUtterance(utter, profile, lang, voices);
      utter.onend = () => resolve(true);
      utter.onerror = () => resolve(false);
      try { global.speechSynthesis.speak(utter); } catch { resolve(false); }
    }));
  }

  global.ClawdMinicpmVoiceProfiles = {
    VOICE_GENDERS,
    VOICE_STYLES,
    DEFAULT_VOICE_PROFILE,
    STYLE_PRESETS,
    normalizeProfile,
    pickVoice,
    applyProfileToUtterance,
    previewSampleText,
    ensureVoicesLoaded,
    speakPreview,
    langToSpeechLocale,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
