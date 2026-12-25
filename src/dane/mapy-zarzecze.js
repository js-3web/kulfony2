// =====================================================================
// MAPY ZARZECZA – rozdziały 1–4 (za Wielką Rzeką).
//   1: Trzcinowy Szlak → Zbożyce (liderka Gospodyni Halina, ODZNAKA KŁOSA)
//   2: Kamienny Wąwóz → Skałkowo (kopalnia z dźwigniami, sztygar Kazimierz, ODZNAKA KAMIENIA, KILOF)
//   3: Szlak Nadmorski → Portowo (regaty, Bosman Ryś, ODZNAKA FALI, kuter „Radzynianka”)
//   4: rejs → Wyspa Mgieł (stacja NOWOKULF, Latarniczka Wanda, ODZNAKA WIATRU, WIELOKULFONOS)
//
// Nowe kafle (opis też w mapy.js):
//   p piasek   R skała (ściana)   d pomost   b boja (meta regat)
//   Y wysokie zboże – przejdziesz z ODZNAKĄ KŁOSA
//   C pęknięta skała – rozbijesz KILOFEM
//   Z zawał w kopalni – znika po przełączeniu dźwigni   v dźwignia
// Mapy z „morze: true” – po wodzie pływa się łódką (dzikie Kulfony wyskakują z fal).
// =====================================================================

// Kulfocentrum w każdym mieście wygląda tak samo – robimy kopię z innym id
export const centrum = nazwa => ({
  nazwa, wnetrze: true, muzyka: 'centrum', sciany: '#f8e0e0', podloga: '#e8e0d0',
  kafle: ['###########', '#r__h_h__r#', '#_kkkkkkk_#', '#_________#', '#P_______P#', '#__t___t__#', '#_________#', '#####E#####'],
  wyjscie: [5, 7],
  npc: [
    { id: 'pielegniarka', x: 5, y: 1, kier: 'down', wyglad: 'pielegniarka', skrypt: 'pielegniarka' },
    { id: 'sprzedawca', x: 7, y: 1, kier: 'down', wyglad: 'sprzedawca', skrypt: 'sklep' }]
});
export const domek = (nazwa, npc, sciany = '#f0e0c0') => ({
  nazwa, wnetrze: true, muzyka: 'wioska', sciany, podloga: '#b07848',
  kafle: ['#########', '#ss__q_l#', '#_______#', '#__tt___#', '#__tt__P#', '#_______#', '####E####'],
  wyjscie: [4, 6], npc
});

// Morze rysujemy kodem: ramka ze skał, w środku woda i kilka wysepek / ścianek slalomu
export function morze(w, h, skaly, extra = {}) {
  const k = [];
  for (let y = 0; y < h; y++) {
    let r = '';
    for (let x = 0; x < w; x++) r += (y === 0 || y === h - 1 || x === 0 || x === w - 1 || skaly(x, y)) ? 'R' : '~';
    k.push(r);
  }
  for (const [x, y, c] of extra.pola || []) k[y] = k[y].slice(0, x) + c + k[y].slice(x + 1);
  return k;
}

