// Hearts of Copper – Kartendefinition 1936
// Provinz-Keime (Name, Länge, Breite, Siegpunkte, Gelände, Optionen) und Zuordnung moderner
// Verwaltungseinheiten (Natural Earth, Public Domain) zu den Staaten von 1936.
// Gelände: p Ebene, f Wald, h Hügel, m Gebirge, d Wüste, j Dschungel, s Sumpf, u Stadt
'use strict';

// ---- moderne Staaten -> Besitzer 1936 [TAG, Kernland?] ----
const ADMIN = {
  'Germany': ['GER', 1], 'Austria': ['AUS', 1], 'Switzerland': ['SWI', 1], 'Liechtenstein': ['SWI', 1],
  'Czech Republic': ['CZE', 1], 'Slovakia': ['CZE', 1], 'Poland': ['POL', 1], 'Lithuania': ['LIT', 1],
  'Latvia': ['LAT', 1], 'Estonia': ['EST', 1], 'Denmark': ['DEN', 1], 'Iceland': ['DEN', 0], 'Greenland': ['DEN', 0],
  'Norway': ['NOR', 1], 'Sweden': ['SWE', 1], 'Finland': ['FIN', 1], 'Aland': ['FIN', 1],
  'United Kingdom': ['ENG', 1], 'Ireland': ['IRE', 1], 'Gibraltar': ['ENG', 0], 'Malta': ['ENG', 0],
  'France': ['FRA', 1], 'Monaco': ['FRA', 1], 'Andorra': ['FRA', 1], 'Belgium': ['BEL', 1], 'Netherlands': ['HOL', 1],
  'Luxembourg': ['LUX', 1], 'Spain': ['SPA', 1], 'Portugal': ['POR', 1], 'Italy': ['ITA', 1], 'San Marino': ['ITA', 1],
  'Vatican': ['ITA', 1], 'Slovenia': ['YUG', 1], 'Croatia': ['YUG', 1], 'Bosnia and Herzegovina': ['YUG', 1],
  'Republic of Serbia': ['YUG', 1], 'Montenegro': ['YUG', 1], 'Macedonia': ['YUG', 1], 'Kosovo': ['YUG', 1],
  'Hungary': ['HUN', 1], 'Romania': ['ROM', 1], 'Moldova': ['ROM', 1], 'Bulgaria': ['BUL', 1], 'Greece': ['GRE', 1],
  'Albania': ['ALB', 1], 'Turkey': ['TUR', 1], 'Cyprus': ['ENG', 0], 'Northern Cyprus': ['ENG', 0],
  'Dhekelia Sovereign Base Area': ['ENG', 0], 'Akrotiri Sovereign Base Area': ['ENG', 0],
  'Russia': ['SOV', 1], 'Ukraine': ['SOV', 1], 'Belarus': ['SOV', 1], 'Georgia': ['SOV', 1], 'Armenia': ['SOV', 1],
  'Azerbaijan': ['SOV', 1], 'Kazakhstan': ['SOV', 1], 'Uzbekistan': ['SOV', 1], 'Turkmenistan': ['SOV', 1],
  'Tajikistan': ['SOV', 1], 'Kyrgyzstan': ['SOV', 1], 'Baykonur Cosmodrome': ['SOV', 1], 'Mongolia': ['MON', 1],
  'China': ['CHI', 1], 'Hong Kong S.A.R.': ['ENG', 0], 'Macau S.A.R': ['POR', 0], 'Taiwan': ['JAP', 0],
  'Japan': ['JAP', 1], 'South Korea': ['JAP', 0], 'North Korea': ['JAP', 0],
  'India': ['RAJ', 1], 'Pakistan': ['RAJ', 1], 'Bangladesh': ['RAJ', 1], 'Myanmar': ['RAJ', 1], 'Sri Lanka': ['RAJ', 1],
  'Siachen Glacier': ['RAJ', 1], 'Bhutan': ['RAJ', 1], 'Nepal': ['NEP', 1], 'Afghanistan': ['AFG', 1], 'Iran': ['PER', 1],
  'Iraq': ['IRQ', 1], 'Saudi Arabia': ['SAU', 1], 'Yemen': ['YEM', 1], 'Oman': ['ENG', 0], 'United Arab Emirates': ['ENG', 0],
  'Qatar': ['ENG', 0], 'Kuwait': ['ENG', 0], 'Israel': ['ENG', 0], 'Gaza Strip': ['ENG', 0], 'West Bank': ['ENG', 0],
  'Jordan': ['ENG', 0], 'Syria': ['FRA', 0], 'Lebanon': ['FRA', 0],
  'Thailand': ['SIA', 1], 'Vietnam': ['FRA', 0], 'Laos': ['FRA', 0], 'Cambodia': ['FRA', 0], 'Malaysia': ['ENG', 0],
  'Singapore': ['ENG', 0], 'Brunei': ['ENG', 0], 'Indonesia': ['HOL', 0], 'East Timor': ['POR', 0],
  'Philippines': ['USA', 0], 'Papua New Guinea': ['AST', 0], 'Australia': ['AST', 1], 'New Zealand': ['NZL', 1],
  'New Caledonia': ['FRA', 0], 'Fiji': ['ENG', 0], 'Solomon Islands': ['ENG', 0],
  'Egypt': ['ENG', 0], 'Sudan': ['ENG', 0], 'S. Sudan': ['ENG', 0], 'Kenya': ['ENG', 0], 'Uganda': ['ENG', 0],
  'United Republic of Tanzania': ['ENG', 0], 'Zambia': ['ENG', 0], 'Zimbabwe': ['ENG', 0], 'Malawi': ['ENG', 0],
  'Botswana': ['ENG', 0], 'Nigeria': ['ENG', 0], 'Ghana': ['ENG', 0], 'Sierra Leone': ['ENG', 0], 'Gambia': ['ENG', 0],
  'Somaliland': ['ENG', 0],
  'Algeria': ['FRA', 0], 'Tunisia': ['FRA', 0], 'Morocco': ['FRA', 0], 'Mauritania': ['FRA', 0], 'Senegal': ['FRA', 0],
  'Mali': ['FRA', 0], 'Guinea': ['FRA', 0], 'Ivory Coast': ['FRA', 0], 'Burkina Faso': ['FRA', 0], 'Benin': ['FRA', 0],
  'Togo': ['FRA', 0], 'Niger': ['FRA', 0], 'Chad': ['FRA', 0], 'Central African Republic': ['FRA', 0],
  'Republic of the Congo': ['FRA', 0], 'Gabon': ['FRA', 0], 'Cameroon': ['FRA', 0], 'Madagascar': ['FRA', 0],
  'Djibouti': ['FRA', 0], 'Guyane française': ['FRA', 0],
  'Democratic Republic of the Congo': ['BEL', 0], 'Rwanda': ['BEL', 0], 'Burundi': ['BEL', 0],
  'Angola': ['POR', 0], 'Mozambique': ['POR', 0], 'Guinea Bissau': ['POR', 0],
  'Western Sahara': ['SPA', 0], 'Equatorial Guinea': ['SPA', 0],
  'Libya': ['ITA', 0], 'Eritrea': ['ITA', 0], 'Somalia': ['ITA', 0], 'Ethiopia': ['ETH', 1], 'Liberia': ['LIB', 1],
  'South Africa': ['SAF', 1], 'Namibia': ['SAF', 0], 'Lesotho': ['SAF', 1], 'Swaziland': ['SAF', 1],
  'United States of America': ['USA', 1], 'Puerto Rico': ['USA', 0], 'Canada': ['CAN', 1], 'Mexico': ['MEX', 1],
  'Guatemala': ['GUA', 1], 'Belize': ['ENG', 0], 'El Salvador': ['SAL', 1], 'Honduras': ['HON', 1], 'Nicaragua': ['NIC', 1],
  'Costa Rica': ['COS', 1], 'Panama': ['PAN', 1], 'Cuba': ['CUB', 1], 'Haiti': ['HAI', 1], 'Dominican Republic': ['DOM', 1],
  'Jamaica': ['ENG', 0], 'The Bahamas': ['ENG', 0], 'Trinidad and Tobago': ['ENG', 0],
  'Colombia': ['COL', 1], 'Venezuela': ['VEN', 1], 'Guyana': ['ENG', 0], 'Suriname': ['HOL', 0], 'Ecuador': ['ECU', 1],
  'Peru': ['PRU', 1], 'Bolivia': ['BOL', 1], 'Brazil': ['BRA', 1], 'Paraguay': ['PAR', 1], 'Uruguay': ['URG', 1],
  'Argentina': ['ARG', 1], 'Chile': ['CHL', 1], 'Falkland Islands': ['ENG', 0],
};

