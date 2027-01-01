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

  // Backsound Musik Baru Berkualitas Sinematik:
  // - Senja / Warung: Lo-Fi Warm Rhodes Electric Piano + Petikan Gitar Akustik + Sub-Bass & Beat Lembut (nyaman didengar lama!)
  // - Malam Tegang (tense): Minor Cinematic Rhodes + Pad Atmosfer Misterius + Sub-Bass berdenyut
  // - Kejaran Begal (chase): Driving Synth Bass + Ritme Cepat Tegang
  // - Ending: Akor Piano/Rhodes Epilog Hangat
  _startMusic() {
    let vol = 0.38;
    try { vol = Number(localStorage.getItem('garasi17_music') ?? 0.38); } catch (_) {}
    const bus = this.ctx.createGain();
    bus.gain.value = vol * 0.62;
    bus.connect(this.master);

    // Filter hangat + delay echo halus agar suara musik terasa luas dan sinematik
    const warmFilter = this.ctx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.value = 2600;
    warmFilter.connect(bus);

    const delayNode = this.ctx.createDelay(1.0);
    delayNode.delayTime.value = 0.36;
    const delayFb = this.ctx.createGain();
    delayFb.gain.value = 0.24;
    const delayWet = this.ctx.createGain();
    delayWet.gain.value = 0.22;
    warmFilter.connect(delayNode);
    delayNode.connect(delayFb);
    delayFb.connect(delayNode);
    delayNode.connect(delayWet);
    delayWet.connect(bus);

    // 1. Warm Rhodes Electric Piano (fundamental lembut + tine overtone hangat)
    const playRhodes = (freq, at, dur, gainAmt = 0.085) => {
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(gainAmt, at + 0.03);
      g.gain.exponentialRampToValueAtTime(gainAmt * 0.45, at + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      g.connect(warmFilter);

      const o1 = this.ctx.createOscillator();
      o1.type = 'sine';
      o1.frequency.setValueAtTime(freq, at);
      o1.connect(g);
      o1.start(at);
      o1.stop(at + dur + 0.02);

      // Harmonik halus khas tuts Rhodes
      const o2 = this.ctx.createOscillator();
      const g2 = this.ctx.createGain();
      o2.type = 'triangle';
      o2.frequency.setValueAtTime(freq * 2, at);
      g2.gain.setValueAtTime(gainAmt * 0.24, at);
      g2.gain.exponentialRampToValueAtTime(0.0001, at + Math.min(0.45, dur * 0.5));
      o2.connect(g2);
      g2.connect(warmFilter);
      o2.start(at);
      o2.stop(at + dur + 0.02);
    };

    // 2. Petikan Gitar Akustik / Melodi Lembut
    const playPluck = (freq, at, dur, gainAmt = 0.07) => {
      const o = this.ctx.createOscillator();
      const f = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, at);
      f.type = 'lowpass';
      f.frequency.setValueAtTime(2200, at);
      f.frequency.exponentialRampToValueAtTime(480, at + dur);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(gainAmt, at + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(f);
      f.connect(g);
      g.connect(warmFilter);
      o.start(at);
      o.stop(at + dur + 0.02);
    };

    // 3. Round Warm Sub-Bass
    const playBass = (freq, at, dur, gainAmt = 0.16) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, at);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(gainAmt, at + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(g);
      g.connect(warmFilter);
      o.start(at);
      o.stop(at + dur + 0.02);
    };

    // 4. Soft Lo-Fi Kick & Rim Tap
    const playKick = (at, gainAmt = 0.16) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(118, at);
      o.frequency.exponentialRampToValueAtTime(44, at + 0.13);
      g.gain.setValueAtTime(gainAmt, at);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
      o.connect(g);
      g.connect(bus);
      o.start(at);
      o.stop(at + 0.2);
    };

    const playRim = (at, gainAmt = 0.055) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(920, at);
      o.frequency.exponentialRampToValueAtTime(340, at + 0.03);
      g.gain.setValueAtTime(gainAmt, at);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.045);
      o.connect(g);
      g.connect(warmFilter);
      o.start(at);
      o.stop(at + 0.06);
    };

    // Progresi Akor Lo-Fi Senja / Warung (Fmaj7 -> Em7 -> Dm9 -> Cmaj7 — super nyaman & hangat!)
    const warmChords = [
      { bass: 87.31, notes: [174.61, 220.0, 261.63, 329.63], mel: [523.25, 440.0, 392.0, 440.0] },
      { bass: 82.41, notes: [164.81, 196.0, 246.94, 293.66], mel: [493.88, 392.0, 329.63, 392.0] },
      { bass: 73.42, notes: [146.83, 174.61, 220.0, 261.63, 329.63], mel: [440.0, 523.25, 587.33, 523.25] },
      { bass: 65.41, notes: [130.81, 164.81, 196.0, 246.94, 293.66], mel: [392.0, 440.0, 329.63, 293.66] }
    ];

    // Progresi Malam Misteri (Dm9 -> Bbmaj7 -> Gm9 -> Asus4 — atmosfer misterius sinematik!)
    const tenseChords = [
      { bass: 73.42, notes: [146.83, 174.61, 220.0, 329.63], mel: [587.33, 523.25, 440.0] },
      { bass: 58.27, notes: [116.54, 146.83, 174.61, 220.0], mel: [523.25, 466.16, 440.0] },
      { bass: 98.0, notes: [196.0, 233.08, 293.66, 349.23], mel: [466.16, 440.0, 349.23] },
      { bass: 55.0, notes: [110.0, 146.83, 164.81, 220.0], mel: [440.0, 392.0, 329.63] }
    ];

    let bar = 0;

    setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime + 0.06;
      const mood = this.musicMood;
      const beat = 0.72; // ~83 BPM santai hangat untuk Senja/Warung

      if (mood === 'chase') {
        // Musik Kejaran Begal yang memacu adrenalin!
        const roots = [73.42, 77.78, 87.31, 69.3];
        const r = roots[bar % 4];
        const cBeat = 0.36;
        for (let step = 0; step < 8; step++) {
          const st = t + step * cBeat;
          playBass(step % 2 === 0 ? r : r * 1.5, st, 0.3, 0.2);
          if (step % 2 === 0) playKick(st, 0.22);
          if (step % 2 === 1) playRim(st, 0.09);
        }
        playRhodes(r * 4, t, 0.9, 0.08);
        playRhodes(r * 4.76, t + 0.9, 0.9, 0.08);
        playPluck(r * 8, t + 1.44, 0.7, 0.075);
      } else if (mood === 'tense') {
        // Musik Malam Misterius yang merinding tapi tetap enak didengar
        const ch = tenseChords[bar % 4];
        playBass(ch.bass, t, beat * 3.8, 0.17);
        ch.notes.forEach((n, idx) => {
          playRhodes(n, t + idx * 0.12, beat * 3.6, 0.058);
        });
        playKick(t, 0.1);
        playKick(t + beat * 2.5, 0.075);
        playPluck(ch.mel[0], t + beat * 1.0, 1.3, 0.055);
        playPluck(ch.mel[1], t + beat * 2.25, 1.2, 0.048);
        playPluck(ch.mel[2], t + beat * 3.25, 1.1, 0.045);
      } else {
        // Sore Senja / Warung Bakso / Ending: Lo-Fi Warm Rhodes + Gitar Akustik yang super nyaman!
        const ch = warmChords[bar % 4];
        playBass(ch.bass, t, beat * 2.2, 0.15);
        playBass(ch.bass * 1.5, t + beat * 2.5, beat * 1.4, 0.11);

        // Akor Rhodes hangat sedikit strum
        ch.notes.forEach((n, idx) => {
          playRhodes(n, t + idx * 0.045, beat * 3.5, 0.058);
        });

        // Beat lo-fi halus (tidak mengganggu dialog/gameplay)
        playKick(t, 0.13);
        playRim(t + beat * 1.0, 0.05);
        playKick(t + beat * 2.0, 0.11);
        playKick(t + beat * 2.5, 0.08);
        playRim(t + beat * 3.0, 0.055);

        // Petikan melodi gitar akustik ringan
        playPluck(ch.mel[0], t + beat * 0.5, 0.85, 0.052);
        playPluck(ch.mel[1], t + beat * 1.5, 0.75, 0.046);
        playPluck(ch.mel[2], t + beat * 2.25, 0.85, 0.048);
        playPluck(ch.mel[3], t + beat * 3.25, 0.9, 0.044);
      }
      bar++;
    }, 2880);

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
        bus.gain.value = range.value * 0.62;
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