export const MAPY_ZARZECZA = {
  // ================================================================ ROZDZIAŁ 1
  trzcinowy: {
    nazwa: 'TRZCINOWY SZLAK', arena: 'bagno', muzyka: 'droga', niebo: '#b8dce8',
    kafle: [
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'T,,,,~~~,,,,...~~~~,,,,,..~~,,cT',
      'T,,,,~~~,,,,...~~~~,,,,,..~~,,,T',
      'T,,..~~~..,,...~~~~..,,,..~~..,T',
      'T....~~~.......~~~~.....f.~~...T',
      'T..f.~~~...S...~~~~.......~~...T',
      'T....~~~.......~~~~.......~~...T',
      '=====mmm=======mmmm=======mm====',
      'T....~~~.......~~~~.......~~...T',
      'T,,..~~~..,,,..~~~~..,,,..~~.f.T',
      'T,,,,~~~,,,,,..~~~~,,,,,..~~,,,T',
      'T,,,,~~~,,,,,..~~~~,,,,,..~~,,,T',
      'T~~~~~~~,,,,,..~~~~,,,,,~~~~~~~T',
      'T~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~T',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT'],
    przejscia: [
      { x: 0, y: 7, kier: 'left', do: 'radzyniowo', tx: 22, ty: 8 },
      { x: 31, y: 7, kier: 'right', do: 'zbozyce', tx: 0, ty: 8 }],
    tabliczki: { '11,5': ['TRZCINOWY SZLAK', '← RADZYNIOWO (przez rzekę)        ZBOŻYCE →', 'Kładki są śliskie. Nie karmić ważek!'] },
    skrzynie: { '30,1': { flaga: 'skrzynia_trzcinowy', przedmiot: 'kula', ile: 5 } },
    spotkania: { szansa: 0.12, lista: [['wazkun', 8, 11, 25], ['rechotek', 8, 10, 15], ['mokruch', 8, 11, 20], ['polnik', 8, 10, 20], ['sloneczko', 9, 11, 15], ['cwirka', 8, 10, 5]] },
    npc: [
      { id: 'agent1', x: 12, y: 6, kier: 'down', wyglad: 'agent', trener: { imie: 'AGENT NOWOKULF', wzrok: 3, druzyna: [['polnik', 9], ['klonek', 10]], kd: 300,
          zaczepka: ['AGENT W SZARYM KOMBINEZONIE: Stój! Ten teren bada firma NOWOKULF.', 'Zbieramy dzikie Kulfony… eee… do badań. Dla dobra ludzi, oczywiście!', 'Dzieci nie mają tu wstępu. Chyba że wygrają!'],
          przegrana: ['AGENT: Grr… Szef się nie ucieszy. Zgłoszę to doktorowi Klonowskiemu!'] },
        poWalce: ['AGENT: NOWOKULF ulepsza Kulfony. Kiedyś zobaczysz Kulfona silniejszego od legend!', 'Ups. Tego nie słyszałeś.'] },
      { id: 'wedkarz', x: 21, y: 8, kier: 'up', wyglad: 'rybak', trener: { imie: 'WĘDKARZ STEFAN', wzrok: 2, druzyna: [['rechotek', 9], ['mokruch', 10]], kd: 260,
          zaczepka: ['STEFAN: Ciii! Płoszysz mi ryby! Za karę – walka!'], przegrana: ['STEFAN: No dobrze, ryby i tak nie brały.'] },
        poWalce: ['STEFAN: Ludzie w szarych kombinezonach łapią tu Kulfony siatkami. Dziwne to jakieś.'] },
      { id: 'ula', x: 28, y: 4, kier: 'down', wyglad: 'dziewczynka', trener: { imie: 'ZBIERACZKA ULA', wzrok: 3, druzyna: [['wazkun', 10], ['pelzak', 9], ['motylica', 11]], kd: 280,
          zaczepka: ['ULA: Zbieram ważki do zielnika! To znaczy… do KULFODEKSU! Walczymy?'], przegrana: ['ULA: Ojej, twoje Kulfony są szybsze niż ważki!'] },
        poWalce: ['ULA: W Zbożycach rządzi Gospodyni Halina. Jej SŁONECZNIK świeci jak latarnia!'] },
      { id: 'staruszek', x: 2, y: 8, kier: 'right', wyglad: 'dziadek', mowi: ['STARUSZEK: Pierwszy raz od burzy ktoś przypłynął z Radzyniowa!', 'Witaj w ZARZECZU. Dalej na wschód są ZBOŻYCE – wieś wiatraków.', 'Tam wyleczysz Kulfony w KULFOCENTRUM.'] }
    ]
  },
  zbozyce: {
    nazwa: 'ZBOŻYCE', muzyka: 'wioska', niebo: '#a8d8f0',
    kafle: [
      'TTTTTTTTTTTTT=TTTTTTTTTTTTTT',
      'TYYYYYYYYYYYY=YYYYYYYYYYYYYT',
      'TYYYYYYYYYYYYYYYYYYYYYYYYYYT',
      'TYYYYYYYYYYYYYYYYYYYYYYYYYYT',
      'T...f.......S=.......f.....T',
      'T.BBBBB......=......BBBBB..T',
      'T.BBBBB......=......BBBBB..T',
      'T.BBDBB......=......BBDBB..T',
      '==========================.T',
      'T..........,,,,,...........T',
      'T.gggg.....,,,,,.....BBB...T',
      'T.gggg.....,,,,,.....BBB...T',
      'T.gggg.....,,,,,.....BBB...T',
      'T..........,,,,,...f.S.....T',
      'T..ff......,,,,,.......c...T',
      'T.......................f..T',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTT'],
    budynki: [
      { x: 2, y: 5, w: 5, h: 3, dach: '#e03040', rodzaj: 'centrum', drzwi: [4, 7], do: 'centrum_zbozyce' },
      { x: 20, y: 5, w: 5, h: 3, dach: '#a83a2a', rodzaj: 'stodola', drzwi: [22, 7], do: 'zagroda' },
      { x: 21, y: 10, w: 3, h: 3, dach: '#8a6a4a', rodzaj: 'wiatrak' }],
    przejscia: [
      { x: 0, y: 8, kier: 'left', do: 'trzcinowy', tx: 31, ty: 7 },
      { x: 13, y: 0, kier: 'up', do: 'wawoz', tx: 9, ty: 21 }],
    tabliczki: {
      '12,4': ['ZBOŻYCE – wieś wiatraków.', '↑ KAMIENNY WĄWÓZ – przez zboże (tylko z ODZNAKĄ KŁOSA).', '→ ZAGRODA GOSPODYNI HALINY (czerwona stodoła).'],
      '21,13': ['Stary wiatrak. Skrzydła kręcą się, nawet gdy nie ma wiatru.', 'Mówią, że to sprawka ĆWIRONÓW.']
    },
    skrzynie: { '23,14': { flaga: 'skrzynia_zbozyce', przedmiot: 'mikstura', ile: 2 } },
    spotkania: { szansa: 0.12, lista: [['polnik', 9, 12, 35], ['sloneczko', 9, 12, 30], ['kicajek', 10, 12, 20], ['cwirka', 10, 12, 15]] },
    npc: [
      { id: 'wladek', x: 15, y: 4, kier: 'down', wyglad: 'dziadek', mowi: ['ROLNIK WŁADEK: Zboże na północy urosło po burzy jak las!', 'Przejdzie tamtędy tylko ktoś z ODZNAKĄ KŁOSA – kłosy kłaniają się przed nią.', 'Odznakę daje Gospodyni Halina. Tylko uważaj, jej Kulfony są twarde jak korzenie.'] },
      { id: 'kuba', x: 9, y: 10, kier: 'right', wyglad: 'chlopiec', trener: { imie: 'CHŁOPAK KUBA', wzrok: 3, druzyna: [['polnik', 11], ['sloneczko', 11]], kd: 300,
          zaczepka: ['KUBA: Chcesz do Haliny? Najpierw pokonaj mnie!'], przegrana: ['KUBA: Dobra, dobra… Halina i tak cię rozłoży!'] },
        poWalce: ['KUBA: Rośliny Haliny nie lubią ognia. I latających też nie!'] },
      { id: 'gospodyni', x: 6, y: 14, kier: 'up', wyglad: 'babcia', mowi: ['SĄSIADKA: Ludzie w szarych kombinezonach wypytywali o wieloryba z legendy.', 'A co wieloryb ma do Zbożyc? Tu nawet morza nie ma!'] }
    ]
  },
  centrum_zbozyce: centrum('KULFOCENTRUM W ZBOŻYCACH'),
  zagroda: {
    nazwa: 'ZAGRODA HALINY', wnetrze: true, muzyka: 'centrum', sciany: '#d8b888', podloga: '#a08050',
    kafle: ['###########', '#PP_____PP#', '#_________#', '#P_______P#', '#_________#', '#P_______P#', '#_________#', '#####E#####'],
    wyjscie: [5, 7],
    npc: [
      { id: 'halina', x: 5, y: 1, kier: 'down', wyglad: 'halina', skrypt: 'lider', lider: 'halina' },
      { id: 'zdzisiek', x: 5, y: 4, kier: 'down', wyglad: 'chlopiec', trener: { imie: 'PAROBEK ZDZISIEK', wzrok: 2, druzyna: [['sloneczko', 11], ['pelzak', 12]], kd: 320,
          zaczepka: ['ZDZISIEK: Do gospodyni? Przez moje grządki nie przejdziesz bez walki!'], przegrana: ['ZDZISIEK: Ech, idź już. Gospodyni czeka.'] },
        poWalce: ['ZDZISIEK: SŁONECZNIK gospodyni na koniec walki zawsze tańczy. Nie daj się zahipnotyzować!'] }]
  },

  // ================================================================ ROZDZIAŁ 2
  wawoz: {
    nazwa: 'KAMIENNY WĄWÓZ', arena: 'skaly', muzyka: 'droga', niebo: '#c8d8e8', obrzeze: 'R',
    kafle: [
      'RRRRRRRRR=RBBBBRRRRR',
      'R,,,RRRR.=.BDBB,,,,R',
      'R,,,,RR..====R,,,,,R',
      'R,,,,=====....,,,,.R',
      'RR,,.=...S......K..R',
      'RRR..=.RRRRR.....RRR',
      'RRR..=RRRRRRR....RRR',
      'R,,,.=RRRRRRR...,,,R',
      'R,,,,=..RRR.....,,,R',
      'R,,,,=..........,,,R',
      'RRRR.=.....,,,..RRRR',
      'RRRRR=....,,,,,.RRRR',
      'RRRRR=.K..,,,,,..RRR',
      'RcCR.=.........,,,RR',
      'RRRR.=..,,,,....RRRR',
      'R,,,,=....,,,,...,,R',
      'R,,,,=.........,,,,R',
      'RR...=...K.......RRR',
      'RRRR.=====.....RRRRR',
      'RRRRRR...=...RRRRRRR',
      'RRRRRRRR.=.RRRRRRRRR',
      'RRRRRRRRR=RRRRRRRRRR'],
    budynki: [{ x: 11, y: 0, w: 4, h: 2, dach: '#4a78c0', rodzaj: 'wieza', drzwi: [12, 1], do: 'wieza1' }],   // miejsce z nagrodą (mapy-miejsca.js)
    przejscia: [
      { x: 9, y: 21, kier: 'down', do: 'zbozyce', tx: 13, ty: 0 },
      { x: 9, y: 0, kier: 'up', do: 'skalkowo', tx: 12, ty: 15 }],
    tabliczki: { '9,4': ['KAMIENNY WĄWÓZ', '↑ SKAŁKOWO – miasto górników', 'Uwaga na spadające kamienie. I na KAMYCZKI, które udają kamienie.'] },
    skrzynie: { '1,13': { flaga: 'skrzynia_wawoz', przedmiot: 'ozywiacz', ile: 1 } },
    spotkania: { szansa: 0.12, lista: [['kamyczek', 12, 15, 35], ['gacek', 12, 14, 25], ['swietlik', 12, 14, 15], ['ryjek', 12, 15, 15], ['kicajek', 12, 14, 10]] },
    npc: [
      { id: 'gosia', x: 12, y: 9, kier: 'left', wyglad: 'dziewczynka', trener: { imie: 'TURYSTKA GOSIA', wzrok: 4, druzyna: [['kamyczek', 13], ['cwirka', 13]], kd: 340,
          zaczepka: ['GOSIA: Zdobywam wszystkie szczyty! A teraz zdobędę zwycięstwo!'], przegrana: ['GOSIA: Na szczęście szczyt nie ucieka. Spróbuję jutro.'] },
        poWalce: ['GOSIA: Ta pęknięta skała po lewej… Za nią coś błyszczy. Ale gołymi rękami jej nie ruszysz.'] },
      { id: 'grzes', x: 4, y: 16, kier: 'right', wyglad: 'chlopiec', trener: { imie: 'SPELEOLOG GRZEŚ', wzrok: 4, druzyna: [['gacek', 13], ['swietlik', 13], ['gacek', 14]], kd: 360,
          zaczepka: ['GRZEŚ: Ciemno tu jak w jaskini! Bo to prawie jaskinia! Walczymy!'], przegrana: ['GRZEŚ: Moje GACKI widzą w ciemności, ale twojej siły nie przewidziały.'] },
        poWalce: ['GRZEŚ: W Skałkowie był zawał w kopalni. Wszyscy się martwią o górników.'] }
    ]
  },
  skalkowo: {
    nazwa: 'SKAŁKOWO', arena: 'skaly', muzyka: 'wioska', niebo: '#c0d0e0', obrzeze: 'R',
    kafle: [
      'RRRRRRRRRRRRRRRRRRRRRRRRRR',
      'RRRRRRRBBBBBRRRRRRRRRRRRRR',
      'RRRRRRRBBBBBRRRRRRRRRRRRRR',
      'RR.....BBDBB......RRRRRRRR',
      'R........=........KRRRRRRR',
      'R.BBBB...=.....BBBBB..RRRR',
      'R.BBBB...=.....BBBBB...RRR',
      'R.BBDB...=.....BBDBB....RR',
      'R...==================CC==',
      'R..........=S.BBBB..RRRRRR',
      'R..ff......=..BBBB.KRRRRRR',
      'R..........=..BBDB...RRRRR',
      'R..........==.gg=....RRRRR',
      'RR..........=====...RRRRRR',
      'RRRR........=......RRRRRRR',
      'RRRRRRRRRRRR=RRRRRRRRRRRRR'],
    budynki: [
      { x: 7, y: 1, w: 5, h: 3, dach: '#5a5048', rodzaj: 'kopalnia', drzwi: [9, 3], do: 'kopalnia' },
      { x: 2, y: 5, w: 4, h: 3, dach: '#e03040', rodzaj: 'centrum', drzwi: [4, 7], do: 'centrum_skalkowo' },
      { x: 15, y: 5, w: 5, h: 3, dach: '#7a6a8a', rodzaj: 'dom', drzwi: [17, 7], do: 'dom_skalkowo', komin: true },
      { x: 14, y: 9, w: 4, h: 3, dach: '#e08030', rodzaj: 'sklep', drzwi: [16, 11], do: 'warzywniak' }],   // 2.13: warzywniak (MARCHEWKA)
    przejscia: [
      { x: 12, y: 15, kier: 'down', do: 'wawoz', tx: 9, ty: 0 },
      { x: 25, y: 8, kier: 'right', do: 'nadmorski', tx: 0, ty: 7 }],
    tabliczki: { '12,9': 'kilof_tablica' },
    npc: [
      { id: 'gornik', x: 11, y: 4, kier: 'down', wyglad: 'gornik', mowi: ['GÓRNIK: Zawał! W kopalni zostało dwóch naszych!', 'Sztygar Kazimierz jest w środku. Mówi, że do odgruzowania trzeba przełączyć DWIE dźwignie NARAZ.', 'Weź kogoś do pomocy… albo sprytnego Kulfona!'], ukryj: 'zawal_usuniety' },
      { id: 'gornik2', x: 11, y: 4, kier: 'down', wyglad: 'gornik', mowi: ['GÓRNIK: Uratowałeś naszych chłopaków! Całe Skałkowo stawia ci lemoniadę!', 'Ta pęknięta skała na wschodzie zasypała drogę nad morze. KILOFEM rozbijesz ją jednym uderzeniem.'], wymaga: 'zawal_usuniety' },
      { id: 'bartek', x: 6, y: 11, kier: 'right', wyglad: 'bartus', mowi: ['BARTEK: Mój tata jest górnikiem. Mówi, że KAMIENNE Kulfony boją się WODY i TRAWY.', 'A LATAJĄCE spadają od kamieni jak muchy!'] }
    ]
  },
  centrum_skalkowo: centrum('KULFOCENTRUM W SKAŁKOWIE'),
  dom_skalkowo: domek('DOM GÓRNIKÓW', [{ id: 'gornikowa', x: 5, y: 2, kier: 'down', wyglad: 'mama', skrypt: 'gornikowa' }], '#d8d0c8'),
  kopalnia: {
    lina: true,
    nazwa: 'KOPALNIA SKAŁKOWO', arena: 'jaskinia', wnetrze: true, muzyka: 'droga', sciany: '#4a4038', podloga: '#6a5a48',
    kafle: [
      '#############',
      '#R_________R#',
      '#R_________R#',
      '#RRRRZZZRRRR#',
      '#R_________R#',
      '#Rv_______vR#',
      '#R_________R#',
      '#R__t______R#',
      '#R_________R#',
      '######E######'],
    wyjscie: [6, 9],
    npc: [
      { id: 'kazimierz', x: 8, y: 7, kier: 'left', wyglad: 'gornik', skrypt: 'lider', lider: 'kazimierz' },
      { id: 'uwieziony1', x: 3, y: 1, kier: 'down', wyglad: 'gornik', mowi: ['GÓRNIK ZBYSZEK: Dziękujemy! Myśleliśmy, że spędzimy tu zimę!'] },
      { id: 'uwieziony2', x: 9, y: 2, kier: 'down', wyglad: 'gornik', mowi: ['GÓRNIK RYSIEK: W ciemności świeciły nam ŚWIETLIKI. Dobre Kulfony!', 'Ludzie z NOWOKULF kopali tu w nocy. Szukali czegoś… „iskry”. Wtedy strop się zawalił.'] }]
  },

  // ================================================================ ROZDZIAŁ 3
  nadmorski: {
    nazwa: 'SZLAK NADMORSKI', brzmienie: 'morze', muzyka: 'droga', niebo: '#a0d8f8', obrzeze: 'R',
    kafle: [
      'RRRRRRRRRRR=RRRRRRRRRRRR=RRRRRRRRR',
      'RR,,,,RRRR.=..RRRR,,,,,R=RR...cRRR',
      'R,,,,,,RRS.=....RR,,,,,,=R......RR',
      'R,,,,,,....=S.........,,=,.......R',
      'R..,,......=..K.........=.,,.....R',
      'R.......f..=..........f.=........R',
      'R..........=............=........R',
      '==================================',
      'pppppppppppppppppppppppppppppppppp',
      'pppp,,,ppppppppppppppp,,,ppppppppp',
      'ppppppppppKpppppppppppppppppppKppp',
      '~~~ppppppp~~~~~ppppppppp~~~~~ppppp',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~'],
    przejscia: [
      { x: 0, y: 7, kier: 'left', do: 'skalkowo', tx: 25, ty: 8 },
      { x: 33, y: 7, kier: 'right', do: 'portowo', tx: 0, ty: 8 },
      { x: 11, y: 0, kier: 'up', do: 'chrumasowa_sciezka', tx: 6, ty: 15 },   // 2.13: odnoga do Legowiska Chrumasów
      // 2.20: ścieżka do upiornego legowiska – niewidoczna, dopóki KAMILEK o niej nie powie
      { x: 24, y: 0, kier: 'up', do: 'upiorne', tx: 8, ty: 13, wymaga: 'kamilek', ukryte: true, bez: ['Gęste krzaki i skały. Tędy nie przejdziesz.'], strzalki: [[24, 6], [24, 3]] }],
    zmiany: [{ bez: 'kamilek', kafle: { '24,0': 'R', '24,1': 'R', '24,2': 'R', '24,3': ',', '24,4': '.', '24,5': '.', '24,6': '.' } }],
    tabliczki: { '12,3': ['SZLAK NADMORSKI', '← SKAŁKOWO        PORTOWO →', 'Nie zostawiaj frytek bez opieki. MEWKI patrzą.'],
      '9,2': ['↑ LEGOWISKO CHRUMASÓW', 'Chrumasy śpią prawie cały dzień. Obudzi je tylko zapach ich ULUBIONEGO JEDZENIA.'] },
    skrzynie: { '30,1': { flaga: 'skrzynia_nadmorski', przedmiot: 'mikstura', ile: 3 } },
    spotkania: { szansa: 0.12, lista: [['mewka', 16, 19, 30], ['piaskus', 16, 19, 25], ['krabek', 16, 18, 20], ['cwirka', 17, 19, 10], ['meduzka', 17, 19, 15]] },
    npc: [
      // 2.13: ogromny śpiący CHRUMAS zatyka odnogę na północ (zapora – walidator wie, że da się go obudzić)
      { id: 'chrumas_spi', x: 11, y: 1, kier: 'down', szablon: 'swinka_spi', paleta: ['#c88a4a', '#f8f0e0', '#f0a0a0'], rozmiar: 3.6, spi: true, zapora: true,
        ukryj: 'chrumas_obudzony', skrypt: 'spiacyChrumas' },
      { id: 'kuba', x: 14, y: 2, kier: 'left', wyglad: 'chlopiec', skrypt: 'kubaChrumas' },
      // 2.14: gniazdo mewek – tu wiatr zanosi pelerynę MILUCHA Franka
      { id: 'gniazdo_mewek', x: 28, y: 1, kier: 'down', szablon: 'gniazdo', paleta: ['#8a6038', '#c09060', '#30a848', '#f8f8f8'], rozmiar: 0.9, skrypt: 'gniazdoMewek', ukryj: 'miluch' },
      { id: 'gniazdo_puste', x: 28, y: 1, kier: 'down', szablon: 'gniazdo_puste', paleta: ['#8a6038', '#c09060', '#30a848', '#f8f8f8'], rozmiar: 0.9, skrypt: 'gniazdoMewek', wymaga: 'miluch' },
      { id: 'mewka_straz1', x: 27, y: 1, kier: 'right', szablon: 'bird', paleta: ['#f0f0f0', '#a0a8b0', '#f8c030'], skrypt: 'mewkaStraz' },
      { id: 'mewka_straz2', x: 29, y: 1, kier: 'left', szablon: 'bird', paleta: ['#f0f0f0', '#a0a8b0', '#f8c030'], skrypt: 'mewkaStraz' },
      { id: 'plazowicz', x: 8, y: 9, kier: 'right', wyglad: 'chlopiec', trener: { imie: 'PLAŻOWICZ TOMEK', wzrok: 4, druzyna: [['piaskus', 17], ['krabek', 17]], kd: 400,
          zaczepka: ['TOMEK: Hej! Zasłaniasz mi słońce! Walka!'], przegrana: ['TOMEK: Dobra, idę się opalać dalej.'] },
        poWalce: ['TOMEK: W Portowie Bosman Ryś robi regaty. Kto go przegoni na wodzie, ten może walczyć o odznakę!'] },
      { id: 'mewiarka', x: 20, y: 4, kier: 'down', wyglad: 'dziewczynka', trener: { imie: 'OBSERWATORKA PTAKÓW ZUZA', wzrok: 3, druzyna: [['mewka', 17], ['cwiron', 18]], kd: 420,
          zaczepka: ['ZUZA: Ciii… obserwuję mewy. Spłoszyłeś je! Walczymy!'], przegrana: ['ZUZA: Twoje Kulfony fruwają po arenie jak mewy!'] },
        poWalce: ['ZUZA: Rybacy widzieli dziwne światła na WYSPIE MGIEŁ. Mewy też tam nie latają…'] },
      { id: 'wedrowiec', x: 27, y: 5, kier: 'left', wyglad: 'dziadek', mowi: ['WĘDROWIEC: Czujesz? Morze! Pierwszy raz widzisz?', 'Za morzem leży WYSPA MGIEŁ. Podobno w jej zatoce pływa wieloryb wielki jak kościół.'] }
    ]
  },
  portowo: {
    nazwa: 'PORTOWO', brzmienie: 'morze', muzyka: 'miasto', niebo: '#a0d8f8',
    kafle: [
      'TTTTTTTTTTTTTTTTT=TTTT~~~~~~~~',
      'T..f....S........=ppp~~~~~~~~~',
      'T.BBBB....BBBBBB.=.pp~~~~~~~~~',
      'T.BBBB....BBBBBB.=.pp~~~~~~~~~',
      'T.BBDB....BBBDBB.=.pp~~~~~~~~~',
      'T...=........=...=.pp~~~~~~~~~',
      'T...=........=...=.pp~~~~~~~~~',
      'T...==========...=.pp~~~~~~~~~',
      '=====================ddddddddd',
      'T.......=..........pp~~~~~~~~~',
      'T..BBBBB=..........pp~~~~~~~~~',
      'T..BBBBB=..,,,,....pp~~~~~~~~~',
      'T..BBDBB=..,,,,....pp~~~~~~~~~',
      'T....=..=..,,,,....pp~~~~~~~~~',
      'T....=..=..........pp~~~~~~~~~',
      'T..f.===========..ppp~~~~~~~~~',
      'T.........f.....ppp~~~~~~~~~~~',
      'TTTTTTTTTTTTTTTTTTT~~~~~~~~~~~'],
    budynki: [
      { x: 2, y: 2, w: 4, h: 3, dach: '#e03040', rodzaj: 'centrum', drzwi: [4, 4], do: 'centrum_portowo' },
      { x: 10, y: 2, w: 6, h: 3, dach: '#2a6a9a', rodzaj: 'przystan', drzwi: [13, 4], do: 'przystan' },
      { x: 3, y: 10, w: 5, h: 3, dach: '#c07030', rodzaj: 'dom', drzwi: [5, 12], do: 'dom_rybaka', komin: true }],
    przejscia: [
      { x: 0, y: 8, kier: 'left', do: 'nadmorski', tx: 33, ty: 7 },
      { x: 17, y: 0, kier: 'up', do: 'szosa', tx: 9, ty: 23, wymaga: 'odznaka_wiatru', bez: ['Szlaban na drodze do HRUBIESZAWY. Strażnik kręci głową:', '„Do metropolii wpuszczamy trenerów z czterema odznakami. Wróć z ODZNAKĄ WIATRU z Wyspy Mgieł!”'] },
      { x: 29, y: 8, kier: 'right', do: 'rejs', tx: 0, ty: 6, wymaga: 'odznaka_fali', bez: ['Kuter „Radzynianka” stoi przy pomoście, ale bez zgody Bosmana Rysia nikt nim nie popłynie.', 'Bosman czeka w PRZYSTANI (budynek z niebieskim dachem).'] }],
    tabliczki: { '8,1': ['PORTOWO – miasto rybaków.', 'PRZYSTAŃ BOSMANA RYSIA – niebieski dach.', '→ POMOST: kuter na WYSPĘ MGIEŁ (tylko z ODZNAKĄ FALI).'] },
    spotkania: { szansa: 0.1, lista: [['mewka', 17, 19, 50], ['krabek', 17, 19, 30], ['piaskus', 17, 19, 20]] },
    npc: [
      { id: 'rybak_portowo', x: 17, y: 9, kier: 'up', wyglad: 'rybak', skrypt: 'rybakPortowo', mowi: ['RYBAK: Kuter „Radzynianka” to najszybsza łódź w Portowie.', 'Bosman Ryś pożycza go tylko tym, którzy pokonają go w regatach i w walce!'] },
      { id: 'mewa_turysta', x: 9, y: 13, kier: 'right', wyglad: 'chlopiec', trener: { imie: 'TURYSTA JUREK', wzrok: 3, druzyna: [['mewka', 18], ['rechotas', 19]], kd: 440,
          zaczepka: ['JUREK: MEWKA ukradła mi frytki! Muszę się na kimś wyżyć! Walka!'], przegrana: ['JUREK: Nie dość, że bez frytek, to jeszcze przegrałem…'] },
        poWalce: ['JUREK: Bosman Ryś walczy KULFONAMI WODNYMI. Przyda się coś TRAWIASTEGO.'] }
    ]
  },
  centrum_portowo: centrum('KULFOCENTRUM W PORTOWIE'),
  dom_rybaka: domek('DOM RYBAKA', [{ id: 'rybaczka', x: 5, y: 2, kier: 'down', wyglad: 'mama', skrypt: 'rybaczka' }], '#d8e8f0'),
  przystan: {
    nazwa: 'PRZYSTAŃ BOSMANA RYSIA', brzmienie: 'morze', wnetrze: true, muzyka: 'centrum', sciany: '#c8d8e8', podloga: '#8a6a48',
    kafle: ['###########', '#r__s_s__r#', '#_________#', '#_t_____t_#', '#_________#', '#P_______P#', '#_________#', '#####E#####'],
    wyjscie: [5, 7],
    npc: [
      { id: 'rys', x: 5, y: 1, kier: 'down', wyglad: 'bosman', skrypt: 'lider', lider: 'rys' },
      { id: 'majtek', x: 3, y: 4, kier: 'right', wyglad: 'chlopiec', trener: { imie: 'MAJTEK OLEK', wzrok: 4, druzyna: [['meduzka', 19], ['krabek', 19]], kd: 450,
          zaczepka: ['OLEK: Ahoj! Do Bosmana tylko przez pokład! Walka!'], przegrana: ['OLEK: Rany, ale fala! Płyń do Bosmana.'] },
        poWalce: ['OLEK: Bosman najpierw zrobi z tobą REGATY. Płyń slalomem między skałami, prosto do boi!'] }]
  },
  regaty: {
    nazwa: 'REGATY W PORTOWIE', muzyka: 'trener', niebo: '#a0d8f8', morze: true, obrzeze: '~', tymczasowa: { mapa: 'przystan', x: 5, y: 2 },
    kafle: morze(30, 11, (x, y) => (x % 10 === 5 && y <= 6) || (x % 10 === 0 && y >= 4), { pola: [[0, 5, 'd'], [1, 5, 'd'], [28, 5, 'b']] })
  },
  rejs: {
    nazwa: 'REJS NA WYSPĘ MGIEŁ', muzyka: 'droga', niebo: '#b0c8d8', morze: true, mgla: [16, 42], obrzeze: '~',
    kafle: morze(34, 13, (x, y) => [[6, 3], [7, 3], [12, 9], [13, 9], [13, 8], [19, 2], [20, 2], [20, 3], [25, 9], [26, 9], [28, 4]].some(([a, b]) => a === x && b === y), { pola: [[0, 6, '~'], [33, 6, '~'], [16, 0, '~']] }),
    przejscia: [
      { x: 0, y: 6, kier: 'left', do: 'portowo', tx: 29, ty: 8 },
      { x: 33, y: 6, kier: 'right', do: 'wyspa', tx: 0, ty: 9 },
      { x: 16, y: 0, kier: 'up', do: 'wyspa_skarbow', tx: 8, ty: 15 }],
    spotkania: { szansa: 0.1, woda: true, lista: [['mewka', 19, 22, 25], ['meduzka', 19, 22, 30], ['krabek', 19, 21, 15], ['mewor', 22, 23, 5], ['fokus', 20, 22, 15], ['mglik', 21, 23, 10]] }
  },

  // ================================================================ ROZDZIAŁ 4
  wyspa: {
    nazwa: 'WYSPA MGIEŁ', brzmienie: 'morze', muzyka: 'droga', niebo: '#c8d0d8', mgla: [12, 28],
    kafle: [
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'T,,,,,TTT....BBB....TTT,,,,,,T',
      'T,,,,,,T.....BBB.....T,,,,,,,T',
      'T,,,,,.......BDB......,,,,,,,T',
      'T,,,..........=........,,,,,.T',
      'T.............=..............T',
      'T..BBBB.......=.....BBBBB....T',
      'T..BBBB.......=.....BBBBB....T',
      'T..BBDB.......=.....BBDBB....T',
      'ddd======================....T',
      'T.......................,,,,,T',
      'T,,,,.......S..........,,,,,,T',
      'T,,,,,,.............pppppp,,,T',
      'T,,,,,,......ppppppppppppppppT',
      'T.....pppppppppSddd~~~~~~~pppT',
      'Tpppppppp~~~~~~~~~~~~~~~~~~ppT',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~'],
    budynki: [
      { x: 13, y: 1, w: 3, h: 3, dach: '#e8e8e8', rodzaj: 'latarnia', drzwi: [14, 3], do: 'latarnia' },
      { x: 3, y: 6, w: 4, h: 3, dach: '#e03040', rodzaj: 'centrum', drzwi: [5, 8], do: 'centrum_wyspa' },
      { x: 20, y: 6, w: 5, h: 3, dach: '#505860', rodzaj: 'stacja', drzwi: [22, 8], do: 'stacja' }],
    przejscia: [{ x: 0, y: 9, kier: 'left', do: 'rejs', tx: 33, ty: 6 }],
    tabliczki: { '15,14': 'zatoka', '12,11': ['WYSPA MGIEŁ', '↑ LATARNIA – Latarniczka Wanda', '↘ ZATOKA WIELORYBÓW'] },
    spotkania: { szansa: 0.12, lista: [['mglik', 21, 24, 30], ['papuzka', 21, 24, 20], ['mewka', 21, 23, 15], ['gacek', 21, 23, 15], ['fokus', 22, 24, 10], ['swietlik', 21, 23, 10]] },
    npc: [
      { id: 'henio', x: 8, y: 10, kier: 'down', wyglad: 'rybak', mowi: ['ROZBITEK HENIO: Ratunku! A nie, już nie ratunku – mieszkam tu od trzech lat.', 'Światła w nocy? To nie latarnia! To ta szara stacja na wschodzie. Odkąd stoi, mgła jest gęstsza.'] },
      { id: 'ewa', x: 17, y: 11, kier: 'left', wyglad: 'dziewczynka', trener: { imie: 'ROZBITKA EWA', wzrok: 4, druzyna: [['papuzka', 23], ['mglik', 23]], kd: 500,
          zaczepka: ['EWA: Nikt tu nie przypływa bez powodu. Sprawdzę, czy jesteś z NOWOKULF!'], przegrana: ['EWA: Nie, ktoś z NOWOKULF nie walczyłby tak uczciwie.'] },
        poWalce: ['EWA: Latarniczka Wanda pilnuje wyspy. Ale z NOWOKULF sama sobie nie poradzi.'] },
      { id: 'straznik', x: 25, y: 9, kier: 'left', wyglad: 'agent', trener: { imie: 'AGENT NOWOKULF', wzrok: 3, druzyna: [['klonek', 22], ['gackor', 23]], kd: 550,
          zaczepka: ['AGENT: Stacja badawcza NOWOKULF! Wstęp tylko dla pracowników!', 'A ty nie wyglądasz na pracownika. Wyglądasz na kłopot!'], przegrana: ['AGENT: Dr Klonowski mówił, że dzieci to największe zagrożenie dla nauki…'] },
        poWalce: ['AGENT: Nasza stacja świeci w morze. Wieloryby myślą, że to inne wieloryby. Sprytne, co?', 'Ups. Znowu za dużo powiedziałem.'] },
      { id: 'wielokulfonos', x: 17, y: 15, kier: 'up', legenda: ['wielokulfonos', 35], wymaga: 'wieloryb_wezwany' }
    ]
  },
  centrum_wyspa: centrum('KULFOCENTRUM NA WYSPIE MGIEŁ'),
  stacja: {
    lina: true,
    nazwa: 'STACJA BADAWCZA NOWOKULF', arena: 'laboratorium', wnetrze: true, muzyka: 'trener', sciany: '#a8b0b8', podloga: '#707880',
    kafle: ['###########', '#rr_v_v_rr#', '#_________#', '#_t_____t_#', '#_________#', '#_________#', '#_________#', '#####E#####'],
    wyjscie: [5, 7],
    npc: [
      { id: 'laborant1', x: 2, y: 4, kier: 'right', wyglad: 'agent', trener: { imie: 'LABORANT NOWOKULF', wzrok: 4, druzyna: [['klonek', 22], ['mglik', 23]], kd: 520,
          zaczepka: ['LABORANT: Intruz! Alarm! Eee… nie, alarm się zepsuł. To walczymy!'], przegrana: ['LABORANT: To nie jest koniec! Doktor Klonowski jest w HRUBIESZAWIE i…', '…i znowu za dużo mówię.'] },
        poWalce: ['LABORANT: Dźwignie z tyłu sterują światłami. NIE RUSZAJ ICH! …A może jednak?'] },
      { id: 'laborantka', x: 8, y: 5, kier: 'left', wyglad: 'agent', trener: { imie: 'LABORANTKA NOWOKULF', wzrok: 4, druzyna: [['klonek', 23], ['meduzka', 23], ['gackor', 24]], kd: 560,
          zaczepka: ['LABORANTKA: „Iskra legend” będzie nasza! Wieloryb już prawie przypłynął!'], przegrana: ['LABORANTKA: Pakujemy się. Wracamy do HRUBIESZAWY! Szybko!'] },
        poWalce: ['LABORANTKA: Myślisz, że wygrałeś? Doktor ma w laboratorium Kulfona, którego nikt nie pokona…'] }]
  },
  latarnia: {
    lina: true,
    nazwa: 'LATARNIA', brzmienie: 'morze', wnetrze: true, muzyka: 'centrum', sciany: '#e8e0d0', podloga: '#a09080',
    kafle: ['#########', '#r__h__r#', '#_______#', '#_t___t_#', '#_______#', '#P_____P#', '#_______#', '####E####'],
    wyjscie: [4, 7],
    npc: [
      { id: 'wanda', x: 4, y: 2, kier: 'down', wyglad: 'wanda', skrypt: 'lider', lider: 'wanda' },
      { id: 'kasia', x: 2, y: 4, kier: 'right', wyglad: 'dziewczynka', trener: { imie: 'ADEPTKA KASIA', wzrok: 4, druzyna: [['mewka', 22], ['cwiron', 23]], kd: 520,
          zaczepka: ['KASIA: Uczę się u Wandy już drugi rok! Pokażę ci, czego mnie nauczyła!'], przegrana: ['KASIA: Wanda mówi, że porażka to też nauka. Ale i tak jest mi smutno.'] },
        poWalce: ['KASIA: Wanda zna PIEŚŃ FAL. Kiedyś wołała nią wieloryba z zatoki…'] }]
  }
};
