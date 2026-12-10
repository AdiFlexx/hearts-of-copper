// Prüfskript: Polenfeldzug 1939 im Detail
'use strict';
const fs = require('fs'), path = require('path'); const root = path.resolve(__dirname, '../..'); global.window = global;
for (const f of ['js/core/util.js', 'js/data/map.js', 'js/data/defs.js', 'js/data/countries.js', 'js/data/tech.js', 'js/core/world.js', 'js/core/diplo.js', 'js/core/eco.js', 'js/core/mil.js', 'js/core/navair.js', 'js/core/pol.js', 'js/data/focus.js', 'js/data/events.js', 'js/core/ai.js', 'js/core/sim.js']) (0, eval)(fs.readFileSync(path.join(root, f), 'utf8'));
const H = global.HOC, U = H.U; H.S.start('SWI', { seed: 1, hist: true, observer: true }); const G = H.G, M = H.M;
const until = U.hourOf(process.argv[2] || '1939-09-01'); while (G.hour < until) H.S.tick();
const A = process.argv[3] || 'GER', B = process.argv[4] || 'POL';
const snap = () => {
  const at = {}, bt = {}; let aFront = 0, aTot = 0, bTot = 0, aOrg = 0, aAtk = 0, aMov = 0;
  for (const id in G.U) { const u = G.U[id]; if (u.loc >= M.NP) continue; const P = M.P[u.loc];
    if (u.o === A) { aTot++; aOrg += u.org; if (u.atk >= 0) aAtk++; else if (u.path.length) aMov++; if (P.nb.some((n) => G.P[n.id].c === B)) { aFront++; at[P.name] = (at[P.name] || 0) + 1; } }
    if (u.o === B) { bTot++; bt[P.name] = (bt[P.name] || 0) + 1; } }
  const held = H.W.ownedBy(B).filter((i) => G.P[i].c === B).length, tot = H.W.ownedBy(B).length;
  console.log(U.dateStr(G.hour, true).padEnd(12), A, 'div', aTot, 'an Front', aFront, 'Angriff', aAtk, 'Marsch', aMov, 'Org', (aOrg / Math.max(1, aTot)).toFixed(2), 'Fuel', G.C[A].x.fuel.toFixed(2), '|', B, 'div', bTot, 'hält', held + '/' + tot, 'lost', Math.round(H.Dp.lostFrac(B) * 100) + '%', '| Gefechte', Object.values(G.battles).filter((b) => (b.a === A && G.P[b.p].c === B) || (b.a === B)).length);
  console.log('   ' + A + ':', JSON.stringify(at)); console.log('   ' + B + ':', JSON.stringify(bt));
};
const days = parseInt(process.argv[5] || '60', 10), stepD = parseInt(process.argv[6] || '10', 10);
snap(); for (let d = 0; d < days; d += stepD) { for (let h = 0; h < 24 * stepD; h++) H.S.tick(); if (!G.C[B].on) { console.log(B, 'besiegt am', U.dateStr(G.hour)); break; } snap(); }
