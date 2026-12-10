/* Hearts of Copper – Grunddefinitionen (Ressourcen, Gelände, Ausrüstung, Gesetze …) */
(function () {
  'use strict';
  const H = (window.HOC = window.HOC || {});
  const D = (H.D = H.D || {});

  D.IDEO = {
    dem: { n: 'Demokratie', a: 'demokratisch', c: '#4a86c8' },
    fas: { n: 'Faschismus', a: 'faschistisch', c: '#7a6a58' },
    com: { n: 'Kommunismus', a: 'kommunistisch', c: '#c0392b' },
    neu: { n: 'Autoritär', a: 'autoritär', c: '#8f949c' },
  };

  D.RES = {
    steel: { n: 'Stahl', c: '#a9b6c4' },
    alu: { n: 'Aluminium', c: '#d8dde2' },
    rubber: { n: 'Gummi', c: '#5d6b58' },
    tung: { n: 'Wolfram & Chrom', s: 'Wolfram', c: '#c9a24a' },
    oil: { n: 'Öl', c: '#3b3b46' },
  };
  D.RESK = ['steel', 'alu', 'rubber', 'tung', 'oil'];

  // mv: Bewegungsfaktor, atk: Angriffsmalus, sup: Versorgungsfaktor, col: Kartentönung
  D.TERR = {
    p: { n: 'Ebene', mv: 1.0, atk: 0, sup: 1, col: [0, 0] },
    f: { n: 'Wald', mv: 0.7, atk: -0.2, sup: 0.9, col: [-0.07, 0] },
    h: { n: 'Hügel', mv: 0.7, atk: -0.25, sup: 0.9, col: [-0.04, 0] },
    m: { n: 'Gebirge', mv: 0.45, atk: -0.45, sup: 0.7, col: [-0.13, 0] },
    d: { n: 'Wüste', mv: 0.8, atk: -0.05, sup: 0.55, col: [0.07, 0.06] },
    j: { n: 'Dschungel', mv: 0.5, atk: -0.35, sup: 0.6, col: [-0.1, 0] },
    s: { n: 'Sumpf', mv: 0.5, atk: -0.35, sup: 0.7, col: [-0.06, 0] },
    u: { n: 'Großstadt', mv: 0.9, atk: -0.3, sup: 1.2, col: [0, 0] },
  };

  // Ausrüstung: cost = Industriekapazität je Stück, res = Rohstoffe je zugewiesener Fabrik
  D.EQ = {
    inf: { n: 'Infanterieausrüstung', s: 'Gewehre', cost: 0.5, res: { steel: 1 } },
    art: { n: 'Geschütze', s: 'Geschütze', cost: 3.5, res: { steel: 1, tung: 1 } },
    truck: { n: 'Lastwagen', s: 'LKW', cost: 2.5, res: { steel: 1, rubber: 1 }, tech: 'mot' },
    tank: { n: 'Panzer', s: 'Panzer', cost: 9, res: { steel: 2, tung: 1 }, tech: 'pz1' },
    fighter: { n: 'Jagdflugzeuge', s: 'Jäger', cost: 22, res: { alu: 2, rubber: 1 }, air: 1 },
    bomber: { n: 'Kampfbomber', s: 'Bomber', cost: 28, res: { alu: 2, rubber: 1 }, air: 1 },
    strat: { n: 'Strategische Bomber', s: 'Fernbomber', cost: 55, res: { alu: 3, rubber: 2 }, air: 1, tech: 'strat1' },
  };
  D.EQK = Object.keys(D.EQ);

  // Bataillone. sa/ha: Angriff gegen weiche/harte Ziele, df: Verteidigung, bk: Durchbruch,
  // hp, org, w: Frontbreite, hard: Härte, ap: Durchschlag, arm: Panzerung, spd km/h, sup: Versorgungsbedarf, fuel
  D.BN = {
    inf: { n: 'Infanterie', sa: 6, ha: 1, df: 22, bk: 7, hp: 25, org: 60, men: 1000, eq: { inf: 100 }, w: 2, hard: 0, ap: 4, arm: 0, spd: 4, sup: 0.07, fuel: 0, cls: 'inf' },
    geb: { n: 'Gebirgsjäger', sa: 6.5, ha: 1, df: 23, bk: 8, hp: 25, org: 65, men: 1000, eq: { inf: 110 }, w: 2, hard: 0, ap: 4, arm: 0, spd: 4, sup: 0.07, fuel: 0, cls: 'inf', tech: 'geb', mtn: 1 },
    art: { n: 'Artillerie', sa: 26, ha: 2, df: 10, bk: 6, hp: 0.6, org: 0, men: 500, eq: { art: 36 }, w: 3, hard: 0, ap: 5, arm: 0, spd: 4, sup: 0.2, fuel: 0, cls: 'art' },
    pak: { n: 'Panzerabwehr', sa: 4, ha: 20, df: 6, bk: 2, hp: 0.6, org: 0, men: 500, eq: { art: 30 }, w: 1, hard: 0, ap: 55, arm: 0, spd: 4, sup: 0.1, fuel: 0, cls: 'art', tech: 'pak1' },
    flak: { n: 'Flak', sa: 4, ha: 8, df: 4, bk: 1, hp: 0.6, org: 0, men: 500, eq: { art: 30 }, w: 1, hard: 0, ap: 30, arm: 0, spd: 4, sup: 0.1, fuel: 0, cls: 'art', tech: 'flak1', aa: 1 },
    mot: { n: 'Motorisierte Infanterie', sa: 6, ha: 1.2, df: 22, bk: 9, hp: 25, org: 60, men: 1200, eq: { inf: 100, truck: 35 }, w: 2, hard: 0.1, ap: 4, arm: 0, spd: 12, sup: 0.11, fuel: 0.3, cls: 'mot', tech: 'mot' },
    pz: { n: 'Panzer', sa: 16, ha: 10, df: 5, bk: 30, hp: 2, org: 10, men: 500, eq: { tank: 50 }, w: 2, hard: 0.9, ap: 30, arm: 30, spd: 9, sup: 0.2, fuel: 1, cls: 'pz', tech: 'pz1' },
  };
  D.BNK = Object.keys(D.BN);
  D.MAXBN = 12;

  // Standardvorlagen
  D.TPL = {
    inf: { n: 'Infanterie-Division', b: { inf: 8, art: 1 }, ic: 'inf' },
    mil: { n: 'Miliz-Division', b: { inf: 5 }, ic: 'inf' },
    gar: { n: 'Garnisons-Division', b: { inf: 4 }, ic: 'inf' },
    geb: { n: 'Gebirgs-Division', b: { geb: 7, art: 1 }, ic: 'geb' },
    mot: { n: 'Motorisierte Division', b: { mot: 7, art: 1 }, ic: 'mot' },
    pz: { n: 'Panzer-Division', b: { pz: 5, mot: 4 }, ic: 'pz' },
    lpz: { n: 'Leichte Panzer-Division', b: { pz: 3, mot: 3, inf: 2 }, ic: 'pz' },
  };

  // Schiffe: cost = Werftkapazität, hp, atk (Geschütze), torp, asw, air (Flugzeuge), sub
  D.SHIP = {
    dd: { n: 'Zerstörer', s: 'ZS', cost: 800, hp: 40, atk: 9, torp: 9, asw: 9, mp: 300, fuel: 0.15, val: 1, res: { steel: 1 }, spd: 1.2 },
    ca: { n: 'Kreuzer', s: 'KR', cost: 2400, hp: 120, atk: 34, torp: 4, asw: 2, mp: 800, fuel: 0.4, val: 3, res: { steel: 2 }, spd: 1.1 },
    bb: { n: 'Schlachtschiff', s: 'SS', cost: 7000, hp: 400, atk: 115, torp: 0, asw: 0, mp: 1500, fuel: 1, val: 9, res: { steel: 3, tung: 1 }, spd: 0.9 },
    cv: { n: 'Flugzeugträger', s: 'FT', cost: 7500, hp: 240, atk: 12, torp: 0, asw: 4, air: 90, mp: 1800, fuel: 1, val: 10, res: { steel: 3, tung: 1 }, tech: 'cv1', spd: 1.0 },
    ss: { n: 'U-Boot', s: 'UB', cost: 550, hp: 22, atk: 2, torp: 20, asw: 0, sub: 1, mp: 60, fuel: 0.08, val: 1, res: { steel: 1 }, spd: 0.8 },
  };
  D.SHIPK = ['bb', 'cv', 'ca', 'dd', 'ss'];

  // Gebäude
  D.BLD = {
    civ: { n: 'Zivilfabrik', cost: 9000, slot: 1, d: 'Baut Gebäude und sichert den Konsum.' },
    mil: { n: 'Rüstungsfabrik', cost: 6000, slot: 1, d: 'Produziert Ausrüstung für Heer und Luftwaffe.' },
    dock: { n: 'Werft', cost: 5400, slot: 1, coastal: 1, d: 'Baut Kriegsschiffe.' },
    ref: { n: 'Synthetikwerk', cost: 8000, slot: 1, tech: 'synth1', max: 3, d: 'Erzeugt synthetisches Öl und Gummi.' },
    infra: { n: 'Infrastruktur', cost: 2500, max: 5, d: 'Schnellere Bewegung, mehr Nachschub, schnellerer Bau.' },
    fort: { n: 'Festung', cost: 1500, max: 5, d: 'Jede Stufe erschwert Angriffe um 12 %.' },
    air: { n: 'Flugplatz', cost: 1500, max: 5, d: 'Basis für 200 Flugzeuge je Stufe.' },
    port: { n: 'Hafen', cost: 2500, max: 3, coastal: 1, d: 'Erlaubt Einschiffung, Flottenbasis und Nachschub über See.' },
    hub: { n: 'Versorgungszentrum', cost: 4000, max: 1, d: 'Versorgt das Umland wie die Hauptstadt, solange eigenes Gebiet es mit der Hauptstadt oder einem Hafen verbindet.' },
    aa: { n: 'Flakstellung', cost: 1500, max: 3, d: 'Mindert Bombenschäden.' },
  };
  D.BLDK = Object.keys(D.BLD);

  // ---- Gesetze ----
  const fasCom = (c) => c.ideo === 'fas' || c.ideo === 'com';
  D.LAWS = {
    con: {
      n: 'Wehrpflicht',
      o: [
        { n: 'Nur Freiwillige', mp: 0.015, m: {}, d: '1,5 % der Bevölkerung wehrfähig' },
        { n: 'Begrenzte Wehrpflicht', mp: 0.025, m: {}, d: '2,5 % wehrfähig', req: (c, G, w) => w || G.tension >= 10 || fasCom(c), rt: 'Weltspannung ≥ 10 % oder Krieg' },
        { n: 'Allgemeine Wehrpflicht', mp: 0.05, m: {}, d: '5 % wehrfähig', req: (c, G, w) => w || G.tension >= (fasCom(c) ? 20 : 40), rt: 'Krieg oder hohe Weltspannung' },
        { n: 'Dienstpflicht', mp: 0.1, m: { prodOut: -0.05, conSpeed: -0.05 }, d: '10 % wehrfähig, Wirtschaft leidet', req: (c, G, w) => w && c.ws >= 0.45, rt: 'Im Krieg, Kriegsunterstützung ≥ 45 %' },
        { n: 'Totale Mobilisierung', mp: 0.18, m: { prodOut: -0.12, conSpeed: -0.12 }, d: '18 % wehrfähig, Wirtschaft leidet stark', req: (c, G, w) => w && c.ws >= 0.65, rt: 'Im Krieg, Kriegsunterstützung ≥ 65 %' },
      ],
    },
    eco: {
      n: 'Wirtschaft',
      o: [
        { n: 'Zivilwirtschaft', cg: 0.35, m: { conMil: -0.3 }, d: '35 % Konsumgüter, Rüstungsbau −30 %' },
        { n: 'Frühe Mobilisierung', cg: 0.3, m: { conMil: -0.1 }, d: '30 % Konsumgüter', req: (c, G, w) => w || G.tension >= 5 || fasCom(c), rt: 'Weltspannung ≥ 5 %' },
        { n: 'Teilmobilisierung', cg: 0.25, m: { conMil: 0.1 }, d: '25 % Konsumgüter, Rüstungsbau +10 %', req: (c, G, w) => w || G.tension >= (fasCom(c) ? 10 : 25), rt: 'Weltspannung ≥ 25 % oder Krieg' },
        { n: 'Kriegswirtschaft', cg: 0.2, m: { conMil: 0.2, prodOut: 0.05 }, d: '20 % Konsumgüter, Rüstung +5 %', req: (c, G, w) => w || G.tension >= (fasCom(c) ? 35 : 60), rt: 'Krieg oder sehr hohe Weltspannung' },
        { n: 'Totaler Krieg', cg: 0.1, m: { conMil: 0.3, prodOut: 0.1, mpFactor: -0.03 }, d: '10 % Konsumgüter, Rüstung +10 %', req: (c, G, w) => w && c.ws >= 0.5, rt: 'Im Krieg, Kriegsunterstützung ≥ 50 %' },
      ],
    },
    trade: {
      n: 'Handel',
      o: [
        { n: 'Freihandel', ex: 0.8, m: { research: 0.1, conSpeed: 0.15, prodOut: 0.05 }, d: '80 % der Rohstoffe für den Export; Forschung +10 %, Bau +15 %' },
        { n: 'Exportorientierung', ex: 0.5, m: { research: 0.05, conSpeed: 0.1, prodOut: 0.03 }, d: '50 % Export; Forschung +5 %, Bau +10 %' },
        { n: 'Begrenzte Exporte', ex: 0.25, m: { conSpeed: 0.05 }, d: '25 % Export; Bau +5 %' },
        { n: 'Autarkie', ex: 0, m: {}, d: 'Kein Export. Alle Rohstoffe bleiben im Land.' },
      ],
    },
  };
  D.LAWCOST = 150;

  // ---- Berater ----
  D.ADV = {
    pp: { slot: 'pol', n: 'Graue Eminenz', m: { ppGain: 0.15 }, d: 'Politische Macht +15 %' },
    prop: { slot: 'pol', n: 'Propagandaminister', m: { ws: 0.1, stab: 0.05 }, d: 'Kriegsunterstützung +10 %, Stabilität +5 %' },
    dip: { slot: 'pol', n: 'Chefdiplomat', m: { justify: -0.35, opinion: 15 }, d: 'Kriegsziele 35 % schneller, bessere Beziehungen' },
    dem: { slot: 'pol', n: 'Liberaler Reformer', m: { drift_dem: 0.08 }, d: 'Demokratie gewinnt täglich an Zustimmung' },
    fas: { slot: 'pol', n: 'Nationalistischer Agitator', m: { drift_fas: 0.08 }, d: 'Faschismus gewinnt täglich an Zustimmung' },
    com: { slot: 'pol', n: 'Revolutionärer Kader', m: { drift_com: 0.08 }, d: 'Kommunismus gewinnt täglich an Zustimmung' },
    con: { slot: 'ind', n: 'Baulöwe', m: { conSpeed: 0.1 }, d: 'Baugeschwindigkeit +10 %' },
    arms: { slot: 'ind', n: 'Rüstungsorganisator', m: { prodOut: 0.1 }, d: 'Rüstungsausstoß +10 %' },
    resx: { slot: 'ind', n: 'Rohstoffbeauftragter', m: { resOut: 0.12 }, d: 'Rohstoffförderung +12 %' },
    sci: { slot: 'ind', n: 'Forschungsdirektor', m: { research: 0.08 }, d: 'Forschung +8 %' },
    yard: { slot: 'ind', n: 'Werftdirektor', m: { dockOut: 0.15 }, d: 'Werftausstoß +15 %' },
    army: { slot: 'mil', n: 'Generalstabschef', m: { atk: 0.05, def: 0.05 }, d: 'Angriff und Verteidigung des Heeres +5 %' },
    drill: { slot: 'mil', n: 'Ausbildungsinspekteur', m: { orgRegen: 0.15, trainSpeed: 0.15 }, d: 'Schnellere Erholung und Ausbildung' },
    log: { slot: 'mil', n: 'Generalquartiermeister', m: { supplyUse: -0.15, reinforce: 0.2 }, d: 'Nachschubbedarf −15 %, Auffrischung +20 %' },
    airc: { slot: 'mil', n: 'Luftmarschall', m: { airAtk: 0.1, casDmg: 0.1 }, d: 'Luftwaffe +10 %' },
    navc: { slot: 'mil', n: 'Großadmiral', m: { navAtk: 0.1, subAtk: 0.1 }, d: 'Marine +10 %' },
  };
  D.ADVSLOT = { pol: 'Politik', ind: 'Wirtschaft', mil: 'Militär' };
  D.ADVCOST = 150;

  // ---- Nationale Eigenheiten (Geister) ----
  D.SPIRIT = {
    versailles: { n: 'Fesseln von Versailles', d: 'Die Heeresstärke ist vertraglich begrenzt – noch.', m: { trainSpeed: -0.15 } },
    revanche: { n: 'Revisionismus', d: 'Das Volk fordert die Rückkehr verlorener Gebiete.', m: { ws: 0.1, justify: -0.3 } },
    rearm: { n: 'Aufrüstung', d: 'Die Rüstungsindustrie arbeitet auf Hochtouren.', m: { conMil: 0.15, prodOut: 0.05 } },
    fourYear: { n: 'Vierjahresplan', d: 'Wirtschaft und Armee sollen in vier Jahren kriegsfähig sein.', m: { conSpeed: 0.08, resOut: 0.1 } },
    blitz: { n: 'Schule des Bewegungskriegs', d: 'Schnelle Verbände, straffe Führung.', m: { speed: 0.1, pzAtk: 0.1, orgRegen: 0.1, atk: 0.08 } },
    barbarossa: { n: 'Überraschungsangriff', d: 'Die ersten Monate eines Feldzugs laufen wie geplant.', m: { atk: 0.25, speed: 0.15, orgRegen: 0.2 }, days: 150 },
    totalwar: { n: 'Totaler Krieg', d: 'Alles für den Sieg.', m: { prodOut: 0.12, mpFactor: 0.1, stab: -0.05 } },
    purge: { n: 'Große Säuberung', d: 'Das Offizierskorps ist dezimiert und verunsichert.', m: { atk: -0.25, def: -0.2, orgRegen: -0.3, research: -0.05 } },
    fiveYear: { n: 'Fünfjahresplan', d: 'Schwerindustrie um jeden Preis.', m: { conSpeed: 0.12, consGoods: 0.03 } },
    patriotic: { n: 'Großer Vaterländischer Krieg', d: 'Das ganze Land kämpft ums Überleben.', m: { ws: 0.3, coreDef: 0.15, mpFactor: 0.25, capLimit: 0.15 } },
    vast: { n: 'Weite des Landes', d: 'Jeder Schritt ins Landesinnere kostet den Angreifer Kraft.', m: { coreDef: 0.12, capLimit: 0.1 } },
    shock: { n: 'Schock des Überfalls', d: 'Der Angriff kam überraschend – Führung und Truppe sind gelähmt.', m: { atk: -0.25, def: -0.12, orgRegen: -0.25 } },
    wintertough: { n: 'Russischer Winter', d: 'Wer hier kämpft, braucht Geduld und warme Stiefel.', m: { coreDef: 0.05 } },
    depression: { n: 'Große Depression', d: 'Massenarbeitslosigkeit lähmt die Wirtschaft.', m: { consGoods: 0.25, conSpeed: -0.2, stab: -0.1 } },
    isolation: { n: 'Isolationismus', d: 'Das Volk will mit den Händeln der alten Welt nichts zu tun haben.', m: { ws: -0.3, justify: 2 } },
    newdeal: { n: 'New Deal', d: 'Staatliche Großprojekte bringen das Land wieder in Arbeit.', m: { conCiv: 0.15, stab: 0.05 } },
    arsenal: { n: 'Arsenal der Demokratie', d: 'Fließbänder ohne Ende.', m: { prodOut: 0.2, prodCap: 0.1, dockOut: 0.2 } },
    giantawake: { n: 'Geweckter Riese', d: 'Ein Angriff hat die Nation geeint.', m: { ws: 0.5, mpFactor: 0.2, conMil: 0.3 } },
    empire: { n: 'Weltreich', d: 'Ein Imperium, in dem die Sonne nie untergeht – und das überall verteidigt werden will.', m: { navAtk: 0.05, resOut: 0.05 } },
    appease: { n: 'Beschwichtigungspolitik', d: 'Frieden um beinahe jeden Preis.', m: { ws: -0.15, conMil: -0.1 } },
    blitzspirit: { n: 'Durchhaltewille', d: 'Wir werden uns niemals ergeben.', m: { ws: 0.2, capLimit: 0.2, stab: 0.1 } },
    radar: { n: 'Radarkette', d: 'Feindliche Flugzeuge werden früh erkannt.', m: { airAtk: 0.15, aaDef: 0.2 } },
    maginot: { n: 'Maginot-Denken', d: 'Verteidigung ist alles – die Doktrin ist entsprechend unbeweglich.', m: { def: 0.05, speed: -0.05, atk: -0.15, orgRegen: -0.15 } },
    divided: { n: 'Zerrissene Republik', d: 'Regierungen kommen und gehen.', m: { ppGain: -0.2, stab: -0.1, ws: -0.1 } },
    popfront: { n: 'Volksfront', d: 'Sozialreformen einen die Linke.', m: { stab: 0.08, prodOut: -0.03 } },
    victoria: { n: 'Verstümmelter Sieg', d: 'Italien fühlt sich um die Früchte des letzten Krieges betrogen.', m: { ws: 0.1, justify: -0.25 } },
    autarchia: { n: 'Autarchia', d: 'Selbstversorgung als Staatsziel.', m: { resOut: 0.1, conSpeed: 0.05 } },
    romanemp: { n: 'Mare Nostrum', d: 'Das Mittelmeer gehört uns.', m: { navAtk: 0.1, invasion: 0.2 } },
    bushido: { n: 'Kriegerethos', d: 'Kapitulation ist keine Option.', m: { ws: 0.2, capLimit: 0.15, org: 0.05 } },
    zaibatsu: { n: 'Zaibatsu', d: 'Mächtige Konzerne treiben die Industrialisierung.', m: { conMil: 0.1, prodOut: 0.05 } },
    armynavy: { n: 'Rivalität von Heer und Marine', d: 'Zwei Teilstreitkräfte, zwei Kriege.', m: { ppGain: -0.1 } },
    coprosper: { n: 'Wohlstandssphäre', d: 'Asien den Asiaten – unter japanischer Führung.', m: { resOut: 0.15, justify: -0.4 } },
    warlords: { n: 'Zersplittertes Reich', d: 'Kriegsherren, Korruption und ein zerstrittenes Land.', m: { atk: -0.15, prodOut: -0.2, research: -0.2, ppGain: -0.1 } },
    united: { n: 'Einheitsfront', d: 'Gegen den gemeinsamen Feind schweigt der Bruderzwist.', m: { ws: 0.25, capLimit: 0.2, mpFactor: 0.2 } },
    guerilla: { n: 'Volkskrieg', d: 'Der Feind versinkt im Meer des Volkes.', m: { coreDef: 0.15, supplyUse: -0.1 } },
    neutral: { n: 'Bewaffnete Neutralität', d: 'Wir halten uns heraus – und sind bereit, uns zu wehren.', m: { coreDef: 0.2, ws: -0.1 } },
    sisu: { n: 'Sisu', d: 'Zäher Widerstandswille.', m: { coreDef: 0.25, org: 0.05 } },
    commonwealth: { n: 'Commonwealth', d: 'Treue zur Krone.', m: { ws: 0.1 } },
    colonial: { n: 'Kolonialverwaltung', d: 'Eine fremde Macht regiert das Land.', m: { mpFactor: -0.6, prodOut: -0.2, research: -0.2 } },
    civilwar: { n: 'Bürgerkrieg', d: 'Bruder kämpft gegen Bruder.', m: { ws: 0.3, capLimit: 0.2, conSpeed: -0.3 } },
    exhausted: { n: 'Kriegsmüdigkeit', d: 'Das Land ist ausgeblutet.', m: { stab: -0.1, ws: -0.1, conSpeed: -0.1 } },
    womenwork: { n: 'Frauen in der Rüstung', d: 'Die Heimatfront hält die Fabriken am Laufen.', m: { prodOut: 0.06, mpFactor: 0.05 } },
    occupiedAid: { n: 'Kriegsbeute', d: 'Erbeutete Bestände stärken die Wirtschaft.', m: { conSpeed: 0.05 } },
    lendlease: { n: 'Leih- und Pachtgesetz', d: 'Material für alle, die gegen die Aggressoren kämpfen.', m: { prodOut: 0.05 } },
    volkssturm: { n: 'Letztes Aufgebot', d: 'Alte und Junge werden bewaffnet.', m: { mpFactor: 0.3, coreDef: 0.1, trainSpeed: 0.3 } },
    monarchy: { n: 'Königstreue', d: 'Die Krone stiftet Zusammenhalt.', m: { stab: 0.08 } },
    kemal: { n: 'Kemalistische Reformen', d: 'Ein junger Staat modernisiert sich.', m: { conSpeed: 0.08, research: 0.05 } },
    oilwealth: { n: 'Ölreichtum', d: 'Schwarzes Gold füllt die Kassen.', m: { conSpeed: 0.1 } },
    mobilized: { n: 'Volk in Waffen', d: 'Jeder Bürger ist Soldat.', m: { mpFactor: 0.25, trainSpeed: 0.1 } },
    industrial: { n: 'Industrialisierung', d: 'Staatliche Investitionen in die Schwerindustrie.', m: { conSpeed: 0.1 } },
    armsexp: { n: 'Rüstungsexporte', d: 'Waffenschmieden von Weltruf.', m: { prodOut: 0.1 } },
    fortress: { n: 'Festungsgürtel', d: 'Die Grenzen sind stark befestigt.', m: { def: 0.08 } },
    // ---- Regierungswechsel und alternative Wege ----
    machtkampf: { n: 'Machtkampf', d: 'Die neue Regierung muss sich erst behaupten.', m: { stab: -0.1, ppGain: -0.15, ws: -0.05 } },
    preussen: { n: 'Preußische Tugenden', d: 'Pflicht, Gehorsam und Drill.', m: { org: 0.05, trainSpeed: 0.1, def: 0.04 } },
    rechtsstaat: { n: 'Rechtsstaat', d: 'Gewaltenteilung und freie Presse festigen die Republik.', m: { stab: 0.06, ppGain: 0.1 } },
    marktwirt: { n: 'Soziale Marktwirtschaft', d: 'Wettbewerb mit sozialem Ausgleich.', m: { conCiv: 0.1, prodCap: 0.05, consGoods: -0.02 } },
    raete: { n: 'Räteherrschaft', d: 'Arbeiterräte lenken die Betriebe.', m: { conMil: 0.1, ws: 0.05, research: -0.03 } },
    nep: { n: 'Neue Ökonomische Politik', d: 'Bauern und Kleinhändler dürfen wieder wirtschaften.', m: { conCiv: 0.1, stab: 0.05, consGoods: -0.03 } },
    permrev: { n: 'Permanente Revolution', d: 'Die Revolution darf an keiner Grenze haltmachen.', m: { ws: 0.1, mpFactor: 0.1, stab: -0.05 } },
    kingsparty: { n: 'Partei des Königs', d: 'Die Krone regiert wieder mit.', m: { ppGain: 0.1, stab: 0.04 } },
    firstam: { n: 'America First', d: 'Amerika zuerst – keine fremden Kriege.', m: { ws: -0.15, conCiv: 0.08, stab: 0.05 } },
    revnat: { n: 'Nationale Revolution', d: 'Arbeit, Familie, Vaterland.', m: { stab: 0.05, ppGain: 0.1, research: -0.03 } },
    commune: { n: 'Kommune', d: 'Die Arbeiter haben die Fabriken übernommen.', m: { ws: 0.1, conMil: 0.08, stab: -0.03 } },
    savoia: { n: 'Haus Savoyen', d: 'Der König hat den Duce entmachtet.', m: { stab: 0.05, ws: -0.05 } },
    habsburg: { n: 'Habsburgs Erbe', d: 'Die Doppeladler-Monarchie lebt auf.', m: { stab: 0.08, ppGain: 0.05 } },
    ironguard: { n: 'Legionärsbewegung', d: 'Die Eiserne Garde marschiert.', m: { ws: 0.1, stab: -0.05, mpFactor: 0.05 } },
    etatism: { n: 'Etatismus', d: 'Der Staat baut die Industrie auf.', m: { conCiv: 0.08, conMil: 0.05 } },
    folkhem: { n: 'Volksheim', d: 'Der schwedische Wohlfahrtsstaat.', m: { stab: 0.08, consGoods: -0.02 } },
    mannerheim: { n: 'Mannerheim-Linie', d: 'Bunker und Gräben auf der Karelischen Landenge.', m: { coreDef: 0.1, def: 0.03 } },
    anarch: { n: 'Libertäre Revolution', d: 'Milizen statt Kasernen, Kollektive statt Fabrikherren.', m: { ws: 0.1, prodOut: -0.05, mpFactor: 0.1 } },
    sanacja: { n: 'Sanacja', d: 'Die Erben Piłsudskis regieren mit fester Hand.', m: { stab: 0.05, ppGain: 0.05 } },
    homearmy: { n: 'Heimatarmee', d: 'Im Untergrund vorbereitet, jeder Wald ein Stützpunkt.', m: { coreDef: 0.12, supplyUse: -0.05 } },
    kemalist: { n: 'Sechs Pfeile', d: 'Republik, Nation, Volk, Staat, Laizismus, Reform.', m: { stab: 0.05, research: 0.03 } },
  };

  // ---- Entscheidungen (einmalige oder wiederholbare Aktionen für politische Macht) ----
  D.DECISION = {
    propaganda: { n: 'Kriegspropaganda', d: 'Kriegsunterstützung +8 %', cost: 50, cd: 180, fx: (c) => { c.ws = Math.min(1, c.ws + 0.08); } },
    works: { n: 'Arbeitsbeschaffung', d: 'Stabilität +6 %', cost: 60, cd: 180, fx: (c) => { c.stab = Math.min(1, c.stab + 0.06); } },
    women: { n: 'Frauen in die Rüstung', d: 'Dauerhaft: Rüstungsausstoß +6 %, Wehrfähige +5 %', cost: 80, once: 1, req: (c, G, w) => w && c.laws.eco >= 3, rt: 'Im Krieg, mindestens Kriegswirtschaft', fx: (c) => { H.Po.addSpirit(c, 'womenwork'); } },
    mobil: { n: 'Reservisten einberufen', d: 'Sofort 2 % der Bevölkerung zusätzlich wehrfähig (einmalig), Stabilität −5 %', cost: 75, once: 1, req: (c, G, w) => w, rt: 'Im Krieg', fx: (c) => { c.mpBonus = (c.mpBonus || 0) + c.popTotal * 0.02; c.stab = Math.max(0, c.stab - 0.05); } },
    scrap: { n: 'Schrottsammlung', d: 'Liefert sofort 400 Infanterieausrüstung und 20 Geschütze', cost: 40, cd: 240, req: (c, G, w) => w, rt: 'Im Krieg', fx: (c) => { c.stock.inf += 400; c.stock.art += 20; } },
    volk: { n: 'Letztes Aufgebot', d: 'Wehrfähige +30 %, Kernland-Verteidigung +10 %', cost: 60, once: 1, req: (c, G, w) => w && H.Dp.lostFrac(c.tag) > 0.15, rt: 'Im Krieg, Feind steht im Land', fx: (c) => { H.Po.addSpirit(c, 'volkssturm'); } },
    flipdem: { n: 'Freie Wahlen ausrufen', d: 'Die Demokraten übernehmen die Regierung', cost: 100, once: 0, req: (c) => c.ideo !== 'dem' && c.pop.dem >= 40 && c.pop.dem > c.pop[c.ideo], rt: 'Demokratie ≥ 40 % und stärkste Kraft', fx: (c) => { H.Po.setIdeology(c, 'dem'); } },
    flipfas: { n: 'Marsch auf die Hauptstadt', d: 'Die Faschisten übernehmen die Regierung', cost: 100, once: 0, req: (c) => c.ideo !== 'fas' && c.pop.fas >= 40 && c.pop.fas > c.pop[c.ideo], rt: 'Faschismus ≥ 40 % und stärkste Kraft', fx: (c) => { H.Po.setIdeology(c, 'fas'); } },
    flipcom: { n: 'Revolution ausrufen', d: 'Die Kommunisten übernehmen die Regierung', cost: 100, once: 0, req: (c) => c.ideo !== 'com' && c.pop.com >= 40 && c.pop.com > c.pop[c.ideo], rt: 'Kommunismus ≥ 40 % und stärkste Kraft', fx: (c) => { H.Po.setIdeology(c, 'com'); } },
  };

  // Generalsnamen (historische Befehlshaber der Großmächte; sonst generische Namen)
  D.GENERALS = {
    GER: ['von Rundstedt', 'Guderian', 'von Manstein', 'Rommel', 'von Bock', 'Model', 'Kesselring', 'von Kleist', 'Hoth', 'von Leeb'],
    SOV: ['Schukow', 'Konew', 'Rokossowski', 'Timoschenko', 'Wassilewski', 'Tschuikow', 'Watutin', 'Malinowski', 'Jerjomenko', 'Budjonny'],
    ENG: ['Montgomery', 'Alexander', 'Wavell', 'Auchinleck', 'Slim', 'Gort', 'O\'Connor', 'Brooke'],
    USA: ['Eisenhower', 'Patton', 'Bradley', 'MacArthur', 'Clark', 'Marshall', 'Stilwell', 'Hodges'],
    FRA: ['Gamelin', 'Weygand', 'de Lattre', 'Juin', 'Giraud', 'Leclerc', 'Georges', 'Huntziger'],
    ITA: ['Badoglio', 'Graziani', 'Messe', 'Bastico', 'Gariboldi', 'Roatta', 'Cavallero'],
    JAP: ['Yamashita', 'Terauchi', 'Homma', 'Hata', 'Imamura', 'Itagaki', 'Okamura', 'Umezu'],
    CHI: ['Chiang Kai-shek', 'Li Zongren', 'Bai Chongxi', 'Xue Yue', 'Chen Cheng', 'Sun Li-jen'],
    POL: ['Rydz-Śmigły', 'Anders', 'Sosabowski', 'Kutrzeba', 'Sikorski'],
    FIN: ['Mannerheim', 'Siilasvuo', 'Talvela', 'Heinrichs'],
    _: ['Weber', 'Novak', 'Lindqvist', 'Moreau', 'Ferrari', 'Kowalski', 'Petrov', 'Sanchez', 'Tanaka', 'Hansen', 'Jansen', 'Costa', 'Popescu', 'Horvat', 'Demir', 'Silva', 'Andersen', 'Keller', 'Santos', 'Ivanov'],
  };
  D.GENTRAIT = {
    off: { n: 'Angriffsspezialist', m: { atk: 0.1 } },
    def: { n: 'Verteidigungskünstler', m: { def: 0.1 } },
    pz: { n: 'Panzerführer', m: { pz: 0.15 } },
    log: { n: 'Organisator', m: { regen: 0.2 } },
    bold: { n: 'Draufgänger', m: { atk: 0.05, speed: 0.1 } },
    mtn: { n: 'Gebirgskämpfer', m: { terr: 0.15 } },
  };
})();
