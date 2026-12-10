// Hearts of Copper – feine Provinzen
// 1) Regionen aus build.js bereinigen: Exklaven an die Nachbarregion, sehr kleine Regionen zusammenlegen
//    (historisch wichtige Gebiete bleiben unangetastet).
// 2) Gleichmäßig verteilte Provinzkeime: zuerst echte Städte (eigene Liste), dann Füllpunkte, damit
//    überall ungefähr gleich große Provinzen entstehen (dichter, wo viele Städte liegen).
// 3) Voronoi-Zellen mit natürlichen Kanten an den Regionsgrenzen zuschneiden.
// Aufruf: node fine.js <states.js> <Städteordner mit *.tsv> <admin1_pip.json> <Arbeitsordner> <Ausgabe map.js>
// NODE_PATH muss d3-delaunay, topojson-client und mapshaper enthalten.
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const topojson = require('topojson-client');
const { Delaunay } = require('d3-delaunay');
const S = require('./seeds.js');

const [, , STATES, CITYDIR, PIPTOPO, WORK, OUT] = process.argv;
const warn = (...a) => console.log('WARN', ...a);
fs.mkdirSync(WORK, { recursive: true });

// Provinzgröße: Abstand der Keime in km (aus der Städtedichte, geglättet)
const RMIN = +(process.env.RMIN || 40), RMAX = +(process.env.RMAX || 190);

// ---------- Projektion (wie build.js) ----------
const W = 16384, LAT_N = 78, LAT_S = -56, RAD = Math.PI / 180;
const mill = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD));
const M_TOP = mill(LAT_N), K = W / (2 * Math.PI);
const proj = (lon, lat) => [(lon + 180) / 360 * W, (M_TOP - mill(Math.max(LAT_S, Math.min(LAT_N, lat)))) * K];
const unproj = (x, y) => [x / W * 360 - 180, 2.5 * (Math.atan(Math.exp(0.8 * (M_TOP - y / K))) - Math.PI / 4) / RAD];
const hav = (lon1, lat1, lon2, lat2) => {
  const dla = (lat2 - lat1) * RAD, dlo = (lon2 - lon1) * RAD;
  const a = Math.sin(dla / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(dlo / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
};
// Maßstab (km je Pixel) in x- und y-Richtung
const scaleAt = (y) => { const lat = unproj(0, y)[1] * RAD; return [6371 / K * Math.cos(lat), 6371 / K * Math.cos(0.8 * lat)]; };
const kmPerPx2 = (y) => { const s = scaleAt(y); return s[0] * s[1]; };
const kmDist = (ax, ay, bx, by) => { const s = scaleAt((ay + by) / 2); let dx = Math.abs(ax - bx); if (dx > W / 2) dx = W - dx; return Math.hypot(dx * s[0], (ay - by) * s[1]); };
const pip = (pts, x, y) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const areaXY = (pts) => { let s = 0; for (let i = 0, n = pts.length; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const bboxOf = (pts) => { const b = [1e9, 1e9, -1e9, -1e9]; for (const p of pts) { if (p[0] < b[0]) b[0] = p[0]; if (p[1] < b[1]) b[1] = p[1]; if (p[0] > b[2]) b[2] = p[0]; if (p[1] > b[3]) b[3] = p[1]; } return b; };
const inBB = (b, x, y, m) => x >= b[0] - (m || 0) && x <= b[2] + (m || 0) && y >= b[1] - (m || 0) && y <= b[3] + (m || 0);
const distSeg = (px, py, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1]; const l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - a[0]) * dx + (py - a[1]) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
};
// deterministischer Zufall
let seedR = 1234567;
const rnd = () => { seedR = (seedR + 0x6d2b79f5) | 0; let t = Math.imul(seedR ^ (seedR >>> 15), seedR | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---------- Regionen (Ausgabe von build.js) laden ----------
const loadMapData = (file) => { const src = fs.readFileSync(file, 'utf8'); const i = src.indexOf('HOC.MAPDATA='); return JSON.parse(src.slice(i + 12, src.lastIndexOf(';'))); };
const md = loadMapData(STATES);
const sArcs = md.arcs.map((a) => { const o = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; o.push([x, y]); } return o; });
const sArcLen = sArcs.map((a) => { let l = 0; for (let i = 1; i < a.length; i++) l += Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]); return l; });
const sArcPts = (r) => (r >= 0 ? sArcs[r] : sArcs[~r].slice().reverse());
const sRingXY = (ring) => { const out = []; for (const r of ring) { const a = sArcPts(r); for (let i = out.length ? 1 : 0; i < a.length; i++) out.push(a[i]); } return out; };
const states = md.prov.map((p, i) => {
  const rings = p.r.map((ref) => ({ ref, xy: sRingXY(ref) })).filter((r) => r.xy.length >= 3);
  const info = rings.map((r) => ({ ...r, bb: bboxOf(r.xy), a: Math.abs(areaXY(r.xy)) }));
  const parent = info.map((x, k) => {
    let best = -1, ba = 1e18;
    for (let j = 0; j < info.length; j++) {
      if (j === k || info[j].a <= x.a || info[j].a >= ba) continue;
      const q = x.xy[0], q2 = x.xy[x.xy.length >> 1];
      if (!inBB(info[j].bb, q[0], q[1])) continue;
      if (pip(info[j].xy, q[0], q[1]) && pip(info[j].xy, q2[0], q2[1])) { best = j; ba = info[j].a; }
    }
    return best;
  });
  const depth = info.map((_, k) => { let d = 0, j = parent[k]; while (j >= 0 && d < 8) { d++; j = parent[j]; } return d; });
  const polys = []; const idx = new Map();
  info.forEach((x, k) => { if (depth[k] % 2 === 0) { idx.set(k, polys.length); polys.push({ rings: [x.xy], outerRef: x.ref, a: x.a, bb: x.bb, owner: i }); } });
  info.forEach((x, k) => { if (depth[k] % 2 === 1 && idx.has(parent[k])) polys[idx.get(parent[k])].rings.push(x.xy); });
  return { i, n: p.n, o: p.o, k: p.k, g: p.g, v: p.v, t: p.t, s: p.s, polys, bb: p.b };
});
const stateByName = new Map(states.map((s) => [s.n, s]));
console.log('Regionen geladen:', states.length);

// ---------- Historisch festgelegte Regionen ----------
const GAME = {};
try { const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, '../../js/data/countries.js'), 'utf8'))(win); Object.assign(GAME, win.HOC.D); } catch (e) { warn('countries.js nicht geladen:', e.message); }
const SPECIAL = new Set([
  'Sudetenland', 'Troppau', 'Znaim', 'Prag', 'Brünn', 'Pressburg', 'Neuhäusel', 'Losonz', 'Kaschau', 'Uschhorod', 'Memel', 'Klausenburg', 'Wiborg',
  'Kischinau', 'Akkerman', 'Czernowitz', 'Hanoi', 'Saigon', 'Hué', 'Phnom Penh', 'Vientiane', 'Danzig', 'Wilna',
]);
for (const l of Object.values(GAME.CLAIMS || {})) for (const n of l) SPECIAL.add(n);
for (const n of GAME.REICH1914 || []) SPECIAL.add(n);
for (const n of GAME.SPN_PROV || []) SPECIAL.add(n);
// Hauptstädte und im Spiel benutzte Regionen nicht wegfallen lassen
const KEEP = new Set(SPECIAL);
for (const d of Object.values(GAME.C || {})) if (d.cap) KEEP.add(d.cap);
for (const n of SPECIAL) if (!stateByName.has(n)) warn('Sonderregion unbekannt', n);

