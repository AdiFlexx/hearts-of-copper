// Hearts of Copper – Kartenbau
// Aufruf: node build.js <admin1.topojson> <out map.js> <debugDir>
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const topojson = require('topojson-client');
const { Delaunay } = require('d3-delaunay');
const S = require('./seeds.js');
const CV = require('./cover.js');

const [, , TOPO, OUT, DBG, SPLIT] = process.argv;
const W = 16384;
const LAT_N = 78, LAT_S = -56;
const MIN_ISLAND = 900; // km² (Hiiumaa: 989)
const RAD = Math.PI / 180;
const mill = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD));
const M_TOP = mill(LAT_N), M_BOT = mill(LAT_S);
const K = W / (2 * Math.PI);
const H = Math.round((M_TOP - M_BOT) * K);
const proj = (lon, lat) => {
  const la = Math.max(LAT_S, Math.min(LAT_N, lat));
  return [(lon + 180) / 360 * W, (M_TOP - mill(la)) * K];
};
const unproj = (x, y) => [x / W * 360 - 180, 2.5 * (Math.atan(Math.exp(0.8 * (M_TOP - y / K))) - Math.PI / 4) / RAD];
const hav = (lon1, lat1, lon2, lat2) => {
  const dla = (lat2 - lat1) * RAD, dlo = (lon2 - lon1) * RAD;
  const a = Math.sin(dla / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(dlo / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
};
const warn = (...a) => console.log('WARN', ...a);
// Zusätzliche Orte (Städteliste für fine.js): kleine Inseln mit einer Stadt bleiben erhalten
const EXTRA_PTS = [];
if (process.env.CITYDIR && fs.existsSync(process.env.CITYDIR)) {
  for (const f of fs.readdirSync(process.env.CITYDIR).filter((x) => x.endsWith('.tsv'))) {
    for (const line of fs.readFileSync(path.join(process.env.CITYDIR, f), 'utf8').replace(/\r/g, '').split('\n').slice(1)) { const c = line.split('\t'); const lon = +c[1], lat = +c[2]; if (isFinite(lon) && isFinite(lat) && c[1]) EXTRA_PTS.push({ lon, lat }); }
  }
  console.log('Zusätzliche Orte für die Inselprüfung:', EXTRA_PTS.length);
}

// ---------- Topologie laden ----------
const topo = JSON.parse(fs.readFileSync(TOPO, 'utf8'));
const layer = Object.values(topo.objects)[0];
const { scale, translate } = topo.transform;
const arcsLL = topo.arcs.map((a) => { let x = 0, y = 0; return a.map((p) => { x += p[0]; y += p[1]; return [x * scale[0] + translate[0], y * scale[1] + translate[1]]; }); });
const polysOf = (g) => (!g.arcs ? [] : g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : []);
const ringLL = (ring) => {
  const out = [];
  for (const r of ring) {
    const a = r >= 0 ? arcsLL[r] : arcsLL[~r].slice().reverse();
    for (let i = out.length ? 1 : 0; i < a.length; i++) out.push(a[i]);
  }
  return out;
};
const ringAreaKm = (pts) => {
  let s = 0;
  for (let i = 0, n = pts.length; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    s += (b[0] - a[0]) * RAD * (2 + Math.sin(a[1] * RAD) + Math.sin(b[1] * RAD));
  }
  return Math.abs(s) * 6371 * 6371 / 2;
};
const ringCentroid = (pts) => {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, n = pts.length; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    const f = p[0] * q[1] - q[0] * p[1];
    a += f; cx += (p[0] + q[0]) * f; cy += (p[1] + q[1]) * f;
  }
  if (Math.abs(a) < 1e-12) return pts[0];
  return [cx / (3 * a), cy / (3 * a)];
};
const pip = (pts, x, y) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
};

// ---------- Einheiten vorbereiten ----------
// Nach dem Verschneiden besteht eine Verwaltungseinheit evtl. aus mehreren Teilstücken (Feature je Einheit × Zelle × Schnitt).
// Logischer Schlüssel: adm1_code (+ |SCHNITT). Geteilte Einheiten werden je Ziel-Provinz zu einer logischen Einheit gruppiert.
const INFO = SPLIT ? JSON.parse(fs.readFileSync(SPLIT, 'utf8')) : { multi: [], pts: [] };
const multiSet = new Set(INFO.multi);
const cutOfProps = (p) => (p.cut && S.CUTS[p.cut] && S.CUTS[p.cut].only.includes(p.iso_3166_2) ? p.cut : null);
// Teilstücke im fein aufgelösten Bereich ohne passende feine Einheit (Randsplitter) bekommen eigene Schlüssel
layer.geometries.forEach((g, i) => { g.properties._i = i; });
const keyOf = (p) => {
  const c = cutOfProps(p);
  const fine = CV.matches(p) ? '|' + p.g2 : CV.covered(p) ? '|s' + p._i : '';
  return (p.adm1_code || p.name) + fine + (c ? '|' + c : '');
};
// historische Zuordnung: feine Einheit, sonst grobe (nicht im fein aufgelösten Bereich)
// Natural-Earth-Einheiten mit Schnittpolygon (Karafuto, Dodekanes …) behalten ihre Regeln aus seeds.js
const CUT_ISO = new Set(); for (const k in S.CUTS) for (const i of S.CUTS[k].only) CUT_ISO.add(i);
const assignOf = (p) => (CV.matches(p) ? S.ASSIGN[p.g2] || null : !CV.covered(p) && !CUT_ISO.has(p.iso_3166_2) ? S.ASSIGN[p.adm1_code] || null : null);
const arcKeys = new Map();
for (const g of layer.geometries) { const k = keyOf(g.properties); for (const poly of polysOf(g)) for (const ring of poly) for (const r of ring) { const a = r >= 0 ? r : ~r; if (!arcKeys.has(a)) arcKeys.set(a, new Set()); arcKeys.get(a).add(k); } }

