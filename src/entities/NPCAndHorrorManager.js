import * as THREE from 'three';
import { STORY_LANDMARKS } from '../data/osmMapData.js';
import { createContactShadowMesh, createVolumetricBeamMaterial } from '../world/ProceduralTextures.js';
import { createArticulatedHuman, animateArticulatedHuman } from './HumanoidBuilder.js';
import { loadCustomCarClone } from './CustomCarLoader.js';

// Mengelola:
// 1. 4 NPC Utama Cerita Bersendi Lengkap (Bu Sari, Bang Jaka, Pak RT, Polisi)
// 2. 26 Warga Kota Ramai di Trotoar (termasuk Anak SD Merah-Putih, Bapak Bersarung & Peci, Ibu Berhijab, & Mahasiswa)
// 3. 11 Kendaraan Lalu Lintas AI Aktif (Mobil Putih/Merah/Silver, Angkot Kuning, & Pengendara Motor Warga di lajur kiri!)
// 4. Sedan Hitam Penguntit High-Poly & Sosok Jas Hujan untuk adegan Horor / Misteri Malam!

const sharedTrafficCache = {};

function getTrafficGeo(key, factory) {
  if (!sharedTrafficCache[key]) sharedTrafficCache[key] = factory();
  return sharedTrafficCache[key];
}

export class NPCAndHorrorManager {
  constructor(scene) {
    this.scene = scene;
    this.npcs = {};
    this.citizens = [];
    this.trafficVehicles = [];

    this._buildStoryNPCs();
    this._buildBustlingCityCitizens();
    this._buildLiveAITraffic();
    this._buildHighPolyStalkerCar();
    this._buildBegalMotorMesh();
    this._buildRaincoatApparition();

    this.stalkerState = {
      active: false,
      mode: 'tail',
      x: -68,
      z: -55,
      heading: 0,
      speed: 0,
      caughtTimer: 0,
      retreating: false,
      tailPath: null,
      tailIdx: 0
    };

    this.apparitionCooldown = 0;
    this.mirrorScareTimer = 0;
    this.mirrorScareActive = false;
  }

  _buildStoryNPCs() {
    const buSari = createArticulatedHuman({
      shirtColor: '#b45309',
      pantsColor: '#451a03',
      headgear: 'hijab',
      headgearColor: '#d97706',
      isFemale: true
    });
    buSari.root.position.set(STORY_LANDMARKS.warung_sari.x - 1.1, 0, STORY_LANDMARKS.warung_sari.z + 3.4);
    this.scene.add(buSari.root);
    this.npcs.bu_sari = buSari;

    const bangJaka = createArticulatedHuman({
      shirtColor: '#1d4ed8',
      pantsColor: '#1e293b',
      headgear: 'cap',
      headgearColor: '#dc2626'
    });
    bangJaka.root.position.set(STORY_LANDMARKS.bengkel_jaka.x + 4.2, 0, STORY_LANDMARKS.bengkel_jaka.z + 1.6);
    bangJaka.root.rotation.y = Math.PI / 2;
    this.scene.add(bangJaka.root);
    this.npcs.bang_jaka = bangJaka;

    const pakRt = createArticulatedHuman({
      shirtColor: '#f8fafc',
      pantsColor: '#334155',
      headgear: 'peci'
    });
    pakRt.root.position.set(STORY_LANDMARKS.rumah_rt.x - 3.6, 0, STORY_LANDMARKS.rumah_rt.z + 0.5);
    pakRt.root.rotation.y = -Math.PI / 2;
    this.scene.add(pakRt.root);
    this.npcs.pak_rt = pakRt;

    const polisi = createArticulatedHuman({
      shirtColor: '#57534e',
      pantsColor: '#292524',
      headgear: 'cap',
      headgearColor: '#1e3a8a'
    });
    polisi.root.position.set(STORY_LANDMARKS.pos_polisi.x - 1.6, 0, STORY_LANDMARKS.pos_polisi.z - 4.2);
    polisi.root.rotation.y = Math.PI;
    this.scene.add(polisi.root);
    this.npcs.polisi = polisi;
  }

