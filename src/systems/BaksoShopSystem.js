import * as THREE from 'three';
import { STORY_LANDMARKS } from '../data/osmMapData.js';
import { createArticulatedHuman, animateArticulatedHuman } from '../entities/HumanoidBuilder.js';
import { evaluateServedDish, BAKSO_MENUS } from '../data/baksoMenuData.js';

// Mengelola Warung Bakso Raka:
// - Pelanggan berjalan natural dari jalan (Jl. Yudistira) -> masuk Kios -> duduk di meja -> dilayani -> berdiri & jalan keluar!
// - Giliran tertib: 1 pelanggan selesai dilayani & keluar dulu, baru pelanggan berikutnya berjalan datang!
// - Bar kesabaran (mulai jalan setelah duduk), status pesanan, mangkok yang dibawa Raka, & rekap uang/tip!

export const WARUNG_TABLES = [
  {
    id: 1,
    label: 'Meja 1',
    tableX: 11.8,
    tableZ: 52.9,
    seatX: 12.64,
    seatZ: 52.9,
    serveX: 10.9,
    serveZ: 52.9,
    seatRotY: -Math.PI / 2,
    approachPts: [
      [12.64, 51.3],
      [12.64, 52.9]
    ]
  },
  {
    id: 2,
    label: 'Meja 2',
    tableX: 16.8,
    tableZ: 47.3,
    seatX: 17.64,
    seatZ: 47.3,
    serveX: 15.9,
    serveZ: 47.3,
    seatRotY: -Math.PI / 2,
    approachPts: [
      [17.64, 50.4],
      [17.64, 47.3]
    ]
  },
  {
    id: 3,
    label: 'Meja 3',
    tableX: 19.0,
    tableZ: 52.9,
    seatX: 19.84,
    seatZ: 52.9,
    serveX: 18.1,
    serveZ: 52.9,
    seatRotY: -Math.PI / 2,
    approachPts: [
      [19.84, 51.2],
      [19.84, 52.9]
    ]
  },
  {
    id: 4,
    label: 'Meja 4',
    tableX: 13.8,
    tableZ: 47.3,
    seatX: 14.64,
    seatZ: 47.3,
    serveX: 12.9,
    serveZ: 47.3,
    seatRotY: -Math.PI / 2,
    approachPts: [
      [14.64, 50.4],
      [14.64, 47.3]
    ]
  },
  {
    id: 5,
    label: 'Meja 5',
    tableX: 19.6,
    tableZ: 47.3,
    seatX: 20.44,
    seatZ: 47.3,
    serveX: 18.7,
    serveZ: 47.3,
    seatRotY: -Math.PI / 2,
    approachPts: [
      [20.44, 50.4],
      [20.44, 47.3]
    ]
  },
  {
    id: 6,
    label: 'Meja 6',
    tableX: 15.4,
    tableZ: 52.9,
    seatX: 16.24,
    seatZ: 52.9,
    serveX: 14.5,
    serveZ: 52.9,
    seatRotY: -Math.PI / 2,
    approachPts: [
      [16.24, 51.2],
      [16.24, 52.9]
    ]
  }
];

// Titik berdiri memasak tepat di BELAKANG gerobak (ruang lega 2.5m antara tembok utara & sisi belakang gerobak!)
export const GEROBAK_POS = { x: 10.15, z: 47.75 };
export const WARUNG_DOOR_POS = { x: 7.8, z: 50.8 };

export class BaksoShopSystem {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.queue = [];
    this.activeOrders = []; // state: 'walking_in'|'waiting_order'|'waiting_food'|'delivery_pending'
    this.leavingCustomers = []; // pelanggan yang sudah selesai makan, berdiri, & berjalan keluar ke jalan!
    this.completedCount = 0;
    this.totalCustomersForNight = 0;
    this.spawnTimer = 0;
    this.maxConcurrentSeated = 1; // 1 per 1 tertib: tunggu selesai & berdiri keluar, lalu pelanggan berikutnya datang!
    this.nextTableCursor = 0;

    // Mangkok / bungkusan yang sedang diracik langsung & dibawa Raka di tangan (Mode FPP!)
    this.heldBowl = this._createEmptyBowlState();
    this.carriedDish = null;