// ---------- 1) Regionen bereinigen ----------
// Gemeinsame Grenzlänge zwischen Polygon und Nachbarregionen
const abOf = md.ab;
const sharedOf = (poly) => { const m = new Map(); for (const r of poly.outerRef) { const a = r >= 0 ? r : ~r; const k = abOf[a]; if (!k || k[1] < 0) continue; const other = k[0] === poly.owner ? k[1] : k[0]; if (other === poly.owner) continue; m.set(other, (m.get(other) || 0) + sArcLen[a]); } return m; };
const regOf = states.map((s) => s.i); // Zielregion je alter Region (nach dem Zusammenlegen)
const rootOf = (i) => { while (regOf[i] !== i) i = regOf[i]; return i; };
// a) Exklaven (Landstücke, die nicht am Hauptteil hängen) an die Nachbarregion mit der längsten Grenze geben
let nExcl = 0;
for (const st of states) {
  if (st.polys.length < 2 || SPECIAL.has(st.n)) continue;
  let main = st.polys.find((p) => pip(p.rings[0], st.s[0], st.s[1]));
  if (!main) main = st.polys.reduce((a, b) => (b.a > a.a ? b : a));
  for (const p of st.polys) {
    if (p === main) continue;
    const sh = sharedOf(p); let best = -1, bl = 0;
    for (const [o, l] of sh) { const O = states[o]; if (O.o !== st.o || O.k !== st.k || SPECIAL.has(O.n)) continue; if (l > bl) { bl = l; best = o; } }
    if (best >= 0) { p.moveTo = best; nExcl++; }
  }
}
for (const st of states) for (const p of st.polys.slice()) if (p.moveTo !== undefined) { st.polys.splice(st.polys.indexOf(p), 1); states[p.moveTo].polys.push(p); }
console.log('Exklaven umgehängt:', nExcl);
// b) Flächen
const polyKm = (p) => { let a = p.a; for (let h = 1; h < p.rings.length; h++) a -= Math.abs(areaXY(p.rings[h])); return a * kmPerPx2((p.bb[1] + p.bb[3]) / 2); };
for (const st of states) st.km = st.polys.reduce((a, p) => a + polyKm(p), 0);
// c) sehr kleine Regionen mit dem Nachbarn (gleicher Besitzer, gleicher Kernstatus) zusammenlegen
const byOwner = {};
for (const st of states) if (st.km > 0) (byOwner[st.o + '|' + st.k] = byOwner[st.o + '|' + st.k] || []).push(st);
let nMerge = 0;
for (const list of Object.values(byOwner)) {
  if (list.length < 2) continue;
  const med = list.map((s) => s.km).sort((a, b) => a - b)[list.length >> 1];
  const small = list.filter((s) => !KEEP.has(s.n) && s.km < Math.min(0.3 * med, 12000)).sort((a, b) => a.km - b.km);
  for (const st of small) {
    const sh = new Map();
    for (const p of st.polys) for (const [o, l] of sharedOf(p)) { const r = rootOf(o); if (r === st.i) continue; sh.set(r, (sh.get(r) || 0) + l); }
    let best = -1, bl = 0;
    for (const [o, l] of sh) { const O = states[o]; if (O.o !== st.o || O.k !== st.k || SPECIAL.has(O.n)) continue; if (l > bl) { bl = l; best = o; } }
    if (best < 0) continue;
    regOf[st.i] = best; states[best].km += st.km; nMerge++;
  }
}
console.log('Kleine Regionen zusammengelegt:', nMerge);
// endgültige Regionen
const regions = [];
const regIdx = new Map();
for (const st of states) {
  if (!st.polys.length) continue;
  const r = rootOf(st.i);
  if (!regIdx.has(r)) { const R = states[r]; regIdx.set(r, regions.length); regions.push({ id: regions.length, n: R.n, o: R.o, k: R.k, g: R.g, t: R.t, main: r, polys: [], special: SPECIAL.has(R.n) }); }
  for (const p of st.polys) regions[regIdx.get(r)].polys.push(p);
}
for (const R of regions) { R.bb = [1e9, 1e9, -1e9, -1e9]; for (const p of R.polys) R.bb = [Math.min(R.bb[0], p.bb[0]), Math.min(R.bb[1], p.bb[1]), Math.max(R.bb[2], p.bb[2]), Math.max(R.bb[3], p.bb[3])]; }
console.log('Regionen nach Bereinigung:', regions.length);
// Raumindex für Regionen
const RB = 64; const rGrid = new Map();
for (const R of regions) for (const p of R.polys) for (let gx = Math.floor(p.bb[0] / RB); gx <= Math.floor(p.bb[2] / RB); gx++) for (let gy = Math.floor(p.bb[1] / RB); gy <= Math.floor(p.bb[3] / RB); gy++) { const k = gx + ',' + gy; if (!rGrid.has(k)) rGrid.set(k, []); rGrid.get(k).push(p); }
const polyAt = (x, y) => { for (const p of rGrid.get(Math.floor(x / RB) + ',' + Math.floor(y / RB)) || []) { if (!inBB(p.bb, x, y)) continue; if (pip(p.rings[0], x, y) && !p.rings.slice(1).some((h) => pip(h, x, y))) return p; } return null; };
const regionOfPoly = (p) => regions[p.reg] || null;
const regionAt = (x, y, margin) => {
  const p = polyAt(x, y); if (p) return regionOfPoly(p);
  if (!margin) return null;
  let bd = margin, br = null;
  for (let gx = Math.floor((x - margin) / RB); gx <= Math.floor((x + margin) / RB); gx++) for (let gy = Math.floor((y - margin) / RB); gy <= Math.floor((y + margin) / RB); gy++) for (const q of rGrid.get(gx + ',' + gy) || []) {
    if (!inBB(q.bb, x, y, margin)) continue; const r = q.rings[0];
    for (let i = 0; i < r.length; i++) { const d = distSeg(x, y, r[i], r[(i + 1) % r.length]); if (d < bd) { bd = d; br = regionOfPoly(q); } }
  }
  return br;
};
// Polygone tragen ab jetzt ihre Endregion
for (const R of regions) for (const p of R.polys) p.reg = R.id;