  _buildBustlingCityCitizens() {
    // 26 Warga Kota Indonesia di Trotoar: Anak SD Merah-Putih, Bapak Bersarung & Peci, Ibu Berhijab, & Pejalan Kaki!
    const specs = [
      // === SEPANJANG JL. YUDISTIRA (Tepat di depan Garasi No. 17 agar langsung terasa ramai!) ===
      { shirt: '#0f766e', pants: '#1e293b', headgear: 'hair', path: [[-5.6, 68], [-5.6, -64]], speed: 1.4, t: 0.14 },
      { shirt: '#be185d', pants: '#312e81', headgear: 'hijab', hCol: '#f472b6', isFemale: true, path: [[5.6, -55], [5.6, 66]], speed: 1.25, t: 0.35 },
      { shirt: '#eab308', pants: '#1f2937', headgear: 'cap', hCol: '#1e293b', path: [[-5.6, -24], [-5.6, 68]], speed: 1.48, t: 0.58 },
      // Rombongan 3 Anak Sekolah SD Merah-Putih pulang sekolah jalan bareng di trotoar Jl. Yudistira!
      { shirt: '#f8fafc', pants: '#b91c1c', headgear: 'hair', scale: 0.72, path: [[-5.5, 62], [-5.5, -32]], speed: 1.32, t: 0.22 },
      { shirt: '#f8fafc', pants: '#b91c1c', headgear: 'hair', scale: 0.7, path: [[-6.1, 62], [-6.1, -32]], speed: 1.32, t: 0.24 },
      { shirt: '#f8fafc', pants: '#b91c1c', headgear: 'hijab', hCol: '#f8fafc', isFemale: true, scale: 0.71, path: [[-5.8, 62], [-5.8, -32]], speed: 1.32, t: 0.26 },
      // Grup warga mengobrol dekat Simpang Jl. Yudistira - Gang Sadewa (Bapak Bersarung Peci + Ibu + Anak SD)
      { shirt: '#64748b', pants: '#7c2d12', headgear: 'peci', wearsSarung: true, staticPos: [-6.0, 26.5], rotY: 1.2, talking: true },
      { shirt: '#a16207', pants: '#451a03', headgear: 'hijab', hCol: '#d6d3d1', isFemale: true, staticPos: [-5.4, 27.6], rotY: -2.2, talking: true },
      { shirt: '#f8fafc', pants: '#dc2626', headgear: 'hair', scale: 0.72, staticPos: [-6.3, 27.4], rotY: 0.9, talking: true },
      // Grup warga mengobrol di trotoar kanan seberang Garasi No. 17
      { shirt: '#15803d', pants: '#1e293b', headgear: 'peci', wearsSarung: true, staticPos: [-5.8, 47.0], rotY: 1.6, talking: true },
      { shirt: '#0369a1', pants: '#334155', headgear: 'hair', staticPos: [-5.6, 48.2], rotY: -1.5, talking: true },

      // === SEPANJANG JL. IMAM BONJOL (Jalan Protokol Selatan yang Ramai!) ===
      { shirt: '#2563eb', pants: '#334155', headgear: 'hair', path: [[-80, 69.5], [80, 69.5]], speed: 1.45, t: 0.18 },
      { shirt: '#9333ea', pants: '#1e1b4b', headgear: 'hijab', hCol: '#e9d5ff', isFemale: true, path: [[76, 82.5], [-66, 82.5]], speed: 1.22, t: 0.42 },
      { shirt: '#f8fafc', pants: '#b91c1c', headgear: 'hair', scale: 0.72, path: [[-28, 69.8], [56, 69.8]], speed: 1.35, t: 0.36 },
      { shirt: '#f8fafc', pants: '#b91c1c', headgear: 'hair', scale: 0.71, path: [[-28, 70.3], [56, 70.3]], speed: 1.35, t: 0.39 },
      { shirt: '#0d9488', pants: '#27272a', headgear: 'cap', hCol: '#0f172a', path: [[62, 69.5], [-74, 69.5]], speed: 1.5, t: 0.71 },
      { shirt: '#c2410c', pants: '#3f3f46', headgear: 'peci', wearsSarung: true, staticPos: [14.5, 69.4], rotY: -0.6, talking: true },
      { shirt: '#4d7c0f', pants: '#1e293b', headgear: 'hijab', hCol: '#fef08a', isFemale: true, staticPos: [15.6, 69.8], rotY: -2.4, talking: true },

      // === SEPANJANG JL. ARJUNA & GANG SADEWA ===
      { shirt: '#15803d', pants: '#27272a', headgear: 'peci', wearsSarung: true, path: [[58.2, 66], [58.2, -62]], speed: 1.22, t: 0.25 },
      { shirt: '#db2777', pants: '#1e293b', headgear: 'hijab', hCol: '#fbcfe8', isFemale: true, path: [[69.8, -56], [69.8, 64]], speed: 1.3, t: 0.52 },
      { shirt: '#ea580c', pants: '#292524', headgear: 'hair', isFemale: true, path: [[10, 14.1], [52, 14.1]], speed: 1.2, t: 0.44 },
      { shirt: '#3b82f6', pants: '#1e293b', headgear: 'hair', path: [[52, 10.0], [10, 10.0]], speed: 1.36, t: 0.75 },

      // === SEPANJANG JL. INDRAPRASTA & JL. NAKULA ===
      { shirt: '#dc2626', pants: '#18181b', headgear: 'hair', path: [[-61.8, -60], [-61.8, 66]], speed: 1.4, t: 0.28 },
      { shirt: '#059669', pants: '#334155', headgear: 'hijab', hCol: '#a7f3d0', isFemale: true, path: [[-74.2, 64], [-74.2, -56]], speed: 1.25, t: 0.65 },
      { shirt: '#4f46e5', pants: '#1e293b', headgear: 'peci', wearsSarung: true, staticPos: [-24, 32.8], rotY: 1.3, talking: true },
      { shirt: '#0284c7', pants: '#334155', headgear: 'hair', staticPos: [-22.6, 33.1], rotY: -1.7, talking: true }
    ];

    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      const rig = createArticulatedHuman({
        shirtColor: sp.shirt,
        pantsColor: sp.pants,
        headgear: sp.headgear,
        headgearColor: sp.hCol || '#eab308',
        isFemale: Boolean(sp.isFemale),
        wearsSarung: Boolean(sp.wearsSarung),
        scale: sp.scale || 1.0,
        withShadow: true
      });

      if (sp.staticPos) {
        rig.root.position.set(sp.staticPos[0], 0, sp.staticPos[1]);
        rig.root.rotation.y = sp.rotY;
      }

      this.scene.add(rig.root);
      this.citizens.push({
        rig,
        spec: sp,
        progress: sp.t || 0,
        dir: 1,
        phase: i * 1.4
      });
    }
  }

  // === LALU LINTAS AKTIF KOTA: 7 MODEL MOBIL SCULPTED HIGH-POLY INDONESIA (PAJERO, FORTUNER, ALPHARD, INNOVA, AVANZA, BRIO, CARRY ANGKOT)! ===
  // Menggunakan arsitektur 3-bagian tapered sculpted (bodi bawah ber-lengkungan fender roda + kabin kaca meruncing ke atap + atap melengkung + pilar A/B/C/D + detail gril khas merek!)
  _createTrafficCarMesh(colorHex, modelKey = 'avanza') {
    const g = new THREE.Group();

    const specs = {
      pajero: {
        w: 1.84, cabW: 1.72, wheelZ: 1.4, wheelR: 0.34, archR: 0.48, floorY: 0.44,
        body: [[-2.32, 0.44], [-2.36, 0.96], [-2.22, 1.24], [1.26, 1.22], [1.96, 1.18], [2.28, 1.0], [2.36, 0.78], [2.32, 0.44]],
        cabin: [[1.28, 1.21], [0.78, 1.66], [0.36, 1.8], [-1.9, 1.82], [-2.24, 1.23]],
        roof: [[0.5, 1.76], [-0.1, 1.88], [-1.15, 1.88], [-1.96, 1.8], [-1.9, 1.74]],
        frontZ: 2.38, rearZ: -2.36, beltY: 1.22, lampY: 1.02, taperRate: 0.16,
        pillars: [[-0.22, 0.09], [-1.22, 0.09], [-1.96, 0.28]]
      },
      fortuner: {
        w: 1.84, cabW: 1.72, wheelZ: 1.39, wheelR: 0.33, archR: 0.47, floorY: 0.43,
        body: [[-2.34, 0.43], [-2.38, 0.94], [-2.24, 1.22], [1.34, 1.18], [2.04, 1.12], [2.32, 0.92], [2.38, 0.72], [2.34, 0.43]],
        cabin: [[1.36, 1.17], [0.84, 1.62], [0.42, 1.78], [-1.86, 1.78], [-2.26, 1.21]],
        roof: [[0.56, 1.73], [0.0, 1.86], [-1.05, 1.84], [-1.94, 1.76], [-1.86, 1.71]],
        frontZ: 2.4, rearZ: -2.38, beltY: 1.19, lampY: 0.98, taperRate: 0.18,
        pillars: [[-0.18, 0.09], [-1.16, 0.09], [-1.94, 0.32]]
      },
      alphard: {
        w: 1.86, cabW: 1.78, wheelZ: 1.46, wheelR: 0.28, archR: 0.42, floorY: 0.32,
        body: [[-2.38, 0.32], [-2.4, 0.98], [-2.36, 1.24], [1.56, 1.18], [2.22, 1.12], [2.42, 0.96], [2.44, 0.56], [2.38, 0.32]],
        cabin: [[1.58, 1.17], [1.14, 1.78], [0.76, 1.94], [-2.18, 1.94], [-2.36, 1.23]],
        roof: [[0.86, 1.9], [0.2, 2.02], [-1.3, 2.02], [-2.24, 1.94], [-2.18, 1.88]],
        frontZ: 2.46, rearZ: -2.41, beltY: 1.2, lampY: 1.04, taperRate: 0.09,
        pillars: [[0.22, 0.16], [-0.95, 0.08], [-2.1, 0.22]]
      },
      innova: {
        w: 1.8, cabW: 1.7, wheelZ: 1.36, wheelR: 0.27, archR: 0.42, floorY: 0.36,
        body: [[-2.28, 0.36], [-2.32, 0.82], [-2.2, 1.15], [1.36, 1.08], [1.98, 1.02], [2.25, 0.86], [2.34, 0.68], [2.28, 0.36]],
        cabin: [[1.38, 1.07], [0.92, 1.54], [0.46, 1.7], [-1.84, 1.72], [-2.22, 1.13]],
        roof: [[0.6, 1.66], [0.08, 1.8], [-0.8, 1.79], [-1.9, 1.72], [-1.84, 1.66]],
        frontZ: 2.36, rearZ: -2.33, beltY: 1.11, lampY: 0.82, taperRate: 0.17,
        pillars: [[-0.18, 0.09], [-1.16, 0.08], [-1.92, 0.28]]
      },
      avanza: {
        w: 1.72, cabW: 1.62, wheelZ: 1.28, wheelR: 0.255, archR: 0.39, floorY: 0.34,
        body: [[-2.14, 0.34], [-2.18, 0.8], [-2.06, 1.08], [1.26, 1.02], [1.86, 0.96], [2.12, 0.82], [2.18, 0.64], [2.14, 0.34]],
        cabin: [[1.28, 1.01], [0.84, 1.48], [0.42, 1.62], [-1.74, 1.64], [-2.08, 1.07]],
        roof: [[0.54, 1.58], [0.02, 1.7], [-0.82, 1.69], [-1.82, 1.63], [-1.74, 1.58]],
        frontZ: 2.2, rearZ: -2.19, beltY: 1.05, lampY: 0.78, taperRate: 0.17,
        pillars: [[-0.16, 0.08], [-1.08, 0.08], [-1.8, 0.24]]
      },
      brio: {
        w: 1.66, cabW: 1.56, wheelZ: 1.12, wheelR: 0.24, archR: 0.36, floorY: 0.3,
        body: [[-1.78, 0.3], [-1.84, 0.78], [-1.72, 1.04], [1.06, 0.96], [1.58, 0.9], [1.82, 0.74], [1.86, 0.56], [1.8, 0.3]],
        cabin: [[1.08, 0.95], [0.68, 1.38], [0.28, 1.48], [-1.36, 1.48], [-1.74, 1.02]],
        roof: [[0.4, 1.45], [-0.08, 1.54], [-0.76, 1.53], [-1.42, 1.48], [-1.36, 1.44]],
        frontZ: 1.88, rearZ: -1.84, beltY: 0.99, lampY: 0.74, taperRate: 0.18,
        pillars: [[-0.12, 0.08], [-0.95, 0.09], [-1.46, 0.22]]
      },
      carry_angkot: {
        w: 1.62, cabW: 1.56, wheelZ: 1.16, wheelR: 0.24, archR: 0.36, floorY: 0.34,
        body: [[-1.92, 0.34], [-1.94, 1.08], [1.74, 1.08], [1.92, 0.92], [1.96, 0.56], [1.92, 0.34]],
        cabin: [[1.74, 1.07], [1.46, 1.68], [1.18, 1.78], [-1.84, 1.78], [-1.94, 1.07]],
        roof: [[1.28, 1.74], [0.2, 1.84], [-1.3, 1.84], [-1.88, 1.78], [-1.84, 1.74]],
        frontZ: 1.98, rearZ: -1.96, beltY: 1.08, lampY: 0.74, taperRate: 0.07,
        pillars: [[0.52, 0.08], [-0.45, 0.08], [-1.35, 0.08]]
      }
    };
    const sp = specs[modelKey] || specs.avanza;
    g.add(createContactShadowMesh(sp.w + 0.45, sp.frontZ - sp.rearZ + 0.45, 0.56));

    const paintMat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      roughness: modelKey === 'carry_angkot' ? 0.36 : 0.22,
      metalness: modelKey === 'carry_angkot' ? 0.2 : 0.42,
      clearcoat: modelKey === 'carry_angkot' ? 0.45 : 1.0,
      clearcoatRoughness: 0.09
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#0a1119',
      roughness: 0.05,
      metalness: 0.45,
      clearcoat: 1.0
    });
    const trimBlack = new THREE.MeshStandardMaterial({ color: '#14171c', roughness: 0.62 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.16, metalness: 0.95 });
    const silverMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.28, metalness: 0.82 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#16181c', roughness: 0.84 });
    const rimMat = new THREE.MeshStandardMaterial({ color: '#d1d5db', roughness: 0.22, metalness: 0.88 });

    const add = (geo, mat, x = 0, y = 0, z = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      g.add(m);
      return m;
    };
    const box = (w, h, d, mat, x, y, z) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
    const taperX = (x, y) => x * (1 - Math.max(0, y - sp.beltY) * sp.taperRate);

    // 1. Lower Sculpted Body WITH Real Circular Wheel-Well Arch Cutouts (persis seperti Innova high-poly!)
    const bodyGeo = getTrafficGeo(`sculpt_body_${modelKey}`, () => {
      const sh = new THREE.Shape();
      sh.moveTo(sp.body[0][0], sp.body[0][1]);
      for (let i = 1; i < sp.body.length; i++) sh.lineTo(sp.body[i][0], sp.body[i][1]);
      // Potongan lengkungan roda depan & belakang!
      for (const wz of [sp.wheelZ, -sp.wheelZ]) {
        sh.lineTo(wz + sp.archR, sp.floorY);
        sh.absarc(wz, sp.floorY, sp.archR, 0, Math.PI, false);
      }
      sh.lineTo(sp.body[0][0], sp.body[0][1]);
      const geo = new THREE.ExtrudeGeometry(sh, {
        depth: sp.w - 0.12,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.04,
        bevelSegments: 3,
        curveSegments: 14
      });
      geo.translate(0, 0, -(sp.w - 0.12) / 2);
      geo.rotateY(-Math.PI / 2);
      return geo;
    });
    add(bodyGeo, paintMat);

    // 2. Tapered Greenhouse Glass Cabin (menyempit halus ke atas seperti mobil sungguhan!)
    const cabGeo = getTrafficGeo(`sculpt_cab_${modelKey}`, () => {
      const sh = new THREE.Shape();
      sh.moveTo(sp.cabin[0][0], sp.cabin[0][1]);
      for (let i = 1; i < sp.cabin.length; i++) sh.lineTo(sp.cabin[i][0], sp.cabin[i][1]);
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, {
        depth: sp.cabW - 0.1,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.035,
        bevelSegments: 3,
        curveSegments: 14
      });
      geo.translate(0, 0, -(sp.cabW - 0.1) / 2);
      geo.rotateY(-Math.PI / 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setX(i, taperX(pos.getX(i), pos.getY(i)));
      geo.computeVertexNormals();
      return geo;
    });
    add(cabGeo, glassMat);

    // 3. Tapered Curved Roof Shell
    const roofGeo = getTrafficGeo(`sculpt_roof_${modelKey}`, () => {
      const sh = new THREE.Shape();
      sh.moveTo(sp.roof[0][0], sp.roof[0][1]);
      for (let i = 1; i < sp.roof.length; i++) sh.lineTo(sp.roof[i][0], sp.roof[i][1]);
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, {
        depth: sp.cabW - 0.1,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.035,
        bevelSegments: 3,
        curveSegments: 14
      });
      geo.translate(0, 0, -(sp.cabW - 0.1) / 2);
      geo.rotateY(-Math.PI / 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setX(i, taperX(pos.getX(i), pos.getY(i)));
      geo.computeVertexNormals();
      return geo;
    });
    add(roofGeo, modelKey === 'brio' ? trimBlack : paintMat);

    // 4. Pilar B/C/D, Lis Chrome Samping, Overfender Lengkungan Roda, Spion, & Gagang Pintu!
    const archGeo = getTrafficGeo(`arch_${modelKey}`, () => {
      const ag = new THREE.TorusGeometry(sp.archR + 0.01, modelKey === 'pajero' || modelKey === 'fortuner' ? 0.055 : 0.035, 8, 20, Math.PI);
      ag.rotateY(Math.PI / 2);
      return ag;
    });

    for (const sx of [-1, 1]) {
      const pillarMidY = sp.beltY + 0.34;
      for (let pi = 0; pi < sp.pillars.length; pi++) {
        const [pz, pw] = sp.pillars[pi];
        const pMat = modelKey === 'alphard' && pi === 0 ? chromeMat : pi === 0 ? trimBlack : paintMat;
        const pillar = box(0.04, 0.62, pw, pMat, sx * taperX(sp.cabW * 0.5 + 0.005, pillarMidY), pillarMidY, pz);
        pillar.rotation.z = sx * sp.taperRate;
      }
      // Lis jendela chrome & gagang pintu
      box(0.03, 0.032, (sp.frontZ - sp.rearZ) * 0.62, chromeMat, sx * (sp.w * 0.485), sp.beltY + 0.01, -0.35);
      for (const hz of [0.15, -0.82]) {
        box(0.03, 0.04, 0.16, chromeMat, sx * (sp.w * 0.502), sp.beltY - 0.14, hz);
      }
      // Spion kanan-kiri
      box(0.14, 0.06, 0.08, trimBlack, sx * (sp.w * 0.51), sp.beltY + 0.02, sp.wheelZ * 0.72);
      box(0.18, 0.13, 0.2, modelKey === 'pajero' || modelKey === 'alphard' ? chromeMat : paintMat, sx * (sp.w * 0.57), sp.beltY + 0.07, sp.wheelZ * 0.7);
      // Fender lengkungan roda hitam
      for (const wz of [sp.wheelZ, -sp.wheelZ]) {
        add(archGeo, trimBlack, sx * (sp.w * 0.495), sp.floorY, wz);
      }
    }

    // 5. Fasad Depan & Belakang Khas Masing-Masing Merek Indonesia!
    const headMat = new THREE.MeshStandardMaterial({ color: '#fffbeb', emissive: '#fde68a', emissiveIntensity: 0.75 });
    const tailMat = new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: '#ef4444', emissiveIntensity: 0.78 });

    if (modelKey === 'pajero') {
      // MITSUBISHI PAJERO SPORT: Gril Hitam + Dynamic Shield Chrome X + Roof Rails + Footstep + Lampu Belakang Vertikal Ikonik!
      box(0.92, 0.4, 0.08, trimBlack, 0, 0.86, sp.frontZ);
      for (const gy of [0.76, 0.86, 0.96]) box(0.86, 0.035, 0.1, silverMat, 0, gy, sp.frontZ + 0.01);
      // Logo 3 berlian merah-chrome di tengah gril
      add(new THREE.OctahedronGeometry(0.055, 0), chromeMat, 0, 0.88, sp.frontZ + 0.04);
      for (const sx of [-1, 1]) {
        // Dynamic Shield Chrome melengkung tajam kiri-kanan!
        const shTop = box(0.1, 0.34, 0.09, chromeMat, sx * 0.54, 0.9, sp.frontZ + 0.02);
        shTop.rotation.z = sx * 0.35;
        const shBot = box(0.1, 0.34, 0.09, chromeMat, sx * 0.56, 0.64, sp.frontZ + 0.02);
        shBot.rotation.z = -sx * 0.32;
        // Lampu LED sipit + foglamp vertikal
        const hl = box(0.42, 0.11, 0.12, headMat, sx * 0.66, sp.lampY, sp.frontZ - 0.06);
        hl.rotation.y = sx * 0.25;
        box(0.18, 0.2, 0.08, trimBlack, sx * 0.7, 0.66, sp.frontZ - 0.01);
        // Roof rail + footstep SUV
        box(0.06, 0.07, 2.25, silverMat, sx * 0.62, 1.9, -0.52);
        box(0.14, 0.07, 1.85, trimBlack, sx * (sp.w * 0.52), 0.44, 0);
        // Lampu belakang vertikal tear-drop super ikonik Pajero Sport!
        box(0.14, 0.64, 0.08, tailMat, sx * 0.76, 0.98, sp.rearZ);
        box(0.24, 0.14, 0.08, tailMat, sx * 0.68, 1.24, sp.rearZ);
      }
      box(1.52, 0.16, 0.1, silverMat, 0, 0.48, sp.frontZ - 0.02);
      box(1.66, 0.18, 0.1, trimBlack, 0, 0.5, sp.rearZ - 0.01);
    } else if (modelKey === 'fortuner') {
      // TOYOTA FORTUNER: Gril Lebar Bertingkat Chrome + Skid Plate + Roof Rails + Lampu Belakang Tipis Sporty!
      box(1.12, 0.38, 0.08, trimBlack, 0, 0.84, sp.frontZ);
      for (const gy of [0.72, 0.82, 0.92, 1.0]) box(1.08 - (1.0 - gy) * 0.6, 0.032, 0.1, chromeMat, 0, gy, sp.frontZ + 0.01);
      add(new THREE.TorusGeometry(0.065, 0.014, 8, 18), chromeMat, 0, 0.92, sp.frontZ + 0.03).scale.set(1.35, 1, 1);
      box(1.54, 0.16, 0.1, silverMat, 0, 0.48, sp.frontZ - 0.02);
      for (const sx of [-1, 1]) {
        const hl = box(0.44, 0.11, 0.12, headMat, sx * 0.66, sp.lampY, sp.frontZ - 0.07);
        hl.rotation.y = sx * 0.28;
        box(0.06, 0.07, 2.2, silverMat, sx * 0.62, 1.88, -0.45);
        box(0.14, 0.07, 1.85, trimBlack, sx * (sp.w * 0.52), 0.43, 0);
        box(0.48, 0.12, 0.08, tailMat, sx * 0.6, 1.12, sp.rearZ);
      }
      box(1.12, 0.055, 0.06, chromeMat, 0, 1.12, sp.rearZ - 0.01);
      box(1.68, 0.18, 0.1, trimBlack, 0, 0.49, sp.rearZ - 0.01);
    } else if (modelKey === 'alphard') {
      // TOYOTA ALPHARD EXECUTIVE: Gril Armor Blok Chrome Raksasa + Lampu Split + Chrome Belakang Tebal!
      box(1.42, 0.72, 0.08, trimBlack, 0, 0.7, sp.frontZ);
      for (let gx = -0.58; gx <= 0.58; gx += 0.19) box(0.09, 0.66, 0.11, chromeMat, gx, 0.7, sp.frontZ + 0.01);
      for (let gy = 0.42; gy <= 0.98; gy += 0.14) box(1.38, 0.035, 0.11, trimBlack, 0, gy, sp.frontZ + 0.02);
      for (const sx of [-1, 1]) {
        box(0.4, 0.15, 0.1, headMat, sx * 0.66, sp.lampY, sp.frontZ - 0.04);
        box(0.12, 0.26, 0.08, chromeMat, sx * 0.76, 0.64, sp.frontZ - 0.01);
        box(0.44, 0.28, 0.08, tailMat, sx * 0.64, 1.06, sp.rearZ);
      }
      box(1.66, 0.14, 0.06, chromeMat, 0, 1.14, sp.rearZ - 0.01);
      box(1.78, 0.16, 0.1, paintMat, 0, 0.38, sp.frontZ - 0.02);
    } else if (modelKey === 'innova') {
      // TOYOTA KIJANG INNOVA: Gril Trapesium 3-Bilah Chrome + Oval Emblem + Bumper Sport!
      box(0.88, 0.3, 0.08, trimBlack, 0, 0.64, sp.frontZ);
      for (const gy of [0.56, 0.66, 0.76]) box(0.9 - (0.76 - gy) * 0.9, 0.03, 0.1, chromeMat, 0, gy, sp.frontZ + 0.01);
      add(new THREE.TorusGeometry(0.06, 0.014, 8, 18), chromeMat, 0, 0.84, sp.frontZ + 0.02).scale.set(1.35, 1, 1);
      for (const sx of [-1, 1]) {
        const hl = box(0.4, 0.13, 0.12, headMat, sx * 0.63, sp.lampY, sp.frontZ - 0.06);
        hl.rotation.y = sx * 0.28;
        box(0.32, 0.17, 0.08, tailMat, sx * 0.66, 1.04, sp.rearZ);
      }
      box(1.52, 0.14, 0.1, trimBlack, 0, 0.43, sp.frontZ - 0.02);
      box(1.68, 0.16, 0.1, trimBlack, 0, 0.45, sp.rearZ - 0.01);
    } else if (modelKey === 'carry_angkot') {
      // SUZUKI CARRY ANGKOT: Garis Biru Trayek + Papan Jurusan di Atap + Lampu Kotak Klasik!
      box(sp.w + 0.04, 0.18, 3.84, new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.48 }), 0, 0.72, 0);
      box(0.86, 0.24, 0.12, new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 0.4 }), 0, 1.94, 1.08);
      box(1.16, 0.22, 0.07, trimBlack, 0, 0.74, sp.frontZ);
      box(1.52, 0.16, 0.1, trimBlack, 0, 0.44, sp.frontZ);
      for (const sx of [-0.56, 0.56]) {
        box(0.26, 0.16, 0.08, headMat, sx, sp.lampY, sp.frontZ + 0.01);
        box(0.26, 0.18, 0.07, tailMat, sx, 0.64, sp.rearZ);
      }
    } else {
      // TOYOTA AVANZA / HONDA BRIO: Gril Lebar Sporty + Roof Spoiler + Bumper Modern!
      box(1.04, 0.28, 0.08, trimBlack, 0, 0.58, sp.frontZ);
      box(1.0, 0.04, 0.1, chromeMat, 0, 0.74, sp.frontZ + 0.01);
      box(sp.cabW - 0.26, 0.08, 0.24, modelKey === 'brio' ? trimBlack : paintMat, 0, sp.roof[3][1] + 0.03, sp.rearZ + 0.25);
      for (const sx of [-1, 1]) {
        const hl = box(0.36, 0.12, 0.1, headMat, sx * 0.58, sp.lampY, sp.frontZ - 0.05);
        hl.rotation.y = sx * 0.24;
        box(0.34, 0.15, 0.08, tailMat, sx * 0.56, 0.94, sp.rearZ);
      }
      box(1.44, 0.13, 0.1, trimBlack, 0, 0.4, sp.frontZ - 0.02);
    }

    // Plat nomor depan & belakang hitam-putih
    box(0.44, 0.12, 0.04, trimBlack, 0, sp.floorY + 0.12, sp.frontZ + 0.04);
    box(0.44, 0.12, 0.04, trimBlack, 0, sp.floorY + 0.36, sp.rearZ - 0.02);

    // 4 Roda Torus + Velg Alloy 5-Palang Terpisah (roda depan punya steerKnuckle untuk belok + keempatnya berputar nyata!)
    const tireGeo = getTrafficGeo(`car_tire_${modelKey}`, () => {
      const tg = new THREE.TorusGeometry(sp.wheelR, sp.wheelR * 0.33, 10, 20);
      tg.rotateY(Math.PI / 2);
      return tg;
    });
    const backDiscGeo = getTrafficGeo(`car_backdisc_${modelKey}`, () => {
      const dg = new THREE.CylinderGeometry(sp.wheelR * 0.68, sp.wheelR * 0.68, 0.12, 16);
      dg.rotateZ(Math.PI / 2);
      return dg;
    });
    const spokeGeo = getTrafficGeo(`car_spoke_${modelKey}`, () => {
      return new THREE.BoxGeometry(0.155, sp.wheelR * 0.68, sp.wheelR * 0.14);
    });
    const hubGeo = getTrafficGeo(`car_hub_${modelKey}`, () => {
      const hg = new THREE.CylinderGeometry(sp.wheelR * 0.24, sp.wheelR * 0.24, 0.17, 10);
      hg.rotateZ(Math.PI / 2);
      return hg;
    });

    const wheels = [];
    const steerKnuckles = [];
    const wxOff = sp.w * 0.455;
    const wyPos = sp.wheelR + 0.06;
    const wheelSlots = [
      { wx: wxOff, wz: sp.wheelZ, front: true },
      { wx: -wxOff, wz: sp.wheelZ, front: true },
      { wx: wxOff, wz: -sp.wheelZ, front: false },
      { wx: -wxOff, wz: -sp.wheelZ, front: false }
    ];

    for (const slot of wheelSlots) {
      const wg = new THREE.Group();
      wg.add(new THREE.Mesh(tireGeo, tireMat));
      wg.add(new THREE.Mesh(backDiscGeo, trimBlack));
      wg.add(new THREE.Mesh(hubGeo, rimMat));
      // 5 palang velg silver agar putaran ban terlihat sangat jelas & tidak kaku!
      for (let s = 0; s < 5; s++) {
        const a = (s * Math.PI * 2) / 5;
        const spoke = new THREE.Mesh(spokeGeo, rimMat);
        spoke.position.set(0, Math.cos(a) * (sp.wheelR * 0.34), Math.sin(a) * (sp.wheelR * 0.34));
        spoke.rotation.x = -a;
        wg.add(spoke);
      }

      if (slot.front) {
        const knuckle = new THREE.Group();
        knuckle.position.set(slot.wx, wyPos, slot.wz);
        knuckle.add(wg);
        g.add(knuckle);
        steerKnuckles.push(knuckle);
      } else {
        wg.position.set(slot.wx, wyPos, slot.wz);
        g.add(wg);
      }
      wheels.push(wg);
    }

    return { group: g, wheels, steerKnuckles, wheelRadius: wyPos, headMat };
  }

  _buildArticulatedMotoWheel(radius = 0.22, tube = 0.052) {
    const wg = new THREE.Group();
    const tireMat = new THREE.MeshStandardMaterial({ color: '#17191c', roughness: 0.82 });
    const alloyMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.26, metalness: 0.82 });
    const discMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.22, metalness: 0.88 });

    const tireGeo = getTrafficGeo(`moto_tire_${radius}`, () => {
      const tg = new THREE.TorusGeometry(radius, tube, 10, 20);
      tg.rotateY(Math.PI / 2);
      return tg;
    });
    const spokeGeo = getTrafficGeo(`moto_spoke_${radius}`, () => new THREE.BoxGeometry(0.032, radius * 0.82, 0.03));
    const hubGeo = getTrafficGeo(`moto_hub_${radius}`, () => {
      const hg = new THREE.CylinderGeometry(0.045, 0.045, 0.09, 12);
      hg.rotateZ(Math.PI / 2);
      return hg;
    });
    const discGeo = getTrafficGeo(`moto_disc_${radius}`, () => {
      const dg = new THREE.CylinderGeometry(radius * 0.48, radius * 0.48, 0.01, 14);
      dg.rotateZ(Math.PI / 2);
      return dg;
    });

    wg.add(new THREE.Mesh(tireGeo, tireMat));
    wg.add(new THREE.Mesh(hubGeo, alloyMat));
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.position.x = 0.045;
    wg.add(disc);
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      const spoke = new THREE.Mesh(spokeGeo, alloyMat);
      spoke.position.set(0, Math.cos(a) * (radius * 0.42), Math.sin(a) * (radius * 0.42));
      spoke.rotation.x = -a;
      wg.add(spoke);
    }
    return wg;
  }

  _createTrafficMotorMesh(bikeColor, riderShirt, headgear = 'helmet') {
    const g = new THREE.Group();
    g.add(createContactShadowMesh(0.95, 2.0, 0.48));

    const bodyMat = new THREE.MeshPhysicalMaterial({ color: bikeColor, roughness: 0.25, clearcoat: 0.8 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: '#d1d5db', roughness: 0.22, metalness: 0.85 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#181a1f', roughness: 0.6 });

    const bikeFrame = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 1.0, 6, 12), bodyMat);
    bikeFrame.rotation.x = Math.PI / 2;
    bikeFrame.position.set(0, 0.56, -0.05);
    bikeFrame.castShadow = true;
    g.add(bikeFrame);

    const frontShield = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.42, 6, 10), bodyMat);
    frontShield.position.set(0, 0.72, 0.42);
    frontShield.rotation.x = -0.25;
    g.add(frontShield);

    // Roda Belakang Terpisah ber-Velg 5-Palang (berputar nyata!)
    const wR = this._buildArticulatedMotoWheel(0.22, 0.052);
    wR.position.set(0, 0.27, -0.58);
    g.add(wR);

    // Bagian Depan Motor Terpisah (frontSteerPivot): Garpu + Setang + Lampu + Roda Depan ikut belok di tikungan!
    const frontSteerPivot = new THREE.Group();
    frontSteerPivot.position.set(0, 0.27, 0.62);
    g.add(frontSteerPivot);

    const wF = this._buildArticulatedMotoWheel(0.22, 0.052);
    frontSteerPivot.add(wF);

    // Garpu depan teleskopik kanan-kiri + setang kemudi
    for (const sx of [-0.085, 0.085]) {
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.68, 8), chromeMat);
      fork.position.set(sx, 0.32, -0.06);
      fork.rotation.x = -0.22;
      frontSteerPivot.add(fork);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.56, 8), darkMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.66, -0.14);
    frontSteerPivot.add(bar);

    const headMat = new THREE.MeshStandardMaterial({
      color: '#fffbeb',
      emissive: new THREE.Color('#fde68a'),
      emissiveIntensity: 0.8
    });
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), headMat);
    hl.position.set(0, 0.68, -0.06);
    frontSteerPivot.add(hl);

    // Pengendara Motor Warga Bersendi (tangan ikut memutar setang saat motor berbelok!)
    const rider = createArticulatedHuman({
      shirtColor: riderShirt,
      pantsColor: '#1f2937',
      headgear,
      headgearColor: headgear === 'helmet' ? '#1e293b' : '#111827',
      withShadow: false
    });
    rider.root.position.set(0, 0.04, -0.1);
    animateArticulatedHuman(rider, { isSittingMotor: true, steerAngle: 0 });
    g.add(rider.root);

    return { group: g, wheels: [wF, wR], steerKnuckles: [], frontSteerPivot, rider, wheelRadius: 0.27, headMat };
  }

  _buildLiveAITraffic() {
    // 13 Kendaraan Lalu Lintas Ikonik Indonesia (Innova, Avanza, Pajero Sport, Fortuner, Alphard, Brio, Suzuki Carry Angkot, & Motor)!
    const routes = [
      // Loop 1: Keliling Jl. Imam Bonjol -> Jl. Indraprasta -> Jl. Kali Semarang -> Jl. Arjuna
      {
        type: 'car', model: 'alphard', color: '#f8fafc', speed: 8.2, nightKeep: true,
        pts: [[-66, 73.5], [62, 73.5], [62, -77.5], [-66, -77.5]], seg: 0, t: 0.55
      },
      {
        type: 'car', model: 'carry_angkot', color: '#f59e0b', speed: 7.2, nightKeep: false,
        pts: [[-66, 73.5], [62, 73.5], [62, -77.5], [-66, -77.5]], seg: 1, t: 0.35
      },
      {
        type: 'car', model: 'pajero', color: '#14171c', speed: 8.8, nightKeep: true,
        pts: [[-66, 73.5], [62, 73.5], [62, -77.5], [-66, -77.5]], seg: 2, t: 0.5
      },
      {
        type: 'motor', color: '#1e3a8a', shirt: '#16a34a', headgear: 'peci', speed: 9.2, nightKeep: true,
        pts: [[-66, 73.5], [62, 73.5], [62, -77.5], [-66, -77.5]], seg: 0, t: 0.82
      },
      // Loop 2: Arah Berlawanan (Jl. Imam Bonjol Barat <-> Timur & Jl. Arjuna <-> Indraprasta)
      {
        type: 'car', model: 'fortuner', color: '#f1f5f9', speed: 8.5, nightKeep: true,
        pts: [[66, 78.5], [-70, 78.5], [-70, -82.2], [66, -82.2]], seg: 0, t: 0.25
      },
      {
        type: 'car', model: 'innova', color: '#94a3b8', speed: 8.4, nightKeep: true,
        pts: [[66, 78.5], [-70, 78.5], [-70, -82.2], [66, -82.2]], seg: 2, t: 0.45
      },
      {
        type: 'car', model: 'brio', color: '#dc2626', speed: 8.9, nightKeep: false,
        pts: [[66, 78.5], [-70, 78.5], [-70, -82.2], [66, -82.2]], seg: 3, t: 0.22
      },
      {
        type: 'motor', color: '#dc2626', shirt: '#f59e0b', headgear: 'helmet', speed: 9.5, nightKeep: false,
        pts: [[66, 78.5], [-70, 78.5], [-70, -82.2], [66, -82.2]], seg: 1, t: 0.65
      },
      // Loop 3: Melintasi Jl. Yudistira Tengah — 100% LAJUR KIRI Indonesia (Setir Kanan):
      // Arah Utara (-Z) di sisi Barat (x = -2.1), Arah Selatan (+Z) di sisi Timur depan Warung (x = +2.1)!
      {
        type: 'car', model: 'avanza', color: '#f8fafc', speed: 7.5, nightKeep: true,
        pts: [[-2.1, 73.5], [-2.1, -77.5], [-66, -77.5], [-66, 73.5]], seg: 0, t: 0.16
      },
      {
        type: 'car', model: 'pajero', color: '#f8fafc', speed: 7.9, nightKeep: false,
        pts: [[-2.1, 73.5], [-2.1, -77.5], [-66, -77.5], [-66, 73.5]], seg: 0, t: 0.85
      },
      {
        type: 'motor', color: '#166534', shirt: '#22c55e', headgear: 'peci', speed: 8.8, nightKeep: true,
        pts: [[-2.1, 73.5], [-2.1, -77.5], [-66, -77.5], [-66, 73.5]], seg: 0, t: 0.56
      },
      {
        type: 'car', model: 'innova', color: '#334155', speed: 7.8, nightKeep: true,
        pts: [[2.1, -77.5], [2.1, 73.5], [62, 73.5], [62, -77.5]], seg: 0, t: 0.72
      },
      {
        type: 'car', model: 'carry_angkot', color: '#eab308', speed: 7.2, nightKeep: false,
        pts: [[2.1, -77.5], [2.1, 73.5], [62, 73.5], [62, -77.5]], seg: 1, t: 0.35
      }
    ];

    for (const r of routes) {
      const built =
        r.type === 'motor'
          ? this._createTrafficMotorMesh(r.color, r.shirt, r.headgear)
          : this._createTrafficCarMesh(r.color, r.model || 'avanza');

      const loop = this._buildSmoothFilletedLoop(r.pts, 5.4, 14);
      // Konversi posisi awal (seg, t) ke jarak lintasan kontinu agar penyebaran mobil tetap merata!
      const rawCount = r.pts.length;
      const startFrac = ((r.seg || 0) + (r.t || 0)) / Math.max(1, rawCount);
      const startDist = (startFrac * loop.totalLen) % loop.totalLen;
      const startSample = this._sampleSmoothLoop(loop, startDist);

      built.group.rotation.order = 'YXZ';
      built.group.position.set(startSample.x, 0, startSample.z);
      built.group.rotation.y = startSample.heading;

      this.scene.add(built.group);
      const entry = {
        ...r,
        loop,
        dist: startDist,
        mesh: built.group,
        wheels: built.wheels || [],
        steerKnuckles: built.steerKnuckles || [],
        frontSteerPivot: built.frontSteerPivot || null,
        rider: built.rider || null,
        wheelRadius: built.wheelRadius || (r.type === 'motor' ? 0.27 : 0.34),
        headMat: built.headMat,
        curSpeed: r.speed,
        x: startSample.x,
        z: startSample.z,
        heading: startSample.heading,
        visualHeading: startSample.heading,
        steerAngle: 0,
        leanRoll: 0
      };
      this.trafficVehicles.push(entry);

      // Plug-and-play: otomatis muat model 3D asli (.glb / Collada .dae) dari assets/models/cars/<model>/ jika tersedia!
      if (r.type === 'car' && r.model) {
        this._tryAttachCustom3DCar(entry, r.model);
      }
    }
  }

  async _tryAttachCustom3DCar(entry, modelKey) {
    const loaded = await loadCustomCarClone(modelKey);
    if (!loaded || !loaded.mesh) return;

    // Ganti isi grup dengan model 3D asli + sambungkan 4 roda berputar & 2 knuckle roda depan yang bisa belok!
    entry.mesh.clear();
    entry.mesh.add(createContactShadowMesh(Math.max(2.15, loaded.width + 0.35), loaded.length + 0.35, 0.58));
    entry.mesh.add(loaded.mesh);
    entry.wheels = loaded.spinWheels || [];
    entry.steerKnuckles = loaded.steerKnuckles || [];
    entry.wheelRadius = loaded.wheelRadius || 0.34;
  }

  // Membuat lintasan tikungan melengkung halus (Quadratic Bezier Fillet) di setiap sudut persimpangan
  // agar mobil & motor AI berbelok dengan busur alami seperti kendaraan sungguhan (tidak patah 90°!)
  _buildSmoothFilletedLoop(rawPts, cornerRadius = 5.4, arcSteps = 14) {
    const n = rawPts.length;
    const pts = [];

    for (let i = 0; i < n; i++) {
      const prev = rawPts[(i - 1 + n) % n];
      const curr = rawPts[i];
      const next = rawPts[(i + 1) % n];

      const inDx = curr[0] - prev[0];
      const inDz = curr[1] - prev[1];
      const inLen = Math.hypot(inDx, inDz) || 1;
      const outDx = next[0] - curr[0];
      const outDz = next[1] - curr[1];
      const outLen = Math.hypot(outDx, outDz) || 1;

      const r = Math.min(cornerRadius, inLen * 0.32, outLen * 0.32);
      const ax = curr[0] - (inDx / inLen) * r;
      const az = curr[1] - (inDz / inLen) * r;
      const bx = curr[0] + (outDx / outLen) * r;
      const bz = curr[1] + (outDz / outLen) * r;

      for (let s = 0; s <= arcSteps; s++) {
        const u = s / arcSteps;
        const inv = 1 - u;
        const px = inv * inv * ax + 2 * inv * u * curr[0] + u * u * bx;
        const pz = inv * inv * az + 2 * inv * u * curr[1] + u * u * bz;
        if (pts.length === 0 || Math.hypot(px - pts[pts.length - 1][0], pz - pts[pts.length - 1][1]) > 0.08) {
          pts.push([px, pz]);
        }
      }
    }

    const m = pts.length;
    const segLens = new Float32Array(m);
    const segHeadings = new Float32Array(m);
    const cumLen = new Float32Array(m + 1);
    let total = 0;

    for (let i = 0; i < m; i++) {
      const pA = pts[i];
      const pB = pts[(i + 1) % m];
      const dx = pB[0] - pA[0];
      const dz = pB[1] - pA[1];
      const len = Math.max(0.001, Math.hypot(dx, dz));
      segLens[i] = len;
      segHeadings[i] = Math.atan2(dx, dz);
      cumLen[i] = total;
      total += len;
    }
    cumLen[m] = total;

    // Hitung kelengkungan (rad/m) di tiap segmen untuk perlambatan tikungan & kemiringan motor/mobil alami!
    const segCurv = new Float32Array(m);
    for (let i = 0; i < m; i++) {
      const hPrev = segHeadings[(i - 1 + m) % m];
      const hNext = segHeadings[(i + 1) % m];
      let dH = hNext - hPrev;
      while (dH > Math.PI) dH -= Math.PI * 2;
      while (dH < -Math.PI) dH += Math.PI * 2;
      const span = segLens[(i - 1 + m) % m] * 0.5 + segLens[i] + segLens[(i + 1) % m] * 0.5;
      segCurv[i] = dH / Math.max(0.5, span);
    }

    return { pts, segLens, segHeadings, segCurv, cumLen, totalLen: total };
  }

  _sampleSmoothLoop(loop, dist) {
    const total = loop.totalLen;
    let d = dist % total;
    if (d < 0) d += total;

    // Binary search segmen berdasarkan panjang kumulatif
    const cum = loop.cumLen;
    let lo = 0;
    let hi = loop.pts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (cum[mid] <= d) lo = mid;
      else hi = mid - 1;
    }

    const seg = lo;
    const localT = (d - cum[seg]) / loop.segLens[seg];
    const pA = loop.pts[seg];
    const pB = loop.pts[(seg + 1) % loop.pts.length];
    const x = pA[0] + (pB[0] - pA[0]) * localT;
    const z = pA[1] + (pB[1] - pA[1]) * localT;

    // Interpolasi halus heading & kelengkungan antar segmen
    const nextSeg = (seg + 1) % loop.pts.length;
    const h0 = loop.segHeadings[seg];
    let dh = loop.segHeadings[nextSeg] - h0;
    while (dh > Math.PI) dh -= Math.PI * 2;
    while (dh < -Math.PI) dh += Math.PI * 2;
    const heading = h0 + dh * localT;
    const curv = loop.segCurv[seg] * (1 - localT) + loop.segCurv[nextSeg] * localT;

    return { x, z, heading, curv };
  }

  _buildHighPolyStalkerCar() {
    const g = new THREE.Group();
    g.add(createContactShadowMesh(2.2, 4.65, 0.6));

    const blackClearcoat = new THREE.MeshPhysicalMaterial({
      color: '#07090d',
      roughness: 0.18,
      metalness: 0.72,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1
    });

    const carShape = new THREE.Shape();
    carShape.moveTo(-2.05, 0.34);
    carShape.lineTo(-2.08, 0.72);
    carShape.lineTo(-1.3, 0.92);
    carShape.lineTo(-0.8, 1.32);
    carShape.lineTo(0.28, 1.34);
    carShape.lineTo(0.88, 0.88);
    carShape.lineTo(2.02, 0.68);
    carShape.lineTo(2.08, 0.34);
    carShape.closePath();

    const geo = new THREE.ExtrudeGeometry(carShape, {
      depth: 1.64,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.06,
      bevelSegments: 4
    });
    geo.translate(0, 0, -0.82);
    geo.rotateY(-Math.PI / 2);
    const body = new THREE.Mesh(geo, blackClearcoat);
    body.castShadow = true;
    g.add(body);

    const tireMat = new THREE.MeshStandardMaterial({ color: '#141619', roughness: 0.8 });
    this.stalkerWheels = [];
    for (const [wx, wz] of [[-0.85, 1.22], [0.85, 1.22], [-0.85, -1.22], [0.85, -1.22]]) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.085, 10, 20), tireMat);
      w.rotation.y = Math.PI / 2;
      w.position.set(wx, 0.34, wz);
      g.add(w);
      this.stalkerWheels.push(w);
    }

    const glareMat = new THREE.MeshStandardMaterial({
      color: '#ffedd5',
      emissive: new THREE.Color('#ff3b00'),
      emissiveIntensity: 3.0
    });
    const beamGeo = new THREE.ConeGeometry(2.6, 14, 16, 1, true);
    beamGeo.translate(0, -7, 0);
    beamGeo.rotateX(-Math.PI / 2);
    const redBeamMat = createVolumetricBeamMaterial('#ff5e2b', 0.22);

    for (const lx of [-0.6, 0.6]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.08), glareMat);
      eye.position.set(lx, 0.64, 2.1);
      g.add(eye);

      const cone = new THREE.Mesh(beamGeo, redBeamMat);
      cone.position.set(lx, 0.64, 2.14);
      cone.rotation.x = 0.05;
      g.add(cone);
    }

    g.visible = false;
    this.scene.add(g);
    this.stalkerCarMesh = g;
  }

  // Motor Begal Misterius (serba hitam tanpa plat, helm gelap penuh + visor tertutup — identitas TIDAK pernah terungkap!)
  _buildBegalMotorMesh() {
    const g = new THREE.Group();
    g.add(createContactShadowMesh(1.05, 2.25, 0.56));

    const matteBlack = new THREE.MeshPhysicalMaterial({
      color: '#090b10',
      roughness: 0.32,
      metalness: 0.58,
      clearcoat: 0.6
    });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#111317', roughness: 0.85 });

    const frame = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 1.15, 8, 14), matteBlack);
    frame.rotation.x = Math.PI / 2;
    frame.position.set(0, 0.58, -0.05);
    frame.castShadow = true;
    g.add(frame);

    const fairing = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.5, 8, 12), matteBlack);
    fairing.position.set(0, 0.78, 0.5);
    fairing.rotation.x = -0.28;
    g.add(fairing);

    const wF = this._buildArticulatedMotoWheel(0.23, 0.058);
    wF.position.set(0, 0.28, 0.68);
    g.add(wF);
    const wR = this._buildArticulatedMotoWheel(0.23, 0.058);
    wR.position.set(0, 0.28, -0.62);
    g.add(wR);
    this.begalWheels = [wF, wR];

    // Lampu sorot tajam + kerucut volumetrik pucat
    const headMat = new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 3.2
    });
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), headMat);
    hl.position.set(0, 0.98, 0.62);
    g.add(hl);

    const beamGeo = new THREE.ConeGeometry(2.1, 13, 14, 1, true);
    beamGeo.translate(0, -6.5, 0);
    beamGeo.rotateX(-Math.PI / 2);
    const beamMat = createVolumetricBeamMaterial('#fde68a', 0.2);
    const cone = new THREE.Mesh(beamGeo, beamMat);
    cone.position.set(0, 0.96, 0.65);
    cone.rotation.x = 0.06;
    g.add(cone);

    // Pengendara berjaket gelap + helm hitam penuh (wajah tertutup rapat, tanpa identitas!)
    const rider = createArticulatedHuman({
      shirtColor: '#111318',
      pantsColor: '#09090b',
      skinColor: '#18181b',
      headgear: 'helmet',
      headgearColor: '#050608',
      withShadow: false
    });
    rider.root.position.set(0, 0.05, -0.1);
    animateArticulatedHuman(rider, { isSittingMotor: true, steerAngle: 0 });
    g.add(rider.root);

    g.visible = false;
    this.scene.add(g);
    this.begalMotorMesh = g;
  }

  _buildRaincoatApparition() {
    this.apparitionRig = createArticulatedHuman({
      shirtColor: '#18181b',
      pantsColor: '#09090b',
      skinColor: '#52525b',
      headgear: 'hijab',
      headgearColor: '#18181b',
      withShadow: true
    });
    this.apparitionMesh = this.apparitionRig.root;
    this.apparitionMesh.visible = false;
    this.scene.add(this.apparitionMesh);
  }

  spawnStalker(mode, x, z, extra = null) {
    this.stalkerState.active = true;
    this.stalkerState.mode = mode;
    this.stalkerState.x = x;
    this.stalkerState.z = z;
    this.stalkerState.caughtTimer = 0;
    this.stalkerState.retreating = false;
    this.stalkerState.tailPath = extra?.tailPath || null;
    this.stalkerState.tailIdx = 0;

    const isBegalMoto =
      mode === 'ambush_chase' || mode === 'watch_warung' || mode === 'tail_target' || mode === 'chase';
    this.begalMotorMesh.visible = isBegalMoto;
    this.stalkerCarMesh.visible = !isBegalMoto;

    if (isBegalMoto) {
      this.begalMotorMesh.position.set(x, 0, z);
    } else {
      this.stalkerCarMesh.position.set(x, 0, z);
    }
  }

  stopStalker() {
    this.stalkerState.active = false;
    this.stalkerCarMesh.visible = false;
    if (this.begalMotorMesh) this.begalMotorMesh.visible = false;
  }

  triggerApparitionAt(x, z, faceX, faceZ) {
    this.apparitionMesh.position.set(x, 0, z);
    this.apparitionMesh.rotation.y = Math.atan2(faceX - x, faceZ - z);
    this.apparitionMesh.visible = true;
  }

  update(dt, playerPos, currentMode, nightFactor, onHorrorPulse, trafficLights = null) {
    const elapsed = performance.now() * 0.001;

    // 1. Animasi NPC Utama Cerita
    let idx = 0;
    for (const npcRig of Object.values(this.npcs)) {
      const dist = Math.hypot(playerPos.x - npcRig.root.position.x, playerPos.z - npcRig.root.position.z);
      const near = dist < 7.5;
      if (near) {
        const targetAngle = Math.atan2(playerPos.x - npcRig.root.position.x, playerPos.z - npcRig.root.position.z);
        npcRig.root.rotation.y = THREE.MathUtils.lerp(npcRig.root.rotation.y, targetAngle, Math.min(1, dt * 4));
      }
      if (dist < 65) {
        animateArticulatedHuman(npcRig, { walkAmount: 0, isTalking: near, time: elapsed + idx * 1.3 });
      }
      idx++;
    }

    // 2. Animasi 26 Warga Kota Ramai di Trotoar (Sore ramai -> Malam sepi mencekam!)
    const citizensOut = nightFactor < 0.85;
    for (let i = 0; i < this.citizens.length; i++) {
      const c = this.citizens[i];
      // Saat larut malam hanya sisakan 3 warga tertentu saja agar suasana makin mencekam
      const visibleNow = citizensOut || i % 9 === 0;
      c.rig.root.visible = visibleNow;
      if (!visibleNow) continue;

      if (c.spec.staticPos) {
        const distSq = (playerPos.x - c.spec.staticPos[0]) ** 2 + (playerPos.z - c.spec.staticPos[1]) ** 2;
        if (distSq < 60 * 60) {
          animateArticulatedHuman(c.rig, { walkAmount: 0, isTalking: true, time: elapsed + i * 2.1 });
        }
      } else {
        const [pA, pB] = c.spec.path;
        const segLen = Math.hypot(pB[0] - pA[0], pB[1] - pA[1]);
        c.progress += ((c.spec.speed * dt) / segLen) * c.dir;
        if (c.progress >= 1) { c.progress = 1; c.dir = -1; }
        else if (c.progress <= 0) { c.progress = 0; c.dir = 1; }

        const cx = THREE.MathUtils.lerp(pA[0], pB[0], c.progress);
        const cz = THREE.MathUtils.lerp(pA[1], pB[1], c.progress);
        const dx = (pB[0] - pA[0]) * c.dir;
        const dz = (pB[1] - pA[1]) * c.dir;

        c.rig.root.position.set(cx, 0, cz);
        c.rig.root.rotation.y = Math.atan2(dx, dz);

        const distSq = (playerPos.x - cx) ** 2 + (playerPos.z - cz) ** 2;
        if (distSq < 68 * 68) {
          c.phase += dt * c.spec.speed * 5.2;
          animateArticulatedHuman(c.rig, { phase: c.phase, walkAmount: 1, time: elapsed });
        }
      }
    }

    // 3. Animasi 13 Kendaraan Lalu Lintas AI (Tikungan Busur Melengkung Natural + Patuh Lampu Merah!)
    for (let i = 0; i < this.trafficVehicles.length; i++) {
      const tv = this.trafficVehicles[i];
      const active = nightFactor < 0.8 || tv.nightKeep;
      tv.mesh.visible = active;
      if (!active) continue;

      const curSample = this._sampleSmoothLoop(tv.loop, tv.dist);
      const lookSample = this._sampleSmoothLoop(tv.loop, tv.dist + 8.5);
      const heading = curSample.heading;

      // Rem realistis berbasis lajur (longitudinal + lateral):
      // HANYA berhenti jika pemain/kendaraan lain benar-benar berada di LAJUR YANG SAMA dan JARAK DEKAT!
      const fwdX = Math.sin(heading);
      const fwdZ = Math.cos(heading);
      const latX = -fwdZ;
      const latZ = fwdX;

      const toPlayerX = playerPos.x - tv.x;
      const toPlayerZ = playerPos.z - tv.z;
      const playerAhead = toPlayerX * fwdX + toPlayerZ * fwdZ;
      const playerSide = Math.abs(toPlayerX * latX + toPlayerZ * latZ);
      const laneHalfW = tv.type === 'motor' ? 1.15 : 1.55;
      const stopDist = tv.type === 'motor' ? 3.8 : 4.8;
      let blockedAhead = playerAhead > 0.6 && playerAhead < stopDist && playerSide < laneHalfW;

      if (!blockedAhead) {
        for (let j = 0; j < this.trafficVehicles.length; j++) {
          if (i === j) continue;
          const other = this.trafficVehicles[j];
          if (!other.mesh.visible) continue;
          // Abaikan kendaraan lawan arah di lajur sebelah agar tidak pernah berhenti saling tunggu!
          const sameDir = fwdX * Math.sin(other.heading) + fwdZ * Math.cos(other.heading) > 0.5;
          if (!sameDir) continue;
          const ox = other.x - tv.x;
          const oz = other.z - tv.z;
          const oAhead = ox * fwdX + oz * fwdZ;
          const oSide = Math.abs(ox * latX + oz * latZ);
          if (oAhead > 1.2 && oAhead < 6.4 && oSide < 1.65) {
            blockedAhead = true;
            break;
          }
        }
      }

      // Kepatuhan Lampu Lalu Lintas (APILL): berhenti mulus tepat sebelum zebra cross saat Merah/Kuning!
      let redLightSpeedCap = Infinity;
      if (!blockedAhead && trafficLights && trafficLights.length > 0) {
        const isNS = Math.abs(fwdZ) > 0.88;
        const isEW = Math.abs(fwdX) > 0.88;
        if (isNS || isEW) {
          for (let k = 0; k < trafficLights.length; k++) {
            const inter = trafficLights[k];
            const signal = isNS ? inter.nsState : inter.ewState;
            if (signal === 'green') continue;

            const toIX = inter.x - tv.x;
            const toIZ = inter.z - tv.z;
            const along = toIX * fwdX + toIZ * fwdZ;
            const lateral = Math.abs(toIX * latX + toIZ * latZ);
            if (lateral > 5.0) continue;

            const stopOffset = (isNS ? inter.hwEW : inter.hwNS) + 2.6;
            const distToLine = along - stopOffset;
            // Jika sudah melewati garis stop (distToLine < -0.5), lanjutkan jalan agar tidak berhenti di tengah perempatan!
            if (distToLine > -0.5 && distToLine < 9.5) {
              if (signal === 'red' || distToLine > 2.2) {
                if (distToLine <= 2.0) {
                  redLightSpeedCap = 0;
                  break;
                } else {
                  const decelCap = Math.max(0.8, ((distToLine - 2.0) / 7.5) * tv.speed);
                  if (decelCap < redLightSpeedCap) redLightSpeedCap = decelCap;
                }
              }
            }
          }
        }
      }

      // Perlambatan otomatis menjelang & di dalam busur tikungan agar belokan terasa alami & elegan!
      const maxCurv = Math.max(Math.abs(curSample.curv), Math.abs(lookSample.curv));
      const turnFactor = maxCurv > 0.015 ? THREE.MathUtils.clamp(1 - maxCurv * 2.4, 0.52, 1.0) : 1.0;
      const desiredStraight = tv.speed * turnFactor;
      const targetSpd = blockedAhead ? 0 : Math.min(desiredStraight, redLightSpeedCap);
      const accelRate = targetSpd < tv.curSpeed ? 8.5 : 3.8;
      tv.curSpeed = THREE.MathUtils.lerp(tv.curSpeed, targetSpd, Math.min(1, dt * accelRate));

      tv.dist = (tv.dist + tv.curSpeed * dt) % tv.loop.totalLen;
      const nextSample = this._sampleSmoothLoop(tv.loop, tv.dist);
      // Look-ahead kecil 1.4m membuat moncong mobil/motor mengikuti busur jalan secara organik!
      const noseSample = this._sampleSmoothLoop(tv.loop, tv.dist + 1.4);
      const tangentHeading = Math.atan2(noseSample.x - nextSample.x, noseSample.z - nextSample.z);

      tv.x = nextSample.x;
      tv.z = nextSample.z;
      tv.heading = tangentHeading;

      // Interpolasi sudut halus mengikuti busur kurva
      if (tv.visualHeading === undefined) tv.visualHeading = tv.heading;
      let hDiff = tv.heading - tv.visualHeading;
      while (hDiff > Math.PI) hDiff -= Math.PI * 2;
      while (hDiff < -Math.PI) hDiff += Math.PI * 2;
      tv.visualHeading += hDiff * Math.min(1, dt * 10.5);

      // Efek miring motor (lean) & body roll suspensi mobil saat melibas tikungan!
      const yawRate = tv.curSpeed * nextSample.curv;
      const targetRoll =
        tv.type === 'motor'
          ? THREE.MathUtils.clamp(-yawRate * 0.28, -0.32, 0.32)
          : THREE.MathUtils.clamp(yawRate * 0.055, -0.055, 0.055);
      tv.leanRoll = THREE.MathUtils.lerp(tv.leanRoll || 0, targetRoll, Math.min(1, dt * 7.5));

      tv.mesh.position.set(tv.x, 0, tv.z);
      tv.mesh.rotation.y = tv.visualHeading;
      tv.mesh.rotation.z = tv.leanRoll;
      tv.headMat.emissiveIntensity = nightFactor > 0.35 ? 2.4 : 0.65;

      // Kemudi nyata pada roda depan mobil (steerKnuckles) & garpu+setang motor (frontSteerPivot)!
      // Gunakan look-ahead 2.8m agar roda depan mulai berbelok lembut tepat saat memasuki tikungan!
      const steerAhead = this._sampleSmoothLoop(tv.loop, tv.dist + 2.8);
      const effCurv = Math.abs(steerAhead.curv) > Math.abs(nextSample.curv) ? steerAhead.curv : nextSample.curv;
      const steerGain = tv.type === 'motor' ? 2.1 : 3.3;
      const targetSteer = THREE.MathUtils.clamp(Math.atan(steerGain * effCurv), -0.58, 0.58);
      tv.steerAngle = THREE.MathUtils.lerp(tv.steerAngle || 0, targetSteer, Math.min(1, dt * 9.0));

      if (tv.steerKnuckles && tv.steerKnuckles.length > 0) {
        for (const kn of tv.steerKnuckles) kn.rotation.y = tv.steerAngle;
      }
      if (tv.frontSteerPivot) {
        tv.frontSteerPivot.rotation.y = tv.steerAngle;
      }
      if (tv.rider) {
        animateArticulatedHuman(tv.rider, { isSittingMotor: true, steerAngle: tv.steerAngle * 1.15 });
      }

      // Putaran ban nyata sesuai kecepatan aktual & radius roda (berhenti total saat antre lampu merah!)
      const spin = (tv.curSpeed * dt) / Math.max(0.2, tv.wheelRadius || 0.34);
      for (const w of tv.wheels) w.rotation.x += spin;
    }

    // 4. Penampakan Sosok Berjas Hujan di Malam Hari
    if (this.apparitionMesh.visible) {
      const dist = Math.hypot(
        playerPos.x - this.apparitionMesh.position.x,
        playerPos.z - this.apparitionMesh.position.z
      );
      if (dist < 11.5) {
        this.apparitionMesh.visible = false;
        if (onHorrorPulse) onHorrorPulse('apparition_vanish');
      }
    } else if (nightFactor > 0.7) {
      this.apparitionCooldown -= dt;
      if (this.apparitionCooldown <= 0) {
        this.apparitionCooldown = 36;
        const rx = 68;
        const rz = -38;
        if (Math.hypot(playerPos.x - rx, playerPos.z - rz) > 22) {
          this.triggerApparitionAt(rx, rz, playerPos.x, playerPos.z);
        }
      }
    }

    // 5. Penampakan Spion Kabin Mobil
    if (currentMode === 'car' && nightFactor > 0.65) {
      this.mirrorScareTimer -= dt;
      if (this.mirrorScareTimer <= 0 && !this.mirrorScareActive) {
        if (this.mirrorScareTimer < -26) {
          this.mirrorScareActive = true;
          this.mirrorScareTimer = 2.6;
          if (onHorrorPulse) onHorrorPulse('mirror_shadow');
        }
      } else if (this.mirrorScareActive && this.mirrorScareTimer <= 0) {
        this.mirrorScareActive = false;
        this.mirrorScareTimer = -2;
      }
    } else {
      this.mirrorScareActive = false;
    }

    // 6. Pergerakan AI Begal Bermotor (mengawasi warung, mencegat/mengejar, atau dibuntuti!)
    let caughtPlayer = false;
    if (this.stalkerState.active) {
      const dx = playerPos.x - this.stalkerState.x;
      const dz = playerPos.z - this.stalkerState.z;
      const dist = Math.hypot(dx, dz);

      if (this.stalkerState.mode === 'watch_warung') {
        // Diam mengawasi warung dari seberang jalan; mundur kabur ke gelap bila didekati!
        if (!this.stalkerState.retreating) {
          this.stalkerState.heading = Math.atan2(12.4 - this.stalkerState.x, 48.2 - this.stalkerState.z);
          this.stalkerState.speed = 0;
          if (dist < 10.5) {
            this.stalkerState.retreating = true;
            if (onHorrorPulse) onHorrorPulse('begal_retreat');
          }
        } else {
          this.stalkerState.heading = Math.PI; // melesat ke utara Jl. Yudistira lalu lenyap
          this.stalkerState.speed = THREE.MathUtils.lerp(this.stalkerState.speed, 14.5, dt * 3);
          this.stalkerState.x += Math.sin(this.stalkerState.heading) * this.stalkerState.speed * dt;
          this.stalkerState.z += Math.cos(this.stalkerState.heading) * this.stalkerState.speed * dt;
          if (this.stalkerState.z < -45) {
            this.stopStalker();
          }
        }
      } else if (this.stalkerState.mode === 'tail_target' && this.stalkerState.tailPath) {
        // Malam 4B: Begal melaju di depan menuju Gudang Tua Tepi Kanal agar bisa dibuntuti Raka!
        const targetPt = this.stalkerState.tailPath[this.stalkerState.tailIdx];
        if (targetPt) {
          const tx = targetPt[0] - this.stalkerState.x;
          const tz = targetPt[1] - this.stalkerState.z;
          const tDist = Math.hypot(tx, tz);
          this.stalkerState.heading = Math.atan2(tx, tz);
          // Menunggu sedikit jika Raka tertinggal jauh agar tidak mustahil dibuntuti
          const desired = dist > 32 ? 4.2 : dist < 12 ? 12.2 : 9.4;
          this.stalkerState.speed = THREE.MathUtils.lerp(this.stalkerState.speed, desired, dt * 3);
          this.stalkerState.x += Math.sin(this.stalkerState.heading) * this.stalkerState.speed * dt;
          this.stalkerState.z += Math.cos(this.stalkerState.heading) * this.stalkerState.speed * dt;
          if (tDist < 4.5 && this.stalkerState.tailIdx < this.stalkerState.tailPath.length - 1) {
            this.stalkerState.tailIdx++;
          }
        }
      } else {
        // Mode ambush_chase / chase / tail
        this.stalkerState.heading = Math.atan2(dx, dz);
        const isChase = this.stalkerState.mode === 'chase' || this.stalkerState.mode === 'ambush_chase';
        const desiredSpeed = isChase ? 12.2 : dist > 19 ? 10.5 : 0.0;
        this.stalkerState.speed = THREE.MathUtils.lerp(this.stalkerState.speed, desiredSpeed, dt * 3.8);

        if (isChase && dist < 3.6) {
          this.stalkerState.caughtTimer += dt;
          if (this.stalkerState.caughtTimer > 2.2) caughtPlayer = true;
        } else {
          this.stalkerState.caughtTimer = Math.max(0, this.stalkerState.caughtTimer - dt * 0.8);
        }

        this.stalkerState.x += Math.sin(this.stalkerState.heading) * this.stalkerState.speed * dt;
        this.stalkerState.z += Math.cos(this.stalkerState.heading) * this.stalkerState.speed * dt;
      }

      const spin = (this.stalkerState.speed * dt) / 0.28;
      if (this.begalMotorMesh.visible) {
        for (const w of this.begalWheels) w.rotation.x += spin;
        this.begalMotorMesh.position.set(this.stalkerState.x, 0, this.stalkerState.z);
        this.begalMotorMesh.rotation.y = this.stalkerState.heading;
      } else {
        for (const w of this.stalkerWheels) w.rotation.x += spin;
        this.stalkerCarMesh.position.set(this.stalkerState.x, 0, this.stalkerState.z);
        this.stalkerCarMesh.rotation.y = this.stalkerState.heading;
      }
    }

    return {
      caughtPlayer,
      stalkerActive: this.stalkerState.active,
      stalkerMode: this.stalkerState.mode,
      stalkerPos: { x: this.stalkerState.x, z: this.stalkerState.z },
      mirrorScareActive: this.mirrorScareActive
    };
  }
}
