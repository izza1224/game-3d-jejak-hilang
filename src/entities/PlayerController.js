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
    this.z = 48.0;
    this.yaw = Math.PI / 2;
    this.pitch = 0;
    this.radius = 0.42;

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
    this.pitch = THREE.MathUtils.clamp(this.pitch - dPitch, -0.85, 0.85);
  }

  updateOnFoot(input, dt, firstPerson = false, elapsedSec = 0) {
    if (Math.abs(input.turnKey) > 0.01) {
      this.yaw -= input.turnKey * 2.15 * dt;
    }

    const forwardX = Math.sin(this.yaw);
    const forwardZ = Math.cos(this.yaw);
    const rightX = -Math.cos(this.yaw);
    const rightZ = Math.sin(this.yaw);

    let moveX = forwardX * input.moveForward + rightX * input.moveStrafe;
    let moveZ = forwardZ * input.moveForward + rightZ * input.moveStrafe;
    const len = Math.hypot(moveX, moveZ);
    if (len > 1) {
      moveX /= len;
      moveZ /= len;
    }

    const speed = input.sprint ? 6.2 : 4.1;
    this.isWalking = len > 0.08;
    this.walkBlend = THREE.MathUtils.lerp(this.walkBlend, this.isWalking ? 1 : 0, Math.min(1, dt * 10));

    const nextX = this.x + moveX * speed * dt;
    const nextZ = this.z + moveZ * speed * dt;
    const col = this.world.resolveCircleCollision(nextX, nextZ, this.radius, false);
    this.x = col.x;
    this.z = col.z;

    if (this.isWalking) {
      this.walkBobPhase += dt * (input.sprint ? 12.5 : 8.5);
    }

    // Animasi sendi tubuh natural (lutut, siku, bahu, pinggul)
    animateArticulatedHuman(this.rig, {
      phase: this.walkBobPhase,
      walkAmount: this.walkBlend,
      isRunning: input.sprint && this.isWalking,
      holdingFlashlight: this.flashlightOn,
      time: elapsedSec
    });

    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;
    this.group.visible = !firstPerson;

    const eyeY = 1.62 + (this.isWalking ? Math.sin(this.walkBobPhase * 2) * 0.032 : 0);
    const lookDirX = Math.sin(this.yaw) * Math.cos(this.pitch);
    const lookDirY = Math.sin(this.pitch);
    const lookDirZ = Math.cos(this.yaw) * Math.cos(this.pitch);

    const torchX = this.x + rightX * 0.22 + forwardX * 0.28;
    const torchY = eyeY - 0.24;
    const torchZ = this.z + rightZ * 0.22 + forwardZ * 0.28;

    this.flashlight.position.set(torchX, torchY, torchZ);
    this.flashlight.target.position.set(
      torchX + lookDirX * 14,
      torchY + lookDirY * 14,
      torchZ + lookDirZ * 14
    );

    if (this.flashlightBeam.visible) {
      this.flashlightBeam.position.set(torchX, torchY, torchZ);
      this.flashlightBeam.lookAt(
        torchX + lookDirX * 14,
        torchY + lookDirY * 14,
        torchZ + lookDirZ * 14
      );
    }

    return { eyeY, lookDirX, lookDirY, lookDirZ };
  }

  serialize() {
    return {
      x: this.x,
      z: this.z,
      yaw: this.yaw,
      pitch: this.pitch,
      flashlightOn: this.flashlightOn
    };
  }

  deserialize(data) {
    if (!data) return;
    this.x = data.x ?? this.x;
    this.z = data.z ?? this.z;
    this.yaw = data.yaw ?? this.yaw;
    this.pitch = data.pitch ?? 0;
    this.setFlashlight(Boolean(data.flashlightOn));
    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;
  }
}
