import * as THREE from 'three';
import { getNearestRoadInfo } from './data/osmMapData.js';
import {
  STORY_STAGES,
  INITIAL_CHATS,
  INITIAL_NEWS,
  ENDINGS_DATA
} from './data/storyScript.js';
import { Atmosphere } from './world/Atmosphere.js';
import { WorldBuilder } from './world/WorldBuilder.js';
import { VehicleSystem } from './entities/VehicleSystem.js';
import { PlayerController } from './entities/PlayerController.js';
import { NPCAndHorrorManager } from './entities/NPCAndHorrorManager.js';
import { AudioEngine } from './systems/AudioEngine.js';
import { SaveManager } from './systems/SaveManager.js';
import { MinimapRenderer } from './systems/MinimapRenderer.js';
import { UIManager } from './ui/UIManager.js';

class Garasi17Game {
  constructor() {
    this.container = document.getElementById('canvas-container');
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    // Batasi pixelRatio <= 1.5 agar tajam namun sangat ringan & stabil 60 FPS di laptop maupun HP!
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.15, 320);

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

    this.inTitlePreview = true;
    this.mode = 'foot';
    this.cameraSubMode = 'third';
    this.footFirstPerson = false;

    this.currentStageId = 'act1_read_note';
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
    this.ui.showTitleScreen(this.saveManager.hasAnySave());

    window.__garasi17 = this;

