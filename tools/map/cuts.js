// Hearts of Copper – Vorstufe des Kartenbaus
// Erzeugt Schnittpolygone, mit denen große Verwaltungseinheiten in mehrere Provinzen geteilt werden:
//  1) Voronoi-Zellen (mit natürlich „verrauschten“ Kanten) für Einheiten, in denen mehrere Provinz-Keime liegen
//  2) frei gezeichnete historische Regionen (Danzig, Nordschleswig …)
// Aufruf: node cuts.js <admin1_pip.topojson> <outDir>
'use strict';
const fs = require('fs');
const path = require('path');
const { Delaunay } = require('d3-delaunay');
const S = require('./seeds.js');
const CV = require('./cover.js');
const [, , TOPO, OUTDIR] = process.argv;

const W = 16384, LAT_N = 78, LAT_S = -56, RAD = Math.PI / 180;
const mill = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD));
const M_TOP = mill(LAT_N), M_BOT = mill(LAT_S), K = W / (2 * Math.PI);
const H = Math.round((M_TOP - M_BOT) * K);
const proj = (lon, lat) => [(lon + 180) / 360 * W, (M_TOP - mill(Math.max(LAT_S, Math.min(LAT_N, lat)))) * K];
const unproj = (x, y) => [x / W * 360 - 180, 2.5 * (Math.atan(Math.exp(0.8 * (M_TOP - y / K))) - Math.PI / 4) / RAD];
const pip = (pts, x, y) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
};

const topo = JSON.parse(fs.readFileSync(TOPO, 'utf8'));
const layer = Object.values(topo.objects)[0];
const { scale, translate } = topo.transform;
const arcsLL = topo.arcs.map((a) => { let x = 0, y = 0; return a.map((p) => { x += p[0]; y += p[1]; return [x * scale[0] + translate[0], y * scale[1] + translate[1]]; }); });
const ringLL = (ring) => { const out = []; for (const r of ring) { const a = r >= 0 ? arcsLL[r] : arcsLL[~r].slice().reverse(); for (let i = out.length ? 1 : 0; i < a.length; i++) out.push(a[i]); } return out; };
const units = layer.geometries.map((g) => {
  const polys = (!g.arcs ? [] : g.type === 'Polygon' ? [g.arcs] : g.arcs).map((p) => p.map(ringLL));
  const bb = [999, 999, -999, -999];
  for (const p of polys) for (const q of p[0]) { if (q[0] < bb[0]) bb[0] = q[0]; if (q[1] < bb[1]) bb[1] = q[1]; if (q[0] > bb[2]) bb[2] = q[0]; if (q[1] > bb[3]) bb[3] = q[1]; }
  return { code: g.properties.adm1_code, iso: g.properties.iso_3166_2, name: g.properties.name, admin: g.properties.admin, polys, bb };
});
const unitAt = (lon, lat) => {
  for (const u of units) {
    if (lon < u.bb[0] || lon > u.bb[2] || lat < u.bb[1] || lat > u.bb[3]) continue;
    for (const p of u.polys) if (pip(p[0], lon, lat) && !p.slice(1).some((h) => pip(h, lon, lat))) return u;
  }
  // Küstenpunkte liegen in der vereinfachten Fassung manchmal knapp im Wasser: nächste Einheit suchen
  let bd = 0.35, bu = null;
  for (const u of units) {
    if (lon < u.bb[0] - 0.4 || lon > u.bb[2] + 0.4 || lat < u.bb[1] - 0.4 || lat > u.bb[3] + 0.4) continue;
    for (const p of u.polys) for (const q of p[0]) { const d = Math.hypot((q[0] - lon) * Math.cos(lat * RAD), q[1] - lat); if (d < bd) { bd = d; bu = u; } }
  }
  return bu;
};
const cutAt = (lon, lat, iso) => { for (const [n, c] of Object.entries(S.CUTS)) if (c.only.includes(iso) && pip(c.poly, lon, lat)) return n; return null; };

// Punkte je logischer Einheit sammeln
const pts = [];
for (const s of S.SEEDS) for (const [lon, lat] of [[s.lon, s.lat], ...s.ext]) {
  const u = unitAt(lon, lat);
  if (!u) { if (lon !== s.lon) console.log('WARN Zusatzpunkt ohne Einheit', s.name, lon, lat); continue; }
  if (CV.covered({ admin: u.admin, iso_3166_2: u.iso })) continue; // fein aufgelöst: Zuordnung statt Voronoi
  const cut = cutAt(lon, lat, u.iso);
  pts.push({ seed: s.name, lon, lat, key: u.code + (cut ? '|' + cut : ''), unit: u });
}
const byKey = {};
for (const p of pts) (byKey[p.key] = byKey[p.key] || []).push(p);
const multi = Object.keys(byKey).filter((k) => new Set(byKey[k].map((p) => p.seed)).size > 1);
const split = pts.filter((p) => multi.includes(p.key));
console.log('Geteilte Einheiten:', multi.length, '| Teilungspunkte:', split.length);
console.log(multi.map((k) => byKey[k][0].unit.name + ': ' + [...new Set(byKey[k].map((p) => p.seed))].join('/')).join(' | '));

