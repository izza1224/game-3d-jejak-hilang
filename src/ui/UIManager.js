import { FLOWCHART_NODES } from '../data/storyScript.js';
import { BAKSO_MENUS, BAKSO_MENU_LIST, formatOrderSummary } from '../data/baksoMenuData.js';

const APP_HEADERS = {
  save: { icon: '💾', title: 'Cloud Save & Memori', sub: 'Simpan & Lanjut Kapan Saja' },
  chat: { icon: '💬', title: 'OteweChat Messenger', sub: 'Online • Distrik Yudistira' },
  clues: { icon: '🔍', title: 'Catatan & Berita Kota', sub: 'Catatan Warung Bakso Raka' },
  flowchart: { icon: '🌳', title: 'Peta Alur 5 Malam', sub: 'Jalur A & B • 4 Ending' },
  settings: { icon: '⚙️', title: 'Setelan Perangkat', sub: 'Kontrol, Audio & Visual' }
};

function formatRupiah(amount) {
  return 'Rp ' + Math.round(amount || 0).toLocaleString('id-ID');
}

export class UIManager {
  constructor(callbacks) {
    this.cb = callbacks;
    this.touchModeSetting = 'auto';
    this.grainEnabled = true;
    this.isTouchDevice =
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth <= 860;

    this.touchState = {
      steerLeft: false,
      steerRight: false,
      gas: false,
      brake: false,
      ebrake: false,
      walkUp: false,
      walkDown: false,
      walkLeft: false,
      walkRight: false,
      sprint: false
    };

    this.activeDialogueQueue = [];
    this.activeDialogueIndex = 0;
    this.onDialogueDone = null;
    this.toastTimer = null;

    // State modal meracik bakso 5 langkah (draft tersimpan saat ditutup sementara untuk cek nota!)
    this.hasCookDraft = false;
    this.cookState = {
      step: 1,
      isTakeaway: false,
      menuId: 'bakso_biasa',
      kuahBanyak: false,
      pedas: true,
      kecap: true
    };
    this.onCookComplete = null;
    this.onRecapContinue = null;

    this._cacheElements();
    this._initFilmGrainTexture();
    this._bindEvents();
  }

  _cacheElements() {
    this.el = {
      filmGrain: document.getElementById('film-grain-layer'),
      titleScreen: document.getElementById('title-screen'),
      btnContinueLast: document.getElementById('btn-continue-last'),
      btnNewGame: document.getElementById('btn-new-game'),
      btnOpenNightSelect: document.getElementById('btn-open-night-select'),
      btnOpenLoadTitle: document.getElementById('btn-open-load-title'),
      btnOpenFlowchartTitle: document.getElementById('btn-open-flowchart-title'),

      ordersHudPanel: document.getElementById('orders-hud-panel'),
      hudMoneyBadge: document.getElementById('hud-money-badge'),
      hudShiftProgress: document.getElementById('hud-shift-progress'),
      hudCarriedDish: document.getElementById('hud-carried-dish'),
      hudCarriedLabel: document.getElementById('hud-carried-label'),
      btnDiscardDish: document.getElementById('btn-discard-dish'),
      ordersCardsList: document.getElementById('orders-cards-list'),

      cookingModal: document.getElementById('cooking-modal'),
      btnMinimizeCooking: document.getElementById('btn-minimize-cooking'),
      btnCloseCooking: document.getElementById('btn-close-cooking'),
      cookingOrdersRef: document.getElementById('cooking-orders-ref'),
      cookingStepper: document.getElementById('cooking-stepper'),
      cookingStepBody: document.getElementById('cooking-step-body'),
      cookingPreviewPill: document.getElementById('cooking-preview-pill'),
      btnCookPrev: document.getElementById('btn-cook-prev'),
      btnCookNext: document.getElementById('btn-cook-next'),

      nightRecapOverlay: document.getElementById('night-recap-overlay'),
      recapBadge: document.getElementById('recap-badge'),
      recapTitle: document.getElementById('recap-title'),
      recapSubtitle: document.getElementById('recap-subtitle'),
      recapEarnings: document.getElementById('recap-earnings'),
      recapTips: document.getElementById('recap-tips'),
      recapPerfect: document.getElementById('recap-perfect'),
      recapTotalMoney: document.getElementById('recap-total-money'),
      btnRecapContinue: document.getElementById('btn-recap-continue'),

      hud: document.getElementById('game-hud'),
      fppCrosshair: document.getElementById('fpp-crosshair'),
      fppAimLabel: document.getElementById('fpp-aim-label'),
      vignette: document.getElementById('horror-vignette'),
      rearviewMirror: document.getElementById('car-rearview-mirror'),
      mirrorStalkerLights: document.getElementById('mirror-stalker-lights'),
      mirrorApparition: document.getElementById('mirror-apparition-silhouette'),

      modeBadge: document.getElementById('hud-mode-badge'),
      btnQuickSave: document.getElementById('btn-quick-save'),
      navArrow: document.getElementById('nav-arrow-icon'),
      distance: document.getElementById('hud-distance'),
      streetName: document.getElementById('hud-street-name'),
      clockPill: document.getElementById('hud-clock-pill'),

      btnPauseMenu: document.getElementById('btn-pause-menu'),
      btnToggleCamera: document.getElementById('btn-toggle-camera'),
      btnOpenPhone: document.getElementById('btn-open-phone'),
      phoneUnreadDot: document.getElementById('phone-unread-dot'),
      btnToggleLight: document.getElementById('btn-toggle-light'),
      btnHorn: document.getElementById('btn-horn'),

      toast: document.getElementById('hud-toast'),
      btnOpenCluesQuick: document.getElementById('btn-open-clues-quick'),
      actTag: document.getElementById('hud-act-tag'),
      missionTitle: document.getElementById('hud-mission-title'),
      missionDesc: document.getElementById('hud-mission-desc'),

      btnContextInteract: document.getElementById('btn-context-interact'),
      btnContextVehicle: document.getElementById('btn-context-vehicle'),

      speedoWidget: document.getElementById('speedometer-widget'),
      speedVal: document.getElementById('hud-speed'),
      speedLimit: document.getElementById('hud-speed-limit'),
      fuelVal: document.getElementById('hud-fuel'),

      touchLeftDriving: document.getElementById('touch-left-driving'),
      touchLeftWalking: document.getElementById('touch-left-walking'),
      touchRightDriving: document.getElementById('touch-right-driving'),
      touchRightWalking: document.getElementById('touch-right-walking'),

      dialogueOverlay: document.getElementById('dialogue-overlay'),
      dialogueSpeaker: document.getElementById('dialogue-speaker'),
      dialogueText: document.getElementById('dialogue-text'),
      dialogueCounter: document.getElementById('dialogue-step-counter'),
      btnDialogueNext: document.getElementById('btn-dialogue-next'),
      btnReplayVoice: document.getElementById('btn-replay-voice'),

      choiceOverlay: document.getElementById('choice-overlay'),
      choiceBadge: document.getElementById('choice-layer-badge'),
      choiceQuestion: document.getElementById('choice-question'),
      choiceList: document.getElementById('choice-options-list'),

      phoneModal: document.getElementById('phone-modal'),
      phoneAppIcon: document.getElementById('phone-app-icon'),
      phoneHeaderTitle: document.getElementById('phone-header-title'),
      phoneAppSubtitle: document.getElementById('phone-app-subtitle'),
      phoneHeaderClock: document.getElementById('phone-header-clock'),
      btnClosePhone: document.getElementById('btn-close-phone'),
      btnHomebarClose: document.getElementById('btn-homebar-close'),
      saveSlotsContainer: document.getElementById('save-slots-container'),
      btnExportCode: document.getElementById('btn-export-code'),
      btnImportCode: document.getElementById('btn-import-code'),
      saveCodeTextarea: document.getElementById('save-code-textarea'),
      chatList: document.getElementById('chat-messages-list'),
      cluesList: document.getElementById('clues-list'),
      newsList: document.getElementById('news-list'),
      flowchartSummary: document.getElementById('flowchart-progress-summary'),
      flowchartTree: document.getElementById('flowchart-tree-container'),

      btnToggleVoice: document.getElementById('btn-toggle-voice'),
      inputGeminiKey: document.getElementById('input-gemini-tts-key'),
      btnSaveGeminiKey: document.getElementById('btn-save-gemini-key'),
      btnToggleGrain: document.getElementById('btn-toggle-grain'),
      selectTouchMode: document.getElementById('select-touch-mode'),
      selectQualityMode: document.getElementById('select-quality-mode'),
      btnToggleMute: document.getElementById('btn-toggle-mute'),
      btnRescueVehicles: document.getElementById('btn-rescue-vehicles'),
      btnBackToTitle: document.getElementById('btn-back-to-title'),

      endingScreen: document.getElementById('ending-screen'),
      endingBadge: document.getElementById('ending-badge'),
      endingTitle: document.getElementById('ending-title'),
      endingSummary: document.getElementById('ending-summary'),
      endingCliffTitle: document.getElementById('ending-cliffhanger-title'),
      endingCliffText: document.getElementById('ending-cliffhanger-text'),
      endingStatsBar: document.getElementById('ending-stats-bar'),
      btnEndingNightSelect: document.getElementById('btn-ending-night-select'),
      btnEndingReloadChoice: document.getElementById('btn-ending-reload-choice'),
      btnEndingFlowchart: document.getElementById('btn-ending-view-flowchart'),
      btnEndingExportV2: document.getElementById('btn-ending-export-v2'),
      btnEndingMainMenu: document.getElementById('btn-ending-main-menu'),

      nightSelectModal: document.getElementById('night-select-modal'),
      btnCloseNightSelect: document.getElementById('btn-close-night-select'),
      nightSelectList: document.getElementById('night-select-list')
    };
  }

