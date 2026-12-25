// =====================================================================
// FABUŁA ETAPU 1 – rozmowy i wydarzenia. Tylko logika i teksty.
// Używa portu (patrz walka.js) + kilku dodatkowych funkcji:
//   port.walka(opt)      – stoczenie walki (z ekranem walki), zwraca wynik
//   port.leczenie()      – melodyjka i błysk leczenia
//   port.sklep(G)        – okno sklepu
//   port.skrzynka(G)     – SKRZYNKA na Kulfony
//   port.zapisz()        – zapis gry
//   port.przenies(mapa, x, y, kier) – przejście na inną mapę
//   port.koniecEtapu()   – plansza „koniec etapu 1”
//
// HISTORIA: Po wielkiej burzy stary most za Radzyniowem runął. Za rzeką leży
// kraina, której nikt od lat nie badał. Profesor Gałązka daje graczowi pierwszego
// Kulfona i nowy KULFODEKS. Babcia Danusia leczy pierogami, a wujek Jacek buduje
// nowy most – ale najpierw sprawdza w walce, czy gracz jest gotowy na wyprawę.
// =====================================================================
import { SKRYPTY_MILUCH } from './fabula-miluch.js';
import { SKRYPTY_CHRUMASY } from './fabula-chrumasy.js';
import { SKRYPTY_UPIORNE } from './fabula-upiorne.js';
import { SKRYPTY_TYRAN } from './fabula-tyranokulfos.js';
import { SKRYPTY_MIEJSC, dajNagrode } from './fabula-miejsca.js';
import { SKRYPTY_JOLA } from './fabula-jola.js';
import { GATUNKI, PRZEDMIOTY, ZLAPALNE } from '../dane/kulfony.js';
import { MAPY } from '../dane/mapy.js';
import { stworzKulfona, wylecz } from './kulfon.js';
import { npcWidoczny, ODWROTNIE } from './swiat.js';
import { STARTERY, POZIOM_STARTERA } from './fabula-dane.js';
import { SKRYPTY_ZARZECZA } from './fabula-zarzecze.js';

const dodaj = (G, id, ile) => { G.plecak[id] = (G.plecak[id] || 0) + ile; };
// Prezenty od rodziny i profesora (raz): przedmioty do trzymania i lina. Dostanie je też gracz, który jest już dalej w grze.
async function prezent(G, port, flaga, teksty, rzeczy) {
  if (G.flagi[flaga]) return;
  G.flagi[flaga] = 1; for (const [id, ile] of rzeczy) dodaj(G, id, ile);
  port.zapisz();
  for (const t of teksty) await port.mow(t);
  await port.mow(G.imie + ' otrzymuje ' + rzeczy.map(([id, ile]) => PRZEDMIOTY[id].nazwa + (ile > 1 ? ' ×' + ile : '')).join(' i ') + '!');
}
const JAK_DAC = '(Daj to Kulfonowi do trzymania: START → KULFONY → PRZEDMIOT.)';
const prezentJacka = async (G, port) => {
  if (G.flagi.prezent_jacek) return;
  await prezent(G, port, 'prezent_jacek', ['WUJEK JACEK: Zaczekaj! Mam coś na drogę. Zrobiłem DREWNIANĄ TARCZĘ dla twojego Kulfona.', 'I dwie LINY. Jak utkniesz w jaskini, weź LINĘ z plecaka – raz-dwa i jesteś na zewnątrz!'], [['tarcza', 1], ['lina', 2]]);
  await port.mow(JAK_DAC);
};
export const PROG_KSIAZKI = 10, PROG_KONICZYNY = 30;   // ile złapanych gatunków chce zobaczyć profesor
async function prezentyProfesora(G, port) {
  const zl = Object.keys(G.zlapane).length;
  if (zl >= PROG_KSIAZKI && !G.flagi.prezent_ksiazka) {
    await prezent(G, port, 'prezent_ksiazka', ['PROF. GAŁĄZKA: Masz już ' + zl + ' Kulfonów w KULFODEKSIE! Należy ci się moja MĄDRA KSIĄŻKA. Kulfon, który ją trzyma, uczy się o połowę szybciej.'], [['ksiazka', 1]]);
    await port.mow(JAK_DAC);
  }
  if (zl >= PROG_KONICZYNY) await prezent(G, port, 'prezent_koniczyna', ['PROF. GAŁĄZKA: ' + zl + ' Kulfonów! Znalazłem dla ciebie CZTEROLISTNĄ KONICZYNĘ. Raz na walkę uratuje Kulfona, który ją trzyma.'], [['koniczyna', 1]]);
}
async function mowWszystko(port, linie) { for (const t of linie) await port.mow(t); }

