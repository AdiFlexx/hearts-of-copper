/* Hearts of Copper – KI: Fronten, Wirtschaft, Forschung, Politik, Marine, Luftwaffe */
(function () {
  'use strict';
  const H = window.HOC, D = H.D, U = H.U;
  const AI = (H.AI = {});
  const C = (t) => H.G.C[t];
  const hashTag = (t) => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 997; return h; };
  const NAVAL = { ENG: [0.1, 0.15, 0.2, 0.35, 0.2], USA: [0.1, 0.18, 0.2, 0.34, 0.18], JAP: [0.1, 0.2, 0.2, 0.32, 0.18], GER: [0.06, 0, 0.14, 0.2, 0.6], ITA: [0.1, 0, 0.25, 0.35, 0.3], FRA: [0.1, 0.05, 0.25, 0.35, 0.25], SOV: [0.05, 0, 0.2, 0.35, 0.4] };

  // ---------- Kriegspläne (aus Fokussen/Ereignissen) ----------
  AI.warPlan = function (c, targets, o) {
    const G = H.G; o = o || {};
    for (const t of targets) if (C(t) && C(t).on) H.Po.goal(c, t);
    if (c.tag === G.player && !G.opts.observer) { H.emit('toast', 'Neue Kriegsziele: ' + targets.filter((t) => C(t) && C(t).on).map(H.W.name).join(', '), 'war'); return; }
    for (const t of targets) { const d = C(t); if (d && d.on && !H.Dp.atWar(c.tag, t) && !H.Dp.friendly(c.tag, t)) H.Dp.declareWar(c.tag, t, o); }
  };
  AI.strength = function (tag) { let s = 0; const G = H.G; for (const id in G.U) { const u = G.U[id]; if (u.o === tag) s += H.Mi.power(u); } return s; };

  // ---------- Verteilung von Divisionen auf Zielprovinzen ----------
  function dist(a, b) { const P = H.M.P; const dx = Math.abs(P[a].c[0] - P[b].c[0]), dy = P[a].c[1] - P[b].c[1]; return Math.hypot(Math.min(dx, H.M.W - dx), dy); }
  const capDiv = (p) => Math.max(2, Math.floor(H.Mi.supplyCap(p) / 0.74));
  function distribute(tag, units, targets, opts) {
    // targets: Map pid -> Gewicht. Jede Provinz nimmt höchstens so viele Divisionen auf, wie sie versorgen kann;
    // der Überschuss verteilt sich auf die übrigen Ziele und zuletzt auf die zweite Linie.
    const G = H.G, M = H.M, NP = M.NP; if (!targets.size || !units.length) return;
    const want = new Map(), have = new Map();
    const capOwn = (p) => { let other = 0; const l = H.rt.at[p]; for (let i = 0; i < l.length; i++) { const o = G.U[l[i]].o; if (o !== tag && H.Dp.friendly(o, tag)) other++; } return Math.max(1, capDiv(p) - other); };
    let act = [...targets], pool = units.length;
    for (let it = 0; it < 8 && act.length && pool > 0; it++) {
      let sw = 0; for (const e of act) sw += e[1];
      const next = []; let over = false, used = 0;
      for (const e of act) { const share = pool * e[1] / sw, cap = capOwn(e[0]); if (share >= cap) { want.set(e[0], cap); used += cap; over = true; } else next.push(e); }
      if (!over) { for (const e of act) want.set(e[0], pool * e[1] / sw); break; }
      pool -= used; act = next;
    }
    for (const p of targets.keys()) { if (!want.has(p)) want.set(p, 0); have.set(p, 0); }
    const loose = [];
    units.sort((x, y) => y.str * y.org - x.str * x.org);
    for (const u of units) {
      const dest = u.path.length ? u.path[u.path.length - 1] : u.loc;
      if (u.atk >= 0 || u.ret) { if (have.has(u.loc)) have.set(u.loc, have.get(u.loc) + 1); continue; }
      if (have.has(dest) && have.get(dest) < Math.ceil(want.get(dest) - 0.001)) { have.set(dest, have.get(dest) + 1); continue; }
      if (u.loc >= NP) continue;
      loose.push(u);
    }
    const mine = (c) => c === tag || H.Dp.friendly(tag, c);
    const dead = new Set();
    for (const u of loose) {
      let placed = false; const reg = M.P[u.loc].region;
      for (let tries = 0; tries < 3 && !placed; tries++) {
        let best = -1, bs = -1e9;
        for (const [p, w] of want) { const def = w - have.get(p); if (def <= 0.05 || dead.has(p + reg)) continue; const s = def / (1 + dist(u.loc, p) / 260); if (s > bs) { bs = s; best = p; } }
        if (best < 0) break;
        if (best === u.loc) { have.set(best, have.get(best) + 1); if (u.path.length) H.Mi.halt(u); placed = true; break; }
        if (H.Mi.order(u, best, { safe: true, invade: false, noEnemy: true, max: 24 * 50 })) { have.set(best, have.get(best) + 1); placed = true; } else dead.add(best + reg);
      }
      if (placed) continue;
      // kein Platz an der Front: aus überfüllten Frontprovinzen in die zweite Linie ausweichen
      if (targets.has(u.loc) && !u.path.length && H.rt.at[u.loc].length > capDiv(u.loc)) {
        let rb = -1, rs = 1e9;
        for (const n of M.P[u.loc].nb) { if (targets.has(n.id) || !mine(G.P[n.id].c) || n.strait) continue; const k = H.rt.at[n.id].length - capDiv(n.id) * 0.5 - G.P[n.id].infra; if (k < rs) { rs = k; rb = n.id; } }
        if (rb >= 0) H.Mi.order(u, rb, { sea: false, noEnemy: true });
      }
    }
  }

  // Provinzen, deren Nachbar einen anderen Kontrolleur hat (nur dort kann eine Front verlaufen)
  let bcC = { k: '', l: null };
  function borderCells() {
    const G = H.G, M = H.M, k = H.rt.ctrlV + ':' + Math.floor(G.hour / 24) + ':' + G.wars.length; if (bcC.k === k) return bcC.l;
    const l = [];
    for (let i = 0; i < M.NP; i++) { const c = G.P[i].c, nb = M.P[i].nb; for (let j = 0; j < nb.length; j++) if (G.P[nb[j].id].c !== c) { l.push(i); break; } }
    bcC = { k, l }; return l;
  }
  AI.borderCells = borderCells;
  // ---------- Frontverwaltung (KI und automatische Armeen des Spielers) ----------
  AI.frontRun = function (tag, units, mode, vs, agg, memo, opt) {
    const G = H.G, M = H.M, NP = M.NP;
    const isEnemy0 = vs ? (c) => vs.has(c) : (c) => H.Dp.atWar(tag, c);
    const mineT = {}, enT = {}; for (const t in G.C) { mineT[t] = t === tag || H.Dp.friendly(tag, t); enT[t] = isEnemy0(t); }
    const isEnemy = (c) => enT[c] === undefined ? isEnemy0(c) : enT[c];
    const mine = (c) => mineT[c] === undefined ? c === tag : mineT[c];
    // Feindstärke je Provinz
    const pw = new Float32Array(NP), thr0 = new Float32Array(NP);
    const passive = {};
    for (const id in G.U) { const u = G.U[id]; if (u.loc < NP && isEnemy(u.o) && !u.ret) { const p = H.Mi.power(u); pw[u.loc] += p; if (passive[u.o] === undefined) passive[u.o] = AI.phoney(u.o) ? 0.3 : 1; thr0[u.loc] += p * passive[u.o]; } }
    const front = new Map(); const tgt = new Map();
    let any = false;
    if (opt && opt.front) {
      // Schlachtplan: nur die gezeichnete Front, gewichtet nach Bedrohung
      for (const [i, w0] of opt.front) {
        if (!mine(G.P[i].c)) continue;
        let th = 0;
        for (const n of M.P[i].nb) { const c2 = G.P[n.id].c; if (isEnemy(c2)) { th += thr0[n.id]; if (!tgt.has(n.id)) tgt.set(n.id, []); tgt.get(n.id).push(i); } }
        front.set(i, w0 + th / 90); any = true;
      }
    } else for (const i of borderCells()) {
      if (!mine(G.P[i].c)) continue;
      let th = 0, adj = false;
      for (const n of M.P[i].nb) { const c2 = G.P[n.id].c; if (isEnemy(c2)) { adj = true; th += thr0[n.id]; if (!tgt.has(n.id)) tgt.set(n.id, []); tgt.get(n.id).push(i); } }
      if (adj) {
        // Bedrohung zählt, aber gedeckelt: die Linie soll überall besetzt bleiben, statt sich an einer Stelle zu ballen
        let w = 1 + Math.min(2.5, th / 110) + Math.min(2, M.P[i].vp * 0.1) + (i === C(tag).cap ? 3 : 0);
        if (G.P[i].o === tag) w *= 1.7; else if (G.P[i].c !== tag) w *= dist(i, C(tag).cap) < 900 ? 0.6 : 0.2;
        front.set(i, w); any = true;
      }
    }
    if (!any) return false;
    const war = !vs || [...vs].some((t) => H.Dp.atWar(tag, t));
    if (!vs && !opt && units.length > 20) for (const i of borderCells()) {
      if (G.P[i].c !== tag || front.has(i)) continue;
      for (const n of M.P[i].nb) { const c2 = G.P[n.id].c; if (c2 !== tag && !mine(c2) && !isEnemy(c2)) { front.set(i, 0.35); break; } }
    }
    // Schwerpunkt: die schwächste Stelle der feindlichen Linie suchen und dort Kräfte ballen
    if (mode === 'atk' && war && units.length >= 6 && memo) {
      let q = memo.q;
      if (q === undefined || !tgt.has(q) || G.hour - memo.h > 24 * 12) {
        let bs = 1e18; q = -1; let mean = 0; for (const u of units) mean += H.Mi.power(u); mean = mean / units.length + 1;
        for (const [t, srcs] of tgt) {
          const P = M.P[t], g = G.P[t]; let cap = 0; for (const s of srcs) cap += capDiv(s);
          const defP = pw[t] * (1 - D.TERR[P.terr].atk) * (1 + 0.14 * g.fort);
          const pr = opt && opt.pref ? opt.pref.get(t) || 0.3 : 1;
          const sc = (defP + 40) / (Math.min(cap, units.length) * mean) / (1 + P.vp * 0.06) / (C(g.o) && C(g.o).cap === t ? 1.5 : 1) * (H.W.isCore(t, tag) ? 0.7 : 1) * U.rand(0.9, 1.1) / pr;
          if (sc < bs) { bs = sc; q = t; }
        }
        memo.q = q; memo.h = G.hour;
      }
      if (q >= 0 && tgt.has(q)) for (const s of tgt.get(q)) front.set(s, front.get(s) * 3 + 8);
    }
    distribute(tag, units, front, null);
    if (mode !== 'atk') return true;
    if (!war) return true;
    // Angriffe
    const thr = agg === 0 ? 2.1 : agg === 2 ? 1.05 : 1.45;
    const byProv = new Map();
    for (const u of units) { if (u.loc >= NP || u.ret) continue; if (!byProv.has(u.loc)) byProv.set(u.loc, []); byProv.get(u.loc).push(u); }
    const cands = [];
    for (const [q, srcs] of tgt) {
      const P = M.P[q], g = G.P[q];
      const b = G.battles[q];
      const defP = pw[q] * (1 - D.TERR[P.terr].atk) * (1 + 0.14 * g.fort) * 1.12;
      let atkP = 0; const list = [];
      for (const s of srcs) for (const u of byProv.get(s) || []) {
        if (u.atk === q) { atkP += H.Mi.power(u); continue; }
        if (u.atk >= 0 || u.path.length || u.org < (agg === 2 ? 0.35 : 0.5) || u.str < 0.35 || u.sup < 0.25) continue;
        list.push(u); atkP += H.Mi.power(u);
      }
      if (b && H.Dp.atWar(b.a, tag) === false && b.prog < 0.28 && G.hour - b.t0 > 30 && agg < 2) {
        // laufender Angriff scheitert: abbrechen
        for (const id of b.ids) { const u = G.U[id]; if (u && (u.o === tag) && units.indexOf(u) >= 0) H.Mi.halt(u); }
        continue;
      }
      if (AI.trace === tag) console.log('  Ziel', M.P[q].name, 'def', Math.round(defP), 'atk', Math.round(atkP), 'bereit', list.length, 'aus', srcs.map((z) => M.P[z].name + ':' + (byProv.get(z) || []).length).join(','));
      if (!list.length) continue;
      const pr = opt && opt.pref ? opt.pref.get(q) || 0 : 1;
      if (pr < 0.5) continue; // weg vom Angriffsziel
      const ratio = defP > 1 ? atkP / defP : 99;
      // Angriffe aus nur einer Richtung brauchen deutlich mehr Übermacht
      const nd = new Set(list.map((u) => u.loc)).size + (b ? 1 : 0);
      if (defP > 1 && ratio < thr * (nd <= 1 ? 1.5 : nd === 2 ? 1.2 : 1) * (pr >= 1.5 ? 0.85 : 1)) continue;
      const val = Math.min(4, ratio) * (1 + P.vp * 0.08) * (defP <= 1 ? 3 : 1) * (C(g.o) && C(g.o).cap === q ? 1.6 : 1) * U.rand(0.85, 1.15) * pr;
      cands.push({ q, list, defP, val });
    }
    cands.sort((a, b) => b.val - a.val);
    const used = new Set();
    for (const cd of cands) {
      const av = cd.list.filter((u) => !used.has(u.id)).sort((a, b) => H.Mi.power(b) - H.Mi.power(a));
      if (!av.length) continue;
      let need = cd.defP <= 1 ? 0 : cd.defP * thr * 1.25, sum = 0, n = 0;
      let cur = 0; const b = G.battles[cd.q]; if (b) for (const id of b.ids) { const u = G.U[id]; if (u && u.o === tag) cur += H.Mi.power(u); }
      for (const u of av) {
        if (cd.defP <= 1 ? n >= 2 : sum + cur >= need && n >= 1) break;
        // die Linie nicht völlig entblößen
        const stay = (byProv.get(u.loc) || []).filter((z) => !used.has(z.id) && z.atk < 0 && !z.path.length).length;
        let threat = 0; for (const nb of M.P[u.loc].nb) if (nb.id !== cd.q && isEnemy(G.P[nb.id].c)) threat += pw[nb.id];
        if (threat > 40 && stay <= 1) continue;
        if (H.Mi.order(u, cd.q, { sea: false })) { used.add(u.id); sum += H.Mi.power(u); n++; }
      }
    }
    return true;
  };

  // Demokratien und neutrale Staaten verharren in den ersten Kriegsmonaten in der Defensive, solange ihr Land unversehrt ist
  AI.phoney = function (tag) {
    const c = C(tag); if (!c || !(c.ideo === 'dem' || c.ideo === 'neu')) return false;
    let age = 1e9; for (const w of H.G.wars) if (H.Dp.sideOf(w, tag)) age = Math.min(age, H.G.hour - w.t0);
    return age < 24 * 250 && H.Dp.lostFrac(tag) < 0.03;
  };
  function garrison(tag, units) {
    const G = H.G, M = H.M; const t = new Map();
    const c = C(tag); const war = H.Dp.inWar(tag);
    for (let i = 0; i < M.NP; i++) {
      const p = G.P[i]; if (p.c !== tag) continue;
      let w = M.P[i].vp * (M.P[i].coastal && war ? 1.6 : 1) + (i === c.cap ? 6 : 0) + (p.port && war ? 2 : 0);
      for (const n of M.P[i].nb) { const o = G.P[n.id].c; if (o !== tag && !H.Dp.friendly(tag, o)) { w += 2 + (H.Dp.opinion(tag, o) < -10 ? 4 : 0); break; } }
      if (!H.W.isCore(i, tag)) w *= 0.5;
      if (w >= 2.5) t.set(i, w);
    }
    if (t.size > units.length * 1.2) { const arr = [...t].sort((a, b) => b[1] - a[1]).slice(0, Math.max(1, Math.ceil(units.length * 1.2))); t.clear(); for (const [p, w] of arr) t.set(p, w); }
    distribute(tag, units, t, { noEnemy: true });
  }
  AI.garrison = garrison;

  // Ziele eines laufenden oder unmittelbar bevorstehenden Kriegsfokus
  function prepTargets(c) {
    const G = H.G, s = new Set();
    for (const f of H.Po.tree(c)) {
      if (!f.prep || c.focus.done[f.id]) continue;
      if (c.focus.cur === f.id || (G.opts.hist && f.at && U.hourOf(f.at) - G.hour < 24 * 50 && (!f.req || f.req.every((r) => c.focus.done[r])))) for (const t of f.prep) if (C(t) && C(t).on && !H.Dp.friendly(c.tag, t) && !H.Dp.atWar(c.tag, t)) s.add(t);
    }
    return s;
  }
  function rivals(tag) {
    const G = H.G, c = C(tag), s = prepTargets(c);
    for (const n of H.Dp.neighbors(tag)) {
      const o = C(n); if (!o || !o.on || H.Dp.friendly(tag, n)) continue;
      if (c.goals.indexOf(n) >= 0 || o.goals.indexOf(tag) >= 0 || c.just[n] || o.just[tag]) { s.add(n); continue; }
      if ((D.CLAIMS[tag] || []).some((nm) => G.P[H.M.byName[nm]].o === n) || (D.CLAIMS[n] || []).some((nm) => G.P[H.M.byName[nm]].o === tag)) { s.add(n); continue; }
      const op = H.Dp.opinion(tag, n);
      if (op < -25 || (D.C[n].major && op < 5 && G.tension > 25)) s.add(n);
    }
    return s;
  }

  // Seelandung planen
  function invade(c, units) {
    const G = H.G, M = H.M, tag = c.tag;
    if (c.inv && G.hour - c.inv < 24 * 20) return;
    if (!c.tech.land1) return;
    const idle = units.filter((u) => u.loc < M.NP && !u.path.length && u.atk < 0 && u.org > 0.7 && u.str > 0.6);
    if (idle.length < 3) return;
    const ports = []; for (const i of M.CO) if (G.P[i].c === tag && G.P[i].port) ports.push(i);
    if (!ports.length) return;
    const pw = new Float32Array(M.NP);
    for (const id in G.U) { const u = G.U[id]; if (u.loc < M.NP && H.Dp.atWar(tag, u.o)) pw[u.loc] += H.Mi.power(u); }
    let best = -1, bs = -1e9, from = -1;
    const src = idle[0].loc;
    for (const q of M.CO) {
      const g = G.P[q]; if (!H.Dp.atWar(tag, g.c)) continue;
      if (!c.tech.land2 && D.C[g.c] && D.C[g.c].major && H.W.isCore(q, g.c) && H.Dp.lostFrac(g.c) < 0.25) continue;
      let ok = false; for (const z of M.P[q].seas) { const dom = H.rt.seaDom[z]; if (!dom || !H.Dp.atWar(dom, tag)) { ok = true; break; } }
      if (!ok) continue;
      const d = dist(src, q); if (d > 2600) continue;
      const s = M.P[q].vp * 1.5 + g.port * 3 - pw[q] * 0.12 - d * 0.004 + (H.W.isCore(q, g.o) ? 2 : 0) + U.rand(0, 3);
      if (s > bs) { bs = s; best = q; from = src; }
    }
    if (best < 0) return;
    const p = H.Mi.path(tag, from, best, { safe: true });
    if (!p || H.Mi.lastCost > 900) { c.inv = G.hour - 24 * 6; return; }
    const k = U.clamp(Math.round(idle.length * 0.35), 3, c.tech.land2 ? 9 : 5);
    idle.sort((a, b) => dist(a.loc, from) - dist(b.loc, from));
    let force = 0; for (let i = 0; i < Math.min(k, idle.length); i++) force += H.Mi.power(idle[i]);
    if (force < pw[best] * 2.2) { c.inv = G.hour - 24 * 4; return; }
    let n = 0;
    for (const u of idle) { if (n >= k) break; if (H.Mi.order(u, best, { safe: true })) n++; }
    if (n) c.inv = G.hour;
  }

  // ---------- Militärische Führung eines KI-Staates ----------
  AI.military = function (c) {
    const tag = c.tag; const units = H.Mi.unitsOf(tag);
    if (!units.length) return;
    if (H.Dp.inWar(tag)) {
      // festgefahrene Kriege machen wagemutiger
      let stale = true; for (const w of H.G.wars) if (H.Dp.sideOf(w, tag) && H.G.hour - w.last < 24 * 100) stale = false;
      const soft = c.ideo === 'dem' || c.ideo === 'neu';
      const hold = AI.phoney(tag) && tag !== 'CHI';
      const agg = c.x.fuel < 0.3 ? 0 : stale || c.spirits.indexOf('barbarossa') >= 0 ? (soft ? 1 : 2) : 1;
      // ein Siebtel der Divisionen bleibt als Reserve für Küsten und Hauptstadt zurück
      // Wer nur fremden Boden verteidigt, schickt höchstens ein Expeditionskorps
      const ownFront = ownFronts().has(tag);
      const res = !ownFront ? units.filter((u) => u.id % 3 !== 0) : units.length > 10 ? units.filter((u) => u.id % 7 === 0) : [];
      const fr = !ownFront ? units.filter((u) => u.id % 3 === 0) : res.length ? units.filter((u) => u.id % 7 !== 0) : units;
      // Aufmarsch für den nächsten geplanten Feldzug: die Hälfte der Frontverbände verlegt an die neue Grenze
      const prep = prepTargets(c); let fr2 = fr;
      if (prep.size) { const st = fr.filter((u) => u.id % 2 === 0 && u.atk < 0); if (AI.frontRun(tag, st, 'hold', prep, 1)) fr2 = fr.filter((u) => !(u.id % 2 === 0 && u.atk < 0)); }
      const had = AI.frontRun(tag, fr2, hold ? 'hold' : 'atk', null, agg, (c.sp = c.sp || {}));
      if (!had) { garrison(tag, units); invade(c, units); }
      else { if (res.length) garrison(tag, res); if ((c.x.divs || 0) > 16 && U.chance(0.1)) invade(c, res.concat(fr.filter((u) => u.loc < H.M.NP && !isFrontProv(tag, u.loc)))); }
    } else {
      const rv = rivals(tag);
      if (!rv.size || !AI.frontRun(tag, units.slice(0, Math.ceil(units.length * 0.7)), 'hold', rv, 1)) garrison(tag, units);
      else garrison(tag, units.slice(Math.ceil(units.length * 0.7)));
    }
  };
  // Staaten, deren eigenes Kernland an einen Kriegsgegner grenzt (einmal je 12 Stunden für alle berechnet)
  let ofC = { k: -1, s: null };
  function ownFronts() {
    const G = H.G, M = H.M, k = Math.floor(G.hour / 12); if (ofC.k === k && ofC.n === G.wars.length) return ofC.s;
    const s = new Set();
    for (let i = 0; i < M.NP; i++) { const p = G.P[i]; if (p.o !== p.c || s.has(p.o) || !H.Dp.inWar(p.o)) continue; for (const n of M.P[i].nb) if (H.Dp.atWar(p.o, G.P[n.id].c)) { s.add(p.o); break; } }
    ofC = { k, n: G.wars.length, s }; return s;
  }
  function isFrontProv(tag, i) { for (const n of H.M.P[i].nb) if (H.Dp.atWar(tag, H.G.P[n.id].c)) return true; return false; }

  // Automatische Armeen des Spielers
  AI.playerArmies = function (c) {
    const G = H.G; if (!c.armies.length) return;
    const by = {}; for (const id in G.U) { const u = G.U[id]; if (u.o === c.tag && u.army) (by[u.army] = by[u.army] || []).push(u); }
    for (const a of c.armies) {
      const o = a.order; let units = by[a.id]; if (!units || !o || o.t === 'man') continue;
      units = units.filter((u) => !(u.man > G.hour)); if (!units.length) continue;
      if (o.t === 'plan') { if (a.plan && a.plan.fr.length) AI.planRun(c, a, units); continue; }
      if (o.t === 'gar') { garrison(c.tag, units); continue; }
      let vs = null;
      if (o.vs && C(o.vs) && C(o.vs).on) { vs = new Set([o.vs]); for (const t in G.C) if (G.C[t].on && H.Dp.friendly(t, o.vs) && H.Dp.atWar(c.tag, o.vs) && H.Dp.atWar(c.tag, t)) vs.add(t); }
      else if (!H.Dp.inWar(c.tag)) continue;
      AI.frontRun(c.tag, units, o.t === 'atk' ? 'atk' : 'hold', vs, o.agg === undefined ? 1 : o.agg, (a.sp = a.sp || {}));
    }
  };

  // ---------- Schlachtpläne (Spieler) ----------
  // a.plan = { fr: [Frontprovinzen], gl: [Angriffsziele], exec: Angriff läuft, pb: Planungsbonus, n0: Breite beim Zeichnen }
  AI.planCap = function (c) { return 0.2 + (c.tech.fp1 ? 0.05 : 0) + (c.tech.fp2 ? 0.05 : 0) + (c.tech.ds1 ? 0.03 : 0); };
  AI.planRate = function (c) { return 0.012 * (c.tech.mw1 ? 1.4 : 1) * (c.tech.mw2 ? 1.2 : 1); };
  AI.planFollow = function (tag, pl) {
    // Die Front wandert mit: verlorene oder überrannte Provinzen werden durch die neue Frontlinie ersetzt
    const G = H.G, M = H.M;
    const mine = (t) => t === tag || H.Dp.friendly(tag, t);
    const foreignAdj = (i) => { for (const n of M.P[i].nb) if (!n.strait && !mine(G.P[n.id].c)) return true; return false; };
    const goal = pl.gl.filter((p) => !mine(G.P[p].c));
    const gd = (i) => { let d = 1e9; for (const g of goal) d = Math.min(d, dist(i, g)); return d; };
    const out = new Set();
    for (const p of pl.fr) {
      if (mine(G.P[p].c) && (pl.line || foreignAdj(p))) { out.add(p); continue; }
      // Breitensuche nach der nächsten eigenen Frontprovinz
      let fr = [p]; const seen = new Set([p]); let found = [];
      for (let d = 0; d < 3 && !found.length && fr.length; d++) {
        const nx = [];
        for (const a of fr) for (const n of M.P[a].nb) { if (n.strait || seen.has(n.id)) continue; seen.add(n.id); nx.push(n.id); if (mine(G.P[n.id].c) && foreignAdj(n.id)) found.push(n.id); }
        fr = nx;
      }
      found.sort((a, b) => (goal.length ? gd(a) - gd(b) : dist(a, p) - dist(b, p)));
      for (const f of found.slice(0, 2)) out.add(f);
    }
    // eroberte Provinzen an der Front schließen sich ihr an
    if (!pl.line) for (const p of [...out]) for (const n of M.P[p].nb) {
      if (n.strait || out.has(n.id)) continue;
      const g = G.P[n.id]; if (mine(g.c) && !mine(g.o) && foreignAdj(n.id)) out.add(n.id);
    }
    let arr = [...out];
    const cap = Math.max((pl.n0 || arr.length) + 3, Math.ceil((pl.n0 || arr.length) * 1.5));
    if (arr.length > cap) {
      let cx = 0, cy = 0; for (const p of pl.fr) { cx += H.M.P[p].c[0]; cy += H.M.P[p].c[1]; } cx /= pl.fr.length; cy /= pl.fr.length;
      const key = (i) => (goal.length ? gd(i) : Math.hypot(M.P[i].c[0] - cx, M.P[i].c[1] - cy));
      arr = arr.sort((a, b) => key(a) - key(b)).slice(0, cap);
    }
    pl.fr = arr;
  };
  AI.planRun = function (c, a, units) {
    const G = H.G, M = H.M, tag = c.tag, pl = a.plan;
    const mine = (t) => t === tag || H.Dp.friendly(tag, t);
    AI.planFollow(tag, pl);
    if (!pl.fr.length) { pl.exec = false; return; }
    const frSet = new Set(pl.fr);
    const goal = pl.gl.filter((p) => !mine(G.P[p].c));
    if (pl.exec && pl.gl.length && !goal.length) {
      pl.exec = false; pl.gl = [];
      if (tag === G.player) H.emit('toast', a.n + ': Angriffsziel erreicht', 'army');
    }
    // Feinde: Kriegsgegner an dieser Front
    let war = false; for (const p of pl.fr) { for (const n of M.P[p].nb) if (H.Dp.atWar(tag, G.P[n.id].c)) { war = true; break; } if (war) break; }
    // Planungsbonus: wächst, solange die Divisionen in Stellung stehen, und verbraucht sich im Angriff
    let inPos = 0; for (const u of units) if (frSet.has(u.loc) && !u.path.length) inPos++;
    const cap = AI.planCap(c);
    if (pl.exec && war) pl.pb = Math.max(0, pl.pb - 0.005);
    else pl.pb = Math.min(cap, pl.pb + AI.planRate(c) * 0.5 * (inPos / Math.max(1, units.length)));
    // Gewichte: Schwerpunkt in Richtung Angriffsziel
    const gd = (i) => { let d = 1e9; for (const g of goal) d = Math.min(d, dist(i, g)); return d; };
    let dmin = 1e9, dmax = 0; if (goal.length) for (const p of pl.fr) { const d = gd(p); dmin = Math.min(dmin, d); dmax = Math.max(dmax, d); }
    const w = new Map();
    for (const p of pl.fr) {
      let x = 1 + M.P[p].vp * 0.08;
      if (goal.length && pl.exec) x *= 1 + 2 * (1 - (gd(p) - dmin) / (dmax - dmin + 1));
      w.set(p, x);
    }
    let pref = null;
    if (goal.length) {
      pref = new Map(); const gs = new Set(goal);
      for (const p of pl.fr) for (const n of M.P[p].nb) {
        const q = n.id; if (mine(G.P[q].c)) continue;
        const prog = gd(p) - gd(q);
        const v = gs.has(q) ? 3 : prog > 0 ? 1 + Math.min(1.5, prog / 220) : prog > -90 ? 0.6 : 0.25;
        pref.set(q, Math.max(pref.get(q) || 0, v));
      }
    }
    AI.frontRun(tag, units, pl.exec && war ? 'atk' : 'hold', null, a.order.agg === undefined ? 1 : a.order.agg, (a.sp = a.sp || {}), { front: w, pref });
  };

  // ---------- Wirtschaft ----------
  AI.setupEconomy = function (c, initial) {
    AI.production(c);
    AI.research(c);
    if (initial) { for (const l of c.lines) l.eff = 0.3; splitSubs(c); }
  };
  AI.production = function (c) {
    const x = c.x; const mil = x.mil || 0; if (mil <= 0) { c.lines = []; }
    else {
      const major = !!D.C[c.tag].major; const sh = {};
      if (mil < 4) { sh.inf = 0.7; sh.art = 0.3; }
      else if (mil < 8) { sh.inf = 0.5; sh.art = 0.2; sh.fighter = 0.3; }
      else {
        sh.inf = 0.32; sh.art = 0.14; sh.fighter = 0.17; sh.bomber = 0.1;
        if (c.tech.pz1 && (major || mil >= 10)) sh.tank = major ? 0.17 : 0.1;
        if (c.tech.mot) sh.truck = 0.06;
        if (c.tech.strat1 && (c.tag === 'ENG' || c.tag === 'USA')) sh.strat = 0.05;
      }
      // Engpässe ausgleichen
      const need = H.Mi.needsOfAll(c);
      if (c.stock.inf < (need.inf || 0) * 0.08) sh.inf = (sh.inf || 0) + 0.15;
      if (c.stock.art < (need.art || 0) * 0.08) sh.art = (sh.art || 0) + 0.06;
      if (sh.tank && c.stock.tank > 900) sh.tank *= 0.5;
      if (c.stock.fighter > 1500) sh.fighter *= 0.5;
      if (c.stock.inf > 9000) sh.inf *= 0.5;
      let sw = 0; for (const k in sh) sw += sh[k];
      const tgt = {}; let rest = mil; const fr = [];
      for (const k in sh) { const v = mil * sh[k] / sw; tgt[k] = Math.floor(v); rest -= tgt[k]; fr.push([v - tgt[k], k]); }
      fr.sort((a, b) => b[0] - a[0]); for (let i = 0; i < rest; i++) tgt[fr[i % fr.length][1]]++;
      for (const l of c.lines.slice()) { if (!tgt[l.eq]) H.E.removeLine(c, l); else if (l.n > tgt[l.eq]) l.n = tgt[l.eq]; }
      for (const k in tgt) { if (!tgt[k]) continue; let l = c.lines.find((z) => z.eq === k); if (!l) l = H.E.addLine(c, k, 0); if (l && l.n < tgt[k]) H.E.lineDelta(c, l, tgt[k] - l.n); }
    }
    // Werften
    const dock = x.dock || 0; let used = U.sum(c.yards, (y) => y.n);
    const w = NAVAL[c.tag] || [0, 0, 0.2, 0.5, 0.3]; let guard = 0;
    while (dock - used >= 1 && guard++ < 8) {
      let r = U.rng(), cls = 'dd'; for (let i = 0; i < 5; i++) { r -= w[i]; if (r <= 0) { cls = D.SHIPK[i]; break; } }
      if (!H.E.shipAvail(c, cls) || (dock < 6 && (cls === 'bb' || cls === 'cv'))) cls = 'dd';
      const n = Math.min(dock - used, cls === 'bb' || cls === 'cv' ? 8 : cls === 'ca' ? 5 : 3);
      const y = H.E.addYard(c, cls, n); if (!y || !y.n) break; y.q = cls === 'dd' || cls === 'ss' ? 2 : 1; used += y.n;
    }
  };
  AI.construction = function (c) {
    const G = H.G, x = c.x; const maxQ = 2 + Math.floor((x.civFree || 0) / 15);
    let guard = 0;
    while (c.build.length < maxQ && guard++ < 4) {
      const war = H.Dp.inWar(c.tag), yr = U.yearFrac(G.hour); let type;
      const r = U.rng();
      const peaceful = !war && G.tension < 30 && yr < 1938.5 && c.ideo !== 'fas';
      if (peaceful) type = r < 0.72 ? 'civ' : r < 0.9 ? 'mil' : 'infra';
      else if (war) type = r < 0.74 ? 'mil' : r < 0.82 ? 'civ' : r < 0.88 ? 'infra' : r < 0.93 ? 'aa' : r < 0.97 ? 'air' : 'dock';
      else type = r < 0.55 ? 'mil' : r < 0.85 ? 'civ' : r < 0.92 ? 'infra' : r < 0.96 ? 'dock' : 'fort';
      if (c.tech.synth1 && (x.ratio[4] < 0.8 || x.ratio[2] < 0.8) && U.chance(0.35)) type = 'ref';
      if (type === 'dock' && (x.dock || 0) < 2 && !D.C[c.tag].major) type = 'mil';
      let pid = H.E.bestBuildProv(c, type);
      if (pid < 0) { type = type === 'civ' ? 'mil' : 'civ'; pid = H.E.bestBuildProv(c, type); }
      if (pid < 0) { type = 'infra'; pid = H.E.bestBuildProv(c, type); }
      if (pid < 0) break;
      H.E.addBuild(c, type, pid);
    }
  };
  AI.research = function (c) {
    const G = H.G; const yr = U.yearFrac(G.hour); const major = !!D.C[c.tag].major;
    // Je Exklusivgruppe (Heer-, Luft-, Marinedoktrin, Industrieform) ein fester Weg pro Land
    const roots = AI.exRoots || (AI.exRoots = (() => { const r = {}; for (const id of D.TECHK) { const t = D.TECH[id]; if (t.ex) (r[t.ex] = r[t.ex] || []).push(id); } return r; })());
    const pick = {}; for (const g in roots) pick[g] = (D.AIDOC[g] && D.AIDOC[g][c.tag]) || roots[g][hashTag(c.tag) % roots[g].length];
    const navy = (c.x.dock || 0) >= 4;
    let guard = 0;
    while (c.research.length < c.rs && guard++ < 6) {
      let best = null, bw = 0;
      for (const id of D.TECHK) {
        const t = D.TECH[id]; if (!H.E.techAvail(c, t)) continue;
        if (t.ex && t.id !== pick[t.ex]) continue;
        const ahead = Math.max(0, t.y - yr);
        if (ahead > 1.2) continue;
        let w = (D.AIRESEARCH[t.cat] || 1) / (1 + ahead * 3.5) * U.rand(0.6, 1.4);
        if (D.AILANE[t.cat]) w *= D.AILANE[t.cat][t.l] || 1;
        if (t.cat === 'nav' || t.cat === 'ndoc') w *= navy ? 1.3 : 0.15;
        if (t.cat === 'pz') w *= major ? 1.2 : c.tech.pz1 ? 0.6 : 0.25;
        if ((t.cat === 'air' || t.cat === 'adoc') && (c.x.mil || 0) < 4) w *= 0.3;
        if (id.indexOf('atom') === 0) w *= major && (c.tag === 'USA' || c.tag === 'GER' || c.tag === 'ENG' || c.tag === 'SOV') ? 1.5 : 0;
        if (id.indexOf('strat') === 0 && c.tag !== 'ENG' && c.tag !== 'USA') w *= 0.2;
        if (id.indexOf('synth') === 0) w *= c.x.ratio && (c.x.ratio[4] < 0.9 || c.x.ratio[2] < 0.9) ? 2 : 0.3;
        if (t.y < yr - 2) w *= 1.5;
        if (w > bw) { bw = w; best = id; }
      }
      if (!best) break;
      H.E.startResearch(c, best);
    }
  };
  AI.politics = function (c) {
    const G = H.G, war = H.Dp.inWar(c.tag);
    if (c.pp >= D.LAWCOST) {
      for (const cat of ['eco', 'con']) {
        const o = D.LAWS[cat].o; const cur = c.laws[cat];
        const wantUp = war || G.tension > 20 || c.ideo === 'fas' || c.ideo === 'com';
        if (!wantUp || cur >= o.length - 1) continue;
        if (cat === 'con' && cur >= 2 && c.x.mp > 150000 && !(war && c.x.mp < 400000)) continue;
        if (cat === 'con' && cur >= 3 && c.x.mp > 60000) continue;
        if (!H.Po.lawAvail(c, cat, cur + 1)) { H.Po.setLaw(c, cat, cur + 1); break; }
      }
    }
    if (c.pp >= D.ADVCOST + 60) {
      const pick = { ind: war ? 'arms' : 'con', mil: 'army', pol: c.ideo === 'dem' || c.ideo === 'neu' ? 'pp' : 'prop' };
      for (const s of ['ind', 'mil', 'pol']) if (!c.adv[s]) { H.Po.hire(c, pick[s]); break; }
    }
    if (c.pp >= 120) {
      if (war && c.ws < 0.5 && !H.Po.decisionAvail(c, 'propaganda')) H.Po.decide(c, 'propaganda');
      else if (c.stab < 0.45 && !H.Po.decisionAvail(c, 'works')) H.Po.decide(c, 'works');
      else for (const id of ['women', 'mobil', 'volk', 'scrap']) if (!H.Po.decisionAvail(c, id)) { H.Po.decide(c, id); break; }
    }
  };
  AI.pickFocus = function (c) {
    const G = H.G, tree = H.Po.tree(c), now = G.hour, hist = G.opts.hist;
    let urgent = null, ut = 1e12, nextDue = 1e12; const free = [];
    for (const f of tree) {
      if (c.focus.done[f.id]) continue;
      if (hist && f.alt) continue; // alternative Geschichte: nur der Spieler oder freie Partien
      if (f.at && f._at === undefined) f._at = U.hourOf(f.at);
      const av = !H.Po.focusAvail(c, f);
      if (f.at && hist) {
        if (!av) { if (f._at > now && f._at < nextDue && (!f.req || f.req.every((r) => c.focus.done[r]))) nextDue = f._at; continue; }
        if (f._at <= now) { if (f._at < ut) { ut = f._at; urgent = f; } } else if (f._at < nextDue) nextDue = f._at;
        continue;
      }
      if (!av) continue;
      if (f.at && !hist && now < f._at - 24 * 400) continue;
      const w = typeof f.ai === 'function' ? f.ai(c) : f.ai === undefined ? 1 : f.ai;
      if (w > 0) free.push([w, f]);
    }
    if (urgent) return urgent;
    if (!free.length) return null;
    if (hist && nextDue - now < 24 * 35) return null;
    let sw = 0; for (const e of free) sw += e[0]; let r = U.rng() * sw;
    for (const e of free) { r -= e[0]; if (r <= 0) return e[1]; }
    return free[0][1];
  };
  AI.recruit = function (c) {
    const G = H.G, x = c.x; const war = H.Dp.inWar(c.tag), major = !!D.C[c.tag].major;
    const yr = U.yearFrac(G.hour);
    if (major && yr > 1939.3 && !c.aiTpl) { const t = H.W.tplByKey(c, 'inf'); if (t && c.stock.art > 150) { t.b = { inf: 7, art: 2 }; c.aiTpl = 1; delete H.rt.ds[c.tag]; } }
    if (major && yr > 1941.5 && c.aiTpl === 1 && c.tech.pak1) { const t = H.W.tplByKey(c, 'inf'); if (t) { t.b = { inf: 7, art: 2, pak: 1 }; c.aiTpl = 2; delete H.rt.ds[c.tag]; } }
    const kLaw = war ? 1.25 : [0.45, 0.75, 1.1, 1.25, 1.25][c.laws.con];
    const cap = (4 + (x.mil || 0) * kLaw + (x.civ || 0) * 0.15 + (c.tag === 'CHI' ? 34 : 0)) * (c.spirits.indexOf('isolation') >= 0 ? 0.3 : 1);
    const count = {}; let n = 0;
    for (const id in G.U) { const u = G.U[id]; if (u.o !== c.tag) continue; n++; const t = H.Mi.tplOf(u); count[t.key] = (count[t.key] || 0) + 1; }
    for (const q of c.train) { n++; const t = H.W.tplById(c, q.tpl); if (t) count[t.key] = (count[t.key] || 0) + 1; }
    let guard = 0;
    while (n < cap && c.train.length < 3 + Math.floor((x.mil || 0) / 8) && guard++ < 3) {
      let key = 'inf';
      const pz = (count.pz || 0) + (count.lpz || 0);
      if (c.tech.pz1 && pz < n * (major ? 0.18 : 0.06) && c.stock.tank >= 260) key = c.tech.pz2 || c.stock.tank > 500 ? 'pz' : 'lpz';
      else if (c.tech.mot && (count.mot || 0) < n * 0.07 && c.stock.truck >= 260) key = 'mot';
      else if (c.tech.geb && (count.geb || 0) < n * 0.05 && U.chance(0.3)) key = 'geb';
      else if (!major && (x.mil || 0) < 3 && c.tag !== 'CHI') key = 'inf';
      if (c.tag === 'CHI' && U.chance(0.6)) key = 'mil';
      let tpl = H.W.tplByKey(c, key);
      const queued = c.train.length * 0.6;
      if (!tpl || tpl.key !== key || H.Mi.equipRatio(c, tpl) < 1.1 + queued) { key = c.tag === 'CHI' ? 'mil' : 'inf'; tpl = H.W.tplByKey(c, key); }
      if (!tpl) break;
      const s = H.Mi.tplStats(c, tpl);
      if (H.Mi.equipRatio(c, tpl) < 1.1 + queued || x.mp < s.men * 1.6) break;
      const pid = deployProv(c);
      if (H.Mi.queueTrain(c, tpl, pid, 0)) break;
      count[key] = (count[key] || 0) + 1; n++;
    }
  };
  function deployProv(c) {
    const G = H.G; if (G.P[c.cap].c === c.tag) return c.cap;
    let best = -1, bs = -1; for (let i = 0; i < G.P.length; i++) if (G.P[i].c === c.tag && H.W.isCore(i, c.tag)) { const s = H.M.P[i].vp; if (s > bs) { bs = s; best = i; } }
    return best >= 0 ? best : c.cap;
  }
  AI.deployProv = deployProv;
  AI.rebuildArmy = function (c) {
    if (!c.on || H.G.P[c.cap].c !== c.tag) return;
    const n = U.clamp(2 + Math.floor(H.W.ownedBy(c.tag).length / 3), 2, 8);
    const tpl = H.W.tplByKey(c, 'inf');
    for (let i = 0; i < n; i++) { const u = H.Mi.spawn(c, tpl, c.cap, 0.2); u.str = 0.7; u.org = 0.6; }
    c.stock.inf = Math.max(c.stock.inf, 600);
    c.lines = []; c.yards = []; c.build = []; c.train = [];
    H.E.recalcAll(); AI.setupEconomy(c, true);
  };

  // ---------- Diplomatie ----------
  AI.diplomacy = function (c) {
    const G = H.G, tag = c.tag;
    if (c.lord) return;
    // im Krieg ohne Bündnis: Anschluss an die Feinde meiner Feinde suchen
    if (H.Dp.inWar(tag) && !c.fac) {
      for (const fid in G.fac) { const f = G.fac[fid], l = C(f.leader); if (!l.on || f.leader === G.player) continue; if ([...H.Dp.enemies(tag)].some((e) => H.Dp.atWar(f.leader, e)) && H.Dp.accept('join', tag, f.leader).ok) { H.Dp.joinFaction(tag, fid); break; } }
    }
    // offene Kriegsziele umsetzen
    if (c.goals.length) {
      const mine = AI.strength(tag);
      for (const t of c.goals.slice()) {
        const d = C(t); if (!d || !d.on || H.Dp.canDeclare(tag, t)) continue;
        if (d.nap && d.nap[tag] > G.hour && G.opts.hist) continue;
        let theirs = AI.strength(t); for (const o in G.C) if (G.C[o].on && o !== t && (G.C[o].guar.indexOf(t) >= 0 || (d.fac && G.C[o].fac === d.fac))) theirs += AI.strength(o) * 0.5;
        if (mine > theirs * 1.3 || (H.Dp.inWar(tag) && mine > theirs * 0.8)) { H.Dp.declareWar(tag, t); break; }
      }
    }
    // freie KI: Gelegenheiten nutzen
    if (!G.opts.hist && !H.Dp.inWar(tag) && (c.ideo === 'fas' || c.ideo === 'com') && !Object.keys(c.just).length && U.yearFrac(G.hour) > 1937 && U.chance(0.12)) {
      const mine = AI.strength(tag); let best = null, bs = 0;
      for (const n of H.Dp.neighbors(tag)) {
        const d = C(n); if (!d || !d.on || H.Dp.canJustify(tag, n) || H.Dp.opinion(tag, n) > 25) continue;
        let theirs = AI.strength(n) + 20; for (const o in G.C) if (G.C[o].on && (G.C[o].guar.indexOf(n) >= 0 || (d.fac && G.C[o].fac === d.fac))) theirs += AI.strength(o) * 0.6;
        const s = mine / theirs; if (s > 2.2 && s > bs) { bs = s; best = n; }
      }
      if (best && c.pp >= 40) { c.pp -= 40; H.Dp.startJustify(tag, best); }
    }
    // Bündnisführer werben um Gleichgesinnte (nur freie KI)
    if (!G.opts.hist && c.fac && G.fac[c.fac] && G.fac[c.fac].leader === tag && G.tension > 30 && U.chance(0.3)) {
      for (const t in G.C) { const d = G.C[t]; if (!d.on || t === G.player || d.fac || d.lord || t === tag) continue; if (H.Dp.accept('invite', tag, t).ok && U.chance(0.3)) { H.Dp.joinFaction(t, c.fac); break; } }
    }
  };

  // ---------- Marine ----------
  function splitSubs(c) {
    const G = H.G;
    for (const f of G.F.slice()) {
      if (f.o !== c.tag) continue;
      const subs = f.ships.filter((s) => s.c === 'ss'); if (!subs.length || subs.length === f.ships.length) continue;
      f.ships = f.ships.filter((s) => s.c !== 'ss');
      const n = { id: G.fid++, o: f.o, n: 'U-Boote ' + f.n, z: f.z, base: f.base, ships: subs, mis: 'port', path: [], mp: 0, auto: true };
      G.F.push(n); H.rt.fleetAt[n.z].push(n);
    }
  }
  AI.navy = function (c) {
    const G = H.G, M = H.M, rt = H.rt, tag = c.tag; const war = H.Dp.inWar(tag);
    const mine = G.F.filter((f) => f.o === tag && (tag !== G.player || f.auto));
    if (!mine.length) return;
    // Neubauten einreihen
    for (const f of mine) if (f.res && H.N.inPort(f)) {
      const subs = f.ships.every((s) => s.c === 'ss');
      const host = mine.find((g) => g !== f && !g.res && g.ships.length && g.ships.every((s) => s.c === 'ss') === subs && H.N.inPort(g) && g.z === f.z);
      if (host) H.N.merge(host, f); else if (f.ships.length >= 4) { f.res = 0; f.n = subs ? 'U-Boot-Flottille' : 'Geschwader ' + f.id; }
    }
    if (!war) { for (const f of mine) if (!H.N.inPort(f) && !f.path.length) H.N.sendHome(f); return; }
    const home = new Set(); for (let i = 0; i < M.NP; i++) if (G.P[i].o === tag && G.P[i].port && H.W.isCore(i, tag)) for (const z of M.P[i].seas) home.add(z);
    const enemyHome = new Set(); for (let i = 0; i < M.NP; i++) { const p = G.P[i]; if (p.port && H.Dp.atWar(tag, p.o) && H.W.isCore(i, p.o) && D.C[p.o] && (D.C[p.o].major || H.M.P[i].vp >= 5)) for (const z of M.P[i].seas) enemyHome.add(z); }
    const troops = new Set(); for (let z = 0; z < M.NS; z++) for (const id of rt.sea[z]) { const u = G.U[id]; if (u && (u.o === tag || H.Dp.friendly(u.o, tag))) troops.add(z); }
    for (const f of G.F.filter((g) => g.o === tag && (tag !== G.player || g.auto))) {
      if (!f.ships.length || f.path.length) continue;
      const avg = U.sum(f.ships, (s) => s.hp) / f.ships.length;
      if (avg < 0.6) { if (!H.N.inPort(f)) H.N.sendHome(f); continue; }
      if (H.N.inPort(f) && avg < 0.9) continue;
      const subs = f.ships.every((s) => s.c === 'ss');
      const val = H.N.fleetVal(f);
      let best = -1, bs = -1e9;
      const cand = new Set(subs ? enemyHome : home);
      if (!subs) { for (const z of home) for (const e of M.SZ[z].nb) cand.add(e.id); for (const z of troops) cand.add(z); }
      else if (!cand.size) for (const z of home) cand.add(z);
      for (const z of cand) {
        const p = H.N.seaPath(tag, f.z, z); if (!p || p.length > (subs ? 9 : 6)) continue;
        let en = 0; const st = rt.seaStr && rt.seaStr[z]; if (st) for (const t in st) if (H.Dp.atWar(t, tag)) en += st[t];
        let s = U.rand(0, 2) - p.length * 0.6;
        if (subs) s += 6 - en * 0.15;
        else { s += en > 0 ? (val > en * 0.85 ? 8 + Math.min(10, en * 0.1) : -25) : 0; if (home.has(z)) s += 3; if (troops.has(z)) s += 7; }
        if (s > bs) { bs = s; best = z; }
      }
      if (best >= 0 && bs > -10) { if (best !== f.z || H.N.inPort(f)) H.N.order(f, best, subs ? 'raid' : 'patrol'); else f.mis = subs ? 'raid' : 'patrol'; }
      else if (!H.N.inPort(f)) H.N.sendHome(f);
    }
  };

  // ---------- Luftwaffe ----------
  AI.air = function (c) {
    const G = H.G, M = H.M, tag = c.tag;
    const tot = { f: Math.floor(c.stock.fighter), b: Math.floor(c.stock.bomber), s: Math.floor(c.stock.strat) };
    c.air = {};
    if (tot.f + tot.b + tot.s < 10) return;
    const capReg = M.P[c.cap].region;
    const w = {}, sw = {};
    if (H.Dp.inWar(tag)) {
      for (const id in G.U) {
        const u = G.U[id]; if (u.o !== tag || u.loc >= M.NP) continue; const r = M.P[u.loc].region;
        if (u.atk >= 0) { const r2 = M.P[u.atk].region; w[r2] = (w[r2] || 0) + 3; continue; }
        if (G.battles[u.loc]) { w[r] = (w[r] || 0) + 3; continue; }
        for (const n of M.P[u.loc].nb) if (H.Dp.atWar(tag, G.P[n.id].c)) { w[r] = (w[r] || 0) + 0.5; const r2 = M.P[n.id].region; w[r2] = (w[r2] || 0) + 0.5; break; }
      }
      for (const r in M.regP) { let v = 0; for (const i of M.regP[r]) { const p = G.P[i]; if (H.Dp.atWar(tag, p.c)) v += p.civ + p.mil; } if (v > 0) sw[r] = v; }
    }
    w[capReg] = (w[capReg] || 0) + (H.Dp.inWar(tag) ? 1.5 : 1);
    const put = (kind, n, weights) => {
      const regs = Object.keys(weights).filter((r) => H.N.airCap(c, r) > 0); if (!regs.length || n <= 0) return;
      let s = 0; for (const r of regs) s += weights[r];
      for (const r of regs) { const k = Math.floor(n * weights[r] / s / 10) * 10; if (k > 0) H.N.assign(c, r, kind, k); }
    };
    put('f', tot.f, w);
    const bw = Object.assign({}, w); if (H.Dp.inWar(tag)) delete bw[capReg]; put('b', tot.b, Object.keys(bw).length ? bw : w);
    if (tot.s > 0 && Object.keys(sw).length) put('s', tot.s, sw);
  };

  // ---------- Tagesablauf ----------
  AI.day = function (c, day) {
    const G = H.G, h = hashTag(c.tag), isPlayer = c.tag === G.player && !G.opts.observer;
    const a = c.auto;
    if (!c.focus.cur && (!isPlayer || a.focus)) { const f = AI.pickFocus(c); if (f) H.Po.startFocus(c, f.id); }
    if (c.research.length < c.rs && (!isPlayer || a.research)) AI.research(c);
    const wd = (day + h) % 7;
    if (wd === 0) { if (!isPlayer || a.build) AI.construction(c); }
    if (wd === 2) { if (!isPlayer || a.politics) AI.politics(c); }
    if (wd === 3) { if (!isPlayer || a.recruit) AI.recruit(c); }
    if (wd === 5) { if (!isPlayer || a.navy) AI.navy(c); }
    if ((day + h) % (H.Dp.inWar(c.tag) ? 4 : 14) === 1) { if (!isPlayer || a.air) AI.air(c); }
    if ((day + h) % 30 === 4) { if (!isPlayer || a.prod) AI.production(c); if (!isPlayer) AI.diplomacy(c); }
    else if (!isPlayer && c.goals.length && wd === 6) AI.diplomacy(c);
  };
  AI.hour = function (hour) {
    const G = H.G;
    for (const tag in G.C) {
      const c = G.C[tag]; if (!c.on || c.capit) continue;
      const h = hashTag(tag); const war = H.Dp.inWar(tag);
      if (tag === G.player && !G.opts.observer) { if ((hour + h) % 12 === 0) AI.playerArmies(c); continue; }
      // wer auf eigenem Boden angegriffen wird, reagiert doppelt so oft
      if (war ? (hour + h) % (H.Dp.lostFrac(tag) > 0.004 ? 6 : 12) === 0 : (hour + h * 7) % (24 * 6) === 0) AI.military(c);
    }
  };
})();
