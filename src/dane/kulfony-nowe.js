// =====================================================================
// NOWE KULFONY (wersja 2.12) – 50 gatunków dopisanych do KULFODEKSU.
// Ta sama struktura co reszta: 5 linii z trzema formami, 13 linii z dwiema
// formami i 9 Kulfonów bez ewolucji. Rozrzucone po całym Zarzeczu – każda
// mapa z dzikimi Kulfonami dostała 2–6 nowych (patrz NOWE_SPOTKANIA niżej).
//
// Siła (suma statystyk) rośnie z krainą, tak jak u starych Kulfonów:
//   forma 1: ok. 180–250, forma 2: ok. 255–320, forma 3: ok. 335–400.
// Wygląd: szablony w src/dane/szablony.js (część własnych, część z części 1
// w nowych kolorach). Formy 2 i 3 dostają ozdoby i są większe (kulfony.js).
// =====================================================================

const G = (nr, nazwa, typ, baza, pd, lap, szablon, paleta, ucz, opis, ewo) => ({ nr, nazwa, typ, baza, pd, lap, szablon, paleta, ucz, opis, ...(ewo ? { ewo } : {}) });

export const NOWE_GATUNKI_212 = {
  // ---- linie z trzema formami ----
  bzyczek: G(64, 'BZYCZEK', 'ROBAL', [40, 45, 38, 60], 50, 230, 'pszczola', ['#f8d030', '#302018', '#f8f8f8'], [[1, 'ukaszenie'], [1, 'pisk'], [6, 'szarza'], [10, 'pylek']], 'Malutka pszczółka. Zbiera nektar z koniczyny przy drodze do Radzyniowa.', [14, 'trzmielot']),
  trzmielot: G(65, 'TRZMIELOT', 'ROBAL', [58, 64, 54, 80], 120, 120, 'pszczola', ['#f0b020', '#201010', '#ffffff'], [[1, 'ukaszenie'], [1, 'pylek'], [14, 'dziob'], [20, 'roj'], [26, 'skrzydlo']], 'Bzyczy tak basowo, że drżą szyby w oknach.', [32, 'ulowiec']),
  ulowiec: G(66, 'ULOWIEC', 'ROBAL', [78, 84, 76, 98], 210, 45, 'pszczola', ['#e09010', '#180808', '#fff8c0'], [[1, 'pylek'], [1, 'roj'], [32, 'czar'], [40, 'nurkowanie']], 'Królowa całego ula. Gdy zabrzęczy, przylatuje tysiąc pszczół.'),
  grzybek: G(67, 'GRZYBEK', 'TRAWA', [46, 44, 52, 36], 52, 220, 'grzyb', ['#e04030', '#f0e0c0', '#ffffff'], [[1, 'bicz'], [1, 'hartowanie'], [8, 'szarza'], [12, 'liscie']], 'Wyrasta po deszczu. Nie wolno go jeść – on też tego nie lubi.', [18, 'muchomorek']),
  muchomorek: G(68, 'MUCHOMOREK', 'TRAWA', [64, 62, 74, 54], 125, 120, 'grzyb', ['#c02020', '#f8f0d8', '#ffffff'], [[1, 'bicz'], [1, 'liscie'], [18, 'pylek'], [24, 'kolce']], 'Ma czerwony kapelusz w białe kropki. Wszyscy wiedzą, że lepiej go nie zaczepiać.', [36, 'borogrzyb']),
  borogrzyb: G(69, 'BOROGRZYB', 'TRAWA', [86, 82, 96, 70], 215, 45, 'grzyb', ['#7a4a20', '#f0d8a0', '#f8e8c0'], [[1, 'liscie'], [1, 'kolce'], [36, 'trzesienie'], [44, 'promien']], 'Król lasu. Pod jego kapeluszem w czasie burzy chowa się cała wieś.'),
  zolwik: G(70, 'ŻÓŁWIK', 'WODA', [50, 44, 60, 34], 55, 210, 'zolw', ['#80c060', '#4a7a3a', '#f8f8f8'], [[1, 'babelki'], [1, 'hartowanie'], [12, 'szarza'], [18, 'strzal']], 'Wychodzi na plażę, żeby się wygrzać. Wraca do morza, gdy ktoś za głośno krzyczy.', [24, 'skorupiak']),
  skorupiak: G(71, 'SKORUPIAK', 'WODA', [68, 62, 84, 48], 130, 110, 'zolw', ['#50a050', '#2a5a2a', '#f8f8f8'], [[1, 'strzal'], [1, 'hartowanie'], [24, 'kamyk'], [30, 'fala']], 'Jego skorupa wytrzyma nawet uderzenie kotwicy.', [40, 'zolwiogrod']),
  zolwiogrod: G(72, 'ŻÓŁWIOGRÓD', 'WODA', [92, 80, 108, 60], 220, 45, 'zolw', ['#308040', '#5a3a1a', '#f8e060'], [[1, 'fala'], [1, 'hartowanie'], [40, 'lawina'], [46, 'tsunami']], 'Na jego skorupie rośnie mały ogródek z rzodkiewkami.'),
  kociak: G(73, 'KOCIAK', 'NORMALNY', [44, 50, 40, 66], 65, 200, 'kot', ['#f0a040', '#f8e8d0', '#f8f8f8'], [[1, 'drapniecie'], [1, 'pisk'], [20, 'ugryzienie'], [26, 'kasanie']], 'Śpi na ciepłych maskach samochodów w Hrubieszawie.', [30, 'kocur']),
  kocur: G(74, 'KOCUR', 'NORMALNY', [64, 72, 56, 90], 140, 100, 'kot', ['#a06030', '#f0d8b8', '#f8f8f8'], [[1, 'drapniecie'], [1, 'ugryzienie'], [30, 'kasanie'], [34, 'tupniecie']], 'Rządzi wszystkimi podwórkami w mieście. Psy schodzą mu z drogi.', [42, 'tygrokot']),
  tygrokot: G(75, 'TYGROKOT', 'NORMALNY', [84, 94, 72, 110], 225, 45, 'kot', ['#f08020', '#f8f0e0', '#202020'], [[1, 'ugryzienie'], [1, 'kasanie'], [42, 'hiperszarza'], [48, 'pazurek']], 'Pręgowany jak tygrys. Mruczy tak, że trzęsie się podłoga.'),
  smoczatko: G(76, 'SMOCZĄTKO', 'SMOK', [52, 60, 50, 58], 90, 45, 'smoczek', ['#60a0e0', '#f0e0a0', '#f8f8f8'], [[1, 'szarza'], [1, 'warkniecie'], [30, 'iskierka'], [34, 'smoczy']], 'Wykluło się w cieple Kaldery. Kicha iskierkami.', [40, 'smokun']),
  smokun: G(77, 'SMOKUN', 'SMOK', [72, 84, 70, 80], 180, 30, 'smoczek', ['#3070c0', '#f0d080', '#fff0c0'], [[1, 'smoczy'], [1, 'szarza'], [40, 'plomien'], [44, 'skrzydlo']], 'Uczy się latać nad Orlimi Szczytami. Jeszcze czasem spada w zaspy.', [50, 'smokowladca']),
  smokowladca: G(78, 'SMOKOWŁADCA', 'SMOK', [96, 108, 92, 100], 270, 15, 'smoczek', ['#2050a0', '#f8c040', '#fff8d0'], [[1, 'smoczy'], [1, 'plomien'], [50, 'oddech'], [54, 'nurkowanie']], 'Najpotężniejszy z niebieskich smoków. Wychować go potrafią tylko najwytrwalsi trenerzy.'),
  // ---- linie z dwiema formami ----
  jezyk: G(79, 'JEŻYK', 'ZIEMNY', [44, 52, 58, 40], 55, 210, 'jez', ['#c09870', '#604030', '#f8f8f8'], [[1, 'szarza'], [1, 'hartowanie'], [5, 'grudka'], [12, 'ugryzienie'], [18, 'wstrzas']], 'Zwija się w kolczastą kulkę i turla z górki.', [22, 'jezozaur']),
  jezozaur: G(80, 'JEŻOZAUR', 'ZIEMNY', [64, 74, 84, 58], 135, 100, 'jez', ['#a07850', '#403020', '#f8f8f8'], [[1, 'grudka'], [1, 'hartowanie'], [22, 'wstrzas'], [30, 'kamyk'], [40, 'trzesienie']], 'Jego kolce są twarde jak gwoździe. Nikt go nie przytula.'),
  kaczuszka: G(81, 'KACZUSZKA', 'WODA', [46, 44, 44, 56], 56, 220, 'bird', ['#f8e040', '#f8f8f8', '#f89020'], [[1, 'babelki'], [1, 'pisk'], [10, 'dziob'], [16, 'strzal']], 'Pływa po rowach przy Trzcinowym Szlaku. Kwacze na każdego, kto przechodzi.', [20, 'kaczor']),
  kaczor: G(82, 'KACZOR', 'WODA', [66, 64, 62, 78], 130, 110, 'bird', ['#3a8a4a', '#f0f0e8', '#f8a020'], [[1, 'babelki'], [1, 'dziob'], [20, 'strzal'], [26, 'skrzydlo'], [34, 'fala']], 'Ma zieloną głowę i bardzo ważną minę.'),
  kropka: G(83, 'KROPKA', 'ROBAL', [42, 46, 56, 48], 54, 220, 'biedronka', ['#e03030', '#202020', '#f8f8f8'], [[1, 'ukaszenie'], [1, 'hartowanie'], [10, 'pylek'], [16, 'szarza']], 'Biedronka ze Zbożyc. Liczy swoje kropki i zawsze wychodzi jej inaczej.', [20, 'kropkowiec']),
  kropkowiec: G(84, 'KROPKOWIEC', 'ROBAL', [60, 64, 80, 68], 128, 110, 'biedronka', ['#c01818', '#101010', '#fff8f0'], [[1, 'ukaszenie'], [1, 'pylek'], [20, 'blask'], [28, 'roj']], 'Gdy rozłoży skrzydła, wygląda jak latająca truskawka.'),
  krysztalek: G(85, 'KRYSZTAŁEK', 'KAMIEŃ', [48, 50, 70, 32], 60, 190, 'krysztal', ['#a0e0f0', '#6080a0', '#ffffff'], [[1, 'kamyk'], [1, 'hartowanie'], [13, 'blask'], [18, 'szron']], 'Rośnie w ścianach Kamiennego Wąwozu. Świeci, gdy się cieszy.', [28, 'krysztalor']),
  krysztalor: G(86, 'KRYSZTAŁOR', 'KAMIEŃ', [66, 70, 98, 46], 140, 90, 'krysztal', ['#c080f0', '#604090', '#ffffff'], [[1, 'kamyk'], [1, 'blask'], [28, 'lawina'], [36, 'czar']], 'Fioletowy jak ametyst. Górnicy mówią, że przynosi szczęście.'),
  osmiorniczka: G(87, 'OŚMIORNICZKA', 'WODA', [48, 54, 50, 52], 62, 190, 'osmiornica', ['#f07090', '#c04060', '#f8f8f8'], [[1, 'babelki'], [1, 'machniecie'], [16, 'strzal'], [22, 'cien']], 'Ma osiem rączek i każdą chce się przywitać.', [30, 'osmiornis']),
  osmiornis: G(88, 'OŚMIORNIS', 'WODA', [68, 76, 68, 74], 142, 90, 'osmiornica', ['#b03060', '#802040', '#f8f8f8'], [[1, 'strzal'], [1, 'cien'], [30, 'fala'], [38, 'tsunami']], 'Wypuszcza chmurę atramentu i znika jak cień.'),
  sowka: G(89, 'SÓWKA', 'LATAJĄCY', [50, 48, 52, 58], 64, 180, 'sowa', ['#a08060', '#f0e0c0', '#f8b020'], [[1, 'dziob'], [1, 'pisk'], [20, 'cien'], [24, 'skrzydlo']], 'Na Wyspie Mgieł widzi najdalej ze wszystkich Kulfonów.', [30, 'puszczyk']),
  puszczyk: G(90, 'PUSZCZYK', 'LATAJĄCY', [70, 68, 70, 80], 145, 90, 'sowa', ['#706050', '#d8c8a8', '#f8d020'], [[1, 'dziob'], [1, 'cien'], [30, 'skrzydlo'], [38, 'nurkowanie']], 'Lata tak cicho, że nawet mysz go nie usłyszy.'),
  szop: G(91, 'SZOP', 'MROK', [52, 58, 50, 64], 70, 180, 'szop', ['#9a9aa0', '#303038', '#f8f8f8'], [[1, 'drapniecie'], [1, 'cien'], [22, 'kasanie'], [27, 'szczek']], 'Nocą przeszukuje śmietniki Hrubieszawy. Nosi maskę jak złodziejaszek.', [32, 'szopirat']),
  szopirat: G(92, 'SZOPIRAT', 'MROK', [72, 80, 68, 86], 150, 80, 'szop', ['#707078', '#181820', '#f8f8f8'], [[1, 'cien'], [1, 'kasanie'], [32, 'pazurek'], [40, 'wariat']], 'Szef bandy szopów. Mówią, że ukradł policjantowi czapkę.'),
  rudka: G(93, 'RUDKA', 'NORMALNY', [46, 52, 44, 70], 66, 190, 'squirrel', ['#d06020', '#f8e0c0', '#f8f8f8'], [[1, 'drapniecie'], [1, 'pisk'], [22, 'ugryzienie'], [26, 'bicz']], 'Wiewiórka z parku miejskiego. Chowa orzechy i potem zapomina, gdzie.', [30, 'rudziej']),
  rudziej: G(94, 'RUDZIEJ', 'NORMALNY', [66, 72, 60, 94], 145, 90, 'squirrel', ['#a04010', '#f0d0a0', '#f8f8f8'], [[1, 'ugryzienie'], [1, 'bicz'], [30, 'tupniecie'], [38, 'hiperszarza']], 'Skacze z drzewa na drzewo przez cały park, nie dotykając ziemi.'),
  zarozuk: G(95, 'ŻAROŻUK', 'OGIEŃ', [54, 62, 60, 48], 75, 170, 'zuk', ['#e05020', '#302020', '#f8f8f8'], [[1, 'iskierka'], [1, 'ukaszenie'], [31, 'pazur'], [34, 'pylek']], 'Chrząszcz, który kąpie się w gorącym popiele.', [38, 'wulkanozuk']),
  wulkanozuk: G(96, 'WULKANOŻUK', 'OGIEŃ', [74, 86, 84, 64], 160, 70, 'zuk', ['#a02810', '#1a1010', '#f8f060'], [[1, 'pazur'], [1, 'ukaszenie'], [38, 'plomien'], [44, 'lawa']], 'Jego pancerz świeci jak rozżarzony węgiel.'),
  burysiek: G(97, 'BURYSIEK', 'ZIEMNY', [60, 64, 56, 52], 75, 170, 'olddog', ['#807068', '#504038', '#f8f8f8'], [[1, 'grudka'], [1, 'warkniecie'], [32, 'wstrzas'], [35, 'ugryzienie']], 'Pies z Dymnych Pustkowi. Cały szary od popiołu.', [38, 'burywilk']),
  burywilk: G(98, 'BURYWILK', 'ZIEMNY', [80, 88, 74, 72], 160, 70, 'olddog', ['#605048', '#302820', '#f8f8f8'], [[1, 'wstrzas'], [1, 'ugryzienie'], [38, 'kasanie'], [44, 'trzesienie']], 'Wyje do księżyca na zboczu wulkanu.'),
  szronek: G(99, 'SZRONEK', 'LÓD', [54, 58, 50, 72], 80, 160, 'lis', ['#e8f0f8', '#a0c0e0', '#f8f8f8'], [[1, 'szron'], [1, 'drapniecie'], [37, 'sopel'], [39, 'ugryzienie']], 'Biały lisek z Mroźnej Przełęczy. Zostawia ślady jak płatki śniegu.', [42, 'szronolis']),
  szronolis: G(100, 'SZRONOLIS', 'LÓD', [74, 80, 68, 96], 165, 70, 'lis', ['#c8e0f8', '#6090c0', '#ffffff'], [[1, 'szron'], [1, 'sopel'], [42, 'kasanie'], [46, 'zamiec']], 'Gdy macha ogonem, zaczyna padać śnieg.'),
  platek: G(101, 'PŁATEK', 'WRÓŻKA', [52, 46, 58, 66], 80, 160, 'platek', ['#c0e8ff', '#80b0e0', '#ffffff'], [[1, 'blask'], [1, 'szron'], [38, 'berek'], [40, 'sopel']], 'Płatek śniegu, który się nie topi. Tańczy w zamieci.', [43, 'sniezynka']),
  sniezynka: G(102, 'ŚNIEŻYNKA', 'WRÓŻKA', [72, 66, 80, 90], 165, 70, 'platek', ['#e0f0ff', '#a0a0f0', '#fff0ff'], [[1, 'blask'], [1, 'berek'], [43, 'czar'], [47, 'zamiec']], 'Królowa zimowych nocy. Jej blask widać aż z Gniazdowa.'),
  swistak: G(103, 'ŚWISTAK', 'NORMALNY', [60, 58, 56, 60], 85, 160, 'mole', ['#b08850', '#f0d8b0', '#f8f8f8'], [[1, 'szarza'], [1, 'pisk'], [42, 'tupniecie'], [44, 'kamyk']], 'Gwiżdże, gdy widzi orła. Wszyscy w górach wtedy się chowają.', [46, 'swistor']),
  swistor: G(104, 'ŚWISTOR', 'NORMALNY', [84, 80, 76, 82], 170, 70, 'mole', ['#906838', '#e0c090', '#f8f8f8'], [[1, 'tupniecie'], [1, 'pisk'], [46, 'lawina'], [50, 'hiperszarza']], 'Wykopał w Orlich Szczytach tunel na drugą stronę góry.'),
  // ---- bez ewolucji ----
  mrowek: G(105, 'MRÓWEK', 'ROBAL', [40, 56, 50, 58], 58, 200, 'mrowka', ['#a03020', '#401010', '#f8f8f8'], [[1, 'ukaszenie'], [1, 'hartowanie'], [6, 'grudka'], [10, 'pylek']], 'Mały, ale silny – podnosi listek dziesięć razy większy od siebie.'),
  trzcinek: G(106, 'TRZCINEK', 'TRAWA', [50, 50, 56, 54], 62, 190, 'trzcina', ['#5aa040', '#6a4020', '#f8f8f8'], [[1, 'bicz'], [1, 'machniecie'], [10, 'liscie'], [16, 'babelki']], 'Udaje pałkę wodną. Szumi razem z trzcinami.'),
  skalniak: G(107, 'SKALNIAK', 'KAMIEŃ', [56, 52, 80, 22], 62, 190, 'snail', ['#909090', '#a08070', '#606060'], [[1, 'kamyk'], [1, 'hartowanie'], [14, 'wstrzas'], [20, 'lawina']], 'Ślimak z kamienną skorupą. Przesuwa się o metr na godzinę.'),
  rafka: G(108, 'RAFKA', 'WRÓŻKA', [54, 50, 58, 62], 70, 170, 'meduza', ['#f890a0', '#f0c0d0', '#ffffff'], [[1, 'blask'], [1, 'babelki'], [18, 'berek'], [26, 'strzal']], 'Mieszka w koralowcach przy Portowie. Śpiewa rybkom kołysanki.'),
  cmik: G(109, 'ĆMIK', 'ROBAL', [50, 52, 48, 74], 70, 170, 'butterfly', ['#a09070', '#605040', '#f0e0a0'], [[1, 'ukaszenie'], [1, 'pylek'], [22, 'cien'], [28, 'roj']], 'Ćma z Wyspy Mgieł. Leci do każdej latarki.'),
  zebatek: G(110, 'ZĘBATEK', 'NORMALNY', [62, 62, 70, 50], 75, 160, 'trybik', ['#a0a0a8', '#606068', '#f8d040'], [[1, 'szarza'], [1, 'hartowanie'], [27, 'kamyk'], [30, 'tupniecie']], 'Uciekł z maszyny w Dzielnicy Fabrycznej. Kręci się i stuka.'),
  gejzernik: G(111, 'GEJZERNIK', 'WODA', [66, 66, 62, 58], 80, 150, 'duszek', ['#80d0f0', '#4090c0', '#ffffff'], [[1, 'strzal'], [1, 'babelki'], [33, 'fala'], [36, 'iskierka']], 'Wyskakuje z gorących źródeł Wulkanowa w chmurze pary.'),
  balwanek: G(112, 'BAŁWANEK', 'LÓD', [70, 60, 70, 48], 80, 150, 'balwan', ['#f8f8ff', '#303040', '#202020', '#f08020'], [[1, 'szron'], [1, 'hartowanie'], [38, 'sopel'], [42, 'lawina']], 'Ożył, gdy dzieci z Mroźnicy dały mu marchewkowy nos.'),
  wichrzyk: G(113, 'WICHRZYK', 'LATAJĄCY', [62, 70, 58, 100], 90, 120, 'duszek', ['#e0f0ff', '#a0c0e0', '#ffffff'], [[1, 'skrzydlo'], [1, 'pisk'], [43, 'nurkowanie'], [47, 'czar']], 'Mały wiatr, który się zgubił. Gwiżdże między szczytami.'),
  // 2.13 – żyje tylko w Legowisku Chrumasów. Bez MARCHEWKI ucieka z walki (walka.js).
  chrumas: { przysmak: 'marchewka', ...G(114, 'CHRUMAS', 'NORMALNY', [82, 50, 62, 28], 70, 120, 'swinka', ['#c88a4a', '#f8f0e0', '#f0a0a0'], [[1, 'szarza'], [1, 'pisk'], [18, 'hartowanie'], [22, 'ugryzienie']], 'Otyła świnka morska. Śpi całymi dniami – budzi ją tylko zapach marchewki.') },
  // ---- 2.20: świnki z LEGOWISKA UPIORNEJ ŚWINKI (src/dane/mapy-upiorne.js) ----
  // Ruch domyślny stoi na KOŃCU listy, bo Kulfon zna 4 ostatnie ruchy z listy – dzięki temu ma go zawsze.
  wenglin: { przysmak: 'marchewka', ...G(115, 'WENGLIN', 'NORMALNY', [66, 58, 60, 46], 78, 110, 'swinka_lata', ['#24242c', '#34343e', '#50505c'], [[1, 'szarza'], [1, 'pisk'], [22, 'ugryzienie'], [30, 'tupniecie'], [1, 'zamrozenie']], 'Świnka czarna jak węgiel, tylko przy pyszczku ma białą plamkę. Gdy się boi, chowa się w bryle lodu.') },
  wasacz: { przysmak: 'marchewka', ...G(116, 'WĄSACZ', 'NORMALNY', [70, 66, 54, 50], 82, 100, 'swinka_wasy', ['#d89048', '#f8ecd8', '#f0a0a0', '#4a2814'], [[1, 'szarza'], [1, 'warkniecie'], [22, 'ugryzienie'], [34, 'hiperszarza'], [1, 'trykanie']], 'Ma wąsy jak wujek na weselu. Trykaniem potrafi porządnie nastraszyć.') },
  // Duch – boss, którego nie da się złapać, więc nie liczy się do KULFODEKSU (patrz ZLAPALNE w kulfony.js)
  pysiek: { duch: true, ...G(117, 'PYSIEK', 'MROK', [92, 56, 60, 58], 150, 3, 'swinka', ['#dce8ff', '#ffffff', '#a8c0f0'], [[1, 'pisk'], [1, 'cien'], [1, 'szron'], [1, 'upiorny_pisk']], 'Duch świnki morskiej. Straszył, bo od lat nikt nie przyniósł mu marchewki.') },
  // ---- 2.22: scena na DYMNYCH PUSTKOWIACH (src/logika/fabula-tyranokulfos.js) ----
  // wielkosc = skala modelu (inne legendy mają 1.45); każda statystyka wyższa niż u wszystkich innych Kulfonów (pilnuje test)
  tyranokulfos: { wielkosc: 1.85, ...G(118, 'TYRANOKULFOS', 'SMOK', [130, 130, 120, 118], 320, 3, 'tyran', ['#4f8f3c', '#f0e0a0', '#c42038', '#2c5c2a', '#ff8a1c'], [[1, 'ryk_tyrana'], [1, 'lawina'], [1, 'trzesienie'], [1, 'miazdzenie']], 'Król wszystkich Kulfonów. Od jego ryku spadają szyszki w całej krainie. Boi się tylko… porządnej ZABAWY.') },
  // mamy: true – należy do mamy Ani: nie da się go spotkać ani złapać i nie liczy się do KULFODEKSU
  logokulfon: { mamy: true, wielkosc: 1.75, ...G(119, 'LOGOKULFON', 'WRÓŻKA', [120, 110, 112, 96], 0, 3, 'malpa', ['#9a5a34', '#f6cfa4', '#ff5a88', '#6a3a20', '#ffd23a'], [[1, 'jezyk'], [1, 'dmuchanie'], [1, 'masowanie'], [1, 'zabawa']], 'Kulfon mamy Ani po MEGA EWOLUCJI. Uczy inne Kulfony kręcić językiem i dmuchać.') },
  // ---- 2.23: BABCIA JOLA i NERO na DRODZE ZWYCIĘZCÓW (src/logika/fabula-jola.js) ----
  labrapiesel: { wielkosc: 1.35, ...G(120, 'LABRAPIESEŁ', 'NORMALNY', [100, 88, 82, 74], 190, 60, 'labrapiesel', ['#ffffff', '#e8e0d0', '#f07088', '#e0c89c'], [[1, 'szczek'], [1, 'ugryzienie'], [30, 'tupniecie'], [40, 'przytulas'], [48, 'hiperszarza']], 'Wielki, biały i puchaty jak chmura. Goni wszystko, co ma cztery łapy, a potem chce się przytulać.') },
  // pies: true – NERO to zwykły piesek babci Joli, a nie Kulfon. Jest w tej tabeli tylko dlatego, że staje na arenie; nie da się go spotkać, złapać ani dostać.
  nero: { pies: true, wielkosc: 0.7, ...G(121, 'NERO', 'NORMALNY', [30, 12, 20, 95], 0, 3, 'nero', ['#484852', '#a0a0ac', '#e83038'], [[1, 'panika']], 'Mały czarny piesek babci Joli. Boi się wszystkiego, nawet własnego ogona.') }
};