// ---------- Seen, die in den feinen Verwaltungsdaten fehlen ----------
const LAKES = {
  Peipus: [[27.25, 59.02], [27.72, 58.99], [27.83, 58.86], [27.84, 58.74], [27.71, 58.56], [27.76, 58.4], [27.68, 58.26], [27.83, 58.12], [28.05, 58.05], [28.2, 57.92], [28.16, 57.79], [27.97, 57.77], [27.83, 57.86], [27.63, 58.05], [27.52, 58.18], [27.44, 58.32], [27.3, 58.41], [27.19, 58.55], [27.04, 58.68], [26.97, 58.85], [27.05, 58.97]],
  Onega: [[35.25, 62.85], [35.55, 62.62], [35.62, 62.32], [36.05, 62.25], [36.15, 61.95], [36.4, 61.6], [36.38, 61.22], [35.9, 60.95], [35.3, 60.98], [35.08, 61.15], [34.8, 61.45], [34.6, 61.8], [34.4, 62.1], [34.52, 62.35], [34.9, 62.42], [35.02, 62.66]],
  Ilmensee: [[31.0, 58.3], [31.2, 58.45], [31.55, 58.41], [31.72, 58.25], [31.5, 58.1], [31.15, 58.15]],
};

// ---------- Moderne Länder zum Prüfen der Städte ----------
const pipTopo = JSON.parse(fs.readFileSync(PIPTOPO, 'utf8'));
const adm = topojson.feature(pipTopo, Object.values(pipTopo.objects)[0]).features.map((f) => {
  const g = f.geometry; const polys = !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const all = []; for (const p of polys) for (const q of p[0]) all.push(q);
  return { admin: f.properties.admin, polys, bb: bboxOf(all.length ? all : [[0, 0]]) };
});
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
const CALIAS = {
  northmacedonia: ['Macedonia'], serbia: ['Republic of Serbia'], tanzania: ['United Republic of Tanzania'], cotedivoire: ['Ivory Coast'],
  czechia: ['Czech Republic'], unitedstates: ['United States of America'], usa: ['United States of America'], uk: ['United Kingdom'],
  hongkong: ['Hong Kong S.A.R.'], macau: ['Macau S.A.R'], macao: ['Macau S.A.R'], timorleste: ['East Timor'], guineabissau: ['Guinea Bissau'],
  palestine: ['West Bank', 'Gaza Strip', 'Israel'], israel: ['Israel', 'West Bank', 'Gaza Strip'], southsudan: ['S. Sudan'], cyprus: ['Cyprus', 'Northern Cyprus'],
  somalia: ['Somalia', 'Somaliland'], bahamas: ['The Bahamas'], congo: ['Republic of the Congo'], republicofthecongo: ['Republic of the Congo'],
  eswatini: ['Swaziland'], swaziland: ['Swaziland'], aland: ['Aland', 'Finland'], burma: ['Myanmar'],
  ukraine: ['Ukraine', 'Russia'], finland: ['Finland', 'Russia', 'Aland'], russia: ['Russia', 'Ukraine', 'Kazakhstan', 'Finland'], kazakhstan: ['Kazakhstan', 'Russia'],
};
const admNames = new Map(); for (const a of adm) admNames.set(norm(a.admin), a.admin);
const admOf = (lon, lat) => { for (const a of adm) { if (!inBB(a.bb, lon, lat)) continue; for (const p of a.polys) if (pip(p[0], lon, lat) && !p.slice(1).some((h) => pip(h, lon, lat))) return a.admin; } return null; };
const distToAdmin = (names, lon, lat, maxDeg) => {
  let bd = 1e9;
  for (const a of adm) {
    if (!names.includes(a.admin) || !inBB(a.bb, lon, lat, maxDeg)) continue;
    for (const p of a.polys) { const r = p[0]; for (let i = 0; i < r.length; i++) { const d = distSeg(lon, lat, r[i], r[(i + 1) % r.length]); if (d < bd) bd = d; } }
  }
  return bd;
};

