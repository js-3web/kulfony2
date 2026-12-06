// =====================================================================
// FABUŁA ETAPU 1 – rozmowy i wydarzenia. Tylko logika i teksty.
// Używa portu (patrz walka.js) + kilku dodatkowych funkcji:
//   port.walka(opt)      – stoczenie walki (z ekranem walki), zwraca wynik
//   port.leczenie()      – melodyjka i błysk leczenia
//   port.sklep(G)        – okno sklepu
//   port.skrzynka(G)     – SKRZYNKA na Kulfony
//   port.zapisz()        – zapis gry
//   port.koniecEtapu()   – plansza „koniec etapu 1”
//
// HISTORIA: Po wielkiej burzy stary most za Radzyniowem runął. Za rzeką leży
// kraina, której nikt od lat nie badał. Profesor Gałązka daje graczowi pierwszego
// Kulfona i nowy KULFODEKS. Babcia Danusia leczy pierogami, a wujek Jacek buduje
// nowy most – ale najpierw sprawdza w walce, czy gracz jest gotowy na wyprawę.
// =====================================================================
import { GATUNKI, PRZEDMIOTY } from '../dane/kulfony.js';
import { MAPY } from '../dane/mapy.js';
import { stworzKulfona, wylecz } from './kulfon.js';
import { npcWidoczny, ODWROTNIE } from './swiat.js';
import { STARTERY, POZIOM_STARTERA } from './fabula-dane.js';

const dodaj = (G, id, ile) => { G.plecak[id] = (G.plecak[id] || 0) + ile; };
async function mowWszystko(port, linie) { for (const t of linie) await port.mow(t); }

export function wyleczDruzyne(G) { for (const m of G.druzyna) wylecz(m); }

// --- rozmowa z postacią (A przed postacią) ---------------------------
export async function rozmowa(G, n, port) {
  n.kierTeraz = ODWROTNIE[G.kier];   // postać odwraca się do gracza (tylko wygląd)
  if (n.trener && !G.flagi['pokonany_' + n.id]) return walkaZTrenerem(G, n, port);
  if (n.trener) return mowWszystko(port, n.poWalce || ['...']);
  if (n.skrypt) return SKRYPTY[n.skrypt](G, port, n);
  return mowWszystko(port, n.mowi);
}

export async function walkaZTrenerem(G, n, port) {
  await mowWszystko(port, n.trener.zaczepka || []);
  const w = await port.walka({ trener: n.trener, flagi: ['pokonany_' + n.id] });
  if (w === 'wygrana') { G.flagi['pokonany_' + n.id] = 1; port.zapisz(); }
  return w;
}

export async function otworzSkrzynie(G, s, port) {
  if (G.flagi[s.flaga]) return port.mow('Skrzynia jest pusta.');
  G.flagi[s.flaga] = 1; dodaj(G, s.przedmiot, s.ile);
  await port.mow(G.imie + ' znajduje: ' + PRZEDMIOTY[s.przedmiot].nazwa + (s.ile > 1 ? ' ×' + s.ile : '') + '!');
  port.zapisz();
}

export async function tabliczka(G, t, port) {
  if (t === 'most') return SKRYPTY.most(G, port);
  return mowWszystko(port, t);
}

