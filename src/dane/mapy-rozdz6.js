// =====================================================================
// ROZDZIAŁ 6 – WULKANOWO. Z Hrubieszawy na północ (po zamknięciu laboratorium):
// Dymne Pustkowia → Wulkanowo (lider: KOWAL BOGDAN, ODZNAKA OGNIA) → Smocza Kaldera.
//   W Kalderze śpi legendarny DRAKOKULFON. NOWOKULF chce wywiercić z niego ISKRĘ LEGEND.
//   Trzy stare POCHODNIE zapala Kulfon ognisty – gdy płoną wszystkie, smok się budzi.
// Nowe kafle: L lawa (nie da się wejść), j pochodnia (zapalasz ją Kulfonem typu OGIEŃ).
// Mapy z „teren: 'popiol'” mają szarą ziemię z popiołu i suche, popielate krzaki zamiast trawy.
// =====================================================================
import { centrum, domek } from './mapy-zarzecze.js';

export const MAPY_R6 = {
  pustkowia: {
    nazwa: 'DYMNE PUSTKOWIA', muzyka: 'droga', niebo: '#c8b0a0', obrzeze: 'R', teren: 'popiol', mgla: [14, 34],
    kafle: [
      'RRRRRRRRR=RRRRRRRRRR',
      'R........=.......c.R',
      'R.,,,,,..=..LLL....R',
      'R.,,,,,..=..LLL,,,.R',
      'R.,,,,,..=.....,,,.R',
      'R........=.....,,,.R',
      'R..RR....=.........R',
      'R..RR....=====.....R',
      'R............=.BBB.R',
      'R.LLLL.......=.BDB.R',
      'R.LLLL..,,,,.====..R',
      'R.......,,,,.=.....R',
      'R.......,,,,.=..LL.R',
      'R..S....,,,,.=..LL.R',
      'R.....========.....R',
      'R.....=............R',
      'R.....=...,,,,,,...R',
      'R.LL..=...,,,,,,...R',
      'R.LL..=...,,,,,,...R',
      'R.....=............R',
      'R.....====.....RR..R',
      'R.,,,,...=.....RR..R',
      'R.,,,,...=.........R',
      'R.,,,,...=....LLL..R',
      'R........=....LLL..R',
      'RRRRRRRRR=RRRRRRRRRR'],
    budynki: [{ x: 15, y: 8, w: 3, h: 2, dach: '#7a5448', rodzaj: 'jaskinia', ozdoba: '#f07820', drzwi: [16, 9], do: 'ognista1' }],   // miejsce z nagrodą (mapy-miejsca.js)
    przejscia: [
      { x: 9, y: 25, kier: 'down', do: 'srodmiescie', tx: 8, ty: 0 },
      { x: 9, y: 0, kier: 'up', do: 'wulkanowo', tx: 11, ty: 17 }],
    tabliczki: { '3,13': ['DYMNE PUSTKOWIA', 'Uwaga! Lawa jest GORĄCA. (Naprawdę. Nie sprawdzaj.)', '↑ WULKANOWO   ↓ HRUBIESZAWA'] },
    skrzynie: { '17,1': { flaga: 'skrzynia_pustkowia', przedmiot: 'ozywiacz', ile: 1 } },
    spotkania: { szansa: 0.12, lista: [['zarzyk', 31, 34, 30], ['dymek', 31, 34, 25], ['lawosz', 32, 34, 15], ['glazor', 31, 34, 15], ['gacek', 31, 33, 15]] },
    npc: [
      { id: 'geolog', x: 8, y: 4, kier: 'right', wyglad: 'dziadek', mowi: ['GEOLOG TADEUSZ: Ziemia tu jest ciepła jak piec. Wulkan śpi, ale chrapie!', 'Ostatnio pod Kalderą coś wierci. Ziemia drży co godzinę, równo jak w zegarku.'] },
      { id: 'turysta_p', x: 12, y: 11, kier: 'left', wyglad: 'chlopiec', trener: { imie: 'TURYSTA OSKAR', wzrok: 4, druzyna: [['dymek', 32], ['glazor', 33]], kd: 720,
          zaczepka: ['OSKAR: Robię zdjęcia lawy! I walczę z każdym, kto wejdzie w kadr!'], przegrana: ['OSKAR: Wyszedłem nieostro…'] },
        poWalce: ['OSKAR: ŻARZYKI mieszkają w popiołowych krzakach. Łap jednego – w Kalderze przyda ci się ogień!'] },
      { id: 'agent_p', x: 6, y: 19, kier: 'right', wyglad: 'agent', trener: { imie: 'AGENT NOWOKULF', wzrok: 4, druzyna: [['klonek', 32], ['szczuros', 32], ['lawosz', 33]], kd: 760,
          zaczepka: ['AGENT: Uciekliśmy z laboratorium, ale robota trwa! Szef zbiera ISKRĘ LEGEND!', 'Smok w Kalderze ma jej najwięcej. Nie przeszkadzaj!'], przegrana: ['AGENT: Szef mówi, że wiertło i tak skończy robotę…'] },
        poWalce: ['AGENT: Do Kaldery wpuszczają tylko z ODZNAKĄ OGNIA. Hahaha! My weszliśmy tunelem.'] }
    ]
  },
  wulkanowo: {
    nazwa: 'WULKANOWO', muzyka: 'wioska', niebo: '#d8b8a0', obrzeze: 'R', teren: 'popiol',
    kafle: [
      'RRRRRRRRRRR=RRRRRRRRRRRR',
      'R..........=...........R',
      'R.BBBBB....=...BBBBBB..R',
      'R.BBBBB....=...BBBBBB..R',
      'R.BBDBB....=...BBDBBB..R',
      'R...========.....=.....R',
      'R...S......=.....=S....R',
      'R..........=.....=.....R',
      'R..LL......=.....=LL...R',
      'R..LL......=.....=LL====',
      'R..........==========..R',
      'R..BBBB....=....,,,,...R',
      'R..BBBB....=....,,,,...R',
      'R..BDBB....=....,,,,.c.R',
      'R...========...........R',
      'R..f.f.....=.....LL....R',
      'R..........=.....LL....R',
      'RRRRRRRRRRR=RRRRRRRRRRRR'],
    budynki: [
      { x: 2, y: 2, w: 5, h: 3, dach: '#e03040', rodzaj: 'centrum', drzwi: [4, 4], do: 'centrum_wulkanowo' },
      { x: 15, y: 2, w: 6, h: 3, dach: '#7a4a3a', rodzaj: 'kuznia', komin: true, drzwi: [17, 4], do: 'kuznia' },
      { x: 3, y: 11, w: 4, h: 3, dach: '#a05030', drzwi: [4, 13], do: 'dom_wulkanowo', komin: true }],
    przejscia: [
      { x: 11, y: 17, kier: 'down', do: 'pustkowia', tx: 9, ty: 0 },
      { x: 23, y: 9, kier: 'right', do: 'przelecz', tx: 0, ty: 8, wymaga: 'smok_obudzony',
        bez: ['Droga na wschód, na MROŹNĄ PRZEŁĘCZ, jest zasypana gorącym popiołem.', 'Ziemia drży od wiercenia pod Kalderą… Najpierw trzeba to zatrzymać.'] },
      { x: 11, y: 0, kier: 'up', do: 'kaldera', tx: 11, ty: 19, wymaga: 'odznaka_ognia',
        bez: ['STRAŻNIK WULKANU: Stój! Ścieżka do SMOCZEJ KALDERY jest niebezpieczna.', 'Przepuszczam tylko trenerów z ODZNAKĄ OGNIA od kowala Bogdana.'] }],
    tabliczki: {
      '4,6': ['WULKANOWO – miasto kowali.', '↑ SMOCZA KALDERA (tylko z ODZNAKĄ OGNIA)', '↓ DYMNE PUSTKOWIA'],
      '18,6': ['KUŹNIA KOWALA BOGDANA', '„Co w ogniu hartowane, to się nie złamie.”']
    },
    skrzynie: { '21,13': { flaga: 'skrzynia_wulkanowo', przedmiot: 'superkula', ile: 3 } },
    spotkania: { szansa: 0.12, lista: [['zarzyk', 32, 34, 40], ['dymek', 32, 34, 35], ['lawosz', 33, 35, 25]] },
    npc: [
      { id: 'straznik_w', x: 12, y: 1, kier: 'down', wyglad: 'gornik', mowi: ['STRAŻNIK WULKANU: Kaldera to dom smoka z legendy. Pilnuję jej od lat.', 'Tydzień temu przeszli tu ludzie w szarych kombinezonach. Mieli ODZNAKĘ OGNIA – podrobioną!'], ukryj: 'odznaka_ognia' },
      { id: 'straznik_w2', x: 12, y: 1, kier: 'down', wyglad: 'gornik', wymaga: 'odznaka_ognia', mowi: ['STRAŻNIK WULKANU: Masz prawdziwą ODZNAKĘ OGNIA. Przechodź.', 'Stara legenda mówi: „Trzy ognie zapal, a smok się obudzi”. Pochodnie zapala tylko żywy ogień – Kulfon ognisty.'] },
      { id: 'kowalowa', x: 8, y: 9, kier: 'down', wyglad: 'mama', mowi: ['KOWALOWA: Mój Bogdan od rana wali młotem. Mówi, że ktoś musi zatrzymać to wiertło pod Kalderą.', 'A ja mówię: niech to zrobią dzieci. Wy zawsze dajecie radę!'] },
      { id: 'uczen_w', x: 14, y: 13, kier: 'left', wyglad: 'chlopiec', trener: { imie: 'CZELADNIK STASIEK', wzrok: 3, druzyna: [['zarzyk', 33], ['lawosz', 34]], kd: 760,
          zaczepka: ['STASIEK: Jestem czeladnikiem! Za rok będę kowalem. Sprawdzę cię!'], przegrana: ['STASIEK: Muszę jeszcze dużo hartować…'] },
        poWalce: ['STASIEK: Mistrz Bogdan ma ŻAROGADA. Woda na niego działa jak na ognisko!'] }
    ]
  },
  centrum_wulkanowo: centrum('KULFOCENTRUM W WULKANOWIE'),
  dom_wulkanowo: domek('DOM W WULKANOWIE', [
    { id: 'dziadek_w', x: 5, y: 3, kier: 'left', wyglad: 'dziadek', mowi: ['DZIADEK: Za moich czasów smok budził się raz na sto lat i ogrzewał całe miasto.', 'Teraz śpi i śpi. A ci z NOWOKULF chcą mu wyciągnąć ISKRĘ z serca. Wstyd!'] }], '#e8c8a8'),
  kuznia: {
    nazwa: 'KUŹNIA KOWALA BOGDANA', arena: 'kuznia', wnetrze: true, muzyka: 'centrum', sciany: '#6a5048', podloga: '#5a4a40',
    kafle: [
      '#############',
      '#LLw_____wLL#',
      '#L_________L#',
      '#L_LLL_LLL_L#',
      '#___________#',
      '#_LLL___LLL_#',
      '#___________#',
      '#P_________P#',
      '######E######'],
    wyjscie: [6, 8],
    npc: [
      { id: 'bogdan', x: 6, y: 2, kier: 'down', wyglad: 'bogdan', skrypt: 'lider', lider: 'bogdan' },
      { id: 'czeladniczka', x: 2, y: 4, kier: 'right', wyglad: 'dziewczynka', trener: { imie: 'CZELADNICZKA IGA', wzrok: 4, druzyna: [['dymek', 34], ['zarzyk', 34]], kd: 780,
          zaczepka: ['IGA: Mistrz jest zajęty. Najpierw przejdź przeze mnie!'], przegrana: ['IGA: Ała, gorące!'] },
        poWalce: ['IGA: Uważaj na LAWOSZA mistrza. Twardy jak kowadło!'] },
      { id: 'czeladnik', x: 10, y: 6, kier: 'left', wyglad: 'chlopiec', trener: { imie: 'CZELADNIK MAREK', wzrok: 4, druzyna: [['lawosz', 34], ['dymek', 35]], kd: 800,
          zaczepka: ['MAREK: Iskry lecą! Walczymy!'], przegrana: ['MAREK: Wracam do miecha.'] },
        poWalce: ['MAREK: Mistrz Bogdan mówi, że ogień nie lubi kamienia i wody.'] }]
  },
  kaldera: {
    lina: { mapa: 'wulkanowo', x: 11, y: 0 },
    nazwa: 'SMOCZA KALDERA', muzyka: 'trener', niebo: '#b08070', obrzeze: 'R', teren: 'popiol', mgla: [10, 28],
    kafle: [
      'RRRRRRRRRRRRRRRRRRRRRR',
      'RRRRRRLLLLLLLLLLRRRRRR',
      'RRRLLLLLLLLLLLLLLLLRRR',
      'RRLLLLLLL....LLLLLLLRR',
      'RRLLLLLLL....LLLLLLLRR',
      'RRRLLLLLLL..LLLLLLLRRR',
      'RR.LLLLLLL..LLLLLLL.RR',
      'RR..LLLLL....LLLLL..RR',
      'R..j...............j.R',
      'R..........S.........R',
      'R.,,,,,....=....,,,,.R',
      'R.,,,,,....=....,,,,.R',
      'R.,,,,,..R.=.R..,,,,.R',
      'R..........=.........R',
      'R...LLL....=....LLL..R',
      'R...LLL....=....LLL..R',
      'R..........=......c..R',
      'R.....j....=.........R',
      'R..........=.........R',
      'RRRRRRRRRRR=RRRRRRRRRR'],
    przejscia: [{ x: 11, y: 19, kier: 'down', do: 'wulkanowo', tx: 11, ty: 0 }],
    tabliczki: { '11,9': ['SMOCZA KALDERA', '„Trzy ognie zapal, a smok się obudzi.”', '(Pod spodem ktoś nabazgrał: „TU WIERCIMY – NOWOKULF”)'] },
    skrzynie: { '18,16': { flaga: 'skrzynia_kaldera', przedmiot: 'ozywiacz', ile: 2 } },
    spotkania: { szansa: 0.12, lista: [['lawosz', 34, 37, 30], ['dymek', 34, 36, 30], ['zarzyk', 34, 36, 25], ['zarogad', 36, 37, 15]] },
    npc: [
      { id: 'drakokulfon', x: 10, y: 3, kier: 'down', legenda: ['drakokulfon', 45], wymaga: 'smok_obudzony', znika: 'DRAKOKULFON zanurza się w lawie… Wróci, gdy twoje Kulfony odpoczną w KULFOCENTRUM.' },
      { id: 'agent_k1', x: 9, y: 7, kier: 'down', wyglad: 'agent', ukryj: 'smok_obudzony', trener: { imie: 'WIERTACZ NOWOKULF', wzrok: 4, druzyna: [['lawosz', 35], ['klonek', 35]], kd: 820,
          zaczepka: ['WIERTACZ: Wiertło już prawie dotyka smoczego serca! Precz stąd!'], przegrana: ['WIERTACZ: Wiertło się przegrzało… i ja też.'] },
        poWalce: ['WIERTACZ: Kierownik mówi, że smok się nie obudzi. Te stare pochodnie od stu lat nie płonęły.'] },
      { id: 'kierownik', x: 12, y: 7, kier: 'down', wyglad: 'asystentka', ukryj: 'smok_obudzony', trener: { imie: 'KIEROWNICZKA BADAŃ ROZA', wzrok: 3, druzyna: [['gackor', 35], ['klonek', 36], ['zarogad', 37]], kd: 1200,
          zaczepka: ['KIEROWNICZKA ROZA: Znowu wy?! Przez was straciliśmy CZIKULINDĘ!', 'Tym razem dr Klonowski dostanie swoją ISKRĘ. Smok nawet się nie obudzi!'], przegrana: ['KIEROWNICZKA ROZA: Nieważne. Wiertło zrobi swoje.'] },
        poWalce: ['KIEROWNICZKA ROZA: Pochodnie? Ha! Do zapalenia trzeba prawdziwego ognia. A wiertło skończy za godzinę.'] }
    ]
  }
};
