import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { getNearestRoadInfo } from './data/osmMapData.js';
import {
  STORY_STAGES,
  INITIAL_CHATS,
  INITIAL_NEWS,
  ENDINGS_DATA,
  NIGHT_CUSTOMERS_MAP
} from './data/storyScript.js';
import { Atmosphere } from './world/Atmosphere.js';
import { WorldBuilder } from './world/WorldBuilder.js';
import { VehicleSystem } from './entities/VehicleSystem.js';
import { PlayerController } from './entities/PlayerController.js';
import { NPCAndHorrorManager } from './entities/NPCAndHorrorManager.js';
import { AudioEngine } from './systems/AudioEngine.js';
import { SaveManager } from './systems/SaveManager.js';
import { MinimapRenderer } from './systems/MinimapRenderer.js';
import { BaksoShopSystem } from './systems/BaksoShopSystem.js';
import { HeldBowlView } from './entities/HeldBowlView.js';
import { UIManager } from './ui/UIManager.js';

class Garasi17Game {
  constructor() {
    this.container = document.getElementById('canvas-container');
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.qualityHD = true;
    this.bloomEnabled = false; // Bloom dimatikan dulu agar bebas silau & label/bahan terbaca tajam!
    // Render HD: pixel ratio hingga 2, antialias, SRGBColorSpace, ACES tone mapping (exposure 0.88), soft shadow 2K
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.88;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.08, 320);
    this.scene.add(this.camera);
    this.heldBowlView = new HeldBowlView(this.camera);
    this._raycaster = new THREE.Raycaster();
    this._rayCenter = new THREE.Vector2(0, 0);
    this.aimedGerobakStation = null;
    this._aimHighlightBox = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
      new THREE.LineBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.95 })
    );
    this._aimHighlightBox.visible = false;
    this.scene.add(this._aimHighlightBox);

    // Dunia 3D PBR, Refleksi Lingkungan PMREM, Cahaya Volumetrik, Kendaraan High-Poly, Warga, & Voice ID
    this.atmosphere = new Atmosphere(this.scene, this.renderer);
    this.world = new WorldBuilder(this.scene);
    const nightRefs = this.world.build();
    this.atmosphere.registerNightElements(
      nightRefs.streetLamps,
      nightRefs.windowMaterials,
      nightRefs.sunsetShafts
    );

    this.vehicles = new VehicleSystem(this.scene, this.world);
    this.player = new PlayerController(this.scene, this.world);
    this.npcs = new NPCAndHorrorManager(this.scene);
    this.audio = new AudioEngine();
    this.saveManager = new SaveManager();
    this.minimap = new MinimapRenderer(document.getElementById('minimap-canvas'));
    this.shop = new BaksoShopSystem(this.scene);
    this._bindShopCallbacks();

    // Terapkan anisotropy maksimum GPU ke seluruh tekstur di scene agar permukaan aspal, kayu, & stiker super tajam!
    this._applyMaxAnisotropy();
    // Siapkan Post-Processing Bloom tipis khusus lampu emissive (aktif di mode HD, mati di mode Rendah)
    this._initBloomComposer();

    // Hubungkan collider dinamis: pemain & kendaraan TIDAK PERNAH bisa menembus mobil/motor lalu lintas maupun kendaraan terparkir!
    this.world.getDynamic = (skipTag) => {
      const list = [];
      // 1. Seluruh kendaraan lalu lintas AI (mobil memakai 3 lingkaran kapsul penuh agar tidak bisa ditembus dari sudut mana pun!)
      for (const tv of this.npcs.trafficVehicles) {
        if (!tv.mesh.visible) continue;
        if (tv.type === 'motor') {
          list.push({ x: tv.x, z: tv.z, r: 0.72 });
        } else {
          const fx = Math.sin(tv.heading);
          const fz = Math.cos(tv.heading);
          list.push({ x: tv.x, z: tv.z, r: 1.06 });
          list.push({ x: tv.x + fx * 1.25, z: tv.z + fz * 1.25, r: 1.02 });
          list.push({ x: tv.x - fx * 1.25, z: tv.z - fz * 1.25, r: 1.02 });
        }
      }
      // 2. Kendaraan milik Raka yang sedang terparkir (lewati kendaraan yang sedang dikendarai sendiri!)
      if (skipTag !== 'motor' && this.mode !== 'motor') {
        list.push({ x: this.vehicles.motor.x, z: this.vehicles.motor.z, r: 0.68 });
      }
      if (skipTag !== 'car' && this.mode !== 'car') {
        const c = this.vehicles.car;
        const fx = Math.sin(c.heading);
        const fz = Math.cos(c.heading);
        list.push({ x: c.x, z: c.z, r: 1.08 });
        list.push({ x: c.x + fx * 1.25, z: c.z + fz * 1.25, r: 1.04 });
        list.push({ x: c.x - fx * 1.25, z: c.z - fz * 1.25, r: 1.04 });
      }
      return list;
    };

    this.inTitlePreview = true;
    this.mode = 'foot';
    this.cameraSubMode = 'first';
    this.footFirstPerson = true;

    this.currentStageId = 'm1_open_warung';
    this.flags = {};
    this.clues = [];
    this.chats = [...INITIAL_CHATS];
    this.news = [...INITIAL_NEWS];

    this.keys = {};
    this.pointerLookActive = false;
    this.lastPointerX = 0;
    this.lastPointerY = 0;
    this.portalToastCooldown = 0;
    this.fuelToastCooldown = 0;

    this._camPosSmooth = new THREE.Vector3(2, 5, 58);
    this._camLookSmooth = new THREE.Vector3(11, 1.5, 48);

    this.ui = new UIManager({
      onStartNewGame: () => this.startNewGame(),
      onContinueLastSave: () => this.continueLastSave(),
      onSelectNight: (nightOpt) => this.startSpecificNight(nightOpt),
      onQuickSave: () => this.quickSave(),
      onSaveToSlot: (slotId) => this.manualSaveToSlot(slotId),
      onLoadFromSlot: (slotId) => this.loadGameFromSlot(slotId),
      onExportSaveCode: () => this.saveManager.exportSaveCode(this.createSnapshot()),
      onImportSaveCode: (code) => this.importSaveFromCode(code),
      onPopulatePhoneData: () => this.populatePhoneUI(),
      onToggleCamera: () => this.toggleCameraView(),
      onToggleLight: () => this.toggleActiveLight(),
      onHorn: () => this.triggerHorn(),
      onContextInteract: () => this.tryContextInteract(),
      onContextVehicle: () => this.tryToggleVehicle(),
      onDiscardDish: () => {
        this.shop.discardCarriedDish();
        this.audio.playUiClick();
        this.ui.showToast('🗑️ Mangkok dikosongkan. Bisa racik ulang di Gerobak.');
      },
      onCookStepSfx: (stepType) => {
        if (stepType === 'bowl') this.audio.playBowlClink();
        else if (stepType === 'fill') this.audio.playBowlClink();
        else if (stepType === 'broth') this.audio.playBrothPour();
        else if (stepType === 'seasoning') this.audio.playSeasoningShake();
        else if (stepType === 'serve') this.audio.playServeBell();
      },
      onSpeakLine: (speaker, text) => this.audio.speakIndonesianDialogue(speaker, text),
      onStopVoice: () => this.audio.stopDialogueVoice(),
      onSaveGeminiKey: (key) => {
        this.audio.setGeminiApiKey(key);
        this.ui.showToast(
          key.trim()
            ? '🎙️ Gemini TTS Style Instruction aktif! Suara dialog memakai aktor AI natural.'
            : '🗣️ Kembali ke mode Suara Ekspresif Browser (Clause-by-Clause).'
        );
      },
      onToggleVoice: () => {
        this.audio.setVoiceEnabled(!this.audio.voiceEnabled);
        return this.audio.voiceEnabled;
      },
      onRefreshHUD: () => {},
      onChangeQuality: (high) => this.setQuality(high),
      onToggleMute: () => {
        this.audio.init();
        this.audio.setMuted(!this.audio.muted);
        return this.audio.muted;
      },
      onRescueVehicles: () => this.rescueVehicles(),
      onReturnToTitle: () => this.returnToTitle(),
      onReloadBeforeChoice: () => this.reloadAutoSave()
    });

    this._bindInputs();
    this.ui.showTitleScreen(this.saveManager.hasAnySave(), this.saveManager.hasCompletedGame());

    window.__garasi17 = this;

    this.clock = new THREE.Clock();
    this.elapsedSec = 0;
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  _bindShopCallbacks() {
    this.shop.onCustomerArrived = (ord) => {
      this.audio.playOrderPing();
      if (ord.isDelivery) {
        this.ui.showToast(`🛵 Pesanan antar masuk dari ${ord.customerName} (${ord.deliveryPoint?.label || ''})! Bungkus di Gerobak [E].`);
      } else {
        this.ui.showToast(`🔔 ${ord.customerName} duduk di ${ord.table?.label}! Hampiri & tekan [E] untuk catat pesanan.`);
      }
    };

    this.shop.onCustomerLeftAngry = (ord) => {
      this.audio.playUiClick();
      this.ui.showToast(`😠 ${ord.customerName} menunggu terlalu lama dan pergi!`);
    };

    this.shop.onAllCustomersDone = () => {
      const stage = STORY_STAGES[this.currentStageId];
      if (stage && stage.isWarungShift && stage.nextStage) {
        this.audio.playServeBell();
        this.ui.showToast('✅ Semua pelanggan malam ini sudah dilayani! Kembali ke Gerobak untuk tutup warung.');
        this.enterStage(stage.nextStage);
      }
    };
  }

  _applyMaxAnisotropy() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const texKeys = ['map', 'normalMap', 'roughnessMap', 'bumpMap', 'metalnessMap', 'emissiveMap'];
    const applyMat = (mat) => {
      if (!mat) return;
      for (const k of texKeys) {
        if (mat[k] && mat[k].isTexture) {
          mat[k].anisotropy = maxAniso;
          mat[k].needsUpdate = true;
        }
      }
    };
    this.scene.traverse((obj) => {
      if (!obj.material) return;
      if (Array.isArray(obj.material)) obj.material.forEach(applyMat);
      else applyMat(obj.material);
    });
  }

  _initBloomComposer() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const pr = this.renderer.getPixelRatio();
    // Render target HalfFloat + MSAA 4x menjaga antialias tetap tajam meski memakai Bloom!
    const rt = new THREE.WebGLRenderTarget(Math.max(1, Math.floor(w * pr)), Math.max(1, Math.floor(h * pr)), {
      type: THREE.HalfFloatType,
      samples: 4
    });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    // Threshold tinggi (1.05) + strength tipis (0.24): HANYA lampu & sumber cahaya emissive terang yang berpendar halus!
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.24, 0.38, 1.05);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
  }

  _renderFrame() {
    if (this.qualityHD && this.bloomEnabled && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  _bindInputs() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      if (this.composer) {
        this.composer.setPixelRatio(this.renderer.getPixelRatio());
        this.composer.setSize(window.innerWidth, window.innerHeight);
      }
    });

    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;

      if (e.code === 'Space' || e.code === 'Enter') {
        if (!this.ui.el.dialogueOverlay.classList.contains('hidden')) {
          e.preventDefault();
          this.ui.advanceDialogue();
          return;
        }
        if (e.code === 'Space' && !this.ui.isBlockingOverlayOpen()) {
          e.preventDefault();
        }
      }

      if (this.inTitlePreview) return;

      if (e.code === 'Tab' || e.code === 'Escape') {
        e.preventDefault();
        if (this.ui.el.cookingModal && !this.ui.el.cookingModal.classList.contains('hidden')) {
          this.ui.closeCookingModal(true);
          this.ui.showToast('📝 Racikan disimpan sementara! Lihat nota pesanan di kiri atas lalu tekan [E] di Gerobak untuk lanjut.', 3400);
        } else if (!this.ui.el.phoneModal.classList.contains('hidden')) {
          this.ui.closePhoneModal();
        } else if (!this.ui.isBlockingOverlayOpen()) {
          this.ui.openPhoneModal('save');
        }
        return;
      }

      if (this.ui.isBlockingOverlayOpen()) return;

      if (e.code === 'KeyF') this.tryToggleVehicle();
      else if (e.code === 'KeyE') this.tryContextInteract();
      else if (e.code === 'KeyR') {
        if (this.mode === 'foot' && this.shop.heldBowl?.hasBowl) {
          this._handleGerobakStation({ actionId: 'buang_racikan' });
        }
      }
      else if (e.code === 'KeyG') this.tryToggleWarungDoor();
      else if (e.code === 'KeyC') this.toggleCameraView();
      else if (e.code === 'KeyL') this.toggleActiveLight();
      else if (e.code === 'KeyH') this.triggerHorn();
      else if (e.code === 'F5') {
        e.preventDefault();
        this.quickSave();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', (e) => {
      this.audio.init();
      if (this.ui.isBlockingOverlayOpen() || this.inTitlePreview) return;
      this.pointerLookActive = true;
      this.pointerDownX = e.clientX;
      this.pointerDownY = e.clientY;
      this.pointerDraggedDist = 0;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.pointerLookActive || this.ui.isBlockingOverlayOpen()) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.pointerDraggedDist += Math.hypot(dx, dy);
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;

      if (this.mode === 'foot') {
        this.player.lookDelta(dx * 0.0052, dy * 0.0038);
      }
    });

    window.addEventListener('pointerup', (e) => {
      const wasShortClick = this.pointerLookActive && this.pointerDraggedDist < 8 && e.button === 0;
      this.pointerLookActive = false;
      if (wasShortClick && !this.inTitlePreview && !this.ui.isBlockingOverlayOpen() && this.mode === 'foot') {
        if (this.aimedGerobakStation && this.shop.isOpen) {
          this._handleGerobakStation(this.aimedGerobakStation);
        }
      }
    });
  }

  startNewGame() {
    this.audio.init();
    this.audio.playUiClick();

    this.inTitlePreview = false;
    this.mode = 'foot';
    this.cameraSubMode = 'first';
    this.footFirstPerson = true;

    this.vehicles.resetVehiclesToGarage();
    this.vehicles.setOccupied('motor', false);
    this.vehicles.setOccupied('car', false);

    this.player.x = 6.2;
    this.player.z = 50.8;
    this.player.yaw = Math.PI / 2;
    this.player.facingYaw = Math.PI / 2;
    this.player.pitch = 0;
    this.player.setFlashlight(false);

    this.npcs.stopStalker();
    this.world.setAct5Barricade(false);
    this.world.setRondaMode(false);
    this.world.setWarehouseLootVisible(false);
    this.world.setWarungDoorOpen(false);
    this.atmosphere.setPowerOutage(false);
    this.shop.clearAllVisuals();
    this.shop.totalMoney = 50000;

    this.flags = {};
    this.clues = [];
    this.chats = [...INITIAL_CHATS];
    this.news = [...INITIAL_NEWS];

    this.atmosphere.setImmediateHour(16.5);
    this.enterStage('m1_open_warung', true);

    this.ui.showGameHUD();
    this.ui.showToast('🌇 16:30 Senja — Dekati Koridor Pintu Kios lalu tekan [E] untuk membuka Rolling Door warung!');
  }

  startSpecificNight(nightOpt) {
    if (!nightOpt || !STORY_STAGES[nightOpt.stageId]) return;
    this.audio.init();
    this.audio.playUiClick();

    this.inTitlePreview = false;
    this.mode = 'foot';
    this.cameraSubMode = 'first';
    this.footFirstPerson = true;

    this.vehicles.resetVehiclesToGarage();
    this.vehicles.setOccupied('motor', false);
    this.vehicles.setOccupied('car', false);

    this.player.x = 6.2;
    this.player.z = 50.8;
    this.player.yaw = Math.PI / 2;
    this.player.facingYaw = Math.PI / 2;
    this.player.pitch = 0;
    this.player.setFlashlight(false);
    this.player.setVisible(true, this.footFirstPerson);

    this.npcs.stopStalker();
    this.world.setAct5Barricade(false);
    this.world.setRondaMode(nightOpt.routePath === 'A');
    this.world.setWarehouseLootVisible(nightOpt.stageId === 'm5b_open_warung');
    this.world.setWarungDoorOpen(false);
    this.atmosphere.setPowerOutage(false);
    this.shop.clearAllVisuals();
    this.shop.totalMoney = nightOpt.startMoney ?? 50000;

    this.flags = {};
    if (nightOpt.routePath) this.flags.routePath = nightOpt.routePath;
    if (nightOpt.stageId === 'm5b_open_warung') this.flags.warehouseLootFound = true;
    this.clues = [];
    this.chats = [...INITIAL_CHATS];
    this.news = [...INITIAL_NEWS];

    this.atmosphere.setImmediateHour(16.5);
    this.enterStage(nightOpt.stageId, true);

    this.ui.showGameHUD();
    this.ui.showToast(`🌙 Mode Pilih Malam: Memulai ${nightOpt.tag} — ${nightOpt.title}!`);
  }

  continueLastSave() {
    const slot = this.saveManager.getMostRecentSaveSlot();
    if (slot) {
      this.loadGameFromSlot(slot);
    } else {
      this.startNewGame();
    }
  }

  createSnapshot() {
    const stage = STORY_STAGES[this.currentStageId];
    const clockInfo = this.atmosphere.getFormattedClock();
    return {
      mapVersion: 3,
      currentStageId: this.currentStageId,
      stageTitle: stage ? stage.noteTitle : this.currentStageId,
      clockStr: `${clockInfo.clock} ${clockInfo.label}`,
      currentHour: this.atmosphere.currentHour,
      targetHour: this.atmosphere.targetHour,
      mode: this.mode,
      cameraSubMode: this.cameraSubMode,
      footFirstPerson: this.footFirstPerson,
      player: this.player.serialize(),
      vehicles: this.vehicles.serialize(),
      shop: this.shop.serialize(),
      flags: { ...this.flags },
      clues: [...this.clues],
      chats: [...this.chats],
      stalker: { ...this.npcs.stalkerState },
      barricadeActive: this.world.dynamicBarricadeActive
    };
  }

  applySnapshot(snap) {
    if (!snap) return;
    this.audio.init();
    this.inTitlePreview = false;

    // Validasi kompatibilitas save lama (cerita lama -> migrasi aman ke Malam 1 Warung Bakso)
    const validStage = snap.currentStageId && STORY_STAGES[snap.currentStageId];
    this.currentStageId = validStage ? snap.currentStageId : 'm1_open_warung';
    this.mode = snap.mode || 'foot';
    this.cameraSubMode = 'first';
    this.footFirstPerson = true;

    if (!snap.mapVersion || !validStage) {
      this.vehicles.resetVehiclesToGarage();
      this.player.x = 9.8;
      this.player.z = 48.2;
    } else {
      this.player.deserialize(snap.player);
      this.vehicles.deserialize(snap.vehicles);
    }

    this.shop.clearAllVisuals();
    this.shop.deserialize(snap.shop);
    this.world.setRondaMode(Boolean(snap.flags?.routePath === 'A' && (STORY_STAGES[this.currentStageId]?.nightNumber || 1) >= 4));
    this.world.setWarehouseLootVisible(Boolean(snap.flags?.warehouseLootFound));
    this.atmosphere.setPowerOutage(Boolean(snap.flags?.powerOutageActive));

    this.vehicles.setOccupied('motor', this.mode === 'motor');
    this.vehicles.setOccupied('car', this.mode === 'car');
    if (this.mode === 'motor') {
      this.vehicles.motor.riderRig.root.visible = false;
    }
    this.player.setVisible(this.mode === 'foot', true);

    this.flags = { ...(snap.flags || {}) };
    this.clues = [...(snap.clues || [])];
    this.chats = [...(snap.chats || INITIAL_CHATS)];

    this.atmosphere.setImmediateHour(snap.currentHour ?? 16.5);
    this.atmosphere.setTargetHour(snap.targetHour ?? snap.currentHour ?? 16.5);

    if (snap.stalker && snap.stalker.active) {
      this.npcs.spawnStalker(snap.stalker.mode, snap.stalker.x, snap.stalker.z);
    } else {
      this.npcs.stopStalker();
    }

    this.world.setAct5Barricade(Boolean(snap.barricadeActive));

    const st = STORY_STAGES[this.currentStageId];
    if (st && st.flowchartNode) {
      this.saveManager.unlockFlowchartNode(st.flowchartNode);
    }
    if (st && st.musicMood) {
      this.audio.setMusicMood(st.musicMood);
    }
    if (st && st.isWarungShift) {
      this.world.setWarungDoorOpen(true);
      this._startWarungShiftForStage(st.id);
    } else {
      this.world.setWarungDoorOpen(false);
    }

    this.ui.showGameHUD();
  }

  quickSave() {
    if (this.inTitlePreview) return;
    const res = this.saveManager.saveToSlot('slot_1', this.createSnapshot(), 'Simpan Cepat (Quick Save)');
    if (res.ok) {
      this.audio.playUiClick();
      this.ui.showToast('💾 Permainan berhasil disimpan ke Slot Save 1!');
    }
  }

  manualSaveToSlot(slotId) {
    if (this.inTitlePreview) return;
    const res = this.saveManager.saveToSlot(slotId, this.createSnapshot());
    if (res.ok) {
      this.audio.playUiClick();
      this.populatePhoneUI();
      this.ui.showToast('💾 Progres tengah permainan berhasil disimpan!');
    }
  }

  autoSave(reasonLabel = 'Auto-Save Cerita') {
    if (this.inTitlePreview) return;
    this.saveManager.saveToSlot('autosave', this.createSnapshot(), reasonLabel);
  }

  loadGameFromSlot(slotId) {
    const saved = this.saveManager.loadFromSlot(slotId);
    if (!saved) {
      this.ui.showToast('⚠️ Slot Save kosong.');
      return;
    }
    this.applySnapshot(saved.state);
    this.ui.showToast(`📂 Memuat simpanan: ${saved.state.stageTitle || saved.label}`);
  }

  reloadAutoSave() {
    const auto = this.saveManager.loadFromSlot('autosave');
    if (auto) {
      this.applySnapshot(auto.state);
      this.ui.showToast('⏪ Kembali ke titik sebelum pilihan terakhir!');
    } else {
      this.startNewGame();
    }
  }

  importSaveFromCode(code) {
    const res = this.saveManager.importSaveCode(code);
    if (!res.ok) {
      this.ui.showToast(`❌ ${res.error}`);
      return;
    }
    this.ui.closePhoneModal();
    this.applySnapshot(res.state);
    this.ui.showToast('✅ Kode Save berhasil diimpor & dimuat!');
  }

  populatePhoneUI() {
    const st = STORY_STAGES[this.currentStageId];
    this.ui.renderPhoneContent({
      slots: this.saveManager.listAllSlots(),
      canSaveNow: !this.inTitlePreview && this.ui.el.endingScreen.classList.contains('hidden'),
      chats: this.chats,
      clues: this.clues,
      news: this.news,
      globalMeta: this.saveManager.getGlobalMeta(),
      currentFlowNode: st ? st.flowchartNode : null
    });
  }

  returnToTitle() {
    this.audio.stopDialogueVoice();
    this.audio.silenceContinuous();
    this.inTitlePreview = true;
    this.npcs.stopStalker();
    this.atmosphere.setImmediateHour(16.5);
    this.ui.showTitleScreen(this.saveManager.hasAnySave(), this.saveManager.hasCompletedGame());
  }

  getActiveWorldPos() {
    if (this.mode === 'motor') {
      return { x: this.vehicles.motor.x, z: this.vehicles.motor.z, heading: this.vehicles.motor.heading };
    }
    if (this.mode === 'car') {
      return { x: this.vehicles.car.x, z: this.vehicles.car.z, heading: this.vehicles.car.heading };
    }
    return { x: this.player.x, z: this.player.z, heading: this.player.yaw };
  }

  toggleCameraView() {
    this.audio.playUiClick();
    // Mode kamera dikunci di First-Person (FPP) penuh agar imersif!
    this.footFirstPerson = true;
    this.cameraSubMode = 'first';
    if (this.mode === 'foot') {
      this.player.setVisible(true, true);
    }
    this.ui.showToast('👁️ Mode Kamera aktif: First-Person (FPP)');
  }

  toggleActiveLight() {
    this.audio.playUiClick();
    if (this.mode === 'foot') {
      const on = this.player.toggleFlashlight();
      this.ui.showToast(on ? '🔦 Senter Volumetrik dinyalakan' : '🔦 Senter dimatikan');
    } else {
      const on = this.vehicles.toggleHeadlights(this.mode);
      this.ui.showToast(on ? '💡 Lampu Sorot Volumetrik menyala' : '💡 Lampu kendaraan dimatikan');
    }
  }

  tryToggleWarungDoor() {
    if (this.mode !== 'foot') return;
    const d = Math.hypot(this.player.x - 8.4, this.player.z - 50.8);
    if (d > 4.2) {
      this.ui.showToast('🚪 Dekati Koridor Pintu Kios dulu untuk buka/tutup Rolling Door [G].');
      return;
    }
    const opened = this.world.toggleWarungDoor();
    this.audio.playUiClick();
    this.ui.showToast(opened ? '🚪 Pintu Rolling Door Kios DIBUKA!' : '🔒 Pintu Rolling Door Kios DITUTUP RAPAT!');
  }

  triggerHorn() {
    if (this.mode === 'motor' || this.mode === 'car') {
      this.audio.playHorn(this.mode === 'car');
    }
  }

  setQuality(high) {
    this.qualityHD = Boolean(high);
    const pr = this.qualityHD ? Math.min(window.devicePixelRatio || 1, 2) : 1.0;
    this.atmosphere.setShadowQuality(this.qualityHD);
    this.renderer.setPixelRatio(pr);
    if (this.composer) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(window.innerWidth, window.innerHeight);
    }
    this.ui.showToast(
      this.qualityHD
        ? '✨ Kualitas Visual: HD (HDRI + Bloom Lampu + Shadow 2K)'
        : '⚡ Kualitas Visual: Rendah (Ringan 60 FPS)'
    );
  }

  rescueVehicles() {
    this.vehicles.resetVehiclesToGarage();
    if (this.mode !== 'foot') {
      this.vehicles.setOccupied('motor', false);
      this.vehicles.setOccupied('car', false);
      this.mode = 'foot';
      this.player.x = 6.2;
      this.player.z = 48.0;
      this.player.setVisible(true, this.footFirstPerson);
    }
    this.ui.showToast('🚗 Motor dikembalikan ke Warung No. 17 & Mobil ke Kos Melati 13B!');
  }

  getNearestEnterableVehicle() {
    if (this.mode !== 'foot') return null;
    const dm = Math.hypot(this.player.x - this.vehicles.motor.x, this.player.z - this.vehicles.motor.z);
    const dc = Math.hypot(this.player.x - this.vehicles.car.x, this.player.z - this.vehicles.car.z);

    // Pastikan tidak ada tembok / pintu tertutup yang menghalangi antara pemain dan kendaraan!
    const canReachMotor =
      dm <= 3.1 && !this.world.hasWallBetween(this.player.x, this.player.z, this.vehicles.motor.x, this.vehicles.motor.z);
    const canReachCar =
      dc <= 3.8 && !this.world.hasWallBetween(this.player.x, this.player.z, this.vehicles.car.x, this.vehicles.car.z);

    if (canReachMotor && (!canReachCar || dm <= dc)) return { type: 'motor', dist: dm };
    if (canReachCar) return { type: 'car', dist: dc };
    return null;
  }

  tryToggleVehicle() {
    this.audio.init();
    this.audio.playUiClick();

    if (this.mode === 'motor' || this.mode === 'car') {
      const v = this.vehicles.getVehicle(this.mode);
      v.speed = 0;
      const sideOffset = this.mode === 'car' ? 2.0 : 1.15;
      const exitX = v.x - Math.cos(v.heading) * sideOffset;
      const exitZ = v.z + Math.sin(v.heading) * sideOffset;
      const safe = this.world.resolveCircleCollision(exitX, exitZ, this.player.radius, false);

      this.vehicles.setOccupied(this.mode, false);
      this.mode = 'foot';
      this.player.x = safe.x;
      this.player.z = safe.z;
      this.player.yaw = v.heading;
      this.player.facingYaw = v.heading;

      if (this.atmosphere.nightFactor > 0.45 && !this.player.flashlightOn) {
        this.player.setFlashlight(true);
      }
      this.player.setVisible(true, this.footFirstPerson);
      this.ui.showToast('🅿️ Kendaraan diparkir. Berjalan kaki.');
      return;
    }

    const near = this.getNearestEnterableVehicle();
    if (!near) return;

    this.player.setVisible(false, true);
    this.mode = near.type;
    this.cameraSubMode = 'first';
    this.vehicles.setOccupied(near.type, true);
    if (near.type === 'motor') {
      // Sembunyikan tubuh pengendara di mode FPP motor agar pandangan setang & jalan bersih!
      this.vehicles.motor.riderRig.root.visible = false;
    }

    if (near.type === 'motor') {
      this.ui.showToast('🛵 Mengendarai Motor Raka (H 17 RK — bisa lewat Portal Gang Sempit!)');
    } else {
      this.ui.showToast('🚗 Mengendarai Mobil Raka (H 1998 HN — lampu jauh & kabin lega!)');
    }
  }

  getActiveWaypoint() {
    const stage = STORY_STAGES[this.currentStageId];
    if (!stage) return null;

    if (stage.isWarungShift && this.shop.isOpen) {
      return this.shop.getDynamicWaypoint();
    }
    return stage.waypoint || null;
  }

  _startWarungShiftForStage(stageId) {
    const list = NIGHT_CUSTOMERS_MAP[stageId];
    if (list && list.length > 0) {
      if (this.ui) this.ui.hasCookDraft = false;
      this.shop.setupNightCustomers(list, { maxConcurrent: 1 });
      this.shop.openWarung();
    }
  }

  enterStage(stageId, skipAutoSave = false) {
    const stage = STORY_STAGES[stageId];
    if (!stage) return;

    this.currentStageId = stageId;
    if (stage.flowchartNode) {
      this.saveManager.unlockFlowchartNode(stage.flowchartNode);
    }
    if (stage.targetHour) {
      this.atmosphere.setTargetHour(stage.targetHour);
    }
    if (stage.musicMood) {
      this.audio.setMusicMood(stage.musicMood);
    }

    if (stage.incomingChats && stage.incomingChats.length > 0) {
      for (const ch of stage.incomingChats) {
        this.chats.push(ch);
      }
      this.ui.setUnreadChat(true);
      this.audio.playPhonePing();
      this.ui.showToast(`📱 Pesan baru di Smartphone dari ${stage.incomingChats[0].sender}!`);
    }

    if (stage.isWarungShift && !this.shop.isOpen) {
      this._startWarungShiftForStage(stageId);
    }

    if (stage.onEnterEffect === 'start_m2_ambush_chase') {
      const pos = this.getActiveWorldPos();
      // Spawn begal bermotor tepat di depan/samping Raka di Jl. Arjuna!
      this.npcs.spawnStalker('ambush_chase', pos.x - 10, pos.z + 18);
      this.audio.playHorrorStinger();
      this.atmosphere.triggerHorrorPulse(3.4);
      this.ui.showToast('🚨 BEGAL BERMOTOR MENCEGAT! Naik Motor [F] & tancap gas kembali ke Warung Bakso No. 17!', 5000);
    } else if (stage.onEnterEffect === 'start_m4b_tail_begal') {
      this.npcs.spawnStalker('tail_target', -46, -34, {
        tailPath: [
          [-68, -42],
          [-68, -80],
          [0, -80],
          [34, -76]
        ]
      });
      this.audio.playHorrorStinger();
      this.ui.showToast('👁️ Itu motor hitam tanpa plat! Buntuti diam-diam naik Motor menuju Gudang Tepi Kanal!', 4800);
    } else if (stage.onEnterEffect === 'start_m5a_blackout') {
      this.flags.powerOutageActive = true;
      this.atmosphere.setPowerOutage(true);
      this.audio.playPowerOutage();
      this.npcs.spawnStalker('watch_warung', -5.6, 49.0);
      this.ui.showToast('⚡ LISTRIK PADAM TOTAL! Lampu jalan mati dan sosok begal mendekati warung!', 5000);
    } else if (stage.onEnterEffect === 'start_m5b_police_lure') {
      const pos = this.getActiveWorldPos();
      this.npcs.spawnStalker('ambush_chase', pos.x - 12, pos.z - 16);
      this.audio.playHorrorStinger();
      this.atmosphere.triggerHorrorPulse(3.5);
      this.ui.showToast('🚨 Begal mengejar dari belakang! Pancing dia terus sampai ke Pos Polisi Perbatasan Bonjol!', 5000);
    }

    if (stage.instantEnding) {
      this.triggerEnding(stage.instantEnding);
      return;
    }

    if (!skipAutoSave) {
      this.autoSave(`Malam ${stage.nightNumber || 1}: ${stage.noteTitle}`);
    }
  }

  canTriggerCurrentStage() {
    const stage = STORY_STAGES[this.currentStageId];
    if (!stage) return { canInteract: false, prompt: null };

    // Saat jam buka Warung Bakso, prioritaskan bidikan langsung Crosshair FPP ke bahan di Gerobak!
    if (stage.isWarungShift && this.shop.isOpen) {
      if (this.mode === 'foot' && this.aimedGerobakStation) {
        return {
          canInteract: true,
          autoTrigger: false,
          gerobakStation: this.aimedGerobakStation,
          prompt: `${this.aimedGerobakStation.title} [E / Klik]`
        };
      }
      const pos = this.getActiveWorldPos();
      const shopInt = this.shop.getNearestShopInteraction(pos.x, pos.z, this.mode);
      if (shopInt) {
        const isHintOnly = shopInt.type === 'need_cook_first' || shopInt.type === 'gerobak_aim_hint';
        return {
          canInteract: !isHintOnly,
          autoTrigger: false,
          shopInteraction: shopInt,
          prompt: shopInt.prompt,
          hint: isHintOnly ? shopInt.prompt : null
        };
      }
      // Di koridor pintu kios: pemain PC maupun HP bisa buka/tutup Rolling Door langsung dengan [E] atau [G]!
      if (this.mode === 'foot' && Math.hypot(pos.x - 8.2, pos.z - 50.8) <= 2.2) {
        return {
          canInteract: true,
          autoTrigger: false,
          toggleDoorOnly: true,
          prompt: this.world.warungDoorOpen ? '🔒 Tutup Pintu Kios [E]' : '🚪 Buka Pintu Kios [E]'
        };
      }
      return { canInteract: false, prompt: null };
    }

    const wp = this.getActiveWaypoint();
    if (!wp) return { canInteract: false, prompt: null };

    const pos = this.getActiveWorldPos();
    const dist = Math.hypot(pos.x - wp.x, pos.z - wp.z);
    const radius = stage.triggerRadius || 4.8;

    if (dist > radius) return { canInteract: false, prompt: null };

    if (stage.requiredMode === 'foot' && this.mode !== 'foot') {
      return {
        canInteract: false,
        prompt: null,
        hint: 'Turun dari kendaraan [F] dulu untuk berinteraksi di sini!'
      };
    }

    if (stage.requiredMode === 'auto_radius') {
      return { canInteract: true, autoTrigger: true, prompt: null };
    }

    return {
      canInteract: true,
      autoTrigger: false,
      prompt: `🔍 ${stage.promptLabel} [E]`
    };
  }

  tryContextInteract() {
    if (this.ui.isBlockingOverlayOpen()) return;
    const check = this.canTriggerCurrentStage();
    if (!check.canInteract) {
      if (check.hint) this.ui.showToast(check.hint);
      return;
    }

    if (check.toggleDoorOnly) {
      this.tryToggleWarungDoor();
      return;
    }

    if (check.gerobakStation) {
      this._handleGerobakStation(check.gerobakStation);
      return;
    }

    if (check.shopInteraction) {
      this._handleShopInteraction(check.shopInteraction);
      return;
    }

    this.completeCurrentStageInteraction();
  }

  _handleGerobakStation(station) {
    if (!station) return;
    const res = this.shop.applyGerobakAction(station.actionId);
    if (res.sound === 'bowl') this.audio.playBowlClink();
    else if (res.sound === 'pour') this.audio.playBrothPour();
    else this.audio.playUiClick();

    if (res.msg) {
      this.ui.showToast(res.msg, res.ok ? 2800 : 3200);
    }
  }

  _updateGerobakAim(paused) {
    this.aimedGerobakStation = null;
    this._aimHighlightBox.visible = false;

    const showCrosshair = !this.inTitlePreview && !paused && this.mode === 'foot';
    if (!showCrosshair || !this.shop.isOpen) {
      this.ui.setCrosshairTarget(null, showCrosshair);
      return;
    }

    const targets = this.world.getGerobakInteractables();
    if (!targets || targets.length === 0) {
      this.ui.setCrosshairTarget(null, showCrosshair);
      return;
    }

    this._raycaster.setFromCamera(this._rayCenter, this.camera);
    this._raycaster.far = 3.2;
    const hits = this._raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      const hitObj = hits[0].object;
      const { gerobakAction, gerobakTitle, visualGroup } = hitObj.userData || {};
      if (gerobakAction) {
        this.aimedGerobakStation = {
          actionId: gerobakAction,
          title: gerobakTitle,
          visualGroup
        };
        const box = new THREE.Box3().setFromObject(hitObj);
        const center = new THREE.Vector3();
        const size = new THREE.Vector3();
        box.getCenter(center);
        box.getSize(size);
        this._aimHighlightBox.position.copy(center);
        this._aimHighlightBox.scale.set(size.x + 0.02, size.y + 0.02, size.z + 0.02);
        this._aimHighlightBox.visible = true;
        // Teks aksi ditampilkan SEKALI saja di tombol aksi bawah agar TIDAK dobel & TIDAK menutupi bahan di tengah layar!
        this.ui.setCrosshairTarget(null, true, true);
        return;
      }
    }

    this.ui.setCrosshairTarget(null, showCrosshair, false);
  }

  _handleShopInteraction(shopInt) {
    if (shopInt.type === 'take_order') {
      this.audio.playUiClick();
      this.shop.takeTableOrder(shopInt.order);
      if (shopInt.order.orderDialogue && shopInt.order.orderDialogue.length > 0) {
        this.ui.startDialogue(shopInt.order.orderDialogue, () => {
          this.ui.showToast(`🥣 Pesanan ${shopInt.order.customerName} dicatat! Racik di Gerobak Bakso [E].`);
        });
      } else {
        this.ui.showToast(`🥣 Pesanan ${shopInt.order.customerName} dicatat! Racik di Gerobak Bakso [E].`);
      }
      return;
    }

    if (shopInt.type === 'open_cooking') {
      this.audio.playBowlClink();
      this.ui.openCookingModal(this.shop.activeOrders, (dish) => {
        this.shop.setCarriedDish(dish);
        this.ui.showToast(
          dish.isTakeaway
            ? '🛍️ Pesanan dibungkus! Naik Motor [F] & antar ke alamat tujuan GPS!'
            : '🥣 Mangkok siap! Antar ke meja pelanggan [E].'
        );
      });
      return;
    }

    if (shopInt.type === 'serve_table' || shopInt.type === 'deliver_order') {
      const ord = shopInt.order;
      const evalRes = this.shop.serveOrder(ord);
      if (!evalRes) return;
      this.audio.playCashPay();

      const payMsg = evalRes.perfect
        ? `💵 ${ord.customerName}: "${evalRes.reaction}" (+Rp ${evalRes.paid.toLocaleString('id-ID')} & Tip Rp ${evalRes.tip.toLocaleString('id-ID')})`
        : `⚠️ ${ord.customerName}: "${evalRes.reaction}" (+Rp ${evalRes.paid.toLocaleString('id-ID')})`;

      const finishOrderHook = () => {
        this.ui.showToast(payMsg, 4200);
        if (ord.afterServeEffect) {
          this._triggerCustomStoryEffect(ord.afterServeEffect, ord);
        }
      };

      if (ord.afterServeDialogue && ord.afterServeDialogue.length > 0) {
        const lines = [
          { speaker: ord.customerName, text: `${evalRes.reaction}` },
          ...ord.afterServeDialogue
        ];
        this.ui.startDialogue(lines, finishOrderHook);
      } else {
        finishOrderHook();
      }
    }
  }

  _triggerCustomStoryEffect(effectName) {
    // Disiapkan untuk event spesial Malam 2–5 (begal mencegat, mengawasi warung, dll.)
    if (effectName === 'spawn_begal_watch_warung') {
      this.npcs.spawnStalker('watch_warung', -5.8, 48.5);
      this.audio.setMusicMood('tense');
      this.audio.playHorrorStinger();
      this.ui.showToast('👁️ Di seberang jalan... ada pengendara motor serba gelap diam mengawasi warung!');
    }
  }

  completeCurrentStageInteraction() {
    const stage = STORY_STAGES[this.currentStageId];
    if (!stage) return;

    if (stage.climaxEscapeType) {
      this._resolveClimaxArrival(stage.climaxEscapeType);
      return;
    }

    if (stage.onCompleteEffect === 'open_warung_stage1') {
      this.world.setWarungDoorOpen(true);
      this.audio.playServeBell();
    } else if (stage.onCompleteEffect === 'close_warung') {
      this.shop.closeWarung();
      this.world.setWarungDoorOpen(false);
      this.audio.playUiClick();
    } else if (stage.onCompleteEffect === 'stop_begal_chase') {
      this.npcs.stopStalker();
    } else if (stage.onCompleteEffect === 'activate_ronda_decor') {
      this.world.setRondaMode(true);
      this.world.setWarungDoorOpen(true);
      this.audio.playKentongan();
      this.audio.playServeBell();
    } else if (stage.onCompleteEffect === 'reveal_warehouse_loot') {
      this.npcs.stopStalker();
      this.flags.warehouseLootFound = true;
      this.world.setWarehouseLootVisible(true);
      this.audio.playHorrorStinger();
    } else if (stage.onCompleteEffect === 'kentongan_surround') {
      this.npcs.stopStalker();
      this.audio.playKentongan();
    }

    if (stage.addClue && !this.clues.some((c) => c.id === stage.addClue.id)) {
      this.clues.push(stage.addClue);
    }
    if (stage.setFlag) {
      Object.assign(this.flags, stage.setFlag);
    }

    this.ui.startDialogue(stage.dialogue || [], () => {
      if (stage.onCompleteEffect === 'sleep_end_night') {
        this._completeNightSleep(stage);
        return;
      }
      if (stage.choice) {
        this.autoSave(`Sebelum ${stage.choice.layerLabel}`);
        this.ui.showBranchingChoice(stage.choice, (selectedOpt) => {
          if (selectedOpt.flagKey) {
            this.flags[selectedOpt.flagKey] = selectedOpt.flagValue;
          }
          this.audio.playUiClick();
          this.enterStage(selectedOpt.nextStage);
        });
      } else if (stage.nextStage) {
        this.enterStage(stage.nextStage);
      }
    });
  }

  _completeNightSleep(stage) {
    this.audio.playSleepChime();
    this.autoSave(`Tidur Akhir Malam ${stage.nightNumber || 1}`);

    let nextNightStage = stage.nextNightStage || null;
    if (!nextNightStage && stage.nextNightByRoute) {
      const route = this.flags.routePath === 'B' ? 'B' : 'A';
      nextNightStage = stage.nextNightByRoute[route] || null;
    }
    const nextExists = nextNightStage && STORY_STAGES[nextNightStage];

    this.ui.showNightRecap(
      {
        badge: `🌙 MALAM ${stage.nightNumber || 1} SELESAI • AUTO-SAVE TERSIMPAN`,
        title: `Tidur di Kos Melati 13B`,
        subtitle: nextExists
          ? `Raka beristirahat dengan tenang. Besok sore Warung Bakso buka lagi pukul 16:30.`
          : `Malam ${stage.nightNumber || 1} selesai dengan aman! Progres telah tersimpan otomatis.`,
        earnings: this.shop.nightEarnings,
        tips: this.shop.nightTips,
        perfectCount: this.shop.nightPerfectCount,
        totalServed: this.shop.totalCustomersForNight,
        totalMoney: this.shop.totalMoney,
        buttonLabel: nextExists
          ? `🌅 Bangun & Lanjut Malam ${(stage.nightNumber || 1) + 1}`
          : '🏠 Kembali ke Menu Utama'
      },
      () => {
        if (nextExists) {
          this.vehicles.resetVehiclesToGarage();
          this.vehicles.setOccupied('motor', false);
          this.vehicles.setOccupied('car', false);
          this.npcs.stopStalker();
          this.atmosphere.setPowerOutage(false);
          this.flags.powerOutageActive = false;
          this.mode = 'foot';
          this.player.x = 6.2;
          this.player.z = 50.8;
          this.player.yaw = Math.PI / 2;
          this.player.facingYaw = Math.PI / 2;
          this.player.setVisible(true, this.footFirstPerson);
          this.world.setWarungDoorOpen(false);
          this.atmosphere.setImmediateHour(16.5);
          this.enterStage(nextNightStage);
        } else {
          this.returnToTitle();
        }
      }
    );
  }

  _resolveClimaxArrival(escapeType) {
    this.npcs.stopStalker();
    this.world.setAct5Barricade(false);
    this.atmosphere.setImmediateHour(29.5);

    if (escapeType === 'CAR_RESCUE') {
      if (this.mode === 'car') {
        this.triggerEnding('end_true_good');
      } else {
        this.triggerEnding('end_partial_good');
      }
    } else {
      if (this.flags.cloudBackupSent || this.flags.hasDashcam) {
        this.triggerEnding('end_true_good');
      } else {
        this.triggerEnding('end_partial_good');
      }
    }
  }

  _handleCaughtByBegal() {
    const stage = STORY_STAGES[this.currentStageId];
    this.npcs.stopStalker();
    this.audio.playHorrorStinger();
    this.atmosphere.triggerHorrorPulse(3.0);

    if (stage && stage.onCaughtEnding) {
      this.triggerEnding(stage.onCaughtEnding);
      return;
    }

    // Jika tertangkap di Malam 2 (kabur naik motor), ulang dari titik aman sebelum kejaran!
    this.ui.showToast('⚠️ Hampir terkejar begal! Raka banting setang dan coba kabur lagi!', 3600);
    if (stage && stage.onCaughtRetryStage) {
      this.enterStage(stage.onCaughtRetryStage, true);
    }
  }

  triggerEnding(endingId) {
    const endingData = ENDINGS_DATA[endingId];
    if (!endingData) return;

    this.audio.stopDialogueVoice();
    this.npcs.stopStalker();
    this.world.setAct5Barricade(false);
    this.atmosphere.setPowerOutage(false);
    this.audio.setMusicMood('ending');
    this.flags.completedEndingVersion1 = endingId;

    this.saveManager.unlockEnding(endingId);
    if (endingId === 'end_bad_A' || endingId === 'end_bad_B') {
      this.audio.playHorrorStinger();
    }

    this.ui.showEndingScreen(endingData, this.saveManager.getGlobalMeta());
  }

  _gatherControls() {
    const t = this.ui.touchState;

    const left = this.keys['KeyA'] || this.keys['ArrowLeft'] || t.steerLeft || t.walkLeft;
    const right = this.keys['KeyD'] || this.keys['ArrowRight'] || t.steerRight || t.walkRight;
    const up = this.keys['KeyW'] || this.keys['ArrowUp'] || t.gas || t.walkUp;
    const down = this.keys['KeyS'] || this.keys['ArrowDown'] || t.brake || t.walkDown;
    const sprint = this.keys['ShiftLeft'] || this.keys['ShiftRight'] || t.sprint;
    const ebrake = this.keys['Space'] || t.ebrake;

    return {
      steer: (left ? 1 : 0) - (right ? 1 : 0),
      throttle: up ? 1 : 0,
      brake: down ? 1 : 0,
      emergencyBrake: Boolean(ebrake),
      moveForward: (up ? 1 : 0) - (down ? 1 : 0),
      moveStrafe: (right ? 1 : 0) - (left ? 1 : 0),
      turnKey: (right ? 1 : 0) - (left ? 1 : 0),
      sprint: Boolean(sprint),
      isDraggingCamera: this.pointerLookActive
    };
  }

  _updateCamera(dt, footCamInfo) {
    if (this.inTitlePreview) {
      const angle = this.elapsedSec * 0.16;
      this.camera.position.set(3.5 + Math.sin(angle) * 6.8, 4.2, 48 + Math.cos(angle) * 10.5);
      this.camera.lookAt(12.2, 1.5, 48.5);
      return;
    }

    if (this.mode === 'foot') {
      // Mode Kamera First-Person (FPP) penuh setinggi mata Raka
      if (footCamInfo) {
        this.camera.position.set(this.player.x, footCamInfo.eyeY, this.player.z);
        this.camera.lookAt(
          this.player.x + footCamInfo.lookDirX * 10,
          footCamInfo.eyeY + footCamInfo.lookDirY * 10,
          this.player.z + footCamInfo.lookDirZ * 10
        );
      }
      return;
    }

    const v = this.vehicles.getVehicle(this.mode);
    const fx = Math.sin(v.heading);
    const fz = Math.cos(v.heading);

    // Mode Kamera FPP Berkendara (Setang Motor & Kabin Setir Kanan Mobil Innova!)
    if (this.mode === 'motor') {
      this.camera.position.set(v.x + fx * 0.22, 1.44, v.z + fz * 0.22);
      this.camera.lookAt(v.x + fx * 18, 1.24, v.z + fz * 18);
    } else {
      // Posisi pengemudi setir kanan di depan kaca depan agar pandangan ke jalan & kap mesin Innova jernih tak terhalang kaca gelap
      this.camera.position.set(
        v.x - Math.cos(v.heading) * 0.36 + fx * 0.85,
        1.38,
        v.z + Math.sin(v.heading) * 0.36 + fz * 0.85
      );
      this.camera.lookAt(v.x + fx * 22, 1.2, v.z + fz * 22);
    }
  }

  animate() {
    requestAnimationFrame(this.animate);

    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsedSec += dt;
    this.world.updateAnimatedProps(this.elapsedSec);

    if (this.inTitlePreview) {
      this.atmosphere.update(dt, 11, 48, this.elapsedSec, 0);
      this.npcs.update(dt, { x: 11, z: 48 }, 'foot', this.atmosphere.nightFactor, null, this.world.getTrafficIntersections());
      this.heldBowlView.update(null, dt, this.elapsedSec, false, false);
      this.ui.setCrosshairTarget(null, false);
      this._updateCamera(dt, null);
      this._renderFrame();
      return;
    }

    const paused = this.ui.isBlockingOverlayOpen();
    const controls = paused
      ? { steer: 0, throttle: 0, brake: 0, emergencyBrake: false, moveForward: 0, moveStrafe: 0, turnKey: 0, sprint: false }
      : this._gatherControls();

    let speedKmh = 0;
    let fuel = 100;
    let footCamInfo = null;

    if (this.mode === 'foot') {
      footCamInfo = this.player.updateOnFoot(controls, dt, this.footFirstPerson, this.elapsedSec);
    } else {
      const driveRes = this.vehicles.updateDriving(this.mode, controls, dt);
      speedKmh = driveRes.speedKmh;
      fuel = driveRes.fuel;

      if (driveRes.portalBlocked && this.portalToastCooldown <= 0) {
        this.portalToastCooldown = 2.8;
        this.ui.showToast('🚧 Portal Gang terlalu sempit untuk Mobil! Parkir [F] & jalan kaki, atau gunakan Motor!');
      }
      if (driveRes.outOfFuel && controls.throttle > 0 && this.fuelToastCooldown <= 0) {
        this.fuelToastCooldown = 3.5;
        this.ui.showToast('⛽ Bensin habis! Turun jalan kaki [F] atau isi di Bengkel Bang Jaka.');
      }
    }

    if (this.portalToastCooldown > 0) this.portalToastCooldown -= dt;
    if (this.fuelToastCooldown > 0) this.fuelToastCooldown -= dt;

    const pos = this.getActiveWorldPos();
    this.atmosphere.update(dt, pos.x, pos.z, this.elapsedSec, paused ? 0 : 0.008);

    this.shop.update(dt, paused, this.elapsedSec);

    const npcStatus = paused
      ? {
          caughtPlayer: false,
          stalkerActive: this.npcs.stalkerState.active,
          stalkerMode: this.npcs.stalkerState.mode,
          stalkerPos: { x: this.npcs.stalkerState.x, z: this.npcs.stalkerState.z },
          mirrorScareActive: false
        }
      : this.npcs.update(dt, pos, this.mode, this.atmosphere.nightFactor, (pulseType) => {
          this.audio.playHorrorStinger();
          this.atmosphere.triggerHorrorPulse(2.4);
          if (pulseType === 'mirror_shadow') {
            this.ui.showToast('👁️ Ada bayangan seseorang di kursi belakang pada Spion Kabin...!');
          } else if (pulseType === 'apparition_vanish') {
            this.ui.showToast('🕯️ Sosok di bawah lampu jalan tiba-tiba lenyap ke dalam kabut...');
          } else if (pulseType === 'begal_retreat') {
            this.ui.showToast('🏍️ Pengendara berhelm gelap itu langsung tancap gas menghilang ke utara!');
          }
        }, this.world.getTrafficIntersections());

    if (npcStatus.caughtPlayer && !paused) {
      this._handleCaughtByBegal();
      return;
    }

    this._updateCamera(dt, footCamInfo);
    this._updateGerobakAim(paused);
    this.heldBowlView.update(
      this.shop.heldBowl,
      dt,
      this.elapsedSec,
      !paused && this.mode === 'foot' && this.player.isWalking,
      !this.inTitlePreview && this.mode === 'foot'
    );

    const stageCheck = this.canTriggerCurrentStage();
    if (!paused && stageCheck.canInteract && stageCheck.autoTrigger) {
      this.completeCurrentStageInteraction();
    }

    let vehiclePrompt = null;
    if (this.mode === 'motor' || this.mode === 'car') {
      vehiclePrompt = '🅿️ Parkir / Turun [F]';
    } else {
      const nearVeh = this.getNearestEnterableVehicle();
      if (nearVeh) {
        vehiclePrompt = nearVeh.type === 'motor' ? '🛵 Naik Motor [F]' : '🚗 Naik Mobil [F]';
      }
    }

    const roadInfo = getNearestRoadInfo(pos.x, pos.z);
    const streetName = roadInfo ? roadInfo.road.name : 'Distrik Yudistira';
    const speedLimit = roadInfo ? roadInfo.road.speedLimit : 40;

    const wp = this.getActiveWaypoint();
    let distMeters = 0;
    let navAngle = 0;
    if (wp) {
      const dx = wp.x - pos.x;
      const dz = wp.z - pos.z;
      distMeters = Math.hypot(dx, dz);
      const targetWorldAngle = Math.atan2(dx, dz);
      navAngle = pos.heading - targetWorldAngle;
    }

    const isChasedNow =
      npcStatus.stalkerActive &&
      (npcStatus.stalkerMode === 'chase' || npcStatus.stalkerMode === 'ambush_chase');

    this.audio.updateContinuous({
      mode: paused ? 'none' : this.mode,
      speedKmh,
      nightFactor: this.atmosphere.nightFactor,
      isChased: isChasedNow,
      isWalking: !paused && this.mode === 'foot' && this.player.isWalking,
      dt
    });

    const currentStage = STORY_STAGES[this.currentStageId];
    this.ui.updateWarungHUD(this.shop, Boolean(currentStage && (currentStage.isWarungShift || this.shop.isOpen)));

    this.ui.updateHUD({
      mode: this.mode,
      cameraSubMode: this.cameraSubMode,
      speedKmh,
      fuel,
      speedLimit,
      streetName,
      distanceMeters: distMeters,
      navAngleRad: navAngle,
      clockInfo: this.atmosphere.getFormattedClock(),
      stage: currentStage,
      interactPrompt: stageCheck.prompt,
      vehiclePrompt,
      isChased: isChasedNow,
      stalkerActive: npcStatus.stalkerActive,
      mirrorScareActive: npcStatus.mirrorScareActive
    });

    this.minimap.render({
      playerX: pos.x,
      playerZ: pos.z,
      playerHeading: pos.heading,
      mode: this.mode,
      motorPos: { x: this.vehicles.motor.x, z: this.vehicles.motor.z },
      carPos: { x: this.vehicles.car.x, z: this.vehicles.car.z },
      waypoint: wp,
      stalkerActive: npcStatus.stalkerActive,
      stalkerPos: npcStatus.stalkerPos,
      isNight: this.atmosphere.nightFactor > 0.45
    });

    this._renderFrame();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new Garasi17Game();
});
