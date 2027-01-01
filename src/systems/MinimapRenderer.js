import { OSM_ROADS, OSM_WATERWAYS, pointToSegmentDistanceSq } from '../data/osmMapData.js';

// Merender Minimap GPS OpenStreetMap secara real-time di pojok kiri atas (persis gaya visual referensi)
// Menampilkan jalan raya, gang sempit berportal, kanal, garis rute putus-putus ke tujuan, posisi Motor & Mobil yang diparkir, serta penguntit!

export class MinimapRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.scale = 1.12; // piksel per meter untuk peta padat Distrik Yudistira
  }

  // Rute terpendek mengikuti jalan (Dijkstra)
  _route(px, pz, goal, isCar) {
    const roads = OSM_ROADS.filter((r) => !(isCar && r.motorOnly));
    const segs = roads.flatMap((r) => r.points.slice(1).map((b, i) => [r.points[i], b]));
    const snap = (x, z) => segs.map(([a, b]) => pointToSegmentDistanceSq(x, z, ...a, ...b))
      .reduce((m, c) => (c.distSq < m.distSq ? c : m));
    const s = snap(px, pz), g = snap(goal.x, goal.z);
    const start = [s.closestX, s.closestZ], end = [g.closestX, g.closestZ];
    const verts = [start, end, ...segs.flat()];
    const key = (p) => p.map((n) => n.toFixed(1)).join();
    const graph = new Map();
    const link = (a, b) => {
      if (!graph.has(key(a))) graph.set(key(a), []);
      graph.get(key(a)).push(b);
    };
    for (const [a, b] of segs) {
      const on = verts.map((p) => ({ p, ...pointToSegmentDistanceSq(...p, ...a, ...b) }))
        .filter((v) => v.distSq < 0.4).sort((m, n) => m.t - n.t);
      for (let i = 1; i < on.length; i++) {
        link(on[i - 1].p, on[i].p);
        link(on[i].p, on[i - 1].p);
      }
    }
    const best = new Map([[key(start), { d: 0, path: [start] }]]);
    const open = [start];
    while (open.length) {
      open.sort((a, b) => best.get(key(a)).d - best.get(key(b)).d);
      const cur = open.shift(), node = best.get(key(cur));
      for (const n of graph.get(key(cur)) || []) {
        const d = node.d + Math.hypot(n[0] - cur[0], n[1] - cur[1]);
        if (!best.has(key(n)) || d < best.get(key(n)).d) {
          best.set(key(n), { d, path: [...node.path, n] });
          open.push(n);
        }
      }
    }
    return [[px, pz], ...(best.get(key(end))?.path || []), [goal.x, goal.z]];
  }

  // Petunjuk belokan ala aplikasi peta (diposisikan rapi di bawah pill jarak agar tidak pernah menimpa!)
  _guide(route) {
    if (!this.banner) {
      this.banner = document.createElement('div');
      this.banner.style.cssText = 'position:fixed;top:calc(66px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:20;background:#0f7a52;color:#fff;padding:6px 14px;border-radius:12px;font:600 13.5px sans-serif;pointer-events:none;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.3);border:1.5px solid rgba(244,238,219,0.5)';
      document.body.append(this.banner);
    }
    const pts = route.filter((p, i) => !i || Math.hypot(p[0] - route[i - 1][0], p[1] - route[i - 1][1]) > 1.5);
    let dist = 0, text = null;
    for (let i = 1; i < pts.length && !text; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      dist += Math.hypot(bx - ax, bz - az);
      if (i === pts.length - 1) break;
      const h1 = Math.atan2(bx - ax, bz - az), h2 = Math.atan2(pts[i + 1][0] - bx, pts[i + 1][1] - bz);
      const turn = Math.atan2(Math.sin(h2 - h1), Math.cos(h2 - h1));
      if (i > 1 && Math.abs(turn) > 0.6) text = `${turn < 0 ? '➡️ Belok kanan' : '⬅️ Belok kiri'} ${Math.round(dist)} m lagi`;
    }
    this.banner.textContent = text || `⬆️ Lurus, tujuan ${Math.round(dist)} m`;
  }

  render({
    playerX,
    playerZ,
    playerHeading,
    mode,
    motorPos,
    carPos,
    waypoint,
    stalkerActive,
    stalkerPos,
    isNight
  }) {
    if (!this.ctx || !this.canvas) return;
    if (this.banner) this.banner.style.display = waypoint ? '' : 'none';
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w * 0.5;
    const cy = h * 0.54;

    ctx.clearRect(0, 0, w, h);

    // Latar belakang peta (krem hangat saat Senja -> hijau-gelap radar saat Malam)
    ctx.fillStyle = isNight ? '#162126' : '#ded8c3';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(cx, cy);
    // Putar peta mengikuti arah hadap pemain agar navigasi kiri/kanan intuitif saat menyetir!
    ctx.rotate(playerHeading);

    const toMap = (wx, wz) => ({
      x: -(wx - playerX) * this.scale,
      y: -(wz - playerZ) * this.scale
    });

    // Gambar Kanal Kali Semarang
    for (const water of OSM_WATERWAYS) {
      ctx.strokeStyle = isNight ? '#1d4e5f' : '#67a3b8';
      ctx.lineWidth = water.width * this.scale;
      ctx.beginPath();
      water.points.forEach(([px, pz], idx) => {
        const p = toMap(px, pz);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    }

    // Gambar Jaringan Jalan OpenStreetMap
    for (const road of OSM_ROADS) {
      // Outline jalan
      ctx.strokeStyle = isNight ? '#334155' : '#9c9681';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = (road.width + 2.2) * this.scale;
      ctx.setLineDash([]);
      ctx.beginPath();
      road.points.forEach(([px, pz], idx) => {
        const p = toMap(px, pz);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();

      // Isi jalan (putih/terang untuk Jalan Mobil, kuning-putus halus untuk Gang Motor Berportal)
      ctx.strokeStyle = road.motorOnly
        ? isNight ? '#ca8a04' : '#d97706'
        : isNight ? '#cbd5e1' : '#ffffff';
      ctx.lineWidth = Math.max(2.2, road.width * this.scale);
      ctx.setLineDash(road.motorOnly ? [4, 3] : []);
      ctx.beginPath();
      road.points.forEach(([px, pz], idx) => {
        const p = toMap(px, pz);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Garis Rute GPS Hijau Putus-Putus ke Tujuan Aktif (persis referensi!)
    if (waypoint) {
      const wp = toMap(waypoint.x, waypoint.z);
      const route = this._route(playerX, playerZ, waypoint, mode === 'car');
      ctx.strokeStyle = '#1a73e8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      route.forEach(([x, z], i) => {
        const p = toMap(x, z);
        if (i) ctx.lineTo(p.x, p.y);
        else ctx.moveTo(p.x, p.y);
      });
      ctx.stroke();
      this._guide(route);

      // Titik Tujuan Bulat Hijau Tua dengan Ikon Pin
      const clampedDist = Math.hypot(wp.x, wp.y);
      const maxR = Math.min(w, h) * 0.43;
      let tx = wp.x;
      let ty = wp.y;
      if (clampedDist > maxR) {
        tx = (wp.x / clampedDist) * maxR;
        ty = (wp.y / clampedDist) * maxR;
      }

      ctx.fillStyle = '#134e3a';
      ctx.beginPath();
      ctx.arc(tx, ty, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(tx, ty, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ikon Motor Terparkir (jika pemain sedang tidak naik motor)
    if (mode !== 'motor' && motorPos) {
      const mp = toMap(motorPos.x, motorPos.z);
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(mp.x, mp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Ikon Mobil Terparkir (jika pemain sedang tidak naik mobil)
    if (mode !== 'car' && carPos) {
      const cp = toMap(carPos.x, carPos.z);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(cp.x - 4.5, cp.y - 4.5, 9, 9);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(cp.x - 4.5, cp.y - 4.5, 9, 9);
    }

    // Titik Merah Berkedip Mobil Penguntit Sedan Hitam!
    if (stalkerActive && stalkerPos) {
      const sp = toMap(stalkerPos.x, stalkerPos.z);
      const pulse = 5 + Math.sin(performance.now() * 0.012) * 2;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, pulse + 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Segitiga Panah Pemain Merah-Putih di Tengah Minimap (persis referensi screenshot!)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(7, 7);
    ctx.lineTo(0, 3.5);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
