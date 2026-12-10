/**
 * normy-oleju.js – které normy motorového oleje se týkají daného auta
 *
 * Postavené na obecně známém přiřazení norem k výrobcům aut (stav 12/2026).
 *
 * CO TO UMÍ
 *  - z dlouhého seznamu norem oleje vybrat ty, které se týkají značky auta
 *    (u Toyoty zůstane API / ILSAC / ACEA, zmizí VW, MB, BMW, Porsche…)
 *  - poznat, jestli olej nese normu samotného výrobce auta (VW 504 00 u Škody…)
 *  - ověřit, jestli olej pokrývá požadovanou normu včetně zpětné kompatibility
 *    (API SP pokrývá API SL, MB 229.52 pokrývá 229.31…)
 *
 * CO TO NEUMÍ
 *  - říct, KTEROU normu a viskozitu konkrétní motor vyžaduje. Škoda může chtít
 *    VW 504 00 i VW 508 00 – podle motoru. To je údaj z návodu k obsluze nebo
 *    z dat typu TecRMI / HaynesPro. Až ho budete mít, použijte splnuje().
 */

// ── Pomocné ──────────────────────────────────────────────────────────────
const bezDiakritiky = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const velka = (s) => bezDiakritiky(s).toUpperCase().replace(/\s+/g, ' ').trim();

// ── 1) Rodiny norem ──────────────────────────────────────────────────────
// `vzor` se zkouší na začátek normy (velkými písmeny, bez diakritiky).
export const RODINY = {
  // obecné normy – platí napříč značkami
  ACEA:       { nazev: 'ACEA',  obecna: true, vzor: /^ACEA\b/ },
  API:        { nazev: 'API',   obecna: true, vzor: /^API\b/ },
  ILSAC:      { nazev: 'ILSAC', obecna: true, vzor: /^ILSAC\b/ },
  JASO:       { nazev: 'JASO',  obecna: true, vzor: /^JASO\b/ },

  // normy výrobců aut
  VW:         { nazev: 'Volkswagen',        vzor: /^(VW|VOLKSWAGEN)\b/ },
  PORSCHE:    { nazev: 'Porsche',           vzor: /^PORSCHE\b/ },
  MB:         { nazev: 'Mercedes-Benz',     vzor: /^(MB|MERCEDES|DAIMLER)\b/ },
  BMW:        { nazev: 'BMW',               vzor: /^BMW\b/ },
  PSA:        { nazev: 'PSA',               vzor: /^(PSA|B71)\b/ },
  FIAT:       { nazev: 'Fiat',              vzor: /^(FIAT\b|9\.?55535)/ },
  STELLANTIS: { nazev: 'Stellantis',        vzor: /^(STELLANTIS\b|FPW)/ },
  CHRYSLER:   { nazev: 'Chrysler',          vzor: /^(CHRYSLER\b|MS-?\d)/ },
  GM:         { nazev: 'GM / Opel',         vzor: /^((GM|OPEL|VAUXHALL)\b|DEXOS)/ },
  RENAULT:    { nazev: 'Renault',           vzor: /^(RENAULT\b|RN ?\d)/ },
  FORD:       { nazev: 'Ford',              vzor: /^(FORD\b|WSS)/ },
  VOLVO:      { nazev: 'Volvo',             vzor: /^(VOLVO|VCC)\b/ },
  JLR:        { nazev: 'Jaguar Land Rover', vzor: /^((JLR|JAGUAR|LAND ROVER)\b|STJLR)/ },
  HONDA:      { nazev: 'Honda',             vzor: /^HONDA\b/ },
};

// ── 2) Tabulka značka → rodiny norem ─────────────────────────────────────
// Obecné normy (ACEA, API, ILSAC) se přidávají ke každé značce automaticky.
const OBECNE = ['ACEA', 'API', 'ILSAC'];

