// =====================================================================
// CO DALEJ? (2.15.2) – jedno zdanie podpowiedzi, dokąd iść. Po kilku dniach
// przerwy łatwo zapomnieć, na czym się skończyło. Patrzymy na znaczniki
// fabuły (G.flagi) po kolei i zwracamy pierwszy niespełniony krok.
// Czysta logika – testowana w Node (tests/logika.test.mjs).
// =====================================================================
import { ODZNAKI, ileOdznak } from './fabula-zarzecze.js';
import { MIEJSCA } from '../dane/mapy-miejsca.js';

// [warunek spełniony?, podpowiedź gdy NIE, znaczniki do „naprawy” przez tatę] – w kolejności fabuły.
// Naprawa (panel taty → NAPRAW POSTĘP): tata może oznaczyć bieżący krok jako zrobiony, gdy syn
// utknie przez błąd gry. Pierwszego Kulfona tak nie da – na to jest PREZENT → KULFON.
const KROKI = [
  [G => G.flagi.starter, 'Idź do laboratorium PROFESORA GAŁĄZKI w KULFONOWIE i wybierz pierwszego Kulfona.'],
  [G => G.flagi.jacek_pokonany, 'Idź na wschód do RADZYNIOWA. WUJEK JACEK w warsztacie chce sprawdzić, czy umiesz walczyć.', ['jacek_rozmowa', 'jacek_pokonany']],
  [G => G.flagi.tratwa || (G.flagi.deska_babcia && G.flagi.deska_sklep), 'Zbierz dwie DESKI na tratwę: jedną od BABCI DANUSI, drugą ze SKLEPIKU w Radzyniowie.', ['deska_babcia', 'deska_sklep']],
  [G => G.flagi.tratwa, 'Masz obie DESKI – zanieś je WUJKOWI JACKOWI.', ['tratwa']],
  [G => G.flagi.odznaka_klosa, 'Przepłyń TRATWĄ WIELKĄ RZEKĘ (przy starym moście w Radzyniowie) i zdobądź ODZNAKĘ KŁOSA u GOSPODYNI HALINY w ZBOŻYCACH.', ['odznaka_klosa']],
  [G => G.flagi.zawal_usuniety, 'Idź na północ przez KAMIENNY WĄWÓZ do SKAŁKOWA. W kopalni trzeba NARAZ przełączyć dwie DŹWIGNIE – Sztygar podpowie jak.', ['zawal_usuniety']],
  [G => G.flagi.odznaka_kamienia, 'Górnicy uratowani! Teraz walcz o ODZNAKĘ KAMIENIA ze SZTYGAREM KAZIMIERZEM w Skałkowie.', ['odznaka_kamienia', 'kilof']],
  [G => G.flagi.regaty, 'Rozbij KILOFEM pękniętą skałę na wschód od Skałkowa i idź nad morze do PORTOWA. BOSMAN RYŚ czeka na regaty.', ['regaty']],
  [G => G.flagi.odznaka_fali, 'Wygrałeś regaty! Teraz walcz o ODZNAKĘ FALI z BOSMANEM RYSIEM w Portowie.', ['odznaka_fali', 'lodz']],
  [G => G.flagi.stacja_wylaczona, 'Płyń kutrem „RADZYNIANKA” (koniec pomostu w Portowie) na WYSPĘ MGIEŁ i wyłącz SZARĄ STACJĘ na wschodzie wyspy.', ['stacja_wylaczona']],
  [G => G.flagi.odznaka_wiatru, 'Światła zgasły! Walcz o ODZNAKĘ WIATRU z LATARNICZKĄ WANDĄ na Wyspie Mgieł.', ['odznaka_wiatru', 'piesn_fal']],
  [G => G.flagi.puszek_zlapany, 'Idź SZOSĄ z północy Portowa do HRUBIESZAWY. W PARKU MIEJSKIM pomóż MŁODEMU JARKOWI złapać psa PUSZKA.', ['puszek_1', 'puszek_2', 'puszek_zlapany']],
  [G => G.flagi.odznaka_metropolii, 'PUSZEK złapany! Walcz o ODZNAKĘ METROPOLII z MŁODYM JARKIEM w parku.', ['odznaka_metropolii']],
  [G => G.flagi.miotla || G.flagi.kod_lab, 'W DZIELNICY FABRYCZNEJ sprzątacz HENRYK zgubił MIOTŁĘ – poszukaj jej w skrzyni przy płocie.', ['miotla']],
  [G => G.flagi.kod_lab, 'Oddaj MIOTŁĘ sprzątaczowi HENRYKOWI w Dzielnicy Fabrycznej.', ['kod_lab']],
  [G => G.flagi.lab_zamkniety, 'Wejdź przez MAGAZYN do LABORATORIUM NOWOKULF i zatrzymaj ich ludzi.', ['lab_drzwi', 'pokonany_asystentka', 'lab_zamkniety']],
  [G => G.flagi.odznaka_ognia, 'Idź północnym wyjściem ze Śródmieścia przez DYMNE PUSTKOWIA do WULKANOWA. Walcz o ODZNAKĘ OGNIA z KOWALEM BOGDANEM.', ['odznaka_ognia']],
  [G => G.flagi.smok_obudzony, 'W KALDERZE (na północ od Wulkanowa) zapal 3 POCHODNIE – przyda się Kulfon typu OGIEŃ albo brat.', ['smok_obudzony']],
  [G => G.flagi.odznaka_lodu, 'Smok obudzony! Idź na wschód z WULKANOWA przez PRZEŁĘCZ do MROŹNICY. Walcz o ODZNAKĘ LODU z NARCIARKĄ OLĄ.', ['odznaka_lodu']],
  [G => G.flagi.rog, 'Odwiedź PASTERZA WOJTKA w Mroźnicy – ma coś, co budzi mamuty.', ['rog']],
  [G => G.flagi.mamut_obudzony, 'Wróć na PRZEŁĘCZ – z ODZNAKĄ LODU wejdziesz do LODOWEJ JASKINI. Obudź tam MAMUTA rogiem: SOL – MI – DO.', ['pokonany_roza2', 'mamut_obudzony']],
  [G => G.flagi.odznaka_szczytu, 'Idź na północ z Mroźnicy przez ORLE SZCZYTY do GNIAZDOWA. Walcz o ODZNAKĘ SZCZYTU z MISTRZEM GÓR ZENONEM.', ['odznaka_szczytu']],
  [G => G.flagi.pokonany_klonowski, 'Wejdź do ORLEGO GNIAZDA (na północ od Gniazdowa) i powstrzymaj dr. KLONOWSKIEGO – MŁODY JAREK ci pomoże.', ['pokonany_klonowski', 'orros_wolny']],
  [G => G.flagi.czempion, 'Idź DROGĄ ZWYCIĘZCÓW (na wschód od Gniazdowa) do LIGI ZARZECZA. Wygraj 4 komnaty i walkę z CZEMPIONEM. Kulfony powinny mieć ok. 55–60 poziom.', ['liga_1', 'liga_2', 'liga_3', 'liga_4', 'liga_5']]
];

