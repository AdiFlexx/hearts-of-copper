/* Hearts of Copper – Panels: Bau, Produktion, Heer, Luftwaffe, Marine, Menü */
(function () {
  'use strict';
  const H = window.HOC, D = H.D, U = H.U, UI = H.UI;
  const esc = U.esc, ico = UI.ico, bar = UI.bar, P = UI.P;
  const f1 = (v) => v.toFixed(1).replace('.', ',');
  const step = (a, attrs, val, dis0, dis1) => '<span class="step"><button data-a="' + a + '" ' + attrs + ' data-d="-1" ' + (dis0 ? 'disabled' : '') + '>−</button><b>' + val + '</b><button data-a="' + a + '" ' + attrs + ' data-d="1" ' + (dis1 ? 'disabled' : '') + '>+</button></span>';

  // ============================ BAU ============================
  P.build = {
    t: 'Bau', i: 'build',
    r(c) {
      const G = H.G, x = c.x; const type = UI.bType && D.BLD[UI.bType] ? UI.bType : (UI.bType = 'civ'); const d = D.BLD[type];
      let h = '<div class="card"><div class="grid3"><div class="stat"><b>' + (x.civFree || 0) + '</b><span>Fabriken für den Bau</span></div><div class="stat"><b>' + (x.cg || 0) + '</b><span>Konsumgüter (' + Math.round((x.cgF || 0) * 100) + ' %)</span></div><div class="stat"><b>' + (x.civOut ? '−' + x.civOut : '0') + (x.civIn ? ' / +' + x.civIn : '') + '</b><span>Handel</span></div></div><div class="d">Je Projekt arbeiten bis zu 15 Zivilfabriken, in der Reihenfolge der Liste.</div></div>';
      h += '<h3>Bauschlange</h3>';
      if (!c.build.length) h += '<div class="empty">Die Bauschlange ist leer.</div>';
      c.build.forEach((b, i) => { const bd = D.BLD[b.t]; h += '<div class="card"><div class="row"><div class="g"><div class="row sm"><b class="g">' + bd.n + ' <span class="dim">· ' + esc(H.M.P[b.pid].name) + '</span></b><span class="dim">' + (b.u ? b.u + ' Fabr.' : 'wartet') + '</span></div>' + bar(b.pr / bd.cost) + '</div>' + (i ? '<button class="btn sm sq" data-a="btop" data-i="' + i + '" title="Nach vorn">' + ico('up') + '</button>' : '') + '<button class="btn sm sq" data-a="bcancel" data-i="' + i + '" title="Abbrechen">' + ico('x') + '</button></div></div>'; });
      h += '<h3>Neues Projekt</h3><div class="btns">' + D.BLDK.filter((k) => !D.BLD[k].tech || c.tech[D.BLD[k].tech]).map((k) => '<button class="btn sm' + (k === type ? ' on' : '') + '" data-a="btype" data-t="' + k + '">' + ico(k) + D.BLD[k].n + '</button>').join('') + '</div>';
      h += '<div class="card"><div class="t">' + d.n + '</div><div class="d">' + esc(d.d) + (d.slot ? ' Belegt einen Bauplatz.' : ' Höchstens Stufe ' + d.max + '.') + '</div><div class="btns" style="margin-top:7px"><button class="btn pri" data-a="badd" data-n="1">' + ico('plus') + 'Automatisch platzieren</button><button class="btn" data-a="badd" data-n="3">×3</button><button class="btn" data-a="bmap">' + ico('target') + 'Auf der Karte wählen</button></div></div>';
      const cand = [];
      for (let i = 0; i < G.P.length; i++) { const p = G.P[i]; if (p.o !== c.tag || p.c !== c.tag || H.E.canBuild(c, type, i)) continue; cand.push([p.infra * 3 + H.M.P[i].vp * 0.3 - H.E.queued(c, type, i) * 2 + (i === UI.buildProv ? 1000 : 0), i]); }
      cand.sort((a, b) => b[0] - a[0]);
      if (!cand.length) h += '<div class="empty">Keine Provinz kann dieses Gebäude derzeit aufnehmen.</div>';
      for (const [, i] of cand.slice(0, 9)) { const p = G.P[i]; h += '<div class="row" style="padding:5px 2px;border-bottom:1px solid rgba(255,255,255,.05)"><div class="g"><b>' + esc(H.M.P[i].name) + '</b> <span class="dim sm">' + (d.slot ? 'Plätze ' + H.W.usedSlots(i) + '/' + H.W.slots(i) : 'Stufe ' + p[type]) + ' · Infra ' + p.infra + '</span></div><button class="btn sm" data-a="badd" data-p="' + i + '">' + ico('plus') + 'Bauen</button></div>'; }
      return h;
    },
  };
  UI.act.btype = (d) => { UI.bType = d.t; };
  UI.act.badd = (d) => {
    const c = UI.me(); let n = 0;
    if (d.p !== undefined) n = H.E.addBuild(c, UI.bType, +d.p) ? 1 : 0;
    else for (let i = 0; i < +d.n; i++) { const pid = H.E.bestBuildProv(c, UI.bType); if (pid < 0 || !H.E.addBuild(c, UI.bType, pid)) break; n++; }
    if (n) H.A.sfx('queue'); else UI.toast('Hier kann nicht gebaut werden', 'err');
  };
  UI.act.bmap = () => UI.startPick(D.BLD[UI.bType].n + ': Provinz wählen', (pid) => { const c = UI.me(); const why = H.E.canBuild(c, UI.bType, pid); if (why) UI.toast(why, 'err'); else { H.E.addBuild(c, UI.bType, pid); H.A.sfx('queue'); UI.toast(D.BLD[UI.bType].n + ' in ' + H.M.P[pid].name + ' eingeplant', 'build'); } });
  UI.act.bcancel = (d) => { UI.me().build.splice(+d.i, 1); };
  UI.act.btop = (d) => { const b = UI.me().build; const it = b.splice(+d.i, 1)[0]; b.unshift(it); };

  // ============================ PRODUKTION ============================
  P.prod = {
    t: 'Produktion', i: 'prod', tabs: [['mil', 'Rüstung'], ['yard', 'Werften'], ['res', 'Rohstoffe'], ['stock', 'Bestand']],
    r(c, tab) { return tab === 'yard' ? yards(c) : tab === 'res' ? resources(c) : tab === 'stock' ? stock(c) : lines(c); },
  };
  function resWarn(c, res) { const out = []; for (const k in res) { const i = D.RESK.indexOf(k); if (c.x.ratio && c.x.ratio[i] < 0.98) out.push((D.RES[k].s || D.RES[k].n) + ' ' + Math.round(c.x.ratio[i] * 100) + ' %'); } return out.length ? '<span class="bad sm">' + ico('warn') + ' ' + out.join(', ') + '</span>' : ''; }
  function lines(c) {
    const x = c.x, used = U.sum(c.lines, (l) => l.n), free = (x.mil || 0) - used, m = H.E.mods(c);
    let h = '<div class="card"><div class="row"><b class="g">Rüstungsfabriken</b><b class="num ' + (free > 0 ? 'warn' : '') + '">' + used + ' / ' + (x.mil || 0) + '</b></div>' + bar((x.mil ? used / x.mil : 0), free > 0 ? 'y' : 'g') + '<div class="d">Neue Linien laufen langsam an und werden mit der Zeit effizienter (bis ' + Math.round(Math.min(1, 0.5 + (m.prodCap || 0)) * 100) + ' %).</div></div>';
    if (!c.lines.length) h += '<div class="empty">Keine Fertigungslinie eingerichtet.</div>';
    for (const l of c.lines) { const d = D.EQ[l.eq];
      h += '<div class="card"><div class="row"><span class="eqi">' + ico(UI.EQIC[l.eq]) + '</span><div class="g"><div class="t">' + d.n + '</div><div class="d">Effizienz ' + Math.round(l.eff * 100) + ' % · <b class="num">' + f1(l.out || 0) + '</b> / Tag · Bestand <b class="num">' + U.fmt(Math.floor(c.stock[l.eq])) + '</b></div>' + resWarn(c, d.res) + '</div>' + step('line', 'data-eq="' + l.eq + '"', l.n, l.n <= 0, free <= 0) + '<button class="btn sm sq" data-a="lmax" data-eq="' + l.eq + '" title="Alle freien Fabriken zuweisen" ' + (free <= 0 ? 'disabled' : '') + '>' + ico('up') + '</button></div></div>'; }
    const add = D.EQK.filter((k) => H.E.eqAvail(c, k) && !c.lines.some((l) => l.eq === k));
    if (add.length) h += '<h3>Neue Fertigungslinie</h3><div class="btns">' + add.map((k) => '<button class="btn sm" data-a="lnew" data-eq="' + k + '">' + ico(UI.EQIC[k]) + D.EQ[k].n + '</button>').join('') + '</div>';
    const lock = D.EQK.filter((k) => !H.E.eqAvail(c, k)); if (lock.length) h += '<p class="dim sm">Noch nicht erforscht: ' + lock.map((k) => ico(UI.EQIC[k]) + ' ' + D.EQ[k].n).join(', ') + '</p>';
    return h;
  }
  UI.act.line = (d) => { const c = UI.me(), l = c.lines.find((z) => z.eq === d.eq); if (!l) return; H.E.lineDelta(c, l, +d.d); if (l.n <= 0) H.E.removeLine(c, l); H.A.sfx('tick'); };
  UI.act.lmax = (d) => { const c = UI.me(), l = c.lines.find((z) => z.eq === d.eq); if (l) H.E.lineDelta(c, l, 999); H.A.sfx('queue'); };
  UI.act.lnew = (d) => { const c = UI.me(); H.E.addLine(c, d.eq, 1); H.A.sfx('queue'); };
  function yards(c) {
    const x = c.x, used = U.sum(c.yards, (y) => y.n), free = (x.dock || 0) - used, m = H.E.mods(c);
    let h = '<div class="card"><div class="row"><b class="g">Werften</b><b class="num ' + (free > 0 ? 'warn' : '') + '">' + used + ' / ' + (x.dock || 0) + '</b></div>' + bar(x.dock ? used / x.dock : 0, free > 0 ? 'y' : 'g') + '<div class="d">Bis zu 10 Werften je Bauauftrag. Fertige Schiffe sammeln sich in der Reserveflotte.</div></div>';
    if (!x.dock) return h + '<div class="empty">Keine Werften vorhanden. Im Bau-Menü können an der Küste Werften errichtet werden.</div>';
    if (!c.yards.length) h += '<div class="empty">Kein Schiff im Bau.</div>';
    c.yards.forEach((y, i) => { const d = D.SHIP[y.cls]; const rate = y.n * 2.5 * (1 + (m.dockOut || 0)) * H.E.stabF(c);
      h += '<div class="card"><div class="row"><span class="eqi">' + ico(UI.SHIPIC[y.cls]) + '</span><div class="g"><div class="row sm"><b class="g">' + d.n + (y.q > 1 ? ' <span class="dim">(noch ' + y.q + ')</span>' : '') + '</b><span class="dim">' + (rate > 0 ? Math.ceil((d.cost - y.p) / rate) + ' Tage' : 'ruht') + '</span></div>' + bar(y.p / d.cost, 'b') + resWarn(c, d.res) + '</div>' + step('yard', 'data-i="' + i + '"', y.n, y.n <= 0, free <= 0 || y.n >= 10) + '</div><div class="row" style="margin-top:5px"><span class="g dim sm">Stückzahl</span>' + step('yardq', 'data-i="' + i + '"', y.q, y.q <= 1, y.q >= 20) + '<button class="btn sm sq" data-a="yarddel" data-i="' + i + '" title="Auftrag streichen">' + ico('trash') + '</button></div></div>'; });
    h += '<h3>Neuer Bauauftrag</h3><div class="btns">' + D.SHIPK.map((k) => { const d = D.SHIP[k], ok = H.E.shipAvail(c, k); return '<button class="btn sm" data-a="yardnew" data-c="' + k + '" ' + (ok && free > 0 ? '' : 'disabled') + '>' + ico(UI.SHIPIC[k]) + d.n + ' <span class="dim">' + d.cost + '</span>' + (ok ? '' : ' ' + ico('lock')) + '</button>'; }).join('') + '</div>';
    return h;
  }
  UI.act.yard = (d) => { const c = UI.me(); H.E.yardDelta(c, c.yards[+d.i], +d.d); H.A.sfx('tick'); };
  UI.act.yardq = (d) => { const y = UI.me().yards[+d.i]; y.q = U.clamp(y.q + +d.d, 1, 20); H.A.sfx('tick'); };
  UI.act.yarddel = (d) => { UI.me().yards.splice(+d.i, 1); };
  UI.act.yardnew = (d) => { const c = UI.me(); const y = H.E.addYard(c, d.c, d.c === 'bb' || d.c === 'cv' ? 8 : d.c === 'ca' ? 5 : 3); if (y && y.n) H.A.sfx('queue'); else { if (y) c.yards.pop(); UI.toast('Keine Werft frei', 'err'); } };
  function resources(c) {
    const x = c.x; if (!x.prod) return '';
    let h = '<label class="chk card"><input type="checkbox" data-c="auto" data-k="trade" ' + (c.auto.trade ? 'checked' : '') + '><span><b>Automatischer Handel</b><br><span class="dim sm">Fehlende Rohstoffe werden eingekauft. 8 Einheiten kosten eine Zivilfabrik.</span></span></label>';
    h += '<table class="t"><tr><th>Rohstoff</th><th>Förderung</th><th>Bedarf</th><th>Import</th><th>Export</th><th>Saldo</th></tr>';
    D.RESK.forEach((k, i) => { const bal = x.have[i] - x.need[i]; h += '<tr><td><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:' + D.RES[k].c + ';margin-right:5px;box-shadow:0 0 0 1px #000"></i>' + (D.RES[k].s || D.RES[k].n) + '</td><td>' + Math.round(x.prod[i]) + '</td><td>' + Math.round(x.need[i]) + '</td><td>' + (x.imp[i] > 0.5 ? '+' + Math.round(x.imp[i]) : '–') + '</td><td>' + (x.sold[i] > 0.5 ? '−' + Math.round(x.sold[i]) : '–') + '</td><td class="' + (bal < -0.5 ? 'bad' : 'good') + '"><b>' + U.sgn(Math.round(bal)) + '</b></td></tr>'; });
    h += '</table>';
    if (!c.auto.trade) { h += '<h3>Gewünschte Importe</h3>'; D.RESK.forEach((k) => { h += '<div class="row" style="padding:3px 0"><span class="g">' + D.RES[k].n + '</span>' + step('imp', 'data-k="' + k + '"', c.imp[k] || 0, !(c.imp[k] > 0), false) + '</div>'; }); h += '<p class="dim sm">Änderungen greifen beim nächsten Wochenwechsel.</p>'; }
    h += '<div class="kv card"><span>Zivilfabriken für Importe</span><span>' + (x.civOut || 0) + '</span><span>Zivilfabriken aus Exporten</span><span>' + (x.civIn || 0) + '</span><span>Treibstoffversorgung</span><span class="' + (x.fuel < 0.9 ? 'bad' : 'good') + '">' + Math.round(x.fuel * 100) + ' %</span>' + ((H.rt.block[c.tag] || 0) > 0.02 ? '<span>Seeblockade</span><span class="bad">' + Math.round(H.rt.block[c.tag] * 100) + ' %</span>' : '') + '</div>';
    const src = Object.keys(x.src || {}).sort((a, b) => x.src[b] - x.src[a]);
    if (src.length) h += '<h3>Lieferanten</h3><div class="row wrap">' + src.slice(0, 12).map((t) => '<span class="tag">' + UI.flag(t, 11) + ' ' + esc(H.W.name(t)) + ' ' + Math.round(x.src[t]) + '</span>').join('') + '</div>';
    h += '<p class="dim sm" style="margin-top:8px">Fehlen Rohstoffe, sinkt der Ausstoß der betroffenen Fabriken. Öl treibt Panzer, Flugzeuge und Schiffe an.</p>';
    return h;
  }
  UI.act.imp = (d) => { const c = UI.me(); c.imp[d.k] = Math.max(0, (c.imp[d.k] || 0) + 8 * +d.d); };
  function stock(c) {
    const G = H.G; const miss = {}; const have = H.Mi.needsOfAll(c);
    for (const id in G.U) { const u = G.U[id]; if (u.o !== c.tag) continue; const s = H.Mi.stats(u); for (const e in s.eq) miss[e] = (miss[e] || 0) + s.eq[e] * (1 - u.str); }
    let h = '<table class="t"><tr><th>Ausrüstung</th><th>Lager</th><th>pro Tag</th><th>im Feld</th><th>fehlt</th></tr>';
    for (const k of D.EQK) { const l = c.lines.find((z) => z.eq === k); const dep = k === 'fighter' ? H.N.airUsed(c, 'f') : k === 'bomber' ? H.N.airUsed(c, 'b') : k === 'strat' ? H.N.airUsed(c, 's') : Math.round(have[k] || 0);
      h += '<tr><td>' + ico(UI.EQIC[k]) + ' ' + D.EQ[k].n + '</td><td><b>' + U.fmt(Math.floor(c.stock[k] || 0)) + '</b></td><td>' + (l && l.out ? '+' + f1(l.out) : '–') + '</td><td>' + U.fmt(dep) + '</td><td class="' + (miss[k] > 1 ? 'bad' : '') + '">' + (miss[k] > 1 ? U.fmt(Math.round(miss[k])) : '–') + '</td></tr>'; }
    h += '</table><p class="dim sm">Divisionen füllen Verluste selbstständig aus dem Lager auf, solange sie versorgt sind.</p>';
    if (c.tech.atom3 || c.nukes) h += '<div class="card"><div class="row"><b class="g">' + ico('nuke') + ' Atombomben</b><b>' + c.nukes + '</b></div>' + bar((c.nukeP || 0) / 150, 'r') + '<div class="d">Abwurf: feindliche Provinz antippen und „Atomschlag“ wählen.</div></div>';
    return h;
  }

  // ============================ HEER ============================
  P.army = { t: 'Heer', i: 'army', tabs: [['arm', 'Armeen'], ['train', 'Ausbildung'], ['tpl', 'Vorlagen']], r(c, tab) { return tab === 'train' ? train(c) : tab === 'tpl' ? templates(c) : armies(c); } };
  const ORD = [['man', 'Manuell', 'Nur eigene Marschbefehle'], ['plan', 'Plan', 'Schlachtplan: Front und Angriffsziel selbst zeichnen'], ['hold', 'Halten', 'Automatisch: die ganze Front halten'], ['atk', 'Angriff', 'Automatisch: an der ganzen Front angreifen, wo man überlegen ist'], ['gar', 'Garnison', 'Küsten, Häfen und Hauptstadt sichern']];
  function armies(c) {
    const G = H.G; const by = {}; let none = 0;
    for (const id in G.U) { const u = G.U[id]; if (u.o !== c.tag) continue; if (!u.army) { none++; continue; } const b = (by[u.army] = by[u.army] || { n: 0, org: 0, str: 0 }); b.n++; b.org += u.org; b.str += u.str; }
    let h = '<p class="dim sm">Schneller geht es unten über die <b>Armee-Leiste</b>: Armee antippen, dann <b>Frontlinie</b> und <b>Angriffsziel</b> auf die Karte zeichnen und <b>Ausführen</b>. Mit <b>Plan</b> zeichnest du eine Frontlinie und ein Angriffsziel auf der Karte. Solange die Divisionen in Stellung stehen, wächst der Planungsbonus; beim Angriff wird er verbraucht. <b>Halten</b> und <b>Angriff</b> verteilen die Armee selbstständig an der ganzen Front. Eigene Marschbefehle haben drei Tage Vorrang.</p>';
    const foes = [...H.Dp.enemies(c.tag)].filter((t) => G.C[t].on); const nb = [...H.Dp.neighbors(c.tag)].filter((t) => G.C[t] && G.C[t].on && !H.Dp.friendly(c.tag, t) && foes.indexOf(t) < 0);
    for (const a of c.armies) {
      const b = by[a.id] || { n: 0, org: 0, str: 0 }; const o = a.order;
      h += '<div class="card"><div class="row"><div class="g"><div class="t">' + esc(a.n) + ' <span class="dim sm">· ' + b.n + ' Div.</span></div><div class="d">' + esc(a.gen.n) + ' ' + '★'.repeat(a.gen.skill) + ' · ' + D.GENTRAIT[a.gen.trait].n + '</div></div><div style="width:64px;display:grid;gap:2px">' + (b.n ? bar(b.org / b.n, 'g thin') + bar(b.str / b.n, 'y thin') : '') + '</div><button class="btn sm sq" data-a="asel" data-id="' + a.id + '" title="Auswählen und zeigen" ' + (b.n ? '' : 'disabled') + '>' + ico('target') + '</button></div>' +
        '<div class="seg" style="margin-top:7px;display:flex">' + ORD.map((q) => '<button style="flex:1;padding:6px 4px" data-a="aord" data-id="' + a.id + '" data-t="' + q[0] + '" title="' + q[2] + '" class="' + (o.t === q[0] ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>';
      if (o.t === 'plan') h += UI.planCard(c, a);
      if (o.t === 'hold' || o.t === 'atk') {
        h += '<div class="row wrap" style="margin-top:6px"><span class="dim sm">gegen</span><select data-c="avs" data-id="' + a.id + '"><option value="">alle Kriegsgegner</option>' + foes.map((t) => '<option value="' + t + '"' + (o.vs === t ? ' selected' : '') + '>' + esc(H.W.name(t)) + ' (Krieg)</option>').join('') + nb.map((t) => '<option value="' + t + '"' + (o.vs === t ? ' selected' : '') + '>' + esc(H.W.name(t)) + ' (Grenze sichern)</option>').join('') + '</select></div>';
        if (o.t === 'atk') h += '<div class="seg" style="margin-top:6px;display:flex">' + ['Vorsichtig', 'Ausgewogen', 'Rücksichtslos'].map((n, i) => '<button style="flex:1" data-a="aagg" data-id="' + a.id + '" data-v="' + i + '" class="' + ((o.agg === undefined ? 1 : o.agg) === i ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
      }
      h += '<div class="btns" style="margin-top:6px"><button class="btn sm" data-a="arename" data-id="' + a.id + '">Umbenennen</button><button class="btn sm" data-a="adel" data-id="' + a.id + '">Auflösen</button></div></div>';
    }
    h += '<div class="row" style="margin-top:8px"><span class="g">' + (none ? '<b>' + none + '</b> Divisionen ohne Armee' : '<span class="dim">Alle Divisionen sind Armeen zugeteilt.</span>') + '</span>' + (none ? '<button class="btn sm" data-a="asel" data-id="0">' + ico('target') + 'Auswählen</button>' : '') + '<button class="btn sm pri" data-a="anew">' + ico('plus') + 'Neue Armee</button></div>';
    return h;
  }
  UI.act.aord = (d) => {
    const a = UI.me().armies.find((z) => z.id === +d.id); if (!a) return;
    if (d.t === 'plan' && (!a.plan || !a.plan.fr.length)) { UI.planStart(a); return; }
    a.order.t = d.t; if (d.t !== 'man') for (const id in H.G.U) { const u = H.G.U[id]; if (u.army === a.id && u.o === H.G.player) u.man = 0; } H.A.sfx('order');
  };
  UI.act.aagg = (d) => { const a = UI.me().armies.find((z) => z.id === +d.id); if (a) a.order.agg = +d.v; };
  UI.chg.avs = (v, el) => { const a = UI.me().armies.find((z) => z.id === +el.dataset.id); if (a) a.order.vs = v || null; };
  UI.act.asel = (d) => { const G = H.G, ids = []; let sx = 0, sy = 0, n = 0; for (const id in G.U) { const u = G.U[id]; if (u.o === G.player && u.army === +d.id) { ids.push(u.id); const p = u.loc < H.M.NP ? H.M.P[u.loc].c : H.M.SZ[u.loc - H.M.NP].c; sx += p[0]; sy += p[1]; n++; } } if (!n) return; UI.select(ids); H.MV.centerOn(sx / n, sy / n, Math.max(H.MV.cam.z, 0.6)); if (window.innerWidth <= 760) UI.close(); };
  UI.act.anew = () => { H.Mi.newArmy(UI.me()); UI.toast('Neue Armee gebildet – Divisionen über die Auswahl zuweisen', 'army'); };
  UI.act.adel = (d) => { const c = UI.me(), G = H.G; c.armies = c.armies.filter((a) => a.id !== +d.id); for (const id in G.U) if (G.U[id].o === c.tag && G.U[id].army === +d.id) G.U[id].army = 0; };
  UI.act.arename = (d) => { const a = UI.me().armies.find((z) => z.id === +d.id); if (!a) return; UI.ask('Armee umbenennen', a.n, (n) => { a.n = n; }); };
  function tplText(t) { return D.BNK.filter((k) => t.b[k]).map((k) => ico(UI.BNIC[k]) + ' ' + t.b[k] + '× ' + D.BN[k].n).join(', '); }
  function train(c) {
    const G = H.G, x = c.x; const dep = UI.deploy !== undefined && G.P[UI.deploy] && G.P[UI.deploy].c === c.tag ? UI.deploy : H.AI.deployProv(c);
    let h = '<div class="card"><div class="grid2"><div class="stat"><b class="' + ((x.mp || 0) < 10000 ? 'bad' : '') + '">' + U.fmt(Math.max(0, x.mp || 0)) + '</b><span>Wehrfähige verfügbar</span></div><div class="stat"><b>' + c.train.length + '</b><span>in Ausbildung</span></div></div>' +
      '<div class="row wrap" style="margin-top:7px"><span class="dim sm">Aufstellungsort</span><b class="g">' + esc(H.M.P[dep].name) + '</b><button class="btn sm" data-a="tdep">' + ico('target') + 'Ändern</button></div>' +
      '<div class="row wrap" style="margin-top:5px"><span class="dim sm">Zuteilung</span><select data-c="tarmy"><option value="0">keine Armee</option>' + c.armies.map((a) => '<option value="' + a.id + '"' + (UI.trainArmy === a.id ? ' selected' : '') + '>' + esc(a.n) + '</option>').join('') + '</select></div></div>';
    h += '<h3>Division aufstellen</h3>';
    for (const t of c.tpl) {
      const s = H.Mi.tplStats(c, t); const missing = []; for (const e in s.eq) if ((c.stock[e] || 0) < s.eq[e]) missing.push(Math.ceil(s.eq[e] - (c.stock[e] || 0)) + ' ' + D.EQ[e].s);
      const noMen = (x.mp || 0) < s.men;
      h += '<div class="card"><div class="row"><span class="eqi">' + ico(UI.tplIco(t)) + '</span><div class="g"><div class="t">' + esc(t.n) + '</div><div class="d">' + tplText(t) + '</div><div class="sm dim">' + U.fmt(s.men) + ' Mann · ' + H.Mi.trainDays(c, t) + ' Tage · ' + Object.keys(s.eq).map((e) => Math.round(s.eq[e]) + ' ' + D.EQ[e].s).join(', ') + '</div>' + (noMen ? '<div class="sm bad">Zu wenige Wehrfähige</div>' : missing.length ? '<div class="sm warn">Im Lager fehlen: ' + missing.join(', ') + '</div>' : '') + '</div><div class="btns" style="flex-direction:column"><button class="btn sm pri" data-a="tadd" data-id="' + t.id + '" data-n="1" ' + (noMen ? 'disabled' : '') + '>+1</button><button class="btn sm" data-a="tadd" data-id="' + t.id + '" data-n="3" ' + (noMen ? 'disabled' : '') + '>+3</button></div></div></div>';
    }
    h += '<h3>Ausbildung</h3>';
    if (!c.train.length) h += '<div class="empty">Keine Division in Ausbildung.</div>';
    c.train.forEach((q, i) => { const t = H.W.tplById(c, q.tpl) || c.tpl[0]; h += '<div class="card"><div class="row"><div class="g"><div class="row sm"><b class="g">' + esc(t.n) + '</b><span class="' + (q.wait ? 'bad' : 'dim') + '">' + (q.wait ? 'wartet auf Ausrüstung' : 'noch ' + Math.max(1, Math.ceil(q.need - q.p)) + ' Tage') + '</span></div>' + bar(q.p / q.need, q.wait ? 'r' : 'g') + '</div><button class="btn sm sq" data-a="tcancel" data-i="' + i + '">' + ico('x') + '</button></div></div>'; });
    return h;
  }
  UI.act.tdep = () => UI.startPick('Aufstellungsort wählen', (pid) => { const c = UI.me(); if (H.G.P[pid].c !== c.tag || H.G.P[pid].o !== c.tag) UI.toast('Nur in eigenen Provinzen', 'err'); else UI.deploy = pid; });
  UI.chg.tarmy = (v) => { UI.trainArmy = +v; };
  UI.act.tadd = (d) => { const c = UI.me(), t = H.W.tplById(c, +d.id); const dep = UI.deploy !== undefined && H.G.P[UI.deploy].c === c.tag ? UI.deploy : H.AI.deployProv(c); let n = 0; for (let i = 0; i < +d.n; i++) { const e = H.Mi.queueTrain(c, t, dep, UI.trainArmy || 0); if (e) { if (!n) UI.toast(e, 'err'); break; } n++; } if (n) H.A.sfx('queue'); };
  UI.act.tcancel = (d) => { const c = UI.me(); c.train.splice(+d.i, 1); H.E.recalcAll(); };
  function templates(c) {
    const sel = H.W.tplById(c, UI.tplSel) || c.tpl[0]; UI.tplSel = sel.id; const G = H.G;
    const used = {}; for (const id in G.U) if (G.U[id].o === c.tag) used[G.U[id].tpl] = (used[G.U[id].tpl] || 0) + 1;
    let h = '<div class="btns">' + c.tpl.map((t) => '<button class="btn sm' + (t.id === sel.id ? ' on' : '') + '" data-a="tplsel" data-id="' + t.id + '">' + ico(UI.tplIco(t)) + esc(t.n) + (used[t.id] ? ' <span class="dim">' + used[t.id] + '</span>' : '') + '</button>').join('') + '<button class="btn sm pri" data-a="tplnew">' + ico('plus') + 'Kopie</button></div>';
    const s = H.Mi.tplStats(c, sel); let tot = 0; for (const k in sel.b) tot += sel.b[k];
    h += '<div class="card sel"><div class="row"><div class="g"><div class="t" style="font:600 16px var(--serif)">' + esc(sel.n) + '</div><div class="d">' + tot + ' / ' + D.MAXBN + ' Bataillone' + (used[sel.id] ? ' · ' + used[sel.id] + ' Divisionen im Feld (werden mit umgerüstet)' : '') + '</div></div><button class="btn sm" data-a="tplname">Name</button>' + (!used[sel.id] && c.tpl.length > 1 && !c.train.some((q) => q.tpl === sel.id) ? '<button class="btn sm sq" data-a="tpldel">' + ico('trash') + '</button>' : '') + '</div>';
    for (const k of D.BNK) { const b = D.BN[k]; const ok = !b.tech || c.tech[b.tech]; h += '<div class="row" style="padding:4px 0;border-top:1px solid rgba(255,255,255,.06)"><span class="eqi sm">' + ico(UI.BNIC[k]) + '</span><div class="g' + (ok ? '' : ' dim') + '"><b>' + b.n + '</b>' + (ok ? '' : ' ' + ico('lock')) + '<div class="d">' + b.men + ' Mann · ' + Object.keys(b.eq).map((e) => b.eq[e] + ' ' + D.EQ[e].s).join(', ') + '</div></div>' + step('tplbn', 'data-k="' + k + '"', sel.b[k] || 0, !(sel.b[k] > 0), !ok || tot >= D.MAXBN) + '</div>'; }
    h += '</div><div class="grid3">' + [['Angriff (weich)', f1(s.sa)], ['Angriff (hart)', f1(s.ha)], ['Verteidigung', f1(s.df)], ['Durchbruch', f1(s.bk)], ['Organisation', f1(s.org)], ['Stärke', f1(s.hp)], ['Tempo', f1(s.spd) + ' km/h'], ['Frontbreite', s.w], ['Panzerung', f1(s.arm)], ['Durchschlag', f1(s.ap)], ['Soldaten', U.fmt(s.men)], ['Kosten', Math.round(H.Mi.tplCost(c, sel))]].map((e) => '<div class="stat"><b>' + e[1] + '</b><span>' + e[0] + '</span></div>').join('') + '</div>';
    h += '<p class="dim sm" style="margin-top:8px">Infanterie hält die Linie, Artillerie bricht sie auf, Panzer stoßen durch. Die Frontbreite begrenzt, wie viele Divisionen gleichzeitig kämpfen (80 je Angriffsrichtung).</p>';
    return h;
  }
  UI.act.tplsel = (d) => { UI.tplSel = +d.id; };
  UI.act.tplnew = () => { const c = UI.me(), s = H.W.tplById(c, UI.tplSel) || c.tpl[0]; const t = { id: c.tid++, key: 'c' + c.tid, n: s.n + ' (neu)', b: Object.assign({}, s.b), ic: s.ic }; c.tpl.push(t); UI.tplSel = t.id; };
  UI.act.tplname = () => { const c = UI.me(), s = H.W.tplById(c, UI.tplSel); UI.ask('Vorlage umbenennen', s.n, (n) => { s.n = n; }); };
  UI.act.tpldel = () => { const c = UI.me(); c.tpl = c.tpl.filter((t) => t.id !== UI.tplSel); UI.tplSel = c.tpl[0].id; };
  UI.act.tplbn = (d) => { const c = UI.me(), s = H.W.tplById(c, UI.tplSel); let tot = 0; for (const k in s.b) tot += s.b[k]; const v = (s.b[d.k] || 0) + +d.d; if (v < 0 || (+d.d > 0 && tot >= D.MAXBN) || (tot + +d.d) < 1) return; s.b[d.k] = v; if (!v) delete s.b[d.k]; delete H.rt.ds[c.tag]; H.A.sfx('tick'); };

  // ============================ LUFTWAFFE ============================
  const AK = [['f', 'fighter', 'Jäger'], ['b', 'bomber', 'Bomber'], ['s', 'strat', 'Fernbomber']];
  P.air = {
    t: 'Luftwaffe', i: 'air',
    r(c) {
      const G = H.G, M = H.M, rt = H.rt;
      let h = '<div class="card"><div class="grid3">' + AK.map((k) => '<div class="stat">' + ico(UI.EQIC[k[1]]) + '<b>' + U.fmt(Math.floor(c.stock[k[1]])) + '</b><span>' + k[2] + ' (' + H.N.airFree(c, k[0]) + ' frei)</span></div>').join('') + '</div></div>' +
        '<label class="chk card"><input type="checkbox" data-c="auto" data-k="air" ' + (c.auto.air ? 'checked' : '') + '><span><b>Automatische Einsatzplanung</b><br><span class="dim sm">Der Stab verteilt die Geschwader auf Fronten und Heimatverteidigung.</span></span></label>' +
        '<p class="dim sm">Jäger erringen die Luftherrschaft (bis ±20 % im Bodenkampf), Bomber unterstützen Gefechte, Fernbomber zerstören feindliche Industrie. Flugplätze: 200 Flugzeuge je Stufe in der Region, 80 aus Nachbarregionen.</p>';
      const regs = Object.keys(M.regP).map((r) => ({ r, cap: H.N.airCap(c, r), a: c.air[r], fight: rt.casN[r] || 0 })).filter((e) => e.cap > 0 || e.a);
      regs.sort((a, b) => (b.fight - a.fight) || ((b.a ? 1 : 0) - (a.a ? 1 : 0)) || M.regions[a.r].localeCompare(M.regions[b.r], 'de'));
      for (const e of regs) {
        const a = e.a || { f: 0, b: 0, s: 0 }; const used = a.f + a.b + a.s; const sup = rt.airSup[e.r] && rt.airSup[e.r][c.tag];
        let foe = 0; for (const t in G.C) if (H.Dp.atWar(c.tag, t) && G.C[t].air[e.r]) foe += G.C[t].air[e.r].f + G.C[t].air[e.r].b + G.C[t].air[e.r].s;
        const st = sup === undefined || !H.Dp.inWar(c.tag) ? '' : sup > 0.5 ? '<span class="tag good">Luftherrschaft</span>' : sup > 0.1 ? '<span class="tag good">Überlegenheit</span>' : sup > -0.1 ? '<span class="tag warn">umkämpft</span>' : '<span class="tag war">unterlegen</span>';
        h += '<div class="card"><div class="row"><div class="g"><div class="t">' + esc(M.regions[e.r]) + ' ' + st + (e.fight ? ' <span class="tag war">' + e.fight + ' Gefechte</span>' : '') + '</div><div class="d">Plätze ' + Math.round(used) + ' / ' + e.cap + (foe > 5 ? ' · <span class="bad">Feind: ca. ' + U.fmt(Math.round(foe / 10) * 10) + '</span>' : '') + '</div></div></div>';
        if (c.auto.air) h += '<div class="row wrap sm" style="margin-top:4px">' + AK.filter((k) => a[k[0]] >= 1).map((k) => '<span class="tag">' + Math.round(a[k[0]]) + ' ' + k[2] + '</span>').join('') + '</div>';
        else h += AK.map((k) => (c.stock[k[1]] >= 1 || a[k[0]] ? '<div class="row" style="margin-top:4px"><span class="g sm">' + k[2] + '</span>' + step('air', 'data-r="' + e.r + '" data-k="' + k[0] + '"', Math.round(a[k[0]]), a[k[0]] < 1, H.N.airFree(c, k[0]) < 1 || used >= e.cap) + '</div>' : '')).join('');
        h += '</div>';
      }
      if (!regs.length) h += '<div class="empty">Kein Flugplatz in Reichweite.</div>';
      return h;
    },
  };
  UI.act.air = (d) => { H.N.assign(UI.me(), d.r, d.k, 50 * +d.d); H.A.sfx('tick'); };

  // ============================ MARINE ============================
  P.navy = {
    t: 'Marine', i: 'navy',
    r(c) {
      const G = H.G, M = H.M; const fl = G.F.filter((f) => f.o === c.tag); const blk = H.rt.block[c.tag] || 0;
      const tot = {}; for (const f of fl) for (const s of f.ships) tot[s.c] = (tot[s.c] || 0) + 1;
      let h = '<div class="card"><div class="row wrap">' + (D.SHIPK.filter((k) => tot[k]).map((k) => '<span class="tag">' + ico(UI.SHIPIC[k]) + tot[k] + ' ' + D.SHIP[k].n + '</span>').join('') || '<span class="dim">Keine Kriegsschiffe.</span>') + '</div>' + (H.Dp.inWar(c.tag) ? '<div class="row" style="margin-top:6px"><span class="g dim sm">Feindliche Seeblockade</span><b class="' + (blk > 0.2 ? 'bad' : 'good') + '">' + Math.round(blk * 100) + ' %</b></div>' : '') + '</div>' +
        '<label class="chk card"><input type="checkbox" data-c="auto" data-k="navy" ' + (c.auto.navy ? 'checked' : '') + '><span><b>Flottenführung durch die Admiralität</b><br><span class="dim sm">Flotten patrouillieren im Krieg selbstständig, U-Boote jagen Handelsschiffe.</span></span></label>' +
        '<p class="dim sm">Seeherrschaft sichert Truppentransporte und Landungen. Wer die Küsten des Gegners beherrscht, schnürt dessen Handel und Nachschub ab.</p>';
      for (const f of fl) {
        const n = H.N.count(f); const hp = U.sum(f.ships, (s) => s.hp) / Math.max(1, f.ships.length); const port = H.N.inPort(f);
        const others = fl.filter((g) => g !== f && g.z === f.z && H.N.inPort(g) === port);
        h += '<div class="card' + (UI.fleet === f.id ? ' sel' : '') + '"><div class="row"><div class="g"><div class="t">' + esc(f.n) + '</div><div class="d">' + (port ? 'Im Hafen ' + esc(M.P[f.base].name) : esc(M.SZ[f.z].name)) + (f.path.length ? ' → ' + esc(M.SZ[f.path[f.path.length - 1]].name) + ' (' + f.path.length + ' Tage)' : '') + '</div></div><div style="width:60px">' + bar(hp, hp < 0.6 ? 'r' : 'g') + '</div><button class="btn sm sq" data-a="fsel" data-id="' + f.id + '" title="Auswählen und zeigen">' + ico('target') + '</button></div>' +
          '<div class="row wrap sm" style="margin:5px 0">' + D.SHIPK.filter((k) => n[k]).map((k) => '<span class="tag">' + ico(UI.SHIPIC[k]) + n[k] + ' ' + D.SHIP[k].n + '</span>').join('') + '</div>' +
          '<div class="row wrap"><div class="seg">' + [['port', 'Hafen'], ['patrol', 'Patrouille'], ['raid', 'Handelskrieg']].map((m) => '<button data-a="fmis" data-f="' + f.id + '" data-m="' + m[0] + '" class="' + (f.mis === m[0] ? 'on' : '') + '">' + m[1] + '</button>').join('') + '</div>' +
          '<button class="btn sm" data-a="fmove" data-id="' + f.id + '">' + ico('target') + 'Verlegen</button>' + (f.ships.length > 1 ? '<button class="btn sm" data-a="fsplit" data-id="' + f.id + '">Teilen</button>' : '') + (others.length ? '<button class="btn sm" data-a="fmerge" data-id="' + f.id + '" data-o="' + others[0].id + '">+ ' + esc(others[0].n) + '</button>' : '') + '</div></div>';
      }
      return h;
    },
  };
  const fleetBy = (id) => H.G.F.find((f) => f.id === +id);
  UI.act.fsel = (d) => { const f = fleetBy(d.id); if (!f) return; UI.sel.clear(); UI.fleet = f.id; UI.renderSel(); const p = H.N.inPort(f) ? H.M.P[f.base].s : H.M.SZ[f.z].c; H.MV.centerOn(p[0], p[1], Math.max(H.MV.cam.z, 0.5)); if (window.innerWidth <= 760) UI.close(); };
  UI.act.fmove = (d) => { const f = fleetBy(d.id); if (!f) return; UI.startPick(f.n + ': Seezone wählen', (z) => { if (H.N.order(f, z, f.mis === 'port' ? 'patrol' : f.mis)) { f.auto = false; H.A.sfx('order'); UI.toast(f.n + ' läuft aus: ' + H.M.SZ[z].name, 'navy'); } else UI.toast('Kein Seeweg dorthin', 'err'); }, { sea: true }); };
  UI.act.fsplit = (d) => { const f = fleetBy(d.id); if (f) H.N.split(f); };
  UI.act.fmerge = (d) => { const a = fleetBy(d.id), b = fleetBy(d.o); if (a && b) H.N.merge(a, b); };

  // ============================ MENÜ ============================
  P.sys = {
    t: 'Menü', i: 'menu', tabs: [['game', 'Spiel'], ['set', 'Einstellungen'], ['help', 'Handbuch']],
    r(c, tab) {
      if (tab === 'set') return settings();
      if (tab === 'help') return UI.helpHtml();
      let h = '<h3>Spielstände</h3>';
      for (const s of H.S.slots()) { const m = s.meta; h += '<div class="card"><div class="row"><div class="g"><div class="t">' + (s.k === 'auto' ? 'Automatisch' : 'Platz ' + s.k) + '</div><div class="d">' + (m ? esc(m.name) + ' · ' + esc(m.date) + ' · ' + new Date(m.t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'leer') + '</div></div>' + (s.k !== 'auto' ? '<button class="btn sm pri" data-a="save" data-k="' + s.k + '">' + ico('save') + 'Speichern</button>' : '') + (m ? '<button class="btn sm" data-a="load" data-k="' + s.k + '">Laden</button>' : '') + '</div></div>'; }
      h += '<div class="btns" style="margin-top:6px"><button class="btn" data-a="export">' + (window.self !== window.top ? 'Spielstand kopieren' : 'Als Datei sichern') + '</button><button class="btn" data-a="import">Datei laden</button><button class="btn" data-a="paste">Text einfügen</button></div>';
      h += '<h3>Partie</h3><div class="kv card"><span>Nation</span><span>' + esc(c.name) + '</span><span>Schwierigkeit</span><span>' + ['Leicht', 'Normal', 'Schwer'][H.G.opts.diff] + '</span><span>KI-Verhalten</span><span>' + (H.G.opts.hist ? 'Historisch' : 'Frei') + '</span></div>';
      h += '<div class="btns"><button class="btn" data-a="tut">Einführung wiederholen</button><button class="btn red" data-a="quit">Zum Hauptmenü</button></div>';
      return h;
    },
  };
  function settings() {
    return '<div class="card"><div class="row">' + ico('music') + '<b class="g">Musik</b><span class="num dim">' + Math.round(UI.cfg.mus * 100) + ' %</span></div><input type="range" min="0" max="100" value="' + Math.round(UI.cfg.mus * 100) + '" data-c="vol" data-k="mus"></div>' +
      '<div class="card"><div class="row">' + ico('sound') + '<b class="g">Effekte</b><span class="num dim">' + Math.round(UI.cfg.sfx * 100) + ' %</span></div><input type="range" min="0" max="100" value="' + Math.round(UI.cfg.sfx * 100) + '" data-c="vol" data-k="sfx"></div>' +
      '<label class="chk card"><input type="checkbox" data-c="cfg" data-k="autosave" ' + (UI.cfg.autosave ? 'checked' : '') + '><span><b>Automatisch speichern</b><br><span class="dim sm">Alle drei Spielmonate in den Platz „Automatisch“.</span></span></label>' +
      '<p class="dim sm">Tastatur: Leertaste = Pause · + / − = Tempo · 1–5 = Tempo direkt · Esc = Schließen · Pos1 = Hauptstadt · Pfeiltasten = Karte bewegen.</p>';
  }
  UI.chg.vol = (v, el) => { UI.cfg[el.dataset.k] = +v / 100; H.A.setVol(el.dataset.k, +v / 100); UI.saveCfg(); if (el.dataset.k === 'sfx') H.A.sfx('click'); };
  UI.chg.cfg = (v, el) => { UI.cfg[el.dataset.k] = el.checked; UI.saveCfg(); };
  UI.act.save = (d) => { H.S.save(d.k).then((ok) => { if (ok) { UI.toast('Gespeichert', 'save'); UI._last = null; UI.refresh(true); } else UI.toast('Speichern nicht möglich (Speicher voll oder gesperrt)', 'err'); }); };
  UI.act.load = (d) => UI.confirm('Spielstand laden', 'Der aktuelle Spielstand geht verloren, wenn er nicht gespeichert ist.', 'Laden', () => H.loadGame(d.k));
  UI.act.export = () => {
    const framed = window.self !== window.top;
    H.S.pack(H.S.serialize()).then((data) => {
      if (framed && navigator.clipboard) { navigator.clipboard.writeText(data).then(() => UI.toast('Spielstand in die Zwischenablage kopiert', 'save'), () => UI.toast('Kopieren nicht möglich', 'err')); return; }
      try { const blob = new Blob([data], { type: 'text/plain' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'hearts-of-copper-' + H.G.player + '-' + U.dateOf(H.G.hour).toISOString().slice(0, 10) + '.hoc'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); } catch (e) { UI.toast('Export nicht möglich', 'err'); }
    });
  };
  UI.act.paste = () => UI.ask('Spielstand einfügen', '', (txt) => { H.loadString(txt).catch(() => UI.toast('Kein gültiger Spielstand', 'err')); }, 100000);
  UI.act.import = () => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.hoc,.json,.txt,text/plain,application/json'; inp.onchange = () => { const f = inp.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { H.loadString(String(r.result)).catch(() => UI.toast('Diese Datei ist kein gültiger Spielstand', 'err')); }; r.readAsText(f); }; inp.click(); };
  UI.act.quit = () => UI.confirm('Zum Hauptmenü', 'Nicht gespeicherter Fortschritt geht verloren.', 'Beenden', () => H.toMenu(), true);
  UI.act.tomenu = () => { UI.closeModal(); H.toMenu(); };
  UI.act.tut = () => { UI.close(); H.startCoach(true); };

  UI.helpHtml = function () {
    const s = (t, x) => '<h3>' + t + '</h3><p class="sm">' + x + '</p>';
    return s('Ziel', 'Führen Sie Ihr Land durch die Jahre 1936 bis 1950. Bauen Sie Industrie und Armee auf, schmieden Sie Bündnisse und entscheiden Sie selbst, ob Sie der Geschichte folgen oder sie umschreiben.') +
      s('Zeit', 'Das Spiel läuft in Echtzeit mit fünf Geschwindigkeiten und kann jederzeit pausiert werden. Befehle sind auch in der Pause möglich.') +
      s('Karte', 'Ziehen verschiebt, Mausrad oder zwei Finger zoomen. Ein Tipp auf eine Provinz zeigt ihre Daten. Über den Ebenen-Knopf wechseln Sie die Kartenansicht.') +
      s('Divisionen befehligen', 'Tippen Sie auf einen eigenen Truppenmarker, um ihn auszuwählen. Am Handy genügt danach ein Tipp auf das Ziel, am PC ein Rechtsklick. Ist das Ziel feindlich besetzt, wird angegriffen. Langes Drücken (Handy) oder Umschalt-Klick (PC) fügt Marker zur Auswahl hinzu.') +
      s('Armeen und Schlachtpläne', 'Unten auf der Karte stehen Ihre Armeen als Karten. Antippen wählt eine Armee aus; in der Leiste darüber zeichnen Sie mit „Frontlinie“ die Front und mit „Angriffsziel“ die Stoßrichtung. Solange die Divisionen in Stellung stehen, wächst der Planungsbonus. „Ausführen“ startet den Angriff. Im Menü „Heer“ gibt es zusätzlich Daueraufträge: Front halten, Angreifen oder Garnison.') +
      s('Gefechte', 'Verteidiger sind im Vorteil, besonders in Gebirge, Wald, Städten und Festungen. Greifen Sie mit Überzahl, aus mehreren Richtungen und mit Artillerie oder Panzern an. Eingekesselte Divisionen ohne Rückzugsweg werden vernichtet.') +
      s('Nachschub', 'Jede Provinz versorgt nur eine begrenzte Zahl von Divisionen – in Wüsten und Gebirgen besonders wenige. Abgeschnittene Truppen verlieren rasch an Kraft.') +
      s('Wirtschaft', 'Zivilfabriken bauen Gebäude, Rüstungsfabriken fertigen Ausrüstung, Werften bauen Schiffe. Fehlende Rohstoffe bremsen die Produktion und lassen sich über den Handel einkaufen.') +
      s('Politik', 'Politische Macht bezahlt Gesetze, Berater, Entscheidungen und diplomatische Schritte. Der Nationale Fokus setzt die großen Linien Ihrer Politik.') +
      s('Krieg und Frieden', 'Für eine Kriegserklärung brauchen Sie ein Kriegsziel – aus einem Fokus oder durch Rechtfertigung. Ein Land kapituliert, wenn es zu viele seiner wichtigen Städte verliert. Die stärkste Siegermacht entscheidet über sein Schicksal.') +
      s('Automatik', 'Unter Politik → Automatik können Sie Bau, Produktion, Forschung und mehr an Ihren Stab abgeben.');
  };
})();
