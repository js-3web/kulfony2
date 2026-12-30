// =====================================================================
// LISTA ZMIAN – to, co gracz widzi w oknie CO NOWEGO? po aktualizacji gry.
//
// Najnowsza wersja jest PIERWSZA. Numer z pierwszego wpisu to zarazem numer wersji
// całej gry (main.js bierze go stąd), więc nie da się wydać nowej wersji i zapomnieć o liście.
//
// Nowa wersja gry = nowy wpis na górze:
//   wersja – trzy liczby: duża.nowości.poprawki (np. 2.18.0)
//   data   – dzień wydania
//   zmiany – [ikona, TYTUŁ, jedno krótkie zdanie dla dzieci]
// =====================================================================
export const ZMIANY = [
  { wersja: '2.25.1', data: '30.12.2026', zmiany: [
    ['🧭', 'PROSTO DO CELU', 'Na telefonie i tablecie kółko prowadzi postać tylko w liniach prostych: w górę, w dół, w lewo i w prawo.']
  ] },
  { wersja: '2.25.0', data: '25.12.2026', zmiany: [
    ['📱', 'PEŁNY EKRAN NA TELEFONIE', 'Gra zajmuje cały telefon, poziomo i pionowo. Na iPhonie stuknij PEŁNY EKRAN i dodaj grę do ekranu głównego.'],
    ['🕹️', 'KÓŁKO ZAMIAST STRZAŁEK', 'Połóż palec na kółku i przesuwaj go bez odrywania. Twoja postać skręca od razu za nim!']
  ] },
  { wersja: '2.24.0', data: '25.12.2026', zmiany: [
    ['🎻', 'NOWE BRZMIENIE MUZYKI', 'Te same melodie, ale teraz grają je flet, gitara, harfa, róg, smyczki i bębny!'],
    ['🎵', 'KAŻDA KRAINA GRA INACZEJ', 'Dzwonki na śniegu, akordeon nad morzem, echo w jaskini i bębny przy wulkanie. Posłuchaj!']
  ] },
  { wersja: '2.23.0', data: '25.12.2026', zmiany: [
    ['✨', 'WSZYSTKIE KULFONY W 3D', 'Koniec z klockami! Kulfony są gładkie jak figurki. Maluchy są naprawdę małe, a legendy ogromne! Obejrzyj je w KULFODEKSIE.'],
    ['🌤️', 'SŁOŃCE I POGODA', 'Deszcz z tęczą, burza, mgła i śnieg, a do tego poranek, zachód i noc. Wyłączysz to w START → OPCJE.'],
    ['👵', 'BABCIA JOLA I NERO', 'Na DRODZE ZWYCIĘZCÓW ktoś znajomy wyprowadza małego, bardzo strachliwego pieska. Pomożesz?'],
    ['🔮', 'RODZINNA PAMIĄTKA', 'Babcia ma coś, co przechodzi z mamy na córkę od pokoleń. Jest tylko JEDNA w całej grze!'],
    ['🗝️', 'SZEŚĆ MIEJSC ZE SKARBEM', 'Grota, wieża, wyspa, DOM LUSTER, ognista jaskinia i KRYSZTAŁOWA GROTA. Na końcu każdej czeka ZŁOTA SKRZYNIA!'],
    ['🎀', 'PRZEDMIOTY DLA KULFONÓW', 'Daj Kulfonowi opaskę, tarczę albo trampki: START → KULFONY → PRZEDMIOT. Szukaj ich w sklepach!'],
    ['🪢', 'LINA AWARYJNA', 'Utknąłeś w jaskini? START → PLECAK → LINA i już jesteś na zewnątrz! Dwie liny da ci wujek Jacek.'],
    ['🖱', 'STEROWANIE MYSZKĄ', 'Trzymaj lewy przycisk, a postać pójdzie za kursorem. Kliknij osobę lub skrzynię obok, żeby zagadać albo otworzyć!']
  ] },
  { wersja: '2.22.0', data: '24.12.2026', zmiany: [
    ['🦖', 'TYRANOKULFOS', 'Na DYMNYCH PUSTKOWIACH za HRUBIESZAWĄ coś OGROMNEGO zagradza drogę. Kto przyleci na ratunek?'],
    ['🐒', 'LOGOKULFON', 'Zobacz MEGA EWOLUCJĘ i cztery nowe ataki: język, dmuchanie, masowanie i ZABAWĘ!'],
    ['🌋', 'DOLINA TYRANOKULFOSA', 'Tuż przed PAŁACEM LIGI czeka najsilniejszy Kulfon w całej grze. Odważysz się go złapać?']
  ] },
  { wersja: '2.21.0', data: '24.12.2026', zmiany: [
    ['🌊', 'WALKI TAM, GDZIE STOISZ', 'Na morzu walczysz na tratwie wśród fal, w kopalni w jaskini pełnej kryształów, a przy wulkanie nad rzeką lawy!'],
    ['🏖️', '19 NOWYCH TEŁ', 'Plaża, las, śnieg, miasto, pałac Ligi… Tło zależy od miejsca, w którym spotkasz przeciwnika. Znajdziesz wszystkie?']
  ] },
  { wersja: '2.20.0', data: '23.12.2026', zmiany: [
    ['👻', 'UPIORNE LEGOWISKO', 'Na SZLAKU NADMORSKIM ktoś przed czymś ucieka… Odważysz się sprawdzić, co tam straszy?'],
    ['🐹', 'NOWE ŚWINKI', 'WENGLIN chowa się w lodzie, a WĄSACZ mocno tryka. Złapiesz je, gdy przepędzisz ducha. Weź MARCHEWKI!']
  ] },
  { wersja: '2.19.0', data: '23.12.2026', zmiany: [
    ['🐾', 'KAŻDY ATAK WYGLĄDA INACZEJ', 'Drapnięcie zostawia ślady pazurów, bąbelki lecą chmarą, a fala wody pędzi prosto na przeciwnika!'],
    ['💨', 'WIDAĆ PUDŁO', 'Gdy atak chybi, przeciwnik uskakuje w bok.'],
    ['👬', 'W DRUŻYNIE TAK SAMO', 'W walce 2 na 2 brat widzi teraz te same wielkie animacje co ty.']
  ] },
  { wersja: '2.18.0', data: '22.12.2026', zmiany: [
    ['🔥', 'WIELKIE ANIMACJE', 'Najmocniejszy ruch każdego typu wygląda jak w filmie: ocean ognia, ogromna fala, a nawet głowa smoka!'],
    ['➡️', 'WIDAĆ, DOKĄD IŚĆ', 'Ścieżki są wyraźne, a przejścia mają strzałki i nazwy. Zielone lampy = otwarte, czerwone = zamknięte.'],
    ['💎', 'UKRYTE SKARBY', 'Zaglądaj do szaf, pod kamienie i do fioletowych drzew: stań przed nimi i naciśnij SPACJĘ. Są aż 73 skarby!'],
    ['📜', 'CO NOWEGO?', 'Po każdej aktualizacji gra sama pokaże ci listę zmian. Wrócisz do niej w START → OPCJE.']
  ] },
  { wersja: '2.17.0', data: '19.12.2026', zmiany: [
    ['🤝', 'DWA DZIKIE NARAZ', 'Gdy jesteś w drużynie z bratem, w trawie walczycie razem z dwoma dzikimi Kulfonami.'],
    ['⚔️', 'POJEDYNEK', 'Podejdź do brata, naciśnij SPACJĘ i wyzwij go na walkę. To sparing – nikt nic nie traci.']
  ] },
  { wersja: '2.16.0', data: '18.12.2026', zmiany: [
    ['🗺️', 'MAPA', 'START → MAPA pokazuje miejsca, w których już byłeś, i gdzie teraz jesteś.']
  ] }
];
