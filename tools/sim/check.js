// Hearts of Copper – prüft, ob alle im Code genannten Provinzen auf der Karte existieren und zum richtigen Staat gehören
// Aufruf: node tools/sim/check.js
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
global.window = global;
const files = ['js/core/util.js', 'js/data/map.js', 'js/data/defs.js', 'js/data/countries.js', 'js/data/tech.js', 'js/core/world.js', 'js/core/diplo.js', 'js/core/eco.js', 'js/core/mil.js', 'js/core/navair.js', 'js/core/pol.js', 'js/data/focus.js', 'js/data/events.js', 'js/core/ai.js', 'js/core/sim.js'];
for (const f of files) (0, eval)(fs.readFileSync(path.join(root, f), 'utf8'));
const H = global.HOC, D = H.D;
H.S.start('SWI', { seed: 1, hist: true, observer: true });
const G = H.G, M = H.M;
const bad = [];
const has = (n) => M.byName[n] !== undefined;
const need = (n, where) => { if (!has(n)) bad.push('fehlt: ' + n + ' (' + where + ')'); };
// Quelltext: pid('X'), owns('T', 'X'), holds('T','X'), byName['X']
const rx = [/\bpid\(\s*'((?:[^'\\]|\\.)+)'\s*\)/g, /\b(?:owns|holds)\(\s*'[A-Z]{3}'\s*,\s*'((?:[^'\\]|\\.)+)'\s*\)/g, /byName\[\s*'((?:[^'\\]|\\.)+)'\s*\]/g];
for (const f of files.filter((x) => !x.endsWith('map.js'))) {
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  for (const r of rx) for (const m of src.matchAll(r)) need(m[1].replace(/\\'/g, "'"), f);
}
for (const t in D.CLAIMS) for (const n of D.CLAIMS[t]) need(n, 'CLAIMS ' + t);
for (const n of D.REICH1914 || []) need(n, 'REICH1914');
for (const t in D.C) {
  const d = D.C[t]; if (d.dormant) continue;
  if (d.cap) { need(d.cap, 'Hauptstadt ' + t); if (has(d.cap) && G.P[M.byName[d.cap]].o !== t) bad.push('Hauptstadt ' + d.cap + ' von ' + t + ' gehört ' + G.P[M.byName[d.cap]].o); }
  for (const o of d.oob || []) if (o[2]) { need(o[2], 'Truppen ' + t); if (has(o[2]) && G.P[M.byName[o[2]]].o !== t && !H.Dp.friendly(t, G.P[M.byName[o[2]]].o)) bad.push('Truppen von ' + t + ' in ' + o[2] + ' (gehört ' + G.P[M.byName[o[2]]].o + ')'); }
  for (const fl of d.fl || []) need(fl[1], 'Flotte ' + t);
}
// Staaten ohne Provinz
for (const t in G.C) if (G.C[t].on && !G.P.some((p) => p.o === t)) bad.push('Staat ohne Provinz: ' + t);
// Fokusbäume und Forschung
require('./check-focus.js')(H, bad, root);
console.log(M.NP + ' Provinzen, ' + Object.keys(G.C).filter((t) => G.C[t].on).length + ' Staaten');
console.log(bad.length ? [...new Set(bad)].join('\n') : 'Alles in Ordnung');
