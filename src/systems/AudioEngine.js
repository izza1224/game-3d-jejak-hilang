import { buildVoiceDirection } from './VoiceStyleDirector.js';

// AudioEngine — Musik Pelog Dinamis + Backsound Warung Bakso, Kendaraan, & Ketegangan Malam!
// CATATAN: File rekaman lama di folder audio/ dan voiceManifest.js TIDAK dipakai lagi untuk cerita baru.
// Suara orang/dialog (voiceEnabled) dinonaktifkan sementara sesuai instruksi hingga game selesai & rekaman baru siap.

const GEMINI_KEY_STORAGE = 'garasi17_gemini_tts_key';

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    // Suara dialog karakter dimatikan dulu; fokus ke musik game & backsound yang bagus!
    this.voiceEnabled = false;
    this.initialized = false;

    this.musicMood = 'senja'; // 'senja' | 'warung' | 'tense' | 'chase' | 'ending'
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

  setMusicMood(mood = 'senja') {
    this.musicMood = mood;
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
      this.master.gain.value = 0.58;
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

  // Soundtrack sintetis bernuansa pelog Jawa yang adaptif (Sore hangat -> Malam tegang -> Kejaran), volume diatur lewat slider 🎵
  _startMusic() {
    let vol = 0.3;
    try { vol = Number(localStorage.getItem('garasi17_music') ?? 0.3); } catch (_) {}
    const bus = this.ctx.createGain();
    bus.gain.value = vol * 0.55;
    bus.connect(this.master);

    // Filter lembut agar suara musik hangat seperti gamelan/lofi malam tanpa harshness
    const warmFilter = this.ctx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.value = 1850;
    warmFilter.connect(bus);

    const tone = (freq, at, len, peak, type = 'sine') => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(peak, at + (type === 'sine' ? 0.9 : 0.025));
      g.gain.exponentialRampToValueAtTime(0.0001, at + len);
      o.connect(g);
      g.connect(warmFilter);
      o.start(at);
      o.stop(at + len);
    };

    const pelogWarm = [293.7, 311.1, 349.2, 440.0, 466.2, 587.3];
    const pelogTense = [220.0, 233.1, 293.7, 311.1, 349.2, 415.3];
    let bar = 0;

    setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime + 0.08;
      const mood = this.musicMood;

      if (mood === 'chase') {
        // Ritme tegang berdenyut saat dicegat / dikejar begal
        const roots = [110.0, 116.5, 130.8, 103.8];
        const r = roots[bar % 4];
        tone(r, t, 2.8, 0.28, 'triangle');
        for (let b = 0; b < 8; b++) {
          tone(b % 2 === 0 ? r * 2 : r * 2.5, t + b * 0.45, 0.24, 0.11, 'triangle');
        }
        tone(pelogTense[(bar * 2) % 6], t + 0.9, 1.4, 0.1, 'sine');
      } else if (mood === 'tense') {
        // Atmosfer malam misterius: pad rendah + petikan pelog lambat
        const roots = [110.0, 103.8, 116.5, 98.0];
        const r = roots[bar % 4];
        tone(r, t, 4.8, 0.23, 'sine');
        tone(r * 1.498, t + 0.4, 4.2, 0.08, 'sine');
        [0.4, 2.1, 3.5].forEach((d, i) => {
          tone(pelogTense[(bar + i * 2) % 6], t + d, 1.8, 0.095, 'triangle');
        });
      } else {
        // Sore Senja / Warung Bakso hangat (pelog nyaman & nostalgia!)
        const roots = [146.8, 116.5, 174.6, 110.0];
        const r = roots[bar % 4];
        tone(r, t, 4.9, 0.22, 'sine');
        tone(r * 1.5, t, 4.9, 0.1, 'sine');
        [0, 0.9, 1.8, 3.0, 3.6].forEach((d, i) => {
          tone(pelogWarm[(bar * 2 + i * 3) % 6], t + d, 1.4, 0.11, 'triangle');
        });
      }
      bar++;
    }, 4400);

    // Pertahankan slider musik di pojok kanan bawah (hanya buat sekali!)
    if (!document.getElementById('music-volume-pill')) {
      const label = document.createElement('label');
      label.id = 'music-volume-pill';
      label.textContent = '🎵 ';
      label.style.cssText = 'position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9999;background:#000a;color:#fff;padding:6px 10px;border-radius:20px;display:flex;align-items:center;gap:6px;font-size:13px;';
      const range = document.createElement('input');
      Object.assign(range, { type: 'range', min: 0, max: 1, step: 0.05, value: vol });
      range.style.width = '80px';
      range.oninput = () => {
        bus.gain.value = range.value * 0.55;
        try { localStorage.setItem('garasi17_music', range.value); } catch (_) {}
      };
      label.append(range);
      document.body.append(label);
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) {
      this.stopDialogueVoice();
      this.silenceContinuous();
    }
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.58, this.ctx.currentTime, 0.08);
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
      try { this.activeAudioSource.stop(); } catch (_) {}
      this.activeAudioSource = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
  }

  // Suara dialog baru: TIDAK memutar file audio/ cerita lama. Hanya aktif jika pemain mengaktifkan Voice di Setelan.
  speakIndonesianDialogue(speaker = '', rawText = '') {
    this.init();
    this.stopDialogueVoice();

    const direction = buildVoiceDirection(speaker, rawText);
    if (this.muted || !this.voiceEnabled || !direction.cleanText) return direction;

    const seqId = this.speechSequenceId;
    if (this.geminiApiKey) {
      this._speakViaGeminiTTS(direction, seqId).catch(() => {
        if (seqId === this.speechSequenceId) {
          this._speakViaExpressiveBrowserClauses(direction, seqId);
        }
      });
    } else {
      this._speakViaExpressiveBrowserClauses(direction, seqId);
    }
    return direction;
  }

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
      const looksFemale = n.includes('gadis') || n.includes('yasmin') || n.includes('damayanti') || n.includes('female');
      const looksMale = n.includes('ardi') || n.includes('osman') || n.includes('andika') || n.includes('male');
      if (isFemale && looksFemale) score += 28;
      if (!isFemale && looksMale) score += 28;
      return score;
    };

    const ranked = [...pool].sort((a, b) => scoreVoice(b) - scoreVoice(a));
    return ranked[(profile.voiceSlot || 0) % ranked.length];
  }

  _speakViaExpressiveBrowserClauses(direction, seqId) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voice = this._pickDistinctNaturalVoice(direction.profile);

    const playNext = (idx) => {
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
        this._pauseTimeout = setTimeout(() => playNext(idx + 1), seg.pauseMs);
      };
      utter.onerror = () => {
        if (seqId !== this.speechSequenceId) return;
        this._pauseTimeout = setTimeout(() => playNext(idx + 1), 50);
      };
      try { window.speechSynthesis.speak(utter); } catch (_) {}
    };
    playNext(0);
  }

  async _speakViaGeminiTTS(direction, seqId) {
    if (!this.ctx) return;
    const cacheKey = `${direction.profile.geminiVoice}::${direction.cleanText}`;
    let audioBuffer = this.ttsCache.get(cacheKey);
    if (!audioBuffer) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(this.geminiApiKey)}`;
      const prompt = `${direction.styleInstruction}\n\nUcapkan dialog berikut secara natural:\n${direction.cleanText}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: direction.profile.geminiVoice } } }
          }
        })
      });
      if (!resp.ok) throw new Error('Gemini TTS HTTP ' + resp.status);
      const data = await resp.json();
      const b64 = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!b64) throw new Error('Audio kosong');
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const samples = Math.floor(bytes.length / 2);
      audioBuffer = this.ctx.createBuffer(1, samples, 24000);
      const ch = audioBuffer.getChannelData(0);
      const view = new DataView(bytes.buffer);
      for (let i = 0; i < samples; i++) ch[i] = view.getInt16(i * 2, true) / 32768;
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

    const droneLevel = isChased ? 0.085 : 0.0;
    this.droneGain.gain.setTargetAtTime(droneLevel, now, 0.2);

    if (mode === 'foot' && isWalking) {
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.42;
        this._playShortNoise(0.04, 700, 0.045);
      }
    }
  }

  // === SFX WARUNG BAKSO, RONDA, LISTRIK PADAM, & TIDUR ===
  playBowlClink() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1420, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.14);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playBrothPour() {
    this.init();
    if (!this.ctx || this.muted) return;
    this._playShortNoise(0.32, 950, 0.09);
  }

  playSeasoningShake() {
    this.init();
    if (!this.ctx || this.muted) return;
    this._playShortNoise(0.08, 2200, 0.06);
  }

  playServeBell() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    for (const [off, f] of [[0, 1046], [0.09, 1318]]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + off);
      g.gain.setValueAtTime(0.11, now + off);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.35);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + off);
      osc.stop(now + off + 0.36);
    }
  }

  playCashPay(hasTip = true) {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = hasTip ? [[0, 880], [0.08, 1175], [0.16, 1568]] : [[0, 620], [0.1, 520]];
    for (const [off, f] of notes) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + off);
      g.gain.setValueAtTime(0.11, now + off);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.26);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + off);
      osc.stop(now + off + 0.28);
    }
  }

  playOrderPing() {
    this.playPhonePing();
  }

  playKentongan() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    for (const off of [0, 0.2, 0.4]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(360, now + off);
      osc.frequency.exponentialRampToValueAtTime(210, now + off + 0.12);
      g.gain.setValueAtTime(0.22, now + off);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.15);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + off);
      osc.stop(now + off + 0.16);
    }
  }

  playPowerOutage() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.85);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.92);
  }

  playSleepChime() {
    this.init();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    for (const [off, f] of [[0, 392], [0.22, 493.8], [0.44, 587.3]]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + off);
      g.gain.setValueAtTime(0.09, now + off);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.85);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + off);
      osc.stop(now + off + 0.88);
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