// ---------- 2) Städte ----------
const cities = [];
for (const st of states) {
  if (!md.prov[st.i] || !md.prov[st.i].r.length) continue;
  let R = regions[regIdx.get(rootOf(st.i))] || regionAt(st.s[0], st.s[1], 6); if (!R) continue;
  // liegt der Hauptort in einer anderen Region desselben Landes, gehört die Stadt dorthin (die Region bekommt einen neuen Namen)
  const P = polyAt(st.s[0], st.s[1]);
  if (P && P.reg !== R.id && regions[P.reg].o === st.o && !R.special) { R.lost = true; R = regions[P.reg]; }
  cities.push({ name: st.n, x: st.s[0], y: st.s[1], size: 9, main: st.i, reg: R, vp: st.v, terr: st.t, named: true });
}
const files = fs.readdirSync(CITYDIR).filter((f) => f.endsWith('.tsv')).sort();
let nIn = 0; const rej = { parse: 0, country: 0, sea: 0 }; const rejList = [];
for (const f of files) {
  const lines = fs.readFileSync(path.join(CITYDIR, f), 'utf8').replace(/\r/g, '').split('\n').filter((l) => l.trim());
  for (const line of lines.slice(1)) {
    const c = line.split('\t'); nIn++;
    const name = (c[0] || '').trim(), lon = +c[1], lat = +c[2], size = Math.max(1, Math.min(3, +c[3] | 0 || 1)), country = (c[4] || '').trim();
    if (!name || !isFinite(lon) || !isFinite(lat) || Math.abs(lat) > 80 || Math.abs(lon) > 180) { rej.parse++; rejList.push('Format ' + f + ': ' + line); continue; }
    const key = norm(country);
    const claimed = CALIAS[key] || (admNames.has(key) ? [admNames.get(key)] : null);
    const at = admOf(lon, lat);
    if (claimed && !(at && claimed.includes(at)) && distToAdmin(claimed, lon, lat, 0.3) > 0.25) { rej.country++; rejList.push('Land ' + f + ': ' + name + ' (' + country + ') liegt in ' + (at || 'Wasser') + ' ' + lon + ',' + lat); continue; }
    const [x, y] = proj(lon, lat);
    const R = regionAt(x, y, 5);
    if (!R) { rej.sea++; rejList.push('Wasser ' + f + ': ' + name + ' ' + lon + ',' + lat); continue; }
    cities.push({ name, x, y, size, reg: R, vp: size >= 3 ? 3 : size === 2 ? 1 : 0, terr: size >= 3 ? 'u' : R.t === 'u' ? 'p' : R.t, named: true });
  }
}
// Orte, die wegen der vereinfachten Küste knapp im Wasser liegen, auf das Land ihrer Region ziehen
const snapInto = (R, x, y) => {
  let bd = 1e18, bp = null;
  for (const p of R.polys) { const r = p.rings[0]; if (!inBB(p.bb, x, y, 40)) continue; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; const dx = b[0] - a[0], dy = b[1] - a[1]; const l2 = dx * dx + dy * dy; let t = l2 ? ((x - a[0]) * dx + (y - a[1]) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t)); const q = [a[0] + t * dx, a[1] + t * dy]; const d = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (d < bd) { bd = d; bp = q; } } }
  if (!bp) return null;
  for (const rr of [0.8, 1.5, 2.5]) for (let k = 0; k < 16; k++) { const q = [bp[0] + Math.cos(k * Math.PI / 8) * rr, bp[1] + Math.sin(k * Math.PI / 8) * rr]; const p = polyAt(q[0], q[1]); if (p && p.reg === R.id) return q; }
  return bp;
};
let nSnap = 0;
for (const c of cities) { const p = polyAt(c.x, c.y); if (p && p.reg === c.reg.id) continue; const q = snapInto(c.reg, c.x, c.y); if (q) { c.x = q[0]; c.y = q[1]; nSnap++; } }
console.log('Städte gelesen:', nIn, '| auf der Karte:', cities.length, '| an Land gezogen:', nSnap, '| verworfen:', JSON.stringify(rej));
fs.writeFileSync(path.join(WORK, 'cities_rejected.txt'), rejList.join('\n'));

// Gewünschter Provinzabstand aus der Städtedichte (km), geglättet über die Nachbarn
const listed = cities.filter((c) => c.size !== 9);
const cdel = Delaunay.from(listed.map((c) => [c.x, c.y]));
const knn = (i, k) => { // k nächste Nachbarn über die Delaunay-Nachbarschaft (2 Ringe)
  const seen = new Set([i]); let ring = [i]; const cand = [];
  for (let d = 0; d < 3; d++) { const nx = []; for (const v of ring) for (const w of cdel.neighbors(v)) if (!seen.has(w)) { seen.add(w); nx.push(w); cand.push(w); } ring = nx; }
  return cand.map((w) => [kmDist(listed[i].x, listed[i].y, listed[w].x, listed[w].y), w]).sort((a, b) => a[0] - b[0]).slice(0, k);
};
const rRaw = listed.map((c, i) => { const n = knn(i, 3); return Math.max(RMIN, Math.min(RMAX, (n.length >= 3 ? n[2][0] : RMAX) * 0.8)); });
const rS = listed.map((c, i) => { const n = knn(i, 6); let s = rRaw[i], m = 1; for (const [, w] of n) { s += rRaw[w]; m++; } return s / m; });
const radiusAt = (x, y) => { const i = cdel.find(x, y); const d = kmDist(x, y, listed[i].x, listed[i].y); return Math.max(RMIN, Math.min(RMAX, Math.max(rS[i], d * 0.6))); };

