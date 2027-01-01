// Data Peta OpenStreetMap Padat & Optimal (60 FPS): Distrik Yudistira - Semarang Tengah
// Ukuran peta dipadatkan (~190m x 175m) agar lingkungan penuh detail, ramai, tidak kosong, dan sangat ringan di browser PC maupun HP.

export const OSM_ORIGIN = {
  lat: -6.9788,
  lon: 110.4092,
  district: 'Distrik Yudistira, Semarang Tengah',
  attribution: '© OpenStreetMap contributors'
};

export function meterToLatLon(x, z) {
  const lat = OSM_ORIGIN.lat - z / 110574;
  const lon = OSM_ORIGIN.lon + x / 110500;
  return {
    lat: Number(lat.toFixed(6)),
    lon: Number(lon.toFixed(6))
  };
}

export const OSM_ROADS = [
  {
    osm_id: 'way/2849101',
    name: 'Jl. Yudistira',
    highway: 'residential',
    width: 8.6,
    motorOnly: false,
    hasCenterLine: true,
    speedLimit: 40,
    points: [
      [0, 76],
      [0, 30],
      [0, -12],
      [0, -80]
    ]
  },
  {
    osm_id: 'way/2849102',
    name: 'Jl. Imam Bonjol',
    highway: 'primary',
    width: 10.6,
    motorOnly: false,
    hasCenterLine: true,
    speedLimit: 50,
    points: [
      [-94, 76],
      [-68, 76],
      [0, 76],
      [64, 76],
      [100, 76]
    ]
  },
  {
    osm_id: 'way/2849103',
    name: 'Jl. Indraprasta',
    highway: 'secondary',
    width: 9.8,
    motorOnly: false,
    hasCenterLine: true,
    speedLimit: 45,
    points: [
      [-68, 76],
      [-68, 28],
      [-68, -22],
      [-68, -80]
    ]
  },
  {
    osm_id: 'way/2849104',
    name: 'Jl. Arjuna',
    highway: 'residential',
    width: 8.6,
    motorOnly: false,
    hasCenterLine: true,
    speedLimit: 40,
    points: [
      [64, 76],
      [64, 30],
      [64, -20],
      [64, -80]
    ]
  },
  {
    osm_id: 'way/2849105',
    name: 'Jl. Kali Semarang',
    highway: 'secondary',
    width: 9.0,
    motorOnly: false,
    hasCenterLine: true,
    speedLimit: 40,
    points: [
      [-88, -80],
      [-68, -80],
      [0, -80],
      [64, -80],
      [92, -80]
    ]
  },
  {
    osm_id: 'way/2849106',
    name: 'Jl. Nakula Raya',
    highway: 'residential',
    width: 7.6,
    motorOnly: false,
    hasCenterLine: false,
    speedLimit: 36,
    points: [
      [-68, 28],
      [-34, 28],
      [0, 30]
    ]
  },
  // === GANG SEMPIT BERPORTAL (KHUSUS MOTOR & JALAN KAKI) ===
  {
    osm_id: 'way/2849201',
    name: 'Gang Sadewa',
    highway: 'living_street',
    width: 3.7,
    motorOnly: true,
    hasCenterLine: false,
    speedLimit: 25,
    portals: [
      { x: 8.2, z: 12, angle: Math.PI / 2 },
      { x: 55.8, z: 12, angle: Math.PI / 2 }
    ],
    points: [
      [0, 12],
      [32, 12],
      [64, 12]
    ]
  },
  {
    osm_id: 'way/2849202',
    name: 'Gang Melati',
    highway: 'alley',
    width: 3.6,
    motorOnly: true,
    hasCenterLine: false,
    speedLimit: 25,
    portals: [
      { x: -8.2, z: -22, angle: Math.PI / 2 },
      { x: -59.8, z: -22, angle: Math.PI / 2 }
    ],
    points: [
      [0, -22],
      [-26, -22],
      [-44, -27],
      [-68, -22]
    ]
  },
  {
    osm_id: 'way/2849203',
    name: 'Jalur Tikus Tanggul',
    highway: 'path',
    width: 3.5,
    motorOnly: true,
    hasCenterLine: false,
    speedLimit: 30,
    portals: [
      { x: 88, z: -71, angle: 0 },
      { x: 88, z: 66, angle: 0 }
    ],
    points: [
      [88, -80],
      [88, -25],
      [92, 15],
      [88, 76]
    ]
  }
];

export const OSM_WATERWAYS = [
  {
    osm_id: 'way/991002',
    name: 'Kanal Kali Semarang',
    width: 13,
    points: [
      [-105, -95],
      [0, -95],
      [105, -95]
    ]
  }
];

