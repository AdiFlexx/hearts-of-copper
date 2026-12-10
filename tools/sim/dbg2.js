'use strict';
const fs = require('fs'), path = require('path'); const root = path.resolve(__dirname, '../..'); global.window = global;
for (const f of ['js/core/util.js', 'js/data/map.js', 'js/data/defs.js', 'js/data/countries.js', 'js/data/tech.js', 'js/core/world.js', 'js/core/diplo.js', 'js/core/eco.js', 'js/core/mil.js', 'js/core/navair.js', 'js/core/pol.js', 'js/data/focus.js', 'js/data/events.js', 'js/core/ai.js', 'js/core/sim.js']) (0, eval)(fs.readFileSync(path.join(root, f), 'utf8'));
const H = global.HOC, U = H.U; H.S.start('SWI', { seed: 1, hist: true, observer: true }); const G = H.G, M = H.M;
const until = U.hourOf(process.argv[2]); while (G.hour < until) H.S.tick();
const out = new Function('H', 'G', 'U', 'M', 'D', process.argv[3])(H, G, U, M, H.D);
console.log(typeof out === 'string' ? out : JSON.stringify(out));
