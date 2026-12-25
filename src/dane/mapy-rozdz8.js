// =====================================================================
// ROZDZIAŁ 8 – ORLE SZCZYTY. Z Mroźnicy na północ (po przebudzeniu mamuta):
// Orle Szczyty (wspinaczka) → Gniazdowo (lider: MISTRZ GÓR ZENON, ODZNAKA SZCZYTU)
//   → Orle Gniazdo na samym szczycie: dr Klonowski uwięził ORROSA w klatce.
//   Finał z NOWOKULF to walka 2 na 2 – z bratem online albo z MŁODYM JARKIEM, który wraca maszyną czasu.
// =====================================================================
import { centrum, domek } from './mapy-zarzecze.js';

const ORZEL_KLATKA = ['#8a8a8a', '#c0c0c0', '#a0a0a0'];

export const MAPY_R8 = {
  orle_szczyty: {
    nazwa: 'ORLE SZCZYTY', arena: 'szczyty', muzyka: 'droga', niebo: '#a8d0f8', obrzeze: 'R', mgla: [18, 40],
    kafle: [
      'RRRRRRRRRR=RRRRRRRRR',
      'R.........=....,,,.R',
      'R.,,,,....=....,,,.R',
      'R.,,,,..RR=RR..,,,.R',
      'R.......RR=RR......R',
      'R..========........R',
      'R..=.......RRRR..c.R',
      'R..=..,,,,.RRRR....R',
      'R..=..,,,,.........R',
      'R..=..,,,,....,,,,.R',
      'R..=..........,,,,.R',
      'RRR=RRRRRRCRRR,,,,.R',
      'R..=...............R',
      'R..======.S........R',
      'R.......=..,,,,,...R',
      'R.,,,,..=..,,,,,...R',
      'R.,,,,..=..,,,,,...R',
      'R.......=..........R',
      'R..RR...=.....BBB..R',
      'R..RR...=.....BDB..R',
      'R.......=......=...R',
      'R.,,,,..========...R',
      'R.,,,,......=......R',
      'R...........=..ff..R',
      'RRRRRRRRRRRR=RRRRRRR'],
    budynki: [{ x: 14, y: 18, w: 3, h: 2, dach: '#8a8ab0', rodzaj: 'jaskinia', ozdoba: '#b080f8', drzwi: [15, 19], do: 'krysztalowa' }],   // miejsce z nagrodą (mapy-miejsca.js)
    przejscia: [
      { x: 12, y: 24, kier: 'down', do: 'mroznica', tx: 11, ty: 0 },
      { x: 10, y: 0, kier: 'up', do: 'gniazdowo', tx: 12, ty: 15 }],
    tabliczki: { '10,13': ['ORLE SZCZYTY', '↑ GNIAZDOWO – wioska pod samym niebem', '↓ MROŹNICA'] },
    skrzynie: { '17,6': { flaga: 'skrzynia_szczyty', przedmiot: 'superkula', ile: 5 } },
    spotkania: { szansa: 0.12, lista: [['koziorek', 42, 45, 30], ['sokolik', 42, 45, 25], ['elfik', 42, 44, 15], ['glazor', 42, 45, 15], ['mewor', 42, 45, 15]] },
    npc: [
      { id: 'wspinacz', x: 6, y: 12, kier: 'right', wyglad: 'chlopiec', trener: { imie: 'WSPINACZ ADAM', wzrok: 5, druzyna: [['koziorek', 43], ['glazor', 44]], kd: 980,
          zaczepka: ['ADAM: Trzymam się skały trzema palcami! Czwartym walczę!'], przegrana: ['ADAM: Odpadłem… na szczęście nisko.'] },
        poWalce: ['ADAM: Ta pęknięta skała w ścianie? KILOF zrobi z niej skrót.'] },
      { id: 'sokolniczka', x: 15, y: 15, kier: 'left', wyglad: 'dziewczynka', trener: { imie: 'SOKOLNICZKA MAJA', wzrok: 4, druzyna: [['sokolik', 43], ['mewor', 43], ['sokolik', 44]], kd: 1000,
          zaczepka: ['MAJA: Moje sokoły widzą cię z kilometra. Walczymy!'], przegrana: ['MAJA: Sokoły, do domu!'] },
        poWalce: ['MAJA: Nad szczytem krąży ORROS, władca wiatru. Ale od tygodnia go nie widać…'] },
      { id: 'agent_sz', x: 12, y: 5, kier: 'left', wyglad: 'agent', ukryj: 'orros_wolny', trener: { imie: 'AGENT NOWOKULF', wzrok: 4, druzyna: [['klonek', 43], ['gackor', 44], ['lawosz', 44]], kd: 1000,
          zaczepka: ['AGENT: Ostatnia ISKRA! Orzeł już siedzi w klatce! Doktor jest na szczycie!'], przegrana: ['AGENT: Zjeżdżam na dół. Na pupie.'] },
        poWalce: ['AGENT: Doktor zbudował ULEPSZACZ. Jak wleje do niego ISKRY, jego Kulfony będą silniejsze od legend.'] }
    ]
  },
  gniazdowo: {
    nazwa: 'GNIAZDOWO', arena: 'szczyty', muzyka: 'wioska', niebo: '#b8dcff', obrzeze: 'R',
    kafle: [
      'RRRRRRRRRRRR=RRRRRRRRRRR',
      'R...........=..........R',
      'R.BBBBB.....=...BBBBBB.R',
      'R.BBBBB.....=...BBBBBB.R',
      'R.BBDBB.....=...BBBDBB.R',
      'R...=========......===.R',
      'R...S.......=.....S..=.R',
      'R..,,,,.....=....,,,,=.R',
      'R..,,,,.....=....,,,,===',
      'R..,,,,.....=....,,,,=.R',
      'R...........==========.R',
      'R..BBBB.....=.....ff...R',
      'R..BBBB.....=......c...R',
      'R..BDBB.....=..........R',
      'R...=========..........R',
      'RRRRRRRRRRRR=RRRRRRRRRRR'],
    budynki: [
      { x: 2, y: 2, w: 5, h: 3, dach: '#e03040', rodzaj: 'centrum', drzwi: [4, 4], do: 'centrum_gniazdowo' },
      { x: 16, y: 2, w: 6, h: 3, dach: '#8a6a3a', rodzaj: 'arena', drzwi: [19, 4], do: 'arena' },
      { x: 3, y: 11, w: 4, h: 3, dach: '#5a7a4a', drzwi: [4, 13], do: 'dom_gniazdowo', komin: true }],
    przejscia: [
      { x: 12, y: 15, kier: 'down', do: 'orle_szczyty', tx: 10, ty: 0 },
      { x: 23, y: 8, kier: 'right', do: 'droga_zwyciezcow', tx: 0, ty: 20, wymaga: 'pokonany_klonowski',
        bez: ['GÓRAL: Na wschód? Tam jest DROGA ZWYCIĘZCÓW do Ligi.', 'Ale najpierw trzeba zrobić porządek z tym doktorem na Orlim Gnieździe!'] },
      { x: 12, y: 0, kier: 'up', do: 'orle_gniazdo', tx: 10, ty: 13, wymaga: 'odznaka_szczytu',
        bez: ['GÓRAL: Na samo Orle Gniazdo? Bez ODZNAKI SZCZYTU od Mistrza Zenona nie puszczę.', 'Tam wiatr zdmuchuje nawet kozice. A ostatnio jeszcze ci w szarych kombinezonach…'] }],
    tabliczki: {
      '4,6': ['GNIAZDOWO – najwyżej położona wioska Zarzecza.', '↑ ORLE GNIAZDO (tylko z ODZNAKĄ SZCZYTU)', '↓ ORLE SZCZYTY'],
      '18,6': ['ARENA MISTRZA GÓR ZENONA', '„Na szczyt wchodzi się krokiem, nie skokiem.”']
    },
    skrzynie: { '19,12': { flaga: 'skrzynia_gniazdowo', przedmiot: 'ozywiacz', ile: 2 } },
    spotkania: { szansa: 0.12, lista: [['elfik', 43, 46, 40], ['koziorek', 43, 46, 30], ['sokolik', 43, 46, 30]] },
    npc: [
      { id: 'goral', x: 13, y: 1, kier: 'down', wyglad: 'dziadek', mowi: ['GÓRAL: Hej! Na Orle Gniazdo idzie się tylko z ODZNAKĄ SZCZYTU.', 'A orzeł… ORROS… od tygodnia nie lata. Coś złego się dzieje.'] },
      { id: 'elfia_babcia', x: 9, y: 9, kier: 'down', wyglad: 'babcia', mowi: ['BABCIA: W tej trawie mieszkają ELFIKI. Psotne, ale dobre.', 'Jak ELFIK dorośnie, zostaje ELFIRĄ. Ta to już prawdziwa wróżka!'] }
    ]
  },
  centrum_gniazdowo: centrum('KULFOCENTRUM W GNIAZDOWIE'),
  dom_gniazdowo: domek('DOM W GNIAZDOWIE', [
    { id: 'mama_zenona', x: 5, y: 3, kier: 'left', wyglad: 'mama', mowi: ['MAMA ZENONA: Mój Zenek był najlepszym wspinaczem w Zarzeczu. Teraz uczy dzieci.', 'Jego KOZIORON zjada mi kwiatki z balkonu. Ale co zrobić, rodzina!'] }], '#e8e0c8'),
  arena: {
    nazwa: 'ARENA MISTRZA GÓR', wnetrze: true, muzyka: 'centrum', sciany: '#a89880', podloga: '#c8b898',
    kafle: [
      '#############',
      '#R_________R#',
      '#___________#',
      '#_R_______R_#',
      '#___________#',
      '#_R_______R_#',
      '#___________#',
      '#P_________P#',
      '######E######'],
    wyjscie: [6, 8],
    npc: [
      { id: 'zenon', x: 6, y: 1, kier: 'down', wyglad: 'zenon', skrypt: 'lider', lider: 'zenon' },
      { id: 'taternik', x: 3, y: 4, kier: 'right', wyglad: 'chlopiec', trener: { imie: 'TATERNIK OLEK', wzrok: 5, druzyna: [['kozioron', 45], ['sokolik', 45]], kd: 1050,
          zaczepka: ['OLEK: Przez arenę jak przez grań – ostrożnie! Najpierw ja!'], przegrana: ['OLEK: Spadam do bazy.'] },
        poWalce: ['OLEK: Mistrz ma ELFIRĘ. Na nią działa tylko coś ognistego… albo twardego.'] },
      { id: 'przewodniczka', x: 9, y: 2, kier: 'left', wyglad: 'dziewczynka', trener: { imie: 'PRZEWODNICZKA KASIA', wzrok: 4, druzyna: [['elfik', 45], ['sokolik', 45], ['koziorek', 45]], kd: 1050,
          zaczepka: ['KASIA: Prowadzę wycieczki na szczyt. Ty się zapisałeś na walkę!'], przegrana: ['KASIA: Wycieczka odwołana.'] },
        poWalce: ['KASIA: Mistrz Zenon jest surowy, ale sprawiedliwy. Jak wygrasz, sam cię zaprowadzi do orła.'] }]
  },
  orle_gniazdo: {
    lina: { mapa: 'gniazdowo', x: 12, y: 0 },
    nazwa: 'ORLE GNIAZDO', arena: 'szczyty', muzyka: 'trener', niebo: '#c8e4ff', obrzeze: 'R',
    kafle: [
      'RRRRRRRRRRRRRRRRRRRR',
      'RRRRRR........RRRRRR',
      'RRRR............RRRR',
      'RRR..............RRR',
      'RR................RR',
      'RR................RR',
      'R..................R',
      'R....RR......RR....R',
      'R....RR......RR....R',
      'R..................R',
      'R...,,,,....,,,,...R',
      'R...,,,,....,,,,...R',
      'R.........=..S.....R',
      'RRRRRRRRRR=RRRRRRRRR'],
    przejscia: [{ x: 10, y: 13, kier: 'down', do: 'gniazdowo', tx: 12, ty: 0 }],
    tabliczki: { '13,12': ['ORLE GNIAZDO – najwyższy punkt Zarzecza.', 'Stąd widać całą krainę: od Wielkiej Rzeki po morze.'] },
    spotkania: { szansa: 0.12, lista: [['sokolik', 45, 47, 40], ['kozioron', 45, 47, 30], ['elfira', 46, 47, 30]] },
    npc: [
      { id: 'orros_klatka', x: 10, y: 2, kier: 'down', szablon: 'orzel', paleta: ORZEL_KLATKA, skrypt: 'klatka', ukryj: 'orros_wolny' },
      { id: 'orros', x: 10, y: 2, kier: 'down', legenda: ['orros', 50], wymaga: 'orros_wolny', znika: 'ORROS wzbija się w chmury… Wróci, gdy twoje Kulfony odpoczną w KULFOCENTRUM.' },
      { id: 'klonowski_f', x: 9, y: 5, kier: 'down', wyglad: 'klonowski', skrypt: 'klonowski_final', ukryj: 'orros_wolny' },
      { id: 'roza_f', x: 11, y: 5, kier: 'down', wyglad: 'asystentka', ukryj: 'orros_wolny', mowi: ['KIEROWNICZKA ROZA: Doktor zaraz skończy. Lepiej uciekajcie… proszę?'] },
      { id: 'policjant_f', x: 9, y: 5, kier: 'down', wyglad: 'policjant', wymaga: 'orros_wolny', mowi: ['POLICJANT: Dr Klonowski i jego ludzie są już w drodze do Hrubieszawy. W kajdankach!', 'Dzieciaki, jesteście bohaterami całego Zarzecza. Teraz już tylko… LIGA?'] }]
  }
};
