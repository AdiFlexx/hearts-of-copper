/* Hearts of Copper – Schlachtpläne zeichnen: Frontlinie, Angriffsziel, Planungsbonus */
(function () {
  'use strict';
  const H = window.HOC, U = H.U, UI = H.UI;
  const esc = U.esc, ico = UI.ico;
  const $ = (id) => document.getElementById(id);
  const mine = (t) => { const me = H.G.player; return t === me || H.Dp.friendly(me, t); };
  const armyBy = (id) => UI.me().armies.find((a) => a.id === +id);

  UI.planning = null; // { a: Armee, tool: 'fr' | 'gl', before: [alte Front] }

  UI.planStart = function (a, tool, fromSel) {
    if (!a) return;
    if (UI.planning && UI.planning.a !== a) UI.planEnd(true, true);
    if (!a.plan) a.plan = { fr: [], gl: [], exec: false, pb: 0, n0: 0 };
    UI.planning = { a, tool: tool || (a.plan.fr.length ? 'gl' : 'fr'), before: a.plan.fr.slice(), fromSel: !!fromSel };
    if (!a.plan.fr.length) { if (tool === 'gl') UI.toast('Zuerst die Frontlinie zeichnen, dann das Angriffsziel', 'army'); UI.planning.tool = 'fr'; }
    UI.close(); UI.deselect(); UI.prov = -1; UI.renderProv();
    $('sel').classList.add('hidden');
    // Karte auf die Front oder die Armee ausrichten
    const M = H.M, G = H.G; let sx = 0, sy = 0, n = 0;
    const pts = a.plan.fr.length ? a.plan.fr.map((p) => M.P[p].c) : Object.values(G.U).filter((u) => u.o === G.player && u.army === a.id && u.loc < M.NP).map((u) => M.P[u.loc].c);
    for (const p of pts) { sx += p[0]; sy += p[1]; n++; }
    if (n) H.MV.centerOn(sx / n, sy / n, Math.max(H.MV.cam.z, 0.75));
    UI.planBar(); UI.armyBar(); H.MV.dirty = true; H.A.sfx('open');
  };
  UI.planEnd = function (keep, noOpen) {
    const pl = UI.planning; if (!pl) return;
    const a = pl.a, P = a.plan;
    UI.planning = null; $('planbar').classList.add('hidden');
    if (!keep) { /* abgebrochen: Plan bleibt wie gezeichnet */ }
    if (!P.fr.length) { delete a.plan; if (a.order.t === 'plan') a.order.t = 'man'; UI.toast(a.n + ': Kein Plan gezeichnet', 'army'); }
    else {
      // größere Änderungen an der Front kosten Vorbereitung
      const old = new Set(pl.before); let same = 0; for (const p of P.fr) if (old.has(p)) same++;
      const changed = 1 - same / Math.max(P.fr.length, pl.before.length, 1);
      if (pl.before.length && changed > 0.3) P.pb *= 0.5;
      P.n0 = P.fr.length; a.order.t = 'plan';
      for (const id in H.G.U) { const u = H.G.U[id]; if (u.army === a.id && u.o === H.G.player) u.man = 0; }
      UI.toast(a.n + ': Schlachtplan steht' + (P.gl.length ? ' – Angriff mit „Ausführen“ starten' : ''), 'army');
    }
    H.MV.dirty = true; UI.armyBar();
    if (!noOpen) { if (pl.fromSel) UI.selectArmy(a); else UI.open('army', 'arm'); }
    H.A.sfx('confirm');
  };
  // ein anderes Menü beendet den Planungsmodus
  const open0 = UI.open;
  UI.open = function (id, tab) { if (UI.planning) UI.planEnd(true, true); return open0.call(UI, id, tab); };
  UI.planHas = (pid) => { const pl = UI.planning; if (!pl) return false; return (pl.tool === 'fr' ? pl.a.plan.fr : pl.a.plan.gl).indexOf(pid) >= 0; };
  UI.planCan = function (pid) {
    const pl = UI.planning; if (!pl) return false;
    const g = H.G.P[pid];
    if (pl.tool === 'fr') return mine(g.c);
    return !mine(g.c) && (H.MV.planElig().set.has(pid) || UI.planHas(pid));
  };
  UI.planSet = function (pid, on) {
    const pl = UI.planning; if (!pl || !UI.planCan(pid)) return;
    const arr = pl.tool === 'fr' ? pl.a.plan.fr : pl.a.plan.gl, k = arr.indexOf(pid);
    if (on && k < 0) arr.push(pid); else if (!on && k >= 0) arr.splice(k, 1); else return;
    H.MV.dirty = true; UI.planBar();
  };
  // Grenzabschnitt: zusammenhängende eigene Provinzen entlang der Grenze zu einem Land (wie die Fronten in HoI4)
  UI.borderSeg = function (pid) {
    const G = H.G, M = H.M; const cnt = {};
    for (const n of M.P[pid].nb) { const t = G.P[n.id].c; if (!n.strait && !mine(t)) cnt[t] = (cnt[t] || 0) + (H.Dp.atWar(G.player, t) ? 10 : 1); }
    let foe = null, b = 0; for (const t in cnt) if (cnt[t] > b) { b = cnt[t]; foe = t; }
    if (!foe) return null;
    const touches = (i) => { for (const n of M.P[i].nb) if (!n.strait && G.P[n.id].c === foe) return true; return false; };
    const seg = [pid], seen = new Set([pid]);
    for (let k = 0; k < seg.length; k++) for (const n of M.P[seg[k]].nb) { const j = n.id; if (seen.has(j) || n.strait) continue; seen.add(j); if (mine(G.P[j].c) && touches(j)) seg.push(j); }
    return { foe, seg };
  };
  UI.planToggle = function (pid) {
    const pl = UI.planning; if (!pl) return;
    if (!UI.planCan(pid)) { UI.toast(pl.tool === 'fr' ? 'Die Front verläuft durch eigene Provinzen' : 'Angriffsziele liegen beim Gegner an dieser Front', 'err'); return; }
    const on = !UI.planHas(pid), M = H.M, G = H.G, P = pl.a.plan;
    if (pl.tool === 'fr') {
      const b = UI.borderSeg(pid);
      if (b) {
        // ganze Grenze zu diesem Land auf einmal
        for (const i of b.seg) UI.planSet(i, on);
        if (on) P.vs = (P.vs || []).filter((t) => t !== b.foe).concat([b.foe]);
        UI.toast((on ? 'Front an der Grenze zu ' : 'Front entfernt: Grenze zu ') + H.W.name(b.foe) + ' (' + b.seg.length + ' Provinzen)', 'army');
      } else UI.planSet(pid, on);
    } else {
      // Angriffsziel: die ganze Region, soweit sie derselbe Gegner hält
      const c0 = G.P[pid].c, S = M.ST[M.P[pid].st];
      for (const i of S.ps) if (i === pid || (G.P[i].c === c0 && UI.planCan(i))) UI.planSet(i, on);
    }
    H.A.sfx('tap');
  };

  // ---------- Leiste ----------
  UI.planBar = function () {
    const pl = UI.planning, el = $('planbar'); if (!pl) { el.classList.add('hidden'); return; }
    const a = pl.a, P = a.plan, c = UI.me(), G = H.G, M = H.M;
    const cap = H.AI.planCap(c);
    // Nachbarn für „ganze Grenze“
    const nb = new Set();
    for (let i = 0; i < M.NP; i++) { if (!mine(G.P[i].c)) continue; for (const n of M.P[i].nb) { const t = G.P[n.id].c; if (!n.strait && !mine(t) && G.C[t] && G.C[t].on) nb.add(t); } }
    const hint = pl.tool === 'fr'
      ? 'Tippe auf die Grenze: Der ganze Abschnitt zu diesem Land wird zur Front. Ziehen malt einzelne Provinzen, Provinzen im Hinterland ergeben eine Verteidigungslinie.'
      : 'Tippe auf eine gegnerische Region, die erobert werden soll (ziehen wählt einzelne Provinzen). Der Pfeil zeigt die Stoßrichtung.';
    UI.morph(el, '<div class="hd">' + ico('flag') + '<span>Schlachtplan · ' + esc(a.n) + '</span><span class="hint">Planung ' + Math.round(P.pb * 100) + ' / ' + Math.round(cap * 100) + ' %</span><button class="x" data-a="planx" title="Fertig">' + ico('x') + '</button></div>' +
      '<div class="seg" style="display:flex;margin-top:7px"><button style="flex:1" data-a="pltool" data-t="fr" class="' + (pl.tool === 'fr' ? 'on' : '') + '">Frontlinie · ' + P.fr.length + '</button><button style="flex:1" data-a="pltool" data-t="gl" class="' + (pl.tool === 'gl' ? 'on' : '') + '"' + (P.fr.length ? '' : ' disabled') + '>Angriffsziel · ' + P.gl.length + '</button></div>' +
      '<div class="dim sm" style="margin:6px 1px">' + hint + '</div>' +
      '<div class="row wrap" style="gap:6px">' +
      (pl.tool === 'fr' && nb.size ? '<select data-c="plborder" style="flex:1;min-width:0"><option value="">Ganze Grenze zu …</option>' + [...nb].sort((x, y) => H.W.name(x).localeCompare(H.W.name(y))).map((t) => '<option value="' + t + '">' + esc(H.W.name(t)) + (H.Dp.atWar(G.player, t) ? ' (Krieg)' : '') + '</option>').join('') + '</select>' : '<span class="g"></span>') +
      '<button class="btn sm" data-a="plclear">Leeren</button><button class="btn sm pri" data-a="pldone">' + ico('check') + 'Fertig</button></div>');
    el.classList.remove('hidden');
  };
  UI.act.pltool = (d) => { if (!UI.planning) return; UI.planning.tool = d.t; UI.planBar(); H.MV.dirty = true; H.A.sfx('tab'); };
  UI.act.plclear = () => { const pl = UI.planning; if (!pl) return; if (pl.tool === 'fr') { pl.a.plan.fr = []; pl.a.plan.gl = []; pl.a.plan.vs = []; } else pl.a.plan.gl = []; UI.planBar(); H.MV.dirty = true; };
  UI.act.pldone = () => UI.planEnd(true);
  UI.act.planx = () => UI.planEnd(true);
  UI.chg.plborder = (v) => {
    const pl = UI.planning; if (!pl || !v) return; const G = H.G, M = H.M, fr = pl.a.plan.fr;
    pl.a.plan.vs = (pl.a.plan.vs || []).filter((t) => t !== v).concat([v]);
    for (let i = 0; i < M.NP; i++) { if (!mine(G.P[i].c) || fr.indexOf(i) >= 0) continue; for (const n of M.P[i].nb) if (!n.strait && G.P[n.id].c === v) { fr.push(i); break; } }
    UI.planBar(); H.MV.dirty = true; H.A.sfx('order');
  };

  // ---------- Armee-Karte ----------
  UI.planCard = function (c, a) {
    const P = a.plan, M = H.M, G = H.G;
    if (!P || !P.fr.length) return '<div class="row" style="margin-top:7px"><span class="dim sm g">Noch kein Plan gezeichnet.</span><button class="btn sm pri" data-a="pledit" data-id="' + a.id + '">' + ico('edit') + 'Plan zeichnen</button></div>';
    const cap = H.AI.planCap(c);
    let war = false; for (const p of P.fr) { for (const n of M.P[p].nb) if (H.Dp.atWar(G.player, G.P[n.id].c)) { war = true; break; } if (war) break; }
    const gl = P.gl.map((p) => M.P[p].name);
    const st = P.exec ? (war ? '<span class="good">Angriff läuft</span>' : '<span class="warn">Angriff wartet auf Krieg</span>') : P.pb >= cap - 0.001 ? '<span class="good">Bereit</span>' : 'Vorbereitung';
    let h = '<div class="plan" style="margin-top:7px;border-left:3px solid ' + H.MV.planCol(c, a) + ';padding-left:8px">' +
      '<div class="row sm"><span class="g">Front <b>' + P.fr.length + '</b> Prov.' + (gl.length ? ' · Ziel <b>' + esc(gl.slice(0, 3).join(', ')) + (gl.length > 3 ? ' +' + (gl.length - 3) : '') + '</b>' : ' · nur halten') + '</span><span>' + st + '</span></div>' +
      '<div class="row sm" style="margin-top:3px"><span class="dim">Planung</span><span class="g">' + UI.bar(P.pb / cap, 'g thin') + '</span><b>' + Math.round(P.pb * 100) + ' %</b></div></div>';
    h += '<div class="btns" style="margin-top:6px">' +
      (P.exec ? '<button class="btn sm" data-a="plexec" data-id="' + a.id + '" data-v="0">' + ico('pause') + 'Angriff stoppen</button>' : '<button class="btn sm pri" data-a="plexec" data-id="' + a.id + '" data-v="1"' + (P.gl.length ? '' : ' disabled title="Erst ein Angriffsziel zeichnen"') + '>' + ico('sword') + 'Angriff ausführen</button>') +
      '<button class="btn sm" data-a="pledit" data-id="' + a.id + '">' + ico('edit') + 'Bearbeiten</button><button class="btn sm" data-a="pldel" data-id="' + a.id + '">Löschen</button></div>';
    if (P.gl.length) h += '<div class="seg" style="margin-top:6px;display:flex">' + ['Vorsichtig', 'Ausgewogen', 'Rücksichtslos'].map((n, i) => '<button style="flex:1" data-a="aagg" data-id="' + a.id + '" data-v="' + i + '" class="' + ((a.order.agg === undefined ? 1 : a.order.agg) === i ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
    return h;
  };
  UI.act.pledit = (d) => { const a = armyBy(d.id); if (a) UI.planStart(a); };
  UI.act.plexec = (d) => {
    const a = armyBy(d.id); if (!a || !a.plan) return;
    a.plan.exec = d.v === '1'; a.order.t = 'plan';
    for (const id in H.G.U) { const u = H.G.U[id]; if (u.army === a.id && u.o === H.G.player) u.man = 0; }
    H.A.sfx(a.plan.exec ? 'attack' : 'order');
    UI.toast(a.n + (a.plan.exec ? ': Angriff! Planungsbonus ' + Math.round(a.plan.pb * 100) + ' %' : ': Angriff angehalten, Front wird gehalten'), 'army');
    H.MV.dirty = true; UI.renderSel(); UI.armyBar();
  };
  UI.act.pldel = (d) => { const a = armyBy(d.id); if (!a) return; delete a.plan; if (a.order.t === 'plan') a.order.t = 'man'; H.MV.dirty = true; UI.renderSel(); UI.armyBar(); };

  // ---------- Armee-Leiste unten (wie die Armeekarten in HoI4) ----------
  const armyUnits = (a) => { const G = H.G, out = []; for (const id in G.U) { const u = G.U[id]; if (u.o === G.player && u.army === a.id) out.push(u); } return out; };
  UI.selArmy = function (us) {
    us = us || UI.selUnits(); if (!us.length) return null;
    const id = us[0].army; if (!id || !us.every((u) => u.army === id)) return null;
    return UI.me().armies.find((a) => a.id === id) || null;
  };
  UI.selectArmy = function (a, center) {
    const us = armyUnits(a); if (!us.length) { UI.toast(a.n + ' hat keine Divisionen – über „Armee“ in der Auswahlleiste zuteilen', 'err'); return; }
    UI.select(us.map((u) => u.id));
    if (center) { const M = H.M; let sx = 0, sy = 0, n = 0; for (const u of us) { const p = u.loc < M.NP ? M.P[u.loc].c : M.SZ[u.loc - M.NP].c; sx += p[0]; sy += p[1]; n++; } H.MV.centerOn(sx / n, sy / n, Math.max(H.MV.cam.z, 0.6)); }
    UI.armyBar();
  };
  UI.armyBar = function () {
    const el = $('armybar'), G = H.G; if (!el || !G) return;
    const c = G.C[G.player]; let html = '';
    if (c && !G.opts.observer && c.armies.length) {
      const cnt = {}; for (const id in G.U) { const u = G.U[id]; if (u.o === G.player && u.army) cnt[u.army] = (cnt[u.army] || 0) + 1; }
      const sa = UI.selArmy(), pa = UI.planning && UI.planning.a, cap = H.AI.planCap(c);
      html = c.armies.map((a) => {
        const P = a.plan, has = P && P.fr.length && (a.order.t === 'plan' || a === pa);
        const st = has ? (P.exec ? ico('sword') : ico('front')) : '';
        return '<button class="acard' + ((sa && a.id === sa.id) || a === pa ? ' on' : '') + '" data-a="abpick" data-id="' + a.id + '" style="--pc:' + H.MV.planCol(c, a) + '" title="' + esc(a.n + ' · ' + a.gen.n + ' – antippen wählt die Armee aus, nochmal antippen zeigt sie') + '"><span class="nm">' + esc(a.n) + '</span><b>' + (cnt[a.id] || 0) + '</b>' + st + (has ? '<i style="width:calc(' + Math.round(100 * Math.min(1, P.pb / cap)) + '% - 4px)"></i>' : '') + '</button>';
      }).join('') + '<button class="acard add" data-a="abnew" title="Armeen verwalten">' + ico('plus') + '</button>';
    }
    if (html !== UI._abH) { UI.morph(el, html); UI._abH = html; el.classList.toggle('hidden', !html); UI.layout(); }
  };
  // Auswahlleiste: Schlachtplan-Werkzeuge (Frontlinie, Angriffsziel, Ausführen)
  UI.selPlanRow = function (us, a) {
    if (!a) return '<div class="ptools"><button class="ptool" data-a="selfront" title="Bildet aus der Auswahl eine Armee und zeichnet ihre Frontlinie">' + ico('front') + '<span>Frontlinie</span></button><span class="dim sm g">Für Schlachtpläne wird die Auswahl zu einer eigenen Armee.</span></div>';
    const c = UI.me(), P = a.plan && a.plan.fr.length ? a.plan : null, cap = H.AI.planCap(c), pc = H.MV.planCol(c, a);
    let h = '<div class="ptools" style="--pc:' + pc + '">' +
      '<button class="ptool" data-a="selplan" data-id="' + a.id + '" data-t="fr" title="Frontlinie zeichnen: Die Armee verteilt sich entlang dieser Linie">' + ico('front') + '<span>Frontlinie</span></button>' +
      '<button class="ptool" data-a="selplan" data-id="' + a.id + '" data-t="gl" title="Angriffsziel: Gegnerische Provinzen, die erobert werden sollen">' + ico('offense') + '<span>Angriffsziel</span></button>';
    if (P) {
      h += (P.exec ? '<button class="ptool" data-a="plexec" data-id="' + a.id + '" data-v="0" title="Angriff anhalten, Front halten">' + ico('pause') + '<span>Stopp</span></button>'
        : '<button class="ptool go" data-a="plexec" data-id="' + a.id + '" data-v="1"' + (P.gl.length ? '' : ' disabled') + ' title="Schlachtplan ausführen">' + ico('play') + '<span>Ausführen</span></button>') +
        '<button class="ptool ic" data-a="pldel" data-id="' + a.id + '" title="Schlachtplan löschen">' + ico('trash') + '</button>' +
        '<span class="pbar" title="Planungsbonus: wächst, solange die Divisionen in Stellung sind">' + UI.bar(P.pb / cap, 'g thin') + '<b>' + Math.round(P.pb * 100) + ' %</b></span>';
    }
    return h + '</div>';
  };
  UI.act.abpick = (d) => {
    const a = armyBy(d.id); if (!a) return;
    if (UI.planning) { if (UI.planning.a === a) return; UI.planEnd(true, true); }
    const sa = UI.selArmy(); UI.selectArmy(a, !!sa && sa.id === a.id);
  };
  UI.act.abnew = () => UI.open('army', 'arm');
  UI.act.selplan = (d) => { const a = armyBy(d.id); if (a) UI.planStart(a, d.t, true); };
  UI.act.selfront = () => {
    const us = UI.selUnits(); if (!us.length) return;
    const a = H.Mi.newArmy(UI.me()); for (const u of us) u.army = a.id;
    UI.toast(a.n + ' gebildet · ' + a.gen.n, 'army'); UI.planStart(a, 'fr', true);
  };
  // Armee-Leiste bei jeder Aktualisierung der Auswahl mitziehen
  const rs0 = UI.renderSel;
  UI.renderSel = function () { rs0.apply(UI, arguments); UI.armyBar(); };
})();
