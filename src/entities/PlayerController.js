import * as THREE from 'three';
import { createVolumetricBeamMaterial } from '../world/ProceduralTextures.js';
import { createArticulatedHuman, animateArticulatedHuman } from './HumanoidBuilder.js';

// Karakter Raka dengan model manusia bersendi lengkap (bahu, siku, pinggul, lutut, pergelangan kaki),
// bayangan kontak lembut di tanah, serta senter 3D dengan sorot cahaya volumetrik!

export class PlayerController {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;

    this.x = 6.2;
    this.z = 50.8;
    this.yaw = Math.PI / 2;       // Arah kamera orbit (bebas 360° seperti GTA V)
    this.facingYaw = Math.PI / 2; // Arah hadap tubuh karakter sebenarnya
    this.pitch = 0;
    this.radius = 0.42;

    this.velX = 0;
    this.velZ = 0;
    this.turnLean = 0;

    this.flashlightOn = false;
    this.walkBobPhase = 0;
    this.walkBlend = 0;
    this.isWalking = false;

    this._buildCharacterRig();
    this._buildFlashlight();
  }

  _buildCharacterRig() {
    this.rig = createArticulatedHuman({
      shirtColor: '#3f4247',
      jacketColor: '#5a5fae',
      pantsColor: '#23282b',
      shoeColor: '#b8912f',
      cargo: true,
      skinColor: '#d9a47c',
      hairColor: '#171717',
      headgear: 'hair',
      withShadow: true
    });
    this.group = this.rig.root;

    // Senter 3D di genggaman tangan kanan Raka
    const torchBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.02, 0.18, 10),
      new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.7, roughness: 0.3 })
    );
    torchBody.rotation.x = Math.PI / 2;
    torchBody.position.set(0, -0.02, 0.06);
    this.rig.armR.hand.add(torchBody);
    this.torchMesh = torchBody;
    this.torchMesh.visible = false;

    this.scene.add(this.group);
  }

  _buildFlashlight() {
    // Selalu visible=true, dikendalikan lewat intensity agar 0 shader recompile!
    this.flashlight = new THREE.SpotLight('#fff6d6', 0, 32, Math.PI / 5.2, 0.5, 1.35);
    this.scene.add(this.flashlight);
    this.scene.add(this.flashlight.target);

    const coneGeo = new THREE.ConeGeometry(2.1, 10.5, 18, 1, true);
    coneGeo.translate(0, -5.25, 0);
    coneGeo.rotateX(-Math.PI / 2);
    this.flashlightBeam = new THREE.Mesh(coneGeo, createVolumetricBeamMaterial('#fff6d6', 0.17));
    this.flashlightBeam.visible = false;
    this.scene.add(this.flashlightBeam);
  }

  setVisible(vis, firstPerson = false) {
    this.group.visible = vis && !firstPerson;
    const activeLight = vis && this.flashlightOn;
    this.flashlight.intensity = activeLight ? 34 : 0;
    this.flashlightBeam.visible = activeLight;
    this.torchMesh.visible = this.flashlightOn;
  }

  toggleFlashlight() {
    this.flashlightOn = !this.flashlightOn;
    this.flashlight.intensity = this.flashlightOn ? 34 : 0;
    this.flashlightBeam.visible = this.flashlightOn;
    this.torchMesh.visible = this.flashlightOn;
    return this.flashlightOn;
  }

  setFlashlight(on) {
    this.flashlightOn = on;
    this.flashlight.intensity = on ? 34 : 0;
    this.flashlightBeam.visible = on;
    this.torchMesh.visible = on;
  }

  lookDelta(dYaw, dPitch) {
    this.yaw -= dYaw;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dPitch, -1.12, 0.85);
  }

  _shortestAngleDiff(from, to) {
    let diff = to - from;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
  }

  updateOnFoot(input, dt, firstPerson = false, elapsedSec = 0) {
    // Arah gerak selalu relatif terhadap kamera (ala GTA V: W maju, S putar balik, A/D belok natural ke kiri/kanan!)
    const camFwdX = Math.sin(this.yaw);
    const camFwdZ = Math.cos(this.yaw);
    const camRightX = -Math.cos(this.yaw);
    const camRightZ = Math.sin(this.yaw);

    let wishX = camFwdX * input.moveForward + camRightX * input.moveStrafe;
    let wishZ = camFwdZ * input.moveForward + camRightZ * input.moveStrafe;
    const wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 1) {
      wishX /= wishLen;
      wishZ /= wishLen;
    }

    const maxSpeed = input.sprint ? 6.0 : 3.95;
    let targetTurnLean = 0;

    if (firstPerson) {
      // First-Person: badan mengikuti arah pandang kamera langsung
      this.facingYaw = this.yaw;
      const targetVX = wishX * maxSpeed;
      const targetVZ = wishZ * maxSpeed;
      const accel = wishLen > 0.05 ? 12 : 14;
      this.velX = THREE.MathUtils.lerp(this.velX, targetVX, Math.min(1, dt * accel));
      this.velZ = THREE.MathUtils.lerp(this.velZ, targetVZ, Math.min(1, dt * accel));
    } else {
      // Third-Person ala GTA V: tubuh berputar mulus menghadap arah gerak + momentum + body leaning!
      let pivotFactor = 1.0;
      if (wishLen > 0.06) {
        const targetYaw = Math.atan2(wishX, wishZ);
        const angleDiff = this._shortestAngleDiff(this.facingYaw, targetYaw);
        const turnRate = input.sprint ? 10.5 : 8.8;
        const maxStep = turnRate * dt;
        const appliedTurn = THREE.MathUtils.clamp(angleDiff, -maxStep, maxStep);
        this.facingYaw += appliedTurn;

        // Miring halus ke arah belokan & kepala menoleh duluan (GTA V feel)
        targetTurnLean = THREE.MathUtils.clamp(angleDiff * 1.15, -1, 1);

        // Saat putar balik tajam (> 90°), kurangi sedikit kecepatan agar kaki memutar mantap tanpa meluncur!
        if (Math.abs(angleDiff) > 1.1) {
          pivotFactor = 0.48;
        } else if (Math.abs(angleDiff) > 0.45) {
          pivotFactor = 0.78;
        }

        // Kamera perlahan mengikuti ke belakang hanya saat jalan maju+belok (W+A / W+D), agar tekan A/D murni jalan lurus rapi ala GTA V!
        if (!input.isDraggingCamera && input.moveForward > 0.1 && Math.abs(input.moveStrafe) > 0.1) {
          const camDiff = this._shortestAngleDiff(this.yaw, this.facingYaw);
          this.yaw += THREE.MathUtils.clamp(camDiff, -1.15 * dt, 1.15 * dt);
        }
      }

      const desiredSpeed = wishLen > 0.06 ? maxSpeed * Math.min(1, wishLen) * pivotFactor : 0;
      const moveDirX = Math.sin(this.facingYaw);
      const moveDirZ = Math.cos(this.facingYaw);
      const targetVX = desiredSpeed > 0.01 ? moveDirX * desiredSpeed : 0;
      const targetVZ = desiredSpeed > 0.01 ? moveDirZ * desiredSpeed : 0;

      const accel = wishLen > 0.06 ? 10.5 : 13.5;
      this.velX = THREE.MathUtils.lerp(this.velX, targetVX, Math.min(1, dt * accel));
      this.velZ = THREE.MathUtils.lerp(this.velZ, targetVZ, Math.min(1, dt * accel));
    }

    this.turnLean = THREE.MathUtils.lerp(this.turnLean, targetTurnLean, Math.min(1, dt * 8.5));

    const prevX = this.x;
    const prevZ = this.z;
    const nextX = this.x + this.velX * dt;
    const nextZ = this.z + this.velZ * dt;
    const col = this.world.resolveCircleCollision(nextX, nextZ, this.radius, false);
    this.x = col.x;
    this.z = col.z;

    const actualSpeed = dt > 0.0001 ? Math.hypot(this.x - prevX, this.z - prevZ) / dt : 0;
    this.isWalking = actualSpeed > 0.22;
    const speedRatio = THREE.MathUtils.clamp(actualSpeed / 3.6, 0, 1);
    this.walkBlend = THREE.MathUtils.lerp(this.walkBlend, speedRatio, Math.min(1, dt * 11));

    // Kecepatan langkah sinkron tepat dengan kecepatan perpindahan di tanah (0 efek meluncur/ice-skating!)
    if (actualSpeed > 0.12) {
      this.walkBobPhase += actualSpeed * dt * 2.18;
    }

    // Animasi sendi tubuh natural ala GTA V (langkah, pinggul, leaning belokan, & head look-ahead)
    animateArticulatedHuman(this.rig, {
      phase: this.walkBobPhase,
      walkAmount: this.walkBlend,
      isRunning: input.sprint && actualSpeed > 4.2,
      turnLean: this.turnLean,
      holdingFlashlight: this.flashlightOn,
      time: elapsedSec
    });

    // Sesuaikan ketinggian kaki saat berjalan di atas lantai keramik Kios
    const floorY =
      this.x >= 8.8 && this.x <= 21.4 && this.z >= 45.6 && this.z <= 56.0
        ? 0.1
        : this.x >= 7.2 && this.x <= 8.8 && this.z >= 45.6 && this.z <= 56.0
          ? 0.05
          : 0;

    this.group.position.set(this.x, floorY, this.z);
    this.group.rotation.y = this.facingYaw;
    this.group.visible = !firstPerson;

    const eyeY = floorY + 1.62 + (this.isWalking ? Math.sin(this.walkBobPhase * 2) * 0.028 : 0);
    const activeYaw = firstPerson ? this.yaw : this.facingYaw;
    const bodyFwdX = Math.sin(activeYaw);
    const bodyFwdZ = Math.cos(activeYaw);
    const bodyRightX = -Math.cos(activeYaw);
    const bodyRightZ = Math.sin(activeYaw);

    const lookDirX = Math.sin(this.yaw) * Math.cos(this.pitch);
    const lookDirY = Math.sin(this.pitch);
    const lookDirZ = Math.cos(this.yaw) * Math.cos(this.pitch);

    const torchX = this.x + bodyRightX * 0.22 + bodyFwdX * 0.28;
    const torchY = eyeY - 0.24;
    const torchZ = this.z + bodyRightZ * 0.22 + bodyFwdZ * 0.28;

    this.flashlight.position.set(torchX, torchY, torchZ);
    this.flashlight.target.position.set(
      torchX + (firstPerson ? lookDirX : bodyFwdX) * 14,
      torchY + (firstPerson ? lookDirY : -0.06) * 14,
      torchZ + (firstPerson ? lookDirZ : bodyFwdZ) * 14
    );

    if (this.flashlightBeam.visible) {
      this.flashlightBeam.position.set(torchX, torchY, torchZ);
      this.flashlightBeam.lookAt(
        this.flashlight.target.position.x,
        this.flashlight.target.position.y,
        this.flashlight.target.position.z
      );
    }

    return { eyeY, lookDirX, lookDirY, lookDirZ, floorY };
  }

  serialize() {
    return {
      x: this.x,
      z: this.z,
      yaw: this.yaw,
      facingYaw: this.facingYaw,
      pitch: this.pitch,
      flashlightOn: this.flashlightOn
    };
  }

  deserialize(data) {
    if (!data) return;
    this.x = data.x ?? this.x;
    this.z = data.z ?? this.z;
    this.yaw = data.yaw ?? this.yaw;
    this.facingYaw = data.facingYaw ?? this.yaw;
    this.pitch = data.pitch ?? 0;
    this.velX = 0;
    this.velZ = 0;
    this.setFlashlight(Boolean(data.flashlightOn));
    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.facingYaw;
  }
}
