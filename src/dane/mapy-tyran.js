// =====================================================================
// DOLINA TYRANOKULFOSA (wersja 2.22) – boczna dolina przy DRODZE ZWYCIĘZCÓW, tuż przed PAŁACEM LIGI.
// Wejście otwiera flaga „tyrano_spotkany” (scena z mamą Anią: src/logika/fabula-tyranokulfos.js).
//
// TYRANOKULFOS stoi pośrodku jeziora lawy. Lawa jest PŁASKA i nie da się na nią wejść, więc gracz nie wejdzie
// w środek wielkiego modelu – podejść można tylko od dołu. dy przesuwa sam rysunek (zasady gry liczą pole x, y).
// =====================================================================
export const MAPY_TYRAN = {
  dolina_tyrana: {
    lina: { mapa: 'droga_zwyciezcow', x: 19, y: 15, kier: 'left' },
    nazwa: 'DOLINA TYRANOKULFOSA', muzyka: 'duch', niebo: '#c89878', obrzeze: 'R', teren: 'popiol', mgla: [22, 44], kamera: 20,
    kafle: [
      'RRRRRRRRRRRRRRRRRRRRRR',
      'RRRRRRRRRRRRRRRRRRRRRR',
      'RRR....LLLLLLLL....RRR',
      'RR.....LLLLLLLL.....RR',
      'R..,,..LLLLLLLL..,,..R',
      'R..,,..LLLLLLLL..,,..R',
      'R..,,..LLLL.LLL..,,..R',
      'R..........=.........R',
      'R....K.....=.....K...R',
      'R.........S=.........R',
      'RRR........=.......RRR',
      'R..,,,,....=...,,,,..R',
      'R..,,,,....=...,,,,.cR',
      '============...,,,,..R',
      'R..,,,,........LL....R',
      'R..............LL....R',
      'RRRRRRRRRRRRRRRRRRRRRR'],
    przejscia: [{ x: 0, y: 13, kier: 'left', do: 'droga_zwyciezcow', tx: 19, ty: 15 }],
    tabliczki: { '10,9': ['DOLINA TYRANOKULFOSA', 'Wstęp na własną odpowiedzialność!', 'Pod spodem ktoś dopisał ładnym pismem: „Synku, pamiętaj o MIKSTURACH. Mama”'] },
    skrzynie: { '20,12': { flaga: 'skrzynia_tyran', przedmiot: 'megamikstura', ile: 2 } },
    spotkania: { szansa: 0.12, lista: [['smokun', 54, 57, 20], ['wulkanozuk', 54, 57, 25], ['jezozaur', 54, 57, 25], ['glazor', 54, 57, 20], ['krysztalor', 54, 57, 10]] },
    npc: [{ id: 'tyranokulfos', x: 11, y: 6, kier: 'down', dy: -2.2, legenda: ['tyranokulfos', 60], rozmiar: 4,
      powitanie: ['Ziemia drży pod twoimi stopami…', 'TYRANOKULFOS: RRRRRAAAAAAARRR!', 'To NAJSILNIEJSZY KULFON w całej krainie! Z tej walki nie da się uciec!'],
      znika: 'TYRANOKULFOS tupie nogą i chowa się za skałami. Wróci do doliny, gdy twoje Kulfony odpoczną w KULFOCENTRUM.',
      zlapany: 'TYRANOKULFOS… dołącza do twojej drużyny! Król Kulfonów jest teraz TWOIM przyjacielem!' }]
  }
};
