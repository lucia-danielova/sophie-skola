import type { ThematicUnit } from '../types/study';
import { SOPHIA_EDUPAGE_MAT_UNITS } from './sophiaTimetable';

const CREATED_ISO = '2026-12-06T09:00:00.000Z';

/**
 * Complete Slovak 8th-grade (ISCED 2 / ŠVP) 36-week curriculum structured into thematic units
 * for all of Sophia's 8.C subjects, complementing her real EduPage MAT units.
 */
export const SVP_8_CURRICULUM_UNITS: ThematicUnit[] = [
  // === MATEMATIKA (upcoming ŠVP 8th-grade topics after Sophia's 4 real EduPage units) ===
  {
    id: 'svp-mat-mocniny-pytagorova',
    subjectCode: 'MAT',
    title: 'ŠVP · Druhá mocnina, odmocnina a Pytagorova veta',
    summary:
      'Druhá mocnina a druhá odmocnina racionálneho čísla, Pytagorova veta, výpočet prepony a odvesny v rovine.',
    lessons: [
      '3.–5. týždeň · Druhá mocnina a druhá odmocnina: mocnina racionálneho čísla, tabuľky, odhad odmocniny, úprava výrazov',
      '6.–9. týždeň · Pytagorova veta: formulácia, dôkaz, výpočet prepony a odvesny, aplikácia v rovine (štvorec, obdĺžnik, trojuholník)',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-mat-rovnice-nerovnice',
    subjectCode: 'MAT',
    title: 'ŠVP · Lineárne rovnice a lineárne nerovnice',
    summary:
      'Ekvivalentné úpravy rovníc, rovnice so zátvorkami a zlomkami, slovné úlohy a lineárne nerovnice na číselnej osi.',
    lessons: [
      '16.–18. týždeň · Lineárne rovnice: ekvivalentné úpravy rovníc, rovnice so zátvorkami a zlomkami, polročné opakovanie',
      '19.–21. týždeň · Slovné úlohy riešené pomocou lineárnych rovníc (úlohy o spoločnej práci, pohybe, zmesiach)',
      '22.–23. týždeň · Lineárne nerovnice: riešenie nerovníc s jednou neznámou, znázornenie na číselnej osi',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-mat-geometria-telesa',
    subjectCode: 'MAT',
    title: 'ŠVP · Kružnica, podobnosť trojuholníkov, telesá a pravdepodobnosť',
    summary:
      'Obvod a obsah kruhu, podobnosť trojuholníkov (sus, uuu, sss), objem a povrch ihlana, kužeľa a gule, kombinatorika.',
    lessons: [
      '24.–26. týždeň · Kružnica a kruh: poloha priamky a kružnice, dvoch kružníc, obvod a obsah kruhu, medzikružie',
      '27.–29. týždeň · Podobnosť trojuholníkov: pomer podobnosti, vety sus, uuu, sss, výpočet dĺžok',
      '30.–33. týždeň · Telesá (Ihlan, kužeľ, guľa): sieť, povrch a objem pravidelného ihlana, kužeľa a gule',
      '34.–36. týždeň · Kombinatorika a pravdepodobnosť: riešenie úloh úsudkom, záverečné opakovanie',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },

  // === SLOVENSKÝ JAZYK A LITERATÚRA (4 hod./týždeň) ===
  {
    id: 'svp-sjl-1-skladba-vetne-cleny',
    subjectCode: 'SJL',
    title: '1. Skladba (syntax) a vetné členy',
    summary:
      'Opakovanie slovných druhov, prisudzovací, určovací a priraďovací sklad, podmet, prísudok, prívlastok, predmet a príslovkové určenie.',
    lessons: [
      '1.–2. týždeň · Opakovanie učiva 7. ročníka, vstupná previerka · Literárne pojmy',
      '3.–4. týždeň · Ohybné a neohybné slovné druhy, väzba slovies · Poézia 19. a 20. storočia (lyrický hrdina, rým, rytmus)',
      '5.–6. týždeň · Skladba (syntax): prisudzovací, určovací a priraďovací sklad · Slovenský realizmus – Martin Kukučín',
      '7.–8. týždeň · Vetné členy: podmet (vyjadrený, nevyjadrený, viacnásobný) · Jozef Gregor Tajovský – sociálna próza',
      '9.–10. týždeň · Prísudok (slovesný, slovesno-menný), zhoda podmetu s prísudkom · Svetový realizmus (J. Verne, J. London)',
      '11.–12. týždeň · Prívlastok (zhodný, nezhodný, postupne rozvíjací), prístavok · Historická próza (Ľ. Zúbek, J. Nižnánsky)',
      '13.–14. týždeň · Predmet (priamy, nepriamy) a príslovkové určenie · Sloh: Charakteristika osoby',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-sjl-2-vety-suvetia',
    subjectCode: 'SJL',
    title: '2. Jednoduchá veta, súvetia a slovosled',
    summary:
      'Druhy viet podľa zloženia a obsahu, priraďovacie a podraďovacie súvetie, slovosled, priama a nepriama reč.',
    lessons: [
      '15.–16. týždeň · Jednoduchá veta (holá, rozvitá, s viacnásobným vetným členom) · Vianočné motívy v literatúre',
      '17.–18. týždeň · Vety podľa obsahu (oznamovacie, opytovacie, rozkazovacie, želacie, zvolacie) · Polročné opakovanie',
      '19.–20. týždeň · Zložené a jednoduché súvetie · Literatúra pre mládež (dievčenský a chlapčenský román)',
      '21.–22. týždeň · Priraďovacie súvetie (zlučovacie, stupňovacie, odporovacie, vylučovacie) · Sci-fi a fantasy (Tolkien, Asimov)',
      '23.–24. týždeň · Podraďovacie súvetie – hlavná a vedľajšia veta, spojky · Sloh: Výklad a úvaha',
      '25.–26. týždeň · Slovosled, vetný dôraz a intonácia · Detektívna literatúra (Conan Doyle, Agatha Christie)',
      '27.–28. týždeň · Priama reč, nepriama reč a uvádzacia veta (interpunkcia) · Dramatické umenie',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-sjl-3-zvuk-sloh-kultura',
    subjectCode: 'SJL',
    title: '3. Zvuková stránka jazyka, sloh a jazyková kultúra',
    summary:
      'Spodobovanie, rytmické krátenie, slávnostný prejav, diskusný príspevok, frazeologizmy a poézia 20. storočia.',
    lessons: [
      '29.–30. týždeň · Zvuková stránka jazyka – spodobovanie, rytmické krátenie · Film a televízia',
      '31.–32. týždeň · Sloh: Slávnostný prejav, diskusný príspevok · Slovenská poézia 20. storočia (M. Rúfus, M. Válek)',
      '33.–34. týždeň · Jazyková kultúra, frazeologizmy, cudzie slová · Populárna pieseň ako poézia',
      '35.–36. týždeň · Záverečné opakovanie 8. ročníka a koncoročný test',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },

  // === FYZIKA (2 hod./týždeň) ===
  {
    id: 'svp-fyz-1-optika',
    subjectCode: 'FYZ',
    title: '1. Svetelné javy (Optika)',
    summary:
      'Zdroje svetla, tieň, zatmenie Slnka a Mesiaca, odraz a lom svetla, zrkadlá, šošovky a oko ako optická sústava.',
    lessons: [
      '1.–3. týždeň · Opakovanie 7. ročníka (teplo, zmeny skupenstva), bezpečnosť v laboratóriu',
      '4.–8. týždeň · Zdroje svetla, priamočiare šírenie svetla, tieň, zatmenie Slnka a Mesiaca',
      '9.–13. týždeň · Odraz svetla, rovinné, duté a vypuklé zrkadlo, lom svetla na rozhraní dvoch prostredí',
      '14.–18. týždeň · Spojná a rozptylná šošovka, zobrazovanie šošovkami, oko ako optická sústava, optické prístroje',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-fyz-2-sila-pohyb',
    subjectCode: 'FYZ',
    title: '2. Sila a pohyb',
    summary:
      'Gravitačná sila, rozdiel medzi hmotnosťou a tiažou, skladanie síl rovnakého a opačného smeru, ťažisko a trecia sila.',
    lessons: [
      '19.–24. týždeň · Gravitačná sila, hmotnosť a tiaž telesa, skladanie síl rovnakého a opačného smeru',
      '25.–29. týždeň · Rovnováha síl, ťažisko telesa, trecia sila a jej význam v praxi',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-fyz-3-praca-energia',
    subjectCode: 'FYZ',
    title: '3. Práca, výkon, energia a jednoduché stroje',
    summary:
      'Mechanická práca, výkon, kinetická a potenciálna energia, zákon zachovania energie, páka, kladka a naklonená rovina.',
    lessons: [
      '30.–34. týždeň · Mechanická práca, výkon, kinetická a potenciálna energia, zákon zachovania energie',
      '35.–36. týždeň · Jednoduché stroje (páka, kladka, naklonená rovina) a záverečné opakovanie',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },

  // === CHÉMIA (2 hod./týždeň) ===
  {
    id: 'svp-che-1-atom-vazby',
    subjectCode: 'CHE',
    title: '1. Stavba atómu a chemické väzby',
    summary:
      'Protóny, neutróny, elektróny, valenčné elektróny, kovalentná väzba (polárna, nepolárna) a iónová väzba (katión, anión).',
    lessons: [
      '1.–3. týždeň · Opakovanie základných chemických pojmov (prvok, zlúčenina, zmes, PSP)',
      '4.–8. týždeň · Stavba atómu (protóny, neutróny, elektróny), elektrónový obal, valenčné elektróny',
      '9.–13. týždeň · Kovalentná väzba (nepolárna, polárna) a iónová väzba, vznik iónov (katión, anión)',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-che-2-reakcie',
    subjectCode: 'CHE',
    title: '2. Chemické reakcie a rovnice',
    summary:
      'Reaktanty a produkty, zákon zachovania hmotnosti, vyčísľovanie rovníc, exotermické a endotermické reakcie, katalyzátor.',
    lessons: [
      '14.–18. týždeň · Reaktanty a produkty, zákon zachovania hmotnosti, vyčísľovanie chemických rovníc',
      '19.–23. týždeň · Energetické zmeny (exotermické a endotermické reakcie), rýchlosť reakcie, katalyzátor',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-che-3-anorganicke-zluceniny',
    subjectCode: 'CHE',
    title: '3. Anorganické zlúčeniny a redoxné reakcie',
    summary:
      'Oxidy (CO2, H2O, CaO), kyseliny, hydroxidy, pH stupnica, neutralizácia, soli (NaCl, CaCO3) a oxidácia/redukcia.',
    lessons: [
      '24.–28. týždeň · Oxidy (názvoslovie a významné oxidy – CO2, H2O, CaO) a kyseliny (bezkyslíkaté a kyslíkaté)',
      '29.–33. týždeň · Hydroxidy (NaOH, Ca(OH)2), pH stupnica, neutralizácia a soli (NaCl, CaCO3)',
      '34.–36. týždeň · Redoxné reakcie (oxidácia a redukcia), záverečné opakovanie a laboratórne cvičenia',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },

  // === BIOLÓGIA (2 hod./týždeň – neživá príroda / geológia) ===
  {
    id: 'svp-bio-1-zem-procesy',
    subjectCode: 'BIO',
    title: '1. Stavba Zeme a vnútorné geologické procesy',
    summary:
      'Zemská kôra, plášť, jadro, litosférické dosky, sopečná činnosť, zemetrasenia a horotvorná činnosť.',
    lessons: [
      '1.–3. týždeň · Úvod do geológie, stavba Zeme (kôra, plášť, jadro), litosférické dosky',
      '4.–8. týždeň · Vnútorné geologické procesy: sopečná činnosť (magma, láva), zemetrasenia, vrásy a zlomy',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-bio-2-nerasty-horniny',
    subjectCode: 'BIO',
    title: '2. Nerasty (minerály) a horniny',
    summary:
      'Vlastnosti minerálov (kremeň, sľuda, kalcit, pyrit, zlato), vyvreté, usadené a premenené horniny, kolobeh hornín.',
    lessons: [
      '9.–14. týždeň · Nerasty (minerály): vlastnosti (tvrdosť, lesk, štiepateľnosť) a významné minerály',
      '15.–20. týždeň · Horniny: vyvreté (žula, čadič, andezit) a usadené (vápenec, pieskovec, uhlie, ropa)',
      '21.–24. týždeň · Premenené horniny (mramor, rula, fylit) a kolobeh hornín v prírode',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-bio-3-vonkajsie-historia',
    subjectCode: 'BIO',
    title: '3. Vonkajšie procesy, historická geológia a Slovensko',
    summary:
      'Zvetrávanie, činnosť vody, vetra a ľadovcov, geologické éry, skameneliny a ochrana neživej prírody Slovenska.',
    lessons: [
      '25.–30. týždeň · Vonkajšie geologické procesy: zvetrávanie, činnosť vody (erózia, kras), vetra a ľadovcov',
      '31.–34. týždeň · Historická geológia: geologické éry (prahory až štvrtohory), skameneliny',
      '35.–36. týždeň · Geologická stavba Slovenska a ochrana neživej prírody',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },

  // === DEJEPIS (2 hod./týždeň) ===
  {
    id: 'svp-dej-1-osvietenstvo-revolucie',
    subjectCode: 'DEJ',
    title: '1. Osvietenstvo, revolúcie a priemyselná revolúcia',
    summary:
      'Mária Terézia a Jozef II., vznik USA, Veľká francúzska revolúcia, Napoleon, Viedenský kongres a parný stroj.',
    lessons: [
      '1.–4. týždeň · Osvietenstvo a osvietenský absolutizmus (Mária Terézia, Jozef II., reformy, tolerančný patent)',
      '5.–8. týždeň · Vznik USA a Veľká francúzska revolúcia (pád Bastily, Deklarácia práv človeka a občana)',
      '9.–12. týždeň · Napoleonské vojny, Viedenský kongres, Svätá aliancia a priemyselná revolúcia',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-dej-2-obrodenie-19storocie',
    subjectCode: 'DEJ',
    title: '2. Slovenské národné obrodenie a 19. storočie',
    summary:
      'Bernolákovci, štúrovci, revolúcia 1848/1849, Rakúsko-Uhorsko, Matica slovenská, zjednotenie Talianska a Nemecka.',
    lessons: [
      '13.–17. týždeň · Slovenské národné obrodenie: bernolákovci, štúrovci, kodifikácia slovenčiny, 1848/1849',
      '18.–22. týždeň · Vznik Rakúsko-Uhorska (1867), maďarizácia, Matica slovenská, tri gymnáziá, Memorandum',
      '23.–26. týždeň · Zjednotenie Talianska a Nemecka, občianska vojna v USA, kolonializmus',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-dej-3-prva-svetova-csr',
    subjectCode: 'DEJ',
    title: '3. Prvá svetová vojna a vznik ČSR (1914 – 1918)',
    summary:
      'Atentát v Sarajeve, zákopová vojna, odboj (Masaryk, Štefánik, Beneš), légie, Pittsburská dohoda a 28. október 1918.',
    lessons: [
      '27.–32. týždeň · 1. svetová vojna (1914–1918): príčiny, Sarajevo, zákopová vojna, nové zbrane, rok 1917',
      '33.–36. týždeň · Domáci a zahraničný odboj (Masaryk, Štefánik, Beneš), légie, Pittsburská dohoda, vznik ČSR',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },

  // === GEOGRAFIA (2 hod./týždeň – Slovensko) ===
  {
    id: 'svp-geg-1-poloha-priroda-sr',
    subjectCode: 'GEG',
    title: '1. Poloha a prírodné pomery Slovenska',
    summary:
      'Poloha, hranice, kraje, národné parky, pohoria a nížiny (Karpaty), podnebie, rieky, pôdy a príroda SR.',
    lessons: [
      '1.–4. týždeň · Poloha, rozloha a hranice SR, kraje a okresy, národné parky a CHKO',
      '5.–10. týždeň · Prírodné pomery SR: povrch (Západné a Východné Karpaty, nížiny), nerasty, podnebie',
      '11.–15. týždeň · Vodstvo SR (rieky, úmoria, nádrže, minerálne vody), pôdy, rastlinstvo a živočíšstvo',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-geg-2-obyvatelstvo-hospodarstvo',
    subjectCode: 'GEG',
    title: '2. Obyvateľstvo, hospodárstvo a kraje Slovenska',
    summary:
      'Obyvateľstvo, mestá a vidiek, priemysel a doprava SR a podrobná charakteristika všetkých 8 krajov SR.',
    lessons: [
      '16.–20. týždeň · Obyvateľstvo a sídla SR: hustota zaľudnenia, národnosti, migrácia, mestá a vidiek',
      '21.–26. týždeň · Hospodárstvo SR: poľnohospodárstvo, priemysel (automobilový, chemický), doprava, turizmus',
      '27.–36. týždeň · Regionálna geografia SR: všetkých 8 krajov od Bratislavského po Košický kraj',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },

  // === ANGLICKÝ JAZYK (3 hod./týždeň – A2/B1) ===
  {
    id: 'svp-anj-1-casy-minulost',
    subjectCode: 'ANJ',
    title: '1. Prítomné, minulé a predprítomný čas (A2/B1)',
    summary:
      'Present Simple/Continuous, Past Simple vs. Past Continuous (when/while) a Present Perfect Simple (ever, never, just, for, since).',
    lessons: [
      '1.–6. týždeň · Opakovanie Present Simple/Continuous a Past Simple · Zážitky z prázdnin, cestovanie',
      '7.–12. týždeň · Past Continuous + Past Simple (when / while) · Prírodné katastrofy a nehody',
      '13.–18. týždeň · Present Perfect Simple (ever, never, just, already, yet, for, since) · Zdravie a životný štýl',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-anj-2-buducnost-podmienky-trpny',
    subjectCode: 'ANJ',
    title: '2. Budúcnosť, podmienkové vety, modálne slovesá a trpný rod',
    summary:
      'Will / going to / Present Continuous, First Conditional, must/have to/should/might, Passive Voice a vzťažné vety.',
    lessons: [
      '19.–24. týždeň · Vyjadrovanie budúcnosti (will, going to, Present Continuous) · Technológie a príroda',
      '25.–30. týždeň · First Conditional a modálne slovesá (must, have to, should, might) · Pravidlá a rady',
      '31.–36. týždeň · Passive Voice (trpný rod) a vzťažné vety (who, which, that) · Kultúra a médiá',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },

  // === OBČIANSKA NÁUKA (1 hod./týždeň – Právo SR) ===
  {
    id: 'svp-obn-1-pravo-ustava-rodina',
    subjectCode: 'OBN',
    title: '1. Pravidlá spoločnosti, Ústava SR, občianske a rodinné právo',
    summary:
      'Morálka, etiketa a právne normy, Ústava SR a deľba moci, vlastníctvo, dedenie, zmluvy a rodinné právo.',
    lessons: [
      '1.–6. týždeň · Pravidlá správania (morálka, etiketa, náboženstvo, právo), právne normy a poriadok',
      '7.–14. týždeň · Systém práva: ústavné právo (Ústava SR, deľba moci), občianske právo a rodinné právo',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-obn-2-pracovne-trestne-organy',
    subjectCode: 'OBN',
    title: '2. Pracovné právo, trestné právo a ochrana práv',
    summary:
      'Pracovná zmluva, práva mladistvých, priestupok vs. trestný čin, trestná zodpovednosť od 14 rokov, polícia, súdy a práva dieťaťa.',
    lessons: [
      '15.–22. týždeň · Pracovné právo (pracovná zmluva, práva mladistvých), obchodné a finančné právo',
      '23.–30. týždeň · Trestné právo: priestupok vs. trestný čin, trestná zodpovednosť od 14 rokov, tresty',
      '31.–36. týždeň · Orgány ochrany práva (polícia, súdy, prokuratúra, ombudsman) a Dohovor o právach dieťaťa',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },

  // === INFORMATIKA (1 hod./týždeň) ===
  {
    id: 'svp-inf-1-bezpecnost-tabulky',
    subjectCode: 'INF',
    title: '1. Informácie, bezpečnosť a tabuľkový kalkulátor (Excel/Calc)',
    summary:
      'Kódovanie, šifrovanie, kompresia, kyberbezpečnosť a práca v tabuľkách (vzorce SUM, AVERAGE, MIN, MAX, IF, grafy).',
    lessons: [
      '1.–8. týždeň · Informácie okolo nás: kódovanie, šifrovanie, kompresia, bezpečnosť na internete a ochrana údajov',
      '9.–18. týždeň · Tabuľkový kalkulátor (Excel / Calc): bunky, vzorce, funkcie SUM, AVERAGE, MIN, MAX, IF a grafy',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-inf-2-programovanie-web',
    subjectCode: 'INF',
    title: '2. Programovanie (Scratch/Python) a tvorba webu (HTML/CSS)',
    summary:
      'Premenné, podmienky, cykly, tvorba jednoduchej hry alebo simulácie a základy webových stránok HTML a CSS.',
    lessons: [
      '19.–28. týždeň · Programovanie a algoritmizácia (Scratch / Python): premenné, podmienky, cykly, hra',
      '29.–36. týždeň · Tvorba webových stránok / multimédiá: základy HTML a CSS, záverečný projekt',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },

  // === OSTATNÉ PREDMETY (Technika, Výtvarná, Hudobná) ===
  {
    id: 'svp-thd-celok',
    subjectCode: 'THD',
    title: 'Technika 8. ročník · Kreslenie, elektrotechnika a rozpočet',
    summary:
      'Technické kreslenie (kótovanie, rezy), opracovanie kovov a plastov, elektrický obvod, spájkovanie a rodinný rozpočet.',
    lessons: [
      'Technické kreslenie (kótovanie, rezy)',
      'Opracovanie kovov a plastov',
      'Základy elektrotechniky (elektrický obvod, spájkovanie)',
      'Rodinný rozpočet a hospodárenie v domácnosti',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-vyv-celok',
    subjectCode: 'VYV',
    title: 'Výtvarná výchova 8. ročník · Perspektíva, dizajn a dejiny umenia',
    summary:
      'Lineárna a farebná perspektíva, plagát a typografia, románsky sloh, gotika, renesancia a fotografia.',
    lessons: [
      'Lineárna a farebná perspektíva',
      'Dizajn, úžitkové umenie, plagát a typografia',
      'Dejiny umenia (románsky sloh, gotika, renesancia)',
      'Fotografia a nové médiá',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
  {
    id: 'svp-huv-celok',
    subjectCode: 'HUV',
    title: 'Hudobná výchova 8. ročník · Orchester, štýly a filmová hudba',
    summary:
      'Symfonický orchester, klasicizmus a romantizmus, jazz, rock, populárna hudba 20. storočia a filmová hudba.',
    lessons: [
      'Hudobné nástroje symfonického orchestra',
      'Hudobný klasicizmus a romantizmus',
      'Jazz, rock a populárna hudba 20. storočia',
      'Filmová hudba',
    ],
    createdAtIso: CREATED_ISO,
    source: 'svp',
  },
];

/**
 * Combined default units for Sophia (8.C):
 * Her 4 real EduPage MAT units come first, followed by the full Slovak 8th-grade ŠVP curriculum across all subjects.
 */
export const DEFAULT_SOPHIA_UNITS: ThematicUnit[] = [
  ...SOPHIA_EDUPAGE_MAT_UNITS,
  ...SVP_8_CURRICULUM_UNITS,
];
