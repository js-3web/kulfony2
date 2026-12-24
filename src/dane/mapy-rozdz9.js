// =====================================================================
// ROZDZIAŁ 9 – LIGA ZARZECZA. Z Gniazdowa na wschód (po pokonaniu dr. Klonowskiego):
// Droga Zwycięzców → Pałac Ligi: hol (Kulfocentrum i sklep) → 4 komnaty mistrzów → komnata CZEMPIONA.
//   Czempion to wujek JACEK. Przegrana w Lidze = zaczynasz od pierwszej komnaty.
//   Po finale: prezenty – CZIKULINDA od policji i PUSZEK od taty. Liga czeka na rewanże.
// =====================================================================
import { centrum } from './mapy-zarzecze.js';

// Komnata mistrza: drzwi w górę (do następnej, gdy mistrz pokonany) i w dół (powrót)
const komnata = (nazwa, sciany, podloga, mistrz, dalej, wstecz) => ({
  nazwa, arena: 'palac', wnetrze: true, muzyka: 'trener', sciany, podloga,
  kafle: [
    '######_######',
    '#P_________P#',
    '#___________#',
    '#_R_______R_#',
    '#___________#',
    '#_R_______R_#',
    '#___________#',
    '#P_________P#',
    '######_######'],
  przejscia: [
    ...(dalej ? [{ x: 6, y: 0, kier: 'up', do: dalej, tx: 6, ty: 8, drzwi: true, wymaga: mistrz.flaga,
      bez: ['Drzwi do następnej komnaty są zamknięte. Najpierw pokonaj mistrza!'] }] : []),
    { x: 6, y: 8, kier: 'down', do: wstecz, tx: wstecz === 'liga_hol' ? 5 : 6, ty: 0, drzwi: true }],
  npc: [{ id: mistrz.id, x: 7, y: 1, kier: 'left', wyglad: mistrz.wyglad, skrypt: 'liga' }]
});