export const ZNACKY = {
  // koncern VW
  'VOLKSWAGEN': ['VW'], 'SKODA': ['VW'], 'AUDI': ['VW'], 'SEAT': ['VW'], 'CUPRA': ['VW'],
  'PORSCHE':    ['PORSCHE', 'VW'],

  // Mercedes-Benz a auta s jeho motory
  'MERCEDES BENZ': ['MB'],
  'SMART':      ['MB', 'RENAULT'],          // fortwo / forfour od 2014 mají motory Renault
  'SSANGYONG':  ['MB'], 'KGM': ['MB'],

  // BMW
  'BMW': ['BMW'], 'MINI': ['BMW'],

  // Stellantis
  'PEUGEOT':    ['PSA', 'STELLANTIS'],
  'CITROEN':    ['PSA', 'STELLANTIS'],
  'DS':         ['PSA', 'STELLANTIS'],
  'OPEL':       ['GM', 'PSA', 'STELLANTIS'],  // zhruba do 2019 motory GM, potom PSA
  'FIAT':       ['FIAT', 'STELLANTIS', 'PSA'], // novější modely (600, Doblò…) mají motory PSA
  'ALFA ROMEO': ['FIAT', 'STELLANTIS', 'PSA'],
  'LANCIA':     ['FIAT', 'STELLANTIS', 'PSA'],
  'JEEP':       ['FIAT', 'CHRYSLER', 'STELLANTIS', 'PSA'],
  'CHRYSLER':   ['CHRYSLER', 'FIAT', 'STELLANTIS'],
  'DODGE':      ['CHRYSLER', 'STELLANTIS'],

  // GM
  'CHEVROLET': ['GM'], 'SAAB': ['GM'],

  // Renault–Nissan
  'RENAULT': ['RENAULT'], 'DACIA': ['RENAULT'],
  'NISSAN':  ['RENAULT'],                    // řada motorů (1.5 dCi…) je společná s Renaultem

  // ostatní evropské
  'FORD':       ['FORD'],
  'VOLVO':      ['VOLVO'],
  'JAGUAR':     ['JLR', 'FORD'],             // starší motory z éry Fordu mají normy Ford
  'LAND ROVER': ['JLR', 'FORD'],

  // asijské – vlastní normy prakticky nemají, platí API / ILSAC / ACEA
  'TOYOTA': [], 'LEXUS': [], 'MAZDA': [], 'HYUNDAI': [], 'KIA': [],
  'SUZUKI': [], 'SUBARU': [], 'MITSUBISHI': [], 'ISUZU': [], 'DAIHATSU': [],
  'HONDA':  ['HONDA'],
  'MG':     [],
};

// U těchto značek má API / ILSAC přednost před ACEA a může se objevit JASO.
const ASIJSKE = new Set([
  'TOYOTA', 'LEXUS', 'HONDA', 'MAZDA', 'NISSAN', 'SUZUKI', 'SUBARU',
  'MITSUBISHI', 'HYUNDAI', 'KIA', 'ISUZU', 'DAIHATSU',
]);

const ALIASY = {
  'VW': 'VOLKSWAGEN',
  'MERCEDES': 'MERCEDES BENZ',
  'DS AUTOMOBILES': 'DS',
  'LANDROVER': 'LAND ROVER',
  'SSANG YONG': 'SSANGYONG',
};

// ── 3) Výjimky: auto má motor jiného výrobce ─────────────────────────────
// Rodiny se PŘIDÁVAJÍ k rodinám značky. model / motor se testují na
// „Obchodní označení“ / „Kód motoru“ (velkými písmeny, bez diakritiky).
export const VYJIMKY = [
  { popis: 'Toyota Proace / Proace City – vyrábí Stellantis, motory PSA',
    znacka: 'TOYOTA', model: /PROACE(?!\s*MAX)/, rodiny: ['PSA', 'STELLANTIS'] },
  { popis: 'Toyota Proace Max – základ Fiat Ducato',
    znacka: 'TOYOTA', model: /PROACE\s*MAX/, rodiny: ['FIAT', 'STELLANTIS'] },
  { popis: 'Toyota 1.6 / 2.0 D-4D (1WW, 2WW) – diesely BMW',
    znacka: 'TOYOTA', motor: /^[12]WW/, rodiny: ['BMW'] },
  { popis: 'Toyota Supra od 2019 – motory BMW',
    znacka: 'TOYOTA', model: /SUPRA/, odRoku: 2019, rodiny: ['BMW'] },
  { popis: 'Mitsubishi Colt a ASX od 2023 – Renault Clio / Captur',
    znacka: 'MITSUBISHI', model: /COLT|ASX/, odRoku: 2023, rodiny: ['RENAULT'] },
  { popis: 'Mercedes-Benz Citan – základ Renault Kangoo',
    znacka: 'MERCEDES BENZ', model: /CITAN/, rodiny: ['RENAULT'] },
];

