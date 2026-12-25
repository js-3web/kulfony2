// =====================================================================
// DANE KULFONÓW – typy, ruchy, gatunki, przedmioty.
// To są tylko dane (żadnego rysowania). Wzory walki i typy są takie same
// jak w części 1 (js-3web/kulfony), żeby gra „czuła się” znajomo.
// =====================================================================

export const TYPY = ['NORMALNY', 'OGIEŃ', 'WODA', 'TRAWA', 'LATAJĄCY', 'ROBAL', 'ZIEMNY'];

// skuteczność: atakujący → broniący się (brak wpisu = 1, czyli normalnie)
export const SKUTECZNOSC = {
  'OGIEŃ': { 'TRAWA': 2, 'ROBAL': 2, 'WODA': 0.5, 'OGIEŃ': 0.5 },
  'WODA': { 'OGIEŃ': 2, 'ZIEMNY': 2, 'WODA': 0.5, 'TRAWA': 0.5 },
  'TRAWA': { 'WODA': 2, 'ZIEMNY': 2, 'OGIEŃ': 0.5, 'TRAWA': 0.5, 'LATAJĄCY': 0.5, 'ROBAL': 0.5 },
  'LATAJĄCY': { 'TRAWA': 2, 'ROBAL': 2 },
  'ROBAL': { 'TRAWA': 2, 'OGIEŃ': 0.5, 'LATAJĄCY': 0.5 },
  'ZIEMNY': { 'OGIEŃ': 2, 'TRAWA': 0.5, 'ROBAL': 0.5, 'LATAJĄCY': 0 }
};
export function skutecznosc(atak, obrona) {
  const r = SKUTECZNOSC[atak];
  return r && r[obrona] !== undefined ? r[obrona] : 1;
}

// moc = siła (0 = ruch zmieniający statystykę), cel = celność w %, pp = ile razy można użyć
export const RUCHY = {
  drapniecie: { nazwa: 'DRAPNIĘCIE', typ: 'NORMALNY', moc: 40, cel: 100, pp: 35 },
  szarza: { nazwa: 'SZARŻA', typ: 'NORMALNY', moc: 40, cel: 100, pp: 35 },
  warkniecie: { nazwa: 'WARKNIĘCIE', typ: 'NORMALNY', moc: 0, cel: 100, pp: 40, efekt: ['atk', -1] },
  machniecie: { nazwa: 'MACHNIĘCIE', typ: 'NORMALNY', moc: 0, cel: 100, pp: 30, efekt: ['obr', -1] },
  pisk: { nazwa: 'PISK', typ: 'NORMALNY', moc: 0, cel: 100, pp: 40, efekt: ['obr', -1] },
  iskierka: { nazwa: 'ISKIERKA', typ: 'OGIEŃ', moc: 40, cel: 100, pp: 25 },
  pazur: { nazwa: 'OGNISTY PAZUR', typ: 'OGIEŃ', moc: 60, cel: 95, pp: 15 },
  babelki: { nazwa: 'BĄBELKI', typ: 'WODA', moc: 40, cel: 100, pp: 30 },
  strzal: { nazwa: 'WODNY STRZAŁ', typ: 'WODA', moc: 60, cel: 95, pp: 15 },
  bicz: { nazwa: 'LIŚCIOWY BICZ', typ: 'TRAWA', moc: 45, cel: 100, pp: 25 },
  liscie: { nazwa: 'OSTRE LIŚCIE', typ: 'TRAWA', moc: 60, cel: 95, pp: 15 },
  dziob: { nazwa: 'DZIOBNIĘCIE', typ: 'LATAJĄCY', moc: 35, cel: 100, pp: 35 },
  ukaszenie: { nazwa: 'UKĄSZENIE', typ: 'ROBAL', moc: 40, cel: 100, pp: 25 },
  pylek: { nazwa: 'ŁASKOCZĄCY PYŁEK', typ: 'ROBAL', moc: 50, cel: 95, pp: 20 },
  ugryzienie: { nazwa: 'MOCNE UGRYZIENIE', typ: 'NORMALNY', moc: 60, cel: 100, pp: 25 },
  grudka: { nazwa: 'GRUDKA BŁOTA', typ: 'ZIEMNY', moc: 35, cel: 100, pp: 20 },
  wstrzas: { nazwa: 'WSTRZĄS', typ: 'ZIEMNY', moc: 55, cel: 95, pp: 15 },
  hartowanie: { nazwa: 'HARTOWANIE', typ: 'NORMALNY', moc: 0, cel: 100, pp: 20, efekt: ['obr', 1], naSiebie: true }
};