// leczenie budzi też „śpiące” legendy (po nieudanej walce wracają na swoje miejsce)
export function wyleczDruzyne(G) { for (const m of G.druzyna) wylecz(m); for (const f of Object.keys(G.flagi)) if (f.startsWith('spi_')) delete G.flagi[f]; }

// --- rozmowa z postacią (A przed postacią) ---------------------------
export async function rozmowa(G, n, port) {
  n.kierTeraz = ODWROTNIE[G.kier];   // postać odwraca się do gracza (tylko wygląd)
  if (n.trener && !G.flagi['pokonany_' + n.id]) return walkaZTrenerem(G, n, port);
  if (n.trener) return mowWszystko(port, n.poWalce || ['...']);
  if (n.legenda) return SKRYPTY.legenda(G, port, n);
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
  if (s.wymaga && !G.flagi[s.wymaga]) return mowWszystko(port, s.bez);
  G.flagi[s.flaga] = 1;
  if (s.nagroda) return dajNagrode(G, port, s.nagroda);   // ZŁOTA SKRZYNIA: KD i kilka przedmiotów naraz
  if (s.tekst) { await mowWszystko(port, s.tekst); port.zapisz(); return; }   // skrzynia z rzeczą do fabuły (np. miotła)
  dodaj(G, s.przedmiot, s.ile);
  await port.mow(G.imie + ' znajduje: ' + PRZEDMIOTY[s.przedmiot].nazwa + (s.ile > 1 ? ' ×' + s.ile : '') + '!');
  port.zapisz();
}

export async function tabliczka(G, t, port) {
  if (typeof t === 'string') return SKRYPTY[t](G, port);   // tabliczka ze skryptem (most, zatoka…)
  return mowWszystko(port, t);
}

