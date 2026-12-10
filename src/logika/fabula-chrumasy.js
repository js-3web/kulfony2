// =====================================================================
// ZAGADKA Z CHRUMASEM (wersja 2.13) – teksty i logika postaci.
// Podpowiedzi są stopniowane: im więcej razy ktoś próbuje, tym wyraźniej
// gra mówi, co zrobić (licznik w G.flagi.chrumas_proby).
// Mapy: src/dane/mapy-chrumasy.js, zasada walki: src/logika/walka.js.
// =====================================================================
import { PRZEDMIOTY } from '../dane/kulfony.js';

const dodaj = (G, id, ile) => { G.plecak[id] = (G.plecak[id] || 0) + ile; };
async function mowWszystko(port, linie) { for (const t of linie) await port.mow(t); }

export const SKRYPTY_CHRUMASY = {
  // Ogromny śpiący CHRUMAS w przejściu na Szlaku Nadmorskim
  async spiacyChrumas(G, port) {
    G.flagi.chrumas_proby = (G.flagi.chrumas_proby || 0) + 1;
    await mowWszystko(port, ['Ogromny CHRUMAS śpi w przejściu. Jest WIELKI – zatyka całą ścieżkę!', 'Chrrrr… zzz… Chrrrr… zzz…']);
    if (!G.plecak.marchewka) {
      await port.mow('Przez sen mlaska i mamrocze: „Mar… mar… chew… chrup… chrup…”');
      const c = await port.wybierz(['SZTURCHNIJ GO', 'ZAWOŁAJ GŁOŚNO', 'ODEJDŹ'], { tytul: 'Co robisz?' });
      if (c === 0) await port.mow('Szturchasz go w pyzaty policzek… CHRUMAS przewraca się na drugi bok i chrapie jeszcze głośniej.');
      else if (c === 1) await mowWszystko(port, [G.imie + ': POBUDKA!!!', 'Nic. Nawet ucho mu nie drgnęło. Chrrrr…']);
      else return;
      if (G.flagi.chrumas_proby >= 3) await port.mow('Hmm… On chyba śni o jedzeniu. A może w którymś mieście jest sklep z WARZYWAMI?');
      return;
    }
    await port.mow('Nagle CHRUMAS rusza nosem… Węszy, węszy… Poczuł MARCHEWKĘ w twoim plecaku!');
    const c = await port.wybierz(['DAJ MU MARCHEWKĘ', 'ZOSTAW GO'], { tytul: 'Co robisz?' });
    if (c !== 0) return port.mow('CHRUMAS wzdycha przez sen i dalej śpi.');
    G.plecak.marchewka--; G.flagi.chrumas_obudzony = 1;
    await mowWszystko(port, ['Podsuwasz mu MARCHEWKĘ pod sam nos…', 'CHRUM?! CHRUMAS otwiera jedno oko… potem drugie…', 'CHRUP! CHRUP! CHRUP! Marchewka znika w sekundę!',
      'Wielki CHRUMAS wstaje, przeciąga się i człapie na północ – do swoich grządek.', 'Przejście do LEGOWISKA CHRUMASÓW jest wolne!']);
    if (port.odswiezMape) port.odswiezMape();
    port.zapisz();
  },

  // Chłopiec przy przejściu – druga podpowiedź
  async kubaChrumas(G, port) {
    if (G.flagi.chrumas_obudzony) return mowWszystko(port, ['KUBA: Obudziłeś go! Ale z ciebie spryciarz!', 'W LEGOWISKU są dzikie CHRUMASY. One też są strasznie łakome…']);
    await mowWszystko(port, ['KUBA: Ten wielki CHRUMAS śpi tu od tygodnia! Nikt nie może przejść do LEGOWISKA.',
      'Moja świnka morska w domu budzi się od razu, jak tylko zaszeleszczę torebką z warzywami!']);
    if ((G.flagi.chrumas_proby || 0) >= 2) await port.mow('Tylko że nad morzem są same ryby… W SKAŁKOWIE, na zachód stąd, otworzyli WARZYWNIAK!');
  },

  // Warzywniak w Skałkowie – jedyne miejsce z MARCHEWKĄ. Bez pieniędzy jedna marchewka za darmo.
  async warzywniak(G, port) {
    await port.mow('PANI BASIA: Dzień dobry! Świeże warzywa prosto z grządki!');
    if (!G.plecak.marchewka && G.kd < PRZEDMIOTY.marchewka.cena) {
      dodaj(G, 'marchewka', 1); port.zapisz();
      return mowWszystko(port, ['PANI BASIA: Pusta kieszeń? Nic nie szkodzi – masz jedną MARCHEWKĘ za darmo!', G.imie + ' otrzymuje MARCHEWKĘ!']);
    }
    await port.mow(G.flagi.chrumas_obudzony ? 'PANI BASIA: Znowu po marchewki? Chrumasy z Legowiska zjadają mi pół grządki dziennie!' : 'PANI BASIA: Najlepiej schodzi MARCHEWKA. Podobno CHRUMASY dałyby się za nią pokroić!');
    await port.sklep(G, ['marchewka']);
    await port.mow('PANI BASIA: Smacznego! Zapraszam ponownie!');
  },

  // Hodowczyni w Legowisku – podpowiedź do łapania (wyraźna dopiero, gdy CHRUMAS już raz uciekł)
  async hodowczyni(G, port) {
    if (G.zlapane.chrumas) {
      await port.mow('ZOSIA: Masz własnego CHRUMASA! Pamiętaj, żeby go czasem poczęstować marchewką.');
      if (String(G.imie).toUpperCase() === 'TYMEK') await port.mow('ZOSIA: Wiesz, że CHRUMAS może chodzić za tobą na stałe? Zajrzyj do menu START → TOWARZYSZ!');
    } else if (G.flagi.chrumas_uciekl) {
      await mowWszystko(port, ['ZOSIA: Uciekł ci, co? Dziki CHRUMAS ucieka od razu, gdy jest głodny.',
        'W walce otwórz PLECAK i daj mu MARCHEWKĘ. Kiedy się naje, zostanie – wtedy osłab go i rzuć KULFOKULĘ!']);
    } else {
      await mowWszystko(port, ['ZOSIA: Witaj w LEGOWISKU! Opiekuję się tu CHRUMASAMI.',
        'Są płochliwe jak zajączki i łakome jak… no, jak CHRUMASY. Głodny CHRUMAS nie zostanie z tobą ani chwili!']);
    }
    if (!G.plecak.marchewka && !G.zlapane.chrumas) {
      dodaj(G, 'marchewka', 1); port.zapisz();
      await mowWszystko(port, ['ZOSIA: Nie masz marchewki? Weź jedną z mojej grządki.', G.imie + ' otrzymuje MARCHEWKĘ!']);
    }
  }
};