// baza = [PŻ, ATAK, OBRONA, SZYBKOŚĆ]; pd = doświadczenie za pokonanie; lap = łatwość złapania (0–255)
// ucz = [poziom, ruch]; ewo = [poziom, w kogo]; szablon + paleta = wygląd (src/dane/szablony.js)
export const GATUNKI = {
  zarus: { nr: 1, nazwa: 'ŻARUŚ', typ: 'OGIEŃ', baza: [44, 58, 46, 68], pd: 62, lap: 45, szablon: 'zarus', paleta: ['#f0602a', '#ffe4b0', '#ffd23a'],
    ucz: [[1, 'drapniecie'], [1, 'warkniecie'], [6, 'iskierka'], [9, 'ugryzienie'], [12, 'pazur']], ewo: [16, 'zarowiec'],
    opis: 'Piesek z płomykiem na głowie. Gdy jest szczęśliwy, płomyk tańczy.' },
  zarowiec: { nr: 2, nazwa: 'ŻAROWIEC', typ: 'OGIEŃ', baza: [60, 68, 56, 82], pd: 142, lap: 45, szablon: 'zarus', paleta: ['#c8381c', '#ffd090', '#fff060'],
    ucz: [[1, 'drapniecie'], [1, 'warkniecie'], [6, 'iskierka'], [9, 'ugryzienie'], [12, 'pazur']], opis: 'Jego płomień widać z drugiego końca doliny.' },
  wydrus: { nr: 3, nazwa: 'WYDRUŚ', typ: 'WODA', baza: [46, 50, 60, 46], pd: 63, lap: 45, szablon: 'wydrus', paleta: ['#3f8fd8', '#e0f2ff', '#a8e0ff'],
    ucz: [[1, 'szarza'], [1, 'machniecie'], [6, 'babelki'], [12, 'strzal']], ewo: [16, 'wydrowiec'],
    opis: 'Niebieska wydra. Na czubku głowy zawsze nosi kropelkę wody.' },
  wydrowiec: { nr: 4, nazwa: 'WYDROWIEC', typ: 'WODA', baza: [62, 64, 78, 60], pd: 142, lap: 45, szablon: 'wydrus', paleta: ['#2060b0', '#c8e8ff', '#ffffff'],
    ucz: [[1, 'szarza'], [1, 'machniecie'], [6, 'babelki'], [12, 'strzal']], opis: 'Pływa tak szybko, że zostawia za sobą tęczę z kropel.' },
  mchus: { nr: 5, nazwa: 'MCHUŚ', typ: 'TRAWA', baza: [50, 52, 52, 42], pd: 64, lap: 45, szablon: 'mchus', paleta: ['#6aa84f', '#dcc89c', '#a8e868'],
    ucz: [[1, 'szarza'], [1, 'warkniecie'], [6, 'bicz'], [9, 'ugryzienie'], [12, 'liscie']], ewo: [16, 'mcholas'],
    opis: 'Mały niedźwiadek porośnięty mchem. Z głowy wyrasta mu kiełek.' },
  mcholas: { nr: 6, nazwa: 'MCHOLAS', typ: 'TRAWA', baza: [72, 68, 66, 54], pd: 142, lap: 45, szablon: 'mchus', paleta: ['#3f7f35', '#c8b080', '#78d048'],
    ucz: [[1, 'szarza'], [1, 'warkniecie'], [6, 'bicz'], [9, 'ugryzienie'], [12, 'liscie']], opis: 'Gdy zaśnie w lesie, po tygodniu wygląda jak pagórek.' },
  kicajek: { nr: 7, nazwa: 'KICAJEK', typ: 'NORMALNY', baza: [40, 48, 38, 62], pd: 52, lap: 230, szablon: 'bunny', paleta: ['#c8b090', '#f8f0e0', '#f0a0b0'],
    ucz: [[1, 'szarza'], [1, 'machniecie'], [7, 'drapniecie']], opis: 'Kica tak wysoko, że czasem ląduje na dachu stodoły.' },
  cwirka: { nr: 8, nazwa: 'ĆWIRKA', typ: 'LATAJĄCY', baza: [38, 45, 38, 58], pd: 50, lap: 230, szablon: 'bird', paleta: ['#5878c0', '#e8eef8', '#f8b030'],
    ucz: [[1, 'pisk'], [1, 'dziob'], [9, 'szarza']], opis: 'Budzi całe Radzyniowo o piątej rano. Codziennie.' },
  pelzak: { nr: 9, nazwa: 'PEŁZAK', typ: 'ROBAL', baza: [42, 35, 45, 35], pd: 45, lap: 240, szablon: 'caterpillar', paleta: ['#a0c040', '#f0e070', '#e04040'],
    ucz: [[1, 'szarza'], [5, 'ukaszenie'], [8, 'hartowanie']], ewo: [10, 'motylica'], opis: 'Zjada jeden liść na minutę. Rośnie w oczach.' },
  motylica: { nr: 10, nazwa: 'MOTYLICA', typ: 'ROBAL', baza: [60, 55, 55, 80], pd: 140, lap: 90, szablon: 'butterfly', paleta: ['#f8a8d0', '#8060c0', '#f8f080'],
    ucz: [[1, 'szarza'], [1, 'ukaszenie'], [10, 'pylek'], [14, 'dziob']], opis: 'Pyłek z jej skrzydeł łaskocze tak, że nie da się walczyć ze śmiechu.' },
  rechotek: { nr: 11, nazwa: 'RECHOTEK', typ: 'WODA', baza: [48, 45, 45, 50], pd: 55, lap: 200, szablon: 'frog', paleta: ['#50b0a0', '#e0f0d0', '#f8d040'],
    ucz: [[1, 'babelki'], [1, 'szarza'], [8, 'machniecie']], opis: 'Rechocze na deszcz. Babcia mówi, że nigdy się nie myli.' },
  ryjek: { nr: 12, nazwa: 'RYJEK', typ: 'ZIEMNY', baza: [46, 58, 46, 38], pd: 60, lap: 180, szablon: 'mole', paleta: ['#8a6a58', '#f0c0b0', '#f8e8d8'],
    ucz: [[1, 'drapniecie'], [1, 'grudka'], [11, 'wstrzas']], opis: 'Kopie tunele pod grządkami. Wujek Jacek ma z nim krzyż pański.' }
};

