// Sistem Save & Load Kapan Saja (Multi-Slot + Auto-Save + Pelacak Bagan Alur Cerita + Export/Import ke HP & Versi 2)

const STORAGE_PREFIX = 'garasi17_v1_';
const META_KEY = `${STORAGE_PREFIX}global_meta`;

export class SaveManager {
  constructor() {
    this.slots = ['autosave', 'slot_1', 'slot_2', 'slot_3'];
  }

  getGlobalMeta() {
    try {
      const raw = localStorage.getItem(META_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      unlockedNodes: ['node_malam1'],
      unlockedEndings: [],
      hasCompletedOnce: false,
      lastActiveSlot: null
    };
  }

  hasCompletedGame() {
    const meta = this.getGlobalMeta();
    return Boolean(meta.hasCompletedOnce || (meta.unlockedEndings && meta.unlockedEndings.length > 0));
  }

  saveGlobalMeta(meta) {
    try {
      localStorage.setItem(META_KEY, JSON.stringify(meta));
    } catch (_) {}
  }

  unlockFlowchartNode(nodeId) {
    if (!nodeId) return;
    const meta = this.getGlobalMeta();
    if (!meta.unlockedNodes.includes(nodeId)) {
      meta.unlockedNodes.push(nodeId);
      this.saveGlobalMeta(meta);
    }
  }

  unlockEnding(endingId) {
    if (!endingId) return;
    const meta = this.getGlobalMeta();
    if (!meta.unlockedEndings.includes(endingId)) {
      meta.unlockedEndings.push(endingId);
    }
    if (!meta.unlockedNodes.includes(endingId)) {
      meta.unlockedNodes.push(endingId);
    }
    meta.hasCompletedOnce = true;
    this.saveGlobalMeta(meta);
  }

  saveToSlot(slotId, snapshot, customLabel = '') {
    const payload = {
      gameId: 'GARASI_NO_17_JEJAK_SENJA',
      episodeVersion: 1,
      slotId,
      label: customLabel || (slotId === 'autosave' ? 'Auto-Save Cerita' : `Simpanan Manual`),
      savedAtISO: new Date().toISOString(),
      savedAtReadable: new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      }),
      state: snapshot
    };

    try {
      localStorage.setItem(`${STORAGE_PREFIX}${slotId}`, JSON.stringify(payload));
      const meta = this.getGlobalMeta();
      meta.lastActiveSlot = slotId;
      this.saveGlobalMeta(meta);
      return { ok: true, payload };
    } catch (err) {
      return { ok: false, error: String(err) };
    }
  }

  loadFromSlot(slotId) {
    try {
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${slotId}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.state) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  deleteSlot(slotId) {
    try {
      localStorage.removeItem(`${STORAGE_PREFIX}${slotId}`);
    } catch (_) {}
  }

  listAllSlots() {
    const labels = {
      autosave: '⚡ Auto-Save (Sebelum Pilihan / Babak)',
      slot_1: '💾 Slot Save 1',
      slot_2: '💾 Slot Save 2',
      slot_3: '💾 Slot Save 3'
    };

    return this.slots.map((slotId) => {
      const data = this.loadFromSlot(slotId);
      return {
        slotId,
        title: labels[slotId] || slotId,
        exists: Boolean(data),
        data
      };
    });
  }

  hasAnySave() {
    return this.listAllSlots().some((s) => s.exists);
  }

  getMostRecentSaveSlot() {
    const meta = this.getGlobalMeta();
    if (meta.lastActiveSlot && this.loadFromSlot(meta.lastActiveSlot)) {
      return meta.lastActiveSlot;
    }
    for (const s of this.slots) {
      if (this.loadFromSlot(s)) return s;
    }
    return null;
  }

  // Ekspor kode Base64 ringkas agar pemain bisa pindah progres antara PC <-> HP, dan dipakai lanjut ke Versi 2!
  exportSaveCode(snapshot) {
    const packet = {
      gameId: 'GARASI_NO_17_JEJAK_SENJA',
      episodeVersion: 1,
      exportedAt: new Date().toISOString(),
      meta: this.getGlobalMeta(),
      state: snapshot
    };
    const json = JSON.stringify(packet);
    return btoa(unescape(encodeURIComponent(json)));
  }

  importSaveCode(codeStr) {
    try {
      const clean = codeStr.trim();
      const json = decodeURIComponent(escape(atob(clean)));
      const packet = JSON.parse(json);
      if (packet.gameId !== 'GARASI_NO_17_JEJAK_SENJA' || !packet.state) {
        return { ok: false, error: 'Kode Save tidak valid.' };
      }
      if (packet.meta) {
        const current = this.getGlobalMeta();
        const mergedNodes = Array.from(new Set([...current.unlockedNodes, ...(packet.meta.unlockedNodes || [])]));
        const mergedEnds = Array.from(new Set([...current.unlockedEndings, ...(packet.meta.unlockedEndings || [])]));
        this.saveGlobalMeta({
          unlockedNodes: mergedNodes,
          unlockedEndings: mergedEnds,
          hasCompletedOnce: Boolean(current.hasCompletedOnce || packet.meta.hasCompletedOnce || mergedEnds.length > 0),
          lastActiveSlot: 'slot_1'
        });
      }
      this.saveToSlot('slot_1', packet.state, 'Impor Save Eksternal');
      return { ok: true, state: packet.state };
    } catch (_) {
      return { ok: false, error: 'Format Kode Save rusak atau tidak dikenali.' };
    }
  }
}
