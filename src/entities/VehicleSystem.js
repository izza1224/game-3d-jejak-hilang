import * as THREE from 'three';
import { STORY_LANDMARKS } from '../data/osmMapData.js';
import {
  getSignboardTexture,
  createContactShadowMesh,
  createVolumetricBeamMaterial
} from '../world/ProceduralTextures.js';
import { createArticulatedHuman, animateArticulatedHuman } from './HumanoidBuilder.js';
import { loadCustomCarClone } from './CustomCarLoader.js';

// Model 3D High-Poly Realistis berdasarkan referensi asli:
// 1. MOTOR BEBEK UNDERBONE (Gaya Honda Supra X 125 — 17-inch Torus Tires, Velg Bintang 5-Palang, Cakram Rem,
//    Setang & Garpu Depan Terpisah yang Berbelok Nyata, Knalpot Chrome Upswept, Jok Melengkung, & Pengendara Bersendi!)
// 2. MOBIL SEDAN KLASIK (Gaya Toyota Corolla AE92 Twincam — Bodi Aero-Wedge Beveled Clearcoat Reflektif,
//    4 Roda Torus Terpisah dengan Kemudi Roda Depan Kiri/Kanan Nyata, Kaca Gelap Reflektif, Spion, & Volumetric Headlights!)

function buildMotorAlloyWheel(radius = 0.235, tube = 0.056) {
  const wheelRoot = new THREE.Group();

  // Ban karet profil bundar halus (TorusGeometry)
  const tireMat = new THREE.MeshStandardMaterial({ color: '#17191c', roughness: 0.82, metalness: 0.05 });
  const tire = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 14, 28), tireMat);
  tire.rotation.y = Math.PI / 2;
  tire.castShadow = true;
  wheelRoot.add(tire);

  // Velg Alloy Bintang 5-Palang Metalik Terang (putaran roda terlihat jelas & nyata!)
  const alloyMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.28, metalness: 0.8 });
  const silverMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.2, metalness: 0.9 });

  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.032, 0.018, 10, 24), alloyMat);
  rimRing.rotation.y = Math.PI / 2;
  wheelRoot.add(rimRing);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 14), silverMat);
  hub.rotation.z = Math.PI / 2;
  wheelRoot.add(hub);

  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.028, radius - 0.05, 0.032), alloyMat);
    spoke.position.set(0, Math.cos(angle) * (radius * 0.45), Math.sin(angle) * (radius * 0.45));
    spoke.rotation.x = -angle;
    wheelRoot.add(spoke);
  }

  // Piringan Cakram Rem (Brake Disc)
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.008, 18), silverMat);
  disc.rotation.z = Math.PI / 2;
  disc.position.x = 0.048;
  wheelRoot.add(disc);

  return wheelRoot;
}

function buildCarAlloyWheel(radius = 0.265, tube = 0.088) {
  const wheelRoot = new THREE.Group();

  const tireMat = new THREE.MeshStandardMaterial({ color: '#16181c', roughness: 0.82 });
  const tire = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 14, 26), tireMat);
  tire.rotation.y = Math.PI / 2;
  tire.castShadow = true;
  wheelRoot.add(tire);

  const alloyMat = new THREE.MeshStandardMaterial({ color: '#d1d5db', roughness: 0.26, metalness: 0.82 });
  const darkHubMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.6 });

  const discBack = new THREE.Mesh(new THREE.CylinderGeometry(radius - 0.035, radius - 0.035, 0.14, 20), darkHubMat);
  discBack.rotation.z = Math.PI / 2;
  wheelRoot.add(discBack);

  const outerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.17, 14), alloyMat);
  outerCap.rotation.z = Math.PI / 2;
  wheelRoot.add(outerCap);

  // 6-Spoke Alloy Rim
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.165, radius - 0.05, 0.038), alloyMat);
    spoke.position.set(0, Math.cos(a) * (radius * 0.44), Math.sin(a) * (radius * 0.44));
    spoke.rotation.x = -a;
    wheelRoot.add(spoke);
  }

  return wheelRoot;
}

export class VehicleSystem {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;

    this.motor = this._createHighPolyMotorcycle();
    this.car = this._createHighPolySedan();