// ---- Ausnahmen nach ISO-3166-2-Code ----
const ISO = {
  // Deutsche Ostgebiete
  'PL-DS': ['GER', 1], 'PL-OP': ['GER', 1], 'PL-LB': ['GER', 1], 'PL-ZP': ['GER', 1], 'PL-WN': ['GER', 1], 'RU-KGD': ['GER', 1],
  // Polnische Ostgebiete
  'BY-BR': ['POL', 1], 'BY-HR': ['POL', 1], 'UA-07': ['POL', 1], 'UA-56': ['POL', 1], 'UA-46': ['POL', 1], 'UA-61': ['POL', 1],
  'UA-26': ['POL', 1], 'LT-VL': ['POL', 1],
  'UA-21': ['CZE', 1], 'UA-77': ['ROM', 1], 'BG-08': ['ROM', 1], 'BG-19': ['ROM', 1], 'HR-18': ['ITA', 1],
  'CN-HL': ['MAN', 1], 'CN-JL': ['MAN', 1], 'CN-LN': ['MAN', 1], 'CN-XJ': ['SIK', 1], 'CN-XZ': ['TIB', 1], 'CN-SN': ['PRC', 1],
  'MA-01': ['SPA', 0], 'MA-14': ['SPA', 0], 'MA-15': ['SPA', 0], 'MA-16': ['SPA', 0],
  'YE-HD': ['ENG', 0], 'YE-MR': ['ENG', 0], 'YE-LA': ['ENG', 0], 'YE-AD': ['ENG', 0], 'YE-AB': ['ENG', 0], 'YE-SH': ['ENG', 0], 'YE-DA': ['ENG', 0],
};
// Ausnahmen nach admin|region
const REGION = {
  'Slovenia|Obalno-kraška': ['ITA', 1], 'Slovenia|Goriška': ['ITA', 1], 'Slovenia|Notranjsko-kraška': ['ITA', 1],
};
// Einheiten, die ganz entfallen (nach Name)
const DROP_NAMES = new Set(['Svalbard', 'Bouvet Island', 'Macquarie Island', 'Lord Howe Island', 'Paracel Islands', 'Jan Mayen']);

// Einheiten fest einer Provinz zuordnen (ISO-Code -> Provinzname)
const FORCE = {
  'FR-57': 'Metz', 'FR-67': 'Straßburg', 'FR-68': 'Straßburg',
};

// Frei geschnittene historische Regionen: Polygon [lon,lat], nur innerhalb der genannten Einheiten wirksam.
// owner: [TAG, Kernland] überschreibt den Besitzer 1936.
const NOGAT = [[18.90, 53.93], [19.02, 54.03], [19.22, 54.17], [19.37, 54.25], [19.45, 54.30]];
const CUTS = {
  EUPEN: { only: ['BE-WLG'], poly: [[5.97, 50.78], [5.96, 50.62], [5.90, 50.50], [5.92, 50.35], [5.98, 50.20], [6.05, 50.08], [6.50, 50.08], [6.50, 50.78]] },
  KARAFUTO: { only: ['RU-SAK'], owner: ['JAP', 0], poly: [[141.3, 45.6], [145.0, 45.6], [145.0, 50.0], [141.3, 50.0]] },
  KURILEN: { only: ['RU-SAK'], owner: ['JAP', 0], poly: [[145.2, 43.3], [157.0, 43.3], [157.0, 51.2], [150.0, 51.2], [145.2, 46.2]] },
  DODEKANES: { only: ['GR-L'], owner: ['ITA', 0], poly: [[26.15, 36.20], [26.60, 35.25], [28.60, 35.25], [28.60, 37.50], [26.90, 37.50], [26.15, 36.90]] },
};

// ---- Regionen (Luftkriegs- und Operationsräume) ----
const REGIONS = {
  BRI: 'Britische Inseln', WEU: 'Westeuropa', CEU: 'Mitteleuropa', IBE: 'Iberische Halbinsel', ITA: 'Italien',
  SCA: 'Skandinavien', NAT: 'Nordatlantik', EEU: 'Osteuropa', BAL: 'Balkan', ANA: 'Anatolien', NRU: 'Nordrussland',
  WRU: 'Westrussland', UKR: 'Ukraine', SRU: 'Südrussland & Kaukasus', URA: 'Wolga & Ural', SIB: 'Sibirien',
  FEA: 'Ferner Osten', CAS: 'Zentralasien', MEA: 'Naher Osten', PER: 'Persien & Afghanistan', EGY: 'Ägypten & Sudan',
  NAF: 'Nordafrika', WAF: 'Westafrika', CAF: 'Zentralafrika', EAF: 'Ostafrika', SAF: 'Südliches Afrika',
  IND: 'Indien', SEA: 'Südostasien', NCH: 'Nordchina & Mandschurei', SCH: 'Südchina', WCH: 'Innerasien',
  JPN: 'Japan & Korea', INS: 'Ostindien & Philippinen', OCE: 'Australien & Ozeanien', ENA: 'Östliches Nordamerika',
  WNA: 'Westliches Nordamerika', CAN: 'Kanada', CAM: 'Mittelamerika & Karibik', NSA: 'Nördliches Südamerika',
  SSA: 'Südliches Südamerika',
};

const SEEDS = [];
function G(tag, region, list) {
  for (const s of list) {
    SEEDS.push({ name: s[0], lon: s[1], lat: s[2], vp: s[3], terr: s[4] || 'p', tag, region: (s[5] && s[5].r) || region, opt: s[5] || {}, ext: (s[5] && s[5].ext) || [], lock: !!(s[5] && s[5].lock) });
  }
}

