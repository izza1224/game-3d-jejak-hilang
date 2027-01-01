import * as THREE from 'three';

// Loader Plug-and-Play untuk Model Mobil 3D Asli (.glb, .gltf, maupun Collada .dae dari 3D Warehouse)!
// Fitur:
// - Cache Promise per modelKey (1 file 3D hanya diunduh & di-parse SEKALI lalu di-clone ke semua mobil tipe sama!)
// - Pembersihan otomatis sampah SketchUp (garis wireframe <lines>, figur 2D seperti 'Heather', kamera, & alas lantai raksasa)
// - Pemisahan OTOMATIS 4 Roda (FL, FR, RL, RR) ke pivot sumbu as roda sejati -> 4 roda BERPUTAR nyata & 2 roda depan BELOK (steering knuckle)!
// - Optimasi draw-call: penggabungan geometri per material untuk bodi & masing-masing roda agar tetap ringan 60 FPS!
// - Auto-skala ke dimensi mobil Indonesia asli, auto-grounding roda pas di y=0, & auto-orientasi hadap +Z!

const TARGET_CAR_LENGTHS = {
  innova: 4.73,
  pajero: 4.78,
  fortuner: 4.79,
  alphard: 4.94,
  avanza: 4.39,
  brio: 3.81,
  carry_angkot: 4.15
};

// Kalibrasi arah depan (+Z) jika ada model 3D Warehouse yang menghadap arah berbeda (0, Math.PI, Math.PI/2, -Math.PI/2)
const CAR_MODEL_OVERRIDES = {
  innova: { yawOffset: 0 },
  pajero: { yawOffset: 0 }
};

// Daftar nama node figur skala 2D bawaan SketchUp yang harus dibuang agar tidak ikut jalan di aspal!
const SKETCHUP_JUNK_RE =
  /^(heather|steve|chris|sophie|lisanne|sang|bryce|susan|derrick|ty|marc|laura|helen|stacy|josh|niraj|skp_camera|camera|ground|floor_plane|shadow_plane)/i;

const WHEEL_NODE_RE = /wheel|tire|tyre|velg|roda|ban|icerallywheel|fortuner_g_v/i;
const NOT_WHEEL_RE = /caliper|fender|arch|mudflap|bumper|body|chassis|door|roof|hood|bonnet|trunk|glass|window|grill/i;

const _modelTemplateCache = new Map();

async function _probeAssetUrl(modelKey) {
  const candidates = [
    { url: `./assets/models/cars/${modelKey}.glb`, format: 'glb' },
    { url: `./assets/models/cars/${modelKey}/model.glb`, format: 'glb' },
    { url: `./assets/models/cars/${modelKey}/model.dae`, format: 'dae' }
  ];
  for (const cand of candidates) {
    try {
      const res = await fetch(cand.url, { method: 'HEAD' });
      if (res.ok) return cand;
    } catch (_) {}
  }
  return null;
}

function _isSketchUpJunkNode(obj) {
  if (!obj) return false;
  if (obj.isLine || obj.isLineSegments || obj.isPoints || obj.isCamera || obj.isLight) return true;
  const name = (obj.name || '').trim();
  if (name && SKETCHUP_JUNK_RE.test(name)) return true;
  return false;
}

function _upgradeMaterial(mat) {
  if (!mat) return new THREE.MeshStandardMaterial({ color: '#d1d5db', roughness: 0.42, metalness: 0.25, side: THREE.DoubleSide });
  if (Array.isArray(mat)) return mat.map(_upgradeMaterial);

  if (mat.map) {
    mat.map.colorSpace = THREE.SRGBColorSpace;
    mat.map.needsUpdate = true;
  }

  const name = (mat.name || '').toLowerCase();
  const isGlass = /glass|kaca|window|windshield|transparent/.test(name) || (mat.transparent && mat.opacity < 0.85);
  const isTire = /tire|ban|rubber|karet/.test(name);
  const isChrome = /chrome|metal|silver|shiny|velg|rim|alloy/.test(name);

  if (mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial) {
    mat.side = THREE.DoubleSide;
    if (isGlass) {
      mat.roughness = 0.08;
      mat.metalness = 0.35;
      mat.transparent = true;
      mat.opacity = Math.min(mat.opacity ?? 0.55, 0.72);
    }
    return mat;
  }

  const color = mat.color ? mat.color.clone() : new THREE.Color('#e5e7eb');
  return new THREE.MeshStandardMaterial({
    name: mat.name || '',
    color,
    map: mat.map || null,
    transparent: isGlass || !!mat.transparent,
    opacity: isGlass ? Math.min(mat.opacity ?? 0.65, 0.72) : (mat.opacity ?? 1.0),
    roughness: isGlass ? 0.08 : isTire ? 0.84 : isChrome ? 0.22 : 0.34,
    metalness: isGlass ? 0.35 : isTire ? 0.05 : isChrome ? 0.82 : 0.28,
    side: THREE.DoubleSide
  });
}