// --- skrypty postaci ---------------------------------------------------
export const SKRYPTY = {
  async mama(G, port) {
    if (!G.flagi.starter) {
      return mowWszystko(port, ['MAMA ANIA: Dzień dobry, śpiochu!', 'Profesor Gałązka dzwonił już dwa razy. Mówi, że ma dla ciebie coś WAŻNEGO.', 'Jego LABORATORIUM to dom z niebieskim dachem, po drugiej stronie drogi.']);
    }
    if (G.flagi.czempion) await port.mow('MAMA ANIA: Mój CZEMPION! Cała wieś mówi tylko o tobie… i o MOŚCIE IMIENIA ' + G.imie + '!');
    await port.mow('MAMA ANIA: Kochanie, wyglądasz na zmęczonego. Odpocznij chwilę.');
    wyleczDruzyne(G); await port.leczenie();
    await port.mow('Twoje Kulfony są w pełni sił!');
    if (G.flagi.zlapany_tyranokulfos) await port.mow('MAMA ANIA: TYRANOKULFOS w twojej drużynie?! No dobrze… ale w domu ma wycierać łapy!');
    else if (G.flagi.tyrano_spotkany) await port.mow('MAMA ANIA: Szukasz TYRANOKULFOSA? DROGA ZWYCIĘZCÓW, tuż przed PAŁACEM LIGI skręć na wschód. Boi się LODU i WRÓŻEK!');
    if (!G.flagi.babcia_odwiedzona) await port.mow('MAMA ANIA: I odwiedź babcię Danusię w RADZYNIOWIE. Na wschód, drogą w prawo!');
  },

  async profesor(G, port) {
    if (G.flagi.starter) await prezentyProfesora(G, port);
    if (G.flagi.starter && G.flagi.czempion) return kulfodeks(G, port);
    if (G.flagi.starter) {
      const zl = Object.keys(G.zlapane).length;
      return mowWszystko(port, ['PROF. GAŁĄZKA: Jak tam twój KULFODEKS? Masz już ' + zl + ' z ' + ZLAPALNE.length + ' Kulfonów z tej okolicy.',
        G.flagi.tratwa ? 'Za rzeką leży ZARZECZE! Zapisuj w KULFODEKSIE każdego nowego Kulfona!' : G.flagi.jacek_pokonany ? 'Wujek Jacek buduje tratwę. Pomóż mu – za rzeką czeka nowa kraina!' : 'Idź do RADZYNIOWA. Wujek Jacek buduje tam nowy most przez rzekę.']);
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
    } else await port.mow(G.flagi.czempion ? 'BABCIA DANUSIA: Mój wnusio CZEMPIONEM! Wiedziałam! Jedz, jedz – mistrzowie też muszą jeść.' : 'BABCIA DANUSIA: Wnusiu! Zjedz pierożka, odpocznij sobie.');
    if (G.druzyna.length) {
      wyleczDruzyne(G); G.leczenie = { ...MAPY.dom_babci.zewnatrz };
      await port.leczenie(); await port.mow('Twoje Kulfony zjadły po pierogu i są w pełni sił!');
      await port.mow('(Gdy przegrasz walkę, wrócisz tutaj – do babci.)');
    }
    if (G.flagi.tratwa && !G.flagi.prezent_babcia) {
      await prezent(G, port, 'prezent_babcia', ['BABCIA DANUSIA: A twoje Kulfony to jedzą coś ciepłego w podróży? Masz TERMOS Z ZUPĄ! Kto go trzyma, w walce co turę odzyskuje trochę sił.'], [['termos', 1]]);
      await port.mow(JAK_DAC);
    }
    if (G.flagi.jacek_pokonany && !G.flagi.deska_babcia && !G.flagi.tratwa) {
      G.flagi.deska_babcia = 1;
      await mowWszystko(port, ['BABCIA DANUSIA: Jacek potrzebuje desek na tratwę? Weź tę z komórki – stara, ale mocna.', G.imie + ' otrzymuje DESKĘ! (zanieś ją wujkowi Jackowi)']);
    }
    if (!G.flagi.jacek_rozmowa) await port.mow('BABCIA DANUSIA: Wujek Jacek dłubie w warsztacie obok. Buduje nowy most przez rzekę!');
    else if (!G.flagi.jacek_pokonany) await port.mow('BABCIA DANUSIA: Jacek cię sprawdza w walce? Najedz się i pokaż mu, co potrafisz!');
    port.zapisz();
  },

  async jacek(G, port, n) {
    if (G.flagi.jacek_pokonany) return SKRYPTY.tratwa(G, port);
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
      await mowWszystko(port, ['WUJEK JACEK: Most poszedł z wodą, a nowy będzie gotowy dopiero za rok…', 'Ale TRATWĘ to ja ci zbuduję choćby dziś! Brakuje mi tylko desek.', 'Jedną mam. Przynieś mi jeszcze dwie: jedną od BABCI DANUSI, drugą ze SKLEPIKU.']);
      port.zapisz();
    } else if (w === 'przegrana') {
      await port.mow('WUJEK JACEK: Nie martw się, trenuj dalej. Babcia ma pierogi, a ja mam czas!');
    }
  },

  async tratwa(G, port) {
    if (G.flagi.tratwa) await prezentJacka(G, port);
    if (G.flagi.czempion) return mowWszystko(port, ['WUJEK JACEK: No i co, mistrzu? Mówiłem, że kiedyś ci opowiem!', 'Teraz wiesz: to ja byłem CZEMPIONEM. Ale ty jesteś lepszy. Most też już stoi – z twoim imieniem!']);
    if (G.flagi.tratwa) return mowWszystko(port, ['WUJEK JACEK: Tratwa czeka przy starym moście. Płyń śmiało do ZARZECZA!', 'I pozdrów ode mnie… eee… nieważne. Kiedyś ci opowiem.']);
    const brak = [!G.flagi.deska_babcia && 'od BABCI DANUSI', !G.flagi.deska_sklep && 'ze SKLEPIKU'].filter(Boolean);
    if (brak.length) return port.mow('WUJEK JACEK: Do tratwy brakuje mi jeszcze desek: ' + brak.join(' i ') + '.');
    G.flagi.tratwa = 1;
    await mowWszystko(port, ['WUJEK JACEK: Są obie deski! Dawaj je tu…', 'Stuk, puk, stuk! Gotowe!', 'TRATWA stoi przy połamanym moście. Przepłyniesz nią WIELKĄ RZEKĘ.', 'Po drugiej stronie leży ZARZECZE. Uważaj na siebie – i na ludzi w szarych kombinezonach. Coś mi się nie podobają.']);
    port.zapisz();
    await prezentJacka(G, port);
  },

  async sklepikarz(G, port) {
    if (G.flagi.jacek_pokonany && !G.flagi.deska_sklep && !G.flagi.tratwa) {
      G.flagi.deska_sklep = 1;
      await mowWszystko(port, ['SKLEPIKARZ: Deska dla Jacka? Proszę bardzo, za darmo – na tratwę nie żałuję!', G.imie + ' otrzymuje DESKĘ! (zanieś ją wujkowi Jackowi)']);
    }
    return SKRYPTY.sklep(G, port);
  },

  async most(G, port) {
    if (G.flagi.most_otwarty) return mowWszystko(port, ['MOST IMIENIA ' + G.imie + ' – CZEMPIONA LIGI ZARZECZA', 'Zbudowali: wujek Jacek i mieszkańcy Radzyniowa. Wejdź na most i idź w prawo – do ZARZECZA!']);
    if (G.flagi.tratwa) return mowWszystko(port, ['Tratwa wujka Jacka kołysze się przy połamanym moście.', 'Wejdź na pomost i płyń w prawo – do ZARZECZA!']);
    if (G.flagi.jacek_pokonany) return mowWszystko(port, ['Stąd prowadził most przez WIELKĄ RZEKĘ. Zostały tylko połamane pale.', 'Wujek Jacek zbuduje TRATWĘ, jeśli przyniesiesz mu deski: od babci i ze sklepiku.']);
    return mowWszystko(port, ['Stąd prowadził most przez WIELKĄ RZEKĘ. Zostały tylko połamane pale.', 'Wujek Jacek buduje nowy – warsztat z szarym dachem.']);
  }
};