const ownerOf = (p) => {
  const c = cutOfProps(p);
  if (c && S.CUTS[c].owner) return S.CUTS[c].owner;
  const A = assignOf(p); if (A) return [A[0], A[1]];
  if (S.ISO[p.iso_3166_2]) return S.ISO[p.iso_3166_2];
  const rk = p.admin + '|' + (p.region || '');
  if (S.REGION[rk]) return S.REGION[rk];
  return S.ADMIN[p.admin] || null;
};
const droppedAdmins = {};
const groups = new Map();
for (const g of layer.geometries) {
  const p = g.properties;
  const own = ownerOf(p);
  const polys = polysOf(g);
  if (!own || S.DROP_NAMES.has(p.name)) {
    let ar = 0; for (const poly of polys) ar += ringAreaKm(ringLL(poly[0]));
    droppedAdmins[p.admin] = (droppedAdmins[p.admin] || 0) + ar;
    continue;
  }
  const key = keyOf(p);
  const kept = [];
  for (const poly of polys) {
    const outer = ringLL(poly[0]);
    const ar = ringAreaKm(outer);
    const detached = poly[0].every((r) => { const ks = arcKeys.get(r >= 0 ? r : ~r); return ks.size === 1; });
    let minLat = 99; for (const q of outer) if (q[1] < minLat) minLat = q[1];
    if (minLat > LAT_N + 0.5) continue;
    if (detached && ar < MIN_ISLAND) {
      let near = false;
      for (const s of S.SEEDS.concat(EXTRA_PTS)) {
        if (Math.abs(s.lon - outer[0][0]) > 3 || Math.abs(s.lat - outer[0][1]) > 3) continue;
        if (pip(outer, s.lon, s.lat)) { near = true; break; }
        for (const q of outer) if (Math.abs(q[0] - s.lon) < 0.25 && Math.abs(q[1] - s.lat) < 0.25) { near = true; break; }
        if (near) break;
      }
      if (!near) continue;
    }
    kept.push({ rings: poly, outer, area: ar, holes: poly.slice(1).map(ringLL) });
  }
  if (!kept.length) continue;
  let forced = null;
  const A = cutOfProps(p) ? null : assignOf(p);
  if (A && A[2] && !multiSet.has(key)) forced = A[2];
  else if (multiSet.has(key)) {
    const sp = p.cell !== null && p.cell !== undefined ? INFO.pts[p.cell] : null;
    if (sp && sp.key === key) forced = sp.seed;
    else {
      let big = kept[0]; for (const k of kept) if (k.area > big.area) big = k;
      const c = ringCentroid(big.outer); let bd = 1e9;
      for (const q of INFO.pts) if (q.key === key) { const d = hav(c[0], c[1], q.lon, q.lat); if (d < bd) { bd = d; forced = q.seed; } }
    }
  }
  const gk = key + (forced ? '#' + forced : '');
  if (!groups.has(gk)) groups.set(gk, { p, owner: own[0], core: own[1], polys: [], forced });
  const G0 = groups.get(gk);
  for (const k of kept) G0.polys.push(k);
}
const units = [];
for (const G0 of groups.values()) {
  let area = 0, best = null, bestA = -1; const bb = [999, 999, -999, -999];
  for (const po of G0.polys) {
    area += po.area; if (po.area > bestA) { bestA = po.area; best = po.outer; }
    for (const q of po.outer) { if (q[0] < bb[0]) bb[0] = q[0]; if (q[1] < bb[1]) bb[1] = q[1]; if (q[0] > bb[2]) bb[2] = q[0]; if (q[1] > bb[3]) bb[3] = q[1]; }
  }
  units.push({ id: units.length, p: G0.p, owner: G0.owner, core: G0.core, polys: G0.polys, area, cen: ringCentroid(best), bb, seed: -1, nb: new Set(), forced: G0.forced, src: false, sliver: CV.covered(G0.p) && !CV.matches(G0.p) && !cutOfProps(G0.p) });
}
console.log('Einheiten:', units.length);
console.log('Entfallene Gebiete (km²):', Object.entries(droppedAdmins).filter((e) => e[1] > 1500).map((e) => e[0] + ':' + Math.round(e[1])).join(', '));

