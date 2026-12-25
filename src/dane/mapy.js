// =====================================================================
// MAPY ETAPU 1: Kulfonowo → Droga do Radzyniowa → Radzyniowo (+ wnętrza).
// Same dane – rysuje je src/grafika/swiat3d.js, sprawdza tests/walidator-map.mjs.
//
// Kafle na dworze:  . trawa   , wysoka trawa (dzikie Kulfony)   = droga   f kwiaty
//   T drzewo   ~ woda   m most   S tabliczka   B budynek   D drzwi   F płot
//   K kamień   X zamknięte przejście   c skrzynia   g grządki
// Kafle we wnętrzach:  _ podłoga   # ściana   E wyjście (wycieraczka)
//   k lada   t stół   l łóżko   s szafa   q kuchnia   r regał   h maszyna lecząca
//   w stół warsztatowy   P kwiat w doniczce
//
// arena: 'nazwa' – tło walki na tej mapie (lista w src/logika/areny.js). Bez tego pola gra dobiera je sama do terenu.
// przejscia: „stojąc na (x,y) i idąc w stronę kier → mapa do, pole (tx,ty)”.
// Drzwi budynków i wyjścia z wnętrz dopisują się same (na dole pliku).
// =====================================================================

//   część 2 (Zarzecze, src/dane/mapy-zarzecze.js):  p piasek   R skała   d pomost   b boja
//   Y zboże (z ODZNAKĄ KŁOSA)   C pęknięta skała (z KILOFEM)   Z zawał w kopalni   v dźwignia
//   miejsca z nagrodami (src/dane/mapy-miejsca.js):  U schody w górę   O lustro   Q kryształ   x kopiec
//   rozdział 5:  a chodnik   o kapsuła (we wnętrzu)   u schody (we wnętrzu)
export const SOLIDNE = new Set(['T', '~', 'S', 'B', 'D', 'F', 'K', 'X', 'c', '#', 'k', 't', 'l', 's', 'q', 'r', 'h', 'w', 'P', 'R', 'v', 'o', 'L', 'j', 'Q', 'x']);
// kafle, które przestają blokować po zdobyciu flagi
export const WARUNKOWE = { Y: 'odznaka_klosa', C: 'kilof', Z: 'zawal_usuniety' };
import { MAPY_ZARZECZA } from './mapy-zarzecze.js';
import { MAPY_R5 } from './mapy-rozdz5.js';
import { MAPY_R6 } from './mapy-rozdz6.js';
import { MAPY_R7 } from './mapy-rozdz7.js';
import { MAPY_R8 } from './mapy-rozdz8.js';
import { MAPY_R9 } from './mapy-rozdz9.js';
import { MAPY_CHRUMASY } from './mapy-chrumasy.js';
import { MAPY_UPIORNE } from './mapy-upiorne.js';
import { MAPY_TYRAN } from './mapy-tyran.js';
import { MAPY_MIEJSC } from './mapy-miejsca.js';
export const PRZEZ_LADE = new Set(['k', 't']);   // przez ladę i stół da się rozmawiać

