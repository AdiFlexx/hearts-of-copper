/* Hearts of Copper – Oberfläche: Symbole, Flaggen, Kopfleiste, Meldungen, Dialoge, Auswahl */
(function () {
  'use strict';
  const H = window.HOC, D = H.D, U = H.U;
  const UI = (H.UI = { panel: null, tab: {}, sel: new Set(), fleet: null, prov: -1, pick: null, paused: true, P: {}, act: {}, chg: {}, cfg: { mus: 0.6, sfx: 0.8, autosave: true, tut: true }, dirty: true, hold: false, lastRender: 0, modalOpen: false, started: false });
  const $ = (id) => document.getElementById(id);
  UI.$ = $;
  const esc = U.esc;
  UI.me = () => H.G && H.G.C[H.G.player];

  // ---------- Nur ändern, was sich wirklich geändert hat ----------
  // Statt innerHTML komplett zu ersetzen, wird der vorhandene Baum angeglichen: kein Flackern,
  // Scrollposition, Hover, Animationen und angefangene Klicks bleiben erhalten.
  const tplEl = document.createElement('template');
  function morphAttrs(a, b) {
    const ba = b.attributes; for (let i = ba.length - 1; i >= 0; i--) { const n = ba[i].name, v = ba[i].value; if (a.getAttribute(n) !== v) a.setAttribute(n, v); }
    const aa = a.attributes; for (let i = aa.length - 1; i >= 0; i--) { const n = aa[i].name; if (!b.hasAttribute(n)) a.removeAttribute(n); }
  }
  function morphKids(a, b) {
    let x = a.firstChild, y = b.firstChild;
    while (y) {
      const ny = y.nextSibling;
      if (!x) { a.appendChild(y); y = ny; continue; }
      const nx = x.nextSibling;
      if (x.nodeType === y.nodeType && x.nodeName === y.nodeName && (x.nodeType !== 1 || (x.id || '') === (y.id || ''))) {
        if (x.nodeType === 1) {
          const tag = x.nodeName, focused = document.activeElement === x;
          const want = tag === 'SELECT' ? ((y.querySelector('option[selected]') || y.querySelector('option') || {}).value) : null;
          morphAttrs(x, y);
          if (tag === 'INPUT') { if (!focused && x.value !== y.value) x.value = y.value; if (x.checked !== y.checked) x.checked = y.checked; }
          else if (tag === 'TEXTAREA') { if (!focused && x.value !== y.value) x.value = y.value; }
          else { morphKids(x, y); if (tag === 'SELECT' && !focused && want !== undefined && x.value !== want) x.value = want; }
        } else if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue;
      } else a.replaceChild(y, x);
      x = nx; y = ny;
    }
    while (x) { const nx = x.nextSibling; a.removeChild(x); x = nx; }
  }
  UI.morph = function (el, html) { tplEl.innerHTML = html; morphKids(el, tplEl.content); tplEl.innerHTML = ''; };

  // ---------- Symbole ----------
  const IC = {
    pol: '<path class="d" d="M8 9a4 4 0 0 1 8 0zM4 17.5h16V20H4z"/><path d="M12 3.2V5M8 9a4 4 0 0 1 8 0M3.5 9h17M6 11.5v5.5M10 11.5v5.5M14 11.5v5.5M18 11.5v5.5M4 17.5h16M3 20.5h18"/>',
    tech: '<path class="d" d="M6.6 15h10.8l2 3.4a1.7 1.7 0 0 1-1.5 2.6H6.1a1.7 1.7 0 0 1-1.5-2.6z"/><path d="M9.2 3h5.6M10.3 3v6.2L4.6 18.4A1.7 1.7 0 0 0 6.1 21h11.8a1.7 1.7 0 0 0 1.5-2.6L13.7 9.2V3M6.8 15h10.4"/><circle class="s" cx="10.6" cy="18.2" r="1"/><circle class="s" cx="13.8" cy="17.3" r=".75"/>',
    focus: '<circle class="d" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path class="s" d="M12 4.2l2.1 5.7 5.7 2.1-5.7 2.1-2.1 5.7-2.1-5.7L4.2 12l5.7-2.1z"/><circle cx="12" cy="12" r="1" fill="#000" fill-opacity=".35" stroke="none"/>',
    dip: '<circle class="d" cx="12" cy="10" r="6.8"/><circle cx="12" cy="10" r="6.8"/><path d="M5.4 7.8h13.2M5.4 12.2h13.2M12 3.2c-2.6 2.1-2.6 11.5 0 13.6M12 3.2c2.6 2.1 2.6 11.5 0 13.6M19.6 4.3A9 9 0 0 1 6.4 17.5M12 19v2M8.5 21.2h7"/>',
    build: '<path class="d" d="M15.8 10.4h3.4V13h-3.4zM2.5 4.6H5V7H2.5z"/><path d="M3.5 21h8M6 21V4.6M9 21V4.6M6 7.5l3 3M9 10.5l-3 3M6 13.5l3 3M9 16.5l-3 3M2.5 4.6h19M2.5 4.6L7.5 2l14 2.6M17.5 4.6v5.8M15.8 10.4h3.4V13h-3.4z"/>',
    prod: '<path class="d" d="M3 12.6l4.4 2.8v-2.8l4.4 2.8v-2.8l4.4 2.8V21H3z"/><path d="M3 21v-8.4l4.4 2.8v-2.8l4.4 2.8v-2.8l4.4 2.8V7.5h3.6V21M2 21h20M5.8 18h2M10.2 18h2"/><path d="M18 4.8c.3-1.4 2-1 2.4-2.3"/>',
    army: '<path class="d" d="M3 15.4l1.9-.3C5.2 10 8.4 6.7 12.5 6.7c4.2 0 7 3.4 7 8l2.6 3.9C16 18.6 8.6 17.4 3 15.4z"/><path d="M3 15.4l1.9-.3C5.2 10 8.4 6.7 12.5 6.7c4.2 0 7 3.4 7 8l2.6 3.9C16 18.6 8.6 17.4 3 15.4zM4.9 15.1c4.6 1.3 9.6 1.9 14.6 1.9"/><circle class="s" cx="15.6" cy="11.4" r="1"/>',
    air: '<path class="d" d="M2.5 11.2l9.2-1.4h.6l9.2 1.4v2.3l-9.2.7h-.6l-9.2-.7z"/><path d="M12 3.6c.8 0 1.2 1.2 1.2 2.6v11.6l2.8 1.6v1.3l-4-.7-4 .7v-1.3l2.8-1.6V6.2c0-1.4.4-2.6 1.2-2.6zM2.5 11.2l9.2-1.4M21.5 11.2l-9.2-1.4M2.5 11.2v2.3l8.5.7M21.5 11.2v2.3l-8.5.7M9.4 3h5.2"/>',
    navy: '<path class="d" d="M2 14.5h20l-2.4 4.5H4.6z"/><path d="M2 14.5h20l-2.4 4.5H4.6zM6.5 14.5v-2.4h3.6V9h3.8v3.1h3.6v2.4M12 9V4.5M10.2 6.2h3.6M17.5 12.4l3.3-.9M6.5 12.4l-3.3-.9"/>',
    trade: '<path d="M4 8.5h14M14.5 5L18 8.5 14.5 12M20 15.5H6M9.5 12L6 15.5 9.5 19"/>',
    menu: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    pause: '<rect class="s" x="6.3" y="5" width="4" height="14" rx="1"/><rect class="s" x="13.7" y="5" width="4" height="14" rx="1"/>',
    play: '<path class="s" d="M7.5 5c0-.9 1-1.4 1.7-.9l9.9 6.9c.7.5.7 1.5 0 2l-9.9 6.9c-.7.5-1.7 0-1.7-.9z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    fast: '<path class="s" d="M3.5 6.4c0-.8.9-1.2 1.5-.8l7 5.6c.5.4.5 1.2 0 1.6l-7 5.6c-.6.4-1.5 0-1.5-.8zM12 6.4c0-.8.9-1.2 1.5-.8l7 5.6c.5.4.5 1.2 0 1.6l-7 5.6c-.6.4-1.5 0-1.5-.8z"/>',
    slow: '<path class="s" d="M20.5 6.4c0-.8-.9-1.2-1.5-.8l-7 5.6c-.5.4-.5 1.2 0 1.6l7 5.6c.6.4 1.5 0 1.5-.8zM12 6.4c0-.8-.9-1.2-1.5-.8l-7 5.6c-.5.4-.5 1.2 0 1.6l7 5.6c.6.4 1.5 0 1.5-.8z"/>',
    pp: '<path class="d" d="M8.7 13.4L7.2 21.5l4.8-2.5 4.8 2.5-1.5-8.1z"/><path d="M8.7 13.4L7.2 21.5l4.8-2.5 4.8 2.5-1.5-8.1"/><circle class="d" cx="12" cy="8.6" r="6"/><circle cx="12" cy="8.6" r="6"/><path class="s" d="M12.00 5.30L12.88 7.69L15.42 7.79L13.43 9.36L14.12 11.81L12.00 10.40L9.88 11.81L10.57 9.36L8.58 7.79L11.12 7.69z"/>',
    stab: '<path class="d" d="M12 2.8l8 3v6.1c0 5-3.4 8.2-8 9.3-4.6-1.1-8-4.3-8-9.3V5.8z"/><path d="M12 2.8l8 3v6.1c0 5-3.4 8.2-8 9.3-4.6-1.1-8-4.3-8-9.3V5.8zM12 2.8v18.4M4 11.2h16"/>',
    ws: '<path class="d" d="M7.2 21v-3.3C5.8 16.6 5 15 5 13.2V10a1.6 1.6 0 0 1 3.2 0V8.9a1.6 1.6 0 0 1 3.2 0v-.4a1.6 1.6 0 0 1 3.2 0v.4a1.6 1.6 0 0 1 3.2 0v4.9c0 1.8-.8 3.2-2 4.1V21z"/><path d="M7.2 21v-3.3C5.8 16.6 5 15 5 13.2V10a1.6 1.6 0 0 1 3.2 0V8.9a1.6 1.6 0 0 1 3.2 0v-.4a1.6 1.6 0 0 1 3.2 0v.4a1.6 1.6 0 0 1 3.2 0v4.9c0 1.8-.8 3.2-2 4.1V21M8.2 10v2.4M11.4 8.9v3M14.6 8.9v3M5 13.1c1.7-1.2 4.6-1.4 6.6.5"/>',
    mp: '<path class="d" d="M4.5 21c0-4.2 3.4-7.4 7.5-7.4s7.5 3.2 7.5 7.4z"/><path d="M4.5 21c0-4.2 3.4-7.4 7.5-7.4s7.5 3.2 7.5 7.4M9.6 13.9l2.4 3 2.4-3"/><circle cx="12" cy="7.6" r="3.6"/>',
    mil: '<path class="d" d="M9 9.6c0-3.5 1.4-6 3-7.1 1.6 1.1 3 3.6 3 7.1V19H9z"/><path d="M9 9.6c0-3.5 1.4-6 3-7.1 1.6 1.1 3 3.6 3 7.1V19H9zM9 10h6M9 16h6M7.8 19h8.4v2.3H7.8z"/>',
    dock: '<path class="d" d="M2.5 14.2h13.5l-2.2 4H4.6z"/><path d="M2.5 14.2h13.5l-2.2 4H4.6zM6 14.2v-2.4h5.5v2.4M19.5 21V4.5h-8.5M19.5 4.5l2 2M14 4.5v4.2M2 21h20"/><path class="s" d="M12.8 8.7h2.4v1.8h-2.4z"/>',
    oil: '<path class="d" d="M12 2.8c4 5 6 8 6 11.2a6 6 0 0 1-12 0c0-3.2 2-6.2 6-11.2z"/><path d="M12 2.8c4 5 6 8 6 11.2a6 6 0 0 1-12 0c0-3.2 2-6.2 6-11.2zM9 14.4a3 3 0 0 0 2.6 3"/>',
    steel: '<path class="d" d="M4.5 4.5h15v3.2h-5.4v8.6h5.4v3.2h-15v-3.2h5.4V7.7H4.5z"/><path d="M4.5 4.5h15v3.2h-5.4v8.6h5.4v3.2h-15v-3.2h5.4V7.7H4.5z"/>',
    tension: '<path class="d" d="M12 2.5c1 4 6 5.6 6 11.5a6 6 0 0 1-12 0c0-3 1.6-4.4 2.4-6.6 1.6 1 2.6 2.4 3 3.9.6-2.1.3-5.2.6-8.8z"/><path d="M12 2.5c1 4 6 5.6 6 11.5a6 6 0 0 1-12 0c0-3 1.6-4.4 2.4-6.6 1.6 1 2.6 2.4 3 3.9.6-2.1.3-5.2.6-8.8zM12 20a2.5 2.5 0 0 1-2.5-2.5c0-1.6 1.3-2.4 2.5-4 1.2 1.6 2.5 2.4 2.5 4A2.5 2.5 0 0 1 12 20z"/>',
    warn: '<path class="d" d="M10.3 3.9a2 2 0 0 1 3.4 0l8 13.8a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3z"/><path d="M10.3 3.9a2 2 0 0 1 3.4 0l8 13.8a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3zM12 9v5"/><circle class="s" cx="12" cy="17.1" r="1.1"/>',
    info: '<circle class="d" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle class="s" cx="12" cy="7.6" r="1.15"/>',
    layers: '<path class="d" d="M12 3l9 5-9 5-9-5z"/><path d="M12 3l9 5-9 5-9-5zM3 12.3l9 5 9-5M3 16.3l9 5 9-5"/>',
    zin: '<circle class="d" cx="10.5" cy="10.5" r="6.5"/><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.3 15.3L21 21M7.5 10.5h6M10.5 7.5v6"/>',
    zout: '<circle class="d" cx="10.5" cy="10.5" r="6.5"/><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.3 15.3L21 21M7.5 10.5h6"/>',
    target: '<circle cx="12" cy="12" r="7"/><circle class="s" cx="12" cy="12" r="2"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
    save: '<path class="d" d="M7 3.5h8V9H7z"/><path d="M4.5 3.5h12l3 3v14h-15zM7 3.5V9h8V3.5M7.5 20.5V14h9v6.5"/>',
    sound: '<path class="d" d="M3.5 9.5v5h3.8l4.7 4V5.5l-4.7 4z"/><path d="M3.5 9.5v5h3.8l4.7 4V5.5l-4.7 4zM15.5 9.2a4 4 0 0 1 0 5.6M18.3 6.6a7.6 7.6 0 0 1 0 10.8"/>',
    help: '<circle class="d" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M9.4 9.4a2.7 2.7 0 1 1 3.8 2.4c-.8.4-1.2 1-1.2 1.8v.5"/><circle class="s" cx="12" cy="17.1" r="1.1"/>',
    trash: '<path class="d" d="M6 7h12l-1 13.5H7z"/><path d="M4 7h16M9.5 7V4h5v3M6 7l1 13.5h10L18 7M10 10.5v6.5M14 10.5v6.5"/>',
    up: '<path d="M12 19.5V5M5.5 11.5L12 5l6.5 6.5"/>',
    down: '<path d="M12 4.5V19M5.5 12.5L12 19l6.5-6.5"/>',
    check: '<path d="M4.5 12.5l4.5 4.5L19.5 6.5"/>',
    lock: '<rect class="d" x="5" y="10.5" width="14" height="10.5" rx="2"/><rect x="5" y="10.5" width="14" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5M12 14.5V17"/>',
    clock: '<circle class="d" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    flag: '<path class="d" d="M6 4.5c3-1.5 5 1.5 8 0s4-.5 5 0v8c-1-.5-2-1.5-5 0s-5-1.5-8 0z"/><path d="M6 21.5V3.5M6 4.5c3-1.5 5 1.5 8 0s4-.5 5 0v8c-1-.5-2-1.5-5 0s-5-1.5-8 0"/>',
    battle: '<path d="M4 4l10.6 10.6M20 4L9.4 14.6M12.4 17.6l5.2-5.2M6.4 12.4l5.2 5.2M15.8 15.8l4 4M8.2 15.8l-4 4"/><path class="s" d="M3 3h2.6l9.4 9.4-1.3 1.3L3 5.6zM21 3h-2.6L9 12.4l1.3 1.3L21 5.6z" opacity=".35"/>',
    halt: '<rect class="s" x="5.5" y="5.5" width="13" height="13" rx="2"/>',
    split: '<path d="M12 3v6.5M12 9.5l-6 5.5v6M12 9.5l6 5.5v6"/><circle class="s" cx="12" cy="9.5" r="1.7"/>',
    group: '<circle class="d" cx="8.5" cy="8" r="3.2"/><circle cx="8.5" cy="8" r="3.2"/><circle cx="16.5" cy="9" r="2.6"/><path class="d" d="M2.5 20c0-3.4 2.7-6 6-6s6 2.6 6 6z"/><path d="M2.5 20c0-3.4 2.7-6 6-6s6 2.6 6 6M15 14.3c.5-.1 1-.2 1.5-.2 2.8 0 5 2.2 5 5"/>',
    list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle class="s" cx="4.8" cy="6.5" r="1.25"/><circle class="s" cx="4.8" cy="12" r="1.25"/><circle class="s" cx="4.8" cy="17.5" r="1.25"/>',
    gear: '<path class="d" d="M19.02 10.38L21.41 10.68L21.41 13.32L19.02 13.62L18.11 15.82L19.59 17.72L17.72 19.59L15.82 18.11L13.62 19.02L13.32 21.41L10.68 21.41L10.38 19.02L8.18 18.11L6.28 19.59L4.41 17.72L5.89 15.82L4.98 13.62L2.59 13.32L2.59 10.68L4.98 10.38L5.89 8.18L4.41 6.28L6.28 4.41L8.18 5.89L10.38 4.98L10.68 2.59L13.32 2.59L13.62 4.98L15.82 5.89L17.72 4.41L19.59 6.28L18.11 8.18z"/><path d="M19.02 10.38L21.41 10.68L21.41 13.32L19.02 13.62L18.11 15.82L19.59 17.72L17.72 19.59L15.82 18.11L13.62 19.02L13.32 21.41L10.68 21.41L10.38 19.02L8.18 18.11L6.28 19.59L4.41 17.72L5.89 15.82L4.98 13.62L2.59 13.32L2.59 10.68L4.98 10.38L5.89 8.18L4.41 6.28L6.28 4.41L8.18 5.89L10.38 4.98L10.68 2.59L13.32 2.59L13.62 4.98L15.82 5.89L17.72 4.41L19.59 6.28L18.11 8.18z"/><circle cx="12" cy="12" r="3"/>',
    fort: '<path class="d" d="M4 21V9h3V6h3v3h4V6h3v3h3v12z"/><path d="M4 21V9h3V6h3v3h4V6h3v3h3v12zM10 21v-4.5a2 2 0 0 1 4 0V21M2.5 21h19"/>',
    infra: '<path d="M8.5 3L5 21M15.5 3L19 21M7.8 6.5h8.4M7 10.7h10M6.2 15.2h11.6M5.3 19.6h13.4"/>',
    eye: '<path class="d" d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><circle class="s" cx="12" cy="12" r="1.2"/>',
    music: '<path d="M9 18V5.5l11-2V16"/><circle class="d" cx="6" cy="18" r="3"/><circle cx="6" cy="18" r="3"/><circle class="d" cx="17" cy="16" r="3"/><circle cx="17" cy="16" r="3"/>',
    home: '<path class="d" d="M5 10.5V21h14V10.5L12 4.3z"/><path d="M3 11.5l9-8 9 8M5 10v11h14V10M10 21v-5.5h4V21"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    star: '<path class="s" d="M12.00 3.40L14.23 9.33L20.56 9.62L15.61 13.57L17.29 19.68L12.00 16.20L6.71 19.68L8.39 13.57L3.44 9.62L9.77 9.33z"/>',
    civ: '<path class="d" d="M3 21v-8.6l4.4 2.8v-2.8l4.4 2.8v-2.8l4.4 2.8 4.8-.1V21z"/><path d="M3 21v-8.6l4.4 2.8v-2.8l4.4 2.8v-2.8l4.4 2.8H21V21M2 21h20M6 18h2M10.4 18h2M14.8 18h2"/>',
    ref: '<path class="d" d="M3 21v-7a3 3 0 0 1 6 0v7z"/><path d="M3 21v-7a3 3 0 0 1 6 0v7M12 21V6h3v15M15 9.5h2.5M17.5 21V11h3v10M2 21h20M13.5 2.8V6"/>',
    aa: '<path class="d" d="M4 20.5h10l-1.6-3H5.6z"/><path d="M4 20.5h10l-1.6-3H5.6zM9 17.5V16M10.4 12.6l9.1-9.1M11.8 13.6l2.6-2.6"/><circle cx="9" cy="14" r="2"/>',
    port: '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M4.5 13H3c0 4.6 4 8 9 8s9-3.4 9-8h-1.5M8.5 10.5h7"/>',
    hub: '<path class="d" d="M4 9.5h16V20H4z"/><path d="M4 9.5h16V20H4zM4 9.5L12 4l8 5.5M12 9.5V20M8 13.5h2M14 13.5h2"/>',
    sword: '<path class="d" d="M20.5 3.5l-.8 4.3L9.4 18.1 5.9 14.6 16.2 4.3z"/><path d="M20.5 3.5l-.8 4.3L9.4 18.1 5.9 14.6 16.2 4.3zM4.6 12.6l6.8 6.8M7.3 17.3l-3.8 3.8"/>',
    front: '<path d="M2.5 17h19"/><path class="s" d="M4.3 17l2-4.8 2 4.8zM10 17l2-4.8 2 4.8zM15.7 17l2-4.8 2 4.8z"/>',
    offense: '<path d="M3.5 20c5.5-1.5 10-5.8 12.6-11.4"/><path class="s" d="M12.3 7.9l7.2-3.4.3 7.8z"/>',
    edit: '<path class="d" d="M4 20h4L19 9l-4-4L4 16z"/><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
    nuke: '<circle class="s" cx="12" cy="12" r="2.2"/><path class="s" d="M12 3a9 9 0 0 0-4.5 1.2l2.7 4.7a3.6 3.6 0 0 1 3.6 0l2.7-4.7A9 9 0 0 0 12 3zM3.3 14.3A9 9 0 0 0 7.5 19.8l2.7-4.7a3.6 3.6 0 0 1-1.8-3.1H3a9 9 0 0 0 .3 2.3zM20.7 14.3a9 9 0 0 1-4.2 5.5l-2.7-4.7a3.6 3.6 0 0 0 1.8-3.1H21a9 9 0 0 1-.3 2.3z"/>',
  };
  const FILLED = {};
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
  UI.evBan = () => '<div class="evban"><span>Lagebericht</span><span>' + (H.G ? U.dateStr(H.G.hour, true) : '') + '</span></div>';
  UI.modal = function (html, cls) { const m = $('modal'); if (!cls && html.indexOf('class="evban"') >= 0) cls = 'paper'; m.innerHTML = '<div class="dlg ' + (cls || '') + '">' + html + '</div>'; m.classList.remove('hidden'); UI.modalOpen = true; };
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
      UI.modal(UI.evBan() + '<header><h2>' + esc(t.title) + '</h2></header><div class="bd"><p>' + esc(t.text) + '</p></div><footer>' + t.o.map((o, i) => '<button class="opt" data-a="evopt" data-i="' + i + '"><b>' + esc(o.t) + '</b><span>' + esc(o.d || '') + '</span></button>').join('') + '</footer>');
      H.A.sfx('event');
    } else if (e.k === 'peace') {
      const L = G.C[e.loser], n = H.W.name(e.loser);
      UI.modal(UI.evBan() + '<header>' + UI.flag(e.loser, 26) + '<h2>' + esc(n) + ' ist besiegt</h2></header><div class="bd"><p>' + esc(n) + ' hat kapituliert. Als wichtigste Siegermacht entscheiden Sie über das Schicksal des Landes.</p><p class="dim sm">Gebiete, auf die Sie oder Ihre Verbündeten Anspruch erheben, wechseln in jedem Fall den Besitzer.</p></div><footer>' +
        '<button class="opt" data-a="peace" data-o="annex"><b>Annektieren</b><span>Das Land wird aufgelöst. Jeder Sieger behält, was er besetzt hält – der Rest fällt an Sie.</span></button>' +
        '<button class="opt" data-a="peace" data-o="puppet"><b>Vasallenstaat errichten</b><span>' + esc(n) + ' behält sein Gebiet, übernimmt Ihre Staatsform und folgt Ihnen in jeden Krieg.</span></button>' +
        '<button class="opt" data-a="peace" data-o="regime"><b>Neue Regierung einsetzen</b><span>' + esc(n) + ' bleibt unabhängig, übernimmt Ihre Staatsform und tritt Ihrem Bündnis bei. Früher eroberte Staaten werden befreit.</span></button></footer>');
      void L; H.A.sfx('victory');
    } else if (e.k === 'victory') {
      UI.modal(UI.evBan() + '<header><h2>Sieg!</h2></header><div class="bd"><p>Keine rivalisierende Großmacht steht Ihnen mehr im Weg. ' + esc(H.W.name(G.player)) + ' bestimmt die Ordnung der Welt.</p>' + UI.summaryHtml() + '</div><footer><button class="btn pri" data-a="evok">Weiterspielen</button></footer>');
      H.A.sfx('victory');
    } else if (e.k === 'end') {
      UI.modal(UI.evBan() + '<header><h2>1. Januar 1950</h2></header><div class="bd"><p>Die Chronik endet hier. So steht Ihr Land da:</p>' + UI.summaryHtml() + '</div><footer><button class="btn pri" data-a="evok">Weiterspielen</button></footer>');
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
    if (UI._pico !== id) { UI._pico = id; $('ptitle').textContent = p.t; $('pico').innerHTML = ico(p.i); }
    const tabs = typeof p.tabs === 'function' ? p.tabs(c) : p.tabs;
    let tab = UI.tab[id]; if (tabs && (!tab || !tabs.some((t) => t[0] === tab))) tab = UI.tab[id] = tabs[0][0];
    const th = tabs ? tabs.map((t) => '<button data-a="tab" data-t="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + '</button>').join('') : '';
    if (th !== UI._lastTabs) { UI.morph($('ptabs'), th); UI._lastTabs = th; }
    let html; try { html = p.r(c, tab); } catch (e) { console.error(e); html = '<div class="empty">Anzeigefehler: ' + esc(e.message) + '</div>'; }
    if (html !== UI._last) {
      const b = $('pbody'); const st = b.scrollTop; const ft = $('ftree'); const fs = ft ? [ft.scrollLeft, ft.scrollTop, ft.dataset.k] : null;
      const ae = document.activeElement; const keep = ae && ae.id && b.contains(ae) ? [ae.id, ae.selectionStart] : null;
      UI.morph(b, html); if (b.scrollTop !== st) b.scrollTop = st; UI._last = html;
      // Baumansichten behalten ihre Scrollposition, solange derselbe Baum/Reiter gezeigt wird
      const ft2 = $('ftree'); if (ft2 && fs && fs[2] === ft2.dataset.k) { if (ft2.scrollLeft !== fs[0]) ft2.scrollLeft = fs[0]; if (ft2.scrollTop !== fs[1]) ft2.scrollTop = fs[1]; } else if (ft2 && p.after) p.after(c, tab);
      if (keep && document.activeElement !== $(keep[0])) { const el = $(keep[0]); if (el) { el.focus(); try { el.setSelectionRange(keep[1], keep[1]); } catch (e) { /* egal */ } } }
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
    if (h !== UI._chips) { UI.morph($('chips'), h); UI._chips = h; }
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
    if (h !== UI._al) { UI.morph($('alerts'), h); UI._al = h; }
  };
  UI.layout = function () {
    const mobile = window.innerWidth <= 760;
    document.getElementById('app').classList.toggle('pnl', !!UI.panel);
    // Baumansichten (Fokus, Forschung) bekommen ein breites Panel
    document.getElementById('app').classList.toggle('widep', !!(UI.panel && UI.P[UI.panel] && UI.P[UI.panel].wide));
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
          '<div class="row wrap sm" style="margin:5px 0">' + D.SHIPK.filter((k) => n[k]).map((k) => '<span class="tag">' + UI.ico(UI.SHIPIC ? UI.SHIPIC[k] : 'navy') + n[k] + ' ' + D.SHIP[k].n + '</span>').join('') + '</div>' +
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
    if (html !== UI._selH) { UI.morph(el, html); UI._selH = html; el.classList.toggle('hidden', !html); UI.layout(); }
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
        '<div class="sm dim">' + D.TERR[P.terr].n + ' · ' + (H.M.ST && H.M.ST[P.st] && H.M.ST[P.st].name !== P.name ? 'Region ' + esc(H.M.ST[P.st].name) + ' · ' : '') + esc(H.M.regions[P.region]) + (P.vp ? ' · <span class="cop">' + P.vp + ' Siegpunkte</span>' : '') + '</div>' +
        '<div class="sm" style="margin-top:3px">' + (occ ? 'Besetzt von <b>' + esc(H.W.name(p.c)) + '</b>, gehört zu ' + esc(H.W.name(p.o)) : 'Gehört zu <b>' + esc(H.W.name(p.o)) + '</b>') + (H.W.isCore(pid, me) && p.o !== me ? ' · <span class="warn">unser Kernland</span>' : '') + '</div>' +
        '<div class="bld">' + b('civ', 'civ', 'Zivilfabriken') + b('mil', 'mil', 'Rüstungsfabriken') + b('dock', 'dock', 'Werften') + b('ref', 'ref', 'Synthetikwerke') + '<span title="Infrastruktur">' + ico('infra') + p.infra + '</span>' + b('fort', 'fort', 'Festung') + b('air', 'air', 'Flugplatz') + b('port', 'port', 'Hafen') + b('hub', 'hub', 'Versorgungszentrum') + b('aa', 'aa', 'Flak') + '</div>' +
        (res ? '<div class="bld">' + res + '</div>' : '') +
        '<div class="kv sm"><span>Bevölkerung</span><span>' + U.fmt(p.pop * 1000) + '</span><span>Bauplätze</span><span>' + H.W.usedSlots(pid) + ' / ' + H.W.slots(pid) + '</span><span>Nachschub</span><span>' + H.Mi.supplyCap(pid).toFixed(1) + '</span>' + (p.dmg > 0.02 ? '<span>Bombenschäden</span><span class="bad">' + Math.round(p.dmg * 100) + ' %</span>' : '') + (units ? '<span>Eigene Divisionen</span><span>' + units + '</span>' : '') + (foes ? '<span>Feindliche Divisionen</span><span class="bad">' + foes + '</span>' : '') + '</div>' +
        '<div class="btns" style="margin-top:7px">' + (mine ? '<button class="btn sm pri" data-a="provbuild">' + ico('build') + 'Hier bauen</button>' : '') + (units ? '<button class="btn sm" data-a="provsel">' + ico('army') + 'Truppen wählen</button>' : '') + (p.o !== me ? '<button class="btn sm" data-a="provdip" data-t="' + p.o + '">' + ico('dip') + 'Diplomatie</button>' : '') + (UI.me().nukes > 0 && H.Dp.atWar(me, p.c) ? '<button class="btn sm red" data-a="provnuke">' + ico('nuke') + 'Atomschlag</button>' : '') + '</div>';
    }
    if (html !== UI._provH) { UI.morph(el, html); UI._provH = html; el.classList.toggle('hidden', !html); UI.layout(); }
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
    H.on('gameover', () => { const G = H.G; UI.modal(UI.evBan() + '<header><h2>Niederlage</h2></header><div class="bd"><p>' + esc(G.over.why) + '</p></div><footer><button class="btn pri" data-a="tomenu">Zum Hauptmenü</button></footer>'); H.A.sfx('defeat'); });
    window.addEventListener('resize', () => { UI.layout(); UI._provH = null; UI.dirty = true; });
  };
})();