// Nachbarschaft der Einheiten
const arcUsers = new Map();
for (const u of units) for (const po of u.polys) for (const ring of po.rings) for (const r of ring) {
  const a = r >= 0 ? r : ~r;
  if (!arcUsers.has(a)) arcUsers.set(a, []);
  const l = arcUsers.get(a); if (!l.includes(u.id)) l.push(u.id);
}
for (const l of arcUsers.values()) if (l.length === 2) { units[l[0]].nb.add(l[1]); units[l[1]].nb.add(l[0]); }
// Randsplitter (Natural Earth ohne feine Einheit) dem Nachbarn mit der längsten gemeinsamen Grenze anschließen
{
  const arcLen = (a) => { const pts = arcsLL[a]; let l = 0; for (let i = 1; i < pts.length; i++) l += Math.hypot((pts[i][0] - pts[i - 1][0]) * Math.cos(pts[i][1] * RAD), pts[i][1] - pts[i - 1][1]); return l; };
  const shared = new Map();
  for (const [a, l] of arcUsers) if (l.length === 2) {
    const len = arcLen(a);
    for (const [x, y] of [[l[0], l[1]], [l[1], l[0]]]) { if (!units[x].sliver) continue; const m = shared.get(x) || new Map(); m.set(y, (m.get(y) || 0) + len); shared.set(x, m); }
  }
  let n = 0, big = 0;
  for (let round = 0; round < 3; round++) for (const u of units) {
    if (!u.sliver || u.absorbed) continue;
    const m = shared.get(u.id); if (!m) continue;
    let best = null, bl = 0;
    for (const [v, len] of m) { const V = units[v]; if ((V.sliver && !V.absorbed) || len <= bl) continue; best = V; bl = len; }
    if (!best) continue;
    u.owner = best.owner; u.core = best.core; u.forced = best.forced; u.absorbed = true; n++; if (u.area > 500) big++;
  }
  console.log('Randsplitter angeschlossen:', n, '(davon > 500 km²:', big + ')');
}

// ---------- Keime verorten ----------
const seeds = S.SEEDS;
const seedByName = new Map();
seeds.forEach((s, i) => { s.id = i; if (seedByName.has(s.name)) warn('doppelter Provinzname', s.name); seedByName.set(s.name, s); });
let sources = [];
for (const u of units) if (u.forced) {
  const s = seedByName.get(u.forced);
  if (!s) { warn('erzwungene Provinz unbekannt', u.forced, '(' + (u.p.g2n || u.p.name) + ')'); u.forced = null; continue; }
  if (u.owner !== s.tag) { warn('Teilstück', u.p.g2n || u.p.name, 'für', s.name, 'gehört', u.owner, 'statt', s.tag, '-> frei'); u.forced = null; continue; }
  u.src = true; s.owner = u.owner; s.has = true; sources.push([0, u.id, s.id]);
}
for (const s of seeds) {
  let found = null;
  for (const u of units) {
    if (s.lon < u.bb[0] || s.lon > u.bb[2] || s.lat < u.bb[1] || s.lat > u.bb[3]) continue;
    for (const po of u.polys) if (pip(po.outer, s.lon, s.lat) && !po.holes.some((h) => pip(h, s.lon, s.lat))) { found = u; break; }
    if (found) break;
  }
  if (found && found.forced) {
    if (s.has) continue;
    if (found.owner === s.tag && !(seedByName.get(found.forced) || {}).lock) {
      // die Hauptstadt einer Provinz gehört immer zu ihr
      warn('Keim', s.name, 'übernimmt Einheit', found.p.g2n || found.p.name, 'von', found.forced);
      found.forced = s.name; sources = sources.filter((x) => x[1] !== found.id);
      found.src = true; s.owner = found.owner; s.has = true; s.unit = found.id; sources.push([0, found.id, s.id]);
      continue;
    }
    warn('Keim', s.name, 'liegt im Teilstück von', found.forced); found = null;
  }
  if (!found || found.owner !== s.tag) {
    let bd = 1e9, bu = null;
    for (const u of units) {
      if (u.owner !== s.tag || u.forced) continue;
      if (s.lon < u.bb[0] - 2 || s.lon > u.bb[2] + 2 || s.lat < u.bb[1] - 2 || s.lat > u.bb[3] + 2) continue;
      for (const po of u.polys) for (const q of po.outer) { const d = hav(s.lon, s.lat, q[0], q[1]); if (d < bd) { bd = d; bu = u; } }
    }
    if (bu && bd < 90) { if (found && found.owner !== s.tag) warn('Keim', s.name, 'lag in', found.owner, found.p.name, '-> verschoben nach', bu.p.name, Math.round(bd) + 'km'); found = bu; }
    else if (!found) { if (!s.has) warn('Keim ohne Einheit:', s.name, s.tag); continue; }
    else warn('Keim', s.name, 'erwartet', s.tag, 'liegt aber in', found.owner, '(' + found.p.admin + '/' + found.p.name + ')');
  }
  if (found.seed >= 0) { warn('Keim', s.name, 'teilt Einheit', found.p.name, 'mit', seeds[found.seed].name); continue; }
  found.seed = s.id; found.src = true; s.unit = found.id; s.owner = found.owner; s.has = true;
  sources.push([0, found.id, s.id]);
}
for (const u of units) { const f = S.FORCE[u.p.iso_3166_2]; if (f && !u.src) { const s = seedByName.get(f); if (s && s.owner === u.owner) { u.src = true; sources.push([0.001, u.id, s.id]); } else warn('FORCE passt nicht', u.p.name, f); } }