function _stripJunkAndCollectMeshes(root) {
  root.updateMatrixWorld(true);
  const toRemove = [];

  root.traverse((obj) => {
    if (obj === root) return;
    if (_isSketchUpJunkNode(obj)) {
      toRemove.push(obj);
      return;
    }
    if (obj.isMesh) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const isHeatherMat = mats.some((m) => m && /^heather_|^lily_/i.test(m.name || ''));
      if (isHeatherMat) toRemove.push(obj);
    }
  });

  for (const r of toRemove) {
    if (r.parent) r.parent.remove(r);
  }

  root.updateMatrixWorld(true);

  // Deteksi & buang pelat lantai datar raksasa yang sering ikut ter-ekspor dari SketchUp (misal ID5431 di Pajero)
  const meshes = [];
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry || !obj.geometry.attributes?.position) return;
    const b = new THREE.Box3().setFromObject(obj);
    const sz = new THREE.Vector3();
    b.getSize(sz);
    const maxHoriz = Math.max(sz.x, sz.z);
    const minHoriz = Math.min(sz.x, sz.z);
    const vertCount = obj.geometry.attributes.position.count;
    if (sz.y < 0.03 && maxHoriz > 4.0 && minHoriz > 3.5 && vertCount <= 24) {
      if (obj.parent) obj.parent.remove(obj);
      return;
    }
    meshes.push(obj);
  });

  return meshes;
}

function _materialKey(mat) {
  const c = mat.color ? mat.color.getHexString() : 'ffffff';
  const mapUuid = mat.map ? mat.map.uuid : 'nomap';
  const op = Math.round((mat.opacity ?? 1) * 100);
  const tr = mat.transparent ? 1 : 0;
  const r = Math.round((mat.roughness ?? 0.5) * 20);
  const m = Math.round((mat.metalness ?? 0.2) * 20);
  return `${c}_${mapUuid}_${tr}_${op}_${r}_${m}`;
}

function _computeTransformedMeshBox(mesh, normMatrix) {
  const geo = mesh.geometry;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const mat = new THREE.Matrix4().multiplyMatrices(normMatrix, mesh.matrixWorld);
  return geo.boundingBox.clone().applyMatrix4(mat);
}

function _hasWheelAncestor(obj) {
  let p = obj;
  while (p) {
    if (p.name && WHEEL_NODE_RE.test(p.name)) return true;
    p = p.parent;
  }
  return false;
}

function _hasNonWheelName(obj) {
  return !!(obj.name && NOT_WHEEL_RE.test(obj.name));
}

