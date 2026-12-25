// =====================================================================
// ROZDZIAŁ 5 – HRUBIESZAWA. Wielka metropolia podzielona na kilka map
// (Szosa → Śródmieście → Park / Dzielnica Fabryczna → laboratorium NOWOKULF).
//   lider: MŁODY JAREK z przeszłości (widmo przywołane przez NOWOKULF) i jego PUSZEK
//   👬 laboratorium: przycisk otwierający drzwi trzyma brat online albo Kulfon
//   boss: asystentka dr. Klonowskiego i CZIKULINDA
// Nowe kafle: a chodnik/asfalt (na dworze), o kapsuła, u schody (we wnętrzach).
// =====================================================================
import { centrum, domek } from './mapy-zarzecze.js';

export const MAPY_R5 = {
  szosa: {
    nazwa: 'SZOSA DO HRUBIESZAWY', muzyka: 'droga', niebo: '#a8d4f0',
    kafle: [
      'TTTTTTTTT=TTTTTTTT',
      'T........=......cT',
      'T,,,,,,..=.......T',
      'T,,,,,,..=.,,,,,,T',
      'T,,,,,,..=.,,,,,,T',
      'T,,,,,,..=.,,,,,,T',
      'T,,,,,,..=.,,,,,,T',
      'T........=.,,,,,,T',
      'T..TT....=.,,,,,,T',
      'T..TT....=.......T',
      'T........=...TT..T',
      'T........=...TT..T',
      'T,,,,,,..=.......T',
      'T,,,,,,..=.......T',
      'T,,,,,,..=.,,,,,,T',
      'T,,,,,,..=.,,,,,,T',
      'T,,,,,,..=.,,,,,,T',
      'T,,,,,,..=.,,,,,,T',
      'T........=.,,,,,,T',
      'T........=.......T',
      'T.......S=..ffff.T',
      'T........=..ffff.T',
      'T........=.......T',
      'TTTTTTTTT=TTTTTTTT'],
    przejscia: [
      { x: 9, y: 23, kier: 'down', do: 'portowo', tx: 17, ty: 0 },
      { x: 9, y: 0, kier: 'up', do: 'srodmiescie', tx: 13, ty: 17 }],
    tabliczki: { '8,20': ['SZOSA DO HRUBIESZAWY', '↑ HRUBIESZAWA – największe miasto Zarzecza', '↓ PORTOWO'] },
    skrzynie: { '16,1': { flaga: 'skrzynia_szosa', przedmiot: 'supermikstura', ile: 2 } },
    spotkania: { szansa: 0.12, lista: [['golabek', 25, 28, 30], ['szczuros', 25, 28, 25], ['spichrzak', 26, 28, 15], ['kicajan', 26, 28, 15], ['cwiron', 26, 28, 15]] },
    npc: [
      { id: 'kierowca', x: 8, y: 6, kier: 'right', wyglad: 'chlopiec', trener: { imie: 'KIEROWCA TIRA MIREK', wzrok: 3, druzyna: [['spichrzak', 26], ['ryjowiec', 27]], kd: 600,
          zaczepka: ['MIREK: Wiozę kapsuły do NOWOKULF. Nie zaglądaj do naczepy! A w ogóle – walka!'], przegrana: ['MIREK: Ech, i tak się spóźnię…'] },
        poWalce: ['MIREK: Te kapsuły z NOWOKULF czasem… mruczą. Nie pytaj.'] },
      { id: 'biegaczka', x: 10, y: 15, kier: 'left', wyglad: 'dziewczynka', trener: { imie: 'BIEGACZKA ALA', wzrok: 3, druzyna: [['cwiron', 27], ['kicajan', 27]], kd: 620,
          zaczepka: ['ALA: Trenuję do maratonu! Ty też biegniesz? To walczymy!'], przegrana: ['ALA: Zadyszka… Idź, idź.'] },
        poWalce: ['ALA: W parku w Hrubieszawie jest chłopak z dziwnym psem. Mówi, że jest z… przeszłości?'] }
    ]
  },
  srodmiescie: {
    nazwa: 'HRUBIESZAWA – ŚRÓDMIEŚCIE', arena: 'miasto', muzyka: 'miasto', niebo: '#b8d8f0',
    kafle: [
      'TTTTTTTTaTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTaTBBBBBBBBTTTTTTTTTT',
      'TaBBBBaaaaBBBBBBBBaaBBBBBBaT',
      'TaBBBBaaaaBBBBBBBBaaBBBBBBaT',
      'TaBBDBaaaaBBBDBBBBaaBBDBBBaT',
      'TaaaaaaaaaaaaaaaaaaaaaaaaaaT',
      'TaaaaaaaaaaaaaaaaaaaaaaaaaaT',
      'TaaaaaaaaaaSaaaaSaaaaaaaaaaT',
      'TaaaaaaaaaaaaaaaaaaaaaaaaaaT',
      '============================',
      'Taaaaaaaaaaaa=aaaaaaaaaaaaaT',
      'Taaaaaaaaaaaa=aaaaaaaaaaaaaT',
      'TaBBBBBaafffa=afffaaBBBBBBaT',
      'TaBBBBBaafffa=afffaaBBBBBBaT',
      'TaBBBBBaafffa=afffaaBBBBBBaT',
      'TaBBBBBaaaaaa=aaaaaaBBBBBBaT',
      'Taaaaaaaaaaaa=aaaaaaaaaaaaaT',
      'TTTTTTTTTTTTT=TTTTTTTTTTTTTT'],
    budynki: [
      { x: 2, y: 2, w: 4, h: 3, dach: '#e03040', rodzaj: 'centrum', drzwi: [4, 4], do: 'centrum_hrub' },
      { x: 10, y: 1, w: 8, h: 4, dach: '#303840', rodzaj: 'nowokulf', wys: 4.5, drzwi: [13, 4], do: 'recepcja' },
      { x: 20, y: 2, w: 6, h: 3, dach: '#e0a030', rodzaj: 'galeria', drzwi: [22, 4], do: 'galeria' },
      { x: 2, y: 12, w: 5, h: 4, dach: '#5070a0', rodzaj: 'wiezowiec', wys: 4 },
      { x: 20, y: 12, w: 6, h: 4, dach: '#708090', rodzaj: 'wiezowiec', wys: 5 }],
    przejscia: [
      { x: 13, y: 17, kier: 'down', do: 'szosa', tx: 9, ty: 0 },
      { x: 0, y: 9, kier: 'left', do: 'park', tx: 25, ty: 8 },
      { x: 27, y: 9, kier: 'right', do: 'fabryczna', tx: 0, ty: 8 },
      { x: 8, y: 0, kier: 'up', do: 'pustkowia', tx: 9, ty: 25, wymaga: 'lab_zamkniety',
        bez: ['POLICJANT: Ulica na północ zamknięta! Kontrola drogowa.', 'Szukamy ludzi w szarych kombinezonach. Podobno mają tu gdzieś ukryte laboratorium…'] }],
    tabliczki: {
      '11,7': ['HRUBIESZAWA – ŚRÓDMIEŚCIE', '← PARK MIEJSKI        DZIELNICA FABRYCZNA →', '↑ DYMNE PUSTKOWIA I WULKANOWO   ↓ SZOSA DO PORTOWA'],
      '16,7': ['WIEŻOWIEC NOWOKULF', '„Ulepszamy Kulfony dla Ciebie!”', 'Godziny otwarcia: zawsze. Dzieci: nigdy.']
    },
    npc: [
      { id: 'policjant', x: 8, y: 6, kier: 'down', wyglad: 'policjant', mowi: ['POLICJANT: Spokojnie, mały, tu jest bezpiecznie.', 'Choć… ludzie mówią, że pod Dzielnicą Fabryczną coś buczy po nocach. Ale nie mamy dowodów.'] },
      { id: 'turystka', x: 19, y: 10, kier: 'left', wyglad: 'mama', mowi: ['TURYSTKA: Przyjechałam zobaczyć PARK z tym słynnym chłopakiem i psem PUSZKIEM.', 'Podobno pies jest mały, ale walczy jak lew!'] },
      { id: 'biznesmen', x: 5, y: 7, kier: 'right', wyglad: 'agent', trener: { imie: 'MENEDŻER NOWOKULF', wzrok: 4, druzyna: [['klonek', 28], ['szczuros', 28], ['golabek', 29]], kd: 700,
          zaczepka: ['MENEDŻER: Mam spotkanie za pięć minut. Pokonam cię w cztery!'], przegrana: ['MENEDŻER: Spóźnię się na spotkanie… Szef będzie wściekły.'] },
        poWalce: ['MENEDŻER: Nasz szef, dr Klonowski, to geniusz! Jego laboratorium jest… eee… w ogóle go nie ma!'] }
    ]
  },
  park: {
    nazwa: 'HRUBIESZAWA – PARK MIEJSKI', muzyka: 'wioska', niebo: '#a8d8f0',
    kafle: [
      'TTTTTTTTTBBBBTTTTTTTTTTTTT',
      'T........BBBB...........cT',
      'T..,,,,,,BBDBT...~~~~~...T',
      'T..,,,,,,..=.....~~~~~...T',
      'T..,,,,,,.==.....~~~~~...T',
      'T..,,,,,,.=.T............T',
      'T.........=...........T..T',
      'T.T.......=...S..........T',
      'T=========================',
      'T........................T',
      'T.........fff..,,,,,,....T',
      'T..~~~~..Tfff..,,,,,,..T.T',
      'T..~~~~........,,,,,,....T',
      'T..~~~~.....T..,,,,,,....T',
      'T........................T',
      'TTTTTTTTTTTTTTTTTTTTTTTTTT'],
    budynki: [{ x: 9, y: 0, w: 4, h: 3, dach: '#e050a0', rodzaj: 'lustra', drzwi: [11, 2], do: 'dom_luster' }],   // miejsce z nagrodą (mapy-miejsca.js)
    przejscia: [{ x: 25, y: 8, kier: 'right', do: 'srodmiescie', tx: 0, ty: 9 }],
    tabliczki: { '14,7': ['PARK MIEJSKI W HRUBIESZAWIE', 'Psy prowadzimy na smyczy!', '(Ktoś dopisał flamastrem: „PUSZEK – NIGDY”)'] },
    skrzynie: { '24,1': { flaga: 'skrzynia_park', przedmiot: 'superkula', ile: 2 } },
    spotkania: { szansa: 0.12, lista: [['golabek', 26, 29, 30], ['sloneczko', 26, 28, 20], ['wazkun', 26, 29, 20], ['cwiron', 27, 29, 15], ['slonecznik', 28, 29, 15]] },
    npc: [
      { id: 'mlody_jarek', x: 6, y: 9, kier: 'right', wyglad: 'mlody_jarek', skrypt: 'lider', lider: 'mlody_jarek' },
      { id: 'puszek_a', x: 11, y: 6, kier: 'left', szablon: 'puszek', paleta: ['#f8f8f8', '#e8e8e8', '#f08080', '#202028'], skrypt: 'puszek', ukryj: 'puszek_1' },
      { id: 'puszek_b', x: 22, y: 12, kier: 'up', szablon: 'puszek', paleta: ['#f8f8f8', '#e8e8e8', '#f08080', '#202028'], skrypt: 'puszek', wymaga: 'puszek_1', ukryj: 'puszek_2' },
      { id: 'puszek_c', x: 23, y: 2, kier: 'down', szablon: 'puszek', paleta: ['#f8f8f8', '#e8e8e8', '#f08080', '#202028'], skrypt: 'puszek', wymaga: 'puszek_2', ukryj: 'puszek_zlapany' },
      { id: 'puszek_d', x: 7, y: 10, kier: 'up', szablon: 'puszek', paleta: ['#f8f8f8', '#e8e8e8', '#f08080', '#202028'], wymaga: 'puszek_zlapany', mowi: ['PUSZEK: Hau! (patrzy na ciebie, jakby chciał powiedzieć: „następnym razem mnie nie złapiesz”)'] },
      { id: 'babcia_park', x: 20, y: 7, kier: 'down', wyglad: 'babcia', mowi: ['STARSZA PANI: Ten chłopak z psem pojawił się tydzień temu, znikąd.', 'Ma dziwne ubranie, jak z dawnych lat. I czasem… jakby lekko migotał. Ale miły z niego chłopak!'] },
      { id: 'joggerka', x: 16, y: 9, kier: 'left', wyglad: 'dziewczynka', trener: { imie: 'JOGGERKA NATALIA', wzrok: 4, druzyna: [['wazkun', 28], ['slonecznik', 29]], kd: 640,
          zaczepka: ['NATALIA: Kółko wokół parku i walka – mój codzienny trening!'], przegrana: ['NATALIA: Dobra, jutro biegam dwa kółka.'] },
        poWalce: ['NATALIA: Jak PUSZEK zwieje, to tylko spokojnie. On lubi się bawić w berka!'] }
    ]
  },
  fabryczna: {
    nazwa: 'HRUBIESZAWA – DZIELNICA FABRYCZNA', arena: 'miasto', muzyka: 'droga', niebo: '#a0a8b0',
    kafle: [
      'TTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TaaaaaaaaaaaaaaaaaaaaaaaaT',
      'TaBBBBBBaaBBBBBBaaBBBBBBaT',
      'TaBBBBBBaaBBBBBBaaBBBBBBaT',
      'TaBBBBBBaaBBBBBBaaBBBBBBaT',
      'TaBBBBBBaaBBBDBBaaBBBBBBaT',
      'TaaaaaaaaaaaaaaaaaaaaaaaaT',
      'TaaaaaaaaaaSaaaaaaaaaaaaaT',
      '==========================',
      'TaaaaaaaaaaaaaaaaaaaaaaaaT',
      'TaaaaaaaaaaaaaaaaaaaaaaaaT',
      'Ta,,,,,aaFFFFFFFaaa,,,,,aT',
      'Ta,,,,,aaaaaaaaaaaa,,,,,aT',
      'Ta,,,,,aaaaacaaaaaa,,,,,aT',
      'Ta,,,,,aaaaaaaaaaaa,,,,,aT',
      'TTTTTTTTTTTTTTTTTTTTTTTTTT'],
    budynki: [
      { x: 2, y: 2, w: 6, h: 4, dach: '#6a5048', rodzaj: 'fabryka', wys: 2.5 },
      { x: 10, y: 2, w: 6, h: 4, dach: '#505860', rodzaj: 'magazyn', drzwi: [13, 5], do: 'lab1', wymaga: 'kod_lab',
        bez: ['Stalowe drzwi z klawiaturą. Na drzwiach mała naklejka: NOWOKULF – WJAZD TECHNICZNY.', 'Bez kodu nie otworzysz. Może ktoś z okolicy go zna?'] },
      { x: 18, y: 2, w: 6, h: 4, dach: '#6a5048', rodzaj: 'fabryka', wys: 2.5 }],
    przejscia: [{ x: 0, y: 8, kier: 'left', do: 'srodmiescie', tx: 27, ty: 9 }],
    tabliczki: { '11,7': ['DZIELNICA FABRYCZNA', 'Stare fabryki Hrubieszawy. Dziś prawie puste…', '…prawie.'] },
    skrzynie: { '12,13': { flaga: 'miotla', tekst: ['W skrzyni leży stara MIOTŁA z napisem „HENRYK”.', 'Zabierasz ją dla sprzątacza.'] } },
    spotkania: { szansa: 0.12, lista: [['szczuros', 27, 30, 35], ['klonek', 27, 29, 20], ['gacek', 27, 29, 15], ['gackor', 29, 30, 10], ['golabek', 27, 29, 20]] },
    npc: [
      { id: 'henryk', x: 16, y: 7, kier: 'left', wyglad: 'gornik', skrypt: 'henryk' },
      { id: 'robotnik', x: 21, y: 9, kier: 'left', wyglad: 'chlopiec', trener: { imie: 'ROBOTNIK ZENEK', wzrok: 4, druzyna: [['glazor', 29], ['ryjowiec', 29]], kd: 680,
          zaczepka: ['ZENEK: Fajrant! A po fajrancie – walka!'], przegrana: ['ZENEK: No to idę do domu. Pokonany.'] },
        poWalce: ['ZENEK: Pan Henryk zamiata tu od czterdziestu lat. Zna każde drzwi w tej dzielnicy.'] }
    ]
  },
  centrum_hrub: centrum('KULFOCENTRUM W HRUBIESZAWIE'),
  galeria: {
    nazwa: 'GALERIA HRUBIESZAWA', wnetrze: true, muzyka: 'centrum', sciany: '#f0e8f0', podloga: '#e0d8d0',
    kafle: ['###########', '#rr_r_r_rr#', '#_kkkkkkk_#', '#_________#', '#P_t___t_P#', '#_________#', '#####E#####'],
    wyjscie: [5, 6],
    npc: [
      { id: 'sprzedawca', x: 5, y: 1, kier: 'down', wyglad: 'sprzedawca', skrypt: 'sklep' },
      { id: 'klientka', x: 8, y: 3, kier: 'left', wyglad: 'mama', mowi: ['KLIENTKA: SUPERKULE są tu w sprzedaży dopiero dla trenerów z ODZNAKĄ METROPOLII.', 'Taki przepis. Za dużo dzieci łapało gołębie na rynku!'] }]
  },
  recepcja: {
    nazwa: 'WIEŻOWIEC NOWOKULF – RECEPCJA', arena: 'laboratorium', wnetrze: true, muzyka: 'trener', sciany: '#c8d0d8', podloga: '#e8e8e8',
    kafle: ['###########', '#P_______P#', '#__kkkkk__#', '#_________#', '#_t_____t_#', '#####E#####'],
    wyjscie: [5, 5],
    npc: [{ id: 'recepcjonistka', x: 5, y: 1, kier: 'down', wyglad: 'agent', skrypt: 'recepcja' }]
  },
  lab1: {
    lina: true,
    nazwa: 'LABORATORIUM NOWOKULF – POZIOM -1', arena: 'laboratorium', wnetrze: true, muzyka: 'trener', sciany: '#9aa4b0', podloga: '#d0d8e0', warunki: { Z: 'lab_drzwi' },
    kafle: [
      '#############',
      '#rr__u____rr#',
      '#___________#',
      '#_t_______t_#',
      '#ZZZZZZZZZZZ#',
      '#___________#',
      '#v_________v#',
      '#__o_____o__#',
      '#___________#',
      '######E######'],
    wyjscie: [6, 9],
    przejscia: [{ x: 5, y: 1, kier: 'up', do: 'lab2', tx: 6, ty: 8, drzwi: true }],
    npc: [
      { id: 'laborant_b1', x: 3, y: 2, kier: 'right', wyglad: 'agent', trener: { imie: 'LABORANT W KITLU', wzrok: 5, druzyna: [['klonek', 30], ['gackor', 30]], kd: 700,
          zaczepka: ['LABORANT: Jak się tu dostałeś?! Przez wjazd techniczny?! Henryk, ty zdrajco!'], przegrana: ['LABORANT: Na dół nie idź. Proszę. Tam jest… ONA.'] },
        poWalce: ['LABORANT: Doktor mówi, że ONA jest najsilniejszym Kulfonem świata. Słodka, puchata… i straszna.'] },
      { id: 'laborantka_b1', x: 9, y: 3, kier: 'left', wyglad: 'agent', trener: { imie: 'LABORANTKA W KITLU', wzrok: 4, druzyna: [['meduzka', 30], ['klonek', 31]], kd: 720,
          zaczepka: ['LABORANTKA: Przepustka? Nie masz przepustki? To walka!'], przegrana: ['LABORANTKA: Muszę zgłosić awarię… siebie.'] },
        poWalce: ['LABORANTKA: Schody w dół prowadzą do hodowli. Dr Klonowski tam siedzi dniami i nocami.'] }]
  },
  lab2: {
    lina: { mapa: 'fabryczna', x: 13, y: 6 },
    nazwa: 'LABORATORIUM NOWOKULF – HODOWLA', arena: 'laboratorium', wnetrze: true, muzyka: 'trener', sciany: '#7a8490', podloga: '#b8c0c8',
    kafle: [
      '#############',
      '#o_o_o_o_o_o#',
      '#___________#',
      '#_o_rrrrr_o_#',
      '#___________#',
      '#o__t___t__o#',
      '#___________#',
      '#_o_______o_#',
      '#___________#',
      '#############'],
    przejscia: [{ x: 6, y: 8, kier: 'down', do: 'lab1', tx: 5, ty: 1, drzwi: true }],
    tabliczki: {},
    npc: [
      { id: 'klonowski', x: 6, y: 2, kier: 'down', wyglad: 'klonowski', skrypt: 'klonowski', ukryj: 'lab_zamkniety' },
      { id: 'asystentka', x: 8, y: 2, kier: 'down', wyglad: 'asystentka', mowi: ['ASYSTENTKA: …'], ukryj: 'lab_zamkniety' },
      // po finale Ligi: klony starterów w rozbitych kapsułach (dzięki nim KULFODEKS da się skończyć bez wymiany z bratem)
      { id: 'kapsula_zarus', x: 2, y: 2, kier: 'down', legenda: ['zarus', 40], uwolniony: true, wymaga: 'czempion', znika: 'ŻARUŚ chowa się za kapsułą… Wyjdzie, gdy twoje Kulfony odpoczną w KULFOCENTRUM.' },
      { id: 'kapsula_wydrus', x: 10, y: 2, kier: 'down', legenda: ['wydrus', 40], uwolniony: true, wymaga: 'czempion', znika: 'WYDRUŚ chowa się za kapsułą… Wyjdzie, gdy twoje Kulfony odpoczną w KULFOCENTRUM.' },
      { id: 'kapsula_mchus', x: 6, y: 6, kier: 'down', legenda: ['mchus', 40], uwolniony: true, wymaga: 'czempion', znika: 'MCHUŚ chowa się za kapsułą… Wyjdzie, gdy twoje Kulfony odpoczną w KULFOCENTRUM.' },
      { id: 'policjant_lab', x: 6, y: 4, kier: 'down', wyglad: 'policjant', wymaga: 'lab_zamkniety', ukryj: 'czempion', mowi: ['POLICJANT: Laboratorium zamknięte! Kulfony z kapsuł oddamy do Kulfocentrum.', 'Ta biała puchata… CZIKULINDA… siedzi spokojnie, ale do nikogo poza wami nie podchodzi. Zastanowimy się, co z nią zrobić.'] },
      { id: 'policjant_lab2', x: 6, y: 4, kier: 'down', wyglad: 'policjant', wymaga: 'czempion', mowi: ['POLICJANT: O, CZEMPION! Jak się miewa CZIKULINDA?', 'W tych kapsułach zostały trzy klony: ŻARUŚ, WYDRUŚ i MCHUŚ. Są dzikie, ale nie złe.', 'Złap je, jeśli chcesz – u ciebie będzie im lepiej niż tutaj.'] }]
  }
};
