import { buildVoiceDirection } from './VoiceStyleDirector.js';
import { VOICE_FILES } from '../data/voiceManifest.js';

// Web Audio API Synthesizer + Sistem Voice Bahasa Indonesia Berbasis Style Instruction!
// 1. Mode Bawaan: Clause-by-clause prosody (memecah per kalimat dengan emosi, tempo cepat, & jeda pendek + memilih suara Neural/Natural terbaik).
// 2. Mode Gemini TTS (Opsional via API Key di Setelan HP): Mengirim langsung Style Instruction (Peran + Tempo + Emosi per Kalimat) ke gemini-3.8-flash-tts!

const GEMINI_KEY_STORAGE = 'garasi17_gemini_tts_key';

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.voiceEnabled = true;
    this.initialized = false;

    this.engineOsc = null;
    this.engineGain = null;
    this.droneGain = null;
    this.stepTimer = 0;

    this.availableVoices = [];
    this.speechSequenceId = 0;
    this.activeAudioSource = null;
    this.ttsCache = new Map();
    this.geminiApiKey = '';

    try {
      this.geminiApiKey = localStorage.getItem(GEMINI_KEY_STORAGE) || '';
    } catch (_) {}

    this._initSpeechVoices();
  }

  _initSpeechVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      this.availableVoices = window.speechSynthesis.getVoices() || [];
    };
    loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }

  setGeminiApiKey(keyStr) {
    this.geminiApiKey = (keyStr || '').trim();
    try {
      if (this.geminiApiKey) localStorage.setItem(GEMINI_KEY_STORAGE, this.geminiApiKey);
      else localStorage.removeItem(GEMINI_KEY_STORAGE);
    } catch (_) {}
  }

  getGeminiApiKey() {
    return this.geminiApiKey;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);

      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'triangle';
      this.engineOsc.frequency.value = 55;

      const engineFilter = this.ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 240;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0;

      this.engineOsc.connect(engineFilter);
      engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.master);
      this.engineOsc.start();
      this.engineFilter = engineFilter;

      const droneOsc = this.ctx.createOscillator();
      droneOsc.type = 'sine';
      droneOsc.frequency.value = 52;
      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.value = 0.0;
      droneOsc.connect(this.droneGain);
      this.droneGain.connect(this.master);
      droneOsc.start();

      this.initialized = true;
      this._startMusic();
    } catch (_) {}
  }

  // Soundtrack sintetis bernuansa pelog, volume diatur sendiri lewat slider
  _startMusic() {
    let vol = 0.25;
    try { vol = Number(localStorage.getItem('garasi17_music') ?? 0.25); } catch (_) {}
    const bus = this.ctx.createGain();
    bus.gain.value = vol * 0.5;
    bus.connect(this.master);
    const tone = (freq, at, len, peak, type) => {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(peak, at + (type === 'sine' ? 1.2 : 0.02));
      g.gain.exponentialRampToValueAtTime(0.0001, at + len);
      o.connect(g);
      g.connect(bus);
      o.start(at);
      o.stop(at + len);
    };
    const scale = [293.7, 311.1, 349.2, 440, 466.2, 587.3];
    let bar = 0;
    setInterval(() => {
      if (this.muted || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime + 0.1;
      const root = [146.8, 116.5, 174.6, 110][bar % 4];
      tone(root, t, 5, 0.22, 'sine');
      tone(root * 1.5, t, 5, 0.1, 'sine');
      [0, 0.9, 1.8, 3.0, 3.6].forEach((d, i) => tone(scale[(bar * 2 + i * 3) % 6], t + d, 1.4, 0.12, 'triangle'));
      bar++;
    }, 4600);

    const label = document.createElement('label');
    label.textContent = '🎵 ';
    label.style.cssText = 'position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9999;background:#000a;color:#fff;padding:6px 10px;border-radius:20px';
    const range = document.createElement('input');
    Object.assign(range, { type: 'range', min: 0, max: 1, step: 0.05, value: vol });
    range.style.width = '80px';
    range.oninput = () => {
      bus.gain.value = range.value * 0.5;
      try { localStorage.setItem('garasi17_music', range.value); } catch (_) {}
    };
    label.append(range);
    document.body.append(label);
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) {
      this.stopDialogueVoice();
      this.silenceContinuous();
    }
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.55, this.ctx.currentTime, 0.08);
    }
  }

  setVoiceEnabled(enabled) {
    this.voiceEnabled = enabled;
    if (!enabled) this.stopDialogueVoice();
  }

  silenceContinuous() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.engineGain) this.engineGain.gain.setTargetAtTime(0.0, now, 0.05);
    if (this.droneGain) this.droneGain.gain.setTargetAtTime(0.0, now, 0.05);
  }

  stopDialogueVoice() {
    this.speechSequenceId++;
    if (this._pauseTimeout) {
      clearTimeout(this._pauseTimeout);
      this._pauseTimeout = null;
    }
    if (this.activeAudioSource) {
      try {
        this.activeAudioSource.stop();
      } catch (_) {}
      this.activeAudioSource = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
  }

  // Memilih suara BERBEDA dan paling natural per karakter (memanfaatkan suara Natural/Online id-ID & ms-MY jika tersedia!)
  _pickDistinctNaturalVoice(profile) {
    const voices = window.speechSynthesis.getVoices() || this.availableVoices;
    const isFemale = profile.gender === 'female';

    const idVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('id'));
    const msVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('ms'));
    const pool = [...idVoices, ...msVoices];
    if (pool.length === 0) return null;

    const scoreVoice = (v) => {
      const n = (v.name || '').toLowerCase();
      const lang = (v.lang || '').toLowerCase();
      let score = lang.startsWith('id') ? 30 : 18;
      if (n.includes('natural') || n.includes('neural') || n.includes('online')) score += 45;
      if (n.includes('google')) score += 35;

      const looksFemale =
        n.includes('gadis') || n.includes('yasmin') || n.includes('damayanti') || n.includes('female') || n.includes('google bahasa');
      const looksMale =
        n.includes('ardi') || n.includes('osman') || n.includes('andika') || n.includes('male');

      if (isFemale && looksFemale) score += 28;
      if (!isFemale && looksMale) score += 28;
      if (isFemale && looksMale) score -= 24;
      if (!isFemale && looksFemale) score -= 18;
      return score;
    };

    // Urutkan berdasarkan kecocokan gender & kealamian, lalu rotasi berdasarkan voiceSlot agar tiap tokoh punya suara berbeda!
    const ranked = [...pool].sort((a, b) => scoreVoice(b) - scoreVoice(a));
    const genderMatched = ranked.filter((v) => scoreVoice(v) >= 25);
    const candidates = genderMatched.length > 0 ? genderMatched : ranked;

    const slot = (profile.voiceSlot || 0) % candidates.length;
    return candidates[slot];
  }

  // Memutar dialog dengan Style Instruction di balik layar & warna suara berbeda per karakter!
  speakIndonesianDialogue(speaker = '', rawText = '') {
    this.init();
    this.stopDialogueVoice();

    const direction = buildVoiceDirection(speaker, rawText);
    if (this.muted || !this.voiceEnabled || !direction.cleanText) return direction;

    const seqId = this.speechSequenceId;

    // Rekaman di folder audio/ diutamakan; kalau belum ada, pakai cara lama
    this._playVoiceFile(VOICE_FILES[direction.cleanText], seqId).then((played) => {
      if (!played && seqId === this.speechSequenceId) this._speakSynthetic(direction, seqId);
    });
    return direction;
  }

  async _playVoiceFile(id, seqId) {
    if (!id || !this.ctx) return false;
    for (const ext of ['mp3', 'wav']) {
      try {
        const resp = await fetch(`./audio/${id}.${ext}`);
        if (!resp.ok) continue;
        const buffer = await this.ctx.decodeAudioData(await resp.arrayBuffer());
        if (seqId !== this.speechSequenceId || this.muted) return true;
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(this.master);
        this.activeAudioSource = src;
        src.start();
        return true;
      } catch (err) {
        console.warn(`Audio ${id}.${ext} gagal diputar:`, err.message);
      }
    }
    return false;
  }

  _speakSynthetic(direction, seqId) {
    if (this.geminiApiKey) {
      this._speakViaGeminiTTS(direction, seqId).catch((err) => {
        console.warn('Suara Gemini gagal, pakai suara browser:', err.message);
        if (seqId === this.speechSequenceId) {
          this._speakViaExpressiveBrowserClauses(direction, seqId);
        }
      });
      return direction;
    }

    this._speakViaExpressiveBrowserClauses(direction, seqId);
    return direction;
  }

  _speakViaExpressiveBrowserClauses(direction, seqId) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voice = this._pickDistinctNaturalVoice(direction.profile);

    const playNextSegment = (idx) => {
      if (seqId !== this.speechSequenceId || this.muted || !this.voiceEnabled) return;
      if (idx >= direction.segments.length) return;

      const seg = direction.segments[idx];
      const utter = new SpeechSynthesisUtterance(seg.text);
      utter.lang = voice?.lang || 'id-ID';
      if (voice) utter.voice = voice;
      utter.rate = seg.rate;
      utter.pitch = seg.pitch;
      utter.volume = seg.volume;

      utter.onend = () => {
        if (seqId !== this.speechSequenceId) return;
        this._pauseTimeout = setTimeout(() => playNextSegment(idx + 1), seg.pauseMs);
      };
      utter.onerror = () => {
        if (seqId !== this.speechSequenceId) return;
        this._pauseTimeout = setTimeout(() => playNextSegment(idx + 1), 50);
      };

      try {
        window.speechSynthesis.speak(utter);
      } catch (_) {}
    };

    playNextSegment(0);
  }

  async _speakViaGeminiTTS(direction, seqId) {
    if (!this.ctx) return;
    const cacheKey = `${direction.profile.geminiVoice}::${direction.styleInstruction}::${direction.cleanText}`;
    let audioBuffer = this.ttsCache.get(cacheKey);

    if (!audioBuffer) {
      const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent';
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': this.geminiApiKey },
        body: JSON.stringify({
          // Teks dibaca apa adanya; gaya bicara dikirim terpisah
          contents: [{ parts: [{ text: direction.cleanText, speech_metadata: { style: direction.styleInstruction } }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: direction.profile.geminiVoice } } }
          }
        })
      });

      if (!resp.ok) throw new Error(`Gemini TTS HTTP ${resp.status}: ${await resp.text()}`);
      const data = await resp.json();
      const b64 = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!b64) throw new Error('Audio data kosong');

      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      audioBuffer = await this.ctx.decodeAudioData(bytes.buffer); // WAV
      this.ttsCache.set(cacheKey, audioBuffer);
    }

    if (seqId !== this.speechSequenceId || this.muted || !this.voiceEnabled) return;
    const src = this.ctx.createBufferSource();
    src.buffer = audioBuffer;
    src.connect(this.master);
    this.activeAudioSource = src;
    src.start();
  }

  updateContinuous({ mode, speedKmh, isChased, isWalking, dt }) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    if (mode === 'motor') {
      const baseFreq = 62 + Math.abs(speedKmh) * 2.2;
      this.engineOsc.type = 'triangle';
      this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.06);
      this.engineFilter.frequency.setTargetAtTime(280 + Math.abs(speedKmh) * 7, now, 0.06);
      const vol = Math.abs(speedKmh) > 0.5 ? 0.055 + Math.min(0.06, Math.abs(speedKmh) * 0.0014) : 0.018;
      this.engineGain.gain.setTargetAtTime(vol, now, 0.08);
    } else if (mode === 'car') {
      const baseFreq = 44 + Math.abs(speedKmh) * 1.45;
      this.engineOsc.type = 'triangle';
      this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.08);
      this.engineFilter.frequency.setTargetAtTime(210 + Math.abs(speedKmh) * 5, now, 0.08);
      const vol = Math.abs(speedKmh) > 0.5 ? 0.065 + Math.min(0.06, Math.abs(speedKmh) * 0.0012) : 0.02;
      this.engineGain.gain.setTargetAtTime(vol, now, 0.08);
    } else {
      this.engineGain.gain.setTargetAtTime(0.0, now, 0.06);
    }

    const droneLevel = isChased ? 0.08 : 0.0;
    this.droneGain.gain.setTargetAtTime(droneLevel, now, 0.2);

    if (mode === 'foot' && isWalking) {
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.42;
        this._playShortNoise(0.04, 700, 0.045);
      }
    }
  }

  playHorn(isCar = false) {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs = isCar ? [310, 390] : [490];
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.35);
    }
  }

  playPhonePing() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    for (const [offset, freq] of [[0, 880], [0.11, 1175]]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      g.gain.setValueAtTime(0.12, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.22);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.24);
    }
  }

  playHorrorStinger() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    for (const f of [112, 119, 233]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.62, now + 1.4);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 1.5);
    }
  }

  playUiClick() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  _playShortNoise(duration, filterFreq, volume) {
    if (!this.ctx || this.muted) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;

    const g = this.ctx.createGain();
    g.gain.value = volume;

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    noise.start();
  }
}