export const MAPY_R9 = {
  droga_zwyciezcow: {
    nazwa: 'DROGA ZWYCIĘZCÓW', arena: 'szczyty', muzyka: 'droga', niebo: '#c8d8f8', obrzeze: 'R',
    kafle: [
      'RRRRRRRRRRRRRRRRRRRR',
      'RRRRRBBBBBBBBBBRRRRR',
      'RRRRRBBBBBBBBBBRRRRR',
      'R....BBBBBBBBBB....R',
      'R....BBBBDBBBBB....R',
      'R........==........R',
      'R...S.....=........R',
      'RRRRRRRR..=.RRRRRRRR',
      'R,,,,,....=....,,,,R',
      'R,,,,,....=....,,,,R',
      'R.....RR..=..RR....R',
      'R.....RR..=..RR..c.R',
      'R.........=........R',
      'R..,,,,...=...,,,,.R',
      'R..,,,,...=...,,,,.R',
      'R.........==========',
      'RRRRRR....=....RRRRR',
      'R.....YY..=..CC....R',
      'R.....YY..=..CC....R',
      'R.........=........R',
      '===========........R',
      'R..................R',
      'RRRRRRRRRRRRRRRRRRRR'],
    budynki: [{ x: 5, y: 1, w: 10, h: 4, dach: '#d0a830', rodzaj: 'liga', wys: 3.2, drzwi: [9, 4], do: 'liga_hol' }],
    przejscia: [
      { x: 0, y: 20, kier: 'left', do: 'gniazdowo', tx: 23, ty: 8 },
      { x: 19, y: 15, kier: 'right', do: 'dolina_tyrana', tx: 0, ty: 13, wymaga: 'tyrano_spotkany', bez: ['Zza skał słychać groźny pomruk… Na razie lepiej tam nie iść.'] }],
    tabliczki: { '4,6': ['PAŁAC LIGI ZARZECZA', 'Wstęp tylko dla trenerów z 8 odznakami.', 'Czempion czeka w ostatniej komnacie.', 'Ścieżka na wschód: DOLINA TYRANOKULFOSA. Nie karmić!'] },
    skrzynie: { '17,11': { flaga: 'skrzynia_droga_zw', przedmiot: 'ozywiacz', ile: 3 } },
    spotkania: { szansa: 0.12, lista: [['kozioron', 51, 55, 20], ['elfira', 51, 54, 15], ['mglistrach', 51, 55, 20], ['zarogad', 51, 54, 15], ['pingwinor', 51, 54, 15], ['kraboss', 51, 55, 15]] },
    npc: [
      { id: 'bartus_liga', x: 11, y: 12, kier: 'left', wyglad: 'bartus', trener: { imie: 'BARTUŚ', wzrok: 5, druzyna: [['kicajan', 50], ['mewor', 50], ['glazor', 51], ['zarogad', 52]], kd: 1500,
          zaczepka: ['BARTUŚ: Hej! Pamiętasz mnie? Z Kulfonowa! Ja też zebrałem 8 odznak!', 'No… prawie. Siedem i pół. Ale do Ligi idziemy razem – najpierw walka!'], przegrana: ['BARTUŚ: Znowu ty… Dobra. Jesteś lepszy. Na razie!'] },
        poWalce: ['BARTUŚ: Pierwsza mistrzyni ma Kulfony MROKU. Weź coś na nie – ROBALE albo WRÓŻKI.'] },
      { id: 'as_liga', x: 3, y: 9, kier: 'right', wyglad: 'chlopiec', trener: { imie: 'AS TRENERÓW FILIP', wzrok: 5, druzyna: [['fokarz', 50], ['kozioron', 51], ['elfira', 51]], kd: 1400,
          zaczepka: ['FILIP: Droga Zwycięzców jest dla zwycięzców. Sprawdźmy, czy nim jesteś!'], przegrana: ['FILIP: Chyba jednak nie ja.'] },
        poWalce: ['FILIP: W holu Ligi jest Kulfocentrum. Wylecz się przed każdą komnatą!'] },
      { id: 'asa_liga', x: 16, y: 13, kier: 'left', wyglad: 'dziewczynka', trener: { imie: 'ASKA TRENEREK MARTA', wzrok: 4, druzyna: [['mglistrach', 50], ['pingwinor', 51], ['kraboss', 51]], kd: 1400,
          zaczepka: ['MARTA: Trzy lata trenuję do Ligi. Ty mi nie zabierzesz miejsca!'], przegrana: ['MARTA: Jeszcze rok treningu…'] },
        poWalce: ['MARTA: Czempion Ligi to jakiś JACEK. Podobno kiedyś był zwykłym trenerem z Radzyniowa.'] }
    ]
  },
  liga_hol: {
    nazwa: 'PAŁAC LIGI – HOL', arena: 'palac', wnetrze: true, muzyka: 'centrum', sciany: '#e8e0f0', podloga: '#d8c8a0',
    kafle: [
      '#####_#####',
      '#_________#',
      '#kk_____kk#',
      '#_________#',
      '#P_______P#',
      '#__t___t__#',
      '#_________#',
      '#####E#####'],
    wyjscie: [5, 7],
    przejscia: [{ x: 5, y: 0, kier: 'up', do: 'liga_1', tx: 6, ty: 8, drzwi: true, wymaga: 'odznaka_szczytu', bez: ['STRAŻNIK: Bez ośmiu odznak nie wpuszczę.'] }],
    npc: [
      { id: 'pielegniarka', x: 1, y: 1, kier: 'down', wyglad: 'pielegniarka', skrypt: 'pielegniarka' },
      { id: 'sprzedawca', x: 9, y: 1, kier: 'down', wyglad: 'sprzedawca', skrypt: 'sklep' },
      { id: 'straznik_ligi', x: 4, y: 1, kier: 'down', wyglad: 'policjant', mowi: ['STRAŻNIK LIGI: Witaj w PAŁACU LIGI! Za drzwiami czekają 4 komnaty mistrzów i CZEMPION.', 'Uwaga: jak przegrasz, zaczynasz od pierwszej komnaty. Wylecz się i zrób zapasy!'] }]
  },
  liga_1: komnata('KOMNATA MROKU', '#3a3448', '#5a5068', { id: 'wiktoria', flaga: 'liga_1', wyglad: 'wiktoria' }, 'liga_2', 'liga_hol'),
  liga_2: komnata('KOMNATA KAMIENIA', '#7a6a58', '#a09078', { id: 'gerwazy', flaga: 'liga_2', wyglad: 'gornik' }, 'liga_3', 'liga_1'),
  liga_3: komnata('KOMNATA WRÓŻEK', '#f0d0e8', '#f8e8f0', { id: 'lilianna', flaga: 'liga_3', wyglad: 'lilianna' }, 'liga_4', 'liga_2'),
  liga_4: komnata('KOMNATA WIATRU', '#c8e0f8', '#e8f0f8', { id: 'boleslaw', flaga: 'liga_4', wyglad: 'dziadek' }, 'liga_mistrz', 'liga_3'),
  liga_mistrz: komnata('KOMNATA CZEMPIONA', '#d0a830', '#f0e0b0', { id: 'czempion', flaga: 'liga_5', wyglad: 'jacek' }, null, 'liga_4')
};
