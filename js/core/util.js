/* Hearts of Copper – Hilfsfunktionen */
(function () {
  'use strict';
  const H = (window.HOC = window.HOC || {});
  H.D = H.D || {};
  const U = (H.U = {});

  // ---- Ereignisbus (UI/Audio hängen sich hier ein; die Simulation kennt kein DOM) ----
  const listeners = {};
  H.on = (name, fn) => { (listeners[name] = listeners[name] || []).push(fn); };
  H.emit = (name, a, b, c) => { const l = listeners[name]; if (l) for (let i = 0; i < l.length; i++) l[i](a, b, c); };

  // ---- Zufall (im Spielstand gespeichert, damit Spielstände reproduzierbar bleiben) ----
  U.rng = () => {
    const G = H.G;
    let t = (G.rs = (G.rs + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  U.rand = (a, b) => a + U.rng() * (b - a);
  U.irand = (a, b) => Math.floor(U.rand(a, b + 1));
  U.pick = (arr) => arr[Math.floor(U.rng() * arr.length)];
  U.chance = (p) => U.rng() < p;
  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.sum = (arr, f) => { let s = 0; for (let i = 0; i < arr.length; i++) s += f ? f(arr[i]) : arr[i]; return s; };

  // ---- Zeit ----
  const T0 = Date.UTC(1936, 0, 1);
  const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const MON3 = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  U.dateOf = (hour) => new Date(T0 + hour * 3600000);
  U.hourOf = (str) => { const p = str.split('-').map(Number); return Math.round((Date.UTC(p[0], p[1] - 1, p[2] || 1) - T0) / 3600000); };
  U.dateStr = (hour, short) => { const d = U.dateOf(hour); return d.getUTCDate() + '. ' + (short ? MON3 : MONTHS)[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
  U.year = (hour) => U.dateOf(hour).getUTCFullYear();
  U.yearFrac = (hour) => 1936 + hour / 8766;
  U.day = () => Math.floor(H.G.hour / 24);

  // ---- Formatierung ----
  U.fmt = (n) => {
    const a = Math.abs(n);
    if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace('.', ',') + ' Mio.';
    if (a >= 1e4) return Math.round(n / 1e3) + 'k';
    if (a >= 1e3) return (n / 1e3).toFixed(1).replace('.', ',') + 'k';
    if (a >= 100 || Number.isInteger(n)) return String(Math.round(n));
    return n.toFixed(1).replace('.', ',');
  };
  U.pct = (v, d) => (v * 100).toFixed(d || 0).replace('.', ',') + ' %';
  U.sgn = (v, d) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d === undefined ? 0 : d).replace('.', ',');
  U.sgnPct = (v) => (v >= 0 ? '+' : '−') + Math.abs(v * 100).toFixed(0) + ' %';
  U.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---- Kleiner binärer Heap (für Wegfindung) ----
  U.Heap = function () { this.k = []; this.v = []; };
  U.Heap.prototype.push = function (key, val) {
    const k = this.k, v = this.v; let i = k.length; k.push(key); v.push(val);
    while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
    k[i] = key; v[i] = val;
  };
  U.Heap.prototype.pop = function () {
    const k = this.k, v = this.v; const top = v[0]; const lk = k.pop(), lv = v.pop(); const n = k.length;
    if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= lk) break; k[i] = k[c]; v[i] = v[c]; i = c; } k[i] = lk; v[i] = lv; }
    return top;
  };
  U.Heap.prototype.size = function () { return this.k.length; };
  U.Heap.prototype.topKey = function () { return this.k[0]; };
})();
