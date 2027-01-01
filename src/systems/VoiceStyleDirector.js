// Director Style Instruction di balik layar (tanpa teks tambahan di UI dialog)
// Memberikan karakter suara, tempo, jeda, dan warna vokal berbeda untuk setiap tokoh di Distrik Yudistira.

const CHARACTER_PROFILES = {
  bu_sari: {
    id: 'bu_sari',
    gender: 'female',
    voiceSlot: 0,
    geminiVoice: 'Aoede',
    basePitch: 1.13,
    baseRate: 1.04,
    persona: 'Bu Sari, ibu-ibu penjaga warung makan berusia 50 tahun yang hangat dan ramah, berbicara akrab kepada Raka (mahasiswa keponakan langganannya).'
  },
  bang_jaka: {
    id: 'bang_jaka',
    gender: 'male',
    voiceSlot: 1,
    geminiVoice: 'Fenrir',
    basePitch: 0.94,
    baseRate: 1.17,
    persona: 'Bang Jaka, montir bengkel berusia 30-an yang ceplas-ceplos gaya santai Semarang, berbicara cepat dan akrab kepada Raka.'
  },
  pak_rt: {
    id: 'pak_rt',
    gender: 'male',
    voiceSlot: 2,
    geminiVoice: 'Charon',
    basePitch: 0.86,
    baseRate: 0.96,
    persona: 'Pak RT Darmawan, bapak ketua RT berusia 55 tahun yang tenang berwibawa namun menyimpan niat licik, berbicara halus kepada Raka.'
  },
  nadia: {
    id: 'nadia',
    gender: 'female',
    voiceSlot: 1,
    geminiVoice: 'Kore',
    basePitch: 1.18,
    baseRate: 1.16,
    persona: 'Nadia, perawat muda berusia 24 tahun yang ketakutan, berbicara tergesa-gesa penuh kepanikan kepada Raka.'
  },
  paman_hendra: {
    id: 'paman_hendra',
    gender: 'male',
    voiceSlot: 3,
    geminiVoice: 'Orus',
    basePitch: 0.89,
    baseRate: 0.93,
    persona: 'Paman Hendra, pria berusia 46 tahun yang lemah dan kelelahan setelah disekap, berbicara parau dan mendesak kepada keponakannya Raka.'
  },
  walkie: {
    id: 'walkie',
    gender: 'male',
    voiceSlot: 2,
    geminiVoice: 'Algenib',
    basePitch: 0.84,
    baseRate: 1.1,
    persona: 'Anggota komplotan berbicara singkat, tegas, dan dingin melalui radio HT kepada rekan lapangannya.'
  },
  raka: {
    id: 'raka',
    gender: 'male',
    voiceSlot: 0,
    geminiVoice: 'Puck',
    basePitch: 1.01,
    baseRate: 1.11,
    persona: 'Raka, mahasiswa berusia 22 tahun yang ekspresif, berbicara kasual alami dalam bahasa Indonesia sehari-hari.'
  }
};

export function resolveCharacterProfile(speaker = '') {
  const s = speaker.toLowerCase();
  if (s.includes('sari')) return CHARACTER_PROFILES.bu_sari;
  if (s.includes('jaka')) return CHARACTER_PROFILES.bang_jaka;
  if (s.includes('rt') || s.includes('darmawan')) return CHARACTER_PROFILES.pak_rt;
  if (s.includes('nadia')) return CHARACTER_PROFILES.nadia;
  if (s.includes('hendra') || s.includes('paman')) return CHARACTER_PROFILES.paman_hendra;
  if (s.includes('walkie')) return CHARACTER_PROFILES.walkie;
  return CHARACTER_PROFILES.raka;
}