// ---------- Regionenwachstum (Dijkstra, nur innerhalb desselben Besitzers) ----------
const dist = new Float64Array(units.length).fill(Infinity);
const assign = new Int32Array(units.length).fill(-1);
const heap = sources.slice();
while (heap.length) {
  let bi = 0; for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[bi][0]) bi = i;
  const [d, ui, si] = heap[bi]; heap[bi] = heap[heap.length - 1]; heap.pop();
  if (assign[ui] >= 0) continue;
  assign[ui] = si; dist[ui] = d;
  if (seeds[si].lock) continue;
  const u = units[ui];
  for (const vi of u.nb) {
    const v = units[vi];
    if (assign[vi] >= 0 || v.owner !== u.owner || v.src) continue;
    heap.push([d + hav(u.cen[0], u.cen[1], v.cen[0], v.cen[1]), vi, si]);
  }
}
let orphan = 0;
for (const u of units) if (assign[u.id] < 0) {
  let bd = 1e9, bs = -1;
  for (const s of seeds) if (s.owner === u.owner && !s.lock) { const d = hav(u.cen[0], u.cen[1], s.lon, s.lat); if (d < bd) { bd = d; bs = s.id; } }
  if (bs < 0) { warn('Einheit ohne Provinz:', u.owner, u.p.admin, u.p.name, Math.round(u.area)); continue; }
  assign[u.id] = bs; orphan++;
  if (bd > 1500 && u.area > 3000) warn('weit entfernte Insel', u.p.admin, u.p.name, '->', seeds[bs].name, Math.round(bd) + 'km');
}
console.log('Inseln/Exklaven per Distanz zugeordnet:', orphan);

// ---------- Bericht: Einheit -> Provinz ----------
if (DBG) {
  fs.mkdirSync(DBG, { recursive: true });
  const T = String.fromCharCode(9), NL = String.fromCharCode(10);
  fs.writeFileSync(path.join(DBG, 'units.tsv'), ['key', 'admin', 'name', 'fine', 'owner', 'province', 'km2'].join(T) + NL + units.map((u) => [keyOf(u.p), u.p.admin, u.p.name, u.p.g2n || '', u.owner, assign[u.id] >= 0 ? seeds[assign[u.id]].name : '-', Math.round(u.area)].join(T)).join(NL));
}

// ---------- Provinzen verschmelzen ----------
const provUnits = seeds.map(() => []);
for (const u of units) if (assign[u.id] >= 0) provUnits[assign[u.id]].push(u);
const geomOf = (u) => ({ type: 'MultiPolygon', arcs: u.polys.map((po) => po.rings) });
const provs = [];
for (const s of seeds) {
  const us = provUnits[s.id];
  if (!us.length) { warn('Provinz ohne Fläche:', s.name); provs.push(null); continue; }
  const merged = topojson.mergeArcs(topo, us.map(geomOf));
  const owner = us[0].owner;
  const core = us.reduce((a, u) => a + (u.core ? u.area : 0), 0) > us.reduce((a, u) => a + u.area, 0) / 2 ? 1 : 0;
  provs.push({ s, owner, core, polys: merged.arcs, area: us.reduce((a, u) => a + u.area, 0) });
}
// Seen = Löcher der Gesamtlandmasse
const allMerged = topojson.mergeArcs(topo, units.filter((u) => assign[u.id] >= 0).map(geomOf));
const lakeArcs = new Set();
const bigHoles = [];
for (const poly of allMerged.arcs) for (let i = 1; i < poly.length; i++) {
  const pts = ringLL(poly[i]); const ar = ringAreaKm(pts);
  if (ar > 20000) { const c = ringCentroid(pts); bigHoles.push(Math.round(ar) + 'km²@' + c[0].toFixed(0) + ',' + c[1].toFixed(0)); }
  for (const r of poly[i]) lakeArcs.add(r >= 0 ? r : ~r);
}
console.log('Große Binnengewässer:', bigHoles.join(' | '));

