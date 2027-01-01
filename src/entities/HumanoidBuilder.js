import * as THREE from 'three';
import { createContactShadowMesh } from '../world/ProceduralTextures.js';

// Builder Karakter Manusia 3D High-Poly Organik dengan Sendi Terpisah (Bahu, Siku, Pinggul, Lutut, Pergelangan Kaki, Leher/Kepala)
// Tanpa bentuk kotak kaku — menggunakan CapsuleGeometry, SphereGeometry, dan CylinderGeometry halus + Soft Contact Shadow.

const sharedGeos = {};

function getGeo(key, factory) {
  if (!sharedGeos[key]) sharedGeos[key] = factory();
  return sharedGeos[key];
}

export function createArticulatedHuman({
  shirtColor = '#166534',
  pantsColor = '#1e293b',
  skinColor = '#d8a07a',
  shoeColor = '#18181b',
  hairColor = '#171717',
  headgear = 'hair', // 'hair' | 'hijab' | 'peci' | 'cap' | 'helmet'
  headgearColor = '#ca8a04',
  isFemale = false,
  wearsSarung = false,
  scale = 1.0,
  withShadow = true,
  jacketColor = null,
  cargo = false
} = {}) {
  const root = new THREE.Group();
  if (scale !== 1.0) {
    root.scale.setScalar(scale);
  }

  if (withShadow) {
    const shadow = createContactShadowMesh(0.95, 0.95, 0.5);
    root.add(shadow);
    root.userData.contactShadow = shadow;
  }

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.62 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.8 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.55 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
  const jacketMat = jacketColor
    ? new THREE.MeshStandardMaterial({ color: jacketColor, roughness: 0.68, side: THREE.DoubleSide })
    : null;
  const soleMat = new THREE.MeshStandardMaterial({ color: '#e5e5e5', roughness: 0.7 });

  // 1. PELVIS / PINGGUL (Pusat gravitasi karakter di y = 0.88m)
  const pelvisPivot = new THREE.Group();
  pelvisPivot.position.set(0, 0.88, 0);
  root.add(pelvisPivot);

  const pelvisMesh = new THREE.Mesh(
    getGeo('pelvis', () => new THREE.CylinderGeometry(isFemale ? 0.155 : 0.145, 0.135, 0.18, 14)),
    pantsMat
  );
  pelvisMesh.castShadow = true;
  pelvisPivot.add(pelvisMesh);

  if (wearsSarung) {
    // Sarung tradisional Indonesia yang melilit pinggul sampai mata kaki (seperti bapak bersarung di screenshot!)
    const sarung = new THREE.Mesh(
      getGeo('sarung', () => new THREE.CylinderGeometry(0.165, 0.195, 0.72, 14)),
      pantsMat
    );
    sarung.position.set(0, -0.34, 0);
    sarung.castShadow = true;
    pelvisPivot.add(sarung);
  }

  // 2. SPINE / TORSO & DADA
  const spinePivot = new THREE.Group();
  spinePivot.position.set(0, 0.07, 0);
  pelvisPivot.add(spinePivot);

  // Profil badan: pinggang ramping, dada bidang, bahu melandai
  const profile = (grow) => [[0.14, 0], [0.132, 0.1], [0.165, 0.28], [0.19, 0.39], [0.17, 0.46], [0.06, 0.52]]
    .map(([r, y]) => new THREE.Vector2((isFemale ? r * 0.9 : r) + grow, y - 0.24));
  const torsoGeo = getGeo(isFemale ? 'torso_f' : 'torso_m', () => new THREE.LatheGeometry(profile(0), 24));
  const torsoMesh = new THREE.Mesh(torsoGeo, shirtMat);
  if (jacketMat) {
    const jacket = new THREE.Mesh(getGeo('jacket', () => new THREE.LatheGeometry(profile(0.022), 24, 0.55, Math.PI * 2 - 1.1)), jacketMat);
    jacket.castShadow = true;
    torsoMesh.add(jacket);
    for (const sx of [-1, 1]) {
      const pocket = new THREE.Mesh(getGeo('jpocket', () => new THREE.BoxGeometry(0.08, 0.09, 0.04)), jacketMat);
      pocket.position.set(sx * 0.125, 0.02, 0.15);
      pocket.rotation.y = sx * 0.6;
      torsoMesh.add(pocket);
    }
    const collar = new THREE.Mesh(getGeo('collar', () => new THREE.TorusGeometry(0.082, 0.026, 8, 20, Math.PI * 1.5)), jacketMat);
    collar.rotation.set(Math.PI / 2, 0, Math.PI * 0.75);
    collar.position.y = 0.27;
    torsoMesh.add(collar);
    const belt = new THREE.Mesh(getGeo('belt', () => new THREE.CylinderGeometry(0.152, 0.152, 0.045, 20)), shoeMat.clone());
    belt.material.color.set('#0b0b0d');
    belt.position.y = 0.08;
    belt.scale.z = 0.8;
    pelvisPivot.add(belt);
  }
  torsoMesh.position.set(0, 0.24, 0);
  torsoMesh.scale.set(1.08, 1, 0.74);
  torsoMesh.castShadow = true;
  spinePivot.add(torsoMesh);

  // Bahu membulat halus di atas dada
  const shoulderCapGeo = getGeo('shoulder_cap', () => new THREE.SphereGeometry(0.185, 14, 10));
  const chestTop = new THREE.Mesh(shoulderCapGeo, shirtMat);
  chestTop.position.set(0, 0.45, 0);
  chestTop.scale.set(1.12, 0.45, 0.72);
  spinePivot.add(chestTop);

  // 3. LEHER & KEPALA (Wajah lengkap dengan mata, alis, hidung, telinga, & rambut/topi)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.53, 0);
  spinePivot.add(headPivot);

  const neck = new THREE.Mesh(
    getGeo('neck', () => new THREE.CylinderGeometry(0.056, 0.064, 0.11, 12)),
    skinMat
  );
  neck.position.y = 0.04;
  headPivot.add(neck);

  const headMesh = new THREE.Mesh(
    getGeo('head', () => new THREE.SphereGeometry(0.135, 18, 16)),
    skinMat
  );
  headMesh.position.set(0, 0.18, 0);
  headMesh.scale.set(0.94, 1.06, 0.96);
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  // Hidung & Telinga 3D
  const nose = new THREE.Mesh(
    getGeo('nose', () => new THREE.SphereGeometry(0.022, 8, 8)),
    skinMat
  );
  nose.position.set(0, 0.175, 0.13);
  headPivot.add(nose);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(getGeo('ear', () => new THREE.SphereGeometry(0.026, 8, 8)), skinMat);
    ear.position.set(sx * 0.126, 0.18, 0);
    ear.scale.set(0.5, 1.1, 0.8);
    headPivot.add(ear);
  }

  // Mata & Alis
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
  for (const sx of [-0.046, 0.046]) {
    const sclera = new THREE.Mesh(getGeo('eye_w', () => new THREE.SphereGeometry(0.019, 8, 8)), eyeWhiteMat);
    sclera.position.set(sx, 0.2, 0.114);
    sclera.scale.set(1, 0.85, 0.5);
    headPivot.add(sclera);

    const pupil = new THREE.Mesh(getGeo('eye_p', () => new THREE.SphereGeometry(0.011, 8, 8)), pupilMat);
    pupil.position.set(sx, 0.2, 0.124);
    headPivot.add(pupil);
  }

  // Rambut / Hijab / Peci / Topi / Helm Motor
  if (headgear === 'helmet') {
    const helmMat = new THREE.MeshStandardMaterial({ color: headgearColor, roughness: 0.28, metalness: 0.2 });
    const helm = new THREE.Mesh(
      getGeo('helmet', () => new THREE.SphereGeometry(0.158, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.68)),
      helmMat
    );
    helm.position.set(0, 0.195, -0.01);
    helm.castShadow = true;
    headPivot.add(helm);

    const visor = new THREE.Mesh(
      getGeo('visor', () => new THREE.CylinderGeometry(0.155, 0.155, 0.08, 14, 1, true, -0.9, 1.8)),
      new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.15, metalness: 0.7, transparent: true, opacity: 0.75 })
    );
    visor.position.set(0, 0.2, 0.01);
    headPivot.add(visor);
  } else if (headgear === 'hijab') {
    const hijabMat = new THREE.MeshStandardMaterial({ color: headgearColor, roughness: 0.75 });
    const hood = new THREE.Mesh(getGeo('hijab_top', () => new THREE.SphereGeometry(0.148, 16, 14)), hijabMat);
    hood.position.set(0, 0.185, -0.015);
    headPivot.add(hood);

    const drape = new THREE.Mesh(
      getGeo('hijab_drape', () => new THREE.ConeGeometry(0.19, 0.26, 14)),
      hijabMat
    );
    drape.position.set(0, 0.06, -0.01);
    headPivot.add(drape);
  } else if (headgear === 'peci') {
    const hairBack = new THREE.Mesh(
      getGeo('hair_short', () => new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      hairMat
    );
    hairBack.position.set(0, 0.19, -0.012);
    headPivot.add(hairBack);

    const peci = new THREE.Mesh(
      getGeo('peci', () => new THREE.CylinderGeometry(0.122, 0.13, 0.095, 16)),
      new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.9 })
    );
    peci.position.set(0, 0.295, 0.0);
    peci.scale.set(0.92, 1, 1.04);
    headPivot.add(peci);
  } else if (headgear === 'cap') {
    const capMat = new THREE.MeshStandardMaterial({ color: headgearColor, roughness: 0.65 });
    const dome = new THREE.Mesh(
      getGeo('cap_dome', () => new THREE.SphereGeometry(0.143, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      capMat
    );
    dome.position.set(0, 0.195, -0.005);
    headPivot.add(dome);

    const brim = new THREE.Mesh(getGeo('cap_brim', () => new THREE.CylinderGeometry(0.13, 0.13, 0.018, 12, 1, false, -0.8, 1.6)), capMat);
    brim.position.set(0, 0.22, 0.075);
    brim.rotation.x = 0.15;
    headPivot.add(brim);
  } else {
    // Rambut sculpted penuh
    const hair = new THREE.Mesh(
      getGeo('hair_full', () => new THREE.SphereGeometry(0.144, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6)),
      hairMat
    );
    hair.position.set(0, 0.196, -0.012);
    hair.castShadow = true;
    headPivot.add(hair);
    if (!isFemale) {
      // Jambul disisir ke atas
      const quiff = new THREE.Mesh(getGeo('quiff', () => new THREE.SphereGeometry(0.09, 14, 10)), hairMat);
      quiff.position.set(0.015, 0.31, 0.035);
      quiff.scale.set(1.15, 0.55, 1);
      quiff.rotation.z = -0.15;
      headPivot.add(quiff);
    }
  }

  // 4. LENGAN KIRI & KANAN TERPISAH (Shoulder Pivot -> Upper Arm -> Elbow Pivot -> Forearm -> Hand)
  const buildArm = (sideSign) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(sideSign * (isFemale ? 0.2 : 0.225), 0.44, 0);
    spinePivot.add(shoulderPivot);

    const upperArm = new THREE.Mesh(
      getGeo('upper_arm', () => new THREE.CapsuleGeometry(0.052, 0.17, 6, 12)),
      jacketMat || shirtMat
    );
    upperArm.position.set(0, -0.12, 0);
    upperArm.castShadow = true;
    shoulderPivot.add(upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.25, 0);
    shoulderPivot.add(elbowPivot);

    const forearm = new THREE.Mesh(
      getGeo('forearm', () => new THREE.CapsuleGeometry(0.044, 0.17, 6, 12)),
      jacketMat || skinMat
    );
    forearm.position.set(0, -0.12, 0);
    forearm.castShadow = true;
    elbowPivot.add(forearm);

    const hand = new THREE.Mesh(
      getGeo('hand', () => new THREE.SphereGeometry(0.046, 10, 10)),
      skinMat
    );
    hand.position.set(0, -0.24, 0.01);
    hand.scale.set(0.85, 1.1, 0.95);
    elbowPivot.add(hand);

    return { shoulderPivot, elbowPivot, hand };
  };

  const armL = buildArm(1);
  const armR = buildArm(-1);

  // 5. KAKI KIRI & KANAN TERPISAH (Hip Pivot -> Thigh -> Knee Pivot -> Shin/Calf -> Ankle Pivot -> Shoe)
  const buildLeg = (sideSign) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(sideSign * 0.1, -0.04, 0);
    pelvisPivot.add(hipPivot);

    const thigh = new THREE.Mesh(
      getGeo('thigh', () => new THREE.CapsuleGeometry(0.068, 0.25, 6, 12)),
      pantsMat
    );
    thigh.position.set(0, -0.18, 0);
    thigh.castShadow = true;
    hipPivot.add(thigh);

    if (cargo) {
      const pocket = new THREE.Mesh(getGeo('cargo', () => new THREE.BoxGeometry(0.05, 0.13, 0.1)), pantsMat);
      pocket.position.set(sideSign * 0.065, -0.24, 0);
      hipPivot.add(pocket);
    }

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.39, 0);
    hipPivot.add(kneePivot);

    const shin = new THREE.Mesh(
      getGeo('shin', () => new THREE.CapsuleGeometry(0.055, 0.25, 6, 12)),
      pantsMat
    );
    shin.position.set(0, -0.18, 0);
    shin.castShadow = true;
    kneePivot.add(shin);

    const anklePivot = new THREE.Group();
    anklePivot.position.set(0, -0.38, 0);
    kneePivot.add(anklePivot);

    // Sepatu melengkung realistis (kapsul horisontal)
    const shoe = new THREE.Mesh(
      getGeo('shoe', () => new THREE.CapsuleGeometry(0.056, 0.12, 6, 12)),
      shoeMat
    );
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.025, 0.045);
    shoe.scale.set(1.02, 1.0, 0.82);
    shoe.castShadow = true;
    anklePivot.add(shoe);

    const sole = new THREE.Mesh(getGeo('sole', () => new THREE.BoxGeometry(0.12, 0.028, 0.23)), soleMat);
    sole.position.set(0, -0.068, 0.045);
    anklePivot.add(sole);

    return { hipPivot, kneePivot, anklePivot };
  };

  const legL = buildLeg(1);
  const legR = buildLeg(-1);

  const rig = {
    root,
    pelvisPivot,
    spinePivot,
    headPivot,
    armL,
    armR,
    legL,
    legR
  };

  // Pose berdiri awal yang natural (sedikit tekukan siku & lutut)
  animateArticulatedHuman(rig, { phase: 0, walkAmount: 0, time: 0 });
  return rig;
}

