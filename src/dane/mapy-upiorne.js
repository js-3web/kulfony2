// =====================================================================
// LEGOWISKO UPIORNEJ ŚWINKI (wersja 2.20) – ukryta odnoga SZLAKU NADMORSKIEGO.
//
//   1. Gracz idzie szlakiem, nagle podbiega przestraszony KAMILEK („tam jest DUCH!”) i ucieka.
//      Dopiero wtedy między skałami pokazuje się ścieżka ze strzałką (flaga kamilek).
//   2. Legowisko jest nawiedzone (pole nawiedzona: flaga, która zdejmuje czar): ciemno, mgła, a świnki
//      CHRUMAS, WENGLIN i WĄSACZ są agresywne. Nie da się ich wtedy łapać ani karmić.
//   3. Boss: duch świnki PYSIEK. Po wygranej (flaga pysiek_pokonany) plansza robi się kolorowa,
//      a świnki są tylko głodne – jak CHRUMAS: MARCHEWKA, potem KULFOKULA (src/logika/walka.js).
// Teksty i przebieg: src/logika/fabula-upiorne.js
// =====================================================================

export const MAPY_UPIORNE = {
  upiorne: {
    lina: { mapa: 'nadmorski', x: 24, y: 0 },
    nazwa: 'LEGOWISKO UPIORNEJ ŚWINKI', muzyka: 'droga', niebo: '#a8e8ff',
    nawiedzona: 'pysiek_pokonany', nawiedzenie: { niebo: '#2c2444', mgla: [13, 27], muzyka: 'duch' },
    kafle: [
      'TTTTTTTTTTTTTTTTT',
      'TTTTggg...gggTTTT',
      'TT,,....=....,,TT',
      'T,,,,...=...,,,,T',
      'T,,K....=....K,,T',
      'T,,,,,,,,,,,,,,,T',
      'T,,,,,,,,,,,,,,,T',
      'T,,..~~.=...,,,,T',
      'T,...~~.=..f..,,T',
      'T.f.....=S....c.T',
      'TT......=......TT',
      'TTT,,...=...,,TTT',
      'TTTT,,..=..,,TTTT',
      'TTTTTTTT=TTTTTTTT'],
    przejscia: [{ x: 8, y: 13, kier: 'down', do: 'nadmorski', tx: 24, ty: 0 }],
    tabliczki: { '9,9': 'upiornaTabliczka' },
    skrzynie: { '14,9': { flaga: 'skrzynia_upiorne', przedmiot: 'supermikstura', ile: 2 } },
    spotkania: { szansa: 0.14, szansaDuch: 0.2, lista: [['chrumas', 17, 19, 30], ['wenglin', 17, 19, 35], ['wasacz', 17, 19, 35]] },
    npc: [
      { id: 'pysiek', x: 8, y: 1, kier: 'down', szablon: 'swinka', paleta: ['#dce8ff', '#ffffff', '#a8c0f0'], rozmiar: 1.9, duch: true, ukryj: 'pysiek_pokonany', skrypt: 'pysiek' },
      { id: 'kamilek', x: 10, y: 9, kier: 'left', wyglad: 'kamilek', wymaga: 'pysiek_pokonany', skrypt: 'kamilekPo' },
      { id: 'wenglin_je', x: 5, y: 2, kier: 'down', szablon: 'swinka_lata', paleta: ['#24242c', '#34343e', '#50505c'], wymaga: 'pysiek_pokonany',
        mowi: ['WENGLIN skubie trawkę. Zerka na twój plecak… czy tam jest MARCHEWKA?'] },
      { id: 'wasacz_je', x: 11, y: 2, kier: 'down', szablon: 'swinka_wasy', paleta: ['#d89048', '#f8ecd8', '#f0a0a0', '#4a2814'], wymaga: 'pysiek_pokonany',
        mowi: ['WĄSACZ czyści swoje wspaniałe wąsy. Już nikogo nie tryka!'] }
    ]
  }
};
