/* Hearts of Copper – Weltaufbau: Karte vorbereiten, neues Spiel anlegen, Laufzeit-Indizes */
(function () {
  'use strict';
  const H = window.HOC, D = H.D, U = H.U;
  const W = (H.W = {});

  const INFRA = { WEU: 4, CEU: 4, BRI: 4, ITA: 3, IBE: 2, SCA: 3, EEU: 3, BAL: 2, ANA: 2, NRU: 2, WRU: 3, UKR: 3, SRU: 2, URA: 2, SIB: 1, FEA: 1, CAS: 1, MEA: 1, PER: 1, EGY: 2, NAF: 1, WAF: 1, CAF: 1, EAF: 1, SAF: 2, IND: 2, SEA: 1, NCH: 2, SCH: 2, WCH: 1, JPN: 4, INS: 1, OCE: 2, ENA: 4, WNA: 3, CAN: 2, CAM: 1, NSA: 1, SSA: 2, NAT: 1 };
  const FORTS = { 'Metz': 3, 'Straßburg': 3, 'Nancy': 1, 'Sudetenland': 3, 'Troppau': 2, 'Znaim': 1, 'Brünn': 1, 'Lüttich': 2, 'Bern': 2, 'Zürich': 1, 'Wiborg': 2, 'Singapur': 2, 'Gibraltar': 3, 'Malta': 2, 'Manila': 1, 'Turin': 1, 'Sewastopol': 2, 'Hongkong': 1 };
  const AIRREG = [['BRI', 'WEU'], ['BRI', 'NAT'], ['BRI', 'SCA'], ['ITA', 'NAF'], ['ITA', 'BAL'], ['IBE', 'NAF'], ['JPN', 'NCH'], ['JPN', 'SCH'], ['JPN', 'FEA'], ['SEA', 'INS'], ['INS', 'OCE'], ['SCA', 'EEU'], ['ENA', 'CAM'], ['BAL', 'EGY'], ['SCH', 'INS'], ['SCH', 'SEA'], ['IND', 'SEA'], ['ITA', 'WEU'], ['SCA', 'CEU']];

  // ---------- Karte vorbereiten (statisch) ----------
  W.prepMap = function () {
    if (H.M) return H.M;
    const md = H.MAPDATA;
    const M = (H.M = { W: md.W, H: md.H, ab: md.ab, regions: md.regions, P: [], SZ: [], byName: {}, anchors: md.anchors, sealines: md.sealines, regP: {}, regAdj: {} });
    M.arcs = md.arcs.map((a) => { const o = new Float32Array(a.length); let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; o[i] = x; o[i + 1] = y; } return o; });
    md.prov.forEach((p, i) => {
      M.P.push({ id: i, name: p.n, owner0: p.o, core0: p.k, region: p.g, vp: p.v, terr: p.t, c: p.c, s: p.s, area: p.a, bb: p.b, rings: p.r, nb: p.nb.map((x) => ({ id: x[0], km: x[1], strait: !!x[2] })), seas: p.z, coastal: p.z.length > 0, tiny: !!p.tiny, pr: p.pr || 10, res: null, claims: [], st: p.st === undefined ? i : p.st, filler: !!p.f });
      if (M.byName[p.n] === undefined) M.byName[p.n] = i;
      (M.regP[p.g] = M.regP[p.g] || []).push(i);
    });
    md.seas.forEach((z, i) => M.SZ.push({ id: i, name: z.n, c: z.c, nb: z.nb.map((x) => ({ id: x[0], gate: x[1] === undefined ? -1 : x[1] })), coast: [] }));
    for (const p of M.P) for (const z of p.seas) M.SZ[z].coast.push(p.id);
    M.NP = M.P.length; M.NS = M.SZ.length;
    // Einheitsvektoren der Provinz- und Seezonenmittelpunkte (für Entfernungsschätzungen der Wegsuche)
    {
      const K = M.W / (2 * Math.PI), mill = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat)), top = mill(78 * Math.PI / 180);
      M.XYZ = new Float64Array((M.NP + M.NS) * 3);
      const put = (k, c) => { const lon = (c[0] / M.W * 360 - 180) * Math.PI / 180, lat = (Math.atan(Math.exp((top - c[1] / K) / 1.25)) - Math.PI / 4) / 0.4; M.XYZ[k * 3] = Math.cos(lat) * Math.cos(lon); M.XYZ[k * 3 + 1] = Math.cos(lat) * Math.sin(lon); M.XYZ[k * 3 + 2] = Math.sin(lat); };
      M.P.forEach((P, i) => put(i, P.c)); M.SZ.forEach((Z, i) => put(M.NP + i, Z.c));
      M.CO = M.P.filter((P) => P.coastal).map((P) => P.id);
    }
    // Staaten (Regionen aus mehreren Provinzen); ältere Karten ohne Staaten: jede Provinz ist ihr eigener Staat
    M.ST = md.states ? md.states.map((s, i) => ({ id: i, name: s.n, cap: s.c, ps: [] })) : M.P.map((P) => ({ id: P.id, name: P.name, cap: P.id, ps: [] }));
    for (const P of M.P) M.ST[P.st].ps.push(P.id);
    for (const S of M.ST) { if (S.cap < 0 || S.cap === undefined) S.cap = S.ps[0]; if (M.byName[S.name] === undefined && S.cap !== undefined) M.byName[S.name] = S.cap; }
    // Namenslisten (Ansprüche, Reich 1914, Spanien) gelten für den ganzen Staat
    const expand = (list) => { const out = []; for (const n of list) { const i = M.byName[n]; if (i === undefined) { out.push(n); continue; } const S = M.ST[M.P[i].st]; if (S.cap !== i) { out.push(n); continue; } for (const j of S.ps) out.push(M.P[j].name); } return out; };
    for (const tag in D.CLAIMS) D.CLAIMS[tag] = expand(D.CLAIMS[tag]);
    if (D.REICH1914) D.REICH1914 = expand(D.REICH1914);
    if (D.SPN_PROV) D.SPN_PROV = expand(D.SPN_PROV);
    for (const n in D.PRES) { const i = M.byName[n]; if (i !== undefined) M.P[i].res = D.PRES[n]; }
    for (const tag in D.CLAIMS) for (const n of D.CLAIMS[tag]) { const i = M.byName[n]; if (i === undefined) console.warn('Anspruch: unbekannte Provinz', n); else M.P[i].claims.push(tag); }
    for (const r in M.regP) M.regAdj[r] = new Set();
    for (const p of M.P) for (const n of p.nb) { const r2 = M.P[n.id].region; if (r2 !== p.region) { M.regAdj[p.region].add(r2); M.regAdj[r2].add(p.region); } }
    for (const [a, b] of AIRREG) { if (M.regAdj[a] && M.regAdj[b]) { M.regAdj[a].add(b); M.regAdj[b].add(a); } }
    for (const n in D.PRES) if (M.byName[n] === undefined) console.warn('Rohstoffe: unbekannte Provinz', n);
    return M;
  };
  // alle Provinzen des Staates, zu dem pid gehört
  W.stateOf = (pid) => H.M.ST[H.M.P[pid].st];
  W.isStateCap = (pid) => W.stateOf(pid).cap === pid;
  W.pid = (name) => { const i = H.M.byName[name]; if (i === undefined) throw new Error('Unbekannte Provinz: ' + name); return i; };
  W.seaNode = (z) => H.M.NP + z;
  W.isSea = (node) => node >= H.M.NP;

  // Kernland-Prüfung (statisch + im Spiel hinzugewonnen)
  const ALIAS = { SPN: 'SPA' };
  W.isCore = function (pid, tag) {
    const P = H.M.P[pid], t = ALIAS[tag] || tag, o0 = ALIAS[P.owner0] || P.owner0;
    if (P.core0 && o0 === t) return true;
    if (P.claims.indexOf(tag) >= 0) return true;
    const x = H.G.P[pid].xc; return !!x && x.indexOf(tag) >= 0;
  };
  W.addCore = function (pid, tag) { const p = H.G.P[pid]; if (!W.isCore(pid, tag)) (p.xc = p.xc || []).push(tag); };
  W.slots = function (pid) {
    const P = H.M.P[pid], g = H.G.P[pid];
    const c = H.G.C[g.o]; const bonus = c ? Math.round(H.E.mods(c).bldSlots || 0) : 0;
    return Math.min(20, (P.filler ? 1 : 3) + Math.floor(P.vp / 2) + (P.terr === 'p' || P.terr === 'u' ? 1 : 0) + bonus);
  };
  W.usedSlots = (pid) => { const g = H.G.P[pid]; return g.civ + g.mil + g.dock + g.ref; };

  // ---------- Neues Spiel ----------
  W.newGame = function (player, opts) {
    const M = W.prepMap();
    const G = (H.G = { v: 2, hour: 0, speed: 2, rs: (opts && opts.seed) || (Date.now() & 0x7fffffff), player, opts: Object.assign({ hist: true, diff: 1 }, opts || {}), tension: 5,
      C: {}, P: [], U: {}, uid: 1, F: [], fid: 1, wars: [], wid: 1, battles: {}, fac: {}, news: [], evq: [], flags: {}, done: {}, log: [] });
    // Provinzen
    for (const P of M.P) {
      let infra = INFRA[P.region] || 1;
      if (P.vp >= 10) infra++;
      if ('mdjs'.indexOf(P.terr) >= 0) infra--;
      infra = U.clamp(infra, 1, 5);
      const isle = P.nb.length === 0;
      const port = P.coastal ? (P.vp >= 10 ? 3 : P.vp >= 5 ? 2 : P.vp >= 2 || isle ? 1 : 0) : 0;
      // Versorgungszentren: Großstädte und wichtige Regionshauptorte (wie in HoI4 an den Bahnknoten)
      const hub = P.vp >= 10 || (P.vp >= 5 && M.ST[P.st].cap === P.id) ? 1 : 0;
      G.P.push({ o: P.owner0, c: P.owner0, civ: 0, mil: 0, dock: 0, ref: 0, infra, hub, fort: FORTS[M.ST[P.st].name] || FORTS[P.name] || 0, air: P.vp >= 20 ? 3 : P.vp >= 8 ? 2 : P.vp >= 4 ? 1 : 0, port, aa: 0, dmg: 0, pop: 0 });
    }
    // Staaten
    for (const tag in D.C) G.C[tag] = makeCountry(tag);
    for (const tag in D.C) distribute(tag);
    // Bündnisse
    for (const f in D.FACTIONS) { const d = D.FACTIONS[f]; G.fac[f] = { id: f, n: d.n, leader: d.leader, members: d.members.slice(), c: d.c }; for (const m of d.members) G.C[m].fac = f; }
    W.rebuildRt();
    // Truppen, Flotten, Produktion
    for (const tag in D.C) { const c = G.C[tag]; if (!c.on) continue; spawnForces(c); }
    for (const tag in D.C) { const c = G.C[tag]; if (!c.on) continue; H.E.recalc(c); H.AI.setupEconomy(c, true); }
    G.C.USA.guar.push('PAN', 'CUB'); G.C.ENG.guar.push('IRQ');
    // Italienisch-Äthiopischer Krieg läuft bereits
    H.Dp.declareWar('ITA', 'ETH', { silent: true, name: 'Abessinienkrieg' });
    G.C.ITA.goals.push('ETH');
    for (const tag in D.C) { const c = G.C[tag]; if (c.on) H.E.recalc(c); }
    H.Mi.refreshSupply();
    H.Mi.refreshVis();
    return G;
  };

  function makeCountry(tag) {
    const d = D.C[tag];
    const c = {
      tag, on: !d.dormant, cap: H.M.byName[d.cap], ideo: d.id, leader: d.l, name: d.n, pop: { dem: d.par[0], fas: d.par[1], com: d.par[2], neu: d.par[3] },
      pp: 50, stab: d.st, ws: d.ws, laws: { con: d.law[0], eco: d.law[1], trade: d.law[2] }, adv: { pol: null, ind: null, mil: null }, spirits: d.sp.slice(), spT: {},
      fac: null, lord: d.lord || null, rel: {}, guar: [], nap: {}, just: {}, goals: [], truce: {},
      rs: d.rs, research: [], tech: {}, focus: { cur: null, p: 0, done: {} }, dec: {},
      stock: { inf: 0, art: 0, truck: 0, tank: 0, fighter: d.air[0], bomber: d.air[1], strat: d.air[2] },
      lines: [], yards: [], build: [], tpl: [], tid: 1, train: [], armies: [], aid: 1, cnt: {},
      air: {}, auto: { build: false, prod: false, research: false, trade: true, air: true, navy: true, recruit: false, focus: false, politics: false },
      imp: {}, mpLost: 0, mpBonus: 0, cas: 0, kills: 0, nukes: 0, nukeP: 0, popTotal: d.pop, x: {}, score: {}, md: 1,
    };
    for (const t of D.TECHSTART[d.tl]) c.tech[t] = 1;
    for (const t of D.TECHEXTRA[tag] || []) c.tech[t] = 1;
    // Divisionsvorlagen
    const add = (k) => { const t = D.TPL[k]; c.tpl.push({ id: c.tid++, key: k, n: t.n, b: Object.assign({}, t.b), ic: t.ic }); };
    add('inf'); add('gar'); add('mil');
    if (c.tech.geb) add('geb');
    if (c.tech.mot) add('mot');
    if (c.tech.pz1) { add('lpz'); add('pz'); }
    return c;
  }
  W.tplByKey = (c, key) => { for (const t of c.tpl) if (t.key === key) return t; return c.tpl[0]; };
  W.tplById = (c, id) => { for (const t of c.tpl) if (t.id === id) return t; return null; };

  function distribute(tag) {
    const d = D.C[tag], G = H.G, M = H.M;
    const core = [], col = [];
    for (const P of M.P) if (G.P[P.id].o === tag) (P.core0 ? core : col).push(P);
    if (!core.length && !col.length) { G.C[tag].on = false; return; }
    const home = core.length ? core : col;
    const share = (list, total, wf, apply, filter) => {
      const l = filter ? list.filter(filter) : list; if (!l.length || total <= 0) return;
      const ws = l.map(wf); const sw = U.sum(ws); let rest = total; const fr = [];
      l.forEach((P, i) => { const v = total * ws[i] / sw; const n = Math.floor(v); apply(P, n); rest -= n; fr.push([v - n, P]); });
      fr.sort((a, b) => b[0] - a[0]);
      for (let i = 0; i < rest; i++) apply(fr[i % fr.length][1], 1);
    };
    const fw = (P) => Math.pow(P.vp, 1.25) + (P.filler ? 0.04 : 0.2);
    share(home, d.f[0], fw, (P, n) => { G.P[P.id].civ += n; });
    share(home, d.f[1], fw, (P, n) => { G.P[P.id].mil += n; });
    share(home, d.f[2], fw, (P, n) => { G.P[P.id].dock += n; }, (P) => P.coastal);
    const pw = (P) => P.vp + 1.5;
    const sp = U.sum(core, pw); for (const P of core) G.P[P.id].pop = Math.round(d.pop * pw(P) / sp);
    const sk = U.sum(col, pw); for (const P of col) G.P[P.id].pop = Math.round((core.length ? d.kol || 0 : d.pop) * pw(P) / (sk || 1));
    const cP = G.P[G.C[tag].cap]; if (cP && cP.o === tag) { cP.aa = d.major ? 1 : 0; cP.air = Math.max(cP.air, 1); }
  }

  function spawnForces(c) {
    const d = D.C[c.tag], G = H.G, M = H.M;
    const home = M.P.filter((P) => G.P[P.id].o === c.tag && W.isCore(P.id, c.tag));
    const pool = home.length ? home : M.P.filter((P) => G.P[P.id].o === c.tag);
    const weights = pool.map((P) => { let w = P.vp + 1; for (const n of P.nb) { const o = G.P[n.id].o; if (o !== c.tag && !H.Dp.friendly(c.tag, o)) { w += 5; break; } } return w; });
    const sw = U.sum(weights);
    const quota = pool.map((P, i) => ({ P, w: weights[i] / sw, n: 0 }));
    let total = 0;
    for (const [key, n, place] of d.oob) {
      const tpl = W.tplByKey(c, key);
      for (let i = 0; i < n; i++) {
        let pid;
        if (place) pid = W.pid(place);
        else { total++; let best = quota[0], bv = -1e9; for (const q of quota) { const v = q.w * total - q.n; if (v > bv) { bv = v; best = q; } } best.n++; pid = best.P.id; }
        const u = H.Mi.spawn(c, tpl, pid, 0.25);
        u.org = 1;
      }
    }
    // Ausrüstungsreserve
    const need = H.Mi.needsOfAll(c);
    for (const k of ['inf', 'art', 'truck', 'tank']) c.stock[k] += Math.round((need[k] || 0) * 0.12);
    // Flotten
    for (const [name, at, ships] of d.fl || []) {
      let pid = W.pid(at);
      if (!M.P[pid].coastal) { // Hafen im selben Staat (z. B. Bremen -> Bremerhaven), sonst nächster eigener Küstenort
        const c0 = M.P[pid].c; let best = -1, bd = 1e18;
        const cand = M.ST[M.P[pid].st].ps.filter((i) => M.P[i].coastal);
        for (const i of cand.length ? cand : M.P.filter((q) => q.coastal && G.P[q.id].o === c.tag).map((q) => q.id)) { const d = (M.P[i].c[0] - c0[0]) ** 2 + (M.P[i].c[1] - c0[1]) ** 2; if (d < bd) { bd = d; best = i; } }
        if (best < 0) { console.warn('Flottenbasis nicht an der Küste:', at); continue; }
        pid = best;
      }
      const P = M.P[pid];
      if (G.P[pid].port < 2) G.P[pid].port = 2;
      const f = { id: G.fid++, o: c.tag, n: name, z: P.seas[0], base: pid, ships: [], mis: 'port', path: [], mp: 0, auto: true };
      for (const k of D.SHIPK) for (let i = 0; i < (ships[k] || 0); i++) f.ships.push({ c: k, hp: 1 });
      G.F.push(f);
    }
  }

  // ---------- Laufzeit-Indizes (nicht gespeichert) ----------
  W.rebuildRt = function () {
    const G = H.G, M = H.M;
    const rt = (H.rt = { at: [], sea: [], mods: {}, ds: {}, enemy: {}, sup: {}, vis: new Uint8Array(M.NP), mapDirty: true, ctrlV: 1, stamp: 0, fleetAt: [], airSup: {}, block: {}, seaDom: [] });
    for (let i = 0; i < M.NP; i++) rt.at.push([]);
    for (let i = 0; i < M.NS; i++) { rt.sea.push([]); rt.fleetAt.push([]); }
    for (const id in G.U) { const u = G.U[id]; if (u.loc < M.NP) rt.at[u.loc].push(u.id); else rt.sea[u.loc - M.NP].push(u.id); }
    for (const f of G.F) rt.fleetAt[f.z].push(f);
    H.Mi.initMoving();
    H.Dp.rebuildWar();
  };
  W.C = (tag) => H.G.C[tag];
  W.name = (tag) => { const c = H.G && H.G.C[tag]; return (c && c.name) || (D.C[tag] ? D.C[tag].n : tag); };
  W.adj = (tag) => (D.C[tag] ? D.C[tag].a : tag);
  W.ownedBy = (tag) => { const out = []; const P = H.G.P; for (let i = 0; i < P.length; i++) if (P[i].o === tag) out.push(i); return out; };
  W.ctrlBy = (tag) => { const out = []; const P = H.G.P; for (let i = 0; i < P.length; i++) if (P[i].c === tag) out.push(i); return out; };
  W.news = function (text, type, tags) {
    const G = H.G; const n = { h: G.hour, t: text, k: type || 'info', tags: tags || null };
    G.news.push(n); if (G.news.length > 200) G.news.shift();
    H.emit('news', n);
  };
})();