// ---------- Bögen neu indizieren und projizieren ----------
const arcMap = new Map();
const outArcs = [];
const outOrig = [];
const arcProv = [];
const mapRef = (r, pid) => {
  const a = r >= 0 ? r : ~r;
  if (!arcMap.has(a)) {
    const pts = [];
    for (const q of arcsLL[a]) {
      const [x, y] = proj(q[0], q[1]); const xi = Math.round(x), yi = Math.round(y);
      if (pts.length && pts[pts.length - 1][0] === xi && pts[pts.length - 1][1] === yi) continue;
      pts.push([xi, yi]);
    }
    if (pts.length < 2) pts.push(pts[0].slice());
    arcMap.set(a, outArcs.length); outArcs.push(pts); outOrig.push(a); arcProv.push([]);
  }
  const n = arcMap.get(a);
  if (!arcProv[n].includes(pid)) arcProv[n].push(pid);
  return r >= 0 ? n : ~n;
};
const arcPts = (ref) => (ref >= 0 ? outArcs[ref] : outArcs[~ref].slice().reverse());
const ringXY = (ring) => { const out = []; for (const r of ring) { const a = arcPts(r); for (let i = out.length ? 1 : 0; i < a.length; i++) out.push(a[i]); } return out; };
const areaXY = (pts) => { let s = 0; for (let i = 0, n = pts.length; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
const distSeg = (px, py, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1]; const l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - a[0]) * dx + (py - a[1]) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t));
  const x = a[0] + t * dx, y = a[1] + t * dy; return Math.hypot(px - x, py - y);
};
function poleOfInaccessibility(rings) {
  const outer = rings[0];
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of outer) { if (p[0] < x0) x0 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[0] > x1) x1 = p[0]; if (p[1] > y1) y1 = p[1]; }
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
  scan(x0, y0, x1, y1, 18);
  if (best) { const rx = (x1 - x0) / 18, ry = (y1 - y0) / 18; scan(best[0] - rx, best[1] - ry, best[0] + rx, best[1] + ry, 8); }
  if (!best) { const c = ringCentroid(outer); best = [c[0], c[1]]; bd = 0; }
  return { pt: best, r: bd };
}

const out = { W, H, regions: S.REGIONS, prov: [], arcs: null, ab: null };
for (let pid = 0; pid < provs.length; pid++) {
  const P = provs[pid];
  if (!P) { out.prov.push(null); continue; }
  const s = P.s;
  const rings = []; let big = null, bigA = -1;
  let bb = [1e9, 1e9, -1e9, -1e9];
  for (const poly of P.polys) {
    const mapped = poly.map((ring) => ring.map((r) => mapRef(r, pid)));
    const xy = mapped.map(ringXY);
    const a = areaXY(xy[0]);
    if (a > bigA) { bigA = a; big = xy; }
    for (const p of xy[0]) { if (p[0] < bb[0]) bb[0] = p[0]; if (p[1] < bb[1]) bb[1] = p[1]; if (p[0] > bb[2]) bb[2] = p[0]; if (p[1] > bb[3]) bb[3] = p[1]; }
    for (const m of mapped) rings.push(m);
  }
  const pole = poleOfInaccessibility(big);
  const city = proj(s.lon, s.lat).map(Math.round);
  const rec = {
    n: s.name, o: P.owner, k: P.core, g: s.region, v: s.vp, t: s.terr, c: pole.pt.map(Math.round), s: city, a: Math.round(P.area), b: bb, r: rings,
    nb: [], z: [], pr: Math.round(pole.r),
  };
  if (bigA < 60 || pole.r < 3) { rec.tiny = 1; rec.c = city; }
  out.prov.push(rec);
}
// Nachbarn
const nbLen = new Map();
for (let i = 0; i < outArcs.length; i++) {
  const us = arcProv[i];
  if (us.length === 2) {
    let len = 0; const a = outArcs[i]; for (let j = 1; j < a.length; j++) len += Math.hypot(a[j][0] - a[j - 1][0], a[j][1] - a[j - 1][1]);
    const key = Math.min(us[0], us[1]) + '_' + Math.max(us[0], us[1]);
    nbLen.set(key, (nbLen.get(key) || 0) + len);
  }
}
const llOf = (rec) => unproj(rec.c[0], rec.c[1]);
const addNb = (a, b, flag) => {
  const A = out.prov[a], B = out.prov[b]; if (!A || !B) return;
  if (A.nb.some((x) => x[0] === b)) return;
  const la = llOf(A), lb = llOf(B); const km = Math.round(hav(la[0], la[1], lb[0], lb[1]));
  A.nb.push(flag ? [b, km, flag] : [b, km]); B.nb.push(flag ? [a, km, flag] : [a, km]);
};
for (const [key, len] of nbLen) { if (len < 2) continue; const [a, b] = key.split('_').map(Number); addNb(a, b, 0); }
for (const [na, nb] of S.STRAITS) { const a = seedByName.get(na), b = seedByName.get(nb); if (!a || !b) { warn('Meerenge unbekannt', na, nb); continue; } addNb(a.id, b.id, 1); }

