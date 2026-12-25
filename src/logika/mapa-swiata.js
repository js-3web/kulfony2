// =====================================================================
// MAPA ŚWIATA (2.16.0) – podgląd Zarzecza z menu START.
//
// Pokazuje tylko miejsca, w których gracz już był (G.odwiedzone), a obok nich
// „???” – sąsiednie miejsca, do których jeszcze nie dotarł. Migająca gwiazdka
// pokazuje, gdzie gracz jest teraz (w domu albo w Kulfocentrum – na mapie miasta,
// w którym ten budynek stoi).
//
// Czysta logika – bez DOM i Three.js, testowana w Node (tests/logika.test.mjs).
// Rysowanie (SVG) jest w src/ui/okna.js → mapaSwiata().
// =====================================================================
import { MAPY } from '../dane/mapy.js';

// Układ miejsc na mapie: [kolumna, wiersz] (wiersz 0 = północ, czyli góra mapy),
// i krótka nazwa, żeby zmieściła się w kratce. Ułożone tak, jak idą przejścia
// między mapami (np. WĄWÓZ jest NAD Zbożycami, bo wychodzi się z nich do góry).
// Nowa mapa „na zewnątrz” = nowy wpis tutaj (test sprawdza, że żadnej nie brakuje).
export const UKLAD = {
  kulfonowo:          { k: 0, w: 10,  n: 'KULFONOWO' },
  droga:              { k: 1, w: 10,  n: 'DROGA' },
  radzyniowo:         { k: 2, w: 10,  n: 'RADZYNIOWO' },
  trzcinowy:          { k: 3, w: 10,  n: 'TRZCINOWY SZLAK' },
  zbozyce:            { k: 4, w: 10,  n: 'ZBOŻYCE' },
  wawoz:              { k: 4, w: 9,   n: 'WĄWÓZ' },
  skalkowo:           { k: 4, w: 8,   n: 'SKAŁKOWO' },
  nadmorski:          { k: 5, w: 8,   n: 'SZLAK NADMORSKI' },
  chrumasowa_sciezka: { k: 5, w: 7,   n: 'CHRUMASOWA ŚCIEŻKA' },
  upiorne:            { k: 4, w: 7,   n: 'UPIORNE LEGOWISKO' },
  legowisko:          { k: 5, w: 6,   n: 'LEGOWISKO' },
  portowo:            { k: 6, w: 8,   n: 'PORTOWO' },
  rejs:               { k: 7, w: 8,   n: 'REJS', morze: true },
  wyspa_skarbow:      { k: 7, w: 7,   n: 'WYSPA SKARBÓW' },
  wyspa:              { k: 8, w: 8,   n: 'WYSPA MGIEŁ' },
  szosa:              { k: 6, w: 6.5, n: 'SZOSA' },
  srodmiescie:        { k: 6, w: 5,   n: 'HRUBIESZAWA' },
  park:               { k: 5, w: 5,   n: 'PARK' },
  fabryczna:          { k: 7, w: 5,   n: 'FABRYKI' },
  pustkowia:          { k: 6, w: 4,   n: 'PUSTKOWIA' },
  wulkanowo:          { k: 6, w: 3,   n: 'WULKANOWO' },
  kaldera:            { k: 6, w: 2,   n: 'KALDERA' },
  przelecz:           { k: 7, w: 3,   n: 'PRZEŁĘCZ' },
  mroznica:           { k: 8, w: 3,   n: 'MROŹNICA' },
  orle_szczyty:       { k: 8, w: 2,   n: 'ORLE SZCZYTY' },
  gniazdowo:          { k: 8, w: 1,   n: 'GNIAZDOWO' },
  orle_gniazdo:       { k: 8, w: 0,   n: 'ORLE GNIAZDO' },
  droga_zwyciezcow:   { k: 9, w: 1,   n: 'DROGA ZWYCIĘZCÓW' },
  dolina_tyrana:      { k: 10, w: 1,  n: 'DOLINA TYRANA' }
};

// Do którego miejsca na mapie świata należy mapa? Wnętrza (domy, Kulfocentra, laboratorium,
// komnaty Ligi) → miasto, w którym stoją. Mapa tymczasowa (regaty) → miejsce powrotu.
const rodzice = (() => {
  const r = {};
  for (const [id, m] of Object.entries(MAPY))
    for (const p of m.przejscia) if (p.drzwi && p.kier === 'up' && !r[p.do]) r[p.do] = id;
  return r;
})();
export function miejsce(mapa) {
  for (let i = 0, m = mapa; i < 10 && m; i++) {
    if (UKLAD[m]) return m;
    m = MAPY[m] && MAPY[m].tymczasowa ? MAPY[m].tymczasowa.mapa : rodzice[m];
  }
  return null;
}

