// =====================================================================
// MIEJSCA Z NAGRODAMI – co się w nich dzieje. Mapy i opis: src/dane/mapy-miejsca.js.
//   dajNagrode – ZŁOTA SKRZYNIA: KD i kilka przedmiotów naraz
//   straznik   – dziki Kulfon, który pilnuje skarbu
//   lustro     – przejście przez lustro w DOMU LUSTER
//   sobowtor   – walka z własnym odbiciem (kopia trzech najsilniejszych Kulfonów gracza)
//   kopiec     – kopanie na WYSPIE SKARBÓW
// Czysta logika, bez rysowania – testowana w Node.
// =====================================================================
import { GATUNKI, PRZEDMIOTY } from '../dane/kulfony.js';
import { MAPY } from '../dane/mapy.js';
import { stworzKulfona } from './kulfon.js';
import { dzien } from './fabula-zarzecze.js';

async function mowWszystko(port, linie) { for (const t of linie) await port.mow(t); }
const zdrowy = G => G.druzyna.some(m => m.pz > 0);
const ZMECZONE = 'Twoje Kulfony są zmęczone. Najpierw je wylecz!';

export async function dajNagrode(G, port, nagroda) {
  // najpierw zapis, potem napisy: zamknięcie gry w trakcie nie zgubi nagrody
  G.kd = Math.min(999999, G.kd + (nagroda.kd || 0));
  const lista = Object.entries(nagroda.przedmioty || {});
  for (const [id, ile] of lista) G.plecak[id] = Math.min(999, (G.plecak[id] || 0) + ile);
  port.zapisz();
  await port.anim('znalezisko');
  await port.mow('ZŁOTA SKRZYNIA otwiera się z hukiem! Bije z niej blask!');
  if (nagroda.kd) await port.mow(G.imie + ' znajduje: ' + nagroda.kd + ' KD!');
  for (const [id, ile] of lista) await port.mow(G.imie + ' znajduje: ' + PRZEDMIOTY[id].nazwa + (ile > 1 ? ' ×' + ile : '') + '!');
  port.odswiezMape();   // skrzynia stoi już otwarta
}

// Drużyna sobowtóra: trzy najsilniejsze Kulfony gracza, o poziom słabsze (żeby dało się wygrać)
export const druzynaSobowtora = G => [...G.druzyna].sort((a, b) => b.lvl - a.lvl).slice(0, 3).reverse().map(m => [m.id, Math.max(1, m.lvl - 1)]);

