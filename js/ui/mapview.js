/* Hearts of Copper – Kartenanzeige und Kartensteuerung (Maus, Touch, Tastatur) */
(function () {
  'use strict';
  const H = window.HOC, D = H.D, U = H.U, UI = H.UI;
  const MV = (H.MV = { cam: { x: 8900, y: 2250, z: 0.5 }, dirty: true, mode: 'pol', touch: !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches), hover: -1, counters: [], fmarks: [], bmarks: [], fx: [] });
  let cv, ctx, W = 0, Hh = 0, dpr = 1, M;
  let provPath = [], provRings = [], coastCh = [], lakeCh = [], seaCh = [], gratPath, terrCh = {}, tinyList = [], arcBB = [];
  let fillCh = {}, occCh = {}, ctyCh = [], provCh = [], labels = [], builtMode = '';
  let provArcs = [], eligCache = null;
  // Grundkarte (Meer, Land, Grenzen) als Zwischenbild: wird nur bei Zoom, Besitzwechsel oder großem Verschieben neu gezeichnet
  let bc = null, bctx = null, bx = 0, by = 0, bz = 1, bOk = false, bPad = 0, bDay = -1, lastBuild = -1e9;
  const fpCache = new WeakMap();
  const PLANCOL = ['#f2c64a', '#62bdf5', '#f58c5c', '#93d86b', '#cb96f2', '#f2a5ca', '#5fd6c8', '#e4e4e4'];
  MV.planCol = (c, a) => PLANCOL[Math.max(0, c.armies.indexOf(a)) % PLANCOL.length];
  const colCache = {}, hatchCache = {};
  const TERRTINT = { f: 'rgba(18,58,28,.13)', h: 'rgba(70,46,18,.10)', m: 'rgba(38,28,18,.24)', d: 'rgba(238,206,120,.16)', j: 'rgba(8,70,30,.20)', s: 'rgba(24,62,74,.15)' };
  const TERRCOL = { p: '#8fa66b', f: '#5d8857', h: '#a2966a', m: '#857767', d: '#d6c48c', j: '#4c8a52', s: '#6c9488', u: '#a8a29a' };
  MV.MODES = [['pol', 'Politisch'], ['ter', 'Gelände'], ['dip', 'Diplomatie'], ['sup', 'Infrastruktur'], ['res', 'Industrie']];

  function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function col(tag) {
    let c = colCache[tag]; if (c) return c;
    const base = (D.C[tag] && D.C[tag].c) || '#777777'; const [r, g, b] = rgb(base);
    const f = (k) => 'rgb(' + Math.round(r * k) + ',' + Math.round(g * k) + ',' + Math.round(b * k) + ')';
    c = colCache[tag] = { fill: base, dark: f(0.55), mid: f(0.78), lite: 'rgb(' + Math.min(255, r + 50) + ',' + Math.min(255, g + 50) + ',' + Math.min(255, b + 50) + ')' };
    return c;
  }
  MV.col = col;
  function hatch(tag) {
    let p = hatchCache[tag]; if (p) return p;
    const c = document.createElement('canvas'); c.width = c.height = 10; const x = c.getContext('2d');
    x.strokeStyle = col(tag).fill; x.globalAlpha = 0.85; x.lineWidth = 3.2; x.beginPath(); x.moveTo(-2, 12); x.lineTo(12, -2); x.moveTo(-7, 7); x.lineTo(7, -7); x.moveTo(3, 17); x.lineTo(17, 3); x.stroke();
    p = hatchCache[tag] = (bctx || ctx).createPattern(c, 'repeat'); return p;
  }

  // ---------- statische Geometrie ----------
  function ringCoords(ring) {
    let n = 0; for (const r of ring) n += M.arcs[r >= 0 ? r : ~r].length;
    const out = new Float32Array(n); let k = 0;
    for (const r of ring) {
      const a = M.arcs[r >= 0 ? r : ~r]; const len = a.length / 2;
      for (let i = 0; i < len; i++) { const j = r >= 0 ? i : len - 1 - i; const x = a[j * 2], y = a[j * 2 + 1]; if (k >= 2 && out[k - 2] === x && out[k - 1] === y) continue; out[k++] = x; out[k++] = y; }
    }
    return out.subarray(0, k);
  }
  function trace(path, c) { path.moveTo(c[0], c[1]); for (let i = 2; i < c.length; i += 2) path.lineTo(c[i], c[i + 1]); path.closePath(); }
  function arcLine(path, a) { path.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) path.lineTo(a[i], a[i + 1]); }
  // Kacheln: Pfade werden räumlich aufgeteilt, damit beim Zeichnen nur sichtbare Teile verarbeitet werden
  const CS = 1024;
  function chunk(map, bb) {
    const k = Math.floor((bb[1] + bb[3]) / 2 / CS) * 64 + Math.floor((bb[0] + bb[2]) / 2 / CS);
    let e = map.get(k); if (!e) { e = { bb: [1e9, 1e9, -1e9, -1e9], p: new Path2D() }; map.set(k, e); }
    const b = e.bb; if (bb[0] < b[0]) b[0] = bb[0]; if (bb[1] < b[1]) b[1] = bb[1]; if (bb[2] > b[2]) b[2] = bb[2]; if (bb[3] > b[3]) b[3] = bb[3];
    return e.p;
  }
  const chList = (map) => [...map.values()];
  function drawCh(g, list, fill, v) { for (const e of list) { const b = e.bb; if (b[2] < v[0] || b[0] > v[2] || b[3] < v[1] || b[1] > v[3]) continue; if (fill) g.fill(e.p, 'evenodd'); else g.stroke(e.p); } }
  MV.init = function () {
    M = H.W.prepMap(); cv = document.getElementById('map'); ctx = cv.getContext('2d', { alpha: false });
    arcBB = M.arcs.map((a) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < a.length; i += 2) { const x = a[i], y = a[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, y0, x1, y1]; });
    const tm = {};
    for (const P of M.P) {
      const rings = P.rings.map(ringCoords); provRings.push(rings);
      const p = new Path2D(); for (const r of rings) if (r.length >= 6) trace(p, r); provPath.push(p);
      if (P.tiny) tinyList.push(P.id);
      if (TERRTINT[P.terr]) { const t = chunk((tm[P.terr] = tm[P.terr] || new Map()), P.bb); for (const r of rings) if (r.length >= 6) trace(t, r); }
    }
    for (const t in tm) terrCh[t] = chList(tm[t]);
    cityOrd = M.P.filter((P) => !P.filler).sort((a, b) => b.vp - a.vp || b.area - a.area).map((P) => P.id);
    provArcs = M.P.map(() => []);
    for (let i = 0; i < M.arcs.length; i++) { const ab = M.ab[i]; if (ab[1] < 0) continue; provArcs[ab[0]].push([i, ab[1]]); provArcs[ab[1]].push([i, ab[0]]); }
    const cm = new Map(), lm = new Map(), sm = new Map();
    for (let i = 0; i < M.arcs.length; i++) { const k = M.ab[i][1]; if (k === -1) arcLine(chunk(cm, arcBB[i]), M.arcs[i]); else if (k === -2) arcLine(chunk(lm, arcBB[i]), M.arcs[i]); }
    for (const l of M.sealines) { const q = chunk(sm, [Math.min(l[0], l[2]), Math.min(l[1], l[3]), Math.max(l[0], l[2]), Math.max(l[1], l[3])]); q.moveTo(l[0], l[1]); q.lineTo(l[2], l[3]); }
    coastCh = chList(cm); lakeCh = chList(lm); seaCh = chList(sm);
    gratPath = new Path2D();
    const K = M.W / (2 * Math.PI), mill = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * Math.PI / 180)), top = mill(78);
    for (let lon = -165; lon < 180; lon += 15) { const x = (lon + 180) / 360 * M.W; gratPath.moveTo(x, 0); gratPath.lineTo(x, M.H); }
    for (let lat = -45; lat <= 75; lat += 15) { const y = (top - mill(lat)) * K; gratPath.moveTo(0, y); gratPath.lineTo(M.W, y); }
    resize();
    bindInput();
    window.addEventListener('resize', resize);
    H.on('capture', (pid) => { if (H.rt.vis[pid]) MV.fx.push({ p: pid, t: performance.now() }); });
  };
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2); W = cv.clientWidth; Hh = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); clampCam(); bOk = false; MV.dirty = true;
  }
  MV.zMin = () => Math.max(W / M.W, Hh / (M.H * 1.25));
  function clampCam() {
    const c = MV.cam; c.z = U.clamp(c.z, MV.zMin(), 3.4);
    const hw = W / 2 / c.z, hh = Hh / 2 / c.z;
    c.x = hw * 2 >= M.W ? M.W / 2 : U.clamp(c.x, hw, M.W - hw);
    const my = M.H * 0.12; c.y = hh * 2 >= M.H + my * 2 ? M.H / 2 : U.clamp(c.y, hh - my, M.H + my - hh);
  }
  MV.centerOn = function (x, y, z) { MV.cam.x = x; MV.cam.y = y; if (z) MV.cam.z = z; clampCam(); MV.dirty = true; };
  MV.goProv = function (pid, z) { const P = M.P[pid]; MV.centerOn(P.c[0], P.c[1], z); };
  MV.zoomAt = function (sx, sy, f) { const c = MV.cam; const wx = c.x + (sx - W / 2) / c.z, wy = c.y + (sy - Hh / 2) / c.z; c.z = U.clamp(c.z * f, MV.zMin(), 3.4); c.x = wx - (sx - W / 2) / c.z; c.y = wy - (sy - Hh / 2) / c.z; clampCam(); MV.zoomT = performance.now(); MV.dirty = true; };
  MV.setMode = function (m) { MV.mode = m; MV.dirty = true; };
  const sX = (x) => (x - MV.cam.x) * MV.cam.z + W / 2, sY = (y) => (y - MV.cam.y) * MV.cam.z + Hh / 2;
  function nodePos(n) { return n < M.NP ? M.P[n].c : M.SZ[n - M.NP].c; }

  // ---------- dynamische Geometrie (Besitzverhältnisse) ----------
  // Flächen und Grenzen liegen in Kacheln; bei Besitzwechseln werden nur die betroffenen Kacheln neu aufgebaut
  let provK = null, kProvs = null, arcK = null, kArcs = null, lastC = null, lastO = null, modeDay = -1, labelV = -1;
  let fm = {}, om = {}, ctyM = new Map(), stM = new Map(), pvM = new Map(), stCh = [], modeCh = [];
  const keyOf = (bb) => Math.floor((bb[1] + bb[3]) / 2 / CS) * 64 + Math.floor((bb[0] + bb[2]) / 2 / CS);
  const newE = () => ({ bb: [1e9, 1e9, -1e9, -1e9], p: new Path2D() });
  const bbU = (e, bb) => { const b = e.bb; if (bb[0] < b[0]) b[0] = bb[0]; if (bb[1] < b[1]) b[1] = bb[1]; if (bb[2] > b[2]) b[2] = bb[2]; if (bb[3] > b[3]) b[3] = bb[3]; };
  function initDyn() {
    provK = new Int32Array(M.NP); kProvs = new Map(); arcK = new Int32Array(M.arcs.length).fill(-1); kArcs = new Map();
    const push = (m, k, v) => { let l = m.get(k); if (!l) m.set(k, (l = [])); l.push(v); };
    for (let i = 0; i < M.NP; i++) { const k = keyOf(M.P[i].bb); provK[i] = k; push(kProvs, k, i); }
    for (let a = 0; a < M.arcs.length; a++) { if (M.ab[a][1] < 0) continue; const k = keyOf(arcBB[a]); arcK[a] = k; push(kArcs, k, a); }
    // Fläche in Kartenpixeln (für die Größe der Ländernamen)
    const K = M.W / (2 * Math.PI), mill = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat)), top = mill(78 * Math.PI / 180);
    for (const P of M.P) { const lat = (Math.atan(Math.exp((top - P.c[1] / K) / 1.25)) - Math.PI / 4) / 0.4; P.apx = P.area * (K / 6371) * (K / 6371) / (Math.cos(lat) * Math.cos(0.8 * lat)); }
  }
  function addTo(map, t, k, i) { const m = map[t] || (map[t] = new Map()); let e = m.get(k); if (!e) m.set(k, (e = newE())); bbU(e, M.P[i].bb); for (const r of provRings[i]) if (r.length >= 6) trace(e.p, r); }
  function fillChunk(k) {
    const G = H.G;
    for (const t in fm) fm[t].delete(k); for (const t in om) om[t].delete(k);
    for (const i of kProvs.get(k)) { const p = G.P[i]; addTo(fm, p.c, k, i); if (p.o !== p.c) addTo(om, p.o, k, i); }
  }
  function arcChunk(k) {
    const G = H.G; let c = null, st = null, pv = null;
    for (const a of kArcs.get(k)) {
      const ab = M.ab[a], p = ab[0], q = ab[1]; let e;
      if (G.P[p].c !== G.P[q].c) e = c || (c = newE()); else if (M.P[p].st !== M.P[q].st) e = st || (st = newE()); else e = pv || (pv = newE());
      bbU(e, arcBB[a]); arcLine(e.p, M.arcs[a]);
    }
    if (c) ctyM.set(k, c); else ctyM.delete(k);
    if (st) stM.set(k, st); else stM.delete(k);
    if (pv) pvM.set(k, pv); else pvM.delete(k);
  }
  function rebuild() {
    const G = H.G; if (!provK) initDyn();
    let changed = false;
    if (!lastC || lastC.length !== M.NP) {
      lastC = new Array(M.NP); lastO = new Array(M.NP); fm = {}; om = {};
      for (let i = 0; i < M.NP; i++) { lastC[i] = G.P[i].c; lastO[i] = G.P[i].o; }
      for (const k of kProvs.keys()) fillChunk(k);
      for (const k of kArcs.keys()) arcChunk(k);
      changed = true;
    } else {
      const df = new Set(), da = new Set();
      for (let i = 0; i < M.NP; i++) {
        const p = G.P[i]; if (p.c === lastC[i] && p.o === lastO[i]) continue;
        lastC[i] = p.c; lastO[i] = p.o; df.add(provK[i]);
        for (const [a] of provArcs[i]) if (arcK[a] >= 0) da.add(arcK[a]);
      }
      for (const k of df) fillChunk(k);
      for (const k of da) arcChunk(k);
      changed = df.size > 0;
    }
    if (changed || !ctyCh.length) {
      fillCh = {}; occCh = {};
      for (const t in fm) if (fm[t].size) fillCh[t] = chList(fm[t]);
      for (const t in om) if (om[t].size) occCh[t] = chList(om[t]);
      ctyCh = chList(ctyM); stCh = chList(stM); provCh = chList(pvM);
    }
    // andere Kartenmodi: Flächen nach Farbe gruppiert (wird täglich aufgefrischt)
    if (MV.mode !== 'pol' && (changed || builtMode !== MV.mode || modeDay !== Math.floor(G.hour / 24))) {
      modeDay = Math.floor(G.hour / 24);
      const byCol = new Map();
      for (let i = 0; i < M.NP; i++) { const cl = provColor(i); let m = byCol.get(cl); if (!m) byCol.set(cl, (m = new Map())); let e = m.get(provK[i]); if (!e) m.set(provK[i], (e = newE())); bbU(e, M.P[i].bb); for (const r of provRings[i]) if (r.length >= 6) trace(e.p, r); }
      modeCh = [...byCol].map(([cl, m]) => ({ cl, ch: chList(m) }));
    }
    if (changed || labelV < 0) { computeLabels(); labelV = 1; }
    builtMode = MV.mode; H.rt.mapDirty = false;
  }
  // ---------- Ländernamen: entlang der Hauptachse des Landes gebogen, Größe nach Fläche ----------
  const LFONT = (px) => '600 ' + px.toFixed(1) + 'px Bahnschrift, "DIN Condensed", "DIN Alternate", "Roboto Condensed", "Arial Narrow", sans-serif';
  function computeLabels() {
    const G = H.G; labels = [];
    // zusammenhängende Gebiete je Land; beschriftet wird das Kernland (mit Hauptstadt) und jedes noch größere Gebiet (z. B. Kolonien)
    const seen = new Uint8Array(M.NP), comps = {};
    for (let i = 0; i < M.NP; i++) {
      if (seen[i]) continue; const tag = G.P[i].c; const q = [i], cells = []; seen[i] = 1; let area = 0, cap = false;
      const cp = G.C[tag] ? G.C[tag].cap : -1;
      while (q.length) { const a = q.pop(); cells.push(a); area += M.P[a].apx; if (a === cp) cap = true; for (const nb of M.P[a].nb) if (!seen[nb.id] && G.P[nb.id].c === tag && !nb.strait) { seen[nb.id] = 1; q.push(nb.id); } }
      (comps[tag] = comps[tag] || []).push({ area, cells, cap });
    }
    for (const t in comps) {
      const c = G.C[t]; if (!c || !c.on) continue;
      const list = comps[t].sort((a, b) => b.area - a.area);
      const home = list.find((x) => x.cap) || list[0];
      const pick = [home];
      for (const x of list) if (x !== home && x.area > home.area * 1.2 && x.area > list[0].area * 0.3 && pick.length < 3) pick.push(x);
      const nm = (c.name || '').toUpperCase();
      let hf = 0;
      for (const x of pick) { const L = makeLabel(x.cells, x.area, nm); if (!L) continue; if (x === home) hf = L.fs; else if (hf) L.fs = Math.min(L.fs, hf * 1.7); labels.push(L); }
    }
    labels.sort((a, b) => b.area - a.area);
  }
  MV.labelInfo = () => labels.map((L) => ({ n: L.name, fs: Math.round(L.fs), total: Math.round(L.total), lines: L.lines, cx: Math.round(L.cx), cy: Math.round(L.cy) }));
  function makeLabel(cells, area, name) {
    if (!name) return null;
    let sw = 0, mx = 0, my = 0;
    for (const i of cells) { const P = M.P[i], w = P.apx; sw += w; mx += P.c[0] * w; my += P.c[1] * w; }
    mx /= sw; my /= sw;
    let sxx = 0, syy = 0, sxy = 0;
    for (const i of cells) { const P = M.P[i], w = P.apx, dx = P.c[0] - mx, dy = P.c[1] - my; sxx += w * dx * dx; syy += w * dy * dy; sxy += w * dx * dy; }
    let th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    // fast runde Länder: waagerecht beschriften
    const ev = Math.sqrt((sxx - syy) * (sxx - syy) + 4 * sxy * sxy) / Math.max(1e-9, sxx + syy);
    if (ev < 0.25) th *= ev / 0.25;
    th = U.clamp(th, -1.15, 1.15);
    const ux = Math.cos(th), uy = Math.sin(th);
    // gewichtete Ausgleichsparabel v(t) in Achsenkoordinaten
    let tmin = 1e9, tmax = -1e9; const S = [0, 0, 0, 0, 0], T = [0, 0, 0]; let rr2 = 0;
    for (const i of cells) {
      const P = M.P[i], w = P.apx, dx = P.c[0] - mx, dy = P.c[1] - my, t = dx * ux + dy * uy, v = -dx * uy + dy * ux, r = Math.sqrt(P.apx) * 0.55;
      if (t - r < tmin) tmin = t - r; if (t + r > tmax) tmax = t + r; rr2 += w * r;
      let tp = 1; for (let k = 0; k < 5; k++) { S[k] += w * tp; if (k < 3) T[k] += w * tp * v; tp *= t; }
    }
    rr2 /= sw;
    const A = [[S[4], S[3], S[2]], [S[3], S[2], S[1]], [S[2], S[1], S[0]]], B = [T[2], T[1], T[0]];
    const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const D0 = det(A); let qa = 0, qb = 0, qc = 0;
    if (Math.abs(D0) > 1e-12) { const col = (k) => A.map((row, r) => row.map((x, j) => (j === k ? B[r] : x))); qa = det(col(0)) / D0; qb = det(col(1)) / D0; qc = det(col(2)) / D0; }
    const span = tmax - tmin, tc = (tmin + tmax) / 2;
    // Biegung begrenzen
    const lim = span * 0.1 / Math.max(1, (span / 2) * (span / 2)); qa = U.clamp(qa, -lim, lim);
    const fv = (t) => qa * t * t + qb * t + qc;
    let vv = 0; for (const i of cells) { const P = M.P[i], dx = P.c[0] - mx, dy = P.c[1] - my, t = dx * ux + dy * uy, v = -dx * uy + dy * ux; vv += P.apx * (v - fv(t)) * (v - fv(t)); }
    const thick = Math.sqrt(vv / sw) * 3.46 + rr2 * 1.4;
    // Kurve als Punktfolge mit Bogenlänge
    const N = 48, pts = new Float32Array((N + 1) * 2), len = new Float32Array(N + 1);
    const t0 = tc - span * 0.5, t1 = tc + span * 0.5;
    for (let k = 0; k <= N; k++) { const t = t0 + (t1 - t0) * k / N, v = fv(t); pts[k * 2] = mx + t * ux - v * uy; pts[k * 2 + 1] = my + t * uy + v * ux; if (k) len[k] = len[k - 1] + Math.hypot(pts[k * 2] - pts[k * 2 - 2], pts[k * 2 + 1] - pts[k * 2 - 1]); }
    const total = len[N];
    // Schriftgröße: nach Fläche, begrenzt durch Länge und Breite des Landes
    ctx.font = LFONT(100);
    const meas = (str) => { let w = 0; for (const ch of str) w += ctx.measureText(ch).width / 100 + 0.1; return w - 0.1; };
    const avail = total * 0.8, szA = 0.19 * Math.sqrt(area);
    let lines = [name], fs = Math.min(szA, avail / meas(name), thick * 0.62);
    const sp = name.indexOf(' ');
    if (sp > 0 && fs < szA * 0.85) {
      let bi = sp, bd = 1e9; for (let k = 0; k < name.length; k++) if (name[k] === ' ' && Math.abs(k - name.length / 2) < bd) { bd = Math.abs(k - name.length / 2); bi = k; }
      const l2 = [name.slice(0, bi), name.slice(bi + 1)];
      const fs2 = Math.min(szA, avail / Math.max(meas(l2[0]), meas(l2[1])), thick * 0.3);
      if (fs2 > fs * 1.12) { lines = l2; fs = fs2; }
    }
    if (!(fs > 0)) return null;
    const lw = lines.map((l) => [...l].map((ch) => ctx.measureText(ch).width / 100));
    return { area, name, lines, lw, fs, pts, len, total, cx: mx, cy: my };
  }
  // Punkt und Richtung auf der Kurve bei Bogenlänge s
  function curveAt(L, s) {
    const len = L.len, N = len.length - 1; s = U.clamp(s, 0, L.total);
    let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (len[m] < s) lo = m; else hi = m; }
    const f = (s - len[lo]) / Math.max(1e-6, len[hi] - len[lo]), p = L.pts;
    const x = p[lo * 2] + (p[hi * 2] - p[lo * 2]) * f, y = p[lo * 2 + 1] + (p[hi * 2 + 1] - p[lo * 2 + 1]) * f;
    return [x, y, Math.atan2(p[hi * 2 + 1] - p[lo * 2 + 1], p[hi * 2] - p[lo * 2])];
  }
  function drawLabels(z) {
    const al = U.clamp((1.5 - z) / 0.5, 0, 1) * 0.66; if (al <= 0.01) return;
    const placed = []; const hitTest = (x, y, r) => { for (const q of placed) if ((q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y) < (q[2] + r) * (q[2] + r)) return true; return false; };
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const L of labels) {
      const fsW = Math.min(L.fs, 62 / z), px = fsW * z; if (px < 9) continue;
      const cx = sX(L.cx), cy = sY(L.cy), ext = L.total * z / 2 + 40; if (cx < -ext || cx > W + ext || cy < -ext || cy > Hh + ext) continue;
      // Zeichenpositionen bestimmen
      const glyphs = [], nl = L.lines.length;
      for (let li = 0; li < nl; li++) {
        const ws = L.lw[li].map((w) => w * fsW), gap = 0.1 * fsW; let tw = -gap; for (const w of ws) tw += w + gap;
        let s = L.total / 2 - tw / 2; const off = nl === 1 ? 0 : (li === 0 ? -0.56 : 0.56) * fsW;
        const str = [...L.lines[li]];
        for (let k = 0; k < str.length; k++) {
          const c = curveAt(L, s + ws[k] / 2); s += ws[k] + gap;
          const x = c[0] - Math.sin(c[2]) * off, y = c[1] + Math.cos(c[2]) * off;
          glyphs.push([sX(x), sY(y), c[2], str[k]]);
        }
      }
      const r = px * 0.42; let hit = false;
      for (const g of glyphs) if (g[3] !== ' ' && hitTest(g[0], g[1], r)) { hit = true; break; }
      if (hit) continue;
      for (const g of glyphs) if (g[3] !== ' ') placed.push([g[0], g[1], r]);
      ctx.font = LFONT(px); ctx.lineWidth = Math.max(2, px * 0.12);
      ctx.strokeStyle = 'rgba(0,0,0,' + (al * 0.4).toFixed(3) + ')'; ctx.fillStyle = 'rgba(255,248,236,' + al.toFixed(3) + ')';
      for (const g of glyphs) {
        if (g[3] === ' ') continue;
        const co = Math.cos(g[2]), si = Math.sin(g[2]);
        ctx.setTransform(dpr * co, dpr * si, -dpr * si, dpr * co, dpr * g[0], dpr * g[1]);
        ctx.strokeText(g[3], 0, 0); ctx.fillText(g[3], 0, 0);
      }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function provColor(i) {
    const G = H.G, p = G.P[i], P = M.P[i], me = G.player;
    if (MV.mode === 'ter') return TERRCOL[P.terr];
    if (MV.mode === 'dip') { const t = p.c; if (t === me) return '#62b06c'; if (H.Dp.atWar(me, t)) return '#c8443c'; if (H.Dp.friendly(me, t)) return '#4a86c8'; const c = G.C[me], o = G.C[t]; if (c.goals.indexOf(t) >= 0 || c.just[t] || (o && o.goals.indexOf(me) >= 0)) return '#d98a3a'; if (c.guar.indexOf(t) >= 0 || c.nap[t] > G.hour) return '#4fa3a0'; const op = H.Dp.opinion(me, t); return op > 25 ? '#8a9a8c' : op < -25 ? '#9a8474' : '#7c838c'; }
    if (MV.mode === 'sup') { const k = (p.infra - 1) / 4; return 'rgb(' + Math.round(92 + 125 * k) + ',' + Math.round(80 + 114 * k) + ',' + Math.round(70 + 52 * k) + ')'; }
    const f = Math.min(1, (p.civ + p.mil + p.dock) / 16); return 'rgb(' + Math.round(58 + 170 * f) + ',' + Math.round(68 + 86 * f) + ',' + Math.round(80 + 12 * f) + ')';
  }

  // ---------- Zeichnen ----------
  function baseRender() {
    const c = MV.cam, z = c.z;
    bPad = Math.round(U.clamp(Math.max(W, Hh) * 0.3, 120, 320));
    const w = W + bPad * 2, h = Hh + bPad * 2, pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (!bc) { bc = document.createElement('canvas'); bc.width = pw; bc.height = ph; bctx = bc.getContext('2d', { alpha: false }); }
    if (bc.width !== pw || bc.height !== ph) { bc.width = pw; bc.height = ph; }
    const g = bctx; bx = c.x; by = c.y; bz = z; bOk = true; bDay = Math.floor(H.G.hour / 24);
    const x0 = bx - w / 2 / z, x1 = bx + w / 2 / z, y0 = by - h / 2 / z, y1 = by + h / 2 / z;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#1d3a50'; g.fillRect(0, 0, pw, ph);
    g.setTransform(dpr * z, 0, 0, dpr * z, dpr * (w / 2 - bx * z), dpr * (h / 2 - by * z));
    g.lineJoin = 'round'; g.lineCap = 'round';
    const v = [x0, y0, x1, y1], m = 12 / z, vs = [x0 - m, y0 - m, x1 + m, y1 + m];
    // Meer: Gradnetz, Seezonen, Küstensaum
    g.strokeStyle = 'rgba(255,255,255,.035)'; g.lineWidth = 1 / z; g.stroke(gratPath);
    g.strokeStyle = 'rgba(190,220,240,.11)'; g.setLineDash([7 / z, 7 / z]); drawCh(g, seaCh, false, vs); g.setLineDash([]);
    g.strokeStyle = 'rgba(120,180,215,.10)'; g.lineWidth = 18 / z; drawCh(g, coastCh, false, vs);
    g.strokeStyle = 'rgba(150,205,235,.13)'; g.lineWidth = 9 / z; drawCh(g, coastCh, false, vs);
    // Land
    if (MV.mode === 'pol') {
      for (const t in fillCh) { g.fillStyle = col(t).fill; drawCh(g, fillCh[t], true, v); }
      for (const t in occCh) { const p = hatch(t); try { p.setTransform(new DOMMatrix().scaleSelf(1 / z)); } catch (e) { /* ältere Browser */ } g.fillStyle = p; drawCh(g, occCh[t], true, v); }
      for (const t in terrCh) { g.fillStyle = TERRTINT[t]; drawCh(g, terrCh[t], true, v); }
    } else {
      for (const e of modeCh) { g.fillStyle = e.cl; drawCh(g, e.ch, true, v); }
    }
    // Grenzen
    // Provinzgrenzen nur aus der Nähe, Regionsgrenzen ab mittlerem Zoom, Landesgrenzen immer
    if (z > 0.55) { g.strokeStyle = 'rgba(0,0,0,' + Math.min(0.2, (z - 0.55) * 0.3).toFixed(3) + ')'; g.lineWidth = 0.8 / z; drawCh(g, provCh, false, vs); }
    if (z > 0.12) { g.strokeStyle = 'rgba(0,0,0,' + Math.min(0.42, 0.12 + z * 0.22).toFixed(2) + ')'; g.lineWidth = Math.min(1.6, 0.9 + z * 0.4) / z; drawCh(g, stCh, false, vs); }
    g.strokeStyle = 'rgba(18,14,10,.9)'; g.lineWidth = Math.min(2.6, 1.3 + z * 0.9) / z; drawCh(g, ctyCh, false, vs);
    g.strokeStyle = 'rgba(16,30,42,.75)'; g.lineWidth = 1.1 / z; drawCh(g, coastCh, false, vs); drawCh(g, lakeCh, false, vs);
  }
  MV.zoomT = 0;
  MV.draw = function (now) {
    if (!cv || !H.G) return;
    const G = H.G, rt = H.rt, c = MV.cam, z = c.z;
    // Besitzwechsel höchstens viermal pro Sekunde einarbeiten
    if (builtMode !== MV.mode || ((rt.mapDirty || (MV.mode !== 'pol' && Math.floor(G.hour / 24) !== modeDay)) && now - lastBuild > 250)) { rebuild(); lastBuild = now; bOk = false; MV.dirty = true; }
    const anim = !UI.paused || MV.fx.length > 0;
    if (!MV.dirty && !anim) return;
    MV.dirty = false;
    const x0 = c.x - W / 2 / z, x1 = c.x + W / 2 / z, y0 = c.y - Hh / 2 / z, y1 = c.y + Hh / 2 / z;
    // Grundbild: gleicher Zoom -> nur verschieben; beim Zoomen kurz skaliert zeigen, danach scharf neu zeichnen
    if (bOk && MV.mode !== 'pol' && Math.floor(G.hour / 24) !== bDay) bOk = false;
    if (bOk) {
      const hwB = (W / 2 + bPad) / bz, hhB = (Hh / 2 + bPad) / bz, e = 0.5 / z;
      const covers = x0 >= bx - hwB - e && x1 <= bx + hwB + e && y0 >= by - hhB - e && y1 <= by + hhB + e;
      if (z !== bz) { const s = z / bz; if (!(now - MV.zoomT < 160 && s > 0.6 && s < 1.8)) bOk = false; else MV.dirty = true; }
      else if (!covers) bOk = false;
    }
    if (!bOk) baseRender();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const sc = z / bz;
    if (sc === 1) ctx.drawImage(bc, Math.round(dpr * ((bx - c.x) * z - bPad)), Math.round(dpr * ((by - c.y) * z - bPad)));
    else {
      ctx.fillStyle = '#1d3a50'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(bc, dpr * ((bx - c.x) * z + W / 2 - (W / 2 + bPad) * sc), dpr * ((by - c.y) * z + Hh / 2 - (Hh / 2 + bPad) * sc), bc.width * sc, bc.height * sc);
    }
    ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - c.x * z), dpr * (Hh / 2 - c.y * z));
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // Eroberungs-Aufblitzen
    for (let i = MV.fx.length - 1; i >= 0; i--) { const f = MV.fx[i], a = 1 - (now - f.t) / 900; if (a <= 0) { MV.fx.splice(i, 1); continue; } ctx.fillStyle = 'rgba(255,240,200,' + (a * 0.6).toFixed(3) + ')'; ctx.fill(provPath[f.p], 'evenodd'); }
    // Hervorhebungen
    if (MV.hover >= 0 && MV.hover !== UI.prov) { ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.4 / z; ctx.stroke(provPath[MV.hover]); }
    if (UI.prov >= 0) { ctx.fillStyle = 'rgba(255,236,170,.16)'; ctx.fill(provPath[UI.prov], 'evenodd'); ctx.strokeStyle = '#f2d27a'; ctx.lineWidth = 2.6 / z; ctx.stroke(provPath[UI.prov]); }
    drawPlans(z, x0, y0, x1, y1);

    // ---- Bildschirmraum ----
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const me = G.player, obs = !!G.opts.observer;
    // Ländernamen
    if ((MV.mode === 'pol' || MV.mode === 'dip') && z < 1.5) drawLabels(z);
    // Seezonennamen
    if (z > 0.3) { ctx.font = 'italic 11px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(190,215,232,.42)'; for (const s of M.SZ) { const x = sX(s.c[0]), y = sY(s.c[1]); if (x < -80 || x > W + 80 || y < -20 || y > Hh + 20) continue; ctx.fillText(s.name, x, y + 22); } }
    // Winzige Provinzen als Marker
    for (const i of tinyList) { const P = M.P[i], x = sX(P.s[0]), y = sY(P.s[1]); if (x < 0 || x > W || y < 0 || y > Hh || z < 0.2) continue; ctx.fillStyle = col(G.P[i].c).fill; ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.rect(x - 4.5, y - 4.5, 9, 9); ctx.fill(); ctx.stroke(); }
    // Provinzen im Bild (für Einheiten)
    const inView = [];
    for (let i = 0; i < M.NP; i++) { const P = M.P[i]; if (P.c[0] < x0 - 60 || P.c[0] > x1 + 60 || P.c[1] < y0 - 60 || P.c[1] > y1 + 60) continue; inView.push(i); }
    // Häfen und Versorgungszentren (kleine eckige Symbole)
    if (z >= 0.95) {
      const sz = z >= 1.6 ? 13 : 11;
      for (const i of inView) {
        const p = G.P[i]; if (!p.port && !p.hub) continue; if (!obs && !rt.vis[i] && p.o !== me) continue;
        const P = M.P[i]; let x = sX(P.s[0]) - sz - 7, y = sY(P.s[1]) - sz / 2;
        if (p.hub) { drawBadge(x, y, sz, 'hub', p.c); x -= sz + 2; }
        if (p.port) drawBadge(x, y, sz, 'port', p.c, p.port);
      }
    }
    // Städte: nur echte Orte, wichtige zuerst; Namen überlappen sich nicht
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const taken = [];
    const free = (x, y, w, h) => { for (const r of taken) if (x < r[0] + r[2] && x + w > r[0] && y < r[1] + r[3] && y + h > r[1]) return false; return true; };
    for (const t in G.C) { const c = G.C[t]; if (!c.on || c.cap === undefined || c.cap < 0) continue; const P = M.P[c.cap]; if (P.s[0] < x0 - 40 || P.s[0] > x1 + 40 || P.s[1] < y0 - 40 || P.s[1] > y1 + 40) continue; cityMark(c.cap, true, z, free, taken); }
    for (const i of cityOrd) {
      const P = M.P[i]; if (P.s[0] < x0 - 40 || P.s[0] > x1 + 40 || P.s[1] < y0 - 40 || P.s[1] > y1 + 40) continue;
      const o = G.C[G.P[i].o]; if (o && o.on && o.cap === i) continue;
      cityMark(i, false, z, free, taken);
    }
    drawUnits(now, inView, me, obs, z);
    const labs = drawPlanArrows(z);
    for (const l of labs) {
      ctx.font = '700 11px system-ui, sans-serif'; const tw = ctx.measureText(l.t).width;
      rr(l.x - tw / 2 - 7, l.y - 22, tw + 14, 17, 8); ctx.fillStyle = 'rgba(16,18,22,.88)'; ctx.fill(); ctx.strokeStyle = l.col; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = '#f4efe4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(l.t, l.x, l.y - 13.5);
    }
  };

  // ---------- Schlachtpläne ----------
  const mineOf = (t) => { const me = H.G.player; return t === me || H.Dp.friendly(me, t); };
  function foreignAdj(i) { for (const n of M.P[i].nb) if (!n.strait && !mineOf(H.G.P[n.id].c)) return true; return false; }
  // Provinzen, die für das aktuelle Werkzeug in Frage kommen (dezent hervorgehoben)
  MV.planElig = function () {
    const pl = UI.planning; if (!pl) return null;
    const key = pl.tool + '|' + H.rt.ctrlV + '|' + (pl.tool === 'gl' ? pl.a.plan.fr.join(',') : '');
    if (eligCache && eligCache.key === key) return eligCache;
    const G = H.G, set = new Set(), edge = new Path2D(), fill = new Path2D();
    if (pl.tool === 'fr') {
      for (let i = 0; i < M.NP; i++) {
        if (!mineOf(G.P[i].c) || !foreignAdj(i)) continue; set.add(i);
        for (const r of provRings[i]) if (r.length >= 6) trace(fill, r);
        for (const [a, o] of provArcs[i]) if (!mineOf(G.P[o].c)) arcLine(edge, M.arcs[a]);
      }
    } else {
      // Gegner an dieser Front (sonst alle Kriegsgegner und Nachbarn)
      const opp = new Set();
      for (const p of pl.a.plan.fr) for (const n of M.P[p].nb) { const c = G.P[n.id].c; if (!mineOf(c)) opp.add(c); }
      if (!opp.size) for (const t of H.Dp.enemies(G.player)) opp.add(t);
      for (let i = 0; i < M.NP; i++) { if (!opp.has(G.P[i].c)) continue; set.add(i); for (const r of provRings[i]) if (r.length >= 6) trace(fill, r); }
    }
    eligCache = { key, set, edge, fill };
    return eligCache;
  };
  // Gegner eines Plans: gewählte Grenze, Besitzer der Angriffsziele und Kriegsgegner an der Front
  MV.planOpp = function (pl) {
    const G = H.G, s = new Set(pl.vs || []);
    for (const g of pl.gl) s.add(G.P[g].c);
    for (const p of pl.fr) for (const n of M.P[p].nb) { const c = G.P[n.id].c; if (H.Dp.atWar(G.player, c)) s.add(c); }
    return s;
  };
  function frontPath(pl, pts) {
    const G = H.G, p = new Path2D(), opp = MV.planOpp(pl); let any = false;
    for (const i of pl.fr) for (const [a, o] of provArcs[i]) {
      const c = G.P[o].c; if (!(opp.size ? opp.has(c) : !mineOf(c))) continue;
      const A = M.arcs[a]; arcLine(p, A); any = true;
      if (pts) for (let k = 0; k < A.length; k += 6) pts.push([A[k], A[k + 1]]);
    }
    return any ? p : null;
  }
  function frontGeo(pl) {
    const key = pl.fr.join(',') + '|' + pl.gl.join(',') + '|' + (pl.vs || []).join(',') + '|' + H.rt.ctrlV + '|' + Math.floor(H.G.hour / 24);
    let e = fpCache.get(pl); if (e && e.key === key) return e;
    const pts = [], path = frontPath(pl, pts); let s = null;
    if (pl.gl.length) {
      const g = centroid(pl.gl);
      if (pts.length) { pts.sort((p, q) => Math.hypot(p[0] - g[0], p[1] - g[1]) - Math.hypot(q[0] - g[0], q[1] - g[1])); const k = Math.max(1, Math.ceil(pts.length * 0.25)); let x = 0, y = 0; for (let i = 0; i < k; i++) { x += pts[i][0]; y += pts[i][1]; } s = [x / k, y / k]; }
      else s = centroid(pl.fr);
      e = { key, path, s, g };
    } else e = { key, path, s: null, g: null };
    fpCache.set(pl, e); return e;
  }
  function drawPlans(z) {
    const G = H.G, c = G.C[G.player]; if (!c || G.opts.observer) return;
    const pl = UI.planning;
    if (pl) {
      const e = MV.planElig();
      if (pl.tool === 'fr') {
        ctx.fillStyle = 'rgba(255,246,214,.13)'; ctx.fill(e.fill, 'evenodd');
        ctx.strokeStyle = 'rgba(255,236,180,.55)'; ctx.lineWidth = 1.6 / z; ctx.setLineDash([5 / z, 4 / z]); ctx.stroke(e.edge); ctx.setLineDash([]);
      } else { ctx.fillStyle = 'rgba(255,90,70,.08)'; ctx.fill(e.fill, 'evenodd'); }
    }
    for (const a of c.armies) {
      const P = a.plan; if (!P || !P.fr.length) continue;
      const editing = pl && pl.a === a;
      if (!editing && a.order.t !== 'plan') continue;
      const col = MV.planCol(c, a);
      if (editing || UI.panel === 'army') { ctx.globalAlpha = editing ? 0.26 : 0.12; ctx.fillStyle = col; for (const i of P.fr) ctx.fill(provPath[i], 'evenodd'); ctx.globalAlpha = 1; }
      for (const i of P.gl) { ctx.globalAlpha = editing ? 0.22 : 0.12; ctx.fillStyle = '#ff5a46'; ctx.fill(provPath[i], 'evenodd'); ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(255,120,100,.8)'; ctx.lineWidth = 1.6 / z; ctx.setLineDash([6 / z, 4 / z]); ctx.stroke(provPath[i]); ctx.setLineDash([]); }
      const fp = frontGeo(P).path;
      if (fp) {
        ctx.strokeStyle = 'rgba(10,10,12,.7)'; ctx.lineWidth = (editing ? 8 : 6.5) / z; ctx.stroke(fp);
        ctx.strokeStyle = col; ctx.lineWidth = (editing ? 4.6 : 3.6) / z; ctx.stroke(fp);
      }
      // Provinzen ohne Feindberührung: Verteidigungslinie
      for (const i of P.fr) { if (foreignAdj(i)) continue; ctx.strokeStyle = col; ctx.lineWidth = 2.4 / z; ctx.setLineDash([7 / z, 5 / z]); ctx.stroke(provPath[i]); ctx.setLineDash([]); }
    }
  }
  function centroid(ids) { let x = 0, y = 0; for (const i of ids) { x += M.P[i].c[0]; y += M.P[i].c[1]; } return [x / ids.length, y / ids.length]; }
  function drawPlanArrows(z) {
    const G = H.G, c = G.C[G.player], labs = []; if (!c || G.opts.observer) return labs;
    for (const a of c.armies) {
      const P = a.plan; if (!P || !P.fr.length) continue;
      const editing = UI.planning && UI.planning.a === a;
      if (!editing && a.order.t !== 'plan') continue;
      const col = MV.planCol(c, a);
      let sx, sy;
      if (P.gl.length) {
        // Start an der Frontlinie, dort wo sie dem Ziel am nächsten ist
        const fg = frontGeo(P), g = fg.g, s = fg.s;
        let x0 = sX(s[0]), y0 = sY(s[1]); const x1 = sX(g[0]), y1 = sY(g[1]);
        let L = Math.hypot(x1 - x0, y1 - y0);
        if (L < 70 && L > 0.1) { const f = 70 / L; x0 = x1 - (x1 - x0) * f; y0 = y1 - (y1 - y0) * f; L = 70; }
        if (L > 24) {
          const mx = (x0 + x1) / 2 - (y1 - y0) * 0.14, my = (y0 + y1) / 2 + (x1 - x0) * 0.14;
          const an = Math.atan2(y1 - my, x1 - mx), hw = Math.min(28, 15 + L * 0.04), ex = x1 - Math.cos(an) * hw * 0.9, ey = y1 - Math.sin(an) * hw * 0.9;
          ctx.globalAlpha = P.exec ? 0.92 : 0.78;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.strokeStyle = 'rgba(10,10,12,.75)'; ctx.lineWidth = 14; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - Math.cos(an - 0.5) * hw, y1 - Math.sin(an - 0.5) * hw); ctx.lineTo(x1 - Math.cos(an + 0.5) * hw, y1 - Math.sin(an + 0.5) * hw); ctx.closePath();
          ctx.fillStyle = col; ctx.strokeStyle = 'rgba(10,10,12,.75)'; ctx.lineWidth = 2; ctx.fill(); ctx.stroke();
          ctx.globalAlpha = 1;
        }
        sx = x0; sy = y0;
      } else { const s = centroid(P.fr); sx = sX(s[0]); sy = sY(s[1]); }
      if (sx < -100 || sx > W + 100 || sy < -40 || sy > Hh + 40) continue;
      // Beschriftung: Armee und Planungsbonus (wird über den Einheiten gezeichnet)
      labs.push({ x: sx, y: sy, col, t: a.n + ' · ' + Math.round(P.pb * 100) + ' %' + (P.exec ? ' ▶' : '') });
    }
    return labs;
  }
  MV.planHit = function (x, y) { const h = MV.hit(x, y); return h.prov; };

  function drawArrow(pts, color, width, dash) {
    if (pts.length < 2) return;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash || []);
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); ctx.setLineDash([]);
    const a = pts[pts.length - 2], b = pts[pts.length - 1], an = Math.atan2(b[1] - a[1], b[0] - a[0]), s = 5 + width * 1.6;
    ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0] - Math.cos(an - 0.45) * s, b[1] - Math.sin(an - 0.45) * s); ctx.lineTo(b[0] - Math.cos(an + 0.45) * s, b[1] - Math.sin(an + 0.45) * s); ctx.closePath(); ctx.fill();
  }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r); ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r); ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r); ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath(); }

  // Städte nach Bedeutung sortiert (Füllprovinzen ohne Stadt bekommen keinen Punkt)
  let cityOrd = [];
  function cityMark(i, cap, z, free, taken) {
    const P = M.P[i];
    const need = cap || P.vp >= 20 ? 0.3 : P.vp >= 8 ? 0.55 : P.vp >= 4 ? 0.85 : P.vp >= 1 ? 1.25 : 1.9;
    if (z < need) return;
    const x = sX(P.s[0]), y = sY(P.s[1]);
    const big = cap || P.vp >= 10;
    if (!free(x - 5, y - 5, 10, 10)) return;
    ctx.fillStyle = cap ? '#fff3c4' : '#f4f1ea'; ctx.strokeStyle = '#161616'; ctx.lineWidth = 1.3;
    if (cap) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 2.4 : 5.6; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(x, y, P.vp >= 10 ? 3.2 : P.vp >= 1 ? 2.4 : 1.9, 0, 7); ctx.fill(); ctx.stroke(); }
    taken.push([x - 5, y - 5, 10, 10]);
    if (z < need * 1.25) return;
    ctx.font = (cap ? '700 ' : '600 ') + (big ? 12 : 11) + 'px system-ui, sans-serif';
    const w = ctx.measureText(P.name).width + 4, h = big ? 15 : 13;
    if (!free(x + 6, y - h / 2, w, h)) return;
    taken.push([x + 6, y - h / 2, w, h]);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,12,16,.8)'; ctx.strokeText(P.name, x + 7, y + 0.5); ctx.fillStyle = '#f7f3ea'; ctx.fillText(P.name, x + 7, y + 0.5);
  }
  // eckige Symbole: Hafen (Anker), Versorgungszentrum (Kiste), Flotte
  function glyph(kind, x, y, s) {
    ctx.beginPath();
    if (kind === 'port' || kind === 'fleet') {
      const cx = x + s / 2; ctx.arc(cx, y + s * 0.24, s * 0.09, 0, 7); ctx.moveTo(cx, y + s * 0.33); ctx.lineTo(cx, y + s * 0.82);
      ctx.moveTo(cx - s * 0.18, y + s * 0.45); ctx.lineTo(cx + s * 0.18, y + s * 0.45);
      ctx.moveTo(x + s * 0.2, y + s * 0.58); ctx.quadraticCurveTo(x + s * 0.22, y + s * 0.82, cx, y + s * 0.82); ctx.quadraticCurveTo(x + s * 0.78, y + s * 0.82, x + s * 0.8, y + s * 0.58);
    } else {
      ctx.rect(x + s * 0.22, y + s * 0.3, s * 0.56, s * 0.46); ctx.moveTo(x + s * 0.22, y + s * 0.3); ctx.lineTo(x + s * 0.5, y + s * 0.18); ctx.lineTo(x + s * 0.78, y + s * 0.3);
      ctx.moveTo(x + s * 0.5, y + s * 0.3); ctx.lineTo(x + s * 0.5, y + s * 0.76);
    }
    ctx.stroke();
  }
  function drawBadge(x, y, s, kind, tag, lvl) {
    ctx.fillStyle = 'rgba(16,22,30,.9)'; ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = tag ? col(tag).lite : '#9fc6e8'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
    ctx.strokeStyle = kind === 'hub' ? '#f0d48a' : '#cfe6f8'; ctx.lineWidth = 1.2; glyph(kind, x, y, s);
    if (lvl > 1) { ctx.fillStyle = '#cfe6f8'; for (let k = 0; k < lvl; k++) ctx.fillRect(x + 2 + k * 3, y + s - 2.5, 2, 1.5); }
  }
  function drawUnits(now, inView, me, obs, z) {
    const G = H.G, rt = H.rt, NP = M.NP;
    MV.counters.length = 0; MV.fmarks.length = 0; MV.bmarks.length = 0;
    const sel = UI.sel;
    // Marschwege der Auswahl
    if (sel.size) {
      const done = new Set();
      for (const id of sel) { const u = G.U[id]; if (!u || !u.path.length) continue; const key = u.loc + '>' + u.path.join(','); if (done.has(key)) continue; done.add(key); const pts = [nodePos(u.loc)].concat(u.path.map(nodePos)).map((p) => [sX(p[0]), sY(p[1])]); const atk = u.path.some((n) => n < NP && H.Dp.atWar(me, G.P[n].c)); drawArrow(pts, atk ? 'rgba(255,120,100,.95)' : 'rgba(255,225,140,.95)', 2.6, [7, 5]); }
    }
    const s = U.clamp(0.72 + (z - 0.5) * 0.45, 0.72, 1.12);
    const cw = 46 * s, ch = 25 * s;
    const pips = z < 0.42;
    const pulse = 0.5 + 0.5 * Math.sin(now / 220);
    // Herausgezoomt werden die Divisionen je Region (und Kontrolleur) gebündelt, damit sich die Marker nicht überdecken
    const agg = z < 1.5;
    const stacks = [];
    if (agg) {
      const by = new Map();
      for (const i of inView) {
        const l = rt.at[i]; if (!l.length) continue; if (!obs && !rt.vis[i]) continue;
        const key = M.P[i].st + '|' + G.P[i].c; let e = by.get(key);
        if (!e) by.set(key, (e = { x: 0, y: 0, n: 0, ids: [], i, best: 0 }));
        const P = M.P[i]; e.x += P.c[0] * l.length; e.y += P.c[1] * l.length; e.n += l.length; for (const id of l) e.ids.push(id);
        if (l.length > e.best) { e.best = l.length; e.i = i; }
      }
      for (const e of by.values()) stacks.push({ i: e.i, x: e.x / e.n, y: e.y / e.n, ids: e.ids });
    } else for (const i of inView) { const l = rt.at[i]; if (!l.length) continue; if (!obs && !rt.vis[i]) continue; stacks.push({ i, x: M.P[i].c[0], y: M.P[i].c[1], ids: l }); }
    for (const st of stacks) {
      const i = st.i, l = st.ids;
      const bx = sX(st.x), by = sY(st.y);
      const groups = new Map();
      for (let k = 0; k < l.length; k++) {
        const u = G.U[l[k]]; const mv = !agg && u.path.length ? u.path[0] : -1; const key = u.o + '|' + mv;
        let g = groups.get(key); if (!g) { g = { o: u.o, n: 0, org: 0, str: 0, ids: [], mv, t: 0, atk: false, pz: 0, mot: 0, sel: false, ret: false }; groups.set(key, g); }
        g.n++; g.org += u.org; g.str += u.str; g.ids.push(u.id);
        if (mv >= 0) { g.t = Math.max(g.t, u.need > 0 ? Math.min(1, u.mp / u.need) : 0); if (u.atk >= 0) g.atk = true; if (u.ret) g.ret = true; }
        else if (agg && u.atk >= 0) g.atk = true;
        const st = H.Mi.stats(u); if (st.pz > 0.3) g.pz++; else if (st.fuel > 0) g.mot++;
        if (sel.has(u.id)) g.sel = true;
      }
      const arr = [...groups.values()].sort((a, b) => rank(a.o, me) - rank(b.o, me) || (a.mv >= 0) - (b.mv >= 0));
      let stackN = 0;
      for (const g of arr) {
        let x = bx, y = by;
        const enemy = H.Dp.atWar(me, g.o), own = g.o === me;
        if (g.mv >= 0) {
          const np = nodePos(g.mv); const t = g.t * (g.atk ? 0.42 : 0.8);
          const tx = sX(np[0]), ty = sY(np[1]); x = bx + (tx - bx) * t; y = by + (ty - by) * t;
          if (!g.sel && !pips) drawArrow([[x, y], [bx + (tx - bx) * Math.min(1, t + 0.28), by + (ty - by) * Math.min(1, t + 0.28)]], g.atk ? 'rgba(255,90,70,.85)' : own ? 'rgba(160,230,160,.8)' : enemy ? 'rgba(255,150,130,.7)' : 'rgba(220,220,220,.6)', 2);
        } else { y -= stackN * (ch + 2) * (pips ? 0.35 : 1); stackN++; }
        if (pips) {
          const r = Math.min(6.5, 2.6 + g.n * 0.45); ctx.fillStyle = col(g.o).fill; ctx.strokeStyle = g.sel ? '#ffd76a' : enemy ? '#ff6a5e' : own ? '#fff' : '#111'; ctx.lineWidth = g.sel ? 2.2 : 1.3;
          ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
          MV.counters.push({ x: x - 9, y: y - 9, w: 18, h: 18, ids: g.ids, o: g.o, prov: i });
          continue;
        }
        const X = Math.round(x - cw / 2), Y = Math.round(y - ch / 2 - 13 * s);
        const cc = col(g.o);
        ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
        rr(X, Y, cw, ch, 3.5); ctx.fillStyle = cc.dark; ctx.fill();
        ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        ctx.lineWidth = g.sel ? 2.6 : 1.5; ctx.strokeStyle = g.sel ? '#ffd76a' : g.atk ? 'rgba(255,' + Math.round(80 + 90 * pulse) + ',70,1)' : enemy ? '#ef6258' : own ? '#f6f3ea' : H.Dp.friendly(me, g.o) ? '#8fc0ee' : '#0c0d10';
        ctx.stroke();
        // Flagge
        ctx.drawImage(UI.flagCanvas(g.o).cv, X + 3 * s, Y + 3 * s, 15 * s, 10 * s);
        // Truppengattung
        const ix = X + 3 * s, iy = Y + 14.5 * s, iw = 15 * s, ih = 7.5 * s;
        ctx.strokeStyle = '#f2efe6'; ctx.lineWidth = 1; ctx.strokeRect(ix + 0.5, iy + 0.5, iw - 1, ih - 1);
        ctx.beginPath();
        if (g.pz * 2 >= g.n) { ctx.ellipse(ix + iw / 2, iy + ih / 2, iw * 0.3, ih * 0.26, 0, 0, 7); }
        else { ctx.moveTo(ix + 1, iy + 1); ctx.lineTo(ix + iw - 1, iy + ih - 1); ctx.moveTo(ix + iw - 1, iy + 1); ctx.lineTo(ix + 1, iy + ih - 1); if (g.mot * 2 >= g.n) { ctx.moveTo(ix + iw * 0.5, iy + 1); ctx.lineTo(ix + iw * 0.5, iy + ih - 1); } }
        ctx.stroke();
        // Anzahl
        ctx.fillStyle = '#fff'; ctx.font = '700 ' + Math.round(13 * s) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(g.n, X + cw - 13 * s, Y + ch * 0.44);
        // Organisation / Stärke
        const bw = 22 * s, bx2 = X + cw - 24 * s;
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(bx2, Y + ch - 7.5 * s, bw, 2.4 * s); ctx.fillRect(bx2, Y + ch - 4.2 * s, bw, 2.4 * s);
        ctx.fillStyle = '#74d083'; ctx.fillRect(bx2, Y + ch - 7.5 * s, bw * g.org / g.n, 2.4 * s);
        ctx.fillStyle = '#eba94a'; ctx.fillRect(bx2, Y + ch - 4.2 * s, bw * g.str / g.n, 2.4 * s);
        if (g.ret) { ctx.fillStyle = '#ffd0c8'; ctx.font = '700 ' + Math.round(9 * s) + 'px system-ui'; ctx.fillText('↩', X + cw - 5 * s, Y + 6 * s); }
        MV.counters.push({ x: X, y: Y, w: cw, h: ch, ids: g.ids, o: g.o, prov: i });
      }
    }
    // Truppen auf See und Flotten
    for (let zi = 0; zi < M.NS; zi++) {
      const SZ = M.SZ[zi]; const x = sX(SZ.c[0]), y = sY(SZ.c[1]); if (x < -60 || x > W + 60 || y < -40 || y > Hh + 40) continue;
      const by = {}; let seen = obs;
      for (const f of rt.fleetAt[zi]) { if (H.N.inPort(f)) continue; (by[f.o] = by[f.o] || { n: 0, f: [], tr: 0 }).n += f.ships.length; by[f.o].f.push(f); if (f.o === me || H.Dp.friendly(me, f.o)) seen = true; }
      for (const id of rt.sea[zi]) { const u = G.U[id]; (by[u.o] = by[u.o] || { n: 0, f: [], tr: 0 }).tr++; if (u.o === me || H.Dp.friendly(me, u.o)) seen = true; }
      if (!seen) for (const p of SZ.coast) if (G.P[p].c === me) { seen = true; break; }
      if (!seen || z < 0.22) continue;
      let k = 0; const tags = Object.keys(by).sort((a, b) => rank(a, me) - rank(b, me));
      for (const t of tags) {
        const g = by[t]; const w2 = 50, h2 = 18; const X = Math.round(x - w2 / 2), Y = Math.round(y - h2 / 2 - k * (h2 + 3)); k++;
        const enemy = H.Dp.atWar(me, t), own = t === me; const selF = g.f.some((f) => f.id === UI.fleet);
        rr(X, Y, w2, h2, 2.5); ctx.fillStyle = col(t).dark; ctx.fill(); ctx.lineWidth = selF ? 2.4 : 1.4; ctx.strokeStyle = selF ? '#ffd76a' : enemy ? '#ef6258' : own ? '#f6f3ea' : '#6f8fb0'; ctx.stroke();
        ctx.drawImage(UI.flagCanvas(t).cv, X + 4, Y + 4, 15, 10);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2;
        if (g.n) glyph('fleet', X + 20, Y + 2, 14); else { ctx.beginPath(); ctx.moveTo(X + 22, Y + 13); ctx.lineTo(X + 27, Y + 5); ctx.lineTo(X + 32, Y + 13); ctx.closePath(); ctx.stroke(); }
        ctx.fillStyle = '#fff'; ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(g.n || g.tr, X + 42, Y + h2 / 2 + 0.5);
        if (g.f.length) MV.fmarks.push({ x: X, y: Y, w: w2, h: h2, o: t, ids: g.f.map((f) => f.id) });
      }
    }
    // Eigene Flotten im Hafen
    if (z > 0.35) for (const f of G.F) { if (f.o !== me || !H.N.inPort(f)) continue; const P = M.P[f.base]; const x = sX(P.s[0]) - 16, y = sY(P.s[1]) + 9; if (x < -30 || x > W + 30 || y < -30 || y > Hh + 30) continue; const selF = f.id === UI.fleet; rr(x - 11, y - 8, 32, 16, 2); ctx.fillStyle = 'rgba(20,34,48,.92)'; ctx.fill(); ctx.strokeStyle = selF ? '#ffd76a' : '#9fc6e8'; ctx.lineWidth = selF ? 2.2 : 1.2; ctx.stroke(); ctx.strokeStyle = '#dcecf8'; ctx.lineWidth = 1.1; glyph('fleet', x - 10, y - 7, 14); ctx.fillStyle = '#dcecf8'; ctx.font = '700 10px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(f.ships.length, x + 12, y + 0.5); MV.fmarks.push({ x: x - 11, y: y - 8, w: 32, h: 16, o: me, ids: [f.id] }); }
    // Gefechte
    for (const key in G.battles) {
      const b = G.battles[key]; if (!obs && !rt.vis[b.p]) continue;
      const tp = M.P[b.p].c; let fp = tp; for (const id of b.ids) { const u = G.U[id]; if (u) { fp = nodePos(u.loc); break; } }
      const x = sX((tp[0] + fp[0]) / 2), y = sY((tp[1] + fp[1]) / 2); if (x < -20 || x > W + 20 || y < -20 || y > Hh + 20) continue;
      const r = (z < 0.42 ? 7 : 11) + pulse * 1.5;
      ctx.beginPath(); ctx.arc(x, y, r + 3, 0, 7); ctx.fillStyle = 'rgba(255,90,40,' + (0.18 + 0.2 * pulse).toFixed(2) + ')'; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = '#3a1512'; ctx.fill();
      const mine = b.a === me || H.Dp.friendly(me, b.a);
      ctx.lineWidth = 3; ctx.strokeStyle = mine ? '#d6574e' : '#62c26f'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
      ctx.strokeStyle = mine ? '#62c26f' : '#d6574e'; ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * b.prog); ctx.stroke();
      ctx.strokeStyle = '#ffe6c8'; ctx.lineWidth = 1.6; ctx.beginPath(); const q = r * 0.42; ctx.moveTo(x - q, y - q); ctx.lineTo(x + q, y + q); ctx.moveTo(x + q, y - q); ctx.lineTo(x - q, y + q); ctx.stroke();
      MV.bmarks.push({ x: x - r - 4, y: y - r - 4, w: r * 2 + 8, h: r * 2 + 8, p: b.p });
    }
  }
  function rank(o, me) { return o === me ? 0 : H.Dp.friendly(me, o) ? 1 : H.Dp.atWar(me, o) ? 3 : 2; }

  // ---------- Treffererkennung ----------
  function pipRing(c, x, y) { let inside = false; for (let i = 0, j = c.length - 2; i < c.length; j = i, i += 2) { const xi = c[i], yi = c[i + 1], xj = c[j], yj = c[j + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; } return inside; }
  MV.hit = function (sx, sy) {
    const c = MV.cam, wx = c.x + (sx - W / 2) / c.z, wy = c.y + (sy - Hh / 2) / c.z;
    for (let i = 0; i < M.NP; i++) { const b = M.P[i].bb; if (wx < b[0] || wx > b[2] || wy < b[1] || wy > b[3]) continue; let ins = false; for (const r of provRings[i]) if (pipRing(r, wx, wy)) ins = !ins; if (ins) return { prov: i, sea: -1 }; }
    for (const i of tinyList) { const P = M.P[i]; if (Math.hypot(P.s[0] - wx, P.s[1] - wy) * c.z < 14) return { prov: i, sea: -1 }; }
    let bd = 1e18, bz = -1; for (const a of M.anchors) { let dx = Math.abs(a[0] - wx); if (dx > M.W / 2) dx = M.W - dx; const d = dx * dx + (a[1] - wy) * (a[1] - wy); if (d < bd) { bd = d; bz = a[2]; } }
    return { prov: -1, sea: bz };
  };
  const inR = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

  function tap(x, y, o) {
    const G = H.G; if (!G || !UI.started || UI.modalOpen) return;
    const me = G.player;
    if (UI.planning) { if (!o.right) { const p = MV.hit(x, y).prov; if (p >= 0) UI.planToggle(p); } return; }
    if (!UI.pick) {
      for (let i = MV.counters.length - 1; i >= 0; i--) { const c = MV.counters[i]; if (!inR(c, x, y)) continue; if (c.o === me && !o.right) { UI.select(c.ids, o.shift || o.long); return; } if (c.o !== me && !UI.sel.size) { UI.showProv(c.prov); return; } break; }
      for (let i = MV.fmarks.length - 1; i >= 0; i--) { const f = MV.fmarks[i]; if (!inR(f, x, y) || f.o !== me || o.right) continue; const k = f.ids.indexOf(UI.fleet); UI.sel.clear(); UI.fleet = f.ids[(k + 1) % f.ids.length]; UI.renderSel(); MV.dirty = true; H.A.sfx('select'); return; }
      for (const b of MV.bmarks) if (inR(b, x, y) && !o.right) { UI.showBattle(b.p); return; }
    }
    const hit = MV.hit(x, y);
    if (UI.pick) {
      const pk = UI.pick;
      if (pk.opt.sea ? hit.sea >= 0 : hit.prov >= 0) { UI.endPick(); pk.cb(pk.opt.sea ? hit.sea : hit.prov); UI.refresh(true); }
      else UI.toast(pk.opt.sea ? 'Bitte eine Seezone wählen' : 'Bitte eine Provinz wählen', 'err');
      return;
    }
    const us = UI.selUnits();
    const doMove = MV.touch ? !o.long : !!o.right;
    if (us.length) {
      if (doMove) { if (hit.prov >= 0) MV.orderMove(us, hit.prov); else UI.toast('Divisionen brauchen ein Ziel an Land', 'err'); return; }
      if (hit.prov >= 0) UI.showProv(hit.prov); else if (!MV.touch) UI.deselect();
      return;
    }
    if (UI.fleet) {
      const f = G.F.find((q) => q.id === UI.fleet);
      if (doMove && f) { if (hit.sea >= 0) { if (H.N.order(f, hit.sea, f.mis === 'port' ? 'patrol' : f.mis)) { f.auto = false; H.A.sfx('order'); UI.toast(f.n + ' läuft aus: ' + M.SZ[hit.sea].name, 'navy'); } else UI.toast('Kein Seeweg dorthin', 'err'); } else UI.toast('Flotten brauchen eine Seezone', 'err'); return; }
      if (hit.prov < 0 && !MV.touch) UI.deselect();
    }
    if (hit.prov >= 0) { if (hit.prov !== UI.prov) H.A.sfx('tap'); UI.showProv(hit.prov); } else if (UI.prov >= 0) { UI.prov = -1; UI.renderProv(); MV.dirty = true; }
  }
  MV.orderMove = function (us, pid) {
    const G = H.G; let ok = 0;
    for (const u of us) if (H.Mi.order(u, pid)) { ok++; u.man = G.hour + 72; }
    if (ok) { H.A.sfx(H.Dp.atWar(G.player, G.P[pid].c) ? 'attack' : 'move'); MV.fx.push({ p: pid, t: performance.now() - 450 }); }
    else UI.toast('Kein Weg nach ' + M.P[pid].name, 'err');
    MV.dirty = true; UI.renderSel();
  };

  // ---------- Eingabe ----------
  function bindInput() {
    const ptr = new Map(); let drag = null, pinch = null, moved = false, longT = 0, longFired = false, downAt = 0, paint = null;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.addEventListener('pointerdown', (e) => {
      H.A.unlock(); try { cv.setPointerCapture(e.pointerId); } catch (er) { /* egal */ }
      const p = pos(e); ptr.set(e.pointerId, p); MV.touch = e.pointerType !== 'mouse';
      paint = null;
      if (ptr.size === 1 && UI.planning && e.button === 0) {
        // im Planungsmodus malt Ziehen über passende Provinzen die Front
        const pid = MV.hit(p.x, p.y).prov;
        if (pid >= 0 && UI.planCan(pid)) paint = { add: !UI.planHas(pid), last: -1, start: pid, x: p.x, y: p.y, moved: false };
      }
      if (ptr.size === 1) {
        drag = { x: p.x, y: p.y, cx: MV.cam.x, cy: MV.cam.y, btn: e.button, shift: e.shiftKey }; moved = false; longFired = false; downAt = performance.now();
        clearTimeout(longT); if (MV.touch && !UI.planning) longT = setTimeout(() => { if (!moved && ptr.size === 1) { longFired = true; tap(p.x, p.y, { long: true }); } }, 520);
      } else if (ptr.size === 2) {
        clearTimeout(longT); moved = true; paint = null; const [a, b] = [...ptr.values()]; const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: MV.cam.z, wx: MV.cam.x + (mx - W / 2) / MV.cam.z, wy: MV.cam.y + (my - Hh / 2) / MV.cam.z };
      }
    });
    cv.addEventListener('pointermove', (e) => {
      const p = pos(e);
      if (!ptr.has(e.pointerId)) { if (e.pointerType === 'mouse' && UI.started) { const h = MV.hit(p.x, p.y).prov; if (h !== MV.hover) { MV.hover = h; MV.dirty = true; } } return; }
      ptr.set(e.pointerId, p);
      if (paint && ptr.size === 1) {
        if (!paint.moved && Math.hypot(p.x - paint.x, p.y - paint.y) > (MV.touch ? 9 : 5)) { paint.moved = true; moved = true; UI.planSet(paint.start, paint.add); paint.last = paint.start; }
        if (paint.moved) { const pid = MV.hit(p.x, p.y).prov; if (pid >= 0 && pid !== paint.last && UI.planCan(pid)) { UI.planSet(pid, paint.add); paint.last = pid; } }
        return;
      }
      if (pinch && ptr.size >= 2) {
        const [a, b] = [...ptr.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        const c = MV.cam; c.z = U.clamp(pinch.z * d / pinch.d, MV.zMin(), 3.4); c.x = pinch.wx - (mx - W / 2) / c.z; c.y = pinch.wy - (my - Hh / 2) / c.z; clampCam(); MV.zoomT = performance.now(); MV.dirty = true;
      } else if (drag && ptr.size === 1) {
        const dx = p.x - drag.x, dy = p.y - drag.y;
        if (!moved && Math.hypot(dx, dy) > (MV.touch ? 9 : 5)) { moved = true; clearTimeout(longT); cv.classList.add('drag'); }
        if (moved) { MV.cam.x = drag.cx - dx / MV.cam.z; MV.cam.y = drag.cy - dy / MV.cam.z; clampCam(); MV.dirty = true; }
      }
    });
    const up = (e) => {
      const p = ptr.get(e.pointerId) || pos(e); ptr.delete(e.pointerId); clearTimeout(longT); cv.classList.remove('drag');
      if (ptr.size === 0) { if (drag && !moved && !longFired && e.type === 'pointerup' && performance.now() - downAt < 700) tap(p.x, p.y, { right: drag.btn === 2, shift: drag.shift }); drag = null; pinch = null; paint = null; }
      else if (ptr.size === 1) { pinch = null; const q = [...ptr.values()][0]; drag = { x: q.x, y: q.y, cx: MV.cam.x, cy: MV.cam.y, btn: 0 }; moved = true; }
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', () => { if (MV.hover >= 0) { MV.hover = -1; MV.dirty = true; } });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); const p = pos(e); MV.zoomAt(p.x, p.y, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016))); }, { passive: false });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('gesturestart', (e) => e.preventDefault());
  }
  MV.size = () => ({ w: W, h: Hh });

  // ---------- Kartenwerkzeuge ----------
  UI.act.zoom = (d) => MV.zoomAt(W / 2, Hh / 2, +d.d > 0 ? 1.5 : 1 / 1.5);
  UI.act.gohome = () => { const c = UI.me(); if (c) MV.goProv(c.cap, Math.max(MV.cam.z, 0.9)); };
  UI.act.mapmode = (d, el) => {
    const old = document.getElementById('mapmodes'); if (old) { old.remove(); return; }
    const box = document.createElement('div'); box.id = 'mapmodes';
    box.innerHTML = MV.MODES.map((m) => '<button data-a="setmode" data-m="' + m[0] + '" class="' + (MV.mode === m[0] ? 'on' : '') + '">' + m[1] + '</button>').join('');
    el.parentNode.appendChild(box);
  };
  UI.act.setmode = (d) => { MV.setMode(d.m); const o = document.getElementById('mapmodes'); if (o) o.remove(); };

  // ---------- Gefechtsübersicht ----------
  UI.showBattle = function (pid) {
    const G = H.G, b = G.battles[pid]; if (!b) return;
    const P = M.P[pid], esc = U.esc;
    const row = (u) => '<div class="urow"><span>' + UI.flag(u.o, 12) + '</span><span class="nm">' + esc(u.n) + '</span><span class="bars">' + UI.bar(u.org, 'g thin') + UI.bar(u.str, 'y thin') + '</span></div>';
    const atk = b.ids.map((id) => G.U[id]).filter(Boolean), def = H.rt.at[pid].map((id) => G.U[id]).filter((u) => !u.ret && H.Dp.atWar(u.o, b.a));
    const g = G.P[pid];
    UI.dialog('Schlacht um ' + P.name, '<p class="dim sm">' + D.TERR[P.terr].n + (D.TERR[P.terr].atk ? ' (Angriff ' + U.sgnPct(D.TERR[P.terr].atk) + ')' : '') + (g.fort ? ' · Festung Stufe ' + g.fort : '') + ' · seit ' + Math.round((G.hour - b.t0) / 24) + ' Tagen</p>' +
      '<div class="row sm"><span class="g">Angreifer</span><span>Verteidiger</span></div><div class="bar tall r"><i style="width:' + (b.prog * 100).toFixed(0) + '%;background:linear-gradient(90deg,#3d8a4a,#6fc27a)"></i></div>' +
      '<div class="grid2" style="margin-top:10px;align-items:start"><div><h3>' + atk.length + ' Angreifer</h3>' + atk.slice(0, 14).map(row).join('') + '</div><div><h3>' + def.length + ' Verteidiger</h3>' + def.slice(0, 14).map(row).join('') + '</div></div>');
  };
})();