// ======================= EUROPA =======================
G('GER', 'CEU', [
  ['Berlin', 13.40, 52.52, 30, 'u', { ext: [[13.00, 52.75]] }], ['Cottbus', 14.33, 51.76, 2, 'f'], ['Landsberg', 15.24, 52.73, 2, 'f'],
  ['Hamburg', 10.00, 53.55, 12, 'u', { ext: [[10.40, 53.20]] }], ['Kiel', 10.13, 54.32, 5], ['Bremen', 8.80, 53.08, 5, 'p', { ext: [[8.10, 53.10]] }],
  ['Hannover', 9.73, 52.37, 6], ['Münster', 7.63, 51.96, 3], ['Ruhrgebiet', 7.20, 51.48, 14, 'u'], ['Köln', 6.96, 50.94, 10, 'u'],
  ['Kassel', 9.48, 51.31, 3, 'h'], ['Frankfurt', 8.68, 50.11, 8, 'h'], ['Koblenz', 7.60, 50.36, 3, 'h'], ['Saarbrücken', 7.00, 49.23, 4, 'h'],
  ['Karlsruhe', 8.40, 49.01, 4, 'h', { ext: [[7.85, 48.00]] }], ['Stuttgart', 9.18, 48.78, 8, 'h', { ext: [[9.60, 48.10]] }],
  ['Nürnberg', 11.08, 49.45, 8, 'h', { ext: [[9.93, 49.79]] }], ['München', 11.58, 48.14, 12, 'h', { ext: [[10.60, 48.00]] }], ['Regensburg', 12.10, 49.02, 2, 'f', { ext: [[13.20, 48.65]] }],
  ['Leipzig', 12.37, 51.34, 6], ['Dresden', 13.74, 51.05, 6, 'h'], ['Magdeburg', 11.63, 52.13, 4], ['Erfurt', 11.03, 50.98, 3, 'f'], ['Rostock', 12.10, 54.09, 3],
  ['Stettin', 14.55, 53.43, 6], ['Köslin', 16.18, 54.19, 2, 'f'], ['Breslau', 17.03, 51.11, 8], ['Liegnitz', 16.16, 51.21, 3, 'h'], ['Oppeln', 17.93, 50.67, 3],
  ['Königsberg', 20.50, 54.71, 8], ['Insterburg', 21.80, 54.63, 2, 'f'], ['Allenstein', 20.48, 53.78, 3, 'f'], ['Elbing', 19.40, 54.16, 3],
]);
G('DZG', 'EEU', [['Danzig', 18.65, 54.35, 8, 'u']]);
G('AUS', 'CEU', [['Wien', 16.37, 48.21, 15, 'u'], ['Linz', 14.29, 48.31, 3, 'h'], ['Graz', 15.44, 47.07, 3, 'm'], ['Innsbruck', 11.40, 47.27, 2, 'm']]);
G('CZE', 'CEU', [['Prag', 14.42, 50.08, 15, 'h'], ['Sudetenland', 15.06, 50.77, 5, 'm'], ['Brünn', 16.61, 49.20, 6, 'h'], ['Pressburg', 17.11, 48.15, 5, 'h'], ['Kaschau', 21.26, 48.72, 3, 'm']]);
G('SWI', 'CEU', [['Bern', 7.45, 46.95, 8, 'm'], ['Zürich', 8.54, 47.38, 6, 'm']]);
G('POL', 'EEU', [
  ['Warschau', 21.01, 52.23, 25, 'u'], ['Krakau', 19.94, 50.06, 8, 'h'], ['Kattowitz', 19.02, 50.26, 6, 'u'], ['Lodz', 19.46, 51.76, 6],
  ['Posen', 16.93, 52.41, 6], ['Bromberg', 18.00, 53.12, 4], ['Gdingen', 18.20, 54.35, 5], ['Kielce', 20.63, 50.87, 2, 'h'], ['Lublin', 22.57, 51.25, 3], ['Bialystok', 23.16, 53.13, 2, 'f'],
  ['Wilna', 25.28, 54.69, 5, 'f'], ['Brest-Litowsk', 23.70, 52.10, 3, 's'], ['Grodno', 23.83, 53.68, 2, 'f'], ['Lemberg', 24.03, 49.84, 8, 'h'],
  ['Luzk', 25.33, 50.75, 2, 's'],
]);
G('LIT', 'EEU', [['Kaunas', 23.90, 54.90, 6], ['Memel', 21.14, 55.71, 3, 'p', { lock: 1 }]]);
G('LAT', 'EEU', [['Riga', 24.10, 56.95, 8], ['Dünaburg', 26.53, 55.87, 2, 'f']]);
G('EST', 'EEU', [['Reval', 24.75, 59.44, 6], ['Dorpat', 26.72, 58.38, 2, 'f']]);
G('DEN', 'SCA', [['Kopenhagen', 12.57, 55.68, 10, 'u'], ['Aarhus', 10.20, 56.16, 3], ['Nordschleswig', 9.42, 55.04, 2], ['Reykjavik', -21.90, 64.14, 2, 'h', { r: 'NAT' }], ['Godthaab', -51.70, 64.18, 1, 'm', { r: 'NAT' }]]);
G('NOR', 'SCA', [['Oslo', 10.75, 59.91, 8, 'h'], ['Bergen', 5.32, 60.39, 3, 'm'], ['Trondheim', 10.40, 63.43, 2, 'm'], ['Narvik', 17.43, 68.44, 3, 'm']]);
G('SWE', 'SCA', [['Stockholm', 18.07, 59.33, 10, 'f'], ['Göteborg', 11.97, 57.71, 5, 'f'], ['Malmö', 13.00, 55.60, 3], ['Sundsvall', 17.30, 62.39, 1, 'f'], ['Kiruna', 20.23, 67.86, 3, 'm']]);
G('FIN', 'SCA', [['Helsinki', 24.94, 60.17, 8, 'f'], ['Tampere', 23.76, 61.50, 2, 'f'], ['Wiborg', 28.75, 60.71, 4, 'f'], ['Mikkeli', 27.27, 61.69, 2, 'f'], ['Oulu', 25.47, 65.01, 1, 'f'], ['Rovaniemi', 25.72, 66.50, 1, 'f']]);
G('ENG', 'BRI', [
  ['London', -0.12, 51.50, 30, 'u'], ['Portsmouth', -1.09, 50.80, 6], ['Plymouth', -4.14, 50.37, 4, 'h'], ['Cardiff', -3.18, 51.48, 5, 'h'],
  ['Birmingham', -1.90, 52.48, 10, 'u'], ['Norwich', 1.30, 52.63, 2], ['Manchester', -2.24, 53.48, 10, 'u'], ['Newcastle', -1.61, 54.98, 5, 'h'],
  ['Glasgow', -4.25, 55.86, 8, 'u'], ['Edinburgh', -3.19, 55.95, 6, 'h'], ['Inverness', -4.22, 57.48, 1, 'm'], ['Belfast', -5.93, 54.60, 4, 'h'],
]);
G('IRE', 'BRI', [['Dublin', -6.26, 53.35, 6], ['Cork', -8.47, 51.90, 2, 'h'], ['Galway', -9.05, 53.27, 1, 'h']]);
G('FRA', 'WEU', [
  ['Paris', 2.35, 48.86, 30, 'u'], ['Lille', 3.06, 50.63, 8], ['Caen', -0.37, 49.18, 4], ['Brest', -4.49, 48.39, 4, 'h'], ['Nantes', -1.55, 47.22, 4],
  ['Orléans', 1.90, 47.90, 3], ['Reims', 4.03, 49.26, 4], ['Metz', 6.18, 49.12, 5, 'h', { lock: 1 }], ['Nancy', 6.18, 48.69, 3, 'h'], ['Straßburg', 7.75, 48.58, 6, 'h', { lock: 1 }], ['Dijon', 5.04, 47.32, 3, 'h'],
  ['Lyon', 4.84, 45.76, 10, 'h'], ['Vichy', 3.43, 46.13, 3, 'h'], ['Bordeaux', -0.58, 44.84, 6], ['Toulouse', 1.44, 43.60, 4, 'h'], ['Marseille', 5.37, 43.30, 10, 'h'],
  ['Nizza', 7.26, 43.70, 3, 'm'], ['Grenoble', 5.72, 45.19, 2, 'm'], ['Limoges', 1.26, 45.83, 2, 'h'], ['Ajaccio', 8.74, 41.93, 1, 'm'],
]);
G('BEL', 'WEU', [['Brüssel', 4.35, 50.85, 10, 'u'], ['Antwerpen', 4.40, 51.22, 6], ['Lüttich', 5.57, 50.63, 4, 'f'], ['Eupen-Malmedy', 6.08, 50.50, 1, 'f']]);
G('HOL', 'WEU', [['Amsterdam', 4.90, 52.37, 10, 'u'], ['Rotterdam', 4.48, 51.92, 6], ['Groningen', 6.57, 53.22, 2]]);
G('LUX', 'WEU', [['Luxemburg', 6.13, 49.61, 3, 'f']]);
G('SPA', 'IBE', [
  ['Madrid', -3.70, 40.42, 20, 'h'], ['Barcelona', 2.17, 41.39, 12, 'h'], ['Valencia', -0.38, 39.47, 6, 'h'], ['Sevilla', -5.98, 37.39, 6],
  ['Granada', -3.60, 37.18, 3, 'm'], ['Bilbao', -2.93, 43.26, 6, 'm'], ['La Coruña', -8.40, 43.37, 3, 'h'], ['Valladolid', -4.72, 41.65, 3],
  ['Saragossa', -0.88, 41.65, 3, 'h'], ['Badajoz', -6.97, 38.88, 1], ['Oviedo', -5.85, 43.36, 3, 'm'], ['Murcia', -1.13, 37.99, 2, 'h'],
  ['Palma', 2.65, 39.57, 1, 'h'], ['Las Palmas', -15.43, 28.12, 1, 'h', { r: 'NAF' }], ['Tetuan', -5.37, 35.57, 2, 'm', { r: 'NAF' }],
  ['Villa Cisneros', -15.93, 23.71, 1, 'd', { r: 'NAF' }], ['Bata', 9.77, 1.86, 1, 'j', { r: 'CAF' }],
]);
G('POR', 'IBE', [['Lissabon', -9.14, 38.72, 10], ['Porto', -8.61, 41.15, 4, 'h']]);
G('ITA', 'ITA', [
  ['Rom', 12.50, 41.90, 25, 'u'], ['Mailand', 9.19, 45.46, 12, 'u'], ['Turin', 7.69, 45.07, 8, 'h'], ['Genua', 8.93, 44.41, 5, 'm'], ['Venedig', 12.33, 45.44, 5],
  ['Triest', 13.77, 45.65, 4, 'h'], ['Bozen', 11.35, 46.50, 2, 'm'], ['Bologna', 11.34, 44.49, 5], ['Florenz', 11.25, 43.77, 5, 'h'], ['Ancona', 13.52, 43.62, 2, 'h'],
  ['Neapel', 14.27, 40.85, 10, 'h'], ['Bari', 16.87, 41.12, 3], ['Tarent', 17.23, 40.47, 4], ['Reggio Calabria', 15.65, 38.11, 2, 'm'], ['Palermo', 13.36, 38.12, 5, 'h'],
  ['Cagliari', 9.11, 39.22, 2, 'h'], ['Rhodos', 28.00, 36.20, 2, 'h', { r: 'BAL' }],
]);
G('YUG', 'BAL', [
  ['Belgrad', 20.46, 44.82, 12], ['Zagreb', 15.98, 45.81, 6, 'h'], ['Laibach', 14.51, 46.05, 3, 'm'], ['Sarajevo', 18.41, 43.86, 3, 'm'], ['Split', 16.44, 43.51, 2, 'm'],
  ['Skopje', 21.43, 42.00, 2, 'm'], ['Nisch', 21.90, 43.32, 2, 'h'], ['Novi Sad', 19.83, 45.25, 2], ['Cetinje', 19.26, 42.44, 1, 'm'],
]);
G('HUN', 'BAL', [['Budapest', 19.04, 47.50, 15, 'u'], ['Debrecen', 21.63, 47.53, 3], ['Fünfkirchen', 18.23, 46.07, 2, 'h']]);
G('ROM', 'BAL', [
  ['Bukarest', 26.10, 44.43, 12], ['Ploiești', 26.02, 44.94, 6, 'h'], ['Konstanza', 28.63, 44.18, 4], ['Klausenburg', 23.60, 46.77, 4, 'h'], ['Kronstadt', 25.60, 45.65, 3, 'm'],
  ['Temeswar', 21.23, 45.75, 3], ['Jassy', 27.60, 47.16, 3, 'h'], ['Kischinau', 28.86, 47.01, 3], ['Czernowitz', 25.94, 48.29, 2, 'h'], ['Craiova', 23.80, 44.33, 2],
]);
G('BUL', 'BAL', [['Sofia', 23.32, 42.70, 10, 'm'], ['Plowdiw', 24.75, 42.14, 3, 'h'], ['Warna', 27.91, 43.20, 3]]);
G('GRE', 'BAL', [['Athen', 23.73, 37.98, 12, 'h'], ['Saloniki', 22.94, 40.64, 5, 'h'], ['Patras', 21.73, 38.25, 2, 'm'], ['Ioannina', 20.85, 39.66, 1, 'm'], ['Kavala', 24.40, 40.94, 1, 'h'], ['Heraklion', 25.13, 35.34, 2, 'm']]);
G('ALB', 'BAL', [['Tirana', 19.82, 41.33, 4, 'm']]);
G('TUR', 'ANA', [
  ['Istanbul', 28.98, 41.01, 12, 'u'], ['Edirne', 26.56, 41.68, 2], ['Bursa', 29.06, 40.19, 3, 'h'], ['Ankara', 32.86, 39.93, 10, 'h'], ['Izmir', 27.14, 38.42, 5, 'h'],
  ['Antalya', 30.70, 36.90, 1, 'm'], ['Konya', 32.48, 37.87, 2, 'h'], ['Adana', 35.32, 37.00, 3], ['Samsun', 36.33, 41.29, 2, 'm'], ['Trabzon', 39.72, 41.00, 1, 'm'],
  ['Erzurum', 41.27, 39.90, 2, 'm'], ['Diyarbakir', 40.23, 37.91, 2, 'm'],
]);