export const SKRYPTY_MIEJSC = {
  // Strażnik odchodzi na zawsze dopiero pokonany albo złapany. Po ucieczce i po przegranej dalej stoi na swoim miejscu.
  async straznik(G, port, n) {
    const [id, lvl] = n.legenda, g = GATUNKI[id];
    await mowWszystko(port, n.powitanie);
    if (!zdrowy(G)) return port.mow(ZMECZONE);
    if (await port.wybierz(['WALCZ!', 'JESZCZE NIE'], { tytul: g.nazwa + ' (poziom ' + lvl + '). Możesz go pokonać albo złapać.' }) !== 0) return;
    const w = await port.walka({ dziki: stworzKulfona(id, lvl), skad: ' rusza do walki!' });
    if (w !== 'zlapany' && w !== 'wygrana') return;
    G.flagi['zlapany_' + n.id] = 1; port.zapisz();   // ta flaga chowa postać z mapy (npcWidoczny)
    await port.mow(w === 'zlapany' ? g.nazwa + ' już nie pilnuje skarbu. Teraz pilnuje CIEBIE!' : n.pokonany || g.nazwa + ' kłania się i schodzi z drogi. Skarb jest twój!');
  },

  async lustro(G, port, [x, y]) {
    if (x === G.x && y === G.y) return port.mow('To lustro jest zepsute. Widać w nim tylko ciebie. Ładna fryzura!');
    await port.przenies(G.mapa, x, y);
  },

  async sobowtor(G, port, n) {
    const juz = G.flagi.pokonany_sobowtor;
    if (juz && G.flagi.rewanz_sobowtor === dzien.dzis()) return port.mow('SOBOWTÓR: Dziś już walczyliśmy. Wróć jutro, ja się stąd nie ruszam!');
    await mowWszystko(port, juz ? ['SOBOWTÓR: O, to znowu ja! To znaczy ty.'] : ['Z lustra wychodzi… ' + G.imie + '?! Wygląda dokładnie tak jak ty!', 'SOBOWTÓR: Mam twoją czapkę, twoją minę i TWOJE KULFONY. Kto z nas jest lepszy?']);
    if (!zdrowy(G)) return port.mow(ZMECZONE);
    if (await port.wybierz(['WALCZ!', 'JESZCZE NIE'], { tytul: juz ? 'Rewanż z samym sobą (raz dziennie)?' : 'Walka z kopią twoich najsilniejszych Kulfonów. Zaczynamy?' }) !== 0) return;
    // przyjazny: przegrana nie zabiera KD i nie odsyła do KULFOCENTRUM – można od razu spróbować inaczej
    const trener = { imie: 'SOBOWTÓR', kd: juz ? 500 : 1000, druzyna: druzynaSobowtora(G), przyjazny: true,
      przegrana: ['SOBOWTÓR: Niemożliwe! Pokonałem… samego siebie?'], wygrana: ['SOBOWTÓR: Ha! Jestem lepszym tobą niż ty!'] };
    if (await port.walka({ trener }) !== 'wygrana') return;
    if (juz) G.flagi.rewanz_sobowtor = dzien.dzis(); else { G.flagi.pokonany_sobowtor = 1; G.flagi.rewanz_sobowtor = dzien.dzis(); }
    port.zapisz();
    if (!juz) await port.mow('SOBOWTÓR: Dobra, skrzynia jest twoja. Czyli… moja. Eee… NASZA!');
  },

  // WYSPA SKARBÓW: pod jednym kopcem jest skarb, pod pozostałymi siedzą KRABKI (każdy tylko raz)
  async kopiec(G, port, x, y) {
    const klucz = x + ',' + y, flaga = 'kopiec_' + x + '_' + y, skarb = MAPY[G.mapa].skarb === klucz;
    if (G.flagi[flaga] || (skarb && G.flagi.skarb_wyspa)) return port.mow('Dołek jest już pusty.');
    if (await port.wybierz(['KOP!', 'NIE'], { tytul: 'Kopiec z krzyżykiem. Kopiesz?' }) !== 0) return;
    if (!zdrowy(G)) return port.mow(ZMECZONE);
    await port.mow('Kopiesz, kopiesz, piasek leci na wszystkie strony…');
    if (!skarb) {
      G.flagi[flaga] = 1; port.odswiezMape();
      await port.mow('Au! Coś cię uszczypnęło w palec! To nie skarb, to KRABEK!');
      return port.walka({ dziki: stworzKulfona('krabek', 22), skad: ' wyskoczył z piasku!' });
    }
    await mowWszystko(port, ['STUK! To jest to! Wieko ZŁOTEJ SKRZYNI!', 'Ale piasek nagle się podnosi… Na skrzyni śpi wielki SKORUPIAK!']);
    const w = await port.walka({ dziki: stworzKulfona('skorupiak', 25), skad: ' wstaje i otrzepuje się z piasku!' });
    if (w !== 'wygrana' && w !== 'zlapany') return w === 'ucieczka' ? port.mow('SKORUPIAK zakopuje się z powrotem. Skarb dalej tu leży!') : undefined;
    G.flagi.skarb_wyspa = 1; G.flagi[flaga] = 1;
    await dajNagrode(G, port, { kd: 2000, przedmioty: { kula: 10, ozywiacz: 1 } });
  }
};
