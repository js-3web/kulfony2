// =====================================================================
// FABUŁA ZARZECZA – rozdziały 1–4. Tylko logika i teksty (jak fabula.js).
// Dodatkowe funkcje portu, których używa ten plik:
//   port.odswiezMape()        – przerysuj mapę (np. po rozbiciu zawału)
//   port.wyscig(opt)          – start regat (wynik przychodzi później do SKRYPTY_ZARZECZA.poRegatach)
//   port.innyGraczPrzy(x, y)  – imię innego gracza online stojącego obok pola (x, y) albo null
//   port.koniecEtapu(html)    – plansza końca rozdziału
// =====================================================================
import { GATUNKI, PRZEDMIOTY } from '../dane/kulfony.js';
import { MAPY } from '../dane/mapy.js';
import { stworzKulfona } from './kulfon.js';
import { prowadzacy } from './swiat.js';

const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dodaj = (G, id, ile) => { G.plecak[id] = (G.plecak[id] || 0) + ile; };
async function mowWszystko(port, linie) { for (const t of linie) await port.mow(t); }

// ---------------------------------------------------------------- liderzy i odznaki
export const ODZNAKI = [
  { flaga: 'odznaka_klosa', nazwa: 'ODZNAKA KŁOSA', lider: 'Gospodyni Halina', miasto: 'Zbożyce' },
  { flaga: 'odznaka_kamienia', nazwa: 'ODZNAKA KAMIENIA', lider: 'Sztygar Kazimierz', miasto: 'Skałkowo' },
  { flaga: 'odznaka_fali', nazwa: 'ODZNAKA FALI', lider: 'Bosman Ryś', miasto: 'Portowo' },
  { flaga: 'odznaka_wiatru', nazwa: 'ODZNAKA WIATRU', lider: 'Latarniczka Wanda', miasto: 'Wyspa Mgieł' },
  { flaga: 'odznaka_metropolii', nazwa: 'ODZNAKA METROPOLII', lider: '?', miasto: 'Hrubieszawa' },
  { flaga: 'odznaka_ognia', nazwa: 'ODZNAKA OGNIA', lider: '?', miasto: 'Wulkanowo' },
  { flaga: 'odznaka_lodu', nazwa: 'ODZNAKA LODU', lider: '?', miasto: 'Mroźnica' },
  { flaga: 'odznaka_szczytu', nazwa: 'ODZNAKA SZCZYTU', lider: '?', miasto: 'Gniazdowo' }
];
export const ileOdznak = G => ODZNAKI.filter(o => G.flagi[o.flaga]).length;

