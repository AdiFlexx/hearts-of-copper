/* Hearts of Copper – Ereignisse und historisches Drehbuch */
(function () {
  'use strict';
  const H = (window.HOC = window.HOC || {});
  const D = (H.D = H.D || {}), U = H.U;
  const C = (t) => H.G.C[t];
  const on = (t) => !!(C(t) && C(t).on), war = (a, b) => H.Dp.atWar(a, b), pid = (n) => H.M.byName[n], owns = (t, n) => H.G.P[pid(n)].o === t;
  const news = (t, k, tags) => H.W.news(t, k, tags);
  const E = (D.EVENT = {});
  const S = (D.SCRIPT = {});

  // ---------------- Deutschland ----------------
  E.rhineland = {
    t: 'Deutsche Truppen im Rheinland', d: 'Berlin hat den Vertrag von Locarno gebrochen und Soldaten in das entmilitarisierte Rheinland geschickt. Die Welt blickt auf Paris.',
    o: [{ t: 'Scharfer Protest', d: 'Wir belassen es bei Worten.', fx: () => H.Dp.addRel('FRA', 'GER', -10) },
      { t: 'Einmarschieren!', d: 'Frankreich erklärt dem Deutschen Reich den Krieg.', ai: -5, fx: () => { H.Po.goal(C('FRA'), 'GER'); H.Dp.declareWar('FRA', 'GER', { tension: 10 }); } }],
  };
  E.anschluss = {
    t: 'Berlin fordert den Anschluss', d: 'Deutsche Truppen stehen an der Grenze. Hitler verlangt die sofortige Vereinigung Österreichs mit dem Reich.',
    o: [{ t: 'Wir fügen uns', d: 'Österreich wird Teil des Deutschen Reiches.', ai: 10, fx: () => { H.Dp.annexPeaceful('AUS', 'GER', true); H.Dp.tension(6); news('Anschluss: Österreich wird Teil des Deutschen Reiches.', 'dip', ['GER', 'AUS']); H.Po.addStab(C('GER'), 0.05); } },
      { t: 'Niemals!', d: 'Deutschland erhält ein Kriegsziel gegen uns.', ai: 0, rnd: 6, fx: () => { H.Dp.addRel('AUS', 'GER', -40); H.AI.warPlan(C('GER'), ['AUS']); } }],
  };
  E.munich = {
    t: 'Die Sudetenkrise', d: 'Deutschland fordert das Sudetenland von der Tschechoslowakei. Stellen wir uns hinter Prag – oder erkaufen wir den Frieden?',
    o: [{ t: 'Frieden für unsere Zeit', d: 'Wir drängen Prag zum Nachgeben.', ai: 10, fx: () => H.Po.fire('CZE', 'munich_cze', { backed: false }) },
      { t: 'Wir stehen zu Prag', d: 'Garantie für die Tschechoslowakei. Das bedeutet womöglich Krieg.', ai: 0, rnd: 5, fx: (c) => { H.Dp.guarantee(c.tag, 'CZE'); if (on('FRA')) H.Dp.guarantee('FRA', 'CZE'); H.Po.removeSpirit(c, 'appease'); H.Po.fire('CZE', 'munich_cze', { backed: true }); } }],
  };
  E.munich_cze = {
    t: 'Das Diktat von München', d: (x) => (x.backed ? 'Die Westmächte stehen hinter uns. Geben wir das Sudetenland trotzdem preis?' : 'Die Westmächte haben uns fallen gelassen. Berlin verlangt das Sudetenland.'),
    o: [{ t: 'Wir treten das Sudetenland ab', d: 'Das Sudetenland und unsere Grenzfestungen fallen an Deutschland.', ai: (c, x) => (x.backed ? 0 : 10), fx: () => { for (const n of ['Sudetenland', 'Troppau', 'Znaim']) if (owns('CZE', n)) H.Dp.transfer(pid(n), 'GER', true); H.Dp.tension(5); H.Po.addStab(C('CZE'), -0.1); H.Po.removeSpirit(C('CZE'), 'fortress'); news('Münchner Abkommen: Das Sudetenland fällt an Deutschland.', 'dip', ['GER', 'CZE', 'ENG']); } },
      { t: 'Wir kämpfen', d: 'Deutschland erhält ein Kriegsziel gegen uns.', ai: (c, x) => (x.backed ? 10 : 0), rnd: 3, fx: () => H.AI.warPlan(C('GER'), ['CZE']) }],
  };
  S.endCzech = function () {
    const c = C('CZE'); if (!c || !c.on) return;
    for (const n of ['Prag', 'Brünn', 'Sudetenland', 'Troppau', 'Znaim']) if (owns('CZE', n)) H.Dp.transfer(pid(n), 'GER', false);
    if (!c.on) return;
    // Wiener Schiedsspruch und Karpatenukraine: der Süden der Slowakei und Ruthenien fallen an Ungarn
    if (on('HUN') && !war('HUN', 'CZE')) { let n = 0; for (const p of ['Neuhäusel', 'Losonz', 'Kaschau', 'Uschhorod']) if (owns('CZE', p)) { H.Dp.transfer(pid(p), 'HUN', true); n++; } if (n) news('Wiener Schiedsspruch: Die Südslowakei und die Karpatenukraine fallen an Ungarn.', 'dip', ['HUN', 'CZE']); }
    c.name = 'Slowakei'; c.leader = 'Jozef Tiso'; c.cap = pid('Pressburg'); c.guar = [];
    for (const t in H.G.C) H.G.C[t].guar = H.G.C[t].guar.filter((x) => x !== 'CZE');
    H.Dp.puppet('CZE', 'GER');
    H.Dp.tension(8);
    news('Deutsche Truppen besetzen Prag. Die Slowakei wird ein Vasall des Reiches.', 'dip', ['GER', 'CZE']);
    if (on('ENG')) H.Po.removeSpirit(C('ENG'), 'appease');
  };
  E.memel = {
    t: 'Ultimatum um Memel', d: 'Deutschland verlangt die Rückgabe des Memellandes.',
    o: [{ t: 'Abtreten', d: 'Memel fällt an Deutschland.', ai: 10, fx: () => { H.Dp.transfer(pid('Memel'), 'GER', true); H.Dp.tension(2); news('Litauen tritt das Memelland an Deutschland ab.', 'dip', ['GER', 'LIT']); } },
      { t: 'Ablehnen', d: 'Deutschland erhält ein Kriegsziel gegen uns.', ai: 0, rnd: 3, fx: () => H.AI.warPlan(C('GER'), ['LIT']) }],
  };
  E.mrpact = {
    t: 'Ein Angebot aus Berlin', d: 'Ribbentrop ist in Moskau eingetroffen. Deutschland bietet einen Nichtangriffspakt – und ein geheimes Zusatzprotokoll über Osteuropa.',
    o: [{ t: 'Unterzeichnen', d: 'Zehn Jahre Nichtangriffspakt. Ostpolen, das Baltikum und Bessarabien fallen in unsere Interessensphäre.', ai: 10, fx: () => { H.Dp.nap('GER', 'SOV', 10); H.G.flags.mr = 1; H.Dp.addRel('GER', 'SOV', 20); H.Dp.tension(4); } },
      { t: 'Ablehnen', d: 'Wir trauen den Faschisten nicht.', ai: 0, rnd: 4, fx: () => H.Dp.addRel('GER', 'SOV', -10) }],
  };
  E.danzig = {
    t: 'Danzig oder Krieg', d: 'Berlin verlangt die Rückkehr Danzigs und eine Landverbindung durch den Korridor. Die Frist läuft heute ab.',
    o: [{ t: 'Polen weicht nicht', d: 'Danzig schließt sich dem Reich an, Deutschland erhält ein Kriegsziel gegen uns.', ai: 10, fx: () => { if (on('DZG')) { H.Dp.annexPeaceful('DZG', 'GER', true); news('Danzig erklärt seinen Anschluss an das Deutsche Reich.', 'dip', ['GER', 'DZG']); } H.AI.warPlan(C('GER'), ['POL']); } },
      { t: 'Nachgeben', d: 'Danzig und der Korridor fallen an Deutschland.', ai: 0, rnd: 2, fx: () => { if (on('DZG')) H.Dp.annexPeaceful('DZG', 'GER', true); if (owns('POL', 'Gdingen')) H.Dp.transfer(pid('Gdingen'), 'GER', true); H.Po.addStab(C('POL'), -0.15); H.Dp.tension(4); news('Polen gibt nach: Danzig und der Korridor fallen an Deutschland.', 'dip', ['GER', 'POL']); } }],
  };
  E.sovpol = {
    t: 'Polen bricht zusammen', d: 'Die deutsche Wehrmacht steht tief in Polen. Das Zusatzprotokoll spricht uns den Osten des Landes zu.',
    o: [{ t: 'Die Rote Armee marschiert', d: 'Krieg gegen Polen – ohne Krieg mit dessen Verbündeten.', ai: 10, fx: () => { H.Dp.declareWar('SOV', 'POL', { name: 'Sowjetischer Einmarsch in Ostpolen', local: true, noGuar: true, solo: true, tension: 3 }); } },
      { t: 'Abwarten', d: 'Wir halten uns heraus.', ai: 0, fx: () => {} }],
  };
  E.t_invite = {
    t: 'Einladung in die Achse', d: 'Berlin lädt uns ein, dem Dreimächtepakt beizutreten. Ein Nein könnte teuer werden – ein Ja ebenso.',
    o: [{ t: 'Beitreten', d: 'Wir treten den Achsenmächten bei.', ai: (c) => (H.G.opts.hist || H.Dp.opinion(c.tag, 'GER') > 0 ? 10 : 2), fx: (c) => { if (H.G.fac.AXE) H.Dp.joinFaction(c.tag, 'AXE'); } },
      { t: 'Neutral bleiben', d: 'Wir lehnen höflich ab.', ai: 3, rnd: 6, fx: (c) => H.Dp.addRel(c.tag, 'GER', -15) }],
  };
  S.tripartite = function (c) {
    if (on('JAP')) { H.Dp.nap('GER', 'JAP', 12); H.Dp.addRel('GER', 'JAP', 20); }
    if (!H.G.fac.AXE) H.Dp.createFaction('AXE', c.tag);
    if (on('ROM') && on('HUN') && owns('ROM', 'Klausenburg') && !war('ROM', 'HUN')) { H.Dp.transfer(pid('Klausenburg'), 'HUN', true); news('Wiener Schiedsspruch: Nordsiebenbürgen fällt an Ungarn.', 'dip', ['HUN', 'ROM']); }
    for (const t of ['HUN', 'ROM', 'BUL']) if (on(t) && !C(t).fac && !war(t, 'GER')) H.Po.fire(t, 't_invite', {});
  };
  E.continuation = {
    t: 'Waffenbrüderschaft', d: 'Deutschland rüstet zum Schlag gegen die Sowjetunion. Das ist die Gelegenheit, das verlorene Karelien zurückzuholen.',
    o: [{ t: 'An der Seite Deutschlands', d: 'Wir treten den Achsenmächten bei.', ai: 10, fx: (c) => { if (H.G.fac.AXE) H.Dp.joinFaction(c.tag, 'AXE'); } },
      { t: 'Neutral bleiben', d: 'Finnland hält sich heraus.', ai: 0, rnd: 3, fx: () => {} }],
  };
  E.usawar = {
    t: 'Japan greift Amerika an', d: 'Unser Partner im Fernen Osten hat die Vereinigten Staaten überfallen. Der Dreimächtepakt verpflichtet uns zu nichts – aber die Gelegenheit scheint günstig.',
    o: [{ t: 'Krieg erklären', d: 'Wir erklären den Vereinigten Staaten den Krieg.', ai: 10, fx: (c) => { H.Po.goal(c, 'USA'); H.Dp.declareWar(c.tag, 'USA', { tension: 5 }); } },
      { t: 'Abwarten', d: 'Ein Gegner mehr ist einer zu viel.', ai: 0, rnd: 5, fx: () => {} }],
  };

  // ---------------- Sowjetunion ----------------
  E.winterwar = {
    t: 'Moskau fordert Karelien', d: 'Die Sowjetunion verlangt die Karelische Landenge mit Wiborg – zur „Sicherung Leningrads“.',
    o: [{ t: 'Wir geben keinen Meter preis', d: 'Die Sowjetunion greift an. Hält sie Wiborg drei Wochen lang, müssen wir es abtreten.', ai: 10, fx: () => { H.G.flags.winterwar = 1; H.Dp.declareWar('SOV', 'FIN', { name: 'Winterkrieg', goal: { cede: [pid('Wiborg')] }, tension: 3, force: true }); } },
      { t: 'Abtreten', d: 'Wiborg fällt an die Sowjetunion.', ai: 0, rnd: 2, fx: () => { H.G.flags.winterwar = 1; H.Dp.transfer(pid('Wiborg'), 'SOV', true); H.Po.addStab(C('FIN'), -0.1); news('Finnland tritt Karelien an die Sowjetunion ab.', 'dip', ['SOV', 'FIN']); } }],
  };
  E.baltic = {
    t: 'Sowjetisches Ultimatum', d: 'Moskau verlangt die Stationierung der Roten Armee und eine „befreundete“ Regierung. Widerstand wäre ein kurzer Krieg.',
    o: [{ t: 'Uns bleibt keine Wahl', d: 'Das Land wird Teil der Sowjetunion.', ai: 10, fx: (c) => { news(H.W.name(c.tag) + ' wird von der Sowjetunion annektiert.', 'dip', ['SOV', c.tag]); H.Dp.annexPeaceful(c.tag, 'SOV', true); H.Dp.tension(2); } },
      { t: 'Widerstand!', d: 'Die Sowjetunion erklärt uns den Krieg.', ai: 0, rnd: 2, fx: (c) => { H.Dp.declareWar('SOV', c.tag, { tension: 3, force: true }); } }],
  };
  E.bessarabia = {
    t: 'Moskau fordert Bessarabien', d: 'Die Sowjetunion verlangt Bessarabien und die Nordbukowina binnen 48 Stunden.',
    o: [{ t: 'Abtreten', d: 'Kischinau, Akkerman und Czernowitz fallen an die Sowjetunion.', ai: 10, fx: () => { for (const n of ['Kischinau', 'Akkerman', 'Czernowitz']) if (owns('ROM', n)) H.Dp.transfer(pid(n), 'SOV', true); H.Dp.addRel('ROM', 'GER', 25); H.Dp.tension(2); news('Rumänien tritt Bessarabien an die Sowjetunion ab.', 'dip', ['SOV', 'ROM']); } },
      { t: 'Ablehnen', d: 'Die Sowjetunion greift an.', ai: 0, rnd: 2, fx: () => { H.Dp.declareWar('SOV', 'ROM', { name: 'Bessarabienkrieg', goal: { cede: [pid('Kischinau')] }, tension: 3, force: true }); } }],
  };

  // ---------------- Asien ----------------
  S.indochina = function () {
    for (const n of ['Hanoi', 'Saigon', 'Hué', 'Phnom Penh', 'Vientiane']) if (owns('FRA', n)) H.Dp.transfer(pid(n), 'JAP', false);
    H.Dp.tension(4); H.Dp.addRel('USA', 'JAP', -30);
    news('Japanische Truppen besetzen Französisch-Indochina.', 'dip', ['JAP', 'FRA']);
  };
  E.siam = {
    t: 'Japan vor der Tür', d: 'Tokio bietet ein Bündnis an – und lässt keinen Zweifel daran, was eine Absage bedeutet.',
    o: [{ t: 'Bündnis mit Japan', d: 'Wir treten der Wohlstandssphäre bei.', ai: 10, fx: (c) => { if (H.G.fac.SPH) H.Dp.joinFaction(c.tag, 'SPH'); } },
      { t: 'Neutral bleiben', d: 'Siam verteidigt seine Unabhängigkeit.', ai: 0, rnd: 4, fx: () => {} }],
  };

  // ---------------- Bündnisangebot (aus Fokusbäumen) ----------------
  const facN = (x) => (H.G.fac[x.fid] ? H.G.fac[x.fid].n : 'Bündnis');
  E.fac_invite = {
    t: (x) => 'Einladung in das Bündnis „' + facN(x) + '“',
    d: (x) => H.W.name(x.from) + ' bietet uns an, dem Bündnis „' + facN(x) + '“ beizutreten. Wer beitritt, zieht mit allen Partnern in den Krieg.',
    o: [{ t: 'Wir treten bei', d: 'Seite an Seite mit unseren neuen Verbündeten.', rnd: 2,
      ai: (c, x) => { const f = C(x.from); if (!f || !f.on) return -9; return H.Dp.opinion(c.tag, x.from) / 25 + (c.ideo === f.ideo ? 1.5 : -1) + (H.Dp.threatened(c.tag) ? 1.5 : 0) - (c.fac ? 4 : 0); },
      fx: (c, x) => { if (!H.Dp.joinFaction(c.tag, x.fid)) news(H.W.name(c.tag) + ' kann dem Bündnis „' + facN(x) + '“ nicht beitreten.', 'dip', [c.tag]); } },
      { t: 'Wir lehnen ab', d: 'Wir binden uns nicht.', ai: 0.5, rnd: 2, fx: (c, x) => H.Dp.addRel(c.tag, x.from, -5) }],
  };

  // ---------------- Spanischer Bürgerkrieg ----------------
  S.spain = function () {
    const G = H.G, a = C('SPA'), b = C('SPN');
    if (!a.on || G.flags.spain) return; G.flags.spain = 1;
    b.on = true; b.capit = false; b.cap = pid('Valladolid');
    for (const n of D.SPN_PROV) { const i = pid(n); if (G.P[i].o === 'SPA') { G.P[i].o = 'SPN'; G.P[i].c = 'SPN'; } }
    const tpl = H.W.tplByKey(b, 'inf');
    for (const id in G.U) { const u = G.U[id]; if (u.o === 'SPA' && u.loc < H.M.NP && G.P[u.loc].o === 'SPN') { u.o = 'SPN'; u.tpl = tpl.id; u.army = 0; u.xp = Math.max(u.xp, 0.4); } }
    for (const k in a.stock) { const n = Math.floor(a.stock[k] * 0.45); a.stock[k] -= n; b.stock[k] = (b.stock[k] || 0) + n; }
    for (const t in a.tech) b.tech[t] = 1;
    b.pp = 80; b.md = 1; a.md = 1; H.rt.ds = {};
    H.Po.addSpirit(a, 'civilwar'); H.Po.removeSpirit(a, 'divided');
    // Waffenhilfe
    if (on('GER')) { b.stock.inf += 1500; b.stock.art += 60; b.stock.fighter += 80; b.stock.tank += 60; }
    if (on('SOV')) { a.stock.inf += 1500; a.stock.fighter += 70; a.stock.tank += 50; a.stock.art += 40; }
    H.Dp.declareWar('SPN', 'SPA', { name: 'Spanischer Bürgerkrieg', tension: 3, silent: true, force: true });
    news('Putsch in Spanien: Teile der Armee erheben sich gegen die Republik. Der Bürgerkrieg beginnt.', 'war', ['SPA', 'SPN']);
    H.E.recalcAll(); H.AI.setupEconomy(b, true); H.AI.setupEconomy(a, true);
    H.rt.mapDirty = true; H.Mi.refreshSupply();
    if (G.player === 'SPA') H.emit('toast', 'Der Bürgerkrieg hat begonnen!', 'war');
  };
  S.peaceOverride = function (victor, loser) { if ((victor === 'SPN' && loser === 'SPA') || (victor === 'SPA' && loser === 'SPN')) return 'annex'; return null; };

  // ---------------- Zufallsereignisse (nur Würze) ----------------
  E.ev_strike = { t: 'Streikwelle', d: 'In den Industriestädten legen Zehntausende die Arbeit nieder.',
    o: [{ t: 'Zugeständnisse machen', d: '−30 politische Macht, Stabilität +3 %', fx: (c) => { c.pp = Math.max(0, c.pp - 30); H.Po.addStab(c, 0.03); } }, { t: 'Hart durchgreifen', d: 'Stabilität −4 %, +30 politische Macht', ai: 0, rnd: 2, fx: (c) => { H.Po.addStab(c, -0.04); c.pp += 30; } }] };
  E.ev_science = { t: 'Wissenschaftlicher Durchbruch', d: 'Ein Forscherteam meldet unerwartete Fortschritte.',
    o: [{ t: 'Ausgezeichnet', d: 'Laufende Forschungen machen einen Sprung von 25 Tagen.', fx: (c) => { for (const r of c.research) r.p += 25; } }] };
  E.ev_scandal = { t: 'Politischer Skandal', d: 'Die Presse deckt Korruption in höchsten Kreisen auf.',
    o: [{ t: 'Aufklären', d: '−40 politische Macht', fx: (c) => { c.pp = Math.max(0, c.pp - 40); } }, { t: 'Vertuschen', d: 'Stabilität −3 %', ai: 0, rnd: 2, fx: (c) => H.Po.addStab(c, -0.03) }] };
  E.ev_harvest = { t: 'Rekordernte', d: 'Volle Scheunen im ganzen Land – die Stimmung ist gut.', o: [{ t: 'Ein gutes Jahr', d: 'Stabilität +3 %', fx: (c) => H.Po.addStab(c, 0.03) }] };
  E.ev_volunteers = { t: 'Welle von Freiwilligen', d: 'Vor den Meldestellen bilden sich lange Schlangen.', o: [{ t: 'Das Vaterland dankt', d: 'Zusätzliche Wehrfähige (0,3 % der Bevölkerung)', fx: (c) => { c.mpBonus = (c.mpBonus || 0) + c.popTotal * 0.003; } }] };
  E.ev_industry = { t: 'Unternehmer bietet Großinvestition', d: 'Ein Industrieller will ein neues Werk errichten – wenn der Staat mitzieht.',
    o: [{ t: 'Zivile Fabrik fördern', d: '−40 politische Macht, 1 Zivilfabrik', fx: (c) => { c.pp = Math.max(0, c.pp - 40); H.Po.addFactory(c, 'civ', 1); } }, { t: 'Rüstungsbetrieb fördern', d: '−40 politische Macht, 1 Rüstungsfabrik', ai: 0, rnd: 2, fx: (c) => { c.pp = Math.max(0, c.pp - 40); H.Po.addFactory(c, 'mil', 1); } }, { t: 'Kein Interesse', d: 'Keine Wirkung', ai: -1, fx: () => {} }] };
  const RANDOM = ['ev_strike', 'ev_science', 'ev_scandal', 'ev_harvest', 'ev_industry'];

  // ---------------- Kaiserreich ----------------
  D.DECISION.kaiser = {
    n: 'Das Kaiserreich ausrufen', d: 'Die Grenzen von 1914 sind wiederhergestellt: Deutschland wird zum Kaiserreich. Stabilität +15 %, Eigenheit „Königstreue“.', cost: 100, once: 1, only: 'GER',
    req: (c) => D.REICH1914.every((n) => H.G.P[pid(n)].o === c.tag && H.G.P[pid(n)].c === c.tag) && H.G.P[pid('Berlin')].c === c.tag, rt: 'Alle Gebiete von 1914 im Besitz (Danzig, Gdingen, Posen, Bromberg, Kattowitz, Memel, Straßburg, Metz, Nordschleswig, Eupen-Malmedy)',
    fx: (c) => { c.name = 'Deutsches Kaiserreich'; c.flagKey = 'KAI'; c.leader = U.year(H.G.hour) < 1941.5 ? 'Wilhelm II.' : 'Wilhelm III.'; if (c.ideo === 'fas' || c.ideo === 'com') H.Po.setIdeology(c, 'neu', true); H.Po.addStab(c, 0.15); H.Po.addSpirit(c, 'monarchy'); for (const n of D.REICH1914) H.W.addCore(pid(n), c.tag); news('In Berlin wird das Deutsche Kaiserreich ausgerufen!', 'dip', [c.tag]); H.rt.mapDirty = true; H.emit('kaiser'); },
  };

  // ---------------- Täglicher Ablauf des Drehbuchs ----------------
  const DATE = {};
  const h = (s) => DATE[s] || (DATE[s] = U.hourOf(s));
  S.daily = function () {
    const G = H.G, fl = G.flags, now = G.hour;
    if (!fl.spain && now >= h('1936-07-17') && on('SPA') && C('SPA').ideo === 'dem' && !H.Dp.inWar('SPA') && G.opts.hist) S.spain();
    if (fl.mr && !fl.sovpol && on('POL') && on('SOV') && on('GER') && war('GER', 'POL') && !war('SOV', 'POL') && !war('SOV', 'GER')) {
      const w = G.wars.find((x) => H.Dp.sideOf(x, 'GER') && H.Dp.sideOf(x, 'POL'));
      if (w && now - w.t0 >= 24 * 16) { fl.sovpol = 1; H.Po.fire('SOV', 'sovpol'); }
    }
    if (!fl.ww2) { const M = D.MAJORS; for (let i = 0; i < M.length && !fl.ww2; i++) for (let j = i + 1; j < M.length; j++) if (war(M[i], M[j]) && U.year(now) >= 1937 && (M[i] !== 'JAP' && M[j] !== 'JAP' || U.year(now) >= 1941)) { fl.ww2 = now; const w = G.wars.find((z) => (H.Dp.sideOf(z, M[i]) && H.Dp.sideOf(z, M[j]))); if (w) w.n = 'Zweiter Weltkrieg'; news('Die Großmächte stehen im Krieg. Ein neuer Weltkrieg hat begonnen.', 'war'); H.emit('ww2'); break; } }
    // Leih- und Pachtlieferungen der USA (KI)
    if (fl.lendlease && on('USA') && G.player !== 'USA' && now % (24 * 30) === 0) {
      for (const t of ['ENG', 'SOV', 'CHI', 'FRA']) if (on(t) && !C(t).capit && H.Dp.inWar(t) && !war('USA', t) && H.Dp.opinion('USA', t) > -20 && [...H.Dp.enemies(t)].some((e) => C(e).ideo === 'fas')) H.Po.lendLease('USA', t, 0.05);
    }
    // Zufallsereignisse für den Spieler
    if (now % (24 * 30) === 0 && now > 24 * 60 && !G.opts.observer && U.chance(0.22)) {
      let id = U.pick(RANDOM); if (H.Dp.inWar(G.player) && U.chance(0.4)) id = 'ev_volunteers';
      H.Po.fire(G.player, id);
    }
    if (now >= h('1950-01-01') && !fl.end) { fl.end = 1; G.evq.push({ k: 'end' }); H.emit('event'); }
  };
  // Reaktionen auf Kriegserklärungen
  S.onWar = function (a, b) {
    const G = H.G;
    const A = C(a); if (A && A.spirits.indexOf('barbarossa') >= 0 && C(b) && D.C[b] && D.C[b].major) H.Po.addSpirit(C(b), 'shock', 110);
    for (const t of [b]) {
      const c = C(t); if (!c) continue;
      if (t === 'USA') { H.Po.removeSpirit(c, 'isolation'); H.Po.removeSpirit(c, 'depression'); H.Po.addSpirit(c, 'giantawake'); if (c.laws.eco < 3) c.laws.eco = 3; if (c.laws.con < 2) c.laws.con = 2; c.md = 1; }
      if (c.spirits.indexOf('neutral') >= 0) { /* Neutralität bleibt als Verteidigungsbonus bestehen */ }
    }
    if (a === 'JAP' && b === 'USA' && on('GER') && !war('GER', 'USA') && (H.G.fac.AXE || G.flags.ww2)) H.Po.fire('GER', 'usawar');
  };
  S.onPeace = function (loser, victor) {
    if (!loser || !victor) return;
    if ((loser === 'SPA' && victor === 'SPN') || (loser === 'SPN' && victor === 'SPA')) {
      const v = C(victor); v.name = 'Spanien'; H.Po.removeSpirit(v, 'civilwar'); H.Po.addSpirit(v, 'exhausted', 900);
      news('Der Spanische Bürgerkrieg ist vorüber. ' + (victor === 'SPN' ? 'Franco' : 'Die Republik') + ' hat gesiegt.', 'peace', [victor]);
    }
  };
})();
