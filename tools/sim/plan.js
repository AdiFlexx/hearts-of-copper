// Prüfskript: Schlachtplan des Spielers (Deutschland gegen Polen 1939)
// Aufruf: node tools/sim/plan.js [ohne-plan]
'use strict';
const fs = require('fs'), path = require('path'); const root = path.resolve(__dirname, '../..'); global.window = global;
for (const f of ['js/core/util.js', 'js/data/map.js', 'js/data/defs.js', 'js/data/countries.js', 'js/data/tech.js', 'js/core/world.js', 'js/core/diplo.js', 'js/core/eco.js', 'js/core/mil.js', 'js/core/navair.js', 'js/core/pol.js', 'js/data/focus.js', 'js/data/events.js', 'js/core/ai.js', 'js/core/sim.js']) (0, eval)(fs.readFileSync(path.join(root, f), 'utf8'));
const H = global.HOC, U = H.U;
const noPlan = process.argv.includes('ohne-plan');
H.on('toast', (t) => console.log('  [Meldung]', t));
H.S.start('GER', { seed: 3, hist: true, observer: true });
const G = H.G, M = H.M, c = G.C.GER;
// bis Juli 1939 läuft alles von selbst (der Spieler-Fokus wird hier nicht gesteuert)
const until = U.hourOf('1939-07-15'); while (G.hour < until) H.S.tick();
G.opts.observer = false; // ab hier führt der „Spieler“ das Heer
const a = H.Mi.newArmy(c, 'Heeresgruppe Süd');
for (const id in G.U) { const u = G.U[id]; if (u.o === 'GER') u.army = a.id; }
const mine = (t) => t === 'GER' || H.Dp.friendly('GER', t);
const fr = []; for (let i = 0; i < M.NP; i++) if (mine(G.P[i].c) && M.P[i].nb.some((n) => !n.strait && G.P[n.id].c === 'POL')) fr.push(i);
const goal = ['Warschau'].map((n) => M.byName[n]);
if (noPlan) a.order.t = 'atk';
else { a.plan = { fr, gl: goal, exec: false, pb: 0, n0: fr.length }; a.order.t = 'plan'; }
console.log('Front:', fr.map((i) => M.P[i].name).join(', '));
const rep = () => {
  const P = a.plan; let inPos = 0, n = 0; for (const id in G.U) { const u = G.U[id]; if (u.o !== 'GER') continue; n++; if (P && P.fr.indexOf(u.loc) >= 0 && !u.path.length) inPos++; }
  const pol = H.W.ownedBy('POL'), held = pol.filter((i) => G.P[i].c === 'POL').length;
  console.log(U.dateStr(G.hour, true).padEnd(12), 'Div', n, P ? 'in Stellung ' + inPos + ' Planung ' + Math.round(P.pb * 100) + '% ' + (P.exec ? 'ANGRIFF' : 'halten') + ' Front ' + P.fr.length : 'Auto-Angriff', '| Polen hält', held + '/' + pol.length, 'Warschau', G.P[M.byName.Warschau].c, '| Gefechte', Object.keys(G.battles).length);
};
for (let d = 0; d < 48; d += 6) { for (let h = 0; h < 24 * 6; h++) H.S.tick(); rep(); }
// Kriegsbeginn
if (!H.Dp.atWar('GER', 'POL')) H.Dp.declareWar('GER', 'POL', {});
if (a.plan) a.plan.exec = true;
for (let d = 0; d < 60 && G.C.POL.on; d += 4) { for (let h = 0; h < 24 * 4; h++) H.S.tick(); rep(); }
console.log('Polen', G.C.POL.on ? 'kämpft noch' : 'besiegt', U.dateStr(G.hour));