export const LIDERZY = {
  halina: {
    odznaka: 'odznaka_klosa',
    trener: { imie: 'GOSPODYNI HALINA', kd: 800, druzyna: [['sloneczko', 11], ['pelzak', 11], ['slonecznik', 13]],
      przegrana: ['HALINA: No proszę! Wyrosłeś jak zboże po deszczu!'], wygrana: ['HALINA: Jeszcze trochę słońca i deszczu – i wrócisz silniejszy.'] },
    przed: ['GOSPODYNI HALINA: Witaj w mojej zagrodzie!', 'Tu wszystko rośnie: marchew, zboże i Kulfony. Moje są twarde jak korzenie dębu.', 'Chcesz ODZNAKĘ KŁOSA? To pokaż, co potrafisz!'],
    po: ['HALINA: Z ODZNAKĄ KŁOSA zboże rozstąpi się przed tobą. Droga na północ, do KAMIENNEGO WĄWOZU, stoi otworem.', 'Za wąwozem jest SKAŁKOWO. Słyszałam, że mają tam kłopot w kopalni…'],
    juz: ['HALINA: Kłosy się kłaniają? Tak trzymaj! Pozdrów ode mnie Skałkowo.']
  },
  kazimierz: {
    odznaka: 'odznaka_kamienia', flagi: ['kilof'],
    trener: { imie: 'SZTYGAR KAZIMIERZ', kd: 1200, druzyna: [['kamyczek', 15], ['gacek', 16], ['glazor', 17]],
      przegrana: ['KAZIMIERZ: Twardy z ciebie gość! Twardszy niż granit!'], wygrana: ['KAZIMIERZ: Skała nie pęka od pierwszego uderzenia. Wróć!'] },
    warunek: { flaga: 'zawal_usuniety', tekst: ['SZTYGAR KAZIMIERZ: Walka? Teraz?! Dwóch moich górników siedzi za zawałem!', 'Tam są dwie DŹWIGNIE – po lewej i po prawej. Trzeba je przełączyć NARAZ, wtedy wiertło rozbije gruz.', 'Jedna osoba nie dobiegnie. Weź brata… albo sprytnego Kulfona!'] },
    przed: ['SZTYGAR KAZIMIERZ: Uratowałeś moich ludzi. Dziękuję.', 'Ale odznakę i tak trzeba wywalczyć – taki jest górniczy zwyczaj. Szczęść Boże i do walki!'],
    po: ['KAZIMIERZ: To ODZNAKA KAMIENIA. A to mój stary KILOF – tobie się bardziej przyda.', 'KILOFEM rozbijesz PĘKNIĘTE SKAŁY. Jedna taka zasypała drogę nad morze, na wschód od miasta.', 'Nad morzem leży PORTOWO. Pozdrów Bosmana Rysia!'],
    juz: ['KAZIMIERZ: KILOF dobrze leży w ręku? Pęknięte skały na wschodzie czekają!']
  },
  rys: {
    odznaka: 'odznaka_fali', flagi: ['lodz'],
    trener: { imie: 'BOSMAN RYŚ', kd: 1600, druzyna: [['krabek', 19], ['meduzka', 19], ['kraboss', 20]],
      przegrana: ['RYŚ: Ahoj! Takiej fali dawno nie widziałem!'], wygrana: ['RYŚ: Morze uczy cierpliwości. Wróć, jak urośniesz!'] },
    warunek: { flaga: 'regaty', skrypt: 'regaty' },
    przed: ['BOSMAN RYŚ: Szybki jesteś na wodzie. Zobaczmy, czy twoje Kulfony też!'],
    po: ['RYŚ: ODZNAKA FALI jest twoja! I jeszcze jedno…', 'Moi rybacy widzą nocą dziwne światła na WYSPIE MGIEŁ. Boją się tam płynąć.', 'Pożyczam ci kuter „RADZYNIANKA”. Stoi na końcu pomostu. Płyń i sprawdź, co tam się dzieje!'],
    juz: ['RYŚ: „Radzynianka” czeka przy pomoście. Wiatr w żagle!']
  },
  wanda: {
    odznaka: 'odznaka_wiatru', flagi: ['piesn_fal'],
    trener: { imie: 'LATARNICZKA WANDA', kd: 2000, druzyna: [['papuzka', 25], ['cwiron', 26], ['mewor', 26], ['mewor', 28]],
      przegrana: ['WANDA: Wiatr zmienił kierunek… na twoją korzyść!'], wygrana: ['WANDA: Mewy wracają do gniazda. Ty też wróć – silniejszy.'] },
    warunek: { flaga: 'stacja_wylaczona', tekst: ['LATARNICZKA WANDA: Witaj na Wyspie Mgieł. Wybacz, nie mam głowy do walk.', 'Te światła w nocy to nie moja latarnia! To SZARA STACJA na wschodzie wyspy – NOWOKULF.', 'Mieszają w głowach statkom i… wielorybom. Wyłącz ich światła, a wtedy powalczymy o odznakę.'] },
    przed: ['WANDA: Światła zgasły! Mgła już rzednie. Dziękuję.', 'A teraz – jak obiecałam. Moje latające Kulfony lubią silny wiatr. Gotowy?'],
    po: ['WANDA: ODZNAKA WIATRU jest twoja. To już czwarta!', 'Nauczę cię jeszcze czegoś: PIEŚNI FAL. Tak dawni rybacy wołali wieloryba z zatoki.', 'Zagraj ją przy ZATOCE WIELORYBÓW: DO – MI – SOL – DO. Ale uważaj: WIELOKULFONOS jest bardzo silny.', 'Weź SUPERKULE od żony rybaka z Portowa, jeśli jeszcze nie masz.'],
    juz: ['WANDA: Pamiętasz PIEŚŃ FAL? DO – MI – SOL – DO. Zagraj ją przy ZATOCE WIELORYBÓW.'],
    koniec: true
  }
};

