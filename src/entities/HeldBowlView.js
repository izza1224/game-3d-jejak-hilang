import * as THREE from 'three';

// Viewmodel 3D Mangkok Bakso Ayam Jago di Tangan Kanan Raka (Mode First-Person / FPP)!
// Menampilkan isi racikan secara LIVE sesuai bahan yang diambil langsung dari Gerobak:
// Mangkok -> Gelondong Bakso / Mie Ayam -> Kuah Normal / Kuah Banyak -> Sambal -> Kecap -> Bungkus Plastik Antar!

let _ayamJagoTex = null;

export function getAyamJagoBowlTexture() {
  if (_ayamJagoTex) return _ayamJagoTex;
  if (typeof document === 'undefined') return null;

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Porselen putih bersih mengilap
  ctx.fillStyle = '#fafaf9';
  ctx.fillRect(0, 0, 512, 256);

  // Garis tepi merah-hijau khas Mangkok Ayam Jago Indonesia
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 18, 512, 10);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 34, 512, 5);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 210, 512, 8);

  // Motif 2 Ayam Jago + daun pisang & bunga peony khas mangkok legendaris
  for (const cx of [128, 384]) {
    // Daun pisang hijau di belakang
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.ellipse(cx - 46, 128, 22, 9, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx - 56, 146, 18, 7, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Bunga merah kecil di kanan
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(cx + 52, 134, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx + 52, 134, 4, 0, Math.PI * 2);
    ctx.fill();

    // Badan & dada merah Ayam Jago
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.ellipse(cx - 2, 132, 22, 14, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Ekor hitam melengkung
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.ellipse(cx + 20, 120, 18, 9, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 26, 132, 16, 7, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Kepala & jengger merah
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(cx - 20, 108, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(cx - 27, 108);
    ctx.lineTo(cx - 35, 111);
    ctx.lineTo(cx - 27, 114);
    ctx.closePath();
    ctx.fill();
    // Kaki kuning
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 6, 145);
    ctx.lineTo(cx - 8, 166);
    ctx.moveTo(cx + 4, 145);
    ctx.lineTo(cx + 6, 166);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  _ayamJagoTex = tex;
  return tex;
}

function makeMeatballGeo(radius, seed = 1) {
  const g = new THREE.SphereGeometry(radius, 14, 12);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n = 1 + Math.sin(vx * 42 + seed) * 0.045 + Math.cos(vy * 38 - seed) * 0.04 + Math.sin(vz * 44 + seed * 2) * 0.035;
    pos.setXYZ(i, vx * n, vy * n, vz * n);
  }
  g.computeVertexNormals();
  return g;
}

export class HeldBowlView {
  constructor(camera) {
    this.camera = camera;
    this.root = new THREE.Group();
    this.root.position.set(0.28, -0.25, -0.46);
    this.root.rotation.set(0.14, -0.22, 0.04);
    this.root.visible = false;

    this.popAnim = 0;
    this.lastStateSig = '';

    // 1. Grup Mangkok Porselen Ayam Jago
    this.bowlGroup = new THREE.Group();
    this.root.add(this.bowlGroup);

    const ceramicOuterMat = new THREE.MeshPhysicalMaterial({
      map: getAyamJagoBowlTexture(),
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      side: THREE.DoubleSide
    });
    const ceramicInnerMat = new THREE.MeshPhysicalMaterial({
      color: '#f8fafc',
      roughness: 0.15,
      clearcoat: 0.85,
      side: THREE.DoubleSide
    });

    // Bentuk mangkok porselen melengkung alami (LatheGeometry!)
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.048, 0.0),
      new THREE.Vector2(0.052, 0.015),
      new THREE.Vector2(0.082, 0.045),
      new THREE.Vector2(0.108, 0.086),
      new THREE.Vector2(0.114, 0.104)
    ];
    const outerMesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), ceramicOuterMat);
    this.bowlGroup.add(outerMesh);

    const innerPts = pts.map((p, idx) => new THREE.Vector2(Math.max(0, p.x - (idx === 0 ? 0 : 0.006)), p.y + 0.006));
    const innerMesh = new THREE.Mesh(new THREE.LatheGeometry(innerPts, 24), ceramicInnerMat);
    this.bowlGroup.add(innerMesh);

    // Sendok bebek stainless miring di pinggir mangkok
    const spoonMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.9, roughness: 0.16 });
    const spoon = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.11, 0.004), spoonMat);
    spoon.position.set(0.072, 0.095, 0.02);
    spoon.rotation.z = -0.52;
    this.bowlGroup.add(spoon);

    // 2. Kontainer Isian per Menu (Bakso Biasa, Bakso Besar, Bakso Daging, Mie Ayam Bakso)
    const meatSmoothMat = new THREE.MeshStandardMaterial({ color: '#8a796d', roughness: 0.58 });
    const meatUratMat = new THREE.MeshStandardMaterial({ color: '#78665a', roughness: 0.68 });
    const beefChunkMat = new THREE.MeshStandardMaterial({ color: '#5c3a28', roughness: 0.62 });
    const noodleMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.55 });
    const bihunMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.72 });
    const sawiMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.58 });
    const chickenMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.45 });
    const pangsitMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.55 });

    // a) Bakso Biasa (4 pentol halus + bihun + sawi)
    this.fillBiasa = new THREE.Group();
    const bihunBase = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.015, 8, 18), bihunMat);
    bihunBase.rotation.x = Math.PI / 2;
    bihunBase.position.y = 0.056;
    this.fillBiasa.add(bihunBase);
    for (const [x, y, z, r, s] of [
      [-0.036, 0.074, -0.02, 0.024, 1],
      [0.034, 0.074, -0.022, 0.024, 2],
      [-0.026, 0.076, 0.032, 0.023, 3],
      [0.028, 0.075, 0.03, 0.024, 4]
    ]) {
      const m = new THREE.Mesh(makeMeatballGeo(r, s), meatSmoothMat);
      m.position.set(x, y, z);
      this.fillBiasa.add(m);
    }
    for (let i = 0; i < 4; i++) {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.005, 0.015), sawiMat);
      leaf.position.set(-0.045 + i * 0.028, 0.072, 0.005 * (i % 2 ? 1 : -1));
      leaf.rotation.y = i * 0.7;
      this.fillBiasa.add(leaf);
    }
    this.bowlGroup.add(this.fillBiasa);

    // b) Bakso Besar (1 gelondong bakso urat jumbo di tengah + 2 bakso kecil + sawi)
    this.fillBesar = new THREE.Group();
    const jumbo = new THREE.Mesh(makeMeatballGeo(0.044, 9), meatUratMat);
    jumbo.position.set(0, 0.082, -0.004);
    this.fillBesar.add(jumbo);
    for (const [x, z] of [[-0.05, 0.032], [0.048, 0.03]]) {
      const sm = new THREE.Mesh(makeMeatballGeo(0.021, 5), meatSmoothMat);
      sm.position.set(x, 0.072, z);
      this.fillBesar.add(sm);
    }
    const sawiB = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.006, 0.022), sawiMat);
    sawiB.position.set(-0.038, 0.072, -0.036);
    sawiB.rotation.y = 0.5;
    this.fillBesar.add(sawiB);
    this.bowlGroup.add(this.fillBesar);

    // c) Bakso Daging (3 bakso urat + potongan daging tetelan sapi empuk + sawi)
    this.fillDaging = new THREE.Group();
    for (const [x, z, s] of [[-0.035, -0.025, 11], [0.036, -0.02, 12], [0.0, 0.036, 13]]) {
      const m = new THREE.Mesh(makeMeatballGeo(0.026, s), meatUratMat);
      m.position.set(x, 0.075, z);
      this.fillDaging.add(m);
    }
    for (const [x, z, ry] of [[-0.032, 0.024, 0.3], [0.032, 0.024, 1.1], [0.0, -0.008, 0.7], [-0.01, -0.035, 1.6]]) {
      const ch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.017, 0), beefChunkMat);
      ch.scale.set(1.2, 0.75, 0.9);
      ch.position.set(x, 0.076, z);
      ch.rotation.y = ry;
      this.fillDaging.add(ch);
    }
    this.bowlGroup.add(this.fillDaging);

    // d) Mie Ayam Bakso (mie kuning keriting + ayam kecap + sawi + pangsit + 2 pentol)
    this.fillMieAyam = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const strand = new THREE.Mesh(new THREE.TorusGeometry(0.038 + i * 0.007, 0.012, 8, 18), noodleMat);
      strand.rotation.x = Math.PI / 2 + (i % 2 ? 0.12 : -0.1);
      strand.position.set(0, 0.064 + i * 0.004, 0);
      this.fillMieAyam.add(strand);
    }
    for (const [x, z] of [[-0.032, -0.022], [0.034, -0.02]]) {
      const m = new THREE.Mesh(makeMeatballGeo(0.023, 21), meatSmoothMat);
      m.position.set(x, 0.082, z);
      this.fillMieAyam.add(m);
    }
    for (const [x, z] of [[0, 0.01], [-0.018, 0.028], [0.02, 0.024], [0.006, -0.015]]) {
      const ay = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.012, 0.016), chickenMat);
      ay.position.set(x, 0.084, z);
      ay.rotation.set(0.3, x * 20, 0.2);
      this.fillMieAyam.add(ay);
    }
    const pangsit = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.005, 0.034), pangsitMat);
    pangsit.position.set(0.052, 0.088, 0.01);
    pangsit.rotation.set(0.35, 0.5, -0.4);
    this.fillMieAyam.add(pangsit);
    for (let i = 0; i < 3; i++) {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.006, 0.016), sawiMat);
      leaf.position.set(-0.045, 0.08, -0.01 + i * 0.016);
      leaf.rotation.y = 0.4 + i * 0.3;
      this.fillMieAyam.add(leaf);
    }
    this.bowlGroup.add(this.fillMieAyam);

    // 3. Kuah Kaldu Hangat (Normal y=0.072, Banyak y=0.088!) + Taburan Daun Bawang
    this.brothMat = new THREE.MeshPhysicalMaterial({
      color: '#c98a38',
      roughness: 0.14,
      metalness: 0.04,
      transparent: true,
      opacity: 0.86,
      clearcoat: 0.8
    });
    this.brothDisc = new THREE.Mesh(new THREE.CircleGeometry(0.095, 24), this.brothMat);
    this.brothDisc.rotation.x = -Math.PI / 2;
    this.brothDisc.position.y = 0.072;
    this.bowlGroup.add(this.brothDisc);

    // Garnish daun bawang & bawang goreng (muncul saat ada kuah)
    this.garnishGroup = new THREE.Group();
    const scallionMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.6 });
    const shallotMat = new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.7 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = 0.025 + (i % 3) * 0.02;
      const dot = new THREE.Mesh(
        new THREE.BoxGeometry(0.009, 0.003, 0.007),
        i % 2 === 0 ? scallionMat : shallotMat
      );
      dot.position.set(Math.cos(a) * r, 0.076, Math.sin(a) * r);
      dot.rotation.y = a;
      this.garnishGroup.add(dot);
    }
    this.bowlGroup.add(this.garnishGroup);

    // 4. Lapisan Sambal Merah Pedas (muncul saat klik Sambal di gerobak!)
    this.sambalGroup = new THREE.Group();
    const sambalMat = new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: '#7f1d1d', emissiveIntensity: 0.25, roughness: 0.3 });
    const sambalDollop = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), sambalMat);
    sambalDollop.scale.set(1.2, 0.45, 1.1);
    sambalDollop.position.set(-0.02, 0.088, 0.022);
    this.sambalGroup.add(sambalDollop);
    for (let i = 0; i < 6; i++) {
      const drop = new THREE.Mesh(new THREE.CircleGeometry(0.008, 8), sambalMat);
      drop.rotation.x = -Math.PI / 2;
      drop.position.set(Math.cos(i * 1.1) * 0.045, 0.089, Math.sin(i * 1.1) * 0.045);
      this.sambalGroup.add(drop);
    }
    this.bowlGroup.add(this.sambalGroup);

    // 5. Lapisan Kecap Manis (muncul saat klik Kecap di gerobak!)
    this.kecapGroup = new THREE.Group();
    const kecapMat = new THREE.MeshPhysicalMaterial({ color: '#1c0f08', roughness: 0.12, clearcoat: 1.0 });
    const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0045, 6, 18, Math.PI * 1.5), kecapMat);
    swirl.rotation.x = Math.PI / 2;
    swirl.position.set(0.01, 0.089, -0.005);
    this.kecapGroup.add(swirl);
    this.bowlGroup.add(this.kecapGroup);

    // 6. Uap panas tipis naik dari mangkok saat kuah sudah dituang
    this.steamPuffs = [];
    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Mesh(
        new THREE.SphereGeometry(0.026, 8, 8),
        new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false })
      );
      sp.position.set((i - 1) * 0.02, 0.12 + i * 0.04, 0);
      this.bowlGroup.add(sp);
      this.steamPuffs.push(sp);
    }

    // 7. Mode Bungkus Plastik Pesanan Antar (muncul saat dibungkus di plastik antar!)
    this.takeawayGroup = new THREE.Group();
    const bagMat = new THREE.MeshPhysicalMaterial({
      color: '#f8fafc',
      roughness: 0.18,
      transparent: true,
      opacity: 0.52,
      clearcoat: 0.8
    });
    const bagBody = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 14), bagMat);
    bagBody.scale.set(1.0, 1.12, 0.92);
    bagBody.position.y = 0.06;
    this.takeawayGroup.add(bagBody);
    const bagBroth = new THREE.Mesh(
      new THREE.SphereGeometry(0.072, 14, 12),
      new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.35 })
    );
    bagBroth.scale.set(1.0, 0.78, 0.92);
    bagBroth.position.y = 0.042;
    this.takeawayGroup.add(bagBroth);
    const bagTie = new THREE.Mesh(
      new THREE.TorusGeometry(0.022, 0.006, 6, 12),
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.5 })
    );
    bagTie.rotation.x = Math.PI / 2;
    bagTie.position.y = 0.15;
    this.takeawayGroup.add(bagTie);
    const bagTop = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.055, 10), bagMat);
    bagTop.rotation.x = Math.PI;
    bagTop.position.y = 0.178;
    this.takeawayGroup.add(bagTop);
    this.takeawayGroup.visible = false;
    this.root.add(this.takeawayGroup);

    this.camera.add(this.root);
  }

  update(bowlState, dt, elapsedSec, isWalking = false, visibleAllowed = true) {
    if (!visibleAllowed || !bowlState || !bowlState.hasBowl) {
      this.root.visible = false;
      this.lastStateSig = '';
      return;
    }

    this.root.visible = true;
    const sig = `${bowlState.hasBowl}|${bowlState.menuId}|${bowlState.kuahLevel}|${bowlState.pedas}|${bowlState.kecap}|${bowlState.isTakeaway}`;
    if (sig !== this.lastStateSig) {
      this.lastStateSig = sig;
      this.popAnim = 1.0;

      const isBag = Boolean(bowlState.isTakeaway);
      this.bowlGroup.visible = !isBag;
      this.takeawayGroup.visible = isBag;

      this.fillBiasa.visible = bowlState.menuId === 'bakso_biasa';
      this.fillBesar.visible = bowlState.menuId === 'bakso_besar';
      this.fillDaging.visible = bowlState.menuId === 'bakso_daging';
      this.fillMieAyam.visible = bowlState.menuId === 'mie_ayam_bakso';

      const hasKuah = bowlState.kuahLevel > 0;
      const kuahY = bowlState.kuahLevel >= 2 ? 0.088 : 0.072;
      this.brothDisc.visible = hasKuah;
      this.brothDisc.position.y = kuahY;
      this.brothDisc.scale.setScalar(bowlState.kuahLevel >= 2 ? 1.06 : 0.96);
      this.brothMat.color.set(bowlState.pedas ? '#b8421b' : bowlState.kecap ? '#6b3e18' : '#c98a38');

      this.garnishGroup.visible = hasKuah;
      this.garnishGroup.position.y = kuahY - 0.072;

      this.sambalGroup.visible = Boolean(bowlState.pedas);
      this.sambalGroup.position.y = kuahY - 0.072;

      this.kecapGroup.visible = Boolean(bowlState.kecap);
      this.kecapGroup.position.y = kuahY - 0.072;
    }

    // Animasi pantulan halus saat menambah bahan + ayunan lembut saat berjalan membawa mangkok!
    if (this.popAnim > 0) {
      this.popAnim = Math.max(0, this.popAnim - dt * 5.2);
    }
    const popLift = Math.sin(this.popAnim * Math.PI) * 0.038;
    const bobX = isWalking ? Math.sin(elapsedSec * 7.5) * 0.012 : Math.sin(elapsedSec * 1.8) * 0.003;
    const bobY = isWalking ? Math.abs(Math.cos(elapsedSec * 7.5)) * 0.014 : Math.sin(elapsedSec * 2.4) * 0.003;

    this.root.position.set(0.27 + bobX, -0.245 + bobY + popLift, -0.45);
    this.root.rotation.set(0.16 - popLift * 1.6, -0.22, 0.04 + bobX * 1.5);

    const showSteam = !bowlState.isTakeaway && bowlState.kuahLevel > 0;
    for (let i = 0; i < this.steamPuffs.length; i++) {
      const sp = this.steamPuffs[i];
      sp.visible = showSteam;
      if (!showSteam) continue;
      const ph = (elapsedSec * 0.65 + i * 0.33) % 1;
      sp.position.y = 0.1 + ph * 0.13;
      sp.position.x = (i - 1) * 0.02 + Math.sin(elapsedSec * 2.4 + i) * 0.01;
      sp.scale.setScalar(0.6 + ph * 0.9);
      sp.material.opacity = (1 - ph) * 0.24;
    }
  }
}
