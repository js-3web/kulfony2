// =====================================================================
// PIOSENKI – nuty i aranżacje (kto co gra). Same dane, bez dźwięku.
//
// Zapis nut: 'C5:2' = dźwięk C w 5. oktawie przez 2 kroki (krok = ósemka), '-' = cisza, '|' = koniec taktu.
// Każdy takt ma 4 kroki. MELODIA i BAS są te same, co w wersji Game Boy – chłopcy je znają, więc ich nie zmieniamy.
//   akordy    – trzy dźwięki naraz, na których „stoi” takt: 'C' (wesoły), 'Am' (smutniejszy), 'F:2 C:2' = dwa w takcie
//   przebiegi – melodia gra w kółko, ale za każdym razem w innym składzie; po ostatnim wraca pierwszy
//       mel / druga / akomp / tlo / bas: [instrument, głośność] – instrumenty są w src/orkiestra.js
//       druga  – drugi głos pod melodią (najbliższy niższy dźwięk akordu), liczy go src/logika/aranz.js
//       akomp  – [instrument, głośność, wzór], wzory są w aranz.js
//       bebny  – 8 znaków na takt (co pół kroku): K stopa, S werbel, m miotełka, h grzechotka, H tamburyn, T kocioł, C talerz
//       wejscie / zakonczenie – inne bębny w pierwszym / ostatnim takcie przebiegu
// =====================================================================
const WALKA = {
  bpm: 160, petla: true,
  melodia: 'E5 E5 D5 E5 | G5 E5 D5 B4 | C5 C5 B4 C5 | D5 C5 B4 A4 | E5 E5 D5 E5 | G5 A5 B5 G5 | F#5 E5 D#5 F#5 | E5:4',
  bas: 'E2 E3 E2 E3 | E2 E3 E2 E3 | A2 A3 A2 A3 | A2 A3 B2 B3 | E2 E3 E2 E3 | C3 C4 C3 C4 | B2 B3 B2 B3 | E2 E3 E2 E3',
  akordy: 'Em | Em | Am | Am:2 B7:2 | Em | C | B | Em',
  przebiegi: [
    { mel: ['rog', 1], mel2: ['puls', 0.35], akomp: ['smyczek', 0.55, 'galop'], bas: ['bas', 1], bebny: 'K.h.S.h.', wejscie: 'C.h.S.h.' },
    { mel: ['puls', 0.8], mel2: ['marimba', 0.6], akomp: ['smyczek', 0.5, 'galop'], tlo: ['smyczki', 0.6], bas: ['bas', 1], bebny: 'K.hKS.h.', zakonczenie: 'K.S.SSSS' },
    { mel: ['rog', 1], druga: ['rog', 0.55], mel2: ['puls', 0.35], akomp: ['smyczek', 0.6, 'galop'], tlo: ['smyczki', 0.6], bas: ['bas', 1], bebny: 'K.HKS.H.', wejscie: 'C.HKS.H.' },
    { mel: ['marimba', 1], mel2: ['flet', 0.5], akomp: ['gitara', 0.7, 'fala'], tlo: ['smyczki', 0.8], bas: ['bas', 0.9], bebny: 'T..TT.h.', zakonczenie: 'T.TTTTTT' }
  ]
};

