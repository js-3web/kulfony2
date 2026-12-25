// =====================================================================
// KULFONY ZARZECZA – nowe typy, ruchy i gatunki z rozdziałów 1–8 i finału.
// Dołączane do src/dane/kulfony.js (Object.assign). Same dane.
//
// Nowe typy (wymyślone dla części 2, proste do zapamiętania):
//   KAMIEŃ – twardy, gasi ogień i strąca latające
//   LÓD    – mrozi trawę, ziemię, latające i smoki
//   MROK   – straszy NORMALNE Kulfony („boją się ciemności”), boi się WRÓŻEK
//   WRÓŻKA – blask, który pokonuje MROK i oswaja SMOKI
//   SMOK   – rzadki i silny, słaby tylko na LÓD, WRÓŻKI i inne SMOKI
// =====================================================================

export const NOWE_TYPY = ['KAMIEŃ', 'LÓD', 'MROK', 'WRÓŻKA', 'SMOK'];

// dopiski do tabeli skuteczności (atakujący → broniący się)
export const NOWA_SKUTECZNOSC = {
  'NORMALNY': { 'KAMIEŃ': 0.5 },
  'OGIEŃ': { 'LÓD': 2, 'KAMIEŃ': 0.5, 'SMOK': 0.5 },
  'WODA': { 'KAMIEŃ': 2, 'SMOK': 0.5 },
  'TRAWA': { 'KAMIEŃ': 2, 'SMOK': 0.5 },
  'LATAJĄCY': { 'KAMIEŃ': 0.5 },
  'ROBAL': { 'MROK': 2, 'WRÓŻKA': 0.5 },
  'ZIEMNY': { 'KAMIEŃ': 2 },
  'KAMIEŃ': { 'OGIEŃ': 2, 'LATAJĄCY': 2, 'LÓD': 2, 'ROBAL': 2, 'ZIEMNY': 0.5 },
  'LÓD': { 'TRAWA': 2, 'ZIEMNY': 2, 'LATAJĄCY': 2, 'SMOK': 2, 'OGIEŃ': 0.5, 'WODA': 0.5, 'LÓD': 0.5 },
  'MROK': { 'NORMALNY': 2, 'MROK': 0.5, 'WRÓŻKA': 0.5 },
  'WRÓŻKA': { 'MROK': 2, 'SMOK': 2, 'OGIEŃ': 0.5 },
  'SMOK': { 'SMOK': 2 }
};

