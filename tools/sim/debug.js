// Hearts of Copper – kleines Prüfskript: lädt die Simulation und führt Code aus einer Datei oder von der Kommandozeile aus.
// Aufruf: node tools/sim/debug.js <Jahre> "<JS-Ausdruck mit H, G, U>"
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
global.window = global;
const files = ['js/core/util.js', 'js/data/map.js', 'js/data/defs.js', 'js/data/countries.js', 'js/data/tech.js', 'js/core/world.js', 'js/core/diplo.js', 'js/core/eco.js', 'js/core/mil.js', 'js/core/navair.js', 'js/core/pol.js', 'js/data/focus.js', 'js/data/events.js', 'js/core/ai.js', 'js/core/sim.js'];
for (const f of files) (0, eval)(fs.readFileSync(path.join(root, f), 'utf8'));
const H = global.HOC, U = H.U;
H.S.start('SWI', { seed: 1, hist: true, observer: true });
const G = H.G;
const years = parseFloat(process.argv[2] || '1');
for (let h = 0; h < Math.round(years * 8766); h++) H.S.tick();
const out = new Function('H', 'G', 'U', 'D', 'return (' + process.argv[3] + ')')(H, G, U, H.D);
console.log(typeof out === 'string' ? out : JSON.stringify(out, null, 1));