export const PIOSENKI = {
  miasto: {
    bpm: 112, petla: true,
    melodia: 'G4 C5 E5 G5 | F5:2 E5:2 | D5 E5 F5 D5 | E5:4 | G4 C5 E5 G5 | A5:2 G5:2 | F5 E5 D5 B4 | C5:4 | E5 E5 F5 G5 | A5:2 F5:2 | G5 F5 E5 D5 | E5:2 C5:2 | D5 D5 E5 F5 | G5:2 E5:2 | D5 C5 B4 D5 | C5:4',
    bas: 'C3:2 G3:2 | F3:2 C3:2 | G3:2 B2:2 | C3:2 G2:2 | C3:2 G3:2 | F3:2 C3:2 | G3:2 G2:2 | C3:4 | A2:2 E3:2 | F3:2 C3:2 | C3:2 G3:2 | A2:2 E3:2 | G2:2 D3:2 | C3:2 E3:2 | G2:2 G3:2 | C3:4',
    akordy: 'C | F:2 C:2 | G7 | C | C | F:2 C:2 | G7 | C | Am | F | C:2 G:2 | Am | G | C | G | C',
    przebiegi: [
      { mel: ['flet', 1], mel2: ['puls', 0.22], akomp: ['gitara', 0.75, 'fala'], tlo: ['smyczki', 0.4], bas: ['bas', 0.8], bebny: '..h...h.' },
      { mel: ['kalimba', 1], druga: ['flet', 0.4], akomp: ['gitara', 0.7, 'brzdak'], tlo: ['smyczki', 0.6], bas: ['bas', 0.8], bebny: 'K.h.m.h.' },
      { mel: ['flet', 1], druga: ['kalimba', 0.5], mel2: ['puls', 0.22], akomp: ['gitara', 0.75, 'fala'], tlo: ['smyczki', 0.7], bas: ['bas', 0.85], bebny: 'K.h.m.hh' }
    ]
  },
  droga: {
    bpm: 138, petla: true,
    melodia: 'D5 F#5 A5 F#5 | G5:2 E5:2 | F#5 E5 D5 C#5 | D5:4 | B4 D5 G5 D5 | E5:2 C#5:2 | D5 E5 F#5 A5 | A5:4 | G5 F#5 E5 D5 | E5:2 B4:2 | C#5 D5 E5 F#5 | D5:4',
    bas: 'D3:2 A3:2 | E3:2 B2:2 | A2:2 E3:2 | D3:2 A2:2 | G2:2 D3:2 | A2:2 E3:2 | D3:2 F#3:2 | A2:2 A3:2 | E3:2 B3:2 | A2:2 E3:2 | A2:2 C#3:2 | D3:4',
    akordy: 'D | Em | A | D | G | A | D | A | Em | Asus2 | A | D',
    przebiegi: [
      { mel: ['flet', 1], mel2: ['puls', 0.25], akomp: ['gitara', 0.8, 'brzdak'], bas: ['bas', 0.9], bebny: 'K.h.m.h.' },
      { mel: ['flet', 1], druga: ['flet', 0.45], akomp: ['gitara', 0.75, 'fala'], tlo: ['smyczki', 0.6], bas: ['bas', 0.9], bebny: 'K.hhm.hh' },
      { mel: ['marimba', 1], mel2: ['puls', 0.25], akomp: ['gitara', 0.75, 'brzdak'], tlo: ['smyczki', 0.4], bas: ['bas', 0.9], bebny: 'K.h.K.h.' },
      { mel: ['rog', 0.8], mel2: ['flet', 0.55], druga: ['smyczki', 0.7], akomp: ['gitara', 0.8, 'fala'], tlo: ['smyczki', 0.7], bas: ['bas', 0.95], bebny: 'K.HhmhHh' }
    ]
  },
  wioska: {
    bpm: 100, petla: true,
    melodia: 'E5:2 D5 C5 | D5:2 G4:2 | C5 D5 E5 G5 | E5:4 | F5:2 E5 D5 | C5:2 A4:2 | B4 C5 D5 B4 | C5:4 | G5:2 E5 G5 | A5:2 G5:2 | F5 E5 D5 E5 | C5:4',
    bas: 'C3:4 | G2:4 | A2:4 | C3:4 | F2:4 | F2:4 | G2:4 | C3:4 | C3:4 | F2:4 | G2:4 | C3:4',
    akordy: 'C | G | Am | C | F | F | G | C | C | F | G7 | C',
    przebiegi: [
      { mel: ['okaryna', 1], akomp: ['gitara', 0.8, 'plynie'], bas: ['bas', 0.75] },
      { mel: ['kalimba', 1], mel2: ['okaryna', 0.3], akomp: ['gitara', 0.75, 'plynie'], tlo: ['smyczki', 0.6], bas: ['bas', 0.75], bebny: '..h...h.' },
      { mel: ['okaryna', 1], druga: ['okaryna', 0.45], akomp: ['harfa', 0.8, 'plynie'], tlo: ['smyczki', 0.7], bas: ['bas', 0.8], bebny: '..h.m.h.' }
    ]
  },
  centrum: {
    bpm: 120, petla: true,
    melodia: 'C5 E5 G5 E5 | F5 A5 C6 A5 | G5:2 E5:2 | D5:4 | C5 E5 G5 E5 | F5 A5 G5 F5 | E5:2 D5:2 | C5:4',
    bas: 'C3:2 G2:2 | F3:2 C3:2 | C3:2 E3:2 | G2:4 | C3:2 G2:2 | F3:2 G3:2 | G2:2 G2:2 | C3:4',
    akordy: 'C | F | C | G | C | F:2 G7:2 | C:2 G:2 | C',
    przebiegi: [
      { mel: ['kalimba', 1], akomp: ['harfa', 0.6, 'brzdak'], bas: ['bas', 0.7], bebny: '..h...h.' },
      { mel: ['flet', 0.9], mel2: ['kalimba', 0.5], akomp: ['harfa', 0.6, 'fala'], tlo: ['smyczki', 0.5], bas: ['bas', 0.7], bebny: 'K.h.m.h.' },
      { mel: ['dzwonki', 0.9], druga: ['kalimba', 0.5], akomp: ['gitara', 0.6, 'brzdak'], tlo: ['smyczki', 0.6], bas: ['bas', 0.7], bebny: '..h.m.h.' }
    ]
  },
  duch: {   // nawiedzone legowisko i dolina TYRANOKULFOSA: cicho, wolno i trochę strasznie
    bpm: 84, petla: true, poglos: 0.6,
    melodia: 'E5:2 -:2 | D#5:2 -:2 | E5 G5 F#5 D#5 | E5:4 | C5:2 -:2 | B4:2 -:2 | C5 E5 D#5 B4 | E4:4',
    bas: 'E2:4 | B2:4 | C3:4 | B2:4 | A2:4 | G2:4 | F#2:4 | E2:4',
    akordy: 'Em | B | Em | Em | Am | Em | F#dim:2 B:2 | Em',
    przebiegi: [
      { mel: ['zjawa', 0.9], tlo: ['smyczki', 0.8], bas: ['bas', 0.8] },
      { mel: ['dzwonki', 0.8], mel2: ['zjawa', 0.45], tlo: ['smyczki', 0.9], bas: ['bas', 0.8], bebny: 'T.......' }
    ]
  },
  walka: WALKA,
  trener: { ...WALKA, bpm: 176 },
  wygrana: {
    bpm: 140, petla: false,
    melodia: 'C5 E5 G5 C6:2 G5 C6:4 -:2', bas: 'C3:2 E3:2 G3:2 C3:6', akordy: 'C:12',
    przebiegi: [{ mel: ['rog', 1], mel2: ['dzwonki', 0.6], druga: ['rog', 0.5], akomp: ['harfa', 0.6, 'fala'], bas: ['bas', 0.9], bebny: 'K...K...K..hC...........' }]
  },
  leczenie: {
    bpm: 140, petla: false,
    melodia: 'C5 E5 G5 E5 C6:4', bas: 'C3:4 G3:4', akordy: 'C:8',
    przebiegi: [{ mel: ['dzwonki', 1], mel2: ['flet', 0.4], akomp: ['harfa', 0.7, 'fala'], tlo: ['smyczki', 0.6], bas: ['bas', 0.6] }]
  }
};

// BRZMIENIA MIEJSC – ta sama melodia, ale inne instrumenty tam, gdzie świat wygląda inaczej.
//   zamien – który instrument zastąpić, bebny – głośność bębnów, poglos – jak duże jest „pomieszczenie” (0–1)
export const BRZMIENIA = {
  laka: { zamien: {}, bebny: 1, poglos: 0.22 },
  snieg: { zamien: { flet: 'dzwonki', okaryna: 'dzwonki', marimba: 'dzwonki', kalimba: 'dzwonki', gitara: 'harfa', puls: 'flet' }, bebny: 0.6, poglos: 0.42 },
  jaskinia: { zamien: { flet: 'okaryna', gitara: 'harfa', marimba: 'kalimba' }, bebny: 0.45, poglos: 0.6 },
  ogien: { zamien: { flet: 'rog', okaryna: 'rog', kalimba: 'marimba', gitara: 'marimba' }, bebny: 1.2, poglos: 0.3 },
  morze: { zamien: { flet: 'akordeon', okaryna: 'akordeon', rog: 'akordeon' }, bebny: 1, poglos: 0.25 }
};