// Wygląd postaci: [skóra, koszulka, czapka/włosy, spodnie, buty/włosy z boku]
export const WYGLAD = {
  gracz: ['#f8c8a0', '#3060c0', '#e03838', '#304070', '#583818'],
  mama: ['#f8c8a0', '#e07090', '#a05028', '#404870', '#a05028'],
  tata: ['#f0c098', '#202838', '#f8c030', '#303040', '#402818'],
  prof: ['#f8c8a0', '#f0f0f0', '#c0c0c8', '#505060', '#c0c0c8'],
  pielegniarka: ['#f8c8a0', '#f8a0c0', '#f8f8f8', '#f0f0f0', '#e07090'],
  sprzedawca: ['#f0c098', '#3a8a50', '#3a8a50', '#304030', '#402818'],
  babcia: ['#f0c8a8', '#a04070', '#e8e8e8', '#503050', '#e8e8e8'],
  babcia_jola: ['#f4d0b0', '#20a090', '#d8b890', '#3a4a78', '#d8b890'],
  jacek: ['#e8b890', '#4070a0', '#e0a020', '#303848', '#5a3a20'],
  chlopiec: ['#f8c8a0', '#50b050', '#3080e0', '#404040', '#583818'],
  dziewczynka: ['#f8c8a0', '#f080b0', '#f8d040', '#3050a0', '#e8a030'],
  kamilek: ['#f8d0b0', '#f0c030', '#40a0e0', '#3a4a70', '#a06030'],
  rybak: ['#f0b890', '#406080', '#e0c060', '#304050', '#808080'],
  dziadek: ['#f0b890', '#907060', '#e0e0e0', '#504030', '#e0e0e0'],
  bartus: ['#f8c8a0', '#e08030', '#e03030', '#404060', '#583818'],
  agent: ['#f0c8a0', '#8a9098', '#505860', '#606870', '#303030'],
  halina: ['#f0c098', '#e8c040', '#c84030', '#5a8a3a', '#c84030'],
  gornik: ['#e8b890', '#404858', '#f8d030', '#303040', '#202020'],
  bosman: ['#e8b088', '#203858', '#f0f0f0', '#202838', '#909090'],
  wanda: ['#f8c8a0', '#f0f0f0', '#4060a0', '#304060', '#d0a060'],
  mlody_jarek: ['#f0c098', '#40a0d0', '#3a2a1a', '#3a4a8a', '#3a2a1a'],
  policjant: ['#f0c098', '#2a3a6a', '#2a3a6a', '#202838', '#101010'],
  klonowski: ['#e8c0a0', '#f8f8f8', '#a0a0a8', '#404048', '#a0a0a8'],
  asystentka: ['#f8c8a0', '#f8f8f8', '#a03040', '#303040', '#a03040'],
  bogdan: ['#e0a880', '#5a3a28', '#202020', '#3a3030', '#202020'],
  ola: ['#f8d0b0', '#40a0e0', '#f8f8f8', '#2a4a8a', '#e8c060'],
  zenon: ['#e8b088', '#6a8a3a', '#f0f0f0', '#4a3a2a', '#8a8a8a'],
  wiktoria: ['#f0d0c0', '#302040', '#702080', '#201830', '#101010'],
  lilianna: ['#f8d8c8', '#f0a0d0', '#f8f0a0', '#c080c0', '#f8e070']
};

// Stroje graczy do wyboru (kolor koszulki i czapki) – żeby bracia online się odróżniali.
export const STROJE = [
  { nazwa: 'NIEBIESKI', paleta: ['#f8c8a0', '#3060c0', '#e03838', '#304070', '#583818'] },
  { nazwa: 'ZIELONY', paleta: ['#f8c8a0', '#2f9a48', '#f0c020', '#3a3a50', '#583818'] },
  { nazwa: 'CZERWONY', paleta: ['#f8c8a0', '#d03030', '#202020', '#303848', '#402818'] },
  { nazwa: 'POMARAŃCZOWY', paleta: ['#f8c8a0', '#f08020', '#3070d0', '#404040', '#583818'] },
  { nazwa: 'FIOLETOWY', paleta: ['#f8c8a0', '#8040b0', '#f0f0f0', '#303048', '#583818'] },
  { nazwa: 'ŻÓŁTY', paleta: ['#f8c8a0', '#f0d030', '#30a040', '#303070', '#402818'] }
];