function _mergeMeshListIntoGroup(meshInfos, mergeGeometries, extraOffset = null) {
  const outGroup = new THREE.Group();
  const buckets = new Map();
  const fallback = [];
  const offsetMat = extraOffset ? new THREE.Matrix4().makeTranslation(extraOffset.x, extraOffset.y, extraOffset.z) : null;

  for (const info of meshInfos) {
    const mesh = info.mesh;
    const upgradedMat = _upgradeMaterial(mesh.material);
    const geo = mesh.geometry;
    const fullMat = offsetMat ? new THREE.Matrix4().multiplyMatrices(offsetMat, info.normWorldMatrix) : info.normWorldMatrix;

    if (!mergeGeometries) {
      const g = geo.clone();
      g.applyMatrix4(fullMat);
      const m = new THREE.Mesh(g, upgradedMat);
      m.receiveShadow = true;
      m.castShadow = false;
      outGroup.add(m);
      continue;
    }

    const matList = Array.isArray(upgradedMat) ? upgradedMat : [upgradedMat];
    const hasGroups = Array.isArray(upgradedMat) && geo.groups && geo.groups.length > 0;

    if (!hasGroups) {
      const mat = matList[0];
      if (!mat) continue;
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      g.applyMatrix4(fullMat);
      if (!g.attributes.normal) g.computeVertexNormals();
      const keepUv = !!mat.map && !!g.attributes.uv;
      for (const attrName of Object.keys(g.attributes)) {
        if (attrName === 'position' || attrName === 'normal') continue;
        if (attrName === 'uv' && keepUv) continue;
        g.deleteAttribute(attrName);
      }
      if (mat.map && !g.attributes.uv) {
        const count = g.attributes.position.count;
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
      g.clearGroups();
      const key = `${_materialKey(mat)}_${keepUv ? 'uv' : 'nouv'}`;
      if (!buckets.has(key)) buckets.set(key, { mat, geos: [] });
      buckets.get(key).geos.push(g);
    } else {
      const g = geo.clone();
      g.applyMatrix4(fullMat);
      if (!g.attributes.normal) g.computeVertexNormals();
      fallback.push(new THREE.Mesh(g, upgradedMat));
    }
  }

  if (mergeGeometries) {
    for (const { mat, geos } of buckets.values()) {
      if (geos.length === 0) continue;
      let merged = null;
      if (geos.length === 1) {
        merged = geos[0];
      } else {
        try {
          merged = mergeGeometries(geos, false);
        } catch (_) {
          merged = null;
        }
      }
      if (merged) {
        const m = new THREE.Mesh(merged, mat);
        m.receiveShadow = true;
        m.castShadow = false;
        outGroup.add(m);
        if (geos.length > 1) {
          for (const g of geos) g.dispose();
        }
      } else {
        for (const g of geos) {
          const m = new THREE.Mesh(g, mat);
          m.receiveShadow = true;
          outGroup.add(m);
        }
      }
    }
  }

  for (const m of fallback) {
    m.receiveShadow = true;
    m.castShadow = false;
    outGroup.add(m);
  }

  return outGroup;
}

// Deteksi & pisahkan 4 roda (FL, FR, RL, RR) secara otomatis berdasarkan posisi spasial & nama node!
function _partitionBodyAndWheels(meshInfos, carSize) {
  const halfW = carSize.x * 0.5;
  const halfL = carSize.z * 0.5;

  // Pass 1: Cari kandidat roda utama di 4 kuadran (menyentuh aspal minY < 0.16, di sisi luar kiri/kanan, zona as roda depan/belakang)
  const quadBoxes = { FL: null, FR: null, RL: null, RR: null };
  const quadTagged = { FL: [], FR: [], RL: [], RR: [] };

  const getQuad = (cx, cz) => {
    if (cz >= 0) return cx >= 0 ? 'FL' : 'FR';
    return cx >= 0 ? 'RL' : 'RR';
  };

  for (const info of meshInfos) {
    if (_hasNonWheelName(info.mesh)) continue;
    const { box, size, center } = info;
    // Buang panel bodi besar agar tidak pernah terdeteksi sebagai roda
    if (size.z > 1.05 || size.y > 1.05 || size.x > 0.58) continue;

    const inOuterX = Math.abs(center.x) > halfW * 0.42;
    const inAxleZ = Math.abs(center.z) > halfL * 0.28 && Math.abs(center.z) < halfL * 0.88;
    if (!inOuterX || !inAxleZ) continue;

    const taggedWheel = _hasWheelAncestor(info.mesh);
    const looksLikeTire =
      box.min.y <= 0.16 &&
      box.max.y >= 0.42 &&
      box.max.y <= 0.96 &&
      size.y >= 0.38 &&
      size.z >= 0.38 &&
      size.x <= 0.48;

    if (taggedWheel && box.max.y <= 0.98) {
      const q = getQuad(center.x, center.z);
      quadTagged[q].push(info);
      if (!quadBoxes[q]) quadBoxes[q] = box.clone();
      else quadBoxes[q].union(box);
    } else if (looksLikeTire) {
      const q = getQuad(center.x, center.z);
      if (!quadBoxes[q]) quadBoxes[q] = box.clone();
      else quadBoxes[q].union(box);
    }
  }

  // Hitung pusat as roda (ax, ay, az) & radius per kuadran yang ditemukan
  const wheelDefs = {};
  let sumR = 0;
  let rCount = 0;
  for (const q of ['FL', 'FR', 'RL', 'RR']) {
    const b = quadBoxes[q];
    if (!b) continue;
    const sz = new THREE.Vector3();
    const c = new THREE.Vector3();
    b.getSize(sz);
    b.getCenter(c);
    const radius = Math.max(0.24, Math.min(0.46, Math.max(sz.y, sz.z) * 0.5));
    wheelDefs[q] = {
      quad: q,
      cx: c.x,
      cy: b.min.y + radius,
      cz: c.z,
      radius,
      minX: b.min.x - 0.06,
      maxX: b.max.x + 0.06,
      meshes: []
    };
    sumR += radius;
    rCount++;
  }

  const foundCount = Object.keys(wheelDefs).length;
  if (foundCount < 4) {
    // Jika kurang dari 4 kuadran yang terdeteksi sempurna, jangan paksa agar tidak ada roda aneh
    return { bodyMeshes: meshInfos, wheelDefs: {}, avgRadius: 0.34 };
  }

  // Pass 2: Masukkan semua sub-mesh ban/velg/baut/cakram yang berada di dalam silinder masing-masing roda!
  const bodyMeshes = [];
  for (const info of meshInfos) {
    const { mesh, box, size, center } = info;
    if (_hasNonWheelName(mesh) || size.z > 1.02 || size.y > 1.02 || size.x > 0.56) {
      bodyMeshes.push(info);
      continue;
    }

    const q = getQuad(center.x, center.z);
    const wd = wheelDefs[q];
    const taggedWheel = _hasWheelAncestor(mesh);

    const distYZ = Math.hypot(center.y - wd.cy, center.z - wd.cz);
    const insideCyl =
      distYZ <= wd.radius * 0.94 &&
      box.min.y >= -0.05 &&
      box.max.y <= wd.cy + wd.radius * 1.08 &&
      center.x >= wd.minX - 0.08 &&
      center.x <= wd.maxX + 0.08 &&
      box.min.x >= wd.minX - 0.14 &&
      box.max.x <= wd.maxX + 0.14;

    if (taggedWheel && distYZ <= wd.radius * 1.15 && box.max.y <= wd.cy + wd.radius * 1.12) {
      wd.meshes.push(info);
    } else if (insideCyl) {
      wd.meshes.push(info);
    } else {
      bodyMeshes.push(info);
    }
  }

  // Pastikan setiap roda punya minimal 1 mesh, kalau tidak batalkan pemisahan
  for (const q of ['FL', 'FR', 'RL', 'RR']) {
    if (wheelDefs[q].meshes.length === 0) {
      return { bodyMeshes: meshInfos, wheelDefs: {}, avgRadius: 0.34 };
    }
  }

  return { bodyMeshes, wheelDefs, avgRadius: rCount > 0 ? sumR / rCount : 0.34 };
}

async function _bakeOptimizedCarGroup(rawRoot, modelKey) {
  const meshes = _stripJunkAndCollectMeshes(rawRoot);
  if (meshes.length === 0) return null;

  let mergeGeometries = null;
  try {
    const utils = await import('three/addons/utils/BufferGeometryUtils.js');
    mergeGeometries = utils.mergeGeometries;
  } catch (_) {}

  rawRoot.updateMatrixWorld(true);

  // Hitung bounding box mentah seluruh mobil bersih untuk menyusun normMatrix (skala + hadap +Z + ground y=0)
  const rawBox = new THREE.Box3();
  for (const m of meshes) {
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    rawBox.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));
  }
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);
  const maxXZ = Math.max(rawSize.x, rawSize.z, 0.01);
  const targetLen = TARGET_CAR_LENGTHS[modelKey] || 4.65;
  const scale = targetLen / maxXZ;

  const autoYaw = rawSize.x > rawSize.z * 1.12 ? Math.PI / 2 : 0;
  const overrideYaw = CAR_MODEL_OVERRIDES[modelKey]?.yawOffset || 0;
  const totalYaw = autoYaw + overrideYaw;

  const rotScaleMat = new THREE.Matrix4()
    .makeRotationY(totalYaw)
    .multiply(new THREE.Matrix4().makeScale(scale, scale, scale));

  // Hitung bounding box pasca rotasi & skala agar titik tengah X/Z = 0 dan tapak ban pas di y = 0
  const scaledBox = new THREE.Box3();
  for (const m of meshes) {
    const mat = new THREE.Matrix4().multiplyMatrices(rotScaleMat, m.matrixWorld);
    scaledBox.union(m.geometry.boundingBox.clone().applyMatrix4(mat));
  }
  const scaledCenter = new THREE.Vector3();
  const carSize = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  scaledBox.getSize(carSize);

  const normMatrix = new THREE.Matrix4()
    .makeTranslation(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z)
    .multiply(rotScaleMat);

  // Siapkan info tiap mesh dalam koordinat mobil ter-normalisasi (meter, hadap +Z, y=0 di aspal)
  const meshInfos = meshes.map((mesh) => {
    const normWorldMatrix = new THREE.Matrix4().multiplyMatrices(normMatrix, mesh.matrixWorld);
    const box = _computeTransformedMeshBox(mesh, normMatrix);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    return { mesh, normWorldMatrix, box, size, center };
  });

  // Pisahkan Bodi Statis & 4 Roda Bergerak (FL, FR, RL, RR)!
  const { bodyMeshes, wheelDefs, avgRadius } = _partitionBodyAndWheels(meshInfos, carSize);

  const wrapper = new THREE.Group();
  wrapper.name = `car_root_${modelKey}`;

  const bodyGroup = _mergeMeshListIntoGroup(bodyMeshes, mergeGeometries);
  bodyGroup.name = `car_body_${modelKey}`;
  wrapper.add(bodyGroup);

  let wheelsSeparated = 0;
  for (const q of ['FL', 'FR', 'RL', 'RR']) {
    const wd = wheelDefs[q];
    if (!wd) continue;

    // Pusatkan geometri roda tepat di (0,0,0) = pusat as roda sejati!
    const wheelMeshGroup = _mergeMeshListIntoGroup(
      wd.meshes,
      mergeGeometries,
      new THREE.Vector3(-wd.cx, -wd.cy, -wd.cz)
    );
    wheelMeshGroup.name = `wheel_spin_${q}`;

    if (q === 'FL' || q === 'FR') {
      // Roda depan dibungkus steerKnuckle agar bisa BELOK kiri/kanan + BERPUTAR!
      const knuckle = new THREE.Group();
      knuckle.name = `wheel_knuckle_${q}`;
      knuckle.position.set(wd.cx, wd.cy, wd.cz);
      knuckle.add(wheelMeshGroup);
      wrapper.add(knuckle);
    } else {
      // Roda belakang dipasang langsung pada posisi as belakang agar BERPUTAR mulus!
      wheelMeshGroup.position.set(wd.cx, wd.cy, wd.cz);
      wrapper.add(wheelMeshGroup);
    }
    wheelsSeparated++;
  }

  console.info(
    `[CustomCarLoader] Loaded "${modelKey}" (body=${bodyGroup.children.length} meshes, separatedWheels=${wheelsSeparated}, wheelR=${avgRadius.toFixed(2)}m, size=${carSize.x.toFixed(2)}x${carSize.y.toFixed(2)}x${carSize.z.toFixed(2)}m)`
  );

  return {
    template: wrapper,
    length: carSize.z,
    width: carSize.x,
    height: carSize.y,
    wheelRadius: avgRadius
  };
}

