import * as THREE from 'three';

// Generator Tekstur PBR Prosedural (Albedo + Bump/Relief + Roughness/Reflection) & Material Cahaya Volumetrik
// Semua tekstur di-cache penuh (tanpa clone berulang per frame/segmen) agar sangat ringan & tajam di browser!

const cache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTex(canvas, isColor = true, rx = 1, ry = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 16;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 1. ASPAL JALAN RAYA PBR (Dengan pantulan refleksi halus pada jejak ban & tekstur agregat batu)
export function getAsphaltPBR(hasCenterLine = true) {
  const key = `pbr_asphalt_${hasCenterLine}`;
  if (cache.has(key)) return cache.get(key);

  const cCol = makeCanvas(256, 256);
  const ctxC = cCol.getContext('2d');
  const cBump = makeCanvas(256, 256);
  const ctxB = cBump.getContext('2d');
  const cRough = makeCanvas(256, 256);
  const ctxR = cRough.getContext('2d');

  ctxC.fillStyle = '#313338';
  ctxC.fillRect(0, 0, 256, 256);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, 256, 256);
  ctxR.fillStyle = '#b8b8b8'; // ~0.72 roughness dasar
  ctxR.fillRect(0, 0, 256, 256);

  // Butiran batu agregat aspal
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 38 + Math.floor(Math.random() * 34);
    ctxC.fillStyle = `rgb(${v + 2},${v + 1},${v})`;
    ctxC.fillRect(x, y, 2, 2);

    const bv = 100 + Math.floor(Math.random() * 110);
    ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
    ctxB.fillRect(x, y, 2, 2);
  }

  // Jalur ban mengkilap / lembab (Roughness rendah = memantulkan cahaya matahari senja & lampu jalan!)
  ctxC.fillStyle = 'rgba(18, 20, 24, 0.32)';
  ctxC.fillRect(52, 0, 42, 256);
  ctxC.fillRect(162, 0, 42, 256);

  ctxR.fillStyle = '#323232'; // Roughness ~0.20 (Reflektif!)
  ctxR.fillRect(54, 0, 38, 256);
  ctxR.fillRect(164, 0, 38, 256);

  // Bercak genangan tipis reflektif alami
  for (let p = 0; p < 5; p++) {
    const px = 40 + Math.random() * 176;
    const py = Math.random() * 256;
    const pr = 14 + Math.random() * 20;
    const grad = ctxR.createRadialGradient(px, py, 2, px, py, pr);
    grad.addColorStop(0, '#1e1e1e');
    grad.addColorStop(1, 'rgba(184,184,184,0)');
    ctxR.fillStyle = grad;
    ctxR.beginPath();
    ctxR.arc(px, py, pr, 0, Math.PI * 2);
    ctxR.fill();
  }

  // Bahu jalan berdebu (kasar, tidak mengkilap)
  ctxC.fillStyle = 'rgba(135, 118, 96, 0.44)';
  ctxC.fillRect(0, 0, 12, 256);
  ctxC.fillRect(244, 0, 12, 256);
  ctxR.fillStyle = '#ededed';
  ctxR.fillRect(0, 0, 14, 256);
  ctxR.fillRect(242, 0, 14, 256);

  if (hasCenterLine) {
    ctxC.fillStyle = 'rgba(242, 232, 205, 0.82)';
    ctxC.fillRect(124, 18, 8, 86);
    ctxC.fillRect(124, 148, 8, 86);
  }

  const res = {
    map: finalizeTex(cCol, true),
    bumpMap: finalizeTex(cBump, false),
    roughnessMap: finalizeTex(cRough, false)
  };
  cache.set(key, res);
  return res;
}

// 2. PAVING KONBLOK GANG KAMPUNG PBR
export function getAlleyPavingPBR() {
  const key = 'pbr_alley';
  if (cache.has(key)) return cache.get(key);

  const cCol = makeCanvas(128, 128);
  const ctxC = cCol.getContext('2d');
  const cBump = makeCanvas(128, 128);
  const ctxB = cBump.getContext('2d');

  ctxC.fillStyle = '#47433d';
  ctxC.fillRect(0, 0, 128, 128);
  ctxB.fillStyle = '#262626';
  ctxB.fillRect(0, 0, 128, 128);

  const bw = 32;
  const bh = 16;
  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * 16;
    for (let col = -1; col < 5; col++) {
      const x = col * bw + off;
      const y = row * bh;
      const sh = 94 + Math.floor(Math.random() * 24);
      ctxC.fillStyle = `rgb(${sh + 6},${sh + 2},${sh - 4})`;
      ctxC.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);

      ctxB.fillStyle = '#d8d8d8';
      ctxB.fillRect(x + 2, y + 2, bw - 4, bh - 4);
    }
  }

  ctxC.fillStyle = 'rgba(54, 78, 42, 0.34)';
  ctxC.fillRect(0, 0, 13, 128);
  ctxC.fillRect(115, 0, 13, 128);

  const res = {
    map: finalizeTex(cCol, true),
    bumpMap: finalizeTex(cBump, false)
  };
  cache.set(key, res);
  return res;
}