    this.resetVehiclesToGarage();
  }

  resetVehiclesToGarage() {
    const gm = STORY_LANDMARKS.garasi_paman.parkMotor;
    const gc = STORY_LANDMARKS.garasi_paman.parkCar;

    this.motor.x = gm.x;
    this.motor.z = gm.z;
    this.motor.heading = gm.heading;
    this.motor.speed = 0;
    this.motor.steerVisual = 0;
    this.motor.fuel = 92;
    this.motor.headlightOn = true;

    this.car.x = gc.x;
    this.car.z = gc.z;
    this.car.heading = gc.heading;
    this.car.speed = 0;
    this.car.steerVisual = 0;
    this.car.fuel = 58;
    this.car.headlightOn = true;

    this._syncMeshes();
  }

  getVehicle(type) {
    return type === 'car' ? this.car : this.motor;
  }

  setOccupied(type, occupied) {
    this.motor.riderRig.root.visible = type === 'motor' && occupied;
    const motorLightActive = this.motor.headlightOn && type === 'motor' && occupied;
    this.motor.headLight.intensity = motorLightActive ? 42 : 0;
    this.motor.volumetricBeam.visible = motorLightActive;

    const carLightActive = this.car.headlightOn && type === 'car' && occupied;
    this.car.headLight.intensity = carLightActive ? 54 : 0;
    this.car.volumetricBeamL.visible = carLightActive;
    this.car.volumetricBeamR.visible = carLightActive;
  }

  toggleHeadlights(type) {
    const v = this.getVehicle(type);
    v.headlightOn = !v.headlightOn;
    if (type === 'motor') {
      v.headLight.intensity = v.headlightOn ? 42 : 0;
      v.volumetricBeam.visible = v.headlightOn;
      v.lampMat.emissiveIntensity = v.headlightOn ? 2.2 : 0.1;
    } else {
      v.headLight.intensity = v.headlightOn ? 54 : 0;
      v.volumetricBeamL.visible = v.headlightOn;
      v.volumetricBeamR.visible = v.headlightOn;
      v.lampMat.emissiveIntensity = v.headlightOn ? 2.4 : 0.1;
    }
    return v.headlightOn;
  }

  refuelAll() {
    this.motor.fuel = 100;
    this.car.fuel = 100;
  }

  serialize() {
    return {
      motor: {
        x: this.motor.x,
        z: this.motor.z,
        heading: this.motor.heading,
        fuel: this.motor.fuel,
        headlightOn: this.motor.headlightOn
      },
      car: {
        x: this.car.x,
        z: this.car.z,
        heading: this.car.heading,
        fuel: this.car.fuel,
        headlightOn: this.car.headlightOn
      }
    };
  }

  deserialize(data) {
    if (!data) return;
    if (data.motor) {
      Object.assign(this.motor, data.motor);
      this.motor.speed = 0;
    }
    if (data.car) {
      Object.assign(this.car, data.car);
      this.car.speed = 0;
    }
    this._syncMeshes();
  }

  updateDriving(type, input, dt) {
    const v = this.getVehicle(type);
    const isCar = type === 'car';

    const maxForward = isCar ? 17.5 : 14.8;
    const maxReverse = isCar ? -6.2 : -3.6;
    const accel = isCar ? 11.2 : 13.2;
    const brakePower = isCar ? 22.0 : 24.0;
    const drag = isCar ? 3.4 : 4.0;

    let portalBlocked = false;
    let solidHit = false;
    const hasFuel = v.fuel > 0.2;

    if (input.emergencyBrake) {
      v.speed = THREE.MathUtils.lerp(v.speed, 0, Math.min(1, dt * 11));
    } else if (input.throttle > 0 && hasFuel) {
      if (v.speed < 0) v.speed = Math.min(0, v.speed + brakePower * dt);
      else v.speed = Math.min(maxForward, v.speed + accel * input.throttle * dt);
    } else if (input.brake > 0) {
      if (v.speed > 0.3) v.speed = Math.max(0, v.speed - brakePower * input.brake * dt);
      else if (hasFuel) v.speed = Math.max(maxReverse, v.speed - accel * 0.65 * input.brake * dt);
    } else {
      if (Math.abs(v.speed) < 0.15) v.speed = 0;
      else v.speed -= Math.sign(v.speed) * drag * dt;
    }

    if (Math.abs(v.speed) > 0.5 && hasFuel) {
      const burnRate = isCar ? 0.22 : 0.12;
      v.fuel = Math.max(0, v.fuel - burnRate * (Math.abs(v.speed) / maxForward) * dt);
    }

    // Fisika belok natural (Bicycle/Ackermann Model): sudut belok lembut + sensitivitas kecepatan + self-centering!
    const absSpd = Math.abs(v.speed);
    const speedNorm = Math.min(1, absSpd / maxForward);
    // Di kecepatan tinggi sudut belok otomatis lebih halus agar stabil & tidak banting setir mendadak
    const maxSteerRad = isCar
      ? THREE.MathUtils.lerp(0.5, 0.21, speedNorm * 0.85)
      : THREE.MathUtils.lerp(0.46, 0.19, speedNorm * 0.85);
    const targetSteerAngle = input.steer * maxSteerRad;
    const steerLerpRate = Math.abs(input.steer) > 0.05 ? (isCar ? 6.5 : 8.0) : (isCar ? 8.5 : 10.0);
    v.steerVisual = THREE.MathUtils.lerp(v.steerVisual || 0, targetSteerAngle, Math.min(1, dt * steerLerpRate));

    // Rumus belok kinematik asli: angularVel = (v / wheelbase) * tan(steerAngle)
    const wheelbase = isCar ? 2.72 : 1.48;
    const angularVel = (v.speed / wheelbase) * Math.tan(v.steerVisual);
    v.heading += angularVel * dt;

    // Sudut visual roda depan / setang dibuat ekspresif (hingga ~35°) agar belokan ban terlihat nyata & jelas saat berkendara maupun parkir!
    const visualWheelSteer = THREE.MathUtils.clamp(v.steerVisual * 1.4, -0.62, 0.62);

    if (!isCar) {
      // Motor miring natural sebanding gaya sentrifugal belokan (angularVel * speed)
      const targetLean = THREE.MathUtils.clamp(-angularVel * Math.min(absSpd, 12) * 0.028, -0.34, 0.34);
      v.lean = THREE.MathUtils.lerp(v.lean || 0, targetLean, Math.min(1, dt * 7.5));
      v.frontSteerPivot.rotation.y = visualWheelSteer;
      animateArticulatedHuman(v.riderRig, {
        isSittingMotor: true,
        steerAngle: visualWheelSteer * 1.05
      });
    } else {
      // Mobil: roda depan belok realistis + body roll halus saat tikungan + suspensi pitch saat gas/rem!
      v.steerKnuckleL.rotation.y = visualWheelSteer;
      v.steerKnuckleR.rotation.y = visualWheelSteer;
      const targetRoll = THREE.MathUtils.clamp(angularVel * Math.min(absSpd, 14) * 0.0055, -0.065, 0.065);
      v.bodyRoll = THREE.MathUtils.lerp(v.bodyRoll || 0, targetRoll, Math.min(1, dt * 7));
      const targetPitch = input.emergencyBrake || (input.brake > 0 && v.speed > 1.5)
        ? 0.028
        : input.throttle > 0 && v.speed >= 0
          ? -0.018
          : 0;
      v.bodyPitch = THREE.MathUtils.lerp(v.bodyPitch || 0, targetPitch, Math.min(1, dt * 6));
    }

    const forwardX = Math.sin(v.heading);
    const forwardZ = Math.cos(v.heading);
    const nextX = v.x + forwardX * v.speed * dt;
    const nextZ = v.z + forwardZ * v.speed * dt;

    const col = this.world.resolveCircleCollision(nextX, nextZ, v.radius, isCar, type);
    v.x = col.x;
    v.z = col.z;

    if (col.hitPortal) {
      portalBlocked = true;
      v.speed *= -0.22;
    } else if (col.hitSolid) {
      if (Math.abs(v.speed) > 2.2) solidHit = true;
      v.speed *= 0.22;
    }

    v.brakeMat.emissiveIntensity = input.brake > 0 || input.emergencyBrake ? 2.6 : 0.45;

    // Putaran ban nyata sesuai radius roda!
    const wheelRadius = v.wheelRadius || (isCar ? 0.34 : 0.29);
    const spinDelta = (v.speed * dt) / wheelRadius;
    for (const w of v.spinWheels) {
      w.rotation.x += spinDelta;
    }

    this._syncMeshes();

    return {
      speedKmh: Math.round(Math.abs(v.speed) * 3.6),
      fuel: Math.round(v.fuel),
      outOfFuel: !hasFuel,
      portalBlocked,
      solidHit
    };
  }

  _syncMeshes() {
    this.motor.group.position.set(this.motor.x, 0, this.motor.z);
    this.motor.group.rotation.set(0, this.motor.heading, 0);
    this.motor.tiltNode.rotation.z = this.motor.lean || 0;

    this.car.group.position.set(this.car.x, 0, this.car.z);
    this.car.group.rotation.set(this.car.bodyPitch || 0, this.car.heading, this.car.bodyRoll || 0, 'YXZ');
  }

  // ================= 1. HIGH-POLY MOTOR BEBEK UNDERBONE (GAYA SUPRA X 125) =================
  _createHighPolyMotorcycle() {
    const group = new THREE.Group();
    group.add(createContactShadowMesh(1.05, 2.25, 0.55));

    const tiltNode = new THREE.Group();
    group.add(tiltNode);

    const fairingMat = new THREE.MeshPhysicalMaterial({
      color: '#b91c1c', // Merah marun sporty khas motor bebek referensi + aksen hitam
      roughness: 0.22,
      metalness: 0.25,
      clearcoat: 0.85,
      clearcoatRoughness: 0.15
    });
    const trimBlackMat = new THREE.MeshStandardMaterial({ color: '#181a1f', roughness: 0.62 });
    const seatLeatherMat = new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.48 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.16, metalness: 0.92 });
    const engineMetalMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.45, metalness: 0.72 });

    // Bodi Samping Underbone Melengkung Halus (ExtrudeGeometry Beveled!)
    const frameShape = new THREE.Shape();
    frameShape.moveTo(-0.78, 0.66); // Buntut belakang lancip
    frameShape.quadraticCurveTo(-0.42, 0.76, -0.06, 0.64); // Bawah jok
    frameShape.quadraticCurveTo(0.14, 0.44, 0.28, 0.46); // Step-through dek tengah
    frameShape.quadraticCurveTo(0.42, 0.68, 0.48, 0.92); // Leher sayap depan
    frameShape.quadraticCurveTo(0.56, 0.72, 0.42, 0.44); // Lengkungan sayap depan bawah
    frameShape.lineTo(0.12, 0.32); // Bawah mesin
    frameShape.lineTo(-0.34, 0.42);
    frameShape.quadraticCurveTo(-0.62, 0.56, -0.78, 0.66);

    const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.038,
      bevelSegments: 4,
      curveSegments: 16
    });
    frameGeo.translate(0, 0, -0.12);
    frameGeo.rotateY(-Math.PI / 2); // Arah +Z ke depan!
    const mainBody = new THREE.Mesh(frameGeo, fairingMat);
    mainBody.castShadow = true;
    tiltNode.add(mainBody);

    // Sayap Samping Kiri-Kanan Aerodinamis (Leg Shield)
    for (const sx of [-0.15, 0.15]) {
      const wing = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.42, 6, 12), fairingMat);
      wing.position.set(sx, 0.66, 0.39);
      wing.rotation.x = 0.35;
      wing.scale.set(0.55, 1, 1.35);
      wing.castShadow = true;
      tiltNode.add(wing);
    }

    // Jok Kulit Kontur Empuk (Sculpted Dual Seat)
    const seatShape = new THREE.Shape();
    seatShape.moveTo(-0.64, 0.74);
    seatShape.quadraticCurveTo(-0.32, 0.85, 0.04, 0.74);
    seatShape.quadraticCurveTo(0.12, 0.68, 0.04, 0.65);
    seatShape.lineTo(-0.64, 0.68);
    seatShape.closePath();
    const seatGeo = new THREE.ExtrudeGeometry(seatShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.035,
      bevelSegments: 4,
      curveSegments: 12
    });
    seatGeo.translate(0, 0, -0.11);
    seatGeo.rotateY(-Math.PI / 2);
    const seatMesh = new THREE.Mesh(seatGeo, seatLeatherMat);
    seatMesh.castShadow = true;
    tiltNode.add(seatMesh);

    // Blok Mesin Horizontal 125cc + Footstep Kiri-Kanan
    const engineCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.3, 14), engineMetalMat);
    engineCyl.rotation.z = Math.PI / 2;
    engineCyl.position.set(0, 0.34, 0.06);
    tiltNode.add(engineCyl);

    const footpegBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.56, 8), trimBlackMat);
    footpegBar.rotation.z = Math.PI / 2;
    footpegBar.position.set(0, 0.27, 0.05);
    tiltNode.add(footpegBar);

    // Swingarm Belakang + Dual Shockbreaker Ulir + Roda Belakang Terpisah!
    const rearWheel = buildMotorAlloyWheel(0.235, 0.058);
    rearWheel.position.set(0, 0.293, -0.61);
    tiltNode.add(rearWheel);

    for (const sx of [-0.11, 0.11]) {
      const swing = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.045, 0.48), engineMetalMat);
      swing.position.set(sx, 0.31, -0.38);
      tiltNode.add(swing);

      const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.34, 10), chromeMat);
      shock.position.set(sx, 0.48, -0.53);
      shock.rotation.x = 0.24;
      tiltNode.add(shock);
    }

    // Knalpot Upswept dengan Pelindung Panas Chrome di Sisi Kanan!
    const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.056, 0.62, 14), trimBlackMat);
    muffler.rotation.x = Math.PI / 2 - 0.22;
    muffler.position.set(-0.17, 0.37, -0.46);
    muffler.castShadow = true;
    tiltNode.add(muffler);

    const heatShield = new THREE.Mesh(new THREE.CylinderGeometry(0.059, 0.059, 0.4, 12, 1, false, 0, Math.PI), chromeMat);
    heatShield.rotation.x = Math.PI / 2 - 0.22;
    heatShield.rotation.z = -Math.PI / 2;
    heatShield.position.set(-0.175, 0.38, -0.46);
    tiltNode.add(heatShield);

    // Rak Besi & Box Kurir Ringkas di Belakang + Lampu Rem LED + Spakbor Belakang Plat H 17 RK
    const rearFender = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.04), trimBlackMat);
    rearFender.position.set(0, 0.52, -0.82);
    rearFender.rotation.x = 0.35;
    tiltNode.add(rearFender);

    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.09),
      new THREE.MeshStandardMaterial({ map: getSignboardTexture('H 17 RK', '', '#f8fafc', '#0f172a', '#0f172a') })
    );
    plate.position.set(0, 0.52, -0.85);
    plate.rotation.y = Math.PI;
    tiltNode.add(plate);

    const brakeMat = new THREE.MeshStandardMaterial({
      color: '#dc2626',
      emissive: new THREE.Color('#ff2e2e'),
      emissiveIntensity: 0.5
    });
    const tailLamp = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.1, 6, 10), brakeMat);
    tailLamp.rotation.z = Math.PI / 2;
    tailLamp.position.set(0, 0.71, -0.8);
    tiltNode.add(tailLamp);

    // Behel pegangan belakang
    const grabRail = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 8, 16, Math.PI), chromeMat);
    grabRail.rotation.x = Math.PI / 2;
    grabRail.position.set(0, 0.77, -0.66);
    tiltNode.add(grabRail);

    // === BAGIAN KEMUDI DEPAN TERPISAH (Setang + Garpu Teleskopik + Spakbor + Roda Depan Berputar!) ===
    const frontSteerPivot = new THREE.Group();
    frontSteerPivot.position.set(0, 0.293, 0.625); // Titik poros roda depan (wheelbase 1.235m!)
    tiltNode.add(frontSteerPivot);

    const frontWheel = buildMotorAlloyWheel(0.235, 0.055);
    frontSteerPivot.add(frontWheel);

    // Sepasang Garpu Teleskopik Chrome miring 24 derajat ke batok setang
    for (const sx of [-0.085, 0.085]) {
      const forkTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.76, 10), chromeMat);
      forkTube.position.set(sx, 0.34, -0.13);
      forkTube.rotation.x = 0.36;
      forkTube.castShadow = true;
      frontSteerPivot.add(forkTube);
    }

    // Spakbor Depan Melengkung Mengikuti Ban
    const fenderFront = new THREE.Mesh(
      new THREE.TorusGeometry(0.285, 0.048, 8, 16, Math.PI * 0.65),
      fairingMat
    );
    fenderFront.rotation.y = Math.PI / 2;
    fenderFront.rotation.z = 0.45;
    fenderFront.scale.set(1, 1, 1.5);
    frontSteerPivot.add(fenderFront);

    // Batok Kepala Setang + Grip Kiri/Kanan + Sepasang Kaca Spion + Lampu Kristal & Volumetric Beam!
    const headCowl = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), fairingMat);
    headCowl.position.set(0, 0.75, -0.25);
    headCowl.scale.set(1.25, 0.72, 1.05);
    headCowl.castShadow = true;
    frontSteerPivot.add(headCowl);

    for (const sx of [-1, 1]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.28, 8), trimBlackMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(sx * 0.22, 0.75, -0.26);
      frontSteerPivot.add(bar);

      // Tangkai & Daun Spion Motor
      const mirrorStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), chromeMat);
      mirrorStalk.position.set(sx * 0.22, 0.85, -0.25);
      mirrorStalk.rotation.z = -sx * 0.32;
      frontSteerPivot.add(mirrorStalk);

      const mirrorHead = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), trimBlackMat);
      mirrorHead.position.set(sx * 0.28, 0.93, -0.25);
      mirrorHead.scale.set(1.3, 0.75, 0.35);
      frontSteerPivot.add(mirrorHead);
    }

    const lampMat = new THREE.MeshStandardMaterial({
      color: '#fffbeb',
      emissive: new THREE.Color('#fde68a'),
      emissiveIntensity: 2.2,
      roughness: 0.15
    });
    const headLens = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), lampMat);
    headLens.position.set(0, 0.75, -0.13);
    headLens.scale.set(1.4, 0.75, 0.5);
    frontSteerPivot.add(headLens);

    // Sorot Lampu + Volumetric Cone Motor (selalu visible=true pada SpotLight, diatur lewat intensity!)
    const headLight = new THREE.SpotLight('#ffe7a3', 0, 44, Math.PI / 5.0, 0.48, 1.3);
    headLight.position.set(0, 0.75, -0.1);
    headLight.target.position.set(0, 0.05, 15);
    frontSteerPivot.add(headLight);
    frontSteerPivot.add(headLight.target);

    const beamGeo = new THREE.ConeGeometry(2.6, 13.5, 20, 1, true);
    beamGeo.translate(0, -6.75, 0);
    beamGeo.rotateX(-Math.PI / 2);
    const volumetricBeam = new THREE.Mesh(beamGeo, createVolumetricBeamMaterial('#ffe8a6', 0.18));
    volumetricBeam.position.set(0, 0.74, -0.08);
    volumetricBeam.rotation.x = 0.055;
    volumetricBeam.visible = false;
    frontSteerPivot.add(volumetricBeam);

    // Pengendara Raka Bersendi Lengkap Duduk Natural di Jok Motor!
    const riderRig = createArticulatedHuman({
      shirtColor: '#166534',
      pantsColor: '#1e293b',
      headgear: 'helmet',
      headgearColor: '#eab308',
      withShadow: false
    });
    riderRig.root.position.set(0, 0.03, -0.12);
    animateArticulatedHuman(riderRig, { isSittingMotor: true, steerAngle: 0 });
    riderRig.root.visible = false;
    tiltNode.add(riderRig.root);

    this.scene.add(group);

    return {
      type: 'motor',
      name: 'Motor Bebek Raka',
      plate: 'H 17 RK',
      group,
      tiltNode,
      frontSteerPivot,
      riderRig,
      headLight,
      volumetricBeam,
      lampMat,
      brakeMat,
      spinWheels: [frontWheel, rearWheel],
      radius: 0.66,
      x: 0,
      z: 0,
      heading: 0,
      speed: 0,
      lean: 0,
      steerVisual: 0,
      fuel: 92,
      headlightOn: true
    };
  }

  // ================= 2. HIGH-POLY MOBIL SEDAN KLASIK (GAYA COROLLA AE92 TWINCAM) =================
  _createHighPolySedan() {
    // Toyota Kijang Innova (reborn): 4,73 x 1,83 x 1,80 m
    const group = new THREE.Group();
    group.add(createContactShadowMesh(2.4, 5.2, 0.62));
    const visualBody = new THREE.Group();
    group.add(visualBody);

    const std = (color, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const paint = new THREE.MeshPhysicalMaterial({ color: '#e9ebee', roughness: 0.28, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 });
    const glass = new THREE.MeshPhysicalMaterial({ color: '#0b1118', roughness: 0.05, metalness: 0.4, clearcoat: 1 });
    const black = std('#14171b', 0.6);
    const chrome = std('#dfe4ea', 0.18, 0.95);

    const add = (geo, mat, x = 0, y = 0, z = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      visualBody.add(m);
      return m;
    };
    const box = (w, h, d, mat, x, y, z) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
    // Bagian atas bodi menyempit ke atap seperti mobil asli
    const taper = (x, y) => x * (1 - Math.max(0, y - 1.1) * 0.17);
    const side = (shape, width, mat, tapered) => {
      const geo = new THREE.ExtrudeGeometry(shape, { depth: width - 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 4, curveSegments: 20 });
      geo.translate(0, 0, -(width - 0.12) / 2);
      geo.rotateY(-Math.PI / 2);
      if (tapered) {
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) pos.setX(i, taper(pos.getX(i), pos.getY(i)));
        geo.computeVertexNormals();
      }
      add(geo, mat);
    };

    const body = new THREE.Shape();
    body.moveTo(-2.3, 0.36);
    body.lineTo(-2.35, 0.8);
    body.quadraticCurveTo(-2.35, 1.08, -2.22, 1.17);
    body.lineTo(1.38, 1.09);
    body.quadraticCurveTo(2.0, 1.03, 2.27, 0.86);
    body.quadraticCurveTo(2.38, 0.7, 2.32, 0.36);
    for (const z of [1.375, -1.375]) {
      body.lineTo(z + 0.44, 0.36);
      body.absarc(z, 0.36, 0.44, 0, Math.PI, false);
    }
    body.lineTo(-2.3, 0.36);
    side(body, 1.82, paint);

    const cabin = new THREE.Shape();
    cabin.moveTo(1.42, 1.08);
    cabin.quadraticCurveTo(0.95, 1.55, 0.48, 1.72);
    cabin.lineTo(-1.85, 1.74);
    cabin.lineTo(-2.25, 1.14);
    side(cabin, 1.72, glass, true);

    const roof = new THREE.Shape();
    roof.moveTo(0.62, 1.68);
    roof.quadraticCurveTo(0.1, 1.83, -0.8, 1.81);
    roof.lineTo(-1.92, 1.74);
    roof.lineTo(-1.85, 1.68);
    side(roof, 1.72, paint, true);

    for (const sx of [-1, 1]) {
      // Pilar B, C, dan sirip pilar D
      for (const [z, w] of [[-0.18, 0.09], [-1.18, 0.08], [-1.94, 0.3]]) {
        const pillar = box(0.035, 0.64, w, z === -0.18 ? black : paint, sx * taper(0.865, 1.42), 1.42, z);
        pillar.rotation.z = sx * 0.17;
      }
      box(0.03, 0.035, 3.1, chrome, sx * 0.875, 1.12, -0.5);
      box(0.08, 0.14, 1.85, black, sx * 0.88, 0.42, 0);
      box(0.16, 0.08, 0.1, black, sx * 0.94, 1.14, 1.15);
      box(0.2, 0.15, 0.24, paint, sx * 1.05, 1.2, 1.12);
      for (const z of [0.12, -0.88]) box(0.03, 0.045, 0.18, chrome, sx * 0.915, 0.98, z);
      for (const z of [1.375, -1.375]) {
        const arch = add(new THREE.TorusGeometry(0.45, 0.035, 8, 24, Math.PI), black, sx * 0.9, 0.36, z);
        arch.rotation.y = Math.PI / 2;
      }
    }

    // Gril trapesium, logo, bumper, plat
    box(0.86, 0.3, 0.06, black, 0, 0.64, 2.36);
    for (const y of [0.56, 0.66, 0.76]) box(0.9 - (0.76 - y) * 0.9, 0.028, 0.03, chrome, 0, y, 2.4);
    add(new THREE.TorusGeometry(0.065, 0.014, 8, 20), chrome, 0, 0.86, 2.36).scale.set(1.35, 1, 1);
    box(1.5, 0.14, 0.1, black, 0, 0.43, 2.34);
    box(1.72, 0.18, 0.1, black, 0, 0.45, -2.37);
    box(1.0, 0.04, 0.04, chrome, 0, 0.99, -2.4);
    const plateMat = new THREE.MeshStandardMaterial({ map: getSignboardTexture('H 1998 HN', '', '#0f172a', '#f8fafc', '#cbd5e1') });
    add(new THREE.PlaneGeometry(0.46, 0.14), plateMat, 0, 0.44, 2.41);
    add(new THREE.PlaneGeometry(0.46, 0.14), plateMat, 0, 0.76, -2.42).rotation.y = Math.PI;

    const lampMat = new THREE.MeshStandardMaterial({ color: '#fffbeb', emissive: '#fde68a', emissiveIntensity: 2.4, roughness: 0.12 });
    const brakeMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', emissive: '#ef4444', emissiveIntensity: 0.5, roughness: 0.2 });
    for (const sx of [-1, 1]) {
      const hl = box(0.42, 0.14, 0.14, lampMat, sx * 0.65, 0.81, 2.27);
      hl.rotation.set(0, sx * 0.28, sx * 0.14);
      box(0.22, 0.24, 0.08, black, sx * 0.68, 0.53, 2.35);
      box(0.3, 0.17, 0.08, brakeMat, sx * 0.69, 1.06, -2.38);
      box(0.08, 0.17, 0.3, brakeMat, sx * 0.875, 1.06, -2.22);
    }

    // Roda terpisah: depan bisa belok, keempatnya berputar
    const knuckle = (x) => {
      const g = new THREE.Group();
      g.position.set(x, 0.355, 1.375);
      visualBody.add(g);
      return g;
    };
    const steerKnuckleL = knuckle(0.82);
    const steerKnuckleR = knuckle(-0.82);
    const wheelFL = buildCarAlloyWheel();
    const wheelFR = buildCarAlloyWheel();
    steerKnuckleL.add(wheelFL);
    steerKnuckleR.add(wheelFR);
    const [wheelRL, wheelRR] = [0.82, -0.82].map((x) => {
      const w = buildCarAlloyWheel();
      w.position.set(x, 0.355, -1.375);
      visualBody.add(w);
      return w;
    });

    // Satu SpotLight Lebar Hemat GPU + Sepasang Volumetric Light Cones Kiri & Kanan!
    const headLight = new THREE.SpotLight('#fff1bd', 0, 54, Math.PI / 3.8, 0.5, 1.25);
    headLight.position.set(0, 0.72, 2.42);
    headLight.target.position.set(0, 0.1, 20);
    group.add(headLight);
    group.add(headLight.target);

    const carBeamGeo = new THREE.ConeGeometry(2.8, 15.0, 20, 1, true);
    carBeamGeo.translate(0, -7.5, 0);
    carBeamGeo.rotateX(-Math.PI / 2);
    const carBeamMat = createVolumetricBeamMaterial('#fff1bd', 0.16);

    const volumetricBeamL = new THREE.Mesh(carBeamGeo, carBeamMat);
    volumetricBeamL.position.set(0.58, 0.81, 2.4);
    volumetricBeamL.rotation.x = 0.045;
    volumetricBeamL.visible = false;
    group.add(volumetricBeamL);

    const volumetricBeamR = new THREE.Mesh(carBeamGeo, carBeamMat);
    volumetricBeamR.position.set(-0.58, 0.81, 2.4);
    volumetricBeamR.rotation.x = 0.045;
    volumetricBeamR.visible = false;
    group.add(volumetricBeamR);

    this.scene.add(group);

    const carObj = {
      type: 'car',
      name: 'Toyota Kijang Innova Raka',
      plate: 'H 1998 HN',
      group,
      steerKnuckleL,
      steerKnuckleR,
      headLight,
      volumetricBeamL,
      volumetricBeamR,
      lampMat,
      brakeMat,
      spinWheels: [wheelFL, wheelFR, wheelRL, wheelRR],
      wheelRadius: 0.35,
      radius: 1.44,
      x: 0,
      z: 0,
      heading: 0,
      speed: 0,
      steerVisual: 0,
      fuel: 58,
      headlightOn: true
    };

    // Otomatis upgrade bodi & 4 roda bergerak mobil Raka ke model 3D Toyota Innova Reborn asli!
    loadCustomCarClone('innova').then((loaded) => {
      if (!loaded || !loaded.mesh) return;
      visualBody.clear();
      visualBody.add(loaded.mesh);
      if (loaded.spinWheels && loaded.spinWheels.length > 0) {
        carObj.spinWheels = loaded.spinWheels;
      }
      if (loaded.steerKnuckles && loaded.steerKnuckles.length >= 2) {
        carObj.steerKnuckleL = loaded.steerKnuckles[0];
        carObj.steerKnuckleR = loaded.steerKnuckles[1];
      }
      if (loaded.wheelRadius) {
        carObj.wheelRadius = loaded.wheelRadius;
      }
    });

    return carObj;
  }
}
