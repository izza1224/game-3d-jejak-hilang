import * as THREE from 'three';

// Mengelola Siklus Senja -> Malam, Environment Reflection Map (PMREM untuk refleksi lantai & bodi mobil),
// Soft Shadows beresolusi padat di sekitar pemain, Volumetric Streetlamp Beams,
// serta Pool 2 PointLight tanpa toggle .visible (0 shader recompile = 60 FPS mulus!).

const PHASE_KEYFRAMES = [
  {
    hour: 16.5,
    skyTop: '#5d93c4',
    skyMid: '#a9c6d8',
    skyHorizon: '#f6dfba',
    fogColor: '#d9d2bf',
    fogDensity: 0.0048,
    sunColor: '#ffd49a',
    sunIntensity: 3.0,
    hemiSky: '#dcebf7',
    hemiGround: '#7a6a52',
    hemiIntensity: 1.15,
    sunElevDeg: 28,
    sunAzimuthDeg: -105,
    nightFactor: 0.0
  },
  {
    hour: 17.85,
    skyTop: '#242b4a',
    skyMid: '#8a4654',
    skyHorizon: '#e07a48',
    fogColor: '#6d3e49',
    fogDensity: 0.0082,
    sunColor: '#ff7a45',
    sunIntensity: 1.05,
    hemiSky: '#b97178',
    hemiGround: '#32252b',
    hemiIntensity: 0.65,
    sunElevDeg: 5,
    sunAzimuthDeg: -95,
    nightFactor: 0.55
  },
  {
    hour: 19.3,
    skyTop: '#090d16',
    skyMid: '#141d2e',
    skyHorizon: '#1d293d',
    fogColor: '#101724',
    fogDensity: 0.0125,
    sunColor: '#5c78a8',
    sunIntensity: 0.3,
    hemiSky: '#243552',
    hemiGround: '#0d1017',
    hemiIntensity: 0.4,
    sunElevDeg: 38,
    sunAzimuthDeg: 55,
    nightFactor: 0.95
  },
  {
    hour: 23.0,
    skyTop: '#05070c',
    skyMid: '#0b111c',
    skyHorizon: '#131b29',
    fogColor: '#0b1019',
    fogDensity: 0.0155,
    sunColor: '#48608a',
    sunIntensity: 0.24,
    hemiSky: '#1c283e',
    hemiGround: '#080a0f',
    hemiIntensity: 0.32,
    sunElevDeg: 52,
    sunAzimuthDeg: 75,
    nightFactor: 1.0
  },
  {
    hour: 27.0,
    skyTop: '#04060a',
    skyMid: '#0a0f18',
    skyHorizon: '#141822',
    fogColor: '#0a0d14',
    fogDensity: 0.018,
    sunColor: '#3f5378',
    sunIntensity: 0.2,
    hemiSky: '#161f30',
    hemiGround: '#07080c',
    hemiIntensity: 0.28,
    sunElevDeg: 45,
    sunAzimuthDeg: 95,
    nightFactor: 1.0
  },
  {
    hour: 29.5,
    skyTop: '#2a4466',
    skyMid: '#7d6b7d',
    skyHorizon: '#f2b885',
    fogColor: '#9e8b8e',
    fogDensity: 0.007,
    sunColor: '#ffc996',
    sunIntensity: 1.45,
    hemiSky: '#d4c3cf',
    hemiGround: '#40393e',
    hemiIntensity: 0.8,
    sunElevDeg: 12,
    sunAzimuthDeg: 85,
    nightFactor: 0.22
  }
];

export class Atmosphere {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.currentHour = 16.5;
    this.targetHour = 16.5;
    this.horrorPulse = 0;
    this.powerOutage = false;

    this.fog = new THREE.FogExp2('#e8b37b', 0.0055);
    this.scene.fog = this.fog;

    this.hemiLight = new THREE.HemisphereLight('#ffe5c2', '#685242', 1.05);
    this.hemiLight.position.set(0, 50, 0);
    this.scene.add(this.hemiLight);