// numery w Kulfodeksie (1, 2, 3…) → identyfikator
export const DEKS = Object.keys(GATUNKI).sort((a, b) => GATUNKI[a].nr - GATUNKI[b].nr);

export const PRZEDMIOTY = {
  kula: { nazwa: 'KULFOKULA', biernik: 'KULFOKULĘ', cena: 200, opis: 'Łapie dzikie Kulfony.', lapie: 1 },
  mikstura: { nazwa: 'MIKSTURA', cena: 300, opis: 'Leczy 20 PŻ jednego Kulfona.', leczy: 20 },
  pierog: { nazwa: 'PIERÓG BABCI', cena: 0, opis: 'Pieróg z jagodami od babci Danusi. Leczy 40 PŻ.', leczy: 40 }
};

// ---------------------------------------------------------------- Zarzecze (rozdziały 1–8)
// Dane nowych Kulfonów są w osobnym pliku – tutaj tylko je doklejamy do tabel wyżej.
import { NOWE_TYPY, NOWA_SKUTECZNOSC, NOWE_RUCHY, NOWE_GATUNKI, NOWE_EWOLUCJE, NOWE_NAUKI, NOWE_PRZEDMIOTY } from './kulfony-kraina.js';
TYPY.push(...NOWE_TYPY);
for (const [a, wpisy] of Object.entries(NOWA_SKUTECZNOSC)) SKUTECZNOSC[a] = { ...(SKUTECZNOSC[a] || {}), ...wpisy };
Object.assign(RUCHY, NOWE_RUCHY);
Object.assign(GATUNKI, NOWE_GATUNKI);
for (const [id, e] of Object.entries(NOWE_EWOLUCJE)) GATUNKI[id].ewo = e;
for (const [id, l] of Object.entries(NOWE_NAUKI)) GATUNKI[id].ucz = [...GATUNKI[id].ucz, ...l];
Object.assign(PRZEDMIOTY, NOWE_PRZEDMIOTY);
import { LINA_I_TRZYMANE } from './przedmioty-trzymane.js';
Object.assign(PRZEDMIOTY, LINA_I_TRZYMANE);
// ---------------------------------------------------------------- nowe Kulfony (2.12)
import { NOWE_GATUNKI_212, OZDOBY } from './kulfony-nowe.js';
import { TPL, ozdob } from './szablony.js';
import { WIELKOSCI } from './wielkosci.js';
Object.assign(GATUNKI, NOWE_GATUNKI_212);

