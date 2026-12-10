// Hearts of Copper – feine Verwaltungseinheiten (geoBoundaries) für den Kartenbau vorbereiten.
// Moderne Kreise/Bezirke dienen nur als Bausteine; ihre Zuordnung zu Staaten und Provinzen von 1936
// steht in tools/map/assign/*.json.
// Aufruf: node adm2prep.js <admin1_pip.topojson> <outDir> ISO3:datei.geojson [...]
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('./seeds.js');
const [, , TOPO, OUTDIR, ...FILES] = process.argv;
const RAD = Math.PI / 180;

// Welche Teile eines Landes fein aufgelöst werden (nach Natural-Earth-Elterneinheit). null = ganzes Land
const KEEP = {
  DEU: null, POL: null, CZE: null, SVK: null, LTU: null, DNK: null,
  BLR: ['BY-MI', 'BY-VI'], UKR: ['UA-51'], RUS: ['RU-PSK', 'RU-LEN', 'RU-KR', 'RU-MUR'],
  CHN: ['CN-NM', 'CN-HE', 'CN-BJ', 'CN-TJ', 'CN-SN', 'CN-LN'],
};

const pip = (pts, x, y) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const ringAreaKm = (pts) => { let s = 0; for (let i = 0, n = pts.length; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; s += (b[0] - a[0]) * RAD * (2 + Math.sin(a[1] * RAD) + Math.sin(b[1] * RAD)); } return Math.abs(s) * 6371 * 6371 / 2; };
const ringCentroid = (pts) => { let a = 0, cx = 0, cy = 0; for (let i = 0, n = pts.length; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; const f = p[0] * q[1] - q[0] * p[1]; a += f; cx += (p[0] + q[0]) * f; cy += (p[1] + q[1]) * f; } return Math.abs(a) < 1e-12 ? pts[0] : [cx / (3 * a), cy / (3 * a)]; };
// sicherer Innenpunkt: Mitte der breitesten Sehne auf Höhe des Schwerpunkts
const inner = (ring) => {
  const c = ringCentroid(ring); if (pip(ring, c[0], c[1])) return c;
  const y = c[1]; const xs = [];
  for (let i = 0, n = ring.length; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); }
  xs.sort((p, q) => p - q); let best = c, bw = -1;
  for (let k = 0; k + 1 < xs.length; k += 2) if (xs[k + 1] - xs[k] > bw) { bw = xs[k + 1] - xs[k]; best = [(xs[k] + xs[k + 1]) / 2, y]; }
  return best;
};

// Natural-Earth-Einheiten
const topo = JSON.parse(fs.readFileSync(TOPO, 'utf8'));
const layer = Object.values(topo.objects)[0];
const { scale, translate } = topo.transform;
const arcsLL = topo.arcs.map((a) => { let x = 0, y = 0; return a.map((p) => { x += p[0]; y += p[1]; return [x * scale[0] + translate[0], y * scale[1] + translate[1]]; }); });
const ringLL = (ring) => { const out = []; for (const r of ring) { const a = r >= 0 ? arcsLL[r] : arcsLL[~r].slice().reverse(); for (let i = out.length ? 1 : 0; i < a.length; i++) out.push(a[i]); } return out; };
const ne = layer.geometries.map((g) => {
  const polys = (!g.arcs ? [] : g.type === 'Polygon' ? [g.arcs] : g.arcs).map((p) => p.map(ringLL));
  const bb = [999, 999, -999, -999];
  for (const p of polys) for (const q of p[0]) { if (q[0] < bb[0]) bb[0] = q[0]; if (q[1] < bb[1]) bb[1] = q[1]; if (q[0] > bb[2]) bb[2] = q[0]; if (q[1] > bb[3]) bb[3] = q[1]; }
  return { p: g.properties, polys, bb };
});
const neAt = (lon, lat) => {
  for (const u of ne) {
    if (lon < u.bb[0] || lon > u.bb[2] || lat < u.bb[1] || lat > u.bb[3]) continue;
    for (const p of u.polys) if (pip(p[0], lon, lat) && !p.slice(1).some((h) => pip(h, lon, lat))) return u;
  }
  let bd = 0.5, bu = null;
  for (const u of ne) {
    if (lon < u.bb[0] - 0.6 || lon > u.bb[2] + 0.6 || lat < u.bb[1] - 0.6 || lat > u.bb[3] + 0.6) continue;
    for (const p of u.polys) for (const q of p[0]) { const d = Math.hypot((q[0] - lon) * Math.cos(lat * RAD), q[1] - lat); if (d < bd) { bd = d; bu = u; } }
  }
  return bu;
};
const ownerNow = (p) => S.ISO[p.iso_3166_2] || S.REGION[p.admin + '|' + (p.region || '')] || S.ADMIN[p.admin] || null;

fs.mkdirSync(path.join(OUTDIR, 'units'), { recursive: true });
const feats = [];
for (const spec of FILES) {
  const i = spec.indexOf(':'); const iso3 = spec.slice(0, i), file = spec.slice(i + 1);
  const gj = JSON.parse(fs.readFileSync(file, 'utf8'));
  const rows = [];
  gj.features.forEach((f, idx) => {
    const g = f.geometry; if (!g) return;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    let big = null, ba = -1, area = 0;
    for (const p of polys) { const a = ringAreaKm(p[0]); area += a; if (a > ba) { ba = a; big = p[0]; } }
    if (!big) return;
    const c = inner(big);
    const par = neAt(c[0], c[1]);
    const piso = par ? par.p.iso_3166_2 : '';
    if (KEEP[iso3] && !KEEP[iso3].includes(piso)) return;
    const id = iso3 + idx;
    const name = String(f.properties.shapeName || '').replace(/[\t\n]/g, ' ');
    feats.push({ type: 'Feature', properties: { g2: id, g2n: name, g2c: iso3 }, geometry: g });
    const own = par ? ownerNow(par.p) : null;
    rows.push([id, name, c[0].toFixed(3), c[1].toFixed(3), Math.round(area), par ? par.p.name : '?', piso, own ? own[0] : '?'].join('\t'));
  });
  fs.writeFileSync(path.join(OUTDIR, 'units', iso3 + '.tsv'), 'id\tname\tlon\tlat\tkm2\tne_adm1\tne_iso\towner_now\n' + rows.join('\n') + '\n');
  console.log(iso3, rows.length, 'Einheiten');
}
fs.writeFileSync(path.join(OUTDIR, 'adm2.geojson'), JSON.stringify({ type: 'FeatureCollection', features: feats }));
// Natural-Earth-Liste (für die Besitzerprüfung)
const rows = ne.map((u) => {
  let big = null, ba = -1, area = 0; for (const p of u.polys) { const a = ringAreaKm(p[0]); area += a; if (a > ba) { ba = a; big = p[0]; } }
  const c = big ? inner(big) : [0, 0]; const own = ownerNow(u.p);
  return [u.p.iso_3166_2 || '', u.p.adm1_code, String(u.p.name).replace(/\t/g, ' '), u.p.admin, u.p.region || '', c[0].toFixed(2), c[1].toFixed(2), Math.round(area), own ? own[0] : '-'].join('\t');
});
fs.writeFileSync(path.join(OUTDIR, 'units', 'NE.tsv'), 'iso\tadm1_code\tname\tadmin\tregion\tlon\tlat\tkm2\towner_now\n' + rows.join('\n') + '\n');
console.log('feine Einheiten gesamt', feats.length);
