/* Hearts of Copper – Ablauf der Simulation, Speichern und Laden */
(function () {
  'use strict';
  const H = window.HOC, D = H.D, U = H.U;
  const S = (H.S = {});
  let hooked = false;

  S.init = function () {
    if (hooked) return; hooked = true;
    H.on('war', (a, b, w) => D.SCRIPT.onWar(a, b, w));
    H.on('peace', (l, v) => D.SCRIPT.onPeace(l, v));
  };

  S.start = function (player, opts) {
    S.init();
    H.W.newGame(player, opts);
    const G = H.G, c = G.C[player];
    // Armeen des Spielers bilden (je Region eine Armee)
    if (c && c.on && !G.opts.observer) {
      const by = {};
      for (const u of H.Mi.unitsOf(player)) { const r = u.loc < H.M.NP ? H.M.P[u.loc].region : 'SEE'; (by[r] = by[r] || []).push(u); }
      const regs = Object.keys(by).sort((a, b) => by[b].length - by[a].length);
      for (const r of regs) {
        const list = by[r]; const parts = Math.max(1, Math.round(list.length / 14));
        list.sort((a, b) => H.M.P[a.loc].c[0] - H.M.P[b.loc].c[0]);
        for (let k = 0; k < parts; k++) {
          const a = H.Mi.newArmy(c, null); a.n = c.armies.length + '. Armee' + (regs.length > 1 ? ' (' + H.M.regions[r] + ')' : '');
          for (const u of list.slice(Math.floor(k * list.length / parts), Math.floor((k + 1) * list.length / parts))) u.army = a.id;
        }
      }
    }
    H.E.recalcAll(); H.E.trade(); H.E.recalcAll();
    H.emit('newgame');
    return G;
  };

  // ---------- eine Stunde ----------
  S.tick = function () {
    const G = H.G; G.hour++;
    H.Mi.hour();
    H.Mi.hourBattles();
    H.AI.hour(G.hour);
    if (G.hour % 24 === 0) S.day();
  };
  S.day = function () {
    const G = H.G, day = G.hour / 24, rt = H.rt;
    H.N.day();
    H.N.airDay();
    H.E.recalcAll();
    if (day % 7 === 0) { H.E.trade(); H.Dp.weekly(); }
    for (const tag in G.C) { const c = G.C[tag]; if (!c.on || c.capit) continue; H.E.day(c); H.AI.day(c, day); }
    H.Mi.day();
    D.SCRIPT.daily();
    if (day % 5 === 0) for (const tag in G.C) if (G.C[tag].on && !G.C[tag].capit && H.Dp.inWar(tag)) H.Dp.checkCapitulation(tag);
    if (day % 2 === 0) H.Mi.refreshVis();
    if (day % 30 === 0) H.Dp.checkVictory();
    rt.stamp++;
    H.emit('day', day);
    const d = U.dateOf(G.hour); if (d.getUTCDate() === 1) H.emit('month', d.getUTCMonth(), d.getUTCFullYear());
  };
  S.run = function (hours) { for (let i = 0; i < hours; i++) S.tick(); };

  // ---------- Speichern / Laden ----------
  S.serialize = function () { return JSON.stringify(H.G); };
  S.deserialize = function (str) {
    S.init();
    const G = JSON.parse(str);
    if (!G || !G.C || !G.P || G.P.length !== H.W.prepMap().NP) throw new Error('Spielstand passt nicht zu dieser Version der Karte.');
    H.G = G;
    H.W.rebuildRt();
    H.E.recalcAll();
    H.N.day(); H.N.airDay();
    H.E.recalcAll();
    H.Mi.refreshSupply(); H.Mi.refreshVis();
    H.emit('loaded');
    return G;
  };
  const KEY = 'hoc_save_';
  S.slots = function () {
    const out = [];
    try { for (const k of ['auto', '1', '2', '3']) { const m = localStorage.getItem(KEY + k + '_meta'); const meta = m ? JSON.parse(m) : null; out.push({ k, meta, old: !!meta && meta.np !== H.W.prepMap().NP }); } } catch (e) { /* kein Speicher verfügbar */ }
    return out;
  };
  // gzip über CompressionStream (moderne Browser), sonst unkomprimiert
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = (s) => { const bin = atob(s), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8; };
  S.pack = function (str) {
    if (typeof CompressionStream === 'undefined') return Promise.resolve(str);
    const cs = new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Response(cs).arrayBuffer().then((ab) => 'gz:' + b64(new Uint8Array(ab))).catch(() => str);
  };
  S.unpack = function (s) {
    if (s.slice(0, 3) !== 'gz:') return Promise.resolve(s);
    const ds = new Blob([unb64(s.slice(3))]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(ds).text();
  };
  S.save = function (slot) {
    const G = H.G; const str = S.serialize();
    const meta = JSON.stringify({ tag: G.player, name: H.W.name(G.player), date: U.dateStr(G.hour), t: Date.now(), kb: Math.round(str.length / 1024), np: H.M.NP });
    return S.pack(str).then((data) => {
      try { localStorage.setItem(KEY + slot, data); localStorage.setItem(KEY + slot + '_meta', meta); return true; } catch (e) { console.warn('Speichern fehlgeschlagen', e); return false; }
    });
  };
  S.load = function (slot) {
    let s = null; try { s = localStorage.getItem(KEY + slot); } catch (e) { /* kein Speicher */ }
    if (!s) return Promise.resolve(false);
    return S.unpack(s).then((str) => { S.deserialize(str); return true; });
  };
  S.remove = function (slot) { try { localStorage.removeItem(KEY + slot); localStorage.removeItem(KEY + slot + '_meta'); } catch (e) { /* egal */ } };
})();