// Która to forma (1 = podstawowa, 2 = po pierwszej ewolucji, 3 = po drugiej)?
// Liczymy, ile razy trzeba „cofnąć” ewolucję. Formy 2 i 3 są większe i mają ozdobę.
const poprzednik = {};
for (const [id, g] of Object.entries(GATUNKI)) if (g.ewo) poprzednik[g.ewo[1]] = id;
const OZDOBA_TYPU = { 'OGIEŃ': 'plomien', 'WODA': 'pletwa', 'TRAWA': 'liscie', 'KAMIEŃ': 'kolce', 'ZIEMNY': 'kolce', 'LÓD': 'korona', 'MROK': 'rogi',
  'WRÓŻKA': 'korona', 'SMOK': 'rogi', 'ROBAL': 'czulki', 'LATAJĄCY': 'grzywa', 'NORMALNY': 'grzywa' };
const jasnyAkcent = h => { const n = parseInt(h.slice(1), 16); return ((n >> 16) + (n >> 8 & 255) + (n & 255)) > 640; };
export const SKALA_FORMY = { 1: 1, 2: 1.2, 3: 1.4 };
for (const [id, g] of Object.entries(GATUNKI)) {
  let forma = 1, p = id; while (poprzednik[p]) { forma++; p = poprzednik[p]; }
  g.forma = forma;
  g.skala = WIELKOSCI[id] || (g.lap <= 3 ? 1.45 : SKALA_FORMY[forma]);   // własna wielkość każdego gatunku (wielkosci.js), a bez wpisu – według formy
  if (forma > 1) {
    const rodzaj = OZDOBY[id] || OZDOBA_TYPU[g.typ] || 'grzywa', klucz = g.szablon + '~' + rodzaj + forma + (jasnyAkcent(g.paleta[2]) ? 'b' : 'c');
    // kolor ozdoby: akcent palety, chyba że jest prawie biały (wtedy drugi kolor – biel ginie na niebie)
    if (!TPL[klucz]) TPL[klucz] = ozdob(TPL[g.szablon], rodzaj, forma, jasnyAkcent(g.paleta[2]) ? 'b' : 'c');
    g.szablonBazowy = g.szablon; g.szablon = klucz;
  }
}
// Cała linia ewolucji danego Kulfona, np. ['zarus', 'zarowiec', 'zarogon'] – do opisu „forma 2 z 3” w menu.
export function liniaEwolucji(id) {
  let p = id; while (poprzednik[p]) p = poprzednik[p];
  const l = [p]; while (GATUNKI[l[l.length - 1]].ewo) l.push(GATUNKI[l[l.length - 1]].ewo[1]);
  return l;
}
// Kulfony, które da się złapać (bez duchów, np. PYŚKA, bez LOGOKULFONA mamy i bez NERA, który jest zwykłym psem) – tylko one są w KULFODEKSIE i na liście prezentów taty.
export const ZLAPALNE = Object.keys(GATUNKI).filter(id => !GATUNKI[id].duch && !GATUNKI[id].mamy && !GATUNKI[id].pies);
DEKS.splice(0, DEKS.length, ...[...ZLAPALNE].sort((a, b) => GATUNKI[a].nr - GATUNKI[b].nr));
// Ruch POPISOWY = najmocniejszy w swoim typie (np. OGIEŃ: RZEKA LAWY). Liczymy z danych, więc gdy kiedyś
// dodamy mocniejszy ruch, to on przejmie wielką animację (src/grafika/popisowe.js) bez zmian w grafice.
const najwiecejMocy = {};
for (const r of Object.values(RUCHY)) najwiecejMocy[r.typ] = Math.max(najwiecejMocy[r.typ] || 0, r.moc);
export const czyPopisowy = (typ, moc) => moc > 0 && moc >= najwiecejMocy[typ];