// specjalne: przytul – przeciwnik 1–2 tury nie może się ruszyć (nie dwa razy pod rząd);
// przestrasz – tyle % szans, że trafiony straci odrobinę ATAKU; schowaj – atakuje się pierwszy i do końca tury nic nie rani
// wariat – moc ×2, gdy atakujący ma mniej niż 1/3 PŻ; kryt – częstsze trafienie krytyczne (1 na 4)
export const NOWE_RUCHY = {
  tupniecie: { nazwa: 'TUPNIĘCIE', typ: 'NORMALNY', moc: 65, cel: 100, pp: 20 },
  hiperszarza: { nazwa: 'HIPERSZARŻA', typ: 'NORMALNY', moc: 90, cel: 85, pp: 10 },
  taniec: { nazwa: 'TANIEC ZAPAŁU', typ: 'NORMALNY', moc: 0, cel: 100, pp: 20, efekt: ['atk', 1], naSiebie: true },
  plomien: { nazwa: 'PŁOMIEŃ', typ: 'OGIEŃ', moc: 75, cel: 100, pp: 15 },
  lawa: { nazwa: 'RZEKA LAWY', typ: 'OGIEŃ', moc: 95, cel: 85, pp: 5 },
  fala: { nazwa: 'FALA', typ: 'WODA', moc: 75, cel: 100, pp: 15 },
  tsunami: { nazwa: 'WIELKA FALA', typ: 'WODA', moc: 95, cel: 85, pp: 5 },
  kolce: { nazwa: 'KOLCZASTE PNĄCZA', typ: 'TRAWA', moc: 75, cel: 100, pp: 15 },
  promien: { nazwa: 'SŁONECZNY PROMIEŃ', typ: 'TRAWA', moc: 95, cel: 85, pp: 5 },
  skrzydlo: { nazwa: 'CIOS SKRZYDŁEM', typ: 'LATAJĄCY', moc: 60, cel: 100, pp: 25 },
  nurkowanie: { nazwa: 'NURKOWANIE Z NIEBA', typ: 'LATAJĄCY', moc: 90, cel: 90, pp: 10 },
  roj: { nazwa: 'RÓJ', typ: 'ROBAL', moc: 70, cel: 100, pp: 15 },
  trzesienie: { nazwa: 'TRZĘSIENIE ZIEMI', typ: 'ZIEMNY', moc: 90, cel: 95, pp: 10 },
  kamyk: { nazwa: 'RZUT KAMYKIEM', typ: 'KAMIEŃ', moc: 40, cel: 100, pp: 25 },
  lawina: { nazwa: 'LAWINA KAMIENI', typ: 'KAMIEŃ', moc: 75, cel: 90, pp: 10 },
  szron: { nazwa: 'SZRON', typ: 'LÓD', moc: 40, cel: 100, pp: 25 },
  sopel: { nazwa: 'LODOWY SOPEL', typ: 'LÓD', moc: 65, cel: 100, pp: 15 },
  zamiec: { nazwa: 'ZAMIEĆ', typ: 'LÓD', moc: 90, cel: 85, pp: 5 },
  cien: { nazwa: 'CIEŃ', typ: 'MROK', moc: 40, cel: 100, pp: 25 },
  kasanie: { nazwa: 'KĄSANIE KOSTEK', typ: 'MROK', moc: 55, cel: 100, pp: 20, kryt: 4 },
  szczek: { nazwa: 'GROŹNE SZCZEKNIĘCIE', typ: 'MROK', moc: 0, cel: 100, pp: 20, efekt: ['atk', -1] },
  wariat: { nazwa: 'MAŁY, ALE WARIAT', typ: 'MROK', moc: 50, cel: 100, pp: 10, wariat: true },
  pazurek: { nazwa: 'WILCZY PAZUREK', typ: 'MROK', moc: 70, cel: 95, pp: 15 },
  blask: { nazwa: 'BLASK', typ: 'WRÓŻKA', moc: 40, cel: 100, pp: 25 },
  berek: { nazwa: 'ZABAWA W BERKA', typ: 'WRÓŻKA', moc: 60, cel: 100, pp: 15 },
  przytulas: { nazwa: 'PRZYTULAS', typ: 'WRÓŻKA', moc: 0, cel: 75, pp: 10, przytul: true },
  czar: { nazwa: 'CZAR GWIAZD', typ: 'WRÓŻKA', moc: 85, cel: 90, pp: 10 },
  smoczy: { nazwa: 'SMOCZY PAZUR', typ: 'SMOK', moc: 70, cel: 100, pp: 15 },
  oddech: { nazwa: 'SMOCZY ODDECH', typ: 'SMOK', moc: 95, cel: 90, pp: 5 },
  // 2.20 – świnki z upiornego legowiska
  trykanie: { nazwa: 'TRYKANIE', typ: 'NORMALNY', moc: 65, cel: 100, pp: 15, przestrasz: 20 },
  zamrozenie: { nazwa: 'ZAMROŻENIE', typ: 'LÓD', moc: 0, cel: 100, pp: 10, naSiebie: true, schowaj: true },
  upiorny_pisk: { nazwa: 'UPIORNY PISK', typ: 'MROK', moc: 55, cel: 100, pp: 15 },
  // 2.22 – TYRANOKULFOS i LOGOKULFON mamy Ani (moc poniżej ODDECHU i CZARU GWIAZD – one zostają popisowe)
  ryk_tyrana: { nazwa: 'RYK TYRANA', typ: 'SMOK', moc: 0, cel: 100, pp: 20, efekt: ['atk', -1] },
  miazdzenie: { nazwa: 'MIAŻDŻĄCE SZCZĘKI', typ: 'SMOK', moc: 90, cel: 95, pp: 10 },
  jezyk: { nazwa: 'ZAKRĘCENIE JĘZYKIEM', typ: 'WRÓŻKA', moc: 65, cel: 100, pp: 15 },
  dmuchanie: { nazwa: 'DMUCHANIE', typ: 'LATAJĄCY', moc: 65, cel: 100, pp: 15 },
  masowanie: { nazwa: 'MASOWANIE', typ: 'WRÓŻKA', moc: 0, cel: 100, pp: 15, efekt: ['obr', -1] },
  zabawa: { nazwa: 'ZABAWA', typ: 'WRÓŻKA', moc: 80, cel: 100, pp: 10 },
  // 2.23 – jedyny ruch NERA, pieska babci Joli
  panika: { nazwa: 'STRACH I PANIKA', typ: 'NORMALNY', moc: 0, cel: 100, pp: 40, efekt: ['obr', -1] }
};