export const MAPY = {
  // ------------------------------------------------------------------
  kulfonowo: {
    nazwa: 'KULFONOWO', muzyka: 'miasto', niebo: '#9fd8f0',
    kafle: [
      'TTTTTTTTTXXTTTTTTTTT',
      'T.......S==........T',
      'T.fff....==....fff.T',
      'T.BBBB...==...BBBB.T',
      'T.BBBB...==...BBBB.T',
      'T.BDBB...==...BBDB.T',
      'T..=.....==.....=..T',
      'T..=================',
      'T.......S==........T',
      'T........==..BBBBB.T',
      'T.ff.....==..BBBBB.T',
      'T.ff.....==..BBDBB.T',
      'T........==....=...T',
      'T~~~~....=======...T',
      'T~~~~..........ff..T',
      'T~~~~....f.........T',
      'T........ff........T',
      'TTTTTTTTTTTTTTTTTTTT'],
    budynki: [
      { x: 2, y: 3, w: 4, h: 3, dach: '#d05048', rodzaj: 'dom', drzwi: [3, 5], do: 'dom_gracza', komin: true },
      { x: 14, y: 3, w: 4, h: 3, dach: '#3a8fa0', rodzaj: 'lab', drzwi: [16, 5], do: 'lab' },
      { x: 13, y: 9, w: 5, h: 3, dach: '#e03040', rodzaj: 'centrum', drzwi: [15, 11], do: 'kulfocentrum' }],
    przejscia: [{ x: 19, y: 7, kier: 'right', do: 'droga', tx: 0, ty: 7, wymaga: 'starter', bez: ['MAMA ANIA woła z okna: Kochanie! Nie wychodź z miasta bez Kulfona!', 'Profesor Gałązka czeka w LABORATORIUM (dom z niebieskim dachem).'] }],
    tabliczki: {
      '8,1': ['ŚCIEŻKA NA PÓŁNOC – ZAMKNIĘTA.', 'Po burzy drogę zasypały drzewa.'],
      '8,8': ['KULFONOWO – tu zaczynają się wielkie przygody.', '→ WSCHÓD: DROGA DO RADZYNIOWA'],
      '9,0': ['Wielkie zwalone drzewo. Nie da się przejść.'], '10,0': ['Wielkie zwalone drzewo. Nie da się przejść.']
    },
    npc: [
      { id: 'tata', x: 2, y: 7, kier: 'right', wyglad: 'tata', mowi: ['TATA JAREK: Hej, mistrzu! Ruszasz w nową wyprawę?', 'Słyszałem, że za Radzyniowem, po drugiej stronie rzeki, żyją Kulfony, których nikt jeszcze nie widział.', 'Tylko pamiętaj: prawdziwy trener dba też o swoje obowiązki!'] },
      { id: 'dziewczynka', x: 12, y: 15, kier: 'left', wyglad: 'dziewczynka', mowi: ['Wiesz, że Kulfony w wysokiej trawie chowają się najchętniej?', 'Jak idziesz przez trawę, zawsze bądź gotowy do walki!', 'A ja lubię szukać skarbów! Zaglądam do szaf, pod kamienie i za dziwne, FIOLETOWE drzewa.'] },
      { id: 'chlopiec', x: 5, y: 12, kier: 'right', wyglad: 'chlopiec', mowi: ['Zmęczonego Kulfona wyleczysz w KULFOCENTRUM.', 'To ten dom z czerwonym dachem i krzyżykiem nad drzwiami.'] },
      { id: 'rybak', x: 5, y: 14, kier: 'left', wyglad: 'rybak', mowi: ['W stawie żyją wodne Kulfony.', 'Ale bez wędki ich nie złowisz. Może kiedyś...'] }
    ]
  },
  // ------------------------------------------------------------------
  droga: {
    nazwa: 'DROGA DO RADZYNIOWA', muzyka: 'droga', niebo: '#a8dcf0',
    kafle: [
      'TTTTTTTTTTTTTTTTTTTTTBBBBTTTTTTTTTTT',
      'T,,,,,,...TTTT...~~..BDBB...,,,,TTTT',
      'T,,,,,,....TT....~~...=....,,,,,,,cT',
      'T,,,,,,..........~~...=.....,,,,,,,T',
      'TT............f..~~..f=....,,,,,,,,T',
      'TT.......F.......~~...=...,,,,,,,..T',
      'TT.......F.......mm...=.,,,,,,,,,..T',
      '=================mm=====,,,,,,,,,===',
      'TT...S...F.......mm.....,,,,,,,,,..T',
      'TT.......F.......~~.......,,,,,,...T',
      'T................~~...........KK...T',
      'T~~~~............~~......ff........T',
      'T~~~~~~...,,,,,..~~....TTT.....,,,,T',
      'T~~~~~~...,,,,,..~~...TTTTT....,,,,T',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT'],
    budynki: [{ x: 21, y: 0, w: 4, h: 2, dach: '#7a7488', rodzaj: 'jaskinia', ozdoba: '#58e0b0', drzwi: [22, 1], do: 'grota' }],   // miejsce z nagrodą (mapy-miejsca.js)
    przejscia: [
      { x: 0, y: 7, kier: 'left', do: 'kulfonowo', tx: 19, ty: 7 },
      { x: 35, y: 7, kier: 'right', do: 'radzyniowo', tx: 0, ty: 8 }],
    tabliczki: { '5,8': ['← KULFONOWO        RADZYNIOWO →', 'Uwaga! W wysokiej trawie żyją dzikie Kulfony.'] },
    skrzynie: { '34,2': { flaga: 'skrzynia_droga', przedmiot: 'mikstura', ile: 2 } },
    spotkania: { szansa: 0.12, lista: [['pelzak', 2, 4, 30], ['kicajek', 2, 4, 30], ['cwirka', 3, 5, 25], ['ryjek', 3, 5, 10], ['rechotek', 3, 5, 5]] },
    npc: [
      { id: 'marek', x: 12, y: 5, kier: 'down', wyglad: 'chlopiec', trener: { imie: 'CHŁOPAK MAREK', wzrok: 3, druzyna: [['pelzak', 2], ['kicajek', 3]], kd: 120,
          zaczepka: ['MAREK: Hej! Masz Kulfona? To walczymy!'], przegrana: ['MAREK: Ojej! Twój Kulfon jest naprawdę silny!'] },
        poWalce: ['MAREK: Mój PEŁZAK niedługo zamieni się w motyla. Zobaczysz!'] },
      { id: 'zosia', x: 21, y: 9, kier: 'up', wyglad: 'dziewczynka', trener: { imie: 'DZIEWCZYNKA ZOSIA', wzrok: 3, druzyna: [['rechotek', 4], ['cwirka', 4]], kd: 150,
          zaczepka: ['ZOSIA: Stój! Nikt nie przejdzie przez most bez walki ze mną!'], przegrana: ['ZOSIA: No dobrze, możesz przejść...'] },
        poWalce: ['ZOSIA: Za mostem jest wysoka trawa. Tam mieszkają najsilniejsze Kulfony z tej drogi.'] },
      { id: 'dziadek', x: 6, y: 10, kier: 'left', wyglad: 'dziadek', mowi: ['DZIADEK: Pamiętam stary most za Radzyniowem. Miał sto lat!', 'Burza zabrała go w jedną noc. A za rzeką... ech, nikt tam od dawna nie chodził.'] }
    ]
  },
  // ------------------------------------------------------------------
  radzyniowo: {
    nazwa: 'RADZYNIOWO', muzyka: 'wioska', niebo: '#b0dcf0',
    kafle: [
      'TTTTTTTTTTTTTTTTTTTTTTT~~T',
      'T..ff.............ff...~~T',
      'T..BBBBB........BBBBBB.~~T',
      'T..BBBBB........BBBBBB.~~T',
      'T..BBDBB........BBDBBB.~~T',
      'T....=............=....~~T',
      'Tggg.=.ggg........=....~~T',
      'Tggg.=.ggg........=..S.~~T',
      '======================d~~T',
      'TFFFFF.FFFF=...........~~T',
      'T..........=......,,,,.~~T',
      'T...BBBB...=.....,,,,,.~~T',
      'T...BBBB...=...,,,,,,,.~~T',
      'T...BBDB...=...,,,,,,..~~T',
      'T.....=....=...,,,,,...~~T',
      'T.....======...fff..K..~~T',
      'T......f.......fff.....~~T',
      'TTTTTTTTTTTTTTTTTTTTTTT~~T'],
    budynki: [
      { x: 3, y: 2, w: 5, h: 3, dach: '#c06030', rodzaj: 'dom', drzwi: [5, 4], do: 'dom_babci', komin: true },
      { x: 16, y: 2, w: 6, h: 3, dach: '#607080', rodzaj: 'warsztat', drzwi: [18, 4], do: 'warsztat' },
      { x: 4, y: 11, w: 4, h: 3, dach: '#40a060', rodzaj: 'sklep', drzwi: [6, 13], do: 'sklepik' }],
    przejscia: [
      { x: 0, y: 8, kier: 'left', do: 'droga', tx: 35, ty: 7 },
      { x: 22, y: 8, kier: 'right', do: 'trzcinowy', tx: 0, ty: 7, przeprawa: true, wymaga: 'tratwa', skrypt: 'most' }],
    tabliczki: { '21,7': 'most' },
    // po finale Ligi: nowy most (tylko wygląd – przejście dalej jest z pomostu 22,8)
    zmiany: [{ flaga: 'most_otwarty', kafle: { '22,8': 'm', '23,8': 'm', '24,8': 'm', '25,8': '=', '26,8': '=', '27,8': '=', '28,8': '=', '29,8': '=' } }],
    spotkania: { szansa: 0.12, lista: [['kicajek', 4, 6, 30], ['cwirka', 4, 6, 25], ['rechotek', 4, 6, 20], ['ryjek', 5, 7, 20], ['pelzak', 4, 6, 5]] },
    npc: [
      { id: 'pysiulec', x: 2, y: 5, kier: 'down', szablon: 'olddog', paleta: ['#c89860', '#f0e0c0', '#202020', '#8a6038'], mowi: ['PYSIULEC, pies babci, chrapie w słońcu.', 'Chrrr... chrrr... (macha ogonem przez sen)'] },
      { id: 'bartus', x: 14, y: 12, kier: 'right', wyglad: 'bartus', trener: { imie: 'BARTUŚ', wzrok: 4, druzyna: [['kicajek', 7]], kd: 180,
          zaczepka: ['BARTUŚ: To moja trawa! Kto tu wchodzi, ten walczy!'], przegrana: ['BARTUŚ: Ale masz mocne Kulfony! Wujek Jacek by się ucieszył.'] },
        poWalce: ['BARTUŚ: Wujek Jacek szuka kogoś, kto pomoże mu przy moście.', 'Ale najpierw każdego sprawdza w walce!'] },
      { id: 'sasiadka', x: 11, y: 6, kier: 'down', wyglad: 'mama', mowi: ['SĄSIADKA: Babcia Danusia robi najlepsze pierogi w całej krainie!', 'Jak twoje Kulfony się zmęczą, zajrzyj do niej. Zawsze ma garnek na ogniu.'] }
    ]
  },
  // ------------------------------------------------------------------ wnętrza
  dom_gracza: {
    nazwa: 'TWÓJ DOM', wnetrze: true, muzyka: 'miasto', sciany: '#e8d8b8', podloga: '#c89868',
    kafle: [
      '#########',
      '#ssr__ql#',
      '#_______#',
      '#__tt___#',
      '#__tt__P#',
      '#_______#',
      '###E#####'],
    wyjscie: [3, 6],
    npc: [{ id: 'mama', x: 6, y: 3, kier: 'left', wyglad: 'mama', skrypt: 'mama' }]
  },
  lab: {
    nazwa: 'LABORATORIUM', wnetrze: true, muzyka: 'miasto', sciany: '#dfe8ee', podloga: '#c8d0d8',
    kafle: [
      '###########',
      '#rrrr_rrrr#',
      '#_________#',
      '#__ttt____#',
      '#_________#',
      '#P_______P#',
      '#_________#',
      '#####E#####'],
    wyjscie: [5, 7],
    npc: [
      { id: 'prof', x: 4, y: 2, kier: 'down', wyglad: 'prof', skrypt: 'profesor' },
      { id: 'asystent', x: 8, y: 5, kier: 'left', wyglad: 'chlopiec', mowi: ['ASYSTENT: Profesor całe noce siedzi nad starymi mapami zza rzeki.', 'Mówi, że tam żyją Kulfony, których nie ma w żadnej księdze!'] }]
  },
  kulfocentrum: {
    nazwa: 'KULFOCENTRUM', wnetrze: true, muzyka: 'centrum', sciany: '#f8e0e0', podloga: '#e8e0d0',
    kafle: [
      '###########',
      '#r__h_h__r#',
      '#_kkkkkkk_#',
      '#_________#',
      '#P_______P#',
      '#__t___t__#',
      '#_________#',
      '#####E#####'],
    wyjscie: [5, 7],
    npc: [
      { id: 'pielegniarka', x: 5, y: 1, kier: 'down', wyglad: 'pielegniarka', skrypt: 'pielegniarka' },
      { id: 'sprzedawca', x: 7, y: 1, kier: 'down', wyglad: 'sprzedawca', skrypt: 'sklep' }]
  },
  dom_babci: {
    nazwa: 'DOM BABCI DANUSI', wnetrze: true, muzyka: 'wioska', sciany: '#f0e0c0', podloga: '#b07848',
    kafle: [
      '##########',
      '#qq_s__ll#',
      '#________#',
      '#__ttt___#',
      '#__ttt__P#',
      '#________#',
      '####E#####'],
    wyjscie: [4, 6],
    npc: [{ id: 'babcia', x: 6, y: 2, kier: 'down', wyglad: 'babcia', skrypt: 'babcia' }]
  },
  warsztat: {
    nazwa: 'WARSZTAT WUJKA JACKA', wnetrze: true, muzyka: 'wioska', sciany: '#c8c0b0', podloga: '#8a8078',
    kafle: [
      '###########',
      '#wwww_rrr_#',
      '#_________#',
      '#_s_______#',
      '#____ww___#',
      '#_________#',
      '#P_______s#',
      '#######E###'],
    wyjscie: [7, 7],
    npc: [{ id: 'jacek', x: 5, y: 2, kier: 'down', wyglad: 'jacek', skrypt: 'jacek' }]
  },
  sklepik: {
    nazwa: 'SKLEPIK W RADZYNIOWIE', wnetrze: true, muzyka: 'centrum', sciany: '#e0f0d8', podloga: '#d0b890',
    kafle: [
      '########',
      '#rr_rr_#',
      '#_kkk__#',
      '#______#',
      '#P____P#',
      '##E#####'],
    wyjscie: [2, 5],
    npc: [{ id: 'sklepikarz', x: 3, y: 1, kier: 'down', wyglad: 'sprzedawca', skrypt: 'sklepikarz' }]
  }
};

// --- automatyczne przejścia przez drzwi --------------------------------
Object.assign(MAPY, MAPY_ZARZECZA, MAPY_R5, MAPY_R6, MAPY_R7, MAPY_R8, MAPY_R9, MAPY_CHRUMASY, MAPY_UPIORNE, MAPY_TYRAN, MAPY_MIEJSC);
for (const [id, m] of Object.entries(MAPY)) {
  m.id = id; m.h = m.kafle.length; m.w = m.kafle[0].length;
  m.przejscia = m.przejscia || []; m.npc = m.npc || []; m.tabliczki = m.tabliczki || {}; m.skrzynie = m.skrzynie || {};
}
for (const [id, m] of Object.entries(MAPY)) {
  for (const b of m.budynki || []) {
    if (!b.do) continue;   // budynek bez drzwi (np. wiatrak)
    const wn = MAPY[b.do], [dx, dy] = b.drzwi, [ex, ey] = wn.wyjscie;
    m.przejscia.push({ x: dx, y: dy + 1, kier: 'up', do: b.do, tx: ex, ty: ey - 1, drzwi: true, ...(b.wymaga ? { wymaga: b.wymaga, bez: b.bez } : {}) });
    wn.przejscia.push({ x: ex, y: ey - 1, kier: 'down', do: id, tx: dx, ty: dy + 1, drzwi: true });
    wn.zewnatrz = { mapa: id, x: dx, y: dy + 1 };
  }
}

// nowe Kulfony (2.12) – dopisujemy je do list dzikich Kulfonów na mapach
import { NOWE_SPOTKANIA } from './kulfony-nowe.js';
for (const [id, l] of Object.entries(NOWE_SPOTKANIA)) MAPY[id].spotkania.lista.push(...l);

export const START = { mapa: 'dom_gracza', x: 3, y: 2, kier: 'down' };
export const DOM = { mapa: 'dom_gracza', x: 4, y: 5 };    // tu wraca gracz bez innego punktu leczenia