// Keime setzen: Hauptorte immer, dann Städte nach Größe, dann Füllpunkte (blaues Rauschen)
const seeds = []; const SB = 48; const sGrid = new Map();
const addSeed = (s) => { s.id = seeds.length; seeds.push(s); const k = Math.floor(s.x / SB) + ',' + Math.floor(s.y / SB); if (!sGrid.has(k)) sGrid.set(k, []); sGrid.get(k).push(s); };
const tooClose = (x, y, rKm) => {
  const sc = scaleAt(y); const rx = Math.ceil(rKm / sc[0] / SB), ry = Math.ceil(rKm / sc[1] / SB);
  const gx = Math.floor(x / SB), gy = Math.floor(y / SB);
  for (let dx = -rx; dx <= rx; dx++) for (let dy = -ry; dy <= ry; dy++) for (const o of sGrid.get((gx + dx) + ',' + (gy + dy)) || []) if (kmDist(x, y, o.x, o.y) < rKm) return true;
  return false;
};
for (const c of cities) if (c.size === 9) addSeed(c);
const FACT = { 3: 0.5, 2: 0.62, 1: 0.75 };
for (const c of cities.filter((c) => c.size !== 9).sort((a, b) => b.size - a.size)) if (!tooClose(c.x, c.y, radiusAt(c.x, c.y) * FACT[c.size])) addSeed(c);
const nCity = seeds.length;
{
  const STEP = 7; const cand = [];
  for (let y = STEP / 2; y < md.H; y += STEP) for (let x = STEP / 2; x < W; x += STEP) {
    const jx = x + (rnd() - 0.5) * STEP, jy = y + (rnd() - 0.5) * STEP;
    if (!rGrid.has(Math.floor(jx / RB) + ',' + Math.floor(jy / RB))) continue;
    cand.push([jx, jy, rnd()]);
  }
  cand.sort((a, b) => a[2] - b[2]);
  for (const [x, y] of cand) {
    const p = polyAt(x, y); if (!p) continue;
    if (tooClose(x, y, radiusAt(x, y))) continue;
    addSeed({ x, y, size: 0, reg: regions[p.reg], vp: 0, terr: regions[p.reg].t === 'u' ? 'p' : regions[p.reg].t, named: false });
  }
}
// jede Region braucht mindestens einen Keim
{
  const cnt = new Map(); for (const q of seeds) cnt.set(q.reg.id, (cnt.get(q.reg.id) || 0) + 1);
  for (const R of regions) {
    if (cnt.get(R.id)) continue;
    const big = R.polys.reduce((a, b) => (b.a > a.a ? b : a));
    const r = big.rings[0]; let pt = null;
    const [x0, y0, x1, y1] = big.bb;
    for (let n = 2; n <= 24 && !pt; n += 2) for (let i = 1; i < n && !pt; i++) for (let j = 1; j < n && !pt; j++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * j / n; const p = polyAt(x, y); if (p && p.reg === R.id) pt = [x, y]; }
    if (!pt) pt = r[0];
    addSeed({ x: pt[0], y: pt[1], size: 0, reg: R, vp: 0, terr: R.t === 'u' ? 'p' : R.t, named: false });
  }
}
console.log('Keime:', seeds.length, '(Städte', nCity + ', Füllpunkte', seeds.length - nCity + ')');
// Namen der Füllpunkte: nächste Stadt derselben Region + Himmelsrichtung
{
  const named = seeds.filter((s) => s.named); const nd = Delaunay.from(named.map((s) => [s.x, s.y]));
  const byReg = new Map(); for (const s of named) { if (!byReg.has(s.reg.id)) byReg.set(s.reg.id, []); byReg.get(s.reg.id).push(s); }
  const DIR = ['Ost', 'Nordost', 'Nord', 'Nordwest', 'West', 'Südwest', 'Süd', 'Südost'];
  const used = new Set(named.map((s) => s.name));
  for (const s of seeds) {
    if (s.named) continue;
    let base = null; const l = byReg.get(s.reg.id);
    if (l) { let bd = 1e18; for (const c of l) { const d = kmDist(s.x, s.y, c.x, c.y); if (d < bd) { bd = d; base = c; } } }
    if (!base) base = named[nd.find(s.x, s.y)];
    const sc = scaleAt(s.y); const ang = Math.atan2(-(s.y - base.y) * sc[1], (s.x - base.x) * sc[0]);
    const dir = DIR[((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8];
    let n = base.name + '-' + dir, k = 2; while (used.has(n)) n = base.name + '-' + dir + ' ' + k++;
    s.name = n; used.add(n);
  }
  // doppelte Städtenamen eindeutig machen
  const seen = new Set(seeds.filter((s) => s.size === 9).map((s) => s.name));
  for (const s of seeds) { if (!s.named || s.size === 9) continue; let n = s.name; if (seen.has(n)) n = s.name + ' (' + s.reg.n + ')'; let k = 2; while (seen.has(n)) n = s.name + ' ' + k++; s.name = n; seen.add(n); }
}

// ---------- 3) Voronoi mit natürlichen Kanten ----------
const del = Delaunay.from(seeds.map((c) => [c.x, c.y]));
const vor = del.voronoi([0, 0, W, md.H]);
const onEdge = (p) => p[0] < 0.01 || p[0] > W - 0.01 || p[1] < 0.01 || p[1] > md.H - 0.01;
const rngFor = (a, b) => {
  let h = 2166136261;
  for (const v of [a[0], a[1], b[0], b[1]]) { h ^= Math.round(v * 10); h = Math.imul(h, 16777619); h ^= h >>> 13; }
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), h | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};
const sub = (a, b, rand, depth, out) => {
  if (depth <= 0) { out.push(a); return; }
  const off = (rand() - 0.5) * 0.3;
  const m = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * off, (a[1] + b[1]) / 2 + (b[0] - a[0]) * off];
  sub(a, m, rand, depth - 1, out); sub(m, b, rand, depth - 1, out);
};
const noisyEdge = (a, b) => {
  if (onEdge(a) && onEdge(b)) return [a];
  const fwd = a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]);
  const A = fwd ? a : b, B = fwd ? b : a;
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const depth = Math.max(0, Math.min(5, Math.floor(Math.log2(len / 6))));
  const line = []; sub(A, B, rngFor(A, B), depth, line); line.push(B);
  if (!fwd) line.reverse();
  line.pop();
  return line;
};
const clampP = (p) => [Math.max(0, Math.min(W, p[0])), Math.max(0, Math.min(md.H, p[1]))];
const cellFeats = [];
seeds.forEach((c, i) => {
  const cell = vor.cellPolygon(i); if (!cell) return;
  const ring = [];
  for (let k = 0; k + 1 < cell.length; k++) for (const q of noisyEdge(cell[k], cell[k + 1])) ring.push(clampP(q).map((v) => +v.toFixed(3)));
  if (ring.length < 3) return;
  ring.push(ring[0]);
  cellFeats.push({ type: 'Feature', properties: { cell: i }, geometry: { type: 'Polygon', coordinates: [ring] } });
});
fs.writeFileSync(path.join(WORK, 'cells.geojson'), JSON.stringify({ type: 'FeatureCollection', features: cellFeats }));
const zoneFeats = regions.map((R) => ({ type: 'Feature', properties: { reg: R.id }, geometry: { type: 'MultiPolygon', coordinates: R.polys.map((po) => po.rings.map((r) => { const q = r.map((p) => [p[0], p[1]]); q.push(q[0]); return q; })) } }));
fs.writeFileSync(path.join(WORK, 'zones.geojson'), JSON.stringify({ type: 'FeatureCollection', features: zoneFeats }));
fs.writeFileSync(path.join(WORK, 'lakes.geojson'), JSON.stringify({ type: 'FeatureCollection', features: Object.entries(LAKES).map(([n, ll]) => { const r = ll.map((q) => proj(q[0], q[1])); r.push(r[0]); return { type: 'Feature', properties: { lake: n }, geometry: { type: 'Polygon', coordinates: [r] } }; }) }));