// Ozdoby form 2 i 3 – gdy nie ma wpisu, ozdobę dobiera typ (kulfony.js)
export const OZDOBY = { zarowiec: 'plomien', zarogrom: 'plomien', wydrowiec: 'pletwa', wydrokrol: 'korona', mcholas: 'liscie', mchodab: 'liscie',
  kicajan: 'grzywa', cwiron: 'grzywa', glazor: 'kolce', kozioron: 'rogi', tygrokot: 'kolce', smokun: 'rogi', smokowladca: 'korona',
  ulowiec: 'korona', borogrzyb: 'kolce', zolwiogrod: 'liscie', jezozaur: 'kolce' };

// [gatunek, od poziomu, do poziomu, waga] – dopisywane do list dzikich Kulfonów na mapach
export const NOWE_SPOTKANIA = {
  droga: [['bzyczek', 2, 4, 20], ['mrowek', 2, 4, 15], ['jezyk', 3, 5, 10]],
  radzyniowo: [['bzyczek', 4, 6, 15], ['mrowek', 4, 6, 15], ['jezyk', 5, 7, 10]],
  trzcinowy: [['kaczuszka', 8, 11, 20], ['trzcinek', 8, 11, 15], ['grzybek', 8, 10, 10]],
  zbozyce: [['kropka', 9, 12, 20], ['grzybek', 9, 12, 15], ['bzyczek', 10, 12, 10]],
  wawoz: [['krysztalek', 12, 15, 20], ['skalniak', 12, 15, 15], ['jezyk', 12, 14, 10], ['trzmielot', 14, 15, 5]],
  nadmorski: [['zolwik', 16, 19, 20], ['osmiorniczka', 16, 19, 10], ['kaczuszka', 17, 19, 10]],
  portowo: [['zolwik', 17, 19, 15], ['rafka', 17, 19, 15]],
  rejs: [['osmiorniczka', 19, 22, 20], ['rafka', 19, 22, 10], ['skorupiak', 22, 23, 5]],
  wyspa: [['sowka', 21, 24, 20], ['cmik', 21, 24, 15], ['muchomorek', 22, 24, 10]],
  szosa: [['kociak', 25, 28, 20], ['szop', 25, 28, 15], ['kaczor', 26, 28, 10]],
  park: [['rudka', 26, 29, 20], ['kociak', 26, 28, 15], ['kropkowiec', 27, 29, 10]],
  fabryczna: [['zebatek', 27, 30, 20], ['szop', 27, 30, 15], ['kocur', 29, 30, 5]],
  pustkowia: [['zarozuk', 31, 34, 20], ['burysiek', 31, 34, 15], ['jezozaur', 32, 34, 10]],
  wulkanowo: [['gejzernik', 33, 35, 20], ['burysiek', 32, 35, 15], ['zarozuk', 32, 34, 10]],
  kaldera: [['gejzernik', 34, 37, 15], ['wulkanozuk', 36, 37, 10], ['smoczatko', 34, 36, 5]],
  przelecz: [['szronek', 37, 40, 20], ['platek', 38, 40, 15], ['krysztalor', 38, 40, 10]],
  mroznica: [['balwanek', 38, 41, 20], ['platek', 38, 41, 15], ['szronek', 39, 41, 10]],
  orle_szczyty: [['swistak', 42, 45, 20], ['wichrzyk', 43, 45, 10], ['puszczyk', 42, 45, 10]],
  gniazdowo: [['swistak', 43, 46, 15], ['wichrzyk', 43, 46, 10], ['ulowiec', 44, 46, 10]],
  orle_gniazdo: [['wichrzyk', 45, 47, 15], ['szronolis', 45, 47, 10], ['smokun', 45, 47, 5]],
  droga_zwyciezcow: [['tygrokot', 51, 55, 10], ['borogrzyb', 51, 54, 10], ['zolwiogrod', 51, 55, 10], ['sniezynka', 51, 54, 10], ['swistor', 51, 55, 10], ['osmiornis', 51, 55, 10], ['labrapiesel', 51, 54, 8]]
};