    // Soft Shadow Directional Light dengan frustum padat (42m) agar bayangan karakter & ban super lembut & tajam!
    this.sunLight = new THREE.DirectionalLight('#ffb76e', 2.4);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 1536;
    this.sunLight.shadow.mapSize.height = 1536;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 165;
    const d = 42;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.radius = 2.6;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Pool tetap 2 PointLight (selalu visible=true agar TIDAK memicu shader recompile!)
    this.lampPool = [
      new THREE.PointLight('#ffae4a', 0, 22, 1.5),
      new THREE.PointLight('#ffae4a', 0, 22, 1.5)
    ];
    for (const pl of this.lampPool) {
      pl.position.set(0, -20, 0);
      this.scene.add(pl);
    }

    this._buildSkyDome();
    this._initPMREMReflection();

    this.streetLamps = [];
    this.windowMaterials = [];
    this.sunsetShafts = [];
    this.nightFactor = 0;
    this._lastEnvBucket = -1;

    this._tmpC1 = new THREE.Color();
    this._tmpC2 = new THREE.Color();
    this.applyHour(16.5);
  }

  _buildSkyDome() {
    const geo = new THREE.SphereGeometry(280, 28, 18);
    this.skyUniforms = {
      topColor: { value: new THREE.Color('#4c7394') },
      midColor: { value: new THREE.Color('#e8a264') },
      horizonColor: { value: new THREE.Color('#ffd89c') },
      sunDir: { value: new THREE.Vector3(-0.9, 0.28, -0.25).normalize() },
      sunGlowStrength: { value: 1.0 }
    };

    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        uniform vec3 sunDir;
        uniform float sunGlowStrength;
        varying vec3 vWorldDir;

        void main() {
          float h = clamp(vWorldDir.y, 0.0, 1.0);
          vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.24, h));
          col = mix(col, topColor, smoothstep(0.22, 0.78, h));

          float sunAmt = max(dot(normalize(vWorldDir), normalize(sunDir)), 0.0);
          float halo = pow(sunAmt, 10.0) * 0.42 * sunGlowStrength;
          float disc = smoothstep(0.9962, 0.9992, sunAmt) * 0.95 * sunGlowStrength;
          col += vec3(1.0, 0.80, 0.50) * (halo + disc);

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    this.skyDome = new THREE.Mesh(geo, mat);
    this.scene.add(this.skyDome);
  }

  _initPMREMReflection() {
    if (!this.renderer) return;
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envScene = new THREE.Scene();
    this.envDome = new THREE.Mesh(
      new THREE.SphereGeometry(30, 16, 12),
      this.skyDome.material
    );
    this.envScene.add(this.envDome);

    // Pantulan tanah bawah agar bagian bawah mobil & lantai terlihat natural
    this.envFloor = new THREE.Mesh(
      new THREE.SphereGeometry(29, 12, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
      new THREE.MeshBasicMaterial({ color: '#3b332b', side: THREE.BackSide })
    );
    this.envScene.add(this.envFloor);
    this.envRT = null;
  }

  _refreshEnvironmentMapIfNeeded() {
    if (!this.pmrem) return;
    // Hanya update cubemap refleksi ketika fase berubah signifikan (4 tahap saja sepanjang game = 0 lag!)
    const bucket = Math.round(this.nightFactor * 4);
    if (bucket === this._lastEnvBucket) return;
    this._lastEnvBucket = bucket;

    this.envFloor.material.color.set(this.nightFactor > 0.5 ? '#0b1018' : '#4a3d31');
    const nextRT = this.pmrem.fromScene(this.envScene, 0.04);
    if (this.envRT) this.envRT.dispose();
    this.envRT = nextRT;
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = this.nightFactor > 0.5 ? 0.55 : 0.85;
  }

  registerNightElements(streetLamps, windowMaterials, sunsetShafts = []) {
    this.streetLamps = streetLamps;
    this.windowMaterials = windowMaterials;
    this.sunsetShafts = sunsetShafts;
    this._updateNightProps(0);
  }

  setTargetHour(hour) {
    this.targetHour = hour;
  }

  setImmediateHour(hour) {
    this.currentHour = hour;
    this.targetHour = hour;
    this.applyHour(hour);
  }

  triggerHorrorPulse(duration = 2.8) {
    this.horrorPulse = Math.max(this.horrorPulse, duration);
  }

  setPowerOutage(active) {
    this.powerOutage = Boolean(active);
  }

  setShadowQuality(high = true) {
    this.sunLight.castShadow = high;
  }

  getFormattedClock() {
    const wrapped = ((this.currentHour % 24) + 24) % 24;
    const hh = Math.floor(wrapped);
    const mm = Math.floor((wrapped - hh) * 60);
    const hhStr = String(hh).padStart(2, '0');
    const mmStr = String(mm).padStart(2, '0');

    let label = 'Senja';
    if (wrapped >= 15 && wrapped < 17.6) label = 'Senja';
    else if (wrapped >= 17.6 && wrapped < 18.7) label = 'Maghrib';
    else if (wrapped >= 18.7 && wrapped < 23.5) label = 'Malam';
    else if (wrapped >= 23.5 || wrapped < 4.5) label = 'Dini Hari';
    else label = 'Fajar';

    return { clock: `${hhStr}:${mmStr}`, label, isNight: this.nightFactor > 0.45 };
  }

  applyHour(hour, focusX = 0, focusZ = 0, elapsedSec = 0) {
    let k0 = PHASE_KEYFRAMES[0];
    let k1 = PHASE_KEYFRAMES[PHASE_KEYFRAMES.length - 1];
    let t = 0;

    if (hour <= k0.hour) {
      k1 = k0;
    } else if (hour >= k1.hour) {
      k0 = k1;
    } else {
      for (let i = 0; i < PHASE_KEYFRAMES.length - 1; i++) {
        if (hour >= PHASE_KEYFRAMES[i].hour && hour <= PHASE_KEYFRAMES[i + 1].hour) {
          k0 = PHASE_KEYFRAMES[i];
          k1 = PHASE_KEYFRAMES[i + 1];
          t = (hour - k0.hour) / (k1.hour - k0.hour);
          break;
        }
      }
    }

    const lerpColor = (hexA, hexB, alpha) => {
      this._tmpC1.set(hexA);
      this._tmpC2.set(hexB);
      return this._tmpC1.lerp(this._tmpC2, alpha).clone();
    };

    this.skyUniforms.topColor.value.copy(lerpColor(k0.skyTop, k1.skyTop, t));
    this.skyUniforms.midColor.value.copy(lerpColor(k0.skyMid, k1.skyMid, t));
    this.skyUniforms.horizonColor.value.copy(lerpColor(k0.skyHorizon, k1.skyHorizon, t));

    const fogCol = lerpColor(k0.fogColor, k1.fogColor, t);
    this.fog.color.copy(fogCol);
    const baseDensity = THREE.MathUtils.lerp(k0.fogDensity, k1.fogDensity, t);
    this.fog.density = baseDensity + (this.horrorPulse > 0 ? 0.008 : 0);

    this.sunLight.color.copy(lerpColor(k0.sunColor, k1.sunColor, t));
    this.sunLight.intensity = THREE.MathUtils.lerp(k0.sunIntensity, k1.sunIntensity, t);

    this.hemiLight.color.copy(lerpColor(k0.hemiSky, k1.hemiSky, t));
    this.hemiLight.groundColor.copy(lerpColor(k0.hemiGround, k1.hemiGround, t));
    this.hemiLight.intensity = THREE.MathUtils.lerp(k0.hemiIntensity, k1.hemiIntensity, t);

    const elev = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(k0.sunElevDeg, k1.sunElevDeg, t));
    const azim = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(k0.sunAzimuthDeg, k1.sunAzimuthDeg, t));
    const dirX = Math.cos(elev) * Math.cos(azim);
    const dirY = Math.sin(elev);
    const dirZ = Math.cos(elev) * Math.sin(azim);

    this.skyUniforms.sunDir.value.set(dirX, dirY, dirZ).normalize();
    this.nightFactor = THREE.MathUtils.lerp(k0.nightFactor, k1.nightFactor, t);
    this.skyUniforms.sunGlowStrength.value = Math.max(0.06, 1.0 - this.nightFactor * 0.92);

    this.sunLight.position.set(focusX + dirX * 75, Math.max(20, dirY * 75), focusZ + dirZ * 75);
    this.sunLight.target.position.set(focusX, 0, focusZ);
    this.skyDome.position.set(focusX, 0, focusZ);

    this._refreshEnvironmentMapIfNeeded();
    this._updateNightProps(elapsedSec, focusX, focusZ);
  }

  _updateNightProps(elapsedSec, focusX = 0, focusZ = 0) {
    const nf = this.nightFactor;
    const blackout = this.powerOutage;

    for (const mat of this.windowMaterials) {
      if (mat.userData.alwaysDark || blackout) {
        mat.emissiveIntensity = 0;
      } else {
        mat.emissiveIntensity = nf > 0.32 ? THREE.MathUtils.smoothstep(nf, 0.32, 0.82) * 0.95 : 0;
      }
    }

    // Berkas cahaya matahari senja (Volumetric Golden Rays) saat sore hari!
    const sunsetStrength = Math.max(0, 1.0 - nf * 1.65) * 0.16;
    for (const shaft of this.sunsetShafts) {
      shaft.visible = sunsetStrength > 0.01;
      if (shaft.visible) {
        shaft.material.uniforms.uOpacity.value = sunsetStrength;
      }
    }

    // Cari 2 lampu jalan terdekat untuk diisi oleh Pool 2 PointLight tanpa recompile shader!
    let best1 = null;
    let best2 = null;
    let d1 = Infinity;
    let d2 = Infinity;

    for (let i = 0; i < this.streetLamps.length; i++) {
      const lamp = this.streetLamps[i];
      let flicker = 1.0;
      if (lamp.flicker && nf > 0.4) {
        const wave = Math.sin(elapsedSec * 16.0 + i * 3.1) * Math.cos(elapsedSec * 7.1 + i);
        flicker = wave > 0.35 ? 0.12 : 1.0;
      }
      const glow = !blackout && nf > 0.25 ? THREE.MathUtils.smoothstep(nf, 0.25, 0.72) * flicker : 0;
      lamp.bulbMat.emissiveIntensity = glow * 2.2;
      lamp.glowVal = glow;

      // Sorot cahaya volumetrik lampu jalan di udara berkabut!
      if (lamp.volumetricCone) {
        lamp.volumetricCone.visible = glow > 0.04;
        if (lamp.volumetricCone.visible) {
          lamp.volumetricCone.material.uniforms.uOpacity.value = glow * 0.21;
        }
      }

      const dx = lamp.x - focusX;
      const dz = lamp.z - focusZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < d1) {
        d2 = d1;
        best2 = best1;
        d1 = dSq;
        best1 = lamp;
      } else if (dSq < d2) {
        d2 = dSq;
        best2 = lamp;
      }
    }

    const assignPool = (pl, lamp) => {
      if (lamp && lamp.glowVal > 0.02) {
        pl.position.set(lamp.lightX, 5.5, lamp.lightZ);
        pl.intensity = lamp.glowVal * 14.0;
      } else {
        pl.intensity = 0;
      }
    };
    assignPool(this.lampPool[0], best1);
    assignPool(this.lampPool[1], best2);
  }

  update(dt, focusX, focusZ, elapsedSec, ambientAdvanceRate = 0.012) {
    if (this.horrorPulse > 0) {
      this.horrorPulse = Math.max(0, this.horrorPulse - dt);
    }

    if (this.currentHour < this.targetHour) {
      const diff = this.targetHour - this.currentHour;
      const speed = Math.max(ambientAdvanceRate, diff * 0.35);
      this.currentHour = Math.min(this.targetHour, this.currentHour + speed * dt);
    } else if (this.currentHour > this.targetHour + 0.01) {
      this.currentHour = THREE.MathUtils.lerp(this.currentHour, this.targetHour, dt * 2.5);
    }

    this.applyHour(this.currentHour, focusX, focusZ, elapsedSec);
  }
}
