/* Hearts of Copper – Forschung */
(function () {
  'use strict';
  const H = (window.HOC = window.HOC || {});
  const D = (H.D = H.D || {});

  D.TECHCAT = { inf: 'Infanterie', art: 'Artillerie', pz: 'Panzer', air: 'Luftwaffe', nav: 'Marine', ind: 'Industrie', ele: 'Elektronik', doc: 'Doktrinen' };
  const T = {};
  // id, Kategorie, Name, Jahr, Kosten (Forschungstage), Voraussetzungen, Effekte, Beschreibung, Exklusivgruppe
  const t = (id, cat, n, y, cost, req, m, d, ex) => { T[id] = { id, cat, n, y, cost, req: req || [], m: m || {}, d: d || '', ex: ex || null }; };

  // ---- Infanterie ----
  t('inf1', 'inf', 'Infanteriewaffen I', 1934, 100, [], {}, 'Repetiergewehre und Standardausrüstung.');
  t('inf2', 'inf', 'Infanteriewaffen II', 1938, 150, ['inf1'], { infAtk: 0.1, infDef: 0.1 }, 'Infanterie: Angriff und Verteidigung +10 %');
  t('inf3', 'inf', 'Infanteriewaffen III', 1940, 170, ['inf2'], { infAtk: 0.1, infDef: 0.1 }, 'Infanterie: Angriff und Verteidigung +10 %');
  t('inf4', 'inf', 'Sturmgewehre', 1943, 200, ['inf3'], { infAtk: 0.15, infDef: 0.1 }, 'Infanterie: Angriff +15 %, Verteidigung +10 %');
  t('sup1', 'inf', 'Maschinengewehre', 1936, 120, ['inf1'], { infDef: 0.08 }, 'Infanterie: Verteidigung +8 %');
  t('sup2', 'inf', 'Granatwerfer', 1938, 140, ['sup1'], { infAtk: 0.06, brk: 0.1 }, 'Infanterie: Angriff +6 %, Durchbruch +10 %');
  t('sup3', 'inf', 'Panzerfäuste', 1942, 170, ['sup2'], { infAp: 26 }, 'Infanterie kann Panzerung durchschlagen');
  t('mot', 'inf', 'Motorisierung', 1936, 130, ['inf1'], {}, 'Schaltet motorisierte Infanterie und Lastwagen frei');
  t('mech', 'inf', 'Schützenpanzer', 1940, 180, ['mot'], { motAtk: 0.15 }, 'Motorisierte Infanterie +15 %');
  t('geb', 'inf', 'Gebirgstruppen', 1936, 110, ['inf1'], {}, 'Schaltet Gebirgsjäger frei');
  t('pio1', 'inf', 'Pioniere', 1936, 110, ['inf1'], { entrench: 0.25 }, 'Eingraben +25 %');
  t('pio2', 'inf', 'Sturmpioniere', 1940, 150, ['pio1'], { entrench: 0.25, fortAtk: 0.3 }, 'Eingraben +25 %, Festungen behindern Angriffe 30 % weniger');
  t('log1', 'inf', 'Feldnachschub', 1937, 130, ['inf1'], { supplyUse: -0.1, orgRegen: 0.1 }, 'Nachschubbedarf −10 %, Erholung +10 %');
  t('log2', 'inf', 'Motorisierter Nachschub', 1940, 160, ['log1', 'mot'], { supplyUse: -0.1, reinforce: 0.2 }, 'Nachschubbedarf −10 %, Auffrischung +20 %');
  t('med', 'inf', 'Feldlazarette', 1938, 130, ['inf1'], { casualty: -0.15 }, 'Verluste an Soldaten −15 %');

  // ---- Artillerie ----
  t('art1', 'art', 'Feldartillerie I', 1934, 100, [], {}, 'Standardgeschütze.');
  t('art2', 'art', 'Feldartillerie II', 1938, 150, ['art1'], { artAtk: 0.12 }, 'Artillerie +12 %');
  t('art3', 'art', 'Feldartillerie III', 1940, 170, ['art2'], { artAtk: 0.12 }, 'Artillerie +12 %');
  t('art4', 'art', 'Raketenwerfer', 1943, 200, ['art3'], { artAtk: 0.15 }, 'Artillerie +15 %');
  t('pak1', 'art', 'Panzerabwehr I', 1936, 110, ['art1'], {}, 'Schaltet Panzerabwehr-Bataillone frei');
  t('pak2', 'art', 'Panzerabwehr II', 1939, 150, ['pak1'], { pakAtk: 0.3 }, 'Panzerabwehr +30 %');
  t('pak3', 'art', 'Panzerabwehr III', 1942, 180, ['pak2'], { pakAtk: 0.3 }, 'Panzerabwehr +30 %');
  t('flak1', 'art', 'Flugabwehr I', 1936, 110, ['art1'], { aaDef: 0.1 }, 'Schaltet Flak-Bataillone frei, Bombenschäden −10 %');
  t('flak2', 'art', 'Flugabwehr II', 1939, 150, ['flak1'], { aaDef: 0.15 }, 'Bombenschäden −15 %');
  t('flak3', 'art', 'Flugabwehr III', 1942, 180, ['flak2'], { aaDef: 0.2 }, 'Bombenschäden −20 %');

  // ---- Panzer ----
  t('pz1', 'pz', 'Leichte Panzer', 1934, 130, [], {}, 'Schaltet Panzer und Panzer-Bataillone frei');
  t('pzr', 'pz', 'Panzerfunk', 1938, 130, ['pz1'], { pzBrk: 0.1, pzAtk: 0.05 }, 'Panzer: Durchbruch +10 %, Angriff +5 %');
  t('pz2', 'pz', 'Mittlere Panzer', 1939, 180, ['pz1'], { pzAtk: 0.25, pzArm: 0.6, pzBrk: 0.15 }, 'Panzer: Angriff +25 %, Panzerung +60 %');
  t('pz3', 'pz', 'Verbesserte mittlere Panzer', 1941, 200, ['pz2'], { pzAtk: 0.2, pzArm: 0.4 }, 'Panzer: Angriff +20 %, Panzerung +40 %');
  t('pz4', 'pz', 'Schwere Panzer', 1942, 220, ['pz3'], { pzAtk: 0.15, pzArm: 0.8, pzBrk: 0.1 }, 'Panzer: Angriff +15 %, Panzerung +80 %');
  t('pz5', 'pz', 'Moderne Kampfpanzer', 1945, 260, ['pz4'], { pzAtk: 0.25, pzArm: 0.5 }, 'Panzer: Angriff +25 %, Panzerung +50 %');
  t('stug', 'pz', 'Sturmgeschütze', 1940, 160, ['pz1', 'art2'], { infAtk: 0.05, artAtk: 0.05 }, 'Infanterie und Artillerie +5 %');

  // ---- Luftwaffe ----
  t('ftr1', 'air', 'Jagdflugzeuge I', 1933, 100, [], {}, 'Doppeldecker und frühe Eindecker.');
  t('ftr2', 'air', 'Jagdflugzeuge II', 1937, 170, ['ftr1'], { airAtk: 0.2 }, 'Jäger +20 %');
  t('ftr3', 'air', 'Jagdflugzeuge III', 1940, 190, ['ftr2'], { airAtk: 0.2 }, 'Jäger +20 %');
  t('ftr4', 'air', 'Jagdflugzeuge IV', 1943, 220, ['ftr3'], { airAtk: 0.2 }, 'Jäger +20 %');
  t('jet', 'air', 'Düsenjäger', 1945, 280, ['ftr4'], { airAtk: 0.35 }, 'Jäger +35 %');
  t('bmr1', 'air', 'Kampfbomber I', 1933, 100, [], {}, 'Leichte Bomber zur Unterstützung des Heeres.');
  t('bmr2', 'air', 'Sturzkampfbomber', 1937, 170, ['bmr1'], { casDmg: 0.25 }, 'Luftnahunterstützung +25 %');
  t('bmr3', 'air', 'Schlachtflugzeuge', 1941, 190, ['bmr2'], { casDmg: 0.25 }, 'Luftnahunterstützung +25 %');
  t('navair', 'air', 'Marineflieger', 1938, 150, ['bmr1'], { navStrike: 0.4 }, 'Bomber greifen feindliche Schiffe wirksamer an');
  t('strat1', 'air', 'Strategische Bomber I', 1936, 160, ['bmr1'], {}, 'Schaltet Fernbomber frei');
  t('strat2', 'air', 'Strategische Bomber II', 1940, 200, ['strat1'], { stratDmg: 0.3 }, 'Bombenschäden an Industrie +30 %');
  t('strat3', 'air', 'Strategische Bomber III', 1943, 230, ['strat2'], { stratDmg: 0.3 }, 'Bombenschäden an Industrie +30 %');

  // ---- Marine ----
  t('nav1', 'nav', 'Schiffbau I', 1930, 100, [], {}, 'Kriegsschiffe der Zwischenkriegszeit.');
  t('dd2', 'nav', 'Moderne Zerstörer', 1938, 150, ['nav1'], { asw: 0.25, navAtk: 0.03 }, 'U-Boot-Abwehr +25 %');
  t('ca2', 'nav', 'Moderne Kreuzer', 1938, 160, ['nav1'], { navAtk: 0.06 }, 'Seekampf +6 %');
  t('bb2', 'nav', 'Schnelle Schlachtschiffe', 1939, 190, ['ca2'], { navAtk: 0.08, navDef: 0.1 }, 'Seekampf +8 %, Schiffe halten 10 % mehr aus');
  t('cv1', 'nav', 'Flugzeugträger', 1936, 170, ['nav1'], {}, 'Schaltet Flugzeugträger frei');
  t('cv2', 'nav', 'Flottenträger', 1940, 200, ['cv1'], { carrierAir: 0.3 }, 'Trägerflugzeuge +30 %');
  t('ss2', 'nav', 'Hochseeboote', 1938, 150, ['nav1'], { subAtk: 0.25 }, 'U-Boote +25 %');
  t('ss3', 'nav', 'Elektroboote', 1943, 200, ['ss2'], { subAtk: 0.3 }, 'U-Boote +30 %');
  t('sonar', 'nav', 'Sonar', 1939, 160, ['dd2'], { asw: 0.3 }, 'U-Boot-Abwehr +30 %');
  t('conv', 'nav', 'Geleitzüge', 1939, 140, ['nav1'], { convoyDef: 0.3 }, 'Blockaden wirken 30 % schwächer');
  t('land1', 'nav', 'Landungsboote', 1940, 150, ['nav1'], { invasion: 0.25 }, 'Malus bei Landungen −25 %');
  t('land2', 'nav', 'Amphibische Operationen', 1943, 180, ['land1'], { invasion: 0.25 }, 'Malus bei Landungen −25 %');

  // ---- Industrie ----
  const R = ['I', 'II', 'III', 'IV', 'V'];
  [1936, 1937, 1939, 1941, 1943].forEach((y, i) => {
    t('tools' + (i + 1), 'ind', 'Werkzeugmaschinen ' + R[i], y, 120 + i * 20, i ? ['tools' + i] : [], { prodCap: 0.1, prodOut: 0.02 }, 'Fertigungseffizienz +10 %');
    t('con' + (i + 1), 'ind', 'Bautechnik ' + R[i], y, 120 + i * 20, i ? ['con' + i] : [], { conSpeed: 0.1 }, 'Baugeschwindigkeit +10 %');
  });
  [1937, 1939, 1942].forEach((y, i) => t('out' + (i + 1), 'ind', 'Fließbandfertigung ' + R[i], y, 150 + i * 25, i ? ['out' + i] : ['tools1'], { prodOut: 0.07 }, 'Rüstungsausstoß +7 %'));
  [1936, 1938, 1941].forEach((y, i) => t('res' + (i + 1), 'ind', 'Rohstoffförderung ' + R[i], y, 130 + i * 25, i ? ['res' + i] : [], { resOut: 0.1 }, 'Rohstoffe +10 %'));
  [1936, 1939, 1942].forEach((y, i) => t('synth' + (i + 1), 'ind', ['Kohleverflüssigung', 'Synthetischer Gummi', 'Großhydrierwerke'][i], y, 160 + i * 20, i ? ['synth' + i] : [], { synth: 1 }, i ? 'Synthetikwerke liefern mehr Öl und Gummi' : 'Schaltet Synthetikwerke frei (Öl und Gummi)'));
  [1937, 1940, 1942].forEach((y, i) => t('plan' + (i + 1), 'ind', 'Industrieplanung ' + R[i], y, 150 + i * 25, i ? ['plan' + i] : ['con1'], { bldSlots: 1 }, '+1 Bauplatz für Fabriken in jeder Provinz'));

  // ---- Elektronik ----
  t('comp1', 'ele', 'Rechenmaschinen', 1936, 140, [], { research: 0.05 }, 'Forschung +5 %');
  t('comp2', 'ele', 'Verbesserte Rechenmaschinen', 1938, 170, ['comp1'], { research: 0.05 }, 'Forschung +5 %');
  t('comp3', 'ele', 'Elektronenrechner', 1941, 210, ['comp2'], { research: 0.07 }, 'Forschung +7 %');
  t('radar1', 'ele', 'Funkmesstechnik', 1938, 150, [], { aaDef: 0.1, airAtk: 0.05 }, 'Bombenschäden −10 %, Jäger +5 %');
  t('radar2', 'ele', 'Zentimeterwellen-Radar', 1941, 190, ['radar1'], { aaDef: 0.1, airAtk: 0.1, asw: 0.2 }, 'Jäger +10 %, U-Boot-Abwehr +20 %');
  t('enc1', 'ele', 'Funkaufklärung', 1938, 150, [], { atk: 0.03, navAtk: 0.03 }, 'Heer und Marine +3 %');
  t('enc2', 'ele', 'Entzifferung', 1941, 190, ['enc1'], { atk: 0.04, navAtk: 0.05, asw: 0.15 }, 'Heer +4 %, Marine +5 %');
  t('rocket', 'ele', 'Raketentechnik', 1942, 200, ['comp2'], { stratDmg: 0.15 }, 'Bombenschäden an Industrie +15 %');
  t('atom1', 'ele', 'Kernphysik', 1940, 250, ['comp2'], {}, 'Erste Schritte zur Kernspaltung.');
  t('atom2', 'ele', 'Kernreaktor', 1942, 300, ['atom1'], {}, 'Kontrollierte Kettenreaktion.');
  t('atom3', 'ele', 'Atombombe', 1944, 400, ['atom2'], {}, 'Das Land baut alle 150 Tage eine Atombombe.');

  // ---- Doktrinen (je Gruppe nur ein Weg) ----
  t('mw1', 'doc', 'Bewegungskrieg I', 1936, 150, [], { speed: 0.1, pzBrk: 0.1 }, 'Tempo +10 %, Panzer-Durchbruch +10 %', 'land');
  t('mw2', 'doc', 'Bewegungskrieg II', 1939, 180, ['mw1'], { pzAtk: 0.1, orgRegen: 0.15 }, 'Panzer +10 %, Erholung +15 %');
  t('mw3', 'doc', 'Bewegungskrieg III', 1941, 210, ['mw2'], { org: 0.1, speed: 0.05, atk: 0.05 }, 'Organisation +10 %, Angriff +5 %');
  t('fp1', 'doc', 'Feuerwalze I', 1936, 150, [], { artAtk: 0.1 }, 'Artillerie +10 %', 'land');
  t('fp2', 'doc', 'Feuerwalze II', 1939, 180, ['fp1'], { infAtk: 0.08, artAtk: 0.1 }, 'Infanterie +8 %, Artillerie +10 %');
  t('fp3', 'doc', 'Feuerwalze III', 1941, 210, ['fp2'], { atk: 0.07, def: 0.05 }, 'Angriff +7 %, Verteidigung +5 %');
  t('ds1', 'doc', 'Tiefe Operation I', 1936, 150, [], { supplyUse: -0.1, reinforce: 0.2 }, 'Nachschubbedarf −10 %, Auffrischung +20 %', 'land');
  t('ds2', 'doc', 'Tiefe Operation II', 1939, 180, ['ds1'], { org: 0.08, orgRegen: 0.1 }, 'Organisation +8 %, Erholung +10 %');
  t('ds3', 'doc', 'Tiefe Operation III', 1941, 210, ['ds2'], { atk: 0.05, def: 0.08, entrench: 0.2 }, 'Angriff +5 %, Verteidigung +8 %');
  t('mm1', 'doc', 'Volksheer I', 1936, 150, [], { mpFactor: 0.1, trainSpeed: 0.2 }, 'Wehrfähige +10 %, Ausbildung +20 %', 'land');
  t('mm2', 'doc', 'Volksheer II', 1939, 180, ['mm1'], { infDef: 0.1, mpFactor: 0.1 }, 'Infanterie-Verteidigung +10 %, Wehrfähige +10 %');
  t('mm3', 'doc', 'Volksheer III', 1941, 210, ['mm2'], { org: 0.1, coreDef: 0.1 }, 'Organisation +10 %, Verteidigung im Kernland +10 %');
  t('ad1', 'doc', 'Luftkriegsdoktrin I', 1936, 140, [], { airAtk: 0.1 }, 'Jäger +10 %');
  t('ad2', 'doc', 'Luftkriegsdoktrin II', 1939, 170, ['ad1'], { casDmg: 0.15, airAtk: 0.05 }, 'Luftnahunterstützung +15 %');
  t('ad3', 'doc', 'Luftkriegsdoktrin III', 1942, 200, ['ad2'], { stratDmg: 0.2, airAtk: 0.1 }, 'Bombenschäden +20 %, Jäger +10 %');
  t('nd1', 'doc', 'Seekriegsdoktrin I', 1936, 140, [], { navAtk: 0.08 }, 'Seekampf +8 %');
  t('nd2', 'doc', 'Seekriegsdoktrin II', 1939, 170, ['nd1'], { subAtk: 0.15, navAtk: 0.05 }, 'U-Boote +15 %, Seekampf +5 %');
  t('nd3', 'doc', 'Seekriegsdoktrin III', 1942, 200, ['nd2'], { navAtk: 0.1, convoyDef: 0.2 }, 'Seekampf +10 %');

  D.TECH = T;
  D.TECHK = Object.keys(T);

  // Starttechnologien nach Entwicklungsstand
  D.TECHSTART = [
    ['inf1', 'art1', 'nav1'],
    ['inf1', 'art1', 'nav1', 'sup1', 'ftr1', 'bmr1'],
    ['inf1', 'art1', 'nav1', 'sup1', 'ftr1', 'bmr1', 'mot', 'geb', 'pak1', 'flak1', 'tools1', 'con1'],
    ['inf1', 'art1', 'nav1', 'sup1', 'ftr1', 'bmr1', 'mot', 'geb', 'pak1', 'flak1', 'tools1', 'con1', 'pz1', 'res1', 'pio1'],
  ];
  D.TECHEXTRA = { GER: ['synth1'], ENG: ['cv1', 'strat1'], USA: ['cv1', 'strat1'], JAP: ['cv1', 'land1'], FRA: ['cv1'], SOV: ['strat1'], CZE: ['pz1'], POL: [], ITA: [] };
  // Forschungsvorlieben der KI (Gewicht je Kategorie)
  D.AIRESEARCH = { ind: 3, inf: 2.2, art: 1.5, pz: 1.5, air: 1.6, ele: 1.2, doc: 1.6, nav: 0.8 };
})();
