/* Hearts of Copper – Musik und Soundeffekte (Web Audio; funktioniert auch auf iPhone/iPad nach der ersten Berührung) */
(function () {
  'use strict';
  const H = (window.HOC = window.HOC || {});
  const A = (H.A = { cfg: { mus: 0.6, sfx: 0.8 }, ready: false, state: null });
  const MUSIC = { menu: ['theme'], peace: ['peace1', 'peace2', 'theme', 'peace1', 'peace2'], war: ['war1', 'war2', 'war1', 'war2', 'theme'] };
  const WAV = { click: 1, close: 1, open: 1, pause: 1, queue: 1, select: 1, tab: 1, tap: 1, tick: 1 };
  // Mindestabstand je Effekt (ms), damit sich nichts überschlägt
  const GAP = { built: 1500, notify: 900, tech: 1200, focus: 1500, ready: 1200, battle: 7000, capture: 2500, alarm: 6000, move: 120, attack: 200, click: 35, tap: 35, tick: 30, select: 60, order: 400, war: 2500, event: 800 };
  const VOL = { click: 0.55, tap: 0.45, tick: 0.35, tab: 0.5, open: 0.55, close: 0.5, select: 0.6, queue: 0.6, battle: 0.55, nuke: 0.9, move: 0.7, notify: 0.6, built: 0.65, unpause: 0.6, pause: 0.6 };
  let ctx = null, master = null, musGain = null, sfxGain = null;
  // Direkt von der Festplatte geöffnet (file://): Browser sperren Web Audio für lokale Dateien – dann einfache Audio-Elemente
  const FILE = location.protocol === 'file:';
  function elFade(a, to, d) { const from = a.volume, t0 = performance.now(); const st = () => { const k = Math.min(1, (performance.now() - t0) / (d * 1000)); a.volume = Math.max(0, Math.min(1, from + (to - from) * k)); if (k < 1) requestAnimationFrame(st); }; st(); }
  const buf = {}, loading = {}, last = {};
  let el = [null, null], src = [null, null], gains = [null, null], cur = 0, curName = null, timer = 0, playlistI = {}, fadeT = 0;

  function makeCtx() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.connect(ctx.destination);
    // sanfter Kompressor gegen Lautstärkespitzen
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
    comp.connect(master);
    musGain = ctx.createGain(); musGain.gain.value = A.cfg.mus * 0.85; musGain.connect(comp);
    sfxGain = ctx.createGain(); sfxGain.gain.value = A.cfg.sfx; sfxGain.connect(comp);
    for (let i = 0; i < 2; i++) {
      const a = new Audio(); a.preload = 'auto'; a.setAttribute('playsinline', '');
      el[i] = a; gains[i] = ctx.createGain(); gains[i].gain.value = 0; gains[i].connect(musGain);
      if (!FILE) try { src[i] = ctx.createMediaElementSource(a); src[i].connect(gains[i]); } catch (e) { src[i] = null; }
      a.addEventListener('ended', () => { if (i === cur) scheduleNext(); });
    }
    return ctx;
  }

  A.unlock = function () {
    if (!makeCtx()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (!A.ready) {
      A.ready = true;
      // ein stiller Puffer entsperrt iOS zuverlässig
      try { const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); } catch (e) { /* egal */ }
      preload();
      if (A.state) startState(A.state, true);
    }
  };
  function file(name) { return 'audio/sfx/' + name + (WAV[name] ? '.wav' : '.mp3'); }
  function load(name) {
    if (buf[name] || loading[name] || !ctx) return;
    loading[name] = fetch(file(name)).then((r) => r.arrayBuffer()).then((ab) => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej))).then((b) => { buf[name] = b; }).catch(() => { /* Datei fehlt – still bleiben */ });
  }
  function preload() { if (FILE) return; for (const n of ['click', 'tap', 'tick', 'tab', 'open', 'close', 'select', 'move', 'attack', 'confirm', 'stamp', 'queue', 'deny', 'notify', 'pause', 'unpause', 'halt', 'order']) load(n); setTimeout(() => { for (const n of ['built', 'tech', 'focus', 'ready', 'alarm', 'war', 'capitulate', 'peace', 'victory', 'defeat', 'event', 'battle', 'nuke', 'capture', 'save']) load(n); }, 1500); }

  A.sfx = function (name) {
    if (!ctx || !A.ready || A.cfg.sfx <= 0.001 || document.hidden) return;
    const now = performance.now(); if (now - (last[name] || 0) < (GAP[name] || 60)) return; last[name] = now;
    if (FILE) { const a = new Audio(file(name)); a.volume = Math.min(1, (VOL[name] || 0.8) * A.cfg.sfx); a.play().catch(() => {}); return; }
    const b = buf[name]; if (!b) { load(name); return; }
    const s = ctx.createBufferSource(); s.buffer = b;
    const g = ctx.createGain(); g.gain.value = VOL[name] || 0.8;
    if (name === 'click' || name === 'tap' || name === 'select' || name === 'move') s.playbackRate.value = 0.96 + Math.random() * 0.08;
    s.connect(g); g.connect(sfxGain); s.start();
  };

  // ---------- Musik ----------
  function pick(state) {
    const list = MUSIC[state] || MUSIC.peace; const i = (playlistI[state] = ((playlistI[state] === undefined ? Math.floor(Math.random() * list.length) : playlistI[state] + 1)) % list.length);
    let n = list[i]; if (n === curName && list.length > 1) n = list[(i + 1) % list.length];
    return n;
  }
  function play(name, fadeIn) {
    if (!ctx) return;
    const nx = 1 - cur, a = el[nx], g = gains[nx];
    fadeOut(cur, 3);
    cur = nx; curName = name;
    const url = 'audio/' + name + '.mp3';
    const go = (srcUrl) => {
      if (curName !== name || cur !== nx) return;
      if (a._blob) { URL.revokeObjectURL(a._blob); a._blob = null; }
      if (srcUrl !== url) a._blob = srcUrl;
      a.src = srcUrl; a.currentTime = 0;
      const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (fadeIn || 1.5));
      if (!src[nx]) { a.volume = 0; elFade(a, A.cfg.mus * 0.85, fadeIn || 1.5); }
      const pr = a.play(); if (pr && pr.catch) pr.catch(() => { /* Autoplay gesperrt – nach der nächsten Berührung */ A.ready = false; });
    };
    if (FILE) go(url);
    else fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then((b) => go(URL.createObjectURL(b))).catch(() => go(url));
  }
  function fadeOut(i, d) {
    const a = el[i], g = gains[i]; if (!a || a.paused) return;
    const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + d);
    if (!src[i]) elFade(a, 0, d);
    setTimeout(() => { if (i !== cur) a.pause(); }, d * 1000 + 100);
  }
  function scheduleNext() {
    clearTimeout(timer);
    const st = A.state; const gap = st === 'menu' ? 4000 : 9000 + Math.random() * 14000;
    timer = setTimeout(() => { if (A.state === st) play(pick(st), 2.5); }, gap);
  }
  function startState(st, immediate) {
    clearTimeout(timer); clearTimeout(fadeT);
    if (!ctx || !A.ready) return;
    if (st === 'menu' && curName === 'theme' && !el[cur].paused) return;
    fadeT = setTimeout(() => { if (A.state === st) play(pick(st), st === 'war' ? 1 : 2.5); }, immediate ? 0 : 1800);
    if (!immediate) fadeOut(cur, 2.5);
  }
  A.setState = function (st) {
    if (st === A.state) return;
    const old = A.state; A.state = st;
    // Wechsel zwischen Frieden und Krieg: laufendes Stück ausblenden, passendes beginnen
    if (!old || old === 'menu' || st === 'menu' || (old === 'peace' && st === 'war') || (old === 'war' && st === 'peace')) startState(st, !old);
  };
  A.info = () => ({ ctx: ctx && ctx.state, track: curName, time: el[cur] ? +el[cur].currentTime.toFixed(1) : 0, paused: el[cur] ? el[cur].paused : true, buffers: Object.keys(buf).length, state: A.state });
  A.setVol = function (k, v) {
    A.cfg[k] = v;
    if (!ctx) return;
    if (k === 'mus') { musGain.gain.value = v * 0.85; for (let i = 0; i < 2; i++) if (!src[i] && el[i] && !el[i].paused && i === cur) el[i].volume = v * 0.85; }
    if (k === 'sfx') sfxGain.gain.value = v;
  };
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (A.ready) ctx.resume(); });
  // erste Berührung entsperrt den Ton
  for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, () => A.unlock(), { passive: true });

  // ---------- Ereignisse aus der Simulation ----------
  H.on && setTimeout(() => {
    H.on('battle', (pid, atk) => { const G = H.G, me = G && G.player; if (!me || !H.UI || !H.UI.started || H.UI.paused) return; const def = G.P[pid].c; if (atk === me || def === me || H.Dp.friendly(me, atk) && H.Dp.atWar(me, def)) A.sfx('battle'); });
    H.on('navbattle', () => A.sfx('battle'));
    H.on('capture', (pid, nc, old) => { const G = H.G, me = G && G.player; if (!me || !H.UI || !H.UI.started) return; const vp = H.M.P[pid].vp; if (nc === me && vp >= 3) A.sfx('capture'); else if (old === me && G.P[pid].o === me && vp >= 3) A.sfx('alarm'); });
    H.on('nuke', () => A.sfx('nuke'));
    H.on('ww2', () => A.sfx('war'));
    H.on('war', (a, b) => { const me = H.G && H.G.player; if (me && (a === me || b === me) && H.UI && H.UI.started) A.setState('war'); });
  }, 0);
})();