const G = (nr, nazwa, typ, baza, pd, lap, szablon, paleta, ucz, opis, ewo) => ({ nr, nazwa, typ, baza, pd, lap, szablon, paleta, ucz, opis, ...(ewo ? { ewo } : {}) });

export const NOWE_GATUNKI = {
  // --- ewolucje Kulfonów z etapu 1 ---
  rechotas: G(13, 'RECHOTAS', 'WODA', [70, 64, 64, 66], 140, 90, 'frog', ['#2f8a7a', '#d0e8c0', '#f8b020'], [[1, 'babelki'], [1, 'szarza'], [8, 'machniecie'], [18, 'strzal'], [26, 'fala']], 'Jego rechot słychać na trzy wsie. Babcia ustawia według niego zegar.'),
  kicajan: G(14, 'KICAJAN', 'NORMALNY', [62, 70, 54, 84], 138, 90, 'bunny', ['#a08060', '#f8f0e0', '#f07090'], [[1, 'szarza'], [1, 'machniecie'], [7, 'drapniecie'], [18, 'tupniecie'], [30, 'hiperszarza']], 'Jednym kicnięciem przeskakuje płot. Dwoma – stodołę.'),
  cwiron: G(15, 'ĆWIRON', 'LATAJĄCY', [60, 66, 56, 86], 136, 90, 'bird', ['#3050a0', '#e8eef8', '#f8a020'], [[1, 'pisk'], [1, 'dziob'], [9, 'szarza'], [18, 'skrzydlo'], [32, 'nurkowanie']], 'Śpiewa tak głośno, że chmury się rozstępują.'),
  ryjowiec: G(16, 'RYJOWIEC', 'ZIEMNY', [70, 80, 66, 50], 140, 90, 'mole', ['#6a4a38', '#f0b0a0', '#f8e8d8'], [[1, 'drapniecie'], [1, 'grudka'], [11, 'wstrzas'], [20, 'tupniecie'], [30, 'trzesienie']], 'Wykopał tunel z Radzyniowa do Zbożyc. Podobno.'),
  // --- rozdział 1: Trzcinowy Szlak, Zbożyce ---
  wazkun: G(17, 'WAŻKUN', 'ROBAL', [46, 52, 40, 72], 60, 190, 'butterfly', ['#60c8d8', '#306898', '#e8f8f8'], [[1, 'ukaszenie'], [1, 'pisk'], [12, 'dziob'], [20, 'pylek'], [28, 'roj']], 'Lata nad trzcinami tak szybko, że widać tylko błysk.'),
  polnik: G(18, 'POLNIK', 'NORMALNY', [40, 50, 36, 66], 50, 220, 'mouse', ['#c8a060', '#f8e0c0', '#f0a0a0'], [[1, 'szarza'], [1, 'pisk'], [8, 'drapniecie'], [15, 'ugryzienie']], 'Polna mysz. Zjada ziarenka z kłosów i nigdy się nie przyznaje.', [20, 'spichrzak']),
  spichrzak: G(19, 'SPICHRZAK', 'NORMALNY', [64, 72, 56, 84], 136, 90, 'mouse', ['#a07840', '#f8e0c0', '#f08080'], [[1, 'szarza'], [1, 'pisk'], [8, 'drapniecie'], [15, 'ugryzienie'], [24, 'tupniecie']], 'Pilnuje spichlerza lepiej niż kot.'),
  sloneczko: G(20, 'SŁONECZKO', 'TRAWA', [48, 48, 50, 44], 58, 190, 'kwiat', ['#f8d030', '#8a5a2a', '#e05050', '#3a9a3a'], [[1, 'szarza'], [1, 'bicz'], [10, 'taniec'], [16, 'liscie']], 'Zawsze odwraca się buzią do słońca. Nawet w walce.', [22, 'slonecznik']),
  slonecznik: G(21, 'SŁONECZNIK', 'TRAWA', [70, 70, 72, 60], 140, 75, 'kwiat', ['#f8b010', '#6a3a1a', '#e03030', '#2a7a2a'], [[1, 'bicz'], [1, 'taniec'], [16, 'liscie'], [22, 'kolce'], [34, 'promien']], 'Jego płatki grzeją jak małe słońce.'),
  mokruch: G(22, 'MOKRUCH', 'WODA', [56, 40, 70, 30], 58, 200, 'snail', ['#80c0a0', '#d0a0d0', '#8060a0'], [[1, 'babelki'], [1, 'hartowanie'], [14, 'strzal']], 'Ślimak z rowów melioracyjnych. Wolny, ale nie do ruszenia.'),
  // --- rozdział 2: Kamienny Wąwóz, Skałkowo ---
  kamyczek: G(23, 'KAMYCZEK', 'KAMIEŃ', [50, 62, 76, 26], 62, 190, 'kamien', ['#a09888', '#605848', '#f0d040'], [[1, 'szarza'], [1, 'hartowanie'], [8, 'kamyk'], [18, 'wstrzas']], 'Leży na ścieżce i udaje zwykły kamień. Lubi, jak ktoś się o niego potknie.', [24, 'glazor']),
  glazor: G(24, 'GŁAZOR', 'KAMIEŃ', [76, 92, 104, 36], 150, 70, 'kamien', ['#787068', '#403830', '#f0a030'], [[1, 'kamyk'], [1, 'hartowanie'], [18, 'wstrzas'], [24, 'lawina'], [36, 'trzesienie']], 'Gdy się toczy z góry, sztygar Kazimierz zamyka kopalnię.'),
  gacek: G(25, 'GACEK', 'MROK', [44, 52, 40, 70], 56, 190, 'nietoperz', ['#6a5a80', '#403050', '#f8f8f8'], [[1, 'pisk'], [1, 'cien'], [10, 'ukaszenie'], [17, 'kasanie']], 'Śpi głową w dół. Śni do góry nogami.', [25, 'gackor']),
  gackor: G(26, 'GACKOR', 'MROK', [66, 74, 60, 96], 142, 80, 'nietoperz', ['#4a3a60', '#201830', '#f8f8f8'], [[1, 'cien'], [1, 'pisk'], [17, 'kasanie'], [25, 'skrzydlo'], [33, 'pazurek']], 'Widzi w zupełnej ciemności i słyszy, jak rośnie trawa.'),
  swietlik: G(27, 'ŚWIETLIK', 'ROBAL', [44, 40, 48, 64], 56, 190, 'butterfly', ['#f8f060', '#a0a030', '#ffffff'], [[1, 'ukaszenie'], [1, 'taniec'], [14, 'pylek'], [24, 'roj']], 'Świeci w kopalni jak latarka. Górnicy go uwielbiają.'),
  // --- rozdział 3: Szlak Nadmorski, Portowo ---
  mewka: G(28, 'MEWKA', 'LATAJĄCY', [44, 50, 40, 66], 56, 200, 'bird', ['#f0f0f0', '#a0a8b0', '#f8c030'], [[1, 'pisk'], [1, 'dziob'], [12, 'babelki'], [20, 'skrzydlo']], 'Kradnie frytki turystom. Przeprasza tylko czasem.', [28, 'mewor']),
  mewor: G(29, 'MEWOR', 'LATAJĄCY', [66, 72, 58, 92], 140, 80, 'bird', ['#ffffff', '#708090', '#f8a020'], [[1, 'dziob'], [1, 'pisk'], [20, 'skrzydlo'], [28, 'fala'], [36, 'nurkowanie']], 'Lata nad falami całymi dniami i nigdy się nie męczy.'),
  krabek: G(30, 'KRABEK', 'WODA', [46, 66, 70, 40], 60, 190, 'krab', ['#e06040', '#f8f0d0', '#f08060'], [[1, 'szarza'], [1, 'hartowanie'], [10, 'babelki'], [18, 'strzal']], 'Chodzi bokiem. Do przodu też umie, ale nie chce.', [28, 'kraboss']),
  kraboss: G(31, 'KRABOSS', 'WODA', [68, 96, 96, 50], 150, 70, 'krab', ['#c03020', '#f8e0c0', '#f8d040'], [[1, 'szarza'], [1, 'hartowanie'], [18, 'strzal'], [28, 'fala'], [38, 'tsunami']], 'Jego szczypce przecinają linę okrętową.'),
  meduzka: G(32, 'MEDUZKA', 'WODA', [50, 46, 56, 58], 60, 190, 'meduza', ['#e0a0f0', '#8060c0', '#ffffff'], [[1, 'babelki'], [1, 'machniecie'], [16, 'strzal'], [26, 'fala']], 'Przezroczysta. Na słońcu mieni się jak tęcza.'),
  piaskus: G(33, 'PIASKUŚ', 'ZIEMNY', [50, 58, 54, 52], 60, 190, 'mole', ['#e0c080', '#f8e0c0', '#ffffff'], [[1, 'drapniecie'], [1, 'grudka'], [14, 'wstrzas'], [26, 'tupniecie']], 'Buduje zamki z piasku. Każdej nocy morze mu je zabiera.'),
  // --- rozdział 4: rejs i Wyspa Mgieł ---
  fokus: G(34, 'FOKUŚ', 'LÓD', [60, 56, 58, 54], 64, 180, 'foka', ['#a0b8c8', '#f0f0f0', '#303030'], [[1, 'szarza'], [1, 'szron'], [18, 'babelki'], [24, 'sopel']], 'Klaszcze płetwami, gdy ktoś go chwali.', [32, 'fokarz']),
  fokarz: G(35, 'FOKARZ', 'LÓD', [86, 76, 80, 70], 150, 70, 'foka', ['#7890a8', '#f0f8ff', '#202020'], [[1, 'szron'], [1, 'szarza'], [24, 'sopel'], [32, 'fala'], [40, 'zamiec']], 'Śpi na krze i płynie, dokąd go poniesie.'),
  mglik: G(36, 'MGLIK', 'MROK', [46, 56, 46, 66], 62, 170, 'duszek', ['#d0d8e0', '#8090a0', '#404860'], [[1, 'cien'], [1, 'pisk'], [18, 'kasanie'], [24, 'szczek']], 'Mieszka w mgle. Gdy mgła odpływa, idzie za nią.', [34, 'mglistrach']),
  mglistrach: G(37, 'MGLISTRACH', 'MROK', [68, 82, 64, 90], 150, 70, 'duszek', ['#a0a8c0', '#505870', '#202030'], [[1, 'cien'], [1, 'szczek'], [24, 'kasanie'], [34, 'pazurek'], [42, 'hiperszarza']], 'Straszy żeglarzy, ale tylko tych, którzy nie myją zębów.'),
  papuzka: G(38, 'PAPUŻKA', 'LATAJĄCY', [50, 56, 46, 76], 66, 170, 'bird', ['#40c040', '#f8e040', '#e03030'], [[1, 'dziob'], [1, 'pisk'], [20, 'skrzydlo'], [30, 'czar']], 'Powtarza wszystko, co usłyszy. Lepiej przy niej nie plotkować.'),
  // --- rozdział 5: Hrubieszawa ---
  golabek: G(39, 'GOŁĄBEK', 'LATAJĄCY', [52, 58, 50, 70], 70, 200, 'bird', ['#9098a8', '#d0d8e0', '#c050a0'], [[1, 'dziob'], [1, 'pisk'], [20, 'skrzydlo'], [30, 'nurkowanie']], 'Zna każdy dach Hrubieszawy. I każdą bułkę na rynku.'),
  szczuros: G(40, 'SZCZUROS', 'MROK', [54, 70, 50, 74], 72, 170, 'mouse', ['#606068', '#a09098', '#e07080'], [[1, 'szarza'], [1, 'cien'], [20, 'kasanie'], [30, 'pazurek']], 'Mieszka w kanałach metropolii. Ma tam własne metro.'),
  puszek: G(41, 'PUSZEK', 'MROK', [60, 96, 52, 110], 170, 45, 'puszek', ['#f8f8f8', '#e8e8e8', '#f08080', '#202028'], [[1, 'szczek'], [1, 'kasanie'], [20, 'wariat'], [30, 'pazurek']], 'Niewielki, biało-czarny „niby pies”. Wygląda niewinnie… dopóki nie zacznie walczyć.'),
  czikulinda: G(42, 'CZIKULINDA', 'WRÓŻKA', [90, 84, 80, 76], 190, 45, 'czikulinda', ['#f8f8f8', '#c0a0e0', '#f040a0'], [[1, 'blask'], [1, 'przytulas'], [30, 'berek'], [36, 'pazurek'], [44, 'czar']], 'Maltańczyk z laboratorium NOWOKULF – trochę jak wilkołak. Atakuje przytulasami i zabawą, nie pozwalając się ruszyć.'),
  klonek: G(43, 'KLONEK', 'NORMALNY', [64, 64, 64, 64], 90, 120, 'kamien', ['#c0d0e0', '#8090a0', '#40e0a0'], [[1, 'szarza'], [1, 'taniec'], [25, 'tupniecie'], [40, 'hiperszarza']], 'Kulfon z kapsuły NOWOKULF. Nie wie, kim jest – więc jest trochę wszystkim.'),
  // --- rozdział 6: Dymne Pustkowia, Wulkanowo ---
  zarzyk: G(44, 'ŻARZYK', 'OGIEŃ', [54, 66, 50, 70], 70, 170, 'jaszczurka', ['#e05020', '#f8c060', '#f8f040'], [[1, 'iskierka'], [1, 'warkniecie'], [26, 'pazur'], [32, 'plomien']], 'Jaszczurka, która grzeje się na gorących kamieniach.', [36, 'zarogad']),
  zarogad: G(45, 'ŻAROGAD', 'OGIEŃ', [76, 92, 70, 88], 160, 60, 'jaszczurka', ['#a02810', '#f8a040', '#fff060'], [[1, 'pazur'], [1, 'warkniecie'], [32, 'plomien'], [36, 'smoczy'], [44, 'lawa']], 'Jego ogon zostawia na ziemi ścieżkę z iskier.'),
  dymek: G(46, 'DYMEK', 'OGIEŃ', [50, 60, 50, 80], 70, 170, 'duszek', ['#808080', '#505050', '#f08030'], [[1, 'iskierka'], [1, 'cien'], [28, 'pazur'], [36, 'plomien']], 'Unosi się nad gejzerami. Pachnie ogniskiem.'),
  lawosz: G(47, 'LAWOSZ', 'KAMIEŃ', [74, 88, 96, 40], 150, 70, 'kamien', ['#503028', '#201010', '#f86020'], [[1, 'kamyk'], [1, 'iskierka'], [30, 'lawina'], [40, 'lawa']], 'Zastygła lawa, która się obudziła. W środku wciąż jest gorący.'),
  // --- rozdział 7: Mroźna Przełęcz, Mroźnica ---
  pingwirek: G(48, 'PINGWIREK', 'LÓD', [56, 60, 56, 58], 72, 170, 'pingwin', ['#283040', '#f8f8f8', '#f89020'], [[1, 'szron'], [1, 'pisk'], [30, 'sopel'], [36, 'babelki']], 'Zjeżdża na brzuchu z każdej górki. Nawet z dachu.', [38, 'pingwinor']),
  pingwinor: G(49, 'PINGWINOR', 'LÓD', [82, 86, 82, 76], 160, 60, 'pingwin', ['#182030', '#f0f8ff', '#f8b030'], [[1, 'szron'], [1, 'sopel'], [38, 'fala'], [44, 'zamiec']], 'Cesarz lodowych zboczy. Nosi się dumnie.'),
  sniezak: G(50, 'ŚNIEŻAK', 'LÓD', [58, 64, 56, 84], 74, 170, 'bunny', ['#f0f8ff', '#ffffff', '#80c0f0'], [[1, 'szron'], [1, 'machniecie'], [30, 'sopel'], [40, 'tupniecie']], 'Biały zając – na śniegu widać tylko jego niebieskie oczy.'),
  sopelek: G(51, 'SOPELEK', 'LÓD', [60, 70, 90, 40], 78, 150, 'kamien', ['#c0e8f8', '#80a8c8', '#ffffff'], [[1, 'szron'], [1, 'hartowanie'], [34, 'sopel'], [42, 'lawina']], 'Zwisa z dachów Mroźnicy. Kapie tylko w niedziele.'),
  // --- rozdział 8: Orle Szczyty, Gniazdowo ---
  koziorek: G(52, 'KOZIOREK', 'KAMIEŃ', [62, 74, 70, 66], 80, 150, 'koziol', ['#f0e8d8', '#c0b0a0', '#a08060'], [[1, 'szarza'], [1, 'kamyk'], [36, 'tupniecie'], [40, 'lawina']], 'Skacze po skałach, gdzie nawet orły się boją.', [42, 'kozioron']),
  kozioron: G(53, 'KOZIORON', 'KAMIEŃ', [86, 100, 90, 76], 170, 55, 'koziol', ['#d8d0c0', '#908070', '#605040'], [[1, 'kamyk'], [1, 'tupniecie'], [40, 'lawina'], [46, 'trzesienie']], 'Jego rogi są twardsze niż granit.'),
  sokolik: G(54, 'SOKOLIK', 'LATAJĄCY', [60, 76, 56, 100], 84, 140, 'bird', ['#806040', '#f0e0c0', '#f8c020'], [[1, 'dziob'], [1, 'skrzydlo'], [38, 'nurkowanie'], [44, 'hiperszarza']], 'Spada z nieba szybciej niż kamień.'),
  elfik: G(55, 'ELFIK', 'WRÓŻKA', [54, 56, 56, 70], 80, 150, 'elf', ['#f8d8c0', '#c0f0ff', '#f080c0'], [[1, 'blask'], [1, 'pisk'], [36, 'berek'], [42, 'czar']], 'Mieszka w kwiatach na szczytach. Śmieje się jak dzwoneczek.', [40, 'elfira']),
  elfira: G(56, 'ELFIRA', 'WRÓŻKA', [80, 80, 84, 92], 170, 55, 'elf', ['#f8e0d0', '#e0c0ff', '#f040a0'], [[1, 'blask'], [1, 'berek'], [42, 'czar'], [48, 'taniec']], 'Jej skrzydła rozświetlają noc na Orlich Szczytach.'),
  // --- legendy ---
  wielokulfonos: G(57, 'WIELOKULFONOS', 'WODA', [110, 96, 104, 84], 260, 3, 'wieloryb', ['#2850a0', '#a8c8f0', '#80e0ff'], [[1, 'fala'], [1, 'babelki'], [35, 'tsunami'], [45, 'hartowanie']], 'Legendarny wieloryb z Zatoki Wielorybów. Jego fontanna ma kształt korony.'),
  drakokulfon: G(58, 'DRAKOKULFON', 'SMOK', [100, 118, 96, 96], 280, 3, 'smok', ['#d03020', '#f8a020', '#f8e060'], [[1, 'smoczy'], [1, 'plomien'], [42, 'oddech'], [50, 'lawa']], 'Legendarny smok z Kaldery. Skrzydła ma jak żarzące się węgle.'),
  mamutonis: G(59, 'MAMUTONIS', 'LÓD', [120, 110, 112, 62], 280, 3, 'mamut', ['#8a6040', '#f0f8ff', '#e8e0d0', '#5a3a20'], [[1, 'sopel'], [1, 'tupniecie'], [45, 'zamiec'], [52, 'trzesienie']], 'Legendarny mamut z Lodowej Jaskini Praczasu. Spał tam od zawsze.'),
  orros: G(60, 'ORROS', 'LATAJĄCY', [104, 112, 96, 116], 300, 3, 'orzel', ['#8a5a2a', '#f8f8f8', '#f8c020'], [[1, 'nurkowanie'], [1, 'skrzydlo'], [50, 'hiperszarza'], [55, 'czar']], 'Legendarny orzeł z Orlego Gniazda. Rozpiętość skrzydeł – na całe niebo.'),
  // --- trzecie formy starterów (poziom 36) ---
  zarogrom: G(61, 'ŻAROGROM', 'OGIEŃ', [80, 96, 76, 96], 230, 45, 'zarus', ['#901808', '#f8b060', '#ffffff'], [[1, 'pazur'], [1, 'ugryzienie'], [36, 'plomien'], [46, 'lawa']], 'Wielki ognisty pies. Gdy szczeknie, gasną wszystkie świeczki w okolicy.'),
  wydrokrol: G(62, 'WYDROKRÓL', 'WODA', [82, 84, 96, 82], 230, 45, 'wydrus', ['#103880', '#a0d0ff', '#f8e040'], [[1, 'strzal'], [1, 'machniecie'], [36, 'fala'], [46, 'tsunami']], 'Król rzek i jezior. Nosi kropelkę jak koronę.'),
  mchodab: G(63, 'MCHODĄB', 'TRAWA', [96, 90, 88, 66], 230, 45, 'mchus', ['#2a5a25', '#a08860', '#58b030'], [[1, 'liscie'], [1, 'ugryzienie'], [36, 'kolce'], [46, 'promien']], 'Na jego grzbiecie rośnie mały dąb. Ptaki zakładają tam gniazda.')
};

