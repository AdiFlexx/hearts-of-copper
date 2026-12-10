// Hearts of Copper – Simulation ohne Oberfläche (zum Testen und Ausbalancieren)
// Aufruf: node tools/sim/run.js [Jahre] [Spieler-Tag] [seed] [--free]
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
global.window = global;
const files = ['js/core/util.js', 'js/data/map.js', 'js/data/defs.js', 'js/data/countries.js', 'js/data/tech.js', 'js/core/world.js', 'js/core/diplo.js', 'js/core/eco.js', 'js/core/mil.js', 'js/core/navair.js', 'js/core/pol.js', 'js/data/focus.js', 'js/data/events.js', 'js/core/ai.js', 'js/core/sim.js'];
for (const f of files) { const code = fs.readFileSync(path.join(root, f), 'utf8'); (0, eval)(code); }
const H = global.HOC, U = H.U;
const years = parseFloat(process.argv[2] || '4');
const player = process.argv[3] || 'SWI';
const seed = parseInt(process.argv[4] || '12345', 10);
const free = process.argv.includes('--free');
const quiet = process.argv.includes('--quiet');
H.on('news', (n) => { if (!quiet && (n.k === 'war' || n.k === 'cap' || n.k === 'peace' || n.k === 'dip')) console.log(U.dateStr(n.h, true).padEnd(13), n.t); });
const t0 = Date.now();
H.S.start(player, { seed, hist: !free, observer: true });
const G = H.G;
console.log('Start:', Object.keys(G.C).filter((t) => G.C[t].on).length, 'Staaten,', Object.keys(G.U).length, 'Divisionen,', G.F.length, 'Flotten');
const report = () => {
  const row = (t) => { const c = G.C[t]; if (!c.on) return t + ' –'; const x = c.x; return t + ' ' + x.civ + '/' + x.mil + '/' + x.dock + ' div' + (x.divs || 0) + ' mp' + U.fmt(Math.max(0, x.mp)) + ' ws' + Math.round(c.ws * 100) + ' st' + Math.round(c.stab * 100) + (H.Dp.inWar(t) ? ' ⚔' + Math.round(H.Dp.lostFrac(t) * 100) + '%' : ''); };
  console.log('== ' + U.dateStr(G.hour) + ' | Spannung ' + Math.round(G.tension) + ' | Div ' + Object.keys(G.U).length + ' | Gefechte ' + Object.keys(G.battles).length + ' | ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
  console.log('   ' + ['GER', 'SOV', 'ENG', 'FRA'].map(row).join(' | '));
  console.log('   ' + ['ITA', 'USA', 'JAP', 'CHI'].map(row).join(' | '));
};
const total = Math.round(years * 8766);
for (let h = 0; h < total; h++) {
  H.S.tick();
  if (G.hour % (24 * 183) === 0) report();
}
report();
console.log('Kriege:', G.wars.map((w) => w.n + ' [' + w.A.join(',') + ' vs ' + w.B.join(',') + ']').join(' ; '));
console.log('Verluste (Tsd.):', ['GER', 'SOV', 'ENG', 'FRA', 'ITA', 'USA', 'JAP', 'CHI', 'POL'].map((t) => t + ' ' + Math.round(G.C[t].cas / 1000)).join(', '));
console.log('Untergegangen:', Object.keys(G.C).filter((t) => !G.C[t].on && !H.D.C[t].dormant).join(', '));
console.log('Laufzeit', ((Date.now() - t0) / 1000).toFixed(1) + 's, Spielstand', Math.round(H.S.serialize().length / 1024) + 'KB');
