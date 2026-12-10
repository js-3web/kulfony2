// =====================================================================
// MILUCH WRACA (wersja 2.14) – peleryna Franka z części 1 + leczenie
// CHRUMASEM u Tymka. Tylko logika i teksty (testowane w Node).
//
// Zagadka (tylko konto FRANKA):
//   1. Na SZLAKU NADMORSKIM (albo w PORTOWIE) wiatr zrywa MILUCHA z ramion,
//      MEWKI chowają go do gniazda na skałach (flaga miluch_porwany).
//   2. Mewki nie oddają skarbu. Podpowiedzi coraz wyraźniejsze (G.flagi.miluch_proby):
//      „frytki – MEWKI patrzą”, a po 2 próbach: mewki zerkają na ryby w PORTOWIE.
//   3. RYBAK w Portowie daje ŚWIEŻĄ RYBĘ (za darmo, zawsze, gdy nie masz) → DAJ RYBĘ → MILUCH wraca.
// Leczenie (jak w części 1): 30% PŻ całej drużyny, także zemdlonych, raz na 15 minut.
//   FRANEK – peleryna MILUCH (po odzyskaniu), TYMEK – przytulenie CHRUMASA (po złapaniu).
// =====================================================================
import { towarzyszDostepny } from './swiat.js';

const dodaj = (G, id, ile) => { G.plecak[id] = (G.plecak[id] || 0) + ile; };
async function mowWszystko(port, linie) { for (const t of linie) await port.mow(t); }
const jestFrankiem = G => String(G.imie).toUpperCase() === 'FRANEK';

export const ODNOWA = 15 * 60 * 1000, LECZY = 0.3;
export const maPeleryne = G => jestFrankiem(G) && !!G.flagi.miluch;
// Czy narysować pelerynę? Franek nosi MILUCHA od początku gry, aż wiatr go porwie (2.15.2).
export const nosiPeleryne = G => jestFrankiem(G) && (!G.flagi.miluch_porwany || !!G.flagi.miluch);

// Kto ma umiejętność leczenia? null = nikt
export function umiejetnosc(G) {
  if (maPeleryne(G)) return { id: 'miluch', nazwa: 'MILUCH', menu: 'MILUCH (LECZENIE)' };
  if (towarzyszDostepny(G)) return { id: 'chrumas', nazwa: 'CHRUMAS', menu: 'PRZYTUL CHRUMASA' };
  return null;
}
export const pozostalo = (G, teraz = Date.now()) => Math.max(0, (+G.flagi.leczenie_czas || 0) + ODNOWA - teraz);

// Użycie umiejętności (klawisz L albo menu START). Zwraca true, gdy leczyło.
export async function uzyjUmiejetnosci(G, port, teraz = Date.now()) {
  const u = umiejetnosc(G); if (!u) return false;
  const reszta = pozostalo(G, teraz);
  if (reszta) { await port.mow(u.id === 'miluch' ? 'MILUCH jeszcze odpoczywa. Znowu zadziała za ' + Math.ceil(reszta / 60000) + ' min.' : 'CHRUMAS ziewa i zwija się w kłębek. Przytul go znowu za ' + Math.ceil(reszta / 60000) + ' min.'); return false; }
  if (!G.druzyna.length) { await port.mow('Nie masz jeszcze Kulfonów do leczenia.'); return false; }
  if (G.druzyna.every(m => m.pz >= m.maxpz)) { await port.mow('Twoje Kulfony są w pełni sił. ' + u.nazwa + ' poczeka na lepszą okazję.'); return false; }
  let obudzone = 0;
  for (const m of G.druzyna) { if (m.pz <= 0) obudzone++; m.pz = Math.min(m.maxpz, m.pz + Math.ceil(m.maxpz * LECZY)); }
  G.flagi.leczenie_czas = teraz;
  if (port.leczenie) await port.leczenie();
  await port.mow(u.id === 'miluch' ? G.imie + ' zakłada MILUCHA! Zielono-biała peleryna łopocze na wietrze…' : 'Przytulasz CHRUMASA… Jest mięciutki, ciepły i cicho chrumka!');
  await port.mow('Wszystkie twoje Kulfony odzyskują 30% sił!' + (obudzone ? ' Nawet zemdlone się budzą (' + obudzone + ')!' : ''));
  await port.mow(u.nazwa + ' musi teraz odpocząć. Następnym razem za 15 minut.');
  port.zapisz();
  return true;
}

// Czy po kroku zerwać pelerynę? (tylko Franek, tylko raz, nad morzem)
export const wiatrPorwie = G => jestFrankiem(G) && !G.flagi.miluch_porwany && (G.mapa === 'nadmorski' || G.mapa === 'portowo');

