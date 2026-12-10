/* Hearts of Copper – Forschung (Reiter nach Abteilungen, Jahre als Zeilen, Linien je Waffengattung) */
(function () {
  'use strict';
  const H = (window.HOC = window.HOC || {});
  const D = (H.D = H.D || {});

  // Reiter wie in den großen Strategiespielen: jede Abteilung hat ihre eigenen Linien
  D.TECHCAT = { inf: 'Infanterie', sup: 'Unterstützung', pz: 'Panzer', art: 'Artillerie', ldoc: 'Heeresdoktrin', nav: 'Marine', ndoc: 'Marinedoktrin', air: 'Luftwaffe', adoc: 'Luftdoktrin', ele: 'Elektronik', ind: 'Industrie' };
  D.TECHLANE = {
    inf: ['Infanteriewaffen', 'Unterstützungswaffen', 'Motorisierung', 'Spezialtruppen'],
    sup: ['Pioniere', 'Nachschub', 'Sanität', 'Fernmelder', 'Aufklärung'],
    pz: ['Leichte Panzer', 'Mittlere Panzer', 'Schwere Panzer', 'Panzertechnik'],
    art: ['Feldartillerie', 'Panzerabwehr', 'Flugabwehr', 'Schwere Artillerie'],
    ldoc: ['Bewegungskrieg', 'Feuerwalze', 'Tiefe Operation', 'Volksheer'],
    nav: ['Zerstörer', 'Kreuzer', 'Großkampfschiffe', 'Träger', 'U-Boote', 'Geleit und Landung', 'Werften'],
    ndoc: ['Flottenmacht', 'Handelskrieg', 'Stützpunktangriff'],
    air: ['Jäger', 'Schwere Jäger', 'Erdkampf', 'Marineflieger', 'Taktische Bomber', 'Strategische Bomber'],
    adoc: ['Luftüberlegenheit', 'Gefechtsfeld', 'Strategische Zerstörung'],
    ele: ['Rechner', 'Funk und Radar', 'Entschlüsselung', 'Raketen', 'Kernforschung'],
    ind: ['Werkzeugmaschinen', 'Fließband', 'Bautechnik', 'Industrieplanung', 'Konzentriert', 'Verteilt', 'Rohstoffe', 'Synthetik'],
  };
  // Beschreibung der sich ausschließenden Zweige
  D.TECHEX = { land: 'Heeresdoktrin', sea: 'Marinedoktrin', air: 'Luftdoktrin', ind: 'Industrieform' };
  // Zeile im Baum: alles vor 1936 steht ganz oben
  D.TECHY0 = 1935;
  D.techRow = (t) => Math.max(0, Math.min(11, t.y - D.TECHY0));

  const T = {};
  // id, Reiter, Linie, Name, Jahr, Kosten (Forschungstage), Voraussetzungen, Effekte, Beschreibung, Exklusivgruppe
  const t = (id, cat, l, n, y, cost, req, m, d, ex) => { T[id] = { id, cat, l, n, y, cost, req: req || [], m: m || {}, d: d || '', ex: ex || null }; };

  // ================= Infanterie =================
  t('inf1', 'inf', 0, 'Infanteriewaffen I', 1934, 100, [], {}, 'Repetiergewehre und Standardausrüstung.');
  t('inf2', 'inf', 0, 'Infanteriewaffen II', 1938, 150, ['inf1'], { infAtk: 0.1, infDef: 0.1 }, 'Infanterie: Angriff und Verteidigung +10 %');
  t('inf3', 'inf', 0, 'Infanteriewaffen III', 1940, 170, ['inf2'], { infAtk: 0.1, infDef: 0.1 }, 'Infanterie: Angriff und Verteidigung +10 %');
  t('inf4', 'inf', 0, 'Sturmgewehre', 1943, 200, ['inf3'], { infAtk: 0.15, infDef: 0.1 }, 'Infanterie: Angriff +15 %, Verteidigung +10 %');
  t('inf5', 'inf', 0, 'Waffen der Nachkriegszeit', 1945, 230, ['inf4'], { infAtk: 0.1, infDef: 0.1 }, 'Infanterie: Angriff und Verteidigung +10 %');
  t('sup1', 'inf', 1, 'Maschinengewehre', 1936, 120, ['inf1'], { infDef: 0.08 }, 'Infanterie: Verteidigung +8 %');
  t('sup2', 'inf', 1, 'Granatwerfer', 1938, 140, ['sup1'], { infAtk: 0.06, brk: 0.1 }, 'Infanterie: Angriff +6 %, Durchbruch +10 %');
  t('mg2', 'inf', 1, 'Einheits-Maschinengewehr', 1940, 160, ['sup2'], { infDef: 0.08, infAtk: 0.04 }, 'Infanterie: Verteidigung +8 %, Angriff +4 %');
  t('sup3', 'inf', 1, 'Panzerfäuste', 1942, 170, ['mg2'], { infAp: 26 }, 'Infanterie kann Panzerung durchschlagen');
  t('sup4', 'inf', 1, 'Rückstoßfreie Geschütze', 1944, 200, ['sup3'], { infAtk: 0.06, pakAtk: 0.1 }, 'Infanterie-Angriff +6 %, Panzerabwehr +10 %');
  t('mot', 'inf', 2, 'Motorisierung', 1936, 130, ['inf1'], {}, 'Schaltet motorisierte Infanterie und Lastwagen frei');
  t('mot2', 'inf', 2, 'Geländegängige Lastwagen', 1938, 140, ['mot'], { speed: 0.04, supplyUse: -0.04 }, 'Tempo +4 %, Nachschubbedarf −4 %');
  t('mech', 'inf', 2, 'Schützenpanzer', 1940, 180, ['mot'], { motAtk: 0.15 }, 'Motorisierte Infanterie +15 %');
  t('mech2', 'inf', 2, 'Verbesserte Schützenpanzer', 1942, 200, ['mech'], { motAtk: 0.15 }, 'Motorisierte Infanterie +15 %');
  t('mech3', 'inf', 2, 'Moderne Schützenpanzer', 1944, 220, ['mech2'], { motAtk: 0.15, speed: 0.03 }, 'Motorisierte Infanterie +15 %, Tempo +3 %');
  t('geb', 'inf', 3, 'Gebirgstruppen', 1936, 110, ['inf1'], {}, 'Schaltet Gebirgsjäger frei');
  t('geb2', 'inf', 3, 'Alpine Ausbildung', 1939, 140, ['geb'], { def: 0.03, org: 0.03 }, 'Verteidigung +3 %, Organisation +3 %');
  t('nacht', 'inf', 3, 'Nachtkampfausbildung', 1941, 160, ['geb2'], { atk: 0.03 }, 'Angriff +3 %');
  t('sturm', 'inf', 3, 'Sturmtruppen', 1943, 190, ['nacht'], { infAtk: 0.08, brk: 0.05 }, 'Infanterie-Angriff +8 %, Durchbruch +5 %');

  // ================= Unterstützung =================
  t('pio1', 'sup', 0, 'Pioniere', 1936, 110, ['inf1'], { entrench: 0.25 }, 'Eingraben +25 %');
  t('feldbef', 'sup', 0, 'Feldbefestigungen', 1938, 130, ['pio1'], { entrench: 0.15 }, 'Eingraben +15 %');
  t('pio2', 'sup', 0, 'Sturmpioniere', 1940, 150, ['feldbef'], { entrench: 0.25, fortAtk: 0.3 }, 'Eingraben +25 %, Festungen behindern Angriffe 30 % weniger');
  t('pio3', 'sup', 0, 'Brückenbau', 1942, 170, ['pio2'], { speed: 0.04, fortAtk: 0.1 }, 'Tempo +4 %, Festungssturm +10 %');
  t('pio4', 'sup', 0, 'Minenräumung', 1944, 190, ['pio3'], { fortAtk: 0.15, entrench: 0.1 }, 'Festungssturm +15 %, Eingraben +10 %');
  t('log1', 'sup', 1, 'Feldnachschub', 1937, 130, ['inf1'], { supplyUse: -0.1, orgRegen: 0.1 }, 'Nachschubbedarf −10 %, Erholung +10 %');
  t('log2', 'sup', 1, 'Motorisierter Nachschub', 1940, 160, ['log1', 'mot'], { supplyUse: -0.1, reinforce: 0.2 }, 'Nachschubbedarf −10 %, Auffrischung +20 %');
  t('log3', 'sup', 1, 'Feldbahnen', 1942, 180, ['log2'], { supplyUse: -0.08, reinforce: 0.1 }, 'Nachschubbedarf −8 %, Auffrischung +10 %');
  t('log4', 'sup', 1, 'Luftversorgung', 1944, 200, ['log3'], { supplyUse: -0.06, orgRegen: 0.05 }, 'Nachschubbedarf −6 %, Erholung +5 %');
  t('med', 'sup', 2, 'Feldlazarette', 1938, 130, ['inf1'], { casualty: -0.15 }, 'Verluste an Soldaten −15 %');
  t('med2', 'sup', 2, 'Bluttransfusion', 1941, 160, ['med'], { casualty: -0.1, reinforce: 0.1 }, 'Verluste −10 %, Auffrischung +10 %');
  t('med3', 'sup', 2, 'Penicillin', 1943, 190, ['med2'], { casualty: -0.15 }, 'Verluste an Soldaten −15 %');
  t('fun1', 'sup', 3, 'Feldfunk', 1937, 120, ['inf1'], { org: 0.03, orgRegen: 0.05 }, 'Organisation +3 %, Erholung +5 %');
  t('fun2', 'sup', 3, 'Funk in jeder Kompanie', 1939, 150, ['fun1'], { org: 0.04, atk: 0.02 }, 'Organisation +4 %, Angriff +2 %');
  t('fun3', 'sup', 3, 'Führungsfunk', 1942, 180, ['fun2'], { orgRegen: 0.1, speed: 0.03 }, 'Erholung +10 %, Tempo +3 %');
  t('aufkl1', 'sup', 4, 'Aufklärungsabteilungen', 1936, 110, ['inf1'], { speed: 0.03, brk: 0.03 }, 'Tempo +3 %, Durchbruch +3 %');
  t('aufkl2', 'sup', 4, 'Panzerspähwagen', 1939, 150, ['aufkl1', 'mot'], { speed: 0.03, brk: 0.05 }, 'Tempo +3 %, Durchbruch +5 %');
  t('aufkl3', 'sup', 4, 'Fernaufklärung', 1942, 180, ['aufkl2'], { atk: 0.03, def: 0.02 }, 'Angriff +3 %, Verteidigung +2 %');

  // ================= Panzer =================
  t('pz1', 'pz', 0, 'Leichte Panzer', 1934, 130, [], {}, 'Schaltet Panzer und Panzer-Bataillone frei');
  t('pzl2', 'pz', 0, 'Verbesserte leichte Panzer', 1936, 140, ['pz1'], { pzAtk: 0.05, pzBrk: 0.05 }, 'Panzer: Angriff +5 %, Durchbruch +5 %');
  t('pzl3', 'pz', 0, 'Aufklärungspanzer', 1939, 160, ['pzl2'], { speed: 0.03, pzBrk: 0.05 }, 'Tempo +3 %, Panzer-Durchbruch +5 %');
  t('amph', 'pz', 0, 'Schwimmpanzer', 1941, 170, ['pzl3'], { invasion: 0.1 }, 'Malus bei Landungen −10 %');
  t('pz2', 'pz', 1, 'Mittlere Panzer', 1939, 180, ['pz1'], { pzAtk: 0.25, pzArm: 0.6, pzBrk: 0.15 }, 'Panzer: Angriff +25 %, Panzerung +60 %');
  t('pz3', 'pz', 1, 'Verbesserte mittlere Panzer', 1941, 200, ['pz2'], { pzAtk: 0.2, pzArm: 0.4 }, 'Panzer: Angriff +20 %, Panzerung +40 %');
  t('pz3b', 'pz', 1, 'Langrohrkanonen', 1943, 210, ['pz3'], { pzAtk: 0.15 }, 'Panzer: Angriff +15 %');
  t('pz5', 'pz', 1, 'Moderne Kampfpanzer', 1945, 260, ['pz3b'], { pzAtk: 0.25, pzArm: 0.5 }, 'Panzer: Angriff +25 %, Panzerung +50 %');
  t('pzs0', 'pz', 2, 'Durchbruchspanzer', 1938, 170, ['pz1'], { pzArm: 0.3, pzAtk: 0.05 }, 'Panzerung +30 %, Panzer-Angriff +5 %');
  t('pz4', 'pz', 2, 'Schwere Panzer', 1942, 220, ['pz3'], { pzAtk: 0.15, pzArm: 0.8, pzBrk: 0.1 }, 'Panzer: Angriff +15 %, Panzerung +80 %');
  t('pz4b', 'pz', 2, 'Überschwere Panzer', 1944, 240, ['pz4'], { pzArm: 0.5, pzAtk: 0.1 }, 'Panzerung +50 %, Panzer-Angriff +10 %');
  t('pzw', 'pz', 3, 'Panzerwerkstätten', 1936, 120, ['pz1'], { reinforce: 0.1, pzBrk: 0.03 }, 'Auffrischung +10 %, Panzer-Durchbruch +3 %');
  t('pzr', 'pz', 3, 'Panzerfunk', 1938, 130, ['pz1'], { pzBrk: 0.1, pzAtk: 0.05 }, 'Panzer: Durchbruch +10 %, Angriff +5 %');
  t('stug', 'pz', 3, 'Sturmgeschütze', 1940, 160, ['pz1', 'art2'], { infAtk: 0.05, artAtk: 0.05 }, 'Infanterie und Artillerie +5 %');
  t('jagdpz', 'pz', 3, 'Jagdpanzer', 1942, 180, ['stug'], { pakAtk: 0.25, pzArm: 0.1 }, 'Panzerabwehr +25 %, Panzerung +10 %');
  t('diesel', 'pz', 3, 'Dieselmotoren', 1944, 200, ['jagdpz'], { speed: 0.03, supplyUse: -0.05 }, 'Tempo +3 %, Nachschubbedarf −5 %');

  // ================= Artillerie =================
  t('art1', 'art', 0, 'Feldartillerie I', 1934, 100, [], {}, 'Standardgeschütze.');
  t('art15', 'art', 0, 'Verbesserte Feldgeschütze', 1936, 120, ['art1'], { artAtk: 0.06 }, 'Artillerie +6 %');
  t('art2', 'art', 0, 'Feldartillerie II', 1938, 150, ['art15'], { artAtk: 0.12 }, 'Artillerie +12 %');
  t('art3', 'art', 0, 'Feldartillerie III', 1940, 170, ['art2'], { artAtk: 0.12 }, 'Artillerie +12 %');
  t('art35', 'art', 0, 'Feuerleitung', 1942, 180, ['art3'], { artAtk: 0.08 }, 'Artillerie +8 %');
  t('art4', 'art', 0, 'Raketenwerfer', 1943, 200, ['art35'], { artAtk: 0.15 }, 'Artillerie +15 %');
  t('sfl', 'art', 0, 'Selbstfahrlafetten', 1944, 210, ['art4', 'pz1'], { artAtk: 0.1, speed: 0.02 }, 'Artillerie +10 %, Tempo +2 %');
  t('pak1', 'art', 1, 'Panzerabwehr I', 1936, 110, ['art1'], {}, 'Schaltet Panzerabwehr-Bataillone frei');
  t('pak2', 'art', 1, 'Panzerabwehr II', 1939, 150, ['pak1'], { pakAtk: 0.3 }, 'Panzerabwehr +30 %');
  t('pak3', 'art', 1, 'Panzerabwehr III', 1942, 180, ['pak2'], { pakAtk: 0.3 }, 'Panzerabwehr +30 %');
  t('pak4', 'art', 1, 'Schwere Panzerabwehr', 1944, 200, ['pak3'], { pakAtk: 0.3 }, 'Panzerabwehr +30 %');
  t('flak1', 'art', 2, 'Flugabwehr I', 1936, 110, ['art1'], { aaDef: 0.1 }, 'Schaltet Flak-Bataillone frei, Bombenschäden −10 %');
  t('flak2', 'art', 2, 'Flugabwehr II', 1939, 150, ['flak1'], { aaDef: 0.15 }, 'Bombenschäden −15 %');
  t('flak3', 'art', 2, 'Flugabwehr III', 1942, 180, ['flak2'], { aaDef: 0.2 }, 'Bombenschäden −20 %');
  t('flak4', 'art', 2, 'Annäherungszünder', 1944, 200, ['flak3'], { aaDef: 0.15, airAtk: 0.05 }, 'Bombenschäden −15 %, Jäger +5 %');
  t('sart1', 'art', 3, 'Schwere Haubitzen', 1937, 130, ['art1'], { artAtk: 0.05, fortAtk: 0.1 }, 'Artillerie +5 %, Festungssturm +10 %');
  t('sart2', 'art', 3, 'Eisenbahngeschütze', 1940, 170, ['sart1'], { fortAtk: 0.15, artAtk: 0.04 }, 'Festungssturm +15 %, Artillerie +4 %');
  t('sart3', 'art', 3, 'Schwerste Mörser', 1942, 190, ['sart2'], { fortAtk: 0.2 }, 'Festungssturm +20 %');

  // ================= Heeresdoktrin (nur ein Weg) =================
  t('mw1', 'ldoc', 0, 'Bewegungskrieg I', 1936, 150, [], { speed: 0.1, pzBrk: 0.1 }, 'Tempo +10 %, Panzer-Durchbruch +10 %', 'land');
  t('mw2', 'ldoc', 0, 'Bewegungskrieg II', 1939, 180, ['mw1'], { pzAtk: 0.1, orgRegen: 0.15 }, 'Panzer +10 %, Erholung +15 %');
  t('mw3', 'ldoc', 0, 'Bewegungskrieg III', 1941, 210, ['mw2'], { org: 0.1, speed: 0.05, atk: 0.05 }, 'Organisation +10 %, Tempo +5 %, Angriff +5 %');
  t('mw4', 'ldoc', 0, 'Bewegungskrieg IV', 1943, 230, ['mw3'], { pzAtk: 0.1, speed: 0.05, brk: 0.05 }, 'Panzer +10 %, Tempo +5 %, Durchbruch +5 %');
  t('mw5', 'ldoc', 0, 'Bewegungskrieg V', 1945, 250, ['mw4'], { atk: 0.05, org: 0.05 }, 'Angriff +5 %, Organisation +5 %');
  t('fp1', 'ldoc', 1, 'Feuerwalze I', 1936, 150, [], { artAtk: 0.1 }, 'Artillerie +10 %', 'land');
  t('fp2', 'ldoc', 1, 'Feuerwalze II', 1939, 180, ['fp1'], { infAtk: 0.08, artAtk: 0.1 }, 'Infanterie +8 %, Artillerie +10 %');
  t('fp3', 'ldoc', 1, 'Feuerwalze III', 1941, 210, ['fp2'], { atk: 0.07, def: 0.05 }, 'Angriff +7 %, Verteidigung +5 %');
  t('fp4', 'ldoc', 1, 'Feuerwalze IV', 1943, 230, ['fp3'], { artAtk: 0.1, def: 0.05 }, 'Artillerie +10 %, Verteidigung +5 %');
  t('fp5', 'ldoc', 1, 'Feuerwalze V', 1945, 250, ['fp4'], { atk: 0.05, artAtk: 0.1 }, 'Angriff +5 %, Artillerie +10 %');
  t('ds1', 'ldoc', 2, 'Tiefe Operation I', 1936, 150, [], { supplyUse: -0.1, reinforce: 0.2 }, 'Nachschubbedarf −10 %, Auffrischung +20 %', 'land');
  t('ds2', 'ldoc', 2, 'Tiefe Operation II', 1939, 180, ['ds1'], { org: 0.08, orgRegen: 0.1 }, 'Organisation +8 %, Erholung +10 %');
  t('ds3', 'ldoc', 2, 'Tiefe Operation III', 1941, 210, ['ds2'], { atk: 0.05, def: 0.08, entrench: 0.2 }, 'Angriff +5 %, Verteidigung +8 %, Eingraben +20 %');
  t('ds4', 'ldoc', 2, 'Tiefe Operation IV', 1943, 230, ['ds3'], { speed: 0.05, orgRegen: 0.1 }, 'Tempo +5 %, Erholung +10 %');
  t('ds5', 'ldoc', 2, 'Tiefe Operation V', 1945, 250, ['ds4'], { atk: 0.05, def: 0.05 }, 'Angriff und Verteidigung +5 %');
  t('mm1', 'ldoc', 3, 'Volksheer I', 1936, 150, [], { mpFactor: 0.1, trainSpeed: 0.2 }, 'Wehrfähige +10 %, Ausbildung +20 %', 'land');
  t('mm2', 'ldoc', 3, 'Volksheer II', 1939, 180, ['mm1'], { infDef: 0.1, mpFactor: 0.1 }, 'Infanterie-Verteidigung +10 %, Wehrfähige +10 %');
  t('mm3', 'ldoc', 3, 'Volksheer III', 1941, 210, ['mm2'], { org: 0.1, coreDef: 0.1 }, 'Organisation +10 %, Verteidigung im Kernland +10 %');
  t('mm4', 'ldoc', 3, 'Volksheer IV', 1943, 230, ['mm3'], { mpFactor: 0.1, infDef: 0.08 }, 'Wehrfähige +10 %, Infanterie-Verteidigung +8 %');
  t('mm5', 'ldoc', 3, 'Volksheer V', 1945, 250, ['mm4'], { org: 0.08, coreDef: 0.1 }, 'Organisation +8 %, Verteidigung im Kernland +10 %');

  // ================= Marine =================
  t('nav1', 'nav', 6, 'Schiffbau I', 1930, 100, [], {}, 'Kriegsschiffe der Zwischenkriegszeit.');
  t('dock1', 'nav', 6, 'Werftausbau', 1936, 120, ['nav1'], { dockOut: 0.1 }, 'Werftausstoß +10 %');
  t('dock2', 'nav', 6, 'Schweißtechnik', 1939, 150, ['dock1'], { dockOut: 0.1 }, 'Werftausstoß +10 %');
  t('dock3', 'nav', 6, 'Sektionsbau', 1941, 170, ['dock2'], { dockOut: 0.15 }, 'Werftausstoß +15 %');
  t('dock4', 'nav', 6, 'Fließbandwerften', 1943, 190, ['dock3'], { dockOut: 0.2 }, 'Werftausstoß +20 %');
  t('dd2', 'nav', 0, 'Moderne Zerstörer', 1938, 150, ['nav1'], { asw: 0.25, navAtk: 0.03 }, 'U-Boot-Abwehr +25 %, Seekampf +3 %');
  t('sonar', 'nav', 0, 'Sonar', 1939, 160, ['dd2'], { asw: 0.3 }, 'U-Boot-Abwehr +30 %');
  t('dd3', 'nav', 0, 'Geleitzerstörer', 1941, 170, ['sonar'], { asw: 0.2 }, 'U-Boot-Abwehr +20 %');
  t('dd4', 'nav', 0, 'Flottenzerstörer', 1943, 190, ['dd3'], { navAtk: 0.04, asw: 0.1 }, 'Seekampf +4 %, U-Boot-Abwehr +10 %');
  t('ca2', 'nav', 1, 'Moderne Kreuzer', 1938, 160, ['nav1'], { navAtk: 0.06 }, 'Seekampf +6 %');
  t('ca3', 'nav', 1, 'Schwere Kreuzer', 1940, 180, ['ca2'], { navAtk: 0.05, navDef: 0.05 }, 'Seekampf +5 %, Schiffe halten 5 % mehr aus');
  t('ca4', 'nav', 1, 'Verbesserte Kreuzer', 1943, 200, ['ca3'], { navDef: 0.08 }, 'Schiffe halten 8 % mehr aus');
  t('bbref', 'nav', 2, 'Modernisierte Schlachtschiffe', 1936, 140, ['nav1'], { navDef: 0.05 }, 'Schiffe halten 5 % mehr aus');
  t('bb2', 'nav', 2, 'Schnelle Schlachtschiffe', 1939, 190, ['ca2'], { navAtk: 0.08, navDef: 0.1 }, 'Seekampf +8 %, Schiffe halten 10 % mehr aus');
  t('bb3', 'nav', 2, 'Superschlachtschiffe', 1942, 220, ['bb2'], { navAtk: 0.06, navDef: 0.15 }, 'Seekampf +6 %, Schiffe halten 15 % mehr aus');
  t('cv1', 'nav', 3, 'Flugzeugträger', 1936, 170, ['nav1'], {}, 'Schaltet Flugzeugträger frei');
  t('cv2', 'nav', 3, 'Flottenträger', 1940, 200, ['cv1'], { carrierAir: 0.3 }, 'Trägerflugzeuge +30 %');
  t('cv3', 'nav', 3, 'Panzerdeckträger', 1943, 220, ['cv2'], { carrierAir: 0.25, navDef: 0.05 }, 'Trägerflugzeuge +25 %, Schiffe halten 5 % mehr aus');
  t('ss2', 'nav', 4, 'Hochseeboote', 1938, 150, ['nav1'], { subAtk: 0.25 }, 'U-Boote +25 %');
  t('torp', 'nav', 4, 'Torpedotechnik', 1940, 160, ['ss2'], { subAtk: 0.1, navAtk: 0.03 }, 'U-Boote +10 %, Seekampf +3 %');
  t('ss3', 'nav', 4, 'Elektroboote', 1943, 200, ['torp'], { subAtk: 0.3 }, 'U-Boote +30 %');
  t('ss4', 'nav', 4, 'Schnorchel', 1944, 210, ['ss3'], { subAtk: 0.2 }, 'U-Boote +20 %');
  t('conv', 'nav', 5, 'Geleitzüge', 1939, 140, ['nav1'], { convoyDef: 0.3 }, 'Blockaden wirken 30 % schwächer');
  t('land1', 'nav', 5, 'Landungsboote', 1940, 150, ['nav1'], { invasion: 0.25 }, 'Malus bei Landungen −25 %');
  t('cvl', 'nav', 5, 'Geleitträger', 1942, 170, ['conv', 'cv1'], { convoyDef: 0.2, asw: 0.1 }, 'Blockaden wirken 20 % schwächer, U-Boot-Abwehr +10 %');
  t('land2', 'nav', 5, 'Amphibische Operationen', 1943, 180, ['land1'], { invasion: 0.25 }, 'Malus bei Landungen −25 %');

  // ================= Marinedoktrin (nur ein Weg) =================
  t('nd1', 'ndoc', 0, 'Flottenmacht I', 1936, 140, [], { navAtk: 0.08 }, 'Seekampf +8 %', 'sea');
  t('nd2', 'ndoc', 0, 'Flottenmacht II', 1939, 170, ['nd1'], { navAtk: 0.06, navDef: 0.05 }, 'Seekampf +6 %, Schiffe halten 5 % mehr aus');
  t('nd3', 'ndoc', 0, 'Flottenmacht III', 1942, 200, ['nd2'], { navAtk: 0.1, navDef: 0.08 }, 'Seekampf +10 %, Schiffe halten 8 % mehr aus');
  t('nd4', 'ndoc', 0, 'Flottenmacht IV', 1944, 220, ['nd3'], { navAtk: 0.1 }, 'Seekampf +10 %');
  t('tk1', 'ndoc', 1, 'Handelskrieg I', 1936, 140, [], { subAtk: 0.15 }, 'U-Boote +15 %', 'sea');
  t('tk2', 'ndoc', 1, 'Handelskrieg II', 1939, 170, ['tk1'], { subAtk: 0.15, convoyDef: 0.1 }, 'U-Boote +15 %, Blockaden gegen uns 10 % schwächer');
  t('tk3', 'ndoc', 1, 'Handelskrieg III', 1942, 200, ['tk2'], { subAtk: 0.2 }, 'U-Boote +20 %');
  t('tk4', 'ndoc', 1, 'Handelskrieg IV', 1944, 220, ['tk3'], { subAtk: 0.15, asw: 0.1 }, 'U-Boote +15 %, U-Boot-Abwehr +10 %');
  t('bs1', 'ndoc', 2, 'Stützpunktangriff I', 1936, 140, [], { carrierAir: 0.15 }, 'Trägerflugzeuge +15 %', 'sea');
  t('bs2', 'ndoc', 2, 'Stützpunktangriff II', 1939, 170, ['bs1'], { carrierAir: 0.15, navAtk: 0.03 }, 'Trägerflugzeuge +15 %, Seekampf +3 %');
  t('bs3', 'ndoc', 2, 'Stützpunktangriff III', 1942, 200, ['bs2'], { carrierAir: 0.2, invasion: 0.1 }, 'Trägerflugzeuge +20 %, Landungen 10 % leichter');
  t('bs4', 'ndoc', 2, 'Stützpunktangriff IV', 1944, 220, ['bs3'], { carrierAir: 0.2, navDef: 0.05 }, 'Trägerflugzeuge +20 %, Schiffe halten 5 % mehr aus');

  // ================= Luftwaffe =================
  t('ftr1', 'air', 0, 'Jagdflugzeuge I', 1933, 100, [], {}, 'Doppeldecker und frühe Eindecker.');
  t('ftr2', 'air', 0, 'Jagdflugzeuge II', 1937, 170, ['ftr1'], { airAtk: 0.2 }, 'Jäger +20 %');
  t('ftrh', 'air', 1, 'Schwere Jäger', 1938, 150, ['ftr1'], { airAtk: 0.05, casDmg: 0.05 }, 'Jäger +5 %, Luftnahunterstützung +5 %');
  t('ftr3', 'air', 0, 'Jagdflugzeuge III', 1940, 190, ['ftr2'], { airAtk: 0.2 }, 'Jäger +20 %');
  t('nachtj', 'air', 1, 'Nachtjäger', 1941, 170, ['ftr3', 'radar1'], { aaDef: 0.1, airAtk: 0.05 }, 'Bombenschäden −10 %, Jäger +5 %');
  t('ftr4', 'air', 0, 'Jagdflugzeuge IV', 1943, 220, ['ftr3'], { airAtk: 0.2 }, 'Jäger +20 %');
  t('jet', 'air', 0, 'Düsenjäger', 1945, 280, ['ftr4', 'rkt2'], { airAtk: 0.35 }, 'Jäger +35 %');
  t('bmr1', 'air', 2, 'Kampfbomber I', 1933, 100, [], {}, 'Leichte Bomber zur Unterstützung des Heeres.');
  t('bmr2', 'air', 2, 'Sturzkampfbomber', 1937, 170, ['bmr1'], { casDmg: 0.25 }, 'Luftnahunterstützung +25 %');
  t('bmr3', 'air', 2, 'Schlachtflugzeuge', 1941, 190, ['bmr2'], { casDmg: 0.25 }, 'Luftnahunterstützung +25 %');
  t('bmr4', 'air', 2, 'Panzerknacker', 1943, 210, ['bmr3'], { casDmg: 0.2 }, 'Luftnahunterstützung +20 %');
  t('navair', 'air', 3, 'Marineflieger', 1938, 150, ['bmr1'], { carrierAir: 0.2, navAtk: 0.02 }, 'Trägerflugzeuge +20 %, Seekampf +2 %');
  t('navair2', 'air', 3, 'Torpedobomber', 1940, 170, ['navair'], { carrierAir: 0.2 }, 'Trägerflugzeuge +20 %');
  t('navair3', 'air', 3, 'Seefernaufklärer', 1942, 180, ['navair2'], { asw: 0.15, carrierAir: 0.1 }, 'U-Boot-Abwehr +15 %, Trägerflugzeuge +10 %');
  t('tac1', 'air', 4, 'Mittlere Bomber', 1938, 160, ['bmr1'], { stratDmg: 0.1, casDmg: 0.05 }, 'Bombenschäden +10 %, Luftnahunterstützung +5 %');
  t('tac2', 'air', 4, 'Schnellbomber', 1941, 180, ['tac1'], { stratDmg: 0.1, casDmg: 0.05 }, 'Bombenschäden +10 %, Luftnahunterstützung +5 %');
  t('tac3', 'air', 4, 'Düsenbomber', 1944, 230, ['tac2'], { stratDmg: 0.1, casDmg: 0.1 }, 'Bombenschäden +10 %, Luftnahunterstützung +10 %');
  t('strat1', 'air', 5, 'Strategische Bomber I', 1936, 160, ['bmr1'], {}, 'Schaltet Fernbomber frei');
  t('strat2', 'air', 5, 'Strategische Bomber II', 1940, 200, ['strat1'], { stratDmg: 0.3 }, 'Bombenschäden an Industrie +30 %');
  t('strat3', 'air', 5, 'Strategische Bomber III', 1943, 230, ['strat2'], { stratDmg: 0.3 }, 'Bombenschäden an Industrie +30 %');
  t('strat4', 'air', 5, 'Höhenbomber', 1945, 250, ['strat3'], { stratDmg: 0.2 }, 'Bombenschäden an Industrie +20 %');

  // ================= Luftdoktrin (nur ein Weg) =================
  t('ad1', 'adoc', 0, 'Luftüberlegenheit I', 1936, 140, [], { airAtk: 0.1 }, 'Jäger +10 %', 'air');
  t('ad2', 'adoc', 0, 'Luftüberlegenheit II', 1939, 170, ['ad1'], { airAtk: 0.1 }, 'Jäger +10 %');
  t('ad3', 'adoc', 0, 'Luftüberlegenheit III', 1942, 200, ['ad2'], { airAtk: 0.1, aaDef: 0.05 }, 'Jäger +10 %, Bombenschäden −5 %');
  t('ad4', 'adoc', 0, 'Luftüberlegenheit IV', 1944, 220, ['ad3'], { airAtk: 0.1 }, 'Jäger +10 %');
  t('cas1', 'adoc', 1, 'Gefechtsfeldunterstützung I', 1936, 140, [], { casDmg: 0.15 }, 'Luftnahunterstützung +15 %', 'air');
  t('cas2', 'adoc', 1, 'Gefechtsfeldunterstützung II', 1939, 170, ['cas1'], { casDmg: 0.15, atk: 0.02 }, 'Luftnahunterstützung +15 %, Angriff +2 %');
  t('cas3', 'adoc', 1, 'Gefechtsfeldunterstützung III', 1942, 200, ['cas2'], { casDmg: 0.2 }, 'Luftnahunterstützung +20 %');
  t('cas4', 'adoc', 1, 'Gefechtsfeldunterstützung IV', 1944, 220, ['cas3'], { casDmg: 0.15, atk: 0.03 }, 'Luftnahunterstützung +15 %, Angriff +3 %');
  t('sd1', 'adoc', 2, 'Strategische Zerstörung I', 1936, 140, [], { stratDmg: 0.15 }, 'Bombenschäden an Industrie +15 %', 'air');
  t('sd2', 'adoc', 2, 'Strategische Zerstörung II', 1939, 170, ['sd1'], { stratDmg: 0.15 }, 'Bombenschäden an Industrie +15 %');
  t('sd3', 'adoc', 2, 'Strategische Zerstörung III', 1942, 200, ['sd2'], { stratDmg: 0.2, airAtk: 0.05 }, 'Bombenschäden +20 %, Jäger +5 %');
  t('sd4', 'adoc', 2, 'Strategische Zerstörung IV', 1944, 220, ['sd3'], { stratDmg: 0.2 }, 'Bombenschäden an Industrie +20 %');

  // ================= Elektronik =================
  t('comp1', 'ele', 0, 'Rechenmaschinen', 1936, 140, [], { research: 0.05 }, 'Forschung +5 %');
  t('comp2', 'ele', 0, 'Verbesserte Rechenmaschinen', 1938, 170, ['comp1'], { research: 0.05 }, 'Forschung +5 %');
  t('comp3', 'ele', 0, 'Elektronenrechner', 1941, 210, ['comp2'], { research: 0.07 }, 'Forschung +7 %');
  t('comp4', 'ele', 0, 'Großrechenanlagen', 1944, 240, ['comp3'], { research: 0.07 }, 'Forschung +7 %');
  t('radio', 'ele', 1, 'Funktechnik', 1936, 120, [], { org: 0.02, airAtk: 0.02 }, 'Organisation +2 %, Jäger +2 %');
  t('radar1', 'ele', 1, 'Funkmesstechnik', 1938, 150, ['radio'], { aaDef: 0.1, airAtk: 0.05 }, 'Bombenschäden −10 %, Jäger +5 %');
  t('radar2', 'ele', 1, 'Zentimeterwellen-Radar', 1941, 190, ['radar1'], { aaDef: 0.1, airAtk: 0.1, asw: 0.2 }, 'Jäger +10 %, Bombenschäden −10 %, U-Boot-Abwehr +20 %');
  t('radar3', 'ele', 1, 'Feuerleitradar', 1943, 210, ['radar2'], { navAtk: 0.06, aaDef: 0.1, airAtk: 0.05 }, 'Seekampf +6 %, Bombenschäden −10 %, Jäger +5 %');
  t('enc0', 'ele', 2, 'Schlüsselmaschinen', 1936, 120, [], { def: 0.02, navDef: 0.02 }, 'Verteidigung +2 %, Schiffe halten 2 % mehr aus');
  t('enc1', 'ele', 2, 'Funkaufklärung', 1938, 150, ['enc0'], { atk: 0.03, navAtk: 0.03 }, 'Heer und Marine +3 %');
  t('enc2', 'ele', 2, 'Entzifferung', 1941, 190, ['enc1'], { atk: 0.04, navAtk: 0.05, asw: 0.15 }, 'Heer +4 %, Marine +5 %, U-Boot-Abwehr +15 %');
  t('enc3', 'ele', 2, 'Maschinelle Entzifferung', 1943, 210, ['enc2', 'comp3'], { atk: 0.03, navAtk: 0.04 }, 'Heer +3 %, Marine +4 %');
  t('rkt1', 'ele', 3, 'Raketenversuche', 1938, 150, ['comp1'], { stratDmg: 0.03 }, 'Bombenschäden +3 %');
  t('rocket', 'ele', 3, 'Raketentechnik', 1942, 200, ['rkt1', 'comp2'], { stratDmg: 0.15 }, 'Bombenschäden an Industrie +15 %');
  t('rkt2', 'ele', 3, 'Strahltriebwerke', 1943, 220, ['rocket'], { airAtk: 0.1 }, 'Jäger +10 %');
  t('rkt3', 'ele', 3, 'Ballistische Raketen', 1945, 260, ['rkt2'], { stratDmg: 0.25 }, 'Bombenschäden an Industrie +25 %');
  t('atom1', 'ele', 4, 'Kernphysik', 1940, 250, ['comp2'], {}, 'Erste Schritte zur Kernspaltung.');
  t('atom2', 'ele', 4, 'Kernreaktor', 1942, 300, ['atom1'], {}, 'Kontrollierte Kettenreaktion.');
  t('atom3', 'ele', 4, 'Atombombe', 1944, 400, ['atom2'], {}, 'Das Land baut alle 150 Tage eine Atombombe.');

  // ================= Industrie =================
  const R = ['I', 'II', 'III', 'IV', 'V'];
  [1936, 1937, 1939, 1941, 1943].forEach((y, i) => {
    t('tools' + (i + 1), 'ind', 0, 'Werkzeugmaschinen ' + R[i], y, 120 + i * 20, i ? ['tools' + i] : [], { prodCap: 0.1, prodOut: 0.02 }, 'Fertigungseffizienz +10 %, Rüstungsausstoß +2 %');
    t('con' + (i + 1), 'ind', 2, 'Bautechnik ' + R[i], y, 120 + i * 20, i ? ['con' + i] : [], { conSpeed: 0.1 }, 'Baugeschwindigkeit +10 %');
  });
  [1937, 1939, 1942, 1944].forEach((y, i) => t('out' + (i + 1), 'ind', 1, 'Fließbandfertigung ' + R[i], y, 150 + i * 25, i ? ['out' + i] : ['tools1'], { prodOut: 0.07 }, 'Rüstungsausstoß +7 %'));
  [1937, 1940, 1942].forEach((y, i) => t('plan' + (i + 1), 'ind', 3, 'Industrieplanung ' + R[i], y, 150 + i * 25, i ? ['plan' + i] : ['con1'], { bldSlots: 1 }, '+1 Bauplatz für Fabriken in jeder Provinz'));
  // Konzentrierte oder verteilte Industrie – nur ein Weg
  t('konz1', 'ind', 4, 'Konzentrierte Industrie I', 1937, 150, [], { prodOut: 0.05, prodCap: 0.05 }, 'Rüstungsausstoß +5 %, Fertigungseffizienz +5 %', 'ind');
  t('konz2', 'ind', 4, 'Konzentrierte Industrie II', 1939, 170, ['konz1'], { prodOut: 0.06 }, 'Rüstungsausstoß +6 %');
  t('konz3', 'ind', 4, 'Konzentrierte Industrie III', 1941, 190, ['konz2'], { prodOut: 0.07, prodCap: 0.05 }, 'Rüstungsausstoß +7 %, Fertigungseffizienz +5 %');
  t('konz4', 'ind', 4, 'Konzentrierte Industrie IV', 1943, 210, ['konz3'], { prodOut: 0.08 }, 'Rüstungsausstoß +8 %');
  t('vert1', 'ind', 5, 'Verteilte Industrie I', 1937, 150, [], { conSpeed: 0.05, aaDef: 0.05 }, 'Baugeschwindigkeit +5 %, Bombenschäden −5 %', 'ind');
  t('vert2', 'ind', 5, 'Verteilte Industrie II', 1939, 170, ['vert1'], { conSpeed: 0.05, aaDef: 0.08 }, 'Baugeschwindigkeit +5 %, Bombenschäden −8 %');
  t('vert3', 'ind', 5, 'Verteilte Industrie III', 1941, 190, ['vert2'], { conSpeed: 0.05, prodCap: 0.05 }, 'Baugeschwindigkeit +5 %, Fertigungseffizienz +5 %');
  t('vert4', 'ind', 5, 'Verteilte Industrie IV', 1943, 210, ['vert3'], { conSpeed: 0.05, aaDef: 0.1 }, 'Baugeschwindigkeit +5 %, Bombenschäden −10 %');
  [1936, 1938, 1941, 1943].forEach((y, i) => t('res' + (i + 1), 'ind', 6, 'Rohstoffförderung ' + R[i], y, 130 + i * 25, i ? ['res' + i] : [], { resOut: 0.1 }, 'Rohstoffe +10 %'));
  [1936, 1939, 1942, 1944].forEach((y, i) => t('synth' + (i + 1), 'ind', 7, ['Kohleverflüssigung', 'Synthetischer Gummi', 'Großhydrierwerke', 'Fischer-Tropsch-Verfahren'][i], y, 160 + i * 20, i ? ['synth' + i] : [], { synth: 1 }, i ? 'Synthetikwerke liefern mehr Öl und Gummi' : 'Schaltet Synthetikwerke frei (Öl und Gummi)'));

  D.TECH = T;
  D.TECHK = Object.keys(T);

  // Starttechnologien nach Entwicklungsstand
  D.TECHSTART = [
    ['inf1', 'art1', 'nav1'],
    ['inf1', 'art1', 'nav1', 'sup1', 'ftr1', 'bmr1'],
    ['inf1', 'art1', 'nav1', 'sup1', 'ftr1', 'bmr1', 'mot', 'geb', 'pak1', 'flak1', 'tools1', 'con1'],
    ['inf1', 'art1', 'nav1', 'sup1', 'ftr1', 'bmr1', 'mot', 'geb', 'pak1', 'flak1', 'tools1', 'con1', 'pz1', 'res1', 'pio1', 'radio', 'aufkl1'],
  ];
  D.TECHEXTRA = { GER: ['synth1', 'pzw'], ENG: ['cv1', 'strat1', 'dock1'], USA: ['cv1', 'strat1', 'dock1'], JAP: ['cv1', 'land1'], FRA: ['cv1', 'bbref'], SOV: ['strat1'], CZE: ['pz1'], POL: [], ITA: [] };
  // Forschungsvorlieben der KI (Gewicht je Reiter)
  D.AIRESEARCH = { ind: 3.4, inf: 2, sup: 1, art: 1.4, pz: 1.5, ldoc: 1.6, air: 1.5, adoc: 0.8, ele: 1, nav: 0.8, ndoc: 0.5 };
  // Feinabstimmung je Linie (gleiche Reihenfolge wie D.TECHLANE): Nebenlinien seltener, Kernlinien öfter
  D.AILANE = { inf: [1.3, 0.9, 0.8, 0.6], sup: [0.8, 1, 0.8, 0.9, 0.7], pz: [1, 1.1, 0.8, 0.9], art: [1.1, 1, 0.9, 0.7], nav: [0.9, 0.8, 0.6, 0.5, 1, 0.8, 0.9], air: [1.2, 0.5, 1, 0.5, 0.8, 0.6], ele: [1.1, 1, 0.6, 0.4, 1], ind: [1.3, 1.3, 1.3, 1.2, 1.1, 1.1, 1, 1] };
  // Doktrinwahl der KI je Land (sonst nach Zufall, aber fest pro Land)
  D.AIDOC = {
    land: { GER: 'mw1', SOV: 'ds1', FRA: 'fp1', ENG: 'fp1', USA: 'fp1', ITA: 'fp1', JAP: 'mm1', CHI: 'mm1', POL: 'mw1', FIN: 'ds1' },
    air: { GER: 'cas1', SOV: 'cas1', ENG: 'sd1', USA: 'sd1', JAP: 'ad1', ITA: 'ad1', FRA: 'ad1' },
    sea: { GER: 'tk1', SOV: 'tk1', ENG: 'nd1', USA: 'bs1', JAP: 'bs1', ITA: 'nd1', FRA: 'nd1' },
    ind: { GER: 'konz1', USA: 'konz1', JAP: 'konz1', ITA: 'konz1', ENG: 'vert1', SOV: 'vert1', FRA: 'vert1', CHI: 'vert1' },
  };
})();