// Voronoi mit verrauschten Kanten
const P = split.map((p) => proj(p.lon, p.lat));
const del = Delaunay.from(P);
const vor = del.voronoi([0, 0, W, H]);
const onEdge = (p) => p[0] < 0.01 || p[0] > W - 0.01 || p[1] < 0.01 || p[1] > H - 0.01;
const rngFor = (a, b) => {
  let h = 2166136261;
  for (const v of [a[0], a[1], b[0], b[1]]) { h ^= Math.round(v * 10); h = Math.imul(h, 16777619); h ^= h >>> 13; }
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), h | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};
const sub = (a, b, rand, depth, out) => {
  if (depth <= 0) { out.push(a); return; }
  const off = (rand() - 0.5) * 0.34;
  const m = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * off, (a[1] + b[1]) / 2 + (b[0] - a[0]) * off];
  sub(a, m, rand, depth - 1, out); sub(m, b, rand, depth - 1, out);
};
const noisyEdge = (a, b) => {
  if (onEdge(a) && onEdge(b)) return [a];
  const fwd = a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]);
  const A = fwd ? a : b, B = fwd ? b : a;
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const depth = Math.max(0, Math.min(6, Math.floor(Math.log2(len / 8))));
  const line = []; sub(A, B, rngFor(A, B), depth, line); line.push(B);
  if (!fwd) line.reverse();
  line.pop();
  return line;
};
const clipRect = (poly, x0, y0, x1, y1) => {
  const edges = [[(p) => p[0] >= x0, (a, b) => [x0, a[1] + (b[1] - a[1]) * (x0 - a[0]) / (b[0] - a[0])]], [(p) => p[0] <= x1, (a, b) => [x1, a[1] + (b[1] - a[1]) * (x1 - a[0]) / (b[0] - a[0])]],
    [(p) => p[1] >= y0, (a, b) => [a[0] + (b[0] - a[0]) * (y0 - a[1]) / (b[1] - a[1]), y0]], [(p) => p[1] <= y1, (a, b) => [a[0] + (b[0] - a[0]) * (y1 - a[1]) / (b[1] - a[1]), y1]]];
  let out = poly;
  for (const [inside, isect] of edges) {
    const inp = out; out = [];
    for (let i = 0; i < inp.length; i++) {
      const a = inp[i], b = inp[(i + 1) % inp.length];
      const ia = inside(a), ib = inside(b);
      if (ia) out.push(a);
      if (ia !== ib) out.push(isect(a, b));
    }
    if (!out.length) break;
  }
  return out;
};
const feats = [];
split.forEach((sp, i) => {
  const cell = vor.cellPolygon(i);
  if (!cell) return;
  let ring = [];
  for (let k = 0; k + 1 < cell.length; k++) for (const q of noisyEdge(cell[k], cell[k + 1])) ring.push(q);
  // auf die Umgebung der eigenen Einheit begrenzen
  const bbs = byKey[sp.key].map((p) => p.unit.bb);
  const m = 0.5;
  const a = proj(Math.min(...bbs.map((b) => b[0])) - m, Math.max(...bbs.map((b) => b[3])) + m);
  const b = proj(Math.max(...bbs.map((b) => b[2])) + m, Math.min(...bbs.map((b) => b[1])) - m);
  ring = clipRect(ring, a[0], a[1], b[0], b[1]);
  if (ring.length < 3) return;
  const ll = ring.map((q) => unproj(q[0], q[1]).map((v) => +v.toFixed(6)));
  ll.push(ll[0]);
  feats.push({ type: 'Feature', properties: { cell: i }, geometry: { type: 'Polygon', coordinates: [ll] } });
});
fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, 'cells.geojson'), JSON.stringify({ type: 'FeatureCollection', features: feats }));
fs.writeFileSync(path.join(OUTDIR, 'cuts.geojson'), JSON.stringify({
  type: 'FeatureCollection',
  features: Object.entries(S.CUTS).map(([n, c]) => ({ type: 'Feature', properties: { cut: n }, geometry: { type: 'Polygon', coordinates: [[...c.poly, c.poly[0]]] } })),
}));
fs.writeFileSync(path.join(OUTDIR, 'splitinfo.json'), JSON.stringify({ multi, pts: split.map((p) => ({ seed: p.seed, key: p.key, lon: p.lon, lat: p.lat })) }));
console.log('Zellen:', feats.length);
