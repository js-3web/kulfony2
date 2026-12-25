// =====================================================================
// DROGI I PRZEJŚCIA – gdzie biegnie ścieżka i dokąd prowadzi wyjście z mapy.
//
// Czysta logika (bez Three.js), żeby dało się ją sprawdzić w Node. Rysują:
//   ścieżki – src/grafika/swiat3d.js,  strzałki i szyldy – src/grafika/przejscia3d.js.
// =====================================================================
import { UKLAD } from './mapa-swiata.js';
import { npcWidoczny } from './swiat.js';
import { MAPY } from '../dane/mapy.js';

const KROK = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const ZA_MAPA = 10;   // tyle pól za krawędzią mapy ciągnie się jeszcze droga (tyle samo krajobrazu rysuje grafika/teren.js – DAL)

// Pola, po których „idzie droga”: ścieżka, most, pomost, chodnik.
export const DROGA = new Set(['=', 'm', 'd', 'a']);

// Ukryte przejście: dopóki fabuła go nie odsłoni, nie ma strzałki, szlabanu ani szyldu (np. ścieżka do upiornego legowiska)
export const ukryte = (p, flagi) => !!(p.ukryte && !flagi[p.wymaga]);

// Droga ciągnie się dalej za każdym wyjściem z mapy. Bez tego za wyjściem na trawie albo na pomoście
// rosły drzewa i skały, więc przejście wyglądało jak ściana. Zwraca Map: „x,y” → kafel.
export function korytarze(m, flagi) {   // flagi (opcjonalnie): bez nich pokazujemy też ukryte ścieżki
  const k = new Map();
  if (m.wnetrze) return k;
  for (const p of m.przejscia) {
    const [dx, dy] = KROK[p.kier], x = p.x + dx, y = p.y + dy;
    if (flagi && ukryte(p, flagi)) continue;
    if (p.drzwi || (x >= 0 && y >= 0 && x < m.w && y < m.h)) continue;   // drzwi albo przeprawa w środku mapy
    const ch = m.kafle[p.y][p.x], dalej = ch === '~' || DROGA.has(ch) ? ch : '=';
    for (let i = 0; i < ZA_MAPA; i++) k.set((x + dx * i) + ',' + (y + dy * i), dalej);
  }
  return k;
}

// Wysoka trawa rosnąca W POPRZEK drogi (droga wchodzi w nią z jednej strony i wychodzi z drugiej).
// Kulfony dalej w niej siedzą, ale widać, którędy się idzie.
export function przezTrawe(m, x, y) {
  const k = (a, b) => (m.kafle[b] || '')[a];
  if (k(x, y) !== ',') return false;
  const koniec = (dx, dy) => { let a = x, b = y; while (k(a, b) === ',') { a += dx; b += dy; } return k(a, b) === '='; };
  return (koniec(-1, 0) && koniec(1, 0)) || (koniec(0, -1) && koniec(0, 1));
}

const NAJDLUZSZA = 20;   // dłuższe nazwy („HRUBIESZAWA – ŚRÓDMIEŚCIE”) skracamy tak jak na MAPIE świata
// Lista przejść do narysowania. (ax, ay) – pole, na które się „wychodzi” (tam leży strzałka).
export function opisPrzejsc(m, flagi = {}) {
  return m.przejscia.filter(p => !ukryte(p, flagi)).map(p => {
    const [dx, dy] = KROK[p.kier], cel = MAPY[p.do];
    const zamkniete = !!(p.wymaga && !flagi[p.wymaga]);
    const nazwa = m.wnetrze && !cel.wnetrze ? 'WYJŚCIE'
      : p.drzwi && zamkniete ? 'ZAMKNIĘTE'   // nie zdradzamy, co jest za drzwiami (np. ukryte laboratorium)
      : cel.nazwa.length > NAJDLUZSZA && UKLAD[p.do] ? UKLAD[p.do].n : cel.nazwa;
    // ktoś leży w przejściu (śpiący CHRUMAS): szyld chowamy, bo zlewałby się z jego chmurką „z z Z”
    const zastawione = m.npc.some(n => n.zapora && Math.hypot(n.x - p.x, n.y - p.y) < 4 && npcWidoczny(n, { flagi }));
    return { x: p.x, y: p.y, kier: p.kier, do: p.do, drzwi: !!p.drzwi, nazwa, zastawione, ax: p.x + dx, ay: p.y + dy, zamkniete, strzalki: p.strzalki || [] };
  });
}
