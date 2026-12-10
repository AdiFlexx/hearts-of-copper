/* Hearts of Copper – Heer: Divisionen, Bewegung, Wegfindung, Gefechte, Nachschub */
(function () {
  'use strict';
  const H = window.HOC, D = H.D, U = H.U;
  const Mi = (H.Mi = {});
  const C = (t) => H.G.C[t];
  const OD = 0.085, SD = 0.019; // Organisations- und Stärkeverlust je Treffer

  // ---------- Kennwerte einer Divisionsvorlage ----------
  Mi.tplStats = function (c, tpl) {
    const rt = H.rt; const m = H.E.mods(c);
    let cache = rt.ds[c.tag]; if (!cache) cache = rt.ds[c.tag] = {};
    let s = cache[tpl.id]; if (s) return s;
    s = { sa: 0, ha: 0, df: 0, bk: 0, hp: 0, org: 0, men: 0, eq: {}, w: 0, hard: 0, ap: 0, arm: 0, spd: 99, sup: 0, fuel: 0, mtn: 0, aa: 0, pz: 0, n: 0 };
    let maxAp = 0, maxArm = 0, sumAp = 0, sumArm = 0;
    for (const k in tpl.b) {
      const n = tpl.b[k]; if (!n) continue; const b = D.BN[k];
      let sa = b.sa, ha = b.ha, df = b.df, bk = b.bk, ap = b.ap, arm = b.arm;
      if (b.cls === 'inf' || b.cls === 'mot') { sa *= 1 + (m.infAtk || 0); df *= 1 + (m.infDef || 0); ap += m.infAp || 0; }
      if (b.cls === 'mot') { sa *= 1 + (m.motAtk || 0); df *= 1 + (m.motAtk || 0); }
      if (k === 'art') sa *= 1 + (m.artAtk || 0);
      if (k === 'pak') { ha *= 1 + (m.pakAtk || 0); ap *= 1 + (m.pakAtk || 0); }
      if (b.cls === 'pz') { sa *= 1 + (m.pzAtk || 0); ha *= 1 + (m.pzAtk || 0); arm *= 1 + (m.pzArm || 0); ap *= 1 + (m.pzAtk || 0); bk *= 1 + (m.pzBrk || 0); }
      bk *= 1 + (m.brk || 0);
      s.sa += sa * n; s.ha += ha * n; s.df += df * n; s.bk += bk * n; s.hp += b.hp * n; s.org += b.org * n; s.men += b.men * n; s.w += b.w * n;
      s.hard += b.hard * n; s.sup += b.sup * n; s.fuel += b.fuel * n; s.n += n;
      if (b.mtn) s.mtn += n; if (b.aa) s.aa += n; if (b.cls === 'pz') s.pz += n;
      if (b.spd < s.spd) s.spd = b.spd;
      for (const e in b.eq) s.eq[e] = (s.eq[e] || 0) + b.eq[e] * n;
      sumAp += ap * n; sumArm += arm * n; if (ap > maxAp) maxAp = ap; if (arm > maxArm) maxArm = arm;
    }
    const n = s.n || 1;
    s.sa *= 1 + (m.atk || 0); s.ha *= 1 + (m.atk || 0); s.df *= 1 + (m.def || 0);
    s.org = (s.org / n) * (1 + (m.org || 0)); s.hard /= n; s.mtn /= n; s.pz /= n;
    s.ap = 0.4 * maxAp + 0.6 * sumAp / n; s.arm = 0.4 * maxArm + 0.6 * sumArm / n;
    s.spd = (s.spd === 99 ? 4 : s.spd) * (1 + (m.speed || 0));
    s.sup *= Math.max(0.3, 1 + (m.supplyUse || 0));
    s.hp = Math.max(1, s.hp); s.org = Math.max(5, s.org);
    s.pw = s.sa + s.ha * 0.5 + s.df * 0.35 + s.bk * 0.5;
    cache[tpl.id] = s;
    return s;
  };
  Mi.stats = function (u) { const c = C(u.o); const t = H.W.tplById(c, u.tpl) || c.tpl[0]; return Mi.tplStats(c, t); };
  Mi.tplOf = function (u) { const c = C(u.o); return H.W.tplById(c, u.tpl) || c.tpl[0]; };
  Mi.power = function (u) { return Mi.stats(u).pw * u.str * (0.35 + 0.65 * u.org) * (0.5 + 0.5 * u.sup); };
  // Meerengen und Kanäle: offen für den Besitzer und seine Freunde, für Friedliche und für Garantiemächte
  Mi.gateOpen = function (tag, pid) {
    const ctrl = H.G.P[pid].c; if (ctrl === tag || H.Dp.friendly(tag, ctrl)) return true;
    if (H.Dp.atWar(tag, ctrl)) return false;
    if (!H.Dp.inWar(tag)) return true;
    return C(tag).guar.indexOf(ctrl) >= 0;
  };
  Mi.tplCost = function (c, tpl) { let ic = 0; const s = Mi.tplStats(c, tpl); for (const e in s.eq) ic += s.eq[e] * D.EQ[e].cost; return ic; };

  // ---------- Erzeugen / Entfernen ----------
  Mi.spawn = function (c, tpl, pid, xp, army) {
    const G = H.G; const key = tpl.key || 'x' + tpl.id;
    c.cnt[key] = (c.cnt[key] || 0) + 1;
    const u = { id: G.uid++, o: c.tag, tpl: tpl.id, n: c.cnt[key] + '. ' + tpl.n, loc: pid, str: 1, org: 1, xp: xp || 0.2, path: [], mp: 0, need: 0, atk: -1, army: army || 0, ent: 0, ret: false, sup: 1 };
    G.U[u.id] = u; H.rt.at[pid].push(u.id);
    H.rt.unitsV = (H.rt.unitsV || 0) + 1;
    return u;
  };
  function detach(u) {
    const rt = H.rt, NP = H.M.NP; const l = u.loc < NP ? rt.at[u.loc] : rt.sea[u.loc - NP];
    const i = l.indexOf(u.id); if (i >= 0) l.splice(i, 1);
  }
  Mi.kill = function (u, how) {
    const G = H.G; if (!G.U[u.id]) return;
    const c = C(u.o), s = Mi.stats(u);
    const men = s.men * u.str; c.cas += men; c.mpLost += men * (how === 'disband' ? 0 : 1);
    if (how === 'disband') { for (const e in s.eq) c.stock[e] += Math.round(s.eq[e] * u.str * 0.9); }
    detach(u); delete G.U[u.id]; if (H.rt.moving) H.rt.moving.delete(u.id);
    H.rt.unitsV = (H.rt.unitsV || 0) + 1;
    if (how !== 'disband' && how !== 'quiet') H.emit('unitlost', u, how);
  };
  Mi.removeAll = function (tag) { const G = H.G; for (const id in G.U) { const u = G.U[id]; if (u.o === tag) { detach(u); delete G.U[id]; if (H.rt.moving) H.rt.moving.delete(u.id); } } H.rt.unitsV = (H.rt.unitsV || 0) + 1; };
  Mi.needsOfAll = function (c) { const G = H.G, n = {}; for (const id in G.U) { const u = G.U[id]; if (u.o !== c.tag) continue; const s = Mi.stats(u); for (const e in s.eq) n[e] = (n[e] || 0) + s.eq[e]; } return n; };
  Mi.equipFrac = function (c, tpl) { const s = Mi.tplStats(c, tpl); let f = 1; for (const e in s.eq) f = Math.min(f, (c.stock[e] || 0) / s.eq[e]); return Math.max(0, f); };
  Mi.equipRatio = function (c, tpl) { const s = Mi.tplStats(c, tpl); let f = 99; for (const e in s.eq) f = Math.min(f, (c.stock[e] || 0) / s.eq[e]); return f; };
  Mi.takeEquip = function (c, tpl, frac) { const s = Mi.tplStats(c, tpl); for (const e in s.eq) c.stock[e] = Math.max(0, c.stock[e] - s.eq[e] * frac); };
  Mi.unitsOf = function (tag) { const G = H.G, out = []; for (const id in G.U) if (G.U[id].o === tag) out.push(G.U[id]); return out; };
  Mi.trainDays = function (c, tpl) { let n = 0; for (const k in tpl.b) n += tpl.b[k]; return 40 + 3 * n + (tpl.b.pz ? 15 : 0); };
  Mi.queueTrain = function (c, tpl, pid, army) {
    const s = Mi.tplStats(c, tpl);
    if (c.x.mp < s.men) return 'Nicht genug Wehrfähige';
    c.train.push({ tpl: tpl.id, p: 0, need: Mi.trainDays(c, tpl), men: s.men, pid, army: army || 0 });
    c.x.mp -= s.men;
    return null;
  };

  // ---------- Betreten von Provinzen ----------
  Mi.canEnter = function (tag, pid) { const ctrl = H.G.P[pid].c; return ctrl === tag || H.Dp.friendly(tag, ctrl) || H.Dp.atWar(tag, ctrl); };
  Mi.hostileAt = function (tag, pid) {
    const l = H.rt.at[pid], G = H.G; if (!l.length) return false;
    const en = H.rt.enemy[tag]; if (!en || !en.size) return false;
    for (let i = 0; i < l.length; i++) { const u = G.U[l[i]]; if (!u.ret && en.has(u.o)) return true; }
    return false;
  };
  function nbOf(a, b) { const l = H.M.P[a].nb; for (let i = 0; i < l.length; i++) if (l[i].id === b) return l[i]; return null; }
  Mi.stepHours = function (tag, a, b, spd) {
    const M = H.M, NP = M.NP, G = H.G;
    if (a >= NP && b >= NP) return 30;
    if (a < NP && b >= NP) return 24;
    if (a >= NP) { const hostile = H.Dp.atWar(tag, G.P[b].c); return hostile ? 72 : G.P[b].port ? 12 : 40; }
    const nb = nbOf(a, b); if (!nb) return 1e9;
    const hostile = G.P[b].c !== tag && H.Dp.atWar(tag, G.P[b].c);
    // Vormarsch in Feindesland ist langsamer (Sicherung, zerstörte Wege)
    const f = D.TERR[M.P[b].terr].mv * (0.7 + 0.075 * G.P[b].infra) * (hostile ? 0.6 : 1);
    return Math.max(8, nb.km / (spd * f)) + (nb.strait ? 24 : 0);
  };

  // ---------- Wegfindung (Land + See) ----------
  let pDist, pPrev, pStamp, pCur = 0;
  Mi.path = function (tag, from, to, o) {
    o = o || {};
    const M = H.M, G = H.G, NP = M.NP, n = NP + M.NS, spd = o.spd || 4, allowSea = o.sea !== false;
    if (from === to) return [];
    if (!pDist || pDist.length !== n) { pDist = new Float64Array(n); pPrev = new Int32Array(n); pStamp = new Uint32Array(n); }
    if (to < NP && !Mi.canEnter(tag, to)) return null;
    pCur++;
    const heap = new U.Heap();
    // A*: Schätzung über die Luftlinie (Sehne auf der Erdkugel) bei voller Marschgeschwindigkeit
    const X = M.XYZ, t3 = to * 3, tx = X[t3], ty = X[t3 + 1], tz = X[t3 + 2], hk = 6371 / (spd * 1.08) * 0.97;
    const hf = (v) => { const v3 = v * 3, dx = X[v3] - tx, dy = X[v3 + 1] - ty, dz = X[v3 + 2] - tz; return Math.sqrt(dx * dx + dy * dy + dz * dz) * hk; };
    const relax = (v, d, p) => { if (pStamp[v] !== pCur || d < pDist[v]) { pStamp[v] = pCur; pDist[v] = d; pPrev[v] = p; heap.push(d + hf(v), v); } };
    relax(from, 0, -1);
    const en = H.rt.enemy[tag];
    while (heap.size()) {
      const f = heap.topKey(); const a = heap.pop();
      const d = pDist[a];
      if (f > d + hf(a) + 1e-6) continue;
      if (a === to) break;
      if (o.max && f > o.max) break;
      if (a < NP) {
        const nbs = M.P[a].nb;
        for (let i = 0; i < nbs.length; i++) {
          const b = nbs[i].id; if (!Mi.canEnter(tag, b)) continue;
          const ctrl = G.P[b].c; const hostile = ctrl !== tag && en.has(ctrl);
          if (hostile && o.noEnemy) continue;
          relax(b, d + Mi.stepHours(tag, a, b, spd) + (hostile ? 30 : 0), a);
        }
        if (allowSea && G.P[a].port > 0 && !en.has(G.P[a].c)) { const zs = M.P[a].seas; for (let i = 0; i < zs.length; i++) relax(NP + zs[i], d + 24, a); }
      } else {
        const z = M.SZ[a - NP];
        for (let i = 0; i < z.nb.length; i++) {
          const e = z.nb[i]; if (e.gate >= 0 && !Mi.gateOpen(tag, e.gate)) continue;
          if (o.safe) { const dom = H.rt.seaDom[e.id]; if (dom && en.has(dom)) continue; }
          relax(NP + e.id, d + 30, a);
        }
        for (let i = 0; i < z.coast.length; i++) {
          const p = z.coast[i]; if (!Mi.canEnter(tag, p)) continue;
          const hostile = en.has(G.P[p].c);
          if (hostile && (p !== to || o.invade === false)) continue;
          relax(p, d + (hostile ? 160 : G.P[p].port ? 12 : 40), a);
        }
      }
    }
    if (pStamp[to] !== pCur) return null;
    const out = []; let v = to; while (v !== from && v >= 0) { out.push(v); v = pPrev[v]; }
    out.reverse(); Mi.lastCost = pDist[to];
    return out;
  };

  // ---------- Befehle ----------
  Mi.order = function (u, to, o) {
    if (u.ret) return false;
    const s = Mi.stats(u);
    const p = Mi.path(u.o, u.loc, to, Object.assign({ spd: s.spd }, o || {}));
    if (!p) return false;
    if (!p.length) { Mi.halt(u); return true; }
    if (u.path.length && u.path[0] === p[0]) { /* Fortschritt behalten */ } else { u.mp = 0; u.need = 0; if (u.atk >= 0) u.atk = -1; }
    u.path = p; u.ent = 0;
    H.rt.moving.add(u.id);
    return true;
  };
  Mi.halt = function (u) { if (u.ret) return; u.path = []; u.mp = 0; u.need = 0; u.atk = -1; H.rt.moving.delete(u.id); };

  function ensureBattle(pid, u) {
    const G = H.G; let b = G.battles[pid];
    if (!b) { b = G.battles[pid] = { p: pid, t0: G.hour, a: u.o, da: 1, dd: 1, ids: [], prog: 0.5, an: 0, dn: 0 }; H.emit('battle', pid, u.o); }
    if (b.ids.indexOf(u.id) < 0) b.ids.push(u.id);
    u.atk = pid;
  }

  // ---------- Stündlich: Bewegung ----------
  Mi.hour = function () {
    const G = H.G, rt = H.rt, M = H.M, NP = M.NP;
    if (rt.supQ && rt.supQ.length) Mi.refreshSupply(new Set(rt.supQ.splice(0, 3)));
    for (const id of rt.moving) {
      const u = G.U[id];
      if (!u || !u.path.length) { rt.moving.delete(id); continue; }
      const next = u.path[0];
      if (u.need === 0) {
        if (next < NP) {
          if (!Mi.canEnter(u.o, next)) { u.ret = false; Mi.halt(u); continue; }
          if (u.ret && (H.Dp.atWar(u.o, G.P[next].c) || Mi.hostileAt(u.o, next))) { u.ret = false; u.path = []; rt.moving.delete(id); retreat(u); continue; }
        }
        const s = Mi.stats(u);
        let spd = s.spd * (s.fuel > 0 ? 0.55 + 0.45 * C(u.o).x.fuel : 1) * (u.ret ? 1.5 : 1);
        if (u.army) { const a = armyOf(u); if (a && a.gen && a.gen.trait === 'bold') spd *= 1.1; }
        u.need = Mi.stepHours(u.o, u.loc, next, spd);
        if (u.need > 1e8) { u.ret = false; Mi.halt(u); continue; }
      }
      if (next < NP && !u.ret) {
        if (Mi.hostileAt(u.o, next)) { if (u.atk !== next) ensureBattle(next, u); }
        else if (u.atk >= 0) u.atk = -1;
      }
      u.mp++;
      if (u.atk >= 0) { if (u.mp > u.need - 1) u.mp = u.need - 1; continue; }
      if (u.mp >= u.need) arrive(u, next);
    }
  };
  function arrive(u, next) {
    const rt = H.rt, G = H.G, NP = H.M.NP;
    detach(u); u.loc = next; u.path.shift(); u.mp = 0; u.need = 0; u.ent = 0;
    if (next < NP) {
      rt.at[next].push(u.id);
      const ctrl = G.P[next].c;
      if (ctrl !== u.o && H.Dp.atWar(u.o, ctrl)) Mi.capture(next, u.o);
      if (u.ret) { u.ret = false; u.path = []; }
    } else rt.sea[next - NP].push(u.id);
    if (!u.path.length) rt.moving.delete(u.id);
    rt.unitsV = (rt.unitsV || 0) + 1;
  }
  function armyOf(u) { const c = C(u.o); for (const a of c.armies) if (a.id === u.army) return a; return null; }
  Mi.armyOf = armyOf;

  // ---------- Eroberung ----------
  Mi.capture = function (pid, tag) {
    const G = H.G, p = G.P[pid], old = p.c; if (old === tag) return;
    let nc = tag;
    if (p.o !== tag && H.Dp.friendly(p.o, tag) && C(p.o).on && !C(p.o).capit) nc = p.o;
    p.c = nc;
    if (H.Dp.atWar(tag, p.o)) { const c = C(tag); c.score[p.o] = (c.score[p.o] || 0) + H.M.P[pid].vp * 2 + 1; }
    if (p.fort > 0) p.fort--;
    for (const w of G.wars) if ((w.A.indexOf(tag) >= 0 && w.B.indexOf(old) >= 0) || (w.B.indexOf(tag) >= 0 && w.A.indexOf(old) >= 0)) w.last = G.hour;
    H.N.portLost(pid);
    H.rt.mapDirty = true; H.rt.supDirty = true; H.rt.ctrlV++;
    H.emit('capture', pid, nc, old);
    if (H.M.P[pid].vp >= 8 && (tag === G.player || p.o === G.player || D.C[p.o].major)) H.W.news(H.W.name(nc) + ' nimmt ' + H.M.P[pid].name + ' ein.', 'cap', [nc, p.o]);
    const oc = C(p.o);
    if (oc && oc.on && oc.cap === pid && p.o !== nc) {
      let best = -1, bs = -1; for (let i = 0; i < G.P.length; i++) if (G.P[i].o === p.o && G.P[i].c === p.o) { const s = H.M.P[i].vp + (H.W.isCore(i, p.o) ? 50 : 0); if (s > bs) { bs = s; best = i; } }
      if (best >= 0) { oc.cap = best; oc.ws = Math.max(0, oc.ws - 0.05); if (D.C[p.o].major || p.o === G.player) H.W.news('Die Regierung von ' + H.W.name(p.o) + ' weicht nach ' + H.M.P[best].name + ' aus.', 'cap', [p.o]); }
    }
    if (p.o !== nc && H.Dp.atWar(tag, p.o)) H.Dp.checkCapitulation(p.o);
    if (old !== p.o && old !== nc && C(old) && C(old).on) { /* Besatzer verliert Gebiet */ }
  };
  // Einheiten, die nach einem Friedensschluss nicht mehr in einer Provinz stehen dürfen, werden verlegt
  Mi.evict = function (pid) {
    const G = H.G, rt = H.rt, M = H.M;
    for (const id of rt.at[pid].slice()) {
      const u = G.U[id]; if (!u || Mi.canEnter(u.o, pid) && !H.Dp.atWar(u.o, G.P[pid].c)) continue;
      // nächste eigene/befreundete Provinz suchen
      let found = -1; const seen = new Set([pid]); let fr = [pid];
      for (let depth = 0; depth < 40 && found < 0 && fr.length; depth++) {
        const nx = [];
        for (const a of fr) for (const n of M.P[a].nb) { if (seen.has(n.id)) continue; seen.add(n.id); const ctrl = G.P[n.id].c; if (ctrl === u.o || H.Dp.friendly(u.o, ctrl)) { found = n.id; break; } nx.push(n.id); }
        fr = nx;
      }
      if (found < 0 && G.P[C(u.o).cap] && G.P[C(u.o).cap].c === u.o) found = C(u.o).cap;
      if (found < 0) { Mi.kill(u, 'quiet'); continue; }
      detach(u); u.loc = found; rt.at[found].push(u.id); u.path = []; u.mp = 0; u.need = 0; u.atk = -1; u.ret = false; rt.moving.delete(u.id);
    }
    rt.unitsV = (rt.unitsV || 0) + 1;
  };

  // ---------- Rückzug ----------
  function retreat(u) {
    const G = H.G, M = H.M, rt = H.rt; const here = u.loc;
    let best = -1, bs = -1e9; const cap = C(u.o).cap, cp = M.P[cap] ? M.P[cap].c : [0, 0];
    for (const n of M.P[here].nb) {
      const ctrl = G.P[n.id].c;
      if (!(ctrl === u.o || H.Dp.friendly(u.o, ctrl))) continue;
      if (Mi.hostileAt(u.o, n.id)) continue;
      const b = G.battles[n.id]; if (b && H.Dp.atWar(b.a, u.o)) continue;
      const P = M.P[n.id];
      let s = (ctrl === u.o ? 20 : 0) + rt.at[n.id].length * 2 - Math.hypot(P.c[0] - cp[0], P.c[1] - cp[1]) * 0.01 - (n.strait ? 15 : 0);
      for (const n2 of P.nb) if (H.Dp.atWar(u.o, G.P[n2.id].c)) { s -= 6; break; }
      if (s > bs) { bs = s; best = n.id; }
    }
    u.atk = -1; u.ent = 0;
    if (best < 0) {
      // Kessel: die Division wird aufgerieben
      const s = Mi.stats(u); const b = G.battles[here];
      if (b) { const v = C(b.a); v.score[u.o] = (v.score[u.o] || 0) + 6; for (const e of ['inf', 'art', 'truck', 'tank']) if (s.eq[e]) v.stock[e] += Math.round(s.eq[e] * u.str * 0.25); v.kills = (v.kills || 0) + 1; }
      Mi.kill(u, 'kessel');
      return;
    }
    u.ret = true; u.path = [best]; u.mp = 0; u.need = 0; u.org = Math.max(u.org, 0.04);
    rt.moving.add(u.id);
  }
  Mi.retreat = retreat;

  // ---------- Stündlich: Gefechte ----------
  Mi.hourBattles = function () {
    const G = H.G, rt = H.rt, M = H.M, NP = M.NP;
    for (const key in G.battles) {
      const b = G.battles[key], pid = b.p, P = M.P[pid], gp = G.P[pid];
      const atk = [];
      for (let i = 0; i < b.ids.length; i++) { const u = G.U[b.ids[i]]; if (u && u.atk === pid && u.org > 0.02 && u.path[0] === pid) atk.push(u); else { if (u && u.atk === pid) u.atk = -1; b.ids.splice(i--, 1); } }
      if (!atk.length) { delete G.battles[key]; H.emit('battleEnd', pid, false, b); continue; }
      b.a = atk[0].o;
      const def = []; const here = rt.at[pid];
      for (let i = 0; i < here.length; i++) { const u = G.U[here[i]]; if (!u.ret && H.Dp.atWar(u.o, b.a)) def.push(u); }
      if (!def.length) { for (const u of atk) u.atk = -1; delete G.battles[key]; H.emit('battleEnd', pid, true, b); continue; }
      if ((G.hour - b.t0) % 6 === 0) { b.da = U.rand(0.85, 1.15); b.dd = U.rand(0.85, 1.15); }
      // Frontbreite
      const dirs = new Set(); for (const u of atk) dirs.add(u.loc);
      // kleine Provinzen haben oft viele Nachbarn: zusätzliche Richtungen bringen nur begrenzt mehr Breite
      const width = Math.min(160, 80 + 28 * (dirs.size - 1));
      // Der Verteidiger kann in seiner Provinz weniger Kräfte entfalten als ein Angreifer, der aus mehreren Richtungen kommt
      const widthD = Math.min(140, 80 + 20 * (dirs.size - 1));
      const engage = (list, wd) => { list.sort((x, y) => y.org * y.str - x.org * x.str); const out = []; let w = 0; for (const u of list) { const s = Mi.stats(u); if (w >= wd) break; out.push(u); w += s.w; } return out; };
      const A = engage(atk, width), Dd = engage(def, widthD);
      const terr = D.TERR[P.terr]; const reg = P.region;
      const airA = (rt.airSup[reg] && rt.airSup[reg][b.a]) || 0;
      const flank = 1 + Math.min(0.15, 0.06 * (dirs.size - 1));
      // Angreifer
      let aSoft = 0, aHard = 0, aAp = 0; const aMod = [];
      for (const u of A) {
        const s = Mi.stats(u), c = C(u.o), m = H.E.mods(c);
        let mod = (0.3 + 0.7 * u.str) * (0.5 + 0.5 * u.sup) * (0.9 + 0.35 * u.xp) * b.da * flank * (1 + 0.2 * airA);
        let tp = terr.atk; if ((P.terr === 'm' || P.terr === 'h') && s.mtn) tp *= 1 - 0.6 * s.mtn;
        if (s.pz && 'fmujs'.indexOf(P.terr) >= 0) tp -= 0.15 * s.pz;
        mod *= Math.max(0.2, 1 + tp);
        if (gp.fort) mod *= Math.max(0.3, 1 - 0.12 * gp.fort * (1 - (m.fortAtk || 0)));
        if (u.loc >= NP) mod *= Math.min(1, 0.4 + (m.invasion || 0) * 0.8);
        else { const nb = nbOf(u.loc, pid); if (nb && nb.strait) mod *= 0.7; }
        if (s.fuel > 0) mod *= 0.6 + 0.4 * c.x.fuel;
        if (u.org < 0.25) mod *= 0.6;
        const a = u.army ? armyOf(u) : null; if (a && a.gen) mod *= 1 + 0.03 * a.gen.skill + (a.gen.trait === 'off' ? 0.1 : a.gen.trait === 'bold' ? 0.05 : a.gen.trait === 'pz' ? 0.15 * s.pz : 0);
        if (a && a.plan && a.order.t === 'plan') mod *= 1 + a.plan.pb; // Planungsbonus
        aMod.push(mod); aSoft += s.sa * mod; aHard += s.ha * mod; if (s.ap > aAp) aAp = s.ap;
      }
      // Verteidiger
      let dSoft = 0, dHard = 0, dAp = 0; const dMod = [];
      for (const u of Dd) {
        const s = Mi.stats(u), c = C(u.o), m = H.E.mods(c);
        const airD = (rt.airSup[reg] && rt.airSup[reg][u.o]) || 0;
        let mod = (0.3 + 0.7 * u.str) * (0.5 + 0.5 * u.sup) * (0.9 + 0.35 * u.xp) * b.dd * (1 + 0.2 * airD);
        mod *= 1 + Math.min(0.3, u.ent * 0.02) * (1 + (m.entrench || 0));
        if (m.coreDef && H.W.isCore(pid, u.o)) mod *= 1 + m.coreDef;
        if (s.fuel > 0) mod *= 0.7 + 0.3 * c.x.fuel;
        const a = u.army ? armyOf(u) : null; if (a && a.gen) mod *= 1 + 0.03 * a.gen.skill + (a.gen.trait === 'def' ? 0.1 : 0);
        if (a && a.plan && a.order.t === 'plan' && a.plan.fr.indexOf(pid) >= 0) mod *= 1 + 0.5 * a.plan.pb; // vorbereitete Stellung
        dMod.push(mod); dSoft += s.sa * mod; dHard += s.ha * mod; if (s.ap > dAp) dAp = s.ap;
      }
      // Luftnahunterstützung
      const cas = rt.cas[reg] || {};
      let casA = 0, casD = 0;
      for (const t in cas) { if (H.Dp.atWar(t, Dd[0].o) && (t === b.a || H.Dp.friendly(t, b.a))) casA += cas[t]; else if (H.Dp.atWar(t, b.a)) casD += cas[t]; }
      const nb = rt.casN[reg] || 1; casA = casA * 0.03 / nb; casD = casD * 0.03 / nb;
      // Schaden an den Verteidigern
      let dOrg = 0, aOrg = 0;
      const hit = (u, s, inc, block, ap, casH) => {
        let hits = Math.min(inc, block) * 0.1 + Math.max(0, inc - block) * 0.4;
        if (s.arm > ap) hits *= 0.6;
        hits += casH * Math.max(0.3, 1 - 0.15 * s.aa);
        const c = C(u.o);
        const sl = Math.min(u.str, hits * SD / s.hp);
        u.org -= hits * OD / s.org; u.str -= sl; u.xp = Math.min(1, u.xp + 0.0005);
        const men = sl * s.men * (1 + (H.E.mods(c).casualty || 0)); c.cas += men; c.mpLost += men;
        return men;
      };
      for (let i = 0; i < Dd.length; i++) {
        const u = Dd[i], s = Mi.stats(u);
        const inc = (aSoft * (1 - s.hard) + aHard * s.hard) / Dd.length;
        const men = hit(u, s, inc, s.df * dMod[i], aAp, casA / Dd.length);
        const v = C(b.a); v.score[u.o] = (v.score[u.o] || 0) + men / 1500;
      }
      for (let i = 0; i < A.length; i++) {
        const u = A[i], s = Mi.stats(u);
        const inc = (dSoft * (1 - s.hard) + dHard * s.hard) / A.length;
        const men = hit(u, s, inc, s.bk * aMod[i], dAp, casD / A.length);
        const v = C(Dd[0].o); v.score[u.o] = (v.score[u.o] || 0) + men / 1500;
      }
      // Auswertung
      for (const u of Dd) { if (u.str <= 0.03) { const v = C(b.a); v.kills = (v.kills || 0) + 1; Mi.kill(u, 'battle'); } else if (u.org <= 0) retreat(u); else dOrg += u.org; }
      for (const u of A) { if (u.str <= 0.03) Mi.kill(u, 'battle'); else if (u.org <= 0.02) { u.org = 0.02; Mi.halt(u); } else aOrg += u.org; }
      b.an = atk.length; b.dn = def.length;
      const ao = aOrg / Math.max(1, A.length), dorg = dOrg / Math.max(1, Dd.length);
      b.prog = ao + dorg > 0 ? ao / (ao + dorg) : 0.5;
    }
  };

  // ---------- Nachschub ----------
  Mi.supplyCap = function (pid) { const p = H.G.P[pid]; return (3 + 2.2 * p.infra + 2 * p.port) * D.TERR[H.M.P[pid].terr].sup; };
  // only: Menge von Ländern, deren Nachschub neu berechnet wird (sonst alle)
  Mi.refreshSupply = function (only) {
    const G = H.G, M = H.M, rt = H.rt, NP = M.NP;
    if (!only) { rt.sup = {}; rt.supDirty = false; rt.supQ = null; }
    const hubs = []; for (let i = 0; i < NP; i++) if (G.P[i].hub) hubs.push(i);
    const use = new Float32Array(NP);
    const landUnits = new Set();
    for (const id in G.U) { const u = G.U[id]; if (u.loc < NP) { use[u.loc] += Mi.stats(u).sup; landUnits.add(u.o); } }
    for (const tag in G.C) {
      if (only && !only.has(tag)) continue;
      const c = G.C[tag]; if (!c.on || !H.Dp.inWar(tag) || !landUnits.has(tag)) { delete rt.sup[tag]; continue; }
      // Entfernung (in Etappen zu etwa 150 km) zur nächsten Nachschubquelle:
      // Hauptstadt, verbündete Hauptstädte, Häfen und Versorgungszentren mit Bahnanschluss
      const dist = new Float64Array(NP).fill(1e9); const heap = new U.Heap();
      const fr = (ctrl) => ctrl === tag || H.Dp.friendly(tag, ctrl);
      const src = (i, d) => { if (d < dist[i]) { dist[i] = d; heap.push(d, i); } };
      const blk = rt.block[tag] || 0;
      const portCost = (i) => (blk < 0.85 && G.P[i].port > 0 ? 2.5 - 0.5 * G.P[i].port + blk * 3 : 1e9);
      // Bahnnetz: zusammenhängende eigene/verbündete Landgebiete; ein Versorgungszentrum zählt, wenn sein Gebiet
      // die Hauptstadt (oder eine verbündete Hauptstadt) enthält, sonst über den besten Hafen des Gebiets
      const comp = new Int32Array(NP).fill(-1); const compBase = [];
      const roots = [];
      if (fr(G.P[c.cap].c)) roots.push([c.cap, 0]);
      for (const t in G.C) if (t !== tag && G.C[t].on && H.Dp.friendly(tag, t)) { const cp = G.C[t].cap; if (fr(G.P[cp].c)) roots.push([cp, 2]); }
      for (const [r, d0] of roots) src(r, d0);
      if (hubs.length) {
        const flood = (start) => {
          const id = compBase.length; let base = 1e9; const st = [start]; comp[start] = id;
          while (st.length) { const a = st.pop(); const pc = portCost(a); if (pc < base) base = pc; const nb = M.P[a].nb; for (let i = 0; i < nb.length; i++) { const b = nb[i].id; if (comp[b] < 0 && !nb[i].strait && fr(G.P[b].c)) { comp[b] = id; st.push(b); } } }
          compBase.push(base); return id;
        };
        for (const [r, d0] of roots) { const id = comp[r] >= 0 ? comp[r] : flood(r); compBase[id] = Math.min(compBase[id], d0); }
        for (const i of hubs) {
          if (!G.P[i].hub || !fr(G.P[i].c)) continue;
          const id = comp[i] >= 0 ? comp[i] : flood(i);
          const base = compBase[id]; if (base < 1e8) src(i, (base <= 0 ? 0.6 : base + 0.6) + (G.P[i].dmg || 0) * 2);
        }
      }
      if (blk < 0.85) for (let i = 0; i < NP; i++) if (G.P[i].port > 0 && fr(G.P[i].c)) src(i, portCost(i));
      while (heap.size()) {
        const d = heap.topKey(), a = heap.pop(); if (d > dist[a]) continue;
        const nb = M.P[a].nb;
        for (let i = 0; i < nb.length; i++) {
          const b = nb[i].id, pb = G.P[b]; if (!fr(pb.c)) continue;
          const t = M.P[b].terr;
          // eine Etappe entspricht etwa 150 km (unabhängig davon, wie fein die Provinzen sind)
          const kf = U.clamp(nb[i].km / 150, 0.15, 3);
          const nd = d + kf * (1 + (pb.o !== tag && !H.Dp.friendly(tag, pb.o) ? 0.8 : 0) + (t === 'm' || t === 'j' || t === 'd' || t === 's' ? 0.5 : 0) + (pb.infra <= 1 ? 0.4 : pb.infra >= 4 ? -0.25 : 0)) + (nb[i].strait ? 0.5 : 0);
          if (nd < dist[b]) { dist[b] = nd; heap.push(nd, b); }
        }
      }
      rt.sup[tag] = dist;
    }
    for (const id in G.U) {
      const u = G.U[id]; if (only && !only.has(u.o)) continue; if (u.loc >= NP) { u.sup = 1; continue; }
      const dist = rt.sup[u.o]; let rf = 1;
      if (dist) { const d = dist[u.loc]; if (d > 1e8) { u.sup = 0; continue; } rf = U.clamp(1 - 0.065 * (d - 4), 0.3, 1); }
      u.sup = Math.min(1, rf, Mi.supplyCap(u.loc) / Math.max(0.01, use[u.loc]));
    }
  };

  // ---------- Täglich: Erholung, Auffrischung, Verschleiß ----------
  Mi.day = function () {
    const G = H.G, rt = H.rt, NP = H.M.NP;
    for (const id in G.U) {
      const u = G.U[id], c = C(u.o), s = Mi.stats(u), m = H.E.mods(c);
      const inBattle = u.atk >= 0 || (u.loc < NP && G.battles[u.loc] && H.Dp.atWar(G.battles[u.loc].a, u.o));
      const moving = u.path.length > 0;
      if (!inBattle) {
        const a = u.army ? armyOf(u) : null;
        const regen = 0.26 * (1 + (m.orgRegen || 0) + (a && a.gen && a.gen.trait === 'log' ? 0.2 : 0)) * (moving ? 0.4 : 1) * (0.25 + 0.75 * u.sup);
        u.org = Math.min(u.sup === 0 ? 0.5 : 0.4 + 0.6 * Math.min(1, u.sup / 0.6), u.org + regen);
        if (!moving) u.ent = Math.min(15, u.ent + 1);
      }
      // Verschleiß bei schlechter Versorgung
      if (u.sup < 0.75 && H.Dp.inWar(u.o)) {
        const loss = u.sup === 0 ? 0.015 : u.sup < 0.45 ? 0.0012 + 0.014 * (0.45 - u.sup) : 0.004 * (0.75 - u.sup);
        u.str -= loss; const men = loss * s.men; c.cas += men; c.mpLost += men;
        if (u.str <= 0.05) { Mi.kill(u, 'supply'); continue; }
      }
      // Auffrischung
      if (u.str < 1 && u.sup > 0.4) {
        let d = Math.min(1 - u.str, 0.035 * (1 + (m.reinforce || 0)) * (inBattle ? 0.4 : 1));
        for (const e in s.eq) d = Math.min(d, (c.stock[e] || 0) / s.eq[e]);
        d = Math.min(d, Math.max(0, c.x.mp) / s.men);
        if (d > 0.0005) { u.str += d; for (const e in s.eq) c.stock[e] -= s.eq[e] * d; c.x.mp -= s.men * d; u.xp = Math.max(0.1, u.xp - d * 0.3); }
      }
      // Seetransport unter feindlicher Seeherrschaft
      if (u.loc >= NP) {
        const z = u.loc - NP; const dom = rt.seaDom[z];
        if (dom && H.Dp.atWar(dom, u.o) && !H.N.hasFleet(u.o, z)) {
          u.str -= U.rand(0.08, 0.2); c.cas += s.men * 0.12; c.mpLost += s.men * 0.12;
          if (u.str <= 0.15) { Mi.kill(u, 'sunk'); continue; }
        }
      }
    }
    // Nachschub: die Länder werden über die folgenden Stunden verteilt neu berechnet (keine Ruckler am Tageswechsel)
    if (rt.supDirty || G.hour % (24 * 2) === 0) {
      rt.supDirty = false;
      const q = []; for (const t in G.C) if (G.C[t].on && (H.Dp.inWar(t) || rt.sup[t])) q.push(t);
      rt.supQ = q;
    }
  };

  // ---------- Sichtbarkeit (Nebel des Krieges) ----------
  Mi.refreshVis = function () {
    const G = H.G, M = H.M, rt = H.rt, NP = M.NP, vis = rt.vis, me = G.player;
    if (G.opts.observer) { vis.fill(1); return; }
    vis.fill(0);
    const mark = (i) => { vis[i] = 1; const nb = M.P[i].nb; for (let k = 0; k < nb.length; k++) vis[nb[k].id] = 1; };
    for (let i = 0; i < NP; i++) { const c = G.P[i].c; if (c === me || H.Dp.friendly(me, c)) mark(i); }
    for (const id in G.U) { const u = G.U[id]; if (u.loc < NP && (u.o === me || H.Dp.friendly(me, u.o))) mark(u.loc); }
  };

  // ---------- Atomschlag ----------
  Mi.nuke = function (c, pid) {
    const G = H.G, p = G.P[pid]; if (c.nukes <= 0 || !H.Dp.atWar(c.tag, p.c)) return false;
    c.nukes--;
    for (const id of H.rt.at[pid].slice()) { const u = G.U[id]; if (H.Dp.atWar(u.o, c.tag)) { u.str *= 0.25; u.org = 0; if (u.str < 0.08) Mi.kill(u, 'battle'); } }
    p.dmg = 0.95; p.infra = Math.max(1, p.infra - 2);
    const o = C(p.o); if (o) { o.nuked = (o.nuked || 0) + 1; o.ws = Math.max(0, o.ws - 0.2); o.stab = Math.max(0, o.stab - 0.15); o.wb = (o.wb || 0) - 0.15; }
    H.Dp.tension(8);
    H.W.news(H.W.name(c.tag) + ' wirft eine Atombombe auf ' + H.M.P[pid].name + '!', 'war', [c.tag, p.o]);
    H.emit('nuke', pid);
    if (o) H.Dp.checkCapitulation(p.o);
    return true;
  };

  // ---------- Armeen ----------
  Mi.newArmy = function (c, name) {
    const names = D.GENERALS[c.tag] || D.GENERALS._;
    const used = c.armies.map((a) => a.gen && a.gen.n);
    const free = names.filter((n) => used.indexOf(n) < 0);
    const gn = free.length ? U.pick(free) : U.pick(D.GENERALS._) + ' ' + (c.armies.length + 1);
    const a = { id: c.aid++, n: name || c.armies.length + 1 + '. Armee', gen: { n: gn, skill: U.irand(1, 3), trait: U.pick(Object.keys(D.GENTRAIT)) }, order: { t: 'man', vs: null, agg: 1 } };
    c.armies.push(a); return a;
  };
  Mi.initMoving = function () { const G = H.G; H.rt.moving = new Set(); for (const id in G.U) if (G.U[id].path.length) H.rt.moving.add(+id); H.rt.cas = H.rt.cas || {}; H.rt.casN = H.rt.casN || {}; };
})();
