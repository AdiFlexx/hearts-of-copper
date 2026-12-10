// Hearts of Copper – prüft Fokusbäume und Forschung (wird von check.js aufgerufen)
// Meldet: unbekannte Verweise (req/any/ex), überlappende Felder, unbekannte Technologien,
// Provinznamen, Eigenheiten, Flaggen und Fehler im Forschungsbaum.
'use strict';
const fs = require('fs');
const path = require('path');
module.exports = function (H, bad, root) {
  const D = H.D, M = H.M;
  const has = (n) => M.byName[n] !== undefined;
  // ---------- Fokusbäume ----------
  for (const k in D.FOCUS) {
    const t = D.FOCUS[k], ids = new Set(), cells = new Map();
    for (const f of t) {
      if (ids.has(f.id)) bad.push('Fokus doppelt: ' + k + '.' + f.id);
      ids.add(f.id);
      const cell = f.x + ',' + f.y;
      if (cells.has(cell)) bad.push('Fokus überlappt: ' + k + '.' + f.id + ' und ' + cells.get(cell) + ' (' + cell + ')');
      cells.set(cell, f.id);
      for (const o of t) if (o !== f && o.y === f.y && Math.abs(o.x - f.x) < 0.95 && o.id < f.id) bad.push('Fokus zu eng: ' + k + '.' + f.id + ' und ' + o.id);
    }
    for (const f of t) {
      for (const r of (f.req || []).concat(f.any || [], f.ex || [])) if (!ids.has(r)) bad.push('Fokus ' + k + '.' + f.id + ' verweist auf unbekanntes ' + r);
      for (const r of (f.req || []).concat(f.any || [])) { const p = t.find((o) => o.id === r); if (p && p.y >= f.y) bad.push('Fokus ' + k + '.' + f.id + ' steht nicht unter seiner Voraussetzung ' + r); }
      for (const e of f.ex || []) { const o = t.find((x) => x.id === e); if (o && !(o.ex || []).includes(f.id)) bad.push('Ausschluss nicht gegenseitig: ' + k + '.' + f.id + ' ↔ ' + e); }
      if (f.at && isNaN(H.U.hourOf(f.at))) bad.push('Fokus ' + k + '.' + f.id + ': ungültiges Datum ' + f.at);
    }
    if (t.br) for (const b of t.br) if (!t.some((f) => f.x >= b[0] - 0.5 && f.x <= b[1] + 0.5)) bad.push('Zweig ohne Fokus: ' + k + ' ' + b[2]);
  }
  for (const t in D.C) if (D.C[t].tree && !D.FOCUS[D.C[t].tree]) bad.push('Unbekannter Baum für ' + t);
  // ---------- Quelltext der Fokusse: Namen, Technologien, Eigenheiten, Flaggen ----------
  const src = fs.readFileSync(path.join(root, 'js/data/focus.js'), 'utf8');
  const q = "'((?:[^'\\\\]|\\\\.)+)'";
  for (const m of src.matchAll(new RegExp('\\b(?:bld|give)\\(\\s*' + q, 'g'))) if (!has(m[1])) bad.push('Fokus: Provinz fehlt: ' + m[1]);
  for (const m of src.matchAll(new RegExp('\\bdivs\\(c, ' + q + ', \\d+, ' + q, 'g'))) if (!has(m[2])) bad.push('Fokus: Provinz fehlt: ' + m[2]);
  for (const m of src.matchAll(/\bfort\(\[([^\]]*)\]/g)) for (const n of m[1].matchAll(new RegExp(q, 'g'))) if (!has(n[1])) bad.push('Fokus: Provinz fehlt: ' + n[1]);
  for (const m of src.matchAll(new RegExp('\\btech\\(c, ' + q, 'g'))) if (!D.TECH[m[1]]) bad.push('Fokus: Technologie fehlt: ' + m[1]);
  for (const m of src.matchAll(new RegExp('\\b(?:sp|rsp)\\(c, ' + q, 'g'))) if (!D.SPIRIT[m[1]]) bad.push('Fokus: Eigenheit fehlt: ' + m[1]);
  for (const m of src.matchAll(new RegExp('spirit: ' + q, 'g'))) if (!D.SPIRIT[m[1]]) bad.push('Fokus: Eigenheit fehlt: ' + m[1]);
  for (const m of src.matchAll(new RegExp('flag: ' + q, 'g'))) if (!D.FLAG[m[1]]) bad.push('Fokus: Flagge fehlt: ' + m[1]);
  for (const m of src.matchAll(new RegExp("fire\\(" + q + ", " + q, 'g'))) if (!D.EVENT[m[2]]) bad.push('Fokus: Ereignis fehlt: ' + m[2]);
  for (const m of src.matchAll(new RegExp('\\b(?:rel|guar)\\(' + q + ', ' + q, 'g'))) for (const t of [m[1], m[2]]) if (!D.C[t]) bad.push('Fokus: Land fehlt: ' + t);
  // ---------- Forschung ----------
  const lanes = D.TECHLANE || {};
  // Effekte, die das Spiel wirklich auswertet: Liste aus ui.js plus Sonderwerte
  const ui = fs.readFileSync(path.join(root, 'js/ui/ui.js'), 'utf8');
  const MODN = new Set([...(ui.match(/const MODN = \{([^}]*)\}/) || ['', ''])[1].matchAll(/(\w+): '/g)].map((x) => x[1]).concat(['infAp', 'synth', 'bldSlots']));
  const cells = new Map();
  for (const id in D.TECH) {
    const t = D.TECH[id];
    if (!D.TECHCAT[t.cat]) bad.push('Technologie ' + id + ': unbekannter Reiter ' + t.cat);
    for (const r of t.req) { if (!D.TECH[r]) bad.push('Technologie ' + id + ' verlangt unbekanntes ' + r); else if (D.TECH[r].y > t.y) bad.push('Technologie ' + id + ' (' + t.y + ') liegt vor ihrer Voraussetzung ' + r + ' (' + D.TECH[r].y + ')'); }
    if (lanes[t.cat] && (t.l === undefined || t.l >= lanes[t.cat].length)) bad.push('Technologie ' + id + ': ungültige Linie ' + t.l);
    const key = t.cat + ':' + t.l + ':' + D.techRow(t);
    if (cells.has(key)) bad.push('Technologien überlappen: ' + id + ' und ' + cells.get(key));
    cells.set(key, id);
    for (const m in t.m) if (!MODN.has(m)) bad.push('Technologie ' + id + ': unbekannter Effekt ' + m);
  }
  for (const s of D.TECHSTART) for (const id of s) if (!D.TECH[id]) bad.push('Starttechnologie fehlt: ' + id);
  for (const t in D.TECHEXTRA) for (const id of D.TECHEXTRA[t]) if (!D.TECH[id]) bad.push('Zusatztechnologie fehlt: ' + id);

  // ---------------- Symbole ----------------
  // Jeder Fokus, jede Technologie, jede Ausrüstung, jedes Bataillon und jede Schiffsklasse braucht ein vorhandenes Symbol
  const icSrc = ui.match(/const IC = \{([\s\S]*?)\n\s*\};/);
  const baseIc = new Set(icSrc ? [...icSrc[1].matchAll(/^\s*'?([\w-]+)'?:/gm)].map((x) => x[1]) : []);
  const keepUI = H.UI; H.UI = { ico: () => '' };
  (0, eval)(fs.readFileSync(path.join(root, 'js/ui/icons.js'), 'utf8'));
  const UIx = H.UI; H.UI = keepUI;
  const known = (n) => baseIc.has(n) || !!(UIx.ICX && UIx.ICX[n]);
  for (const k in D.FOCUS) for (const f of D.FOCUS[k]) { const ic = UIx.focusIco(f); if (!known(ic)) bad.push('Fokus ' + k + '.' + f.id + ': unbekanntes Symbol ' + ic); delete f._ic; }
  for (const id of D.TECHK) { const ic = UIx.techIco(D.TECH[id]); if (!known(ic) || ic === 'tech') bad.push('Technologie ' + id + ': kein eigenes Symbol (' + ic + ')'); }
  for (const k of D.EQK) if (!known(UIx.EQIC[k])) bad.push('Ausrüstung ' + k + ': kein Symbol');
  for (const k of D.BNK) if (!known(UIx.BNIC[k])) bad.push('Bataillon ' + k + ': kein Symbol');
  for (const k of D.SHIPK) if (!known(UIx.SHIPIC[k])) bad.push('Schiff ' + k + ': kein Symbol');
  for (const k of D.BLDK) if (!known(UIx.BLDIC[k])) bad.push('Gebäude ' + k + ': kein Symbol');
};