// ---------- Verschneiden (mapshaper) ----------
const MS = process.env.MAPSHAPER || require.resolve('mapshaper/bin/mapshaper');
const ms = (args) => { const r = cp.spawnSync(process.execPath, ['--max-old-space-size=6000', MS, ...args], { cwd: WORK, encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) { console.log(r.stdout, r.stderr); throw new Error('mapshaper fehlgeschlagen'); } };
ms(['-i', 'zones.geojson', 'snap', '-dissolve2', 'reg', '-erase', 'lakes.geojson', '-o', 'zones2.geojson', 'force']);
ms(['-i', 'zones2.geojson', 'cells.geojson', 'combine-files', 'snap', '-union', 'target=1,2', 'name=u', '-filter', 'target=u', 'reg != null && cell != null', '-filter-fields', 'target=u', 'reg,cell', '-o', 'target=u', 'format=topojson', 'quantization=4000000', 'pieces.json', 'force']);
const topo = JSON.parse(fs.readFileSync(path.join(WORK, 'pieces.json'), 'utf8'));
const layer = Object.values(topo.objects)[0];
const tr = topo.transform;
const arcsXY = topo.arcs.map((a) => { let x = 0, y = 0; return a.map((p) => { if (tr) { x += p[0]; y += p[1]; return [x * tr.scale[0] + tr.translate[0], y * tr.scale[1] + tr.translate[1]]; } return [p[0], p[1]]; }); });
const polysOf = (g) => (!g.arcs ? [] : g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : []);
const ringPts = (ring) => { const out = []; for (const r of ring) { const a = r >= 0 ? arcsXY[r] : arcsXY[~r].slice().reverse(); for (let i = out.length ? 1 : 0; i < a.length; i++) out.push(a[i]); } return out; };
const pieces = layer.geometries.filter((g) => g.arcs && g.properties).map((g) => {
  let area = 0, big = null, bigA = -1;
  for (const po of polysOf(g)) { const r = ringPts(po[0]); const a = Math.abs(areaXY(r)); for (let h = 1; h < po.length; h++) area -= Math.abs(areaXY(ringPts(po[h]))); area += a; if (a > bigA) { bigA = a; big = r; } }
  let cx = 0, cy = 0; if (big) { for (const p of big) { cx += p[0]; cy += p[1]; } cx /= big.length; cy /= big.length; }
  return { g, reg: g.properties.reg, cell: g.properties.cell, area, cx, cy };
}).filter((p) => p.area > 0.02);
console.log('Teilstücke:', pieces.length);
// Zusammenhang der Teilstücke einer Region
const par = pieces.map((_, i) => i);
const find = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
{
  const users = new Map();
  pieces.forEach((p, pi) => { for (const po of polysOf(p.g)) for (const ring of po) for (const r of ring) { const a = r >= 0 ? r : ~r; if (!users.has(a)) users.set(a, []); users.get(a).push(pi); } });
  for (const l of users.values()) for (let k = 1; k < l.length; k++) if (pieces[l[0]].reg === pieces[l[k]].reg) par[find(l[0])] = find(l[k]);
}
pieces.forEach((p, i) => { p.comp = find(i); });
const byReg = new Map();
for (const p of pieces) { if (!byReg.has(p.reg)) byReg.set(p.reg, []); byReg.get(p.reg).push(p); }
for (const s of seeds) {
  let best = null;
  for (const p of byReg.get(s.reg.id) || []) if (p.cell === s.id && (!best || p.area > best.area)) best = p;
  if (!best) { let bd = 1e18; for (const p of byReg.get(s.reg.id) || []) { const d = (p.cx - s.x) ** 2 + (p.cy - s.y) ** 2; if (d < bd) { bd = d; best = p; } } }
  s.comp = best ? best.comp : -1;
}
const seedByComp = new Map(), seedByReg = new Map();
for (const s of seeds) {
  if (s.comp < 0) continue;
  if (!seedByComp.has(s.comp)) seedByComp.set(s.comp, []); seedByComp.get(s.comp).push(s);
  if (!seedByReg.has(s.reg.id)) seedByReg.set(s.reg.id, []); seedByReg.get(s.reg.id).push(s);
}
const nearestOf = (list, x, y) => { let bd = 1e18, b = null; for (const c of list || []) { const d = (c.x - x) ** 2 + (c.y - y) ** 2; if (d < bd) { bd = d; b = c; } } return b; };
for (const p of pieces) {
  const s = seeds[p.cell];
  if (s && s.reg.id === p.reg && s.comp === p.comp) { p.seed = s.id; continue; }
  const n = seedByComp.has(p.comp) ? nearestOf(seedByComp.get(p.comp), p.cx, p.cy) : nearestOf(seedByReg.get(p.reg), p.cx, p.cy);
  p.seed = n ? n.id : -1;
}
const provPieces = new Map();
for (const p of pieces) { if (p.seed < 0) { warn('Teilstück ohne Keim, Region', regions[p.reg].n); continue; } if (!provPieces.has(p.seed)) provPieces.set(p.seed, []); provPieces.get(p.seed).push(p); }
const provSeeds = seeds.filter((s) => provPieces.has(s.id));
for (const s of seeds) if (!provPieces.has(s.id)) warn('Keim ohne Fläche', s.name, s.size, s.reg.n, (byReg.get(s.reg.id) || []).filter((p) => p.cell === s.id).length + ' eigene Stücke');
console.log('Provinzen:', provSeeds.length, '| Keime ohne Fläche:', seeds.length - provSeeds.length);

// ---------- Provinzen ----------
const provs = provSeeds.map((s) => {
  const ps = provPieces.get(s.id);
  const merged = topojson.mergeArcs(topo, ps.map((p) => ({ type: 'MultiPolygon', arcs: polysOf(p.g) })));
  return { s, polys: merged.arcs, area: ps.reduce((a, p) => a + p.area * kmPerPx2(p.cy), 0) };
});
const lakeArcs = new Set();
{
  const all = topojson.mergeArcs(topo, provs.map((p) => ({ type: 'MultiPolygon', arcs: p.polys })));
  for (const poly of all.arcs) for (let i = 1; i < poly.length; i++) for (const r of poly[i]) lakeArcs.add(r >= 0 ? r : ~r);
}
const arcMap = new Map(), outArcs = [], outOrig = [], arcProv = [];
const mapRef = (r, pid) => {
  const a = r >= 0 ? r : ~r;
  if (!arcMap.has(a)) {
    const pts = [];
    for (const q of arcsXY[a]) { const xi = Math.round(q[0]), yi = Math.round(q[1]); if (pts.length && pts[pts.length - 1][0] === xi && pts[pts.length - 1][1] === yi) continue; pts.push([xi, yi]); }
    if (pts.length < 2) pts.push(pts[0].slice());
    arcMap.set(a, outArcs.length); outArcs.push(pts); outOrig.push(a); arcProv.push([]);
  }
  const n = arcMap.get(a);
  if (!arcProv[n].includes(pid)) arcProv[n].push(pid);
  return r >= 0 ? n : ~n;
};
const arcPts = (ref) => (ref >= 0 ? outArcs[ref] : outArcs[~ref].slice().reverse());
const ringXY = (ring) => { const out = []; for (const r of ring) { const a = arcPts(r); for (let i = out.length ? 1 : 0; i < a.length; i++) out.push(a[i]); } return out; };
function poleOfInaccessibility(rings) {
  const outer = rings[0];
  const [x0, y0, x1, y1] = bboxOf(outer);
  const inside = (x, y) => { if (!pip(outer, x, y)) return false; for (let i = 1; i < rings.length; i++) if (pip(rings[i], x, y)) return false; return true; };
  const dEdge = (x, y) => { let d = 1e9; for (const r of rings) for (let i = 0; i < r.length; i++) { const v = distSeg(x, y, r[i], r[(i + 1) % r.length]); if (v < d) d = v; } return d; };
  let best = null, bd = -1;
  const scan = (ax, ay, bx, by, n) => {
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const x = ax + (bx - ax) * (i + 0.5) / (n + 1), y = ay + (by - ay) * (j + 0.5) / (n + 1);
      if (!inside(x, y)) continue;
      const d = dEdge(x, y); if (d > bd) { bd = d; best = [x, y]; }
    }
  };
  scan(x0, y0, x1, y1, 12);
  if (best) { const rx = (x1 - x0) / 12, ry = (y1 - y0) / 12; scan(best[0] - rx, best[1] - ry, best[0] + rx, best[1] + ry, 6); }
  if (!best) { let cx = 0, cy = 0; for (const p of outer) { cx += p[0]; cy += p[1]; } best = [cx / outer.length, cy / outer.length]; bd = 0; }
  return { pt: best, r: bd };
}
const out = { W, H: md.H, regions: md.regions, prov: [], states: [], arcs: null, ab: null, seas: null, anchors: md.anchors, sealines: md.sealines };
provs.forEach((P, pid) => {
  const s = P.s;
  const rings = []; let big = null, bigA = -1; let bb = [1e9, 1e9, -1e9, -1e9];
  for (const poly of P.polys) {
    const mapped = poly.map((ring) => ring.map((r) => mapRef(r, pid)));
    const xy = mapped.map(ringXY);
    const a = Math.abs(areaXY(xy[0]));
    if (a > bigA) { bigA = a; big = xy; }
    const b = bboxOf(xy[0]); bb = [Math.min(bb[0], b[0]), Math.min(bb[1], b[1]), Math.max(bb[2], b[2]), Math.max(bb[3], b[3])];
    for (const m of mapped) rings.push(m);
  }
  const pole = poleOfInaccessibility(big);
  // Ortsmarke: echte Städte an ihrer Lage, Füllpunkte in der Mitte ihrer Fläche
  let city = s.named ? [Math.round(s.x), Math.round(s.y)] : pole.pt.map(Math.round);
  const R = s.reg;
  const rec = { n: s.name, o: R.o, k: R.k, g: (s.main !== undefined ? states[s.main].g : R.g), v: s.vp, t: s.terr, c: pole.pt.map(Math.round), s: city, a: Math.round(P.area), b: bb, r: rings, nb: [], z: [], pr: Math.round(pole.r), st: R.id };
  if (!s.named) rec.f = 1;
  if (bigA < 30 || pole.r < 2) { rec.tiny = 1; rec.c = city; }
  out.prov.push(rec);
});

