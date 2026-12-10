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

  // =============================== DEUTSCHES REICH ===============================
  T.GER = [
    F('vier', 'Vierjahresplan', 0, 0, { d: 'Bau +8 %, Rohstoffe +10 %, 1 Zivilfabrik', fx: (c) => { sp(c, 'fourYear'); fac(c, 'civ', 1); } }),
    F('autobahn', 'Reichsautobahn', 0, 1, { req: ['vier'], d: '2 Zivilfabriken, bessere Infrastruktur im Kernland', fx: (c) => { fac(c, 'civ', 2); for (const n of ['Berlin', 'Ruhrgebiet', 'Frankfurt', 'München', 'Leipzig', 'Hamburg']) bld(n, 'infra', 1); } }),
    F('hgw', 'Reichswerke', 1, 1, { req: ['vier'], d: '3 Rüstungsfabriken', fx: (c) => fac(c, 'mil', 3) }),
    F('synth', 'Synthetische Treibstoffe', 0, 2, { req: ['autobahn'], d: '2 Synthetikwerke, Technologie „Synthetischer Gummi“', fx: (c) => { tech(c, 'synth1'); tech(c, 'synth2'); bld('Leipzig', 'ref', 1); bld('Ruhrgebiet', 'ref', 1); } }),
    F('kwi', 'Kaiser-Wilhelm-Institute', 1, 2, { req: ['hgw'], d: '+1 Forschungsplatz', fx: slot }),
    F('kriegsw', 'Wehrwirtschaft', 0, 3, { any: ['synth', 'kwi'], d: '4 Rüstungsfabriken, Eigenheit „Aufrüstung“', fx: (c) => { fac(c, 'mil', 4); sp(c, 'rearm'); } }),
    F('total', 'Totaler Krieg', 0, 4, { req: ['kriegsw'], ok: (c) => inWar(c) && yr() >= 1942, okt: 'Im Krieg, ab 1942', at: '1943-01-18', d: 'Rüstung +12 %, Wehrfähige +10 %, Stabilität −5 %', fx: (c) => sp(c, 'totalwar') }),
    F('wehr', 'Aufbau der Wehrmacht', 3, 0, { at: '1936-03-05', d: 'Beendet „Fesseln von Versailles“, Allgemeine Wehrpflicht, 1500 Gewehre, 60 Geschütze', fx: (c) => { rsp(c, 'versailles'); law(c, 'con', 2); gain(c, 'inf', 1500); gain(c, 'art', 60); } }),
    F('westwall', 'Westwall', 2, 1, { req: ['wehr'], at: '1938-05-10', d: 'Festungen an der Westgrenze', fx: () => { for (const n of ['Saarbrücken', 'Karlsruhe', 'Koblenz', 'Köln']) bld(n, 'fort', 2); } }),
    F('blitz', 'Schule des Bewegungskriegs', 3, 1, { req: ['wehr'], d: 'Tempo +10 %, Panzer +10 %, Erholung +10 %', fx: (c) => { sp(c, 'blitz'); if (!['mw1', 'fp1', 'ds1', 'mm1'].some((t) => c.tech[t])) tech(c, 'mw1'); } }),
    F('panzer', 'Panzerwaffe', 4, 1, { req: ['wehr'], d: '250 Panzer, Technologie „Panzerfunk“', fx: (c) => { tech(c, 'pz1'); tech(c, 'pzr'); gain(c, 'tank', 250); } }),
    F('okw', 'Oberkommando der Wehrmacht', 3, 2, { req: ['blitz'], d: 'Heer: Angriff und Verteidigung +5 %', fx: (c) => mod(c, { atk: 0.05, def: 0.05 }) }),
    F('wunder', 'Heeresversuchsanstalt', 4, 2, { req: ['panzer', 'kwi'], d: '+1 Forschungsplatz, Raketentechnik', fx: (c) => { slot(c); tech(c, 'rocket'); } }),
    F('luft', 'Aufbau der Luftwaffe', 5, 0, { d: '200 Jäger, 120 Bomber, Flugplatz in Berlin', fx: (c) => { gain(c, 'fighter', 200); gain(c, 'bomber', 120); bld('Berlin', 'air', 1); } }),
    F('stuka', 'Sturzkampfgeschwader', 5, 1, { req: ['luft'], d: 'Technologie „Sturzkampfbomber“, 120 Bomber', fx: (c) => { tech(c, 'bmr2'); gain(c, 'bomber', 120); } }),
    F('jagd', 'Jagdwaffe', 5, 2, { req: ['stuka'], d: 'Technologie „Jagdflugzeuge II“, 200 Jäger', fx: (c) => { tech(c, 'ftr2'); gain(c, 'fighter', 200); } }),
    F('planz', 'Flottenbauprogramm', 6, 0, { d: '3 Werften, 1 Kreuzer', fx: (c) => { fac(c, 'dock', 3); H.Po.ships(c, 'ca', 1); } }),
    F('uboot', 'U-Boot-Waffe', 6, 1, { req: ['planz'], d: '6 U-Boote, Technologie „Hochseeboote“', fx: (c) => { tech(c, 'ss2'); H.Po.ships(c, 'ss', 6); } }),
    F('rhein', 'Rheinlandbesetzung', 8, 0, { d: 'Kriegsunterstützung und Stabilität +5 %, Weltspannung steigt', at: '1936-01-02', fx: (c) => { ws(c, 0.05); stab(c, 0.05); pp(c, 50); H.Dp.tension(3); H.W.news('Deutsche Truppen marschieren ins entmilitarisierte Rheinland ein.', 'dip', ['GER', 'FRA']); fire('FRA', 'rhineland'); } }),
    F('achse', 'Achse Berlin–Rom', 7, 1, { req: ['rhein'], d: 'Gründet das Bündnis „Achsenmächte“, bessere Beziehungen zu Italien', at: '1936-09-01', fx: (c) => { H.Dp.createFaction('AXE', c.tag); rel('GER', 'ITA', 40); } }),
    F('antikom', 'Antikominternpakt', 9, 1, { req: ['rhein'], d: 'Nichtangriffspakt und bessere Beziehungen mit Japan', at: '1936-10-01', fx: () => { rel('GER', 'JAP', 40); if (on('JAP')) H.Dp.nap('GER', 'JAP', 12); } }),
    F('anschluss', 'Anschluss Österreichs', 8, 2, { req: ['rhein'], ok: () => on('AUS') && !war('GER', 'AUS'), okt: 'Österreich besteht und ist nicht im Krieg mit uns', at: '1938-01-11', d: 'Fordert die Vereinigung mit Österreich', fx: () => fire('AUS', 'anschluss') }),
    F('sudeten', 'Sudetenkrise', 8, 3, { req: ['anschluss'], ok: () => on('CZE') && owns('CZE', 'Sudetenland') && !war('GER', 'CZE'), okt: 'Die Tschechoslowakei hält das Sudetenland', at: '1938-07-31', d: 'Fordert das Sudetenland – die Westmächte müssen sich entscheiden', fx: () => fire(on('ENG') ? 'ENG' : 'FRA', 'munich') }),
    F('czech', 'Zerschlagung der Tschechoslowakei', 8, 4, { req: ['sudeten'], ok: () => on('CZE') && owns('GER', 'Sudetenland') && !war('GER', 'CZE'), okt: 'Wir besitzen das Sudetenland', at: '1939-01-15', d: 'Böhmen und Mähren werden besetzt, die Slowakei wird Vasall', fx: () => D.SCRIPT.endCzech() }),
    F('memel', 'Heimkehr des Memellands', 9, 4, { req: ['sudeten'], days: 30, ok: () => on('LIT') && owns('LIT', 'Memel'), okt: 'Litauen hält Memel', at: '1939-03-17', d: 'Fordert Memel von Litauen', fx: () => fire('LIT', 'memel') }),
    F('mr', 'Pakt mit Moskau', 9, 5, { req: ['czech'], days: 45, ok: () => on('SOV') && !war('GER', 'SOV'), okt: 'Kein Krieg mit der Sowjetunion', at: '1939-07-05', d: 'Nichtangriffspakt mit geheimem Zusatzprotokoll', fx: () => fire('SOV', 'mrpact') }),
    F('danzig', 'Danzig oder Krieg', 8, 5, { req: ['czech'], days: 12, ok: () => on('POL') && !war('GER', 'POL'), okt: 'Polen besteht', at: '1939-08-20', prep: ['POL'], d: 'Ultimatum an Polen: Danzig und der Korridor – oder Krieg', fx: () => fire('POL', 'danzig') }),
    F('weser', 'Unternehmen Weserübung', 7, 6, { req: ['danzig'], days: 30, at: '1940-03-10', prep: ['DEN'], d: 'Kriegsziele gegen Dänemark und Norwegen, Technologie „Landungsboote“', fx: (c) => { tech(c, 'land1'); plan(c, ['DEN', 'NOR']); } }),
    F('gelb', 'Fall Gelb', 8, 6, { req: ['danzig'], days: 30, at: '1940-04-10', prep: ['HOL', 'BEL', 'LUX'], d: 'Kriegsziele gegen die Niederlande, Belgien und Luxemburg; 90 Tage Überraschungsbonus', fx: (c) => { sp(c, 'barbarossa', 90); plan(c, ['HOL', 'BEL', 'LUX']); } }),
    F('seeloewe', 'Unternehmen Seelöwe', 7, 7, { req: ['gelb'], d: 'Technologie „Landungsboote“, Landungen 25 % leichter', fx: (c) => { tech(c, 'land1'); mod(c, { invasion: 0.25 }); } }),
    F('dreimacht', 'Dreimächtepakt', 10, 5, { req: ['achse', 'antikom'], at: '1940-08-25', d: 'Lädt Ungarn, Rumänien und Bulgarien in die Achse ein; Ungarn erhält Nordsiebenbürgen', fx: (c) => D.SCRIPT.tripartite(c) }),
    F('balkan', 'Balkanfeldzug', 9, 6, { req: ['gelb'], days: 30, at: '1941-03-07', prep: ['YUG', 'GRE'], d: 'Kriegsziele gegen Jugoslawien und Griechenland', fx: (c) => plan(c, ['YUG', 'GRE']) }),
    F('barbarossa', 'Unternehmen Barbarossa', 9, 7, { req: ['balkan'], days: 30, ok: () => on('SOV'), okt: 'Die Sowjetunion besteht', at: '1941-05-23', prep: ['SOV'], d: 'Bricht den Pakt mit Moskau: Kriegsziel Sowjetunion, 150 Tage Überraschungsbonus', fx: (c) => { sp(c, 'barbarossa', 150); delete c.nap.SOV; if (on('SOV')) delete H.G.C.SOV.nap.GER; if (on('FIN') && H.G.flags.winterwar) fire('FIN', 'continuation'); plan(c, ['SOV']); } }),
  ];

  // =============================== SOWJETUNION ===============================
  T.SOV = [
    F('plan2', 'Zweiter Fünfjahresplan', 0, 0, { d: '3 Zivilfabriken', fx: (c) => fac(c, 'civ', 3) }),
    F('plan3', 'Dritter Fünfjahresplan', 0, 1, { req: ['plan2'], d: '3 Rüstungs- und 2 Zivilfabriken', fx: (c) => { fac(c, 'mil', 3); fac(c, 'civ', 2); } }),
    F('magnit', 'Magnitogorsk', 1, 1, { req: ['plan2'], d: '2 Zivilfabriken, Rohstoffe +10 %', fx: (c) => { fac(c, 'civ', 2); mod(c, { resOut: 0.1 }); } }),
    F('ural', 'Industrie hinter dem Ural', 0, 2, { req: ['plan3'], d: '5 Rüstungsfabriken im Ural', fx: () => { bld('Swerdlowsk', 'mil', 2); bld('Tscheljabinsk', 'mil', 2); bld('Molotow', 'mil', 1); } }),
    F('akad', 'Akademie der Wissenschaften', 1, 2, { req: ['magnit'], d: '+1 Forschungsplatz', fx: slot }),
    F('tanko', 'Panzerwerke', 0, 3, { req: ['ural'], d: '350 Panzer, Technologie „Mittlere Panzer“', fx: (c) => { gain(c, 'tank', 350); tech(c, 'pz2'); } }),
    F('akad2', 'Konstruktionsbüros', 1, 3, { req: ['akad'], d: '+1 Forschungsplatz', fx: slot }),
    F('purge', 'Große Säuberung', 3, 0, { at: '1937-01-10', d: '+150 politische Macht, Stabilität +10 % – aber das Offizierskorps leidet für Jahre', fx: (c) => { pp(c, 150); stab(c, 0.1); sp(c, 'purge', 1900); } }),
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
    F('hilfe', 'Hilfe der Verbündeten', 7, 3, { req: ['patriot'], days: 30, at: '1936-01-01', d: '1500 Lastwagen, 300 Jäger, 2000 Gewehre', fx: (c) => { gain(c, 'truck', 1500); gain(c, 'fighter', 300); gain(c, 'inf', 2000); } }),
    F('gegen', 'Die große Gegenoffensive', 6, 4, { req: ['patriot'], ok: () => yr() >= 1942.8, okt: 'Ab Ende 1942', at: '1942-11-01', d: 'Heer: Angriff +10 %, Erholung +15 %', fx: (c) => mod(c, { atk: 0.1, orgRegen: 0.15 }) }),
  ];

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
  ];

  // =============================== FRANKREICH ===============================
  T.FRA = [
    F('plan', 'Wirtschaftsplan', 0, 0, { d: '2 Zivilfabriken', fx: (c) => fac(c, 'civ', 2) }),
    F('arsenal', 'Staatliche Arsenale', 0, 1, { req: ['plan'], d: '3 Rüstungsfabriken', fx: (c) => fac(c, 'mil', 3) }),
    F('cnrs', 'Nationale Forschung', 1, 1, { req: ['plan'], d: '+1 Forschungsplatz', fx: slot }),
    F('arsenal2', 'Rüstungsanstrengung', 0, 2, { req: ['arsenal'], ok: () => H.G.tension >= 20, okt: 'Weltspannung ≥ 20 %', d: '3 Rüstungsfabriken', fx: (c) => fac(c, 'mil', 3) }),
    F('front', 'Volksfront', 3, 0, { ex: ['ligue'], at: '1936-04-01', d: 'Stabilität +8 %, Rüstung −3 %', fx: (c) => { sp(c, 'popfront'); c.leader = 'Léon Blum'; } }),
    F('ligue', 'Bürgerblock', 4, 0, { ex: ['front'], d: 'Faschismus gewinnt an Boden, +80 politische Macht', fx: (c) => { H.Po.popShift(c, 'fas', 10); pp(c, 80); } }),
    F('union', 'Nationale Einheit', 3, 1, { any: ['front', 'ligue'], d: 'Beendet „Zerrissene Republik“', fx: (c) => rsp(c, 'divided') }),
    F('maginot', 'Maginot-Linie verlängern', 5, 0, { d: 'Festungen bis zum Ärmelkanal', fx: () => { for (const n of ['Lille', 'Reims', 'Nancy']) bld(n, 'fort', 2); } }),
    F('armee', 'Heeresreform', 5, 1, { req: ['maginot'], d: 'Beendet das „Maginot-Denken“, 1500 Gewehre', fx: (c) => { rsp(c, 'maginot'); gain(c, 'inf', 1500); } }),
    F('chars', 'Panzerdivisionen', 5, 2, { req: ['armee'], d: '200 Panzer, Doktrin „Bewegungskrieg I“ (falls noch keine Doktrin)', fx: (c) => { gain(c, 'tank', 200); if (!['mw1', 'fp1', 'ds1', 'mm1'].some((t) => c.tech[t])) tech(c, 'mw1'); } }),
    F('air', 'Armée de l\'Air', 6, 1, { d: '220 Jäger, Technologie „Jagdflugzeuge II“', fx: (c) => { gain(c, 'fighter', 220); tech(c, 'ftr2'); } }),
    F('entente', 'Kleine Entente', 7, 0, { d: 'Garantiert die Tschechoslowakei, Rumänien und Jugoslawien', fx: () => { for (const t of ['CZE', 'ROM', 'YUG']) if (on(t)) H.Dp.guarantee('FRA', t); } }),
    F('polen', 'Garantie für Polen', 7, 1, { days: 30, ok: () => on('POL'), okt: 'Polen besteht', at: '1939-03-25', d: 'Garantiert die Unabhängigkeit Polens', fx: () => H.Dp.guarantee('FRA', 'POL') }),
    F('sacree', 'Union sacrée', 7, 2, { ok: (c) => inWar(c), okt: 'Im Krieg', at: '1936-01-01', days: 30, d: 'Kriegsunterstützung +15 %, Kriegswirtschaft', fx: (c) => { ws(c, 0.15); rsp(c, 'divided'); law(c, 'eco', 3); law(c, 'con', 2); } }),
    F('kolonial', 'Kolonialarmee', 8, 2, { ok: (c) => inWar(c), okt: 'Im Krieg', at: '1936-01-01', days: 30, d: '4 Infanterie-Divisionen aus Nordafrika', fx: (c) => divs(c, 'inf', 4, 'Marseille') }),
  ];

  // =============================== ITALIEN ===============================
  T.ITA = [
    F('autark', 'Autarkie', 0, 0, { d: '2 Zivilfabriken', fx: (c) => fac(c, 'civ', 2) }),
    F('iri', 'Staatsindustrie IRI', 0, 1, { req: ['autark'], d: '3 Rüstungsfabriken', fx: (c) => fac(c, 'mil', 3) }),
    F('cnr', 'Nationaler Forschungsrat', 1, 1, { req: ['autark'], d: '+1 Forschungsplatz', fx: slot }),
    F('ansaldo', 'Werften von Genua', 0, 2, { req: ['iri'], d: '2 Werften, 2 Rüstungsfabriken', fx: (c) => { fac(c, 'dock', 2); fac(c, 'mil', 2); } }),
    F('impero', 'Das Imperium', 3, 0, { ok: () => !on('ETH') || !war('ITA', 'ETH'), okt: 'Der Abessinienkrieg ist beendet', at: '1936-01-01', days: 30, d: 'Stabilität und Kriegsunterstützung +8 %, +80 politische Macht', fx: (c) => { stab(c, 0.08); ws(c, 0.08); pp(c, 80); } }),
    F('esercito', 'Heeresreform', 3, 1, { d: '2000 Gewehre, 80 Geschütze', fx: (c) => { gain(c, 'inf', 2000); gain(c, 'art', 80); } }),
    F('alpini', 'Alpini und Bersaglieri', 4, 1, { req: ['esercito'], d: '2 Gebirgs-Divisionen', fx: (c) => divs(c, 'geb', 2, 'Turin') }),
    F('regia', 'Regia Aeronautica', 5, 0, { d: '200 Jäger, 100 Bomber', fx: (c) => { gain(c, 'fighter', 200); gain(c, 'bomber', 100); } }),
    F('marina', 'Regia Marina', 6, 0, { d: '2 Werften, 4 U-Boote', fx: (c) => { fac(c, 'dock', 2); H.Po.ships(c, 'ss', 4); } }),
    F('spagna', 'Intervention in Spanien', 7, 0, { ok: () => on('SPN') && war('SPA', 'SPN'), okt: 'Spanischer Bürgerkrieg', at: '1936-08-01', days: 30, d: 'Waffenhilfe für die Aufständischen, Heer sammelt Erfahrung', fx: (c) => { H.Po.lendLease('ITA', 'SPN', 0.25); H.Po.gain(H.G.C.SPN, 'inf', 1500); mod(c, { atk: 0.03 }); rel('ITA', 'SPN', 40); } }),
    F('albania', 'Besetzung Albaniens', 8, 0, { days: 15, ok: () => on('ALB') && !inWar(H.G.C.ALB), okt: 'Albanien besteht', at: '1939-03-22', d: 'Albanien wird Teil des Imperiums', fx: () => { H.Dp.annexPeaceful('ALB', 'ITA', false); H.Dp.tension(3); H.W.news('Italien besetzt Albanien.', 'dip', ['ITA', 'ALB']); } }),
    F('stahl', 'Stahlpakt', 7, 1, { days: 30, ok: () => on('GER'), okt: 'Deutschland besteht', at: '1939-04-25', d: 'Nichtangriffspakt und enge Beziehungen mit Deutschland', fx: () => { H.Dp.nap('ITA', 'GER', 12); rel('ITA', 'GER', 40); } }),
    F('entry', 'Kriegseintritt', 7, 2, { req: ['stahl'], days: 15, ok: () => on('GER') && !!H.G.fac.AXE && [...H.Dp.enemies('GER')].some((e) => D.C[e].major), okt: 'Deutschland führt Krieg gegen eine Großmacht', at: '1940-05-26', d: 'Italien tritt den Achsenmächten und ihren Kriegen bei', fx: (c) => { H.Dp.joinFaction('ITA', 'AXE'); sp(c, 'romanemp'); law(c, 'eco', 3); } }),
    F('grecia', 'Griechenlandfeldzug', 8, 2, { req: ['entry'], days: 28, ok: () => on('GRE'), okt: 'Griechenland besteht', at: '1940-09-30', prep: ['GRE'], d: 'Kriegsziel Griechenland', fx: (c) => plan(c, ['GRE']) }),
    F('suez', 'Marsch auf Suez', 6, 2, { req: ['entry'], ok: () => war('ITA', 'ENG'), okt: 'Im Krieg mit Großbritannien', at: '1940-08-10', days: 30, d: '3 Infanterie-Divisionen in Libyen, Nachschubbedarf −10 %', fx: (c) => { divs(c, 'inf', 3, 'Tobruk'); mod(c, { supplyUse: -0.1 }); } }),
  ];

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
    F('marco', 'Zwischenfall an der Marco-Polo-Brücke', 7, 0, { days: 36, ok: () => on('CHI') && !war('JAP', 'CHI'), okt: 'China besteht', at: '1937-06-01', prep: ['CHI'], d: 'Kriegsziel China', fx: (c) => { plan(c, ['CHI'], { name: 'Zweiter Japanisch-Chinesischer Krieg' }); } }),
    F('pakt', 'Dreimächtepakt', 8, 0, { ok: () => on('GER'), okt: 'Deutschland besteht', at: '1940-08-01', d: 'Nichtangriffspakte mit Deutschland und Italien', fx: () => { H.Dp.nap('JAP', 'GER', 12); if (on('ITA')) H.Dp.nap('JAP', 'ITA', 12); rel('JAP', 'GER', 30); } }),
    F('indo', 'Vorstoß nach Indochina', 7, 1, { req: ['marco'], days: 30, ok: () => on('FRA') && (H.G.C.FRA.lord === 'GER' || H.Dp.lostFrac('FRA') > 0.3) && owns('FRA', 'Hanoi'), okt: 'Frankreich ist besiegt', at: '1940-08-25', d: 'Besetzt Französisch-Indochina – die USA werden reagieren', fx: () => D.SCRIPT.indochina() }),
    F('neutral', 'Neutralitätspakt mit Moskau', 8, 1, { ex: ['nord'], ok: () => on('SOV') && !war('JAP', 'SOV'), okt: 'Kein Krieg mit der Sowjetunion', at: '1941-03-10', days: 30, d: 'Nichtangriffspakt mit der Sowjetunion', fx: () => H.Dp.nap('JAP', 'SOV', 5) }),
    F('sued', 'Schlag nach Süden', 7, 2, { req: ['indo'], ex: ['nord'], days: 30, at: '1941-11-07', d: 'Krieg gegen die USA, Großbritannien und die Niederlande; 120 Tage Überraschungsbonus, Wohlstandssphäre', fx: (c) => { sp(c, 'barbarossa', 120); sp(c, 'coprosper'); plan(c, ['USA', 'ENG', 'HOL'], { name: 'Pazifikkrieg' }); if (on('SIA')) fire('SIA', 'siam'); } }),
    F('nord', 'Schlag nach Norden', 8, 2, { req: ['marco'], ex: ['sued', 'neutral'], days: 30, ok: () => on('SOV'), okt: 'Die Sowjetunion besteht', d: 'Kriegsziel Sowjetunion', ai: 0, fx: (c) => plan(c, ['SOV']) }),
  ];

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
    F('lend', 'Leih- und Pachtgesetz', 4, 2, { req: ['cash'], ok: () => H.G.tension >= 50, okt: 'Weltspannung ≥ 50 %', at: '1941-01-10', d: 'Material für die Gegner der Aggressoren, Rüstung +5 %, Teilmobilisierung', fx: (c) => { sp(c, 'lendlease'); law(c, 'eco', 2); H.G.flags.lendlease = 1; } }),
    F('embargo', 'Ölembargo gegen Japan', 5, 2, { req: ['lend'], days: 30, ok: () => on('JAP') && H.Dp.inWar('JAP'), okt: 'Japan führt Krieg', at: '1941-07-01', d: 'Stoppt alle Lieferungen an Japan', fx: () => { rel('USA', 'JAP', -80); H.W.news('Die USA verhängen ein Ölembargo gegen Japan.', 'dip', ['USA', 'JAP']); } }),
    F('arsenal', 'Arsenal der Demokratie', 3, 3, { req: ['draft'], ok: (c) => inWar(c) || H.G.tension >= 70, okt: 'Im Krieg oder Weltspannung ≥ 70 %', at: '1936-01-01', d: 'Rüstung +20 %, Werften +20 %, 5 Rüstungsfabriken', fx: (c) => { sp(c, 'arsenal'); rsp(c, 'isolation'); rsp(c, 'depression'); fac(c, 'mil', 5); law(c, 'eco', 3); } }),
    F('aaf', 'Army Air Forces', 4, 3, { req: ['arsenal'], d: '400 Jäger, 200 Fernbomber', fx: (c) => { gain(c, 'fighter', 400); gain(c, 'strat', 200); tech(c, 'ftr2'); } }),
    F('detroit', 'Detroit rüstet um', 3, 4, { req: ['arsenal'], ok: (c) => inWar(c), okt: 'Im Krieg', at: '1936-01-01', d: '500 Panzer, 2000 Lastwagen, 5 Rüstungsfabriken', fx: (c) => { gain(c, 'tank', 500); gain(c, 'truck', 2000); fac(c, 'mil', 5); tech(c, 'pz2'); } }),
    F('manhattan', 'Manhattan-Projekt', 4, 4, { req: ['arsenal', 'labs'], ok: (c) => inWar(c), okt: 'Im Krieg', at: '1936-01-01', d: '+1 Forschungsplatz, Technologien „Kernphysik“ und „Kernreaktor“', fx: (c) => { slot(c); tech(c, 'atom1'); tech(c, 'atom2'); } }),
    F('marines', 'Amphibische Streitmacht', 5, 4, { req: ['arsenal'], ok: (c) => inWar(c), okt: 'Im Krieg', at: '1936-01-01', d: 'Landungen 40 % leichter, 4 Infanterie-Divisionen', fx: (c) => { tech(c, 'land1'); tech(c, 'land2'); mod(c, { invasion: 0.15 }); divs(c, 'inf', 4, 'Los Angeles'); } }),
  ];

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
  ];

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
    F('einheit', 'Nationale Einheit', 7, 0, { d: 'Stabilität +8 %', fx: (c) => stab(c, 0.08) }),
    F('demo', 'Demokratische Reformen', 6, 1, { req: ['einheit'], ex: ['stark', 'rot', 'neutr'], d: 'Demokratie gewinnt 15 % Zustimmung', fx: (c) => H.Po.popShift(c, 'dem', 15), ai: (c) => (c.ideo === 'dem' ? 3 : 0.3) }),
    F('stark', 'Starker Staat', 7, 1, { req: ['einheit'], ex: ['demo', 'rot', 'neutr'], d: 'Faschismus gewinnt 15 % Zustimmung, Kriegsunterstützung +5 %', fx: (c) => { H.Po.popShift(c, 'fas', 15); ws(c, 0.05); }, ai: (c) => (c.ideo === 'fas' ? 3 : c.ideo === 'neu' ? 0.6 : 0.1) }),
    F('rot', 'Arbeiter und Bauern', 8, 1, { req: ['einheit'], ex: ['demo', 'stark', 'neutr'], d: 'Kommunismus gewinnt 15 % Zustimmung', fx: (c) => H.Po.popShift(c, 'com', 15), ai: (c) => (c.ideo === 'com' ? 3 : 0.1) }),
    F('neutr', 'Bewaffnete Neutralität', 9, 1, { req: ['einheit'], ex: ['demo', 'stark', 'rot'], d: 'Verteidigung im Kernland +20 %', fx: (c) => sp(c, 'neutral'), ai: (c) => (c.ideo === 'neu' ? 2 : 0.5) }),
    F('wehr', 'Wehrhaftes Volk', 7, 2, { any: ['demo', 'stark', 'rot', 'neutr'], d: 'Wehrfähige +25 %, Ausbildung +10 %', fx: (c) => sp(c, 'mobilized') }),
  ];
})();
