// =====================================================================
// LINA AWARYJNA – szybkie, bezpieczne wyjście z jaskini, wieży, laboratorium…
//
// O tym, czy lina działa, decyduje pole `lina` w danych mapy:
//   lina: true                     – wnętrze z drzwiami: wychodzimy przed te drzwi (m.zewnatrz)
//   lina: { mapa, x, y, kier }     – dokładne miejsce (wyspa, dalsze piętro, plansza bez drzwi)
//   brak pola                      – tu liny nie da się użyć (i się nie zużywa)
// Czysta logika. Czy miejsca są dobre, sprawdza tests/walidator-map.mjs.
// =====================================================================
import { MAPY } from '../dane/mapy.js';
import { moznaWejsc, najblizszeWolne } from './swiat.js';

export function celLiny(mapa) {
  const m = MAPY[mapa]; if (!m || !m.lina) return null;
  return m.lina === true ? m.zewnatrz || null : m.lina;
}

// Zwraca true, gdy gracz wyszedł (menu ma się wtedy zamknąć).
export async function uzyjLiny(G, port) {
  const c = celLiny(G.mapa);
  if (!c) { await port.mow('Tu LINA się nie przyda. Działa w jaskiniach, wieżach i innych zakamarkach, z których trudno wyjść.'); return false; }
  if (!(G.plecak.lina > 0)) return false;
  if (await port.wybierz(['TAK, WYCHODZĘ', 'NIE'], { tytul: 'Użyć LINY? Wyjdziesz tutaj: ' + MAPY[c.mapa].nazwa + '.' }) !== 0) return false;
  // na polu wyjścia może akurat stać postać – wtedy najbliższe wolne pole
  const [x, y] = moznaWejsc(c.mapa, c.x, c.y, G) ? [c.x, c.y] : najblizszeWolne(c.mapa, c.x, c.y, G) || [c.x, c.y];
  G.plecak.lina--;
  await port.mow(G.imie + ' zarzuca LINĘ i… hop! Już na zewnątrz!');
  await port.przenies(c.mapa, x, y, c.kier || 'down');
  return true;
}
