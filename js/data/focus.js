/* Hearts of Copper – Nationale Fokusbäume */
(function () {
  'use strict';
  const H = (window.HOC = window.HOC || {});
  const D = (H.D = H.D || {}), U = H.U;
  // Kurzformen (werden erst beim Auslösen aufgerufen)
  const sp = (c, id, d) => H.Po.addSpirit(c, id, d), rsp = (c, id) => H.Po.removeSpirit(c, id), fac = (c, t, n) => H.Po.addFactory(c, t, n), bld = (n, t, k) => H.Po.addBld(n, t, k);
  const gain = (c, e, n) => H.Po.gain(c, e, n), tech = (c, id) => H.Po.freeTech(c, id), stab = (c, v) => H.Po.addStab(c, v), ws = (c, v) => H.Po.addWs(c, v), mod = (c, o) => H.Po.addMod(c, o);
  const fire = (t, id, ctx) => H.Po.fire(t, id, ctx), rel = (a, b, v) => H.Dp.addRel(a, b, v), on = (t) => !!(H.G.C[t] && H.G.C[t].on), war = (a, b) => H.Dp.atWar(a, b), inWar = (c) => H.Dp.inWar(c.tag);
  const owns = (t, n) => H.G.P[H.M.byName[n]].o === t, holds = (t, n) => H.G.P[H.M.byName[n]].c === t, yr = () => U.yearFrac(H.G.hour), plan = (c, ts, o) => H.AI.warPlan(c, ts, o), pp = (c, v) => { c.pp = Math.min(999, c.pp + v); };
  const law = (c, cat, min) => { if (c.laws[cat] < min) H.Po.setLaw(c, cat, min, true); };
  const slot = (c) => { c.rs = Math.min(6, c.rs + 1); };
  const divs = (c, k, n, at) => H.Po.spawnDivs(c, k, n, at);
  const F = (id, n, x, y, o) => Object.assign({ id, n, x, y, days: 60 }, o);
  const T = (D.FOCUS = {});
  const give = (n, to, core) => { const p = H.M.byName[n]; if (p !== undefined && H.G.P[p].o !== to) H.Dp.transfer(p, to, core); };
  const gov = (c, o) => H.Po.regime(c, o), pop = (c, k, v) => H.Po.popShift(c, k, v);
  const fort = (names, k) => { for (const n of names) bld(n, 'fort', k); };
  const relAll = (a, tags, v) => { for (const t of tags) if (t !== a && on(t)) rel(a, t, v); };
  const guar = (a, b) => { if (on(a) && on(b) && !war(a, b)) H.Dp.guarantee(a, b); };
  const join = (c, id) => { if (H.G.fac[id]) H.Dp.joinFaction(c.tag, id); };
  const bund = (c, id, name, col, tags) => { if (H.G.fac[id]) H.Dp.joinFaction(c.tag, id); else H.Dp.createFaction(id, c.tag, name, col); if (tags) H.Po.invite(c, id, tags); };
  const peace = (a, b, txt) => { for (const w of H.Dp.warsOf(a).slice()) { const sa = H.Dp.sideOf(w, a), sb = H.Dp.sideOf(w, b); if (sa && sb && sa !== sb) H.Dp.whitePeace(w, txt); } };
  const king = (y, a, b) => (yr() < y ? a : b);
  const allies = (c) => !!H.G.fac.ALL && !H.G.fac.ALL.members.some((m) => war(c.tag, m));
  // KI-Gewicht in freien Partien: richtet sich nach der Zustimmung zur jeweiligen Ideologie
  const lean = (k, f) => (c) => ((c.pop[k] || 0) / 100) * (f || 1) * 0.6;
  // Felder: req (alle nötig), any (einer nötig), ex (schließt sich aus), alt (alternative Geschichte – die historische KI wählt ihn nie), at (Datum der historischen KI)

  // =============================== DEUTSCHES REICH ===============================
  T.GER = [
    F('vier', 'Vierjahresplan', 0, 0, { ai: 2, d: 'Bau +8 %, Rohstoffe +10 %, 1 Zivilfabrik', fx: (c) => { sp(c, 'fourYear'); fac(c, 'civ', 1); } }),
    F('autobahn', 'Reichsautobahn', 0, 1, { ai: 1.3, req: ['vier'], d: '2 Zivilfabriken, bessere Infrastruktur im Kernland', fx: (c) => { fac(c, 'civ', 2); for (const n of ['Berlin', 'Ruhrgebiet', 'Frankfurt', 'München', 'Leipzig', 'Hamburg']) bld(n, 'infra', 1); } }),
    F('hgw', 'Reichswerke', 1, 1, { ai: 1.6, req: ['vier'], d: '3 Rüstungsfabriken', fx: (c) => fac(c, 'mil', 3) }),
    F('synth', 'Synthetische Treibstoffe', 0, 2, { ai: 1.5, req: ['autobahn'], d: '2 Synthetikwerke, Technologie „Synthetischer Gummi“', fx: (c) => { tech(c, 'synth1'); tech(c, 'synth2'); bld('Leipzig', 'ref', 1); bld('Ruhrgebiet', 'ref', 1); } }),
    F('kwi', 'Kaiser-Wilhelm-Institute', 1, 2, { req: ['hgw'], d: '+1 Forschungsplatz', fx: slot }),
    F('kriegsw', 'Wehrwirtschaft', 0, 3, { ai: 2.5, any: ['synth', 'kwi'], d: '4 Rüstungsfabriken, Eigenheit „Aufrüstung“', fx: (c) => { fac(c, 'mil', 4); sp(c, 'rearm'); } }),
    F('total', 'Totaler Krieg', 0, 4, { req: ['kriegsw'], ok: (c) => inWar(c) && yr() >= 1942, okt: 'Im Krieg, ab 1942', at: '1943-01-18', d: 'Rüstung +12 %, Wehrfähige +10 %, Stabilität −5 %', fx: (c) => sp(c, 'totalwar') }),
    F('wehr', 'Aufbau der Wehrmacht', 3, 0, { at: '1936-03-05', d: 'Beendet „Fesseln von Versailles“, Allgemeine Wehrpflicht, 1500 Gewehre, 60 Geschütze', fx: (c) => { rsp(c, 'versailles'); law(c, 'con', 2); gain(c, 'inf', 1500); gain(c, 'art', 60); } }),
    F('westwall', 'Westwall', 2, 1, { req: ['wehr'], at: '1938-05-10', d: 'Festungen an der Westgrenze', fx: () => { for (const n of ['Saarbrücken', 'Karlsruhe', 'Koblenz', 'Köln']) bld(n, 'fort', 2); } }),
    F('blitz', 'Schule des Bewegungskriegs', 3, 1, { ai: 2, req: ['wehr'], d: 'Tempo +10 %, Panzer +10 %, Erholung +10 %', fx: (c) => { sp(c, 'blitz'); if (!['mw1', 'fp1', 'ds1', 'mm1'].some((t) => c.tech[t])) tech(c, 'mw1'); } }),
    F('panzer', 'Panzerwaffe', 4, 1, { ai: 2, req: ['wehr'], d: '250 Panzer, Technologie „Panzerfunk“', fx: (c) => { tech(c, 'pz1'); tech(c, 'pzr'); gain(c, 'tank', 250); } }),
    F('okw', 'Oberkommando der Wehrmacht', 3, 2, { ai: 2, req: ['blitz'], d: 'Heer: Angriff und Verteidigung +5 %', fx: (c) => mod(c, { atk: 0.05, def: 0.05 }) }),
    F('wunder', 'Heeresversuchsanstalt', 4, 3, { ai: 0.6, req: ['panzer', 'kwi'], d: '+1 Forschungsplatz, Raketentechnik', fx: (c) => { slot(c); tech(c, 'rocket'); } }),
    F('luft', 'Aufbau der Luftwaffe', 5, 0, { ai: 1.6, d: '200 Jäger, 120 Bomber, Flugplatz in Berlin', fx: (c) => { gain(c, 'fighter', 200); gain(c, 'bomber', 120); bld('Berlin', 'air', 1); } }),
    F('stuka', 'Sturzkampfgeschwader', 5, 1, { ai: 1.3, req: ['luft'], d: 'Technologie „Sturzkampfbomber“, 120 Bomber', fx: (c) => { tech(c, 'bmr2'); gain(c, 'bomber', 120); } }),
    F('jagd', 'Jagdwaffe', 5, 2, { req: ['stuka'], d: 'Technologie „Jagdflugzeuge II“, 200 Jäger', fx: (c) => { tech(c, 'ftr2'); gain(c, 'fighter', 200); } }),
    F('planz', 'Flottenbauprogramm', 6, 0, { ai: 0.6, d: '3 Werften, 1 Kreuzer', fx: (c) => { fac(c, 'dock', 3); H.Po.ships(c, 'ca', 1); } }),
    F('uboot', 'U-Boot-Waffe', 6, 1, { ai: 0.8, req: ['planz'], ex: ['zplan'], d: '6 U-Boote, Technologie „Hochseeboote“', fx: (c) => { tech(c, 'ss2'); H.Po.ships(c, 'ss', 6); } }),
    F('rhein', 'Rheinlandbesetzung', 12.5, 0, { d: 'Kriegsunterstützung und Stabilität +5 %, Weltspannung steigt', at: '1936-01-02', fx: (c) => { ws(c, 0.05); stab(c, 0.05); pp(c, 50); H.Dp.tension(3); H.W.news('Deutsche Truppen marschieren ins entmilitarisierte Rheinland ein.', 'dip', ['GER', 'FRA']); fire('FRA', 'rhineland'); } }),
    F('achse', 'Achse Berlin–Rom', 8, 2, { req: ['fuehrer'], d: 'Gründet das Bündnis „Achsenmächte“, bessere Beziehungen zu Italien', at: '1936-09-01', fx: (c) => { H.Dp.createFaction('AXE', c.tag); rel('GER', 'ITA', 40); } }),
    F('antikom', 'Antikominternpakt', 10, 2, { req: ['fuehrer'], d: 'Nichtangriffspakt und bessere Beziehungen mit Japan', at: '1936-10-01', fx: () => { rel('GER', 'JAP', 40); if (on('JAP')) H.Dp.nap('GER', 'JAP', 12); } }),
    F('anschluss', 'Anschluss Österreichs', 9, 3, { req: ['fuehrer'], ok: () => on('AUS') && !war('GER', 'AUS'), okt: 'Österreich besteht und ist nicht im Krieg mit uns', at: '1938-01-11', d: 'Fordert die Vereinigung mit Österreich', fx: () => fire('AUS', 'anschluss') }),
    F('sudeten', 'Sudetenkrise', 9, 4, { req: ['anschluss'], ok: () => on('CZE') && owns('CZE', 'Sudetenland') && !war('GER', 'CZE'), okt: 'Die Tschechoslowakei hält das Sudetenland', at: '1938-07-31', d: 'Fordert das Sudetenland – die Westmächte müssen sich entscheiden', fx: () => fire(on('ENG') ? 'ENG' : 'FRA', 'munich') }),
    F('czech', 'Zerschlagung der Tschechoslowakei', 9, 5, { req: ['sudeten'], ok: () => on('CZE') && owns('GER', 'Sudetenland') && !war('GER', 'CZE'), okt: 'Wir besitzen das Sudetenland', at: '1939-01-15', d: 'Böhmen und Mähren werden besetzt, die Slowakei wird Vasall', fx: () => D.SCRIPT.endCzech() }),
    F('memel', 'Heimkehr des Memellands', 10, 5, { req: ['sudeten'], days: 30, ok: () => on('LIT') && owns('LIT', 'Memel'), okt: 'Litauen hält Memel', at: '1939-03-17', d: 'Fordert Memel von Litauen', fx: () => fire('LIT', 'memel') }),
    F('mr', 'Pakt mit Moskau', 10, 6, { req: ['czech'], days: 45, ok: () => on('SOV') && !war('GER', 'SOV'), okt: 'Kein Krieg mit der Sowjetunion', at: '1939-07-05', d: 'Nichtangriffspakt mit geheimem Zusatzprotokoll', fx: () => fire('SOV', 'mrpact') }),
    F('danzig', 'Danzig oder Krieg', 9, 6, { req: ['czech'], days: 12, ok: () => on('POL') && !war('GER', 'POL'), okt: 'Polen besteht', at: '1939-08-20', prep: ['POL'], d: 'Ultimatum an Polen: Danzig und der Korridor – oder Krieg', fx: () => fire('POL', 'danzig') }),
    F('weser', 'Unternehmen Weserübung', 8, 7, { req: ['danzig'], days: 30, at: '1940-03-10', prep: ['DEN'], d: 'Kriegsziele gegen Dänemark und Norwegen, Technologie „Landungsboote“', fx: (c) => { tech(c, 'land1'); plan(c, ['DEN', 'NOR']); } }),
    F('gelb', 'Fall Gelb', 9, 7, { req: ['danzig'], days: 30, at: '1940-04-10', prep: ['HOL', 'BEL', 'LUX'], d: 'Kriegsziele gegen die Niederlande, Belgien und Luxemburg; 90 Tage Überraschungsbonus', fx: (c) => { sp(c, 'barbarossa', 90); plan(c, ['HOL', 'BEL', 'LUX']); } }),
    F('seeloewe', 'Unternehmen Seelöwe', 8, 8, { req: ['gelb'], d: 'Technologie „Landungsboote“, Landungen 25 % leichter', fx: (c) => { tech(c, 'land1'); mod(c, { invasion: 0.25 }); } }),
    F('dreimacht', 'Dreimächtepakt', 11, 6, { req: ['achse', 'antikom'], at: '1940-08-25', d: 'Lädt Ungarn, Rumänien und Bulgarien in die Achse ein; Ungarn erhält Nordsiebenbürgen', fx: (c) => D.SCRIPT.tripartite(c) }),
    F('balkan', 'Balkanfeldzug', 10, 8, { req: ['gelb'], days: 30, at: '1941-03-07', prep: ['YUG', 'GRE'], d: 'Kriegsziele gegen Jugoslawien und Griechenland', fx: (c) => plan(c, ['YUG', 'GRE']) }),
    F('barbarossa', 'Unternehmen Barbarossa', 10, 9, { req: ['balkan'], days: 30, ok: () => on('SOV'), okt: 'Die Sowjetunion besteht', at: '1941-05-23', prep: ['SOV'], d: 'Bricht den Pakt mit Moskau: Kriegsziel Sowjetunion, 150 Tage Überraschungsbonus', fx: (c) => { sp(c, 'barbarossa', 150); delete c.nap.SOV; if (on('SOV')) delete H.G.C.SOV.nap.GER; if (on('FIN') && H.G.flags.winterwar) fire('FIN', 'continuation'); plan(c, ['SOV']); } }),
    F('erz', 'Erzabkommen mit Schweden', 1, 3, { ai: 0.8, req: ['kwi'], d: 'Rohstoffe +10 %, bessere Beziehungen zu Schweden', fx: (c) => { mod(c, { resOut: 0.1 }); rel('GER', 'SWE', 25); } }),
    F('speer', 'Ministerium Speer', 1, 4, { req: ['kriegsw'], ok: (c) => inWar(c), okt: 'Im Krieg', at: '1942-02-08', d: 'Rüstungsausstoß +10 %, Fertigungseffizienz +10 %', fx: (c) => mod(c, { prodOut: 0.1, prodCap: 0.1 }) }),
    F('owb', 'Oder-Warthe-Bogen', 2, 2, { ai: 0.3, req: ['westwall'], d: 'Festungen an der Ostgrenze: Landsberg, Schneidemühl, Breslau, Königsberg', fx: () => fort(['Landsberg', 'Schneidemühl', 'Breslau', 'Königsberg'], 2) }),
    F('auftrag', 'Auftragstaktik', 3, 3, { ai: 1, req: ['okw'], d: 'Organisation +5 %, Erholung +10 %', fx: (c) => mod(c, { org: 0.05, orgRegen: 0.1 }) }),
    F('tiger', 'Schwere Panzerabteilungen', 4, 4, { ai: 0.5, req: ['wunder'], ok: () => yr() >= 1941, okt: 'Ab 1941', d: 'Technologien „Mittlere Panzer“, „Verbesserte mittlere Panzer“ und „Schwere Panzer“, 150 Panzer', fx: (c) => { tech(c, 'pz2'); tech(c, 'pz3'); tech(c, 'pz4'); gain(c, 'tank', 150); } }),
    F('kammhuber', 'Kammhuber-Linie', 5, 3, { ai: 0.4, req: ['jagd'], d: 'Eigenheit „Radarkette“ (Jäger +15 %, Flugabwehr +20 %), Technologie „Funkmesstechnik“', fx: (c) => { sp(c, 'radar'); tech(c, 'radar1'); } }),
    F('rudel', 'Rudeltaktik', 6, 2, { ai: 0.4, req: ['uboot'], d: 'U-Boote +15 %, 4 U-Boote', fx: (c) => { mod(c, { subAtk: 0.15 }); H.Po.ships(c, 'ss', 4); } }),
    F('zplan', 'Plan Z', 7, 1, { ai: 0.3, req: ['planz'], ex: ['uboot'], d: 'Große Überwasserflotte statt U-Booten: 4 Werften, Technologie „Moderne Kreuzer“, 2 Kreuzer', fx: (c) => { fac(c, 'dock', 4); tech(c, 'ca2'); H.Po.ships(c, 'ca', 2); } }),
    F('bismarck', 'Schlachtschiffe', 7, 2, { ai: 0.3, req: ['zplan'], d: 'Technologie „Schnelle Schlachtschiffe“, 1 Schlachtschiff', fx: (c) => { tech(c, 'bb2'); H.Po.ships(c, 'bb', 1); } }),
    F('zeppelin', 'Flugzeugträger', 7, 3, { ai: 0.15, req: ['bismarck'], d: 'Technologie „Flugzeugträger“, 1 Flugzeugträger', fx: (c) => { tech(c, 'cv1'); H.Po.ships(c, 'cv', 1); } }),
    F('fuehrer', 'Führerstaat', 9, 1, { req: ['rhein'], ex: ['doorn', 'widerstand', 'kpd'], at: '1936-03-08', days: 14, ai: (c) => (c.ideo === 'fas' ? 4 : 0.3), d: 'Die Partei hat das letzte Wort: Faschismus +10 %, Stabilität +5 %, +60 politische Macht. Öffnet den Weg zur Achse.', fx: (c) => { pop(c, 'fas', 10); stab(c, 0.05); pp(c, 60); } }),
    F('doorn', 'Gesandtschaft nach Doorn', 12, 1, { req: ['rhein'], ex: ['fuehrer', 'widerstand', 'kpd'], alt: 1, days: 35, ai: lean('neu', 0.8), d: 'Generäle und Adel suchen den Kontakt zum Kaiser im Exil: Autoritär gewinnt 15 % Zustimmung.', fx: (c) => pop(c, 'neu', 15) }),
    F('widerstand', 'Das andere Deutschland', 14, 1, { req: ['rhein'], ex: ['fuehrer', 'doorn', 'kpd'], alt: 1, days: 35, ai: lean('dem', 0.8), d: 'Konservative, Sozialdemokraten und Gewerkschafter verschwören sich gegen das Regime: Demokratie gewinnt 15 % Zustimmung.', fx: (c) => pop(c, 'dem', 15) }),
    F('kpd', 'Rote Kapelle', 16, 1, { req: ['rhein'], ex: ['fuehrer', 'doorn', 'widerstand'], alt: 1, days: 35, ai: lean('com', 0.8), d: 'Der kommunistische Untergrund organisiert sich: Kommunismus gewinnt 15 % Zustimmung.', fx: (c) => pop(c, 'com', 15) }),
    F('putsch', 'Die Generäle handeln', 12, 2, { req: ['doorn'], alt: 1, days: 45, d: 'Beck und Witzleben stürzen das Regime. Regierungswechsel: autoritär, Ludwig Beck wird Reichsverweser. Machtkampf für 180 Tage.', fx: (c) => gov(c, { ideo: 'neu', leader: 'Ludwig Beck', spirit: 'machtkampf', days: 180, news: 'Staatsstreich in Berlin: Die Wehrmacht stürzt das Regime, Generaloberst Beck wird Reichsverweser.' }) }),
    F('kaiser', 'Rückkehr des Kaisers', 12, 3, { req: ['putsch'], alt: 1, d: 'Das Deutsche Kaiserreich wird ausgerufen: neuer Name, schwarz-weiß-rote Flagge, Eigenheit „Königstreue“, Stabilität +10 %. Beendet den Machtkampf.', fx: (c) => { rsp(c, 'machtkampf'); gov(c, { name: 'Deutsches Kaiserreich', flag: 'KAI', leader: king(1941.45, 'Wilhelm II.', 'Wilhelm III.'), stab: 0.1, spirit: 'monarchy', news: 'Rückkehr der Hohenzollern: In Berlin wird das Deutsche Kaiserreich ausgerufen.' }); } }),
    F('konstmon', 'Konstitutionelle Monarchie', 12, 4, { req: ['kaiser'], ex: ['preuss'], alt: 1, d: 'Der Reichstag regiert mit: Demokratie +15 %, Stabilität +5 %, bessere Beziehungen zu London und Paris', fx: (c) => { pop(c, 'dem', 15); stab(c, 0.05); rel('GER', 'ENG', 30); rel('GER', 'FRA', 20); } }),
    F('preuss', 'Preußische Tugenden', 13, 4, { req: ['kaiser'], ex: ['konstmon'], alt: 1, d: 'Eigenheit „Preußische Tugenden“ (Organisation +5 %, Ausbildung +10 %, Verteidigung +4 %), Allgemeine Wehrpflicht', fx: (c) => { sp(c, 'preussen'); law(c, 'con', 2); } }),
    F('entente', 'Ausgleich mit London', 12, 5, { req: ['konstmon'], alt: 1, ok: () => on('ENG') && !war('GER', 'ENG'), okt: 'Kein Krieg mit Großbritannien', d: 'Flottenabkommen und Nichtangriffspakt mit Großbritannien, Beziehungen +40', fx: () => { rel('GER', 'ENG', 40); H.Dp.nap('GER', 'ENG', 10); } }),
    F('mittel', 'Mitteleuropa', 13, 5, { any: ['konstmon', 'preuss'], alt: 1, d: 'Gründet die „Mittelmächte“ und lädt Österreich, Ungarn, Bulgarien und die Türkei ein', fx: (c) => bund(c, 'MIT', 'Mittelmächte', '#5d5348', ['AUS', 'HUN', 'BUL', 'TUR']) }),
    F('gegenrot', 'Bollwerk gegen Moskau', 12, 6, { req: ['entente'], alt: 1, ok: () => on('SOV') && yr() >= 1939, okt: 'Ab 1939, die Sowjetunion besteht', prep: ['SOV'], d: 'Kriegsziel Sowjetunion – London sieht wohlwollend zu', fx: (c) => { plan(c, ['SOV']); rel('GER', 'ENG', 10); } }),
    F('reich1914', 'Die Grenzen von 1914', 13, 6, { req: ['mittel'], alt: 1, ok: () => on('POL') && !war('GER', 'POL'), okt: 'Polen besteht', prep: ['POL'], d: 'Kriegsziel Polen: Posen, Westpreußen und Oberschlesien sollen heimkehren. Danach lässt sich das Reich in den alten Grenzen ausrufen (Entscheidung).', fx: (c) => plan(c, ['POL']) }),
    F('elsass', 'Elsass-Lothringen', 13, 7, { req: ['reich1914'], alt: 1, ok: () => on('FRA') && !war('GER', 'FRA'), okt: 'Frankreich besteht', prep: ['FRA'], d: 'Kriegsziel Frankreich: Elsass und Lothringen', fx: (c) => plan(c, ['FRA']) }),
    F('umsturz', 'Der Umsturz', 14, 2, { req: ['widerstand'], alt: 1, days: 45, d: 'Das Regime fällt. Regierungswechsel: „Deutsche Republik“ unter Carl Goerdeler, schwarz-rot-goldene Flagge. Machtkampf für 180 Tage, Kriegsunterstützung −10 %.', fx: (c) => { rsp(c, 'revanche'); gov(c, { ideo: 'dem', name: 'Deutsche Republik', flag: 'WEI', leader: 'Carl Goerdeler', ws: -0.1, spirit: 'machtkampf', days: 180, news: 'Umsturz in Berlin: Das NS-Regime ist gestürzt, Carl Goerdeler bildet eine Übergangsregierung.' }); } }),
    F('verfassung', 'Neue Reichsverfassung', 14, 3, { req: ['umsturz'], alt: 1, d: 'Beendet den Machtkampf, Eigenheit „Rechtsstaat“ (Stabilität +6 %, politische Macht +10 %)', fx: (c) => { rsp(c, 'machtkampf'); sp(c, 'rechtsstaat'); } }),
    F('vbund', 'Rückkehr in den Völkerbund', 14, 4, { req: ['verfassung'], alt: 1, d: 'Beziehungen zu Frankreich, Großbritannien und den USA +40, Weltspannung sinkt', fx: () => { relAll('GER', ['FRA', 'ENG', 'USA'], 40); H.Dp.tension(-5); } }),
    F('markt', 'Soziale Marktwirtschaft', 15, 4, { req: ['verfassung'], alt: 1, d: 'Eigenheit „Soziale Marktwirtschaft“ (ziviler Bau +10 %, Fertigungseffizienz +5 %), 3 Zivilfabriken', fx: (c) => { sp(c, 'marktwirt'); fac(c, 'civ', 3); } }),
    F('westbund', 'Bündnis mit dem Westen', 14, 5, { req: ['vbund'], alt: 1, ok: allies, okt: 'Die Alliierten bestehen, kein Krieg mit ihnen', d: 'Tritt den Alliierten bei', fx: (c) => join(c, 'ALL') }),
    F('danzigvb', 'Volksabstimmung in Danzig', 15, 5, { req: ['vbund'], alt: 1, ok: () => on('DZG'), okt: 'Die Freie Stadt Danzig besteht', d: 'Danzig kehrt friedlich zum Reich zurück', fx: (c) => { H.Dp.annexPeaceful('DZG', c.tag, true); H.W.news('Volksabstimmung: Danzig kehrt zum Deutschen Reich zurück.', 'dip', ['GER', 'DZG']); } }),
    F('ostwacht', 'Wacht im Osten', 14, 6, { req: ['westbund'], alt: 1, d: 'Festungen in Ostpreußen und Schlesien, Kriegsunterstützung +10 %', fx: (c) => { fort(['Königsberg', 'Insterburg', 'Allenstein', 'Breslau', 'Oppeln'], 2); ws(c, 0.1); } }),
    F('ewu', 'Europäische Wirtschaftsunion', 15, 6, { req: ['markt'], alt: 1, d: 'Handelsverträge mit den Nachbarn: Rohstoffe +10 %, 2 Zivilfabriken, Beziehungen +20', fx: (c) => { mod(c, { resOut: 0.1 }); fac(c, 'civ', 2); relAll('GER', ['FRA', 'BEL', 'HOL', 'LUX', 'DEN', 'SWE', 'NOR', 'SWI', 'AUS', 'CZE'], 20); } }),
    F('streik', 'Generalstreik', 16, 2, { req: ['kpd'], alt: 1, days: 45, d: 'Die Räte übernehmen die Macht. Regierungswechsel: „Deutsche Räterepublik“ unter Ernst Thälmann, rote Flagge. Machtkampf für 180 Tage.', fx: (c) => { rsp(c, 'revanche'); gov(c, { ideo: 'com', name: 'Deutsche Räterepublik', flag: 'GRR', leader: 'Ernst Thälmann', spirit: 'machtkampf', days: 180, news: 'Generalstreik und Aufstand: In Berlin wird die Deutsche Räterepublik ausgerufen.' }); } }),
    F('raete', 'Arbeiter- und Soldatenräte', 16, 3, { req: ['streik'], alt: 1, d: 'Beendet den Machtkampf, Eigenheit „Räteherrschaft“ (Rüstungsbau +10 %), Allgemeine Wehrpflicht', fx: (c) => { rsp(c, 'machtkampf'); sp(c, 'raete'); law(c, 'con', 2); } }),
    F('moskau', 'Bruderbund mit Moskau', 17, 3, { req: ['streik'], alt: 1, ok: () => on('SOV'), okt: 'Die Sowjetunion besteht', d: 'Beziehungen zur Sowjetunion +60, Beitritt zur Komintern', fx: (c) => { rel('GER', 'SOV', 60); join(c, 'KOM'); } }),
    F('plan5d', 'Deutscher Fünfjahresplan', 16, 4, { req: ['raete'], alt: 1, d: '4 Rüstungs- und 2 Zivilfabriken', fx: (c) => { fac(c, 'mil', 4); fac(c, 'civ', 2); } }),
    F('weltrev', 'Weltrevolution', 17, 4, { req: ['moskau'], alt: 1, ok: () => on('POL') && !war('GER', 'POL'), okt: 'Polen besteht', prep: ['POL'], d: 'Kriegsziel Polen – der Weg nach Osten wird frei', fx: (c) => plan(c, ['POL']) }),
    F('rheinarmee', 'Revolution im Westen', 17, 5, { req: ['weltrev'], alt: 1, ok: () => yr() >= 1939 && on('FRA'), okt: 'Ab 1939', prep: ['FRA'], d: 'Kriegsziele Frankreich, Belgien und Niederlande', fx: (c) => plan(c, ['FRA', 'BEL', 'HOL']) }),
  ];
  T.GER.br = [[0, 1, 'Wirtschaft'], [2, 4, 'Heer'], [5, 5, 'Luftwaffe'], [6, 7, 'Kriegsmarine'], [8, 11, 'Führerstaat'], [12, 13, 'Kaiserreich'], [14, 15, 'Republik'], [16, 17, 'Räterepublik']];

  // =============================== SOWJETUNION ===============================
  T.SOV = [
    F('plan2', 'Zweiter Fünfjahresplan', 0, 0, { d: '3 Zivilfabriken', fx: (c) => fac(c, 'civ', 3) }),
    F('plan3', 'Dritter Fünfjahresplan', 0, 1, { req: ['plan2'], d: '3 Rüstungs- und 2 Zivilfabriken', fx: (c) => { fac(c, 'mil', 3); fac(c, 'civ', 2); } }),
    F('magnit', 'Magnitogorsk', 1, 1, { req: ['plan2'], d: '2 Zivilfabriken, Rohstoffe +10 %', fx: (c) => { fac(c, 'civ', 2); mod(c, { resOut: 0.1 }); } }),
    F('ural', 'Industrie hinter dem Ural', 0, 2, { req: ['plan3'], d: '5 Rüstungsfabriken im Ural', fx: () => { bld('Swerdlowsk', 'mil', 2); bld('Tscheljabinsk', 'mil', 2); bld('Molotow', 'mil', 1); } }),
    F('akad', 'Akademie der Wissenschaften', 1, 2, { req: ['magnit'], d: '+1 Forschungsplatz', fx: slot }),
    F('tanko', 'Panzerwerke', 0, 3, { req: ['ural'], d: '350 Panzer, Technologie „Mittlere Panzer“', fx: (c) => { gain(c, 'tank', 350); tech(c, 'pz2'); } }),
    F('akad2', 'Konstruktionsbüros', 1, 3, { req: ['akad'], d: '+1 Forschungsplatz', fx: slot }),
    F('purge', 'Große Säuberung', 3, 0, { ex: ['bucharin', 'trotzki'], at: '1937-01-10', d: '+150 politische Macht, Stabilität +10 % – aber das Offizierskorps leidet für Jahre', fx: (c) => { pp(c, 150); stab(c, 0.1); sp(c, 'purge', 1900); } }),
    F('verf', 'Stalin-Verfassung', 4, 0, { d: 'Stabilität +5 %, +50 politische Macht', fx: (c) => { stab(c, 0.05); pp(c, 50); } }),
    F('rkka', 'Reform der Roten Armee', 3, 1, { req: ['purge'], ok: () => yr() >= 1940, okt: 'Ab 1940', at: '1941-12-01', d: 'Beendet die Folgen der Säuberung, 2000 Gewehre', fx: (c) => { rsp(c, 'purge'); gain(c, 'inf', 2000); } }),
    F('tief', 'Tiefe Operation', 4, 1, { req: ['verf'], d: 'Doktrin „Tiefe Operation I“ oder Heer +5 %', fx: (c) => { if (!['mw1', 'fp1', 'ds1', 'mm1'].some((t) => c.tech[t])) tech(c, 'ds1'); else mod(c, { atk: 0.05 }); } }),
    F('stalinl', 'Stalin-Linie', 3, 2, { req: ['rkka'], d: 'Festungen an der Westgrenze', fx: () => { for (const n of ['Minsk', 'Kiew', 'Pskow', 'Witebsk', 'Schytomyr', 'Odessa']) bld(n, 'fort', 2); } }),
    F('vvs', 'Rote Luftflotte', 4, 2, { req: ['tief'], d: '300 Jäger, 200 Bomber', fx: (c) => { gain(c, 'fighter', 300); gain(c, 'bomber', 200); } }),
    F('komint', 'Internationale Solidarität', 6, 0, { d: 'Bessere Beziehungen zu allen kommunistischen Bewegungen, Hilfe für Rotchina', fx: (c) => { if (on('PRC')) { rel('SOV', 'PRC', 50); H.Po.gain(H.G.C.PRC, 'inf', 1500); } pp(c, 40); } }),
    F('winter', 'Karelische Frage', 6, 1, { req: ['komint'], days: 20, ok: () => on('FIN') && !war('SOV', 'FIN'), okt: 'Finnland besteht', at: '1939-11-10', prep: ['FIN'], d: 'Fordert die Karelische Landenge von Finnland', fx: () => fire('FIN', 'winterwar') }),
    F('baltic', 'Baltische Frage', 7, 1, { req: ['komint'], days: 15, ok: () => !!H.G.flags.mr, okt: 'Pakt mit Deutschland geschlossen', at: '1940-06-01', d: 'Ultimaten an Estland, Lettland und Litauen', fx: () => { for (const t of ['EST', 'LAT', 'LIT']) if (on(t)) fire(t, 'baltic'); } }),
    F('bess', 'Bessarabien', 8, 1, { req: ['komint'], days: 10, ok: () => on('ROM') && owns('ROM', 'Kischinau') && !war('SOV', 'ROM'), okt: 'Rumänien hält Bessarabien', at: '1940-06-18', d: 'Fordert Bessarabien von Rumänien', fx: () => fire('ROM', 'bessarabia') }),
    F('japan', 'Neutralitätspakt mit Japan', 7, 2, { any: ['winter', 'baltic'], ok: () => on('JAP') && !war('SOV', 'JAP'), okt: 'Kein Krieg mit Japan', at: '1941-04-01', days: 30, d: 'Nichtangriffspakt mit Japan', fx: () => H.Dp.nap('SOV', 'JAP', 5) }),
    F('patriot', 'Großer Vaterländischer Krieg', 6, 3, { ok: (c) => inWar(c) && H.Dp.lostFrac(c.tag) > 0.02, okt: 'Der Feind steht im Land', at: '1936-01-01', days: 20, d: 'Kriegsunterstützung +30 %, Wehrfähige +25 %, Kernland-Verteidigung +15 %', fx: (c) => { sp(c, 'patriotic'); law(c, 'con', 3); law(c, 'eco', 3); } }),
    F('hilfe', 'Hilfe der Verbündeten', 7, 4, { req: ['patriot'], days: 30, at: '1936-01-01', d: '1500 Lastwagen, 300 Jäger, 2000 Gewehre', fx: (c) => { gain(c, 'truck', 1500); gain(c, 'fighter', 300); gain(c, 'inf', 2000); } }),
    F('gegen', 'Die große Gegenoffensive', 6, 4, { req: ['patriot'], ok: () => yr() >= 1942.8, okt: 'Ab Ende 1942', at: '1942-11-01', d: 'Heer: Angriff +10 %, Erholung +15 %', fx: (c) => mod(c, { atk: 0.1, orgRegen: 0.15 }) }),
    F('bucharin', 'Bucharins Weg', 9, 0, { ex: ['purge', 'trotzki'], alt: 1, ai: 0.2, d: 'Keine Säuberung: Stalin wird kaltgestellt, Nikolai Bucharin führt die Partei. Stabilität +5 %.', fx: (c) => { stab(c, 0.05); gov(c, { leader: 'Nikolai Bucharin', news: 'Machtwechsel im Kreml: Nikolai Bucharin übernimmt die Führung der Partei.' }); } }),
    F('nep', 'Neue Ökonomische Politik', 9, 1, { req: ['bucharin'], alt: 1, d: 'Eigenheit „NEP“ (ziviler Bau +10 %, Stabilität +5 %), 2 Zivilfabriken', fx: (c) => { sp(c, 'nep'); fac(c, 'civ', 2); } }),
    F('tucha', 'Tuchatschewskis Reformen', 9, 2, { req: ['nep'], alt: 1, d: 'Doktrin „Tiefe Operation I“ (sonst Heer +5 %), 300 Panzer, Organisation +5 %', fx: (c) => { if (!['mw1', 'fp1', 'ds1', 'mm1'].some((t) => c.tech[t])) tech(c, 'ds1'); else mod(c, { atk: 0.05 }); gain(c, 'tank', 300); mod(c, { org: 0.05 }); } }),
    F('kollsich', 'Kollektive Sicherheit', 9, 3, { req: ['tucha'], alt: 1, d: 'Beziehungen zu Frankreich, Großbritannien und der Tschechoslowakei +40, Garantie für die Tschechoslowakei', fx: () => { relAll('SOV', ['FRA', 'ENG', 'CZE'], 40); guar('SOV', 'CZE'); } }),
    F('trotzki', 'Trotzkis Rückkehr', 10, 0, { ex: ['purge', 'bucharin'], alt: 1, ai: 0.1, d: 'Leo Trotzki kehrt aus dem Exil zurück und übernimmt die Partei. Eigenheit „Permanente Revolution“ (Kriegsunterstützung +10 %, Wehrfähige +10 %).', fx: (c) => { sp(c, 'permrev'); gov(c, { leader: 'Leo Trotzki', news: 'Sensation in Moskau: Leo Trotzki kehrt zurück und übernimmt die Macht.' }); } }),
    F('export', 'Export der Revolution', 10, 1, { req: ['trotzki'], alt: 1, d: 'Kommunismus gewinnt 10 % Zustimmung in Polen, Rumänien, Ungarn, Deutschland, Frankreich und Spanien', fx: () => { for (const t of ['POL', 'ROM', 'HUN', 'GER', 'FRA', 'SPA']) if (on(t)) pop(H.G.C[t], 'com', 10); } }),
    F('rotfront', 'Rote Armee nach Westen', 10, 2, { req: ['export'], alt: 1, ok: () => yr() >= 1938 && on('POL'), okt: 'Ab 1938, Polen besteht', prep: ['POL'], d: 'Kriegsziele Polen und Rumänien', fx: (c) => plan(c, ['POL', 'ROM']) }),
    F('weltkom', 'Weltkommune', 10, 3, { req: ['rotfront'], alt: 1, d: 'Lädt alle kommunistischen Staaten in die Komintern ein, Kriegsunterstützung +10 %', fx: (c) => { ws(c, 0.1); if (H.G.fac.KOM) H.Po.invite(c, 'KOM', Object.keys(H.G.C).filter((t) => on(t) && H.G.C[t].ideo === 'com')); } }),
  ];
  T.SOV.br = [[0, 1, 'Industrie'], [3, 4, 'Partei und Armee'], [6, 8, 'Außenpolitik'], [9, 10, 'Andere Wege']];

  // =============================== VEREINIGTES KÖNIGREICH ===============================
  T.ENG = [
    F('rearm', 'Aufrüstung beginnen', 0, 0, { d: '2 Rüstungsfabriken', fx: (c) => fac(c, 'mil', 2) }),
    F('shadow', 'Schattenfabriken', 0, 1, { req: ['rearm'], d: '3 Rüstungsfabriken', fx: (c) => fac(c, 'mil', 3) }),
    F('steel', 'Stahl aus Sheffield', 1, 1, { req: ['rearm'], d: '2 Zivilfabriken', fx: (c) => fac(c, 'civ', 2) }),
    F('boffins', 'Forschung für den Krieg', 0, 2, { req: ['shadow'], d: '+1 Forschungsplatz', fx: slot }),
    F('tube', 'Tube Alloys', 0, 3, { req: ['boffins'], ok: () => yr() >= 1940, okt: 'Ab 1940', d: '+1 Forschungsplatz, Technologie „Kernphysik“', fx: (c) => { slot(c); tech(c, 'atom1'); } }),
    F('raf', 'Royal Air Force', 2, 0, { d: '250 Jäger, Technologie „Jagdflugzeuge II“', fx: (c) => { gain(c, 'fighter', 250); tech(c, 'ftr2'); } }),
    F('radar', 'Radarkette', 2, 1, { req: ['raf'], d: 'Jäger +15 %, Bombenschäden −20 %', fx: (c) => { sp(c, 'radar'); tech(c, 'radar1'); } }),
    F('bomber', 'Bomber Command', 3, 1, { req: ['raf'], d: '150 Fernbomber', fx: (c) => { gain(c, 'strat', 150); tech(c, 'strat1'); } }),
    F('navy', 'Flottenbauprogramm', 4, 0, { d: '3 Werften, 4 Zerstörer', fx: (c) => { fac(c, 'dock', 3); H.Po.ships(c, 'dd', 4); } }),
    F('asdic', 'Geleitschutz', 4, 1, { req: ['navy'], d: 'Technologien „Sonar“ und „Geleitzüge“', fx: (c) => { tech(c, 'dd2'); tech(c, 'sonar'); tech(c, 'conv'); } }),
    F('appease', 'Politik der Beschwichtigung', 6, 0, { ex: ['warn'], d: '+120 politische Macht, Stabilität +5 %', fx: (c) => { pp(c, 120); stab(c, 0.05); } }),
    F('warn', 'Churchills Warnungen', 7, 0, { ex: ['appease'], d: 'Beendet die Beschwichtigungspolitik, Kriegsunterstützung +10 %', fx: (c) => { rsp(c, 'appease'); ws(c, 0.1); } }),
    F('empire', 'Empire-Konferenz', 6, 1, { any: ['appease', 'warn'], d: 'Rohstoffe +10 %, 2000 Gewehre für die Kolonialtruppen', fx: (c) => { mod(c, { resOut: 0.1 }); gain(c, 'inf', 2000); } }),
    F('garant', 'Garantie für Polen', 7, 1, { any: ['appease', 'warn'], days: 30, ok: () => on('POL'), okt: 'Polen besteht', at: '1939-03-18', d: 'Garantiert Polen, Rumänien und Griechenland; beendet die Beschwichtigung', fx: (c) => { rsp(c, 'appease'); for (const t of ['POL', 'ROM', 'GRE']) if (on(t)) H.Dp.guarantee('ENG', t); } }),
    F('wehrpfl', 'Wehrpflichtgesetz', 6, 2, { req: ['empire'], ok: () => H.G.tension >= 25, okt: 'Weltspannung ≥ 25 %', at: '1939-04-20', days: 30, d: 'Begrenzte Wehrpflicht, 1500 Gewehre', fx: (c) => { law(c, 'con', 1); gain(c, 'inf', 1500); } }),
    F('kabinett', 'Kriegskabinett', 7, 2, { ok: (c) => inWar(c), okt: 'Im Krieg', at: '1936-01-01', days: 30, d: 'Durchhaltewille: Kriegsunterstützung +20 %, Kapitulation in weiter Ferne', fx: (c) => { rsp(c, 'appease'); sp(c, 'blitzspirit'); c.leader = 'Winston Churchill'; law(c, 'eco', 3); law(c, 'con', 2); } }),
    F('home', 'Home Guard', 6, 3, { req: ['kabinett'], days: 30, at: '1936-01-01', d: '6 Garnisons-Divisionen im Mutterland', fx: (c) => { divs(c, 'gar', 3, 'London'); divs(c, 'gar', 3, 'Birmingham'); } }),
    F('desert', 'Wüstenarmee', 7, 3, { req: ['kabinett'], days: 30, at: '1936-01-01', d: '3 Infanterie-Divisionen und 1 Panzer-Division in Ägypten', fx: (c) => { divs(c, 'inf', 3, 'Kairo'); divs(c, 'lpz', 1, 'Kairo'); } }),
    F('zweite', 'Die zweite Front', 7, 4, { req: ['desert'], ok: () => yr() >= 1943, okt: 'Ab 1943', at: '1943-03-01', d: 'Landungen 40 % leichter, Technologie „Amphibische Operationen“', fx: (c) => { tech(c, 'land1'); tech(c, 'land2'); mod(c, { invasion: 0.15 }); } }),
    F('spitfire', 'Spitfire', 2, 2, { req: ['radar'], d: 'Jäger +10 %, 200 Jäger', fx: (c) => { mod(c, { airAtk: 0.1 }); gain(c, 'fighter', 200); } }),
    F('kgv', 'King-George-V-Klasse', 4, 2, { req: ['asdic'], d: 'Technologie „Schnelle Schlachtschiffe“, 1 Schlachtschiff', fx: (c) => { tech(c, 'ca2'); tech(c, 'bb2'); H.Po.ships(c, 'bb', 1); } }),
    F('ark', 'Ark Royal', 5, 1, { req: ['navy'], d: 'Technologie „Flottenträger“, 1 Flugzeugträger', fx: (c) => { tech(c, 'cv1'); tech(c, 'cv2'); H.Po.ships(c, 'cv', 1); } }),
    F('edward', 'Der König bleibt', 9, 0, { ex: ['abdank'], alt: 1, ai: lean('neu', 1), d: 'Edward VIII. verzichtet nicht auf den Thron: Autoritär +15 %, Eigenheit „Partei des Königs“', fx: (c) => { pop(c, 'neu', 15); sp(c, 'kingsparty'); } }),
    F('abdank', 'Abdankungskrise', 10, 0, { ex: ['edward'], at: '1936-12-11', days: 20, d: 'Edward VIII. dankt ab, Georg VI. wird König: Stabilität +5 %, +40 politische Macht', fx: (c) => { stab(c, 0.05); pp(c, 40); } }),
    F('mosley', 'Marsch der Schwarzhemden', 9, 1, { req: ['edward'], ex: ['kingrule'], alt: 1, days: 45, d: 'Regierungswechsel: faschistische „Britische Union“ unter Oswald Mosley, neue Flagge. Machtkampf für 180 Tage.', fx: (c) => gov(c, { ideo: 'fas', name: 'Britische Union', flag: 'BUF', leader: 'Oswald Mosley', spirit: 'machtkampf', days: 180, news: 'London: Die Schwarzhemden übernehmen die Macht, Oswald Mosley wird Premierminister.' }) }),
    F('kingrule', 'Königliche Regierung', 10, 1, { req: ['edward'], ex: ['mosley'], alt: 1, days: 40, d: 'Regierungswechsel: autoritär, Edward VIII. regiert selbst. Stabilität −5 %.', fx: (c) => gov(c, { ideo: 'neu', leader: 'Edward VIII.', stab: -0.05, news: 'Verfassungskrise: König Edward VIII. entlässt das Kabinett und regiert selbst.' }) }),
    F('imperfed', 'Imperiale Föderation', 9.5, 2, { any: ['mosley', 'kingrule'], alt: 1, d: 'Beendet den Machtkampf, Rohstoffe +10 %, +100 politische Macht, 2 Rüstungsfabriken', fx: (c) => { rsp(c, 'machtkampf'); mod(c, { resOut: 0.1 }); pp(c, 100); fac(c, 'mil', 2); } }),
    F('berlinpakt', 'Verständigung mit Berlin', 9, 3, { req: ['imperfed'], alt: 1, ok: () => on('GER') && !war('ENG', 'GER'), okt: 'Kein Krieg mit Deutschland', d: 'Nichtangriffspakt mit Deutschland, Beziehungen +50', fx: () => { rel('ENG', 'GER', 50); H.Dp.nap('ENG', 'GER', 10); } }),
    F('empireal', 'Reichsverteidigung', 10, 3, { req: ['imperfed'], alt: 1, d: 'Gründet die „Reichsverteidigung“ und lädt Kanada, Australien, Neuseeland, Südafrika und Indien ein', fx: (c) => bund(c, 'EMP', 'Reichsverteidigung', '#8a3a44', ['CAN', 'AST', 'NZL', 'SAF', 'RAJ']) }),
  ];
  T.ENG.br = [[0, 1, 'Industrie'], [2, 3, 'Royal Air Force'], [4, 5, 'Royal Navy'], [6, 7, 'Politik'], [9, 10, 'Krone und Reich']];

  // =============================== FRANKREICH ===============================
  T.FRA = [
    F('plan', 'Wirtschaftsplan', 0, 0, { d: '2 Zivilfabriken', fx: (c) => fac(c, 'civ', 2) }),
    F('arsenal', 'Staatliche Arsenale', 0, 1, { req: ['plan'], d: '3 Rüstungsfabriken', fx: (c) => fac(c, 'mil', 3) }),
    F('cnrs', 'Nationale Forschung', 1, 1, { req: ['plan'], d: '+1 Forschungsplatz', fx: slot }),
    F('arsenal2', 'Rüstungsanstrengung', 0, 2, { req: ['arsenal'], ok: () => H.G.tension >= 20, okt: 'Weltspannung ≥ 20 %', d: '3 Rüstungsfabriken', fx: (c) => fac(c, 'mil', 3) }),
    F('front', 'Volksfront', 3, 0, { ex: ['ligue'], at: '1936-04-01', d: 'Stabilität +8 %, Rüstung −3 %', fx: (c) => { sp(c, 'popfront'); c.leader = 'Léon Blum'; } }),
    F('ligue', 'Bürgerblock', 4, 0, { ex: ['front'], ai: 0.3, d: 'Faschismus gewinnt an Boden, +80 politische Macht', fx: (c) => { H.Po.popShift(c, 'fas', 10); pp(c, 80); } }),
    F('union', 'Nationale Einheit', 3, 1, { any: ['front', 'ligue'], d: 'Beendet „Zerrissene Republik“', fx: (c) => rsp(c, 'divided') }),
    F('maginot', 'Maginot-Linie verlängern', 5, 0, { d: 'Festungen bis zum Ärmelkanal', fx: () => { for (const n of ['Lille', 'Reims', 'Nancy']) bld(n, 'fort', 2); } }),
    F('armee', 'Heeresreform', 5, 1, { req: ['maginot'], d: 'Beendet das „Maginot-Denken“, 1500 Gewehre', fx: (c) => { rsp(c, 'maginot'); gain(c, 'inf', 1500); } }),
    F('chars', 'Panzerdivisionen', 5, 2, { req: ['armee'], d: '200 Panzer, Doktrin „Bewegungskrieg I“ (falls noch keine Doktrin)', fx: (c) => { gain(c, 'tank', 200); if (!['mw1', 'fp1', 'ds1', 'mm1'].some((t) => c.tech[t])) tech(c, 'mw1'); } }),
    F('air', 'Armée de l\'Air', 6, 1, { d: '220 Jäger, Technologie „Jagdflugzeuge II“', fx: (c) => { gain(c, 'fighter', 220); tech(c, 'ftr2'); } }),
    F('entente', 'Kleine Entente', 7, 0, { d: 'Garantiert die Tschechoslowakei, Rumänien und Jugoslawien', fx: () => { for (const t of ['CZE', 'ROM', 'YUG']) if (on(t)) H.Dp.guarantee('FRA', t); } }),
    F('polen', 'Garantie für Polen', 7, 1, { days: 30, ok: () => on('POL'), okt: 'Polen besteht', at: '1939-03-25', d: 'Garantiert die Unabhängigkeit Polens', fx: () => H.Dp.guarantee('FRA', 'POL') }),
    F('sacree', 'Union sacrée', 7, 2, { ok: (c) => inWar(c), okt: 'Im Krieg', at: '1936-01-01', days: 30, d: 'Kriegsunterstützung +15 %, Kriegswirtschaft', fx: (c) => { ws(c, 0.15); rsp(c, 'divided'); law(c, 'eco', 3); law(c, 'con', 2); } }),
    F('kolonial', 'Kolonialarmee', 8, 2, { ok: (c) => inWar(c), okt: 'Im Krieg', at: '1936-01-01', days: 30, d: '4 Infanterie-Divisionen aus Nordafrika', fx: (c) => divs(c, 'inf', 4, 'Marseille') }),
    F('thorez', 'Die Kommune', 2, 1, { req: ['front'], alt: 1, ai: 0.2, days: 45, d: 'Regierungswechsel: „Französische Kommune“ unter Maurice Thorez, neue Flagge. Machtkampf für 180 Tage.', fx: (c) => gov(c, { ideo: 'com', name: 'Französische Kommune', flag: 'FRC', leader: 'Maurice Thorez', spirit: 'machtkampf', days: 180, news: 'Paris: Die Kommunisten übernehmen die Macht, Maurice Thorez ruft die Kommune aus.' }) }),
    F('kommune', 'Fabriken den Arbeitern', 2, 2, { req: ['thorez'], alt: 1, d: 'Beendet den Machtkampf und die „Zerrissene Republik“, Eigenheit „Kommune“, Allgemeine Wehrpflicht', fx: (c) => { rsp(c, 'machtkampf'); rsp(c, 'divided'); sp(c, 'commune'); law(c, 'con', 2); } }),
    F('komfra', 'Bündnis mit Moskau', 2, 3, { req: ['kommune'], alt: 1, ok: () => on('SOV'), okt: 'Die Sowjetunion besteht', d: 'Beziehungen zur Sowjetunion +60, Beitritt zur Komintern', fx: (c) => { rel('FRA', 'SOV', 60); join(c, 'KOM'); } }),
    F('rocque', 'Croix-de-Feu', 4, 1, { req: ['ligue'], alt: 1, ai: 0.4, days: 45, d: 'Regierungswechsel: autoritärer „État français“ unter François de La Rocque. Machtkampf für 120 Tage.', fx: (c) => gov(c, { ideo: 'neu', name: 'État français', flag: 'FRS', leader: 'François de La Rocque', spirit: 'machtkampf', days: 120, news: 'Paris: Die Feuerkreuzler übernehmen die Regierung, François de La Rocque wird Ministerpräsident.' }) }),
    F('revnat', 'Nationale Revolution', 4, 2, { req: ['rocque'], alt: 1, d: 'Beendet den Machtkampf und die „Zerrissene Republik“, Eigenheit „Nationale Revolution“', fx: (c) => { rsp(c, 'machtkampf'); rsp(c, 'divided'); sp(c, 'revnat'); } }),
    F('latin', 'Lateinischer Block', 4, 3, { req: ['revnat'], alt: 1, d: 'Gründet den „Lateinischen Block“ und lädt Italien, Spanien und Portugal ein', fx: (c) => bund(c, 'LAT', 'Lateinischer Block', '#5470a8', ['ITA', 'SPA', 'SPN', 'POR']) }),
    F('richelieu', 'Richelieu-Klasse', 8, 0, { d: '2 Werften, Technologie „Schnelle Schlachtschiffe“, 1 Schlachtschiff', fx: (c) => { fac(c, 'dock', 2); tech(c, 'ca2'); tech(c, 'bb2'); H.Po.ships(c, 'bb', 1); } }),
    F('d520', 'Dewoitine D.520', 6, 2, { req: ['air'], d: 'Jäger +10 %, 150 Jäger', fx: (c) => { mod(c, { airAtk: 0.1 }); gain(c, 'fighter', 150); } }),
  ];
  T.FRA.br = [[0, 1, 'Industrie'], [2, 4, 'Politik'], [5, 6, 'Armee und Luftwaffe'], [7, 8, 'Außenpolitik']];

  // =============================== ITALIEN ===============================
  T.ITA = [
    F('autark', 'Autarkie', 0, 0, { d: '2 Zivilfabriken', fx: (c) => fac(c, 'civ', 2) }),
    F('iri', 'Staatsindustrie IRI', 0, 1, { req: ['autark'], d: '3 Rüstungsfabriken', fx: (c) => fac(c, 'mil', 3) }),
    F('cnr', 'Nationaler Forschungsrat', 1, 1, { req: ['autark'], d: '+1 Forschungsplatz', fx: slot }),
    F('ansaldo', 'Werften von Genua', 0, 2, { req: ['iri'], d: '2 Werften, 2 Rüstungsfabriken', fx: (c) => { fac(c, 'dock', 2); fac(c, 'mil', 2); } }),
    F('impero', 'Das Imperium', 3, 0, { ok: () => !on('ETH') || !war('ITA', 'ETH'), okt: 'Der Abessinienkrieg ist beendet', at: '1936-01-01', days: 30, d: 'Stabilität und Kriegsunterstützung +8 %, +80 politische Macht', fx: (c) => { stab(c, 0.08); ws(c, 0.08); pp(c, 80); } }),
    F('esercito', 'Heeresreform', 3, 1, { d: '2000 Gewehre, 80 Geschütze', fx: (c) => { gain(c, 'inf', 2000); gain(c, 'art', 80); } }),
    F('alpini', 'Alpini und Bersaglieri', 4, 2, { req: ['esercito'], d: '2 Gebirgs-Divisionen', fx: (c) => divs(c, 'geb', 2, 'Turin') }),
    F('regia', 'Regia Aeronautica', 5, 0, { d: '200 Jäger, 100 Bomber', fx: (c) => { gain(c, 'fighter', 200); gain(c, 'bomber', 100); } }),
    F('marina', 'Regia Marina', 6, 0, { d: '2 Werften, 4 U-Boote', fx: (c) => { fac(c, 'dock', 2); H.Po.ships(c, 'ss', 4); } }),
    F('spagna', 'Intervention in Spanien', 7, 0, { ok: () => on('SPN') && war('SPA', 'SPN'), okt: 'Spanischer Bürgerkrieg', at: '1936-08-01', days: 30, d: 'Waffenhilfe für die Aufständischen, Heer sammelt Erfahrung', fx: (c) => { H.Po.lendLease('ITA', 'SPN', 0.25); H.Po.gain(H.G.C.SPN, 'inf', 1500); mod(c, { atk: 0.03 }); rel('ITA', 'SPN', 40); } }),
    F('albania', 'Besetzung Albaniens', 8, 0, { days: 15, ok: () => on('ALB') && !inWar(H.G.C.ALB), okt: 'Albanien besteht', at: '1939-03-22', d: 'Albanien wird Teil des Imperiums', fx: () => { H.Dp.annexPeaceful('ALB', 'ITA', false); H.Dp.tension(3); H.W.news('Italien besetzt Albanien.', 'dip', ['ITA', 'ALB']); } }),
    F('stahl', 'Stahlpakt', 7, 1, { ex: ['gran'], days: 30, ok: () => on('GER'), okt: 'Deutschland besteht', at: '1939-04-25', d: 'Nichtangriffspakt und enge Beziehungen mit Deutschland', fx: () => { H.Dp.nap('ITA', 'GER', 12); rel('ITA', 'GER', 40); } }),
    F('entry', 'Kriegseintritt', 7, 2, { req: ['stahl'], days: 15, ok: () => on('GER') && !!H.G.fac.AXE && [...H.Dp.enemies('GER')].some((e) => D.C[e].major), okt: 'Deutschland führt Krieg gegen eine Großmacht', at: '1940-05-26', d: 'Italien tritt den Achsenmächten und ihren Kriegen bei', fx: (c) => { H.Dp.joinFaction('ITA', 'AXE'); sp(c, 'romanemp'); law(c, 'eco', 3); } }),
    F('grecia', 'Griechenlandfeldzug', 8, 3, { req: ['entry'], days: 28, ok: () => on('GRE'), okt: 'Griechenland besteht', at: '1940-09-30', prep: ['GRE'], d: 'Kriegsziel Griechenland', fx: (c) => plan(c, ['GRE']) }),
    F('suez', 'Marsch auf Suez', 6, 3, { req: ['entry'], ok: () => war('ITA', 'ENG'), okt: 'Im Krieg mit Großbritannien', at: '1940-08-10', days: 30, d: '3 Infanterie-Divisionen in Libyen, Nachschubbedarf −10 %', fx: (c) => { divs(c, 'inf', 3, 'Tobruk'); mod(c, { supplyUse: -0.1 }); } }),
    F('littorio', 'Littorio-Klasse', 6, 1, { req: ['marina'], d: 'Technologie „Schnelle Schlachtschiffe“, 1 Schlachtschiff', fx: (c) => { tech(c, 'ca2'); tech(c, 'bb2'); H.Po.ships(c, 'bb', 1); } }),
    F('folgore', 'Division Folgore', 4, 3, { req: ['alpini'], d: '2 Infanterie-Divisionen, Heer: Angriff +5 %', fx: (c) => { divs(c, 'inf', 2, 'Rom'); mod(c, { atk: 0.05 }); } }),
    F('gran', 'Der Große Rat', 9, 0, { ex: ['stahl'], alt: 1, ai: lean('neu', 0.8), d: 'Ciano und Grandi suchen den Bruch mit Mussolini: Autoritär +15 %', fx: (c) => pop(c, 'neu', 15) }),
    F('badoglio', 'Der König entmachtet den Duce', 9, 1, { req: ['gran'], alt: 1, days: 40, d: 'Regierungswechsel: „Königreich Italien“ unter Viktor Emanuel III., neue Flagge. Machtkampf für 120 Tage.', fx: (c) => gov(c, { ideo: 'neu', name: 'Königreich Italien', flag: 'ITK', leader: 'Viktor Emanuel III.', spirit: 'machtkampf', days: 120, news: 'Rom: Der König lässt Mussolini verhaften und übernimmt selbst die Regierung.' }) }),
    F('savoia', 'Haus Savoyen', 9, 2, { req: ['badoglio'], alt: 1, d: 'Beendet den Machtkampf, Eigenheit „Haus Savoyen“, Beziehungen zu London und Paris +40', fx: (c) => { rsp(c, 'machtkampf'); sp(c, 'savoia'); relAll('ITA', ['ENG', 'FRA'], 40); } }),
    F('alliita', 'An der Seite der Alliierten', 9, 3, { req: ['savoia'], alt: 1, ok: allies, okt: 'Die Alliierten bestehen, kein Krieg mit ihnen', d: 'Tritt den Alliierten bei', fx: (c) => join(c, 'ALL') }),
    F('adria', 'Adriatische Allianz', 10, 3, { req: ['savoia'], alt: 1, d: 'Gründet die „Adriatische Allianz“ und lädt Jugoslawien, Griechenland, Albanien und Ungarn ein', fx: (c) => bund(c, 'ADR', 'Adriatische Allianz', '#3f8a52', ['YUG', 'GRE', 'ALB', 'HUN']) }),
  ];
  T.ITA.br = [[0, 1, 'Industrie'], [3, 4, 'Heer'], [5, 6, 'Luft und See'], [7, 8, 'Imperium'], [9, 10, 'Die Krone']];

  // =============================== JAPAN ===============================
  T.JAP = [
    F('zaib', 'Rüstungskonzerne', 0, 0, { d: '2 Rüstungsfabriken', fx: (c) => fac(c, 'mil', 2) }),
    F('mand', 'Industrie der Mandschurei', 0, 1, { req: ['zaib'], d: '2 Zivilfabriken, Rohstoffe +10 %', fx: (c) => { fac(c, 'civ', 2); mod(c, { resOut: 0.1 }); } }),
    F('riken', 'Forschungsinstitute', 1, 1, { req: ['zaib'], d: '+1 Forschungsplatz', fx: slot }),
    F('mobil', 'Nationale Mobilisierung', 0, 2, { req: ['mand'], ok: (c) => inWar(c), okt: 'Im Krieg', at: '1938-03-01', d: 'Kriegswirtschaft, Allgemeine Wehrpflicht, 3 Rüstungsfabriken', fx: (c) => { law(c, 'eco', 3); law(c, 'con', 2); fac(c, 'mil', 3); } }),
    F('heer', 'Heeresausbau', 3, 0, { d: '2500 Gewehre, 80 Geschütze', fx: (c) => { gain(c, 'inf', 2500); gain(c, 'art', 80); } }),
    F('flotte', 'Flottenrüstung', 4, 0, { d: '3 Werften, 4 Zerstörer', fx: (c) => { fac(c, 'dock', 3); H.Po.ships(c, 'dd', 4); } }),
    F('kido', 'Trägerflotte', 4, 1, { req: ['flotte'], d: '1 Flugzeugträger, Technologie „Flottenträger“', fx: (c) => { tech(c, 'cv1'); tech(c, 'cv2'); H.Po.ships(c, 'cv', 1); } }),
    F('zero', 'Marineflieger', 5, 1, { req: ['flotte'], d: '250 Jäger, Technologien „Jagdflugzeuge II“ und „Marineflieger“', fx: (c) => { gain(c, 'fighter', 250); tech(c, 'ftr2'); tech(c, 'navair'); } }),
    F('marco', 'Zwischenfall an der Marco-Polo-Brücke', 7, 0, { ex: ['taisho'], days: 36, ok: () => on('CHI') && !war('JAP', 'CHI'), okt: 'China besteht', at: '1937-06-01', prep: ['CHI'], d: 'Kriegsziel China', fx: (c) => { plan(c, ['CHI'], { name: 'Zweiter Japanisch-Chinesischer Krieg' }); } }),
    F('pakt', 'Dreimächtepakt', 8, 0, { ok: () => on('GER'), okt: 'Deutschland besteht', at: '1940-08-01', d: 'Nichtangriffspakte mit Deutschland und Italien', fx: () => { H.Dp.nap('JAP', 'GER', 12); if (on('ITA')) H.Dp.nap('JAP', 'ITA', 12); rel('JAP', 'GER', 30); } }),
    F('indo', 'Vorstoß nach Indochina', 7, 1, { req: ['marco'], days: 30, ok: () => on('FRA') && (H.G.C.FRA.lord === 'GER' || H.Dp.lostFrac('FRA') > 0.3) && owns('FRA', 'Hanoi'), okt: 'Frankreich ist besiegt', at: '1940-08-25', d: 'Besetzt Französisch-Indochina – die USA werden reagieren', fx: () => D.SCRIPT.indochina() }),
    F('neutral', 'Neutralitätspakt mit Moskau', 8, 1, { ex: ['nord'], ok: () => on('SOV') && !war('JAP', 'SOV'), okt: 'Kein Krieg mit der Sowjetunion', at: '1941-03-10', days: 30, d: 'Nichtangriffspakt mit der Sowjetunion', fx: () => H.Dp.nap('JAP', 'SOV', 5) }),
    F('sued', 'Schlag nach Süden', 7, 2, { req: ['indo'], ex: ['nord'], days: 30, at: '1941-11-07', d: 'Krieg gegen die USA, Großbritannien und die Niederlande; 120 Tage Überraschungsbonus, Wohlstandssphäre', fx: (c) => { sp(c, 'barbarossa', 120); sp(c, 'coprosper'); plan(c, ['USA', 'ENG', 'HOL'], { name: 'Pazifikkrieg' }); if (on('SIA')) fire('SIA', 'siam'); } }),
    F('nord', 'Schlag nach Norden', 8, 2, { req: ['marco'], ex: ['sued', 'neutral'], days: 30, ok: () => on('SOV'), okt: 'Die Sowjetunion besteht', d: 'Kriegsziel Sowjetunion', ai: 0, fx: (c) => plan(c, ['SOV']) }),
    F('kwantung', 'Kwantung-Armee', 3, 1, { req: ['heer'], d: '3 Infanterie-Divisionen in Korea', fx: (c) => divs(c, 'inf', 3, 'Keijo') }),
    F('yamato', 'Yamato-Klasse', 4, 2, { req: ['kido'], d: 'Technologie „Schnelle Schlachtschiffe“, 1 Schlachtschiff', fx: (c) => { tech(c, 'ca2'); tech(c, 'bb2'); H.Po.ships(c, 'bb', 1); } }),
    F('taisho', 'Die Parteien kehren zurück', 10, 0, { ex: ['marco'], alt: 1, ai: lean('dem', 1), d: 'Die Zivilisten trotzen dem Militär: Demokratie +20 %', fx: (c) => pop(c, 'dem', 20) }),
    F('shidehara', 'Regierung Shidehara', 10, 1, { req: ['taisho'], alt: 1, days: 40, d: 'Regierungswechsel: Demokratie unter Kijūrō Shidehara. Machtkampf für 180 Tage, Kriegsunterstützung −10 %.', fx: (c) => { rsp(c, 'bushido'); gov(c, { ideo: 'dem', leader: 'Kijūrō Shidehara', ws: -0.1, spirit: 'machtkampf', days: 180, news: 'Tokio: Die Armee muss zurückstecken – Kijūrō Shidehara bildet eine zivile Regierung.' }); } }),
    F('shidip', 'Shidehara-Diplomatie', 10, 2, { req: ['shidehara'], alt: 1, d: 'Beendet den Machtkampf, Beziehungen zu den USA und Großbritannien +40', fx: (c) => { rsp(c, 'machtkampf'); relAll('JAP', ['USA', 'ENG'], 40); } }),
    F('chinafr', 'Frieden mit China', 11, 2, { req: ['shidehara'], alt: 1, d: 'Beendet einen Krieg mit China ohne Gebietsänderungen – sonst Beziehungen zu China +50', fx: () => { if (war('JAP', 'CHI')) peace('JAP', 'CHI', 'Japan und China schließen Frieden.'); else rel('JAP', 'CHI', 50); } }),
    F('pazifik', 'Pazifikpakt', 10, 3, { req: ['shidip'], alt: 1, d: 'Nichtangriffspakte mit den USA und Großbritannien', fx: () => { for (const t of ['USA', 'ENG']) if (on(t) && !war('JAP', t)) H.Dp.nap('JAP', t, 10); } }),
  ];
  T.JAP.br = [[0, 1, 'Industrie'], [3, 5, 'Streitkräfte'], [7, 8, 'Expansion'], [10, 11, 'Taishō-Demokratie']];

  // =============================== VEREINIGTE STAATEN ===============================
  T.USA = [
    F('newdeal', 'New Deal', 0, 0, { d: 'Ziviler Bau +15 %, Stabilität +5 %, 2 Zivilfabriken', fx: (c) => { sp(c, 'newdeal'); fac(c, 'civ', 2); } }),
    F('wpa', 'Öffentliche Arbeiten', 0, 1, { req: ['newdeal'], d: '3 Zivilfabriken', fx: (c) => fac(c, 'civ', 3) }),
    F('tva', 'Tennessee Valley Authority', 1, 1, { req: ['newdeal'], d: '2 Zivilfabriken, Rohstoffe +10 %', fx: (c) => { fac(c, 'civ', 2); mod(c, { resOut: 0.1 }); } }),
    F('erholung', 'Ende der Depression', 0, 2, { req: ['wpa'], ok: () => yr() >= 1938.5, okt: 'Ab Mitte 1938', at: '1938-07-01', d: 'Beendet die „Große Depression“', fx: (c) => rsp(c, 'depression') }),
    F('labs', 'Nationale Forschungslabore', 1, 2, { req: ['tva'], d: '+1 Forschungsplatz', fx: slot }),
    F('neutr', 'Neutralitätsgesetze', 3, 0, { d: '+100 politische Macht, Stabilität +5 %', fx: (c) => { pp(c, 100); stab(c, 0.05); } }),
    F('cash', 'Cash and Carry', 3, 1, { req: ['neutr'], ok: () => H.G.tension >= 30, okt: 'Weltspannung ≥ 30 %', at: '1939-10-01', d: '2 Rüstungsfabriken, Exporte bringen Wohlstand', fx: (c) => { fac(c, 'mil', 2); mod(c, { conSpeed: 0.05 }); } }),
    F('zwei', 'Zwei-Ozean-Marine', 4, 1, { req: ['neutr'], ok: () => H.G.tension >= 40, okt: 'Weltspannung ≥ 40 %', at: '1940-06-20', d: '6 Werften, 1 Flugzeugträger, 6 Zerstörer', fx: (c) => { fac(c, 'dock', 6); H.Po.ships(c, 'cv', 1); H.Po.ships(c, 'dd', 6); } }),
    F('draft', 'Selective Service Act', 3, 2, { req: ['cash'], ok: () => H.G.tension >= 40, okt: 'Weltspannung ≥ 40 %', at: '1940-09-01', d: 'Begrenzte Wehrpflicht, 3000 Gewehre', fx: (c) => { law(c, 'con', 1); gain(c, 'inf', 3000); ws(c, 0.05); } }),
    F('lend', 'Leih- und Pachtgesetz', 4, 2, { req: ['cash'], ex: ['amfirst'], ok: () => H.G.tension >= 50, okt: 'Weltspannung ≥ 50 %', at: '1941-01-10', d: 'Material für die Gegner der Aggressoren, Rüstung +5 %, Teilmobilisierung', fx: (c) => { sp(c, 'lendlease'); law(c, 'eco', 2); H.G.flags.lendlease = 1; } }),
    F('embargo', 'Ölembargo gegen Japan', 5, 3, { req: ['lend'], days: 30, ok: () => on('JAP') && H.Dp.inWar('JAP'), okt: 'Japan führt Krieg', at: '1941-07-01', d: 'Stoppt alle Lieferungen an Japan', fx: () => { rel('USA', 'JAP', -80); H.W.news('Die USA verhängen ein Ölembargo gegen Japan.', 'dip', ['USA', 'JAP']); } }),
    F('arsenal', 'Arsenal der Demokratie', 3, 3, { req: ['draft'], ok: (c) => inWar(c) || H.G.tension >= 70, okt: 'Im Krieg oder Weltspannung ≥ 70 %', at: '1936-01-01', d: 'Rüstung +20 %, Werften +20 %, 5 Rüstungsfabriken', fx: (c) => { sp(c, 'arsenal'); rsp(c, 'isolation'); rsp(c, 'depression'); fac(c, 'mil', 5); law(c, 'eco', 3); } }),
    F('aaf', 'Army Air Forces', 4, 4, { req: ['arsenal'], d: '400 Jäger, 200 Fernbomber', fx: (c) => { gain(c, 'fighter', 400); gain(c, 'strat', 200); tech(c, 'ftr2'); } }),
    F('detroit', 'Detroit rüstet um', 3, 4, { req: ['arsenal'], ok: (c) => inWar(c), okt: 'Im Krieg', at: '1936-01-01', d: '500 Panzer, 2000 Lastwagen, 5 Rüstungsfabriken', fx: (c) => { gain(c, 'tank', 500); gain(c, 'truck', 2000); fac(c, 'mil', 5); tech(c, 'pz2'); } }),
    F('manhattan', 'Manhattan-Projekt', 5, 4, { req: ['arsenal', 'labs'], ok: (c) => inWar(c), okt: 'Im Krieg', at: '1936-01-01', d: '+1 Forschungsplatz, Technologien „Kernphysik“ und „Kernreaktor“', fx: (c) => { slot(c); tech(c, 'atom1'); tech(c, 'atom2'); } }),
    F('marines', 'Amphibische Streitmacht', 6, 4, { req: ['arsenal'], ok: (c) => inWar(c), okt: 'Im Krieg', at: '1936-01-01', d: 'Landungen 40 % leichter, 4 Infanterie-Divisionen', fx: (c) => { tech(c, 'land1'); tech(c, 'land2'); mod(c, { invasion: 0.15 }); divs(c, 'inf', 4, 'Los Angeles'); } }),
    F('amfirst', 'America First', 7, 0, { ex: ['lend'], alt: 1, ai: lean('neu', 1), d: 'Charles Lindbergh begeistert die Massen: Autoritär +15 %, Eigenheit „America First“', fx: (c) => { pop(c, 'neu', 15); sp(c, 'firstam'); } }),
    F('lindbergh', 'Präsident Lindbergh', 7, 1, { req: ['amfirst'], alt: 1, days: 40, d: 'Regierungswechsel: autoritär unter Charles Lindbergh. Machtkampf für 120 Tage.', fx: (c) => gov(c, { ideo: 'neu', leader: 'Charles Lindbergh', spirit: 'machtkampf', days: 120, news: 'Washington: Charles Lindbergh übernimmt die Präsidentschaft und verspricht, Amerika aus allen Kriegen herauszuhalten.' }) }),
    F('festam', 'Festung Amerika', 7, 2, { req: ['lindbergh'], alt: 1, d: 'Beendet den Machtkampf, Eigenheit „Festungsgürtel“, 3 Rüstungsfabriken', fx: (c) => { rsp(c, 'machtkampf'); sp(c, 'fortress'); fac(c, 'mil', 3); } }),
    F('panam', 'Panamerikanische Union', 8, 2, { req: ['lindbergh'], alt: 1, d: 'Gründet die „Panamerikanische Union“ und lädt Mexiko, Kuba, Brasilien, Argentinien, Kolumbien, Venezuela, Chile und Peru ein', fx: (c) => bund(c, 'PAN', 'Panamerikanische Union', '#2f8aa0', ['MEX', 'CUB', 'BRA', 'ARG', 'COL', 'VEN', 'CHL', 'PRU']) }),
    F('monroe', 'Neue Monroe-Doktrin', 7.5, 3, { any: ['festam', 'panam'], alt: 1, d: 'Garantiert alle Staaten Amerikas, Kriegsunterstützung +10 %', fx: (c) => { ws(c, 0.1); for (const t of ['MEX', 'GUA', 'SAL', 'HON', 'NIC', 'COS', 'PAN', 'CUB', 'HAI', 'DOM', 'COL', 'VEN', 'ECU', 'PRU', 'BRA', 'BOL', 'PAR', 'URG', 'CHL', 'ARG', 'CAN']) guar('USA', t); } }),
  ];
  T.USA.br = [[0, 1, 'New Deal'], [3, 5, 'Weg in den Krieg'], [7, 8, 'America First']];

  // =============================== CHINA ===============================
  T.CHI = [
    F('zentral', 'Zentralregierung stärken', 0, 0, { d: '+80 politische Macht, Stabilität +5 %', fx: (c) => { pp(c, 80); stab(c, 0.05); } }),
    F('berater', 'Ausländische Militärberater', 1, 0, { d: '2500 Gewehre, Heer: Verteidigung +5 %', fx: (c) => { gain(c, 'inf', 2500); mod(c, { def: 0.05 }); } }),
    F('whampoa', 'Militärakademie', 1, 1, { req: ['berater'], d: 'Heer: Angriff +10 % (mildert das „Zersplitterte Reich“)', fx: (c) => mod(c, { atk: 0.1 }) }),
    F('verlag', 'Industrie ins Hinterland', 0, 1, { req: ['zentral'], d: '3 Rüstungsfabriken in Tschungking', fx: () => bld('Tschungking', 'mil', 3) }),
    F('sinica', 'Academia Sinica', 0, 2, { req: ['verlag'], d: '+1 Forschungsplatz', fx: slot }),
    F('einheit', 'Einheitsfront', 2, 0, { ok: (c) => inWar(c), okt: 'Im Krieg', at: '1936-01-01', days: 20, d: 'Kriegsunterstützung +25 %, Wehrfähige +20 %, Rotchina kämpft an unserer Seite', fx: (c) => { sp(c, 'united'); law(c, 'con', 2); if (on('PRC')) { for (const w of H.G.wars) { const s = H.Dp.sideOf(w, 'CHI'); if (s) H.Dp.joinWar(w, 'PRC', s); } rel('CHI', 'PRC', 40); } } }),
    F('burma', 'Burmastraße', 2, 1, { req: ['einheit'], d: '2500 Gewehre, 100 Geschütze, 100 Jäger aus dem Ausland', fx: (c) => { gain(c, 'inf', 2500); gain(c, 'art', 100); gain(c, 'fighter', 100); } }),
    F('reform', 'Ende der Kriegsherren', 2, 2, { req: ['burma'], d: 'Beendet das „Zersplitterte Reich“', fx: (c) => rsp(c, 'warlords') }),
    F('neuleben', 'Bewegung Neues Leben', 3, 0, { d: 'Stabilität +5 %, +60 politische Macht', fx: (c) => { stab(c, 0.05); pp(c, 60); } }),
    F('falken', 'Deutsche Militärmission', 3, 1, { req: ['neuleben'], d: 'Heer: Angriff +5 %, 80 Geschütze, Technologie „Pioniere“', fx: (c) => { mod(c, { atk: 0.05 }); gain(c, 'art', 80); tech(c, 'pio1'); } }),
    F('hinterl', 'Kriegshauptstadt Tschungking', 3, 2, { req: ['falken'], d: 'Festungen in Tschungking und Chengdu, 2 Zivilfabriken', fx: (c) => { fort(['Tschungking', 'Chengdu'], 3); fac(c, 'civ', 2); } }),
    F('flying', 'Flying Tigers', 4, 2, { req: ['burma'], ok: () => on('USA'), okt: 'Die USA bestehen', d: '150 Jäger, Jäger +10 %, Beziehungen zu den USA +30', fx: (c) => { gain(c, 'fighter', 150); mod(c, { airAtk: 0.1 }); rel('CHI', 'USA', 30); } }),
  ];
  T.CHI.br = [[0, 1, 'Aufbau'], [2, 2, 'Widerstand'], [3, 4, 'Armee']];

  // =============================== ALLGEMEINER BAUM ===============================
  T.GEN = [
    F('aufbau', 'Wirtschaftsaufbau', 0, 0, { d: '1 Zivilfabrik', fx: (c) => fac(c, 'civ', 1) }),
    F('infra', 'Straßen und Bahnen', 0, 1, { req: ['aufbau'], d: 'Infrastruktur in den zwei wichtigsten Provinzen +1', fx: (c) => { const l = H.W.ownedBy(c.tag).sort((a, b) => H.M.P[b].vp - H.M.P[a].vp).slice(0, 2); for (const i of l) H.G.P[i].infra = Math.min(5, H.G.P[i].infra + 1); } }),
    F('schwer', 'Schwerindustrie', 0, 2, { req: ['infra'], d: '2 Zivilfabriken', fx: (c) => fac(c, 'civ', 2) }),
    F('ruest', 'Rüstungsprogramm', 1, 1, { req: ['aufbau'], d: '1 Rüstungsfabrik', fx: (c) => fac(c, 'mil', 1) }),
    F('ruest2', 'Rüstungsausbau', 1, 2, { req: ['ruest'], d: '2 Rüstungsfabriken', fx: (c) => fac(c, 'mil', 2) }),
    F('hoch', 'Technische Hochschulen', 2, 0, { d: '+1 Forschungsplatz', fx: slot }),
    F('wiss', 'Wissenschaftsförderung', 2, 1, { req: ['hoch'], d: 'Forschung +6 %', fx: (c) => mod(c, { research: 0.06 }) }),
    F('heer', 'Heeresreform', 4, 0, { d: '1500 Gewehre, Organisation +5 %', fx: (c) => { gain(c, 'inf', 1500); mod(c, { org: 0.05 }); } }),
    F('modern', 'Moderne Ausrüstung', 4, 1, { req: ['heer'], d: '60 Geschütze, Technologie „Maschinengewehre“', fx: (c) => { gain(c, 'art', 60); tech(c, 'sup1'); } }),
    F('stab', 'Generalstab', 4, 2, { req: ['modern'], d: 'Heer: Angriff und Verteidigung +5 %', fx: (c) => mod(c, { atk: 0.05, def: 0.05 }) }),
    F('flug', 'Luftstreitkräfte', 5, 0, { d: '80 Jäger, 40 Bomber', fx: (c) => { gain(c, 'fighter', 80); gain(c, 'bomber', 40); tech(c, 'ftr1'); tech(c, 'bmr1'); } }),
    F('flotte', 'Flottenprogramm', 5, 1, { ok: (c) => H.N.bestPort(c.tag) >= 0, okt: 'Küstenstaat', d: '1 Werft, 2 Zerstörer', fx: (c) => { fac(c, 'dock', 1); H.Po.ships(c, 'dd', 2); } }),
    F('fest', 'Grenzbefestigungen', 5, 2, { req: ['flug'], d: 'Festungen in den Grenzprovinzen', fx: (c) => { for (let k = 0; k < 3; k++) { const i = H.E.bestBuildProv(c, 'fort'); if (i >= 0) H.G.P[i].fort = Math.min(5, H.G.P[i].fort + 1); } } }),
    F('einheit', 'Nationale Einheit', 7.5, 0, { d: 'Stabilität +8 %', fx: (c) => stab(c, 0.08) }),
    F('demo', 'Demokratische Reformen', 6, 1, { req: ['einheit'], ex: ['stark', 'rot', 'neutr'], d: 'Demokratie gewinnt 15 % Zustimmung', fx: (c) => H.Po.popShift(c, 'dem', 15), ai: (c) => (c.ideo === 'dem' ? 3 : 0.3) }),
    F('stark', 'Starker Staat', 7, 1, { req: ['einheit'], ex: ['demo', 'rot', 'neutr'], d: 'Faschismus gewinnt 15 % Zustimmung, Kriegsunterstützung +5 %', fx: (c) => { H.Po.popShift(c, 'fas', 15); ws(c, 0.05); }, ai: (c) => (c.ideo === 'fas' ? 3 : c.ideo === 'neu' ? 0.6 : 0.1) }),
    F('rot', 'Arbeiter und Bauern', 8, 1, { req: ['einheit'], ex: ['demo', 'stark', 'neutr'], d: 'Kommunismus gewinnt 15 % Zustimmung', fx: (c) => H.Po.popShift(c, 'com', 15), ai: (c) => (c.ideo === 'com' ? 3 : 0.1) }),
    F('neutr', 'Bewaffnete Neutralität', 9, 1, { req: ['einheit'], ex: ['demo', 'stark', 'rot'], d: 'Verteidigung im Kernland +20 %', fx: (c) => sp(c, 'neutral'), ai: (c) => (c.ideo === 'neu' ? 2 : 0.5) }),
    F('wehr', 'Wehrhaftes Volk', 7.5, 3, { any: ['demo', 'stark', 'rot', 'neutr'], d: 'Wehrfähige +25 %, Ausbildung +10 %', fx: (c) => sp(c, 'mobilized') }),
    F('res', 'Rohstoffe erschließen', 1, 0, { d: 'Rohstoffe +10 %', fx: (c) => mod(c, { resOut: 0.1 }) }),
    F('export', 'Rüstungsexporte', 1, 3, { req: ['ruest2'], d: 'Eigenheit „Rüstungsexporte“ (Rüstungsausstoß +10 %)', fx: (c) => sp(c, 'armsexp') }),
    F('akad', 'Akademie der Wissenschaften', 2, 2, { req: ['wiss'], ok: () => yr() >= 1938, okt: 'Ab 1938', d: '+1 Forschungsplatz', fx: slot }),
    F('reserve', 'Reservearmee', 4, 3, { req: ['stab'], d: '2 Infanterie-Divisionen, Wehrfähige +10 %', fx: (c) => { divs(c, 'inf', 2); mod(c, { mpFactor: 0.1 }); } }),
    F('demreg', 'Freie Wahlen', 6, 2, { req: ['demo'], alt: 1, ai: (c) => (c.ideo === 'dem' ? 1 : 0.15), d: 'Demokraten übernehmen die Regierung – sind sie schon an der Macht: Stabilität +10 %', fx: (c) => { if (c.ideo !== 'dem') gov(c, { ideo: 'dem', spirit: 'machtkampf', days: 90 }); else stab(c, 0.1); } }),
    F('fasreg', 'Nationale Erhebung', 7, 2, { req: ['stark'], alt: 1, ai: (c) => (c.ideo === 'fas' ? 1 : 0.15), d: 'Faschisten übernehmen die Regierung – sind sie schon an der Macht: Kriegsunterstützung +10 %', fx: (c) => { if (c.ideo !== 'fas') gov(c, { ideo: 'fas', spirit: 'machtkampf', days: 90 }); else ws(c, 0.1); } }),
    F('comreg', 'Volksrepublik', 8, 2, { req: ['rot'], alt: 1, ai: (c) => (c.ideo === 'com' ? 1 : 0.15), d: 'Kommunisten übernehmen die Regierung – sind sie schon an der Macht: 2 Rüstungsfabriken', fx: (c) => { if (c.ideo !== 'com') gov(c, { ideo: 'com', spirit: 'machtkampf', days: 90 }); else fac(c, 'mil', 2); } }),
    F('neureg', 'Starke Hand', 9, 2, { req: ['neutr'], alt: 1, ai: (c) => (c.ideo === 'neu' ? 1 : 0.15), d: 'Eine autoritäre Regierung übernimmt – ist sie schon an der Macht: +80 politische Macht', fx: (c) => { if (c.ideo !== 'neu') gov(c, { ideo: 'neu', spirit: 'machtkampf', days: 90 }); else pp(c, 80); } }),
    F('buendnis', 'Suche nach Verbündeten', 11, 0, { alt: 1, ok: (c) => !c.fac, okt: 'Noch in keinem Bündnis', ai: (c) => (H.Dp.threatened(c.tag) ? 0.8 : 0.1), d: 'Bittet ein Bündnis mit einem Mitglied an unserer Grenze um Aufnahme – gelingt nur bei guten Beziehungen und ähnlicher Ausrichtung', fx: (c) => { const nb = H.Dp.neighbors(c.tag); let best = null, bw = -1e9; for (const id in H.G.fac) { const f = H.G.fac[id]; if (f.members.some((m) => war(c.tag, m)) || !f.members.some((m) => nb.has(m))) continue; const w = H.Dp.opinion(c.tag, f.leader) + (H.G.C[f.leader].ideo === c.ideo ? 25 : 0); if (w > bw) { bw = w; best = f; } } if (best && bw > 35) H.Dp.joinFaction(c.tag, best.id); else if (c.tag === H.G.player) H.emit('toast', best ? H.W.name(best.leader) + ' lehnt unsere Aufnahme ab.' : 'Kein Bündnis an unseren Grenzen will uns aufnehmen.', 'err'); } }),
    F('schutz', 'Schutzgarantie', 12, 0, { alt: 1, ai: (c) => (H.Dp.threatened(c.tag) ? 0.8 : 0.1), d: 'Eine benachbarte Großmacht (oder ein Bündnis an unserer Grenze), die uns schätzt, garantiert unsere Unabhängigkeit', fx: (c) => { const nb = H.Dp.neighbors(c.tag); let best = null, bw = 0; for (const t of D.MAJORS) { const m = H.G.C[t]; if (!on(t) || war(c.tag, t) || t === c.tag) continue; const near = nb.has(t) || (m.fac && H.G.fac[m.fac] && H.G.fac[m.fac].members.some((x) => nb.has(x))); if (!near) continue; const w = H.Dp.opinion(t, c.tag); if (w > bw) { bw = w; best = t; } } if (best) guar(best, c.tag); else if (c.tag === H.G.player) H.emit('toast', 'Keine Großmacht in der Nähe will uns schützen.', 'err'); } }),
  ];
  T.GEN.br = [[0, 1, 'Wirtschaft'], [2, 2, 'Forschung'], [4, 5, 'Streitkräfte'], [6, 9, 'Politik'], [11, 12, 'Außenpolitik']];

  // =============================== POLEN ===============================
  T.POL = [
    F('cop', 'Zentrales Industriegebiet', 0, 0, { d: '2 Zivilfabriken, ziviler Bau +5 %', fx: (c) => { fac(c, 'civ', 2); mod(c, { conCiv: 0.05 }); } }),
    F('stalowa', 'Stalowa Wola', 0, 1, { req: ['cop'], d: '3 Rüstungsfabriken in Rzeszów und Kielce', fx: () => { bld('Rzeszów', 'mil', 2); bld('Kielce', 'mil', 1); } }),
    F('gdynia', 'Hafen Gdingen', 1, 1, { req: ['cop'], d: '2 Werften, Infrastruktur in Gdingen +2', fx: (c) => { fac(c, 'dock', 2); bld('Gdingen', 'infra', 2); } }),
    F('kwiat', 'Kwiatkowskis Plan', 0, 2, { req: ['stalowa'], d: '2 Zivil- und 2 Rüstungsfabriken', fx: (c) => { fac(c, 'civ', 2); fac(c, 'mil', 2); } }),
    F('polit', 'Technische Hochschulen', 1, 2, { req: ['gdynia'], d: '+1 Forschungsplatz', fx: slot }),
    F('rydz', 'Modernisierung des Heeres', 2, 0, { d: '1500 Gewehre, 40 Geschütze', fx: (c) => { gain(c, 'inf', 1500); gain(c, 'art', 40); } }),
    F('tp7', 'Panzerbrigaden', 2, 1, { req: ['rydz'], d: 'Technologie „Leichte Panzer“, 80 Panzer', fx: (c) => { tech(c, 'pz1'); gain(c, 'tank', 80); } }),
    F('kawal', 'Kavallerie und Ulanen', 3, 1, { req: ['rydz'], d: 'Tempo +5 %, Verteidigung +3 %', fx: (c) => mod(c, { speed: 0.05, def: 0.03 }) }),
    F('pzl', 'PZL-Flugzeugwerke', 2, 2, { req: ['tp7'], d: '80 Jäger, 40 Bomber, Technologie „Jagdflugzeuge II“', fx: (c) => { gain(c, 'fighter', 80); gain(c, 'bomber', 40); tech(c, 'ftr2'); } }),
    F('ak', 'Heimatarmee', 3, 2, { req: ['kawal'], d: 'Eigenheit „Heimatarmee“ (Verteidigung im Kernland +12 %)', fx: (c) => sp(c, 'homearmy') }),
    F('sanacja', 'Erbe Piłsudskis', 6, 0, { d: 'Eigenheit „Sanacja“ (Stabilität +5 %), +50 politische Macht', fx: (c) => { sp(c, 'sanacja'); pp(c, 50); } }),
    F('ozn', 'Lager der Nationalen Einheit', 5, 1, { req: ['sanacja'], ex: ['witos', 'krolestwo'], at: '1937-02-21', days: 35, d: 'Autoritär +10 %, Stabilität +5 %', fx: (c) => { pop(c, 'neu', 10); stab(c, 0.05); } }),
    F('witos', 'Rückkehr zur Demokratie', 6, 1, { req: ['sanacja'], ex: ['ozn', 'krolestwo'], alt: 1, ai: lean('dem', 0.6), days: 45, d: 'Regierungswechsel: Demokratie unter Wincenty Witos. Machtkampf für 120 Tage.', fx: (c) => gov(c, { ideo: 'dem', leader: 'Wincenty Witos', spirit: 'machtkampf', days: 120, news: 'Warschau: Die Opposition zwingt die Sanacja zum Rücktritt, Wincenty Witos wird Ministerpräsident.' }) }),
    F('krolestwo', 'Polnische Krone', 7, 1, { req: ['sanacja'], ex: ['ozn', 'witos'], alt: 1, ai: lean('neu', 0.4), days: 45, d: 'Regierungswechsel: „Königreich Polen“ unter Karl Albrecht I., Eigenheit „Königstreue“. Machtkampf für 90 Tage.', fx: (c) => { gov(c, { ideo: 'neu', name: 'Königreich Polen', leader: 'Karl Albrecht I.', spirit: 'machtkampf', days: 90, news: 'Krakau: Erzherzog Karl Albrecht wird zum König von Polen gekrönt.' }); sp(c, 'monarchy'); } }),
    F('ozn2', 'Verteidigungsanleihe', 5, 2, { req: ['ozn'], d: '2 Rüstungsfabriken, Kriegsunterstützung +5 %', fx: (c) => { fac(c, 'mil', 2); ws(c, 0.05); } }),
    F('prag', 'Partnerschaft mit Prag', 6, 2, { req: ['witos'], alt: 1, d: 'Beendet den Machtkampf, Beziehungen zur Tschechoslowakei +50, Garantie für die Tschechoslowakei', fx: (c) => { rsp(c, 'machtkampf'); rel('POL', 'CZE', 50); guar('POL', 'CZE'); } }),
    F('wawel', 'Krönung auf dem Wawel', 7, 2, { req: ['krolestwo'], alt: 1, d: 'Beendet den Machtkampf, Stabilität +10 %, +60 politische Macht', fx: (c) => { rsp(c, 'machtkampf'); stab(c, 0.1); pp(c, 60); } }),
    F('beck', 'Gleichgewichtspolitik', 9.5, 0, { d: '+60 politische Macht, Beziehungen zu Deutschland und der Sowjetunion +15', fx: (c) => { pp(c, 60); relAll('POL', ['GER', 'SOV'], 15); } }),
    F('intermarium', 'Intermarium', 9, 1, { req: ['beck'], ex: ['westbund'], alt: 1, d: 'Gründet das „Intermarium“ und lädt die baltischen Staaten, Rumänien, Ungarn, die Tschechoslowakei, Jugoslawien und Finnland ein', fx: (c) => bund(c, 'INT', 'Intermarium', '#c8586a', ['LIT', 'LAT', 'EST', 'ROM', 'HUN', 'CZE', 'YUG', 'FIN']) }),
    F('westbund', 'Bündnis mit dem Westen', 10, 1, { req: ['beck'], ex: ['intermarium'], ok: () => yr() >= 1938 && (on('ENG') || on('FRA')), okt: 'Ab 1938', d: 'Großbritannien und Frankreich garantieren unsere Unabhängigkeit', fx: () => { guar('ENG', 'POL'); guar('FRA', 'POL'); } }),
    F('litwa', 'Ultimatum an Litauen', 9, 2, { req: ['intermarium'], alt: 1, ok: () => on('LIT') && !war('POL', 'LIT'), okt: 'Litauen besteht', prep: ['LIT'], d: 'Kriegsziel Litauen', fx: (c) => plan(c, ['LIT']) }),
    F('planw', 'Plan West', 10, 2, { req: ['westbund'], d: 'Festungen in Posen, Bromberg, Thorn und Kattowitz, Kriegsunterstützung +10 %', fx: (c) => { fort(['Posen', 'Bromberg', 'Thorn', 'Kattowitz'], 2); ws(c, 0.1); } }),
    F('plano', 'Plan Ost', 10, 3, { req: ['planw'], d: 'Festungen in Wilna, Grodno, Pinsk und Luzk', fx: () => fort(['Wilna', 'Grodno', 'Pinsk', 'Luzk'], 2) }),
  ];
  T.POL.br = [[0, 1, 'Wirtschaft'], [2, 3, 'Heer'], [5, 7, 'Politik'], [9, 10, 'Außenpolitik']];

  // =============================== ÖSTERREICH ===============================
  T.AUS = [
    F('arbeit', 'Arbeitsbeschaffung', 0, 0, { d: '1 Zivilfabrik, Stabilität +3 %', fx: (c) => { fac(c, 'civ', 1); stab(c, 0.03); } }),
    F('erzberg', 'Steirischer Erzberg', 0, 1, { req: ['arbeit'], d: 'Rohstoffe +15 %', fx: (c) => mod(c, { resOut: 0.15 }) }),
    F('steyr', 'Steyr-Werke', 0, 2, { req: ['erzberg'], d: '2 Rüstungsfabriken, Technologie „Motorisierung“', fx: (c) => { fac(c, 'mil', 2); tech(c, 'mot'); } }),
    F('bheer', 'Bundesheer ausbauen', 1.5, 0, { d: 'Begrenzte Wehrpflicht, 800 Gewehre', fx: (c) => { law(c, 'con', 1); gain(c, 'inf', 800); } }),
    F('alpenj', 'Alpenjäger', 1, 1, { req: ['bheer'], d: 'Technologie „Gebirgstruppen“, 1 Gebirgs-Division in Innsbruck', fx: (c) => { tech(c, 'geb'); divs(c, 'geb', 1, 'Innsbruck'); } }),
    F('grenz', 'Grenzschutz', 2, 1, { req: ['bheer'], d: 'Festungen in Linz, Innsbruck und Graz', fx: () => fort(['Linz', 'Innsbruck', 'Graz'], 2) }),
    F('vf', 'Vaterländische Front', 5.5, 0, { d: '+50 politische Macht, Stabilität +3 %', fx: (c) => { pp(c, 50); stab(c, 0.03); } }),
    F('staend', 'Ständestaat', 4, 1, { req: ['vf'], ex: ['habsb', 'grossd', 'renner'], d: 'Autoritär +10 %, Stabilität +5 %', fx: (c) => { pop(c, 'neu', 10); stab(c, 0.05); } }),
    F('habsb', 'Legitimisten', 5, 1, { req: ['vf'], ex: ['staend', 'grossd', 'renner'], alt: 1, ai: lean('neu', 0.6), d: 'Die Anhänger der Habsburger gewinnen an Einfluss: Autoritär +10 %, +40 politische Macht', fx: (c) => { pop(c, 'neu', 10); pp(c, 40); } }),
    F('grossd', 'Großdeutsche Bewegung', 6, 1, { req: ['vf'], ex: ['staend', 'habsb', 'renner'], alt: 1, ai: lean('fas', 0.6), d: 'Die Nationalsozialisten gewinnen an Boden: Faschismus +20 %', fx: (c) => pop(c, 'fas', 20) }),
    F('renner', 'Rückkehr zur Republik', 7, 1, { req: ['vf'], ex: ['staend', 'habsb', 'grossd'], alt: 1, ai: lean('dem', 0.6), days: 45, d: 'Regierungswechsel: Demokratie unter Karl Renner. Machtkampf für 120 Tage.', fx: (c) => gov(c, { ideo: 'dem', leader: 'Karl Renner', spirit: 'machtkampf', days: 120, news: 'Wien: Der Ständestaat wird aufgelöst, Karl Renner bildet eine Regierung der nationalen Versöhnung.' }) }),
    F('kampf', 'Österreich bleibt frei', 4, 2, { req: ['staend'], d: 'Kriegsunterstützung +15 %, Eigenheit „Festungsgürtel“ (Verteidigung +8 %)', fx: (c) => { ws(c, 0.15); sp(c, 'fortress'); } }),
    F('otto', 'Kaiser Otto', 5, 2, { req: ['habsb'], alt: 1, days: 45, d: 'Regierungswechsel: „Kaiserreich Österreich“ unter Otto von Habsburg, schwarz-gelbe Flagge, Eigenheiten „Habsburgs Erbe“ und „Königstreue“', fx: (c) => { gov(c, { ideo: 'neu', name: 'Kaiserreich Österreich', flag: 'HAB', leader: 'Otto von Habsburg', spirit: 'habsburg', stab: 0.05, news: 'Wien: Otto von Habsburg kehrt zurück und wird zum Kaiser von Österreich gekrönt.' }); sp(c, 'monarchy'); } }),
    F('donau', 'Donauföderation', 5, 3, { req: ['otto'], alt: 1, d: 'Gründet den „Donaubund“ und lädt Ungarn, die Tschechoslowakei und Jugoslawien ein', fx: (c) => bund(c, 'DON', 'Donaubund', '#b9a24a', ['HUN', 'CZE', 'YUG']) }),
    F('kronland', 'Erbe der Doppelmonarchie', 5, 4, { req: ['donau'], alt: 1, ok: (c) => on('CZE') && H.G.C.CZE.fac !== c.fac && !war(c.tag, 'CZE'), okt: 'Die Tschechoslowakei besteht und ist nicht mit uns verbündet', prep: ['CZE'], d: 'Kriegsziel Tschechoslowakei: Böhmen und Mähren', fx: (c) => plan(c, ['CZE']) }),
    F('seyss', 'Kanzler Seyß-Inquart', 6, 2, { req: ['grossd'], alt: 1, days: 40, d: 'Regierungswechsel: faschistisch unter Arthur Seyß-Inquart, Beziehungen zu Deutschland +50', fx: (c) => { gov(c, { ideo: 'fas', leader: 'Arthur Seyß-Inquart', news: 'Wien: Arthur Seyß-Inquart wird Bundeskanzler.' }); rel('AUS', 'GER', 50); } }),
    F('achseaus', 'Mit Berlin verbündet', 6, 3, { req: ['seyss'], alt: 1, ok: () => !!H.G.fac.AXE, okt: 'Die Achsenmächte bestehen', d: 'Tritt den Achsenmächten bei', fx: (c) => join(c, 'AXE') }),
    F('versoehn', 'Versöhnung der Lager', 7, 2, { req: ['renner'], alt: 1, d: 'Beendet den Machtkampf, Stabilität +10 %, Beziehungen zur Tschechoslowakei +30', fx: (c) => { rsp(c, 'machtkampf'); stab(c, 0.1); rel('AUS', 'CZE', 30); } }),
    F('rom', 'Römische Protokolle', 9, 0, { d: 'Beziehungen zu Italien +30, zu Ungarn +20', fx: () => { rel('AUS', 'ITA', 30); rel('AUS', 'HUN', 20); } }),
    F('stresa', 'Stresa-Front', 9, 1, { req: ['rom'], alt: 1, ok: () => on('ITA'), okt: 'Italien besteht', d: 'Italien garantiert unsere Unabhängigkeit, Beziehungen zu London und Paris +20', fx: () => { guar('ITA', 'AUS'); relAll('AUS', ['ENG', 'FRA'], 20); } }),
  ];
  T.AUS.br = [[0, 0, 'Wirtschaft'], [1, 2, 'Bundesheer'], [4, 7, 'Politik'], [9, 9, 'Außenpolitik']];

  // =============================== UNGARN ===============================
  T.HUN = [
    F('gyor', 'Győrer Programm', 0.5, 0, { d: '1 Zivil- und 2 Rüstungsfabriken', fx: (c) => { fac(c, 'civ', 1); fac(c, 'mil', 2); } }),
    F('bauxit', 'Bauxit aus Transdanubien', 0, 1, { req: ['gyor'], d: 'Rohstoffe +15 %', fx: (c) => mod(c, { resOut: 0.15 }) }),
    F('weiss', 'Manfred-Weiss-Werke', 1, 1, { req: ['gyor'], d: '2 Rüstungsfabriken', fx: (c) => fac(c, 'mil', 2) }),
    F('honved', 'Honvéd', 2.5, 0, { d: 'Begrenzte Wehrpflicht, 1200 Gewehre, 40 Geschütze', fx: (c) => { law(c, 'con', 1); gain(c, 'inf', 1200); gain(c, 'art', 40); } }),
    F('turan', 'Panzer Toldi und Turán', 2, 1, { req: ['honved'], d: 'Technologie „Leichte Panzer“, 60 Panzer', fx: (c) => { tech(c, 'pz1'); gain(c, 'tank', 60); } }),
    F('arpad', 'Árpád-Linie', 3, 1, { req: ['honved'], d: 'Festungen in Debrecen und Budapest', fx: () => fort(['Debrecen', 'Budapest'], 2) }),
    F('regent', 'Ein Königreich ohne König', 6.5, 0, { d: '+40 politische Macht, Stabilität +3 %', fx: (c) => { pp(c, 40); stab(c, 0.03); } }),
    F('horthy', 'Reichsverweser Horthy', 5, 1, { req: ['regent'], ex: ['stephan', 'pfeil', 'karolyi'], d: 'Stabilität +8 %', fx: (c) => stab(c, 0.08) }),
    F('stephan', 'Krone des heiligen Stephan', 6, 1, { req: ['regent'], ex: ['horthy', 'pfeil', 'karolyi'], alt: 1, ai: lean('neu', 0.5), days: 45, d: 'Regierungswechsel: „Königreich Ungarn“ unter Otto von Habsburg, Eigenheit „Königstreue“, Beziehungen zu Österreich +40', fx: (c) => { gov(c, { ideo: 'neu', name: 'Königreich Ungarn', leader: 'Otto von Habsburg', stab: 0.05, news: 'Budapest: Otto von Habsburg wird mit der Stephanskrone gekrönt.' }); sp(c, 'monarchy'); rel('HUN', 'AUS', 40); } }),
    F('pfeil', 'Pfeilkreuzler', 7, 1, { req: ['regent'], ex: ['horthy', 'stephan', 'karolyi'], alt: 1, ai: lean('fas', 0.6), days: 45, d: 'Regierungswechsel: faschistisch unter Ferenc Szálasi. Machtkampf für 120 Tage.', fx: (c) => gov(c, { ideo: 'fas', leader: 'Ferenc Szálasi', spirit: 'machtkampf', days: 120, news: 'Budapest: Die Pfeilkreuzler unter Ferenc Szálasi reißen die Macht an sich.' }) }),
    F('karolyi', 'Demokratischer Neubeginn', 8, 1, { req: ['regent'], ex: ['horthy', 'stephan', 'pfeil'], alt: 1, ai: lean('dem', 0.6), days: 45, d: 'Regierungswechsel: Demokratie unter Mihály Károlyi. Machtkampf für 120 Tage.', fx: (c) => gov(c, { ideo: 'dem', leader: 'Mihály Károlyi', spirit: 'machtkampf', days: 120, news: 'Budapest: Horthy tritt zurück, Mihály Károlyi kehrt aus dem Exil zurück.' }) }),
    F('trianon', 'Revision von Trianon', 10.5, 0, { d: 'Kriegsunterstützung +5 %, +40 politische Macht', fx: (c) => { ws(c, 0.05); pp(c, 40); } }),
    F('wien1', 'Erster Wiener Schiedsspruch', 10, 1, { req: ['trianon'], days: 20, ok: () => on('CZE') && owns('GER', 'Sudetenland') && ['Neuhäusel', 'Losonz', 'Kaschau'].some((n) => owns('CZE', n)), okt: 'Die Tschechoslowakei hat das Sudetenland verloren', at: '1938-11-02', d: 'Die Südslowakei mit Kaschau, Neuhäusel und Losonz fällt an Ungarn', fx: () => { for (const n of ['Neuhäusel', 'Losonz', 'Kaschau']) if (owns('CZE', n)) give(n, 'HUN', true); H.W.news('Erster Wiener Schiedsspruch: Die Südslowakei fällt an Ungarn.', 'dip', ['HUN', 'CZE']); } }),
    F('berlin', 'Anlehnung an Berlin', 11, 1, { req: ['trianon'], d: 'Beziehungen zu Deutschland und Italien +30', fx: () => relAll('HUN', ['GER', 'ITA'], 30) }),
    F('siebenb', 'Nordsiebenbürgen', 10, 2, { req: ['wien1'], alt: 1, ok: () => on('ROM') && owns('ROM', 'Klausenburg') && !war('HUN', 'ROM'), okt: 'Rumänien hält Klausenburg', prep: ['ROM'], d: 'Kriegsziel Rumänien – Siebenbürgen soll heimkehren', fx: (c) => plan(c, ['ROM']) }),
    F('delvid', 'Délvidék', 11, 2, { req: ['wien1'], alt: 1, ok: () => on('YUG') && !war('HUN', 'YUG'), okt: 'Jugoslawien besteht', prep: ['YUG'], d: 'Kriegsziel Jugoslawien – die Batschka mit Novi Sad', fx: (c) => plan(c, ['YUG']) }),
  ];
  T.HUN.br = [[0, 1, 'Wirtschaft'], [2, 3, 'Honvéd'], [5, 8, 'Politik'], [10, 11, 'Revision']];

  // =============================== TSCHECHOSLOWAKEI ===============================
  T.CZE = [
    F('skoda', 'Škoda-Werke', 0.5, 0, { d: '2 Rüstungsfabriken', fx: (c) => fac(c, 'mil', 2) }),
    F('zbrojovka', 'Waffenwerke Brünn', 0, 1, { req: ['skoda'], d: '2 Rüstungsfabriken in Brünn, 1000 Gewehre', fx: (c) => { bld('Brünn', 'mil', 2); gain(c, 'inf', 1000); } }),
    F('tatra', 'Tatra und ČKD', 1, 1, { req: ['skoda'], d: '2 Zivilfabriken, Technologie „Motorisierung“', fx: (c) => { fac(c, 'civ', 2); tech(c, 'mot'); } }),
    F('vyzkum', 'Rüstungsforschung', 1, 2, { req: ['tatra'], d: '+1 Forschungsplatz', fx: slot }),
    F('opevn', 'Tschechoslowakische Befestigungen', 2.5, 0, { d: 'Festungen im Sudetenland, in Troppau, Znaim und Brünn', fx: () => { fort(['Sudetenland', 'Troppau', 'Znaim'], 2); bld('Brünn', 'fort', 1); } }),
    F('lt38', 'Panzer LT vz. 38', 2, 1, { req: ['opevn'], d: 'Technologie „Panzerfunk“, 120 Panzer', fx: (c) => { tech(c, 'pzr'); gain(c, 'tank', 120); } }),
    F('mobil', 'Teilmobilmachung', 3, 1, { req: ['opevn'], ok: () => H.G.tension >= 15, okt: 'Weltspannung ≥ 15 %', d: '2 Infanterie-Divisionen, Kriegsunterstützung +10 %', fx: (c) => { divs(c, 'inf', 2, 'Prag'); ws(c, 0.1); } }),
    F('wirk', 'Wir kämpfen!', 2.5, 2, { req: ['lt38', 'mobil'], d: 'Eigenheit „Festungsgürtel“ (Verteidigung +8 %), Kriegsunterstützung +15 %', fx: (c) => { sp(c, 'fortress'); ws(c, 0.15); } }),
    F('benes', 'Präsident Beneš', 6, 0, { d: 'Stabilität +5 %, +40 politische Macht', fx: (c) => { stab(c, 0.05); pp(c, 40); } }),
    F('masaryk', 'Masaryks Erbe', 5, 1, { req: ['benes'], ex: ['hlinka', 'gottwald'], d: 'Stabilität +8 %, Demokratie +5 %', fx: (c) => { stab(c, 0.08); pop(c, 'dem', 5); } }),
    F('hlinka', 'Slowakische Volkspartei', 6, 1, { req: ['benes'], ex: ['masaryk', 'gottwald'], alt: 1, ai: lean('fas', 0.5), days: 45, d: 'Regierungswechsel: faschistisch unter Jozef Tiso, Beziehungen zu Deutschland +30. Machtkampf für 120 Tage.', fx: (c) => { gov(c, { ideo: 'fas', leader: 'Jozef Tiso', spirit: 'machtkampf', days: 120, news: 'Prag: Die Slowakische Volkspartei übernimmt die Regierung, Jozef Tiso wird Ministerpräsident.' }); rel('CZE', 'GER', 30); } }),
    F('gottwald', 'Klement Gottwald', 7, 1, { req: ['benes'], ex: ['masaryk', 'hlinka'], alt: 1, ai: lean('com', 0.5), days: 45, d: 'Regierungswechsel: kommunistisch unter Klement Gottwald, Beziehungen zur Sowjetunion +40. Machtkampf für 120 Tage.', fx: (c) => { gov(c, { ideo: 'com', leader: 'Klement Gottwald', spirit: 'machtkampf', days: 120, news: 'Prag: Klement Gottwald übernimmt die Macht.' }); rel('CZE', 'SOV', 40); } }),
    F('sokol', 'Sokol-Bewegung', 5, 2, { req: ['masaryk'], d: 'Wehrfähige +10 %, Organisation +5 %', fx: (c) => mod(c, { mpFactor: 0.1, org: 0.05 }) }),
    F('autonom', 'Slowakische Autonomie', 6, 2, { req: ['hlinka'], alt: 1, d: 'Beendet den Machtkampf, Stabilität +10 %', fx: (c) => { rsp(c, 'machtkampf'); stab(c, 0.1); } }),
    F('komcz', 'Unter dem Schutz Moskaus', 7, 2, { req: ['gottwald'], alt: 1, ok: () => !!H.G.fac.KOM, okt: 'Die Komintern besteht', d: 'Beendet den Machtkampf, Beitritt zur Komintern', fx: (c) => { rsp(c, 'machtkampf'); join(c, 'KOM'); } }),
    F('sovpakt', 'Beistandspakt mit Moskau', 9, 0, { d: 'Beziehungen zur Sowjetunion +30', fx: () => rel('CZE', 'SOV', 30) }),
    F('paris', 'Garantie aus Paris', 9, 1, { req: ['sovpakt'], ok: () => on('FRA'), okt: 'Frankreich besteht', d: 'Frankreich garantiert unsere Unabhängigkeit', fx: () => guar('FRA', 'CZE') }),
    F('kleine', 'Kleine Entente', 10, 0, { alt: 1, d: 'Gründet die „Kleine Entente“ und lädt Rumänien und Jugoslawien ein', fx: (c) => bund(c, 'KLE', 'Kleine Entente', '#5b7fb3', ['ROM', 'YUG']) }),
    F('balkan', 'Bis zum Balkan', 10, 1, { req: ['kleine'], alt: 1, d: 'Lädt Polen und Griechenland in die Kleine Entente ein', fx: (c) => { if (H.G.fac.KLE) H.Po.invite(c, 'KLE', ['POL', 'GRE']); } }),
  ];
  T.CZE.br = [[0, 1, 'Industrie'], [2, 3, 'Armee'], [5, 7, 'Politik'], [9, 10, 'Außenpolitik']];

  // =============================== RUMÄNIEN ===============================
  T.ROM = [
    F('ploiesti', 'Ölfelder von Ploiești', 0.5, 0, { d: 'Rohstoffe +15 %, 1 Zivilfabrik', fx: (c) => { mod(c, { resOut: 0.15 }); fac(c, 'civ', 1); } }),
    F('resita', 'Reșița-Werke', 0, 1, { req: ['ploiesti'], d: '2 Rüstungsfabriken', fx: (c) => fac(c, 'mil', 2) }),
    F('cfr', 'Ausbau der Eisenbahn', 1, 1, { req: ['ploiesti'], d: 'Infrastruktur in Bukarest, Ploiești, Jassy und Klausenburg +1', fx: () => { for (const n of ['Bukarest', 'Ploiești', 'Jassy', 'Klausenburg']) bld(n, 'infra', 1); } }),
    F('oelexp', 'Ölexporte', 0, 2, { req: ['resita'], d: '2 Zivilfabriken, Beziehungen zu Deutschland und Großbritannien +15', fx: (c) => { fac(c, 'civ', 2); relAll('ROM', ['GER', 'ENG'], 15); } }),
    F('armata', 'Heeresreform', 2, 0, { d: '1200 Gewehre, 40 Geschütze', fx: (c) => { gain(c, 'inf', 1200); gain(c, 'art', 40); } }),
    F('iar', 'IAR-Flugzeugwerke', 3, 0, { d: '60 Jäger, Technologie „Jagdflugzeuge II“', fx: (c) => { gain(c, 'fighter', 60); tech(c, 'ftr2'); } }),
    F('carol', 'Karol-Linie', 2, 1, { req: ['armata'], d: 'Festungen in Jassy, Kischinau und Czernowitz', fx: () => fort(['Jassy', 'Kischinau', 'Czernowitz'], 2) }),
    F('vanat', 'Gebirgsjäger', 3, 1, { req: ['armata'], d: 'Technologie „Gebirgstruppen“, 1 Gebirgs-Division in Kronstadt', fx: (c) => { tech(c, 'geb'); divs(c, 'geb', 1, 'Kronstadt'); } }),
    F('krone', 'Königsdiktatur', 6, 0, { d: '+50 politische Macht, Stabilität +5 %', fx: (c) => { pp(c, 50); stab(c, 0.05); } }),
    F('fnr', 'Front der Nationalen Wiedergeburt', 5, 1, { req: ['krone'], ex: ['garda', 'taranist'], at: '1938-12-16', days: 35, d: 'Autoritär +10 %, Stabilität +5 %', fx: (c) => { pop(c, 'neu', 10); stab(c, 0.05); } }),
    F('garda', 'Eiserne Garde', 6, 1, { req: ['krone'], ex: ['fnr', 'taranist'], alt: 1, ai: lean('fas', 0.6), days: 45, d: 'Regierungswechsel: „Nationallegionärer Staat“, Flagge der Legion, Eigenheit „Legionärsbewegung“', fx: (c) => gov(c, { ideo: 'fas', name: 'Nationallegionärer Staat', flag: 'LEG', leader: king(1938.9, 'Corneliu Codreanu', 'Horia Sima'), spirit: 'ironguard', news: 'Bukarest: Die Eiserne Garde übernimmt die Macht.' }) }),
    F('taranist', 'Nationale Bauernpartei', 7, 1, { req: ['krone'], ex: ['fnr', 'garda'], alt: 1, ai: lean('dem', 0.6), days: 45, d: 'Regierungswechsel: Demokratie unter Iuliu Maniu. Machtkampf für 120 Tage.', fx: (c) => gov(c, { ideo: 'dem', leader: 'Iuliu Maniu', spirit: 'machtkampf', days: 120, news: 'Bukarest: König Carol muss abdanken, Iuliu Maniu bildet eine demokratische Regierung.' }) }),
    F('antonescu', 'Marschall Antonescu', 5, 2, { req: ['fnr'], ok: () => yr() >= 1940.6, okt: 'Ab Herbst 1940', at: '1940-09-06', days: 20, d: 'Ion Antonescu wird Staatsführer: Kriegsunterstützung +10 %', fx: (c) => { gov(c, { leader: 'Ion Antonescu', news: 'Bukarest: König Carol II. dankt ab, Marschall Ion Antonescu übernimmt die Führung.' }); ws(c, 0.1); } }),
    F('legion', 'Legionärsherrschaft', 6, 2, { req: ['garda'], alt: 1, d: 'Beziehungen zu Deutschland +40, Wehrfähige +5 %', fx: (c) => { rel('ROM', 'GER', 40); mod(c, { mpFactor: 0.05 }); } }),
    F('maniu', 'Zurück nach Europa', 7, 2, { req: ['taranist'], alt: 1, d: 'Beendet den Machtkampf, Beziehungen zu Frankreich und Großbritannien +40', fx: (c) => { rsp(c, 'machtkampf'); relAll('ROM', ['FRA', 'ENG'], 40); } }),
    F('balkanp', 'Balkanpakt', 9.5, 0, { d: 'Beziehungen zu Jugoslawien, Griechenland und der Türkei +25', fx: () => relAll('ROM', ['YUG', 'GRE', 'TUR'], 25) }),
    F('polbund', 'Bündnis mit Polen', 9, 1, { req: ['balkanp'], alt: 1, ok: () => on('POL'), okt: 'Polen besteht', d: 'Polen und Rumänien garantieren einander', fx: () => { guar('POL', 'ROM'); guar('ROM', 'POL'); } }),
    F('achserom', 'Anlehnung an die Achse', 10, 1, { req: ['balkanp'], d: 'Beziehungen zu Deutschland und Italien +25', fx: () => relAll('ROM', ['GER', 'ITA'], 25) }),
  ];
  T.ROM.br = [[0, 1, 'Wirtschaft'], [2, 3, 'Armee'], [5, 7, 'Politik'], [9, 10, 'Außenpolitik']];

  // =============================== JUGOSLAWIEN ===============================
  T.YUG = [
    F('bor', 'Kupfermine Bor', 0.5, 0, { d: 'Rohstoffe +15 %', fx: (c) => mod(c, { resOut: 0.15 }) }),
    F('zenica', 'Eisenwerk Zenica', 0, 1, { req: ['bor'], d: '2 Rüstungsfabriken', fx: (c) => fac(c, 'mil', 2) }),
    F('kragu', 'Arsenal Kragujevac', 1, 1, { req: ['bor'], d: '1 Rüstungsfabrik, 1000 Gewehre', fx: (c) => { fac(c, 'mil', 1); gain(c, 'inf', 1000); } }),
    F('zagrebind', 'Industrie in Zagreb', 0, 2, { req: ['zenica'], d: '2 Zivilfabriken', fx: (c) => fac(c, 'civ', 2) }),
    F('vojska', 'Königliche Armee', 2.5, 0, { d: '1500 Gewehre, 40 Geschütze', fx: (c) => { gain(c, 'inf', 1500); gain(c, 'art', 40); } }),
    F('cetnik', 'Tschetnik-Verbände', 2, 1, { req: ['vojska'], d: 'Eigenheit „Volkskrieg“ (Verteidigung im Kernland +15 %)', fx: (c) => sp(c, 'guerilla') }),
    F('gebirge', 'Gebirgsverteidigung', 3, 1, { req: ['vojska'], d: 'Festungen in Laibach, Zagreb und Skopje', fx: () => fort(['Laibach', 'Zagreb', 'Skopje'], 2) }),
    F('paul', 'Regentschaft', 6.5, 0, { d: '+50 politische Macht', fx: (c) => pp(c, 50) }),
    F('sporazum', 'Ausgleich mit den Kroaten', 5, 1, { req: ['paul'], ex: ['peter', 'ljotic', 'tito'], at: '1939-08-26', days: 35, d: 'Cvetković-Maček-Abkommen: Stabilität +10 %', fx: (c) => stab(c, 0.1) }),
    F('peter', 'Putsch der Offiziere', 6, 1, { req: ['paul'], ex: ['sporazum', 'ljotic', 'tito'], alt: 1, ai: lean('neu', 0.4), days: 40, d: 'Regierungswechsel: König Peter II. regiert selbst, Beziehungen zu London +30, zu Berlin −30', fx: (c) => { gov(c, { ideo: 'neu', leader: 'Peter II.', news: 'Belgrad: Offiziere stürzen den Prinzregenten, der junge König Peter II. übernimmt.' }); rel('YUG', 'ENG', 30); rel('YUG', 'GER', -30); } }),
    F('ljotic', 'Zbor-Bewegung', 7, 1, { req: ['paul'], ex: ['sporazum', 'peter', 'tito'], alt: 1, ai: lean('fas', 0.5), days: 45, d: 'Regierungswechsel: faschistisch unter Dimitrije Ljotić. Machtkampf für 120 Tage.', fx: (c) => gov(c, { ideo: 'fas', leader: 'Dimitrije Ljotić', spirit: 'machtkampf', days: 120 }) }),
    F('tito', 'Volksbefreiungsfront', 8, 1, { req: ['paul'], ex: ['sporazum', 'peter', 'ljotic'], alt: 1, ai: lean('com', 0.5), days: 45, d: 'Regierungswechsel: „Volksrepublik Jugoslawien“ unter Josip Broz Tito, rote Flagge. Machtkampf für 120 Tage.', fx: (c) => gov(c, { ideo: 'com', name: 'Volksrepublik Jugoslawien', flag: 'PRP', leader: 'Josip Broz Tito', spirit: 'machtkampf', days: 120, news: 'Belgrad: Die Partisanen übernehmen die Macht, Josip Broz Tito ruft die Volksrepublik aus.' }) }),
    F('banovina', 'Banschaft Kroatien', 5, 2, { req: ['sporazum'], d: 'Stabilität +5 %, 1 Zivilfabrik in Zagreb', fx: (c) => { stab(c, 0.05); bld('Zagreb', 'civ', 1); } }),
    F('partisan', 'Partisanenarmee', 8, 2, { req: ['tito'], alt: 1, d: 'Beendet den Machtkampf, Eigenheit „Volkskrieg“, Wehrfähige +10 %', fx: (c) => { rsp(c, 'machtkampf'); sp(c, 'guerilla'); mod(c, { mpFactor: 0.1 }); } }),
    F('balk', 'Balkanentente', 10.5, 0, { d: 'Beziehungen zu Griechenland, Rumänien und der Türkei +25', fx: () => relAll('YUG', ['GRE', 'ROM', 'TUR'], 25) }),
    F('neutr', 'Bewaffnete Neutralität', 10, 1, { req: ['balk'], d: 'Eigenheit „Bewaffnete Neutralität“ (Verteidigung im Kernland +20 %)', fx: (c) => sp(c, 'neutral') }),
    F('balkbund', 'Balkanbund', 11, 1, { req: ['balk'], alt: 1, d: 'Gründet den „Balkanbund“ und lädt Griechenland, Rumänien, die Türkei und Bulgarien ein', fx: (c) => bund(c, 'BAL', 'Balkanbund', '#7a5ba3', ['GRE', 'ROM', 'TUR', 'BUL']) }),
  ];
  T.YUG.br = [[0, 1, 'Wirtschaft'], [2, 3, 'Armee'], [5, 8, 'Politik'], [10, 11, 'Außenpolitik']];

  // =============================== TÜRKEI ===============================
  T.TUR = [
    F('etat', 'Etatismus', 0.5, 0, { d: 'Eigenheit „Etatismus“ (ziviler Bau +8 %, Rüstungsbau +5 %), 1 Zivilfabrik', fx: (c) => { sp(c, 'etatism'); fac(c, 'civ', 1); } }),
    F('sumer', 'Sümerbank', 0, 1, { req: ['etat'], d: '2 Zivilfabriken', fx: (c) => fac(c, 'civ', 2) }),
    F('karabuk', 'Stahlwerk Karabük', 1, 1, { req: ['etat'], d: '2 Rüstungsfabriken, Rohstoffe +5 %', fx: (c) => { fac(c, 'mil', 2); mod(c, { resOut: 0.05 }); } }),
    F('itu', 'Technische Universität', 0, 2, { req: ['sumer'], d: '+1 Forschungsplatz', fx: slot }),
    F('chrom', 'Chromexporte', 1, 2, { req: ['karabuk'], d: 'Rohstoffe +10 %, Beziehungen zu Deutschland und Großbritannien +10', fx: (c) => { mod(c, { resOut: 0.1 }); relAll('TUR', ['GER', 'ENG'], 10); } }),
    F('ordu', 'Heeresmodernisierung', 2.5, 0, { d: '1500 Gewehre, 40 Geschütze', fx: (c) => { gain(c, 'inf', 1500); gain(c, 'art', 40); } }),
    F('bogaz', 'Befestigte Meerengen', 2, 1, { req: ['ordu'], at: '1936-07-20', days: 30, d: 'Abkommen von Montreux: Festungen in Istanbul und Edirne', fx: () => fort(['Istanbul', 'Edirne'], 2) }),
    F('kafkas', 'Ostgrenze sichern', 3, 1, { req: ['ordu'], d: 'Festungen in Erzurum und Trabzon', fx: () => { bld('Erzurum', 'fort', 2); bld('Trabzon', 'fort', 1); } }),
    F('kemal6', 'Sechs Pfeile', 6, 0, { d: 'Eigenheit „Sechs Pfeile“ (Stabilität +5 %, Forschung +3 %)', fx: (c) => sp(c, 'kemalist') }),
    F('inonu', 'Milli Şef İnönü', 5, 1, { req: ['kemal6'], ex: ['bayar', 'turan'], at: '1938-11-11', days: 20, d: 'Nach Atatürks Tod wird İsmet İnönü Staatspräsident: Stabilität +5 %, +50 politische Macht', fx: (c) => { stab(c, 0.05); pp(c, 50); gov(c, { leader: 'İsmet İnönü', news: 'Ankara: Atatürk ist tot. İsmet İnönü wird neuer Staatspräsident.' }); } }),
    F('bayar', 'Mehrparteiensystem', 6, 1, { req: ['kemal6'], ex: ['inonu', 'turan'], alt: 1, ai: lean('dem', 0.6), days: 45, d: 'Regierungswechsel: Demokratie unter Celâl Bayar. Machtkampf für 120 Tage.', fx: (c) => gov(c, { ideo: 'dem', leader: 'Celâl Bayar', spirit: 'machtkampf', days: 120, news: 'Ankara: Freie Wahlen – Celâl Bayar bildet die erste Mehrparteienregierung.' }) }),
    F('turan', 'Panturanismus', 7, 1, { req: ['kemal6'], ex: ['inonu', 'bayar'], alt: 1, ai: lean('fas', 0.5), days: 45, d: 'Regierungswechsel: faschistisch unter Nihal Atsız. Machtkampf für 120 Tage.', fx: (c) => gov(c, { ideo: 'fas', leader: 'Nihal Atsız', spirit: 'machtkampf', days: 120, news: 'Ankara: Die Panturanisten übernehmen die Regierung.' }) }),
    F('demtr', 'Pressefreiheit', 6, 2, { req: ['bayar'], alt: 1, d: 'Beendet den Machtkampf, Beziehungen zu Großbritannien und den USA +30', fx: (c) => { rsp(c, 'machtkampf'); relAll('TUR', ['ENG', 'USA'], 30); } }),
    F('turan2', 'Großturan', 7, 2, { req: ['turan'], alt: 1, ok: () => on('SOV') && H.Dp.inWar('SOV'), okt: 'Die Sowjetunion führt Krieg', prep: ['SOV'], d: 'Kriegsziel Sowjetunion – der Kaukasus und Turkestan', fx: (c) => plan(c, ['SOV']) }),
    F('hatay', 'Hatay', 9, 0, { days: 30, ok: () => on('FRA') && owns('FRA', 'Alexandrette') && !war('TUR', 'FRA'), okt: 'Frankreich hält Alexandrette', at: '1939-06-01', d: 'Alexandrette (Hatay) fällt an die Türkei', fx: () => { give('Alexandrette', 'TUR', true); rel('TUR', 'FRA', 10); H.W.news('Der Sandschak Alexandrette wird als Provinz Hatay Teil der Türkei.', 'dip', ['TUR', 'FRA']); } }),
    F('saadabad', 'Saadabad-Pakt', 10, 0, { d: 'Beziehungen zu Irak, Persien und Afghanistan +30', fx: () => relAll('TUR', ['IRQ', 'PER', 'AFG'], 30) }),
    F('dreier', 'Beistandspakt mit London', 9, 1, { req: ['hatay'], ok: () => on('ENG'), okt: 'Großbritannien besteht', at: '1939-10-19', d: 'Großbritannien und Frankreich garantieren unsere Unabhängigkeit', fx: () => { guar('ENG', 'TUR'); guar('FRA', 'TUR'); } }),
  ];
  T.TUR.br = [[0, 1, 'Wirtschaft'], [2, 3, 'Armee'], [5, 7, 'Politik'], [9, 10, 'Außenpolitik']];

  // =============================== SPANISCHE REPUBLIK ===============================
  T.SPA = [
    F('agrar', 'Agrarreform', 0.5, 0, { d: 'Stabilität +5 %, Demokratie +5 %', fx: (c) => { stab(c, 0.05); pop(c, 'dem', 5); } }),
    F('katal', 'Kriegsindustrie Kataloniens', 0, 1, { req: ['agrar'], d: '2 Rüstungsfabriken in Barcelona, 1 in Valencia', fx: () => { bld('Barcelona', 'mil', 2); bld('Valencia', 'mil', 1); } }),
    F('oro', 'Das Gold von Moskau', 1, 1, { req: ['agrar'], ok: (c) => inWar(c), okt: 'Im Krieg', at: '1936-10-25', days: 20, d: '2000 Gewehre, 60 Jäger, 50 Panzer, Beziehungen zur Sowjetunion +30', fx: (c) => { gain(c, 'inf', 2000); gain(c, 'fighter', 60); gain(c, 'tank', 50); rel('SPA', 'SOV', 30); } }),
    F('ejercito', 'Volksarmee', 2.5, 0, { ok: (c) => inWar(c), okt: 'Im Krieg', at: '1936-10-10', days: 30, d: 'Allgemeine Wehrpflicht, 1500 Gewehre', fx: (c) => { law(c, 'con', 2); gain(c, 'inf', 1500); } }),
    F('brigadas', 'Internationale Brigaden', 2, 1, { req: ['ejercito'], ok: (c) => inWar(c), okt: 'Im Krieg', at: '1936-11-01', days: 20, d: '2 Infanterie-Divisionen in Madrid', fx: (c) => divs(c, 'inf', 2, 'Madrid') }),
    F('madrid', '¡No pasarán!', 3, 1, { req: ['ejercito'], d: 'Festungen in Madrid, Bilbao und Barcelona', fx: () => { bld('Madrid', 'fort', 3); fort(['Bilbao', 'Barcelona'], 1); } }),
    F('ebro', 'Ebro-Offensive', 2, 2, { req: ['brigadas'], ok: (c) => inWar(c), okt: 'Im Krieg', d: 'Heer: Angriff +8 %', fx: (c) => mod(c, { atk: 0.08 }) }),
    F('frente', 'Frente Popular', 6, 0, { d: 'Stabilität +5 %, +40 politische Macht', fx: (c) => { stab(c, 0.05); pp(c, 40); } }),
    F('negrin', 'Regierung Negrín', 5, 1, { req: ['frente'], ex: ['durruti', 'largo'], at: '1937-05-17', days: 25, d: 'Juan Negrín bildet eine Regierung der Einheit: Stabilität +5 %, Kriegsunterstützung +10 %', fx: (c) => { gov(c, { leader: 'Juan Negrín', news: 'Valencia: Juan Negrín wird Ministerpräsident der Republik.' }); stab(c, 0.05); ws(c, 0.1); } }),
    F('durruti', 'Libertäre Revolution', 6, 1, { req: ['frente'], ex: ['negrin', 'largo'], alt: 1, ai: 0.2, days: 40, d: 'Regierungswechsel: „Föderation Iberischer Kommunen“ unter Buenaventura Durruti, rot-schwarze Flagge, Eigenheit „Libertäre Revolution“', fx: (c) => gov(c, { ideo: 'com', name: 'Föderation Iberischer Kommunen', flag: 'CNT', leader: 'Buenaventura Durruti', spirit: 'anarch', news: 'Barcelona: Die Anarchisten der CNT-FAI übernehmen die Macht in der Republik.' }) }),
    F('largo', 'Spanische Räterepublik', 7, 1, { req: ['frente'], ex: ['negrin', 'durruti'], alt: 1, ai: lean('com', 0.6), days: 40, d: 'Regierungswechsel: kommunistisch unter Francisco Largo Caballero, Beitritt zur Komintern', fx: (c) => { gov(c, { ideo: 'com', name: 'Spanische Räterepublik', flag: 'PRP', leader: 'Francisco Largo Caballero', news: 'Madrid: Largo Caballero ruft die Spanische Räterepublik aus.' }); join(c, 'KOM'); } }),
    F('kollektiv', 'Kollektivierung', 6, 2, { req: ['durruti'], alt: 1, d: '3 Rüstungsfabriken, Wehrfähige +10 %', fx: (c) => { fac(c, 'mil', 3); mod(c, { mpFactor: 0.1 }); } }),
    F('wiederauf', 'Wiederaufbau', 9.5, 0, { ok: (c) => !inWar(c) && yr() >= 1937, okt: 'Im Frieden, ab 1937', d: '3 Zivilfabriken, beendet die „Kriegsmüdigkeit“', fx: (c) => { fac(c, 'civ', 3); rsp(c, 'exhausted'); } }),
    F('neutrsp', 'Neutralität', 9, 1, { req: ['wiederauf'], d: 'Eigenheit „Bewaffnete Neutralität“', fx: (c) => sp(c, 'neutral') }),
    F('gibr', 'Gibraltar', 10, 1, { req: ['wiederauf'], alt: 1, ok: () => on('ENG') && owns('ENG', 'Gibraltar'), okt: 'Großbritannien hält Gibraltar', prep: ['ENG'], d: 'Kriegsziel Großbritannien – der Felsen gehört zu Spanien', fx: (c) => plan(c, ['ENG']) }),
  ];
  T.SPA.br = [[0, 1, 'Wirtschaft'], [2, 3, 'Volksarmee'], [5, 7, 'Politik'], [9, 10, 'Nach dem Krieg']];

  // =============================== NATIONALSPANIEN ===============================
  T.SPN = [
    F('cruzada', 'Nationale Erhebung', 0.5, 0, { d: 'Kriegsunterstützung +10 %', fx: (c) => ws(c, 0.1) }),
    F('condor', 'Legion Condor', 0, 1, { req: ['cruzada'], ok: () => on('GER'), okt: 'Deutschland besteht', d: '80 Jäger, 40 Bomber, Beziehungen zu Deutschland +20', fx: (c) => { gain(c, 'fighter', 80); gain(c, 'bomber', 40); rel('SPN', 'GER', 20); } }),
    F('ctv', 'Corpo Truppe Volontarie', 1, 1, { req: ['cruzada'], ok: () => on('ITA'), okt: 'Italien besteht', d: '1500 Gewehre, 40 Geschütze, Beziehungen zu Italien +20', fx: (c) => { gain(c, 'inf', 1500); gain(c, 'art', 40); rel('SPN', 'ITA', 20); } }),
    F('marokko', 'Afrikaarmee', 0, 2, { req: ['condor'], d: 'Heer: Angriff +5 %, Organisation +5 %', fx: (c) => mod(c, { atk: 0.05, org: 0.05 }) }),
    F('caudillo', 'Caudillo', 4, 0, { d: '+60 politische Macht, Stabilität +5 %', fx: (c) => { pp(c, 60); stab(c, 0.05); } }),
    F('falange', 'Einheitspartei Falange', 3, 1, { req: ['caudillo'], ex: ['borbon', 'carlist'], at: '1937-04-19', days: 30, d: 'Faschismus +10 %, Stabilität +5 %', fx: (c) => { pop(c, 'fas', 10); stab(c, 0.05); } }),
    F('borbon', 'Rückkehr der Bourbonen', 4, 1, { req: ['caudillo'], ex: ['falange', 'carlist'], alt: 1, ai: lean('neu', 0.5), days: 45, d: 'Regierungswechsel: „Königreich Spanien“ unter Juan de Borbón, Eigenheit „Königstreue“', fx: (c) => { gov(c, { ideo: 'neu', name: 'Königreich Spanien', leader: 'Juan de Borbón', stab: 0.05, news: 'Burgos: Die Monarchie wird wiederhergestellt, Juan de Borbón besteigt den Thron.' }); sp(c, 'monarchy'); } }),
    F('carlist', 'Carlistische Regentschaft', 5, 1, { req: ['caudillo'], ex: ['falange', 'borbon'], alt: 1, ai: 0.2, days: 45, d: 'Regierungswechsel: Die Carlisten übernehmen unter Manuel Fal Conde, Wehrfähige +10 %', fx: (c) => { gov(c, { ideo: 'neu', leader: 'Manuel Fal Conde', news: 'Burgos: Die Carlisten übernehmen die Führung des nationalen Spaniens.' }); mod(c, { mpFactor: 0.1 }); } }),
    F('sieg', 'Siegesparade', 3, 2, { req: ['falange'], ok: () => !on('SPA'), okt: 'Die Republik ist besiegt', d: '3 Zivilfabriken, beendet die „Kriegsmüdigkeit“', fx: (c) => { fac(c, 'civ', 3); rsp(c, 'exhausted'); } }),
    F('hendaye', 'Treffen in Hendaye', 7.5, 0, { ok: () => on('GER') && yr() >= 1940, okt: 'Ab 1940', d: 'Beziehungen zu Deutschland +30, Kriegsunterstützung +5 %', fx: (c) => { rel('SPN', 'GER', 30); ws(c, 0.05); } }),
    F('felix', 'Unternehmen Felix', 7, 1, { req: ['hendaye'], alt: 1, ok: () => on('ENG') && owns('ENG', 'Gibraltar'), okt: 'Großbritannien hält Gibraltar', prep: ['ENG'], d: 'Kriegsziel Großbritannien – Gibraltar', fx: (c) => plan(c, ['ENG']) }),
    F('neutrspn', 'Nichtkriegführung', 8, 1, { req: ['hendaye'], d: 'Eigenheit „Bewaffnete Neutralität“', fx: (c) => sp(c, 'neutral') }),
  ];
  T.SPN.br = [[0, 1, 'Bürgerkrieg'], [3, 5, 'Neues Spanien'], [7, 8, 'Außenpolitik']];

  // =============================== FINNLAND ===============================
  T.FIN = [
    F('holz', 'Holz und Papier', 0.5, 0, { d: '1 Zivilfabrik, Rohstoffe +5 %', fx: (c) => { fac(c, 'civ', 1); mod(c, { resOut: 0.05 }); } }),
    F('nickel', 'Nickel aus Petsamo', 0, 1, { req: ['holz'], d: 'Rohstoffe +10 %', fx: (c) => mod(c, { resOut: 0.1 }) }),
    F('vkt', 'Staatliche Rüstungswerke', 1, 1, { req: ['holz'], d: '2 Rüstungsfabriken', fx: (c) => fac(c, 'mil', 2) }),
    F('mlinie', 'Mannerheim-Linie', 2, 0, { d: 'Festungen bei Wiborg, Eigenheit „Mannerheim-Linie“ (Verteidigung im Kernland +10 %)', fx: (c) => { bld('Wiborg', 'fort', 3); sp(c, 'mannerheim'); } }),
    F('suomi', 'Suomi-Maschinenpistolen', 3, 0, { d: '1000 Gewehre, Infanterie: Angriff +5 %', fx: (c) => { gain(c, 'inf', 1000); mod(c, { infAtk: 0.05 }); } }),
    F('motti', 'Motti-Taktik', 2, 1, { req: ['mlinie'], d: 'Verteidigung im Kernland +10 %, Erholung +10 %', fx: (c) => mod(c, { coreDef: 0.1, orgRegen: 0.1 }) }),
    F('skijaeger', 'Skijäger', 3, 1, { req: ['suomi'], d: '2 Infanterie-Divisionen, Tempo +5 %', fx: (c) => { divs(c, 'inf', 2, 'Helsinki'); mod(c, { speed: 0.05 }); } }),
    F('kallio', 'Regierung Kallio', 6, 0, { d: 'Stabilität +5 %, +40 politische Macht', fx: (c) => { stab(c, 0.05); pp(c, 40); } }),
    F('nordic', 'Nordische Orientierung', 5, 1, { req: ['kallio'], ex: ['lapua', 'kuningas'], d: 'Beziehungen zu Schweden, Norwegen und Dänemark +30', fx: () => relAll('FIN', ['SWE', 'NOR', 'DEN'], 30) }),
    F('lapua', 'Lapua-Bewegung', 6, 1, { req: ['kallio'], ex: ['nordic', 'kuningas'], alt: 1, ai: lean('fas', 0.5), days: 45, d: 'Regierungswechsel: faschistisch unter Vihtori Kosola. Machtkampf für 120 Tage.', fx: (c) => gov(c, { ideo: 'fas', leader: 'Vihtori Kosola', spirit: 'machtkampf', days: 120, news: 'Helsinki: Die Lapua-Bewegung übernimmt die Regierung.' }) }),
    F('kuningas', 'Königreich Finnland', 7, 1, { req: ['kallio'], ex: ['nordic', 'lapua'], alt: 1, ai: lean('neu', 0.5), days: 45, d: 'Regierungswechsel: „Königreich Finnland“ unter Wolfgang von Hessen, Eigenheit „Königstreue“', fx: (c) => { gov(c, { ideo: 'neu', name: 'Königreich Finnland', leader: 'Wolfgang von Hessen', news: 'Helsinki: Finnland wird Königreich, Prinz Wolfgang von Hessen besteigt den Thron.' }); sp(c, 'monarchy'); } }),
    F('akat', 'Großfinnland', 6, 2, { req: ['lapua'], alt: 1, ok: () => on('SOV') && H.Dp.inWar('SOV'), okt: 'Die Sowjetunion führt Krieg', prep: ['SOV'], d: 'Kriegsziel Sowjetunion – Ostkarelien', fx: (c) => plan(c, ['SOV']) }),
    F('skand', 'Nordischer Bund', 9, 0, { alt: 1, d: 'Gründet den „Nordischen Bund“ (oder tritt ihm bei) und lädt Schweden, Norwegen, Dänemark und Estland ein', fx: (c) => bund(c, 'NRD', 'Nordischer Bund', '#5a8fb0', ['SWE', 'NOR', 'DEN', 'EST']) }),
    F('waffenbr', 'Waffenbrüder', 10, 0, { ok: () => on('GER'), okt: 'Deutschland besteht', d: 'Beziehungen zu Deutschland +25, 60 Jäger', fx: (c) => { rel('FIN', 'GER', 25); gain(c, 'fighter', 60); } }),
  ];
  T.FIN.br = [[0, 1, 'Wirtschaft'], [2, 3, 'Armee'], [5, 7, 'Politik'], [9, 10, 'Außenpolitik']];

  // =============================== SCHWEDEN ===============================
  T.SWE = [
    F('folkhem', 'Volksheim', 0.5, 0, { d: 'Eigenheit „Volksheim“ (Stabilität +8 %)', fx: (c) => sp(c, 'folkhem') }),
    F('kiruna', 'Erz aus Kiruna', 0, 1, { req: ['folkhem'], d: 'Rohstoffe +15 %, Beziehungen zu Deutschland +10', fx: (c) => { mod(c, { resOut: 0.15 }); rel('SWE', 'GER', 10); } }),
    F('bofors', 'Bofors', 1, 1, { req: ['folkhem'], d: '2 Rüstungsfabriken, 60 Geschütze, Technologie „Flugabwehr I“', fx: (c) => { fac(c, 'mil', 2); gain(c, 'art', 60); tech(c, 'flak1'); } }),
    F('kth', 'Königliche Technische Hochschule', 0, 2, { req: ['kiruna'], d: '+1 Forschungsplatz', fx: slot }),
    F('forsvar', 'Verteidigungsbeschluss', 2, 0, { d: 'Begrenzte Wehrpflicht, 1000 Gewehre', fx: (c) => { law(c, 'con', 1); gain(c, 'inf', 1000); } }),
    F('saab', 'SAAB', 3, 0, { d: '60 Jäger, Technologie „Jagdflugzeuge II“', fx: (c) => { gain(c, 'fighter', 60); tech(c, 'ftr2'); } }),
    F('flotta', 'Küstenflotte', 2, 1, { req: ['forsvar'], d: '1 Werft, 2 Zerstörer', fx: (c) => { fac(c, 'dock', 1); H.Po.ships(c, 'dd', 2); } }),
    F('boden', 'Festung Boden', 3, 1, { req: ['forsvar'], d: 'Festungen in Kiruna und Sundsvall', fx: () => fort(['Kiruna', 'Sundsvall'], 2) }),
    F('samling', 'Sammlungsregierung', 6, 0, { d: 'Stabilität +5 %, +40 politische Macht', fx: (c) => { stab(c, 0.05); pp(c, 40); } }),
    F('strikt', 'Strikte Neutralität', 5, 1, { req: ['samling'], ex: ['aktiv', 'kung'], d: 'Verteidigung im Kernland +10 %, +40 politische Macht', fx: (c) => { mod(c, { coreDef: 0.1 }); pp(c, 40); } }),
    F('aktiv', 'Aktivismus', 6, 1, { req: ['samling'], ex: ['strikt', 'kung'], alt: 1, ai: 0.3, d: 'Finnlands Sache ist unsere: Beziehungen zu Finnland +40, Kriegsunterstützung +15 %', fx: (c) => { rel('SWE', 'FIN', 40); ws(c, 0.15); } }),
    F('kung', 'Der König greift durch', 7, 1, { req: ['samling'], ex: ['strikt', 'aktiv'], alt: 1, ai: lean('neu', 0.5), days: 40, d: 'Regierungswechsel: autoritär unter Gustav V., Eigenheit „Partei des Königs“', fx: (c) => { gov(c, { ideo: 'neu', leader: 'Gustav V.', news: 'Stockholm: König Gustav V. entlässt die Regierung und regiert selbst.' }); sp(c, 'kingsparty'); } }),
    F('frivillig', 'Freiwilligenkorps', 6, 2, { req: ['aktiv'], alt: 1, ok: () => on('FIN') && H.Dp.inWar('FIN'), okt: 'Finnland führt Krieg', d: 'Schickt 1500 Gewehre und 40 Jäger nach Finnland', fx: () => { H.Po.gain(H.G.C.FIN, 'inf', 1500); H.Po.gain(H.G.C.FIN, 'fighter', 40); } }),
    F('nordb', 'Nordischer Bund', 9, 0, { alt: 1, d: 'Gründet den „Nordischen Bund“ (oder tritt ihm bei) und lädt Finnland, Norwegen und Dänemark ein', fx: (c) => bund(c, 'NRD', 'Nordischer Bund', '#5a8fb0', ['FIN', 'NOR', 'DEN']) }),
  ];
  T.SWE.br = [[0, 1, 'Wirtschaft'], [2, 3, 'Verteidigung'], [5, 7, 'Politik'], [9, 9, 'Außenpolitik']];

  // Bäume den Ländern zuordnen
  for (const t of ['POL', 'AUS', 'HUN', 'CZE', 'ROM', 'YUG', 'TUR', 'SPA', 'SPN', 'FIN', 'SWE']) if (D.C[t]) D.C[t].tree = t;
})();