// --- skrypty postaci ---------------------------------------------------
export const SKRYPTY = {
  async mama(G, port) {
    if (!G.flagi.starter) {
      return mowWszystko(port, ['MAMA ANIA: Dzień dobry, śpiochu!', 'Profesor Gałązka dzwonił już dwa razy. Mówi, że ma dla ciebie coś WAŻNEGO.', 'Jego LABORATORIUM to dom z niebieskim dachem, po drugiej stronie drogi.']);
    }
    await port.mow('MAMA ANIA: Kochanie, wyglądasz na zmęczonego. Odpocznij chwilę.');
    wyleczDruzyne(G); await port.leczenie();
    await port.mow('Twoje Kulfony są w pełni sił!');
    if (!G.flagi.babcia_odwiedzona) await port.mow('MAMA ANIA: I odwiedź babcię Danusię w RADZYNIOWIE. Na wschód, drogą w prawo!');
  },

  async profesor(G, port) {
    if (G.flagi.starter) {
      const zl = Object.keys(G.zlapane).length;
      return mowWszystko(port, ['PROF. GAŁĄZKA: Jak tam twój KULFODEKS? Masz już ' + zl + ' z ' + Object.keys(GATUNKI).length + ' Kulfonów z tej okolicy.',
        G.flagi.jacek_pokonany ? 'Wujek Jacek pisał, że most już prawie gotowy. Za rzeką czeka nowa kraina!' : 'Idź do RADZYNIOWA. Wujek Jacek buduje tam nowy most przez rzekę.']);
    }
    await mowWszystko(port, ['PROF. GAŁĄZKA: Jesteś! Wspaniale.', 'Słyszałeś o wielkiej burzy? Zabrała stary most za RADZYNIOWEM.',
      'A za rzeką... leży kraina, której nikt nie badał od stu lat.', 'Wierzę, że żyją tam Kulfony, których nie ma w żadnej księdze!',
      'Ale na taką wyprawę nie pójdziesz sam. Na stole są trzy KULFOKULE.', 'Wybierz swojego pierwszego Kulfona!']);
    let id = null;
    while (!id) {
      const c = await port.wybierz(STARTERY.map(s => GATUNKI[s].nazwa + ' (' + GATUNKI[s].typ + ')'), { tytul: 'Którego Kulfona wybierasz?', anuluj: false, podglad: i => STARTERY[i] });
      const s = STARTERY[c], g = GATUNKI[s];
      await port.mow(g.nazwa + ' – typ ' + g.typ + '. ' + g.opis);
      if (await port.wybierz(['TAK', 'NIE'], { tytul: 'Wybierasz ' + g.nazwa + '?' }) === 0) id = s;
    }
    const k = stworzKulfona(id, POZIOM_STARTERA);
    G.druzyna.push(k); G.widziane[id] = 1; G.zlapane[id] = 1; G.flagi.starter = id;
    await port.mow(G.imie + ' otrzymuje ' + k.nazwa + '!');
    await port.anim('nowyKulfon', { m: k });
    dodaj(G, 'kula', 5); dodaj(G, 'mikstura', 1);
    await mowWszystko(port, ['PROF. GAŁĄZKA: A to nowy KULFODEKS. Zapisuje każdego Kulfona, którego spotkasz.', 'Do tego 5 KULFOKUL i MIKSTURA na drogę.',
      'Kulfona łapie się tak: najpierw osłab go w walce, potem PLECAK → KULFOKULA.', 'Idź teraz do RADZYNIOWA – na wschód, drogą w prawo.', 'Babcia Danusia na pewno cię nakarmi, a wujek Jacek opowie o moście. Powodzenia!']);
    port.zapisz();
  },

  async pielegniarka(G, port) {
    await port.mow('PIELĘGNIARKA: Witaj w KULFOCENTRUM!');
    const c = await port.wybierz(['WYLECZ KULFONY', 'SKRZYNKA', 'NIC, DZIĘKUJĘ'], { tytul: 'W czym mogę pomóc?' });
    if (c === 0) {
      if (!G.druzyna.length) return port.mow('PIELĘGNIARKA: Nie masz jeszcze Kulfonów. Zajrzyj do profesora!');
      await port.mow('Dobrze, zajmę się nimi...'); wyleczDruzyne(G);
      const m = MAPY[G.mapa].zewnatrz; if (m) G.leczenie = { ...m };
      await port.leczenie(); await port.mow('PIELĘGNIARKA: Gotowe! Twoje Kulfony są w pełni sił. Zapraszamy ponownie!');
      port.zapisz();
    } else if (c === 1) await port.skrzynka(G);
  },

  async sklep(G, port) {
    await port.mow('SPRZEDAWCA: Dzień dobry! Co podać?');
    await port.sklep(G);
    await port.mow('SPRZEDAWCA: Zapraszam ponownie!');
  },

  async babcia(G, port) {
    if (!G.flagi.babcia_odwiedzona) {
      G.flagi.babcia_odwiedzona = 1;
      await mowWszystko(port, ['BABCIA DANUSIA: ' + G.imie + '! Wnusiu kochany! Jak ty urosłeś!', 'Siadaj, siadaj. Akurat ugotowałam pierogi z jagodami.',
        'A to na drogę – żebyś mi nie chodził głodny.']);
      dodaj(G, 'pierog', 3); await port.mow(G.imie + ' otrzymuje PIERÓG BABCI ×3! (leczy 40 PŻ)');
    } else await port.mow('BABCIA DANUSIA: Wnusiu! Zjedz pierożka, odpocznij sobie.');
    if (G.druzyna.length) {
      wyleczDruzyne(G); G.leczenie = { ...MAPY.dom_babci.zewnatrz };
      await port.leczenie(); await port.mow('Twoje Kulfony zjadły po pierogu i są w pełni sił!');
      await port.mow('(Gdy przegrasz walkę, wrócisz tutaj – do babci.)');
    }
    if (!G.flagi.jacek_rozmowa) await port.mow('BABCIA DANUSIA: Wujek Jacek dłubie w warsztacie obok. Buduje nowy most przez rzekę!');
    else if (!G.flagi.jacek_pokonany) await port.mow('BABCIA DANUSIA: Jacek cię sprawdza w walce? Najedz się i pokaż mu, co potrafisz!');
    port.zapisz();
  },

  async jacek(G, port, n) {
    if (G.flagi.jacek_pokonany) {
      await mowWszystko(port, ['WUJEK JACEK: Most rośnie! Jeszcze kilka desek i barierki.', 'Jak skończę, ruszamy razem na drugą stronę rzeki. Trenuj Kulfony!']);
      return;
    }
    if (!G.flagi.jacek_rozmowa) {
      G.flagi.jacek_rozmowa = 1;
      await mowWszystko(port, ['WUJEK JACEK: O, cześć ' + G.imie + '! Uważaj, tu wszędzie leżą gwoździe.', 'Buduję nowy most przez WIELKĄ RZEKĘ. Stary zabrała burza.',
        'Po drugiej stronie są dzikie Kulfony, jakich tu nie widziałem. Niektóre ogromne!', 'Nie puszczę tam nikogo, kto nie umie walczyć.']);
    }
    if (!G.druzyna.length) return port.mow('WUJEK JACEK: Najpierw zdobądź Kulfona u profesora Gałązki!');
    const c = await port.wybierz(['TAK', 'JESZCZE NIE'], { tytul: 'WUJEK JACEK: Sprawdzimy, czy jesteś gotowy? Walka 3 na 3!' });
    if (c !== 0) return port.mow('WUJEK JACEK: Rozumiem. Potrenuj na drodze i wróć. Babcia cię podleczy.');
    const w = await port.walka({ trener: TRENER_JACEK });
    if (w === 'wygrana') {
      G.flagi.jacek_pokonany = 1; G.flagi['pokonany_' + n.id] = 1;
      await mowWszystko(port, ['WUJEK JACEK: No, no! Masz rękę do Kulfonów!', 'Zasłużyłeś na nagrodę. Weź to.']);
      dodaj(G, 'kula', 5); dodaj(G, 'mikstura', 3);
      await port.mow(G.imie + ' otrzymuje KULFOKULA ×5 i MIKSTURA ×3!');
      await mowWszystko(port, ['WUJEK JACEK: Most będzie gotowy... już niedługo.', 'Wtedy razem przejdziemy na drugą stronę. Obiecuję!']);
      port.zapisz();
      await port.koniecEtapu();
    } else if (w === 'przegrana') {
      await port.mow('WUJEK JACEK: Nie martw się, trenuj dalej. Babcia ma pierogi, a ja mam czas!');
    }
  },

  async most(G, port) {
    if (G.flagi.jacek_pokonany) return mowWszystko(port, ['Nowy most jest w połowie zbudowany. Deski pachną świeżym drewnem.', 'Wujek Jacek mówi, że niedługo będzie gotowy. (Ciąg dalszy w następnym etapie gry!)']);
    return mowWszystko(port, ['Stąd prowadził most przez WIELKĄ RZEKĘ. Zostały tylko połamane pale.', 'Wujek Jacek buduje nowy – warsztat z szarym dachem.']);
  }
};

export const TRENER_JACEK = {
  imie: 'WUJEK JACEK', przyjazny: true, kd: 500,
  druzyna: [['kicajek', 8], ['ryjek', 8], ['cwirka', 9]],
  przegrana: ['WUJEK JACEK: Ha! Pokonał mnie ktoś z rodziny... Brawo!'],
  wygrana: ['WUJEK JACEK: Dobra walka! Wróć, jak twoje Kulfony urosną.']
};

export { npcWidoczny };
