// =====================================================================
// TYRANOKULFOS I MAMA ANIA (wersja 2.22) – scena, którą gracz OGLĄDA. Bez rysowania.
//
// Przebieg: ryk i wstrząsy → TYRANOKULFOS staje na drodze → z nieba przylatuje MAMA ANIA →
//   walka pokazowa LOGOKULFONA (walkaMamy) → TYRANOKULFOS ucieka → mama uspokaja, leczy drużynę i mówi,
//   gdzie go znaleźć (DOLINA TYRANOKULFOSA, src/dane/mapy-tyran.js) → mama odlatuje.
//
// Walka pokazowa to nie prawdziwa walka (src/logika/walka.js), tylko z góry zapisany scenariusz: te same animacje,
// ale nic nie losuje – mama zawsze wygrywa ZABAWĄ, a drużyna gracza nie traci ani punktu życia.
//
// Funkcje portu tylko w prawdziwej grze (w testach w Node ich nie ma, wtedy zostają same teksty):
//   port.olbrzym(…), port.lec(…), port.biegnij(…), port.ryk(…), port.kamera(…), port.pokaz(…)
// =====================================================================
import { MAPY } from '../dane/mapy.js';
import { RUCHY, GATUNKI, skutecznosc } from '../dane/kulfony.js';
import { stworzKulfona } from './kulfon.js';
import { moznaWejsc, npcWidoczny } from './swiat.js';

async function mowWszystko(port, linie) { for (const t of linie) await port.mow(t); }

// Gdzie może się zacząć scena? Zaraz za Hrubieszawą. Kto w dniu wydania 2.22 był już dalej, zobaczy ją na jednej
// z następnych dróg – najpóźniej przed PAŁACEM LIGI, bo bez tej sceny dolina jest zamknięta.
export const DROGI_TYRANA = ['pustkowia', 'przelecz', 'orle_szczyty', 'droga_zwyciezcow'];
export const ODSTEP = 6;   // tyle pól przed graczem staje TYRANOKULFOS (jest szeroki na 4 pola)

// Olbrzym potrzebuje miejsca: przed graczem musi być wolny pas 5 × 7 pól, bez skał i bez postaci.
export function tyranWychodzi(G) {
  if (G.flagi.tyrano_spotkany || !DROGI_TYRANA.includes(G.mapa) || !G.flagi.starter) return false;
  if (G.mapa === 'pustkowia' && G.y > 22) return false;   // dopiero parę kroków za wejściem, żeby gracz już szedł ścieżką
  for (let y = G.y - ODSTEP - 2; y < G.y; y++) for (let x = G.x - 2; x <= G.x + 2; x++) if (!moznaWejsc(G.mapa, x, y, G)) return false;
  return !MAPY[G.mapa].npc.some(n => npcWidoczny(n, G) && Math.abs(n.x - G.x) <= 2 && n.y < G.y && n.y >= G.y - ODSTEP - 2);
}

// ---------------------------------------------------------------- walka pokazowa
export async function walkaMamy(port) {
  const E = stworzKulfona('tyranokulfos', 60), P = stworzKulfona('logokulfon', 60), W = { dziki: true, pokazowa: true, E, P };   // tło (wulkan) dobiera main.js z miejsca, w którym stoi gracz
  const czekaj = { auto: 1300 }, mow = t => port.mow(t, czekaj);   // okienka same się zamykają – gracz ogląda (A przyspiesza)
  const kto = s => s === 'e' ? E : P;
  // jeden atak: zabiera część pełnego paska PŻ (0 = ruch bez obrażeń, null = pudło)
  async function atak(s, id, czesc) {
    const r = RUCHY[id], cel = s === 'e' ? 'p' : 'e', chybil = czesc === null;
    await mow(kto(s).nazwa + ' używa: ' + r.nazwa + '!');
    await port.anim('atak', { strona: s, cel, ruch: id, typ: r.typ, moc: r.moc, chybil });
    if (chybil || !czesc) { if (r.efekt) await port.anim('status', { strona: cel, w_gore: false }); return; }
    const e = skutecznosc(r.typ, GATUNKI[kto(cel).id].typ);
    await port.anim('trafienie', { strona: cel, e, kryt: false, typ: r.typ });
    kto(cel).pz = Math.max(1, kto(cel).pz - Math.round(kto(cel).maxpz * czesc));
    await port.anim('pz', { strona: cel });
    if (e > 1) await mow('To bardzo skuteczne!');
  }
  await port.anim('start', W);
  await mow('TYRANOKULFOS szykuje się do ataku!');
  await mow('MAMA ANIA: Nikt nie będzie ryczał na moje dziecko! LOGOKULFON, do dzieła!');
  await port.anim('wyslij', { strona: 'p', m: P });
  await mow('MAMA ANIA: A teraz… MEGA EWOLUCJA!');
  await port.anim('mega', { strona: 'p' });
  await mow('LOGOKULFON urósł do rozmiarów WIELKIEJ MAŁPY!');
  await atak('e', 'ryk_tyrana', 0);
  await mow('MAMA ANIA: Bardzo ładne RRR! Ale trochę za głośno.');
  await atak('p', 'jezyk', 0.22);
  await atak('e', 'miazdzenie', 0.4);
  await mow('MAMA ANIA: Nie poddawaj się! Teraz głęboki wdech…');
  await atak('p', 'dmuchanie', 0.14);
  await atak('e', 'trzesienie', null);
  await mow('LOGOKULFON podskoczył i atak chybił!');
  await atak('p', 'masowanie', 0);
  await mow('TYRANOKULFOS mruczy jak kotek… Jego obrona spada!');
  await mow('MAMA ANIA: I na koniec to, co wszyscy lubią najbardziej. ZABAWA!');
  await atak('p', 'zabawa', 0.6);
  await mow('TYRANOKULFOS śmieje się tak bardzo, że nie może już walczyć!');
  await port.anim('ucieka', { strona: 'e' });
  await port.anim('wygrana', {});
  await mow('TYRANOKULFOS ucieka! LOGOKULFON wygrywa!');
  await port.anim('koniec', {});
}

