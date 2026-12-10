/* Hearts of Copper – Panels: Politik, Forschung, Fokus, Diplomatie */
(function () {
  'use strict';
  const H = window.HOC, D = H.D, U = H.U, UI = H.UI;
  const esc = U.esc, ico = UI.ico, bar = UI.bar;
  const P = UI.P;
  const pct = (v) => Math.round(v * 100) + ' %';
  const IDK = ['dem', 'fas', 'com', 'neu'];

  // ============================ POLITIK ============================
  P.pol = {
    t: 'Politik', i: 'pol', tabs: [['ov', 'Lage'], ['law', 'Gesetze & Berater'], ['dec', 'Entscheidungen'], ['auto', 'Automatik']],
    r(c, tab) {
      const G = H.G, m = H.E.mods(c), war = H.Dp.inWar(c.tag);
      if (tab === 'law') return laws(c) + advisors(c);
      if (tab === 'dec') return decisions(c);
      if (tab === 'auto') return autos(c);
      const f = c.fac && G.fac[c.fac];
      let h = '<div class="card"><div class="row">' + UI.flag(c.tag, 34) + '<div class="g"><div class="t" style="font:600 17px var(--serif)">' + esc(c.name) + '</div><div class="d">' + esc(c.leader) + ' · <span style="color:' + D.IDEO[c.ideo].c + '">' + D.IDEO[c.ideo].n + '</span></div></div></div>' +
        '<div class="row wrap sm" style="margin-top:6px">' + (f ? '<span class="tag ally">' + esc(f.n) + (f.leader === c.tag ? ' (Führung)' : '') + '</span>' : '<span class="tag">Kein Bündnis</span>') + (c.lord ? '<span class="tag warn">Vasall von ' + esc(H.W.name(c.lord)) + '</span>' : '') + (war ? '<span class="tag war">Im Krieg</span>' : '<span class="tag good">Frieden</span>') + '</div></div>';
      h += '<div class="grid2"><div class="card"><div class="row"><span class="g dim sm">Stabilität</span><b class="num">' + pct(c.stab) + '</b></div>' + bar(c.stab, c.stab < 0.35 ? 'r' : 'g') + '<div class="d">Wirkt auf Produktion, Bau und politische Macht.</div></div>' +
        '<div class="card"><div class="row"><span class="g dim sm">Kriegsunterstützung</span><b class="num">' + pct(c.ws) + '</b></div>' + bar(c.ws, 'y') + '<div class="d">Bestimmt Durchhaltewillen und erlaubte Gesetze.</div></div></div>';
      h += '<div class="kv card"><span>Politische Macht</span><span>' + Math.floor(c.pp) + ' <span class="dim">(+' + (2 * (1 + (m.ppGain || 0)) * (0.7 + 0.6 * c.stab)).toFixed(1).replace('.', ',') + ' / Tag)</span></span><span>Bevölkerung im Kernland</span><span>' + U.fmt(c.popTotal * 1000) + '</span><span>Wehrfähige (verfügbar)</span><span>' + U.fmt(Math.max(0, c.x.mp || 0)) + '</span><span>Gefallene und Verwundete</span><span>' + U.fmt(c.cas) + '</span>' +
        (war ? '<span>Verlorenes Gebiet</span><span class="' + (H.Dp.lostFrac(c.tag) > 0.2 ? 'bad' : '') + '">' + pct(H.Dp.lostFrac(c.tag)) + ' <span class="dim">(Kapitulation ab ' + pct(H.Dp.capLimit(c.tag)) + ')</span></span>' : '') + '</div>';
      h += '<h3>Parteien</h3><div class="stack">' + IDK.map((k) => '<i style="width:' + c.pop[k].toFixed(1) + '%;background:' + D.IDEO[k].c + '" title="' + D.IDEO[k].n + '"></i>').join('') + '</div><div class="row wrap sm" style="margin-top:5px">' + IDK.map((k) => '<span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:' + D.IDEO[k].c + ';margin-right:4px"></i>' + D.IDEO[k].n + ' ' + Math.round(c.pop[k]) + ' %</span>').join('') + '</div>';
      h += '<h3>Nationale Eigenheiten</h3>';
      if (!c.spirits.length) h += '<div class="empty">Keine besonderen Eigenheiten.</div>';
      for (const s of c.spirits) { const d = D.SPIRIT[s]; if (!d) continue; h += '<div class="card"><div class="t">' + esc(d.n) + (c.spT[s] ? ' <span class="tag warn">bis ' + U.dateStr(c.spT[s], true) + '</span>' : '') + '</div><div class="d">' + esc(d.d) + '</div><div class="sm" style="margin-top:3px">' + UI.modText(d.m) + '</div></div>'; }
      if (c.xm) { const t = UI.modText(c.xm); if (t) h += '<div class="card"><div class="t">Errungenschaften</div><div class="sm" style="margin-top:3px">' + t + '</div></div>'; }
      return h;
    },
  };
  function laws(c) {
    let h = '<p class="dim sm">Jede Gesetzesänderung kostet ' + D.LAWCOST + ' politische Macht.</p>';
    for (const cat of ['con', 'eco', 'trade']) {
      const L = D.LAWS[cat]; h += '<h3>' + L.n + '</h3>';
      L.o.forEach((o, i) => {
        const cur = c.laws[cat] === i; const why = cur ? null : H.Po.lawAvail(c, cat, i);
        h += '<div class="card' + (cur ? ' sel' : why ? ' off' : '') + '"><div class="row"><div class="g"><div class="t">' + esc(o.n) + (cur ? ' <span class="tag cop">in Kraft</span>' : '') + '</div><div class="d">' + esc(o.d) + '</div>' + (why && !cur ? '<div class="sm warn">' + esc(why) + '</div>' : '') + '</div>' + (cur ? '' : '<button class="btn sm pri" data-a="law" data-c="' + cat + '" data-i="' + i + '" ' + (why ? 'disabled' : '') + '>Erlassen</button>') + '</div></div>';
      });
    }
    return h;
  }
  function advisors(c) {
    let h = '<h3>Berater</h3><p class="dim sm">Je Bereich ein Berater, Ernennung kostet ' + D.ADVCOST + ' politische Macht.</p>';
    for (const s in D.ADVSLOT) {
      h += '<div class="card"><div class="t cop">' + D.ADVSLOT[s] + '</div>';
      for (const id in D.ADV) { const a = D.ADV[id]; if (a.slot !== s) continue; const cur = c.adv[s] === id; const why = H.Po.hireAvail(c, id);
        h += '<div class="row" style="padding:5px 0;border-top:1px solid rgba(255,255,255,.06)"><div class="g"><div class="t sm">' + esc(a.n) + (cur ? ' <span class="tag cop">im Amt</span>' : '') + '</div><div class="d">' + esc(a.d) + '</div></div>' + (cur ? '' : '<button class="btn sm" data-a="hire" data-id="' + id + '" ' + (why ? 'disabled' : '') + '>Ernennen</button>') + '</div>'; }
      h += '</div>';
    }
    return h;
  }
  function decisions(c) {
    let h = '<p class="dim sm">Einmalige oder wiederholbare Maßnahmen gegen politische Macht.</p>';
    for (const id in D.DECISION) {
      const d = D.DECISION[id]; if (d.only && d.only !== c.tag) continue;
      const why = H.Po.decisionAvail(c, id); if (d.once && c.dec[id]) continue;
      if (id.indexOf('flip') === 0 && why && why.indexOf('Macht') < 0) continue;
      h += '<div class="card' + (why ? ' off' : '') + '"><div class="row"><div class="g"><div class="t">' + esc(d.n) + '</div><div class="d">' + esc(d.d) + '</div>' + (why ? '<div class="sm warn">' + esc(why) + '</div>' : '') + '</div><button class="btn sm pri" data-a="decide" data-id="' + id + '" ' + (why ? 'disabled' : '') + '>' + d.cost + ' ' + ico('pp') + '</button></div></div>';
    }
    return h;
  }
  const AUTO = [['build', 'Bau', 'Die Bauschlange wird automatisch gefüllt.'], ['prod', 'Rüstungsproduktion', 'Fabriken werden automatisch auf Ausrüstung und Schiffe verteilt.'], ['research', 'Forschung', 'Freie Forschungsplätze werden automatisch belegt.'], ['focus', 'Nationaler Fokus', 'Der nächste Fokus wird automatisch gewählt.'], ['politics', 'Gesetze & Berater', 'Gesetze, Berater und Entscheidungen werden automatisch gewählt.'], ['recruit', 'Aufstellung neuer Divisionen', 'Neue Divisionen werden automatisch ausgebildet.'], ['trade', 'Rohstoffhandel', 'Fehlende Rohstoffe werden automatisch importiert.'], ['air', 'Luftwaffe', 'Flugzeuge werden automatisch auf die Fronten verteilt.'], ['navy', 'Marine', 'Flotten patrouillieren selbstständig.']];
  function autos(c) {
    return '<p class="dim sm">Geben Sie Aufgaben an Ihren Stab ab – so können Sie sich auf das konzentrieren, was Ihnen Spaß macht. Jederzeit änderbar.</p>' +
      AUTO.map((a) => '<label class="chk card"><input type="checkbox" data-c="auto" data-k="' + a[0] + '" ' + (c.auto[a[0]] ? 'checked' : '') + '><span><b>' + a[1] + '</b><br><span class="dim sm">' + a[2] + '</span></span></label>').join('') +
      '<div class="btns" style="margin-top:8px"><button class="btn" data-a="autoall" data-v="1">Alles automatisch</button><button class="btn" data-a="autoall" data-v="0">Alles selbst steuern</button></div>';
  }
  UI.act.law = (d) => { if (H.Po.setLaw(UI.me(), d.c, +d.i)) H.A.sfx('stamp'); };
  UI.act.hire = (d) => { if (H.Po.hire(UI.me(), d.id)) H.A.sfx('stamp'); };
  UI.act.decide = (d) => { if (H.Po.decide(UI.me(), d.id)) { H.A.sfx('stamp'); UI.toast(D.DECISION[d.id].n + ' beschlossen', 'focus'); } };
  UI.chg.auto = (v, el) => { const c = UI.me(); c.auto[el.dataset.k] = el.checked; if (el.dataset.k === 'navy') for (const f of H.G.F) if (f.o === c.tag) f.auto = el.checked; };
  UI.act.autoall = (d) => { const c = UI.me(); for (const a of AUTO) c.auto[a[0]] = d.v === '1'; for (const f of H.G.F) if (f.o === c.tag) f.auto = d.v === '1'; };

  // ============================ FORSCHUNG ============================
  // Vollbild wie in HoI4: Reiter je Abteilung, Jahre als Zeilen, Linien je Waffengattung, jedes Feld mit Symbol
  const LW = 172, NW = 156, RH = 64, NH = 48, YW = 46, LH = 26;
  const CATIC = { inf: 'w_inf', sup: 't_supply', pz: 'w_tank', art: 'w_art', ldoc: 't_blitz', nav: 's_bb', ndoc: 'port', air: 'w_fighter', adoc: 't_airsup', ele: 't_radar', ind: 'prod' };
  const laneX = (l) => YW + l * LW;
  const techState = (c, t) => {
    if (c.tech[t.id]) return 'done';
    if (c.research.some((r) => r.id === t.id)) return 'run';
    if (H.E.techAvail(c, t)) return t.y > U.yearFrac(H.G.hour) + 0.05 ? 'av early' : 'av';
    if (t.ex && !t.req.some((r) => !c.tech[r])) return 'xl';
    return 'lock';
  };
  const techWhy = (c, t) => {
    const miss = t.req.filter((r) => !c.tech[r]);
    if (miss.length) return 'Benötigt: ' + miss.map((r) => D.TECH[r].n + (D.TECH[r].cat !== t.cat ? ' (' + D.TECHCAT[D.TECH[r].cat] + ')' : '')).join(', ');
    if (t.ex) { for (const id in c.tech) { const o = D.TECH[id]; if (o && o.ex === t.ex && o.id !== t.id) return 'Anderer Weg gewählt: ' + o.n; } for (const r of c.research) { const o = D.TECH[r.id]; if (o.ex === t.ex && o.id !== t.id) return 'Anderer Weg wird erforscht: ' + o.n; } }
    return '';
  };
  function techTree(c, tab) {
    const lanes = D.TECHLANE[tab] || [''];
    const list = D.TECHK.map((id) => D.TECH[id]).filter((t) => t.cat === tab);
    let maxRow = 0; for (const t of list) maxRow = Math.max(maxRow, D.techRow(t));
    const W = YW + lanes.length * LW + 8, Hh = (maxRow + 1) * RH + 12;
    const yr = U.yearFrac(H.G.hour), nowRow = Math.max(0, Math.min(maxRow + 1, yr - D.TECHY0));
    const pos = (t) => [laneX(t.l) + (LW - NW) / 2, 8 + D.techRow(t) * RH];
    let h = '<div id="ftree" class="ttree" data-k="tech:' + tab + '"><div class="tlanes" style="width:' + W + 'px">';
    lanes.forEach((n, i) => { h += '<span style="left:' + laneX(i) + 'px;width:' + LW + 'px">' + esc(n) + '</span>'; });
    h += '</div><div class="tcanvas" style="width:' + W + 'px;height:' + Hh + 'px">';
    // Jahreszeilen
    for (let r = 0; r <= maxRow; r++) h += '<div class="tyear' + (r % 2 ? ' odd' : '') + '" style="top:' + (2 + r * RH) + 'px;height:' + RH + 'px"><span>' + (r === 0 ? 'früher' : D.TECHY0 + r) + '</span></div>';
    h += '<div class="tnow" style="top:' + (2 + nowRow * RH) + 'px" title="Heute"></div>';
    // Verbindungen: gerade in derselben Linie, sonst über die Gasse zwischen den Linien
    let svg = '<svg width="' + W + '" height="' + Hh + '">';
    const byLane = {}; for (const t of list) (byLane[t.l] = byLane[t.l] || []).push(D.techRow(t));
    for (const t of list) for (const r of t.req) {
      const p = D.TECH[r]; if (!p || p.cat !== tab) continue;
      const [ax, ay] = pos(p), [bx, by] = pos(t); const x1 = ax + NW / 2, y1 = ay + NH, x2 = bx + NW / 2, y2 = by;
      const ra = D.techRow(p), rb = D.techRow(t);
      const blocked = (byLane[p.l] || []).some((q) => q > ra && q < rb);
      const col = c.tech[r] ? '#5fae8e' : '#3c4a55';
      let d;
      if (p.l === t.l && !blocked) d = 'M' + x1 + ' ' + y1 + ' V' + y2;
      else { const gx = t.l >= p.l ? laneX(p.l) + LW : laneX(p.l); d = 'M' + x1 + ' ' + y1 + ' V' + (y1 + 7) + ' H' + gx + ' V' + (y2 - 8) + ' H' + x2 + ' V' + y2; }
      svg += '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="2"/>';
    }
    svg += '</svg>';
    h += svg;
    for (const t of list) {
      const [x, y] = pos(t), st = techState(c, t), run = c.research.find((r) => r.id === t.id);
      h += '<div class="tnode ' + st + (t.ex ? ' exg' : '') + (UI.tpick === t.id ? ' pick' : '') + '" data-a="tpick" data-id="' + t.id + '" style="left:' + x + 'px;top:' + y + 'px">' +
        '<span class="tic">' + ico(UI.techIco(t)) + '</span><b>' + esc(t.n) + '</b>' + (st === 'done' ? '<span class="tok">' + ico('check') + '</span>' : '') + (run ? '<i style="width:' + Math.round(100 * Math.min(1, run.p / H.E.techCost(c, t))) + '%"></i>' : '') + '</div>';
    }
    return h + '</div></div>';
  }
  function techCard(c, t, spd, full) {
    const st = techState(c, t), cost = H.E.techCost(c, t), run = c.research.find((r) => r.id === t.id);
    const why = st === 'lock' || st === 'xl' ? techWhy(c, t) : '';
    const early = t.y > U.yearFrac(H.G.hour);
    let btn;
    if (st === 'done') btn = '<span class="tag good">' + ico('check') + 'erforscht</span>';
    else if (run) btn = '<button class="btn" data-a="rcancel" data-id="' + t.id + '">' + ico('x') + 'Abbrechen</button>';
    else btn = '<button class="btn pri" data-a="research" data-id="' + t.id + '" ' + (st.indexOf('av') < 0 || full ? 'disabled' : '') + '>Erforschen</button>';
    return '<div class="card sel tcard"><div class="row top"><span class="bigic sq ' + st + '">' + ico(UI.techIco(t)) + '</span><div class="g"><div class="t">' + esc(t.n) + '</div><div class="sm dim">' + t.y + ' · ' + esc(D.TECHCAT[t.cat]) + ' · ' + esc(D.TECHLANE[t.cat][t.l]) + '</div>' + (t.ex ? '<span class="tag warn">' + esc(D.TECHEX[t.ex] || 'Weg') + ': nur ein Weg</span>' : '') + '</div></div>' +
      '<div class="d">' + esc(t.d) + '</div>' +
      (st !== 'done' ? '<div class="sm dim">' + ico('clock') + ' ' + Math.ceil((cost - (run ? run.p : 0)) / spd) + ' Tage' + (early ? ' <span class="warn">· der Zeit voraus: +' + Math.round((cost / t.cost - 1) * 100) + ' % Aufwand</span>' : '') + '</div>' : '') +
      (why ? '<div class="sm warn">' + esc(why) + '</div>' : '') + (st.indexOf('av') >= 0 && full ? '<div class="sm warn">Alle Forschungsplätze sind belegt.</div>' : '') +
      '<div class="row" style="margin-top:6px"><span class="g"></span>' + btn + '</div>' + (run ? bar(run.p / cost) : '') + '</div>';
  }
  P.tech = {
    t: 'Forschung', i: 'tech', wide: 1,
    tabs: (c) => Object.keys(D.TECHCAT).map((k) => [k, ico(CATIC[k] || 'tech') + D.TECHCAT[k] + (c.research.some((r) => D.TECH[r.id].cat === k) ? ' <i class="tdot"></i>' : '')]),
    r(c, tab) {
      const m = H.E.mods(c); const spd = (1 + (m.research || 0)) * (0.9 + 0.2 * c.stab);
      const full = c.research.length >= c.rs;
      let side = '<div class="card tslots"><div class="row"><b class="g">Forschungsplätze ' + c.research.length + '/' + c.rs + '</b><span class="dim sm">Tempo ' + U.sgnPct(spd - 1) + '</span></div><div class="tsl">';
      for (let i = 0; i < c.rs; i++) {
        const r = c.research[i];
        if (r) { const t = D.TECH[r.id], cost = H.E.techCost(c, t); side += '<div class="tslot" data-a="tgo" data-id="' + r.id + '"><div class="row sm">' + ico(UI.techIco(t)) + '<b class="g">' + esc(t.n) + '</b><span class="dim">' + Math.max(1, Math.ceil((cost - r.p) / spd)) + ' T.</span></div>' + bar(r.p / cost) + '<span class="dim sm">' + esc(D.TECHCAT[t.cat]) + '</span></div>'; }
        else side += '<div class="tslot free"><span class="dim sm">Frei – Technologie im Baum wählen</span></div>';
      }
      side += '</div></div>';
      let s = UI.tpick && D.TECH[UI.tpick];
      if (!s || s.cat !== tab) { const list = D.TECHK.map((id) => D.TECH[id]).filter((t) => t.cat === tab); s = list.find((t) => c.research.some((r) => r.id === t.id)) || list.filter((t) => techState(c, t).indexOf('av') === 0).sort((a, b) => a.y - b.y)[0] || null; }
      side += s ? techCard(c, s, spd, full) : '<p class="dim sm c">In diesem Reiter ist alles erforscht oder gesperrt.</p>';
      side += '<p class="dim sm tlegend"><i class="lg done"></i>erforscht <i class="lg av"></i>verfügbar <i class="lg run"></i>in Arbeit <i class="lg early"></i>der Zeit voraus <i class="lg xl"></i>anderer Weg gewählt</p>';
      return '<div class="tview"><div class="tmain">' + techTree(c, tab) + '</div><aside class="tside">' + side + '</aside></div>';
    },
    after(c, tab) {
      const el = document.getElementById('ftree'); if (!el) return;
      const list = D.TECHK.map((id) => D.TECH[id]).filter((t) => t.cat === tab);
      const f = list.find((t) => t.id === UI.tpick) || list.find((t) => techState(c, t) === 'run') || list.filter((t) => techState(c, t).indexOf('av') === 0).sort((a, b) => a.y - b.y)[0];
      if (f) { el.scrollTop = Math.max(0, 8 + D.techRow(f) * RH - el.clientHeight / 2 + LH); el.scrollLeft = Math.max(0, laneX(f.l) - el.clientWidth / 2 + LW / 2); }
    },
  };
  UI.act.tpick = (d) => {
    const c = UI.me(), t = D.TECH[d.id];
    // Zweiter Tipp auf eine verfügbare Technologie startet sie gleich
    if (UI.tpick === d.id && t && H.E.techAvail(c, t) && c.research.length < c.rs) { if (H.E.startResearch(c, d.id)) H.A.sfx('confirm'); return; }
    UI.tpick = d.id; H.A.sfx('tap');
  };
  UI.act.tgo = (d) => { const t = D.TECH[d.id]; if (!t) return; UI.tpick = d.id; UI.tab.tech = t.cat; H.A.sfx('tap'); };
  UI.act.research = (d) => { if (H.E.startResearch(UI.me(), d.id)) H.A.sfx('confirm'); else UI.toast('Kein Forschungsplatz frei', 'err'); };
  UI.act.rcancel = (d) => H.E.cancelResearch(UI.me(), d.id);

  // ============================ FOKUS ============================
  // Vollbild wie in HoI4: großes Symbol je Fokus, Name darunter
  const FX = 172, FY = 104, FW = 156, FH = 84, FT = 30;
  const fpos = (n) => [8 + n.x * FX, FT + 8 + n.y * FY];
  P.focus = {
    t: 'Nationaler Fokus', i: 'focus', wide: 1,
    r(c) {
      const tree = H.Po.tree(c), f = c.focus;
      let side = '';
      if (f.cur) { const d = H.Po.focusDef(c, f.cur); side += '<div class="card sel"><div class="row top"><span class="bigic cur">' + ico(UI.focusIco(d)) + '</span><div class="g"><div class="sm dim">Aktueller Fokus</div><b>' + esc(d.n) + '</b><div class="sm dim">noch ' + Math.max(1, d.days - f.p) + ' Tage</div></div></div>' + bar(f.p / d.days) + '<div class="d">' + esc(d.d || '') + '</div></div>'; }
      else side += '<div class="card"><b class="warn">Kein Fokus gewählt.</b> <span class="dim sm">Tippen Sie auf ein kupferfarbenes Feld.</span></div>';
      let mx = 0, my = 0; for (const n of tree) { if (n.x > mx) mx = n.x; if (n.y > my) my = n.y; }
      const w = (mx + 1) * FX + 16, hh = FT + (my + 1) * FY + 16;
      let svg = '<svg width="' + w + '" height="' + hh + '">';
      const pos = {}; for (const n of tree) { const p = fpos(n); pos[n.id] = [p[0] + FW / 2, p[1]]; }
      for (const n of tree) for (const r of (n.req || []).concat(n.any || [])) { const a = pos[r], b = pos[n.id]; if (!a) continue; const done = f.done[r]; const y1 = a[1] + FH, y2 = b[1]; const mid = y2 - (FY - FH) / 2; svg += '<path d="M' + a[0] + ' ' + y1 + ' V' + mid + ' H' + b[0] + ' V' + y2 + '" fill="none" stroke="' + (done ? '#5fae8e' : '#4a5564') + '" stroke-width="2"' + (n.any && n.any.indexOf(r) >= 0 ? ' stroke-dasharray="5 4"' : '') + '/>'; }
      // Sich ausschließende Nachbarn: rote Klammer mit Verbotszeichen
      const seen = {};
      for (const n of tree) for (const e of n.ex || []) {
        const o = tree.find((q) => q.id === e); if (!o || o.y !== n.y || seen[o.id + n.id]) continue; seen[n.id + o.id] = 1;
        const [l, r] = n.x < o.x ? [n, o] : [o, n];
        if (tree.some((q) => q.y === n.y && q.x > l.x && q.x < r.x)) continue;
        const x1 = fpos(l)[0] + FW, x2 = fpos(r)[0], y = fpos(n)[1] + FH / 2, cx = (x1 + x2) / 2;
        svg += '<path d="M' + x1 + ' ' + y + ' H' + x2 + '" stroke="#b5483e" stroke-width="2" stroke-dasharray="3 3"/><circle cx="' + cx + '" cy="' + y + '" r="6.5" fill="#1a0f0e" stroke="#d0574a" stroke-width="2"/><path d="M' + (cx - 4) + ' ' + (y + 4) + ' L' + (cx + 4) + ' ' + (y - 4) + '" stroke="#d0574a" stroke-width="2"/>';
      }
      svg += '</svg>';
      let nodes = '';
      if (tree.br) for (const b of tree.br) nodes += '<div class="fbr" style="left:' + (8 + b[0] * FX) + 'px;width:' + ((b[1] - b[0]) * FX + FW) + 'px">' + esc(b[2]) + '</div>';
      for (const n of tree) {
        const why = H.Po.focusAvail(c, n); const cls = f.done[n.id] ? 'done' : f.cur === n.id ? 'cur' : !why ? 'av' : n.ex && n.ex.some((e) => f.done[e] || f.cur === e) ? 'xl' : 'lock';
        const p = fpos(n);
        nodes += '<div class="fnode ' + cls + (n.alt ? ' alt' : '') + (UI.fpick === n.id ? ' pick' : '') + '" data-a="fpick" data-id="' + n.id + '" style="left:' + p[0] + 'px;top:' + p[1] + 'px"><span class="fic">' + ico(UI.focusIco(n)) + '</span><b>' + esc(n.n) + '</b>' + (f.cur === n.id ? '<i style="width:' + Math.round(100 * f.p / n.days) + '%"></i>' : '') + '</div>';
      }
      const treeH = '<div id="ftree" data-k="focus:' + H.Po.treeId(c) + '" style="--fw:' + w + 'px;--fh:' + hh + 'px">' + svg + nodes + '</div>';
      const s = UI.fpick && H.Po.focusDef(c, UI.fpick);
      if (s) {
        const why = H.Po.focusAvail(c, s), done = f.done[s.id], cur = f.cur === s.id;
        const nm = (id) => { const q = H.Po.focusDef(c, id); return q ? q.n : id; };
        side += '<div class="card sel"><div class="row top"><span class="bigic ' + (done ? 'done' : cur ? 'cur' : why ? 'lock' : 'av') + '">' + ico(UI.focusIco(s)) + '</span><div class="g"><div class="t" style="font:600 16px var(--serif)">' + esc(s.n) + '</div>' + (s.alt ? '<span class="tag alt">Alternative Geschichte</span>' : '') + '</div></div><div class="d">' + esc(s.d || '') + '</div><div class="sm dim" style="margin-top:3px">' + ico('clock') + ' ' + s.days + ' Tage' +
          (s.req ? ' · braucht: ' + s.req.map((e) => esc(nm(e))).join(', ') : '') + (s.any ? ' · braucht eines von: ' + s.any.map((e) => esc(nm(e))).join(', ') : '') +
          (s.ex ? ' · <span class="warn">schließt aus: ' + s.ex.map((e) => esc(nm(e))).join(', ') + '</span>' : '') + '</div>' +
          (s.alt ? '<div class="sm dim">Im historischen Modus wählt die KI diesen Weg nie – er gehört Ihnen.</div>' : '') +
          (why && !done ? '<div class="sm warn">' + esc(why) + '</div>' : '') +
          '<div class="row" style="margin-top:6px"><span class="g"></span>' + (done ? '<span class="tag good">' + ico('check') + 'fertig</span>' : cur ? '<span class="tag cop">läuft</span>' : '<button class="btn pri" data-a="fstart" data-id="' + s.id + '" ' + (why ? 'disabled' : '') + '>' + (f.cur ? 'Wechseln' : 'Beginnen') + '</button>') + '</div></div>';
      } else side += '<p class="dim sm c">Tippen Sie auf ein Feld, um Wirkung und Voraussetzungen zu sehen.</p>';
      side += '<p class="dim sm tlegend"><i class="lg done"></i>abgeschlossen <i class="lg av"></i>verfügbar <i class="lg xl"></i>ausgeschlossen <i class="lg alt"></i>alternative Geschichte</p>';
      return '<div class="tview"><div class="tmain">' + treeH + '</div><aside class="tside">' + side + '</aside></div>';
    },
    after(c) { const el = document.getElementById('ftree'); if (!el) return; const cur = c.focus.cur && H.Po.focusDef(c, c.focus.cur); const first = cur || H.Po.tree(c).find((n) => !H.Po.focusAvail(c, n)); if (first) { const p = fpos(first); el.scrollLeft = Math.max(0, p[0] - el.clientWidth / 2 + FW / 2); el.scrollTop = Math.max(0, p[1] - el.clientHeight / 2 + FH / 2); } },
  };
  UI.act.fpick = (d) => { UI.fpick = d.id; H.A.sfx('tap'); };
  UI.act.fstart = (d) => {
    const c = UI.me(); const go = () => { if (H.Po.startFocus(c, d.id)) { H.A.sfx('stamp'); UI.refresh(true); } };
    if (c.focus.cur && c.focus.p > 0) UI.confirm('Fokus wechseln', 'Der bisherige Fortschritt (' + c.focus.p + ' Tage) geht verloren.', 'Wechseln', go); else go();
  };

  // ============================ DIPLOMATIE ============================
  P.dip = {
    t: 'Diplomatie', i: 'dip', tabs: [['list', 'Staaten'], ['fac', 'Bündnisse & Kriege'], ['world', 'Weltlage']],
    r(c, tab) {
      if (tab === 'fac') return factions(c);
      if (tab === 'world') return world(c);
      if (UI.dipTag && H.G.C[UI.dipTag] && H.G.C[UI.dipTag].on && UI.dipTag !== c.tag) return country(c, UI.dipTag);
      return list(c);
    },
  };
  function relTags(c, t) {
    const G = H.G, o = G.C[t]; let h = '';
    if (H.Dp.atWar(c.tag, t)) h += '<span class="tag war">Krieg</span>';
    else if (c.fac && c.fac === o.fac) h += '<span class="tag ally">Bündnis</span>';
    else if (o.lord === c.tag) h += '<span class="tag ally">Vasall</span>'; else if (c.lord === t) h += '<span class="tag warn">Schutzmacht</span>';
    if (c.goals.indexOf(t) >= 0) h += '<span class="tag warn">Kriegsziel</span>';
    if (c.just[t]) h += '<span class="tag warn">Rechtfertigung</span>';
    if (c.nap[t] > G.hour) h += '<span class="tag good">Pakt</span>';
    if (c.guar.indexOf(t) >= 0) h += '<span class="tag good">garantiert</span>';
    if (o.guar.indexOf(c.tag) >= 0) h += '<span class="tag good">garantiert uns</span>';
    return h;
  }
  function list(c) {
    const G = H.G, q = (UI.dipQ || '').toLowerCase(); const nb = H.Dp.neighbors(c.tag);
    const tags = Object.keys(G.C).filter((t) => G.C[t].on && t !== c.tag && (!q || H.W.name(t).toLowerCase().indexOf(q) >= 0));
    const score = (t) => (H.Dp.atWar(c.tag, t) ? 0 : H.Dp.friendly(c.tag, t) ? 1 : D.C[t].major ? 2 : nb.has(t) ? 3 : 4);
    tags.sort((a, b) => score(a) - score(b) || H.W.name(a).localeCompare(H.W.name(b), 'de'));
    let h = '<input type="text" id="dipq" placeholder="Staat suchen …" data-c="dipq" value="' + esc(UI.dipQ || '') + '">';
    let last = -1; const HD = ['Im Krieg mit uns', 'Verbündete', 'Großmächte', 'Nachbarn', 'Übrige Welt'];
    for (const t of tags) {
      const s = score(t); if (s !== last && !q) { h += '<h3>' + HD[s] + '</h3>'; last = s; }
      const o = G.C[t], op = H.Dp.opinion(t, c.tag);
      h += '<div class="card click" data-a="dipsel" data-t="' + t + '"><div class="row">' + UI.flag(t, 20) + '<div class="g"><div class="t">' + esc(o.name) + '</div><div class="d"><span style="color:' + D.IDEO[o.ideo].c + '">' + D.IDEO[o.ideo].n + '</span> · ' + (o.x.divs || 0) + ' Div.</div></div><div class="r"><div class="num ' + (op > 15 ? 'good' : op < -15 ? 'bad' : 'dim') + '"><b>' + U.sgn(op) + '</b></div><div class="row wrap" style="justify-content:flex-end;gap:3px">' + relTags(c, t) + '</div></div></div></div>';
    }
    return h;
  }
  UI.chg.dipq = (v) => { UI.dipQ = v; UI.dirty = true; UI.lastRender = 0; };
  UI.act.dipsel = (d) => { UI.dipTag = d.t; document.getElementById('pbody').scrollTop = 0; };
  UI.act.dipback = () => { UI.dipTag = null; };
  function country(c, t) {
    const G = H.G, o = G.C[t], x = o.x, war = H.Dp.atWar(c.tag, t), fr = H.Dp.friendly(c.tag, t);
    const f = o.fac && G.fac[o.fac], mf = c.fac && G.fac[c.fac];
    const ships = U.sum(G.F.filter((z) => z.o === t), (z) => z.ships.length);
    let h = '<button class="btn sm" data-a="dipback">' + ico('left') + 'Alle Staaten</button>' +
      '<div class="card"><div class="row">' + UI.flag(t, 34) + '<div class="g"><div class="t" style="font:600 17px var(--serif)">' + esc(o.name) + '</div><div class="d">' + esc(o.leader) + ' · <span style="color:' + D.IDEO[o.ideo].c + '">' + D.IDEO[o.ideo].n + '</span></div></div><button class="btn sm sq" data-a="dipgo" data-t="' + t + '" title="Auf der Karte zeigen">' + ico('target') + '</button></div>' +
      '<div class="row wrap sm" style="margin-top:6px">' + (f ? '<span class="tag ally">' + esc(f.n) + '</span>' : '<span class="tag">Kein Bündnis</span>') + (o.lord ? '<span class="tag warn">Vasall von ' + esc(H.W.name(o.lord)) + '</span>' : '') + relTags(c, t) + '</div></div>';
    const op1 = H.Dp.opinion(t, c.tag), op2 = H.Dp.opinion(c.tag, t);
    h += '<div class="grid3"><div class="stat"><b class="' + (op1 > 15 ? 'good' : op1 < -15 ? 'bad' : '') + '">' + U.sgn(op1) + '</b><span>Ihre Meinung von uns</span></div><div class="stat"><b>' + ((x.civ || 0) + (x.mil || 0) + (x.dock || 0)) + '</b><span>Fabriken</span></div><div class="stat"><b>' + (x.divs || 0) + '</b><span>Divisionen</span></div><div class="stat"><b>' + ships + '</b><span>Kriegsschiffe</span></div><div class="stat"><b>' + U.fmt(Math.floor(o.stock.fighter + o.stock.bomber + o.stock.strat)) + '</b><span>Flugzeuge</span></div><div class="stat"><b>' + (x.np || 0) + '</b><span>Provinzen</span></div></div>';
    void op2;
    const wars = H.Dp.warsOf(t); if (wars.length) h += '<p class="sm"><span class="dim">Führt Krieg gegen:</span> ' + [...H.Dp.enemies(t)].map((e) => esc(H.W.name(e))).join(', ') + '</p>';
    h += '<h3>Diplomatische Schritte</h3>';
    const act = (a, label, cost, why, desc, cls) => '<div class="card' + (why ? ' off' : '') + '"><div class="row"><div class="g"><div class="t">' + label + '</div><div class="d">' + desc + '</div>' + (why ? '<div class="sm warn">' + esc(why) + '</div>' : '') + '</div><button class="btn sm ' + (cls || 'pri') + '" data-a="dipact" data-k="' + a + '" data-t="' + t + '" ' + (why ? 'disabled' : '') + '>' + (cost ? cost + ' ' + ico('pp') : 'Los') + '</button></div></div>';
    const pp = (n) => (c.pp < n ? 'Politische Macht fehlt (' + n + ')' : null);
    if (war) {
      const lf1 = H.Dp.lostFrac(c.tag), lf2 = H.Dp.lostFrac(t);
      h += '<div class="kv card"><span>Unser verlorenes Gebiet</span><span>' + pct(lf1) + '</span><span>Ihr verlorenes Gebiet</span><span>' + pct(lf2) + ' <span class="dim">(Kapitulation ab ' + pct(H.Dp.capLimit(t)) + ')</span></span></div>';
      h += act('peace', 'Waffenstillstand anbieten', 0, c.lord ? 'Vasallen verhandeln nicht selbst' : null, 'Frieden ohne Gebietsänderungen. Der Gegner stimmt nur zu, wenn der Krieg für ihn schlecht läuft oder festgefahren ist.');
    } else {
      h += act('improve', 'Beziehungen verbessern', 25, pp(25) || (op1 >= 95 ? 'Beziehungen sind bereits bestens' : null), 'Hebt das gegenseitige Ansehen um 15 Punkte.');
      if (!fr) {
        h += act('nap', 'Nichtangriffspakt anbieten', 25, c.nap[t] > G.hour ? 'Pakt besteht bereits' : pp(25), 'Fünf Jahre gegenseitiger Gewaltverzicht.');
        h += act('guar', 'Unabhängigkeit garantieren', 25, c.guar.indexOf(t) >= 0 ? 'Garantie besteht bereits' : pp(25), 'Wird das Land angegriffen, treten wir an seiner Seite in den Krieg ein.');
        const jw = H.Dp.canJustify(c.tag, t);
        if (c.just[t]) h += '<div class="card sel"><div class="row sm"><b class="g">Kriegsziel wird gerechtfertigt</b><span class="dim">noch ' + Math.max(1, c.just[t].need - c.just[t].p) + ' Tage</span></div>' + bar(c.just[t].p / c.just[t].need, 'r') + '</div>';
        else if (c.goals.indexOf(t) < 0) h += act('just', 'Kriegsziel rechtfertigen', 40, jw || pp(40), 'Dauert etwa ' + H.Dp.justifyDays(c.tag) + ' Tage, verschlechtert die Beziehungen und erhöht die Weltspannung.', 'red');
        const dw = H.Dp.canDeclare(c.tag, t);
        if (c.goals.indexOf(t) >= 0) h += act('war', 'Krieg erklären', 0, dw, 'Verbündete und Garantiemächte des Gegners greifen ein.', 'red');
      }
      if (mf && mf.leader === c.tag && !o.fac) { const a = H.Dp.accept('invite', c.tag, t); h += act('invite', 'In unser Bündnis einladen', 25, a.ok ? pp(25) : a.why, 'Das Land tritt „' + esc(mf.n) + '“ und unseren Kriegen bei.'); }
      if (f && f.leader === t && !c.fac && !c.lord) { const a = H.Dp.accept('join', c.tag, t); h += act('join', 'Dem Bündnis beitreten', 25, a.ok ? pp(25) : a.why, 'Wir treten „' + esc(f.n) + '“ bei – mit allen Kriegen.'); }
      if (H.Dp.inWar(t) && !war) h += act('lend', 'Waffenhilfe leisten', 15, pp(15), 'Liefert 10 % unserer Lagerbestände an Ausrüstung.');
    }
    if (!c.fac && !c.lord) h += '<h3>Eigenes Bündnis</h3>' + act('newfac', 'Bündnis gründen', 100, pp(100), 'Sie führen ein neues Bündnis an und können andere Staaten einladen.');
    else if (c.fac && mf && mf.leader !== c.tag && !H.Dp.inWar(c.tag)) h += '<h3>Bündnis</h3>' + act('leave', 'Bündnis verlassen', 50, pp(50), 'Wir verlassen „' + esc(mf.n) + '“.', '');
    return h;
  }
  UI.act.dipgo = (d) => { H.MV.goProv(H.G.C[d.t].cap, Math.max(H.MV.cam.z, 0.7)); if (window.innerWidth <= 760) UI.close(); };
  UI.act.dipact = (d) => {
    const G = H.G, c = UI.me(), t = d.t, k = d.k, n = H.W.name(t);
    const ok = (txt) => { UI.toast(txt, 'dip'); H.A.sfx('stamp'); };
    if (k === 'improve') { c.pp -= 25; H.Dp.addRel(c.tag, t, 15); ok('Beziehungen zu ' + n + ' verbessert'); }
    else if (k === 'nap') { c.pp -= 25; if (H.Dp.accept('nap', c.tag, t).ok) H.Dp.nap(c.tag, t, 5); else UI.toast(n + ' lehnt den Pakt ab', 'err'); }
    else if (k === 'guar') { c.pp -= 25; H.Dp.guarantee(c.tag, t); }
    else if (k === 'just') { c.pp -= 40; H.Dp.startJustify(c.tag, t); ok('Rechtfertigung gegen ' + n + ' begonnen'); }
    else if (k === 'war') UI.confirm('Krieg erklären', 'Wollen Sie ' + esc(n) + ' wirklich den Krieg erklären?', 'Krieg erklären', () => { H.Dp.declareWar(c.tag, t); UI.refresh(true); }, true);
    else if (k === 'invite') { c.pp -= 25; H.Dp.joinFaction(t, c.fac); }
    else if (k === 'join') { c.pp -= 25; H.Dp.joinFaction(c.tag, G.C[t].fac); }
    else if (k === 'lend') { c.pp -= 15; H.Po.lendLease(c.tag, t, 0.1); H.Dp.addRel(c.tag, t, 10); ok('Waffenhilfe an ' + n + ' geliefert'); }
    else if (k === 'newfac') { c.pp -= 100; const id = 'F' + c.tag; H.Dp.createFaction(id, c.tag, { dem: 'Freie Nationen', fas: 'Stahlbund', com: 'Rote Allianz', neu: 'Bund der Neutralen' }[c.ideo] + ' (' + H.W.name(c.tag) + ')'); }
    else if (k === 'leave') { c.pp -= 50; H.Dp.leaveFaction(c.tag); ok('Bündnis verlassen'); }
    else if (k === 'peace') {
      const w = G.wars.find((z) => H.Dp.sideOf(z, c.tag) && H.Dp.sideOf(z, t) && H.Dp.sideOf(z, c.tag) !== H.Dp.sideOf(z, t));
      const lf1 = H.Dp.lostFrac(c.tag), lf2 = H.Dp.lostFrac(t); const solo = w && w.A.length === 1 && w.B.length === 1;
      const yes = w && solo && (lf2 > lf1 + 0.08 || (G.hour - w.last > 24 * 300 && lf1 < 0.05 && lf2 < 0.05));
      if (yes) H.Dp.whitePeace(w); else UI.toast(!solo ? 'Bündniskriege enden nur mit einer Kapitulation' : n + ' lehnt ab', 'err');
    }
  };
  function factions(c) {
    const G = H.G; let h = '<h3>Bündnisse</h3>';
    for (const id in G.fac) { const f = G.fac[id]; h += '<div class="card"><div class="t">' + esc(f.n) + ' <span class="dim sm">· Führung: ' + esc(H.W.name(f.leader)) + '</span></div><div class="row wrap" style="margin-top:6px;gap:5px">' + f.members.map((t) => '<span class="tag" data-a="dipsel2" data-t="' + t + '" style="cursor:pointer">' + UI.flag(t, 11) + ' ' + esc(H.W.name(t)) + '</span>').join('') + '</div></div>'; }
    h += '<h3>Kriege</h3>';
    if (!G.wars.length) h += '<div class="empty">Es herrscht Frieden auf der Welt.</div>';
    for (const w of G.wars) h += '<div class="card"><div class="t">' + esc(w.n) + ' <span class="dim sm">seit ' + U.dateStr(w.t0, true) + '</span></div><div class="grid2 sm" style="margin-top:5px"><div>' + w.A.map((t) => UI.flag(t, 11) + ' ' + esc(H.W.name(t))).join('<br>') + '</div><div>' + w.B.map((t) => UI.flag(t, 11) + ' ' + esc(H.W.name(t))).join('<br>') + '</div></div></div>';
    void c; return h;
  }
  UI.act.dipsel2 = (d) => { if (d.t !== H.G.player) { UI.dipTag = d.t; UI.tab.dip = 'list'; UI._lastTabs = null; } };
  function world(c) {
    const G = H.G;
    let h = '<div class="card"><div class="row"><b class="g">Weltspannung</b><b class="num">' + Math.round(G.tension) + ' %</b></div>' + bar(G.tension / 100, 'r') + '<div class="d">Aggressive Schritte der Mächte lassen sie steigen. Demokratien dürfen erst bei hoher Spannung aufrüsten und Kriege vorbereiten.</div></div>';
    h += '<h3>Die Großmächte</h3><table class="t"><tr><th>Staat</th><th>Fabriken</th><th>Div.</th><th>Schiffe</th><th>Verluste</th></tr>';
    for (const t of D.MAJORS.concat(['CHI'])) { const o = G.C[t]; if (!o.on) continue; h += '<tr><td>' + UI.flag(t, 12) + ' ' + esc(o.name) + '</td><td>' + ((o.x.civ || 0) + (o.x.mil || 0) + (o.x.dock || 0)) + '</td><td>' + (o.x.divs || 0) + '</td><td>' + U.sum(G.F.filter((z) => z.o === t), (z) => z.ships.length) + '</td><td>' + U.fmt(o.cas) + '</td></tr>'; }
    h += '</table><h3>Chronik</h3>';
    const n = G.news.slice(-45).reverse();
    h += n.length ? n.map((e) => '<div class="sm" style="padding:4px 0;border-bottom:1px solid rgba(255,255,255,.05)"><span class="dim">' + U.dateStr(e.h, true) + '</span> ' + esc(e.t) + '</div>').join('') : '<div class="empty">Noch nichts geschehen.</div>';
    void c; return h;
  }
})();