// ======================= SOWJETUNION =======================
G('SOV', 'NRU', [
  ['Leningrad', 30.31, 59.94, 20, 'u'], ['Murmansk', 33.08, 68.97, 4, 'f'], ['Petrosawodsk', 34.35, 61.79, 2, 'f'], ['Archangelsk', 40.54, 64.54, 3, 'f'],
  ['Pskow', 28.33, 57.82, 2, 'f'], ['Nowgorod', 31.27, 58.52, 2, 's'], ['Wologda', 39.89, 59.22, 2, 'f'], ['Syktywkar', 50.84, 61.67, 1, 'f'],
]);
G('SOV', 'WRU', [
  ['Moskau', 37.62, 55.75, 40, 'u'], ['Kalinin', 35.90, 56.86, 3, 'f'], ['Jaroslawl', 39.87, 57.63, 3, 'f'], ['Smolensk', 32.05, 54.78, 5, 'f'], ['Brjansk', 34.37, 53.25, 2, 'f'],
  ['Tula', 37.62, 54.20, 4], ['Rjasan', 39.74, 54.63, 2], ['Orjol', 36.07, 52.97, 2], ['Kursk', 36.19, 51.73, 4], ['Woronesch', 39.20, 51.67, 4],
  ['Tambow', 41.45, 52.72, 2], ['Minsk', 27.56, 53.90, 8, 'f'], ['Witebsk', 30.20, 55.19, 3, 'f'], ['Gomel', 31.00, 52.43, 3, 's'],
]);
G('SOV', 'UKR', [
  ['Kiew', 30.52, 50.45, 20, 'u'], ['Schytomyr', 28.66, 50.25, 2], ['Winniza', 28.47, 49.23, 2], ['Odessa', 30.73, 46.48, 8], ['Cherson', 32.62, 46.64, 3],
  ['Dnjepropetrowsk', 35.05, 48.46, 8], ['Saporischschja', 35.14, 47.84, 4], ['Charkow', 36.23, 49.99, 12, 'u'], ['Poltawa', 34.55, 49.59, 2],
  ['Tschernigow', 31.29, 51.50, 2, 'f'], ['Stalino', 37.80, 48.00, 8], ['Sewastopol', 33.52, 44.62, 6, 'h'],
]);
G('SOV', 'SRU', [
  ['Stalingrad', 44.52, 48.71, 10, 'u'], ['Rostow', 39.72, 47.23, 6], ['Krasnodar', 38.98, 45.04, 4], ['Stawropol', 41.97, 45.04, 2], ['Grosny', 45.69, 43.32, 4, 'm'],
  ['Machatschkala', 47.50, 42.98, 2, 'm'], ['Astrachan', 48.03, 46.35, 3, 's'], ['Elista', 44.27, 46.31, 1, 'd'], ['Tiflis', 44.83, 41.72, 5, 'm'],
  ['Eriwan', 44.51, 40.18, 3, 'm'], ['Baku', 49.87, 40.41, 12, 'h'],
]);
G('SOV', 'URA', [
  ['Gorki', 44.00, 56.33, 8], ['Kasan', 49.12, 55.79, 5], ['Kuibyschew', 50.15, 53.20, 6], ['Saratow', 46.03, 51.53, 4], ['Pensa', 45.00, 53.20, 2],
  ['Kirow', 49.67, 58.60, 2, 'f'], ['Molotow', 56.23, 58.01, 4, 'f'], ['Ufa', 55.97, 54.74, 4, 'h'], ['Tschkalow', 55.10, 51.77, 2], ['Swerdlowsk', 60.60, 56.84, 8, 'h'],
  ['Tscheljabinsk', 61.40, 55.16, 6, 'h'],
]);
G('SOV', 'CAS', [
  ['Alma-Ata', 76.95, 43.24, 3, 'm'], ['Karaganda', 73.10, 49.80, 3, 'd'], ['Aktjubinsk', 57.17, 50.28, 1, 'd'], ['Gurjew', 51.92, 47.12, 2, 'd'], ['Kysyl-Orda', 65.50, 44.85, 1, 'd'],
  ['Petropawlowsk', 69.14, 54.87, 1], ['Semipalatinsk', 80.25, 50.41, 1, 'd'], ['Taschkent', 69.24, 41.30, 5], ['Samarkand', 66.96, 39.65, 2, 'd'],
  ['Aschchabad', 58.38, 37.95, 2, 'd'], ['Stalinabad', 68.78, 38.56, 1, 'm'], ['Frunse', 74.59, 42.87, 1, 'm'],
]);
G('SOV', 'SIB', [
  ['Tjumen', 65.53, 57.15, 2, 'f'], ['Omsk', 73.37, 54.99, 4], ['Nowosibirsk', 82.93, 55.03, 6, 'f'], ['Stalinsk', 87.11, 53.76, 4, 'h'], ['Barnaul', 83.78, 53.35, 2],
  ['Krasnojarsk', 92.87, 56.01, 3, 'f'], ['Norilsk', 88.20, 69.35, 1, 'f'], ['Irkutsk', 104.28, 52.29, 4, 'f'],
]);
G('SOV', 'FEA', [
  ['Ulan-Ude', 107.60, 51.83, 2, 'm'], ['Tschita', 113.50, 52.03, 3, 'm'], ['Jakutsk', 129.73, 62.03, 1, 'f'], ['Blagoweschtschensk', 127.53, 50.29, 2, 'f'],
  ['Chabarowsk', 135.07, 48.48, 4, 'f'], ['Wladiwostok', 131.89, 43.12, 8, 'h'], ['Magadan', 150.80, 59.57, 1, 'm'], ['Petropawlowsk-Kamtschatski', 158.65, 53.02, 1, 'm'],
  ['Alexandrowsk', 142.16, 50.90, 1, 'f'],
]);
G('MON', 'WCH', [['Ulan Bator', 106.92, 47.92, 3, 'h'], ['Chowd', 91.64, 48.00, 1, 'm'], ['Tschoibalsan', 114.50, 48.07, 1, 'd']]);

// ======================= NAHER OSTEN =======================
G('IRQ', 'MEA', [['Bagdad', 44.36, 33.31, 6, 'd'], ['Mossul', 43.13, 36.34, 3, 'h'], ['Basra', 47.78, 30.51, 3, 's']]);
G('PER', 'PER', [
  ['Teheran', 51.39, 35.69, 8, 'm'], ['Täbris', 46.29, 38.08, 3, 'm'], ['Abadan', 48.68, 31.32, 5, 'd'], ['Isfahan', 51.67, 32.65, 2, 'm'], ['Schiras', 52.53, 29.59, 2, 'm'],
  ['Maschhad', 59.61, 36.30, 2, 'd'], ['Kerman', 57.08, 30.28, 1, 'd'], ['Bandar Abbas', 56.27, 27.19, 1, 'd'],
]);
G('AFG', 'PER', [['Kabul', 69.17, 34.53, 4, 'm'], ['Herat', 62.20, 34.35, 1, 'd'], ['Kandahar', 65.71, 31.61, 1, 'd']]);
G('SAU', 'MEA', [['Riad', 46.72, 24.69, 4, 'd'], ['Mekka', 39.83, 21.42, 3, 'd'], ['Dhahran', 50.10, 26.30, 2, 'd'], ['Tabuk', 36.57, 28.38, 1, 'd']]);
G('YEM', 'MEA', [['Sanaa', 44.21, 15.35, 2, 'm']]);
G('ENG', 'MEA', [['Aden', 45.04, 12.80, 3, 'd'], ['Maskat', 58.40, 23.60, 1, 'd'], ['Kuwait', 47.98, 29.37, 2, 'd'], ['Jerusalem', 35.21, 31.77, 4, 'h'], ['Amman', 35.93, 31.95, 2, 'd'], ['Nikosia', 33.36, 35.17, 2, 'h']]);
G('FRA', 'MEA', [['Damaskus', 36.29, 33.51, 4, 'd'], ['Beirut', 35.50, 33.89, 3, 'm'], ['Aleppo', 37.16, 36.20, 3], ['Deir ez-Zor', 40.14, 35.33, 1, 'd']]);
G('ENG', 'EGY', [
  ['Kairo', 31.24, 30.04, 12, 'd'], ['Alexandria', 29.92, 31.20, 8, 'd'], ['El Alamein', 27.24, 31.35, 2, 'd'], ['Suez', 32.55, 29.97, 8, 'd'], ['Sinai', 33.80, 31.13, 1, 'd'],
  ['Assuan', 32.90, 24.09, 2, 'd'], ['Charga', 30.55, 25.44, 1, 'd'], ['Khartum', 32.53, 15.50, 4, 'd'], ['Port Sudan', 37.22, 19.62, 2, 'd'], ['El Fascher', 25.35, 13.63, 1, 'd'],
  ['El Obeid', 30.22, 13.18, 1, 'd'], ['Dschuba', 31.58, 4.85, 1, 's'],
]);