// ---------- Seezonen ----------
const anchors = [];
S.SEAS.forEach((z, zi) => { for (const a of z[1]) { const p = proj(a[0], a[1]); anchors.push({ x: p[0], y: p[1], z: zi }); } });
const nearestZone = (x, y) => {
  let bd = 1e18, bz = -1;
  for (const a of anchors) { let dx = Math.abs(a.x - x); if (dx > W / 2) dx = W - dx; const dy = a.y - y; const d = dx * dx + dy * dy; if (d < bd) { bd = d; bz = a.z; } }
  return bz;
};
out.seas = S.SEAS.map((z) => { const p = proj(z[1][0][0], z[1][0][1]); return { n: z[0], c: [Math.round(p[0]), Math.round(p[1])], nb: [] }; });
out.anchors = anchors.map((a) => [Math.round(a.x), Math.round(a.y), a.z]);
const arcKind = [];
for (let i = 0; i < outArcs.length; i++) {
  const us = arcProv[i];
  const orig = outOrig[i];
  if (us.length === 2) { arcKind.push([us[0], us[1]]); continue; }
  const lake = lakeArcs.has(orig);
  arcKind.push([us[0], lake ? -2 : -1]);
  if (lake) continue;
  const a = outArcs[i]; let len = 0; for (let j = 1; j < a.length; j++) len += Math.hypot(a[j][0] - a[j - 1][0], a[j][1] - a[j - 1][1]);
  const mid = a[a.length >> 1];
  const z = nearestZone(mid[0], mid[1]);
  const rec = out.prov[us[0]]; rec._z = rec._z || {}; rec._z[z] = (rec._z[z] || 0) + Math.max(len, 1);
}
for (const rec of out.prov) {
  if (!rec || !rec._z) { if (rec) delete rec._z; continue; }
  const tot = Object.values(rec._z).reduce((a, b) => a + b, 0);
  rec.z = Object.entries(rec._z).filter((e) => e[1] >= tot * 0.12).sort((a, b) => b[1] - a[1]).map((e) => +e[0]).slice(0, 3);
  if (!rec.z.length) rec.z = [+Object.entries(rec._z).sort((a, b) => b[1] - a[1])[0][0]];
  delete rec._z;
}

