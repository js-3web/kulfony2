// =====================================================================
// LEGOWISKO UPIORNEJ ŚWINKI (wersja 2.20) – teksty i przebieg. Bez rysowania.
// Mapa: src/dane/mapy-upiorne.js, zasady walki z nawiedzonymi świnkami: src/logika/walka.js.
// port.biegnij (postać przebiega po mapie) i port.muzyka są tylko w prawdziwej grze – w testach ich nie ma.
// =====================================================================
import { nawiedzona } from './swiat.js';
import { stworzKulfona } from './kulfon.js';

const dodaj = (G, id, ile) => { G.plecak[id] = (G.plecak[id] || 0) + ile; };
async function mowWszystko(port, linie) { for (const t of linie) await port.mow(t); }

// Kiedy wybiega KAMILEK? Na SZLAKU NADMORSKIM, w pasie drogi i plaży przed ukrytą ścieżką (raz w grze).
export const kamilekWybiega = G => G.mapa === 'nadmorski' && !G.flagi.kamilek && G.x >= 20 && G.x <= 28 && G.y >= 3 && G.y <= 10;

export const SKRYPTY_UPIORNE = {
  async kamilek(G, port) {
    if (port.muzyka) port.muzyka('duch');
    await port.mow('???: AAAAAA! RATUNKUUU!');
    // wybiega spomiędzy skał i staje obok gracza
    const obok = G.x === 24 ? [24, G.y - 1] : [G.x + (G.x < 24 ? 1 : -1), G.y];
    if (port.biegnij) { await port.biegnij('kamilek_biegnie', 'kamilek', [[24, 2], [24, obok[1]], obok]); G.kier = G.x === 24 ? 'up' : G.x < 24 ? 'right' : 'left'; }
    await mowWszystko(port, ['KAMILEK: Nie idź tam! Tam… tam… tam jest DUCH!', 'Chciałem tylko pogłaskać świnki morskie w legowisku. A tu nagle coś BIAŁEGO jak nie zapiszczy: UUUIIIIK!',
      'Wszystkie świnki się wściekły i rzucają się na ludzi! Ja uciekam do domu!']);
    if (port.biegnij) await port.biegnij('kamilek_biegnie', 'kamilek', [obok, [Math.max(0, G.x - 14), obok[1]]]);
    G.flagi.kamilek = 1;
    if (port.odswiezMape) port.odswiezMape();   // skały się rozstępują: ścieżka i strzałka
    if (port.muzyka) port.muzyka();
    await mowWszystko(port, ['Zniknął tak szybko, jak się pojawił…', 'Zaraz, zaraz. Między skałami jest ŚCIEŻKA, której przedtem nie było widać! Idź za STRZAŁKĄ na północ.']);
    port.zapisz();
  },

  async upiornaTabliczka(G, port) {
    if (nawiedzona(G.mapa, G.flagi)) return mowWszystko(port, ['LEGOWISKO ŚWI… (ktoś wydrapał pazurkami resztę napisu)', 'Pod spodem świeci blady napis: „UCIEKAJ, PÓKI MOŻESZ. PODPISANO: PYSIEK”']);
    return mowWszystko(port, ['WESOŁE LEGOWISKO ŚWINEK MORSKICH', 'Mieszkają tu CHRUMASY, WENGLINY i WĄSACZE. Dzikie świnki lubią MARCHEWKI!', 'PYSIEK pilnuje ich z góry.']);
  },

  async pysiek(G, port) {
    await mowWszystko(port, ['Nad starym gniazdem unosi się biała, przezroczysta świnka…', 'PYSIEK: UUUIIIIK! Kto śmie wchodzić do MOJEGO legowiska?!']);
    const c = await port.wybierz(['WALCZ Z DUCHEM', 'JESZCZE NIE'], { tytul: 'To walka z bossem. Twoje Kulfony są gotowe?' });
    if (c !== 0) return port.mow('PYSIEK: Uciekaj, uciekaj… Uuu!');
    const w = await port.walka({ dziki: stworzKulfona('pysiek', 21), duch: true });
    if (w !== 'wygrana') return;
    G.flagi.pysiek_pokonany = 1;
    if (port.odczaruj) await port.odczaruj(); else if (port.odswiezMape) port.odswiezMape();
    port.zapisz();
    await mowWszystko(port, ['Mgła znika, wychodzi słońce, a w trawie rozkwitają kwiaty!', 'PYSIEK: Oj… przepraszam. Straszyłem, bo od lat nikt nie przyniósł mi marchewki. Było mi smutno.',
      'PYSIEK: Ale ty się nie przestraszyłeś! Teraz mogę spokojnie pobujać się w chmurach. Opiekuj się moimi świnkami!',
      'Świnki nie są już zaczarowane. Można je złapać: w walce daj im MARCHEWKĘ (PLECAK), potem osłab i rzuć KULFOKULĘ.', 'KAMILEK wrócił i macha do ciebie przy tabliczce!']);
  },

  // Po odczarowaniu: 3 marchewki w nagrodę, a potem jedna, gdy gracz nie ma żadnej (żeby nikt nie utknął)
  async kamilekPo(G, port) {
    if (!G.flagi.kamilek_nagroda) {
      G.flagi.kamilek_nagroda = 1; dodaj(G, 'marchewka', 3);
      await mowWszystko(port, ['KAMILEK: Pokonałeś DUCHA?! Ale ty jesteś odważny!', 'Ja… ja się wcale nie bałem. Po prostu lubię biegać.', 'Masz, to dla świnek!', G.imie + ' otrzymuje MARCHEWKĘ ×3!']);
      return port.zapisz();
    }
    if (!G.plecak.marchewka) {
      dodaj(G, 'marchewka', 1);
      await mowWszystko(port, ['KAMILEK: Skończyły ci się marchewki? Weź jedną ode mnie.', G.imie + ' otrzymuje MARCHEWKĘ!']);
      return port.zapisz();
    }
    return mowWszystko(port, ['KAMILEK: WENGLIN chowa się w lodzie i wtedy nic go nie zrani. Poczekaj jedną turę!', 'A WĄSACZ tak tryka, że Kulfonom miękną łapki.']);
  }
};
