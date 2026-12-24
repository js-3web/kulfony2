// =====================================================================
// ARENY – które tło walki pasuje do miejsca, w którym stoi gracz?
// Czysta logika (bez rysowania): dostaje stan gry, oddaje { rodzaj, mapa }.
// Samo rysowanie teł jest w src/grafika/areny.js – pod tą samą nazwą rodzaju.
//
// Kolejność pytań (pierwsze „tak” wygrywa):
//   1. mapa nawiedzona?                      → upiorne
//   2. mapa ma w danych pole  arena: '…' ?   → to tło (np. kopalnia: 'jaskinia')
//   3. pływanie po morzu, wnętrze, śnieg, popiół? → tło tego terenu
//   4. zwykły dwór: patrzymy na pole pod graczem i na pola dookoła (piasek, woda, zboże, skały, drzewa)
// =====================================================================
import { MAPY } from '../dane/mapy.js';
import { kafel, nawiedzona } from './swiat.js';

export const RODZAJE_AREN = ['laka', 'las', 'pole', 'rzeka', 'bagno', 'plaza', 'morze', 'skaly', 'szczyty', 'jaskinia', 'lodowa', 'snieg', 'wulkan', 'kuznia', 'miasto', 'laboratorium', 'palac', 'wnetrze', 'upiorne'];

const ZASIEG = 3;   // ile pól w każdą stronę ogląda się gra
export function polaDookola(mapa, x, y) {   // ile jest jakich kafli wokół gracza, np. { '~': 12, p: 9 }
  const ile = {};
  for (let b = y - ZASIEG; b <= y + ZASIEG; b++) for (let a = x - ZASIEG; a <= x + ZASIEG; a++) { const k = kafel(mapa, a, b); if (k) ile[k] = (ile[k] || 0) + 1; }
  return ile;
}

export function rodzajAreny(G) {
  const m = MAPY[G.mapa]; if (!m) return 'laka';
  if (nawiedzona(G.mapa, G.flagi)) return 'upiorne';
  if (m.arena) return m.arena;
  if (m.morze) return 'morze';
  if (m.wnetrze) return m.teren === 'lod' ? 'lodowa' : 'wnetrze';
  if (m.teren === 'snieg') return 'snieg';
  if (m.teren === 'popiol') return 'wulkan';
  const ile = polaDookola(G.mapa, G.x, G.y), n = k => ile[k] || 0;
  if (kafel(G.mapa, G.x, G.y) === 'p' || n('p') >= 8) return 'plaza';
  if (n('~') + n('m') + n('d') >= 6) return 'rzeka';
  if (n('Y') >= 6) return 'pole';
  if (n('R') + n('K') + n('C') >= 8) return 'skaly';
  if (n('T') >= 14) return 'las';
  return 'laka';
}
export const arenaDla = G => ({ rodzaj: rodzajAreny(G), mapa: G.mapa });

// Arena przysłana przez grę brata (walka 2 na 2, pojedynek): bierzemy tylko znane nazwy.
export const sprawdzArene = a => a && RODZAJE_AREN.includes(a.rodzaj) ? { rodzaj: a.rodzaj, mapa: Object.hasOwn(MAPY, a.mapa) ? a.mapa : null } : null;