// ======================= AFRIKA =======================
G('FRA', 'NAF', [
  ['Algier', 3.06, 36.75, 8, 'h'], ['Oran', -0.63, 35.70, 4, 'h'], ['Constantine', 6.61, 36.37, 3, 'm'], ['Tunis', 10.18, 36.80, 6, 'h'], ['Sfax', 10.76, 34.74, 2, 'd'],
  ['Casablanca', -7.59, 33.57, 6], ['Marrakesch', -7.99, 31.63, 2, 'm'], ['Fès', -5.00, 34.03, 2, 'm'], ['Colomb-Béchar', -2.22, 31.62, 1, 'd'],
  ['Tamanrasset', 5.52, 22.79, 1, 'd'], ['Ouargla', 5.33, 31.95, 1, 'd'],
]);
G('ITA', 'NAF', [['Tripolis', 13.19, 32.89, 4, 'd'], ['Bengasi', 20.07, 32.12, 3, 'd'], ['Tobruk', 23.96, 32.08, 2, 'd'], ['Sebha', 14.43, 27.04, 1, 'd']]);
G('ENG', 'ITA', [['Malta', 14.51, 35.90, 4, 'u'], ['Gibraltar', -5.35, 36.14, 5, 'u', { r: 'IBE' }]]);
G('FRA', 'WAF', [
  ['Dakar', -17.44, 14.69, 5], ['Bamako', -8.00, 12.64, 1], ['Timbuktu', -3.00, 16.77, 1, 'd'], ['Niamey', 2.11, 13.51, 1, 'd'], ['Agadez', 7.99, 16.97, 1, 'd'],
  ['Abidjan', -4.03, 5.36, 2, 'j'], ['Conakry', -13.68, 9.64, 1, 'j'], ['Ouagadougou', -1.52, 12.37, 1], ['Cotonou', 2.42, 6.37, 1, 'j'], ['Atar', -13.05, 20.52, 1, 'd'],
  ['Fort-Lamy', 15.04, 12.13, 2, 'd', { r: 'CAF' }], ['Faya-Largeau', 19.11, 17.93, 1, 'd', { r: 'CAF' }],
]);
G('ENG', 'WAF', [['Lagos', 3.38, 6.52, 4, 'j'], ['Kano', 8.52, 12.00, 2], ['Accra', -0.19, 5.60, 3, 'j'], ['Freetown', -13.23, 8.48, 2, 'j']]);
G('LIB', 'WAF', [['Monrovia', -10.80, 6.30, 2, 'j']]);
G('POR', 'WAF', [['Bissau', -15.60, 11.86, 1, 'j']]);
G('FRA', 'CAF', [['Brazzaville', 15.28, -4.27, 2, 'j'], ['Libreville', 9.45, 0.39, 1, 'j'], ['Bangui', 18.56, 4.36, 1, 'j'], ['Duala', 9.70, 4.05, 2, 'j']]);
G('BEL', 'CAF', [['Léopoldville', 15.31, -4.33, 4, 'j'], ['Stanleyville', 25.20, 0.52, 2, 'j'], ['Elisabethville', 27.48, -11.66, 3, 'h'], ['Costermansville', 28.86, -2.50, 1, 'm'], ['Luluabourg', 22.40, -5.90, 1, 'j']]);
G('POR', 'CAF', [['Luanda', 13.23, -8.84, 3], ['Nova Lisboa', 15.74, -12.78, 1, 'h'], ['Lourenço Marques', 32.57, -25.97, 3, 'p', { r: 'SAF' }], ['Beira', 34.84, -19.84, 1, 'p', { r: 'SAF' }], ['Nampula', 39.27, -15.12, 1, 'p', { r: 'EAF' }]]);
G('ENG', 'EAF', [
  ['Nairobi', 36.82, -1.29, 4, 'h'], ['Mombasa', 39.66, -4.05, 3], ['Kampala', 32.58, 0.32, 2, 'h'], ['Daressalam', 39.27, -6.80, 3], ['Tabora', 32.80, -5.02, 1],
  ['Berbera', 45.01, 10.44, 1, 'd'], ['Lusaka', 28.28, -15.42, 2, 'p', { r: 'SAF' }], ['Salisbury', 31.05, -17.83, 3, 'h', { r: 'SAF' }], ['Blantyre', 35.00, -15.79, 1, 'h', { r: 'SAF' }],
  ['Francistown', 27.51, -21.17, 1, 'd', { r: 'SAF' }],
]);
G('FRA', 'EAF', [['Dschibuti', 43.15, 11.59, 2, 'd'], ['Tananarive', 47.52, -18.91, 3, 'h'], ['Diego Suarez', 49.29, -12.28, 2, 'j']]);
G('ITA', 'EAF', [['Asmara', 38.93, 15.34, 2, 'm'], ['Mogadischu', 45.34, 2.05, 2, 'd'], ['Gaalkacyo', 47.43, 6.77, 1, 'd']]);
G('ETH', 'EAF', [['Addis Abeba', 38.75, 9.03, 8, 'm'], ['Harar', 42.80, 9.35, 2, 'h'], ['Gondar', 37.47, 12.60, 2, 'm'], ['Sidamo', 37.55, 6.03, 1, 'f']]);
G('SAF', 'SAF', [['Pretoria', 28.19, -25.75, 12, 'h'], ['Kapstadt', 18.42, -33.92, 8, 'h'], ['Durban', 31.03, -29.86, 5, 'h'], ['Bloemfontein', 26.20, -29.10, 2], ['Port Elizabeth', 25.60, -33.96, 2, 'h'], ['Windhuk', 17.08, -22.56, 2, 'd']]);

