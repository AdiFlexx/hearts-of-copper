// Hearts of Copper – wo die Karte aus feinen Verwaltungseinheiten (geoBoundaries) statt aus Bundesländern gebaut wird
'use strict';
// ISO3 -> Natural-Earth-Ländername, und welche Natural-Earth-Einheiten fein ersetzt werden (null = ganzes Land)
const COVER = {
  DEU: ['Germany', null], POL: ['Poland', null], CZE: ['Czech Republic', null], SVK: ['Slovakia', null],
  LTU: ['Lithuania', null], DNK: ['Denmark', null],
  BLR: ['Belarus', ['BY-MI', 'BY-VI']], UKR: ['Ukraine', ['UA-51']],
  RUS: ['Russia', ['RU-PSK', 'RU-LEN', 'RU-KR', 'RU-MUR']],
  CHN: ['China', ['CN-NM', 'CN-HE', 'CN-BJ', 'CN-TJ', 'CN-SN', 'CN-LN']],
};
const FULL = new Set(), PART = new Set();
for (const [, [admin, isos]] of Object.entries(COVER)) { if (!isos) FULL.add(admin); else for (const i of isos) PART.add(i); }
// liegt eine Natural-Earth-Einheit im fein aufgelösten Bereich?
const covered = (p) => FULL.has(p.admin) || PART.has(p.iso_3166_2);
// passt ein feines Teilstück zur Natural-Earth-Einheit (gleiches Land)?
const matches = (p) => !!(p.g2 && COVER[p.g2c] && COVER[p.g2c][0] === p.admin && covered(p));
module.exports = { COVER, covered, matches };
