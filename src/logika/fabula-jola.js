// =====================================================================
// BABCIA JOLA I NERO (wersja 2.23) – scena na początku DROGI ZWYCIĘZCÓW. Bez rysowania.
//
// Przebieg: babcia Jola spaceruje z NEREM (mały czarny pies, NIE Kulfon) → prosi o pomoc w sprzątaniu →
//   rozmowę przerywa LABRAPIESEŁ → na arenie najpierw stoi NERO i używa STRACH I PANIKA → babcia woła o pomoc →
//   do tej samej walki wchodzi drużyna gracza → nagroda: pieniądze i jedyna STAROŻYTNA KULFOKULA → babcia
//   bierze NERA na ręce i wraca do domu.
//
// Dwie flagi w zapisie:
//   jola_spotkana – pierwsza rozmowa już była (po przegranej zaczynamy od krótszej wersji, bez powtarzania wszystkiego),
//   jola_nagroda  – LABRAPIESEŁ przepędzony albo złapany, nagroda odebrana; scena nigdy się nie powtórzy.
//
// port.biegnij / naRece / zabierz są tylko w prawdziwej grze; w testach w Node zostają same teksty.
// =====================================================================
import { RUCHY } from '../dane/kulfony.js';
import { stworzKulfona } from './kulfon.js';

export const NAGRODA_KD = 5000, POZIOM_LABRAPIESLA = 52;
const DROGA = 20;   // wiersz mapy, którym biegnie początek drogi

async function mowWszystko(port, linie) { for (const t of linie) await port.mow(t); }

// Trzy kroki za wejściem z GNIAZDOWA. To jedyne wejście na tę mapę od strony krainy, więc nikt babci nie ominie.
// Musi być choć jeden sprawny Kulfon – inaczej nie byłoby kim pomóc.
export function jolaSpaceruje(G) {
  return G.mapa === 'droga_zwyciezcow' && G.x >= 3 && G.y >= 17 && !G.flagi.jola_nagroda && G.druzyna.some(m => m.pz > 0);
}

// Początek walki, zanim wejdzie drużyna gracza: LABRAPIESEŁ straszy, NERO panikuje. Tu nic nie jest losowane.
export async function neroPanikuje(W, port, wolanie) {
  const E = W.E, nero = stworzKulfona('nero', 3);
  const ruch = async (kto, strona, id) => {
    const r = RUCHY[id]; await port.mow(kto.nazwa + ' używa: ' + r.nazwa + '!');
    await port.anim('atak', { strona, ruch: id, typ: r.typ, moc: r.moc, chybil: false });
  };
  W.P = nero;   // na chwilę „naszym” zawodnikiem jest NERO (pasek PŻ też pokazuje jego)
  await port.mow(E.nazwa + ' atakuje NERO!');
  await port.anim('wyslij', { strona: 'p', m: nero });
  await port.mow('NERO: Iiip?!');
  await ruch(E, 'e', 'szczek');
  await port.mow('NERO trzęsie się jak galaretka!');
  await ruch(nero, 'p', 'panika');
  W.st.e.obr = Math.max(-6, W.st.e.obr + RUCHY.panika.efekt[1]);   // zdziwiony LABRAPIESEŁ naprawdę walczy potem z trochę słabszą OBRONĄ
  await port.anim('status', { strona: 'e', w_gore: false });
  await port.mow(E.nazwa + ' gapi się zdziwiony i zapomina się bronić. OBRONA spada!');
  await port.mow(wolanie);
  await port.anim('powrot', { strona: 'p' });
  await port.mow('NERO chowa się za babcią. Teraz twoja kolej!');
}