// Animator Biomekanik Halus: Berjalan, Berlari, Bernapas Idle, Gestur Mengobrol, & Duduk Mengendarai Motor!
export function animateArticulatedHuman(
  rig,
  {
    phase = 0,
    walkAmount = 0,
    isRunning = false,
    isTalking = false,
    isSittingMotor = false,
    steerAngle = 0,
    turnLean = 0,
    holdingFlashlight = false,
    time = 0
  }
) {
  if (isSittingMotor) {
    // Pose duduk natural di atas jok motor dengan tangan memegang setang yang berbelok!
    rig.pelvisPivot.position.y = 0.78;
    rig.spinePivot.rotation.set(0.22, steerAngle * 0.18, 0);
    rig.headPivot.rotation.set(-0.14, steerAngle * 0.25, 0);

    rig.legL.hipPivot.rotation.set(-1.12, 0.18, 0.12);
    rig.legL.kneePivot.rotation.set(1.28, 0, 0);
    rig.legL.anklePivot.rotation.set(-0.15, 0, 0);

    rig.legR.hipPivot.rotation.set(-1.12, -0.18, -0.12);
    rig.legR.kneePivot.rotation.set(1.28, 0, 0);
    rig.legR.anklePivot.rotation.set(-0.15, 0, 0);

    rig.armL.shoulderPivot.rotation.set(-0.92 + steerAngle * 0.18, -0.12, -0.08);
    rig.armL.elbowPivot.rotation.set(-0.48, 0, 0);

    rig.armR.shoulderPivot.rotation.set(-0.92 - steerAngle * 0.18, 0.12, 0.08);
    rig.armR.elbowPivot.rotation.set(-0.48, 0, 0);
    return;
  }

  const w = THREE.MathUtils.clamp(walkAmount, 0, 1);
  const strideAmp = isRunning ? 0.78 : 0.52;
  const armAmp = isRunning ? 0.68 : 0.42;

  const sL = Math.sin(phase);
  const sR = Math.sin(phase + Math.PI);
  const cL = Math.cos(phase);
  const cR = Math.cos(phase + Math.PI);

  // Pantulan naik-turun pinggul 2x per siklus langkah + napas halus saat diam
  const bounce = w * Math.abs(Math.cos(phase)) * (isRunning ? 0.055 : 0.032);
  const breathe = (1 - w) * Math.sin(time * 2.2) * 0.008;
  rig.pelvisPivot.position.y = 0.88 + bounce + breathe;

  // Rotasi pinggul & bahu berlawanan arah + body banking miring halus saat belok (ala GTA V!)
  const lean = THREE.MathUtils.clamp(turnLean, -1, 1);
  rig.pelvisPivot.rotation.y = sL * 0.055 * w;
  rig.spinePivot.rotation.y = -sL * 0.095 * w + lean * 0.14 * w;
  rig.spinePivot.rotation.x = (isRunning ? 0.16 : 0.05) * w;
  rig.spinePivot.rotation.z = -lean * 0.13 * w;

  // Ayunan Paha & Tekukan Lutut Realistis (lutut selalu menekuk ke belakang +X positif di koordinat lokal)
  rig.legL.hipPivot.rotation.set(-sL * strideAmp * w, 0, 0.02);
  const kneeBendL = Math.max(0.04, -cL * (isRunning ? 1.15 : 0.76)) * w + 0.04;
  rig.legL.kneePivot.rotation.set(kneeBendL, 0, 0);
  rig.legL.anklePivot.rotation.set(-kneeBendL * 0.35 + sL * 0.18 * w, 0, 0);

  rig.legR.hipPivot.rotation.set(-sR * strideAmp * w, 0, -0.02);
  const kneeBendR = Math.max(0.04, -cR * (isRunning ? 1.15 : 0.76)) * w + 0.04;
  rig.legR.kneePivot.rotation.set(kneeBendR, 0, 0);
  rig.legR.anklePivot.rotation.set(-kneeBendR * 0.35 + sR * 0.18 * w, 0, 0);

  // Ayunan Tangan & Siku (atau Gestur Mengobrol / Memegang Senter!)
  if (isTalking && w < 0.1) {
    rig.headPivot.rotation.y = Math.sin(time * 1.9) * 0.16;
    rig.headPivot.rotation.x = Math.sin(time * 3.4) * 0.07;

    rig.armL.shoulderPivot.rotation.set(-0.35 + Math.sin(time * 3.1) * 0.18, 0, 0.12);
    rig.armL.elbowPivot.rotation.set(-0.85 + Math.cos(time * 3.6) * 0.22, 0, 0);

    rig.armR.shoulderPivot.rotation.set(-0.25 + Math.cos(time * 2.7) * 0.14, 0, -0.1);
    rig.armR.elbowPivot.rotation.set(-0.65 + Math.sin(time * 2.9) * 0.18, 0, 0);
  } else {
    // Kepala menoleh lebih dulu ke arah belokan sebelum badan selesai berputar (natural look-ahead ala GTA V!)
    rig.headPivot.rotation.y = lean * 0.38 * w + (1 - w) * Math.sin(time * 0.9) * 0.11;
    rig.headPivot.rotation.x = 0;

    rig.armL.shoulderPivot.rotation.set(-sR * armAmp * w, 0, 0.07);
    const elbowFlexL = -(0.16 + Math.max(0, sR) * (isRunning ? 0.75 : 0.38) * w);
    rig.armL.elbowPivot.rotation.set(elbowFlexL, 0, 0);

    if (holdingFlashlight) {
      // Tangan kanan terangkat mengarahkan senter ke depan
      rig.armR.shoulderPivot.rotation.set(-0.55, 0.08, -0.06);
      rig.armR.elbowPivot.rotation.set(-0.78, 0, 0);
    } else {
      rig.armR.shoulderPivot.rotation.set(-sL * armAmp * w, 0, -0.07);
      const elbowFlexR = -(0.16 + Math.max(0, sL) * (isRunning ? 0.75 : 0.38) * w);
      rig.armR.elbowPivot.rotation.set(elbowFlexR, 0, 0);
    }
  }
}