// ---------- Nachbarn ----------
const llOf = (rec) => unproj(rec.c[0], rec.c[1]);
const addNb = (a, b, flag) => {
  const A = out.prov[a], B = out.prov[b]; if (!A || !B || a === b) return;
  if (A.nb.some((x) => x[0] === b)) return;
  const la = llOf(A), lb = llOf(B); const km = Math.max(1, Math.round(hav(la[0], la[1], lb[0], lb[1])));
  A.nb.push(flag ? [b, km, flag] : [b, km]); B.nb.push(flag ? [a, km, flag] : [a, km]);
};
const nbLen = new Map();
for (let i = 0; i < outArcs.length; i++) {
  const us = arcProv[i]; if (us.length !== 2) continue;
  let len = 0; const a = outArcs[i]; for (let j = 1; j < a.length; j++) len += Math.hypot(a[j][0] - a[j - 1][0], a[j][1] - a[j - 1][1]);
  const key = Math.min(us[0], us[1]) + '_' + Math.max(us[0], us[1]);
  nbLen.set(key, (nbLen.get(key) || 0) + len);
}
for (const [key, len] of nbLen) { if (len < 1.5) continue; const [a, b] = key.split('_').map(Number); addNb(a, b, 0); }
// Meerengen: kurze Überfahrten innerhalb eines Landes + die alten Paare
const coastPts = [];
for (let i = 0; i < outArcs.length; i++) { const us = arcProv[i]; if (us.length !== 1 || lakeArcs.has(outOrig[i])) continue; for (const q of outArcs[i]) coastPts.push([q[0], q[1], us[0]]); }
const cgrid = new Map(); const CG2 = 12;
for (const q of coastPts) { const k = Math.floor(q[0] / CG2) + ',' + Math.floor(q[1] / CG2); if (!cgrid.has(k)) cgrid.set(k, []); cgrid.get(k).push(q); }
const landComp = (() => {
  const comp = new Int32Array(out.prov.length).fill(-1); let n = 0;
  for (let s = 0; s < out.prov.length; s++) {
    if (comp[s] >= 0) continue; const st = [s]; comp[s] = n;
    while (st.length) { const v = st.pop(); for (const x of out.prov[v].nb) if (!x[2] && comp[x[0]] < 0) { comp[x[0]] = n; st.push(x[0]); } }
    n++;
  }
  return comp;
})();
{
  const best = new Map();
  for (const q of coastPts) {
    const gx = Math.floor(q[0] / CG2), gy = Math.floor(q[1] / CG2);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const r of cgrid.get((gx + dx) + ',' + (gy + dy)) || []) {
      const a = q[2], b = r[2]; if (a >= b) continue;
      if (landComp[a] === landComp[b] || out.prov[a].o !== out.prov[b].o) continue;
      const d = Math.hypot(q[0] - r[0], q[1] - r[1]); if (d > 10) continue;
      const k = Math.min(landComp[a], landComp[b]) + '_' + Math.max(landComp[a], landComp[b]);
      if (!best.has(k) || best.get(k)[0] > d) best.set(k, [d, a, b]);
    }
  }
  for (const [, [, a, b]] of best) addNb(a, b, 1);
  console.log('Überfahrten im Inland:', best.size);
}
const oldStateOfProv = provs.map((P) => { const p = polyAt(P.s.x, P.s.y); return p ? states[p.owner].n : null; });
for (const [na, nb] of S.STRAITS) {
  const A = [], B = []; oldStateOfProv.forEach((n, i) => { if (n === na) A.push(i); if (n === nb) B.push(i); });
  if (!A.length || !B.length) { warn('Meerenge unbekannt', na, nb); continue; }
  let bd = 1e18, ba = -1, bb2 = -1;
  for (const a of A) for (const b of B) { const d = (out.prov[a].c[0] - out.prov[b].c[0]) ** 2 + (out.prov[a].c[1] - out.prov[b].c[1]) ** 2; if (d < bd) { bd = d; ba = a; bb2 = b; } }
  if (out.prov[ba].nb.some((x) => x[0] === bb2)) continue;
  // nur wenn die beiden Teile nicht schon über Land verbunden sind
  if (landComp[ba] !== landComp[bb2]) addNb(ba, bb2, 1);
}

