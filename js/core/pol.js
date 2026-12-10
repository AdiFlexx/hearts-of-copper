/* Hearts of Copper – Politik: Eigenheiten, Gesetze, Berater, Entscheidungen, Fokus, Ereignisse */
(function () {
  'use strict';
  const H = window.HOC, D = H.D, U = H.U;
  const Po = (H.Po = {});
  const C = (t) => H.G.C[t];

  // ---------- Eigenheiten & Stimmung ----------
  Po.addSpirit = function (c, id, days) { if (c.spirits.indexOf(id) < 0) c.spirits.push(id); if (days) c.spT[id] = H.G.hour + days * 24; c.md = 1; };
  Po.removeSpirit = function (c, id) { const i = c.spirits.indexOf(id); if (i >= 0) c.spirits.splice(i, 1); delete c.spT[id]; c.md = 1; };
  Po.has = (c, id) => c.spirits.indexOf(id) >= 0;
  Po.addStab = function (c, v) { c.sb = (c.sb || 0) + v; c.stab = U.clamp(c.stab + v, 0, 1); };
  Po.addWs = function (c, v) { c.wb = (c.wb || 0) + v; c.ws = U.clamp(c.ws + v, 0, 1); };
  Po.addMod = function (c, o) { c.xm = c.xm || {}; for (const k in o) c.xm[k] = (c.xm[k] || 0) + o[k]; c.md = 1; };
  Po.setIdeology = function (c, ideo, silent) {
    if (c.ideo === ideo && c.pop[ideo] >= 45) return;
    c.ideo = ideo; if (c.pop[ideo] < 55) H.E.shiftPop(c, ideo, 55 - c.pop[ideo]);
    c.md = 1; H.rt.mapDirty = true;
    if (!silent) H.W.news('Machtwechsel: ' + H.W.name(c.tag) + ' ist nun ' + D.IDEO[ideo].a + '.', 'dip', [c.tag]);
  };
  Po.popShift = (c, k, v) => H.E.shiftPop(c, k, v);
  // Regierungswechsel durch Fokus oder Ereignis: neue Ideologie, neuer Name, neue Flagge, neuer Anführer
  // o = { ideo, name, flag, leader, stab, ws, spirit, days, news }
  Po.regime = function (c, o) {
    const G = H.G;
    if (o.name) c.name = o.name;
    if (o.flag !== undefined) c.flagKey = o.flag || null;
    if (o.leader) c.leader = o.leader;
    if (o.ideo) Po.setIdeology(c, o.ideo, true);
    if (o.stab) Po.addStab(c, o.stab);
    if (o.ws) Po.addWs(c, o.ws);
    if (o.spirit) Po.addSpirit(c, o.spirit, o.days);
    // Ein Bündnis mit anderer Ausrichtung wird verlassen
    if (o.ideo && c.fac && G.fac[c.fac]) {
      const f = G.fac[c.fac], lead = G.C[f.leader];
      if (f.leader === c.tag ? f.members.length > 1 && f.members.some((m) => m !== c.tag && G.C[m].ideo !== o.ideo) : lead.ideo !== o.ideo) H.Dp.leaveFaction(c.tag);
    }
    c.md = 1; H.rt.mapDirty = true;
    H.W.news(o.news || 'Machtwechsel in ' + H.W.name(c.tag) + ': ' + (o.leader ? o.leader + ' führt nun das Land.' : 'Die neue Regierung ist ' + D.IDEO[c.ideo].a + '.'), 'dip', [c.tag]);
    if (c.tag === G.player) H.emit('toast', 'Neue Regierung: ' + c.name, 'focus');
  };
  // Lädt Staaten in ein Bündnis ein; jeder entscheidet über ein Ereignis
  Po.invite = function (c, fid, tags) {
    const G = H.G; if (!G.fac[fid]) return;
    for (const t of tags) { const d = G.C[t]; if (d && d.on && d.tag !== c.tag && d.fac !== fid && !H.Dp.atWar(c.tag, t) && !d.lord) Po.fire(t, 'fac_invite', { from: c.tag, fid }); }
  };

  // ---------- Gesetze, Berater, Entscheidungen ----------
  Po.lawAvail = function (c, cat, idx) {
    const o = D.LAWS[cat].o[idx]; if (!o) return 'Unbekannt';
    if (c.laws[cat] === idx) return 'Bereits in Kraft';
    if (o.req && !o.req(c, H.G, H.Dp.inWar(c.tag))) return o.rt || 'Voraussetzung fehlt';
    if (c.pp < D.LAWCOST) return 'Politische Macht fehlt (' + D.LAWCOST + ')';
    return null;
  };
  Po.setLaw = function (c, cat, idx, free) {
    if (!free) { if (Po.lawAvail(c, cat, idx)) return false; c.pp -= D.LAWCOST; }
    c.laws[cat] = idx; c.md = 1; return true;
  };
  Po.hireAvail = function (c, id) { const a = D.ADV[id]; if (c.adv[a.slot] === id) return 'Bereits im Amt'; if (c.pp < D.ADVCOST) return 'Politische Macht fehlt (' + D.ADVCOST + ')'; return null; };
  Po.hire = function (c, id) { if (Po.hireAvail(c, id)) return false; c.pp -= D.ADVCOST; c.adv[D.ADV[id].slot] = id; c.md = 1; return true; };
  Po.decisionAvail = function (c, id) {
    const d = D.DECISION[id], G = H.G;
    if (d.once && c.dec[id]) return 'Bereits durchgeführt';
    if (d.cd && c.dec[id] && c.dec[id] > G.hour) return 'Wieder möglich ab ' + U.dateStr(c.dec[id], true);
    if (d.only && d.only !== c.tag) return 'Nicht verfügbar';
    if (d.req && !d.req(c, G, H.Dp.inWar(c.tag))) return d.rt || 'Voraussetzung fehlt';
    if (c.pp < d.cost) return 'Politische Macht fehlt (' + d.cost + ')';
    return null;
  };
  Po.decide = function (c, id) {
    if (Po.decisionAvail(c, id)) return false;
    const d = D.DECISION[id]; c.pp -= d.cost; c.dec[id] = d.cd ? H.G.hour + d.cd * 24 : 1; d.fx(c); c.md = 1; return true;
  };

  // ---------- Hilfen für Fokus-/Ereigniseffekte ----------
  Po.addFactory = function (c, type, n) {
    const G = H.G; let placed = 0;
    for (let k = 0; k < n; k++) {
      let pid = H.E.bestBuildProv(c, type);
      if (pid < 0) { const l = H.W.ownedBy(c.tag).filter((i) => G.P[i].c === c.tag && (!D.BLD[type].coastal || H.M.P[i].coastal)); if (!l.length) break; pid = l[0]; for (const i of l) if (H.M.P[i].vp > H.M.P[pid].vp) pid = i; }
      G.P[pid][type]++; placed++;
    }
    c.md = 1; return placed;
  };
  Po.addBld = function (name, type, n) { const pid = H.M.byName[name]; if (pid === undefined) return; const p = H.G.P[pid]; const d = D.BLD[type]; p[type] = Math.min(d.max || 99, p[type] + n); };
  Po.gain = function (c, eq, n) { c.stock[eq] = (c.stock[eq] || 0) + n; };
  Po.freeTech = function (c, id) { if (!c.tech[id]) { c.tech[id] = 1; c.research = c.research.filter((r) => r.id !== id); c.md = 1; } };
  Po.goal = function (c, target) { const t = C(target); if (t && t.on && c.goals.indexOf(target) < 0 && !H.Dp.atWar(c.tag, target)) c.goals.push(target); };
  Po.spawnDivs = function (c, key, n, place) {
    const tpl = H.W.tplByKey(c, key); let pid = place ? H.M.byName[place] : c.cap;
    if (pid === undefined || H.G.P[pid].c !== c.tag) pid = c.cap;
    if (H.G.P[pid].c !== c.tag) return;
    for (let i = 0; i < n; i++) { const u = H.Mi.spawn(c, tpl, pid, 0.25); u.org = 0.5; }
  };
  Po.ships = function (c, cls, n) { for (let i = 0; i < n; i++) H.N.launch(c, cls); };
  Po.lendLease = function (from, to, frac) {
    const a = C(from), b = C(to); if (!a.on || !b.on) return;
    for (const k of ['inf', 'art', 'truck', 'tank', 'fighter', 'bomber']) { const n = Math.floor((a.stock[k] || 0) * frac); if (n > 0) { a.stock[k] -= n; b.stock[k] = (b.stock[k] || 0) + n; } }
  };

  // ---------- Nationaler Fokus ----------
  Po.treeId = (c) => (D.C[c.tag].tree && D.FOCUS[D.C[c.tag].tree] ? D.C[c.tag].tree : 'GEN');
  Po.tree = (c) => D.FOCUS[Po.treeId(c)];
  Po.focusDef = function (c, id) { const t = Po.tree(c); for (const f of t) if (f.id === id) return f; return null; };
  Po.focusAvail = function (c, f) {
    const done = c.focus.done;
    if (done[f.id]) return 'Abgeschlossen';
    if (f.req) for (const r of f.req) if (!done[r]) return 'Voraussetzung: ' + Po.focusDef(c, r).n;
    if (f.any && !f.any.some((r) => done[r])) return 'Voraussetzung: ' + f.any.map((r) => Po.focusDef(c, r).n).join(' oder ');
    if (f.ex) for (const r of f.ex) if (done[r] || c.focus.cur === r) return 'Schließt sich aus mit: ' + Po.focusDef(c, r).n;
    if (f.ok && !f.ok(c, H.G)) return f.okt || 'Bedingung nicht erfüllt';
    return null;
  };
  Po.startFocus = function (c, id) {
    const f = Po.focusDef(c, id); if (!f || Po.focusAvail(c, f)) return false;
    c.focus.cur = id; c.focus.p = 0; return true;
  };
  Po.completeFocus = function (c, f, id) {
    try { if (f.fx) f.fx(c, H.G); } catch (e) { console.error('Fokus-Effekt fehlgeschlagen', id, e); }
    c.md = 1;
    const G = H.G;
    if (c.tag === G.player) { H.emit('toast', 'Fokus abgeschlossen: ' + f.n, 'focus'); H.emit('focusdone', f); }
    else if (D.C[c.tag].major && f.news !== 0) H.W.news(H.W.name(c.tag) + ': ' + f.n, 'focus', [c.tag]);
  };

  // ---------- Ereignisse ----------
  Po.fire = function (tag, id, ctx) {
    const G = H.G, c = C(tag), ev = D.EVENT[id];
    if (!ev || !c || !c.on) return;
    ctx = ctx || {};
    if (tag === G.player && !G.opts.observer) { G.evq.push({ k: 'ev', id, tag, ctx }); H.emit('event'); return; }
    let best = 0, bw = -1e9;
    ev.o.forEach((o, i) => { let w = typeof o.ai === 'function' ? o.ai(c, ctx, G) : o.ai === undefined ? (i === 0 ? 1 : 0) : o.ai; if (!G.opts.hist) w += U.rand(0, o.rnd || 0); if (w > bw) { bw = w; best = i; } });
    Po.applyOption(tag, id, ctx, best);
  };
  Po.applyOption = function (tag, id, ctx, i) {
    const ev = D.EVENT[id], c = C(tag); const o = ev.o[i] || ev.o[0];
    try { if (o.fx) o.fx(c, ctx, H.G); } catch (e) { console.error('Ereignis-Effekt fehlgeschlagen', id, e); }
    c.md = 1;
  };
  Po.evText = function (e) { const ev = D.EVENT[e.id]; return { title: typeof ev.t === 'function' ? ev.t(e.ctx) : ev.t, text: typeof ev.d === 'function' ? ev.d(e.ctx) : ev.d, o: ev.o }; };
})();
