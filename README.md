# KULFONY 2 – Nowa wyprawa

Druga część gry KULFONY dla Franka i Tymka – tym razem w **3D** (gładki, plastelinowy świat ze słońcem i pogodą), w przeglądarce.
Część 1 (Game Boy 2D) żyje dalej osobno: [js-3web/kulfony](https://github.com/js-3web/kulfony). Gra online używa **tych samych kont** (franek, tymek, tata) i tego samego projektu Supabase, ale **własnych tabel** (`k2_*`) i własnego kanału. Z części 1 korzysta tylko z listy obowiązków i ich zgłoszeń (chłopiec zgłasza obowiązek raz, dla obu gier) oraz z czatu rodziny – niczego w nich nie zmienia.

**Zagraj:** https://js-3web.github.io/kulfony2/ (po włączeniu GitHub Pages – patrz niżej)

## Etap 1 – co już jest
- **Kulfonowo** (miasto startowe jak w prototypie): dom z mamą Anią, laboratorium profesora Gałązki, Kulfocentrum ze sklepem, tata Jarek na ulicy.
- **Droga do Radzyniowa**: wysoka trawa z dzikimi Kulfonami, strumień z mostkiem, dwóch trenerów (Marek, Zosia), skrzynia z miksturami.
- **Radzyniowo**: dom **babci Danusi** (leczy pierogami, daje PIERÓG BABCI ×3, jest punktem powrotu po przegranej), **warsztat wujka Jacka**, sklepik, pies Pysiulec, trener Bartuś.
- **Przeprawa**: most przez WIELKĄ RZEKĘ zabrała burza. Po wygranej z wujkiem Jackiem trzeba mu przynieść 2 deski (od babci i ze sklepiku) – buduje TRATWĘ do Zarzecza (etap 4).
- **Nowa historia od zera**: start na poziomie 5, trzech nowych starterów (ŻARUŚ – ogień, WYDRUŚ – woda, MCHUŚ – trawa), 12 Kulfonów w KULFODEKSIE. Kulfonów z części 1 się nie przenosi.

## Etap 2 – gra online
- Ekran tytułowy: **GRA ONLINE – ZALOGUJ SIĘ** (te same konto i hasło co w części 1) albo **GRA BEZ INTERNETU** (zapis tylko na tym komputerze).
- Bracia grają każdy na swoim komputerze i **widzą się na żywo**: postać z imieniem nad głową, jej Kulfon, ruch po mapie. Pasek na dole: kto jest w grze.
- Spacja przy bracie: POMACHAJ / PRZYBIJ PIĄTKĘ. Klawisz **Q** – serduszko nad głową. START → GRACZE – kto gdzie jest.
- **Drużyna braci (etap 3):** Spacja przy bracie → ZAPROŚ DO DRUŻYNY (brat musi się zgodzić). Gdy trener zauważy jednego z was, a drugi jest na tej samej mapie (do 10 pól) i akurat nic nie robi – **walka 2 na 2**: dwa Kulfony trenera naraz, każdy wybiera ruch swojego Kulfona i cel. Obaj dostają **pełne PD i pełne KD** (jak TEAM_RULES w części 1), flaga „pokonany” trafia do obu. Walkę liczy gra tego, kogo zauważył trener; brat widzi ją u siebie na żywo. Brat rozłączony – jego Kulfon walczy sam (najlepszy ruch).
- **Wymiana Kulfonów:** Spacja przy bracie → WYMIANA KULFONÓW: dajesz jednego, brat wybiera, kogo da w zamian.
- **Strój** (kolor koszulki): START → OPCJE → STRÓJ – żeby się odróżniać (TYMEK domyślnie zielony).
- Zapis online jest **w chmurze** (tabela `k2_zapisy`; serwer sam trzyma kopię poprzedniego zapisu) + kopia w przeglądarce, gdyby padł internet.
  Pierwsze logowanie: jeśli na komputerze jest gra bez internetu o tym samym imieniu, gra zaproponuje jej przeniesienie.
- **Tata** (konto z rolą admin) – jak w części 1:
  - *TATA: GRAJ SWOJĄ POSTACIĄ* – własny zapis, zawsze start obok domu, bez intra. NPC taty w Kulfonowie znika u wszystkich, gdy tata gra.
  - *TATA: PODGLĄD ŚWIATA* – niewidzialny, przez ściany, nic nie zapisuje; może **podążać kamerą** za synem (P → GRACZE).
  - Klawisze: **G** tryb boga (przez ściany, bez walk) · **U** niewidzialny · **P** panel taty: idź do gracza, prezenty (kule, mikstury, KD, leczenie, dowolny Kulfon na dowolnym poziomie), dodaj sobie Kulfona.
- **Oszczędzanie limitu Supabase** (darmowy plan: 2 mln wiadomości „na żywo” miesięcznie, liczy się każdy odbiorca): pozycja idzie tylko, gdy ktoś jeszcze jest online, w paczkach co 0,7 s; stojąc – raz na 20 s. Zużycie: panel Supabase → Usage.
- **Jednorazowo w bazie:** Supabase → SQL Editor → wklej `supabase/k2_schema.sql` → Run (tabela zapisów + reguły kanału `kulfony2:swiat`).

## Etap 4 – Zarzecze, rozdziały 1–4
- **Rozdział 1 – Trzcinowy Szlak i Zbożyce**: bagna z kładkami, pierwszy AGENT NOWOKULF, wieś z wiatrakiem. Liderka **Gospodyni Halina** (trawa) → ODZNAKA KŁOSA – pozwala przejść przez wysokie zboże na północ.
- **Rozdział 2 – Kamienny Wąwóz i Skałkowo**: skały, KAMIENNE i MROCZNE Kulfony. **Kopalnia z zawałem** 👬: dwie dźwignie trzeba przełączyć naraz – brat online staje przy drugiej, a grając samemu pomaga własny Kulfon. **Sztygar Kazimierz** → ODZNAKA KAMIENIA i KILOF (rozbija pęknięte skały).
- **Rozdział 3 – Szlak Nadmorski i Portowo**: plaża i morze. **Regaty** z Bosmanem Rysiem (25 s łódką slalomem do czerwonej boi), potem walka → ODZNAKA FALI i kuter „Radzynianka”.
- **Rozdział 4 – rejs i Wyspa Mgieł**: pływanie łódką z dzikimi Kulfonami z fal, mgła, **stacja NOWOKULF** (wyłącz fałszywe światła), **Latarniczka Wanda** → ODZNAKA WIATRU i PIEŚŃ FAL (DO–MI–SOL–DO) – woła legendarnego **WIELOKULFONOSA** w Zatoce Wielorybów. Z legendą nie da się uciec, a po nieudanej walce wraca po wizycie w Kulfocentrum.
- **Nowe zasady**: 5 nowych typów (KAMIEŃ, LÓD, MROK, WRÓŻKA, SMOK), 63 Kulfony w KULFODEKSIE (część pojawi się w rozdziałach 5–8), trzecie formy starterów na poziomie 36, ruchy specjalne (PRZYTULAS – przeciwnik 1–2 tury stoi, nie da się go użyć dwa razy pod rząd; MAŁY, ALE WARIAT – podwójna moc przy < 1/3 PŻ; KĄSANIE KOSTEK – częste krytyki), SUPERKULA, SUPERMIKSTURA, OŻYWIACZ (w sklepie po odpowiednich odznakach). START → ODZNAKI.
- Walka z liderem też może być 2 na 2 z bratem – odznaka trafia wtedy do obu.

## Etap 5 – Hrubieszawa (rozdział 5)
- Z Portowa (po ODZNACE WIATRU) **Szosa Portowa** prowadzi do metropolii **Hrubieszawy**: Śródmieście z wieżowcami, galerią handlową i wieżowcem NOWOKULF, Park Miejski i Dzielnica Fabryczna.
- **Park**: lider to **Młody Jarek** – nastoletni tata, widmo przywołane maszyną czasu NOWOKULF. Najpierw trzeba trzy razy dogonić jego psa **PUSZKA** (ucieka po parku), dopiero potem walka → ODZNAKA METROPOLII.
- **Dzielnica Fabryczna**: sprzątacz **Henryk** zgubił MIOTŁĘ (w skrzyni przy płocie). Za miotłę zdradza kod do wjazdu technicznego w magazynie.
- **Laboratorium NOWOKULF** (2 poziomy): laserowa bariera 👬 – dwa przyciski trzeba wcisnąć naraz (brat online albo własny Kulfon). Na dole **dr Klonowski** wypuszcza **CZIKULINDĘ** – walka z asystentką doktora to boss rozdziału. Po wygranej przyjeżdża policja, a doktor ucieka w góry.
- Budynki miejskie są „tanie” dla karty graficznej: okna to płaskie płytki bez cieni, cała mapa nadal mieści się w kilkunastu wywołaniach rysowania.

## Etap 6 – Wulkanowo (rozdział 6)
- Po zamknięciu laboratorium policja otwiera ulicę na północ ze Śródmieścia: **Dymne Pustkowia** (popiół, lawa, ognisty ŻARZYK i DYMEK, kamienny LAWOSZ) → **Wulkanowo**, miasto kowali.
- **Kowal Bogdan** w kuźni pełnej lawy → ODZNAKA OGNIA. Dopiero z nią strażnik przepuszcza do **Smoczej Kaldery**.
- W Kalderze NOWOKULF wierci do serca śpiącego smoka. Trzeba zapalić **trzy stare pochodnie** – zapala je tylko Kulfon typu OGIEŃ (albo brat online z ognistym Kulfonem 👬). Gdy płoną wszystkie, budzi się legendarny **DRAKOKULFON** i przegania złodziei. Potem można spróbować go złapać.
- Lawa świeci sama (osobna siatka bez cieniowania, pulsuje), na ziemi z popiołu rosną szare krzaki.

## Etap 7 – Mroźnica (rozdział 7)
- Po przebudzeniu smoka otwiera się droga z Wulkanowa na wschód: **Mroźna Przełęcz** (śnieg, zamarznięte stawy, ośnieżone drzewa) → **Mroźnica**.
- **Lód**: kto na niego wejdzie, jedzie dalej sam, aż stuknie w kamień albo zjedzie na śnieg. Na lodowisku **Narciarki Oli** trzeba tak zaplanować jazdy, żeby dojechać do liderki → ODZNAKA LODU.
- **Pasterz Wojtek** daje RÓG PASTERSKI i uczy melodii SOL – MI – DO.
- **Lodowa Jaskinia** na przełęczy (wejście tylko z ODZNAKĄ LODU): druga zagadka lodowa, kierowniczka Roza z zamrażarką NOWOKULF, a po walce – melodia na rogu budzi legendarnego **MAMUTONISA**.

## Etap 8 – Orle Szczyty (rozdział 8)
- Z Mroźnicy (po przebudzeniu mamuta) na północ: **Orle Szczyty** → **Gniazdowo** z areną. **Mistrz Gór Zenon** → ODZNAKA SZCZYTU (ósma).
- **Orle Gniazdo**: finał z **dr. Klonowskim** 👬 – walka 2 na 2. Z bratem online walczycie razem; grając samemu pomaga **młody Jarek** z PUSZKIEM (sterowany przez komputer). Po wygranej legendarny **ORROS** jest wolny.

## Etap 9 – Liga Zarzecza (finał)
- Z Gniazdowa (po pokonaniu doktora) **Droga Zwycięzców** → **Pałac Ligi**: hol, 4 komnaty mistrzów (Wiktoria, Gerwazy, Lilianna, Bolesław) i komnata **Czempiona – wujka Jacka**. Drzwi dalej otwierają się po wygranej, przegrana = Liga od początku.
- Po finale: SALA SŁAWY, prezenty **CZIKULINDA** (od policji) i **PUSZEK** (od taty), lv 50.

## Etap 10 – gra po finale
- **MOST IMIENIA gracza** w Radzyniowie – wujek Jacek z całą wsią odbudował most przez WIELKĄ RZEKĘ.
- **Rewanże z liderami** (wszystkich 8): drużyna na poziomie 55–60, raz dziennie, za wygraną SUPERMIKSTURA ×2 i podwójne KD.
- **Zamknięte laboratorium w Hrubieszawie**: w rozbitych kapsułach czekają klony starterów (ŻARUŚ, WYDRUŚ, MCHUŚ, lv 40) – dzięki nim KULFODEKS da się skończyć bez wymiany z bratem.
- **Profesor Gałązka** liczy KULFODEKS (pod koniec mówi, kogo brakuje). Za wszystkie Kulfony (od 2.12: 113): plansza KULFODEKS UKOŃCZONY i **ZŁOTA KULA ×3** (łapie każdego Kulfona za pierwszym razem).
- Rodzina w Kulfonowie i Radzyniowie gratuluje Czempionowi.

Strzałki/WASD – chodzenie · myszka: trzymaj lewy przycisk, a postać idzie za kursorem; kliknięcie osoby lub skrzyni tuż obok działa jak Spacja · Spacja/Z – A (rozmowa, wybór) · X/Esc – B (wróć) · Enter – menu START · M – dźwięk · F – licznik klatek (FPS) · O – obowiązki · T – czat · kółko myszy – przybliżenie.

**Telefon i tablet (2.25.0):** gra zajmuje cały ekran. Poziomo sterowanie leży na obrazie, pionowo jest pod nim jak w Game Boyu (reguły `@media (pointer: coarse)` w `styl.css`). **Gałka** (kółko) prowadzi postać bez odrywania palca, ale tylko w liniach prostych: góra, dół, lewo, prawo (`src/logika/galka.js`; decyzja taty 30.12, w 2.25.0 dało się chodzić na ukos). **Pełny ekran** (`src/ui/pelny-ekran.js`): Android włącza go przy pierwszym stuknięciu, iPad przyciskiem; Safari na iPhonie tego nie umie, więc trzeba dodać grę do ekranu głównego (ikona i nazwa: `manifest.webmanifest`, `ikony/`). Aplikacja z ekranu głównego iPhone'a ma osobną pamięć: trzeba się zalogować, a zapis gry bez internetu zostaje w Safari.

## Etap 11 – tata jak w części 1
Wszystko, co tata mógł w jedynce, działa też w dwójce. **Postęp obu części jest osobny** (dwie osobne historie): wspólne są tylko konta, lista obowiązków, ich zgłoszenia i czat. Nagrody, prezenty i wydarzenia części 2 są w tabelach `k2_*` z pliku `supabase/k2_rodzina.sql` – **tata uruchamia go raz w Supabase → SQL Editor**. Do tego czasu gra działa normalnie, tylko bez nagród, prezentów „na później” i wydarzeń.
- **Obowiązki**: chłopiec zgłasza je klawiszem **O** albo w START → OBOWIĄZKI; tata zalicza je w panelu (P → OBOWIĄZKI DO POTWIERDZENIA). Obowiązek zgłasza się raz, a nagrodę wypłaca **każda gra osobno** (decyzja taty 9.12): KULA = SUPERKULA + 100 KD, MIKSTURA, 100 KD. Nagroda za dobry tydzień (próg liczy baza, tak samo jak w części 1): 5 KULFOKUL, 3 MIKSTURY, 1000 KD i 5 minut telefonu. Co 20 minut przypomnienie, gdy coś na dziś czeka.
- **Panel taty → GRACZE → syn**: IDŹ DO NIEGO, PODĄŻAJ, PRZYWOŁAJ DO MNIE, PREZENT, WALKA Z TATĄ (łatwa / średnia / trudna), DZIKI KULFON, WIADOMOŚĆ. Działa też, gdy syn nie gra – dostanie to przy wejściu do gry.
- **WYDARZENIA**: 2× PD albo deszcz rzadkich Kulfonów na 30 minut (tylko w części 2).
- **CZAT** (klawisz **T**): krótkie wiadomości widoczne u wszystkich jako dymek.
- **STAN CHŁOPCÓW**: mapa, odznaki, czas gry i drużyna – także z zapisu, gdy nie grają.
- W podglądzie świata klawisze **1–9** – oczami syna, **0** – kamera swobodna. Przełączanie: panel → GRAJ SWOJĄ POSTACIĄ / WRÓĆ DO PODGLĄDU ŚWIATA.
- Prezent dla syna, który nie gra, czeka w tabeli `k2_prezenty` – część 1 go nie widzi. Gdy syn gra w dwójkę na żywo, prezent idzie prosto do niego.

## Etap 12 – nowe Kulfony i efekty walki (2.12)
- **113 Kulfonów** (było 63): 50 nowych w tej samej strukturze – 5 linii z trzema formami (np. BZYCZEK → TRZMIELOT → ULOWIEC, SMOCZĄTKO → SMOKUN → SMOKOWŁADCA), 13 linii z dwiema formami i 9 Kulfonów bez ewolucji. Każda mapa z wysoką trawą ma 2–6 nowych gatunków, dopasowanych poziomem do krainy (`src/dane/kulfony-nowe.js`).
- **Ewolucje widać od razu**: po ewolucji Kulfon zawsze wyraźnie rośnie (co najmniej o jedną czwartą). Wielkość każdego gatunku, od ŚWIETLIKA (0,5) po TYRANOKULFOSA (2,2), jest w `src/dane/wielkosci.js` i działa w walce, na mapie i na zdjęciach w KULFODEKSIE. Formy 2 i 3 dostają ozdobę na głowie (rogi, koronę, płomień, kolce, czułki, liście, płetwę albo czub) – liczoną automatycznie z rysunku formy 1 (`ozdob()` w `src/dane/szablony.js`).
- **Efekty walki** (`src/grafika/efekty.js`): od wersji 2.19 każdy ruch ma własną animację (patrz „Animacje ataków”). Do tego trafienia (mocniejsze przy „bardzo skutecznym” i krytyku), zmiany statystyk, omdlenie, wypuszczenie z kuli, złapanie, awans i nowa ewolucja ze słupem światła. Wszystkie cząstki to jedno wywołanie rysowania – płynność zostaje.
- KULFODEKS liczy teraz 113. Kto już dostał ZŁOTE KULE za 63, może je zdobyć **jeszcze raz** za komplet 113 (profesor mówi o nowych Kulfonach).

## Etap 13 – zagadka z CHRUMASEM i towarzysz (2.13)
- **Gdzie:** na SZLAKU NADMORSKIM (rozdział 3, ok. 1/3 gry) jest odnoga na północ → CHRUMASOWA ŚCIEŻKA → **LEGOWISKO CHRUMASÓW** (`src/dane/mapy-chrumasy.js`).
- **Zagadka:** w przejściu śpi ogromny CHRUMAS (otyła świnka morska, ok. 4 razy większy od gracza, nad nim chmurka „z z Z”). Szturchanie i wołanie nic nie dają. Podpowiedzi są stopniowane: mamrocze przez sen „mar… chew…”, tabliczka mówi o ulubionym jedzeniu, a chłopiec KUBA po kilku próbach zdradza, że w SKAŁKOWIE jest **WARZYWNIAK**. MARCHEWKĘ (50 KD) sprzedaje tylko PANI BASIA; kto nie ma pieniędzy, dostaje jedną za darmo – nie da się utknąć.
- **Łapanie:** dziki CHRUMAS (nr 114, tylko w Legowisku) na starcie walki „węszy… jest bardzo głodny”. Jeśli pierwszy ruch to nie PLECAK → MARCHEWKA, **od razu ucieka** (kule nie przepadają). Po marchewce zostaje – wtedy osłabić i rzucić kulę. Hodowczyni ZOSIA mówi to wprost dopiero, gdy CHRUMAS raz uciekł, i daje marchewkę, gdy jej nie masz. W Legowisku jest też skrzynia z 2 marchewkami.
- **Towarzysz (tylko konto TYMKA):** po złapaniu CHRUMASA w menu START pojawia się TOWARZYSZ → „USTAW CHRUMASA JAKO TOWARZYSZA NA STAŁE”. Wtedy CHRUMAS chodzi za Tymkiem zawsze, bez względu na drużynę – także na ekranach innych graczy online. Wybór siedzi w zapisie (`G.flagi.towarzysz`).
- Test: `node tests/e2e-chrumas.mjs`.

## Etap 14 – MILUCH Franka wraca (2.14)
- **MILUCH** to zielono-biała peleryna od mamy z części 1 (tylko konto FRANKA). Przy pierwszym kroku na SZLAKU NADMORSKIM (albo w PORTOWIE) wiatr zrywa ją z ramion, a MEWKI zanoszą do gniazda na skałach (`src/logika/fabula-miluch.js`).
- **Zagadka:** mewki nie oddają skarbu (dziobią, skrzeczą „coś za coś”). Po 2 próbach gra podpowiada, że zerkają na ryby w PORTOWIE. RYBAK daje ŚWIEŻĄ RYBĘ za darmo (zawsze, gdy jej nie masz) → DAJ IM RYBĘ → MILUCH wraca.
- **Peleryna na stałe:** widać ją na plecach Franka – u niego i u innych graczy online. Klawisz **L** (albo MILUCH w menu START) leczy całą drużynę o 30% (zemdlone też), potem odpoczywa 15 minut – jak w części 1.
- **CHRUMAS Tymka** ma tę samą umiejętność: po złapaniu CHRUMASA klawisz L albo PRZYTUL CHRUMASA w menu START (decyzja Jarka 10.12).
- Test: `node tests/e2e-miluch.mjs`.

## Poprawki z przeglądu (2.15.1)
- **Liga 2 na 2:** brat, który pomógł pokonać Czempiona, też zostaje CZEMPIONEM (prezenty, most, rewanże). Zapisy, które wcześniej utknęły, naprawiają się przy rozmowie z Czempionem.
- Po bossach (asystentka, dr Klonowski) pomocnik dostaje te same teksty i postęp fabuły – nie musi walczyć drugi raz.
- **OŻYWIACZ** działa w walce 2 na 2; przekąski (MARCHEWKA, RYBA) są tam odrzucane z komunikatem.
- **Mniej nabijania poziomów przed Ligą:** po finale z dr. Klonowskim Kulfony, które nie walczyły, dostają połowę PD; dzikie Kulfony na Drodze Zwycięzców mają poziom 51–55.
- Balans: ostatni Kulfon Młodego Jarka, Kowala Bogdana i Zenona jest niższy.
- Gra bez internetu: NOWA GRA z imieniem, które już ma zapis, najpierw pyta i zapisuje starą grę do pliku.
- Przywołanie przez tatę: syn zawsze trafia na wolne pole (nigdy w ścianę ani wodę).

## Reszta przeglądu (2.15.2)
- **Nowe w menu START:** CO DALEJ? (jedno zdanie, dokąd iść – według postępu fabuły), POMOC (wszystkie klawisze), SALA SŁAWY (kto i kiedy został CZEMPIONEM; datę brata gra poznaje, gdy obaj są w grze online).
- **Pad do gry:** krzyżak albo lewa gałka – chodzenie, A – wybór, B – wstecz, START – menu, Y – leczenie (MILUCH/CHRUMAS).
- **MEGAMIKSTURA** (leczy do pełna) w sklepach od ODZNAKI OGNIA.
- **Tata: NAPRAW POSTĘP…** (panel taty → GRACZE → syn): gdy syn utknie przez błąd gry, tata zalicza mu krok fabuły, na którym stoi.
- Rewanże z liderami są „przyjazne”: przegrana nie zabiera połowy KD.
- Franek nosi pelerynę MILUCH od początku gry (aż porwie ją wiatr); „z ramion FRANKA”.
- Online: gdy gospodarz walki 2 na 2 wyjdzie z gry, brat od razu wraca do gry; zapis w chmurze idzie od razu przy chowaniu/zamykaniu karty; wymiana Kulfonów jest potwierdzana w obie strony (nikt nie zostaje z kopią); pomocnik w walce 2 na 2 nie traci przedmiotów, których gospodarz nie ma.
- Pamięć karty graficznej: stara mapa, peleryna i łódka nie zostawiają buforów po zmianie mapy.
- Konsola przeglądarki (F12): narzędzia testowe tylko na komputerze testowym (localhost), w trybie `?siec=lokalna` albo po zalogowaniu TATY. To utrudnienie, a nie zabezpieczenie – zapis bez internetu i tak leży w przeglądarce.
- Poprawione napisy: plansza po rozdziale 4 (następny cel: Hrubieszawa), wyjście na Dymne Pustkowia jest PÓŁNOCNE.

## Walki online braci (2.17)
- **Drużyna w trawie:** gdy bracia są w drużynie, a drugi stoi na tej samej mapie (do 10 pól) i nic nie robi, krok w trawie (albo w wodzie z Kulfonami) wypuszcza **dwa dzikie Kulfony naraz** – walka 2 na 2, jak z trenerem. Drugi dziki pochodzi z tej samej listy spotkań mapy.
- W menu walki z dzikimi jest **UCIEKAJ** (udaje się albo nie – dla całej drużyny) i **KULFOKULA** z wyborem, którego Kulfona łapiesz. Złapany trafia do tego, kto rzucił (przy 6 Kulfonach – do jego SKRZYNKI). Za pokonane dzikie każdy dostaje PD jak w zwykłej walce z dzikim, bez KD; przegrana – jak 1 na 1 (połowa KD, powrót do leczenia).
- Jak dawniej 1 na 1: brat daleko albo zajęty, **CHRUMAS** (zagadka z marchewką), legendy i dziki Kulfon zesłany przez tatę.
- **POJEDYNEK:** Spacja przy bracie → POJEDYNEK. Brat musi przyjąć wyzwanie (TAK, WALCZĘ!). Walka 1 na 1 drużyna na drużynę, każdy u siebie wybiera ruchy. To **sparing**: walczą kopie drużyn wyleczone do pełna, bez przedmiotów, PD i KD – po walce każdy ma Kulfony dokładnie takie jak przed nią, a przegrany nie wraca do domu. W menu jest też PODDAJ SIĘ. Logika: `src/logika/pojedynek.js`.
- Test: `node tests/e2e-walki-online.mjs` (dwie karty: trawa 2 na 2 z łapaniem KULFOKULĄ + pojedynek).

## Animacje ataków – każdy ruch pokazuje to, co ma w nazwie (2.19)
- DRAPNIĘCIE = doskok, machnięcie łapą i ślady pazurów na przeciwniku; BĄBELKI = chmara baniek, które pękają na przeciwniku; FALA WODY = ściana wody z grzywą piany tocząca się na przeciwnika; SZCZEK = „HAU!” i kręgi dźwięku – i tak każdy ruch z `RUCHY`.
- Skąd gra wie, co narysować: walka (`src/logika/walka.js`, `walka2.js`) wysyła do grafiki `port.anim('atak', { ruch, chybil, … })`, a `src/grafika/ataki.js` ma pod nazwą ruchu (np. `babelki`) funkcję, która go rysuje. Najmocniejsze ruchy są w `popisowe.js`.
- **Pudło widać**: o trafieniu decyduje los jeszcze przed animacją, więc przy pudle przeciwnik uskakuje w bok.
- **Nowy ruch = nowa funkcja w `ataki.js`** pod tym samym kluczem co w `RUCHY`. Pilnuje tego test „KAŻDY ruch ma własną animację” – bez niej test nie przejdzie. Ruch bez animacji (np. od brata z nowszą wersją gry) dostaje zastępczą według typu.

## Ruchy popisowe – wielkie animacje
- Najmocniejszy ruch każdego typu ma własne widowisko: RZEKA LAWY (ocean ognia), WIELKA FALA, SŁONECZNY PROMIEŃ, SMOCZY ODDECH, NURKOWANIE Z NIEBA (tornado), ZAMIEĆ, TRZĘSIENIE ZIEMI, LAWINA KAMIENI, WILCZY PAZUREK, CZAR GWIAZD, RÓJ, HIPERSZARŻA. Do tego najazd kamery, zmiana światła i dźwięk.
- Który ruch jest popisowy, wynika z danych: `czyPopisowy(typ, moc)` w `src/dane/kulfony.js` = największa moc w typie. Od tego zależy dźwięk; samą animację trzeba dopisać dla nowego ruchu osobno.
- Nowe widowisko dopisuje się w `WIELKIE` (klucz = nazwa ruchu) w `src/grafika/popisowe.js`. Klocki rysowane są od nowa co klatkę w dwóch siatkach (2 wywołania rysowania), więc po ataku nic nie zostaje w pamięci. Bez szybkiego migotania ekranu.

## Gładkie Kulfony 3D

Kulfony nie są już z klocków. Każdy ma gładki, zaokrąglony model z oczami, łapkami, skrzydłami i ogonem.

- **Skąd się bierze kształt?** Nikt nie rysuje trójkątów ręcznie. Przepis mówi: „tu kula, tu walec, sklej miękko”. Komputer liczy dla punktów przestrzeni, jak daleko jest do powierzchni (po angielsku *signed distance field*), i tam, gdzie wychodzi zero, kładzie ściankę. To robi `src/grafika/rzezba.js`.
- **Kolory** biorą się z palety gatunku (`paleta` w danych), więc ten sam przepis z inną paletą daje innego Kulfona.
- **Nowy Kulfon bez modelu** też zadziała: gra „nadmucha” jego obrazek 16×16. Żeby miał własny wygląd, dopisz funkcję w `modele-zwierzaki.js` albo `modele-inne.js` pod nazwą szablonu lub identyfikatorem gatunku. Pilnuje tego test „Modele 3D”.
- **Najprostszy przepis:** `Z.kulka = (r, [a, b]) => { r.kula([0, 0.4, 0], 0.35, a); r.plama([0, 0.3, 0.3], 0.2, b); r.oczy(0.12, 0.5, 0.05); r.usmiech(0, 0.35, 0.05, 0.02); r.glowa = [0, 0]; };` Liczby to położenie (w bok, w górę, do przodu) i promień.
- **Ewolucje:** ozdoby (korona, rogi, płomień…) są w `OZDOBY3D` w `kulfony3d.js`, a starsze formy marszczą brwi.
- **Wydajność:** jeden Kulfon to jedno polecenie rysowania. Na mapie ma zwykle 3–6 tys. trójkątów, w walce dokładniejszą siatkę. Siatkę liczymy raz (kilkadziesiąt milisekund) i trzymamy w pamięci.
- **Menu i Kulfodeks** pokazują zdjęcia tych samych modeli (`portrety.js`).

## Tła walki zgodne z terenem (2.21)
- Tło zależy od tego, **gdzie stoi gracz**: na morzu tratwa i fale, w kopalni jaskinia z kryształami, na piasku plaża, w pałacu Ligi sala z tronem. Razem 19 teł.
- **Kto wybiera tło?** `src/logika/areny.js`: najpierw pole `arena: '…'` w danych mapy, potem rodzaj terenu (morze, wnętrze, śnieg, popiół), a na zwykłym dworze gra ogląda pola do 3 kroków wokół gracza (piasek, woda, zboże, skały, drzewa).
- **Kto rysuje?** `src/grafika/areny.js`: jedna funkcja na tło, pod tą samą nazwą. Wnętrza biorą kolory ścian, podłogi i meble z mapy.
- Każde tło to kilka do kilkunastu wywołań rysowania, a w pamięci jest zawsze tylko jedno. Przy NISKIEJ jakości lata mniej śniegu i iskier.
- W walce 2 na 2 i w pojedynku brat widzi to samo tło co gospodarz walki.
- Nowe tło = nazwa w `RODZAJE_AREN` + funkcja w `TLA`. Test pilnuje, żeby obie listy były takie same i żeby nic nie wchodziło w Kulfony. Test w przeglądarce: `node tests/e2e-areny.mjs`.

## Zapis gry
- Zapis jest **w tej przeglądarce na tym komputerze** (localStorage), osobno dla każdego imienia („Kto gra?” na ekranie tytułowym).
- Gra zapisuje się sama: po zmianie mapy, walce, leczeniu, przy zamknięciu karty. Jest też START → ZAPISZ.
- Przed nadpisaniem zostaje kopia poprzedniego zapisu; uszkodzony zapis wczyta się z kopii.
- **Kopia na wszelki wypadek:** START → OPCJE → POBIERZ KOPIĘ ZAPISU (plik .json). Wczytanie: ekran tytułowy → WCZYTAJ ZAPIS Z PLIKU.
- Uwaga: wyczyszczenie danych przeglądarki („historia i pliki cookie”) kasuje zapis. Dlatego warto czasem pobrać kopię.

## Jakość grafiki i płynność
W prawym górnym rogu jest licznik **FPS** (klatki na sekundę) i jakość. 60 FPS = idealnie płynnie, 30 = jeszcze dobrze.
Gdy gra przez ~6 s ma mniej niż 35 FPS, sama obniża jakość (WYSOKA → ŚREDNIA → NISKA). Ręcznie: START → OPCJE → JAKOŚĆ GRAFIKI.
Jeśli w Chrome jest bardzo wolno: Ustawienia → System → „Używaj akceleracji grafiki, gdy jest dostępna” musi być włączone.

## Pliki – co gdzie jest
| Folder / plik | Co robi |
|---|---|
| `index.html`, `styl.css` | strona gry i wygląd okienek |
| `src/main.js` | „klej”: pętla gry, chodzenie, menu START, ekran tytułowy |
| `src/dane/` | **same dane**: Kulfony i ruchy (`kulfony.js`, Zarzecze: `kulfony-kraina.js`), mapy i postacie (`mapy.js`, Zarzecze: `mapy-zarzecze.js`, Hrubieszawa: `mapy-rozdz5.js`, Wulkanowo: `mapy-rozdz6.js`, Mroźnica: `mapy-rozdz7.js`, Orle Szczyty: `mapy-rozdz8.js`, Liga: `mapy-rozdz9.js`), obrazki pikseli (`szablony.js`) |
| `src/logika/` | **zasady gry bez rysowania**: walka, statystyki, zapis, świat (kolizje, trenerzy, trawa), fabuła |
| `src/grafika/` | **rysowanie 3D** (Three.js): gładkie bryły, mapa, pogoda, postacie, arena walki, jakość i FPS |
| `src/ui/` | okienka (dymki, menu, drużyna, plecak, sklep, KULFODEKS) i sterowanie |
| `src/grafika/rzezba.js`, `src/grafika/kulfony3d.js`, `src/grafika/modele-*.js` | gładkie modele Kulfonów: silnik „plasteliny”, wybór modelu i ozdoby ewolucji, przepisy na każdy gatunek |
| `src/grafika/portrety.js` | zdjęcia modeli 3D do menu, Kulfodeksu i kart |
| `src/grafika/ataki.js`, `src/grafika/pomoc3d.js` | animacje zwykłych ataków, po jednej na ruch (ślady pazurów, bąbelki, fala…) i wspólne obliczenia |
| `src/grafika/popisowe.js` | wielkie animacje najmocniejszych ruchów każdego typu (ocean ognia, wielka fala, głowa smoka…) |
| `src/logika/areny.js`, `src/grafika/areny.js` | tła walki: wybór według terenu i rysowanie |
| `src/dane/mapy-miejsca.js`, `src/logika/fabula-miejsca.js` | miejsca z nagrodami: mapy i przebieg |
| `src/dzwiek.js` | kiedy i co gra: muzyka z wyprzedzeniem 0,7 s, efekty w stylu Game Boya |
| `src/dane/piosenki.js` | nuty, akordy i aranżacje (kto co gra) oraz brzmienia miejsc: łąka, śnieg, jaskinia, ogień, morze |
| `src/logika/aranz.js` | układa z tego listę nut dla każdego instrumentu; `miejsceMapy()` wybiera brzmienie mapy (pole `brzmienie` albo teren) |
| `src/orkiestra.js` | instrumenty liczone na żywo, bez plików z nagraniami |
| `src/logika/walka2.js` | walka 2 na 2 (bracia przeciw trenerowi albo dwóm dzikim) – sama logika, testowana w Node |
| `src/dane/zmiany.js`, `src/logika/zmiany.js` | lista zmian (okno CO NOWEGO?) i numer wersji gry |
| `src/logika/pojedynek.js` | pojedynek braci 1 na 1 (sparing na kopiach drużyn) – sama logika |
| `src/online.js`, `src/siec/` | gra online: konto i zapis w chmurze (`konto.js`), kanał na żywo – Supabase albo lokalny do testów (`kanal.js`), widzenie innych graczy i panel taty (`online.js`) |
| `supabase/k2_schema.sql` | tabela zapisów i reguły bezpieczeństwa części 2 (do wklejenia w SQL Editor) |
| `supabase/k2_rodzina.sql` | nagrody za obowiązki, prezenty i wydarzenia taty – osobne dla części 2 (do wklejenia w SQL Editor) |
| `vendor/supabase/` | biblioteka Supabase 2.119 (ta sama co w części 1) |
| `vendor/three/` | biblioteka Three.js r187 (kopia lokalna – gra nie zależy od cudzych serwerów) |
| `tests/` | testy (opis niżej) |

Dlaczego logika jest oddzielona od rysowania? Bo wtedy zasady gry (walka, zapis, fabuła) da się sprawdzić automatycznie w kilka sekund,
bez przeglądarki – i łatwo kiedyś zmienić grafikę bez psucia zasad. Walka i fabuła „rozmawiają” z ekranem przez jeden obiekt – **port**
(opis na górze `src/logika/walka.js`).

## Testy
```
node tests/sprawdz.mjs          # składnia wszystkich plików, walidator map, 74 testy logiki (≈4 s)
node tests/sprawdz.mjs --e2e    # + przejście etapu 1, testy rozdziałów 1–9 i gry po finale w przeglądarce test online w 3 kartach i test funkcji taty (Playwright, ≈32 min)
```
- `tests/walidator-map.mjs` – wymiary map, znane kafle, budynki i drzwi, przejścia z drogą powrotną, osiągalność wszystkiego od startu, czy każdy Kulfon da się zdobyć.
- `tests/logika.test.mjs` – walka, łapanie, przegrana, zapis i naprawa zepsutych zapisów, trenerzy, fabuła od profesora do wujka Jacka, **symulacja balansu** (czy każdy starter ma szansę z trenerami).
- `tests/e2e.mjs` – gra przechodzi etap 1 jak gracz (aż do tratwy) i mierzy FPS na każdej mapie.
- `tests/e2e-zarzecze.mjs` – rozdziały 1–4: zrzuty i FPS z każdej mapy, zboże, dźwignie w kopalni, regaty, PIEŚŃ FAL.
- `tests/e2e-hrubieszawa.mjs` – rozdział 5: zrzuty i FPS, pościg za Puszkiem, odznaka, miotła i kod, bariera w laboratorium, boss.
- `tests/e2e-liga.mjs` – rozdział 9: Droga Zwycięzców, hol, 5 komnat przez drzwi jak gracz, Czempion, prezenty.
- `tests/e2e-po-finale.mjs` – gra po finale: most, klon złapany ZŁOTĄ KULĄ, rewanż z Haliną (raz dziennie), pełny KULFODEKS u profesora.
- `tests/e2e-szczyty.mjs` – rozdział 8: droga na szczyty, zrzuty i FPS, Zenon, finał 2 na 2 z sojusznikiem, ORROS.
- `tests/e2e-mroznica.mjs` – rozdział 7: droga na przełęcz, zrzuty i FPS, jazda po lodzie, Ola, róg, Roza, mamut.
- `tests/e2e-wulkanowo.mjs` – rozdział 6: zamknięta i otwarta droga na północ, zrzuty i FPS, Kowal Bogdan, strażnik, pochodnie, smok.
- Balans liderów: test symuluje po 150 walk „rozsądnego dziecka” (starter + 2 Kulfony z okolicy, 3 mikstury) z każdym liderem – każdy starter musi mieć ≥ 25% szans, a lider nie może być za łatwy (średnio ≤ 95%).
- `tests/e2e-online.mjs` – trzy karty (FRANEK, TYMEK, TATA) na kanale lokalnym: widzą się, ruch brata, NPC taty znika, prezenty, niewidzialność, zapis „w chmurze”, podgląd taty. Prawdziwego Supabase test nie dotyka (adres `?siec=lokalna&konto=franek`).
- `tests/e2e-tata.mjs` – funkcje taty: obowiązek (zgłoszenie → zaliczenie → bonus), walka z tatą, 2× PD, czat, przywołanie, wiadomość dla syna poza grą, przełączenie na podgląd, klawisz 1, STAN CHŁOPCÓW.
- `tests/e2e-poprawki.mjs` – poprawki z przeglądu 2.15.1: bracia razem pokonują Czempiona 2 na 2 i OBAJ zostają Czempionami, przywołanie do ściany ląduje na wolnym polu, NOWA GRA z zajętym imieniem pyta przed nadpisaniem.
- `tests/e2e-drobne.mjs` – reszta przeglądu 2.15.2: bufory karty graficznej nie rosną przy zmianach mapy, CO DALEJ? i POMOC w menu, pad do gry, zapis w chmurze przy chowaniu karty, wymiana z potwierdzeniem, wyjście gospodarza walki 2 na 2, konsola bez narzędzi na zwykłej stronie.
- `tests/e2e-walki-online.mjs` – walki online 2.17: drużyna w trawie walczy 2 na 2 z dwoma dzikimi (TYMEK łapie jednego KULFOKULĄ), pojedynek FRANEK–TYMEK po przyjęciu wyzwania (drużyny po sparingu bez zmian).
- `tests/e2e-ruchy.mjs` – ruchy popisowe w prawdziwych walkach: SMOCZY ODDECH na dzikim Kulfonie, pojedynek z RZEKĄ LAWY i NURKOWANIEM (obaj bracia widzą te same animacje).
- `tests/e2e-mysz.mjs` – sterowanie myszką: chodzenie za kursorem, puszczenie, obchodzenie przeszkód, drzwi, rozmowa, klikanie osób i skrzyń obok, kursor poza oknem gry, pierwszeństwo klawiatury.
- `tests/e2e-telefon.mjs` – udawany iPhone (poziomo) i Android (pionowo) z prawdziwym dotykiem: wielkość obrazu, okna obok sterowania, gałka tylko w liniach prostych, dwa palce naraz, menu, walka, pełny ekran.
- GitHub Actions uruchamia szybkie testy przy każdym PR (`.github/workflows/testy.yml`).

## Mapa świata (2.16.0)
- **Menu START → MAPA:** plan Zarzecza z miejscami, w których gracz już był. Obok nich szare „???” – sąsiednie miejsca, do których jeszcze nie dotarł; dalszych miejsc nie widać wcale.
- Czerwona migająca ramka i ★ = tu jesteś (w domu, Kulfocentrum albo laboratorium – na mieście, w którym ten budynek stoi). ✚ = miasto z Kulfocentrum, niebieska kratka = rejs łódką.
- W grze online widać też imiona braci i taty – ale tylko w miejscach, które już znasz. Tata widzi cały świat.
- Zapis pamięta odwiedzone miejsca. Starsze zapisy (sprzed 2.16.0) odtwarzają je z postępu fabuły – pokażą się też boczne ścieżki, na które syn mógł jeszcze nie zajrzeć.
- Nowa mapa „na zewnątrz” = jeden wpis w `UKLAD` w `src/logika/mapa-swiata.js` (test w `tests/logika.test.mjs` pilnuje, żeby żadnej nie zabrakło).
- `tests/e2e-mapa.mjs` – mapa w przeglądarce: początek gry, odkrywanie nowych miejsc, gwiazdka w budynku, połowa gry, zapis.

## Lista zmian po aktualizacji (od 2.18.0)
- Przy pierwszym uruchomieniu po aktualizacji każdy gracz widzi raz okno **CO NOWEGO?** z listą zmian. Kto przez kilka aktualizacji nie grał, dostaje wszystkie, które go ominęły (najwyżej 3 najnowsze). Nowy gracz (NOWA GRA) listy nie widzi – dla niego wszystko jest nowe.
- Listę można obejrzeć jeszcze raz: START → OPCJE → CO NOWEGO?
- To, co gracz już widział, pamięta jego zapis gry (`G.zmiany`), więc w grze online lista nie wyskoczy drugi raz na innym komputerze.
- **Nowa wersja gry = nowy wpis na górze `src/dane/zmiany.js`.** Numer wersji gry jest brany z tego wpisu, więc nie da się wydać wersji bez listy zmian.
- `tests/e2e-zmiany.mjs` – lista w przeglądarce: stary zapis, drugie uruchomienie, nowy gracz, gra online, podgląd taty, OPCJE.

## Szukanie ukrytych przedmiotów
- **Spacja przed szafą, półką, łóżkiem, doniczką, kamieniem, skałą albo dziwnym (fioletowym) drzewem** – czasem coś tam leży: KULFOKULE, MIKSTURY, OŻYWIACZE, monety… Razem 73 schowki w całej krainie.
- Na zewnątrz i w jaskiniach nieznaleziony schowek ma mały **złoty błysk**, który gaśnie po znalezieniu. W domach podpowiedzi nie ma – trzeba zaglądać.
- Każdy schowek działa **raz dla każdego gracza**: Franek i Tymek mają osobne skarby. Gra pokazuje „Znalezione skarby: 5 z 73”, a za komplet daje ZŁOTĄ KULĘ.
- Schowki leżą tylko na kaflach, które już wcześniej blokowały drogę, więc stare zapisy działają bez zmian. Znalezione zapisują się jako flagi `skarb_<id>`.
- **Nowy schowek** = jedna linijka w `src/dane/schowki.js` (mapa, współrzędne, przedmiot, ile). Walidator map sprawdza, czy da się przed nim stanąć. Zasady: `src/logika/schowki.js`.
- `tests/e2e-schowki.mjs` – szafa, drzewo, kamień i skała w przeglądarce, zapis w chmurze, osobne skarby braci.

## Lina awaryjna i przedmioty trzymane

- **LINA AWARYJNA** (300 KD, w sklepach od zbudowania tratwy): START → PLECAK → LINA wyprowadza prosto na dwór z jaskini, laboratorium, latarni, kaldery, legowiska… Działa raz. Gdzie nie ma z czego uciekać (zwykłe drogi, domy, Liga), gra odmawia i lina się nie zużywa. W walce liny użyć się nie da.
- **Przedmioty trzymane:** jeden Kulfon trzyma jeden przedmiot. START → KULFONY → wybierz Kulfona → PRZEDMIOT (albo START → PLECAK → przedmiot). Przedmiot się nie zużywa, można go zabrać lub zamienić, idzie z Kulfonem do SKRZYNKI i na wymianę.

| Przedmiot | Co daje | Skąd |
|---|---|---|
| CZERWONA OPASKA | ATAK +15% | sklep po ODZNACE KŁOSA, 1500 KD |
| DREWNIANA TARCZA | OBRONA +15% | wujek Jacek (raz), sklep po ODZNACE KAMIENIA, 1500 KD |
| SZYBKIE TRAMPKI | SZYBKOŚĆ +20% | sklep po ODZNACE FALI, 1500 KD |
| TERMOS Z ZUPĄ | co turę walki leczy 1/16 PŻ | babcia Danusia (raz, po zbudowaniu tratwy), sklep po ODZNACE WIATRU, 2500 KD |
| MĄDRA KSIĄŻKA | +50% PD | profesor za 10 złapanych gatunków (raz), sklep po ODZNACE METROPOLII, 4000 KD |
| CZTEROLISTNA KONICZYNA | raz na walkę ratuje przed zemdleniem (1 PŻ) | profesor za 30 złapanych gatunków |

- Bonusy do statystyk liczy `przelicz()` w `src/logika/kulfon.js`, więc działają tak samo w walce 1 na 1, 2 na 2, w pojedynku i na karcie Kulfona.
- **Nowy przedmiot** = wpis w `src/dane/przedmioty-trzymane.js`. **Nowa mapa, z której ma wyprowadzać lina** = pole `lina: true` (wnętrze z drzwiami) albo `lina: { mapa, x, y, kier }`; dobre pole wyjścia sprawdza walidator map.
- Pliki: `src/logika/trzymane.js`, `src/logika/lina.js`. Test: `node tests/e2e-przedmioty.mjs`.

## Miejsca z nagrodami

Sześć bocznych miejsc, do których można zajrzeć po drodze. Nie są potrzebne do ukończenia gry. W każdym są walki (PD), Kulfony do złapania, a na końcu **ZŁOTA SKRZYNIA**, którą każdy gracz otwiera raz.

| Miejsce | Skąd się wchodzi | Kulfony od poziomu | Na czym polega | Skarb |
| --- | --- | --- | --- | --- |
| ŚWIETLISTA GROTA | DROGA DO RADZYNIOWA, północ | 5 | jaskinia, strażnik KRYSZTAŁEK | 500 KD, 5 KULFOKUL, LINA |
| WIEŻA WICHRÓW | KAMIENNY WĄWÓZ, północ | 15 | trzy piętra, na każdym trener | 1200 KD, 5 KULFOKUL, TRAMPKI |
| WYSPA SKARBÓW | REJS NA WYSPĘ MGIEŁ, w połowie na północ | 22 | trzy wskazówki, sześć kopców | 2000 KD, 10 KULFOKUL |
| DOM LUSTER | PARK w Hrubieszawie | 30 | labirynt luster i SOBOWTÓR | 2500 KD, 5 SUPERKUL |
| OGNISTA JASKINIA | DYMNE PUSTKOWIA | 35 | dwa poziomy między lawą | 3000 KD, 5 SUPERKUL, TERMOS |
| KRYSZTAŁOWA GROTA | ORLE SZCZYTY | 45 | zagadka lodowa | 4000 KD, ZŁOTA KULA, KONICZYNA |

- **Mapy i nagrody:** `src/dane/mapy-miejsca.js`. Skrzynia z kilkoma rzeczami naraz to pole `nagroda: { kd, przedmioty: { kula: 5 } }`; `zlota: true` zmienia tylko wygląd.
- **Co się dzieje:** `src/logika/fabula-miejsca.js`. **Strażnik** (`straznik: true`) to dziki Kulfon na mapie. Znika na zawsze dopiero pokonany albo złapany; po ucieczce i po przegranej dalej pilnuje.
- **SOBOWTÓR** to kopia trzech najsilniejszych Kulfonów gracza, o poziom słabsza, więc walka zawsze jest wyrównana. Przegrana nic nie kosztuje, a rewanż jest raz dziennie.
- **Lustra** to pary pól w `lustra: [['6,9', '4,7'], …]`. Oba lustra z pary mają ten sam kolor.
- START → CO DALEJ? podpowiada skarb, jeśli gracz był już obok, a jego Kulfony są dość silne.
- Testy: zasady w `tests/logika.test.mjs`, przejście wszystkich miejsc w przeglądarce: `node tests/e2e-miejsca.mjs`.

## Ścieżki i przejścia
- **Ścieżki** mają ciemny brzeg i kamyki, więc widać je także na piasku, śniegu i popiele; w mieście to asfalt z białymi kreskami. Na każdej mapie droga łączy wszystkie wyjścia i drzwi domów (pilnuje tego test logiki). Przez wysoką trawę w poprzek drogi prowadzi wydeptany pas – dzikie Kulfony dalej tam siedzą.
- **Wyjście z mapy:** biała strzałka na ziemi, dwa słupki z zielonymi lampami i szyld z nazwą miejsca, gdy gracz jest blisko. **Zamknięte:** czerwony X, szlaban, czerwone lampy i kłódka na szyldzie. Szlaban znika sam, gdy fabuła otworzy drogę.
- Domy podpisują się, gdy gracz stoi przy drzwiach; w budynkach strzałka i szyld WYJŚCIE pokazują drogę na dwór.
- Kod: `src/logika/drogi.js` (gdzie droga, dokąd przejście – bez rysowania), `src/grafika/przejscia3d.js` (strzałki, słupki, szyldy), `sciezka()` w `src/grafika/swiat3d.js`. Nowa mapa dostaje to wszystko sama z listy `przejscia`.
- `tests/e2e-przejscia.mjs` – szlaban i jego otwarcie, szyld tylko z bliska, przejście na drugą mapę, pamięć karty graficznej.

## Legowisko upiornej świnki (2.20.0)

Dodatkowa, nieobowiązkowa plansza przy SZLAKU NADMORSKIM (między Skałkowem a Portowem).

- **KAMILEK.** Na szlaku gra zatrzymuje gracza, podbiega przestraszony chłopiec, ostrzega przed duchem i ucieka. Dopiero wtedy między skałami pokazuje się ścieżka ze strzałkami (flaga `kamilek`, ukryte pola w `zmiany: [{ bez: 'kamilek', … }]`).
- **Nawiedzona plansza.** CHRUMAS, WENGLIN i WĄSACZ atakują częściej, nie uciekają i nie da się ich łapać ani karmić (nic wtedy nie przepada z plecaka).
- **WENGLIN – ZAMROŻENIE:** chowa się przed atakami innych i do końca tury nie dostaje obrażeń; nie działa dwa razy pod rząd. **WĄSACZ – TRYKANIE:** mocny atak, w 20% trafień przestrasza (przeciwnik traci odrobinę ATAKU do końca walki).
- **PYSIEK**, duch świnki: boss na poziomie 21. Nie da się go złapać, więc nie liczy się do KULFODEKSU (lista `ZLAPALNE`). Przegrana nic nie psuje, można wrócić.
- **Po wygranej** (flaga `pysiek_pokonany`) plansza robi się kolorowa, a świnki łapie się jak CHRUMASA: MARCHEWKA, osłabienie, KULFOKULA. KAMILEK daje 3 marchewki, a potem po jednej, gdy się skończą.

Pliki: `src/dane/mapy-upiorne.js` (mapa), `src/logika/fabula-upiorne.js` (teksty i przebieg), `src/logika/walka.js` (zasady walki). Test: `node tests/e2e-upiorne.mjs`. Każdy z braci ma swoją planszę: gdy jeden pokona PYŚKA, u drugiego nadal straszy.

## TYRANOKULFOS i mama Ania (2.22.0)

Scena fabularna na DYMNYCH PUSTKOWIACH (pierwsza droga po laboratorium w Hrubieszawie) i boczna dolina tuż przed PAŁACEM LIGI.

- **Scena** zaczyna się sama po paru krokach (raz w grze, flaga `tyrano_spotkany`): olbrzym zagradza drogę i ryczy, z nieba przylatuje mama Ania, a gracz ogląda walkę LOGOKULFONA po MEGA EWOLUCJI. Okna w tej walce zamykają się same, spacja je przyspiesza. Kto był już dalej, zobaczy scenę na jednej z następnych dróg, najpóźniej na DRODZE ZWYCIĘZCÓW.
- **Walka mamy to scenariusz, nie prawdziwa walka:** nic nie jest losowane, mama zawsze wygrywa ZABAWĄ, a drużyna gracza nic nie traci (na koniec mama ją leczy).
- **DOLINA TYRANOKULFOSA:** ścieżka na wschód od DROGI ZWYCIĘZCÓW. Legenda na poziomie 60, każda statystyka bazowa wyższa niż u wszystkich innych Kulfonów (pilnuje tego test). Słaby na LÓD, WRÓŻKI i SMOKI. Po nieudanej walce wraca po wizycie w KULFOCENTRUM.
- **LOGOKULFON** należy do mamy (pole `mamy: true`): nie da się go złapać i nie liczy się do KULFODEKSU.
- **Wygląd** obu olbrzymów to modele `tyran` i `malpa` w `src/grafika/modele-inne.js` (patrz „Gładkie Kulfony 3D”).

Pliki: `src/logika/fabula-tyranokulfos.js` (scena i walka mamy), `src/dane/mapy-tyran.js` (dolina), nowe ataki na końcu `src/grafika/ataki.js`. Test: `node tests/e2e-tyranokulfos.mjs`.

## Babcia Jola i NERO (2.23.0)

Scena na początku DROGI ZWYCIĘZCÓW (trzy kroki za wejściem z Gniazdowa, nie da się jej ominąć). Raz w grze dla każdego gracza.

- **Przebieg:** babcia Jola spaceruje z NERO i prosi o pomoc w sprzątaniu, rozmowę przerywa LABRAPIESEŁ. Na arenie najpierw stoi NERO i używa ruchu STRACH I PANIKA, potem do tej samej walki wchodzi drużyna gracza.
- **NERO to pies, nie Kulfon** (pole `pies: true`): nie da się go złapać i nie ma go w KULFODEKSIE. Jest w tabeli gatunków tylko dlatego, że staje na arenie.
- **LABRAPIESEŁ** (poziom 52) to zwykły nowy Kulfon: można go złapać w tej walce albo później w trawie na DRODZE ZWYCIĘZCÓW. Z walki o NERO nie można uciec. Po przegranej babcia czeka dalej.
- **Nagroda:** 5000 KD i **STAROŻYTNA KULFOKULA**. Łapie każdego dzikiego Kulfona na 100%, nie da się jej kupić ani dostać w prezencie, w plecaku może być najwyżej jedna (pole `jedyna: true`), a gra pyta przed rzutem.

Pliki: `src/logika/fabula-jola.js` (scena), opcje `wstep` i `bezUcieczki` w `src/logika/walka.js`. Test: `node tests/e2e-jola.mjs`.

## Gładki świat, słońce i pogoda
Świat nie składa się już z kostek. Każde drzewo, dom i postać to **siatka trójkątów** o zaokrąglonych krawędziach. Gładkość bierze się głównie z **cieniowania**: każdy róg trójkąta pamięta, w którą stronę „patrzy” powierzchnia (to tzw. *normalna*), a karta graficzna płynnie miesza światło między rogami. Dlatego kula z 180 trójkątów wygląda na okrągłą.

- **Ziemia i woda** (`teren.js`): mapa pól (trawa, ścieżka, woda…) zamienia się w malutki, rozmyty obrazek. Program na karcie graficznej (*shader*) miesza według niego kolory, stąd miękkie brzegi ścieżek i plaż. Zasady chodzenia się nie zmieniły, dalej liczą się pola.
- **Pory dnia** (`src/logika/pogoda.js`): doba w grze trwa 24 minuty, w tym 15 minut dnia i 3 minuty nocy.
- **Pogoda**: słońce, wiatr z liśćmi, chmury, deszcz (kałuże, kręgi na wodzie, potem tęcza), burza, mgła, śnieg, zamieć, a na wulkanie popiół. Zmienia się co 4 minuty. Od grudnia do lutego zamiast deszczu pada śnieg. Pogoda to tylko wygląd, nie wpływa na walki.
- **Online obaj bracia widzą to samo**, choć gra niczego o pogodzie nie wysyła. Wynika ona z zegara: ta sama chwila daje ten sam wynik.
- **Wyłącznik**: START → OPCJE → POGODA I PORY DNIA. Wyłączone = zawsze słoneczny dzień.
- **Stała pogoda na mapie**: pole `pogoda` w danych mapy, np. `pogoda: 'mgla'`. Rodzaje są w `OPISY` w `src/logika/pogoda.js`.
- **Niska jakość** rysuje mniej trójkątów i nie liczy cieni. Zadziała w pełni po wejściu na następną mapę.

| Plik | Co robi |
|---|---|
| `src/grafika/ksztalty.js` | zaokrąglony klocek, kula, walec, źdźbło; `POKRETLA` = wspólne ustawienia (wiatr, śnieg, mokro) dla całego świata |
| `src/grafika/teren.js` | ziemia, woda, lawa, kałuże |
| `src/grafika/swiat3d.js` | co stoi na polu mapy: drzewa, domy, wnętrza |
| `src/grafika/ludzie3d.js` | ludzie; nowa postać dostaje dodatki (czapka, okulary, broda…) w `CECHY` |
| `src/logika/pogoda.js`, `src/grafika/pogoda.js` | kiedy jaka pogoda i jak ją narysować |

Test: `node tests/e2e-pogoda.mjs`. W konsoli przeglądarki (F12) można obejrzeć dowolną pogodę: `KULFONY2.scena3d.pogoda.wymus({ rodzaj: 'burza', godzina: 20 })`, a `wymus(null)` wraca do normalnej.

## Uruchomienie u siebie
Moduły JavaScript nie działają po dwukliku w plik (adres `file://`), potrzebny jest mały serwer:
`python -m http.server 8000` w folderze gry, potem w przeglądarce `http://localhost:8000`.

## GitHub Pages (jednorazowo, po pierwszym połączeniu PR)
Settings → Pages → Source: **Deploy from a branch** → Branch: **main**, folder **/ (root)** → Save. Po 1–2 minutach gra jest pod adresem z góry.
Po każdej aktualizacji GitHub Pages może przez ~10 minut podawać stare pliki – wtedy w grze **Ctrl+F5**.