export function biezacyKrok(G) {
  const i = KROKI.findIndex(([ok]) => !ok(G));
  return i < 0 ? null : { nr: i, tekst: KROKI[i][1], daj: KROKI[i][2] || null };
}
// Prezent od taty { kind: 'postep', payload: { krok } } – tylko gdy syn wciąż stoi na tym kroku
export function naprawPostep(G, krok) {
  const b = biezacyKrok(G);
  if (!b || b.nr !== krok || !b.daj) return null;
  for (const f of b.daj) G.flagi[f] = 1;
  if (b.daj.includes('smok_obudzony')) delete G.flagi.spi_drakokulfon;
  if (b.daj.includes('mamut_obudzony')) delete G.flagi.spi_mamutonis;
  if (b.daj.includes('orros_wolny')) delete G.flagi.spi_orros;
  const linie = ['TATA JAREK pomaga ci w wyprawie! Ten krok masz zaliczony.'];
  if (b.daj.includes('liga_5')) linie.push('Komnaty Ligi zaliczone. Porozmawiaj z CZEMPIONEM w Lidze, żeby odebrać tytuł!');
  const nast = biezacyKrok(G); if (nast) linie.push('Co dalej: ' + nast.tekst);
  return { linie, odswiez: true };
}

// 2.22: TYRANOKULFOS czeka w dolinie przy DRODZE ZWYCIĘZCÓW – przypominamy, gdy gracz może już tam dojść
const oTyranie = G => G.flagi.tyrano_spotkany && G.flagi.pokonany_klonowski && !G.flagi.zlapany_tyranokulfos ? ' TYRANOKULFOS czeka w DOLINIE na wschód od DROGI ZWYCIĘZCÓW, tuż przed PAŁACEM LIGI.' : '';

// 2.23: przegrana walka o NERA – babcia Jola dalej czeka na pomoc
const oNerze = G => G.flagi.jola_spotkana && !G.flagi.jola_nagroda ? ' BABCIA JOLA i NERO czekają na pomoc na początku DROGI ZWYCIĘZCÓW.' : '';

// Miejsca z nagrodami (mapy-miejsca.js): najdalsze, obok którego gracz już przechodził, na które jest dość silny
// i w którym nie otworzył jeszcze ZŁOTEJ SKRZYNI. Zwraca zdanie do CO DALEJ? albo null.
export function skarbPoDrodze(G) {
  const sila = Math.max(0, ...G.druzyna.map(m => m.lvl));
  const m = MIEJSCA.filter(m => (G.odwiedzone || {})[m.przy] && !G.flagi[m.skarb] && sila >= m.poz - 2).pop();
  return m ? 'A po drodze czeka SKARB! ' + m.gdzie + '. Dla Kulfonów od poziomu ' + m.poz + '.' : null;
}

export function coDalej(G) {
  const b = biezacyKrok(G); if (b) return b.tekst + oNerze(G) + oTyranie(G) + (G.flagi.kamilek && !G.flagi.pysiek_pokonany ? ' Możesz też sprawdzić, co straszy w legowisku przy SZLAKU NADMORSKIM.' : '');
  // po finale: gra po finale
  if (!G.flagi.kulfodeks_pelny) {
    const ile = Object.keys(G.zlapane || {}).length;
    return 'Jesteś CZEMPIONEM! Teraz: rewanże z liderami (raz dziennie), klony starterów w laboratorium NOWOKULF i pełny KULFODEKS (masz ' + ile + ').' + oTyranie(G);
  }
  return 'Przeszedłeś całą grę! Możesz walczyć w rewanżach z liderami, z tatą i z bratem.' + oTyranie(G);
}
export const POSTEP = G => ileOdznak(G) + ' z ' + ODZNAKI.length + ' odznak';