  _initFilmGrainTexture() {
    if (!this.el.filmGrain) return;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    this.el.filmGrain.style.backgroundImage = `url(${c.toDataURL()})`;
  }

  _bindHoldButton(btnId, stateKey) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    const setTrue = (e) => {
      e.preventDefault();
      this.touchState[stateKey] = true;
    };
    const setFalse = (e) => {
      e.preventDefault();
      this.touchState[stateKey] = false;
    };
    btn.addEventListener('pointerdown', setTrue);
    btn.addEventListener('pointerup', setFalse);
    btn.addEventListener('pointercancel', setFalse);
    btn.addEventListener('pointerleave', setFalse);
  }

  _bindEvents() {
    this.el.btnNewGame.addEventListener('click', () => this.cb.onStartNewGame());
    this.el.btnContinueLast.addEventListener('click', () => this.cb.onContinueLastSave());
    if (this.el.btnOpenNightSelect) {
      this.el.btnOpenNightSelect.addEventListener('click', () => this.openNightSelectModal());
    }
    if (this.el.btnEndingNightSelect) {
      this.el.btnEndingNightSelect.addEventListener('click', () => this.openNightSelectModal());
    }
    if (this.el.btnCloseNightSelect) {
      this.el.btnCloseNightSelect.addEventListener('click', () => this.closeNightSelectModal());
    }
    this.el.btnOpenLoadTitle.addEventListener('click', () => this.openPhoneModal('save'));
    this.el.btnOpenFlowchartTitle.addEventListener('click', () => this.openPhoneModal('flowchart'));

    this.el.btnQuickSave.addEventListener('click', () => this.cb.onQuickSave());
    this.el.btnPauseMenu.addEventListener('click', () => this.openPhoneModal('save'));
    this.el.btnOpenPhone.addEventListener('click', () => {
      this.setUnreadChat(false);
      this.openPhoneModal('chat');
    });
    this.el.btnOpenCluesQuick.addEventListener('click', () => this.openPhoneModal('clues'));

    this.el.btnToggleCamera.addEventListener('click', () => this.cb.onToggleCamera());
    this.el.btnToggleLight.addEventListener('click', () => this.cb.onToggleLight());
    this.el.btnHorn.addEventListener('click', () => this.cb.onHorn());

    this.el.btnContextInteract.addEventListener('click', () => this.cb.onContextInteract());
    this.el.btnContextVehicle.addEventListener('click', () => this.cb.onContextVehicle());

    if (this.el.btnDiscardDish) {
      this.el.btnDiscardDish.addEventListener('click', () => {
        if (this.cb.onDiscardDish) this.cb.onDiscardDish();
      });
    }
    if (this.el.btnMinimizeCooking) {
      this.el.btnMinimizeCooking.addEventListener('click', () => {
        this.closeCookingModal(true);
        this.showToast('📝 Racikan disimpan sementara! Lihat nota pesanan di kiri atas lalu tekan [E] di Gerobak untuk lanjut.', 3800);
      });
    }
    if (this.el.btnCloseCooking) {
      this.el.btnCloseCooking.addEventListener('click', () => this.closeCookingModal(false));
    }
    if (this.el.btnCookPrev) {
      this.el.btnCookPrev.addEventListener('click', () => this._cookPrevStep());
    }
    if (this.el.btnCookNext) {
      this.el.btnCookNext.addEventListener('click', () => this._cookNextStep());
    }
    if (this.el.btnRecapContinue) {
      this.el.btnRecapContinue.addEventListener('click', () => {
        this.el.nightRecapOverlay.classList.add('hidden');
        const cb = this.onRecapContinue;
        this.onRecapContinue = null;
        if (cb) cb();
      });
    }

    this.el.btnDialogueNext.addEventListener('click', () => this.advanceDialogue());
    this.el.btnReplayVoice.addEventListener('click', () => {
      const item = this.activeDialogueQueue[this.activeDialogueIndex];
      if (item && this.cb.onSpeakLine) {
        this.cb.onSpeakLine(item.speaker, item.text);
      }
    });

    this.el.btnClosePhone.addEventListener('click', () => this.closePhoneModal());
    this.el.btnHomebarClose.addEventListener('click', () => this.closePhoneModal());

    document.querySelectorAll('.phone-tab').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        this.switchPhoneTab(tabBtn.dataset.tab);
      });
    });

    this.el.btnExportCode.addEventListener('click', () => {
      const code = this.cb.onExportSaveCode();
      this.el.saveCodeTextarea.value = code;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      this.showToast('📋 Kode Save berhasil dibuat & disalin!');
    });

    this.el.btnImportCode.addEventListener('click', () => {
      const raw = this.el.saveCodeTextarea.value;
      if (!raw.trim()) {
        this.showToast('⚠️ Tempel Kode Save terlebih dahulu di kotak teks.');
        return;
      }
      this.cb.onImportSaveCode(raw);
    });

    this.el.btnToggleVoice.addEventListener('click', () => {
      const enabled = this.cb.onToggleVoice();
      this.el.btnToggleVoice.textContent = enabled ? 'Aktif' : 'Nonaktif';
    });

    this.el.btnSaveGeminiKey.addEventListener('click', () => {
      if (this.cb.onSaveGeminiKey) {
        this.cb.onSaveGeminiKey(this.el.inputGeminiKey.value);
      }
    });

    this.el.btnToggleGrain.addEventListener('click', () => {
      this.grainEnabled = !this.grainEnabled;
      this.el.filmGrain.classList.toggle('hidden', !this.grainEnabled);
      this.el.btnToggleGrain.textContent = this.grainEnabled ? 'Aktif' : 'Mati';
    });

    this.el.selectTouchMode.addEventListener('change', (e) => {
      this.touchModeSetting = e.target.value;
      this.cb.onRefreshHUD();
    });

    this.el.selectQualityMode.addEventListener('change', (e) => {
      this.cb.onChangeQuality(e.target.value === 'high');
    });

    this.el.btnToggleMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.el.btnToggleMute.textContent = muted ? 'Senyap' : 'Aktif';
    });

    this.el.btnRescueVehicles.addEventListener('click', () => {
      this.cb.onRescueVehicles();
      this.closePhoneModal();
    });

    this.el.btnBackToTitle.addEventListener('click', () => {
      this.closePhoneModal();
      this.cb.onReturnToTitle();
    });

    this.el.btnEndingReloadChoice.addEventListener('click', () => this.cb.onReloadBeforeChoice());
    this.el.btnEndingFlowchart.addEventListener('click', () => this.openPhoneModal('flowchart'));
    this.el.btnEndingExportV2.addEventListener('click', () => {
      const code = this.cb.onExportSaveCode();
      if (navigator.clipboard) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      this.openPhoneModal('save');
      this.el.saveCodeTextarea.value = code;
      this.showToast('📋 Data Save Versi 1 siap dibawa ke Versi 2!');
    });
    this.el.btnEndingMainMenu.addEventListener('click', () => this.cb.onReturnToTitle());

    this._bindHoldButton('touch-steer-left', 'steerLeft');
    this._bindHoldButton('touch-steer-right', 'steerRight');
    this._bindHoldButton('touch-gas', 'gas');
    this._bindHoldButton('touch-brake', 'brake');
    this._bindHoldButton('touch-ebrake', 'ebrake');

    this._bindHoldButton('touch-walk-up', 'walkUp');
    this._bindHoldButton('touch-walk-down', 'walkDown');
    this._bindHoldButton('touch-walk-left', 'walkLeft');
    this._bindHoldButton('touch-walk-right', 'walkRight');
    this._bindHoldButton('touch-sprint', 'sprint');

    document.querySelectorAll('#game-hud button').forEach((btn) => {
      btn.addEventListener('click', (e) => e.currentTarget.blur());
    });

    window.addEventListener('resize', () => {
      this.isTouchDevice =
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.innerWidth <= 860;
    });
  }

  shouldShowTouchControls() {
    if (this.touchModeSetting === 'on') return true;
    if (this.touchModeSetting === 'off') return false;
    return this.isTouchDevice;
  }

  resetTouchInputs() {
    for (const k of Object.keys(this.touchState)) {
      this.touchState[k] = false;
    }
  }

  refreshTitleContinueButton(hasSave) {
    this.el.btnContinueLast.classList.toggle('hidden', !hasSave);
  }

  showTitleScreen(hasSave, hasCompleted = false) {
    this.refreshTitleContinueButton(hasSave);
    if (this.el.btnOpenNightSelect) {
      this.el.btnOpenNightSelect.classList.toggle('hidden', !hasCompleted);
    }
    this.el.titleScreen.classList.remove('hidden');
    this.el.hud.classList.add('hidden');
    this.el.endingScreen.classList.add('hidden');
    this.el.rearviewMirror.classList.add('hidden');
  }

  openNightSelectModal() {
    if (!this.el.nightSelectModal || !this.el.nightSelectList) return;
    this.resetTouchInputs();
    const nights = [
      { stageId: 'm1_open_warung', tag: 'Malam 1', title: 'Buka Perdana Warung Bakso', desc: 'Belajar meracik bakso 5 langkah, melayani 6 warga, & dengar cerita rawan begal.', routePath: null, startMoney: 50000 },
      { stageId: 'm2_open_warung', tag: 'Malam 2', title: 'Dicegat Begal di Jalan Arjuna', desc: 'Antar pesanan malam ke ujung jalan sepi, lalu kabur naik Motor ke warung!', routePath: null, startMoney: 160000 },
      { stageId: 'm3_open_warung', tag: 'Malam 3', title: 'Mata di Seberang Jalan (Pilihan 1)', desc: 'Begal mengawasi warung; tentukan Jalur A (Ronda) atau Jalur B (Selidiki Sendiri).', routePath: null, startMoney: 270000 },
      { stageId: 'm4a_open_warung', tag: 'Malam 4A • Jalur A', title: 'Warung Jadi Pos Ronda', desc: 'Antar bakso ke 3 Pos Ronda warga & temukan kejanggalan jadwal ronda bocor.', routePath: 'A', startMoney: 380000 },
      { stageId: 'm5a_open_warung', tag: 'Malam 5A • Jalur A', title: 'Listrik Padam Total (Pilihan 2A)', desc: 'Hadapi begal saat listrik padam: Kepung Bersama Warga (Good) atau Kejar Sendirian (Bad).', routePath: 'A', startMoney: 490000 },
      { stageId: 'm4b_open_warung', tag: 'Malam 4B • Jalur B', title: 'Gudang Rampasan Tepi Kanal', desc: 'Antar pesanan ke area rawan lalu buntuti motor hitam ke Gudang Tua Tepi Kanal.', routePath: 'B', startMoney: 380000 },
      { stageId: 'm5b_open_warung', tag: 'Malam 5B • Jalur B', title: 'Nota Tantangan Begal (Pilihan 2B)', desc: 'Terima nota tantangan: Pancing ke Pos Polisi (Good) atau Temui di Gudang (Bad).', routePath: 'B', startMoney: 490000 }
    ];

    this.el.nightSelectList.innerHTML = '';
    for (const item of nights) {
      const btn = document.createElement('button');
      btn.className = 'night-select-item';
      btn.innerHTML = `
        <div class="night-select-item-top">
          <span>${item.title}</span>
          <span class="order-seat-badge">${item.tag}</span>
        </div>
        <div class="night-select-item-sub">${item.desc}</div>
      `;
      btn.addEventListener('click', () => {
        this.closeNightSelectModal();
        if (this.cb.onSelectNight) this.cb.onSelectNight(item);
      });
      this.el.nightSelectList.appendChild(btn);
    }

    this.el.nightSelectModal.classList.remove('hidden');
  }

  closeNightSelectModal() {
    if (this.el.nightSelectModal) {
      this.el.nightSelectModal.classList.add('hidden');
    }
  }

  showGameHUD() {
    this.el.titleScreen.classList.add('hidden');
    this.el.endingScreen.classList.add('hidden');
    this.el.hud.classList.remove('hidden');
  }

  showToast(msg, durationMs = 3400) {
    this.el.toast.textContent = msg;
    this.el.toast.classList.remove('hidden');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.el.toast.classList.add('hidden');
    }, durationMs);
  }

  setUnreadChat(hasUnread) {
    this.el.phoneUnreadDot.classList.toggle('hidden', !hasUnread);
  }

  isBlockingOverlayOpen() {
    return (
      !this.el.titleScreen.classList.contains('hidden') ||
      !this.el.dialogueOverlay.classList.contains('hidden') ||
      !this.el.choiceOverlay.classList.contains('hidden') ||
      !this.el.phoneModal.classList.contains('hidden') ||
      !this.el.endingScreen.classList.contains('hidden') ||
      (this.el.cookingModal && !this.el.cookingModal.classList.contains('hidden')) ||
      (this.el.nightRecapOverlay && !this.el.nightRecapOverlay.classList.contains('hidden')) ||
      (this.el.nightSelectModal && !this.el.nightSelectModal.classList.contains('hidden'))
    );
  }

  // ==================== HUD WARUNG BAKSO & BAR KESABARAN ====================
  updateWarungHUD(shop, showPanel) {
    if (!this.el.ordersHudPanel) return;
    if (!showPanel || !shop) {
      this.el.ordersHudPanel.classList.add('hidden');
      this._lastWarungSig = '';
      return;
    }

    // Throttle DOM rebuild agar 60 FPS tetap sangat ringan di PC maupun HP
    const sig = `${shop.totalMoney}|${shop.completedCount}/${shop.totalCustomersForNight}|${
      shop.heldBowl ? JSON.stringify(shop.heldBowl) : 'none'
    }|${shop.activeOrders.map((o) => `${o.id}:${o.state}:${Math.round(o.patience)}`).join(',')}`;
    if (sig === this._lastWarungSig) return;
    this._lastWarungSig = sig;

    this.el.ordersHudPanel.classList.remove('hidden');
    this.el.hudMoneyBadge.textContent = `💰 ${formatRupiah(shop.totalMoney)}`;
    this.el.hudShiftProgress.textContent = `🍜 ${shop.completedCount}/${shop.totalCustomersForNight}`;

    const hb = shop.heldBowl;
    if (shop.carriedDish) {
      const m = BAKSO_MENUS[shop.carriedDish.menuId] || BAKSO_MENUS.bakso_biasa;
      const pack = shop.carriedDish.isTakeaway ? '🛍️ Bungkus' : '🥣 Siap Antar';
      const tags = [];
      tags.push(shop.carriedDish.pedas ? 'Pedas' : 'Tdk pedas');
      if (shop.carriedDish.kecap) tags.push('Kecap');
      else tags.push('Tnp kecap');
      tags.push(shop.carriedDish.kuahBanyak ? 'Kuah byk' : 'Kuah nrml');
      this.el.hudCarriedLabel.textContent = `${pack}: ${m.name} (${tags.join(', ')})`;
      this.el.hudCarriedDish.classList.remove('hidden');
    } else if (hb && hb.hasBowl) {
      if (!hb.menuId) {
        this.el.hudCarriedLabel.textContent = '🥣 Mangkok Kosong → Ambil bakso/mie di etalase';
      } else {
        const m = BAKSO_MENUS[hb.menuId] || BAKSO_MENUS.bakso_biasa;
        this.el.hudCarriedLabel.textContent = `🍡 ${m.name} (belum kuah) → Tuang Kuah di Dandang`;
      }
      this.el.hudCarriedDish.classList.remove('hidden');
    } else {
      this.el.hudCarriedDish.classList.add('hidden');
    }

    this.el.ordersCardsList.innerHTML = '';
    for (const ord of shop.activeOrders) {
      const pct = Math.max(0, Math.min(100, Math.round((ord.patience / ord.maxPatience) * 100)));
      const barColor = pct > 55 ? '#16a34a' : pct > 25 ? '#eab308' : '#dc2626';
      const seatLabel = ord.isDelivery ? '🛵 Antar Motor' : ord.table?.label || 'Meja';

      let detailText = '';
      if (ord.state === 'walking_in') {
        detailText = `🚶 Sedang berjalan masuk menuju ${ord.table?.label || 'meja'}...`;
      } else if (ord.state === 'waiting_order') {
        detailText = '📝 Sudah duduk — hampiri meja [E] untuk catat pesanan.';
      } else if (ord.isDelivery) {
        detailText = `📦 ${formatOrderSummary(ord)} → ${ord.deliveryPoint?.label || 'Alamat'}`;
      } else {
        detailText = `🍲 ${formatOrderSummary(ord)}`;
      }

      const card = document.createElement('div');
      card.className = `order-hud-card ${ord.isDelivery ? 'delivery-card' : ''}`;
      card.innerHTML = `
        <div class="order-hud-top">
          <span>${ord.customerName}</span>
          <span class="order-seat-badge ${ord.isDelivery ? 'delivery-badge' : ''}">${seatLabel}</span>
        </div>
        <div class="order-hud-detail">${detailText}</div>
        <div class="patience-track">
          <div class="patience-fill" style="width:${pct}%;background:${barColor};"></div>
        </div>
      `;
      this.el.ordersCardsList.appendChild(card);
    }
  }

  // ==================== MODAL MERACIK BAKSO 5 LANGKAH ====================
  openCookingModal(activeOrders, onComplete) {
    this.resetTouchInputs();
    this.onCookComplete = onComplete;

    // Jika sebelumnya ditutup sementara pakai "Cek Nota", lanjutkan racikan terakhir tanpa reset!
    if (!this.hasCookDraft) {
      this.cookState = {
        step: 1,
        isTakeaway: false,
        menuId: 'bakso_biasa',
        kuahBanyak: false,
        pedas: true,
        kecap: true
      };
      this.hasCookDraft = true;
    }

    // Referensi nota pesanan aktif tampil jelas dengan badge permintaan khusus
    const activeKnown = (activeOrders || []).filter((o) => o.state !== 'waiting_order' && o.state !== 'walking_in');
    if (activeKnown.length === 0) {
      this.el.cookingOrdersRef.innerHTML =
        '<strong>💡 Nota Pesanan:</strong> Belum ada pesanan tercatat. Hampiri pelanggan yang sudah duduk [E] dulu agar tahu pesanannya!';
    } else {
      const lines = activeKnown.map((o) => {
        const menu = BAKSO_MENUS[o.menuId] || BAKSO_MENUS.bakso_biasa;
        const tag = o.isDelivery ? '🛵 Bungkus Antar' : `🪑 ${o.table?.label || 'Meja'}`;
        const chips = [
          `<span class="cook-ref-chip">${menu.icon} ${menu.name}</span>`,
          `<span class="cook-ref-chip">${o.tidakPedas ? '😌 Tidak Pedas' : '🌶️ Pedas'}</span>`,
          `<span class="cook-ref-chip">${o.tanpaKecap ? '🚫 Tanpa Kecap' : '🫙 Pakai Kecap'}</span>`,
          `<span class="cook-ref-chip">${o.kuahBanyak ? '🍲 Kuah Banyak' : '🥄 Kuah Normal'}</span>`
        ].join('');
        return `<div><strong>📝 Nota ${tag} (${o.customerName}):</strong><div style="margin-top:3px;">${chips}</div></div>`;
      });
      this.el.cookingOrdersRef.innerHTML = lines.join('');
    }

    this._renderCookingStep();
    this.el.cookingModal.classList.remove('hidden');
  }

  closeCookingModal(keepDraft = false) {
    this.el.cookingModal.classList.add('hidden');
    if (!keepDraft) {
      this.hasCookDraft = false;
    }
    this.onCookComplete = null;
  }

  _cookPrevStep() {
    if (this.cookState.step > 1) {
      this.cookState.step--;
      this._renderCookingStep();
    }
  }

  _cookNextStep() {
    if (this.cookState.step < 5) {
      const sfxMap = { 1: 'bowl', 2: 'fill', 3: 'broth', 4: 'seasoning' };
      if (this.cb.onCookStepSfx) this.cb.onCookStepSfx(sfxMap[this.cookState.step]);
      this.cookState.step++;
      this._renderCookingStep();
    } else {
      // Langkah 5: Sajikan!
      if (this.cb.onCookStepSfx) this.cb.onCookStepSfx('serve');
      const dish = {
        isTakeaway: Boolean(this.cookState.isTakeaway),
        menuId: this.cookState.menuId,
        kuahBanyak: Boolean(this.cookState.kuahBanyak),
        pedas: Boolean(this.cookState.pedas),
        kecap: Boolean(this.cookState.kecap)
      };
      const done = this.onCookComplete;
      this.closeCookingModal();
      if (done) done(dish);
    }
  }

  _renderCookingStep() {
    const s = this.cookState;
    const pills = this.el.cookingStepper.querySelectorAll('.cook-step-pill');
    pills.forEach((p) => {
      const n = Number(p.dataset.step);
      p.classList.toggle('active', n === s.step);
      p.classList.toggle('done', n < s.step);
    });

    this.el.btnCookPrev.style.visibility = s.step === 1 ? 'hidden' : 'visible';
    this.el.btnCookNext.textContent = s.step === 5 ? '🔔 Sajikan Sekarang!' : 'Lanjut ▸';

    const menuObj = BAKSO_MENUS[s.menuId] || BAKSO_MENUS.bakso_biasa;
    this.el.cookingPreviewPill.textContent = `${s.isTakeaway ? '🛍️ Bungkus' : '🥣 Mangkok'} • ${menuObj.name}`;

    const body = this.el.cookingStepBody;
    body.innerHTML = '';

    if (s.step === 1) {
      body.innerHTML = '<div class="cook-step-heading">Langkah 1/5 — Ambil Mangkok atau Bungkus Antar:</div>';
      const grid = document.createElement('div');
      grid.className = 'cook-options-grid';
      const opts = [
        { val: false, title: '🥣 Ambil Mangkok Keramik', sub: 'Untuk pelanggan makan di meja warung.' },
        { val: true, title: '🛍️ Bungkus Plastik Antar', sub: 'Untuk pesanan antar naik Motor ke alamat warga.' }
      ];
      for (const o of opts) {
        const b = document.createElement('button');
        b.className = `cook-choice-btn ${s.isTakeaway === o.val ? 'selected' : ''}`;
        b.innerHTML = `<div class="cook-choice-title">${o.title}</div><div class="cook-choice-sub">${o.sub}</div>`;
        b.addEventListener('click', () => {
          s.isTakeaway = o.val;
          if (this.cb.onCookStepSfx) this.cb.onCookStepSfx('bowl');
          this._renderCookingStep();
        });
        grid.appendChild(b);
      }
      body.appendChild(grid);
    } else if (s.step === 2) {
      body.innerHTML = '<div class="cook-step-heading">Langkah 2/5 — Masukkan Isi Menu Bakso:</div>';
      const grid = document.createElement('div');
      grid.className = 'cook-options-grid';
      for (const m of BAKSO_MENU_LIST) {
        const b = document.createElement('button');
        b.className = `cook-choice-btn ${s.menuId === m.id ? 'selected' : ''}`;
        b.innerHTML = `
          <div class="cook-choice-title">${m.icon} ${m.name}</div>
          <div class="cook-choice-sub">${m.desc} • <strong>${formatRupiah(m.price)}</strong></div>
        `;
        b.addEventListener('click', () => {
          s.menuId = m.id;
          if (this.cb.onCookStepSfx) this.cb.onCookStepSfx('fill');
          this._renderCookingStep();
        });
        grid.appendChild(b);
      }
      body.appendChild(grid);
    } else if (s.step === 3) {
      body.innerHTML = '<div class="cook-step-heading">Langkah 3/5 — Tuang Kuah Kaldu Panas:</div>';
      const grid = document.createElement('div');
      grid.className = 'cook-options-grid';
      const opts = [
        { val: false, title: '🥄 Kuah Normal', sub: 'Takaran kuah kaldu standar 2 sendok sayur.' },
        { val: true, title: '🍲 Kuah Banyak', sub: 'Tuang ekstra kuah panas segar sampai penuh.' }
      ];
      for (const o of opts) {
        const b = document.createElement('button');
        b.className = `cook-choice-btn ${s.kuahBanyak === o.val ? 'selected' : ''}`;
        b.innerHTML = `<div class="cook-choice-title">${o.title}</div><div class="cook-choice-sub">${o.sub}</div>`;
        b.addEventListener('click', () => {
          s.kuahBanyak = o.val;
          if (this.cb.onCookStepSfx) this.cb.onCookStepSfx('broth');
          this._renderCookingStep();
        });
        grid.appendChild(b);
      }
      body.appendChild(grid);
    } else if (s.step === 4) {
      body.innerHTML = '<div class="cook-step-heading">Langkah 4/5 — Atur Bumbu Sambal & Kecap:</div>';
      const grid = document.createElement('div');
      grid.className = 'cook-options-grid';

      const bPedas = document.createElement('button');
      bPedas.className = `cook-choice-btn ${s.pedas ? 'selected' : ''}`;
      bPedas.innerHTML = '<div class="cook-choice-title">🌶️ Pakai Sambal (Pedas)</div><div class="cook-choice-sub">Tambahkan sambal rawit segar.</div>';
      bPedas.addEventListener('click', () => {
        s.pedas = true;
        if (this.cb.onCookStepSfx) this.cb.onCookStepSfx('seasoning');
        this._renderCookingStep();
      });

      const bNoPedas = document.createElement('button');
      bNoPedas.className = `cook-choice-btn ${!s.pedas ? 'selected' : ''}`;
      bNoPedas.innerHTML = '<div class="cook-choice-title">😌 Tidak Pedas</div><div class="cook-choice-sub">Tanpa sambal sama sekali.</div>';
      bNoPedas.addEventListener('click', () => {
        s.pedas = false;
        if (this.cb.onCookStepSfx) this.cb.onCookStepSfx('seasoning');
        this._renderCookingStep();
      });

      const bKecap = document.createElement('button');
      bKecap.className = `cook-choice-btn ${s.kecap ? 'selected' : ''}`;
      bKecap.innerHTML = '<div class="cook-choice-title">🫙 Pakai Kecap Manis</div><div class="cook-choice-sub">Tambahkan kecap manis standar.</div>';
      bKecap.addEventListener('click', () => {
        s.kecap = true;
        if (this.cb.onCookStepSfx) this.cb.onCookStepSfx('seasoning');
        this._renderCookingStep();
      });

      const bNoKecap = document.createElement('button');
      bNoKecap.className = `cook-choice-btn ${!s.kecap ? 'selected' : ''}`;
      bNoKecap.innerHTML = '<div class="cook-choice-title">🚫 Tanpa Kecap</div><div class="cook-choice-sub">Kuah bening tanpa kecap manis.</div>';
      bNoKecap.addEventListener('click', () => {
        s.kecap = false;
        if (this.cb.onCookStepSfx) this.cb.onCookStepSfx('seasoning');
        this._renderCookingStep();
      });

      grid.appendChild(bPedas);
      grid.appendChild(bNoPedas);
      grid.appendChild(bKecap);
      grid.appendChild(bNoKecap);
      body.appendChild(grid);
    } else if (s.step === 5) {
      body.innerHTML = `
        <div class="cook-step-heading">Langkah 5/5 — Cek Ulang & Sajikan!</div>
        <div class="cook-summary-box">
          <div><strong>Wadah:</strong> ${s.isTakeaway ? '🛍️ Bungkus Plastik (Antar Motor)' : '🥣 Mangkok Keramik (Makan di Tempat)'}</div>
          <div><strong>Menu:</strong> ${menuObj.icon} ${menuObj.name} (${formatRupiah(menuObj.price)})</div>
          <div><strong>Kuah:</strong> ${s.kuahBanyak ? '🍲 Kuah Banyak' : '🥄 Kuah Normal'}</div>
          <div><strong>Sambal:</strong> ${s.pedas ? '🌶️ Pedas (Pakai Sambal)' : '😌 Tidak Pedas'}</div>
          <div><strong>Kecap:</strong> ${s.kecap ? '🫙 Pakai Kecap Manis' : '🚫 Tanpa Kecap'}</div>
        </div>
      `;
    }
  }

  // ==================== MODAL REKAP TIDUR / AKHIR MALAM ====================
  showNightRecap({ badge, title, subtitle, earnings, tips, perfectCount, totalServed, totalMoney, buttonLabel }, onContinue) {
    this.resetTouchInputs();
    this.onRecapContinue = onContinue;
    this.el.recapBadge.textContent = badge || '🌙 MALAM SELESAI • AUTO-SAVE TERSIMPAN';
    this.el.recapTitle.textContent = title || 'Istirahat di Kos Melati 13B';
    this.el.recapSubtitle.textContent = subtitle || '';
    this.el.recapEarnings.textContent = formatRupiah(earnings);
    this.el.recapTips.textContent = formatRupiah(tips);
    this.el.recapPerfect.textContent = `${perfectCount} / ${totalServed}`;
    this.el.recapTotalMoney.textContent = formatRupiah(totalMoney);
    this.el.btnRecapContinue.textContent = buttonLabel || '🌅 Lanjut';
    this.el.nightRecapOverlay.classList.remove('hidden');
  }

  setCrosshairTarget(label, showCrosshair = true) {
    if (!this.el.fppCrosshair || !this.el.fppAimLabel) return;
    this.el.fppCrosshair.classList.toggle('hidden', !showCrosshair);
    if (label) {
      this.el.fppCrosshair.classList.add('targeting');
      this.el.fppAimLabel.textContent = label;
      this.el.fppAimLabel.classList.remove('hidden');
    } else {
      this.el.fppCrosshair.classList.remove('targeting');
      this.el.fppAimLabel.classList.add('hidden');
    }
  }

  updateHUD({
    mode,
    cameraSubMode,
    speedKmh,
    fuel,
    speedLimit,
    streetName,
    distanceMeters,
    navAngleRad,
    clockInfo,
    stage,
    interactPrompt,
    vehiclePrompt,
    isChased,
    stalkerActive,
    mirrorScareActive
  }) {
    if (mode === 'motor') {
      this.el.modeBadge.textContent = '🛵 Motor (H 17 RK)';
    } else if (mode === 'car') {
      this.el.modeBadge.textContent = '🚗 Mobil (H 1998 HN)';
    } else {
      this.el.modeBadge.textContent = '🚶 Jalan Kaki';
    }

    const icon = clockInfo.isNight ? '🌙' : '🌇';
    this.el.clockPill.textContent = `${icon} ${clockInfo.clock} • ${clockInfo.label}`;
    this.el.phoneHeaderClock.textContent = clockInfo.clock;

    this.el.vignette.classList.toggle('night-active', clockInfo.isNight);
    this.el.vignette.classList.toggle('chase-danger', Boolean(isChased));

    const showMirror = mode === 'car' && (cameraSubMode === 'first' || stalkerActive || mirrorScareActive);
    this.el.rearviewMirror.classList.toggle('hidden', !showMirror);
    if (showMirror) {
      this.el.mirrorStalkerLights.classList.toggle('hidden', !stalkerActive);
      this.el.mirrorApparition.classList.toggle('hidden', !mirrorScareActive);
    }

    this.el.distance.textContent = `${Math.round(distanceMeters)} m`;
    this.el.streetName.textContent = streetName || 'Distrik Yudistira';
    this.el.navArrow.style.transform = `rotate(${navAngleRad}rad)`;

    if (stage) {
      this.el.actTag.textContent = stage.actTitle || 'MISI AKTIF';
      this.el.missionTitle.textContent = stage.noteTitle || '';
      this.el.missionDesc.textContent = stage.noteDesc || '';
    }

    if (interactPrompt) {
      this.el.btnContextInteract.textContent = interactPrompt;
      this.el.btnContextInteract.classList.remove('hidden');
    } else {
      this.el.btnContextInteract.classList.add('hidden');
    }

    if (vehiclePrompt) {
      this.el.btnContextVehicle.textContent = vehiclePrompt;
      this.el.btnContextVehicle.classList.remove('hidden');
    } else {
      this.el.btnContextVehicle.classList.add('hidden');
    }

    const driving = mode === 'motor' || mode === 'car';
    this.el.speedoWidget.classList.toggle('hidden', !driving);
    this.el.btnHorn.classList.toggle('hidden', !driving);
    if (driving) {
      this.el.speedVal.textContent = String(speedKmh);
      this.el.speedLimit.textContent = `▼ Aman ≤ ${speedLimit || 40}`;
      this.el.fuelVal.textContent = `⛽ ${fuel}%`;
    }

    const showTouch = this.shouldShowTouchControls();
    this.el.touchLeftDriving.classList.toggle('hidden', !(showTouch && driving));
    this.el.touchRightDriving.classList.toggle('hidden', !(showTouch && driving));
    this.el.touchLeftWalking.classList.toggle('hidden', !(showTouch && !driving));
    this.el.touchRightWalking.classList.toggle('hidden', !(showTouch && !driving));
  }

  startDialogue(lines, onComplete) {
    this.resetTouchInputs();
    if (!lines || lines.length === 0) {
      if (onComplete) onComplete();
      return;
    }
    this.activeDialogueQueue = lines;
    this.activeDialogueIndex = 0;
    this.onDialogueDone = onComplete;
    this.el.dialogueOverlay.classList.remove('hidden');
    this._renderCurrentDialogueLine();
  }

  _renderCurrentDialogueLine() {
    const item = this.activeDialogueQueue[this.activeDialogueIndex];
    this.el.dialogueSpeaker.textContent = item.speaker;
    this.el.dialogueText.textContent = item.text;
    this.el.dialogueCounter.textContent = `${this.activeDialogueIndex + 1} / ${this.activeDialogueQueue.length}`;
    this.el.btnDialogueNext.textContent =
      this.activeDialogueIndex === this.activeDialogueQueue.length - 1 ? 'Selesai ✓' : 'Lanjut ▸';

    // Putar suara dialog Bahasa Indonesia sesuai karakter (Style Instruction berjalan di balik layar tanpa teks tambahan)
    if (this.cb.onSpeakLine) {
      this.cb.onSpeakLine(item.speaker, item.text);
    }
  }

  advanceDialogue() {
    if (this.el.dialogueOverlay.classList.contains('hidden')) return;
    this.activeDialogueIndex++;
    if (this.activeDialogueIndex >= this.activeDialogueQueue.length) {
      if (this.cb.onStopVoice) this.cb.onStopVoice();
      this.el.dialogueOverlay.classList.add('hidden');
      const done = this.onDialogueDone;
      this.onDialogueDone = null;
      if (done) done();
    } else {
      this._renderCurrentDialogueLine();
    }
  }

  showBranchingChoice(choiceObj, onSelectOption) {
    this.resetTouchInputs();
    this.el.choiceBadge.textContent = choiceObj.layerLabel || 'PILIHAN CERITA';
    this.el.choiceQuestion.textContent = choiceObj.question;
    this.el.choiceList.innerHTML = '';

    for (const opt of choiceObj.options) {
      const btn = document.createElement('button');
      btn.className = 'choice-option-btn';
      btn.innerHTML = `
        <div class="choice-opt-title">${opt.label}</div>
        <div class="choice-opt-sub">${opt.subtext || ''}</div>
      `;
      btn.addEventListener('click', () => {
        this.el.choiceOverlay.classList.add('hidden');
        onSelectOption(opt);
      });
      this.el.choiceList.appendChild(btn);
    }

    this.el.choiceOverlay.classList.remove('hidden');
  }

  openPhoneModal(defaultTab = 'save') {
    this.resetTouchInputs();
    this.cb.onPopulatePhoneData();
    this.switchPhoneTab(defaultTab);
    this.el.phoneModal.classList.remove('hidden');
  }

  closePhoneModal() {
    this.el.phoneModal.classList.add('hidden');
  }

  switchPhoneTab(tabName) {
    document.querySelectorAll('.phone-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tabName);
    });
    ['save', 'chat', 'clues', 'flowchart', 'settings'].forEach((t) => {
      const pane = document.getElementById(`tab-${t}`);
      if (pane) pane.classList.toggle('hidden', t !== tabName);
    });

    const hdr = APP_HEADERS[tabName] || APP_HEADERS.save;
    this.el.phoneAppIcon.textContent = hdr.icon;
    this.el.phoneHeaderTitle.textContent = hdr.title;
    this.el.phoneAppSubtitle.textContent = hdr.sub;
  }

  renderPhoneContent({ slots, canSaveNow, chats, clues, news, globalMeta, currentFlowNode }) {
    this.el.saveSlotsContainer.innerHTML = '';
    for (const s of slots) {
      const card = document.createElement('div');
      card.className = 'save-slot-card';
      const stageLabel = s.exists ? s.data.state.stageTitle || s.data.label : 'Kosong';
      const timeInfo = s.exists
        ? `${s.data.savedAtReadable} • Jam Game ${s.data.state.clockStr || '16:30'}`
        : 'Belum ada data tersimpan';

      card.innerHTML = `
        <div class="save-slot-top">
          <strong>${s.title}</strong>
          <span style="font-size:11.5px;font-weight:700;color:#15803d;">${stageLabel}</span>
        </div>
        <div class="save-slot-meta">${timeInfo}</div>
        <div class="save-slot-btns"></div>
      `;

      const btnRow = card.querySelector('.save-slot-btns');

      if (canSaveNow && s.slotId !== 'autosave') {
        const saveBtn = document.createElement('button');
        saveBtn.className = 'btn-primary btn-small';
        saveBtn.textContent = s.exists ? '💾 Timpa' : '💾 Simpan';
        saveBtn.addEventListener('click', () => this.cb.onSaveToSlot(s.slotId));
        btnRow.appendChild(saveBtn);
      }

      if (s.exists) {
        const loadBtn = document.createElement('button');
        loadBtn.className = 'btn-secondary btn-small';
        loadBtn.textContent = '📂 Muat';
        loadBtn.addEventListener('click', () => {
          this.closePhoneModal();
          this.cb.onLoadFromSlot(s.slotId);
        });
        btnRow.appendChild(loadBtn);
      }

      this.el.saveSlotsContainer.appendChild(card);
    }

    // Chat ala WhatsApp (pesan Raka di kanan berwarna hijau muda!)
    this.el.chatList.innerHTML = '';
    for (const c of chats) {
      const isSelf = c.sender.toLowerCase().startsWith('raka');
      const div = document.createElement('div');
      div.className = `chat-bubble ${isSelf ? 'chat-self' : ''}`;
      div.innerHTML = `
        <div class="chat-sender"><span>${c.sender}</span><span>${c.time} ${isSelf ? '✓✓' : ''}</span></div>
        <div class="chat-text">${c.text}</div>
      `;
      this.el.chatList.appendChild(div);
    }

    this.el.cluesList.innerHTML = '';
    if (clues.length === 0) {
      this.el.cluesList.innerHTML = '<div class="info-card">Belum ada bukti investigasi yang dikumpulkan.</div>';
    } else {
      for (const cl of clues) {
        const d = document.createElement('div');
        d.className = 'info-card';
        d.innerHTML = `<strong style="font-size:12.5px;">🔎 ${cl.title}</strong><p style="font-size:12px;margin-top:3px;">${cl.desc}</p>`;
        this.el.cluesList.appendChild(d);
      }
    }

    this.el.newsList.innerHTML = '';
    for (const n of news) {
      const d = document.createElement('div');
      d.className = 'info-card';
      d.innerHTML = `<strong style="font-size:12.5px;">${n.title}</strong><div style="font-size:10.5px;color:#64748b;">${n.time}</div><p style="font-size:12px;margin-top:3px;">${n.body}</p>`;
      this.el.newsList.appendChild(d);
    }

    const unlockedSet = new Set(globalMeta.unlockedNodes || []);
    const unlockedCount = FLOWCHART_NODES.filter((n) => unlockedSet.has(n.id)).length;
    const endCount = (globalMeta.unlockedEndings || []).length;
    this.el.flowchartSummary.innerHTML = `<strong>Cabang Terbuka:</strong> ${unlockedCount}/${FLOWCHART_NODES.length} • <strong>Ending:</strong> ${endCount}/4`;

    this.el.flowchartTree.innerHTML = '';
    for (const node of FLOWCHART_NODES) {
      const unlocked = unlockedSet.has(node.id);
      const isCurrent = node.id === currentFlowNode;
      const div = document.createElement('div');
      div.className = `flow-node ${unlocked ? '' : 'locked'} ${isCurrent ? 'current' : ''}`;
      div.innerHTML = `
        <div class="flow-tier-tag">LAPIS ${node.tier} ${isCurrent ? '• POSISI SAAT INI' : ''}</div>
        <div class="flow-node-title">${unlocked ? node.title : '🔒 ??? (Cabang Belum Terbuka)'}</div>
        <div class="flow-node-desc">${unlocked ? node.desc : 'Muat Save sebelum titik pilihan untuk mencoba jalur alternatif ini.'}</div>
      `;
      this.el.flowchartTree.appendChild(div);
    }
  }

  showEndingScreen(endingData, globalMeta) {
    this.resetTouchInputs();
    this.el.hud.classList.add('hidden');
    this.el.rearviewMirror.classList.add('hidden');
    this.el.endingBadge.textContent = endingData.badge;
    this.el.endingBadge.style.background = endingData.color;
    this.el.endingTitle.textContent = endingData.title;
    this.el.endingSummary.textContent = endingData.summary;
    this.el.endingCliffTitle.textContent = endingData.cliffhangerTitle;
    this.el.endingCliffText.textContent = endingData.cliffhangerText;

    const unlockedNodes = (globalMeta.unlockedNodes || []).length;
    const unlockedEnds = (globalMeta.unlockedEndings || []).length;
    this.el.endingStatsBar.textContent = `📊 Total Ending Terbuka: ${unlockedEnds} / 4 • Total Cabang Alur Terbuka: ${unlockedNodes} / ${FLOWCHART_NODES.length}`;

    this.el.endingScreen.classList.remove('hidden');
  }
}
