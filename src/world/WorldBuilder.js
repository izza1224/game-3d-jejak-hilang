import * as THREE from 'three';
import { mergeGeometries } from '../../node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  OSM_ROADS,
  OSM_WATERWAYS,
  STORY_LANDMARKS,
  pointToSegmentDistanceSq,
  getNearestRoadInfo
} from '../data/osmMapData.js';
import {
  getAsphaltPBR,
  getAlleyPavingPBR,
  getTiledFloorPBR,
  getGroundGrassPBR,
  getWoodPBR,
  getStuccoWallTexture,
  getWallBumpTexture,
  getClayRoofTexture,
  getRoofBumpTexture,
  getFenceTexture,
  getPortalStripeTexture,
  getBlackWhiteCurbTexture,
  getSidewalkTilePBR,
  getConcreteDrivewayPBR,
  getSkylineFacadeTexture,
  getHouseNumberTexture,
  getSignboardTexture,
  getMissingPosterTexture,
  createContactShadowMesh,
  getSoftShadowMaterial,
  createVolumetricBeamMaterial
} from './ProceduralTextures.js';

function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Memahat batu alam organik non-kotak dari Dodecahedron dengan perturbasi vertex
function createNaturalRockGeometry(radius = 0.7, seed = 1) {
  const rand = mulberry32(seed);
  const geo = new THREE.DodecahedronGeometry(radius, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n = 0.78 + Math.sin(vx * 3.7 + seed) * 0.14 + Math.cos(vz * 4.1) * 0.12 + (rand() - 0.5) * 0.08;
    pos.setXYZ(i, vx * n, Math.max(0.02, (vy + radius * 0.45) * 0.68 * n), vz * n);
  }
  geo.computeVertexNormals();
  return geo;
}

// Sisi belakang daun/rumput tetap terang (normal tidak dibalik)
function keepNormals(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'
    );
  };
  return mat;
}

function canvasTexture(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), mulberry32(size * 31));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeLeafTexture() {
  return canvasTexture(256, (ctx, r) => {
    for (let i = 0; i < 70; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * 96;
      ctx.save();
      ctx.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d);
      ctx.rotate(a + (r() - 0.5));
      ctx.fillStyle = `hsl(${82 + r() * 28}, ${38 + r() * 22}%, ${20 + r() * 20}%)`;
      ctx.beginPath();
      ctx.ellipse(0, 0, 25, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(190,210,130,0.5)';
      ctx.beginPath();
      ctx.moveTo(-23, 0);
      ctx.lineTo(23, 0);
      ctx.stroke();
      ctx.restore();
    }
  });
}

