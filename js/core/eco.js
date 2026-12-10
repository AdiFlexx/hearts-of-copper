/* Hearts of Copper – Wirtschaft: Fabriken, Bau, Produktion, Forschung, Handel, Bevölkerung */
(function () {
  'use strict';
  const H = window.HOC, D = H.D, U = H.U;
  const E = (H.E = {});
  const RK = D.RESK;

  // ---------- Modifikatoren (Gesetze + Berater + Eigenheiten + Technik) ----------
  E.mods = function (c) {
    const rt = H.rt; let m = rt.mods[c.tag];
    if (m && !c.md) return m;
    m = {};
    const add = (o) => { if (o) for (const k in o) m[k] = (m[k] || 0) + o[k]; };
    add(D.LAWS.con.o[c.laws.con].m); add(D.LAWS.eco.o[c.laws.eco].m); add(D.LAWS.trade.o[c.laws.trade].m);
    for (const s in c.adv) if (c.adv[s]) add(D.ADV[c.adv[s]].m);
    for (const s of c.spirits) if (D.SPIRIT[s]) add(D.SPIRIT[s].m);
    for (const t in c.tech) if (D.TECH[t]) add(D.TECH[t].m);
    add(c.xm);
    const G = H.G;
    if (c.tag === G.player) { if (G.opts.diff === 0) add({ prodOut: 0.15, atk: 0.1, def: 0.1, conSpeed: 0.1 }); }
    else if (G.opts.diff === 2) add({ prodOut: 0.15, atk: 0.08, def: 0.08, research: 0.1, conSpeed: 0.1 });
    rt.mods[c.tag] = m; c.md = 0; delete rt.ds[c.tag];
    return m;
  };
  E.ic = (c) => (c.x.civ || 0) + (c.x.mil || 0) + (c.x.dock || 0);
  E.stabF = (c) => 0.8 + 0.4 * c.stab;

  // ---------- Kennzahlen aller Staaten (täglich) ----------
  E.recalcAll = function () {
    const G = H.G, MP = H.M.P, acc = {};
    for (const t in G.C) if (G.C[t].on) acc[t] = { civ: 0, mil: 0, dock: 0, ref: 0, mp: 0, vp: 0, n: 0, res: [0, 0, 0, 0, 0] };
    for (let i = 0; i < G.P.length; i++) {
      const p = G.P[i], a = acc[p.c]; if (!a) continue;
      const own = p.o === p.c, core = own && H.W.isCore(i, p.c);
      const f = (own ? (core ? 1 : 0.6) : 0.3) * (1 - p.dmg);
      a.civ += p.civ * f; a.mil += p.mil * f; a.dock += p.dock * f; a.ref += p.ref * f;
      const r = MP[i].res; if (r) { const rf = (own ? 1 : 0.5) * (0.8 + 0.05 * p.infra); for (let k = 0; k < 5; k++) a.res[k] += r[k] * rf; }
      a.mp += p.pop * (core ? 1 : own ? 0.08 : 0.02);
      if (own) { a.vp += MP[i].vp; a.n++; }
    }
    // Mannschaften und Treibstoffbedarf im Feld
    const men = {}, fuel = {}, divs = {};
    for (const id in G.U) { const u = G.U[id]; const s = H.Mi.stats(u); men[u.o] = (men[u.o] || 0) + s.men * u.str; fuel[u.o] = (fuel[u.o] || 0) + s.fuel; divs[u.o] = (divs[u.o] || 0) + 1; }
    for (const f of G.F) for (const s of f.ships) { const d = D.SHIP[s.c]; fuel[f.o] = (fuel[f.o] || 0) + d.fuel; men[f.o] = (men[f.o] || 0) + d.mp; }
    for (const t in acc) {
      const c = G.C[t], a = acc[t], m = E.mods(c), x = c.x;
      x.civ = Math.floor(a.civ + 0.01); x.mil = Math.floor(a.mil + 0.01); x.dock = Math.floor(a.dock + 0.01); x.ref = a.ref; x.vp = a.vp; x.np = a.n;
      const lvl = Math.round(m.synth || 0);
      x.prod = a.res.map((v) => v * (1 + (m.resOut || 0)));
      x.prod[4] += a.ref * 3 * lvl; x.prod[2] += a.ref * 1.5 * lvl;
      const eco = D.LAWS.eco.o[c.laws.eco];
      x.cgF = U.clamp(eco.cg + (m.consGoods || 0), 0.02, 0.9);
      x.cg = Math.ceil((x.civ + x.mil) * x.cgF);
      x.civFree = Math.max(0, x.civ - x.cg - (x.civOut || 0) + (x.civIn || 0));
      // Rohstoffbedarf
      const need = [0, 0, 0, 0, 0];
      for (const l of c.lines) { const r = D.EQ[l.eq].res; for (const k in r) need[RK.indexOf(k)] += r[k] * l.n; }
      for (const y of c.yards) { const r = D.SHIP[y.cls].res; for (const k in r) need[RK.indexOf(k)] += r[k] * y.n; }
      const planes = c.stock.fighter + c.stock.bomber + c.stock.strat;
      x.fuelNeed = (fuel[t] || 0) + planes * 0.012;
      need[4] += x.fuelNeed;
      x.need = need;
      if (!x.imp) x.imp = [0, 0, 0, 0, 0];
      if (!x.sold) x.sold = [0, 0, 0, 0, 0];
      x.have = x.prod.map((v, k) => v - x.sold[k] + x.imp[k]);
      x.ratio = x.have.map((v, k) => (need[k] > 0.01 ? U.clamp(v / need[k], 0, 1) : 1));
      x.fuel = x.ratio[4];
      // Wehrfähige
      const law = D.LAWS.con.o[c.laws.con];
      x.mpMax = a.mp * 1000 * law.mp * (1 + (m.mpFactor || 0)) + (c.mpBonus || 0) * 1000;
      x.men = men[t] || 0;
      let tr = 0; for (const q of c.train) tr += q.men;
      x.mp = x.mpMax - x.men - tr - c.mpLost;
      x.divs = divs[t] || 0;
      x.milUsed = U.sum(c.lines, (l) => l.n); x.dockUsed = U.sum(c.yards, (y) => y.n);
      // Basiswerte für Stabilität/Kriegsunterstützung beim ersten Durchlauf festlegen
      if (c.sb === undefined) { c.sb = c.stab - stabTarget(c, m, 0); c.wb = c.ws - wsTarget(c, m, 0); }
    }
  };
  E.recalc = function () { E.recalcAll(); };
  function exhaustion(c) { return Math.min(0.3, (c.cas / Math.max(1, c.popTotal * 1000)) * 6); }
  function stabTarget(c, m, sb) { return 0.5 + (m.stab || 0) + (c.pop[c.ideo] - 50) / 250 - exhaustion(c) * 0.6 + sb; }
  function wsTarget(c, m, wb) {
    const war = H.Dp.inWar(c.tag);
    return 0.3 + (m.ws || 0) + (war ? (c.atkBy ? 0.15 : 0.06) : 0) + H.G.tension / 450 - exhaustion(c) * 0.7 - (c.bombed || 0) - (war ? H.Dp.lostFrac(c.tag) * 0.25 : 0) + wb;
  }

  // ---------- Täglicher Ablauf je Staat ----------
  E.day = function (c) {
    const G = H.G, m = E.mods(c), x = c.x, sf = E.stabF(c);
    // Politische Macht, Stimmung
    c.pp = Math.min(999, c.pp + 2 * (1 + (m.ppGain || 0)) * (0.7 + 0.6 * c.stab));
    c.stab = U.clamp(c.stab + U.clamp(stabTarget(c, m, c.sb || 0) - c.stab, -0.002, 0.002), 0, 1);
    c.ws = U.clamp(c.ws + U.clamp(wsTarget(c, m, c.wb || 0) - c.ws, -0.003, 0.003), 0, 1);
    if (c.bombed) c.bombed = Math.max(0, c.bombed - 0.0015);
    for (const k of ['dem', 'fas', 'com']) { const d = m['drift_' + k]; if (d) shiftPop(c, k, d); }
    for (const s in c.spT) if (c.spT[s] <= G.hour) { delete c.spT[s]; H.Po.removeSpirit(c, s); }
    // Bau
    let civs = x.civFree;
    for (let i = 0; i < c.build.length && civs > 0; i++) {
      const b = c.build[i], d = D.BLD[b.t], p = G.P[b.pid];
      if (p.c !== c.tag) { c.build.splice(i--, 1); continue; }
      const use = Math.min(15, civs); civs -= use;
      const bonus = (m.conSpeed || 0) + (b.t === 'civ' ? m.conCiv || 0 : b.t === 'mil' || b.t === 'dock' ? m.conMil || 0 : 0);
      b.pr += use * 5 * Math.max(0.2, 1 + bonus) * (0.55 + 0.09 * p.infra) * sf;
      b.u = use;
      if (b.pr >= d.cost) {
        p[b.t]++; c.build.splice(i--, 1); c.md = 1; H.rt.mapDirty = true;
        if (c.tag === G.player) H.emit('toast', d.n + ' in ' + H.M.P[b.pid].name + ' fertiggestellt', 'build');
      }
    }
    x.civIdle = civs;
    // Rüstungsproduktion
    let free = x.mil;
    const cap = Math.min(1, 0.5 + (m.prodCap || 0));
    for (const l of c.lines) {
      const n = Math.min(l.n, free); free -= n; if (n <= 0) { l.out = 0; continue; }
      l.eff = Math.min(cap, l.eff + 0.0015);
      const d = D.EQ[l.eq]; let rf = 1;
      for (const k in d.res) rf *= 0.25 + 0.75 * x.ratio[RK.indexOf(k)];
      l.out = n * 4.5 * l.eff * (1 + (m.prodOut || 0)) * sf * rf / d.cost;
      c.stock[l.eq] += l.out;
    }
    // Werften
    let dfree = x.dock;
    for (let i = 0; i < c.yards.length; i++) {
      const y = c.yards[i]; const n = Math.min(y.n, dfree); dfree -= n; if (n <= 0) continue;
      const d = D.SHIP[y.cls]; let rf = 1; for (const k in d.res) rf *= 0.25 + 0.75 * x.ratio[RK.indexOf(k)];
      y.p += n * 2.5 * (1 + (m.dockOut || 0)) * sf * rf;
      if (y.p >= d.cost) { y.p -= d.cost; y.q--; H.N.launch(c, y.cls); if (y.q <= 0) { c.yards.splice(i--, 1); } }
    }
    // Forschung
    for (let i = 0; i < c.research.length; i++) {
      const r = c.research[i], t = D.TECH[r.id];
      r.p += (1 + (m.research || 0)) * (0.9 + 0.2 * c.stab);
      if (r.p >= E.techCost(c, t)) {
        c.research.splice(i--, 1); c.tech[r.id] = 1; c.md = 1;
        if (c.tag === G.player) { H.emit('toast', 'Forschung abgeschlossen: ' + t.n, 'tech'); H.emit('techdone', t); }
      }
    }
    // Nationaler Fokus
    const f = c.focus;
    if (f.cur) {
      f.p += 1;
      const fd = H.Po.focusDef(c, f.cur);
      if (!fd) f.cur = null;
      else if (f.p >= (fd.days || 60)) { f.done[f.cur] = 1; const id = f.cur; f.cur = null; f.p = 0; H.Po.completeFocus(c, fd, id); }
    }
    // Ausbildung
    for (let i = 0; i < c.train.length; i++) {
      const q = c.train[i]; q.p += 1 + (m.trainSpeed || 0);
      if (q.p >= q.need) {
        const tpl = H.W.tplById(c, q.tpl) || c.tpl[0];
        const frac = H.Mi.equipFrac(c, tpl);
        if (frac < 0.5) { q.p = q.need; q.wait = 1; continue; }
        let pid = q.pid; if (pid === undefined || G.P[pid].c !== c.tag) pid = c.cap; if (G.P[pid].c !== c.tag) { const l = H.W.ctrlBy(c.tag); if (!l.length) continue; pid = l[0]; }
        const u = H.Mi.spawn(c, tpl, pid, 0.2, q.army); u.str = Math.min(1, frac); u.org = 0.3;
        H.Mi.takeEquip(c, tpl, u.str);
        c.train.splice(i--, 1);
        if (c.tag === G.player) { H.emit('toast', u.n + ' ist einsatzbereit (' + H.M.P[pid].name + ')', 'army'); H.emit('unitready', u); }
      }
    }
    // Atomwaffen
    if (c.tech.atom3) { c.nukeP = (c.nukeP || 0) + 1; if (c.nukeP >= 150) { c.nukeP = 0; c.nukes++; if (c.tag === G.player) H.emit('toast', 'Eine Atombombe ist einsatzbereit', 'tech'); else if (D.C[c.tag].major) H.W.news(H.W.name(c.tag) + ' verfügt über eine neue Superwaffe.', 'info', [c.tag]); } }
  };
  function shiftPop(c, k, d) {
    const p = c.pop; const o = ['dem', 'fas', 'com', 'neu'].filter((z) => z !== k); const tot = U.sum(o, (z) => p[z]);
    if (tot <= 0.5) return; d = Math.min(d, tot);
    for (const z of o) p[z] -= d * p[z] / tot; p[k] += d;
  }
  E.shiftPop = shiftPop;
  E.techCost = function (c, t) { const ahead = Math.max(0, t.y - U.yearFrac(H.G.hour)); return t.cost * (1 + 1.2 * ahead); };

  // ---------- Welthandel (wöchentlich) ----------
  E.trade = function () {
    const G = H.G, tags = Object.keys(G.C).filter((t) => G.C[t].on && !G.C[t].capit);
    const nb = {}; for (const t of tags) nb[t] = H.Dp.neighbors(t);
    const land = (a, b) => { if (nb[a].has(b)) return true; for (const z of nb[a]) if (nb[z] && nb[z].has(b) && !H.Dp.atWar(z, a) && !H.Dp.atWar(z, b)) return true; return false; };
    const avail = {};
    for (const t of tags) {
      const c = G.C[t], x = c.x; x.civOut = 0; x.civIn = 0; x.imp = [0, 0, 0, 0, 0]; x.sold = [0, 0, 0, 0, 0]; x.src = {};
      const ex = D.LAWS.trade.o[c.laws.trade].ex;
      avail[t] = (x.prod || [0, 0, 0, 0, 0]).map((v, k) => Math.max(0, Math.min(v * ex, v - (x.need ? x.need[k] : 0) * 0.5)));
    }
    const order = tags.slice().sort((a, b) => E.ic(G.C[b]) - E.ic(G.C[a]));
    for (const t of order) {
      const c = G.C[t], x = c.x; if (!x.need) continue;
      const budget = Math.max(0, x.civ - x.cg);
      const block = H.rt.block[t] || 0;
      for (let k = 0; k < 5; k++) {
        let want = c.auto.trade ? Math.max(0, x.need[k] - x.prod[k]) : (c.imp[RK[k]] || 0);
        if (want <= 0.5) continue;
        const sellers = tags.filter((s) => s !== t && avail[s][k] >= 1 && !H.Dp.atWar(s, t) && !isEnemyBloc(s, t)).map((s) => [H.Dp.opinion(s, t) + (H.Dp.friendly(s, t) ? 100 : 0) + (land(t, s) ? 15 : 0), s]).filter((e) => e[0] > -40).sort((a, b) => b[0] - a[0]);
        for (const [, s] of sellers) {
          if (want <= 0.5 || x.civOut >= budget) break;
          const viaLand = land(t, s);
          const eff = viaLand ? 1 : Math.max(0.1, 1 - block * (1 - (E.mods(c).convoyDef || 0)));
          let amt = Math.min(want / eff, avail[s][k], (budget - x.civOut) * 8);
          if (amt < 0.5) continue;
          avail[s][k] -= amt; G.C[s].x.sold[k] += amt; G.C[s].x.civIn += amt / 8;
          x.civOut += amt / 8; x.imp[k] += amt * eff; x.src[s] = (x.src[s] || 0) + amt * eff; want -= amt * eff;
        }
      }
      x.civOut = Math.ceil(x.civOut - 0.01);
    }
    for (const t of tags) G.C[t].x.civIn = Math.floor(G.C[t].x.civIn + 0.01);
  };
  function isEnemyBloc(s, t) { for (const e of H.Dp.enemies(t)) if (H.Dp.friendly(s, e)) return true; return false; }

  // ---------- Spieler-/KI-Aktionen: Bau ----------
  E.queued = function (c, type, pid) { let n = 0; for (const b of c.build) if (b.t === type && b.pid === pid) n++; return n; };
  E.canBuild = function (c, type, pid) {
    const d = D.BLD[type], p = H.G.P[pid], P = H.M.P[pid];
    if (p.o !== c.tag || p.c !== c.tag) return 'Nicht unser Gebiet';
    if (d.tech && !c.tech[d.tech]) return 'Technologie fehlt';
    if (d.coastal && !P.coastal) return 'Nur an der Küste';
    if (d.max && p[type] + E.queued(c, type, pid) >= d.max) return 'Maximalstufe erreicht';
    if (d.slot) { let q = 0; for (const b of c.build) if (b.pid === pid && D.BLD[b.t].slot) q++; if (H.W.usedSlots(pid) + q >= H.W.slots(pid)) return 'Kein Bauplatz frei'; }
    return null;
  };
  E.addBuild = function (c, type, pid, front) {
    if (E.canBuild(c, type, pid)) return false;
    c.build[front ? 'unshift' : 'push']({ t: type, pid, pr: 0, u: 0 });
    return true;
  };
  E.bestBuildProv = function (c, type) {
    const G = H.G, MP = H.M.P; let best = -1, bs = -1e9;
    for (let i = 0; i < G.P.length; i++) {
      const p = G.P[i]; if (p.o !== c.tag || p.c !== c.tag) continue;
      if (E.canBuild(c, type, i)) continue;
      let s = p.infra * 3 + MP[i].vp * 0.2 - E.queued(c, type, i) * 2 + (H.W.isCore(i, c.tag) ? 10 : 0);
      // gefährdete Grenzprovinzen meiden
      for (const n of MP[i].nb) { const o = G.P[n.id].c; if (o !== c.tag && !H.Dp.friendly(o, c.tag)) { s -= H.Dp.atWar(o, c.tag) ? 14 : 3; break; } }
      if (type === 'infra') s = -p.infra * 5 + MP[i].vp + p.civ + p.mil;
      if (type === 'port') s = MP[i].vp - p.port * 6;
      if (type === 'air') s = MP[i].vp - p.air * 5;
      if (type === 'aa') s = (p.civ + p.mil) * 2 - p.aa * 8;
      if (type === 'fort') { s = -100; for (const n of MP[i].nb) { const o = G.P[n.id].o; if (o !== c.tag && !H.Dp.friendly(o, c.tag)) { s = MP[i].vp - p.fort * 4 + (H.Dp.opinion(c.tag, o) < 0 ? 10 : 0); break; } } }
      if (s > bs) { bs = s; best = i; }
    }
    return best;
  };

  // ---------- Produktion ----------
  E.eqAvail = (c, eq) => { const d = D.EQ[eq]; return !d.tech || !!c.tech[d.tech]; };
  E.addLine = function (c, eq, n) {
    if (!E.eqAvail(c, eq)) return null;
    let l = null; for (const z of c.lines) if (z.eq === eq) l = z;
    if (!l) { l = { eq, n: 0, eff: 0.15, out: 0 }; c.lines.push(l); }
    E.lineDelta(c, l, n || 0);
    return l;
  };
  E.lineDelta = function (c, l, d) {
    const used = U.sum(c.lines, (z) => z.n);
    if (d > 0) { d = Math.min(d, Math.max(0, c.x.mil - used)); if (d <= 0) return; l.eff = (l.eff * l.n + 0.15 * d) / (l.n + d); l.n += d; }
    else { l.n = Math.max(0, l.n + d); }
  };
  E.removeLine = function (c, l) { const i = c.lines.indexOf(l); if (i >= 0) c.lines.splice(i, 1); };
  E.shipAvail = (c, cls) => { const d = D.SHIP[cls]; return !d.tech || !!c.tech[d.tech]; };
  E.addYard = function (c, cls, n) {
    if (!E.shipAvail(c, cls)) return null;
    const used = U.sum(c.yards, (y) => y.n); const k = Math.min(n || 1, Math.max(0, c.x.dock - used), 10);
    const y = { cls, n: k, p: 0, q: 1 }; c.yards.push(y); return y;
  };
  E.yardDelta = function (c, y, d) {
    const used = U.sum(c.yards, (z) => z.n);
    if (d > 0) y.n += Math.min(d, Math.max(0, c.x.dock - used), 10 - y.n); else y.n = Math.max(0, y.n + d);
  };

  // ---------- Forschung ----------
  E.techAvail = function (c, t) {
    if (c.tech[t.id]) return false;
    for (const r of t.req) if (!c.tech[r]) return false;
    for (const r of c.research) if (r.id === t.id) return false;
    // Doktrinen: je Gruppe nur ein Zweig
    if (t.ex) for (const id in c.tech) { const o = D.TECH[id]; if (o && o.ex === t.ex && o.id !== t.id) return false; }
    if (t.ex) for (const r of c.research) { const o = D.TECH[r.id]; if (o.ex === t.ex) return false; }
    return true;
  };
  E.startResearch = function (c, id) {
    const t = D.TECH[id]; if (!t || !E.techAvail(c, t) || c.research.length >= c.rs) return false;
    c.research.push({ id, p: 0 }); return true;
  };
  E.cancelResearch = function (c, id) { c.research = c.research.filter((r) => r.id !== id); };
})();