// Krawędzie mapy świata: pary sąsiednich miejsc (każda para raz).
export const DROGI = (() => {
  const out = [], byly = new Set();
  for (const [id, m] of Object.entries(MAPY)) {
    if (!UKLAD[id]) continue;
    for (const p of m.przejscia) {
      if (p.drzwi || !UKLAD[p.do]) continue;
      const klucz = [id, p.do].sort().join('|');
      if (!byly.has(klucz)) { byly.add(klucz); out.push([id, p.do]); }
    }
  }
  return out;
})();

const tajna = (a, b, flagi) => [[a, b], [b, a]].some(([x, y]) => MAPY[x].przejscia.some(p => p.do === y && p.ukryte && !flagi[p.wymaga]));

// Zapamiętuje, że gracz był w miejscu. Zwraca true, gdy to nowe miejsce.
export function odwiedz(G, mapa) {
  const m = miejsce(mapa);
  if (!m) return false;
  if (!G.odwiedzone || typeof G.odwiedzone !== 'object') G.odwiedzone = {};
  if (G.odwiedzone[m]) return false;
  G.odwiedzone[m] = 1;
  return true;
}

// Zapisy sprzed wersji 2.16.0 nie mają listy odwiedzonych miejsc. Odtwarzamy ją z postępu:
// miejsca, do których gracz MÓGŁ już dojść (przejścia z warunkiem „wymaga” tylko z tą flagą).
// To przybliżenie – boczna dróżka, na którą syn nie zajrzał, też się pokaże.
export function odtworzOdwiedzone(G) {
  const o = {}, start = miejsce(G.mapa);
  if (G.flagi && G.flagi.starter) {
    const kolejka = ['kulfonowo']; o.kulfonowo = 1;
    while (kolejka.length) {
      const id = kolejka.shift();
      for (const p of MAPY[id].przejscia) {
        if (p.drzwi || !UKLAD[p.do] || o[p.do]) continue;
        if (p.wymaga && !G.flagi[p.wymaga]) continue;
        o[p.do] = 1; kolejka.push(p.do);
      }
    }
  }
  if (start) o[start] = 1;
  return o;
}

// miasto = jest Kulfocentrum (albo dom gracza), morze = płynie się łódką, reszta = szlak
export function typMiejsca(id) {
  const m = MAPY[id];
  if (m.morze || UKLAD[id].morze) return 'morze';
  return (m.budynki || []).some(b => b.rodzaj === 'centrum' || b.rodzaj === 'dom') ? 'miasto' : 'szlak';
}

// Co narysować: miejsca (odwiedzone i „???” obok nich), drogi i gdzie kto jest.
//   wszystko: true – tata widzi cały świat
//   inni: [{ imie, mapa }] – gracze online (bracia, tata)
export function danePlanszy(G, { wszystko = false, inni = [] } = {}) {
  const odw = G.odwiedzone || {};
  const znane = id => wszystko || !!odw[id];
  const miejsca = {};
  for (const id of Object.keys(UKLAD)) if (znane(id)) miejsca[id] = { id, ...UKLAD[id], typ: typMiejsca(id), stan: 'byl' };
  const bylem = id => miejsca[id] && miejsca[id].stan === 'byl';
  const drogi0 = DROGI.filter(([a, b]) => wszystko || !tajna(a, b, G.flagi || {}));   // ukrytej ścieżki nie zdradzamy nawet jako „???”
  for (const [a, b] of drogi0) {
    if (bylem(a) && !miejsca[b]) miejsca[b] = { id: b, ...UKLAD[b], n: '???', typ: 'nieznane', stan: 'nieznane' };
    if (bylem(b) && !miejsca[a]) miejsca[a] = { id: a, ...UKLAD[a], n: '???', typ: 'nieznane', stan: 'nieznane' };
  }
  const drogi = drogi0.filter(([a, b]) => miejsca[a] && miejsca[b])
    .map(([a, b]) => ({ a, b, znana: miejsca[a].stan === 'byl' && miejsca[b].stan === 'byl' }));
  const tu = miejsce(G.mapa);
  if (tu && miejsca[tu]) miejsca[tu].ja = true;
  const gracze = [];
  for (const o of inni) {
    const m = o && miejsce(o.mapa);
    if (m && miejsca[m] && miejsca[m].stan === 'byl') gracze.push({ imie: String(o.imie || '?'), miejsce: m });
  }
  // nazwa tam, gdzie gracz jest – „KULFOCENTRUM W ZBOŻYCACH” zamiast samego „ZBOŻYCE”
  const gdzie = MAPY[G.mapa] ? MAPY[G.mapa].nazwa : '?';
  return { miejsca: Object.values(miejsca), drogi, gdzie, gracze, ile: Object.keys(UKLAD).filter(id => odw[id]).length, wszystkich: Object.keys(UKLAD).length };
}
