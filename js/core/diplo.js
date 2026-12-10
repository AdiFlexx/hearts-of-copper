/* Hearts of Copper – Diplomatie: Kriege, Bündnisse, Beziehungen, Frieden */
(function () {
  'use strict';
  const H = window.HOC, D = H.D, U = H.U;
  const Dp = (H.Dp = {});
  const C = (t) => H.G.C[t];

  // ---------- Kriegszustand ----------
  Dp.rebuildWar = function () {
    const G = H.G, rt = H.rt; rt.enemy = {};
    for (const t in G.C) rt.enemy[t] = new Set();
    for (const w of G.wars) for (const a of w.A) for (const b of w.B) { rt.enemy[a].add(b); rt.enemy[b].add(a); }
    rt.warV = (rt.warV || 0) + 1;
  };
  Dp.atWar = (a, b) => { const e = H.rt.enemy[a]; return !!e && e.has(b); };
  Dp.enemies = (a) => H.rt.enemy[a] || new Set();
  Dp.inWar = (a) => { const e = H.rt.enemy[a]; return !!e && e.size > 0; };
  Dp.friendly = function (a, b) {
    if (a === b) return true;
    const ca = C(a), cb = C(b); if (!ca || !cb) return false;
    if (ca.fac && ca.fac === cb.fac) return true;
    if (ca.lord === b || cb.lord === a) return true;
    if (ca.lord && ca.lord === cb.lord) return true;
    if (ca.lord && C(ca.lord).fac && C(ca.lord).fac === cb.fac) return true;
    if (cb.lord && C(cb.lord).fac && C(cb.lord).fac === ca.fac) return true;
    return false;
  };
  Dp.sideOf = (w, t) => (w.A.indexOf(t) >= 0 ? 'A' : w.B.indexOf(t) >= 0 ? 'B' : null);
  Dp.warsOf = (t) => H.G.wars.filter((w) => Dp.sideOf(w, t));

  // ---------- Beziehungen ----------
  const IDEO = { dem: { dem: 25, fas: -25, com: -20, neu: 0 }, fas: { dem: -25, fas: 15, com: -40, neu: 0 }, com: { dem: -20, fas: -40, com: 20, neu: -5 }, neu: { dem: 0, fas: 0, com: -5, neu: 5 } };
  Dp.opinion = function (a, b) {
    const ca = C(a), cb = C(b); if (!ca || !cb) return 0;
    let v = IDEO[ca.ideo][cb.ideo] + (ca.rel[b] || 0);
    if (ca.fac && ca.fac === cb.fac) v += 40;
    if (ca.lord === b || cb.lord === a) v += 50;
    if (Dp.atWar(a, b)) v -= 100;
    if (ca.guar.indexOf(b) >= 0 || cb.guar.indexOf(a) >= 0) v += 20;
    if (ca.goals.indexOf(b) >= 0 || cb.goals.indexOf(a) >= 0) v -= 30;
    if (ca.nap[b] > H.G.hour) v += 10;
    v += (H.E.mods(cb).opinion || 0) * 0.5;
    return U.clamp(Math.round(v), -100, 100);
  };
  Dp.addRel = function (a, b, v) { const ca = C(a), cb = C(b); if (!ca || !cb) return; ca.rel[b] = U.clamp((ca.rel[b] || 0) + v, -100, 100); cb.rel[a] = U.clamp((cb.rel[a] || 0) + v, -100, 100); };
  Dp.tension = function (v) { H.G.tension = U.clamp(H.G.tension + v, 0, 100); };
  Dp.vpOf = function (tag) { let s = 0; const P = H.G.P, MP = H.M.P; for (let i = 0; i < P.length; i++) if (P[i].o === tag) s += MP[i].vp; return s; };

  // ---------- Bündnisse ----------
  Dp.createFaction = function (id, leader, name, color) {
    const G = H.G; if (G.fac[id]) return G.fac[id];
    Dp.leaveFaction(leader);
    G.fac[id] = { id, n: name || D.FACNAME[id] || id, leader, members: [leader], c: color || D.C[leader].c };
    C(leader).fac = id;
    for (const t in G.C) if (G.C[t].lord === leader && G.C[t].on) Dp.joinFaction(t, id, true);
    W_news(H.W.name(leader) + ' gründet das Bündnis „' + G.fac[id].n + '“.', 'dip', [leader]);
    return G.fac[id];
  };
  Dp.leaveFaction = function (tag) {
    const c = C(tag), G = H.G; if (!c.fac) return;
    const f = G.fac[c.fac]; c.fac = null; if (!f) return;
    f.members = f.members.filter((m) => m !== tag);
    if (!f.members.length) delete G.fac[f.id];
    else if (f.leader === tag) { let best = f.members[0]; for (const m of f.members) if (H.E.ic(C(m)) > H.E.ic(C(best))) best = m; f.leader = best; }
    H.rt.mapDirty = true;
  };
  Dp.joinFaction = function (tag, fid, silent) {
    const G = H.G, c = C(tag), f = G.fac[fid]; if (!f || !c || !c.on || c.fac === fid) return false;
    for (const m of f.members) if (Dp.atWar(tag, m)) return false;
    Dp.leaveFaction(tag);
    f.members.push(tag); c.fac = fid;
    // tritt den Kriegen des Anführers bei
    for (const w of G.wars.slice()) { const s = Dp.sideOf(w, f.leader); if (s) Dp.joinWar(w, tag, s); }
    // eigene Kriege: Bündnispartner treten bei
    for (const w of G.wars.slice()) { const s = Dp.sideOf(w, tag); if (s) for (const m of f.members) Dp.joinWar(w, m, s); }
    for (const t in G.C) if (G.C[t].lord === tag && G.C[t].on) Dp.joinFaction(t, fid, true);
    if (!silent) W_news(H.W.name(tag) + ' tritt dem Bündnis „' + f.n + '“ bei.', 'dip', [tag, f.leader]);
    H.rt.mapDirty = true;
    return true;
  };
  function W_news(t, k, tags) { H.W.news(t, k, tags); }

  // ---------- Krieg erklären / beitreten ----------
  Dp.joinWar = function (w, tag, side) {
    const c = C(tag); if (!c || !c.on || c.capit) return false;
    if (Dp.sideOf(w, tag)) return false;
    const other = side === 'A' ? w.B : w.A;
    for (const o of other) if (Dp.friendly(tag, o)) return false;
    w[side].push(tag);
    for (const o of other) { delete c.nap[o]; delete C(o).nap[tag]; delete c.truce[o]; delete C(o).truce[tag]; }
    Dp.rebuildWar();
    H.rt.mapDirty = true;
    H.emit('joinwar', tag, w);
    return true;
  };
  Dp.declareWar = function (a, b, opts) {
    opts = opts || {};
    const G = H.G, ca = C(a), cb = C(b);
    if (!ca || !cb || a === b || !ca.on || !cb.on || ca.capit || cb.capit || Dp.atWar(a, b)) return null;
    if (ca.lord && !opts.force) return null;
    if (ca.fac && ca.fac === cb.fac) Dp.leaveFaction(a);
    if (cb.lord === a) cb.lord = null;
    if (ca.lord === b) ca.lord = null;
    if (ca.nap[b] > G.hour && !opts.silent) { ca.stab = Math.max(0, ca.stab - 0.08); }
    delete ca.nap[b]; delete cb.nap[a];
    ca.guar = ca.guar.filter((t) => t !== b); cb.guar = cb.guar.filter((t) => t !== a);
    ca.goals = ca.goals.filter((t) => t !== b);
    const w = { id: G.wid++, n: opts.name || (H.W.adj(a).replace(/^./, (m) => m.toUpperCase()) + '-' + H.W.adj(b) + 'er Krieg'), A: [a], B: [b], t0: G.hour, last: G.hour, goal: opts.goal || null };
    G.wars.push(w);
    Dp.rebuildWar();
    cb.atkBy = a; cb.ws = Math.min(1, cb.ws + 0.15);
    // Verteidiger: Schutzmacht, Marionetten, Bündnis, Garantiemächte
    const callDef = [];
    if (cb.lord) callDef.push(cb.lord);
    for (const t in G.C) if (G.C[t].lord === b) callDef.push(t);
    if (cb.fac && G.fac[cb.fac] && !opts.local) for (const m of G.fac[cb.fac].members) callDef.push(m);
    if (!opts.noGuar) for (const t in G.C) { const g = G.C[t]; if (g.on && g.guar.indexOf(b) >= 0 && !Dp.friendly(t, a)) { callDef.push(t); if (g.fac && G.fac[g.fac]) for (const m of G.fac[g.fac].members) callDef.push(m); } }
    for (const t of callDef) if (t !== b && t !== a) Dp.joinWar(w, t, 'B');
    // Angreifer: Marionetten, Schutzmacht, Bündnis
    const callAtk = [];
    for (const t in G.C) if (G.C[t].lord === a) callAtk.push(t);
    if (ca.lord) callAtk.push(ca.lord);
    if (ca.fac && G.fac[ca.fac] && !opts.solo) for (const m of G.fac[ca.fac].members) callAtk.push(m);
    for (const t of callAtk) if (t !== a && t !== b) Dp.joinWar(w, t, 'A');
    // Der Angegriffene sucht Anschluss an die Feinde des Angreifers
    if (!cb.fac && !cb.lord && !opts.local && !w.goal) {
      for (const fid in G.fac) {
        const f = G.fac[fid], l = C(f.leader);
        if (!l || !l.on || l.capit || f.leader === a || !D.C[f.leader].major) continue;
        if (!Dp.atWar(f.leader, a) || f.members.some((m) => Dp.atWar(m, b))) continue;
        if (Dp.joinFaction(b, fid, true)) { W_news(H.W.name(b) + ' schließt sich dem Bündnis „' + f.n + '“ an.', 'dip', [b, f.leader]); break; }
      }
    }
    mergeWar(w);
    if (!opts.silent) {
      const size = Dp.vpOf(b);
      Dp.tension(opts.tension !== undefined ? opts.tension : Math.min(14, 2 + size / 14));
      for (const t in G.C) { const c = G.C[t]; if (c.on && t !== a && c.ideo === 'dem' && !Dp.friendly(t, a)) Dp.addRel(t, a, -6); }
      W_news(H.W.name(a) + ' erklärt ' + H.W.name(b) + ' den Krieg!', 'war', [a, b]);
    }
    H.emit('war', a, b, w);
    return w;
  };
  // Ein neuer Krieg zwischen denselben Lagern geht im bestehenden auf
  function mergeWar(w) {
    const G = H.G; if (w.goal) return;
    for (const W of G.wars) {
      if (W === w || W.goal) continue;
      let ok = false, flip = false;
      const fits = (A, B) => w.A.every((t) => B.indexOf(t) < 0) && w.B.every((t) => A.indexOf(t) < 0) && w.A.some((t) => A.indexOf(t) >= 0) && w.B.some((t) => B.indexOf(t) >= 0);
      if (fits(W.A, W.B)) ok = true; else if (fits(W.B, W.A)) { ok = true; flip = true; }
      if (!ok) continue;
      const SA = flip ? W.B : W.A, SB = flip ? W.A : W.B;
      for (const t of w.A) if (SA.indexOf(t) < 0) SA.push(t);
      for (const t of w.B) if (SB.indexOf(t) < 0) SB.push(t);
      G.wars.splice(G.wars.indexOf(w), 1); Dp.rebuildWar(); return;
    }
  }
  Dp.endWar = function (w) {
    const G = H.G; const i = G.wars.indexOf(w); if (i < 0) return;
    G.wars.splice(i, 1);
    for (const a of w.A) for (const b of w.B) { const ca = C(a), cb = C(b); if (ca && cb) { ca.truce[b] = G.hour + 24 * 365; cb.truce[a] = G.hour + 24 * 365; } }
    Dp.rebuildWar();
    for (const t of w.A.concat(w.B)) Dp.restoreControl(t);
    H.rt.mapDirty = true;
  };
  // Nach Kriegsende: besetzte Gebiete an den Besitzer zurück, wenn kein Krieg mehr zwischen beiden herrscht
  Dp.restoreControl = function (tag) {
    const G = H.G;
    for (let i = 0; i < G.P.length; i++) {
      const p = G.P[i];
      if (p.o !== p.c && (p.o === tag || p.c === tag) && !Dp.atWar(p.o, p.c) && C(p.o) && C(p.o).on) { p.c = p.o; H.Mi.evict(i); }
    }
  };
  function cleanupWars() {
    const G = H.G; let changed = false;
    for (const w of G.wars.slice()) {
      w.A = w.A.filter((t) => C(t).on && !C(t).capit); w.B = w.B.filter((t) => C(t).on && !C(t).capit);
      if (!w.A.length || !w.B.length) { Dp.endWar(w); changed = true; }
    }
    Dp.rebuildWar();
    return changed;
  }
  Dp.cleanupWars = cleanupWars;
  Dp.whitePeace = function (w, text) {
    W_news(text || ('Der Krieg „' + w.n + '“ endet mit einem Waffenstillstand.'), 'peace', w.A.concat(w.B));
    Dp.endWar(w);
    H.emit('peace');
  };

  // ---------- Kapitulation ----------
  let lfC = { k: '', m: {} };
  Dp.lostFrac = function (tag) {
    const k = H.G.hour + ':' + H.rt.ctrlV + ':' + H.G.P.length; if (lfC.k !== k) lfC = { k, m: {} };
    const v = lfC.m[tag]; if (v !== undefined) return v;
    return (lfC.m[tag] = lostFrac0(tag));
  };
  Dp.lostFracReset = () => { lfC.k = ''; nbC.d = -1; };
  function lostFrac0(tag) {
    const G = H.G, MP = H.M.P; let tot = 0, lost = 0;
    for (let i = 0; i < G.P.length; i++) {
      const p = G.P[i]; if (p.o !== tag) continue;
      const w = MP[i].vp * (H.W.isCore(i, tag) ? 1 : 0.3);
      tot += w; if (p.c !== tag && !Dp.friendly(p.c, tag)) lost += w;
    }
    return tot > 0 ? lost / tot : 1;
  }
  Dp.capLimit = function (tag) { const c = C(tag); return U.clamp(0.3 + 0.35 * c.ws + (H.E.mods(c).capLimit || 0) - (c.nuked || 0) * 0.12, 0.2, 0.92); };
  Dp.checkCapitulation = function (tag) {
    const c = C(tag); if (!c || !c.on || c.capit || !Dp.inWar(tag)) return false;
    const lf = Dp.lostFrac(tag);
    if (lf >= Dp.capLimit(tag) || ((c.nuked || 0) >= 2 && c.ws < 0.3 && lf > 0.05)) { Dp.capitulate(tag); return true; }
    return false;
  };
  Dp.capitulate = function (tag) {
    const G = H.G, c = C(tag); if (!c.on || c.capit) return;
    // begrenzter Krieg: der Verteidiger tritt das geforderte Gebiet ab, statt unterzugehen
    const lw = G.wars.find((w) => w.goal && w.goal.cede && w.B[0] === tag);
    if (lw && Dp.warsOf(tag).length === 1) {
      const at = lw.A[0]; for (const i of lw.goal.cede) if (G.P[i].o === tag) Dp.transfer(i, at, true);
      c.ws = Math.max(0.2, c.ws - 0.1);
      Dp.whitePeace(lw, H.W.name(tag) + ' tritt Gebiete an ' + H.W.name(at) + ' ab. Der Krieg ist beendet.');
      return;
    }
    const winners = [...Dp.enemies(tag)].filter((t) => C(t).on && !C(t).capit);
    let victor = null, bs = -1;
    const occ = {}; for (let i = 0; i < G.P.length; i++) { const p = G.P[i]; if (p.o === tag && p.c !== tag) occ[p.c] = (occ[p.c] || 0) + H.M.P[i].vp + 1; }
    for (const t of winners) { const s = (C(t).score[tag] || 0) + (occ[t] || 0) * 3; if (s > bs) { bs = s; victor = t; } }
    c.capit = true;
    // Truppen strecken die Waffen, ein Teil der Ausrüstung fällt dem Sieger zu
    const need = H.Mi.needsOfAll(c);
    H.Mi.removeAll(tag);
    if (victor) { const v = C(victor); for (const k in need) v.stock[k] = (v.stock[k] || 0) + Math.round(need[k] * 0.2); for (const k of ['inf', 'art', 'truck', 'tank']) v.stock[k] += Math.round((c.stock[k] || 0) * 0.5); }
    // Flotte: ins Exil zum Bündnisführer oder versenkt
    const f = c.fac && G.fac[c.fac]; const exile = f && f.leader !== tag && C(f.leader).on && !C(f.leader).capit ? f.leader : null;
    for (const fl of G.F.slice()) if (fl.o === tag) { if (exile) { fl.o = exile; fl.n += ' (Exil)'; H.N.sendHome(fl); } else H.N.removeFleet(fl); }
    c.train = []; c.lines = []; c.yards = []; c.build = [];
    W_news(H.W.name(tag) + ' kapituliert' + (victor ? ' vor ' + H.W.name(victor) : '') + '!', 'cap', [tag, victor]);
    H.emit('capitulate', tag, victor);
    // Marionetten des Verlierers werden frei
    for (const t in G.C) if (G.C[t].lord === tag) { G.C[t].lord = null; }
    cleanupWars();
    if (!victor) { c.capit = false; return; }
    // Besetzung des Restgebiets durch den Sieger
    for (let i = 0; i < G.P.length; i++) { const p = G.P[i]; if (p.o === tag && (p.c === tag || winners.indexOf(p.c) < 0)) p.c = victor; }
    H.rt.mapDirty = true;
    c.winners = winners;
    if (victor === G.player && !G.opts.observer) { G.evq.push({ k: 'peace', loser: tag }); H.emit('event'); }
    else Dp.peace(tag, victor, Dp.aiPeaceOption(victor, tag));
    Dp.tension(-2);
    // Sieg hebt die Stimmung
    for (const t of winners) { const w = C(t); w.ws = Math.min(1, w.ws + 0.05); w.stab = Math.min(1, w.stab + 0.03); }
  };
  Dp.aiPeaceOption = function (victor, loser) {
    const ov = D.SCRIPT.peaceOverride(victor, loser); if (ov) return ov;
    const v = C(victor), n = H.W.ownedBy(loser).length, major = !!D.C[loser].major;
    // mehrere Sieger, die keine Verbündeten sind, teilen das Land unter sich auf
    const occ = new Set(); for (const p of H.G.P) if (p.o === loser && p.c !== loser && p.c !== victor && !Dp.friendly(p.c, victor) && Dp.atWar(p.c, loser)) occ.add(p.c);
    if (occ.size && v.ideo !== 'dem') return 'annex';
    if (v.ideo === 'dem') return 'regime';
    if (v.ideo === 'fas') return major && loser !== 'SOV' ? 'puppet' : 'annex';
    if (v.ideo === 'com') return n <= 3 ? 'annex' : 'puppet';
    return n <= 5 ? 'annex' : 'puppet';
  };

  // Friedensschluss: opt = 'annex' | 'puppet' | 'regime'
  Dp.peace = function (loser, victor, opt) {
    const G = H.G, L = C(loser), V = C(victor), MP = H.M.P;
    const winners = (L.winners || [victor]).filter((t) => C(t).on);
    if (winners.indexOf(victor) < 0) winners.unshift(victor);
    const liberate = opt !== 'annex';
    const restored = {};
    // Exil: unbesetzte Kolonien fallen bei einer Annexion an den Bündnisführer des Verlierers
    const lf = L.fac && G.fac[L.fac]; const exile = opt === 'annex' && lf && lf.leader !== loser && C(lf.leader).on && !C(lf.leader).capit && Dp.atWar(lf.leader, victor) ? lf.leader : null;
    if (exile) for (let i = 0; i < G.P.length; i++) { const p = G.P[i]; if (p.o === loser && !H.W.isCore(i, loser) && (p.c === victor || winners.indexOf(p.c) < 0) && H.rt.at[i].every((id) => !Dp.atWar(G.U[id].o, loser))) { let own = false; for (const w of winners) if (H.W.isCore(i, w)) own = true; if (!own) { p.o = exile; p.c = exile; } } }
    for (let i = 0; i < G.P.length; i++) {
      const p = G.P[i]; if (p.o !== loser) continue;
      const o0 = MP[i].owner0;
      // 1) Ansprüche der Sieger
      let to = null;
      for (const w of winners) if (w !== loser && H.W.isCore(i, w) && (w === victor || p.c === w)) { to = w; break; }
      if (!to) for (const w of winners) if (H.W.isCore(i, w)) { to = w; break; }
      // 2) Befreiung früherer Besitzer
      if (!to && liberate && o0 !== loser && o0 !== 'SPN' && MP[i].core0 && !H.W.isCore(i, loser)) {
        const oc = C(o0);
        if (oc && oc.on && !Dp.atWar(o0, victor)) to = o0;
        else if (oc && !oc.on) { (restored[o0] = restored[o0] || []).push(i); continue; }
      }
      if (!to) {
        if (opt === 'annex') to = winners.indexOf(p.c) >= 0 ? p.c : victor;
        else to = loser;
      }
      p.o = to; p.c = to;
    }
    for (const t in restored) Dp.restore(t, restored[t], victor);
    H.rt.ctrlV++; Dp.lostFracReset();
    L.capit = false; L.winners = null;
    const left = H.W.ownedBy(loser);
    for (const t of winners) { L.truce[t] = G.hour + 24 * 730; C(t).truce[loser] = G.hour + 24 * 730; }
    if (!left.length) {
      L.on = false; Dp.leaveFaction(loser);
      W_news(H.W.name(loser) + ' wird aufgeteilt und verschwindet von der Landkarte.', 'peace', [loser, victor]);
    } else {
      Dp.leaveFaction(loser);
      if (left.indexOf(L.cap) < 0) { let b = left[0]; for (const i of left) if (MP[i].vp > MP[b].vp) b = i; L.cap = b; }
      L.stab = 0.5; L.ws = 0.3; L.atkBy = null; L.goals = []; L.just = {}; L.guar = [];
      if (opt === 'puppet') {
        H.Po.setIdeology(L, V.ideo, true); L.lord = victor;
        if (loser === 'FRA' && victor === 'GER') { L.name = 'Vichy-Frankreich'; L.leader = 'Philippe Pétain'; }
        if (V.fac) Dp.joinFaction(loser, V.fac, true);
        W_news(H.W.name(loser) + ' wird ein Vasall von ' + H.W.name(victor) + '.', 'peace', [loser, victor]);
      } else {
        H.Po.setIdeology(L, V.ideo, true); L.lord = null;
        if (V.fac) Dp.joinFaction(loser, V.fac, true);
        Dp.addRel(loser, victor, 40);
        W_news(H.W.name(victor) + ' setzt in ' + H.W.name(loser) + ' eine neue Regierung ein.', 'peace', [loser, victor]);
      }
      H.AI.rebuildArmy(L);
    }
    for (const i of H.W.ownedBy(loser)) H.Mi.evict(i);
    cleanupWars();
    for (const t of winners) Dp.restoreControl(t);
    H.rt.mapDirty = true;
    for (const t in G.C) if (G.C[t].on) G.C[t].md = 1;
    H.Mi.refreshSupply();
    H.emit('peace', loser, victor);
    Dp.checkVictory();
  };

  // Wiederherstellung eines untergegangenen Staates
  Dp.restore = function (tag, provs, liberator) {
    const G = H.G, c = C(tag), V = C(liberator), MP = H.M.P;
    for (const i of provs) { G.P[i].o = tag; G.P[i].c = tag; }
    c.on = true; c.capit = false; c.lord = null; c.fac = null; c.stab = 0.55; c.ws = 0.4; c.goals = []; c.just = {}; c.guar = []; c.nap = {}; c.atkBy = null;
    c.name = D.C[tag].n;
    let cap = H.M.byName[D.C[tag].cap]; if (provs.indexOf(cap) < 0) { cap = provs[0]; for (const i of provs) if (MP[i].vp > MP[cap].vp) cap = i; }
    c.cap = cap; c.md = 1;
    H.Po.setIdeology(c, V.ideo === 'fas' ? 'fas' : V.ideo === 'com' ? 'com' : 'dem', true);
    if (V.fac && V.ideo !== 'dem') Dp.joinFaction(tag, V.fac, true);
    Dp.addRel(tag, liberator, 50);
    H.AI.rebuildArmy(c);
    W_news(H.W.name(tag) + ' ist wieder ein freier Staat.', 'peace', [tag, liberator]);
  };

  // Friedlicher Anschluss (Truppen und Bestände gehen über)
  Dp.annexPeaceful = function (target, by, makeCore) {
    const G = H.G, T = C(target), B = C(by); if (!T || !T.on) return;
    for (const w of G.wars.slice()) { w.A = w.A.filter((t) => t !== target); w.B = w.B.filter((t) => t !== target); }
    for (let i = 0; i < G.P.length; i++) { const p = G.P[i]; if (p.o === target) { p.o = by; if (p.c === target) p.c = by; if (makeCore && H.W.isCore(i, target)) H.W.addCore(i, by); } else if (p.c === target) p.c = p.o; }
    const tpl = H.W.tplByKey(B, 'inf');
    for (const id in G.U) { const u = G.U[id]; if (u.o === target) { u.o = by; u.tpl = tpl.id; u.army = 0; u.path = []; u.atk = -1; } }
    for (const f of G.F) if (f.o === target) f.o = by;
    for (const k in T.stock) B.stock[k] = (B.stock[k] || 0) + T.stock[k];
    T.on = false; Dp.leaveFaction(target);
    for (const t in G.C) { const c = G.C[t]; c.guar = c.guar.filter((x) => x !== target); if (c.lord === target) c.lord = null; }
    cleanupWars();
    B.md = 1; H.rt.mapDirty = true; H.rt.ds = {}; H.rt.ctrlV++; Dp.lostFracReset();
    H.Mi.refreshSupply();
    H.emit('annex', target, by);
  };
  // Gebiet abtreten: die Hauptprovinz eines Staates nimmt den ganzen Staat mit (soweit er demselben Land gehört)
  Dp.transfer = function (pid, to, makeCore, single) {
    if (!single && H.M.ST && H.W.isStateCap(pid)) {
      const from = H.G.P[pid].o;
      Dp.transfer(pid, to, makeCore, true);
      for (const i of H.W.stateOf(pid).ps) if (i !== pid && H.G.P[i].o === from) Dp.transfer(i, to, makeCore, true);
      return;
    }
    const p = H.G.P[pid]; const from = p.o;
    p.o = to; p.c = to; if (makeCore) H.W.addCore(pid, to); Dp.lostFracReset(); H.rt.ctrlV++;
    H.Mi.evict(pid);
    if (C(from)) { C(from).md = 1; if (C(from).cap === pid) { const l = H.W.ownedBy(from); if (l.length) { let b = l[0]; for (const i of l) if (H.M.P[i].vp > H.M.P[b].vp) b = i; C(from).cap = b; } else { C(from).on = false; Dp.leaveFaction(from); cleanupWars(); } } }
    C(to).md = 1; H.rt.mapDirty = true;
  };
  Dp.puppet = function (tag, lord) { const c = C(tag); c.lord = lord; H.Po.setIdeology(c, C(lord).ideo, true); if (C(lord).fac) Dp.joinFaction(tag, C(lord).fac, true); };

  // ---------- Diplomatische Aktionen ----------
  Dp.guarantee = function (a, b) { const c = C(a); if (c.guar.indexOf(b) < 0) { c.guar.push(b); Dp.addRel(a, b, 15); W_news(H.W.name(a) + ' garantiert die Unabhängigkeit von ' + H.W.name(b) + '.', 'dip', [a, b]); } };
  Dp.nap = function (a, b, years) { const h = H.G.hour + 24 * 365 * (years || 5); C(a).nap[b] = h; C(b).nap[a] = h; Dp.addRel(a, b, 10); W_news(H.W.name(a) + ' und ' + H.W.name(b) + ' schließen einen Nichtangriffspakt.', 'dip', [a, b]); };
  Dp.canJustify = function (a, b) {
    const ca = C(a), cb = C(b), G = H.G;
    if (!cb || !cb.on || a === b || ca.lord) return 'Nicht möglich';
    if (Dp.atWar(a, b)) return 'Bereits im Krieg';
    if (Dp.friendly(a, b)) return 'Verbündet';
    if (ca.goals.indexOf(b) >= 0) return 'Kriegsziel vorhanden';
    if (ca.just[b]) return 'Läuft bereits';
    if (ca.truce[b] > G.hour) return 'Waffenstillstand';
    const need = ca.ideo === 'dem' ? 50 : ca.ideo === 'neu' ? 25 : 0;
    if (G.tension < need) return 'Weltspannung ≥ ' + need + ' % nötig';
    if (ca.ideo === 'dem' && cb.ideo === 'dem') return 'Demokratien greifen einander nicht an';
    if (ca.spirits.indexOf('isolation') >= 0) return 'Isolationismus verbietet es';
    return null;
  };
  Dp.justifyDays = function (a) { const m = H.E.mods(C(a)); return Math.max(25, Math.round(110 * (1 + (m.justify || 0)) * (H.G.tension > 50 ? 0.7 : 1))); };
  Dp.startJustify = function (a, b) { C(a).just[b] = { p: 0, need: Dp.justifyDays(a) }; Dp.addRel(a, b, -20); };
  Dp.canDeclare = function (a, b) {
    const ca = C(a), cb = C(b), G = H.G;
    if (!cb || !cb.on || a === b) return 'Nicht möglich';
    if (ca.lord) return 'Vasallen führen keine eigenen Kriege';
    if (Dp.atWar(a, b)) return 'Bereits im Krieg';
    if (Dp.friendly(a, b)) return 'Verbündet';
    if (ca.goals.indexOf(b) < 0) return 'Kein Kriegsziel';
    if (ca.truce[b] > G.hour) return 'Waffenstillstand';
    return null;
  };
  // Zustimmung der KI zu Angeboten
  Dp.accept = function (kind, from, to) {
    const cf = C(from), ct = C(to), G = H.G, op = Dp.opinion(to, from);
    if (!ct.on || Dp.atWar(from, to)) return { ok: false, why: 'Im Krieg' };
    if (kind === 'nap') { const ok = op >= 5 && !(ct.goals.indexOf(from) >= 0); return { ok, why: ok ? '' : 'Beziehungen zu schlecht (' + op + ')' }; }
    if (kind === 'join') { // from will dem Bündnis von to beitreten
      const f = G.fac[ct.fac]; if (!f) return { ok: false, why: 'Kein Bündnis' };
      const shared = [...Dp.enemies(from)].some((e) => Dp.atWar(to, e));
      const ok = (cf.ideo === ct.ideo || shared || (ct.ideo === 'dem' && cf.ideo === 'neu' && G.tension >= 40)) && op >= 15;
      return { ok, why: ok ? '' : cf.ideo !== ct.ideo && !shared ? 'Andere Weltanschauung' : 'Beziehungen zu schlecht (' + op + ')' };
    }
    if (kind === 'invite') { // Anführer from lädt to ein
      if (ct.fac) return { ok: false, why: 'Bereits in einem Bündnis' };
      if (ct.lord) return { ok: false, why: 'Vasall' };
      const threat = Dp.threatened(to);
      const sp = ct.spirits; if (sp.indexOf('neutral') >= 0 || sp.indexOf('isolation') >= 0) if (!Dp.inWar(to)) return { ok: false, why: 'Hält an der Neutralität fest' };
      const shared = [...Dp.enemies(to)].some((e) => Dp.atWar(from, e));
      const ok = shared ? op >= -10 : (ct.ideo === cf.ideo && op >= 25 && (G.tension >= 25 || threat)) || (op >= 50 && threat);
      return { ok, why: ok ? '' : ct.ideo !== cf.ideo ? 'Andere Weltanschauung' : 'Sieht keinen Anlass (' + op + ')' };
    }
    if (kind === 'access') { const ok = op >= 35 || Dp.friendly(from, to); return { ok, why: ok ? '' : 'Beziehungen zu schlecht' }; }
    return { ok: true, why: '' };
  };
  Dp.threatened = function (tag) {
    const G = H.G, MP = H.M.P;
    for (const t in G.C) { const o = G.C[t]; if (o.on && (o.goals.indexOf(tag) >= 0 || o.just[tag])) return true; }
    for (let i = 0; i < G.P.length; i++) if (G.P[i].o === tag) for (const n of MP[i].nb) { const o = G.P[n.id].o; if (o !== tag && C(o) && D.C[o] && D.C[o].major && Dp.opinion(tag, o) < -15 && Dp.inWar(o)) return true; }
    return false;
  };
  let nbC = { d: -1, m: {} };
  Dp.neighbors = function (tag) {
    const d = Math.floor(H.G.hour / 24); if (nbC.d !== d) nbC = { d, m: {} };
    return nbC.m[tag] || (nbC.m[tag] = neighbors0(tag));
  };
  function neighbors0(tag) {
    const G = H.G, MP = H.M.P, s = new Set();
    for (let i = 0; i < G.P.length; i++) if (G.P[i].o === tag) for (const n of MP[i].nb) { const o = G.P[n.id].o; if (o !== tag) s.add(o); }
    return s;
  }

  // ---------- Wöchentliche Pflege ----------
  Dp.weekly = function () {
    const G = H.G;
    for (const w of G.wars.slice()) {
      // begrenzte Kriege: Gebietsabtretung, sobald das Ziel erreicht ist
      if (w.goal && w.goal.cede) {
        const g = w.goal, at = w.A[0], df = w.B[0];
        const held = g.cede.every((i) => G.P[i].c === at || Dp.friendly(G.P[i].c, at));
        g.days = held ? (g.days || 0) + 7 : 0;
        if (g.days >= 21 || (held && Dp.lostFrac(df) > 0.3)) {
          for (const i of g.cede) Dp.transfer(i, at, true);
          Dp.whitePeace(w, H.W.name(df) + ' tritt Gebiete an ' + H.W.name(at) + ' ab. Der Krieg ist beendet.');
          C(df).ws = Math.max(0.2, C(df).ws - 0.1);
          continue;
        }
        if (G.hour - w.t0 > 24 * 300 && !held) { Dp.whitePeace(w, 'Der Feldzug gegen ' + H.W.name(df) + ' ist gescheitert – Waffenstillstand.'); C(at).stab = Math.max(0, C(at).stab - 0.08); continue; }
      }
      // festgefahrene Kriege kleiner Staaten
      const maj = (l) => l.some((t) => D.C[t].major);
      const hasPlayer = w.A.concat(w.B).indexOf(G.player) >= 0 && !G.opts.observer;
      const civil = w.A.concat(w.B).indexOf('SPN') >= 0;
      if (!hasPlayer && !civil && G.hour - w.last > 24 * 900 && !(maj(w.A) && maj(w.B))) Dp.whitePeace(w);
    }
    // Rechtfertigung von Kriegszielen
    for (const t in G.C) {
      const c = G.C[t]; if (!c.on) continue;
      for (const b in c.just) {
        const j = c.just[b]; j.p += 7;
        if (!C(b).on || Dp.friendly(t, b)) { delete c.just[b]; continue; }
        if (j.p >= j.need) { delete c.just[b]; c.goals.push(b); Dp.tension(c.ideo === 'dem' ? 0.5 : 2); W_news(H.W.name(t) + ' erhebt Ansprüche gegen ' + H.W.name(b) + '.', 'dip', [t, b]); if (t === G.player) H.emit('toast', 'Kriegsziel gegen ' + H.W.name(b) + ' gerechtfertigt', 'war'); }
      }
      for (const b in c.nap) if (c.nap[b] <= G.hour) delete c.nap[b];
    }
  };

  // ---------- Sieg / Niederlage ----------
  Dp.checkVictory = function () {
    const G = H.G, p = C(G.player); if (!p || G.over) return;
    if (!p.on) { G.over = { win: false, t: G.hour, why: 'Ihr Land existiert nicht mehr.' }; H.emit('gameover'); return; }
    const majors = D.MAJORS.filter((t) => C(t).on && !C(t).lord);
    const rivals = majors.filter((t) => t !== G.player && !Dp.friendly(t, G.player));
    if (!rivals.length && !G.won) { G.won = true; G.evq.push({ k: 'victory' }); H.emit('event'); }
  };
})();