export const STORY_LANDMARKS = {
  garasi_paman: {
    id: 'garasi_paman',
    osm_id: 'node/770017',
    name: 'Warung Bakso Raka No. 17',
    street: 'Jl. Yudistira No. 17',
    x: 15,
    z: 48,
    interactX: 7.8,
    interactZ: 50.8,
    parkMotor: { x: 9.2, z: 44.2, heading: -Math.PI / 2 },
    // Mobil diparkir di halaman Kos / Kontrakan Raka (Melati No. 13B) agar Warung Bakso super luas mepet trotoar!
    parkCar: { x: -26.2, z: -15.4, heading: Math.PI },
    trunkInteract: { x: 12.5, z: 54.4 },
    radius: 15,
    type: 'warung_bakso',
    houseNumber: '17',
    color: '#e8c396'
  },
  warung_sari: {
    id: 'warung_sari',
    osm_id: 'node/770024',
    name: 'Warung Makan Bu Sari',
    street: 'Gang Sadewa No. 24',
    x: 32,
    z: 4.0,
    interactX: 32,
    interactZ: 8.8,
    radius: 9.5,
    type: 'warung',
    houseNumber: '24',
    color: '#d9a773'
  },
  bengkel_jaka: {
    id: 'bengkel_jaka',
    osm_id: 'node/770052',
    name: 'Bengkel & SPBU Mini Bang Jaka',
    street: 'Jl. Indraprasta No. 52',
    x: -84,
    z: 8,
    interactX: -76.5,
    interactZ: 8,
    radius: 15,
    type: 'bengkel',
    houseNumber: '52',
    color: '#cbd5e1'
  },
  rumah_rt: {
    id: 'rumah_rt',
    osm_id: 'node/770081',
    name: 'Rumah Pak RT Darmawan',
    street: 'Jl. Arjuna No. 81',
    x: 80,
    z: 42,
    interactX: 72.2,
    interactZ: 42,
    radius: 13.5,
    type: 'rt_house',
    houseNumber: '81',
    color: '#f3dec0'
  },
  kos_nadia: {
    id: 'kos_nadia',
    osm_id: 'node/770013',
    name: 'Kos Raka (Melati No. 13B)',
    street: 'Gang Melati No. 13B',
    x: -33,
    z: -13.5,
    interactX: -33,
    interactZ: -18.8,
    radius: 10.5,
    type: 'kos_raka',
    houseNumber: '13B',
    color: '#d8e2dc'
  },
  rumah_kosong: {
    id: 'rumah_kosong',
    osm_id: 'node/770044',
    name: 'Rumah Tua Terbengkalai No. 44',
    street: 'Jl. Arjuna No. 44',
    x: 80,
    z: -38,
    interactX: 72.2,
    interactZ: -38,
    radius: 13.5,
    type: 'abandoned_house',
    houseNumber: '44',
    color: '#7f857e'
  },
  gudang_tua: {
    id: 'gudang_tua',
    osm_id: 'node/770099',
    name: 'Gudang Tua Tepi Kanal',
    street: 'Jl. Kali Semarang No. 99',
    x: 34,
    z: -62,
    interactX: 34,
    interactZ: -71,
    backDoorX: 43,
    backDoorZ: -62,
    radius: 17,
    type: 'warehouse_tkp',
    houseNumber: '99',
    color: '#7b6b63'
  },
  pos_polisi: {
    id: 'pos_polisi',
    osm_id: 'node/770101',
    name: 'Pos Polisi Perbatasan Bonjol',
    street: 'Simpang Jl. Imam Bonjol Timur',
    x: 90,
    z: 91,
    interactX: 90,
    interactZ: 83,
    radius: 12.5,
    type: 'police_post',
    houseNumber: '01',
    color: '#e2e8f0'
  }
};

export function pointToSegmentDistanceSq(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  let t = 0;
  if (lenSq > 0.0001) {
    t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq));
  }
  const cx = ax + t * vx;
  const cz = az + t * vz;
  const dx = px - cx;
  const dz = pz - cz;
  return { distSq: dx * dx + dz * dz, closestX: cx, closestZ: cz, t };
}

export function getNearestRoadInfo(px, pz) {
  let best = null;
  let minDist = Infinity;

  for (const road of OSM_ROADS) {
    const pts = road.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const res = pointToSegmentDistanceSq(px, pz, ax, az, bx, bz);
      const d = Math.sqrt(res.distSq);
      if (d < minDist) {
        minDist = d;
        best = {
          road,
          distance: d,
          onRoad: d <= road.width * 0.65,
          closestX: res.closestX,
          closestZ: res.closestZ
        };
      }
    }
  }
  return best;
}