// ewolucje dopisane do Kulfonów z etapu 1
export const NOWE_EWOLUCJE = {
  rechotek: [18, 'rechotas'], kicajek: [18, 'kicajan'], cwirka: [18, 'cwiron'], ryjek: [20, 'ryjowiec'],
  zarowiec: [36, 'zarogrom'], wydrowiec: [36, 'wydrokrol'], mcholas: [36, 'mchodab']
};
// nowe ruchy dla starych Kulfonów (żeby rosły razem z graczem)
export const NOWE_NAUKI = {
  zarus: [[20, 'plomien']], zarowiec: [[20, 'plomien'], [30, 'taniec']],
  wydrus: [[20, 'fala']], wydrowiec: [[20, 'fala'], [30, 'hartowanie']],
  mchus: [[20, 'kolce']], mcholas: [[20, 'kolce'], [30, 'taniec']],
  motylica: [[22, 'roj'], [30, 'czar']]
};

export const NOWE_PRZEDMIOTY = {
  superkula: { nazwa: 'SUPERKULA', biernik: 'SUPERKULĘ', cena: 600, opis: 'Łapie dwa razy łatwiej niż KULFOKULA.', lapie: 2, od: 'odznaka_metropolii' },
  supermikstura: { nazwa: 'SUPERMIKSTURA', cena: 700, opis: 'Leczy 60 PŻ jednego Kulfona.', leczy: 60, od: 'odznaka_kamienia' },
  // 2.15.2 – pod koniec gry Kulfon ma ok. 150 PŻ, a SUPERMIKSTURA leczy 60: MEGAMIKSTURA leczy do pełna
  megamikstura: { nazwa: 'MEGAMIKSTURA', cena: 1500, opis: 'Leczy jednego Kulfona do pełna.', leczy: 9999, od: 'odznaka_ognia' },
  ozywiacz: { nazwa: 'OŻYWIACZ', cena: 1500, opis: 'Budzi zemdlonego Kulfona (połowa PŻ).', ozywia: 0.5, od: 'odznaka_fali' },
  // 2.13 – przysmak Chrumasów; sprzedaje go tylko warzywniak w Skałkowie
  marchewka: { nazwa: 'MARCHEWKA', biernik: 'MARCHEWKĘ', cena: 50, opis: 'Chrupiąca marchew z warzywniaka. Podobno ktoś za nią przepada…', przysmak: true, tylkoWarzywniak: true },
  // 2.14 – od rybaka z Portowa; mewki oddadzą za nią pelerynę MILUCHA
  ryba: { nazwa: 'ŚWIEŻA RYBA', biernik: 'ŚWIEŻĄ RYBĘ', cena: 0, opis: 'Pachnie morzem na kilometr. Mewki by za nią oszalały!', przysmak: true },
  zlotakula: { nazwa: 'ZŁOTA KULA', biernik: 'ZŁOTĄ KULĘ', cena: 0, opis: 'Nagroda profesora. Łapie każdego dzikiego Kulfona za pierwszym razem.', lapie: 255 },
  // 2.23 – od babci Joli. jedyna: w plecaku może być najwyżej jedna (stan.js), a przed rzutem gra pyta, czy na pewno (walka.js)
  starozytna: { nazwa: 'STAROŻYTNA KULFOKULA', biernik: 'STAROŻYTNĄ KULFOKULĘ', cena: 0, opis: 'Rodzinna pamiątka od babci Joli. Łapie KAŻDEGO dzikiego Kulfona. Jest tylko jedna!', lapie: 255, jedyna: true }
};
