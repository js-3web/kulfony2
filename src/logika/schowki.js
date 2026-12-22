// =====================================================================
// SZUKANIE PRZEDMIOTÓW – gracz staje przed szafą, kamieniem albo dziwnym
// drzewem i naciska A. Każdy schowek działa raz dla każdego gracza: co już
// znalezione, pamiętają flagi „skarb_<id>” (zapisują się razem z grą).
// Czysta logika – testowana w Node. Dane: src/dane/schowki.js.
// =====================================================================
import { SCHOWKI, GDZIE, PUSTE } from '../dane/schowki.js';
import { PRZEDMIOTY } from '../dane/kulfony.js';

const WSZYSTKIE = Object.values(SCHOWKI).flatMap(m => Object.values(m));
export const ILE_SCHOWKOW = WSZYSTKIE.length;
export const NAGRODA_KOMPLET = 'zlotakula';   // za znalezienie wszystkiego

export const schowekNa = (mapa, x, y) => (SCHOWKI[mapa] || {})[x + ',' + y] || null;
export const znaleziony = (flagi, s) => !!flagi['skarb_' + s.id];
export const ileZnalezionych = G => WSZYSTKIE.filter(s => znaleziony(G.flagi, s)).length;

export async function przeszukaj(G, s, kafel, port) {
  if (znaleziony(G.flagi, s)) return port.mow(PUSTE[kafel]);
  await port.mow(GDZIE[kafel]);
  // Najpierw zapis, potem napisy: zamknięcie gry w trakcie rozmowy nie zgubi przedmiotu ani nie da go dwa razy.
  G.flagi['skarb_' + s.id] = 1;
  if (s.kd) G.kd = Math.min(999999, G.kd + s.kd);
  else G.plecak[s.przedmiot] = Math.min(999, (G.plecak[s.przedmiot] || 0) + s.ile);
  const ile = ileZnalezionych(G), komplet = ile === ILE_SCHOWKOW && !G.flagi.skarby_komplet;
  if (komplet) { G.flagi.skarby_komplet = 1; G.plecak[NAGRODA_KOMPLET] = Math.min(999, (G.plecak[NAGRODA_KOMPLET] || 0) + 1); }
  port.zapisz();
  await port.anim('znalezisko');
  await port.mow(G.imie + ' znajduje: ' + (s.kd ? s.kd + ' KD' : PRZEDMIOTY[s.przedmiot].nazwa + (s.ile > 1 ? ' ×' + s.ile : '')) + '!');
  await port.mow('Znalezione skarby: ' + ile + ' z ' + ILE_SCHOWKOW + '.');
  if (komplet) await port.mow('To już WSZYSTKIE skarby! W nagrodę: ' + PRZEDMIOTY[NAGRODA_KOMPLET].nazwa + '!');
  if ('KTR'.includes(kafel)) port.odswiezMape();   // na zewnątrz i w jaskiniach gaśnie złoty błysk
}