// ── 4) Zpětná kompatibilita ──────────────────────────────────────────────
// [novější, starší] = olej s novější normou smí nahradit starší požadavek.
// Jen přechody, které vydavatelé norem výslovně uvádějí. Co tu není, musí
// sedět přesně. ACEA záměrně chybí: není to žebříček (C6 NENÍ „lepší C3“).
const NAHRAZUJE = [
  // API benzín – každá nová třída je zpětně kompatibilní
  ['API SQ', 'API SP'], ['API SP', 'API SN PLUS'], ['API SN PLUS', 'API SN'],
  ['API SN', 'API SM'], ['API SM', 'API SL'], ['API SL', 'API SJ'],
  // API diesel (těžká vozidla) – CK-4 kryje starší; FA-4 NEKRYJE nic
  ['API CK-4', 'API CJ-4'], ['API CJ-4', 'API CI-4 PLUS'],
  ['API CI-4 PLUS', 'API CI-4'], ['API CI-4', 'API CH-4'],
  // ILSAC – řada „A“ je zpětně kompatibilní; GF-6B a GF-7B (0W-16) NEJSOU
  ['ILSAC GF-7A', 'ILSAC GF-6A'], ['ILSAC GF-6A', 'ILSAC GF-5'],
  ['ILSAC GF-5', 'ILSAC GF-4'], ['ILSAC GF-4', 'ILSAC GF-3'],
  // ILSAC v sobě obsahuje odpovídající třídu API
  ['ILSAC GF-7A', 'API SQ'], ['ILSAC GF-6A', 'API SP'], ['ILSAC GF-5', 'API SN'],
  ['ILSAC GF-4', 'API SM'], ['ILSAC GF-3', 'API SL'],
  // Volkswagen – 508 00 / 509 00 NENAHRAZUJÍ nic
  ['VW 504 00', 'VW 502 00'], ['VW 504 00', 'VW 503 00'], ['VW 504 00', 'VW 503 01'],
  ['VW 507 00', 'VW 505 00'], ['VW 507 00', 'VW 505 01'],
  ['VW 507 00', 'VW 506 00'], ['VW 507 00', 'VW 506 01'],
  // Mercedes-Benz
  ['MB 229.52', 'MB 229.51'], ['MB 229.51', 'MB 229.31'], ['MB 229.5', 'MB 229.3'],
  // Renault
  ['RN17', 'RN0700'], ['RN17', 'RN0710'],
  // GM dexos1
  ['GM dexos1 Gen3', 'GM dexos1 Gen2'], ['GM dexos1 Gen2', 'GM dexos1'],
];

// ── Rozpoznání norem ─────────────────────────────────────────────────────
function rodinaCasti(cast) {
  for (const [id, r] of Object.entries(RODINY)) if (r.vzor.test(cast)) return id;
  return null;
}

const SLOVA_RODIN = /\b(ACEA|API|ILSAC|JASO|VW|VOLKSWAGEN|PORSCHE|MB|MERCEDES|BENZ|DAIMLER|APPROVAL|FREIGABE|BMW|PSA|FIAT|STELLANTIS|CHRYSLER|GM|OPEL|VAUXHALL|RENAULT|FORD|VOLVO|JLR|JAGUAR|LAND|ROVER|HONDA)\b/g;

/** Porovnávací klíč normy: „MB-Approval 229.52“ i „MB 229.52“ → „MB:22952“. */
function klic(rodina, cast) {
  let s = cast;
  if (rodina === 'ACEA') s = s.replace(/\s*[-(]\s*(?:19|20)?\d{2}\)?$/, ''); // rok vydání: C3-23, B4 (2016)
  s = s.replace(/LONGLIFE/g, 'LL').replace(SLOVA_RODIN, '').replace(/[^A-Z0-9]/g, '');
  if (rodina === 'API') s = s.replace(/(RESOURCECONSERVING|ENERGYCONSERVING|RC|EC)$/, '');
  return `${rodina}:${s}`;
}

/**
 * Rozloží text normy z karty oleje na jednotlivé normy.
 * „API SP / SQ“ → API SP, API SQ;  „MB 229.31 / 229.51“ → MB 229.31, MB 229.51
 */
export function rozlozNormu(text) {
  const s = velka(text).replace(/(FPW ?9\.?55535) ?\/ ?(\d+)/g, '$1-$2'); // Stellantis FPW9.55535/03 je jedna norma
  const tokeny = [];
  let rodina = null;
  for (const cast of s.split(/\s*[\/,;]\s*/).filter(Boolean)) {
    const r = rodinaCasti(cast);
    if (r) rodina = r;
    if (!rodina) continue;
    const plny = r ? cast : `${rodina} ${cast}`; // „SQ“ zdědí „API“
    tokeny.push({ text: plny, rodina, klic: klic(rodina, plny) });
  }
  return { text, rodina: tokeny[0]?.rodina ?? null, tokeny };
}

// ── Vozidlo ──────────────────────────────────────────────────────────────
function najdiZnacku(znacka) {
  let z = velka(znacka).replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim();
  z = ALIASY[z] ?? z;
  if (ZNACKY[z]) return z;
  // „ŠKODA AUTO“, „TOYOTA MOTOR“… → nejdelší známá značka na začátku
  return Object.keys(ZNACKY)
    .filter((k) => z.startsWith(k + ' '))
    .sort((a, b) => b.length - a.length)[0] ?? null;
}

/**
 * Které rodiny norem se týkají vozidla.
 * @param {{znacka: string, model?: string, kodMotoru?: string, rok?: number}} vozidlo
 * @returns {null | {znacka: string, rodiny: Set<string>, asijska: boolean, vyjimky: string[]}}
 *          null = neznámá značka (pak nic neskrývejte)
 */