export const SKRYPTY_ZARZECZA = {
  async lider(G, port, n) {
    const L = LIDERZY[n.lider];
    if (G.flagi[L.odznaka]) return mowWszystko(port, L.juz);
    if (L.warunek && !G.flagi[L.warunek.flaga]) {
      if (L.warunek.skrypt) return SKRYPTY_ZARZECZA[L.warunek.skrypt](G, port, n);
      return mowWszystko(port, L.warunek.tekst);
    }
    if (!G.druzyna.some(m => m.pz > 0)) return port.mow('Twoje Kulfony są zmęczone. Najpierw je wylecz!');
    await mowWszystko(port, L.przed);
    const c = await port.wybierz(['TAK', 'JESZCZE NIE'], { tytul: 'Walczysz o ' + ODZNAKI.find(o => o.flaga === L.odznaka).nazwa + '?' });
    if (c !== 0) return port.mow('Wróć, kiedy będziesz gotowy.');
    const flagi = ['pokonany_' + n.id, L.odznaka, ...(L.flagi || [])];
    const w = await port.walka({ trener: L.trener, flagi, lider: true });
    if (w !== 'wygrana') return;
    for (const f of flagi) G.flagi[f] = 1;
    const odz = ODZNAKI.find(o => o.flaga === L.odznaka);
    await port.anim('wygrana', {});
    await port.mow(G.imie + ' otrzymuje ' + odz.nazwa + '! (odznak: ' + ileOdznak(G) + ' z 8)');
    await mowWszystko(port, L.po);
    port.zapisz();
    if (L.koniec) await port.koniecEtapu(`<h1>KONIEC ROZDZIAŁU 4</h1><p>Brawo, ${esc(G.imie)}! Masz już 4 odznaki Zarzecza.</p>
      <p>Laborantka NOWOKULF wymknęła się do <b>HRUBIESZAWY</b>. Tam, w wielkiej metropolii, dr Klonowski ukrywa swoje laboratorium…</p>
      <p>Ciąg dalszy w następnej wersji gry. Do tego czasu spróbuj zawołać WIELOKULFONOSA w ZATOCE WIELORYBÓW!</p><p class="mrug">naciśnij A</p>`);
  },

  // --- rozdział 2: dwie dźwignie (kopalnia) / światła (stacja NOWOKULF) ---
  async dzwignia(G, port, x, y) {
    const m = MAPY[G.mapa];
    if (m.id === 'stacja') {
      if (G.flagi.stacja_wylaczona) return port.mow('Dźwignia jest już przełączona. Światła stacji nie działają.');
      G.flagi.stacja_wylaczona = 1; port.odswiezMape();
      await mowWszystko(port, ['KLIK! Lampy na dachu stacji gasną jedna po drugiej.', 'Za oknem mgła zaczyna rzednąć. Fałszywe światła NOWOKULF zgasły!', 'Trzeba powiedzieć o tym Latarniczce Wandzie.']);
      port.zapisz(); return;
    }
    if (G.flagi.zawal_usuniety) return port.mow('Dźwignia jest już przełączona. Wiertło odpoczywa.');
    let druga = null;
    m.kafle.forEach((r, yy) => [...r].forEach((c, xx) => { if (c === 'v' && (xx !== x || yy !== y)) druga = [xx, yy]; }));
    const brat = druga && port.innyGraczPrzy(druga[0], druga[1]);
    if (brat) await mowWszystko(port, [brat + ' stoi przy drugiej dźwigni!', 'Raz… dwa… TRZY! Obie dźwignie przełączone NARAZ!']);
    else {
      await port.mow('Dźwignia ani drgnie. Druga jest po drugiej stronie korytarza – trzeba je przełączyć NARAZ.');
      const k = prowadzacy(G);
      if (!k) return port.mow('Gdyby tak był tu ktoś do pomocy…');
      const c = await port.wybierz(['POPROŚ ' + k.nazwa, 'ZOSTAW'], { tytul: 'Kto przełączy drugą dźwignię?' });
      if (c !== 0) return port.mow('(Wskazówka: brat online może stanąć przy drugiej dźwigni. Albo poproś swojego Kulfona.)');
      await mowWszystko(port, [k.nazwa + ' biegnie do drugiej dźwigni i łapie ją z całych sił!', 'Raz… dwa… TRZY! Obie dźwignie przełączone NARAZ!']);
    }
    G.flagi.zawal_usuniety = 1; port.odswiezMape();
    await mowWszystko(port, ['WRRRRRR! Wielkie wiertło kruszy gruz…', 'Zawał rozbity! Górnicy są wolni!']);
    port.zapisz();
  },
  async gornikowa(G, port) {
    if (!G.flagi.zawal_usuniety) return mowWszystko(port, ['GÓRNIKOWA: Mój Zbyszek jest za zawałem w kopalni…', 'Sztygar mówi, że potrzeba dwóch osób do dźwigni. Pomożesz?']);
    if (G.flagi.prezent_gornikowa) return port.mow('GÓRNIKOWA: Zbyszek wrócił cały i zdrowy. Nigdy ci tego nie zapomnę!');
    G.flagi.prezent_gornikowa = 1; dodaj(G, 'supermikstura', 2);
    await mowWszystko(port, ['GÓRNIKOWA: Uratowałeś mojego Zbyszka! Weź to, proszę.', G.imie + ' otrzymuje SUPERMIKSTURA ×2! (leczy 60 PŻ)']);
    port.zapisz();
  },
  async kilof_tablica(G, port) {
    return mowWszystko(port, G.flagi.kilof ? ['SKAŁKOWO – miasto górników.', '→ WSCHÓD: SZLAK NADMORSKI (droga odkopana – dzięki za KILOF!)']
      : ['SKAŁKOWO – miasto górników.', '→ WSCHÓD: SZLAK NADMORSKI – drogę zasypała PĘKNIĘTA SKAŁA. Do rozbicia potrzebny KILOF.', '↑ KOPALNIA – sztygar Kazimierz']);
  },

  // --- rozdział 3: regaty z Bosmanem ---
  async regaty(G, port) {
    await mowWszystko(port, ['BOSMAN RYŚ: Ahoj! Chcesz odznakę? U mnie najpierw się PŁYWA!', 'Regaty: płyniesz łódką slalomem między skałami do CZERWONEJ BOI. Masz 25 sekund – tyle mnie zajmuje ta trasa.', 'Strzałkami sterujesz łódką. Kto pierwszy przy boi, ten wygrywa!']);
    const c = await port.wybierz(['PŁYNĘ!', 'JESZCZE NIE'], { tytul: 'Startujesz w regatach?' });
    if (c !== 0) return port.mow('RYŚ: Morze poczeka. Ja też.');
    await port.mow('RYŚ: Na start… gotowi… PŁYŃ!');
    port.wyscig({ mapa: 'regaty', x: 1, y: 5, czas: 25 });
  },
  async poRegatach(G, port, wygrana) {
    if (wygrana) {
      G.flagi.regaty = 1;
      await mowWszystko(port, ['BOSMAN RYŚ: Niech mnie kraken porwie! Byłeś przy boi przede mną!', 'Uczciwie wygrane regaty. Teraz możemy walczyć o ODZNAKĘ FALI. Pogadaj ze mną, jak będziesz gotowy.']);
      port.zapisz();
    } else await mowWszystko(port, ['BOSMAN RYŚ: Ha! Tym razem ja byłem pierwszy.', 'Nie martw się, mnie też nie wychodziło na początku. Spróbuj jeszcze raz!']);
  },
  async rybaczka(G, port) {
    if (G.flagi.prezent_rybaczka) return port.mow('ŻONA RYBAKA: Wieloryb z legendy… Mój dziadek mówił, że wynurza się tylko na PIEŚŃ FAL.');
    G.flagi.prezent_rybaczka = 1; dodaj(G, 'superkula', 3);
    await mowWszystko(port, ['ŻONA RYBAKA: Płyniesz kiedyś na WYSPĘ MGIEŁ? W jej zatoce żyje wieloryb z legendy.', 'Mój dziadek próbował go złapać zwykłą kulą. Kula odbiła się jak piłka!', 'Weź te SUPERKULE. Łapią dwa razy lepiej.', G.imie + ' otrzymuje SUPERKULA ×3!']);
    port.zapisz();
  },

  // --- rozdział 4: zatoka i legenda ---
  async zatoka(G, port) {
    if (G.flagi.zlapany_wielokulfonos) return mowWszystko(port, ['ZATOKA WIELORYBÓW', 'Woda jest spokojna. Gdzieś daleko pluska fontanna w kształcie korony.']);
    if (G.flagi.wieloryb_wezwany) return port.mow(G.flagi.spi_wielokulfonos ? 'WIELOKULFONOS odpoczywa w głębinie. Wróci, gdy twoje Kulfony odpoczną w KULFOCENTRUM.' : 'WIELOKULFONOS czeka na końcu pomostu!');
    if (!G.flagi.piesn_fal) return mowWszystko(port, ['ZATOKA WIELORYBÓW', 'Fale szumią. Czasem w głębi przesuwa się ogromny cień…', 'Może ktoś na wyspie wie, jak zawołać wieloryba?']);
    await port.mow('Stajesz nad brzegiem i grasz PIEŚŃ FAL…');
    const nuty = ['DO', 'RE', 'MI', 'FA', 'SOL'], dobra = ['DO', 'MI', 'SOL', 'DO'];
    for (let i = 0; i < 4; i++) {
      const c = await port.wybierz(nuty, { tytul: 'Nuta ' + (i + 1) + ' z 4', kolumny: 5 });
      if (c < 0) return;
      await port.anim('nuta', { i: c });
      if (nuty[c] !== dobra[i]) return mowWszystko(port, ['♪ ' + nuty[c] + '… Morze milczy.', 'To chyba nie ta melodia. (Wanda mówiła: DO – MI – SOL – DO)']);
    }
    G.flagi.wieloryb_wezwany = 1; delete G.flagi.spi_wielokulfonos;
    await mowWszystko(port, ['♪ DO – MI – SOL – DO ♪', 'Woda w zatoce zaczyna wirować…', 'Z głębiny wynurza się OGROMNY granatowy wieloryb! Jego fontanna ma kształt korony!']);
    port.zapisz();
  },
  async legenda(G, port, n) {
    const [id, lvl] = n.legenda, g = GATUNKI[id];
    await mowWszystko(port, [g.nazwa + ' patrzy na ciebie wielkimi, mądrymi oczami.', 'To LEGENDARNY KULFON. Z tej walki nie da się uciec!']);
    if (!G.druzyna.some(m => m.pz > 0)) return port.mow('Twoje Kulfony są zmęczone. Najpierw je wylecz!');
    const c = await port.wybierz(['WALCZ!', 'JESZCZE NIE'], { tytul: 'Zmierzysz się z ' + g.nazwa + '?' });
    if (c !== 0) return;
    const w = await port.walka({ dziki: stworzKulfona(id, lvl), legenda: true });
    if (w === 'zlapany') { G.flagi['zlapany_' + n.id] = 1; await port.mow('Legendarny ' + g.nazwa + ' dołącza do twojej drużyny! Niesamowite!'); }
    else { G.flagi['spi_' + n.id] = 1; await port.mow(g.nazwa + ' zanurza się w głębinie… Wróci, gdy twoje Kulfony odpoczną w KULFOCENTRUM.'); }
    port.zapisz();
  }
};