// ======================= ASIEN =======================
G('RAJ', 'IND', [
  ['Delhi', 77.21, 28.61, 15], ['Bombay', 72.88, 19.08, 12, 'u'], ['Kalkutta', 88.36, 22.57, 12, 'u'], ['Madras', 80.27, 13.08, 8], ['Karatschi', 67.01, 24.86, 6, 'd'],
  ['Lahore', 74.34, 31.55, 6], ['Peschawar', 71.58, 34.01, 3, 'm'], ['Quetta', 67.00, 30.18, 1, 'm'], ['Srinagar', 74.80, 34.08, 1, 'm'], ['Lucknow', 80.95, 26.85, 5],
  ['Patna', 85.14, 25.59, 4], ['Bhopal', 77.41, 23.26, 3, 'h'], ['Hyderabad', 78.49, 17.39, 5, 'h'], ['Bangalore', 77.59, 12.97, 4, 'h'], ['Ahmedabad', 72.57, 23.02, 4],
  ['Jaipur', 75.79, 26.91, 2, 'd'], ['Cochin', 76.27, 9.93, 2, 'j'], ['Cuttack', 85.83, 20.46, 2, 'j'], ['Dacca', 90.41, 23.81, 5, 's'], ['Gauhati', 91.74, 26.14, 2, 'j'],
  ['Imphal', 93.94, 24.82, 1, 'm'], ['Rangun', 96.16, 16.84, 6, 'j', { r: 'SEA' }], ['Mandalay', 96.08, 21.97, 3, 'j', { r: 'SEA' }],
  ['Myitkyina', 97.40, 25.38, 1, 'm', { r: 'SEA' }],
]);
G('NEP', 'IND', [['Kathmandu', 85.32, 27.72, 2, 'm']]);
G('TIB', 'WCH', [['Lhasa', 91.14, 29.65, 2, 'm']]);
G('SIK', 'WCH', [['Urumtschi', 87.62, 43.83, 2, 'd'], ['Kaschgar', 75.99, 39.47, 1, 'm']]);
G('CHI', 'NCH', [
  ['Peking', 116.40, 39.90, 12], ['Tientsin', 117.20, 39.13, 6], ['Tsingtau', 120.38, 36.07, 6, 'h'], ['Taiyuan', 112.55, 37.87, 3, 'm'], ['Zhengzhou', 113.63, 34.75, 4],
  ['Hohhot', 111.75, 40.84, 2, 'd'], ['Lanzhou', 103.83, 36.06, 2, 'm', { r: 'WCH' }], ['Xining', 101.78, 36.62, 1, 'm', { r: 'WCH' }], ['Yinchuan', 106.23, 38.49, 1, 'd', { r: 'WCH' }],
]);
G('CHI', 'SCH', [
  ['Nanking', 118.80, 32.06, 20], ['Schanghai', 121.47, 31.23, 15, 'u'], ['Hefei', 117.23, 31.82, 3], ['Wuhan', 114.30, 30.59, 10], ['Changsha', 112.94, 28.23, 5, 'h'],
  ['Nanchang', 115.86, 28.68, 3, 'h'], ['Hangzhou', 120.16, 30.27, 4, 'h'], ['Fuzhou', 119.30, 26.07, 3, 'm'], ['Kanton', 113.26, 23.13, 10, 'h'], ['Nanning', 108.37, 22.82, 3, 'h'],
  ['Kunming', 102.83, 24.88, 4, 'm'], ['Guiyang', 106.63, 26.65, 2, 'm'], ['Tschungking', 106.55, 29.56, 10, 'm'], ['Chengdu', 104.07, 30.57, 6, 'h'], ['Haikou', 110.35, 20.02, 1, 'j'],
]);
G('PRC', 'NCH', [['Yan\'an', 109.49, 36.60, 5, 'm']]);
G('MAN', 'NCH', [['Mukden', 123.43, 41.80, 8], ['Hsinking', 125.32, 43.82, 8], ['Harbin', 126.64, 45.76, 6, 'f'], ['Hailar', 119.75, 49.21, 1, 'd']]);
G('JAP', 'JPN', [
  ['Tokio', 139.69, 35.69, 30, 'u'], ['Osaka', 135.50, 34.69, 15, 'u'], ['Nagoya', 136.91, 35.18, 8, 'h'], ['Hiroshima', 132.46, 34.39, 5, 'h'], ['Fukuoka', 130.40, 33.59, 6, 'h'],
  ['Sendai', 140.87, 38.27, 4, 'h'], ['Sapporo', 141.35, 43.06, 4, 'f'], ['Niigata', 139.02, 37.90, 2, 'm'], ['Naha', 127.68, 26.21, 1, 'h'], ['Keijo', 126.98, 37.57, 8, 'h'],
  ['Fusan', 129.08, 35.18, 4, 'h'], ['Heijo', 125.75, 39.03, 5, 'h'], ['Seishin', 129.78, 41.80, 2, 'm'], ['Toyohara', 142.73, 46.96, 2, 'f'], ['Taihoku', 121.56, 25.03, 4, 'm', { r: 'SCH' }],
]);
G('SIA', 'SEA', [['Bangkok', 100.50, 13.75, 8], ['Chiang Mai', 98.98, 18.79, 2, 'm'], ['Khorat', 102.10, 14.97, 2, 'j'], ['Songkhla', 100.60, 7.20, 1, 'j']]);
G('FRA', 'SEA', [['Hanoi', 105.85, 21.03, 5, 'j'], ['Saigon', 106.70, 10.78, 5, 'j'], ['Hué', 107.59, 16.46, 2, 'j'], ['Phnom Penh', 104.92, 11.56, 2, 'j'], ['Vientiane', 102.60, 17.97, 1, 'm']]);
G('ENG', 'SEA', [['Singapur', 103.82, 1.35, 10, 'u'], ['Kuala Lumpur', 101.69, 3.14, 4, 'j'], ['Kuching', 110.34, 1.55, 1, 'j', { r: 'INS' }], ['Hongkong', 114.17, 22.32, 6, 'u', { r: 'SCH' }]]);
G('HOL', 'INS', [
  ['Batavia', 106.85, -6.21, 8, 'j'], ['Surabaja', 112.75, -7.26, 5, 'j'], ['Palembang', 104.75, -2.98, 5, 'j'], ['Medan', 98.67, 3.59, 3, 'j'], ['Balikpapan', 116.83, -1.27, 4, 'j'],
  ['Pontianak', 109.33, -0.03, 1, 'j'], ['Makassar', 119.43, -5.15, 2, 'j'], ['Ambon', 128.18, -3.70, 1, 'j'], ['Hollandia', 140.70, -2.53, 1, 'j'], ['Kupang', 123.60, -10.17, 1, 'h'],
]);
G('USA', 'INS', [['Manila', 120.98, 14.60, 8, 'j'], ['Davao', 125.61, 7.07, 2, 'j'], ['Cebu', 123.89, 10.32, 2, 'j']]);
G('AST', 'OCE', [
  ['Sydney', 151.21, -33.87, 10], ['Melbourne', 144.96, -37.81, 8], ['Brisbane', 153.03, -27.47, 4], ['Adelaide', 138.60, -34.93, 3, 'd'], ['Perth', 115.86, -31.95, 3, 'd'],
  ['Darwin', 130.84, -12.46, 2, 'd'], ['Hobart', 147.33, -42.88, 1, 'f'], ['Alice Springs', 133.88, -23.70, 1, 'd'], ['Townsville', 146.80, -19.26, 1], ['Broome', 122.23, -17.96, 1, 'd'], ['Port Moresby', 147.18, -9.44, 2, 'j', { r: 'INS' }], ['Rabaul', 152.18, -4.20, 2, 'j', { r: 'INS' }],
]);
G('NZL', 'OCE', [['Wellington', 174.78, -41.29, 5, 'h'], ['Auckland', 174.76, -36.85, 4, 'h'], ['Christchurch', 172.64, -43.53, 2, 'h']]);
G('ENG', 'IND', [['Colombo', 79.86, 6.93, 3, 'j']]);
G('ENG', 'CAN', [['St. John\'s', -52.71, 47.56, 2, 'f']]);
G('ENG', 'OCE', [['Suva', 178.44, -18.14, 1, 'j'], ['Guadalcanal', 160.00, -9.50, 1, 'j', { r: 'INS' }]]);
G('FRA', 'OCE', [['Nouméa', 166.45, -22.28, 1, 'h']]);

