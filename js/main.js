/* Hearts of Copper – Start, Hauptmenü, Spielschleife */
(function () {
  'use strict';
  const H = window.HOC, D = H.D, U = H.U, UI = H.UI, MV = H.MV;
  const $ = UI.$, esc = U.esc, ico = UI.ico;
  const VERSION = '0.9';
  const SPEED = [0, 5, 20, 60, 160, 500];
  const app = $('app');
  const MAJ = {
    GER: ['Deutsches Reich', 'Aufrüstung, Revision und Bewegungskrieg. Stark zu Lande, arm an Öl und Gummi.', 'Mittel'],
    SOV: ['Sowjetunion', 'Riesig, zäh und anfangs geschwächt. Überstehen Sie die Säuberung und den Überfall.', 'Mittel'],
    ENG: ['Vereinigtes Königreich', 'Ein Weltreich verteidigen: starke Flotte, kleine Armee, langer Atem.', 'Mittel'],
    USA: ['Vereinigte Staaten', 'Schlafender Riese: erst die Depression überwinden, dann das Arsenal der Demokratie.', 'Leicht'],
    FRA: ['Frankreich', 'Zerrissene Republik hinter der Maginot-Linie. Halten Sie 1940 stand?', 'Schwer'],
    ITA: ['Italien', 'Ein Imperium im Mittelmeer mit schwacher Industrie und großen Ambitionen.', 'Schwer'],
    JAP: ['Japan', 'Inselreich mit Hunger nach Rohstoffen: Krieg in China, dann im Pazifik.', 'Mittel'],
  };
  const st = { tag: 'GER', diff: 1, hist: true, view: 'main' };

  // ---------- Hauptmenü ----------
  function latestSave() { let best = null; for (const s of H.S.slots()) if (s.meta && !s.old && (!best || s.meta.t > best.meta.t)) best = s; return best; }
  function renderStart() {
    const el = $('start'); el.classList.remove('gone');
    const logo = '<div class="logo"><div class="hr"></div><h1><small>Hearts of</small>Copper</h1><div class="hr"></div><p>Großstrategie 1936 – 1950</p></div>';
    if (st.view === 'main') {
      const ls = latestSave();
      el.innerHTML = '<div>' + logo + '<div class="smenu">' + (ls ? '<button class="btn pri" data-a="s_cont">Fortsetzen<br><span style="font-weight:400;font-size:11px;opacity:.85">' + esc(ls.meta.name) + ' · ' + esc(ls.meta.date) + '</span></button>' : '') +
        '<button class="btn ' + (ls ? '' : 'pri') + '" data-a="s_view" data-v="new">Neues Spiel</button><button class="btn" data-a="s_view" data-v="load">Spielstand laden</button><button class="btn" data-a="s_view" data-v="help">Handbuch</button></div></div><div class="ver">Version ' + VERSION + '</div>';
    } else if (st.view === 'new') {
      const G = H.G; const others = Object.keys(D.C).filter((t) => !MAJ[t] && !D.C[t].dormant).sort((a, b) => D.C[a].n.localeCompare(D.C[b].n, 'de'));
      el.innerHTML = '<div class="sbox dlg wide" style="width:min(900px,100%)"><header><h2>Neues Spiel</h2><button class="x" data-a="s_view" data-v="main">' + ico('x') + '</button></header><div class="bd scroll" style="-webkit-user-select:none;user-select:none">' +
        '<h3>Großmächte</h3><div class="majors">' + Object.keys(MAJ).map((t) => '<button class="mj' + (st.tag === t ? ' on' : '') + '" data-a="s_tag" data-t="' + t + '"><div class="hd">' + UI.flag(t, 20) + MAJ[t][0] + '</div><div class="d">' + MAJ[t][1] + '</div><div class="sm"><span class="tag ' + (MAJ[t][2] === 'Leicht' ? 'good' : MAJ[t][2] === 'Schwer' ? 'war' : 'warn') + '">' + MAJ[t][2] + '</span> <span class="dim">' + D.C[t].f[0] + ' / ' + D.C[t].f[1] + ' / ' + D.C[t].f[2] + ' Fabriken</span></div></button>').join('') + '</div>' +
        '<h3>Alle anderen Staaten</h3><div class="minors">' + others.map((t) => '<button class="' + (st.tag === t ? 'on' : '') + '" data-a="s_tag" data-t="' + t + '">' + UI.flag(t, 13) + '<span>' + esc(D.C[t].n) + '</span></button>').join('') + '</div>' +
        '<h3>Einstellungen</h3><div class="row wrap"><span class="dim">Schwierigkeit</span><div class="seg">' + ['Leicht', 'Normal', 'Schwer'].map((n, i) => '<button data-a="s_diff" data-v="' + i + '" class="' + (st.diff === i ? 'on' : '') + '">' + n + '</button>').join('') + '</div><span class="dim" style="margin-left:8px">Verhalten der KI</span><div class="seg"><button data-a="s_hist" data-v="1" class="' + (st.hist ? 'on' : '') + '">Historisch</button><button data-a="s_hist" data-v="0" class="' + (st.hist ? '' : 'on') + '">Frei</button></div></div>' +
        '<p class="dim sm">' + (st.hist ? 'Die anderen Mächte folgen dem Lauf der Geschichte – solange Sie ihn nicht ändern.' : 'Die anderen Mächte handeln nach eigenem Kalkül. Alles kann geschehen.') + '</p>' +
        '</div><footer class="rowf"><button class="btn" data-a="s_view" data-v="main">Zurück</button><button class="btn pri" data-a="s_go" style="min-width:190px">' + UI.flag(st.tag, 14) + ' Als ' + esc(D.C[st.tag].n) + ' beginnen</button></footer></div>';
      void G;
    } else if (st.view === 'load') {
      const slots = H.S.slots();
      el.innerHTML = '<div class="dlg"><header><h2>Spielstand laden</h2><button class="x" data-a="s_view" data-v="main">' + ico('x') + '</button></header><div class="bd">' + (slots.some((s) => s.meta) ? slots.filter((s) => s.meta).map((s) => '<div class="card"><div class="row"><div class="g"><div class="t">' + (s.k === 'auto' ? 'Automatisch' : 'Platz ' + s.k) + '</div><div class="d">' + esc(s.meta.name) + ' · ' + esc(s.meta.date) + (s.old ? '<br><span class="warn">Stammt von einer älteren Karte und lässt sich nicht mehr laden</span>' : '') + '</div></div>' + (s.old ? '' : '<button class="btn sm pri" data-a="s_load" data-k="' + s.k + '">Laden</button>') + '<button class="btn sm sq" data-a="s_del" data-k="' + s.k + '">' + ico('trash') + '</button></div></div>').join('') : '<div class="empty">Noch keine Spielstände vorhanden.</div>') +
        '</div><footer class="rowf"><button class="btn" data-a="import">Datei laden</button><button class="btn" data-a="s_view" data-v="main">Zurück</button></footer></div>';
    } else {
      el.innerHTML = '<div class="dlg wide"><header><h2>Handbuch</h2><button class="x" data-a="s_view" data-v="main">' + ico('x') + '</button></header><div class="bd">' + UI.helpHtml() + '</div><footer class="rowf"><button class="btn pri" data-a="s_view" data-v="main">Zurück</button></footer></div>';
    }
  }
  UI.act.s_view = (d) => { st.view = d.v; renderStart(); };
  UI.act.s_tag = (d) => { st.tag = d.t; renderStart(); H.MV.goProv(H.M.byName[D.C[d.t].cap], 0.75); };
  UI.act.s_diff = (d) => { st.diff = +d.v; renderStart(); };
  UI.act.s_hist = (d) => { st.hist = d.v === '1'; renderStart(); };
  UI.act.s_go = () => { H.S.start(st.tag, { diff: st.diff, hist: st.hist }); enterGame(true); };
  UI.act.s_cont = () => { const ls = latestSave(); if (ls) H.loadGame(ls.k); };
  UI.act.s_load = (d) => H.loadGame(d.k);
  UI.act.s_del = (d) => { H.S.remove(d.k); renderStart(); };

  function enterGame(fresh) {
    const G = H.G;
    UI.started = true; app.classList.remove('inmenu'); $('start').classList.add('gone'); $('start').innerHTML = '';
    UI.sel.clear(); UI.fleet = null; UI.prov = -1; UI.pick = null; UI.panel = null; $('panel').classList.add('hidden'); $('pick').classList.add('hidden');
    for (const k of ['_fk', '_chips', '_sp', '_al', '_selH', '_provH', '_last', '_lastTabs']) UI[k] = null;
    UI.dipTag = null; UI.fpick = null; UI.deploy = undefined; UI.tplSel = undefined; UI.buildProv = -1; UI.planning = null; $('planbar').classList.add('hidden');
    UI.paused = true; H.rt.mapDirty = true;
    const c = G.C[G.player];
    MV.goProv(c.cap, window.innerWidth <= 760 ? 0.62 : 0.85);
    $('ticker').innerHTML = ''; $('toasts').innerHTML = '';
    UI.refresh(true); UI.layout();
    H.A.setState(H.Dp.inWar(G.player) ? 'war' : 'peace');
    if (fresh) {
      UI.toast('Das Spiel ist pausiert – Leertaste oder ▶ startet die Zeit', 'info');
      if (UI.cfg.tut) H.startCoach(false);
    }
    UI.nextEvent();
  }
  H.loadGame = function (slot) {
    H.S.load(slot).then((ok) => { if (!ok) { UI.toast('Spielstand nicht gefunden', 'err'); return; } enterGame(false); UI.toast('Spielstand geladen', 'save'); })
      .catch((e) => { console.error(e); UI.toast('Spielstand konnte nicht geladen werden: ' + (e && e.message ? e.message : e), 'err'); });
  };
  H.loadString = function (str) { return H.S.unpack(str.trim()).then((s) => { H.S.deserialize(s); enterGame(false); UI.toast('Spielstand geladen', 'save'); }); };
  H.toMenu = function () {
    UI.started = false; UI.modalOpen = false; $('modal').classList.add('hidden'); UI.close(); UI.deselect(); UI.prov = -1; UI.renderProv();
    app.classList.add('inmenu'); st.view = 'main';
    backdrop(); renderStart(); H.A.setState('menu');
  };
  function backdrop() { H.S.start('SWI', { observer: true, seed: 7 }); H.rt.mapDirty = true; MV.centerOn(8750, 2150, window.innerWidth <= 760 ? 0.36 : 0.52); }

  // ---------- Einführung ----------
  const COACH = [
    ['#top', 'Ihr Land auf einen Blick', 'Politische Macht, Stabilität, Kriegsunterstützung, Wehrfähige, Fabriken und Divisionen. Ein Tipp auf einen Wert öffnet das passende Menü.'],
    ['#clock', 'Die Zeit', 'Das Spiel ist pausiert. Mit ▶ oder der Leertaste läuft die Zeit, mit + und − ändern Sie das Tempo. Befehle können Sie auch in der Pause geben.'],
    ['#menu', 'Die Menüs', 'Hier regieren Sie: Politik, Forschung, Nationaler Fokus, Diplomatie, Bau, Produktion, Heer, Luftwaffe und Marine.'],
    [null, 'Truppen führen', 'Tippen Sie auf einen eigenen Truppenmarker, um ihn zu wählen – danach auf das Ziel tippen (am PC: Rechtsklick). Im Menü „Heer“ können Armeen ihre Front auch selbstständig führen.'],
    ['#armybar', 'Armeen und Schlachtpläne', 'Unten stehen Ihre Armeen. Tippen Sie eine an – dann zeichnen Sie mit „Frontlinie“ und „Angriffsziel“ einen Schlachtplan und greifen mit „Ausführen“ an.'],
    ['#tools', 'Kartenwerkzeuge', 'Wechseln Sie die Kartenansicht oder springen Sie zurück zur Hauptstadt.'],
    [null, 'Erste Schritte', 'Wählen Sie einen Nationalen Fokus, belegen Sie Ihre Forschungsplätze und füllen Sie die Bauschlange. Die gelben Hinweise links erinnern Sie an Offenes. Viel Erfolg!'],
  ];
  let coachI = 0;
  H.startCoach = function (force) { if (!force && !UI.cfg.tut) return; coachI = 0; $('coach').classList.remove('hidden'); showCoach(); };
  function showCoach() {
    const el = $('coach'); const s = COACH[coachI]; const tgt = s[0] && document.querySelector(s[0]);
    let r = tgt ? tgt.getBoundingClientRect() : null; if (r && (r.width < 4 || r.height < 4)) r = null;
    const W = window.innerWidth, Hh = window.innerHeight; const pad = 5;
    const hole = r ? { l: r.left - pad, t: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 } : { l: W / 2 - 60, t: Hh / 2 - 40, w: 120, h: 80 };
    const tw = Math.min(330, W - 24); let tl = U.clamp(hole.l + hole.w / 2 - tw / 2, 12, W - tw - 12); const below = hole.t + hole.h / 2 < Hh / 2;
    el.innerHTML = '<div class="hole" style="left:' + hole.l + 'px;top:' + hole.t + 'px;width:' + hole.w + 'px;height:' + hole.h + 'px"></div><div class="tip" style="left:' + tl + 'px;' + (below ? 'top:' + (hole.t + hole.h + 14) + 'px' : 'bottom:' + (Hh - hole.t + 14) + 'px') + '"><h4>' + s[1] + '</h4><p>' + s[2] + '</p><div class="row"><span class="g dim sm">' + (coachI + 1) + ' / ' + COACH.length + '</span><button class="btn sm" data-a="coachx">Überspringen</button><button class="btn sm pri" data-a="coachn">' + (coachI === COACH.length - 1 ? 'Los geht’s' : 'Weiter') + '</button></div></div>';
  }
  UI.act.coachn = () => { coachI++; if (coachI >= COACH.length) endCoach(); else showCoach(); };
  UI.act.coachx = () => endCoach();
  function endCoach() { $('coach').classList.add('hidden'); $('coach').innerHTML = ''; UI.cfg.tut = false; UI.saveCfg(); }

  // ---------- Tastatur ----------
  document.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
    if (!UI.started) return;
    const k = e.key;
    if (k === ' ') { e.preventDefault(); if (!UI.modalOpen) UI.setPaused(!UI.paused); }
    else if (k === '+' || k === '=') { UI.act.faster(); UI.hud(); }
    else if (k === '-' || k === '_') { UI.act.slower(); UI.hud(); }
    else if (k >= '1' && k <= '5') { H.G.speed = +k; UI._sp = null; UI.hud(); }
    else if (k === 'Escape') { if (UI.modalOpen && !UI.evShown) UI.closeModal(); else if (UI.pick) UI.endPick(); else if (document.getElementById('mapmodes')) document.getElementById('mapmodes').remove(); else if (UI.sel.size || UI.fleet) UI.deselect(); else if (UI.panel) UI.close(); else if (UI.prov >= 0) { UI.prov = -1; UI.renderProv(); MV.dirty = true; } else UI.open('sys'); }
    else if (k === 'Home') UI.act.gohome();
    else if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') { const s = 90 / MV.cam.z; MV.centerOn(MV.cam.x + (k === 'ArrowLeft' ? -s : k === 'ArrowRight' ? s : 0), MV.cam.y + (k === 'ArrowUp' ? -s : k === 'ArrowDown' ? s : 0)); }
    else if (k === 'h' || k === 'H') { UI.act.uhalt(); }
  });

  // ---------- Spielschleife ----------
  let last = 0, acc = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (t - last) / 1000); last = t;
    const G = H.G; if (!G) return;
    if (UI.started) {
      if (!UI.paused && !UI.modalOpen && !G.over) {
        acc += dt * SPEED[G.speed]; let n = Math.floor(acc); acc -= n; const t0 = performance.now();
        while (n-- > 0) { H.S.tick(); if (UI.modalOpen || G.over) { acc = 0; break; } if (performance.now() - t0 > 24) { acc = 0; break; } }
        MV.dirty = true;
      }
    } else { MV.cam.x += dt * 9; if (MV.cam.x > 11200) MV.cam.x = 6200; MV.dirty = true; }
    MV.draw(t);
    if (UI.started) UI.frame(t);
  }

  // ---------- Los ----------
  function boot() {
    H.S.init(); H.W.prepMap(); UI.init(); MV.init();
    H.on('month', (m) => { if (UI.started && UI.cfg.autosave && m % 3 === 0 && !H.G.over) H.S.save('auto'); });
    H.on('day', () => { if (UI.started && H.G.hour % (24 * 5) === 0) H.A.setState(H.Dp.inWar(H.G.player) ? 'war' : 'peace'); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && UI.started && UI.cfg.autosave && H.G && !H.G.over) H.S.save('auto'); });
    app.classList.add('inmenu');
    backdrop(); renderStart(); H.A.setState('menu');
    requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