// 3. LANTAI KERAMIK / SEMEN HALUS GARASI & TERAS (Reflektif mengkilap!)
export function getTiledFloorPBR(tileHex = '#c8bfb0') {
  const key = `pbr_tile_${tileHex}`;
  if (cache.has(key)) return cache.get(key);

  const cCol = makeCanvas(256, 256);
  const ctxC = cCol.getContext('2d');
  const cBump = makeCanvas(256, 256);
  const ctxB = cBump.getContext('2d');
  const cRough = makeCanvas(256, 256);
  const ctxR = cRough.getContext('2d');

  ctxC.fillStyle = '#5c554c'; // Nat keramik
  ctxC.fillRect(0, 0, 256, 256);
  ctxB.fillStyle = '#202020';
  ctxB.fillRect(0, 0, 256, 256);
  ctxR.fillStyle = '#e0e0e0';
  ctxR.fillRect(0, 0, 256, 256);

  const step = 64;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctxC.fillStyle = tileHex;
      ctxC.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
      // Serat marmer halus
      ctxC.fillStyle = 'rgba(255,255,255,0.09)';
      ctxC.fillRect(x * step + 10, y * step + 16, step - 22, 6);

      ctxB.fillStyle = '#e8e8e8';
      ctxB.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);

      // Permukaan keramik mengkilap (roughness ~0.16 -> memantulkan cahaya & langit!)
      ctxR.fillStyle = '#292929';
      ctxR.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
    }
  }

  const res = {
    map: finalizeTex(cCol, true, 5, 5),
    bumpMap: finalizeTex(cBump, false, 5, 5),
    roughnessMap: finalizeTex(cRough, false, 5, 5)
  };
  cache.set(key, res);
  return res;
}

// 4. TANAH & RUMPUT TROPIS PBR (Agar tanah sekitar rumah & pohon tidak flat!)
export function getGroundGrassPBR() {
  const key = 'pbr_grass_ground';
  if (cache.has(key)) return cache.get(key);

  const cCol = makeCanvas(256, 256);
  const ctxC = cCol.getContext('2d');
  const cBump = makeCanvas(256, 256);
  const ctxB = cBump.getContext('2d');

  ctxC.fillStyle = '#4a5738';
  ctxC.fillRect(0, 0, 256, 256);
  ctxB.fillStyle = '#757575';
  ctxB.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 5500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const pick = Math.random();
    if (pick < 0.45) ctxC.fillStyle = '#56683e';
    else if (pick < 0.78) ctxC.fillStyle = '#3f4d2e';
    else ctxC.fillStyle = '#685b44'; // Bercak tanah alami
    ctxC.fillRect(x, y, 2, 4);

    const b = 90 + Math.floor(Math.random() * 140);
    ctxB.fillStyle = `rgb(${b},${b},${b})`;
    ctxB.fillRect(x, y, 2, 3);
  }

  const res = {
    map: finalizeTex(cCol, true, 38, 38),
    bumpMap: finalizeTex(cBump, false, 38, 38)
  };
  cache.set(key, res);
  return res;
}

// 5. KAYU JATI FURNITUR PBR (Meja, lemari, pintu, kusen, bangku warung)
export function getWoodPBR(baseHex = '#6e4225') {
  const key = `pbr_wood_${baseHex}`;
  if (cache.has(key)) return cache.get(key);

  const cCol = makeCanvas(128, 128);
  const ctxC = cCol.getContext('2d');
  const cBump = makeCanvas(128, 128);
  const ctxB = cBump.getContext('2d');

  ctxC.fillStyle = baseHex;
  ctxC.fillRect(0, 0, 128, 128);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 3) {
    ctxC.fillStyle = y % 6 === 0 ? 'rgba(30, 14, 4, 0.22)' : 'rgba(255, 210, 160, 0.08)';
    ctxC.fillRect(0, y, 128, 2);
    ctxB.fillStyle = y % 6 === 0 ? '#555555' : '#b2b2b2';
    ctxB.fillRect(0, y, 128, 2);
  }

  const res = {
    map: finalizeTex(cCol, true),
    bumpMap: finalizeTex(cBump, false)
  };
  cache.set(key, res);
  return res;
}