// ---------- Raster (Land/Provinz) ----------
function rasterize(x0, y0, x1, y1, cell) {
  const w = Math.ceil((x1 - x0) / cell), h = Math.ceil((y1 - y0) / cell);
  const grid = new Int16Array(w * h).fill(-1);
  for (let pid = 0; pid < out.prov.length; pid++) {
    const rec = out.prov[pid]; if (!rec) continue;
    if (rec.b[2] < x0 || rec.b[0] > x1 || rec.b[3] < y0 || rec.b[1] > y1) continue;
    const rings = rec.r.map(ringXY);
    const ry0 = Math.max(0, Math.floor((rec.b[1] - y0) / cell)), ry1 = Math.min(h - 1, Math.ceil((rec.b[3] - y0) / cell));
    for (let ry = ry0; ry <= ry1; ry++) {
      const y = y0 + (ry + 0.5) * cell; const xs = [];
      for (const r of rings) for (let i = 0, n = r.length; i < n; i++) {
        const a = r[i], b = r[(i + 1) % n];
        if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const c0 = Math.max(0, Math.ceil((xs[k] - x0) / cell - 0.5)), c1 = Math.min(w - 1, Math.floor((xs[k + 1] - x0) / cell - 0.5));
        for (let c = c0; c <= c1; c++) grid[ry * w + c] = pid;
      }
    }
  }
  return { grid, w, h, x0, y0, cell };
}
const CG = 8;
const coarse = rasterize(0, 0, W, H, CG);
const zoneGrid = new Int16Array(coarse.w * coarse.h).fill(-1);
// Flutfüllung ab allen Ankern -> offene See
{
  const stack = [];
  for (const a of anchors) {
    const cx = Math.min(coarse.w - 1, Math.max(0, Math.floor(a.x / CG))), cy = Math.min(coarse.h - 1, Math.max(0, Math.floor(a.y / CG)));
    if (coarse.grid[cy * coarse.w + cx] >= 0) { warn('Seeanker auf Land:', S.SEAS[a.z][0], unproj(a.x, a.y).map((v) => v.toFixed(1)).join(','), out.prov[coarse.grid[cy * coarse.w + cx]].n); continue; }
    stack.push(cy * coarse.w + cx);
  }
  const seen = new Uint8Array(coarse.w * coarse.h);
  while (stack.length) {
    const i = stack.pop(); if (seen[i]) continue; seen[i] = 1;
    const cx = i % coarse.w, cy = (i / coarse.w) | 0;
    zoneGrid[i] = nearestZone((cx + 0.5) * CG, (cy + 0.5) * CG);
    const nbs = [[(cx + 1) % coarse.w, cy], [(cx + coarse.w - 1) % coarse.w, cy], [cx, cy + 1], [cx, cy - 1]];
    for (const [nx, ny] of nbs) { if (ny < 0 || ny >= coarse.h) continue; const j = ny * coarse.w + nx; if (!seen[j] && coarse.grid[j] < 0) stack.push(j); }
  }
}
const adjCount = new Map();
for (let cy = 0; cy < coarse.h; cy++) for (let cx = 0; cx < coarse.w; cx++) {
  const a = zoneGrid[cy * coarse.w + cx]; if (a < 0) continue;
  const b1 = zoneGrid[cy * coarse.w + (cx + 1) % coarse.w];
  const b2 = cy + 1 < coarse.h ? zoneGrid[(cy + 1) * coarse.w + cx] : -1;
  for (const b of [b1, b2]) if (b >= 0 && b !== a) { const k = Math.min(a, b) + '_' + Math.max(a, b); adjCount.set(k, (adjCount.get(k) || 0) + 1); }
}
const zoneIdx = new Map(S.SEAS.map((z, i) => [z[0], i]));
const unlink = new Set(S.SEA_UNLINK.map(([a, b]) => { const x = zoneIdx.get(a), y = zoneIdx.get(b); if (x === undefined || y === undefined) warn('UNLINK unbekannt', a, b); return Math.min(x, y) + '_' + Math.max(x, y); }));
for (const [k, n] of adjCount) {
  if (n < 3 || unlink.has(k)) continue;
  const [a, b] = k.split('_').map(Number);
  out.seas[a].nb.push([b]); out.seas[b].nb.push([a]);
}
for (const [na, nb, gate] of S.SEA_LINKS) {
  const a = zoneIdx.get(na), b = zoneIdx.get(nb);
  if (a === undefined || b === undefined) { warn('SEA_LINK unbekannt', na, nb); continue; }
  const g = gate ? seedByName.get(gate) : null;
  if (gate && !g) warn('Torprovinz unbekannt', gate);
  out.seas[a].nb = out.seas[a].nb.filter((x) => x[0] !== b); out.seas[b].nb = out.seas[b].nb.filter((x) => x[0] !== a);
  out.seas[a].nb.push(g ? [b, g.id] : [b]); out.seas[b].nb.push(g ? [a, g.id] : [a]);
}
// Voronoi-Kanten zwischen Zonen (für die Anzeige)
{
  const pts = [];
  for (const sh of [0, -W, W]) for (const a of anchors) pts.push([a.x + sh, a.y, a.z]);
  const del = Delaunay.from(pts.map((p) => [p[0], p[1]]));
  const vor = del.voronoi([-W, -H, 2 * W, 2 * H]);
  const cc = vor.circumcenters, tri = del.triangles, he = del.halfedges;
  const lines = [];
  for (let e = 0; e < he.length; e++) {
    const o = he[e]; if (o < e) continue;
    const i = tri[e], j = tri[e % 3 === 2 ? e - 2 : e + 1];
    if (pts[i][2] === pts[j][2]) continue;
    const t1 = Math.floor(e / 3), t2 = Math.floor(o / 3);
    const x1 = cc[t1 * 2], y1 = cc[t1 * 2 + 1], x2 = cc[t2 * 2], y2 = cc[t2 * 2 + 1];
    if ((x1 < 0 && x2 < 0) || (x1 > W && x2 > W) || (y1 < -200 && y2 < -200) || (y1 > H + 200 && y2 > H + 200)) continue;
    lines.push([Math.round(x1), Math.round(y1), Math.round(x2), Math.round(y2)]);
  }
  out.sealines = lines;
}

// ---------- Ausgabe ----------
out.arcs = outArcs.map((a) => { const o = [a[0][0], a[0][1]]; for (let i = 1; i < a.length; i++) o.push(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]); return o; });
out.ab = arcKind;
out.prov = out.prov.map((p) => p || { n: '?', o: null, r: [], nb: [], z: [], c: [0, 0], s: [0, 0], b: [0, 0, 0, 0], v: 0, t: 'p', g: 'WEU', a: 0, k: 0 });
let nPts = 0; for (const a of outArcs) nPts += a.length;
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, '/* Hearts of Copper – Kartendaten (generiert aus Natural Earth, Public Domain) */\nwindow.HOC=window.HOC||{};HOC.MAPDATA=' + JSON.stringify(out) + ';\n');
console.log('Provinzen:', out.prov.length, 'Bögen:', outArcs.length, 'Punkte:', nPts, 'Datei:', (fs.statSync(OUT).size / 1024).toFixed(0) + 'KB', 'Welt', W + 'x' + H);

