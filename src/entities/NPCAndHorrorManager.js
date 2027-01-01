import * as THREE from 'three';
import { STORY_LANDMARKS } from '../data/osmMapData.js';
import { createContactShadowMesh, createVolumetricBeamMaterial } from '../world/ProceduralTextures.js';
import { createArticulatedHuman, animateArticulatedHuman } from './HumanoidBuilder.js';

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

  // === LALU LINTAS AKTIF KOTA: MOBIL WARGA, ANGKOT KUNING, & PENGENDARA MOTOR WARGA! ===
  _createTrafficCarMesh(colorHex, isAngkot = false) {
    const g = new THREE.Group();
    g.add(createContactShadowMesh(2.05, 4.25, 0.52));

    const paintMat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      roughness: 0.28,
      metalness: isAngkot ? 0.25 : 0.52,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14
    });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.15, metalness: 0.5 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#16181c', roughness: 0.82 });

    const bodyGeo = getTrafficGeo(isAngkot ? 'angkot_body' : 'sedan_body', () => {
      const sh = new THREE.Shape();
      if (isAngkot) {
        // Siluet Angkot / Minibus Carry-GrandMax khas Indonesia
        sh.moveTo(-1.82, 0.34);
        sh.lineTo(-1.82, 1.56);
        sh.quadraticCurveTo(-1.78, 1.66, -1.62, 1.66);
        sh.lineTo(1.25, 1.66);
        sh.quadraticCurveTo(1.52, 1.64, 1.78, 1.05);
        sh.lineTo(1.86, 0.34);
        sh.closePath();
      } else {
        // Siluet Mobil MPV / Sedan Modern (seperti mobil putih & merah di screenshot!)
        sh.moveTo(-1.95, 0.34);
        sh.lineTo(-1.98, 0.86);
        sh.lineTo(-1.35, 0.92);
        sh.lineTo(-0.85, 1.36);
        sh.lineTo(0.32, 1.36);
        sh.lineTo(0.88, 0.9);
        sh.lineTo(1.86, 0.74);
        sh.lineTo(1.96, 0.34);
        sh.closePath();
      }
      const ex = new THREE.ExtrudeGeometry(sh, {
        depth: 1.56,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.05,
        bevelSegments: 3
      });
      ex.translate(0, 0, -0.78);
      ex.rotateY(-Math.PI / 2);
      return ex;
    });

    const body = new THREE.Mesh(bodyGeo, paintMat);
    body.castShadow = true;
    g.add(body);

    // Kaca samping & depan pas di dalam rangka kabin
    const winMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, isAngkot ? 0.44 : 0.34, isAngkot ? 2.4 : 1.38),
      glassMat
    );
    winMesh.position.set(0, isAngkot ? 1.28 : 1.13, isAngkot ? 0.02 : -0.26);
    g.add(winMesh);

    // Lampu depan & belakang
    const headMat = new THREE.MeshStandardMaterial({
      color: '#fffbeb',
      emissive: new THREE.Color('#fde68a'),
      emissiveIntensity: 0.5
    });
    const tailMat = new THREE.MeshStandardMaterial({
      color: '#dc2626',
      emissive: new THREE.Color('#ef4444'),
      emissiveIntensity: 0.65
    });
    for (const sx of [-0.56, 0.56]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.06), headMat);
      hl.position.set(sx, 0.64, isAngkot ? 1.88 : 1.98);
      g.add(hl);
    }
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 0.06), tailMat);
    tl.position.set(0, 0.68, isAngkot ? -1.84 : -2.0);
    g.add(tl);

    // 4 Ban Torus berputar
    const tireGeo = getTrafficGeo('car_tire', () => {
      const tg = new THREE.TorusGeometry(0.24, 0.08, 8, 16);
      tg.rotateY(Math.PI / 2);
      return tg;
    });
    const wheels = [];
    for (const [wx, wz] of [[-0.8, 1.15], [0.8, 1.15], [-0.8, -1.15], [0.8, -1.15]]) {
      const w = new THREE.Mesh(tireGeo, tireMat);
      w.position.set(wx, 0.32, wz);
      g.add(w);
      wheels.push(w);
    }

    return { group: g, wheels, headMat };
  }

  _createTrafficMotorMesh(bikeColor, riderShirt, headgear = 'helmet') {
    const g = new THREE.Group();
    g.add(createContactShadowMesh(0.95, 2.0, 0.48));

    const bodyMat = new THREE.MeshPhysicalMaterial({ color: bikeColor, roughness: 0.25, clearcoat: 0.8 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#17191c', roughness: 0.82 });

    const bikeFrame = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 1.0, 6, 12), bodyMat);
    bikeFrame.rotation.x = Math.PI / 2;
    bikeFrame.position.set(0, 0.56, -0.05);
    bikeFrame.castShadow = true;
    g.add(bikeFrame);

    const frontShield = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.42, 6, 10), bodyMat);
    frontShield.position.set(0, 0.72, 0.46);
    frontShield.rotation.x = -0.25;
    g.add(frontShield);

    const tireGeo = getTrafficGeo('moto_tire', () => {
      const tg = new THREE.TorusGeometry(0.22, 0.052, 8, 16);
      tg.rotateY(Math.PI / 2);
      return tg;
    });
    const wF = new THREE.Mesh(tireGeo, tireMat);
    wF.position.set(0, 0.27, 0.62);
    g.add(wF);
    const wR = new THREE.Mesh(tireGeo, tireMat);
    wR.position.set(0, 0.27, -0.58);
    g.add(wR);

    const headMat = new THREE.MeshStandardMaterial({
      color: '#fffbeb',
      emissive: new THREE.Color('#fde68a'),
      emissiveIntensity: 0.8
    });
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), headMat);
    hl.position.set(0, 0.96, 0.55);
    g.add(hl);

    // Pengendara Motor Warga Bersendi (seperti Bapak berpeci baju hijau naik motor di screenshot!)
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

    return { group: g, wheels: [wF, wR], headMat };
  }

  _buildLiveAITraffic() {
    // 11 Kendaraan Lalu Lintas Berjalan di Lajur Kiri Indonesia di seluruh jalan utama Distrik Yudistira!
    const routes = [
      // Loop 1: Keliling Jl. Imam Bonjol -> Jl. Indraprasta -> Jl. Kali Semarang -> Jl. Arjuna (Lajur Kiri)
      {
        type: 'car', color: '#f8fafc', speed: 8.6, nightKeep: true,
        pts: [[-66, 73.5], [62, 73.5], [62, -77.5], [-66, -77.5]], seg: 0, t: 0.55
      },
      {
        type: 'angkot', color: '#f59e0b', speed: 7.4, nightKeep: false,
        pts: [[-66, 73.5], [62, 73.5], [62, -77.5], [-66, -77.5]], seg: 1, t: 0.35
      },
      {
        type: 'car', color: '#b91c1c', speed: 8.8, nightKeep: false,
        pts: [[-66, 73.5], [62, 73.5], [62, -77.5], [-66, -77.5]], seg: 2, t: 0.5
      },
      {
        type: 'motor', color: '#1e3a8a', shirt: '#16a34a', headgear: 'peci', speed: 9.2, nightKeep: true,
        pts: [[-66, 73.5], [62, 73.5], [62, -77.5], [-66, -77.5]], seg: 0, t: 0.82
      },
      // Loop 2: Arah Berlawanan di Lajur Sebelahnya (Jl. Imam Bonjol Barat <-> Timur & Jl. Arjuna <-> Indraprasta)
      {
        type: 'car', color: '#94a3b8', speed: 8.2, nightKeep: true,
        pts: [[66, 78.5], [-70, 78.5], [-70, -82.2], [66, -82.2]], seg: 0, t: 0.25
      },
      {
        type: 'car', color: '#1d4ed8', speed: 8.4, nightKeep: false,
        pts: [[66, 78.5], [-70, 78.5], [-70, -82.2], [66, -82.2]], seg: 2, t: 0.45
      },
      {
        type: 'motor', color: '#dc2626', shirt: '#f59e0b', headgear: 'helmet', speed: 9.5, nightKeep: false,
        pts: [[66, 78.5], [-70, 78.5], [-70, -82.2], [66, -82.2]], seg: 1, t: 0.65
      },
      // Loop 3: Melintasi Jl. Yudistira Tengah (tepat lewat depan Garasi No. 17 agar langsung terlihat hidup!)
      {
        type: 'car', color: '#f1f5f9', speed: 7.5, nightKeep: false,
        pts: [[2.1, 74], [2.1, -78], [-66, -78], [-66, 74]], seg: 0, t: 0.16
      },
      {
        type: 'motor', color: '#166534', shirt: '#22c55e', headgear: 'peci', speed: 8.8, nightKeep: true,
        pts: [[2.1, 74], [2.1, -78], [-66, -78], [-66, 74]], seg: 0, t: 0.62
      },
      {
        type: 'motor', color: '#0f172a', shirt: '#0284c7', headgear: 'helmet', speed: 8.6, nightKeep: false,
        pts: [[-2.1, -78], [-2.1, 74], [62, 74], [62, -78]], seg: 0, t: 0.45
      },
      {
        type: 'angkot', color: '#eab308', speed: 7.2, nightKeep: false,
        pts: [[-2.1, -78], [-2.1, 74], [62, 74], [62, -78]], seg: 1, t: 0.35
      }
    ];

    for (const r of routes) {
      const built =
        r.type === 'motor'
          ? this._createTrafficMotorMesh(r.color, r.shirt, r.headgear)
          : this._createTrafficCarMesh(r.color, r.type === 'angkot');

      this.scene.add(built.group);
      this.trafficVehicles.push({
        ...r,
        mesh: built.group,
        wheels: built.wheels,
        headMat: built.headMat,
        curSpeed: r.speed,
        x: r.pts[r.seg][0],
        z: r.pts[r.seg][1],
        heading: 0
      });
    }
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

    const tireGeo = getTrafficGeo('moto_tire', () => {
      const tg = new THREE.TorusGeometry(0.23, 0.058, 8, 16);
      tg.rotateY(Math.PI / 2);
      return tg;
    });
    const wF = new THREE.Mesh(tireGeo, tireMat);
    wF.position.set(0, 0.28, 0.68);
    g.add(wF);
    const wR = new THREE.Mesh(tireGeo, tireMat);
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

  update(dt, playerPos, currentMode, nightFactor, onHorrorPulse) {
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

    // 3. Animasi 11 Kendaraan Lalu Lintas Aktif (Mobil, Angkot Kuning, Motor Warga)
    for (let i = 0; i < this.trafficVehicles.length; i++) {
      const tv = this.trafficVehicles[i];
      const active = nightFactor < 0.8 || tv.nightKeep;
      tv.mesh.visible = active;
      if (!active) continue;

      const pA = tv.pts[tv.seg];
      const pB = tv.pts[(tv.seg + 1) % tv.pts.length];
      const segDx = pB[0] - pA[0];
      const segDz = pB[1] - pA[1];
      const segLen = Math.hypot(segDx, segDz);
      const heading = Math.atan2(segDx, segDz);

      // Rem sopan jika pemain berada tepat di depan lajur kendaraan AI!
      const toPlayerX = playerPos.x - tv.x;
      const toPlayerZ = playerPos.z - tv.z;
      const distToPlayer = Math.hypot(toPlayerX, toPlayerZ);
      const forwardDot =
        distToPlayer > 0.01 ? (toPlayerX * Math.sin(heading) + toPlayerZ * Math.cos(heading)) / distToPlayer : 0;
      const blockedByPlayer = distToPlayer < 8.0 && forwardDot > 0.65;

      const targetSpd = blockedByPlayer ? 0 : tv.speed;
      tv.curSpeed = THREE.MathUtils.lerp(tv.curSpeed, targetSpd, Math.min(1, dt * 5));

      tv.t += (tv.curSpeed * dt) / Math.max(1, segLen);
      if (tv.t >= 1) {
        tv.t -= 1;
        tv.seg = (tv.seg + 1) % tv.pts.length;
      }

      const nA = tv.pts[tv.seg];
      const nB = tv.pts[(tv.seg + 1) % tv.pts.length];
      tv.x = THREE.MathUtils.lerp(nA[0], nB[0], tv.t);
      tv.z = THREE.MathUtils.lerp(nA[1], nB[1], tv.t);
      tv.heading = Math.atan2(nB[0] - nA[0], nB[1] - nA[1]);

      tv.mesh.position.set(tv.x, 0, tv.z);
      tv.mesh.rotation.y = tv.heading;
      tv.headMat.emissiveIntensity = nightFactor > 0.35 ? 2.4 : 0.45;

      const spin = (tv.curSpeed * dt) / 0.32;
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