// 6. DINDING TEMBOK PLESTER PBR
export function getStuccoWallTexture(baseHex = '#ead2ac') {
  const key = `wall_${baseHex}`;
  if (cache.has(key)) return cache.get(key);

  const canvas = makeCanvas(256, 256);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const alpha = Math.random() * 0.075;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(45,32,20,${alpha})`;
    ctx.fillRect(x, y, 3 + Math.random() * 7, 3 + Math.random() * 5);
  }

  // Lis bawah & efek lembab tropis
  const grad = ctx.createLinearGradient(0, 188, 0, 256);
  grad.addColorStop(0, 'rgba(58, 49, 40, 0)');
  grad.addColorStop(1, 'rgba(42, 35, 27, 0.48)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 188, 256, 68);

  const tex = finalizeTex(canvas, true);
  cache.set(key, tex);
  return tex;
}

export function getWallBumpTexture() {
  const key = 'wall_bump_shared';
  if (cache.has(key)) return cache.get(key);

  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1800; i++) {
    const v = 90 + Math.floor(Math.random() * 85);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * 128, Math.random() * 128, 3, 3);
  }
  const tex = finalizeTex(c, false, 2, 2);
  cache.set(key, tex);
  return tex;
}

// 7. ATAP GENTENG TANAH LIAT PBR
export function getClayRoofTexture(tint = '#9e472a') {
  const key = `roof_${tint}`;
  if (cache.has(key)) return cache.get(key);

  const canvas = makeCanvas(128, 128);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 16) {
    ctx.fillStyle = 'rgba(25, 10, 5, 0.34)';
    ctx.fillRect(0, y + 12, 128, 4);
    for (let x = 0; x < 128; x += 16) {
      ctx.fillStyle = (x / 16) % 2 === 0 ? 'rgba(255, 195, 145, 0.13)' : 'rgba(0, 0, 0, 0.13)';
      ctx.fillRect(x, y, 8, 13);
    }
  }

  const tex = finalizeTex(canvas, true, 3, 2);
  cache.set(key, tex);
  return tex;
}

export function getRoofBumpTexture() {
  const key = 'roof_bump_shared';
  if (cache.has(key)) return cache.get(key);

  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    ctx.fillStyle = '#252525';
    ctx.fillRect(0, y + 12, 128, 4);
    for (let x = 0; x < 128; x += 16) {
      ctx.fillStyle = (x / 16) % 2 === 0 ? '#dcdcdc' : '#666666';
      ctx.fillRect(x, y, 8, 12);
    }
  }
  const tex = finalizeTex(c, false, 3, 2);
  cache.set(key, tex);
  return tex;
}

export function getFenceTexture() {
  const key = 'cement_fence';
  if (cache.has(key)) return cache.get(key);

  const canvas = makeCanvas(256, 128);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#cfc5b4';
  ctx.fillRect(0, 0, 256, 128);

  for (let i = 0; i < 1100; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(70,62,52,0.09)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(Math.random() * 256, Math.random() * 128, 5, 4);
  }

  ctx.fillStyle = '#4c453c';
  for (let x = 22; x < 240; x += 44) {
    ctx.fillRect(x, 20, 14, 10);
    ctx.fillRect(x + 18, 20, 14, 10);
  }

  const grad = ctx.createLinearGradient(0, 88, 0, 128);
  grad.addColorStop(0, 'rgba(40,36,30,0)');
  grad.addColorStop(1, 'rgba(40,36,30,0.46)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 88, 256, 40);

  const tex = finalizeTex(canvas, true);
  cache.set(key, tex);
  return tex;
}

export function getPortalStripeTexture() {
  const key = 'portal_stripe';
  if (cache.has(key)) return cache.get(key);

  const canvas = makeCanvas(128, 64);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 128, 64);

  ctx.fillStyle = '#18181b';
  for (let i = -64; i < 160; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 16, 0);
    ctx.lineTo(i + 40, 64);
    ctx.lineTo(i + 24, 64);
    ctx.closePath();
    ctx.fill();
  }

  const tex = finalizeTex(canvas, true);
  cache.set(key, tex);
  return tex;
}

// Kanstin trotoar Hitam-Putih ikonik jalanan kota Indonesia (seperti di screenshot Semarang!)
export function getBlackWhiteCurbTexture() {
  const key = 'bw_curb_tex';
  if (cache.has(key)) return cache.get(key);

  const c = makeCanvas(256, 64);
  const ctx = c.getContext('2d');
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ede9df' : '#22262b';
    ctx.fillRect(i * 64, 0, 64, 64);
  }
  // Noda debu halus bawah
  const g = ctx.createLinearGradient(0, 40, 0, 64);
  g.addColorStop(0, 'rgba(30,26,22,0)');
  g.addColorStop(1, 'rgba(30,26,22,0.4)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 40, 256, 24);

  const tex = finalizeTex(c, true);
  cache.set(key, tex);
  return tex;
}

// Trotoar Paving Pola Merah-Krem khas jalan protokol Indonesia (persis foreground screenshot!)
export function getSidewalkTilePBR() {
  const key = 'pbr_sidewalk_tile';
  if (cache.has(key)) return cache.get(key);

  const cCol = makeCanvas(256, 256);
  const ctxC = cCol.getContext('2d');
  const cBump = makeCanvas(256, 256);
  const ctxB = cBump.getContext('2d');

  ctxC.fillStyle = '#d6c3a5';
  ctxC.fillRect(0, 0, 256, 256);
  ctxB.fillStyle = '#404040';
  ctxB.fillRect(0, 0, 256, 256);

  const cell = 32;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      // Pola jalur blok merah bata & krem bergantian khas trotoar Semarang
      const isTerracotta = x === 0 || x === 7 || (x + y) % 4 === 0;
      const isYellowGuide = x === 3; // Guiding block kuning difabel!
      if (isYellowGuide) ctxC.fillStyle = '#d9a432';
      else if (isTerracotta) ctxC.fillStyle = '#b45c43';
      else ctxC.fillStyle = (x + y) % 2 === 0 ? '#dfd0b8' : '#cbb89d';

      ctxC.fillRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);
      ctxB.fillStyle = '#d8d8d8';
      ctxB.fillRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);
    }
  }

  const res = {
    map: finalizeTex(cCol, true),
    bumpMap: finalizeTex(cBump, false)
  };
  cache.set(key, res);
  return res;
}

// Fasad Gedung Kolonial & Ruko Kota Bertingkat untuk Skyline Latar Belakang
export function getSkylineFacadeTexture(style = 'colonial') {
  const key = `skyline_${style}`;
  if (cache.has(key)) return cache.get(key);

  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  if (style === 'colonial') {
    ctx.fillStyle = '#f2eadb';
    ctx.fillRect(0, 0, 256, 256);
    // Jendela lengkung kolonial tinggi khas Semarang (Lawang Sewu / Gedung Tua)
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 5; col++) {
        const x = 16 + col * 48;
        const y = 26 + row * 116;
        ctx.fillStyle = '#334e40';
        ctx.fillRect(x, y + 18, 28, 72);
        ctx.beginPath();
        ctx.arc(x + 14, y + 18, 14, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y + 18, 28, 72);
      }
    }
  } else {
    // Gedung perkantoran / hotel mid-rise modern krem
    ctx.fillStyle = '#e6d8c3';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 6; row++) {
      ctx.fillStyle = '#cbbba4';
      ctx.fillRect(0, row * 42, 256, 6);
      for (let col = 0; col < 6; col++) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(10 + col * 40, row * 42 + 12, 26, 22);
      }
    }
  }
  const tex = finalizeTex(c, true);
  cache.set(key, tex);
  return tex;
}

// Cor Semen Jalan Masuk Garasi & Depan Rumah PBR (Brushed Concrete Apron)
export function getConcreteDrivewayPBR() {
  const key = 'pbr_concrete_driveway';
  if (cache.has(key)) return cache.get(key);

  const cCol = makeCanvas(256, 256);
  const ctxC = cCol.getContext('2d');
  const cBump = makeCanvas(256, 256);
  const ctxB = cBump.getContext('2d');

  ctxC.fillStyle = '#a8a39b';
  ctxC.fillRect(0, 0, 256, 256);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, 256, 256);

  // Serat sapuan semen cor (broom-finish concrete) & butiran pasir halus
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 148 + Math.floor(Math.random() * 34);
    ctxC.fillStyle = `rgb(${v},${v - 3},${v - 8})`;
    ctxC.fillRect(x, y, 4, 2);

    const bv = 95 + Math.floor(Math.random() * 90);
    ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
    ctxB.fillRect(x, y, 3, 2);
  }

  // Garis sambungan blok semen cor (expansion joints)
  ctxC.fillStyle = 'rgba(72, 68, 62, 0.45)';
  ctxC.fillRect(0, 126, 256, 3);
  ctxC.fillRect(126, 0, 3, 256);
  ctxB.fillStyle = '#242424';
  ctxB.fillRect(0, 126, 256, 3);
  ctxB.fillRect(126, 0, 3, 256);

  const res = {
    map: finalizeTex(cCol, true),
    bumpMap: finalizeTex(cBump, false)
  };
  cache.set(key, res);
  return res;
}

export function getHouseNumberTexture(numStr) {
  const key = `num_${numStr}`;
  if (cache.has(key)) return cache.get(key);

  const canvas = makeCanvas(128, 80);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1e4e8c';
  ctx.fillRect(4, 4, 120, 72);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, 112, 64);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(numStr), 64, 42);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function getSignboardTexture(title, subtitle = '', bg = '#18362b', fg = '#fef3c7', accent = '#f59e0b') {
  const key = `sign_${title}_${subtitle}_${bg}`;
  if (cache.has(key)) return cache.get(key);

  const canvas = makeCanvas(512, 192);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 172);

  ctx.fillStyle = fg;
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, subtitle ? 76 : 96, 464);

  if (subtitle) {
    ctx.fillStyle = accent;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(subtitle, 256, 132, 464);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function getMissingPosterTexture() {
  const key = 'missing_poster';
  if (cache.has(key)) return cache.get(key);

  const canvas = makeCanvas(160, 220);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#efe6d5';
  ctx.fillRect(0, 0, 160, 220);

  ctx.fillStyle = '#991b1b';
  ctx.fillRect(8, 10, 144, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ORANG HILANG', 80, 33);

  ctx.fillStyle = '#27272a';
  ctx.fillRect(36, 54, 88, 92);
  ctx.fillStyle = '#52525b';
  ctx.beginPath();
  ctx.arc(80, 86, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(54, 110, 52, 34);

  ctx.fillStyle = '#18181b';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('HENDRA (46 TH)', 80, 168);
  ctx.font = '11px sans-serif';
  ctx.fillText('Terakhir di Jl. Yudistira', 80, 186);
  ctx.fillText('Hub: 0812-XXXX-991', 80, 203);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

// 8. SOFT CONTACT SHADOW (Agar karakter, motor, mobil, pohon, batu, dan meja TIDAK PERNAH tampak melayang!)
export function getSoftShadowMaterial(opacity = 0.48) {
  const key = `soft_shadow_mat_${opacity}`;
  if (cache.has(key)) return cache.get(key);

  let tex = cache.get('soft_shadow_tex');
  if (!tex) {
    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, 'rgba(0, 0, 0, 0.92)');
    g.addColorStop(0.55, 'rgba(0, 0, 0, 0.42)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    tex = new THREE.CanvasTexture(c);
    cache.set('soft_shadow_tex', tex);
  }

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3
  });
  cache.set(key, mat);
  return mat;
}

export function createContactShadowMesh(width, depth, opacity = 0.48) {
  const geo = new THREE.PlaneGeometry(width, depth);
  const mesh = new THREE.Mesh(geo, getSoftShadowMaterial(opacity));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.028;
  return mesh;
}

// 9. VOLUMETRIC LIGHT CONE SHADER (Sorot cahaya berkabut lembut tanpa garis tepi kaku & super ringan!)
export function createVolumetricBeamMaterial(colorHex = '#ffcf7d', maxOpacity = 0.22) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      beamColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: maxOpacity }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 beamColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        // Memudar halus dari sumber cahaya (vUv.y = 1) menuju ujung sorot (vUv.y = 0)
        float axialFade = smoothstep(0.0, 0.72, vUv.y) * (1.0 - smoothstep(0.92, 1.0, vUv.y) * 0.35);
        // Fresnel lembut agar pinggiran kerucut menyatu seperti kabut cahaya nyata
        vec3 viewDir = normalize(vViewPos);
        float edgeSoft = pow(abs(dot(normalize(vNormalView), viewDir)), 1.45);
        float alpha = axialFade * edgeSoft * uOpacity;
        gl_FragColor = vec4(beamColor, alpha);
      }
    `
  });
}
