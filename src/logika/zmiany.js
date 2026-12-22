// =====================================================================
// CO NOWEGO? – które wpisy z listy zmian pokazać temu graczowi.
// Zapis gry pamięta w G.zmiany ostatnią wersję, której listę gracz już widział.
// =====================================================================
import { ZMIANY } from '../dane/zmiany.js';

// Porównuje numery wersji liczba po liczbie (jako tekst „2.9.0” byłoby „większe” niż „2.18.0”).
// Wynik: > 0, gdy a jest nowsza; < 0, gdy starsza; 0, gdy takie same.
export function porownajWersje(a, b) {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}

// widziana = '' (zapis sprzed 2.18 – gracz nie widział jeszcze żadnej listy) → tylko ostatnia aktualizacja.
// Kto nie grał przez kilka aktualizacji, dostaje wszystkie, które go ominęły (najwyżej 3 najnowsze).
export function noweZmiany(widziana, lista = ZMIANY) {
  if (!widziana) return lista.slice(0, 1);
  return lista.filter(z => porownajWersje(z.wersja, widziana) > 0).slice(0, 3);
}
