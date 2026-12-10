/* Hearts of Copper – Marine und Luftkrieg */
(function () {
  'use strict';
  const H = window.HOC, D = H.D, U = H.U;
  const N = (H.N = {});
  const C = (t) => H.G.C[t];

  // ================= MARINE =================
  N.fleetVal = function (f, forDom) { let v = 0; for (const s of f.ships) { const d = D.SHIP[s.c]; v += d.val * s.hp * (forDom && d.sub ? 0.4 : 1); } return v; };
  N.count = function (f) { const n = {}; for (const s of f.ships) n[s.c] = (n[s.c] || 0) + 1; return n; };
  N.inPort = function (f) { return f.mis === 'port' && !f.path.length && H.M.P[f.base].seas.indexOf(f.z) >= 0; };
  N.hasFleet = function (tag, z) { for (const f of H.rt.fleetAt[z]) if (!N.inPort(f) && (f.o === tag || H.Dp.friendly(f.o, tag))) return true; return false; };
  N.removeFleet = function (f) { const G = H.G; const i = G.F.indexOf(f); if (i >= 0) G.F.splice(i, 1); const l = H.rt.fleetAt[f.z]; const j = l.indexOf(f); if (j >= 0) l.splice(j, 1); H.rt.unitsV++; };
  function setZone(f, z) { const rt = H.rt; const l = rt.fleetAt[f.z]; const j = l.indexOf(f); if (j >= 0) l.splice(j, 1); f.z = z; rt.fleetAt[z].push(f); rt.unitsV++; }

  N.seaPath = function (tag, from, to) {
    if (from === to) return [];
    const M = H.M, G = H.G, prev = new Int32Array(M.NS).fill(-2); prev[from] = -1; let q = [from];
    while (q.length) {
      const nx = [];
      for (const a of q) for (const e of M.SZ[a].nb) {
        if (prev[e.id] !== -2) continue;
        if (e.gate >= 0 && !H.Mi.gateOpen(tag, e.gate)) continue;
        prev[e.id] = a; if (e.id === to) { const out = []; let v = to; while (v !== from) { out.push(v); v = prev[v]; } return out.reverse(); }
        nx.push(e.id);
      }
      q = nx;
    }
    return null;
  };
  N.order = function (f, z, mis) {
    const p = N.seaPath(f.o, f.z, z); if (!p) return false;
    f.path = p; f.mis = mis || (f.mis === 'port' ? 'patrol' : f.mis); return true;
  };
  N.bestPort = function (tag, nearZone) {
    const G = H.G, M = H.M; let best = -1, bs = -1e9;
    const zc = nearZone !== undefined ? M.SZ[nearZone].c : null;
    for (let i = 0; i < M.NP; i++) {
      const p = G.P[i]; if (!p.port || !(p.c === tag || H.Dp.friendly(tag, p.c))) continue;
      let s = p.port * 3 + (p.c === tag ? 6 : 0) + (H.W.isCore(i, tag) ? 4 : 0);
      if (zc) s -= Math.hypot(M.P[i].c[0] - zc[0], M.P[i].c[1] - zc[1]) * 0.02;
      else if (i === C(tag).cap) s += 5;
      if (s > bs) { bs = s; best = i; }
    }
    return best;
  };
  N.sendHome = function (f) {
    const b = N.bestPort(f.o, f.z); if (b < 0) return false;
    f.base = b; const z = H.M.P[b].seas[0];
    const p = N.seaPath(f.o, f.z, z); if (p === null) { f.mis = 'patrol'; return false; }
    f.path = p; f.mis = 'port'; return true;
  };
  N.portLost = function (pid) {
    for (const f of H.G.F) if (f.base === pid) { const ctrl = H.G.P[pid].c; if (ctrl !== f.o && !H.Dp.friendly(f.o, ctrl)) N.sendHome(f); }
  };
  N.launch = function (c, cls) {
    const G = H.G; let f = null;
    for (const z of G.F) if (z.o === c.tag && z.res && N.inPort(z)) f = z;
    if (!f) {
      const b = N.bestPort(c.tag); if (b < 0) return;
      f = { id: G.fid++, o: c.tag, n: 'Reserveflotte', z: H.M.P[b].seas[0], base: b, ships: [], mis: 'port', path: [], mp: 0, auto: c.tag !== G.player || c.auto.navy, res: 1 };
      G.F.push(f); H.rt.fleetAt[f.z].push(f);
    }
    f.ships.push({ c: cls, hp: 1 });
    if (c.tag === G.player) H.emit('toast', D.SHIP[cls].n + ' vom Stapel gelaufen (' + H.M.P[f.base].name + ')', 'navy');
    H.rt.unitsV++;
  };
  N.merge = function (a, b) { if (a === b || a.z !== b.z || a.o !== b.o) return false; for (const s of b.ships) a.ships.push(s); a.res = 0; N.removeFleet(b); return true; };
  N.split = function (f) {
    if (f.ships.length < 2) return null; const G = H.G;
    const n = { id: G.fid++, o: f.o, n: f.n + ' II', z: f.z, base: f.base, ships: [], mis: f.mis, path: [], mp: 0, auto: f.auto };
    const by = {}; for (const s of f.ships) (by[s.c] = by[s.c] || []).push(s);
    f.ships = []; for (const k in by) by[k].forEach((s, i) => (i % 2 ? n : f).ships.push(s));
    G.F.push(n); H.rt.fleetAt[n.z].push(n); H.rt.unitsV++; return n;
  };

  N.day = function () {
    const G = H.G, rt = H.rt, M = H.M;
    // Bewegung (eine Zone pro Tag), Reparatur
    for (const f of G.F.slice()) {
      if (!f.ships.length) { N.removeFleet(f); continue; }
      if (f.path.length) { setZone(f, f.path.shift()); }
      else if (N.inPort(f)) { for (const s of f.ships) if (s.hp < 1) s.hp = Math.min(1, s.hp + 0.02); }
    }
    // Seeherrschaft
    const str = []; rt.seaStr = str; rt.seaDom = [];
    for (let z = 0; z < M.NS; z++) {
      const m = {}; for (const f of rt.fleetAt[z]) if (!N.inPort(f)) m[f.o] = (m[f.o] || 0) + N.fleetVal(f, true);
      str.push(m); let best = null, bv = 2.5; for (const t in m) if (m[t] > bv) { bv = m[t]; best = t; }
      rt.seaDom.push(best);
    }
    // Seeschlachten
    for (let z = 0; z < M.NS; z++) {
      const fl = rt.fleetAt[z].filter((f) => !N.inPort(f)); if (fl.length < 2) continue;
      let lead = null, lv = -1; for (const f of fl) { const v = N.fleetVal(f); if (v > lv && [...H.Dp.enemies(f.o)].some((e) => fl.some((g) => g.o === e))) { lv = v; lead = f; } }
      if (!lead) continue;
      const B = fl.filter((f) => H.Dp.atWar(f.o, lead.o));
      const A = fl.filter((f) => f.o === lead.o || (H.Dp.friendly(f.o, lead.o) && B.some((g) => H.Dp.atWar(g.o, f.o))));
      if (B.length) seaBattle(z, A, B);
    }
    // Blockaden
    rt.block = {};
    for (const tag in G.C) {
      const c = G.C[tag]; if (!c.on || !H.Dp.inWar(tag)) continue;
      const zones = new Set();
      for (let i = 0; i < M.NP; i++) if (G.P[i].o === tag && G.P[i].port && H.W.isCore(i, tag)) for (const z of M.P[i].seas) zones.add(z);
      if (!zones.size) continue;
      let en = 0, own = 0;
      for (const z of zones) for (const f of rt.fleetAt[z]) {
        if (N.inPort(f)) continue;
        if (H.Dp.atWar(f.o, tag)) { let v = 0; for (const s of f.ships) { const d = D.SHIP[s.c]; v += d.val * s.hp * (d.sub ? (f.mis === 'raid' ? 3 : 1) * (1 + (H.E.mods(C(f.o)).subAtk || 0)) : 1); } en += v; }
        else if (f.o === tag || H.Dp.friendly(f.o, tag)) { let v = 0; for (const s of f.ships) { const d = D.SHIP[s.c]; v += d.val * s.hp + d.asw * 0.3 * s.hp * (1 + (H.E.mods(C(f.o)).asw || 0)); } own += v; }
      }
      rt.block[tag] = U.clamp(en / (en + own * 1.5 + 10 * zones.size), 0, 0.9);
    }
  };

  function seaBattle(z, A, B) {
    const G = H.G;
    const power = (side) => {
      let gun = 0, torp = 0, air = 0, asw = 0;
      for (const f of side) { const m = H.E.mods(C(f.o)), fu = 0.5 + 0.5 * C(f.o).x.fuel; for (const s of f.ships) { const d = D.SHIP[s.c]; const k = s.hp * fu; if (d.sub) torp += d.torp * k * (1 + (m.subAtk || 0)); else { gun += d.atk * k * (1 + (m.navAtk || 0)); torp += d.torp * k * 0.6 * (1 + (m.navAtk || 0)); } if (d.air) air += d.air * k * (1 + (m.carrierAir || 0)) * 0.9; asw += d.asw * k * (1 + (m.asw || 0)); } }
      return { gun, torp, air, asw };
    };
    const pa = power(A), pb = power(B);
    const strike = (side, p) => {
      const surf = [], subs = [];
      for (const f of side) for (const s of f.ships) (D.SHIP[s.c].sub ? subs : surf).push([s, f]);
      const lost = [];
      let pool = (p.gun + p.torp + p.air) * U.rand(0.6, 1.4) * 0.11;
      // Geleitschiffe fangen den Großteil ab
      const screens = surf.filter((e) => e[0].c === 'dd' || e[0].c === 'ca');
      for (let n = 0; n < 40 && pool > 0.5 && surf.length; n++) {
        const tgt = screens.length && U.chance(0.65) ? U.pick(screens) : U.pick(surf);
        const s = tgt[0], d = D.SHIP[s.c]; if (s.hp <= 0) continue;
        const dmg = Math.min(pool, d.hp * 0.5); pool -= dmg;
        s.hp -= dmg / (d.hp * (1 + (H.E.mods(C(tgt[1].o)).navDef || 0)));
        if (s.hp <= 0) lost.push(tgt);
      }
      let ap = p.asw * U.rand(0.3, 1) * 0.12;
      for (let n = 0; n < 12 && ap > 0.5 && subs.length; n++) { const tgt = U.pick(subs), s = tgt[0]; if (s.hp <= 0) continue; const d = D.SHIP.ss; const dmg = Math.min(ap, d.hp * 0.6); ap -= dmg; s.hp -= dmg / d.hp; if (s.hp <= 0) lost.push(tgt); }
      for (const [s, f] of lost) { const i = f.ships.indexOf(s); if (i >= 0) f.ships.splice(i, 1); }
      return lost;
    };
    const lostB = strike(B, pa), lostA = strike(A, pb);
    const report = (lost, by) => { for (const [s, f] of lost) { const c = C(f.o); c.shipsLost = (c.shipsLost || 0) + 1; C(by).score[f.o] = (C(by).score[f.o] || 0) + D.SHIP[s.c].val; if ((s.c === 'bb' || s.c === 'cv') && (D.C[f.o].major || f.o === G.player)) H.W.news(H.W.adj(f.o).replace(/^./, (m) => m.toUpperCase()) + 'er ' + D.SHIP[s.c].n + ' in der Zone ' + H.M.SZ[z].name + ' versenkt.', 'navy', [f.o, by]); } };
    report(lostB, A[0].o); report(lostA, B[0].o);
    const va = U.sum(A, (f) => N.fleetVal(f)), vb = U.sum(B, (f) => N.fleetVal(f));
    const flee = (side, ratio) => { for (const f of side) { if (!f.ships.length) continue; const avg = U.sum(f.ships, (s) => s.hp) / f.ships.length; if (ratio < 0.45 || avg < 0.5) { const subsOnly = f.ships.every((s) => D.SHIP[s.c].sub); if (!subsOnly || avg < 0.5) N.sendHome(f); } } };
    flee(A, va / Math.max(0.1, vb)); flee(B, vb / Math.max(0.1, va));
    const me = G.player;
    if (A.concat(B).some((f) => f.o === me)) H.emit('navbattle', z, lostA.length + lostB.length);
    H.rt.unitsV++;
  }

  // ================= LUFTKRIEG =================
  N.airCap = function (c, reg) {
    const G = H.G, M = H.M; let cap = 0;
    const add = (r, f) => { for (const i of M.regP[r] || []) { const p = G.P[i]; if (p.air && (p.c === c.tag || H.Dp.friendly(c.tag, p.c))) cap += p.air * f; } };
    add(reg, 200); for (const r of M.regAdj[reg] || []) add(r, 80);
    return cap;
  };
  N.airUsed = function (c, kind) { let n = 0; for (const r in c.air) n += c.air[r][kind] || 0; return n; };
  N.airFree = function (c, kind) { const k = kind === 'f' ? 'fighter' : kind === 'b' ? 'bomber' : 'strat'; return Math.max(0, Math.floor(c.stock[k]) - N.airUsed(c, kind)); };
  N.assign = function (c, reg, kind, delta) {
    const a = (c.air[reg] = c.air[reg] || { f: 0, b: 0, s: 0 });
    if (delta > 0) { const cap = N.airCap(c, reg) - (a.f + a.b + a.s); delta = Math.min(delta, N.airFree(c, kind), Math.max(0, cap)); }
    a[kind] = Math.max(0, a[kind] + delta);
    if (!a.f && !a.b && !a.s) delete c.air[reg];
    return delta;
  };

  N.airDay = function () {
    const G = H.G, rt = H.rt, M = H.M;
    rt.airSup = {}; rt.cas = {}; rt.casN = {};
    for (const k in G.battles) { const r = M.P[G.battles[k].p].region; rt.casN[r] = (rt.casN[r] || 0) + 1; }
    const byReg = {};
    for (const tag in G.C) { const c = G.C[tag]; if (!c.on) continue; for (const r in c.air) (byReg[r] = byReg[r] || []).push(tag); }
    for (const reg in byReg) {
      const tags = byReg[reg]; const sup = (rt.airSup[reg] = {}); const cas = (rt.cas[reg] = {});
      const fp = {};
      for (const t of tags) {
        const c = C(t), m = H.E.mods(c), a = c.air[reg];
        // Bestandsgrenze (Verluste, Lend-Lease) einhalten
        for (const [k, sk] of [['f', 'fighter'], ['b', 'bomber'], ['s', 'strat']]) { const over = N.airUsed(c, k) - Math.floor(c.stock[sk]); if (over > 0) a[k] = Math.max(0, a[k] - over); }
        let home = false; for (const i of M.regP[reg]) if (G.P[i].air && G.P[i].c === t) { home = true; break; }
        fp[t] = a.f * (1 + (m.airAtk || 0)) * (0.5 + 0.5 * c.x.fuel) * (home ? 1.2 : 1);
      }
      for (const t of tags) {
        const c = C(t), m = H.E.mods(c), a = c.air[reg];
        let own = 0, en = 0, enB = 0, any = false;
        for (const o of tags) { if (o === t || H.Dp.friendly(o, t)) own += fp[o]; else if (H.Dp.atWar(o, t)) { en += fp[o]; enB += C(o).air[reg].b + C(o).air[reg].s; any = true; } }
        const war = H.Dp.inWar(t);
        const adv = war ? (own - en) / (own + en + 60) : 0;
        sup[t] = adv;
        cas[t] = a.b * (1 + (m.casDmg || 0)) * (0.35 + 0.65 * (adv + 1) / 2) * (0.5 + 0.5 * c.x.fuel);
        if (!any && !war) continue;
        // Verluste
        if (any) {
          const lf = Math.min(a.f * 0.02, en * 0.004 * U.rand(0.6, 1.4)); a.f -= lf; c.stock.fighter = Math.max(0, c.stock.fighter - lf);
          const lb = Math.min(a.b * 0.02, en * 0.003 * U.rand(0.5, 1.5) * (a.b / (a.b + a.f + 1))); a.b -= lb; c.stock.bomber = Math.max(0, c.stock.bomber - lb);
          c.planesLost = (c.planesLost || 0) + lf + lb;
        }
        // Strategische Bombardierung
        if (a.s > 1 && war) {
          const targets = []; let wsum = 0;
          for (const i of M.regP[reg]) { const p = G.P[i]; if (H.Dp.atWar(t, p.c)) { const w = p.civ + p.mil + p.dock + 0.5; targets.push([i, w]); wsum += w; } }
          if (targets.length) {
            const pts = a.s * (1 + (m.stratDmg || 0)) * (0.3 + 0.7 * (adv + 1) / 2) * 0.0009;
            for (const [i, w] of targets) { const p = G.P[i], o = C(p.c); const red = Math.max(0.2, 1 - 0.15 * p.aa - (o ? H.E.mods(o).aaDef || 0 : 0)); p.dmg = Math.min(0.8, p.dmg + pts * (w / wsum) * red * 3); if (o) o.bombed = Math.min(0.25, (o.bombed || 0) + pts * 0.02); }
            const ls = Math.min(a.s, a.s * 0.004 * (1 + en / 150) * U.rand(0.5, 1.5)); a.s -= ls; c.stock.strat = Math.max(0, c.stock.strat - ls); c.planesLost = (c.planesLost || 0) + ls;
          }
        }
      }
    }
    // Reparatur von Bombenschäden
    for (let i = 0; i < G.P.length; i++) if (G.P[i].dmg > 0) G.P[i].dmg = Math.max(0, G.P[i].dmg - 0.012);
  };
})();