async function _loadTemplateOnce(modelKey) {
  const found = await _probeAssetUrl(modelKey);
  if (!found) return null;

  try {
    let rawRoot = null;
    if (found.format === 'glb') {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(found.url);
      rawRoot = gltf.scene;
    } else if (found.format === 'dae') {
      const { ColladaLoader } = await import('three/addons/loaders/ColladaLoader.js');
      const loader = new ColladaLoader();
      const collada = await loader.loadAsync(found.url);
      rawRoot = collada.scene;
    }

    if (!rawRoot) return null;
    return await _bakeOptimizedCarGroup(rawRoot, modelKey);
  } catch (err) {
    console.warn(`[CustomCarLoader] Gagal memuat model "${modelKey}" dari ${found.url}:`, err);
    return null;
  }
}

/**
 * Memuat model mobil 3D kustom (.glb/.dae) dengan caching otomatis + pemisahan 4 roda bergerak.
 * Mengembalikan clone ringan beserta array spinWheels (4 roda) & steerKnuckles (2 roda depan).
 */
export async function loadCustomCarClone(modelKey) {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return null;
  if (!_modelTemplateCache.has(modelKey)) {
    _modelTemplateCache.set(modelKey, _loadTemplateOnce(modelKey));
  }
  const result = await _modelTemplateCache.get(modelKey);
  if (!result || !result.template) return null;

  const cloned = result.template.clone(true);
  const spinWheels = [];
  const steerKnuckles = [];

  for (const q of ['FL', 'FR', 'RL', 'RR']) {
    const sw = cloned.getObjectByName(`wheel_spin_${q}`);
    if (sw) spinWheels.push(sw);
  }
  for (const q of ['FL', 'FR']) {
    const kn = cloned.getObjectByName(`wheel_knuckle_${q}`);
    if (kn) steerKnuckles.push(kn);
  }

  return {
    mesh: cloned,
    length: result.length,
    width: result.width,
    height: result.height,
    wheelRadius: result.wheelRadius || 0.34,
    spinWheels,
    steerKnuckles
  };
}