    this.clock = new THREE.Clock();
    this.elapsedSec = 0;
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  _bindInputs() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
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
        if (!this.ui.el.phoneModal.classList.contains('hidden')) {
          this.ui.closePhoneModal();
        } else if (!this.ui.isBlockingOverlayOpen()) {
          this.ui.openPhoneModal('save');
        }
        return;
      }

      if (this.ui.isBlockingOverlayOpen()) return;

      if (e.code === 'KeyF') this.tryToggleVehicle();
      else if (e.code === 'KeyE') this.tryContextInteract();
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
      if (this.ui.isBlockingOverlayOpen()) return;
      this.pointerLookActive = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.pointerLookActive || this.ui.isBlockingOverlayOpen()) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;

      if (this.mode === 'foot') {
        this.player.lookDelta(dx * 0.0052, dy * 0.0038);
      }
    });

    window.addEventListener('pointerup', () => {
      this.pointerLookActive = false;
    });
  }

  startNewGame() {
    this.audio.init();
    this.audio.playUiClick();

    this.inTitlePreview = false;
    this.mode = 'foot';
    this.cameraSubMode = 'third';
    this.footFirstPerson = false;

    this.vehicles.resetVehiclesToGarage();
    this.vehicles.setOccupied('motor', false);
    this.vehicles.setOccupied('car', false);

    this.player.x = 6.2;
    this.player.z = 48.0;
    this.player.yaw = Math.PI / 2;
    this.player.pitch = 0;
    this.player.setFlashlight(false);

    this.npcs.stopStalker();
    this.world.setAct5Barricade(false);

    this.flags = {};
    this.clues = [];
    this.chats = [...INITIAL_CHATS];
    this.news = [...INITIAL_NEWS];

    this.atmosphere.setImmediateHour(16.5);
    this.enterStage('act1_read_note', true);

    this.ui.showGameHUD();
    this.ui.showToast('🌇 Pukul 16:30 Senja — Periksa meja Garasi No. 17. Motor & Mobil siap dikendarai!');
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
      mapVersion: 2,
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

    this.currentStageId = snap.currentStageId || 'act1_read_note';
    this.mode = snap.mode || 'foot';
    this.cameraSubMode = snap.cameraSubMode || 'third';
    this.footFirstPerson = snap.footFirstPerson ?? false;

    // Migrasi aman jika pengguna memuat koordinat save lama ke peta padat baru
    if (!snap.mapVersion) {
      this.vehicles.resetVehiclesToGarage();
      this.player.x = 6.2;
      this.player.z = 48.0;
    } else {
      this.player.deserialize(snap.player);
      this.vehicles.deserialize(snap.vehicles);
    }

    this.vehicles.setOccupied('motor', this.mode === 'motor');
    this.vehicles.setOccupied('car', this.mode === 'car');
    this.player.setVisible(this.mode === 'foot', this.footFirstPerson);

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
    this.ui.showTitleScreen(this.saveManager.hasAnySave());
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
    if (this.mode === 'foot') {
      this.footFirstPerson = !this.footFirstPerson;
      this.player.setVisible(true, this.footFirstPerson);
      this.ui.showToast(
        this.footFirstPerson ? '👁️ Kamera Jalan Kaki: First-Person' : '👁️ Kamera Jalan Kaki: Third-Person'
      );
    } else {
      this.cameraSubMode = this.cameraSubMode === 'third' ? 'first' : 'third';
      const label =
        this.mode === 'car' && this.cameraSubMode === 'first'
          ? '👁️ Kamera Kabin Mobil & Spion Tengah'
          : this.cameraSubMode === 'first'
            ? '👁️ Kamera Setang Motor (First-Person)'
            : '👁️ Kamera Belakang Kendaraan (Third-Person)';
      this.ui.showToast(label);
    }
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

  triggerHorn() {
    if (this.mode === 'motor' || this.mode === 'car') {
      this.audio.playHorn(this.mode === 'car');
    }
  }

  setQuality(high) {
    this.atmosphere.setShadowQuality(high);
    this.renderer.setPixelRatio(high ? Math.min(window.devicePixelRatio || 1, 1.5) : 1.0);
    this.ui.showToast(high ? '✨ Kualitas Visual: Sinematik PBR' : '⚡ Kualitas Visual: Ringan 60 FPS');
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
    this.ui.showToast('🚗 Motor & Mobil telah dikembalikan ke Garasi No. 17!');
  }

  getNearestEnterableVehicle() {
    if (this.mode !== 'foot') return null;
    const dm = Math.hypot(this.player.x - this.vehicles.motor.x, this.player.z - this.vehicles.motor.z);
    const dc = Math.hypot(this.player.x - this.vehicles.car.x, this.player.z - this.vehicles.car.z);

    if (dm <= 3.1 && dm <= dc) return { type: 'motor', dist: dm };
    if (dc <= 3.8) return { type: 'car', dist: dc };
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

      if (this.atmosphere.nightFactor > 0.45 && !this.player.flashlightOn) {
        this.player.setFlashlight(true);
      }
      this.player.setVisible(true, this.footFirstPerson);
      this.ui.showToast('🅿️ Kendaraan diparkir. Berjalan kaki.');
      return;
    }

    const near = this.getNearestEnterableVehicle();
    if (!near) return;

    this.player.setVisible(false, this.footFirstPerson);
    this.mode = near.type;
    this.cameraSubMode = 'third';
    this.vehicles.setOccupied(near.type, true);

    if (near.type === 'motor') {
      this.ui.showToast('🛵 Mengendarai Motor Bebek Paman (Bisa melewati Portal Gang Sempit!)');
    } else {
      this.ui.showToast('🚗 Mengendarai Mobil Sedan Twincam Paman (Lampu jauh & kabin aman!)');
    }
  }

  getActiveWaypoint() {
    const stage = STORY_STAGES[this.currentStageId];
    if (!stage) return null;

    if (stage.dynamicCarTrunkWaypoint) {
      const c = this.vehicles.car;
      const backX = c.x - Math.sin(c.heading) * 2.4;
      const backZ = c.z - Math.cos(c.heading) * 2.4;
      return { x: backX, z: backZ, label: 'Bagasi Mobil Paman (H 1998 HN)' };
    }
    return stage.waypoint || null;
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

    if (stage.incomingChats && stage.incomingChats.length > 0) {
      for (const ch of stage.incomingChats) {
        this.chats.push(ch);
      }
      this.ui.setUnreadChat(true);
      this.audio.playPhonePing();
      this.ui.showToast(`📱 Pesan baru di Smartphone dari ${stage.incomingChats[0].sender}!`);
    }

    if (stage.onEnterEffect === 'start_climax_chase') {
      this.world.setAct5Barricade(true);
      this.npcs.spawnStalker('chase', 8, -80);
      this.audio.playHorrorStinger();
      this.atmosphere.triggerHorrorPulse(4.0);
    }

    if (stage.instantEnding) {
      this.triggerEnding(stage.instantEnding);
      return;
    }

    if (!skipAutoSave) {
      this.autoSave(`Babak: ${stage.noteTitle}`);
    }
  }

  canTriggerCurrentStage() {
    const stage = STORY_STAGES[this.currentStageId];
    if (!stage) return { canInteract: false, prompt: null };
    const wp = this.getActiveWaypoint();
    if (!wp) return { canInteract: false, prompt: null };

    const pos = this.getActiveWorldPos();
    const dist = Math.hypot(pos.x - wp.x, pos.z - wp.z);
    const radius = stage.triggerRadius || 5.8;

    if (dist > radius) return { canInteract: false, prompt: null };

    if (stage.requiredMode === 'foot_near_car' && this.mode !== 'foot') {
      return {
        canInteract: false,
        prompt: null,
        hint: 'Parkir / turun jalan kaki [F] untuk memeriksa bagasi belakang Mobil!'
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
    this.completeCurrentStageInteraction();
  }

  completeCurrentStageInteraction() {
    const stage = STORY_STAGES[this.currentStageId];
    if (!stage) return;

    if (stage.climaxEscapeType) {
      this._resolveClimaxArrival(stage.climaxEscapeType);
      return;
    }

    if (stage.onCompleteEffect === 'refuel_all') {
      this.vehicles.refuelAll();
      this.ui.showToast('⛽ Tangki Bensin Mobil & Motor telah diisi penuh 100%!');
    } else if (stage.onCompleteEffect === 'spawn_stalker_tail_west') {
      const pos = this.getActiveWorldPos();
      this.npcs.spawnStalker('tail', pos.x - 14, pos.z - 22);
      this.audio.playHorrorStinger();
    } else if (stage.onCompleteEffect === 'horror_stinger_and_stop_stalker') {
      this.npcs.stopStalker();
      this.audio.playHorrorStinger();
      this.atmosphere.triggerHorrorPulse(3.0);
    } else if (stage.onCompleteEffect === 'stop_stalker') {
      this.npcs.stopStalker();
    }

    if (stage.addClue && !this.clues.some((c) => c.id === stage.addClue.id)) {
      this.clues.push(stage.addClue);
    }
    if (stage.setFlag) {
      Object.assign(this.flags, stage.setFlag);
    }

    this.ui.startDialogue(stage.dialogue || [], () => {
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

  triggerEnding(endingId) {
    const endingData = ENDINGS_DATA[endingId];
    if (!endingData) return;

    this.audio.stopDialogueVoice();
    this.npcs.stopStalker();
    this.world.setAct5Barricade(false);
    this.flags.completedEndingVersion1 = endingId;

    this.saveManager.unlockEnding(endingId);
    if (endingId === 'end_bad_framed' || endingId === 'end_bad_missing') {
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
      sprint: Boolean(sprint)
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
      if (this.footFirstPerson && footCamInfo) {
        this.camera.position.set(this.player.x, footCamInfo.eyeY, this.player.z);
        this.camera.lookAt(
          this.player.x + footCamInfo.lookDirX * 10,
          footCamInfo.eyeY + footCamInfo.lookDirY * 10,
          this.player.z + footCamInfo.lookDirZ * 10
        );
      } else {
        const backX = this.player.x - Math.sin(this.player.yaw) * 2.95;
        const backZ = this.player.z - Math.cos(this.player.yaw) * 2.95;
        const safe = this.world.resolveCircleCollision(backX, backZ, 0.25, false);
        this._camPosSmooth.lerp(new THREE.Vector3(safe.x, 2.15, safe.z), Math.min(1, dt * 10));
        this.camera.position.copy(this._camPosSmooth);
        this.camera.lookAt(
          this.player.x + Math.sin(this.player.yaw) * 4,
          1.42 + Math.sin(this.player.pitch) * 2,
          this.player.z + Math.cos(this.player.yaw) * 4
        );
      }
      return;
    }

    const v = this.vehicles.getVehicle(this.mode);
    const fx = Math.sin(v.heading);
    const fz = Math.cos(v.heading);

    if (this.cameraSubMode === 'first') {
      if (this.mode === 'motor') {
        this.camera.position.set(v.x + fx * 0.15, 1.5, v.z + fz * 0.15);
        this.camera.lookAt(v.x + fx * 16, 1.28, v.z + fz * 16);
      } else {
        this.camera.position.set(
          v.x - Math.cos(v.heading) * 0.36 + fx * 0.12,
          1.26,
          v.z + Math.sin(v.heading) * 0.36 + fz * 0.12
        );
        this.camera.lookAt(v.x + fx * 20, 1.14, v.z + fz * 20);
      }
    } else {
      const distBack = this.mode === 'car' ? 6.8 : 4.8;
      const height = this.mode === 'car' ? 2.95 : 2.3;
      const desiredPos = new THREE.Vector3(v.x - fx * distBack, height, v.z - fz * distBack);
      const desiredLook = new THREE.Vector3(v.x + fx * 6.0, 1.15, v.z + fz * 6.0);

      this._camPosSmooth.lerp(desiredPos, Math.min(1, dt * 8.5));
      this._camLookSmooth.lerp(desiredLook, Math.min(1, dt * 12));
      this.camera.position.copy(this._camPosSmooth);
      this.camera.lookAt(this._camLookSmooth);
    }
  }

  animate() {
    requestAnimationFrame(this.animate);

    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsedSec += dt;
    this.world.updateAnimatedProps(this.elapsedSec);

    if (this.inTitlePreview) {
      this.atmosphere.update(dt, 11, 48, this.elapsedSec, 0);
      this.npcs.update(dt, { x: 11, z: 48 }, 'foot', this.atmosphere.nightFactor, null);
      this._updateCamera(dt, null);
      this.renderer.render(this.scene, this.camera);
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
          }
        });

    if (npcStatus.caughtPlayer && !paused) {
      this.triggerEnding('end_bad_missing');
      return;
    }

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

    this.audio.updateContinuous({
      mode: paused ? 'none' : this.mode,
      speedKmh,
      nightFactor: this.atmosphere.nightFactor,
      isChased: npcStatus.stalkerActive && npcStatus.stalkerMode === 'chase',
      isWalking: !paused && this.mode === 'foot' && this.player.isWalking,
      dt
    });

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
      stage: STORY_STAGES[this.currentStageId],
      interactPrompt: stageCheck.prompt,
      vehiclePrompt,
      isChased: npcStatus.stalkerActive && npcStatus.stalkerMode === 'chase',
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

    this._updateCamera(dt, footCamInfo);
    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new Garasi17Game();
});