// Profesor po finale: postęp KULFODEKSU i nagroda za komplet (raz)
export const brakujace = G => ZLAPALNE.filter(id => !G.zlapane[id]);
async function kulfodeks(G, port) {
  const brak = brakujace(G), wszystkie = ZLAPALNE.length;
  if (brak.length) {
    await port.mow('PROF. GAŁĄZKA: CZEMPION! A KULFODEKS? Masz ' + (wszystkie - brak.length) + ' z ' + wszystkie + ' Kulfonów.');
    if (brak.length <= 6) await port.mow('Brakuje jeszcze: ' + brak.map(id => G.widziane[id] ? GATUNKI[id].nazwa : '???').join(', ') + '.');
    if (G.flagi.kulfodeks_pelny) await port.mow('Od kiedy skończyłeś KULFODEKS, w całym Zarzeczu odkryto NOWE Kulfony! Szukaj ich w wysokiej trawie – od Radzyniowa po Drogę Zwycięzców.');
    return mowWszystko(port, ['Słyszałem, że w zamkniętym laboratorium w HRUBIESZAWIE zostały klony z kapsuł. Policja pozwala je zabrać – mają być w dobrych rękach.',
      'Złap wszystkie, a dam ci coś wyjątkowego!']);
  }
  // flaga = ile Kulfonów liczył KULFODEKS przy nagrodzie (stare zapisy mają 1) – po dopisaniu nowych gatunków nagroda jest znowu do zdobycia
  if (G.flagi.kulfodeks_pelny >= wszystkie) return port.mow('PROF. GAŁĄZKA: Pełny KULFODEKS! Wciąż nie mogę w to uwierzyć. Jesteś największym badaczem Zarzecza!');
  G.flagi.kulfodeks_pelny = wszystkie; dodaj(G, 'zlotakula', 3);
  await mowWszystko(port, ['PROF. GAŁĄZKA: Co?! WSZYSTKIE ' + wszystkie + ' Kulfony?! Pokaż… tak, wszystkie!', 'Zapiszę twoje imię w wielkiej księdze nauki. A to dla ciebie:',
    G.imie + ' otrzymuje ZŁOTA KULA ×3! (łapie każdego Kulfona za pierwszym razem)']);
  port.zapisz();
  await port.koniecEtapu(`<h1>KULFODEKS UKOŃCZONY</h1><p>${String(G.imie).replace(/[&<>"]/g, '')} złapał wszystkie ${wszystkie} Kulfonów Zarzecza i okolic!</p>
    <p>Prof. Gałązka wpisuje twoje imię do WIELKIEJ KSIĘGI NAUKI.</p><p class="mrug">naciśnij A</p>`);
}

export const TRENER_JACEK = {
  imie: 'WUJEK JACEK', przyjazny: true, kd: 500,
  druzyna: [['kicajek', 8], ['ryjek', 8], ['cwirka', 9]],
  przegrana: ['WUJEK JACEK: Ha! Pokonał mnie ktoś z rodziny... Brawo!'],
  wygrana: ['WUJEK JACEK: Dobra walka! Wróć, jak twoje Kulfony urosną.']
};

Object.assign(SKRYPTY, SKRYPTY_ZARZECZA, SKRYPTY_CHRUMASY, SKRYPTY_MILUCH, SKRYPTY_UPIORNE, SKRYPTY_TYRAN, SKRYPTY_JOLA, SKRYPTY_MIEJSC);
export { npcWidoczny };