export const SKRYPTY_JOLA = {
  async babciaJola(G, port) {
    const x = G.x, y = G.y, jest = !!port.naRece;   // prawdziwa gra (z grafiką) czy test w Node
    const wnusiu = G.imie === 'TATA' ? 'kochanie' : 'wnusiu', Wnusiu = wnusiu[0].toUpperCase() + wnusiu.slice(1);
    const pierwszy = !G.flagi.jola_spotkana, babcia = [x + 2, y], nero = [x + 1, y];
    G.kier = 'right';
    if (jest) {
      port.kamera({ x: x + 2, y: y + 0.5, dyst: 9.5 });   // z bliska – NERO jest naprawdę malutki; oddala ją z powrotem main.js
      await Promise.all([port.biegnij('jola', 'babcia_jola', [[x + 8, DROGA], [x + 2, DROGA], babcia], 0.75),
        port.biegnij('nero', { gatunek: 'nero', rozmiar: 0.62, lekki: true }, [[x + 7, DROGA], [x + 1, DROGA], nero], 0.75)]);
      port.obroc('jola', 'left'); port.obroc('nero', 'left');
    }
    if (pierwszy) {
      await port.mow('BABCIA JOLA: Cześć, ' + (G.imie === 'TATA' ? 'kochanie' : 'wnusiu kochany') + '! Właśnie wyprowadzam NERO. Pomożesz mi zebrać po nim kupy?');
      const c = await port.wybierz(['JASNE, BABCIU!', 'FUJ… NO DOBRZE'], { tytul: 'Co odpowiesz babci?', anuluj: false });
      await port.mow(G.imie + ': ' + (c === 1 ? 'Fuj… no dobrze, dawaj worecz—' : 'Jasne, babciu! Gdzie masz worecz—'));
      G.flagi.jola_spotkana = 1; port.zapisz();
    } else await port.mow('BABCIA JOLA: ' + Wnusiu + ', dobrze, że jesteś! Ten wielki łobuz znowu się tu kręci…');

    await port.mow('HAU! HAU! HAU!');
    if (jest) {
      const [bx, by] = babcia, kolko = [nero, [bx, by + 1], [bx + 1, by], [bx, by - 1], [bx - 1, by], [bx, by + 1], [bx + 1, by], [bx, by - 1], nero];
      await Promise.all([port.biegnij('labra', { gatunek: 'labrapiesel', rozmiar: 1.35, lekki: true }, [[x + 10, DROGA], [x + 4, DROGA], [bx + 2, by]], 1.7),
        port.biegnij('nero', null, kolko, 1.7)]);   // NERO biega wokół babci
      port.obroc('labra', 'left'); port.obroc('jola', 'right'); port.obroc('nero', 'right');
    }
    await port.mow('To LABRAPIESEŁ! Wielki, biały i puchaty. I pędzi prosto na NERO!');

    const wynik = await port.walka({
      dziki: stworzKulfona('labrapiesel', POZIOM_LABRAPIESLA),
      bezUcieczki: 'Nie możesz zostawić NERO w potrzebie!',
      wstep: async (W, p) => {
        await neroPanikuje(W, p, 'BABCIA JOLA: ' + Wnusiu + ', pomóż mojemu Nerusiowi!');
        if (jest) port.zabierz('labra');   // mapa jest teraz zasłonięta areną, więc nie widać, że znika
      }
    });
    if (wynik !== 'wygrana' && wynik !== 'zlapany') return;   // przegrana: port.walka odesłał gracza do leczenia, babcia czeka dalej

    G.flagi.jola_nagroda = 1; G.kd = Math.min(999999, G.kd + NAGRODA_KD); G.plecak.starozytna = 1; port.zapisz();   // od razu do zapisu – zamknięcie gry w środku rozmowy nie zabierze nagrody
    if (jest) port.obroc('jola', 'left');
    if (wynik === 'wygrana') {
      const ucieka = jest && port.biegnij('labra', { gatunek: 'labrapiesel', rozmiar: 1.35, lekki: true }, [[x + 4, y], [x + 4, DROGA], [x + 13, DROGA]], 1.8).then(() => port.zabierz('labra'));
      await port.mow('LABRAPIESEŁ podkula ogon i zmyka w stronę wysokiej trawy!'); await ucieka;
    }
    await mowWszystko(port, ['BABCIA JOLA: Uratowałeś mojego Nerusia! Mój bohater!',
      'BABCIA JOLA: ' + Wnusiu + ', weź te pieniążki i kup sobie coś ładnego.']);
    await port.anim('znalezisko'); await port.mow(G.imie + ' otrzymuje ' + NAGRODA_KD + ' KD!');
    await mowWszystko(port, ['BABCIA JOLA: Daję ci też moją kulfokulę. Przekazała mi ją moja mama, czyli prababcia JADZIA…',
      'BABCIA JOLA: …a ona otrzymała ją od swojej mamy. Jest potężna i potrafi złapać KAŻDEGO Kulfona!']);
    await port.anim('znalezisko');
    await mowWszystko(port, [G.imie + ' otrzymuje STAROŻYTNĄ KULFOKULĘ!', 'Jest tylko JEDNA w całej grze i zawsze łapie. Dobrze się zastanów, na kogo ją zachować!']);
    if (jest) { await port.biegnij('nero', null, [nero, [x + 1.6, y]], 0.8); port.naRece('nero', 'jola'); }
    await mowWszystko(port, ['BABCIA JOLA: No chodź, Nerusiu, na rączki. Już po strachu.', 'BABCIA JOLA: Wracamy do domu. Pa, ' + wnusiu + '! I wpadnij na obiad!']);
    if (jest) {   // obchodzi gracza dołem i wychodzi na lewo, do GNIAZDOWA
      const droga = port.biegnij('jola', null, [babcia, [x + 2, DROGA + 1], [1, DROGA + 1], [1, DROGA], [-2, DROGA]], 0.9);
      port.kamera({ x, y, dyst: 11 }); G.kier = 'down'; await droga; G.kier = 'left'; port.zabierz('nero'); port.zabierz('jola');
    }
    port.zapisz();
  }
};