export function relevantniRodiny({ znacka, model = '', kodMotoru = '', rok } = {}) {
  const z = najdiZnacku(znacka);
  if (!z) return null;
  const asijska = ASIJSKE.has(z);
  const rodiny = new Set([...OBECNE, ...(asijska ? ['JASO'] : []), ...ZNACKY[z]]);
  const m = velka(model);
  const k = velka(kodMotoru);
  const vyjimky = [];
  for (const v of VYJIMKY) {
    if (v.znacka !== z) continue;
    if (v.model && !v.model.test(m)) continue;
    if (v.motor && !v.motor.test(k)) continue;
    if (v.odRoku && !(Number(rok) >= v.odRoku)) continue;
    v.rodiny.forEach((r) => rodiny.add(r));
    vyjimky.push(v.popis);
  }
  return { znacka: z, rodiny, asijska, vyjimky };
}

// ── Karta oleje ──────────────────────────────────────────────────────────
/**
 * Rozdělí normy oleje na ty, které ukázat, a ty, které schovat.
 * Pořadí: normy výrobce auta → obecné (u asijských API/ILSAC před ACEA).
 *
 * @param vozidlo     { znacka, model, kodMotoru, rok }
 * @param normyOleje  pole textů tak, jak jsou na kartě: ['ACEA C3', 'API SP / SQ', …]
 */
export function normyProKartu(vozidlo, normyOleje) {
  const rel = relevantniRodiny(vozidlo);
  const poradiObecnych = rel?.asijska ? ['API', 'ILSAC', 'ACEA', 'JASO'] : ['ACEA', 'API', 'ILSAC', 'JASO'];
  const vaha = (r) => (r && !RODINY[r].obecna ? 0 : (poradiObecnych.indexOf(r) + 1) || 99);

  const relevantni = [];
  const ostatni = [];
  for (const text of normyOleje) {
    const { rodina } = rozlozNormu(text);
    if (!rel || (rodina && rel.rodiny.has(rodina))) relevantni.push({ text, rodina });
    else ostatni.push(text);
  }
  relevantni.sort((a, b) => vaha(a.rodina) - vaha(b.rodina));
  const normyVyrobceAuta = relevantni.filter((n) => n.rodina && !RODINY[n.rodina].obecna).map((n) => n.text);

  return {
    relevantni: relevantni.map((n) => n.text),        // ukázat na kartě
    ostatni,                                            // schovat pod „další normy“
    normyVyrobceAuta,                                   // např. ['VW 504 00 / 507 00'] u Škody
    normaVyrobceAuta: normyVyrobceAuta.length > 0,      // pro řazení / odznak
    znamaZnacka: !!rel,                                 // false = značka není v tabulce, nic se neskrylo
  };
}

/** Seřadí oleje: nejdřív ty s normou výrobce auta, jinak ponechá původní pořadí. */
export function seradOleje(vozidlo, oleje, normy = (o) => o.normy) {
  return oleje
    .map((o, i) => ({ o, i, m: normyProKartu(vozidlo, normy(o)).normaVyrobceAuta ? 1 : 0 }))
    .sort((a, b) => b.m - a.m || a.i - b.i)
    .map((x) => x.o);
}

// ── Požadavek motoru ─────────────────────────────────────────────────────
const GRAF = new Map();
for (const [novejsi, starsi] of NAHRAZUJE) {
  const a = rozlozNormu(novejsi).tokeny[0].klic;
  const b = rozlozNormu(starsi).tokeny[0].klic;
  if (!GRAF.has(a)) GRAF.set(a, []);
  GRAF.get(a).push(b);
}

function pokryva(k) {
  const videno = new Set([k]);
  const fronta = [k];
  while (fronta.length) {
    for (const dalsi of GRAF.get(fronta.pop()) ?? []) {
      if (!videno.has(dalsi)) { videno.add(dalsi); fronta.push(dalsi); }
    }
  }
  return videno;
}

/**
 * Splňuje olej požadavek motoru?
 * @param pozadavky   jedna norma nebo pole ALTERNATIV (stačí jedna): 'API SL / SM' nebo ['API SL', 'ILSAC GF-3']
 * @param normyOleje  pole textů z karty oleje
 * @returns {{ok: boolean, norma?: string, pozadavek?: string}}  norma = čím olej požadavek splnil
 */
export function splnuje(pozadavky, normyOleje) {
  const chtene = [].concat(pozadavky).flatMap((p) => rozlozNormu(p).tokeny.map((t) => t.klic));
  for (const text of normyOleje) {
    for (const t of rozlozNormu(text).tokeny) {
      const kryje = pokryva(t.klic);
      const shoda = chtene.find((k) => kryje.has(k));
      if (shoda) return { ok: true, norma: t.text, pozadavek: shoda };
    }
  }
  return { ok: false };
}