// ---------------------------------------------------------------- cała scena
export const SKRYPTY_TYRAN = {
  async tyranoScena(G, port, wyleczDruzyne) {
    const x = G.x, y = G.y, ty = y - ODSTEP, mama = [x, y - 2], synku = G.imie === 'TATA' ? 'kochanie' : 'synku';
    const jest = !!port.olbrzym;   // prawdziwa gra (z grafiką) czy test w Node
    // Flagę ustawiamy OD RAZU: gdyby coś się w scenie zepsuło, gra nie zacznie jej w kółko od nowa.
    G.flagi.tyrano_spotkany = 1; G.kier = 'up';
    if (jest) { port.muzyka('duch'); await port.anim('trzesienie'); }
    await mowWszystko(port, ['Ziemia się trzęsie… BUM! BUM! BUM!', 'Coś OGROMNEGO idzie prosto na ciebie!']);
    if (jest) {
      port.kamera({ x, y: y - 3, dyst: 21 });
      await port.olbrzym('tyran', 'tyranokulfos', [[x, Math.max(1, ty - 7)], [x, ty]]);
      await port.ryk('tyran');
    }
    await mowWszystko(port, ['???: RRRRRAAAAAAARRR!', 'To TYRANOKULFOS! Legendarny król Kulfonów! Zagradza ci drogę i ryczy okropnie!']);
    if (jest) await port.ryk('tyran');
    await port.mow('Twoje Kulfony chowają się za tobą. Co teraz?!');
    await port.mow('Ale zaraz… Co to leci po niebie? Ptak? Samolot?');
    if (jest) { port.muzyka('walka'); await port.lec('mama', 'mama', [[x - 11, y - 7, 8], [x - 3, y - 1, 5.5], [mama[0], mama[1], 0]], 2.6); }
    await port.mow('Nie! To MAMA ANIA!');
    if (jest) port.obroc('mama', 'up');
    await mowWszystko(port, ['MAMA ANIA: Ej, ty! Zębaty! Zostaw moje dziecko w spokoju!', 'MAMA ANIA: Stań za mną, ' + synku + '. Ja się tym zajmę.']);
    if (port.pokaz) await port.pokaz(() => walkaMamy(port)); else await walkaMamy(port);
    if (jest) { await port.biegnij('tyran', null, [[x, ty], [x, Math.max(0, ty - 12)]], 1.5); port.zabierz('tyran'); port.kamera(null); port.obroc('mama', 'down'); port.muzyka(); }
    await mowWszystko(port, ['MAMA ANIA: Już spokojnie, ' + synku + '. Nie musisz się obawiać.', 'MAMA ANIA: Daj, opatrzę twoje Kulfony.']);
    wyleczDruzyne(G); await port.leczenie();
    await mowWszystko(port, ['Twoje Kulfony są w pełni sił!', 'MAMA ANIA: Możesz kontynuować swoją podróż. A kiedyś… sam się z nim zmierzysz!',
      'MAMA ANIA: TYRANOKULFOS uciekł do swojej DOLINY. Znajdziesz ją na końcu podróży, przy DRODZE ZWYCIĘZCÓW.',
      'MAMA ANIA: Gdy zobaczysz PAŁAC LIGI, nie wchodź od razu. Skręć w ŚCIEŻKĘ NA WSCHÓD, między skały.',
      'MAMA ANIA: To najsilniejszy Kulfon w całej krainie! Boi się tylko LODU, WRÓŻEK i innych SMOKÓW. Weź dużo MIKSTUR!',
      'MAMA ANIA: No, lecę, bo mi zupa wykipi. Pa, ' + synku + '! I załóż czapkę!']);
    if (jest) { await port.lec('mama', 'mama', [[mama[0], mama[1], 0], [x + 3, y - 2, 5], [x + 12, y - 8, 9]], 2.2); port.zabierz('mama'); }
    port.zapisz();
  }
};