// ======================= AMERIKA =======================
G('USA', 'ENA', [
  ['Washington', -77.04, 38.90, 30], ['New York', -73.85, 41.00, 28, 'u'], ['Buffalo', -78.88, 42.89, 3, 'f'], ['Boston', -71.06, 42.36, 10, 'f'], ['Philadelphia', -75.17, 39.95, 8, 'h'], ['Pittsburgh', -80.00, 40.44, 6, 'h'], ['Norfolk', -76.29, 36.85, 5],
  ['Raleigh', -78.64, 35.78, 3, 'f'], ['Atlanta', -84.39, 33.75, 5, 'f'], ['Miami', -80.19, 25.76, 3, 's'], ['New Orleans', -90.07, 29.95, 5, 's'], ['Nashville', -86.78, 36.16, 3, 'h'],
  ['Cleveland', -81.69, 41.50, 8], ['Detroit', -83.05, 42.33, 12, 'u'], ['Chicago', -87.63, 41.88, 15, 'u'], ['St. Louis', -90.60, 38.60, 5], ['Minneapolis', -93.27, 44.98, 4, 'f'],
]);
G('USA', 'WNA', [
  ['Houston', -95.37, 29.76, 6], ['Dallas', -96.80, 32.78, 4], ['El Paso', -103.50, 31.00, 1, 'd'], ['Oklahoma City', -97.52, 35.47, 3], ['Omaha', -95.94, 41.26, 2], ['Fargo', -97.40, 46.90, 1], ['Denver', -104.99, 39.74, 3, 'm'],
  ['Albuquerque', -106.65, 35.08, 1, 'd'], ['Phoenix', -112.07, 33.45, 1, 'd'], ['Salt Lake City', -111.89, 40.76, 1, 'm'], ['Las Vegas', -115.14, 36.17, 1, 'd'],
  ['Helena', -112.04, 46.59, 1, 'm'], ['Los Angeles', -118.24, 34.05, 8, 'h'], ['San Francisco', -122.42, 37.77, 8, 'h'], ['Portland', -122.68, 45.52, 2, 'f'], ['Seattle', -122.33, 47.61, 5, 'f'],
  ['Anchorage', -149.90, 61.22, 2, 'm'], ['Honolulu', -157.86, 21.31, 6, 'h', { r: 'OCE' }], ['San Juan', -66.11, 18.47, 1, 'h', { r: 'CAM' }],
]);
G('CAN', 'CAN', [
  ['Ottawa', -75.70, 45.42, 8, 'f'], ['Toronto', -79.38, 43.65, 8], ['Thunder Bay', -89.25, 48.38, 1, 'f'], ['Montreal', -73.57, 45.50, 8, 'f'], ['Québec', -71.21, 46.81, 3, 'f', { ext: [[-72.00, 52.00]] }], ['Halifax', -63.57, 44.65, 4, 'f'], ['Winnipeg', -97.14, 49.90, 3],
  ['Regina', -104.62, 50.45, 1], ['Edmonton', -113.49, 53.55, 2], ['Vancouver', -123.12, 49.28, 4, 'm'], ['Whitehorse', -135.06, 60.72, 1, 'm'], ['Yellowknife', -114.37, 62.45, 1, 'f'],
]);
G('MEX', 'CAM', [
  ['Mexiko-Stadt', -99.13, 19.43, 10, 'm'], ['Guadalajara', -103.35, 20.67, 3, 'h'], ['Monterrey', -100.32, 25.69, 3, 'd'], ['Veracruz', -96.13, 19.17, 3, 'j'], ['Mérida', -89.59, 20.97, 1, 'j'],
  ['Chihuahua', -106.09, 28.63, 1, 'd'], ['Hermosillo', -110.96, 29.07, 1, 'd'], ['Oaxaca', -96.73, 17.07, 1, 'm'],
]);
G('GUA', 'CAM', [['Guatemala', -90.51, 14.63, 2, 'j']]);
G('SAL', 'CAM', [['San Salvador', -89.19, 13.69, 1, 'h']]);
G('HON', 'CAM', [['Tegucigalpa', -87.19, 14.07, 1, 'm']]);
G('NIC', 'CAM', [['Managua', -86.25, 12.13, 1, 'j']]);
G('COS', 'CAM', [['San José', -84.09, 9.93, 1, 'm']]);
G('PAN', 'CAM', [['Panama', -79.52, 8.98, 4, 'j']]);
G('CUB', 'CAM', [['Havanna', -82.37, 23.11, 4], ['Santiago de Cuba', -75.82, 20.02, 1, 'h']]);
G('HAI', 'CAM', [['Port-au-Prince', -72.34, 18.59, 1, 'h']]);
G('DOM', 'CAM', [['Santo Domingo', -69.93, 18.49, 1, 'h']]);
G('ENG', 'CAM', [['Kingston', -76.79, 18.00, 1, 'h'], ['Belize', -88.20, 17.50, 1, 'j'], ['Georgetown', -58.16, 6.80, 1, 'j', { r: 'NSA' }], ['Port Stanley', -57.85, -51.70, 1, 'h', { r: 'SSA' }]]);
G('COL', 'NSA', [['Bogotá', -74.07, 4.71, 6, 'm'], ['Medellín', -75.56, 6.24, 2, 'm'], ['Barranquilla', -74.80, 10.97, 2]]);
G('VEN', 'NSA', [['Caracas', -66.90, 10.48, 5, 'h'], ['Maracaibo', -71.64, 10.65, 5], ['Ciudad Bolívar', -63.55, 8.12, 1, 'j']]);
G('HOL', 'NSA', [['Paramaribo', -55.20, 5.85, 2, 'j']]);
G('FRA', 'NSA', [['Cayenne', -52.33, 4.93, 1, 'j']]);
G('ECU', 'NSA', [['Quito', -78.47, -0.18, 3, 'm']]);
G('PRU', 'NSA', [['Lima', -77.04, -12.05, 6, 'h'], ['Cusco', -71.97, -13.53, 1, 'm'], ['Iquitos', -73.25, -3.75, 1, 'j']]);
G('BRA', 'NSA', [
  ['Rio de Janeiro', -43.17, -22.91, 15, 'h', { r: 'SSA' }], ['São Paulo', -46.63, -23.55, 12, 'h', { r: 'SSA' }], ['Belo Horizonte', -43.94, -19.92, 4, 'h', { r: 'SSA' }],
  ['Salvador', -38.50, -12.97, 4], ['Recife', -34.88, -8.05, 4], ['Fortaleza', -38.54, -3.72, 2], ['Belém', -48.50, -1.46, 2, 'j'], ['Manaus', -60.02, -3.12, 2, 'j'],
  ['Porto Alegre', -51.23, -30.03, 4, 'p', { r: 'SSA' }], ['Curitiba', -49.27, -25.43, 2, 'h', { r: 'SSA' }], ['Cuiabá', -56.10, -15.60, 1, 'j'], ['Goiânia', -49.25, -16.69, 1],
  ['São Luís', -44.30, -2.53, 1, 'j'], ['Porto Velho', -63.90, -8.76, 1, 'j'],
]);
G('BOL', 'SSA', [['La Paz', -68.15, -16.50, 3, 'm'], ['Santa Cruz', -63.18, -17.78, 1, 'j']]);
G('PAR', 'SSA', [['Asunción', -57.58, -25.26, 2]]);
G('URG', 'SSA', [['Montevideo', -56.16, -34.90, 4]]);
G('CHL', 'SSA', [['Santiago', -70.67, -33.45, 8, 'h'], ['Antofagasta', -70.40, -23.65, 2, 'd'], ['Concepción', -73.05, -36.83, 2, 'f'], ['Punta Arenas', -70.92, -53.16, 1, 'm']]);
G('ARG', 'SSA', [
  ['Buenos Aires', -58.38, -34.60, 15], ['Córdoba', -64.18, -31.42, 4], ['Rosario', -60.64, -32.95, 4], ['Mendoza', -68.84, -32.89, 2, 'm'], ['Tucumán', -65.22, -26.82, 1, 'h'],
  ['Corrientes', -58.83, -27.47, 1, 's'], ['Neuquén', -68.06, -38.95, 1, 'd'], ['Comodoro Rivadavia', -67.50, -45.86, 2, 'd'],
]);

// ---- Meerengen (Landverbindung über Wasser) ----
const STRAITS = [
  ['Kopenhagen', 'Nordschleswig'],
  ['Kopenhagen', 'Aarhus'], ['Reggio Calabria', 'Palermo'], ['Sewastopol', 'Krasnodar'], ['Hiroshima', 'Fukuoka'], ['Sapporo', 'Sendai'],
  ['Singapur', 'Kuala Lumpur'],
];