// ---------- Bericht ----------
if (DBG) {
  fs.mkdirSync(DBG, { recursive: true });
  const lines = [];
  const byOwner = {};
  out.prov.forEach((p, i) => { (byOwner[p.o] = byOwner[p.o] || []).push(i); });
  for (const [o, ids] of Object.entries(byOwner)) {
    lines.push('## ' + o + ' (' + ids.length + ' Prov, VP ' + ids.reduce((a, i) => a + out.prov[i].v, 0) + ', ' + ids.reduce((a, i) => a + out.prov[i].a, 0) + ' km²)');
    for (const i of ids) { const p = out.prov[i]; lines.push('  ' + i + ' ' + p.n + ' [' + p.t + ' vp' + p.v + ' ' + p.g + ' ' + p.a + 'km²' + (p.tiny ? ' TINY' : '') + (p.k ? '' : ' kol') + '] nb: ' + p.nb.map((x) => out.prov[x[0]].n + (x[2] ? '~' : '') + '(' + x[1] + ')').join(', ') + (p.z.length ? ' | See: ' + p.z.map((z) => out.seas[z].n).join(', ') : '')); }
  }
  lines.push('', '## Seezonen');
  out.seas.forEach((z, i) => lines.push('  ' + i + ' ' + z.n + ' -> ' + z.nb.map((x) => out.seas[x[0]].n + (x[1] !== undefined ? '[' + out.prov[x[1]].n + ']' : '')).join(', ')));
  fs.writeFileSync(path.join(DBG, 'report.txt'), lines.join('\n'));

  // PNG
  const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = crcT[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const png = (file, w, h, rgb) => {
    const raw = Buffer.alloc((w * 3 + 1) * h);
    for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
    const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
    fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  };
  // Spielfarben der Staaten, sonst eine Farbe aus dem Kürzel
  let GAMECOL = {};
  try { const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, '../../js/data/countries.js'), 'utf8'))(win); for (const t in win.HOC.D.C) GAMECOL[t] = win.HOC.D.C[t].c; } catch (e) { console.log('WARN Spielfarben nicht geladen:', e.message); }
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const colOf = (tag) => { if (GAMECOL[tag]) return hex(GAMECOL[tag]); let h = 0; for (const ch of tag) h = (h * 131 + ch.charCodeAt(0)) >>> 0; const hue = h % 360, s = 0.45 + (h >> 9) % 30 / 100, l = 0.5 + (h >> 15) % 20 / 100; const f = (n) => { const k = (n + hue / 30) % 12; const a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; };
  const draw = (file, lon0, lat1, lon1, lat0, cell) => {
    const [x0, y0] = proj(lon0, lat1), [x1, y1] = proj(lon1, lat0);
    const R = rasterize(x0, y0, x1, y1, cell);
    const rgb = Buffer.alloc(R.w * R.h * 3);
    for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) {
      const p = R.grid[y * R.w + x]; let c;
      if (p < 0) { const z = nearestZone(x0 + (x + 0.5) * cell, y0 + (y + 0.5) * cell); c = [40 + (z * 37) % 50, 70 + (z * 53) % 60, 120 + (z * 29) % 70]; }
      else {
        c = colOf(out.prov[p].o);
        const r = x + 1 < R.w ? R.grid[y * R.w + x + 1] : p, d = y + 1 < R.h ? R.grid[(y + 1) * R.w + x] : p;
        for (const q of [r, d]) if (q !== p) { if (q < 0) c = c.map((v) => v * 0.8); else if (out.prov[q].o !== out.prov[p].o) c = [0, 0, 0]; else c = c.map((v) => v * 0.6); }
      }
      rgb[(y * R.w + x) * 3] = c[0]; rgb[(y * R.w + x) * 3 + 1] = c[1]; rgb[(y * R.w + x) * 3 + 2] = c[2];
    }
    const dot = (px, py, col, rad) => { for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { const X = Math.round((px - x0) / cell) + dx, Y = Math.round((py - y0) / cell) + dy; if (X < 0 || Y < 0 || X >= R.w || Y >= R.h) continue; rgb[(Y * R.w + X) * 3] = col[0]; rgb[(Y * R.w + X) * 3 + 1] = col[1]; rgb[(Y * R.w + X) * 3 + 2] = col[2]; } };
    for (const p of out.prov) { dot(p.c[0], p.c[1], [255, 255, 255], 1); dot(p.s[0], p.s[1], [200, 0, 0], 1); }
    for (const a of anchors) dot(a.x, a.y, [255, 255, 0], 1);
    png(file, R.w, R.h, rgb);
  };
  draw(path.join(DBG, 'world.png'), -180, 78, 180, -56, 10);
  draw(path.join(DBG, 'europe.png'), -12, 72, 50, 33, 2.2);
  draw(path.join(DBG, 'germany.png'), 4.5, 56.2, 25.5, 46.5, 0.7);
  draw(path.join(DBG, 'asia.png'), 60, 60, 150, -12, 3.2);
  draw(path.join(DBG, 'america.png'), -130, 55, -50, 5, 3);
  console.log('Debug geschrieben nach', DBG);
}
