// =====================================================================
// ROZDZIAŁ 7 – MROŹNICA. Z Wulkanowa na wschód (po przebudzeniu smoka):
// Mroźna Przełęcz → Mroźnica (liderka: NARCIARKA OLA, ODZNAKA LODU, lodowisko z zagadką)
//   → Lodowa Jaskinia na przełęczy: zamrożony MAMUTONIS. Budzi go RÓG PASTERSKI (melodia od pasterza).
// Nowy kafel: i lód – kto na niego wejdzie, jedzie, aż stuknie w przeszkodę albo zjedzie na zwykły grunt.
// Mapy z „teren: 'snieg'” są białe, a drzewa mają czapy śniegu.
// =====================================================================
import { centrum, domek } from './mapy-zarzecze.js';

const MAMUT_LOD = ['#a8d0e8', '#e8f8ff', '#c8e0f0', '#6890b0'];   // mamut zamknięty w bryle lodu

export const MAPY_R7 = {
  przelecz: {
    nazwa: 'MROŹNA PRZEŁĘCZ', muzyka: 'droga', niebo: '#d8e8f4', teren: 'snieg', mgla: [16, 36],
    kafle: [
      'TTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTBBBBBTTTTTTTTTTT',
      'T.....,,,.BBBBB..,,,,....T',
      'T.....,,,.BBDBB..,,,,....T',
      'T.....,,,...===..,,,,....T',
      'T..iiiii......=..........T',
      'T..iiiii..TT..=...iiii...T',
      'T..iiiii..TT..=...iiii.c.T',
      '==========================',
      'T.........S.....,,,,,,...T',
      'T..,,,,,........,,,,,,...T',
      'T..,,,,,...iiii.,,,,,,...T',
      'T..,,,,,...iiii..........T',
      'T..........iiii.....TT...T',
      'T...................TT...T',
      'TTTTTTTTTTTTTTTTTTTTTTTTTT'],
    budynki: [{ x: 10, y: 1, w: 5, h: 3, dach: '#e8f0f8', rodzaj: 'jaskinia', drzwi: [12, 3], do: 'jaskinia', wymaga: 'odznaka_lodu',
      bez: ['Wejście do LODOWEJ JASKINI zasypał śnieg. Z głębi słychać… chrapanie?', 'Na kamieniu napis: „Tylko dla tych, co mają ODZNAKĘ LODU – reszta niech się nie ślizga”.'] }],
    przejscia: [
      { x: 0, y: 8, kier: 'left', do: 'wulkanowo', tx: 23, ty: 9 },
      { x: 25, y: 8, kier: 'right', do: 'mroznica', tx: 0, ty: 8 }],
    tabliczki: { '10,9': ['MROŹNA PRZEŁĘCZ', '← WULKANOWO   MROŹNICA →', '↑ LODOWA JASKINIA (uwaga: ślisko!)'] },
    skrzynie: { '23,7': { flaga: 'skrzynia_przelecz', przedmiot: 'supermikstura', ile: 3 } },
    spotkania: { szansa: 0.12, lista: [['pingwirek', 37, 40, 30], ['sniezak', 37, 40, 25], ['sopelek', 38, 40, 15], ['fokarz', 38, 40, 15], ['mglistrach', 38, 40, 15]] },
    npc: [
      { id: 'narciarz', x: 7, y: 9, kier: 'right', wyglad: 'chlopiec', trener: { imie: 'NARCIARZ KAROL', wzrok: 4, druzyna: [['sniezak', 38], ['fokarz', 39]], kd: 860,
          zaczepka: ['KAROL: Zjeżdżałem tu na krechę! Teraz zjadę z tobą w walce!'], przegrana: ['KAROL: Wywrotka…'] },
        poWalce: ['KAROL: Na lodzie nie da się skręcić. Jedziesz, aż się w coś stukniesz. Kamienie to twoi przyjaciele!'] },
      { id: 'alpinistka', x: 20, y: 10, kier: 'left', wyglad: 'dziewczynka', trener: { imie: 'ALPINISTKA DOMINIKA', wzrok: 4, druzyna: [['pingwirek', 38], ['sopelek', 39], ['glazor', 39]], kd: 900,
          zaczepka: ['DOMINIKA: Weszłam na każdy szczyt Zarzecza oprócz Orlich. Ty też wejdziesz – po walce!'], przegrana: ['DOMINIKA: Zabrakło mi tlenu…'] },
        poWalce: ['DOMINIKA: W jaskini śpi mamut z legendy. Ludzie w szarych kombinezonach nosili tam jakieś zamrażarki.'] },
      { id: 'agent_pr', x: 14, y: 5, kier: 'left', wyglad: 'agent', ukryj: 'mamut_obudzony', trener: { imie: 'AGENT NOWOKULF', wzrok: 3, druzyna: [['klonek', 38], ['sopelek', 39], ['gackor', 39]], kd: 900,
          zaczepka: ['AGENT: Smok nam uciekł, ale mamut nie ucieknie. Jest zamrożony na kość!'], przegrana: ['AGENT: Brr… Idę się ogrzać.'] },
        poWalce: ['AGENT: Kierowniczka Roza już jest w jaskini. Zanim tam dojdziesz, ISKRA będzie nasza!'] }
    ]
  },
  mroznica: {
    nazwa: 'MROŹNICA', muzyka: 'wioska', niebo: '#e0ecf8', teren: 'snieg',
    kafle: [
      'TTTTTTTTTTT=TTTTTTTTTTTT',
      'T..........=...........T',
      'T.BBBBB....=BBBBBBB....T',
      'T.BBBBB....=BBBBBBB....T',
      'T.BBDBB....=BBBDBBB....T',
      'T...========...=.......T',
      'T...S...=.iiii.=...S...T',
      'T.......=.iiii.=.......T',
      '=======================T',
      'T.=....................T',
      'T.=BBBB.......,,,,,....T',
      'T.=BBBB.......,,,,,..c.T',
      'T.=BDBB.......,,,,,....T',
      'T.===......f.f.........T',
      'T......................T',
      'TTTTTTTTTTTTTTTTTTTTTTTT'],
    budynki: [
      { x: 2, y: 2, w: 5, h: 3, dach: '#e03040', rodzaj: 'centrum', drzwi: [4, 4], do: 'centrum_mroznica' },
      { x: 12, y: 2, w: 7, h: 3, dach: '#3a70b0', rodzaj: 'lodowisko', drzwi: [15, 4], do: 'lodowisko' },
      { x: 3, y: 10, w: 4, h: 3, dach: '#8a5a3a', drzwi: [4, 12], do: 'dom_pasterza', komin: true }],
    przejscia: [
      { x: 0, y: 8, kier: 'left', do: 'przelecz', tx: 25, ty: 8 },
      { x: 11, y: 0, kier: 'up', do: 'orle_szczyty', tx: 12, ty: 24, wymaga: 'mamut_obudzony',
        bez: ['Droga na ORLE SZCZYTY jest zasypana śniegiem. Z jaskini na przełęczy co chwila sypie lawina…', 'Coś tam się dzieje. Najpierw trzeba sprawdzić LODOWĄ JASKINIĘ.'] }],
    tabliczki: {
      '4,6': ['MROŹNICA – najzimniejsze miasto Zarzecza.', '← MROŹNA PRZEŁĘCZ', '↑ ORLE SZCZYTY'],
      '19,6': ['LODOWISKO NARCIARKI OLI', '„Kto się nie przewraca, ten nie jeździ!”']
    },
    skrzynie: { '21,11': { flaga: 'skrzynia_mroznica', przedmiot: 'ozywiacz', ile: 2 } },
    spotkania: { szansa: 0.12, lista: [['sniezak', 38, 41, 40], ['pingwirek', 38, 41, 40], ['fokarz', 39, 41, 20]] },
    npc: [
      { id: 'dzieciak_m', x: 9, y: 7, kier: 'right', wyglad: 'chlopiec', mowi: ['CHŁOPIEC: Patrz, jak jadę! Wiiiii!', 'Na lodzie nie da się zatrzymać w połowie. Trzeba planować, gdzie się stuknąć!'] },
      { id: 'sprzedawczyni_m', x: 20, y: 9, kier: 'down', wyglad: 'mama', mowi: ['SPRZEDAWCZYNI: Gorąca herbata z malinami! Ach, nie masz kubka? Szkoda.', 'Pasterz Wojtek z domu z kominem ma RÓG, którym ponoć budzi się mamuty. Ha! Bajki.'] }
    ]
  },
  centrum_mroznica: centrum('KULFOCENTRUM W MROŹNICY'),
  dom_pasterza: domek('DOM PASTERZA', [
    { id: 'pasterz', x: 5, y: 3, kier: 'left', wyglad: 'dziadek', skrypt: 'pasterz' }], '#e0d0b8'),
  lodowisko: {
    lina: true,
    nazwa: 'LODOWISKO NARCIARKI OLI', wnetrze: true, teren: 'lod', muzyka: 'centrum', sciany: '#c8dcf0', podloga: '#e8f0f8',
    kafle: [
      '#############',
      '#RRR_____RRR#',
      '#RRRRR_RRRRR#',
      '#iiiiRiiiiii#',
      '#iiRiiiiiiRi#',
      '#iiiiiiiiiii#',
      '#iiiiiiiiiii#',
      '#iiiRiiiiiii#',
      '#iiRRRRiiiiR#',
      '#iiiiiiRiiii#',
      '#####___#####',
      '######E######'],
    wyjscie: [6, 11],
    npc: [
      { id: 'ola', x: 6, y: 1, kier: 'down', wyglad: 'ola', skrypt: 'lider', lider: 'ola' },
      { id: 'lyzwiarka', x: 5, y: 10, kier: 'right', wyglad: 'dziewczynka', trener: { imie: 'ŁYŻWIARKA ZUZIA', wzrok: 1, druzyna: [['pingwirek', 39], ['sniezak', 40]], kd: 900,
          zaczepka: ['ZUZIA: Piruet i walka! Ola patrzy!'], przegrana: ['ZUZIA: Upadłam… z gracją.'] },
        poWalce: ['ZUZIA: Do Oli jedzie się tak: w górę, w lewo, w górę, w prawo… Nie, nie powiem. Sam kombinuj!'] },
      { id: 'hokeista', x: 7, y: 10, kier: 'left', wyglad: 'chlopiec', trener: { imie: 'HOKEISTA BARTEK', wzrok: 1, druzyna: [['sopelek', 40], ['fokarz', 40]], kd: 920,
          zaczepka: ['BARTEK: Wjeżdżasz na lód? Najpierw bramka – walczymy!'], przegrana: ['BARTEK: Kara dwie minuty… dla mnie.'] },
        poWalce: ['BARTEK: Ola ma PINGWINORA. Ogień i kamień topią go jak bałwana!'] }]
  },
  jaskinia: {
    lina: true,
    nazwa: 'LODOWA JASKINIA', wnetrze: true, teren: 'lod', muzyka: 'trener', sciany: '#90b8d8', podloga: '#c8dce8',
    kafle: [
      '###############',
      '#RR_________RR#',
      '#R___________R#',
      '#RRRRRR_RRRRRR#',
      '#RiRiiiiiiiiii#',
      '#iiiiiiiiiiiii#',
      '#iiiiiiiRiiiii#',
      '#iiiiiiiiiiiii#',
      '#iiiiiiiRiiRiR#',
      '#RRRiRiRiiiiii#',
      '#RRRRR___RRRRR#',
      '#_____________#',
      '#######E#######'],
    wyjscie: [7, 12],
    npc: [
      { id: 'mamut_lod', x: 7, y: 1, kier: 'down', szablon: 'mamut', paleta: MAMUT_LOD, skrypt: 'mamut', ukryj: 'mamut_obudzony' },
      { id: 'mamutonis', x: 7, y: 1, kier: 'down', legenda: ['mamutonis', 48], wymaga: 'mamut_obudzony', znika: 'MAMUTONIS zapada w zimowy sen… Obudzi się, gdy twoje Kulfony odpoczną w KULFOCENTRUM.' },
      { id: 'roza_lod', x: 5, y: 2, kier: 'right', wyglad: 'asystentka', ukryj: 'mamut_obudzony', mowi: ['KIEROWNICZKA ROZA: Nie podchodź do mamuta! Zamrażarka pracuje!'] },
      { id: 'technik', x: 3, y: 11, kier: 'right', wyglad: 'agent', ukryj: 'mamut_obudzony', trener: { imie: 'TECHNIK NOWOKULF', wzrok: 4, druzyna: [['klonek', 40], ['sopelek', 41], ['lawosz', 41]], kd: 960,
          zaczepka: ['TECHNIK: Zamrażarka na pełnej mocy! Mamut ma minus sto stopni i dalej chrapie!'], przegrana: ['TECHNIK: Przegrzałem się… w lodowej jaskini.'] },
        poWalce: ['TECHNIK: Roza jest na górze, przy mamucie. Ale po lodzie tam nie dojedziesz… chyba że umiesz liczyć kamienie.'] }]
  }
};