// ---- Seezonen: Name, Ankerpunkte [lon,lat] (erster = Anzeigeposition) ----
const SEAS = [
  ['Nordsee', [[3, 56], [2.5, 53.2], [0, 58.5], [6.5, 54.8], [8.0, 54.2]]],
  ['Ärmelkanal', [[-1.5, 50.1], [1.2, 50.7], [-4, 49.4]]],
  ['Westliche Zufahrten', [[-10, 50.5], [-5.2, 53.7], [-9.5, 56], [-13, 54]]],
  ['Norwegische See', [[3, 65], [-3, 62], [10, 69.5]]],
  ['Barentssee', [[38, 72], [26, 72.5], [38, 65.8], [50, 70]]],
  ['Kattegat', [[11.2, 57.2], [9.5, 57.9], [11.6, 56.0]]],
  ['Ostsee', [[18.5, 56.5], [13.7, 55.05], [11.2, 54.4], [20, 59.2], [20, 62], [22.5, 64.5], [25.5, 59.8], [23, 57.6], [19.5, 54.8]]],
  ['Biskaya', [[-5, 45.5], [-2.5, 44.5], [-8, 47]]],
  ['Iberische Küste', [[-11.5, 40], [-9, 36], [-12, 44]]],
  ['Westliches Mittelmeer', [[4, 39], [5, 42], [7.5, 38], [-2.5, 36], [0.8, 39.5]]],
  ['Tyrrhenisches Meer', [[11.5, 40.3], [9.3, 43.5], [13.5, 39]]],
  ['Zentrales Mittelmeer', [[18, 36], [13, 34.5], [16, 33], [19.5, 38.8], [22, 34.5]]],
  ['Adria', [[15, 43], [18, 41.3], [13.2, 44.8]]],
  ['Ägäis', [[25, 38], [24.5, 36.3], [25.0, 40.3], [27, 36.5]]],
  ['Östliches Mittelmeer', [[30, 33.3], [34.3, 34.5], [27, 33.5], [33, 32.2], [35, 36]]],
  ['Schwarzes Meer', [[34, 43.3], [30.5, 44.8], [38.5, 43], [36.5, 46], [29, 42.3], [32, 46]]],
  ['Rotes Meer', [[38, 20], [34.2, 27], [42, 14.5], [36, 23.5]]],
  ['Golf von Aden', [[50, 13], [46, 12], [56, 15]]],
  ['Arabisches Meer', [[63, 17], [68, 12], [66, 22], [61, 23], [72, 17], [71, 8]]],
  ['Persischer Golf', [[51.5, 27], [49, 29], [55, 25.5]]],
  ['Nordatlantik', [[-30, 50], [-35, 42], [-24, 57], [-20, 46], [-42, 50]]],
  ['Dänemarkstraße', [[-27, 66.5], [-15, 67], [-38, 62], [-18, 62.5], [-10, 70]]],
  ['Labradorsee', [[-52, 56], [-58, 61], [-47, 48], [-60, 46.5], [-62, 68], [-55, 51]]],
  ['Hudson Bay', [[-85, 59], [-80, 54], [-78, 62.5], [-90, 63]]],
  ['Nordpolarmeer', [[-100, 74], [-140, 71.5], [-165, 71.5], [170, 71], [140, 74], [125, 75], [72, 74], [58, 73.5]]],
  ['US-Ostküste', [[-70, 38], [-67, 42], [-75, 33], [-66, 34], [-78, 30.5]]],
  ['Golf von Mexiko', [[-90, 25], [-94, 21], [-86, 27.5], [-96, 26.5]]],
  ['Karibik', [[-75, 15], [-65, 14], [-83, 18.5], [-80, 11.5], [-62, 17], [-72, 20.8], [-78, 23.5]]],
  ['Sargassosee', [[-55, 28], [-45, 22], [-60, 23], [-45, 33]]],
  ['Kanarenbecken', [[-20, 26], [-20, 16], [-14, 31.5], [-28, 33], [-25, 10]]],
  ['Golf von Guinea', [[0, 2], [5, -2], [-12, 3], [7, 3], [-5, -5], [9, -6]]],
  ['Brasilianische Küste', [[-33, -8], [-38, -22], [-30, 2], [-45, 2], [-25, -18], [-44, -27]]],
  ['Angolabecken', [[5, -18], [10, -26], [-5, -12], [8, -11], [0, -30]]],
  ['La-Plata-Becken', [[-50, -38], [-58, -50], [-50, -33.5], [-40, -45], [-62, -44]]],
  ['Kap der Guten Hoffnung', [[20, -37], [30, -34], [14, -34], [38, -32]]],
  ['Straße von Mosambik', [[41, -18], [45, -27], [52, -15], [42, -11], [52, -23]]],
  ['Somalibecken', [[50, 0], [44, -6], [56, 6], [54, -6], [60, 0]]],
  ['Golf von Bengalen', [[88, 15], [84, 10], [94, 12], [90, 19.5], [82, 15.5], [96, 8]]],
  ['Indischer Ozean', [[75, -10], [85, -25], [65, -22], [95, -12], [80, 2], [70, -35], [100, -32], [60, -12], [88, -3]]],
  ['Straße von Malakka', [[99.5, 4], [97, 6.5], [102, 1.8]]],
  ['Javasee', [[110, -5], [116, -5], [106, -4], [113, -8.8], [106, -9]]],
  ['Südchinesisches Meer', [[113, 13], [110, 6], [117, 18], [108.5, 18], [112, 20.5], [111.5, 4.8], [118, 10]]],
  ['Golf von Siam', [[102, 10], [101, 12.3], [103.5, 7.5]]],
  ['Philippinensee', [[130, 18], [128, 10], [135, 25], [125, 14], [138, 12]]],
  ['Celebessee', [[123, 3.5], [121, 6.5], [125.5, 2], [120.3, 2.3]]],
  ['Bandasee', [[127, -5], [132, -6], [123, -8.5], [130, -4.5], [123.6, -5.6], [124.5, 0.2]]],
  ['Arafurasee', [[135, -9.5], [128, -11.5], [139, -12], [124, -13]]],
  ['Ostchinesisches Meer', [[124, 29], [122.5, 33], [127, 31], [121.5, 26.5], [123.5, 24]]],
  ['Gelbes Meer', [[123, 36.5], [120, 38.7], [124, 37.5], [121.5, 35]]],
  ['Japanisches Meer', [[135, 40], [131, 37], [138, 43.5], [130.5, 41], [133, 36]]],
  ['Japanische Ostküste', [[144, 36], [146, 41], [140, 31], [136, 32.5], [150, 44], [134, 29]]],
  ['Ochotskisches Meer', [[148, 53], [144, 47.5], [142, 55.5], [155, 57], [150, 48]]],
  ['Beringmeer', [[178, 58], [-170, 57.5], [166, 56], [-168, 60], [178, 61], [-172, 64.5]]],
  ['Nordpazifik', [[-160, 42], [175, 42], [-145, 47], [160, 46], [-175, 50], [-150, 34], [170, 33], [-170, 33]]],
  ['Golf von Alaska', [[-145, 56.5], [-138, 54], [-152, 55]]],
  ['US-Westküste', [[-128, 40], [-124, 33], [-128, 47], [-134, 34]]],
  ['Mittelamerikanische Pazifikküste', [[-108, 18], [-95, 12], [-110.3, 26.3], [-103, 10], [-87, 8], [-118, 24], [-82, 5.5]]],
  ['Zentralpazifik', [[-160, 20], [-172, 8], [-148, 12], [-140, 25], [-165, -2], [-135, 5], [178, 12], [-150, 0]]],
  ['Mikronesien', [[150, 12], [160, 5], [146, 20], [165, 15], [152, 28], [142, 6], [165, 25], [172, 3]]],
  ['Korallenmeer', [[155, -15], [152, -7.5], [160, -11.5], [148, -12.5], [147, -3.5], [165, -17], [156, -2]]],
  ['Tasmansee', [[160, -38], [155, -30], [165, -45], [152, -42], [172, -33]]],
  ['Südpazifik', [[-175, -20], [-150, -20], [-130, -30], [175, -25], [-160, -40], [178, -44], [-170, -8], [-125, -12], [-140, -45], [175, -10], [-110, -40]]],
  ['Peruanisches Becken', [[-85, -12], [-83, -2], [-90, -24], [-100, -8], [-76, -19], [-105, -25]]],
  ['Chilenische Küste', [[-76, -38], [-78, -50], [-74, -29], [-90, -42], [-72, -56]]],
  ['Große Australische Bucht', [[130, -37], [116, -38], [140, -41], [122, -36], [147, -45.5]]],
  ['Westaustralisches Becken', [[108, -25], [112, -16], [104, -10], [110, -33], [117, -17]]],
];
// Zusätzliche (künstliche) Verbindungen zwischen Seezonen: [A, B, Torprovinz|null]
const SEA_LINKS = [
  ['Östliches Mittelmeer', 'Rotes Meer', 'Suez'],
  ['Karibik', 'Mittelamerikanische Pazifikküste', 'Panama'],
  ['Westliches Mittelmeer', 'Iberische Küste', 'Gibraltar'],
  ['Kattegat', 'Ostsee', 'Kopenhagen'],
  ['Ägäis', 'Schwarzes Meer', 'Istanbul'],
  ['Kattegat', 'Nordsee', null],
  ['Westliches Mittelmeer', 'Zentrales Mittelmeer', null],
];
// Verbindungen, die die automatische Erkennung nicht setzen soll
const SEA_UNLINK = [
  ['Nordsee', 'Ostsee'], ['Ostsee', 'Norwegische See'], ['Ostsee', 'Barentssee'], ['Schwarzes Meer', 'Östliches Mittelmeer'],
  ['Persischer Golf', 'Rotes Meer'], ['Persischer Golf', 'Östliches Mittelmeer'], ['Rotes Meer', 'Zentrales Mittelmeer'],
  ['Karibik', 'Peruanisches Becken'], ['Golf von Mexiko', 'Mittelamerikanische Pazifikküste'], ['Hudson Bay', 'Golf von Mexiko'],
  ['Adria', 'Tyrrhenisches Meer'], ['Biskaya', 'Westliches Mittelmeer'], ['Ärmelkanal', 'Westliches Mittelmeer'],
  ['Golf von Siam', 'Golf von Bengalen'], ['Straße von Malakka', 'Golf von Siam'], ['Japanisches Meer', 'Japanische Ostküste'],
  ['Gelbes Meer', 'Japanisches Meer'], ['Schwarzes Meer', 'Ägäis'], ['Kattegat', 'Ostsee'], ['Golf von Aden', 'Persischer Golf'],
];

// ---- historische Zuordnung feiner und grober Einheiten (tools/map/assign/*.json) ----
// Schlüssel: id einer feinen Einheit (z. B. LTU16) oder adm1_code einer Natural-Earth-Einheit -> [Besitzer, Kernland, Provinz]
const ASSIGN = {};
{
  const fs = require('fs'), path = require('path');
  const dir = path.join(__dirname, 'assign');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : [];
  const names = new Set(SEEDS.map((s) => s.name));
  for (const f of files) {
    let d; try { d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { console.log('WARN Zuordnung unlesbar', f, e.message); continue; }
    for (const ns of d.newSeeds || []) {
      if (names.has(ns.name)) { console.log('WARN neuer Keim existiert schon', ns.name, f); continue; }
      names.add(ns.name);
      SEEDS.push({ name: ns.name, lon: +ns.lon, lat: +ns.lat, vp: Math.max(1, Math.min(5, ns.vp | 0 || 1)), terr: ns.terr || 'p', tag: ns.tag, region: ns.region, opt: {}, ext: [], lock: false, fromAssign: f });
    }
    for (const [k, v] of Object.entries(d.units || {})) {
      if (!Array.isArray(v) || typeof v[0] !== 'string') continue;
      if (ASSIGN[k] && (ASSIGN[k][0] !== v[0] || ASSIGN[k][2] !== v[2])) console.log('WARN doppelte Zuordnung', k, ASSIGN[k].join('/'), 'vs', v.join('/'), f);
      ASSIGN[k] = [v[0], v[1] ? 1 : 0, v[2] || '', f];
    }
  }
}

module.exports = { ADMIN, ISO, REGION, DROP_NAMES, FORCE, CUTS, REGIONS, SEEDS, STRAITS, SEAS, SEA_LINKS, SEA_UNLINK, ASSIGN };