function detectClauseEmotion(clause, speakerHint = '') {
  const lower = clause.toLowerCase();
  const sp = speakerHint.toLowerCase();

  if (
    sp.includes('panik') ||
    clause.includes('?!') ||
    /awas|gawat|cepat|tolong|sial|dengar|dijebol|komplotan pembunuh/i.test(lower)
  ) {
    return {
      tag: 'panik kaget',
      rateMult: 1.09,
      pitchOffset: 0.08,
      volume: 1.0,
      pauseMs: 65
    };
  }

  if (
    sp.includes('berbisik') ||
    sp.includes('merinding') ||
    sp.includes('batin') ||
    /mendekat sini|jangan keras|jangan sampai|gelap banget|tunggu dulu|tunggu\.\.\./i.test(lower)
  ) {
    return {
      tag: 'pelan berbisik',
      rateMult: 0.93,
      pitchOffset: -0.04,
      volume: 0.66,
      pauseMs: 170
    };
  }

  if (
    sp.includes('tersenyum') ||
    /^(eh,|wah,|sip,|lho,|selamat sore|syukurlah)/i.test(lower.trim())
  ) {
    return {
      tag: 'ramah senyum',
      rateMult: 1.06,
      pitchOffset: 0.05,
      volume: 0.95,
      pauseMs: 80
    };
  }

  if (sp.includes('gemetar') || sp.includes('lemah') || /terkilir|pucat|menangis|bergetar/i.test(lower)) {
    return {
      tag: 'gemetar pelan',
      rateMult: 0.92,
      pitchOffset: -0.03,
      volume: 0.8,
      pauseMs: 190
    };
  }

  if (clause.endsWith('?')) {
    return {
      tag: 'bertanya penasaran',
      rateMult: 1.04,
      pitchOffset: 0.05,
      volume: 0.95,
      pauseMs: 110
    };
  }

  return {
    tag: 'ngobrol santai alami',
    rateMult: 1.03,
    pitchOffset: 0.0,
    volume: 0.96,
    pauseMs: 85
  };
}

export function buildVoiceDirection(speaker = '', rawText = '') {
  const profile = resolveCharacterProfile(speaker);

  // Rapikan teks agar mengalir natural seperti percakapan lisan Indonesia
  const cleanText = rawText
    .replace(/\*[^*]+\*/g, '')
    .replace(/["“”]/g, '')
    .replace(/\bNo\.\s*/gi, 'Nomor ')
    .replace(/\bJl\.\s*/gi, 'Jalan ')
    .replace(/\bGg\.\s*/gi, 'Gang ')
    .replace(/\b1\)\s*/g, 'Pertama, ')
    .replace(/\b2\)\s*/g, 'Kedua, ')
    .replace(/\b3\)\s*/g, 'Ketiga, ')
    .replace(/\s+/g, ' ')
    .trim();

  const rawClauses = cleanText
    .split(/(?<=[.!?—])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const clauses = rawClauses.length > 0 ? rawClauses : [cleanText];
  const segments = clauses.map((text) => {
    const emo = detectClauseEmotion(text, speaker);
    return {
      text,
      emotionTag: emo.tag,
      // Jaga rentang pitch manusiawi (0.83 - 1.24) agar tidak terdengar seperti robot / chipmunk!
      rate: Math.min(1.26, Math.max(0.86, profile.baseRate * emo.rateMult)),
      pitch: Math.min(1.24, Math.max(0.83, profile.basePitch + emo.pitchOffset)),
      volume: emo.volume,
      pauseMs: emo.pauseMs
    };
  });

  const hasUrgent = segments.some((s) => s.emotionTag.includes('panik'));
  const hasWhisper = segments.some((s) => s.emotionTag.includes('bisik'));
  const tempoDesc = hasUrgent
    ? 'Tempo cepat dan tergesa, jeda antar kalimat sangat pendek.'
    : hasWhisper
      ? 'Tempo agak pelan berhati-hati, jeda pendek penuh ketegangan, nada lebih lirih.'
      : 'Tempo percakapan kasual agak cepat, jeda pendek alami, bukan seperti pembaca berita atau robot.';

  const perSentenceEmotions = segments
    .map((seg, i) => `Kalimat ${i + 1} (${seg.emotionTag})`)
    .join('; ');

  const styleInstruction = [
    `Peran & Lawan Bicara: ${profile.persona}`,
    `Tempo & Jeda: ${tempoDesc}`,
    `Emosi per Kalimat: ${perSentenceEmotions}.`
  ].join(' ');

  return {
    profile,
    cleanText,
    segments,
    styleInstruction
  };
}