function makeBarkTexture() {
  const tex = canvasTexture(256, (ctx, r) => {
    ctx.fillStyle = '#6a5240';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = r() > 0.55 ? '#8b735c' : '#3b2d22';
      ctx.fillRect(r() * 256, r() * 256, 2 + r() * 4, 8 + r() * 30);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export class WorldBuilder {
  constructor(scene) {
    this.scene = scene;
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.solidColliders = [];
    this.carOnlyColliders = [];
    this.dynamicBarricadeGroup = new THREE.Group();
    this.dynamicBarricadeActive = false;
    this.dynamicBarricadeColliders = [];

    this.streetLamps = [];
    this.windowMaterials = [];
    this.sunsetShafts = [];
    this.abandonedBlinkMat = null;
    this.policeBeaconMat = null;
  }

  build() {
    this._initSharedMaterials();
    this._buildGroundAndCanal();
    this._buildRoadsAndPortals();
    this._buildStoryLandmarks();
    this._buildSidewalkFencesAndDriveways();
    this._buildProceduralNeighborhoodAndNature();
    this._fillStreetFences();
    this._buildRealistic3DGrass();
    this._buildCitySkylineAndProps();
    this._buildStreetLampsPowerLinesAndVolumetrics();
    this._buildAct5BarricadeProps();

    return {
      streetLamps: this.streetLamps,
      windowMaterials: this.windowMaterials,
      sunsetShafts: this.sunsetShafts
    };
  }

  _initSharedMaterials() {
    const wood = getWoodPBR('#6b3f22');
    this.woodFurnitureMat = new THREE.MeshStandardMaterial({
      map: wood.map,
      bumpMap: wood.bumpMap,
      bumpScale: 0.025,
      roughness: 0.34,
      metalness: 0.05
    });

    const tile = getTiledFloorPBR('#cfc5b4');
    this.reflectiveTileMat = new THREE.MeshPhysicalMaterial({
      map: tile.map,
      bumpMap: tile.bumpMap,
      bumpScale: 0.015,
      roughnessMap: tile.roughnessMap,
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.72,
      clearcoatRoughness: 0.16
    });

    this.rockMat = new THREE.MeshStandardMaterial({
      color: '#73706a',
      bumpMap: getWallBumpTexture(),
      bumpScale: 0.05,
      roughness: 0.88
    });

    this.fenceMat = new THREE.MeshStandardMaterial({
      map: getFenceTexture(),
      bumpMap: getWallBumpTexture(),
      bumpScale: 0.02,
      roughness: 0.85
    });

    const conc = getConcreteDrivewayPBR();
    this.concreteDrivewayMat = new THREE.MeshStandardMaterial({
      map: conc.map,
      bumpMap: conc.bumpMap,
      bumpScale: 0.03,
      roughness: 0.82
    });

    this.ironRailMat = new THREE.MeshStandardMaterial({
      color: '#1f2937',
      roughness: 0.45,
      metalness: 0.65
    });
  }

  _getWallMat(hex) {
    return new THREE.MeshStandardMaterial({
      map: getStuccoWallTexture(hex),
      bumpMap: getWallBumpTexture(),
      bumpScale: 0.025,
      roughness: 0.82
    });
  }

  _getRoofMat(hex) {
    return new THREE.MeshStandardMaterial({
      map: getClayRoofTexture(hex),
      bumpMap: getRoofBumpTexture(),
      bumpScale: 0.055,
      roughness: 0.68
    });
  }

  setAct5Barricade(active) {
    this.dynamicBarricadeActive = active;
    this.dynamicBarricadeGroup.visible = active;
  }

  updateAnimatedProps(elapsedSec) {
    if (this.abandonedBlinkMat) {
      const on = Math.sin(elapsedSec * 6.5) > 0.25;
      this.abandonedBlinkMat.emissiveIntensity = on ? 3.2 : 0.1;
    }
    if (this.policeBeaconMat) {
      this.policeBeaconMat.emissiveIntensity = 1.8 + Math.sin(elapsedSec * 8.0) * 1.4;
    }
  }

  _addBoxCollider(cx, cz, halfW, halfD, carOnly = false, label = '') {
    const box = {
      minX: cx - halfW,
      maxX: cx + halfW,
      minZ: cz - halfD,
      maxZ: cz + halfD,
      cx,
      cz,
      label
    };
    if (carOnly) this.carOnlyColliders.push(box);
    else this.solidColliders.push(box);
  }

  resolveCircleCollision(x, z, radius, isCar = false) {
    // Tidak bisa menembus orang dan kendaraan
    for (const o of this.getDynamic?.() || []) {
      const dx = x - o.x, dz = z - o.z, dist = Math.hypot(dx, dz), min = radius + o.r;
      if (dist < min && dist > 0.001) {
        x = o.x + (dx / dist) * min;
        z = o.z + (dz / dist) * min;
      }
    }
    let nx = x;
    let nz = z;
    let hitPortal = false;
    let hitSolid = false;

    const limitX = 99;
    const limitZMin = -87;
    const limitZMax = 96;
    if (nx < -limitX) { nx = -limitX; hitSolid = true; }
    if (nx > limitX) { nx = limitX; hitSolid = true; }
    if (nz < limitZMin) { nz = limitZMin; hitSolid = true; }
    if (nz > limitZMax) { nz = limitZMax; hitSolid = true; }

    const checkList = (list, flagPortal = false) => {
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        const closestX = Math.max(b.minX, Math.min(nx, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(nz, b.maxZ));
        const dx = nx - closestX;
        const dz = nz - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
          if (flagPortal) hitPortal = true;
          else hitSolid = true;

          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const overlap = radius - dist;
            nx += (dx / dist) * overlap;
            nz += (dz / dist) * overlap;
          } else {
            const dLeft = Math.abs(nx - b.minX);
            const dRight = Math.abs(nx - b.maxX);
            const dTop = Math.abs(nz - b.minZ);
            const dBot = Math.abs(nz - b.maxZ);
            const m = Math.min(dLeft, dRight, dTop, dBot);
            if (m === dLeft) nx = b.minX - radius;
            else if (m === dRight) nx = b.maxX + radius;
            else if (m === dTop) nz = b.minZ - radius;
            else nz = b.maxZ + radius;
          }
        }
      }
    };

    checkList(this.solidColliders, false);
    if (this.dynamicBarricadeActive) checkList(this.dynamicBarricadeColliders, false);
    if (isCar) checkList(this.carOnlyColliders, true);

    return { x: nx, z: nz, hitPortal, hitSolid };
  }

  _buildGroundAndCanal() {
    // Tanah & rumput PBR (dengan relief bump, tidak rata!)
    const grass = getGroundGrassPBR();
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(250, 230),
      new THREE.MeshStandardMaterial({
        map: grass.map,
        bumpMap: grass.bumpMap,
        bumpScale: 0.04,
        roughness: 0.92
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    this.worldGroup.add(ground);

    // Air Kanal Kali Semarang Reflektif + Tanggul Batu di Utara
    for (const water of OSM_WATERWAYS) {
      const canal = new THREE.Mesh(
        new THREE.PlaneGeometry(230, water.width),
        new THREE.MeshPhysicalMaterial({
          color: '#182b2e',
          roughness: 0.12,
          metalness: 0.25,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08
        })
      );
      canal.rotation.x = -Math.PI / 2;
      canal.position.set(0, -0.25, -95);
      this.worldGroup.add(canal);

      const parapet = new THREE.Mesh(
        new THREE.BoxGeometry(220, 0.95, 0.65),
        new THREE.MeshStandardMaterial({
          color: '#7c7870',
          bumpMap: getWallBumpTexture(),
          bumpScale: 0.03,
          roughness: 0.88
        })
      );
      parapet.position.set(0, 0.42, -87.8);
      parapet.castShadow = true;
      parapet.receiveShadow = true;
      this.worldGroup.add(parapet);
    }
  }

  _buildRoadsAndPortals() {
    const bwCurbTex = getBlackWhiteCurbTexture();
    const curbMat = new THREE.MeshStandardMaterial({
      map: bwCurbTex,
      roughness: 0.78
    });
    const swPBR = getSidewalkTilePBR();
    const sidewalkMat = new THREE.MeshStandardMaterial({
      map: swPBR.map,
      bumpMap: swPBR.bumpMap,
      bumpScale: 0.025,
      roughness: 0.74
    });
    const portalStripeMat = new THREE.MeshStandardMaterial({
      map: getPortalStripeTexture(),
      roughness: 0.42,
      metalness: 0.35
    });

    // Shared PBR Road Materials (Tanpa clone tekstur berulang -> hemat VRAM & 60 FPS!)
    const aspLine = getAsphaltPBR(true);
    const aspPlain = getAsphaltPBR(false);
    const alleyPav = getAlleyPavingPBR();

    const makeRoadGeometry = (w, len, tileLen) => {
      const geo = new THREE.PlaneGeometry(w, len);
      const uv = geo.attributes.uv;
      const vRepeat = Math.max(1, len / tileLen);
      for (let i = 0; i < uv.count; i++) {
        uv.setY(i, uv.getY(i) * vRepeat);
      }
      return geo;
    };

    const matMainLine = new THREE.MeshStandardMaterial({
      map: aspLine.map,
      bumpMap: aspLine.bumpMap,
      bumpScale: 0.032,
      roughnessMap: aspLine.roughnessMap,
      roughness: 0.88,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -2
    });
    const matMainPlain = new THREE.MeshStandardMaterial({
      map: aspPlain.map,
      bumpMap: aspPlain.bumpMap,
      bumpScale: 0.032,
      roughnessMap: aspPlain.roughnessMap,
      roughness: 0.88,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -2
    });
    const matAlley = new THREE.MeshStandardMaterial({
      map: alleyPav.map,
      bumpMap: alleyPav.bumpMap,
      bumpScale: 0.035,
      roughness: 0.84,
      polygonOffset: true,
      polygonOffsetFactor: -1
    });

    let roadLayer = 0;
    let walkLayer = 0;
    for (const road of OSM_ROADS) {
      const pts = road.points;
      const roadMat = road.motorOnly ? matAlley : road.hasCenterLine ? matMainLine : matMainPlain;

      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i];
        const [bx, bz] = pts[i + 1];
        const dx = bx - ax;
        const dz = bz - az;
        const len = Math.hypot(dx, dz);
        const angle = Math.atan2(dx, dz);
        const midX = (ax + bx) * 0.5;
        const midZ = (az + bz) * 0.5;

        const segGeo = makeRoadGeometry(road.width, len + road.width * 0.45, road.motorOnly ? 3.5 : 8.5);
        const mesh = new THREE.Mesh(segGeo, roadMat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.rotation.z = angle;
        mesh.position.set(midX, 0.006 + roadLayer++ * 0.0025, midZ);
        mesh.receiveShadow = true;
        this.worldGroup.add(mesh);

        if (!road.motorOnly && len > 18) {
          const curbLen = len - 10;
          const nx = Math.cos(angle);
          const nz = -Math.sin(angle);
          const curbOffset = road.width * 0.5 + 0.25;
          const walkOffset = road.width * 0.5 + 1.55;

          const curbGeo = new THREE.BoxGeometry(0.45, 0.16, curbLen);
          const cUv = curbGeo.attributes.uv;
          const cRep = Math.max(1, curbLen / 4.2);
          for (let u = 0; u < cUv.count; u++) cUv.setX(u, cUv.getX(u) * cRep);

          const walkGeo = makeRoadGeometry(2.15, curbLen, 3.2);

          for (const side of [-1, 1]) {
            // Kanstin Hitam-Putih ikonik jalan Indonesia
            const curb = new THREE.Mesh(curbGeo, curbMat);
            curb.rotation.y = angle;
            curb.position.set(midX + nx * curbOffset * side, 0.08, midZ + nz * curbOffset * side);
            curb.receiveShadow = true;
            this.worldGroup.add(curb);

            // Trotoar paving blok pola merah-krem & jalur kuning difabel!
            const walk = new THREE.Mesh(walkGeo, sidewalkMat);
            walk.rotation.x = -Math.PI / 2;
            walk.rotation.z = angle;
            walk.position.set(midX + nx * walkOffset * side, 0.146 + (walkLayer++ % 8) * 0.0015, midZ + nz * walkOffset * side);
            walk.receiveShadow = true;
            this.worldGroup.add(walk);
          }
        }
      }

      if (road.portals) {
        for (const p of road.portals) {
          const pGroup = new THREE.Group();
          pGroup.position.set(p.x, 0, p.z);
          pGroup.rotation.y = p.angle;

          for (const sx of [-1.72, 1.72]) {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 2.35, 12), portalStripeMat);
            post.position.set(sx, 1.175, 0);
            post.castShadow = true;
            pGroup.add(post);
          }
          for (const bx of [-0.9, 0.9]) {
            const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.95, 12), portalStripeMat);
            bollard.position.set(bx, 0.475, 0);
            bollard.castShadow = true;
            pGroup.add(bollard);
          }
          const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 3.6, 12), portalStripeMat);
          topBar.rotation.z = Math.PI / 2;
          topBar.position.set(0, 2.28, 0);
          topBar.castShadow = true;
          pGroup.add(topBar);

          const signTex = getSignboardTexture('PORTAL GANG', 'MOTOR & JALAN KAKI', '#18181b', '#fde047', '#eab308');
          const signMesh = new THREE.Mesh(
            new THREE.BoxGeometry(1.45, 0.4, 0.05),
            new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 })
          );
          signMesh.position.set(0, 2.56, 0);
          pGroup.add(signMesh);

          this.worldGroup.add(pGroup);
          this._addBoxCollider(p.x, p.z, 1.25, 1.25, true, `Portal ${road.name}`);
        }
      }
    }

    const streetSigns = [
      { x: 5.5, z: 69, text: 'JL. YUDISTIRA' },
      { x: 7.2, z: 15, text: 'GG. SADEWA' },
      { x: -7.2, z: -19, text: 'GG. MELATI' },
      { x: -62, z: 69, text: 'JL. INDRAPRASTA' },
      { x: 58, z: 69, text: 'JL. ARJUNA' },
      { x: 6, z: -74, text: 'JL. KALI SEMARANG' }
    ];
    const poleMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.6, roughness: 0.35 });
    for (const s of streetSigns) {
      const g = new THREE.Group();
      g.position.set(s.x, 0, s.z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 2.5, 10), poleMat);
      pole.position.y = 1.25;
      g.add(pole);

      const plateTex = getSignboardTexture(s.text, '', '#14532d', '#ffffff', '#dcfce7');
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(1.38, 0.34, 0.05),
        new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.5 })
      );
      plate.position.y = 2.38;
      g.add(plate);
      this.worldGroup.add(g);
    }
  }

  _makeWindowMesh(w, h, alwaysDark = false) {
    const mat = new THREE.MeshPhysicalMaterial({
      color: alwaysDark ? '#14171c' : '#2f4252',
      emissive: new THREE.Color(alwaysDark ? '#000000' : '#ffb85c'),
      emissiveIntensity: 0,
      roughness: 0.14,
      metalness: 0.2,
      clearcoat: 0.9
    });
    mat.userData.alwaysDark = alwaysDark;
    this.windowMaterials.push(mat);
    return new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), mat);
  }

  _addNumberPlate(parent, numStr, x, y, z, rotY = 0) {
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.32),
      new THREE.MeshStandardMaterial({ map: getHouseNumberTexture(numStr), roughness: 0.45 })
    );
    plate.position.set(x, y, z);
    plate.rotation.y = rotY;
    parent.add(plate);
  }

  _buildTableAndFurniture(parent, x, z) {
    // Meja Kayu Jati PBR dengan 4 kaki silinder halus + bayangan kontak lembut (tidak melayang!)
    const fg = new THREE.Group();
    fg.position.set(x, 0, z);
    fg.add(createContactShadowMesh(2.2, 1.35, 0.48));

    const top = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.95), this.woodFurnitureMat);
    top.position.y = 0.84;
    top.castShadow = true;
    top.receiveShadow = true;
    fg.add(top);

    for (const [lx, lz] of [[-0.76, -0.38], [0.76, -0.38], [-0.76, 0.38], [0.76, 0.38]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.82, 10), this.woodFurnitureMat);
      leg.position.set(lx, 0.41, lz);
      leg.castShadow = true;
      fg.add(leg);
    }

    // Kursi kayu di samping meja
    const chair = new THREE.Group();
    chair.position.set(0.5, 0, -0.72);
    chair.add(createContactShadowMesh(0.7, 0.7, 0.4));
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.46), this.woodFurnitureMat);
    seat.position.y = 0.46;
    chair.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.05), this.woodFurnitureMat);
    back.position.set(0, 0.68, -0.21);
    chair.add(back);
    for (const [cx, cz] of [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]]) {
      const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.45, 8), this.woodFurnitureMat);
      cl.position.set(cx, 0.225, cz);
      chair.add(cl);
    }
    fg.add(chair);

    parent.add(fg);
  }

  _buildStoryLandmarks() {
    // 1. GARASI PAMAN HENDRA NO. 17 (Lantai Keramik Reflektif, Furnitur Kayu PBR, Volumetric Rays!)
    {
      const L = STORY_LANDMARKS.garasi_paman;
      const g = new THREE.Group();
      g.position.set(L.x, 0, L.z);

      // Lantai Keramik Reflektif (Memantulkan langit senja & lampu!)
      const yard = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.08, 17.5), this.reflectiveTileMat);
      yard.position.set(-2, 0.04, 0);
      yard.receiveShadow = true;
      g.add(yard);

      const houseBody = new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.3, 8.6), this._getWallMat('#ebd0a7'));
      houseBody.position.set(2.8, 2.15, -3.2);
      houseBody.castShadow = true;
      houseBody.receiveShadow = true;
      g.add(houseBody);
      this._addBoxCollider(L.x + 2.8, L.z - 3.2, 4.4, 4.4, false, 'Rumah Paman');

      const roof = new THREE.Mesh(new THREE.ConeGeometry(7.1, 2.5, 4), this._getRoofMat('#9c4427'));
      roof.rotation.y = Math.PI / 4;
      roof.position.set(2.8, 5.55, -3.2);
      roof.castShadow = true;
      g.add(roof);

      const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.2, 10.6), this._getRoofMat('#6b3f2b'));
      canopyRoof.position.set(-3.0, 3.6, 2.8);
      canopyRoof.castShadow = true;
      g.add(canopyRoof);

      const pillarMat = this._getWallMat('#dfd5c5');
      for (const [px, pz] of [[-7.9, -2.1], [-7.9, 7.8], [1.9, 7.8]]) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 3.6, 12), pillarMat);
        pillar.position.set(px, 1.8, pz);
        pillar.castShadow = true;
        g.add(pillar);
      }

      // Meja Kerja Kayu Jati PBR + Lemari Perkakas + Drum Oli + Surat Paman
      this._buildTableAndFurniture(g, -1.6, -0.5);

      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.85, 0.6), this.woodFurnitureMat);
      cabinet.position.set(2.6, 0.925, 1.6);
      cabinet.castShadow = true;
      g.add(cabinet);

      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.92, 16),
        new THREE.MeshStandardMaterial({ color: '#1d4ed8', metalness: 0.55, roughness: 0.35 })
      );
      drum.position.set(-2.2, 0.46, 7.2);
      drum.castShadow = true;
      g.add(drum);

      const noteMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.025, 0.32),
        new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 0.45 })
      );
      noteMesh.position.set(-1.6, 0.9, -0.5);
      g.add(noteMesh);

      // Sorot Volumetric Cahaya Lampu Garasi Hangat!
      const garageBeamGeo = new THREE.ConeGeometry(3.2, 3.5, 18, 1, true);
      const garageBeam = new THREE.Mesh(garageBeamGeo, createVolumetricBeamMaterial('#ffbe6b', 0.16));
      garageBeam.position.set(-3.0, 1.82, 2.8);
      g.add(garageBeam);

      // Berkas Sinar Matahari Senja (Volumetric Golden Sunset Shaft) masuk ke halaman garasi!
      const sunsetGeo = new THREE.ConeGeometry(3.8, 9.5, 16, 1, true);
      const sunsetRay = new THREE.Mesh(sunsetGeo, createVolumetricBeamMaterial('#ffd085', 0.15));
      sunsetRay.position.set(-6.5, 4.2, 2.2);
      sunsetRay.rotation.z = -0.68;
      g.add(sunsetRay);
      this.sunsetShafts.push(sunsetRay);

      const fNorth = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.6, 5.2), this.fenceMat);
      fNorth.position.set(-7.6, 0.8, -5.8);
      g.add(fNorth);
      this._addBoxCollider(L.x - 7.6, L.z - 5.8, 0.35, 2.6, false, 'Pagar Garasi');
      this._addNumberPlate(g, '17', -7.85, 1.22, -3.6, -Math.PI / 2);

      const signTex = getSignboardTexture('GARASI & RENTAL HENDRA', 'JL. YUDISTIRA NO. 17', '#1e293b', '#fef3c7', '#f59e0b');
      const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 1.05, 3.4),
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 })
      );
      signBoard.position.set(-8.0, 4.05, 2.8);
      g.add(signBoard);

      this.worldGroup.add(g);
    }

    // 2. WARUNG MAKAN BU SARI (Gang Sadewa No. 24)
    {
      const L = STORY_LANDMARKS.warung_sari;
      const g = new THREE.Group();
      g.position.set(L.x, 0, L.z);

      const patio = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.07, 7.6), this.reflectiveTileMat);
      patio.position.set(0, 0.035, 1.2);
      patio.receiveShadow = true;
      g.add(patio);

      const body = new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.3, 5.0), this._getWallMat('#e7b98a'));
      body.position.y = 1.65;
      body.castShadow = true;
      body.receiveShadow = true;
      g.add(body);
      this._addBoxCollider(L.x, L.z, 3.4, 2.6, false, 'Warung Bu Sari');

      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 0.12, 2.4),
        new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.65 })
      );
      awning.position.set(0, 2.55, 3.4);
      awning.rotation.x = 0.18;
      awning.castShadow = true;
      g.add(awning);

      // Bangku kayu PBR + Gerobak Etalase Kaca
      const bench = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.46, 0.52), this.woodFurnitureMat);
      bench.position.set(0.4, 0.23, 3.35);
      bench.castShadow = true;
      g.add(bench);
      const bShadow = createContactShadowMesh(3.6, 0.8, 0.45);
      bShadow.position.set(0.4, 0.03, 3.35);
      g.add(bShadow);

      const signTex = getSignboardTexture('WARUNG BU SARI', 'NASI HANGAT & KOPI MALAM', '#14532d', '#fef9c3', '#facc15');
      const sign = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 0.1), new THREE.MeshStandardMaterial({ map: signTex }));
      sign.position.set(0, 3.2, 2.56);
      g.add(sign);

      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 2.5, 16, 1, true), createVolumetricBeamMaterial('#ffcc77', 0.18));
      cone.position.set(0, 1.28, 3.4);
      g.add(cone);

      this.worldGroup.add(g);
    }

    // 3. BENGKEL & SPBU MINI BANG JAKA (Jl. Indraprasta No. 52)
    {
      const L = STORY_LANDMARKS.bengkel_jaka;
      const g = new THREE.Group();
      g.position.set(L.x, 0, L.z);

      const floor = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.08, 15.5), this.reflectiveTileMat);
      floor.position.set(2, 0.04, 0);
      floor.receiveShadow = true;
      g.add(floor);

      const shop = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.0, 10.2), this._getWallMat('#cbd5e1'));
      shop.position.set(-2.2, 2.0, 0);
      shop.castShadow = true;
      g.add(shop);
      this._addBoxCollider(L.x - 2.2, L.z, 3.9, 5.2, false, 'Bengkel Bang Jaka');

      // Tumpukan ban karet bundar di samping bengkel
      const tireStackMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.82 });
      for (let t = 0; t < 3; t++) {
        const tr = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 10, 18), tireStackMat);
        tr.rotation.x = Math.PI / 2;
        tr.position.set(2.4, 0.12 + t * 0.21, 4.2);
        g.add(tr);
      }

      // Dispenser Pertamini
      const pumpBase = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 2.05, 0.88),
        new THREE.MeshPhysicalMaterial({ color: '#dc2626', roughness: 0.3, clearcoat: 0.7 })
      );
      pumpBase.position.set(5.6, 1.025, -2.8);
      pumpBase.castShadow = true;
      g.add(pumpBase);
      this._addBoxCollider(L.x + 5.6, L.z - 2.8, 0.75, 0.65, false, 'Pompa Bensin Mini');

      const pumpScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.52, 0.62),
        new THREE.MeshStandardMaterial({ color: '#ecfeff', emissive: '#38bdf8', emissiveIntensity: 0.9 })
      );
      pumpScreen.position.set(6.1, 1.42, -2.8);
      g.add(pumpScreen);

      const signTex = getSignboardTexture('BENGKEL & BENSIN BANG JAKA', 'SERVIS MOBIL • MOTOR • BENSIN 24 JAM', '#7f1d1d', '#ffffff', '#fbbf24');
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.2, 4.4), new THREE.MeshStandardMaterial({ map: signTex }));
      sign.position.set(1.7, 4.3, 0);
      g.add(sign);

      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.8, 3.6, 16, 1, true), createVolumetricBeamMaterial('#fef08a', 0.16));
      cone.position.set(3.8, 1.8, 0);
      g.add(cone);

      this.worldGroup.add(g);
    }

    // 4. RUMAH PAK RT DARMAWAN NO. 81 (Jl. Arjuna No. 81)
    {
      const L = STORY_LANDMARKS.rumah_rt;
      const g = new THREE.Group();
      g.position.set(L.x, 0, L.z);

      const porchTile = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.08, 8.5), this.reflectiveTileMat);
      porchTile.position.set(-4.2, 0.04, 0);
      porchTile.receiveShadow = true;
      g.add(porchTile);

      const house = new THREE.Mesh(new THREE.BoxGeometry(9.6, 6.0, 10.0), this._getWallMat('#f4dfc0'));
      house.position.set(2.0, 3.0, 0);
      house.castShadow = true;
      house.receiveShadow = true;
      g.add(house);
      this._addBoxCollider(L.x + 2.0, L.z, 4.9, 5.1, false, 'Rumah Pak RT');

      const roof = new THREE.Mesh(new THREE.ConeGeometry(7.9, 2.8, 4), this._getRoofMat('#8c391e'));
      roof.rotation.y = Math.PI / 4;
      roof.position.set(2.0, 7.4, 0);
      roof.castShadow = true;
      g.add(roof);

      this._buildTableAndFurniture(g, -3.6, -2.0);

      const w1 = this._makeWindowMesh(1.45, 1.55, false);
      w1.rotation.y = Math.PI / 2;
      w1.position.set(-2.82, 2.15, -2.2);
      g.add(w1);

      const fLeft = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.65, 4.0), this.fenceMat);
      fLeft.position.set(-6.9, 0.825, -3.8);
      g.add(fLeft);
      const fRight = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.65, 4.0), this.fenceMat);
      fRight.position.set(-6.9, 0.825, 3.8);
      g.add(fRight);
      this._addNumberPlate(g, '81', -7.15, 1.22, -2.1, -Math.PI / 2);

      const signTex = getSignboardTexture('KETUA RT 04 / RW 02', 'BAPAK H. DARMAWAN', '#1e3a8a', '#ffffff', '#93c5fd');
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 2.0), new THREE.MeshStandardMaterial({ map: signTex }));
      sign.position.set(-6.9, 2.05, -3.8);
      g.add(sign);

      this.worldGroup.add(g);
    }

    // 5. KOS PUTRI MELATI - KAMAR NADIA 13B (Gang Melati)
    {
      const L = STORY_LANDMARKS.kos_nadia;
      const g = new THREE.Group();
      g.position.set(L.x, 0, L.z);

      const kos = new THREE.Mesh(new THREE.BoxGeometry(8.4, 5.8, 6.6), this._getWallMat('#cedbd4'));
      kos.position.y = 2.9;
      kos.castShadow = true;
      g.add(kos);
      this._addBoxCollider(L.x, L.z, 4.3, 3.4, false, 'Kos Putri Melati');

      const roof = new THREE.Mesh(new THREE.ConeGeometry(6.6, 2.2, 4), this._getRoofMat('#7c3a23'));
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 6.9;
      g.add(roof);

      const balcony = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.22, 1.4), this.fenceMat);
      balcony.position.set(0, 3.0, -3.8);
      g.add(balcony);

      const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.05, 0.1), this.woodFurnitureMat);
      door.position.set(1.1, 1.025, -3.4);
      door.rotation.y = 0.55;
      g.add(door);

      this._addNumberPlate(g, '13B', -2.5, 1.6, -3.36, Math.PI);
      const signTex = getSignboardTexture('KOS PUTRI MELATI', 'GG. MELATI NO. 13B', '#3f6212', '#fefce8', '#bef264');
      const sign = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 0.1), new THREE.MeshStandardMaterial({ map: signTex }));
      sign.position.set(0, 4.3, -3.36);
      g.add(sign);

      this.worldGroup.add(g);
    }

    // 6. RUMAH TUA TERBENGKALAI NO. 44 (Jl. Arjuna No. 44)
    {
      const L = STORY_LANDMARKS.rumah_kosong;
      const g = new THREE.Group();
      g.position.set(L.x, 0, L.z);

      const darkHouse = new THREE.Mesh(new THREE.BoxGeometry(9.2, 6.0, 9.2), this._getWallMat('#646963'));
      darkHouse.position.set(1.8, 3.0, 0);
      darkHouse.castShadow = true;
      g.add(darkHouse);
      this._addBoxCollider(L.x + 1.8, L.z, 4.7, 4.7, false, 'Rumah Kosong No. 44');

      const roof = new THREE.Mesh(new THREE.ConeGeometry(7.3, 2.6, 4), this._getRoofMat('#3f2a22'));
      roof.rotation.y = Math.PI / 4;
      roof.position.set(1.8, 7.3, 0);
      g.add(roof);

      const darkWin = this._makeWindowMesh(1.5, 1.7, true);
      darkWin.rotation.y = Math.PI / 2;
      darkWin.position.set(-2.84, 2.2, 0);
      g.add(darkWin);

      this._addNumberPlate(g, '44', -2.86, 1.55, -2.9, -Math.PI / 2);

      this.abandonedBlinkMat = new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: new THREE.Color('#ff1f1f'),
        emissiveIntensity: 2.5
      });
      const meterBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.22), this.abandonedBlinkMat);
      meterBox.position.set(-2.88, 1.75, 1.5);
      g.add(meterBox);

      this.worldGroup.add(g);
    }

    // 7. GUDANG TUA TEPI KANAL - TKP UTAMA (Jl. Kali Semarang No. 99)
    {
      const L = STORY_LANDMARKS.gudang_tua;
      const g = new THREE.Group();
      g.position.set(L.x, 0, L.z);

      const wh = new THREE.Mesh(new THREE.BoxGeometry(16.5, 6.4, 12.0), this._getWallMat('#75655d'));
      wh.position.y = 3.2;
      wh.castShadow = true;
      wh.receiveShadow = true;
      g.add(wh);
      this._addBoxCollider(L.x, L.z, 8.4, 6.2, false, 'Gudang Tua Tepi Kanal');

      const zincRoof = new THREE.Mesh(
        new THREE.BoxGeometry(17.5, 0.35, 13.0),
        new THREE.MeshStandardMaterial({ color: '#4a3731', roughness: 0.55, metalness: 0.45 })
      );
      zincRoof.position.y = 6.55;
      zincRoof.castShadow = true;
      g.add(zincRoof);

      const ironDoor = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 4.0, 0.2),
        new THREE.MeshStandardMaterial({ color: '#3b2822', metalness: 0.6, roughness: 0.6 })
      );
      ironDoor.position.set(0, 2.0, -6.05);
      g.add(ironDoor);

      const signTex = getSignboardTexture('DILARANG MASUK', 'GUDANG LOGISTIK KANAL NO. 99', '#7f1d1d', '#fecaca', '#ef4444');
      const sign = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.9, 0.1), new THREE.MeshStandardMaterial({ map: signTex }));
      sign.position.set(0, 4.9, -6.08);
      g.add(sign);

      const redCone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 4.2, 16, 1, true), createVolumetricBeamMaterial('#ff4d2e', 0.2));
      redCone.position.set(0, 2.4, -6.8);
      g.add(redCone);

      this.worldGroup.add(g);
    }

    // 8. POS POLISI PERBATASAN BONJOL
    {
      const L = STORY_LANDMARKS.pos_polisi;
      const g = new THREE.Group();
      g.position.set(L.x, 0, L.z);

      const post = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.8, 6.4), this._getWallMat('#f1f5f9'));
      post.position.y = 1.9;
      post.castShadow = true;
      g.add(post);
      this._addBoxCollider(L.x, L.z, 4.0, 3.3, false, 'Pos Polisi Bonjol');

      const blueStripe = new THREE.Mesh(
        new THREE.BoxGeometry(8.0, 0.7, 6.6),
        new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.45 })
      );
      blueStripe.position.y = 3.35;
      g.add(blueStripe);

      const signTex = getSignboardTexture('POS POLISI PERBATASAN', 'SEKTOR BONJOL TIMUR', '#1e3a8a', '#ffffff', '#60a5fa');
      const sign = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.9, 0.12), new THREE.MeshStandardMaterial({ map: signTex }));
      sign.position.set(0, 4.4, -3.28);
      g.add(sign);

      this.policeBeaconMat = new THREE.MeshStandardMaterial({
        color: '#60a5fa',
        emissive: new THREE.Color('#2563eb'),
        emissiveIntensity: 2.5
      });
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.35, 12), this.policeBeaconMat);
      beacon.position.set(0, 5.05, -3.2);
      g.add(beacon);

      const blueCone = new THREE.Mesh(new THREE.ConeGeometry(3.0, 4.8, 16, 1, true), createVolumetricBeamMaterial('#3b82f6', 0.22));
      blueCone.position.set(0, 2.5, -3.6);
      g.add(blueCone);

      this.worldGroup.add(g);
    }
  }

  // Cor Semen Jalan Masuk Kendaraan (Depan Garasi/Landmark) + Pagar Pembatas Sepanjang Samping Trotoar (Agar Tidak Lewat Tanah Hijau!)
  _buildSidewalkFencesAndDriveways() {
    // 1. Pelataran & Tanjakan Cor Semen penghubung Aspal -> Halaman Depan seluruh Landmark
    const driveways = [
      { cx: 6.2, cz: 49.0, w: 4.8, d: 15.6, clearR: 9.0 }, // Garasi Paman No. 17 (Jl. Yudistira)
      { cx: -75.6, cz: 8.0, w: 5.8, d: 15.4, clearR: 9.0 }, // Bengkel Bang Jaka (Jl. Indraprasta)
      { cx: 71.2, cz: 42.0, w: 6.4, d: 8.4, clearR: 6.0 }, // Rumah Pak RT No. 81 (Jl. Arjuna)
      { cx: 71.2, cz: -38.0, w: 6.4, d: 7.4, clearR: 5.5 }, // Rumah Kosong No. 44 (Jl. Arjuna)
      { cx: 34.0, cz: -71.6, w: 18.0, d: 8.4, clearR: 10.5 }, // Gudang Tua Tepi Kanal (Jl. Kali Semarang)
      { cx: 90.0, cz: 84.8, w: 12.0, d: 7.4, clearR: 7.5 } // Pos Polisi Bonjol (Jl. Imam Bonjol)
    ];

    this.driveways = driveways;
    for (const dw of driveways) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(dw.w, 0.14, dw.d), this.concreteDrivewayMat);
      slab.position.set(dw.cx, 0.062, dw.cz);
      slab.receiveShadow = true;
      this.worldGroup.add(slab);
    }

    // 2. Pagar Pembatas Trotoar (Pondasi Tembok Semen + Teralis Besi Gelap + Pilar) lengkap dengan Collider!
    const isOpeningSpot = (px, pz, parentRoad) => {
      // Celah terbuka di depan jalan masuk semen seluruh Landmark
      for (const dw of driveways) {
        if (Math.hypot(px - dw.cx, pz - dw.cz) < dw.clearR) return true;
        if (Math.abs(px - dw.cx) < dw.w * 0.5 + 0.6 && Math.abs(pz - dw.cz) < dw.d * 0.5 + 0.6) return true;
      }
      // Celah terbuka di seluruh persimpangan jalan lain & mulut Portal Gang!
      for (const other of OSM_ROADS) {
        if (other.osm_id === parentRoad.osm_id) continue;
        const margin = other.width * 0.5 + 3.2;
        for (let i = 0; i < other.points.length - 1; i++) {
          const [ax, az] = other.points[i];
          const [bx, bz] = other.points[i + 1];
          const { distSq } = pointToSegmentDistanceSq(px, pz, ax, az, bx, bz);
          if (distSq < margin * margin) return true;
        }
      }
      return false;
    };

    const panelLen = 5.4;
    const baseGeo = new THREE.BoxGeometry(0.24, 0.42, panelLen);
    const railTopGeo = new THREE.BoxGeometry(0.06, 0.05, panelLen);
    const railMidGeo = new THREE.BoxGeometry(0.05, 0.04, panelLen);
    const postGeo = new THREE.BoxGeometry(0.32, 1.24, 0.32);
    const barGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.72, 6);

    // Pagar trotoar dihapus: pagar halaman rumah yang menjadi pembatas
    for (const road of []) {
      const pts = road.points;
      const fenceOffset = road.width * 0.5 + 2.75;

      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i];
        const [bx, bz] = pts[i + 1];
        const dx = bx - ax;
        const dz = bz - az;
        const segLen = Math.hypot(dx, dz);
        if (segLen < 12) continue;

        const angle = Math.atan2(dx, dz);
        const dirX = dx / segLen;
        const dirZ = dz / segLen;
        const nx = Math.cos(angle);
        const nz = -Math.sin(angle);

        const steps = Math.floor((segLen - 10) / panelLen);
        const startOff = (segLen - steps * panelLen) * 0.5 + panelLen * 0.5;

        for (let s = 0; s < steps; s++) {
          const distAlong = startOff + s * panelLen;
          const cxBase = ax + dirX * distAlong;
          const czBase = az + dirZ * distAlong;

          for (const side of [-1, 1]) {
            const fx = cxBase + nx * fenceOffset * side;
            const fz = czBase + nz * fenceOffset * side;

            // Jangan tutup tepi utara Kanal Kali Semarang (sudah ada tanggul beton)
            if (fz < -85.5) continue;
            const blocked = [-1, -0.5, 0, 0.5, 1].some((k) =>
              isOpeningSpot(fx + dirX * k * panelLen * 0.5, fz + dirZ * k * panelLen * 0.5, road));
            if (blocked) continue;

            const fg = new THREE.Group();
            fg.position.set(fx, 0, fz);
            fg.rotation.y = angle;

            // Pondasi semen bawah
            const base = new THREE.Mesh(baseGeo, this.fenceMat);
            base.position.y = 0.21;
            base.castShadow = true;
            base.receiveShadow = true;
            fg.add(base);

            // Dua pilar semen di ujung segmen
            const post = new THREE.Mesh(postGeo, this.fenceMat);
            post.position.set(0, 0.62, -panelLen * 0.5);
            post.castShadow = true;
            fg.add(post);

            // Railing besi pagar atas & tengah + jeruji vertikal
            const topRail = new THREE.Mesh(railTopGeo, this.ironRailMat);
            topRail.position.y = 1.12;
            fg.add(topRail);

            const midRail = new THREE.Mesh(railMidGeo, this.ironRailMat);
            midRail.position.y = 0.78;
            fg.add(midRail);

            for (let b = -2; b <= 2; b++) {
              const bar = new THREE.Mesh(barGeo, this.ironRailMat);
              bar.position.set(0, 0.78, b * 0.95);
              fg.add(bar);
            }

            this.worldGroup.add(fg);

            // Collider solid sesuai orientasi jalan (horizontal vs vertikal) agar pemain tidak bisa menembus pagar ke tanah hijau!
            const isVerticalRoad = Math.abs(dirZ) > Math.abs(dirX);
            const hw = isVerticalRoad ? 0.26 : panelLen * 0.5;
            const hd = isVerticalRoad ? panelLen * 0.5 : 0.26;
            this._addBoxCollider(fx, fz, hw, hd, false, 'Pagar Trotoar');
          }
        }
      }
    }
  }

  // Rerumputan 3D Realistis (1.200+ Rumpun Rumput Berhelai dalam 1 Draw Call InstancedMesh = 60 FPS!)
  _buildRealistic3DGrass() {
    const rand = mulberry32(9021077);

    // Buat geometri satu rumpun rumput 3D dengan 5 helai daun menyilang meruncing + gradasi warna akar gelap ke ujung cerah!
    const positions = [];
    const colors = [];
    const normals = [];
    const blade = mulberry32(77);
    for (let b = 0; b < 11; b++) {
      const a = blade() * Math.PI * 2;
      const dx = Math.cos(a), dz = Math.sin(a);
      const ox = (blade() - 0.5) * 0.22, oz = (blade() - 0.5) * 0.22;
      const h = 0.16 + blade() * 0.22, lean = 0.05 + blade() * 0.14;
      // 3 ruas melengkung, makin ke ujung makin runcing
      const pt = (t, side) => {
        const w = 0.014 * (1 - t) * side;
        return [ox + dx * lean * t * t - dz * w, h * (t - 0.18 * t * t), oz + dz * lean * t * t + dx * w];
      };
      for (let k = 0; k < 3; k++) {
        const t0 = k / 3, t1 = (k + 1) / 3;
        for (const [t, side] of [[t0, -1], [t0, 1], [t1, 1], [t0, -1], [t1, 1], [t1, -1]]) {
          positions.push(...pt(t, side));
          colors.push(0.05 + t * 0.14, 0.09 + t * 0.2, 0.025 + t * 0.04);
          normals.push(0, 1, 0);
        }
      }
    }

    const grassGeo = new THREE.BufferGeometry();
    grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    grassGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    grassGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));

    const grassMat = keepNormals(new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide
    }));

    const validTransforms = [];
    const dummy = new THREE.Object3D();

    // Sebar 1.350 rumpun rumput liar realistis di semua tanah hijau samping/belakang rumah & taman pinggir jalan!
    for (let i = 0; i < 16000 && validTransforms.length < 7500; i++) {
      const gx = -94 + rand() * 188;
      const gz = -84 + rand() * 174;

      // Pastikan rumput HANYA tumbuh di tanah hijau (bukan di atas aspal, trotoar, atau lantai keramik!)
      let onRoadOrWalk = false;
      for (const road of OSM_ROADS) {
        const margin = road.motorOnly ? road.width * 0.5 + 0.5 : road.width * 0.5 + 2.85;
        for (let s = 0; s < road.points.length - 1; s++) {
          const [ax, az] = road.points[s];
          const [bx, bz] = road.points[s + 1];
          const { distSq } = pointToSegmentDistanceSq(gx, gz, ax, az, bx, bz);
          if (distSq < margin * margin) {
            onRoadOrWalk = true;
            break;
          }
        }
        if (onRoadOrWalk) break;
      }
      if (onRoadOrWalk) continue;

      // Hindari tumbuh di tengah lantai keramik garasi / bengkel
      let onFloor = false;
      for (const lm of Object.values(STORY_LANDMARKS)) {
        if (Math.hypot(gx - lm.x, gz - lm.z) < lm.radius * 0.72) {
          onFloor = true;
          break;
        }
      }
      if (onFloor) continue;

      dummy.position.set(gx, 0.0, gz);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      const sc = 0.85 + rand() * 0.9;
      dummy.scale.set(sc, 0.8 + rand() * 0.95, sc);
      dummy.updateMatrix();
      validTransforms.push({ matrix: dummy.matrix.clone(), shade: 0.78 + rand() * 0.42 });
    }

    const instMesh = new THREE.InstancedMesh(grassGeo, grassMat, validTransforms.length);
    const tmpCol = new THREE.Color();
    for (let i = 0; i < validTransforms.length; i++) {
      instMesh.setMatrixAt(i, validTransforms[i].matrix);
      const s = validTransforms[i].shade;
      tmpCol.setRGB(s * 0.95, s * 1.05, s * 0.85);
      instMesh.setColorAt(i, tmpCol);
    }
    instMesh.instanceMatrix.needsUpdate = true;
    if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
    this.worldGroup.add(instMesh);
  }

  // Pagar besi di tepi trotoar, mengisi celah antarpagar rumah
  _fillStreetFences() {
    const parts = [];
    const near = (x, z, a, b) => Math.sqrt(pointToSegmentDistanceSq(x, z, ...a, ...b).distSq);
    const blocked = (x, z, own) =>
      z < -85.5 ||
      OSM_ROADS.some((r) => r !== own && r.points.slice(1).some((b, i) => near(x, z, r.points[i], b) < r.width * 0.5 + (r.motorOnly ? 1 : 3.1))) ||
      this.driveways.some((d) => Math.abs(x - d.cx) < d.w * 0.5 + 2.2 && Math.abs(z - d.cz) < d.d * 0.5 + 0.8) ||
      Object.values(STORY_LANDMARKS).some((l) => Math.hypot(x - l.interactX, z - l.interactZ) < 3) ||
      (this.yards || []).some((y) => near(x, z, y.a, y.b) < 0.45);

    for (const road of OSM_ROADS) {
      if (road.motorOnly) continue;
      road.points.slice(1).forEach(([bx, bz], i) => {
        const [ax, az] = road.points[i];
        const len = Math.hypot(bx - ax, bz - az);
        const ux = (bx - ax) / len, uz = (bz - az) / len;
        for (const side of [-1, 1]) {
          const off = (road.width * 0.5 + 2.9) * side;
          const at = (t) => [ax + ux * t + uz * off, az + uz * t - ux * off];
          let start = null;
          for (let t = 0; t <= len + 0.5; t += 0.5) {
            const free = t <= len && !blocked(...at(t), road);
            if (free && start === null) start = t;
            // Potong per 6 m agar kotak tabrakan tetap pas di jalan miring
            if (start !== null && (!free || t - start >= 6)) {
              const end = free ? t : t - 0.5;
              if (end - start >= 0.5) parts.push({ p: at((start + end) / 2), len: end - start, ux, uz });
              start = free ? t : null;
            }
          }
        }
      });
    }

    const boxes = [];
    for (const { p: [x, z], len, ux, uz } of parts) {
      const angle = Math.atan2(ux, uz);
      const put = (along, y, w, h, d) => boxes.push({ x: x + ux * along, y, z: z + uz * along, w, h, d, angle });
      put(0, 0.12, 0.2, 0.24, len);
      put(0, 1.15, 0.06, 0.06, len);
      put(0, 0.45, 0.05, 0.05, len);
      for (let a = -len / 2; a <= len / 2; a += 0.3) put(a, 0.72, 0.035, 0.96, 0.035);
      put(-len / 2, 0.68, 0.12, 1.36, 0.12);
      put(len / 2, 0.68, 0.12, 1.36, 0.12);
      this._addBoxCollider(x, z, Math.abs(ux) * len * 0.5 + 0.12, Math.abs(uz) * len * 0.5 + 0.12, false, 'Pagar Besi');
    }
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.ironRailMat, boxes.length);
    const o = new THREE.Object3D();
    boxes.forEach((b, i) => {
      o.position.set(b.x, b.y, b.z);
      o.rotation.y = b.angle;
      o.scale.set(b.w, b.h, b.d);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.castShadow = true;
    this.worldGroup.add(mesh);
  }

  _isSpaceClear(x, z, halfRadius) {
    if (z < -84 || z > 90 || x < -95 || x > 92) return false;

    for (const road of OSM_ROADS) {
      const clearance = road.width * 0.5 + halfRadius + 1.8;
      for (let i = 0; i < road.points.length - 1; i++) {
        const [ax, az] = road.points[i];
        const [bx, bz] = road.points[i + 1];
        const { distSq } = pointToSegmentDistanceSq(x, z, ax, az, bx, bz);
        if (distSq < clearance * clearance) return false;
      }
    }

    for (const lm of Object.values(STORY_LANDMARKS)) {
      const minD = lm.radius + halfRadius + 1.4;
      const dx = x - lm.x;
      const dz = z - lm.z;
      if (dx * dx + dz * dz < minD * minD) return false;
    }

    return true;
  }

  _buildProceduralNeighborhoodAndNature() {
    const rand = mulberry32(20270505);
    const wallPalette = ['#ead1aa', '#e5be90', '#d8dec8', '#f2dfc4', '#d9cbb8', '#e3b794'];
    const roofPalette = ['#9e472a', '#8c3b23', '#783b2b', '#a85332'];
    const trimMat = new THREE.MeshStandardMaterial({ color: '#f3ede2', roughness: 0.65 });

    const placedHouses = [];

    // Deretan rumah padat mengisi setiap blok peta kompak!
    const candidateLines = [
      ...Array.from({ length: 8 }, (_, i) => ({ x: -14.5, z: -66 + i * 18.5, rotY: Math.PI / 2, num: 102 + i * 6 })),
      ...Array.from({ length: 8 }, (_, i) => ({ x: 14.5, z: -66 + i * 18.5, rotY: -Math.PI / 2, num: 11 + i * 8 })),
      ...Array.from({ length: 8 }, (_, i) => ({ x: -53.5, z: -66 + i * 18.5, rotY: -Math.PI / 2, num: 14 + i * 4 })),
      ...Array.from({ length: 8 }, (_, i) => ({ x: -82.5, z: -66 + i * 18.5, rotY: Math.PI / 2, num: 15 + i * 4 })),
      ...Array.from({ length: 8 }, (_, i) => ({ x: 49.5, z: -66 + i * 18.5, rotY: Math.PI / 2, num: 20 + i * 6 })),
      ...Array.from({ length: 8 }, (_, i) => ({ x: 78.5, z: -66 + i * 18.5, rotY: -Math.PI / 2, num: 21 + i * 6 })),
      ...Array.from({ length: 8 }, (_, i) => ({ x: -64 + i * 18.5, z: 90, rotY: Math.PI, num: 200 + i * 2 })),
      ...Array.from({ length: 3 }, (_, i) => ({ x: -46 + i * 16, z: 42, rotY: 0, num: 30 + i * 2 })),
      ...Array.from({ length: 3 }, (_, i) => ({ x: 18 + i * 16, z: 24, rotY: Math.PI, num: 60 + i * 2 }))
    ];

    for (const c of candidateLines) {
      const w = 6.6 + rand() * 2.0;
      const d = 6.6 + rand() * 1.8;
      const twoStory = rand() > 0.56;
      const h = twoStory ? 5.8 : 3.6;
      const halfR = Math.max(w, d) * 0.54;

      if (!this._isSpaceClear(c.x, c.z, halfR)) continue;
      let tooClose = false;
      for (const ph of placedHouses) {
        if (Math.hypot(c.x - ph.x, c.z - ph.z) < halfR + ph.r + 1.1) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;
      placedHouses.push({ x: c.x, z: c.z, r: halfR });

      const hg = new THREE.Group();
      hg.position.set(c.x, 0, c.z);
      hg.rotation.y = c.rotY;

      const wallColor = wallPalette[Math.floor(rand() * wallPalette.length)];
      const roofColor = roofPalette[Math.floor(rand() * roofPalette.length)];

      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this._getWallMat(wallColor));
      body.position.y = h * 0.5;
      body.castShadow = true;
      body.receiveShadow = true;
      hg.add(body);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.76, 2.2, 4), this._getRoofMat(roofColor));
      roof.rotation.y = Math.PI / 4;
      roof.position.y = h + 1.1;
      roof.castShadow = true;
      hg.add(roof);

      const isDark = rand() < 0.25;
      const win1 = this._makeWindowMesh(1.22, 1.28, isDark);
      win1.position.set(-w * 0.22, 1.8, d * 0.5 + 0.04);
      hg.add(win1);

      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.48, 0.06), trimMat);
      winFrame.position.set(-w * 0.22, 1.8, d * 0.5 + 0.02);
      hg.add(winFrame);

      const frontDoor = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2.08, 0.1), this.woodFurnitureMat);
      frontDoor.position.set(w * 0.22, 1.04, d * 0.5 + 0.04);
      hg.add(frontDoor);

      const porchCanopy = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.14, 1.2), this._getRoofMat(roofColor));
      porchCanopy.position.set(0, 2.68, d * 0.5 + 0.55);
      porchCanopy.rotation.x = 0.16;
      porchCanopy.castShadow = true;
      hg.add(porchCanopy);

      if (twoStory) {
        const win2 = this._makeWindowMesh(1.22, 1.28, isDark);
        win2.position.set(w * 0.2, 4.25, d * 0.5 + 0.04);
        hg.add(win2);
      }

      // Pagar halaman tepat di tepi trotoar jalan di depan rumah
      const fx = Math.sin(c.rotY), fz = Math.cos(c.rotY);
      let fenceZ = d * 0.5 + 1.45;
      for (let t = fenceZ; t < 11; t += 0.1) {
        const hit = OSM_ROADS.some((rd) => rd.points.slice(1).some((pt, i) =>
          pointToSegmentDistanceSq(c.x + fx * t, c.z + fz * t, ...rd.points[i], ...pt).distSq <= (rd.width * 0.5 + (rd.motorOnly ? 0.5 : 2.85)) ** 2));
        if (hit) { fenceZ = t; break; }
      }
      (this.yards ||= []).push({ a: [c.x - fz * w * 0.5 + fx * fenceZ, c.z + fx * w * 0.5 + fz * fenceZ],
        b: [c.x + fz * w * 0.5 + fx * fenceZ, c.z - fx * w * 0.5 + fz * fenceZ] });

      // Pagar dua sisi dengan gerbang terbuka tepat di depan pintu
      const doorX = w * 0.22;
      for (const [x0, x1] of [[-w * 0.5, doorX - 0.95], [doorX + 0.95, w * 0.5]]) {
        const fence = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 1.35, 0.28), this.fenceMat);
        fence.position.set((x0 + x1) * 0.5, 0.675, fenceZ);
        fence.castShadow = true;
        fence.receiveShadow = true;
        hg.add(fence);
        const mx = (x0 + x1) * 0.5, half = (x1 - x0) * 0.5;
        this._addBoxCollider(c.x + fz * mx + fx * fenceZ, c.z - fx * mx + fz * fenceZ,
          Math.abs(fz) * half + Math.abs(fx) * 0.2, Math.abs(fx) * half + Math.abs(fz) * 0.2, false, 'Pagar Rumah');
        for (const px of [x0, x1]) {
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.6, 0.36), this.fenceMat);
          pillar.position.set(px, 0.8, fenceZ);
          pillar.castShadow = true;
          hg.add(pillar);
        }
      }

      this._addNumberPlate(hg, String(c.num), -w * 0.5, 1.18, fenceZ + 0.23, 0);

      // Cor semen jalan masuk kendaraan di depan gerbang setiap rumah warga (bukan tanah hijau!)
      const pathLen = fenceZ + 0.3 - d * 0.5;
      const houseApron = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, pathLen), this.concreteDrivewayMat);
      houseApron.position.set(doorX, 0.065, d * 0.5 + pathLen * 0.5);
      houseApron.receiveShadow = true;
      hg.add(houseApron);

      this.worldGroup.add(hg);
      this._addBoxCollider(c.x, c.z, w * 0.5 + 0.6, d * 0.5 + 1.3, false, `Rumah No. ${c.num}`);
    }

    // === PEPOHONAN PENEDUH PINGGIR JALAN (AVENUE TREES) + POHON RIMBUN & KELAPA LEBIH BANYAK! ===
    const avenueTreeSpots = [
      // Sepanjang Jl. Yudistira Kiri & Kanan
      ...Array.from({ length: 10 }, (_, i) => ({ x: -8.6, z: -68 + i * 15, coco: i % 3 === 0 })),
      ...Array.from({ length: 10 }, (_, i) => ({ x: 8.6, z: -68 + i * 15, coco: i % 3 === 1 })),
      // Sepanjang Jl. Imam Bonjol Utara & Selatan
      ...Array.from({ length: 11 }, (_, i) => ({ x: -82 + i * 16, z: 66.5, coco: i % 4 === 0 })),
      ...Array.from({ length: 11 }, (_, i) => ({ x: -82 + i * 16, z: 85.2, coco: i % 3 === 0 })),
      // Sepanjang Jl. Indraprasta & Jl. Arjuna
      ...Array.from({ length: 9 }, (_, i) => ({ x: -59.2, z: -66 + i * 16, coco: i % 3 === 0 })),
      ...Array.from({ length: 9 }, (_, i) => ({ x: -76.8, z: -66 + i * 16, coco: i % 3 === 2 })),
      ...Array.from({ length: 9 }, (_, i) => ({ x: 55.6, z: -66 + i * 16, coco: i % 3 === 1 })),
      ...Array.from({ length: 9 }, (_, i) => ({ x: 72.4, z: -66 + i * 16, coco: i % 3 === 0 })),
      // Sepanjang Tepi Kanal Jl. Kali Semarang
      ...Array.from({ length: 10 }, (_, i) => ({ x: -76 + i * 16, z: -71.5, coco: i % 2 === 0 }))
    ];

    const placedTrees = [];
    const tryPlaceTree = (tx, tz, isCoco) => {
      if (!this._isSpaceClear(tx, tz, 1.1)) return;
      for (const ph of placedHouses) {
        if (Math.hypot(tx - ph.x, tz - ph.z) < ph.r + 1.8) return;
      }
      for (const pt of placedTrees) {
        if (Math.hypot(tx - pt.x, tz - pt.z) < 4.5) return;
      }
      placedTrees.push({ x: tx, z: tz });
      this._spawnDetailedTree(tx, tz, isCoco, rand);
    };

    for (const at of avenueTreeSpots) {
      tryPlaceTree(at.x, at.z, at.coco);
    }
    // Tambahan pohon rindang & kelapa di halaman samping/belakang rumah agar kota sangat hijau & asri!
    for (let i = 0; i < 120; i++) {
      const tx = -92 + rand() * 184;
      const tz = -83 + rand() * 170;
      tryPlaceTree(tx, tz, rand() > 0.62);
    }
    const extra = mulberry32(5150);
    for (let i = 0, n = 0; i < 2500 && n < 110; i++) {
      const x = -96 + extra() * 192, z = -84 + extra() * 176;
      const info = getNearestRoadInfo(x, z);
      if (info.distance < info.road.width * 0.5 + 3.6 || !this._isSpaceClear(x, z, 1.8)) continue;
      if (Object.values(STORY_LANDMARKS).some((l) => Math.hypot(x - l.x, z - l.z) < l.radius)) continue;
      this._spawnDetailedTree(x, z, n % 7 === 0, extra);
      this._addBoxCollider(x, z, 0.3, 0.3, false, 'Pohon');
      n++;
    }
    this._flushTreeInstances(rand);

    // Gugusan Batu-Batuan Alam & Semak di pinggir halaman, taman sudut jalan, dan tepi kanal!
    const rockGeos = [
      createNaturalRockGeometry(0.55, 11),
      createNaturalRockGeometry(0.82, 29),
      createNaturalRockGeometry(0.42, 47)
    ];
    const bushMat = new THREE.MeshStandardMaterial({ color: '#396329', roughness: 0.85 });

    for (let r = 0; r < 68; r++) {
      const rx = -92 + rand() * 182;
      const rz = r < 18 ? -85.5 + (rand() - 0.5) * 2.5 : -78 + rand() * 162; // Banyak batu alam di sepanjang tepi kanal & taman!
      if (!this._isSpaceClear(rx, rz, 0.85)) continue;

      const rg = new THREE.Group();
      rg.position.set(rx, 0, rz);
      rg.add(createContactShadowMesh(1.5, 1.5, 0.44));

      const mainRock = new THREE.Mesh(rockGeos[r % 3], this.rockMat);
      mainRock.rotation.y = rand() * Math.PI * 2;
      mainRock.castShadow = true;
      mainRock.receiveShadow = true;
      rg.add(mainRock);

      // Batu pendamping kecil
      if (rand() > 0.35) {
        const subRock = new THREE.Mesh(rockGeos[(r + 1) % 3], this.rockMat);
        subRock.scale.setScalar(0.55);
        subRock.position.set(0.52, 0, 0.32);
        subRock.rotation.y = rand() * 3;
        subRock.castShadow = true;
        rg.add(subRock);
      }

      // Semak daun bulat + bunga Bougenville merah muda/magenta khas taman kota Indonesia!
      if (rand() > 0.22) {
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.5 + rand() * 0.26, 10, 8), bushMat);
        bush.position.set(-0.42, 0.28, 0.25);
        bush.scale.set(1.25, 0.78, 1.15);
        bush.castShadow = true;
        rg.add(bush);

        if (rand() > 0.35) {
          const flowerMat = new THREE.MeshStandardMaterial({
            color: rand() > 0.4 ? '#d9468f' : '#e11d48',
            roughness: 0.7
          });
          for (let f = 0; f < 3; f++) {
            const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), flowerMat);
            bloom.position.set(-0.42 + (f - 1) * 0.26, 0.54 + (f % 2) * 0.12, 0.25 + (f - 1) * 0.15);
            rg.add(bloom);
          }
        }
      }

      this.worldGroup.add(rg);
    }
  }

  // Skyline Gedung Kolonial Semarang, Gedung Bertingkat Latar Belakang, & Rambu Lalu Lintas (Agar kota tampak luas & hidup!)
  _buildCitySkylineAndProps() {
    const colonialMat = new THREE.MeshStandardMaterial({
      map: getSkylineFacadeTexture('colonial'),
      roughness: 0.75
    });
    const officeMat = new THREE.MeshStandardMaterial({
      map: getSkylineFacadeTexture('office'),
      roughness: 0.65
    });
    const roofTileMat = this._getRoofMat('#c96838');

    // Deretan gedung kolonial & perkantoran di cakrawala luar batas kota (tanpa collider, murni visual skyline!)
    const skylineSpecs = [
      { x: -116, z: -28, w: 22, h: 11, d: 34, type: 'colonial' },
      { x: -118, z: 36, w: 20, h: 18, d: 24, type: 'office' },
      { x: -45, z: -116, w: 32, h: 10, d: 18, type: 'colonial' },
      { x: 18, z: -118, w: 26, h: 22, d: 20, type: 'office' },
      { x: 75, z: -115, w: 28, h: 14, d: 18, type: 'colonial' },
      { x: 116, z: -18, w: 20, h: 19, d: 26, type: 'office' },
      { x: 116, z: 46, w: 22, h: 11, d: 30, type: 'colonial' },
      { x: -25, z: 114, w: 28, h: 17, d: 18, type: 'office' },
      { x: 42, z: 114, w: 30, h: 10, d: 18, type: 'colonial' }
    ];

    for (const b of skylineSpecs) {
      const bg = new THREE.Group();
      bg.position.set(b.x, 0, b.z);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(b.w, b.h, b.d),
        b.type === 'colonial' ? colonialMat : officeMat
      );
      mesh.position.y = b.h * 0.5;
      bg.add(mesh);

      if (b.type === 'colonial') {
        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.65, 4.2, 4), roofTileMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = b.h + 2.1;
        bg.add(roof);
      }
      this.worldGroup.add(bg);
    }

    // Rambu Lalu Lintas Merah "Dilarang Masuk" & Rambu Persimpangan Khas Kota
    const poleMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.6, roughness: 0.35 });
    const redSignMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.45 });
    const whiteBarMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45 });

    const signSpots = [
      { x: -5.4, z: 68, rotY: 0 },
      { x: 58.6, z: 68, rotY: Math.PI },
      { x: -62.4, z: 34, rotY: Math.PI / 2 },
      { x: 5.4, z: -74, rotY: 0 }
    ];
    for (const sp of signSpots) {
      const sg = new THREE.Group();
      sg.position.set(sp.x, 0, sp.z);
      sg.rotation.y = sp.rotY;

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 2.55, 8), poleMat);
      pole.position.y = 1.275;
      sg.add(pole);

      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 16), redSignMat);
      disc.rotation.x = Math.PI / 2;
      disc.position.y = 2.48;
      sg.add(disc);

      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.055), whiteBarMat);
      bar.position.y = 2.48;
      sg.add(bar);

      this.worldGroup.add(sg);
    }
  }

  // Catat posisi pohon; semua pohon dirender sekaligus via InstancedMesh (hemat ribuan draw call = anti-lag!)
  _spawnDetailedTree(x, z, isCoconut, rand) {
    if (!this._treeQueue) this._treeQueue = [];
    this._treeQueue.push({
      x,
      z,
      isCoconut,
      rotY: rand() * Math.PI * 2,
      scale: 0.85 + rand() * 0.35,
      darkLeaf: rand() > 0.5
    });
  }

  _buildTreeTemplates() {
    const place = (geo, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 }) => {
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
        new THREE.Vector3(sx, sy, sz)
      );
      return geo.clone().applyMatrix4(m);
    };

    // Batang kelapa melengkung 3 ruas
    const cocoBark = [];
    let curX = 0;
    let curY = 0;
    for (let s = 0; s < 3; s++) {
      const tilt = 0.04 + s * 0.045;
      cocoBark.push(
        place(new THREE.CylinderGeometry(0.18 - s * 0.025, 0.22 - s * 0.025, 2.5, 10), {
          x: curX + Math.sin(tilt) * 1.2,
          y: curY + 1.22,
          rz: -tilt
        })
      );
      curX += Math.sin(tilt) * 2.4;
      curY += 2.42;
    }

    // 3 buah kelapa
    const nuts = [];
    for (let c = 0; c < 3; c++) {
      nuts.push(
        place(new THREE.SphereGeometry(0.14, 8, 8), {
          x: curX + Math.cos(c * 2.1) * 0.2,
          y: curY - 0.15,
          z: Math.sin(c * 2.1) * 0.2
        })
      );
    }

    // 9 pelepah daun, masing-masing 2 ruas melengkung
    const fronds = [];
    for (let i = 0; i < 9; i++) {
      const ay = (i * Math.PI * 2) / 9;
      const arm = new THREE.Matrix4().compose(
        new THREE.Vector3(curX, curY, 0),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ay, 0)),
        new THREE.Vector3(1, 1, 1)
      );
      fronds.push(place(new THREE.BoxGeometry(0.46, 0.05, 1.6), { y: 0.08, z: 0.8, rx: 0.18 }).applyMatrix4(arm));
      fronds.push(place(new THREE.BoxGeometry(0.36, 0.04, 1.5), { y: -0.32, z: 2.18, rx: 0.56 }).applyMatrix4(arm));
    }

    // Pohon rindang: batang meruncing bercabang + ratusan kartu daun
    const r = mulberry32(4411);
    const up = new THREE.Vector3(0, 1, 0);
    const limb = (from, to, r0, r1) => {
      const dir = to.clone().sub(from);
      const g = new THREE.CylinderGeometry(r1, r0, dir.length(), 9, 1, true);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize()));
      const mid = from.clone().add(to).multiplyScalar(0.5);
      return g.translate(mid.x, mid.y, mid.z);
    };
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const wood = [limb(V(0, 0, 0), V(0, 0.35, 0), 0.4, 0.26), limb(V(0, 0.35, 0), V(0.06, 2.4, 0), 0.26, 0.17)];
    const tips = [V(0.1, 4.6, 0.1)];
    wood.push(limb(V(0.06, 2.4, 0), tips[0], 0.17, 0.05));
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + r() * 0.5;
      const tip = V(Math.cos(a) * (1.3 + r() * 0.5), 3.2 + r() * 0.9, Math.sin(a) * (1.3 + r() * 0.5));
      wood.push(limb(V(0.04, 1.9 + r() * 0.5, 0), tip, 0.12, 0.03));
      tips.push(tip);
    }
    const leaves = [];
    const center = V(0, 3.4, 0);
    for (const tip of tips) {
      for (let i = 0; i < 38; i++) {
        const d = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(Math.cbrt(r()));
        const pos = V(tip.x + d.x * 1.15, tip.y + d.y * 0.85, tip.z + d.z * 1.15);
        const size = 0.5 + r() * 0.3;
        const g = new THREE.PlaneGeometry(size, size);
        g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 2, r() * 6.28, (r() - 0.5) * 2)));
        g.translate(pos.x, pos.y, pos.z);
        const n = pos.clone().sub(center).normalize().add(V(0, 0.6, 0)).normalize();
        const na = g.attributes.normal;
        for (let k = 0; k < na.count; k++) na.setXYZ(k, n.x, n.y, n.z);
        leaves.push(g);
      }
    }

    const shadowGeo = new THREE.PlaneGeometry(2.8, 2.8);
    shadowGeo.rotateX(-Math.PI / 2);
    shadowGeo.translate(0, 0.028, 0);

    return {
      cocoBark: mergeGeometries(cocoBark, false),
      cocoNuts: mergeGeometries(nuts, false),
      cocoFronds: mergeGeometries(fronds, false),
      shadeTrunk: mergeGeometries(wood, false),
      shadeFoliage: mergeGeometries(leaves, false),
      shadow: shadowGeo
    };
  }

  _flushTreeInstances() {
    const list = this._treeQueue || [];
    if (list.length === 0) return;
    const tpl = this._buildTreeTemplates();

    const bump = getWallBumpTexture();
    const cocoBarkMat = new THREE.MeshStandardMaterial({ color: '#6e5641', bumpMap: bump, bumpScale: 0.04, roughness: 0.9 });
    const bark = makeBarkTexture();
    const shadeBarkMat = new THREE.MeshStandardMaterial({ map: bark, bumpMap: bark, bumpScale: 0.8, roughness: 0.95 });
    const nutMat = new THREE.MeshStandardMaterial({ color: '#5c4020', roughness: 0.7 });
    const frondMat = new THREE.MeshStandardMaterial({ color: '#386625', roughness: 0.75, side: THREE.DoubleSide });
    const foliageMat = keepNormals(new THREE.MeshStandardMaterial({
      map: makeLeafTexture(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.75
    }));

    const cocos = list.filter((t) => t.isCoconut);
    const shades = list.filter((t) => !t.isCoconut);

    const makeInst = (geo, mat, items, castShadow = true) => {
      const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length));
      inst.count = items.length;
      inst.castShadow = castShadow;
      inst.receiveShadow = false;
      this.worldGroup.add(inst);
      return inst;
    };

    const cocoBarkI = makeInst(tpl.cocoBark, cocoBarkMat, cocos);
    const cocoNutI = makeInst(tpl.cocoNuts, nutMat, cocos, false);
    const cocoFrondI = makeInst(tpl.cocoFronds, frondMat, cocos);
    const shadeTrunkI = makeInst(tpl.shadeTrunk, shadeBarkMat, shades);
    const shadeFolI = makeInst(tpl.shadeFoliage, foliageMat, shades);
    const shadowI = makeInst(tpl.shadow, getSoftShadowMaterial(0.44), list, false);

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const col = new THREE.Color();
    const dark = new THREE.Color('#c4d6b4');
    const light = new THREE.Color('#ffffff');

    const compose = (t) => {
      p.set(t.x, 0, t.z);
      q.setFromEuler(e.set(0, t.rotY, 0));
      s.set(t.scale, t.scale, t.scale);
      return m.compose(p, q, s);
    };

    cocos.forEach((t, i) => {
      compose(t);
      cocoBarkI.setMatrixAt(i, m);
      cocoNutI.setMatrixAt(i, m);
      cocoFrondI.setMatrixAt(i, m);
    });
    shades.forEach((t, i) => {
      compose(t);
      shadeTrunkI.setMatrixAt(i, m);
      shadeFolI.setMatrixAt(i, m);
      col.copy(t.darkLeaf ? dark : light);
      shadeFolI.setColorAt(i, col);
    });
    list.forEach((t, i) => {
      p.set(t.x, 0, t.z);
      s.set(t.scale, 1, t.scale);
      m.compose(p, q.identity(), s);
      shadowI.setMatrixAt(i, m);
    });

    for (const inst of [cocoBarkI, cocoNutI, cocoFrondI, shadeTrunkI, shadeFolI, shadowI]) {
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
    }
    if (shadeFolI.instanceColor) shadeFolI.instanceColor.needsUpdate = true;
    this._treeQueue = [];
  }

  _buildStreetLampsPowerLinesAndVolumetrics() {
    const poleMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.55, metalness: 0.45 });
    const cableMat = new THREE.LineBasicMaterial({ color: '#1e2228', transparent: true, opacity: 0.62 });
    const posterMat = new THREE.MeshStandardMaterial({ map: getMissingPosterTexture(), roughness: 0.65 });
    const lampConeGeo = new THREE.ConeGeometry(3.2, 5.8, 18, 1, true);

    const lampLines = [
      ...Array.from({ length: 6 }, (_, i) => ({ x: -5.0, z: -68 + i * 27, rotY: 0, flicker: i === 4 })),
      ...Array.from({ length: 5 }, (_, i) => ({ x: -62.5, z: -64 + i * 32, rotY: Math.PI, flicker: false })),
      ...Array.from({ length: 5 }, (_, i) => ({ x: 69.0, z: -64 + i * 32, rotY: Math.PI, flicker: i === 1 })),
      ...Array.from({ length: 5 }, (_, i) => ({ x: -62 + i * 34, z: 70.0, rotY: -Math.PI / 2, flicker: false })),
      { x: 28, z: -74.5, rotY: -Math.PI / 2, flicker: true }
    ];

    let prevPoleTop = null;

    for (let idx = 0; idx < lampLines.length; idx++) {
      const L = lampLines[idx];
      const g = new THREE.Group();
      g.position.set(L.x, 0, L.z);
      g.rotation.y = L.rotY;

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.14, 6.2, 10), poleMat);
      pole.position.y = 3.1;
      pole.castShadow = true;
      g.add(pole);

      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.5, 8), poleMat);
      arm.rotation.z = Math.PI / 2;
      arm.position.set(0.72, 5.95, 0);
      g.add(arm);

      const bulbMat = new THREE.MeshStandardMaterial({
        color: '#fff3c4',
        emissive: new THREE.Color('#ffaa44'),
        emissiveIntensity: 0
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), bulbMat);
      bulb.scale.set(1.4, 0.65, 1.0);
      bulb.position.set(1.38, 5.86, 0);
      g.add(bulb);

      // Sorot Cahaya Volumetrik Lampu Jalan ke Aspal Bawah!
      const volMat = createVolumetricBeamMaterial('#ffb454', 0.2);
      const volumetricCone = new THREE.Mesh(lampConeGeo, volMat);
      volumetricCone.position.set(1.38, 2.95, 0);
      volumetricCone.visible = false;
      g.add(volumetricCone);

      if (idx % 3 === 0) {
        const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.55), posterMat);
        poster.position.set(0.15, 1.5, 0);
        poster.rotation.y = Math.PI / 2;
        g.add(poster);
      }

      this.streetLamps.push({
        x: L.x,
        z: L.z,
        lightX: L.x + Math.cos(L.rotY) * 1.38,
        lightZ: L.z - Math.sin(L.rotY) * 1.38,
        bulbMat,
        volumetricCone,
        flicker: L.flicker,
        glowVal: 0
      });

      this.worldGroup.add(g);

      const curTop = new THREE.Vector3(L.x, 6.08, L.z);
      if (prevPoleTop && prevPoleTop.distanceTo(curTop) < 36) {
        // 3 kabel listrik paralel melintang khas tiang PLN Indonesia (persis screenshot!)
        for (const dy of [0, -0.35, -0.72]) {
          const p0 = prevPoleTop.clone().add(new THREE.Vector3(0, dy, 0));
          const p2 = curTop.clone().add(new THREE.Vector3(0, dy, 0));
          const mid = p0.clone().add(p2).multiplyScalar(0.5);
          mid.y -= 0.65;
          const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
          const cableGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(10));
          this.worldGroup.add(new THREE.Line(cableGeo, cableMat));
        }
      }
      prevPoleTop = curTop;
    }
  }

  _buildAct5BarricadeProps() {
    const barMat = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.55, metalness: 0.35 });
    const positions = [
      { x: 61.8, z: -50 },
      { x: 2.0, z: -50 }
    ];

    for (const pos of positions) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.25, 1.7), barMat);
      crate.position.set(pos.x, 0.625, pos.z);
      crate.castShadow = true;
      this.dynamicBarricadeGroup.add(crate);

      const redCone = new THREE.Mesh(new THREE.ConeGeometry(2.0, 2.8, 14, 1, true), createVolumetricBeamMaterial('#ff3300', 0.24));
      redCone.position.set(pos.x, 1.4, pos.z);
      this.dynamicBarricadeGroup.add(redCone);

      this.dynamicBarricadeColliders.push({
        minX: pos.x - 1.9,
        maxX: pos.x + 1.9,
        minZ: pos.z - 0.85,
        maxZ: pos.z + 0.85,
        cx: pos.x,
        cz: pos.z,
        label: 'Barikade Komplotan'
      });
    }

    this.dynamicBarricadeGroup.visible = false;
    this.worldGroup.add(this.dynamicBarricadeGroup);
  }
}