    // Statistik penghasilan malam ini & total
    this.nightEarnings = 0;
    this.nightTips = 0;
    this.nightPerfectCount = 0;
    this.nightFailedCount = 0;
    this.totalMoney = 50000;

    this.onCustomerArrived = null;
    this.onCustomerLeftAngry = null;
    this.onAllCustomersDone = null;
  }

  _createEmptyBowlState() {
    return {
      hasBowl: false,
      menuId: null,
      kuahLevel: 0, // 0 = belum kuah, 1 = kuah normal, 2 = kuah banyak
      pedas: false,
      kecap: false,
      isTakeaway: false
    };
  }

  _syncCarriedDishFromHeldBowl() {
    const b = this.heldBowl;
    if (b.hasBowl && b.menuId && b.kuahLevel >= 1) {
      this.carriedDish = {
        menuId: b.menuId,
        kuahBanyak: b.kuahLevel >= 2,
        pedas: Boolean(b.pedas),
        kecap: Boolean(b.kecap),
        isTakeaway: Boolean(b.isTakeaway)
      };
    } else {
      this.carriedDish = null;
    }
  }

  // Interaksi meracik langsung di Gerobak 3D (Ambil Mangkok -> Ambil Gelondong Bakso/Mie -> Tuang Kuah -> Sambal/Kecap -> Bungkus)
  applyGerobakAction(actionId) {
    const b = this.heldBowl;

    if (actionId === 'buang_racikan') {
      if (!b.hasBowl) {
        return { ok: false, msg: '🗑️ Tanganmu sudah kosong, tidak ada mangkok yang perlu dibuang.' };
      }
      this.heldBowl = this._createEmptyBowlState();
      this.carriedDish = null;
      return { ok: true, sound: 'click', msg: '🗑️ Mangkok dikosongkan! Ambil mangkok baru di sisi kiri gerobak.' };
    }

    if (actionId === 'mangkok') {
      if (b.hasBowl) {
        return {
          ok: false,
          msg: b.menuId
            ? '🥣 Kamu sudah pegang mangkok! Lanjut tuang kuah/bumbu atau tekan [R] untuk buang.'
            : '🥣 Kamu sudah pegang mangkok kosong! Sekarang ambil gelondong bakso/mie di etalase.'
        };
      }
      b.hasBowl = true;
      this._syncCarriedDishFromHeldBowl();
      return {
        ok: true,
        sound: 'bowl',
        msg: '🥣 Mangkok Ayam Jago diambil! Sekarang ambil gelondong Bakso / Mie di etalase kaca.'
      };
    }

    if (actionId === 'bakso_biasa' || actionId === 'bakso_besar' || actionId === 'bakso_daging' || actionId === 'mie_ayam_bakso') {
      if (!b.hasBowl) {
        return { ok: false, msg: '🥣 Ambil MANGKOK dulu di sisi kiri gerobak sebelum ambil bakso!' };
      }
      if (b.isTakeaway) {
        return { ok: false, msg: '🛍️ Pesanan sudah dibungkus plastik! Antar naik Motor atau tekan [R] untuk ulang.' };
      }
      b.menuId = actionId;
      this._syncCarriedDishFromHeldBowl();
      const menuName = BAKSO_MENUS[actionId]?.name || actionId;
      return {
        ok: true,
        sound: 'bowl',
        msg: `🍡 ${menuName} masuk ke mangkok! Sekarang tuang Kuah Panas di Dandang sebelah kanan.`
      };
    }

    if (actionId === 'dandang_kuah') {
      if (!b.hasBowl) {
        return { ok: false, msg: '🥣 Ambil MANGKOK dulu di sisi kiri gerobak!' };
      }
      if (!b.menuId) {
        return { ok: false, msg: '🍡 Ambil gelondong Bakso / Mie di etalase dulu sebelum tuang kuah!' };
      }
      if (b.isTakeaway) {
        return { ok: false, msg: '🛍️ Pesanan sudah dibungkus plastik!' };
      }
      if (b.kuahLevel === 0) {
        b.kuahLevel = 1;
        this._syncCarriedDishFromHeldBowl();
        return {
          ok: true,
          sound: 'pour',
          msg: '🍲 Kuah kaldu panas dituang (Normal)! Tambah Sambal/Kecap sesuai nota, klik lagi untuk Kuah Banyak, atau langsung antar ke meja!'
        };
      }
      if (b.kuahLevel === 1) {
        b.kuahLevel = 2;
        this._syncCarriedDishFromHeldBowl();
        return {
          ok: true,
          sound: 'pour',
          msg: '🍲 Kuah ditambah jadi KUAH BANYAK! Tinggal bumbu sesuai nota atau langsung antar ke meja!'
        };
      }
      return { ok: false, msg: '🍲 Mangkok sudah penuh (Kuah Banyak)! Langsung kasih bumbu atau antar ke meja.' };
    }

    if (actionId === 'sambal') {
      if (!b.hasBowl) return { ok: false, msg: '🥣 Ambil MANGKOK dulu!' };
      if (!b.menuId) return { ok: false, msg: '🍡 Ambil gelondong Bakso / Mie dulu sebelum kasih sambal!' };
      if (b.isTakeaway) return { ok: false, msg: '🛍️ Pesanan sudah dibungkus plastik!' };
      if (b.pedas) return { ok: false, msg: '🌶️ Sambal pedas sudah ada di mangkok! (Kalau salah, tekan [R] untuk ulang)' };
      b.pedas = true;
      this._syncCarriedDishFromHeldBowl();
      return { ok: true, sound: 'pour', msg: '🌶️ Sambal merah ditambahkan (PEDAS)!' };
    }

    if (actionId === 'kecap') {
      if (!b.hasBowl) return { ok: false, msg: '🥣 Ambil MANGKOK dulu!' };
      if (!b.menuId) return { ok: false, msg: '🍡 Ambil gelondong Bakso / Mie dulu sebelum kasih kecap!' };
      if (b.isTakeaway) return { ok: false, msg: '🛍️ Pesanan sudah dibungkus plastik!' };
      if (b.kecap) return { ok: false, msg: '🧴 Kecap manis sudah ada di mangkok!' };
      b.kecap = true;
      this._syncCarriedDishFromHeldBowl();
      return { ok: true, sound: 'pour', msg: '🧴 Kecap manis ditambahkan!' };
    }

    if (actionId === 'bungkus_antar') {
      if (!b.hasBowl || !b.menuId || b.kuahLevel < 1) {
        return { ok: false, msg: '🍜 Racik dulu (Mangkok → Gelondong Bakso → Kuah Panas) baru dibungkus plastik!' };
      }
      if (b.isTakeaway) {
        return { ok: false, msg: '🛍️ Sudah dibungkus! Naik Motor [F] untuk antar ke alamat GPS.' };
      }
      b.isTakeaway = true;
      this._syncCarriedDishFromHeldBowl();
      return { ok: true, sound: 'bowl', msg: '🛍️ Pesanan dibungkus plastik! Naik Motor [F] & ikuti GPS untuk mengantar.' };
    }

    return { ok: false, msg: '' };
  }

  clearAllVisuals() {
    for (const ord of this.activeOrders) {
      if (ord.rig) {
        this.scene.remove(ord.rig.root);
        ord.rig = null;
      }
    }
    for (const lv of this.leavingCustomers) {
      if (lv.rig) {
        this.scene.remove(lv.rig.root);
        lv.rig = null;
      }
    }
    this.activeOrders = [];
    this.leavingCustomers = [];
    this.queue = [];
    this.heldBowl = this._createEmptyBowlState();
    this.carriedDish = null;
    this.isOpen = false;
  }

  setupNightCustomers(customerSpecs, { maxConcurrent = 1 } = {}) {
    this.clearAllVisuals();
    this.queue = customerSpecs.map((c, idx) => ({ ...c, index: idx + 1 }));
    this.totalCustomersForNight = customerSpecs.length;
    this.completedCount = 0;
    this.maxConcurrentSeated = maxConcurrent;
    this.nextTableCursor = 0;
    this.nightEarnings = 0;
    this.nightTips = 0;
    this.nightPerfectCount = 0;
    this.nightFailedCount = 0;
    this.spawnTimer = 1.0;
    this.isOpen = false;
  }

  openWarung() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.spawnTimer = 0.6;
  }

  closeWarung() {
    this.isOpen = false;
    this.heldBowl = this._createEmptyBowlState();
    this.carriedDish = null;
  }

  isShiftComplete() {
    return this.totalCustomersForNight > 0 && this.completedCount >= this.totalCustomersForNight && this.activeOrders.length === 0;
  }

  setCarriedDish(dish) {
    this.carriedDish = dish;
    if (dish) {
      this.heldBowl = {
        hasBowl: true,
        menuId: dish.menuId,
        kuahLevel: dish.kuahBanyak ? 2 : 1,
        pedas: Boolean(dish.pedas),
        kecap: Boolean(dish.kecap),
        isTakeaway: Boolean(dish.isTakeaway)
      };
    } else {
      this.heldBowl = this._createEmptyBowlState();
    }
  }

  discardCarriedDish() {
    this.heldBowl = this._createEmptyBowlState();
    this.carriedDish = null;
  }

  _getFreeTable() {
    const usedIds = new Set(this.activeOrders.filter((o) => o.tableId).map((o) => o.tableId));
    // Variasikan meja (Meja 1 -> Meja 2 -> Meja 3) agar tiap pelanggan tidak selalu duduk di tempat yang sama!
    for (let k = 0; k < WARUNG_TABLES.length; k++) {
      const t = WARUNG_TABLES[(this.nextTableCursor + k) % WARUNG_TABLES.length];
      if (!usedIds.has(t.id)) {
        this.nextTableCursor = (this.nextTableCursor + k + 1) % WARUNG_TABLES.length;
        return t;
      }
    }
    return null;
  }

  _applySitPose(rig, table) {
    rig.root.position.set(table.seatX, 0.1, table.seatZ);
    rig.root.rotation.y = table.seatRotY;
    rig.pelvisPivot.position.y = 0.62;
    rig.pelvisPivot.rotation.set(0, 0, 0);
    rig.legL.hipPivot.rotation.set(-1.35, 0.08, 0);
    rig.legL.kneePivot.rotation.set(1.35, 0, 0);
    rig.legR.hipPivot.rotation.set(-1.35, -0.08, 0);
    rig.legR.kneePivot.rotation.set(1.35, 0, 0);
    rig.armL.shoulderPivot.rotation.set(-0.42, 0, 0.08);
    rig.armL.elbowPivot.rotation.set(-0.72, 0, 0);
    rig.armR.shoulderPivot.rotation.set(-0.42, 0, -0.08);
    rig.armR.elbowPivot.rotation.set(-0.72, 0, 0);
  }

  _applyStandPose(rig) {
    rig.root.position.y = 0.05;
    rig.pelvisPivot.position.y = 0.92;
    rig.legL.hipPivot.rotation.set(0, 0, 0);
    rig.legL.kneePivot.rotation.set(0, 0, 0);
    rig.legR.hipPivot.rotation.set(0, 0, 0);
    rig.legR.kneePivot.rotation.set(0, 0, 0);
    rig.armL.shoulderPivot.rotation.set(0, 0, 0.08);
    rig.armL.elbowPivot.rotation.set(-0.1, 0, 0);
    rig.armR.shoulderPivot.rotation.set(0, 0, -0.08);
    rig.armR.elbowPivot.rotation.set(-0.1, 0, 0);
  }

  _spawnNextFromQueue() {
    if (this.queue.length === 0) return false;

    // Tunggu pelanggan aktif selesai dilayani & sudah melangkah keluar pintu kios sebelum pelanggan selanjutnya masuk!
    if (this.activeOrders.length > 0) return false;
    if (this.leavingCustomers.some((lv) => lv.x > 7.4)) return false;

    const nextSpec = this.queue[0];

    if (nextSpec.isDelivery) {
      this.queue.shift();
      const maxP = nextSpec.maxPatience || 210;
      const entry = {
        ...nextSpec,
        state: 'delivery_pending',
        tableId: null,
        patience: maxP,
        maxPatience: maxP,
        rig: null
      };
      this.activeOrders.push(entry);
      if (this.onCustomerArrived) this.onCustomerArrived(entry);
      return true;
    }

    const table = this._getFreeTable();
    if (!table) return false;

    this.queue.shift();
    const rig = createArticulatedHuman({
      shirtColor: nextSpec.appearance?.shirt || '#0f766e',
      pantsColor: nextSpec.appearance?.pants || '#1e293b',
      headgear: nextSpec.appearance?.headgear || 'hair',
      headgearColor: nextSpec.appearance?.headgearColor || '#d97706',
      isFemale: Boolean(nextSpec.appearance?.isFemale),
      wearsSarung: Boolean(nextSpec.appearance?.wearsSarung),
      withShadow: true
    });

    // Muncul dari trotoar Jl. Yudistira agak jauh (bergantian dari utara / selatan) lalu berjalan kaki masuk ke Kios!
    const fromNorth = nextSpec.index % 2 === 1;
    const startX = 5.9;
    const startZ = fromNorth ? 33.5 : 66.5;
    const exitZ = fromNorth ? 68.5 : 31.5;

    rig.root.position.set(startX, 0, startZ);
    rig.root.rotation.y = fromNorth ? 0 : Math.PI;
    this.scene.add(rig.root);

    const walkInPath = [
      [6.1, 50.8],
      [8.0, 50.8],
      [10.2, 50.8],
      ...table.approachPts
    ];

    const maxP = nextSpec.maxPatience || 165;
    const entry = {
      ...nextSpec,
      state: 'walking_in',
      tableId: table.id,
      table,
      patience: maxP,
      maxPatience: maxP,
      rig,
      x: startX,
      z: startZ,
      exitZ,
      walkPath: walkInPath,
      pathIdx: 0,
      walkPhase: 0,
      walkSpeed: 2.35
    };
    this.activeOrders.push(entry);
    return true;
  }

  takeTableOrder(orderEntry) {
    if (!orderEntry || orderEntry.state !== 'waiting_order') return;
    orderEntry.state = 'waiting_food';
    // Tambah sedikit nafas kesabaran begitu Raka mencatat pesanannya!
    orderEntry.patience = Math.min(orderEntry.maxPatience, orderEntry.patience + 20);
  }

  serveOrder(orderEntry) {
    if (!orderEntry || !this.carriedDish) return null;
    const ratio = orderEntry.patience / orderEntry.maxPatience;
    const evalRes = evaluateServedDish(orderEntry, this.carriedDish, ratio);

    this.heldBowl = this._createEmptyBowlState();
    this.carriedDish = null;
    this.nightEarnings += evalRes.paid;
    this.nightTips += evalRes.tip;
    this.totalMoney += evalRes.total;
    if (evalRes.perfect) this.nightPerfectCount++;

    this._finishAndWalkOut(orderEntry);
    return evalRes;
  }

  _finishAndWalkOut(orderEntry) {
    // Jika pelanggan makan di tempat: berdiri dari kursi & berjalan keluar Kios menuju jalan!
    if (orderEntry.rig && orderEntry.table) {
      this._applyStandPose(orderEntry.rig);
      const revApproach = [...orderEntry.table.approachPts].slice(0, -1).reverse();
      const walkOutPath = [
        ...revApproach,
        [10.2, 50.8],
        [8.0, 50.8],
        [6.1, 50.8],
        [5.9, orderEntry.exitZ || 68.5]
      ];
      this.leavingCustomers.push({
        rig: orderEntry.rig,
        x: orderEntry.table.seatX,
        z: orderEntry.table.seatZ,
        walkPath: walkOutPath,
        pathIdx: 0,
        walkPhase: 0,
        walkSpeed: 2.25
      });
      orderEntry.rig = null;
    }

    this.activeOrders = this.activeOrders.filter((o) => o !== orderEntry);
    this.completedCount++;
    // Jeda sebentar sebelum pelanggan berikutnya mulai berjalan dari kejauhan
    this.spawnTimer = 1.4;

    if (this.isShiftComplete() && this.onAllCustomersDone) {
      this.onAllCustomersDone();
    }
  }

  // Deteksi interaksi terdekat di area Warung / Meja / Tujuan Antar Motor!
  getNearestShopInteraction(playerX, playerZ, mode) {
    if (!this.isOpen) return null;

    // 1. Jika sedang membawa bungkusan & dekat alamat tujuan Pesanan Antar!
    const deliveryOrder = this.activeOrders.find((o) => o.isDelivery);
    if (deliveryOrder && deliveryOrder.deliveryPoint) {
      const dDel = Math.hypot(playerX - deliveryOrder.deliveryPoint.x, playerZ - deliveryOrder.deliveryPoint.z);
      if (dDel <= 6.2) {
        if (this.carriedDish) {
          return {
            type: 'deliver_order',
            order: deliveryOrder,
            prompt: `🍜 Serahkan Pesanan ke ${deliveryOrder.customerName} [E]`
          };
        }
        return {
          type: 'need_cook_first',
          order: deliveryOrder,
          prompt: `⚠️ Racik & bungkus pesanan ${deliveryOrder.customerName} dulu di Gerobak!`
        };
      }
    }

    // Interaksi meja & gerobak memerlukan jalan kaki di area warung
    if (mode === 'foot') {
      // 2. Cek kedekatan dengan pelanggan di 3 Meja Makan
      let bestTableInt = null;
      let bestDist = 2.7;
      for (const ord of this.activeOrders) {
        if (ord.isDelivery || !ord.table) continue;
        const d = Math.hypot(playerX - ord.table.tableX, playerZ - ord.table.tableZ);
        if (d < bestDist) {
          bestDist = d;
          if (ord.state === 'waiting_order') {
            bestTableInt = {
              type: 'take_order',
              order: ord,
              prompt: `📝 Catat Pesanan ${ord.customerName} (${ord.table.label}) [E]`
            };
          } else if (ord.state === 'waiting_food' && this.carriedDish) {
            bestTableInt = {
              type: 'serve_table',
              order: ord,
              prompt: `🍜 Antar ke ${ord.customerName} (${ord.table.label}) [E]`
            };
          }
        }
      }
      if (bestTableInt) return bestTableInt;

      // 3. Cek kedekatan dengan Gerobak Bakso (sisi belakang gerobak): arahkan bidikan ke bahan di gerobak!
      const dCart = Math.hypot(playerX - GEROBAK_POS.x, playerZ - GEROBAK_POS.z);
      if (dCart <= 3.1) {
        const b = this.heldBowl;
        const hintPrompt = !b.hasBowl
          ? '👀 Bidik Mangkok di belakang Gerobak lalu [E] / Klik'
          : !b.menuId
            ? '👀 Bidik Gelondong Bakso / Mie di etalase lalu [E] / Klik'
            : b.kuahLevel < 1
              ? '👀 Bidik Dandang Kuah Panas lalu [E] / Klik'
              : '🍜 Siap antar ke meja! (Atau bidik Sambal / Kecap / Bungkus)';
        return {
          type: 'gerobak_aim_hint',
          prompt: hintPrompt
        };
      }
    }

    return null;
  }

  // Waypoint otomatis GPS untuk sistem warung (pesanan antar -> meja -> gerobak)
  getDynamicWaypoint() {
    if (!this.isOpen) return null;

    // Jika sedang membawa pesanan antar -> langsung arahkan GPS ke alamat antar!
    const deliveryOrder = this.activeOrders.find((o) => o.isDelivery);
    if (deliveryOrder && this.carriedDish && this.carriedDish.isTakeaway) {
      return {
        x: deliveryOrder.deliveryPoint.x,
        z: deliveryOrder.deliveryPoint.z,
        label: `Antar Bakso: ${deliveryOrder.deliveryPoint.label}`
      };
    }

    // Jika membawa mangkok makan di tempat -> arahkan ke meja pelanggan yang menunggu makanan
    const waitingFood = this.activeOrders.find((o) => !o.isDelivery && o.state === 'waiting_food');
    if (this.carriedDish && !this.carriedDish.isTakeaway && waitingFood) {
      return { x: waitingFood.table.tableX, z: waitingFood.table.tableZ, label: `${waitingFood.table.label}` };
    }

    // Jika ada pelanggan baru duduk belum dicatat -> arahkan ke mejanya
    const waitingOrder = this.activeOrders.find((o) => !o.isDelivery && o.state === 'waiting_order');
    if (waitingOrder) {
      return { x: waitingOrder.table.tableX, z: waitingOrder.table.tableZ, label: `Catat ${waitingOrder.table.label}` };
    }

    // Jika pelanggan sedang berjalan masuk ke warung -> arahkan ke dalam kios / gerobak
    const walkingIn = this.activeOrders.find((o) => !o.isDelivery && o.state === 'walking_in');
    if (walkingIn) {
      return { x: walkingIn.table.tableX, z: walkingIn.table.tableZ, label: `Sambut ${walkingIn.customerName}` };
    }

    // Jika ada pesanan aktif yang perlu diracik -> arahkan ke Gerobak Bakso!
    if (waitingFood || deliveryOrder) {
      return { x: GEROBAK_POS.x, z: GEROBAK_POS.z, label: 'Gerobak Racik Bakso' };
    }

    return {
      x: STORY_LANDMARKS.garasi_paman.interactX,
      z: STORY_LANDMARKS.garasi_paman.interactZ,
      label: 'Warung Bakso Raka'
    };
  }

  _stepWalker(actor, dt, elapsedSec) {
    const target = actor.walkPath[actor.pathIdx];
    if (!target) return true;

    const dx = target[0] - actor.x;
    const dz = target[1] - actor.z;
    const dist = Math.hypot(dx, dz);
    const step = actor.walkSpeed * dt;

    if (dist <= step + 0.05) {
      actor.x = target[0];
      actor.z = target[1];
      actor.pathIdx++;
    } else {
      actor.x += (dx / dist) * step;
      actor.z += (dz / dist) * step;
      actor.rig.root.rotation.y = Math.atan2(dx, dz);
    }

    // Sedikit naik 0.10m saat melangkah di atas lantai dalam Kios yang sudah diperluas mepet trotoar & motor!
    const floorY = actor.x >= 8.8 && actor.z >= 45.6 ? 0.1 : actor.x >= 7.2 ? 0.05 : 0;
    actor.rig.root.position.set(actor.x, floorY, actor.z);
    actor.walkPhase += dt * actor.walkSpeed * 5.2;
    animateArticulatedHuman(actor.rig, { phase: actor.walkPhase, walkAmount: 1, time: elapsedSec });

    return actor.pathIdx >= actor.walkPath.length;
  }

  update(dt, paused, elapsedSec) {
    if (paused) return;

    // 1. Selalu animasikan pelanggan yang sedang berdiri & berjalan keluar (bahkan setelah warung tutup!)
    if (this.leavingCustomers.length > 0) {
      const stillLeaving = [];
      for (const lv of this.leavingCustomers) {
        const done = this._stepWalker(lv, dt, elapsedSec);
        if (done) {
          if (lv.rig) this.scene.remove(lv.rig.root);
        } else {
          stillLeaving.push(lv);
        }
      }
      this.leavingCustomers = stillLeaving;
    }

    if (!this.isOpen) return;

    // 2. Spawn pelanggan berikutnya setelah pelanggan saat ini selesai dilayani & keluar!
    if (this.queue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const spawned = this._spawnNextFromQueue();
        this.spawnTimer = spawned ? 1.5 : 0.8;
      }
    }

    // 3. Update pelanggan aktif (berjalan masuk -> duduk -> kesabaran berkurang)
    const angryList = [];
    for (let i = 0; i < this.activeOrders.length; i++) {
      const ord = this.activeOrders[i];

      if (ord.state === 'walking_in' && ord.rig) {
        const arrivedAtSeat = this._stepWalker(ord, dt, elapsedSec);
        if (arrivedAtSeat) {
          this._applySitPose(ord.rig, ord.table);
          ord.state = 'waiting_order';
          if (this.onCustomerArrived) this.onCustomerArrived(ord);
        }
        continue;
      }

      // Kesabaran baru mulai berkurang setelah pelanggan duduk atau pesanan antar masuk!
      ord.patience = Math.max(0, ord.patience - dt);

      if (ord.rig) {
        ord.rig.headPivot.rotation.y = Math.sin(elapsedSec * 1.4 + i * 1.7) * 0.14;
      }

      if (ord.patience <= 0) {
        angryList.push(ord);
      }
    }

    for (const angry of angryList) {
      this.nightFailedCount++;
      this._finishAndWalkOut(angry);
      if (this.onCustomerLeftAngry) this.onCustomerLeftAngry(angry);
    }
  }

  serialize() {
    return {
      totalMoney: this.totalMoney,
      nightEarnings: this.nightEarnings,
      nightTips: this.nightTips,
      nightPerfectCount: this.nightPerfectCount,
      nightFailedCount: this.nightFailedCount
    };
  }

  deserialize(data) {
    if (!data) return;
    this.totalMoney = data.totalMoney ?? 50000;
    this.nightEarnings = data.nightEarnings ?? 0;
    this.nightTips = data.nightTips ?? 0;
    this.nightPerfectCount = data.nightPerfectCount ?? 0;
    this.nightFailedCount = data.nightFailedCount ?? 0;
  }
}
