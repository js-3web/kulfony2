// =====================================================================
// PRZEDMIOTY TRZYMANE – dawanie, zabieranie i działanie w walce.
// Kulfon pamięta swój przedmiot w polu `przedmiot` (np. 'opaska'), więc idzie on
// razem z nim do SKRZYNKI, na wymianę i do zapisu gry.
// Bonusy do ATAKU, OBRONY i SZYBKOŚCI dolicza przelicz() w kulfon.js – dzięki temu
// działają wszędzie tak samo: w walce, w pojedynku i na karcie Kulfona.
// Dane przedmiotów: src/dane/przedmioty-trzymane.js
// =====================================================================
import { PRZEDMIOTY } from '../dane/kulfony.js';
import { przelicz, bonusy } from './kulfon.js';

export const trzyma = m => PRZEDMIOTY[m.przedmiot] || null;
export const doTrzymania = G => Object.keys(PRZEDMIOTY).filter(id => PRZEDMIOTY[id].trzymany && G.plecak[id] > 0);

export function zabierzPrzedmiot(G, m) {
  const id = m.przedmiot; if (!id) return null;
  delete m.przedmiot; przelicz(m);
  G.plecak[id] = Math.min(999, (G.plecak[id] || 0) + 1);
  return id;
}
// Daje przedmiot z plecaka; poprzedni wraca do plecaka. Zwraca true, gdy się udało.
export function dajPrzedmiot(G, m, id) {
  if (!m || !PRZEDMIOTY[id] || !PRZEDMIOTY[id].trzymany || !(G.plecak[id] > 0) || m.przedmiot === id) return false;
  zabierzPrzedmiot(G, m);
  G.plecak[id]--; m.przedmiot = id; przelicz(m);
  return true;
}

// ---------------------------------------------------------------- w walce
// Obrażenia dla D. KONICZYNA raz na walkę zostawia 1 PŻ. Zwraca true, gdy właśnie uratowała.
export function zadajObrazenia(W, D, ile) {
  if (bonusy(D).ratuje && D.pz > 1 && ile >= D.pz) {
    W.uratowani = W.uratowani || new Set();
    if (!W.uratowani.has(D)) { W.uratowani.add(D); D.pz = 1; return true; }
  }
  D.pz = Math.max(0, D.pz - ile);
  return false;
}
export const tekstRatunku = D => trzyma(D).nazwa + ' przynosi szczęście! ' + D.nazwa + ' trzyma się na nogach – został mu 1 PŻ!';

// Koniec tury: TERMOS leczy walczące Kulfony. strony = [['p', Kulfon], …].
// Napis tylko za pierwszym razem w walce – potem widać sam rosnący pasek (walka nie zwalnia).
export async function koniecTury(W, strony, port) {
  for (const [s, m] of strony) {
    const czesc = m && bonusy(m).coTure;
    if (!czesc || m.pz <= 0 || m.pz >= m.maxpz) continue;
    m.pz = Math.min(m.maxpz, m.pz + Math.max(1, Math.floor(m.maxpz * czesc)));
    await port.anim('pz', { strona: s });
    W.najedzeni = W.najedzeni || new Set();
    if (!W.najedzeni.has(m)) { W.najedzeni.add(m); await port.mow(m.nazwa + ' popija z TERMOSU i odzyskuje trochę PŻ!'); }
  }
}
