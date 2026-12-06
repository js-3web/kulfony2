# KULFONY 2 – Nowa wyprawa

Druga część gry KULFONY dla Franka i Tymka – tym razem w **wokselach** (świat z klocków w 3D), w przeglądarce.
Część 1 (Game Boy 2D) żyje dalej osobno: [js-3web/kulfony](https://github.com/js-3web/kulfony). Gra online używa **tych samych kont** (franek, tymek, tata) i tego samego projektu Supabase, ale **własnych tabel** (`k2_*`) i własnego kanału – tabel części 1 nie dotyka.

**Zagraj:** https://js-3web.github.io/kulfony2/ (po włączeniu GitHub Pages – patrz niżej)

## Etap 1 – co już jest
- **Kulfonowo** (miasto startowe jak w prototypie): dom z mamą Anią, laboratorium profesora Gałązki, Kulfocentrum ze sklepem, tata Jarek na ulicy.
- **Droga do Radzyniowa**: wysoka trawa z dzikimi Kulfonami, strumień z mostkiem, dwóch trenerów (Marek, Zosia), skrzynia z miksturami.
- **Radzyniowo**: dom **babci Danusi** (leczy pierogami, daje PIERÓG BABCI ×3, jest punktem powrotu po przegranej), **warsztat wujka Jacka**, sklepik, pies Pysiulec, trener Bartuś.
- **Zamknięte przejście dalej**: most przez WIELKĄ RZEKĘ na wschodzie Radzyniowa zabrała burza. Wujek Jacek buduje nowy – po wygranej walce z nim gra pokazuje „KONIEC ETAPU 1”. Tu zacznie się etap 2.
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

## Sterowanie
Strzałki/WASD – chodzenie · Spacja/Z – A (rozmowa, wybór) · X/Esc – B (wróć) · Enter – menu START · M – dźwięk · F – licznik klatek (FPS) · kółko myszy – przybliżenie.
Na ekranie dotykowym pojawia się krzyżak i przyciski A/B/START.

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
| `src/dane/` | **same dane**: Kulfony i ruchy (`kulfony.js`), mapy i postacie (`mapy.js`), obrazki pikseli (`szablony.js`) |
| `src/logika/` | **zasady gry bez rysowania**: walka, statystyki, zapis, świat (kolizje, trenerzy, trawa), fabuła |
| `src/grafika/` | **rysowanie 3D** (Three.js): klocki, mapa, postacie, arena walki, jakość i FPS |
| `src/ui/` | okienka (dymki, menu, drużyna, plecak, sklep, KULFODEKS) i sterowanie |
| `src/dzwiek.js` | muzyka i efekty w stylu Game Boya (syntezator z części 1, nowe melodie) |
| `src/logika/walka2.js` | walka 2 na 2 (bracia przeciw trenerowi) – sama logika, testowana w Node |
| `src/online.js`, `src/siec/` | gra online: konto i zapis w chmurze (`konto.js`), kanał na żywo – Supabase albo lokalny do testów (`kanal.js`), widzenie innych graczy i panel taty (`online.js`) |
| `supabase/k2_schema.sql` | tabela zapisów i reguły bezpieczeństwa części 2 (do wklejenia w SQL Editor) |
| `vendor/supabase/` | biblioteka Supabase 2.119 (ta sama co w części 1) |
| `vendor/three/` | biblioteka Three.js r187 (kopia lokalna – gra nie zależy od cudzych serwerów) |
| `tests/` | testy (opis niżej) |

Dlaczego logika jest oddzielona od rysowania? Bo wtedy zasady gry (walka, zapis, fabuła) da się sprawdzić automatycznie w kilka sekund,
bez przeglądarki – i łatwo kiedyś zmienić grafikę bez psucia zasad. Walka i fabuła „rozmawiają” z ekranem przez jeden obiekt – **port**
(opis na górze `src/logika/walka.js`).

## Testy
```
node tests/sprawdz.mjs          # składnia wszystkich plików, walidator map, 16 testów logiki (≈2 s)
node tests/sprawdz.mjs --e2e    # + przejście całego etapu w przeglądarce i test online w 3 kartach (Playwright, ≈6 min)
```
- `tests/walidator-map.mjs` – wymiary map, znane kafle, budynki i drzwi, przejścia z drogą powrotną, osiągalność wszystkiego od startu, czy każdy Kulfon da się zdobyć.
- `tests/logika.test.mjs` – walka, łapanie, przegrana, zapis i naprawa zepsutych zapisów, trenerzy, fabuła od profesora do wujka Jacka, **symulacja balansu** (czy każdy starter ma szansę z trenerami).
- `tests/e2e.mjs` – gra przechodzi etap 1 jak gracz i mierzy FPS na każdej mapie.
- `tests/e2e-online.mjs` – trzy karty (FRANEK, TYMEK, TATA) na kanale lokalnym: widzą się, ruch brata, NPC taty znika, prezenty, niewidzialność, zapis „w chmurze”, podgląd taty. Prawdziwego Supabase test nie dotyka (adres `?siec=lokalna&konto=franek`).
- GitHub Actions uruchamia szybkie testy przy każdym PR (`.github/workflows/testy.yml`).

## Uruchomienie u siebie
Moduły JavaScript nie działają po dwukliku w plik (adres `file://`), potrzebny jest mały serwer:
`python -m http.server 8000` w folderze gry, potem w przeglądarce `http://localhost:8000`.

## GitHub Pages (jednorazowo, po pierwszym połączeniu PR)
Settings → Pages → Source: **Deploy from a branch** → Branch: **main**, folder **/ (root)** → Save. Po 1–2 minutach gra jest pod adresem z góry.
Po każdej aktualizacji GitHub Pages może przez ~10 minut podawać stare pliki – wtedy w grze **Ctrl+F5**.