// ---------- Seezonen ----------
const anchors = md.anchors.map((a) => ({ x: a[0], y: a[1], z: a[2] }));
const nearestZone = (x, y) => {
  let bd = 1e18, bz = -1;
  for (const a of anchors) { let dx = Math.abs(a.x - x); if (dx > W / 2) dx = W - dx; const dy = a.y - y; const d = dx * dx + dy * dy; if (d < bd) { bd = d; bz = a.z; } }
  return bz;
};
const arcKind = [];
for (let i = 0; i < outArcs.length; i++) {
  const us = arcProv[i];
  if (us.length === 2) { arcKind.push([us[0], us[1]]); continue; }
  const lake = lakeArcs.has(outOrig[i]);
  arcKind.push([us[0], lake ? -2 : -1]);
  if (lake) continue;
  const a = outArcs[i]; let len = 0; for (let j = 1; j < a.length; j++) len += Math.hypot(a[j][0] - a[j - 1][0], a[j][1] - a[j - 1][1]);
  const mid = a[a.length >> 1];
  const rec = out.prov[us[0]]; rec._z = rec._z || {}; const z = nearestZone(mid[0], mid[1]); rec._z[z] = (rec._z[z] || 0) + Math.max(len, 1);
}
for (const rec of out.prov) {
  if (!rec._z) continue;
  const tot = Object.values(rec._z).reduce((a, b) => a + b, 0);
  rec.z = Object.entries(rec._z).filter((e) => e[1] >= tot * 0.12).sort((a, b) => b[1] - a[1]).map((e) => +e[0]).slice(0, 3);
  if (!rec.z.length) rec.z = [+Object.entries(rec._z).sort((a, b) => b[1] - a[1])[0][0]];
  delete rec._z;
}
const pidByName = new Map(); out.prov.forEach((p, i) => { if (!pidByName.has(p.n)) pidByName.set(p.n, i); });
out.seas = md.seas.map((z) => ({ n: z.n, c: z.c, nb: z.nb.map((x) => { if (x[1] === undefined) return [x[0]]; const nm = md.prov[x[1]].n; const np = pidByName.get(nm); if (np === undefined) { warn('Torprovinz fehlt', nm); return [x[0]]; } return [x[0], np]; }) }));

// ---------- Regionen ----------
out.states = regions.map((R) => {
  let cap = pidByName.get(states[R.main].n), name = R.n;
  if (cap === undefined || out.prov[cap].st !== R.id) {
    cap = -1; out.prov.forEach((p, i) => { if (p.st === R.id && (cap < 0 || (!p.f && out.prov[cap].f) || ((!p.f) === (!out.prov[cap].f) && (p.v > out.prov[cap].v || (p.v === out.prov[cap].v && p.a > out.prov[cap].a))))) cap = i; });
    if (cap >= 0 && !R.special) name = out.prov[cap].n;
  }
  return { n: name, c: cap };
}).filter((s, i) => { if (s.c < 0) warn('Region ohne Provinz', s.n); return true; });

// ---------- Ausgabe ----------
out.arcs = outArcs.map((a) => { const o = [a[0][0], a[0][1]]; for (let i = 1; i < a.length; i++) o.push(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]); return o; });
out.ab = arcKind;
let nPts = 0; for (const a of outArcs) nPts += a.length;
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, '/* Hearts of Copper – Kartendaten (generiert aus Natural Earth, Public Domain, und einer eigenen Städteliste) */\nwindow.HOC=window.HOC||{};HOC.MAPDATA=' + JSON.stringify(out) + ';\n');
console.log('Provinzen:', out.prov.length, 'Regionen:', out.states.length, 'Bögen:', outArcs.length, 'Punkte:', nPts, 'Datei:', (fs.statSync(OUT).size / 1024).toFixed(0) + 'KB');
const rep = {};
out.prov.forEach((p) => { const o = rep[p.o] || (rep[p.o] = { n: 0, a: 0, v: 0, st: new Set() }); o.n++; o.a += p.a; o.v += p.v; o.st.add(p.st); });
fs.writeFileSync(path.join(WORK, 'fine_report.txt'), Object.entries(rep).sort((a, b) => b[1].n - a[1].n).map(([o, x]) => o + ' ' + x.n + ' Prov, ' + x.st.size + ' Reg, ' + x.v + ' SP, Ø ' + Math.round(x.a / x.n) + ' km²').join('\n'));
