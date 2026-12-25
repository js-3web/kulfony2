// =====================================================================
// LEGOWISKO CHRUMASÓW (wersja 2.13) – boczna ścieżka ze SZLAKU NADMORSKIEGO.
//
// Zagadka dla chłopców:
//   1. Na Szlaku Nadmorskim, w przejściu na północ, śpi OGROMNY CHRUMAS (z „zzz” nad głową).
//      Mamrocze przez sen „mar… chew…”, tabliczka mówi, że budzi go zapach jedzenia.
//   2. MARCHEWKĘ sprzedaje tylko WARZYWNIAK w SKAŁKOWIE (poprzednie miasto).
//      Kto nie ma pieniędzy, dostanie jedną za darmo – nie da się utknąć.
//   3. Ogromny CHRUMAS zjada marchewkę i idzie na grządki → przejście wolne.
//   4. W Legowisku dzikie CHRUMASY uciekają z walki, jeśli najpierw nie dostaną MARCHEWKI
//      (PLECAK → MARCHEWKA w walce; zasada jest w src/logika/walka.js).
// =====================================================================

export const MAPY_CHRUMASY = {
  chrumasowa_sciezka: {
    lina: { mapa: 'nadmorski', x: 11, y: 0 },
    nazwa: 'CHRUMASOWA ŚCIEŻKA', muzyka: 'droga', niebo: '#b0dcf0', obrzeze: 'R',
    kafle: [
      'RRRRRR=RRRRRRR',
      'RRR,,,=,,,RRRR',
      'RR,,,,=,,,,RRR',
      'RR,,===..,,,RR',
      'R,,,=....f.,,R',
      'R,,.=.TT...,,R',
      'R,,==TTTT..,,R',
      'R..=TTTTTT...R',
      'R..=.TTTT....R',
      'R..===TT...,,R',
      'R,,..=....,,,R',
      'R,,,.=S..,,,,R',
      'RR,,,==..,,,RR',
      'RRR,,,=.,,,RRR',
      'RRRRR,=.RRRRRR',
      'RRRRRR=RRRRRRR'],
    przejscia: [
      { x: 6, y: 15, kier: 'down', do: 'nadmorski', tx: 11, ty: 0 },
      { x: 6, y: 0, kier: 'up', do: 'legowisko', tx: 9, ty: 13 }],
    tabliczki: { '6,11': ['CHRUMASOWA ŚCIEŻKA', '↑ LEGOWISKO CHRUMASÓW', 'Dzikie CHRUMASY są bardzo płochliwe. Głodny CHRUMAS nie zostanie w walce ani chwili!'] },
    spotkania: { szansa: 0.1, lista: [['kicajek', 16, 18, 30], ['grzybek', 16, 18, 25], ['zolwik', 16, 18, 20], ['kropka', 16, 18, 25]] },
    npc: [
      { id: 'grzybiarz', x: 10, y: 8, kier: 'left', wyglad: 'dziadek', mowi: ['GRZYBIARZ: Idziesz do LEGOWISKA? Ja tam zawsze noszę marchewkę w kieszeni.', 'Chrumasy to łakomczuchy. Najpierw poczęstunek, potem zabawa!'] }
    ]
  },
  legowisko: {
    lina: { mapa: 'nadmorski', x: 11, y: 0 },
    nazwa: 'LEGOWISKO CHRUMASÓW', muzyka: 'droga', niebo: '#b8e0f0',
    kafle: [
      'TTTTTTTTTTTTTTTTTTTT',
      'T,,,,,T...gggg..,,,T',
      'T,,,,,....gggg..,,,T',
      'T,,,.............,,T',
      'T,,..~~~~....f...,,T',
      'T,...~~~~~.......,,T',
      'T,...~~~~~..,,,...,T',
      'T....~~~~..,,,,,...T',
      'T..f......,,,,,..c.T',
      'T,,.......S......,,T',
      'T,,,..............,T',
      'T,,,,....,,,...,,,,T',
      'TT,,,,...=...,,,,,TT',
      'TTTTTTTTT=TTTTTTTTTT'],
    przejscia: [{ x: 9, y: 13, kier: 'down', do: 'chrumasowa_sciezka', tx: 6, ty: 0 }],
    tabliczki: { '10,9': ['LEGOWISKO CHRUMASÓW', 'Tu mieszkają CHRUMASY – najwięksi śpiochy i łakomczuchy Zarzecza.', 'Prosimy nie płoszyć! Kto chce się zaprzyjaźnić, niech najpierw POCZĘSTUJE.'] },
    skrzynie: { '17,8': { flaga: 'skrzynia_legowisko', przedmiot: 'marchewka', ile: 2 } },
    spotkania: { szansa: 0.14, lista: [['chrumas', 17, 20, 45], ['kicajek', 16, 18, 20], ['kropka', 16, 18, 15], ['grzybek', 16, 18, 10], ['zolwik', 17, 19, 10]] },
    npc: [
      { id: 'zosia', x: 7, y: 10, kier: 'down', wyglad: 'dziewczynka', skrypt: 'hodowczyni' },
      { id: 'chrumas_je', x: 12, y: 2, kier: 'down', szablon: 'swinka', paleta: ['#c88a4a', '#f8f0e0', '#f0a0a0'], rozmiar: 2.6, wymaga: 'chrumas_obudzony',
        mowi: ['Ogromny CHRUMAS zajada się na grządkach. Chrum, chrum, chrum!', 'Patrzy na ciebie z wdzięcznością… i je dalej.'] },
      { id: 'chrumasek', x: 16, y: 3, kier: 'left', szablon: 'swinka_spi', paleta: ['#e0c090', '#f8f0e0', '#f0a0a0'], spi: true,
        mowi: ['Mały CHRUMAS śpi zwinięty w kłębek. Chrrr… zzz…', '(Śpiącego nie da się złapać. Dzikie CHRUMASY czekają w wysokiej trawie!)'] }
    ]
  },
  warzywniak: {
    nazwa: 'WARZYWNIAK PANI BASI', wnetrze: true, muzyka: 'centrum', sciany: '#f0f0d0', podloga: '#c8a878',
    kafle: [
      '########',
      '#rr_rr_#',
      '#_kkk__#',
      '#______#',
      '#P____P#',
      '##E#####'],
    wyjscie: [2, 5],
    npc: [{ id: 'basia', x: 3, y: 1, kier: 'down', wyglad: 'halina', skrypt: 'warzywniak' }]
  }
};
