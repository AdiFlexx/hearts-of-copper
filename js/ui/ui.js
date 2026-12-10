/* Hearts of Copper – Oberfläche: Symbole, Flaggen, Kopfleiste, Meldungen, Dialoge, Auswahl */
(function () {
  'use strict';
  const H = window.HOC, D = H.D, U = H.U;
  const UI = (H.UI = { panel: null, tab: {}, sel: new Set(), fleet: null, prov: -1, pick: null, paused: true, P: {}, act: {}, chg: {}, cfg: { mus: 0.6, sfx: 0.8, autosave: true, tut: true }, dirty: true, hold: false, lastRender: 0, modalOpen: false, started: false });
  const $ = (id) => document.getElementById(id);
  UI.$ = $;
  const esc = U.esc;
  UI.me = () => H.G && H.G.C[H.G.player];

  // ---------- Symbole ----------
  const IC = {
    pol: '<path d="M3 21h18M5 21V10M9.5 21V10M14.5 21V10M19 21V10M2.5 10h19L12 3z"/>',
    tech: '<path d="M9 3h6M10 3v6l-5.2 9a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 9V3M7.5 15h9"/>',
    focus: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z"/>',
    dip: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
    build: '<path d="M4 20l8.5-8.5"/><path d="M10 7l7 7 3-3-4-4 1-1-2-2-3 1z"/>',
    prod: '<path d="M3 21V10l6 4v-4l6 4V5h6v16zM7 17h2M12 17h2M17 17h2"/>',
    army: '<path d="M4 15a8 8 0 0 1 16 0v1H4zM2 16h20v2H2zM12 7v9"/>',
    air: '<path d="M12 2c1 0 1.6 1.5 1.6 4v3.5L22 14v2l-8.4-2.4V18l2.4 1.8V21L12 20l-4 1v-1.2L10.4 18v-4.4L2 16v-2l8.4-4.5V6c0-2.5.6-4 1.6-4z"/>',
    navy: '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M5 12H3c0 5 4 9 9 9s9-4 9-9h-2M8 11h8"/>',
    trade: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 4l13 8-13 8z"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    fast: '<path d="M4 5l8 7-8 7zM13 5l8 7-8 7z"/>', slow: '<path d="M20 5l-8 7 8 7zM11 5l-8 7 8 7z"/>',
    pp: '<circle cx="12" cy="10" r="6"/><path d="M8.5 15L7 22l5-2.5 5 2.5-1.5-7"/>', stab: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    ws: '<path d="M7 21v-4l-2-3v-4a1.5 1.5 0 0 1 3 0V8.5a1.5 1.5 0 0 1 3 0V8a1.5 1.5 0 0 1 3 0v.5a1.5 1.5 0 0 1 3 0V14l-2 3v4M8 10v2.5M11 8.5v3M14 8.5v3M5 13.5c1.6-1 4-1 5.5.6"/>', mp: '<circle cx="12" cy="7" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
    mil: '<circle cx="12" cy="12" r="7"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>', dock: '<path d="M3 16l2 5h14l2-5zM5 16V9h14v7M9 9V5h6v4M12 5V2"/>',
    oil: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>', steel: '<path d="M6 8h12l3 9H3z"/>',
    tension: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2.5-7 2 1 3 2.5 3.5 4 .5-2 0-5 0-9z"/>',
    warn: '<path d="M12 3l10 18H2zM12 10v5M12 18v.5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.5"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5"/>', zin: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5M8 11h6M11 8v6"/>', zout: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5M8 11h6"/>',
    target: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>', save: '<path d="M5 3h12l4 4v14H3V3zM7 3v6h9V3M7 21v-7h10v7"/>',
    sound: '<path d="M3 9v6h4l5 4V5L7 9zM16 9a4 4 0 0 1 0 6"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17v.5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>', up: '<path d="M12 19V5M5 12l7-7 7 7"/>', down: '<path d="M12 5v14M5 12l7 7 7-7"/>', check: '<path d="M4 12l5 5L20 6"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    flag: '<path d="M5 21V4M5 4h13l-3 4 3 4H5"/>', battle: '<path d="M5 3l9 9M19 3l-9 9M3 17l4 4M21 17l-4 4M7 21l3-3M17 21l-3-3M10 14l-4 4M14 14l4 4M5 3v3M5 3h3M19 3v3M19 3h-3"/>',
    halt: '<rect x="6" y="6" width="12" height="12" rx="1"/>', split: '<path d="M12 3v6M12 9l-6 6v6M12 9l6 6v6"/>',
    group: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20c0-3.3 2.7-6 6-6s6 2.7 6 6M14 14.3c.6-.2 1.3-.3 2-.3 3.3 0 6 2.7 6 6"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    fort: '<path d="M4 21V9h3V6h3v3h4V6h3v3h3v12zM10 21v-5h4v5"/>', infra: '<path d="M8 3L4 21M16 3l4 18M12 4v3M12 10v4M12 17v4"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    home: '<path d="M3 11l9-8 9 8M5 10v11h14V10"/>', right: '<path d="M9 5l7 7-7 7"/>', left: '<path d="M15 5l-7 7 7 7"/>', star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z"/>',
    nuke: '<circle cx="12" cy="12" r="2.2"/><path d="M12 3a9 9 0 0 0-4.5 1.2l2.7 4.7a3.6 3.6 0 0 1 3.6 0l2.7-4.7A9 9 0 0 0 12 3zM3.3 14.3A9 9 0 0 0 7.5 19.8l2.7-4.7a3.6 3.6 0 0 1-1.8-3.1H3a9 9 0 0 0 .3 2.3zM20.7 14.3a9 9 0 0 1-4.2 5.5l-2.7-4.7a3.6 3.6 0 0 0 1.8-3.1H21a9 9 0 0 1-.3 2.3z"/>',
    civ: '<path d="M3 21V10l6 4v-4l6 4V5h6v16zM7 17h2M12 17h2M17 17h2"/>', ref: '<path d="M6 21V9h5v12M13 21V5h5v16M3 21h18M8 9V6M15.5 5V3"/>', aa: '<path d="M4 20h16M12 20v-6M12 14L5 5M12 14l7-9M12 14V4"/>', port: '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M5 12H3c0 5 4 9 9 9s9-4 9-9h-2M8 11h8"/>',
    sword: '<path d="M14.5 3H21v6.5L9 21.5l-2-2-2.5 2.5-2-2L5 17.5l-2-2z"/>',
    front: '<path d="M2 17c3.3-3 6.7-3 10 0s6.7 3 10 0"/><path d="M4.5 15.2L7 9.5l2.2 4.8M14.8 18.6l2.4-5.6 2.3 4.6"/>',
    offense: '<path d="M3 20c5-1.5 9.5-5.5 12.5-12"/><path d="M10.6 7.4L16.4 6l1.6 5.6"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>',
  };
  const FILLED = { play: 1, fast: 1, slow: 1, star: 1, nuke: 1, halt: 1, tension: 1 };
  UI.ico = (n, cls) => '<svg class="i' + (FILLED[n] ? ' f' : '') + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24">' + (IC[n] || IC.info) + '</svg>';
  const ico = UI.ico;

  // ---------- Flaggen ----------
  const flagCache = {};
  function drawFlag(ctx, ops, w, h) {
    for (const op of ops) {
      const k = op[0];
      if (k === 'h') { const n = op.length - 1; for (let i = 0; i < n; i++) { ctx.fillStyle = op[i + 1]; ctx.fillRect(0, Math.floor(i * h / n), w, Math.ceil(h / n) + 1); } }
      else if (k === 'v') { const n = op.length - 1; for (let i = 0; i < n; i++) { ctx.fillStyle = op[i + 1]; ctx.fillRect(Math.floor(i * w / n), 0, Math.ceil(w / n) + 1, h); } }
      else if (k === 's') { ctx.fillStyle = op[1]; ctx.fillRect(0, 0, w, h); }
      else if (k === 'disc') { ctx.fillStyle = op[1]; ctx.beginPath(); ctx.arc(op[2] * w, op[3] * h, op[4] * h, 0, 7); ctx.fill(); }
      else if (k === 'cant') { ctx.fillStyle = op[1]; ctx.fillRect(0, 0, op[2] * w, op[3] * h); }
      else if (k === 'bh') { ctx.fillStyle = op[1]; ctx.fillRect(0, op[2] * h, w, (op[3] - op[2]) * h); }
      else if (k === 'bv') { ctx.fillStyle = op[1]; ctx.fillRect(op[2] * w, 0, (op[3] - op[2]) * w, h); }
      else if (k === 'bvh') { ctx.fillStyle = op[1]; ctx.fillRect(op[2] * w, op[4] * h, (op[3] - op[2]) * w, (op[5] - op[4]) * h); }
      else if (k === 'nord') { ctx.fillStyle = op[1]; const t = op[2] * h; ctx.fillRect(0.36 * w - t / 2, 0, t, h); ctx.fillRect(0, h / 2 - t / 2, w, t); }
      else if (k === 'plus') { ctx.fillStyle = op[1]; const t = op[2] * h, l = op[5] * h, cx = op[3] * w, cy = op[4] * h; ctx.fillRect(cx - t / 2, cy - l / 2, t, l); ctx.fillRect(cx - l / 2, cy - t / 2, l, t); }
      else if (k === 'tri') { ctx.fillStyle = op[1]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.42, h / 2); ctx.lineTo(0, h); ctx.fill(); }
      else if (k === 'dia') { ctx.fillStyle = op[1]; ctx.beginPath(); ctx.moveTo(w * 0.1, h / 2); ctx.lineTo(w / 2, h * 0.1); ctx.lineTo(w * 0.9, h / 2); ctx.lineTo(w / 2, h * 0.9); ctx.fill(); }
      else if (k === 'star') { ctx.fillStyle = op[1]; const cx = op[2] * w, cy = op[3] * h, r = op[4] * h * 1.25; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.4 : r; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.fill(); }
      else if (k === 'uk') {
        ctx.fillStyle = '#012169'; ctx.fillRect(0, 0, w, h);
        const diag = (c, t) => { ctx.strokeStyle = c; ctx.lineWidth = t; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, h); ctx.moveTo(w, 0); ctx.lineTo(0, h); ctx.stroke(); };
        diag('#fff', h * 0.22); diag('#c8102e', h * 0.09);
        ctx.fillStyle = '#fff'; ctx.fillRect(w / 2 - h * 0.17, 0, h * 0.34, h); ctx.fillRect(0, h / 2 - h * 0.17, w, h * 0.34);
        ctx.fillStyle = '#c8102e'; ctx.fillRect(w / 2 - h * 0.1, 0, h * 0.2, h); ctx.fillRect(0, h / 2 - h * 0.1, w, h * 0.2);
      }
    }
  }
  UI.flagCanvas = function (tag) {
    const c = H.G && H.G.C[tag]; const key = (c && c.flagKey) || tag;
    let f = flagCache[key];
    if (!f) { const cv = document.createElement('canvas'); cv.width = 48; cv.height = 32; const ctx = cv.getContext('2d'); drawFlag(ctx, D.FLAG[key] || [['s', (D.C[tag] || {}).c || '#888']], 48, 32); f = flagCache[key] = { cv, url: cv.toDataURL() }; }
    return f;
  };
  UI.flag = (tag, h) => { h = h || 16; return '<img class="flag" alt="" draggable="false" src="' + UI.flagCanvas(tag).url + '" style="height:' + h + 'px;width:' + Math.round(h * 1.5) + 'px">'; };
  UI.cname = (tag) => UI.flag(tag) + ' ' + esc(H.W.name(tag));

  // ---------- Texte für Modifikatoren ----------
  const MODN = { ppGain: 'Politische Macht', conSpeed: 'Baugeschwindigkeit', conCiv: 'Ziviler Bau', conMil: 'Rüstungsbau', prodOut: 'Rüstungsausstoß', prodCap: 'Fertigungseffizienz', dockOut: 'Werftausstoß', resOut: 'Rohstoffe', research: 'Forschung', consGoods: 'Konsumgüter', mpFactor: 'Wehrfähige', stab: 'Stabilität', ws: 'Kriegsunterstützung', trainSpeed: 'Ausbildung', atk: 'Angriff', def: 'Verteidigung', infAtk: 'Infanterie-Angriff', infDef: 'Infanterie-Verteidigung', artAtk: 'Artillerie', pzAtk: 'Panzer', pzArm: 'Panzerung', pzBrk: 'Panzer-Durchbruch', brk: 'Durchbruch', org: 'Organisation', orgRegen: 'Erholung', speed: 'Tempo', supplyUse: 'Nachschubbedarf', entrench: 'Eingraben', reinforce: 'Auffrischung', invasion: 'Landungen', coreDef: 'Verteidigung im Kernland', capLimit: 'Durchhaltewille', justify: 'Dauer für Kriegsziele', navAtk: 'Seekampf', navDef: 'Schiffspanzerung', subAtk: 'U-Boote', asw: 'U-Boot-Abwehr', airAtk: 'Jäger', casDmg: 'Luftnahunterstützung', stratDmg: 'Bombenschäden', aaDef: 'Flugabwehr', casualty: 'Verluste', drift_dem: 'Zulauf Demokratie/Tag', drift_fas: 'Zulauf Faschismus/Tag', drift_com: 'Zulauf Kommunismus/Tag', convoyDef: 'Schutz vor Blockade', carrierAir: 'Trägerflugzeuge', motAtk: 'Motorisierte', pakAtk: 'Panzerabwehr', fortAtk: 'Festungssturm', opinion: 'Ansehen' };
  const NEGGOOD = { consGoods: 1, supplyUse: 1, justify: 1, casualty: 1 };
  UI.modText = function (m) {
    const out = [];
    for (const k in m) { const v = m[k]; if (!MODN[k] || !v) continue; const good = NEGGOOD[k] ? v < 0 : v > 0; const txt = k.indexOf('drift_') === 0 || k === 'opinion' ? U.sgn(v, k === 'opinion' ? 0 : 2) : U.sgnPct(v); out.push('<span class="' + (good ? 'good' : 'bad') + '">' + MODN[k] + ' ' + txt + '</span>'); }
    return out.join(' · ');
  };
  UI.bar = (v, cls) => '<div class="bar ' + (cls || '') + '"><i style="width:' + U.clamp(v * 100, 0, 100).toFixed(1) + '%"></i></div>';

  // ---------- Meldungen ----------
  const TOASTICO = { build: 'build', tech: 'tech', focus: 'focus', army: 'army', navy: 'navy', war: 'battle', err: 'warn', dip: 'dip', save: 'save' };
  UI.toast = function (text, kind) {
    const el = document.createElement('div'); el.className = 'toast' + (kind === 'err' ? ' err' : ''); el.innerHTML = ico(TOASTICO[kind] || 'info') + '<span>' + esc(text) + '</span>';
    const box = $('toasts'); box.appendChild(el); while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 380); }, 3200);
    H.A.sfx(kind === 'err' ? 'deny' : kind === 'tech' ? 'tech' : kind === 'focus' ? 'focus' : kind === 'build' ? 'built' : kind === 'army' ? 'ready' : kind === 'war' ? 'alarm' : 'notify');
  };
  function tick(n) {
    const G = H.G; if (!UI.started) return;
    const me = G.player; const mine = n.tags && n.tags.indexOf(me) >= 0;
    if (!(n.k === 'war' || n.k === 'cap' || n.k === 'peace' || n.k === 'navy' || mine || n.k === 'dip' || n.k === 'focus')) return;
    const el = document.createElement('div'); el.className = 'tick ' + n.k; el.innerHTML = '<small>' + U.dateStr(n.h, true) + '</small>' + esc(n.t);
    const box = $('ticker'); box.appendChild(el); while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => el.remove(), n.k === 'war' || mine ? 11000 : 7000);
    if (mine) { if (n.k === 'war') H.A.sfx('war'); else if (n.k === 'cap') H.A.sfx('capitulate'); else if (n.k === 'peace') H.A.sfx('peace'); else if (n.k === 'dip') H.A.sfx('notify'); }
    else if (n.k === 'cap' && n.tags && n.tags.some((t) => D.C[t] && D.C[t].major)) H.A.sfx('capitulate');
  }

  // ---------- Dialoge ----------
  UI.modal = function (html, cls) { const m = $('modal'); m.innerHTML = '<div class="dlg ' + (cls || '') + '">' + html + '</div>'; m.classList.remove('hidden'); UI.modalOpen = true; };
  UI.closeModal = function () { $('modal').classList.add('hidden'); $('modal').innerHTML = ''; UI.modalOpen = false; UI.evShown = null; UI.nextEvent(); };
  UI.dialog = function (title, body, buttons) {
    UI.modal('<header><h2>' + esc(title) + '</h2><button class="x" data-a="mclose">' + ico('x') + '</button></header><div class="bd">' + body + '</div><footer class="rowf">' + (buttons || '<button class="btn pri" data-a="mclose">Schließen</button>') + '</footer>');
  };
  UI.confirm = function (title, text, label, cb, red) { UI._cb = cb; UI.dialog(title, '<p>' + text + '</p>', '<button class="btn" data-a="mclose">Abbrechen</button><button class="btn ' + (red ? 'red' : 'pri') + '" data-a="mconfirm">' + esc(label) + '</button>'); };
  UI.ask = function (title, value, cb, max) {
    UI._askCb = cb; UI._askMax = max || 40;
    UI.dialog(title, '<input type="text" id="askin" value="' + esc(value) + '" maxlength="' + (max || 40) + '" autocomplete="off">', '<button class="btn" data-a="mclose">Abbrechen</button><button class="btn pri" data-a="askok">OK</button>');
    setTimeout(() => { const i = $('askin'); if (i) { i.focus(); i.select(); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') UI.act.askok(); }); } }, 30);
  };
  UI.act.askok = () => { const i = $('askin'); const v = i ? i.value.trim().slice(0, UI._askMax) : ''; const cb = UI._askCb; UI._askCb = null; UI.closeModal(); if (v && cb) cb(v); UI.refresh(true); };
  UI.act.mclose = () => UI.closeModal();
  UI.act.mconfirm = () => { const cb = UI._cb; UI._cb = null; UI.closeModal(); if (cb) cb(); };
  UI.blocked = () => UI.modalOpen || !UI.started;

  UI.nextEvent = function () {
    const G = H.G; if (!G || UI.modalOpen || !G.evq.length || !UI.started) return;
    const e = G.evq[0]; UI.evShown = e;
    if (e.k === 'ev') {
      const t = H.Po.evText(e);
      UI.modal('<div class="evban"></div><header><h2>' + esc(t.title) + '</h2></header><div class="bd"><p>' + esc(t.text) + '</p></div><footer>' + t.o.map((o, i) => '<button class="opt" data-a="evopt" data-i="' + i + '"><b>' + esc(o.t) + '</b><span>' + esc(o.d || '') + '</span></button>').join('') + '</footer>');
      H.A.sfx('event');
    } else if (e.k === 'peace') {
      const L = G.C[e.loser], n = H.W.name(e.loser);
      UI.modal('<div class="evban"></div><header>' + UI.flag(e.loser, 26) + '<h2>' + esc(n) + ' ist besiegt</h2></header><div class="bd"><p>' + esc(n) + ' hat kapituliert. Als wichtigste Siegermacht entscheiden Sie über das Schicksal des Landes.</p><p class="dim sm">Gebiete, auf die Sie oder Ihre Verbündeten Anspruch erheben, wechseln in jedem Fall den Besitzer.</p></div><footer>' +
        '<button class="opt" data-a="peace" data-o="annex"><b>Annektieren</b><span>Das Land wird aufgelöst. Jeder Sieger behält, was er besetzt hält – der Rest fällt an Sie.</span></button>' +
        '<button class="opt" data-a="peace" data-o="puppet"><b>Vasallenstaat errichten</b><span>' + esc(n) + ' behält sein Gebiet, übernimmt Ihre Staatsform und folgt Ihnen in jeden Krieg.</span></button>' +
        '<button class="opt" data-a="peace" data-o="regime"><b>Neue Regierung einsetzen</b><span>' + esc(n) + ' bleibt unabhängig, übernimmt Ihre Staatsform und tritt Ihrem Bündnis bei. Früher eroberte Staaten werden befreit.</span></button></footer>');
      void L; H.A.sfx('victory');
    } else if (e.k === 'victory') {
      UI.modal('<div class="evban"></div><header><h2>Sieg!</h2></header><div class="bd"><p>Keine rivalisierende Großmacht steht Ihnen mehr im Weg. ' + esc(H.W.name(G.player)) + ' bestimmt die Ordnung der Welt.</p>' + UI.summaryHtml() + '</div><footer><button class="btn pri" data-a="evok">Weiterspielen</button></footer>');
      H.A.sfx('victory');
    } else if (e.k === 'end') {
      UI.modal('<div class="evban"></div><header><h2>1. Januar 1950</h2></header><div class="bd"><p>Die Chronik endet hier. So steht Ihr Land da:</p>' + UI.summaryHtml() + '</div><footer><button class="btn pri" data-a="evok">Weiterspielen</button></footer>');
    } else { G.evq.shift(); UI.nextEvent(); }
  };
  UI.summaryHtml = function () {
    const c = UI.me(), x = c.x;
    return '<div class="grid3" style="margin-top:10px"><div class="stat"><b>' + x.np + '</b><span>Provinzen</span></div><div class="stat"><b>' + (x.civ + x.mil + x.dock) + '</b><span>Fabriken</span></div><div class="stat"><b>' + (x.divs || 0) + '</b><span>Divisionen</span></div><div class="stat"><b>' + U.fmt(c.cas) + '</b><span>Eigene Verluste</span></div><div class="stat"><b>' + (c.kills || 0) + '</b><span>Vernichtete Divisionen</span></div><div class="stat"><b>' + U.dateStr(H.G.hour, true) + '</b><span>Datum</span></div></div>';
  };
  UI.act.evopt = (d) => { const G = H.G, e = G.evq.shift(); if (e) H.Po.applyOption(e.tag, e.id, e.ctx, +d.i); H.A.sfx('confirm'); UI.closeModal(); UI.refresh(true); };
  UI.act.evok = () => { H.G.evq.shift(); UI.closeModal(); };
  UI.act.peace = (d) => { const G = H.G, e = G.evq.shift(); if (e) H.Dp.peace(e.loser, G.player, d.o); H.A.sfx('peace'); UI.closeModal(); UI.refresh(true); };

  // ---------- Panels ----------
  const MENU = [['pol', 'Politik'], ['tech', 'Forschung'], ['focus', 'Fokus'], ['dip', 'Diplomatie'], ['build', 'Bau'], ['prod', 'Produktion'], ['army', 'Heer'], ['air', 'Luftwaffe'], ['navy', 'Marine'], ['sys', 'Menü']];
  UI.open = function (id, tab) {
    if (!UI.P[id]) return;
    UI.panel = id; if (tab) UI.tab[id] = tab;
    $('panel').classList.remove('hidden'); UI._last = null; UI.render();
    for (const b of $('menu').children) b.classList.toggle('on', b.dataset.p === id);
    $('prov').classList.add('hidden'); UI.layout();
  };
  UI.close = function () { UI.panel = null; $('panel').classList.add('hidden'); for (const b of $('menu').children) b.classList.remove('on'); UI.layout(); };
  UI.act.open = (d) => { if (UI.panel === d.p && !d.t) UI.close(); else UI.open(d.p, d.t); H.A.sfx('open'); };
  UI.act.close = () => { UI.close(); H.A.sfx('close'); };
  UI.act.tab = (d) => { UI.tab[UI.panel] = d.t; UI._last = null; $('pbody').scrollTop = 0; H.A.sfx('tab'); };
  UI.render = function () {
    const id = UI.panel; if (!id || !H.G) return;
    const p = UI.P[id], c = UI.me(); if (!c) return;
    $('ptitle').textContent = p.t; $('pico').innerHTML = ico(p.i);
    const tabs = typeof p.tabs === 'function' ? p.tabs(c) : p.tabs;
    let tab = UI.tab[id]; if (tabs && (!tab || !tabs.some((t) => t[0] === tab))) tab = UI.tab[id] = tabs[0][0];
    const th = tabs ? tabs.map((t) => '<button data-a="tab" data-t="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + '</button>').join('') : '';
    if (th !== UI._lastTabs) { $('ptabs').innerHTML = th; UI._lastTabs = th; }
    let html; try { html = p.r(c, tab); } catch (e) { console.error(e); html = '<div class="empty">Anzeigefehler: ' + esc(e.message) + '</div>'; }
    if (html !== UI._last) {
      const b = $('pbody'); const st = b.scrollTop; const ft = $('ftree'); const fs = ft ? [ft.scrollLeft, ft.scrollTop] : null;
      const ae = document.activeElement; const keep = ae && ae.id && b.contains(ae) ? [ae.id, ae.selectionStart] : null;
      b.innerHTML = html; b.scrollTop = st; UI._last = html;
      const ft2 = $('ftree'); if (ft2 && fs) { ft2.scrollLeft = fs[0]; ft2.scrollTop = fs[1]; } else if (ft2 && p.after) p.after(c);
      if (keep) { const el = $(keep[0]); if (el) { el.focus(); try { el.setSelectionRange(keep[1], keep[1]); } catch (e) { /* egal */ } } }
    }
  };
  UI.refresh = function (now) { UI.dirty = true; if (now) { UI.hud(); UI.render(); UI.renderSel(); UI.renderProv(); UI.dirty = false; UI.lastRender = performance.now(); } };
  UI.frame = function (t) {
    if (!UI.dirty || UI.hold || t - UI.lastRender < 380) return;
    UI.dirty = false; UI.lastRender = t;
    UI.hud(); UI.render(); UI.renderSel(); UI.renderProv();
  };

  // ---------- Kopfleiste ----------
  UI.hud = function () {
    const G = H.G, c = UI.me(); if (!G || !c) return;
    const x = c.x;
    const fk = (c.flagKey || c.tag) + c.name;
    if (UI._fk !== fk) { UI._fk = fk; $('flagimg').innerHTML = UI.flag(c.tag, 22); $('cname').textContent = c.name; }
    const chip = (p, t, icon, html, cls, title) => '<button class="chip ' + (cls || '') + '" data-a="open" data-p="' + p + '"' + (t ? ' data-t="' + t + '"' : '') + ' title="' + title + '">' + ico(icon) + html + '</button>';
    const short = x.ratio ? x.ratio.some((r, k) => r < 0.9 && x.need[k] > 0.5) : false;
    const h = chip('pol', '', 'pp', '<b class="num">' + Math.floor(c.pp) + '</b>', '', 'Politische Macht') +
      chip('pol', '', 'stab', '<b class="num">' + Math.round(c.stab * 100) + ' %</b>', c.stab < 0.35 ? 'bad' : '', 'Stabilität') +
      chip('pol', '', 'ws', '<b class="num">' + Math.round(c.ws * 100) + ' %</b>', '', 'Kriegsunterstützung') +
      chip('army', 'train', 'mp', '<b class="num">' + U.fmt(Math.max(0, x.mp || 0)) + '</b>', (x.mp || 0) < 5000 ? 'bad' : '', 'Wehrfähige') +
      chip('prod', '', 'prod', '<b class="num">' + (x.civ || 0) + '</b><small>ziv</small><b class="num">' + (x.mil || 0) + '</b><small>rüst</small><b class="num">' + (x.dock || 0) + '</b><small>werft</small>', short ? 'warn' : '', 'Fabriken: zivil / Rüstung / Werften') +
      chip('army', '', 'army', '<b class="num">' + (x.divs || 0) + '</b><small>Div.</small>', '', 'Divisionen') +
      chip('dip', 'world', 'tension', '<b class="num">' + Math.round(G.tension) + ' %</b>', G.tension > 60 ? 'bad' : '', 'Weltspannung');
    if (h !== UI._chips) { $('chips').innerHTML = h; UI._chips = h; }
    $('date').textContent = U.dateStr(G.hour);
    const sp = (UI.paused ? 'p' : '') + G.speed;
    if (sp !== UI._sp) { UI._sp = sp; $('speedPips').innerHTML = [1, 2, 3, 4, 5].map((i) => '<i class="' + (i <= G.speed ? 'on' : '') + '"></i>').join(''); $('dateBox').classList.toggle('paused', UI.paused); $('bpause').innerHTML = ico(UI.paused ? 'play' : 'pause'); $('bpause').classList.toggle('on', UI.paused); }
    UI.alerts();
  };
  UI.alerts = function () {
    const G = H.G, c = UI.me(), x = c.x, out = [];
    const add = (icon, text, p, t, red) => out.push('<button class="' + (red ? 'red' : '') + '" data-a="open" data-p="' + p + '"' + (t ? ' data-t="' + t + '"' : '') + ' title="' + esc(text) + '">' + ico(icon) + '<span>' + esc(text) + '</span></button>');
    if (c.research.length < c.rs && D.TECHK.some((id) => H.E.techAvail(c, D.TECH[id]))) add('tech', 'Forschungsplatz frei', 'tech');
    if (!c.focus.cur && H.Po.tree(c).some((f) => !H.Po.focusAvail(c, f))) add('focus', 'Kein Fokus gewählt', 'focus');
    const mf = (x.mil || 0) - U.sum(c.lines, (l) => l.n); if (mf > 0) add('prod', mf + ' Rüstungsfabriken ungenutzt', 'prod', 'mil');
    const df = (x.dock || 0) - U.sum(c.yards, (y) => y.n); if (df > 0) add('dock', df + ' Werften ungenutzt', 'prod', 'yard');
    if (!c.build.length && (x.civFree || 0) > 0) add('build', 'Bauschlange leer', 'build');
    if (x.ratio) { const k = x.ratio.findIndex((r, i) => r < 0.9 && x.need[i] > 0.5); if (k >= 0) add('warn', 'Mangel: ' + (D.RES[D.RESK[k]].s || D.RES[D.RESK[k]].n), 'prod', 'res', true); }
    if (c.train.some((q) => q.wait)) add('army', 'Divisionen warten auf Ausrüstung', 'army', 'train', true);
    let cut = 0; for (const id in G.U) { const u = G.U[id]; if (u.o === c.tag && u.sup === 0) cut++; } if (cut) add('warn', cut + ' Divisionen abgeschnitten', 'army', 'arm', true);
    const blk = H.rt.block[c.tag] || 0; if (blk > 0.25) add('navy', 'Seeblockade ' + Math.round(blk * 100) + ' %', 'navy', '', true);
    if (c.goals.length) add('battle', 'Kriegsziel: ' + c.goals.map(H.W.name).join(', '), 'dip');
    if (c.pp >= 300) add('pp', 'Politische Macht ungenutzt', 'pol');
    if (c.nukes > 0) add('nuke', c.nukes + ' Atombombe(n) bereit', 'army', 'arm');
    const h = out.slice(0, 6).join('');
    if (h !== UI._al) { $('alerts').innerHTML = h; UI._al = h; }
  };
  UI.layout = function () {
    const mobile = window.innerWidth <= 760;
    document.getElementById('app').classList.toggle('pnl', !!UI.panel);
    // Provinzkarte über der Auswahlleiste stapeln, statt sie zu verdecken
    const ab = $('armybar'); document.documentElement.style.setProperty('--abH', ab && !ab.classList.contains('hidden') ? (ab.offsetHeight + 6) + 'px' : '0px');
    const sel = $('sel'), pv = $('prov');
    if (!sel.classList.contains('hidden') && !pv.classList.contains('hidden')) pv.style.bottom = (window.innerHeight - sel.getBoundingClientRect().top + 6) + 'px'; else pv.style.bottom = '';
    $('alerts').style.display = UI.panel && !mobile ? 'none' : '';
    $('tools').classList.toggle('up', !$('sel').classList.contains('hidden') || !$('prov').classList.contains('hidden'));
    if (!mobile) { const off = UI.panel ? 'calc(var(--panelW) + 14px)' : ''; $('alerts').style.left = off; }
  };

  // ---------- Zeitsteuerung ----------
  UI.setPaused = function (p) { UI.paused = p; UI._sp = null; UI.hud(); H.A.sfx(p ? 'pause' : 'unpause'); };
  UI.act.pause = () => UI.setPaused(!UI.paused);
  UI.act.faster = () => { const G = H.G; G.speed = Math.min(5, G.speed + 1); UI._sp = null; H.A.sfx('tick'); };
  UI.act.slower = () => { const G = H.G; G.speed = Math.max(1, G.speed - 1); UI._sp = null; H.A.sfx('tick'); };

  // ---------- Auswahl (Divisionen / Flotten) ----------
  UI.selUnits = function () { const G = H.G, out = []; for (const id of UI.sel) { const u = G.U[id]; if (u && u.o === G.player) out.push(u); else UI.sel.delete(id); } return out; };
  UI.select = function (ids, add) {
    if (!add) UI.sel.clear(); UI.fleet = null;
    for (const id of ids) UI.sel.add(id);
    UI.selOpen = false; UI.renderSel(); H.MV.dirty = true;
    if (ids.length) H.A.sfx('select');
  };
  UI.deselect = function () { UI.sel.clear(); UI.fleet = null; UI.selOpen = false; UI.renderSel(); H.MV.dirty = true; };
  UI.renderSel = function () {
    const G = H.G, el = $('sel'); if (!G) return;
    let html = '';
    const touch = H.MV && H.MV.touch;
    if (UI.fleet) {
      const f = G.F.find((z) => z.id === UI.fleet);
      if (!f || f.o !== G.player) { UI.fleet = null; }
      else {
        const n = H.N.count(f);
        html = '<div class="hd">' + ico('navy') + '<span>' + esc(f.n) + '</span><span class="dim sm">' + (H.N.inPort(f) ? 'im Hafen ' + esc(H.M.P[f.base].name) : esc(H.M.SZ[f.z].name) + (f.path.length ? ' → ' + esc(H.M.SZ[f.path[f.path.length - 1]].name) : '')) + '</span><button class="x" data-a="desel">' + ico('x') + '</button></div>' +
          '<div class="row wrap sm" style="margin:5px 0">' + D.SHIPK.filter((k) => n[k]).map((k) => '<span class="tag">' + n[k] + ' ' + D.SHIP[k].n + '</span>').join('') + '</div>' +
          '<div class="row wrap"><div class="seg">' + [['port', 'Hafen'], ['patrol', 'Patrouille'], ['raid', 'Handelskrieg']].map((m) => '<button data-a="fmis" data-f="' + f.id + '" data-m="' + m[0] + '" class="' + (f.mis === m[0] ? 'on' : '') + '">' + m[1] + '</button>').join('') + '</div><span class="hint">' + (touch ? 'Seezone antippen' : 'Rechtsklick auf eine Seezone') + ' = verlegen</span></div>';
      }
    }
    if (!html) {
      const us = UI.selUnits();
      if (us.length) {
        let org = 0, str = 0, mv = 0; for (const u of us) { org += u.org; str += u.str; if (u.path.length) mv++; }
        const sa = UI.selArmy ? UI.selArmy(us) : null;
        html = '<div class="hd">' + ico('army') + '<span>' + (sa ? esc(sa.n) + ' <span class="dim sm">· ' + us.length + ' Div. · ' + esc(sa.gen.n) + '</span>' : us.length + (us.length === 1 ? ' Division' : ' Divisionen')) + '</span><div style="width:74px;display:grid;gap:2px">' + UI.bar(org / us.length, 'g thin') + UI.bar(str / us.length, 'y thin') + '</div><span class="hint g">' + (mv ? mv + ' in Bewegung' : touch ? 'Ziel antippen' : 'Rechtsklick = Marschbefehl') + '</span><button class="x" data-a="desel" title="Auswahl aufheben">' + ico('x') + '</button></div>' +
          (UI.selPlanRow ? UI.selPlanRow(us, sa) : '') +
          '<div class="btns" style="margin-top:6px"><button class="btn sm" data-a="uhalt">' + ico('halt') + 'Halt</button><button class="btn sm" data-a="uhalf" ' + (us.length < 2 ? 'disabled' : '') + '>' + ico('split') + 'Hälfte</button><button class="btn sm" data-a="uarmy">' + ico('group') + 'Armee</button><button class="btn sm" data-a="ulist">' + ico('list') + (UI.selOpen ? 'Zuklappen' : 'Liste') + '</button><button class="btn sm" data-a="udisband">' + ico('trash') + 'Auflösen</button></div>';
        if (UI.selOpen) html += '<div class="list">' + us.map((u) => { const t = H.Mi.tplOf(u), a = u.army ? H.Mi.armyOf(u) : null; return '<div class="urow" data-a="uone" data-id="' + u.id + '"><span class="nm">' + esc(u.n) + '</span><span class="dim">' + (u.loc < H.M.NP ? esc(H.M.P[u.loc].name) : 'auf See') + (a ? ' · ' + esc(a.n) : '') + '</span><span class="bars">' + UI.bar(u.org, 'g thin') + UI.bar(u.str, 'y thin') + '</span></div>'; void t; }).join('') + '</div>';
      }
    }
    if (html !== UI._selH) { el.innerHTML = html; UI._selH = html; el.classList.toggle('hidden', !html); UI.layout(); }
  };
  UI.act.desel = () => UI.deselect();
  UI.act.uhalt = () => { for (const u of UI.selUnits()) { H.Mi.halt(u); u.man = H.G.hour + 72; } H.A.sfx('halt'); H.MV.dirty = true; };
  UI.act.uhalf = () => { const us = UI.selUnits(); UI.select(us.slice(0, Math.ceil(us.length / 2)).map((u) => u.id)); };
  UI.act.ulist = () => { UI.selOpen = !UI.selOpen; UI._selH = null; };
  UI.act.uone = (d) => UI.select([+d.id]);
  UI.act.udisband = () => { const us = UI.selUnits(); UI.confirm('Divisionen auflösen', us.length + ' Division(en) werden aufgelöst. Soldaten und Ausrüstung kehren in den Bestand zurück.', 'Auflösen', () => { for (const u of us) H.Mi.kill(u, 'disband'); UI.deselect(); UI.refresh(true); }, true); };
  UI.act.uarmy = () => {
    const c = UI.me();
    UI.dialog('Armee zuweisen', '<div class="btns" style="flex-direction:column;align-items:stretch">' + c.armies.map((a) => '<button class="btn" data-a="uarmyset" data-id="' + a.id + '">' + esc(a.n) + ' <span class="dim">· ' + esc(a.gen.n) + '</span></button>').join('') + '<button class="btn pri" data-a="uarmyset" data-id="new">' + ico('plus') + 'Neue Armee bilden</button><button class="btn" data-a="uarmyset" data-id="0">Keiner Armee zuordnen</button></div>', '<button class="btn" data-a="mclose">Abbrechen</button>');
  };
  UI.act.uarmyset = (d) => { const c = UI.me(); let id = d.id === 'new' ? H.Mi.newArmy(c).id : +d.id; for (const u of UI.selUnits()) u.army = id; UI.closeModal(); UI.toast(id ? 'Armee zugewiesen' : 'Aus der Armee gelöst', 'army'); };
  UI.act.fmis = (d) => { const f = H.G.F.find((z) => z.id === +d.f); if (!f) return; if (d.m === 'port') H.N.sendHome(f); else { f.mis = d.m; if (H.N.inPort(f)) H.N.order(f, f.z, d.m); } f.auto = false; H.A.sfx('order'); };

  // ---------- Provinzkarte ----------
  UI.showProv = function (pid) { UI.prov = pid; UI._provH = null; UI.renderProv(); H.MV.dirty = true; };
  UI.renderProv = function () {
    const G = H.G, el = $('prov'); if (!G) return;
    let html = '';
    const pid = UI.prov;
    if (pid >= 0 && !(UI.panel && window.innerWidth <= 760)) {
      const P = H.M.P[pid], p = G.P[pid], me = G.player, mine = p.o === me && p.c === me;
      const occ = p.c !== p.o;
      const b = (k, ic, n) => (p[k] ? '<span title="' + n + '">' + ico(ic) + p[k] + '</span>' : '');
      let units = 0, foes = 0; const vis = H.rt.vis[pid];
      for (const id of H.rt.at[pid]) { const u = G.U[id]; if (u.o === me) units++; else if (vis && H.Dp.atWar(me, u.o)) foes++; }
      const res = P.res ? D.RESK.map((k, i) => (P.res[i] ? '<span>' + (D.RES[k].s || D.RES[k].n) + ' ' + P.res[i] + '</span>' : '')).join('') : '';
      html = '<h4>' + UI.flag(p.c, 18) + '<span>' + esc(P.name) + '</span><button class="x" data-a="provx">' + ico('x') + '</button></h4>' +
        '<div class="sm dim">' + D.TERR[P.terr].n + ' · ' + esc(H.M.regions[P.region]) + (P.vp ? ' · <span class="cop">' + P.vp + ' Siegpunkte</span>' : '') + '</div>' +
        '<div class="sm" style="margin-top:3px">' + (occ ? 'Besetzt von <b>' + esc(H.W.name(p.c)) + '</b>, gehört zu ' + esc(H.W.name(p.o)) : 'Gehört zu <b>' + esc(H.W.name(p.o)) + '</b>') + (H.W.isCore(pid, me) && p.o !== me ? ' · <span class="warn">unser Kernland</span>' : '') + '</div>' +
        '<div class="bld">' + b('civ', 'civ', 'Zivilfabriken') + b('mil', 'mil', 'Rüstungsfabriken') + b('dock', 'dock', 'Werften') + b('ref', 'ref', 'Synthetikwerke') + '<span title="Infrastruktur">' + ico('infra') + p.infra + '</span>' + b('fort', 'fort', 'Festung') + b('air', 'air', 'Flugplatz') + b('port', 'port', 'Hafen') + b('aa', 'aa', 'Flak') + '</div>' +
        (res ? '<div class="bld">' + res + '</div>' : '') +
        '<div class="kv sm"><span>Bevölkerung</span><span>' + U.fmt(p.pop * 1000) + '</span><span>Bauplätze</span><span>' + H.W.usedSlots(pid) + ' / ' + H.W.slots(pid) + '</span><span>Nachschub</span><span>' + H.Mi.supplyCap(pid).toFixed(1) + '</span>' + (p.dmg > 0.02 ? '<span>Bombenschäden</span><span class="bad">' + Math.round(p.dmg * 100) + ' %</span>' : '') + (units ? '<span>Eigene Divisionen</span><span>' + units + '</span>' : '') + (foes ? '<span>Feindliche Divisionen</span><span class="bad">' + foes + '</span>' : '') + '</div>' +
        '<div class="btns" style="margin-top:7px">' + (mine ? '<button class="btn sm pri" data-a="provbuild">' + ico('build') + 'Hier bauen</button>' : '') + (units ? '<button class="btn sm" data-a="provsel">' + ico('army') + 'Truppen wählen</button>' : '') + (p.o !== me ? '<button class="btn sm" data-a="provdip" data-t="' + p.o + '">' + ico('dip') + 'Diplomatie</button>' : '') + (UI.me().nukes > 0 && H.Dp.atWar(me, p.c) ? '<button class="btn sm red" data-a="provnuke">' + ico('nuke') + 'Atomschlag</button>' : '') + '</div>';
    }
    if (html !== UI._provH) { el.innerHTML = html; UI._provH = html; el.classList.toggle('hidden', !html); UI.layout(); }
  };
  UI.act.provx = () => { UI.prov = -1; UI.renderProv(); H.MV.dirty = true; };
  UI.act.provsel = () => { const G = H.G; UI.select(H.rt.at[UI.prov].filter((id) => G.U[id].o === G.player)); };
  UI.act.provbuild = () => { UI.buildProv = UI.prov; UI.open('build'); };
  UI.act.provdip = (d) => { UI.dipTag = d.t; UI.open('dip', 'list'); };
  UI.act.provnuke = () => { const pid = UI.prov; UI.confirm('Atomschlag', 'Eine Atombombe auf ' + esc(H.M.P[pid].name) + ' abwerfen? Die Folgen sind verheerend.', 'Abwurf befehlen', () => { H.Mi.nuke(UI.me(), pid); UI.refresh(true); }, true); };

  // ---------- Kartenauswahl-Modus ----------
  UI.startPick = function (label, cb, opt) { UI.pick = { cb, opt: opt || {} }; const el = $('pick'); el.innerHTML = '<span>' + esc(label) + '</span><button data-a="pickx">' + ico('x') + '</button>'; el.classList.remove('hidden'); $('map').classList.add('pickc'); if (window.innerWidth <= 760) { UI._back = UI.panel; UI.close(); } };
  UI.endPick = function () { UI.pick = null; $('pick').classList.add('hidden'); $('map').classList.remove('pickc'); if (UI._back) { UI.open(UI._back); UI._back = null; } };
  UI.act.pickx = () => UI.endPick();

  // ---------- Einstellungen ----------
  UI.loadCfg = function () { try { const s = localStorage.getItem('hoc_cfg'); if (s) Object.assign(UI.cfg, JSON.parse(s)); } catch (e) { /* egal */ } H.A.setVol('mus', UI.cfg.mus); H.A.setVol('sfx', UI.cfg.sfx); };
  UI.saveCfg = function () { try { localStorage.setItem('hoc_cfg', JSON.stringify(UI.cfg)); } catch (e) { /* egal */ } };

  // ---------- Start ----------
  UI.init = function () {
    UI.loadCfg();
    $('menu').innerHTML = MENU.map((m) => '<button data-a="open" data-p="' + m[0] + '" title="' + m[1] + '">' + ico(m[0] === 'sys' ? 'menu' : m[0]) + '<span class="l">' + m[1] + '</span></button>').join('');
    $('pclose').innerHTML = ico('x'); $('bslow').innerHTML = ico('minus'); $('bfast').innerHTML = ico('plus');
    $('tools').innerHTML = '<button data-a="mapmode" title="Kartenmodus">' + ico('layers') + '</button><button data-a="gohome" title="Zur Hauptstadt (Pos1)">' + ico('home') + '</button><button class="zoom" data-a="zoom" data-d="1" title="Vergrößern">' + ico('zin') + '</button><button class="zoom" data-a="zoom" data-d="-1" title="Verkleinern">' + ico('zout') + '</button>';
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
      const fn = UI.act[el.dataset.a]; if (!fn) return;
      H.A.unlock();
      if (!el.closest('#menu') && !el.dataset.q && el.classList.contains('btn')) H.A.sfx('click');
      fn(el.dataset, el, e);
      if (UI.started) UI.refresh(true);
    });
    const onChg = (e) => { const el = e.target.closest('[data-c]'); if (!el) return; const fn = UI.chg[el.dataset.c]; if (fn) { fn(el.value, el, e); if (e.type === 'change' && UI.started) UI.refresh(true); } };
    document.addEventListener('change', onChg); document.addEventListener('input', onChg);
    const pn = $('panel');
    pn.addEventListener('pointerdown', () => { UI.hold = true; }); window.addEventListener('pointerup', () => { setTimeout(() => { UI.hold = false; }, 120); }); window.addEventListener('pointercancel', () => { UI.hold = false; });
    H.on('toast', (t, k) => UI.toast(t, k));
    H.on('news', tick);
    H.on('event', () => { if (UI.started) UI.nextEvent(); });
    H.on('day', () => { UI.dirty = true; if (H.G.evq.length) UI.nextEvent(); });
    H.on('gameover', () => { const G = H.G; UI.modal('<div class="evban"></div><header><h2>Niederlage</h2></header><div class="bd"><p>' + esc(G.over.why) + '</p></div><footer><button class="btn pri" data-a="tomenu">Zum Hauptmenü</button></footer>'); H.A.sfx('defeat'); });
    window.addEventListener('resize', () => { UI.layout(); UI._provH = null; UI.dirty = true; });
  };
})();