export const SKRYPTY_MILUCH = {
  async wiatrMilucha(G, port) {
    G.flagi.miluch_porwany = 1;
    if (port.wyglad) port.wyglad();   // peleryna znika z ramion – też u brata online
    await mowWszystko(port, ['Od morza wieje SILNY WIATR! Fuuuuu!', 'MILUCH – zielono-biała peleryna od mamy – zrywa się z ramion ' + dopelniacz(G.imie) + ' i leci wysoko w górę!',
      'Skrzek! Skrzek! Stado MEWEK łapie ją w dzioby…', '…i zanosi do swojego GNIAZDA na skałach SZLAKU NADMORSKIEGO!', G.imie + ': Hej! To MÓJ MILUCH! Oddawajcie!']);
    port.zapisz();
  },

  async gniazdoMewek(G, port) {
    if (!jestFrankiem(G) || !G.flagi.miluch_porwany) return mowWszystko(port, ['Gniazdo MEWEK uplecione z patyków, sznurków i… kawałków frytek.', 'Mewki patrzą na ciebie podejrzliwie.']);
    if (G.flagi.miluch) return port.mow('Puste gniazdo. Mewki zjadły rybę i drzemią najedzone. MILUCH jest znowu twój!');
    G.flagi.miluch_proby = (G.flagi.miluch_proby || 0) + 1;
    await port.mow('W gnieździe łopocze MILUCH! Pilnują go dwie groźne MEWKI.');
    if (G.plecak.ryba) {
      await port.mow('Mewki wyciągają szyje… Wywąchały ŚWIEŻĄ RYBĘ w twoim plecaku!');
      const c = await port.wybierz(['DAJ IM RYBĘ', 'NIE'], { tytul: 'Co robisz?' });
      if (c !== 0) return port.mow('Mewki skrzeczą obrażone.');
      G.plecak.ryba--; G.flagi.miluch = 1; delete G.flagi.miluch_proby;
      await mowWszystko(port, ['Rzucasz RYBĘ obok gniazda… Mewki rzucają się na nią z wrzaskiem!', 'Skrzek! Mlask! A MILUCH… spada prosto w twoje ręce!',
        G.imie + ' zakłada MILUCHA z powrotem na ramiona!', 'Naciśnij L (albo MILUCH w menu START): wszystkie Kulfony odzyskają 30% sił. Potem peleryna odpoczywa 15 minut.']);
      if (port.wyglad) port.wyglad();
      port.zapisz(); return;
    }
    const c = await port.wybierz(['ZABIERZ PELERYNĘ', 'POGOŃ MEWKI', 'ODEJDŹ'], { tytul: 'Co robisz?' });
    if (c === 0) await mowWszystko(port, ['Sięgasz do gniazda…', 'DZIOB! DZIOB! Au! Mewki dziobią cię w palce. Nie oddadzą swojego skarbu za darmo!']);
    else if (c === 1) await mowWszystko(port, [G.imie + ': A sio! A kysz!', 'Mewki ani drgną. Skrzeczą tylko: „Skrzek! Coś za coś!”']);
    else return;
    if (G.flagi.miluch_proby >= 2) await port.mow('Hmm… Mewki zerkają łakomie w stronę PORTOWA, gdzie rybacy wyładowują RYBY…');
  },

  async mewkaStraz(G, port) {
    if (G.flagi.miluch) return port.mow('MEWKA: Skrzeee… (Najedzona mewka drzemie na jednej nodze.)');
    return port.mow('MEWKA: SKRZEK! SKRZEK! (Pilnuje gniazda i patrzy na twój plecak. Czy tam jest coś do jedzenia?)');
  },

  async rybakPortowo(G, port, n) {
    if (jestFrankiem(G) && G.flagi.miluch_porwany && !G.flagi.miluch) {
      if (G.plecak.ryba) return port.mow('RYBAK: Masz już rybę! Zanieś ją tym rozbójniczkom z gniazda. Za rybę mewka odda wszystko!');
      dodaj(G, 'ryba', 1);
      await mowWszystko(port, ['RYBAK: Co? MEWKI porwały ci pelerynę? Ha, ha! Znam te łobuziary.', 'One nic nie oddają za darmo… ale za ŚWIEŻĄ RYBĘ oddałyby nawet własne pióra!',
        'Masz, prosto z kutra. Za darmo – dla mistrza nie żałuję!', G.imie + ' otrzymuje ŚWIEŻĄ RYBĘ!']);
      port.zapisz(); return;
    }
    return mowWszystko(port, n.mowi);
  }
};

// „z ramion FRANKA”, nie „FRANEKA”: polska odmiana imion na -EK (FRANEK → FRANKA, TYMEK → TYMKA).
export function dopelniacz(imie) {
  const s = String(imie || '');
  if (/EK$/i.test(s)) return s.slice(0, -2) + 'KA';
  if (/[AĄ]$/i.test(s)) return s.slice(0, -1) + 'Y';
  return s + 'A';
}
