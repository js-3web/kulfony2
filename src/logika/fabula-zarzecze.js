// =====================================================================
// FABUŁA ZARZECZA – rozdziały 1–4. Tylko logika i teksty (jak fabula.js).
// Dodatkowe funkcje portu, których używa ten plik:
//   port.odswiezMape()        – przerysuj mapę (np. po rozbiciu zawału)
//   port.wyscig(opt)          – start regat (wynik przychodzi później do SKRYPTY_ZARZECZA.poRegatach)
//   port.innyGraczPrzy(x, y)  – imię innego gracza online stojącego obok pola (x, y) albo null
//   port.koniecEtapu(html)    – plansza końca rozdziału
// =====================================================================
import { SKRYPTY_MIEJSC } from './fabula-miejsca.js';
import { GATUNKI, PRZEDMIOTY } from '../dane/kulfony.js';
import { MAPY } from '../dane/mapy.js';
import { stworzKulfona } from './kulfon.js';
import { prowadzacy } from './swiat.js';

const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dodaj = (G, id, ile) => { G.plecak[id] = (G.plecak[id] || 0) + ile; };
async function mowWszystko(port, linie) { for (const t of linie) await port.mow(t); }

export const TRENER_ASYSTENTKA = { imie: 'ASYSTENTKA DOKTORA', kd: 3000, druzyna: [['klonek', 31], ['czikulinda', 33]],
  przegrana: ['ASYSTENTKA: Nawet CZIKULINDA… Doktor mnie zwolni.'], wygrana: ['ASYSTENTKA: Przytulas działa na każdego! Ha!'] };

// ---------------------------------------------------------------- liderzy i odznaki
export const ODZNAKI = [
  { flaga: 'odznaka_klosa', nazwa: 'ODZNAKA KŁOSA', lider: 'Gospodyni Halina', miasto: 'Zbożyce' },
  { flaga: 'odznaka_kamienia', nazwa: 'ODZNAKA KAMIENIA', lider: 'Sztygar Kazimierz', miasto: 'Skałkowo' },
  { flaga: 'odznaka_fali', nazwa: 'ODZNAKA FALI', lider: 'Bosman Ryś', miasto: 'Portowo' },
  { flaga: 'odznaka_wiatru', nazwa: 'ODZNAKA WIATRU', lider: 'Latarniczka Wanda', miasto: 'Wyspa Mgieł' },
  { flaga: 'odznaka_metropolii', nazwa: 'ODZNAKA METROPOLII', lider: 'Młody Jarek (z przeszłości)', miasto: 'Hrubieszawa' },
  { flaga: 'odznaka_ognia', nazwa: 'ODZNAKA OGNIA', lider: 'Kowal Bogdan', miasto: 'Wulkanowo' },
  { flaga: 'odznaka_lodu', nazwa: 'ODZNAKA LODU', lider: 'Narciarka Ola', miasto: 'Mroźnica' },
  { flaga: 'odznaka_szczytu', nazwa: 'ODZNAKA SZCZYTU', lider: 'Mistrz Gór Zenon', miasto: 'Gniazdowo' }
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

LIDERZY.bogdan = {
  odznaka: 'odznaka_ognia',
  trener: { imie: 'KOWAL BOGDAN', kd: 3200, druzyna: [['dymek', 37], ['lawosz', 38], ['zarogad', 39]],
    przegrana: ['KOWAL BOGDAN: Ho, ho! Twardszy jesteś niż moje kowadło!'], wygrana: ['KOWAL BOGDAN: Za wcześnie wyjąłeś żelazo z ognia. Wróć, gdy się zahartujesz!'] },
  przed: ['KOWAL BOGDAN: Zgasiliście laboratorium w Hrubieszawie? Słyszałem, słyszałem!', 'Pod Kalderą NOWOKULF wierci w stronę śpiącego smoka. Ja tam nie wejdę – kolano. Ale ty możesz.', 'Najpierw jednak pokaż, ile w tobie ognia. Walczymy o ODZNAKĘ OGNIA!'],
  po: ['KOWAL BOGDAN: Masz ODZNAKĘ OGNIA. Strażnik wulkanu cię przepuści.', 'W Kalderze stoją trzy stare POCHODNIE. Zapali je tylko Kulfon ognisty – ŻARZYK z pustkowi się nada.', 'Gdy zapłoną wszystkie trzy, smok się obudzi i sam przegoni złodziei. Tak mówi legenda.'],
  juz: ['KOWAL BOGDAN: Trzy pochodnie, pamiętaj! I uważaj na lawę – lubi buty.']
};
// Finał gry: tytuł Czempiona, prezenty (CZIKULINDA od policji, PUSZEK od taty) i Liga gotowa na rewanże
async function finalLigi(G, port) {
  const pierwszy = !G.flagi.czempion;
  G.flagi.czempion = 1;
  if (!G.flagi.czempion_data) G.flagi.czempion_data = new Date().toLocaleDateString('sv-SE');   // do SALI SŁAWY braci (2.15.2)
  if (port.wyglad) port.wyglad();   // brat online od razu dowie się o nowym CZEMPIONIE
  await port.anim('wygrana', {});
  await mowWszystko(port, ['CZEMPION JACEK: Gratulacje! Od dziś TY jesteś CZEMPIONEM LIGI ZARZECZA!', 'Twoje imię i twoje Kulfony trafiają do SALI SŁAWY. Na zawsze!']);
  if (pierwszy) {
    await mowWszystko(port, ['Do komnaty wchodzi POLICJANT z Hrubieszawy. Na rękach trzyma białą, puchatą kulkę…', 'POLICJANT: Ta mała z laboratorium nie chce zostać z nikim innym. Cały czas piszczy i wypatruje ciebie.', 'POLICJANT: Szef policji zdecydował: CZIKULINDA zostaje z tobą. Opiekuj się nią!']);
    await port.mow(G.imie + ' otrzymuje ' + dajPrezent(G, 'czikulinda', 50) + '!');
    await mowWszystko(port, ['A potem dzwoni telefon. To TATA!', 'TATA: Słyszałem, że masz nowy tytuł! Jestem z ciebie dumny!', 'TATA: Wiesz, znalazłem dziś na strychu mój stary kojec. A w nim… śpiącego, biało-czarnego psa. Wygląda jak MÓJ PUSZEK sprzed lat!',
      'TATA: Nie wiem, jak to możliwe. Może jakaś maszyna czasu? Ha! Bajki. W każdym razie – on chce do ciebie. Wysyłam go Kulfopocztą!']);
    await port.mow(G.imie + ' otrzymuje ' + dajPrezent(G, 'puszek', 50) + '!');
    G.flagi.most_otwarty = 1;
    await mowWszystko(port, ['Tydzień później w RADZYNIOWIE gra orkiestra.', 'WUJEK JACEK z całą wsią skończył NOWY MOST przez WIELKĄ RZEKĘ!',
      'MAMA, BABCIA DANUSIA i PROF. GAŁĄZKA przecinają wstęgę.', 'Na tablicy przy moście błyszczy napis: MOST IMIENIA ' + G.imie + '.']);
  }
  for (const f of LIGA_FLAGI) delete G.flagi[f];   // Liga czeka na rewanże
  port.zapisz();
  await port.koniecEtapu(`<h1>CZEMPION ZARZECZA</h1><p>${esc(G.imie)} – SALA SŁAWY LIGI ZARZECZA</p>
    <p>${G.druzyna.map(m => esc(m.nazwa) + ' Lv ' + m.lvl).join(' · ')}</p>
    <p>Dziękujemy za grę w <b>KULFONY 2</b>!</p>
    <p>Gra trwa dalej: złap legendy (WIELOKULFONOS, DRAKOKULFON, MAMUTONIS, ORROS), zajrzyj do zamkniętego laboratorium w Hrubieszawie, zrób rewanże z liderami, uzupełnij KULFODEKS u profesora i wróć do Ligi.</p><p class="mrug">naciśnij A</p>`);
}
// ---------------------------------------------------------------- gra po finale
// Dzisiejsza data (rok-miesiąc-dzień) – rewanż z liderem raz dziennie. W testach można ją podmienić.
export const dzien = { dzis: () => new Date().toLocaleDateString('sv-SE') };
// Drużyna na rewanż: te same Kulfony, ale najsilniejszy ma poziom 60, a reszta odpowiednio mniej
export function druzynaRewanzu(druzyna) {
  const max = Math.max(...druzyna.map(([, l]) => l));
  return druzyna.map(([id, l]) => [id, Math.max(55, l - max + 60)]);
}
async function rewanzLidera(G, port, n, L) {
  const klucz = 'rewanz_' + n.lider, imie = L.trener.imie;
  if (G.flagi[klucz] === dzien.dzis()) return port.mow(imie + ': Dzisiaj już walczyliśmy! Wróć jutro – moje Kulfony muszą odpocząć.');
  if (!G.druzyna.some(m => m.pz > 0)) return port.mow('Twoje Kulfony są zmęczone. Najpierw je wylecz!');
  await port.mow(imie + ': CZEMPION LIGI w moich progach! Moje Kulfony też trenowały. Rewanż?');
  const c = await port.wybierz(['TAK', 'NIE TERAZ'], { tytul: 'Rewanż z ' + imie + ' (poziom 55–60, raz dziennie, przegrana nic nie kosztuje)?' });
  if (c !== 0) return port.mow(imie + ': Jak chcesz. Zapraszam kiedy indziej!');
  // Rewanż jest „przyjazny” (2.15.2): przegrana nie zabiera połowy KD i nie odsyła do KULFOCENTRUM – jak walka z tatą.
  const trener = { ...L.trener, kd: L.trener.kd * 2, druzyna: druzynaRewanzu(L.trener.druzyna), przyjazny: true,
    wygrana: [imie + ': Ha! Tym razem ja górą! Ale walczyłeś świetnie.', imie + ': Wróć jutro – może wtedy ty wygrasz!'] };
  const w = await port.walka({ trener, lider: true });
  G.flagi[klucz] = dzien.dzis();   // jedna próba dziennie – wygrana czy nie
  if (w === 'wygrana') { dodaj(G, 'supermikstura', 2); await port.mow(imie + ': Czempion to czempion! Weź SUPERMIKSTURA ×2 na drogę.'); }
  port.zapisz();
}

// Prezent z fabuły: do drużyny, a gdy pełna – do SKRZYNKI
function dajPrezent(G, id, lvl) {
  const k = stworzKulfona(id, lvl);
  G.widziane[id] = 1; G.zlapane[id] = 1;
  if (G.druzyna.length < 6) G.druzyna.push(k); else G.skrzynka.push(k);
  return k.nazwa + (G.druzyna.includes(k) ? '' : ' (trafia do SKRZYNKI)');
}
const ilePochodni = G => Object.keys(G.flagi).filter(f => f.startsWith('pochodnia_')).length;

LIDERZY.ola = {
  odznaka: 'odznaka_lodu',
  trener: { imie: 'NARCIARKA OLA', kd: 3600, druzyna: [['sniezak', 42], ['fokarz', 43], ['pingwinor', 45]],
    przegrana: ['NARCIARKA OLA: Ale zjazd! Pierwsze miejsce dla ciebie!'], wygrana: ['NARCIARKA OLA: Za szybko w zakręt! Wróć po rozgrzewce.'] },
  przed: ['NARCIARKA OLA: Dojechałeś aż tutaj po lodzie? Brawo, to połowa sukcesu!', 'Wulkan się obudził, a na przełęczy zrobiło się dziwnie zimno. Ktoś coś zamraża w jaskini…', 'Najpierw jednak zawody. Walczymy o ODZNAKĘ LODU!'],
  po: ['NARCIARKA OLA: ODZNAKA LODU jest twoja. Z nią odkopiesz wejście do LODOWEJ JASKINI na przełęczy.', 'W jaskini śpi MAMUTONIS. Mówią, że budzi go tylko RÓG PASTERSKI.', 'Pasterz Wojtek mieszka tu w Mroźnicy, w domu z kominem. Idź do niego!'],
  juz: ['NARCIARKA OLA: Pamiętaj: na lodzie hamują tylko kamienie!']
};
export const TRENER_ROZA2 = { imie: 'KIEROWNICZKA ROZA', kd: 2400, druzyna: [['gackor', 41], ['lawosz', 42], ['pingwinor', 43]],
  przegrana: ['KIEROWNICZKA ROZA: Nie! Znowu?! Doktor mnie zwolni…'], wygrana: ['KIEROWNICZKA ROZA: Zamrażarka zostaje włączona. Do widzenia!'] };

LIDERZY.zenon = {
  odznaka: 'odznaka_szczytu',
  trener: { imie: 'MISTRZ GÓR ZENON', kd: 4000, druzyna: [['sokolik', 45], ['elfira', 46], ['kozioron', 46]],
    przegrana: ['MISTRZ GÓR ZENON: Wszedłeś na mój szczyt. Pierwszy od trzydziestu lat!'], wygrana: ['MISTRZ GÓR ZENON: Góry uczą pokory. Wróć, gdy złapiesz oddech.'] },
  przed: ['MISTRZ GÓR ZENON: Smok, mamut… a teraz orzeł. Zbierasz legendy jak znaczki?', 'Na Orlim Gnieździe dr Klonowski zamknął ORROSA w klatce. Kto tam pójdzie, musi być naprawdę silny.', 'Sprawdźmy, czy jesteś gotów. Walczymy o ODZNAKĘ SZCZYTU – ostatnią z ośmiu!'],
  po: ['MISTRZ GÓR ZENON: Masz ODZNAKĘ SZCZYTU. Masz wszystkie osiem! Góral przepuści cię na Orle Gniazdo.', 'Doktor nie będzie sam. Na szczycie walczy się we dwóch – weź brata, jeśli możesz.', 'A jak nie… góry czasem przysyłają pomoc. Zobaczysz.'],
  juz: ['MISTRZ GÓR ZENON: Orle Gniazdo jest na północ od wioski. Powodzenia!']
};
// Finał z NOWOKULF: doktor i Roza wystawiają po jednym Kulfonie naraz (walka 2 na 2).
export const TRENER_KLONOWSKI = { imie: 'DR KLONOWSKI I ROZA', kd: 6000, druzyna: [['klonek', 50], ['mglistrach', 50], ['zarogad', 51], ['pingwinor', 51], ['kozioron', 51], ['klonek', 53]],
  przegrana: ['DR KLONOWSKI: Niemożliwe… Dzieci… i jakiś chłopak z psem… pokonały ULEPSZACZ!'], wygrana: ['DR KLONOWSKI: Nauka zwycięża! Wracajcie do piaskownicy!'] };
// Gdy brata nie ma w pobliżu, w finale pomaga MŁODY JAREK z PUSZKIEM (sterowany przez komputer)
export const SOJUSZNIK_JAREK = { imie: 'MŁODY JAREK', druzyna: [['puszek', 47], ['golabek', 45], ['gackor', 45]] };

// --- LIGA ZARZECZA: 4 mistrzów i Czempion (rozdział 9). Przegrana = od nowa od pierwszej komnaty.
export const LIGA = {
  wiktoria: { flaga: 'liga_1', trener: { imie: 'MISTRZYNI MROKU WIKTORIA', kd: 5000, druzyna: [['mglistrach', 56], ['gackor', 56], ['zarogad', 56], ['lawosz', 57], ['mglistrach', 58]],
      przegrana: ['WIKTORIA: Światło jednak wygrało… Idź dalej.'], wygrana: ['WIKTORIA: Ciemność cię pochłonęła. Wróć od początku!'] },
    przed: ['MISTRZYNI MROKU WIKTORIA: Witaj w pierwszej komnacie Ligi. Tu zawsze jest noc.', 'Moje Kulfony widzą w ciemności. A ty?'] },
  gerwazy: { flaga: 'liga_2', trener: { imie: 'MISTRZ KAMIENIA GERWAZY', kd: 5200, druzyna: [['glazor', 56], ['lawosz', 56], ['kraboss', 57], ['kozioron', 58]],
      przegrana: ['GERWAZY: Skała pękła. Szacunek!'], wygrana: ['GERWAZY: Twardy jak kamień to ja jestem. Od początku!'] },
    przed: ['MISTRZ KAMIENIA GERWAZY: Byłem górnikiem w Skałkowie, zanim Kazimierz się urodził!', 'Moje Kulfony to góra. Przesuniesz górę?'] },
  lilianna: { flaga: 'liga_3', trener: { imie: 'MISTRZYNI WRÓŻEK LILIANNA', kd: 5400, druzyna: [['elfira', 56], ['papuzka', 56], ['slonecznik', 57], ['elfira', 58]],
      przegrana: ['LILIANNA: Czary prysły… ale było pięknie!'], wygrana: ['LILIANNA: Bajka się skończyła. Zacznij od pierwszej strony!'] },
    przed: ['MISTRZYNI WRÓŻEK LILIANNA: Och, jaki słodki trener! Wróżki cię polubią…', '…a potem rozniosą na brokat!'] },
  boleslaw: { flaga: 'liga_4', trener: { imie: 'MISTRZ WIATRU BOLESŁAW', kd: 5600, druzyna: [['sokolik', 57], ['mewor', 57], ['papuzka', 57], ['cwiron', 57], ['sokolik', 59]],
      przegrana: ['BOLESŁAW: Wiatr się zmienił… na twoją korzyść. Czempion czeka.'], wygrana: ['BOLESŁAW: Zdmuchnięty! Od początku!'] },
    przed: ['MISTRZ WIATRU BOLESŁAW: Ostatnia komnata przed Czempionem. Latam od siedemdziesięciu lat!', 'Uważaj, żeby cię nie zdmuchnęło.'] },
  czempion: { flaga: 'liga_5', trener: { imie: 'CZEMPION JACEK', kd: 10000, druzyna: [['kicajan', 58], ['ryjowiec', 58], ['kraboss', 59], ['zarogad', 59], ['mchodab', 60]],
      przegrana: ['CZEMPION JACEK: No proszę… Pokonał mnie ktoś z rodziny. ZNOWU!'], wygrana: ['CZEMPION JACEK: Jeszcze nie teraz, mistrzu. Ale jesteś blisko!'] },
    przed: ['…', 'WUJEK JACEK?!', 'CZEMPION JACEK: Niespodzianka! Tak, to ja. Czempion Ligi Zarzecza od dziesięciu lat.', 'Pamiętasz walkę na moście w Radzyniowie? Wtedy dałem ci fory.', 'Dziś nie dam. Pokaż, czego nauczyło cię Zarzecze!'],
    rewanz: ['CZEMPION JACEK: Rewanż? Uwielbiam rewanże! Tym razem się nie dam!'] }
};
export const LIGA_FLAGI = ['liga_1', 'liga_2', 'liga_3', 'liga_4', 'liga_5'];

LIDERZY.mlody_jarek = {
  odznaka: 'odznaka_metropolii',
  trener: { imie: 'MŁODY JAREK', kd: 2600, druzyna: [['golabek', 29], ['gackor', 29], ['puszek', 30]],
    przegrana: ['MŁODY JAREK: Ha! Pokonaliście nawet PUSZKA! Tego jeszcze nikt nie zrobił!'], wygrana: ['MŁODY JAREK: PUSZEK jest mały, ale wariat. Wróćcie silniejsi!'] },
  warunek: { flaga: 'puszek_zlapany', tekst: ['MŁODY JAREK: Hej! Widziałeś małego biało-czarnego psa?', 'To PUSZEK – znowu mi zwiał! Lubi się bawić w berka po całym parku.', 'Pomóż mi go złapać, a potem zawalczymy o ODZNAKĘ METROPOLII. Uczciwie!'] },
  przed: ['MŁODY JAREK: Złapałeś PUSZKA! Dzięki, stary.', 'Dziwna sprawa… Obudziłem się w tym parku tydzień temu. Pamiętam tylko szare kombinezony i błysk maszyny.', 'Ludzie mówią, że jestem tu liderem. No to jestem! Walczymy o ODZNAKĘ METROPOLII!'],
  po: ['MŁODY JAREK: Masz ODZNAKĘ METROPOLII. Teraz w galerii sprzedadzą ci SUPERKULE.', 'Wiesz… patrzę na ciebie i mam wrażenie, że skądś cię znam. Masz takie same oczy jak… nieważne.', 'Ci w szarych kombinezonach to NOWOKULF. Sprzątacz HENRYK w Dzielnicy Fabrycznej zna każde drzwi – zapytaj go!'],
  juz: ['MŁODY JAREK: Laboratorium NOWOKULF jest pod Dzielnicą Fabryczną. Henryk zna kod. Uważaj na siebie!']
};

// przyciski i dźwignie: para = trzeba dwóch (brat online albo Kulfon-pomocnik)
const DZWIGNIE = {
  kopalnia: { flaga: 'zawal_usuniety', para: true, juz: 'Dźwignia jest już przełączona. Wiertło odpoczywa.',
    start: 'Dźwignia ani drgnie. Druga jest po drugiej stronie korytarza – trzeba je przełączyć NARAZ.', pyt: 'Kto przełączy drugą dźwignię?',
    pomoc: k => k.nazwa + ' biegnie do drugiej dźwigni i łapie ją z całych sił!', razem: 'Raz… dwa… TRZY! Obie dźwignie przełączone NARAZ!',
    po: ['WRRRRRR! Wielkie wiertło kruszy gruz…', 'Zawał rozbity! Górnicy są wolni!'] },
  lab1: { flaga: 'lab_drzwi', para: true, juz: 'Przycisk jest wciśnięty. Bariera jest wyłączona.',
    start: 'Wciskasz przycisk – laserowa bariera gaśnie… i zapala się, gdy tylko puszczasz. Ktoś musi trzymać DRUGI przycisk!', pyt: 'Kto przytrzyma drugi przycisk?',
    pomoc: k => k.nazwa + ' biegnie do drugiego przycisku i kładzie na nim łapę!', razem: 'Trzymacie oba przyciski naraz – laserowa bariera gaśnie!',
    po: ['Bariera zablokowała się w pozycji WYŁĄCZONA. Droga w głąb laboratorium wolna!', 'Na końcu korytarza widać schody w dół…'] },
  stacja: { flaga: 'stacja_wylaczona', juz: 'Dźwignia jest już przełączona. Światła stacji nie działają.',
    po: ['KLIK! Lampy na dachu stacji gasną jedna po drugiej.', 'Za oknem mgła zaczyna rzednąć. Fałszywe światła NOWOKULF zgasły!', 'Trzeba powiedzieć o tym Latarniczce Wandzie.'] }
};

// Teksty po wygranej z bossem – brat-pomocnik z walki 2 na 2 też je zobaczy (opt.teksty)
const PO_ASYSTENTCE = ['CZIKULINDA przestaje warczeć… i przytula się do twojej nogi.', 'DR KLONOWSKI: NIE! Moja najlepsza praca! …Trudno. Mam jeszcze plan B. Do zobaczenia w górach!',
      'Doktor ucieka tajnym korytarzem. Z góry słychać syreny – to policja!', 'POLICJANT: Laboratorium zamknięte! Dzięki wam, dzieciaki. Kulfony z kapsuł zabierzemy do Kulfocentrum.',
      'A widmo chłopaka z parku? Maszyna czasu wyłączona – MŁODY JAREK wraca do swoich czasów. Zostawił wam liścik:', '„Dzięki za pomoc! Kiedyś będę miał synów takich jak wy. Pilnujcie PUSZKA! – J.”'];
const PO_KLONOWSKIM = ['ULEPSZACZ iskrzy, dymi… i WYBUCHA chmurą kolorowego pyłu!', 'Klatka się otwiera. ORROS rozkłada skrzydła – wiatr przewraca doktora i Rozę na plecy!',
      'Nad szczytem nadlatuje policyjny śmigłowiec. POLICJANT: Dr Klonowski, jest pan aresztowany!', 'DR KLONOWSKI: Moja ISKRA… moje badania… (zabierają go)',
      'MŁODY JAREK: No, to moja robota skończona. Maszyna czasu już mnie woła…', 'MŁODY JAREK: Hej, opiekujcie się sobą. I… powiedzcie tacie, że PUSZEK był najlepszym psem na świecie.', 'MŁODY JAREK: A, i jeszcze coś! Twoje Kulfony od dziś uczą się, patrząc na walkę. Nawet te, które nie walczą, dostaną połowę PD.', 'Błysk – i chłopaka już nie ma. Zostało tylko echo szczekania.'];

// Brat-pomocnik po walce 2 na 2 (2.15.1): gospodarz liczy walkę i wysyła wynik, a tu pomocnik dostaje
// to samo co gospodarz – teksty fabuły, kasowanie Ligi po przegranej i FINAŁ LIGI (tytuł, prezenty, most).
// Wcześniej pomocnik dostawał tylko flagi liga_1…5 i utykał: każdy mistrz mówił „idź dalej”.
export async function poWalcePomocnika(G, port, k) {
  for (const f of k.kasuj || []) if (LIGA_FLAGI.includes(f)) delete G.flagi[f];
  if (k.wynik !== 'wygrana') return;
  if (G.flagi.orros_wolny) delete G.flagi.spi_orros;
  for (const t of (Array.isArray(k.teksty) ? k.teksty : []).slice(0, 20)) await port.mow(String(t).slice(0, 300));
  if (G.flagi.liga_5) await finalLigi(G, port);
}

export const SKRYPTY_ZARZECZA = {
  async lider(G, port, n) {
    const L = LIDERZY[n.lider];
    if (G.flagi[L.odznaka] && G.flagi.czempion) return rewanzLidera(G, port, n, L);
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
      <p>Następny cel: HRUBIESZAWA – Szosa Portowa zaczyna się na północy PORTOWA. Po drodze możesz spróbować zawołać WIELOKULFONOSA w ZATOCE WIELORYBÓW!</p><p class="mrug">naciśnij A</p>`);
  },

  // --- rozdział 2: dwie dźwignie (kopalnia) / światła (stacja NOWOKULF) ---
  async dzwignia(G, port, x, y) {
    const m = MAPY[G.mapa], D = DZWIGNIE[m.id];
    if (!D) return port.mow('Dźwignia ani drgnie.');
    if (G.flagi[D.flaga]) return port.mow(D.juz);
    if (D.para) {
      let druga = null;
      m.kafle.forEach((r, yy) => [...r].forEach((c, xx) => { if (c === 'v' && (xx !== x || yy !== y)) druga = [xx, yy]; }));
      const brat = druga && port.innyGraczPrzy(druga[0], druga[1]);
      if (brat) await mowWszystko(port, [brat + ' stoi przy drugiej dźwigni!', D.razem]);
      else {
        await port.mow(D.start);
        const k = prowadzacy(G);
        if (!k) return port.mow('Gdyby tak był tu ktoś do pomocy…');
        const c = await port.wybierz(['POPROŚ ' + k.nazwa, 'ZOSTAW'], { tytul: D.pyt });
        if (c !== 0) return port.mow('(Wskazówka: brat online może stanąć przy drugiej dźwigni. Albo poproś swojego Kulfona.)');
        await mowWszystko(port, [D.pomoc(k), D.razem]);
      }
    }
    G.flagi[D.flaga] = 1; port.odswiezMape();
    await mowWszystko(port, D.po);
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

  // --- rozdział 5: Hrubieszawa ---
  async puszek(G, port, n) {
    if (n.id === 'puszek_a') {
      G.flagi.puszek_1 = 1;
      await mowWszystko(port, ['Mały biało-czarny piesek merda ogonem…', 'Podchodzisz bliżej – a PUSZEK HOP! przeskakuje ci między nogami i pędzi przez park!', '(Pobiegł gdzieś na południowy wschód, koło wysokiej trawy.)']);
    } else if (n.id === 'puszek_b') {
      G.flagi.puszek_2 = 1;
      await mowWszystko(port, ['PUSZEK: Hau! Hau!', 'Już prawie go masz… a on robi zwrot i ucieka w stronę stawu na północy!']);
    } else {
      G.flagi.puszek_zlapany = 1;
      await mowWszystko(port, ['PUSZEK jest zmęczony bieganiem i siada.', 'Łapiesz go na ręce! Liże cię po nosie. Bleh!', 'Zanieś go MŁODEMU JARKOWI – stoi przy alejce po lewej.']);
    }
    port.zapisz();
  },
  async henryk(G, port) {
    if (G.flagi.kod_lab) return mowWszystko(port, ['SPRZĄTACZ HENRYK: Kod to 1-9-9-0. Rok, w którym zacząłem tu zamiatać.', 'Uważaj tam na dole. Coś tam mruczy po nocach.']);
    if (!G.flagi.odznaka_metropolii) return mowWszystko(port, ['SPRZĄTACZ HENRYK: Dzieciaki tu nie mają czego szukać. Dzielnica Fabryczna to nie plac zabaw.', 'Chyba że zdobędziesz ODZNAKĘ METROPOLII w parku. Wtedy pogadamy.']);
    if (!G.flagi.miotla) return mowWszystko(port, ['SPRZĄTACZ HENRYK: Czterdzieści lat zamiatam tę dzielnicę i pierwszy raz zgubiłem MIOTŁĘ!', 'Ktoś mi ją schował do skrzyni na dole, przy płocie. Pewnie ci z NOWOKULF, dla żartu.', 'Przyniesiesz? Odwdzięczę się. Znam tu każde drzwi…']);
    G.flagi.kod_lab = 1;
    await mowWszystko(port, ['SPRZĄTACZ HENRYK: Moja MIOTŁA! Wierna jak pies!', 'Słuchaj… Te stalowe drzwi w magazynie to wjazd techniczny NOWOKULF. Sprzątałem tam kiedyś.', 'Kod: 1-9-9-0. Tylko nie mów nikomu, że to ode mnie!', G.imie + ' zna teraz KOD DO WJAZDU TECHNICZNEGO.']);
    port.zapisz();
  },
  async recepcja(G, port) {
    if (G.flagi.lab_zamkniety) return mowWszystko(port, ['RECEPCJONISTKA: Firma NOWOKULF jest… w likwidacji. Ktoś doniósł na policję.', 'Szukam nowej pracy. Może w Kulfocentrum?']);
    return mowWszystko(port, ['RECEPCJONISTKA: Witamy w NOWOKULF! Ulepszamy Kulfony dla Ciebie!', 'Dzieci nie wpuszczamy. Laboratorium? Jakie laboratorium? Nie mamy żadnego laboratorium.', 'A już na pewno nie pod Dzielnicą Fabryczną.']);
  },
  async klonowski(G, port) {
    await mowWszystko(port, ['DR KLONOWSKI: Dzieci?! W MOIM laboratorium?!', 'Wiecie, co tu robię? Zbieram ISKRĘ LEGEND. Z wieloryba, smoka, mamuta i orła.', 'Mój Kulfon będzie silniejszy niż wszystkie legendy razem! A ten chłopak w parku… to był tylko test maszyny czasu.', 'Asystentko! Wypuść ją! Niech dzieci poznają… CZIKULINDĘ!',
      'Szklana kapsuła pęka. Wyskakuje z niej biała, puchata kulka… która rośnie, a oczy świecą jej na różowo!']);
    if (!G.druzyna.some(m => m.pz > 0)) return port.mow('Twoje Kulfony są zmęczone. Wycofujesz się, żeby je wyleczyć!');
    const w = await port.walka({ trener: TRENER_ASYSTENTKA, flagi: ['pokonany_asystentka', 'lab_zamkniety'], teksty: PO_ASYSTENTCE });
    if (w !== 'wygrana') return;
    G.flagi.pokonany_asystentka = 1; G.flagi.lab_zamkniety = 1; port.odswiezMape();
    await mowWszystko(port, PO_ASYSTENTCE);
    port.zapisz();
    await port.koniecEtapu(`<h1>KONIEC ROZDZIAŁU 5</h1><p>Brawo, ${esc(G.imie)}! Laboratorium NOWOKULF zamknięte, a CZIKULINDA uratowana.</p>
      <p>Dr Klonowski uciekł w góry. Szuka ISKRY LEGEND – pierwszy na liście jest smok z <b>Wulkanowa</b>…</p>
      <p>Ciąg dalszy: Dymne Pustkowia (północne wyjście ze Śródmieścia).</p><p class="mrug">naciśnij A</p>`);
  },

  // --- rozdział 6: trzy pochodnie w Smoczej Kalderze ---
  async pochodnia(G, port, x, y) {
    const f = 'pochodnia_' + x + '_' + y;
    if (G.flagi[f]) return port.mow('Pochodnia płonie jasnym, złotym ogniem.' + (G.flagi.smok_obudzony ? '' : ' Zostało jeszcze ' + (3 - ilePochodni(G)) + '.'));
    const ogien = G.druzyna.find(m => m.pz > 0 && GATUNKI[m.id].typ === 'OGIEŃ');
    const brat = !ogien && port.innyGraczPrzy(x, y + 1);
    if (!ogien && !brat) return mowWszystko(port, ['Stara, kamienna POCHODNIA. Od stu lat nikt jej nie zapalił.', 'Zapałki nic nie dają – knot jest zimny jak lód. Potrzebny jest PRAWDZIWY ogień… Kulfon typu OGIEŃ!']);
    G.flagi[f] = 1; port.odswiezMape();
    await port.mow(ogien ? ogien.nazwa + ' zieje ogniem – FUUUCH! Pochodnia płonie!' : brat + ' pomaga – jego ognisty Kulfon zapala pochodnię!');
    const ile = ilePochodni(G);
    if (ile < 3) return mowWszystko(port, ['Płonące pochodnie: ' + ile + ' z 3.', ile === 2 ? 'Ziemia drży… Coś pod lawą się porusza!' : 'Lawa w kraterze zabulgotała.']);
    G.flagi.smok_obudzony = 1; delete G.flagi.spi_drakokulfon; port.odswiezMape();
    await port.anim('trzesienie', {});
    await mowWszystko(port, ['Trzy ognie płoną! Cała Kaldera świeci na złoto…', 'Z jeziora lawy wynurza się OGROMNY czerwony smok – DRAKOKULFON!', 'Wiertło NOWOKULF topi się jak masło. Ludzie w szarych kombinezonach uciekają, aż się kurzy!',
      'KIEROWNICZKA ROZA (z daleka): To jeszcze nie koniec! Doktor ma plan na MAMUTA w górach!', 'DRAKOKULFON patrzy na ciebie spokojnie. Jego serce, pełne ISKRY LEGEND, jest bezpieczne.']);
    port.zapisz();
    await port.koniecEtapu(`<h1>KONIEC ROZDZIAŁU 6</h1><p>Brawo, ${esc(G.imie)}! Smok obudzony, a wiertło NOWOKULF stopione.</p>
      <p>DRAKOKULFON czeka na wyspie pośrodku lawy – możesz spróbować go złapać.</p>
      <p>Dr Klonowski ruszył w góry. Następny cel: <b>Mroźna Przełęcz</b> i mamut z legendy…</p><p class="mrug">naciśnij A</p>`);
  },

  // --- rozdział 7: pasterz, róg i zamrożony mamut ---
  async pasterz(G, port) {
    if (G.flagi.rog) return mowWszystko(port, ['PASTERZ WOJTEK: Pamiętasz melodię? SOL – MI – DO. Jak echo w górach.', 'Zagraj ją przed mamutem, to się obudzi. Tylko się nie wystrasz, jak kichnie!']);
    if (!G.flagi.odznaka_lodu) return mowWszystko(port, ['PASTERZ WOJTEK: Mamuty? Moja prababcia je pasła! Prawdziwe, kudłate.', 'Ostatni śpi w lodowej jaskini. Ale tam nikogo nie wpuszczają bez ODZNAKI LODU od Oli.']);
    G.flagi.rog = 1;
    await mowWszystko(port, ['PASTERZ WOJTEK: Masz ODZNAKĘ LODU? To znaczy, że Ola ci ufa. To i ja zaufam.', 'Weź ten RÓG PASTERSKI. Na nim moja prababcia budziła mamuty po zimie.', 'Melodia jest prosta: SOL – MI – DO. Jak echo w górach.', G.imie + ' otrzymuje RÓG PASTERSKI!']);
    port.zapisz();
  },
  async mamut(G, port) {
    if (!G.flagi.pokonany_roza2) {
      await mowWszystko(port, ['W bryle lodu stoi OGROMNY, kudłaty mamut. Śpi. Obok buczy szara maszyna – ZAMRAŻARKA NOWOKULF.', 'KIEROWNICZKA ROZA: Znowu wy?! Jeszcze godzina mrożenia i ISKRA sama wyskoczy z mamuta!', 'Tym razem walczę na serio!']);
      if (!G.druzyna.some(m => m.pz > 0)) return port.mow('Twoje Kulfony są zmęczone. Wycofujesz się, żeby je wyleczyć!');
      const w = await port.walka({ trener: TRENER_ROZA2, flagi: ['pokonany_roza2'] });
      if (w !== 'wygrana') return;
      G.flagi.pokonany_roza2 = 1;
      await mowWszystko(port, ['Wyłączasz ZAMRAŻARKĘ. Lód wokół mamuta zaczyna trzeszczeć…', 'Ale mamut śpi dalej. Potrzebna jest pobudka!']);
      port.zapisz();
    }
    if (!G.flagi.rog) return mowWszystko(port, ['Mamut śpi jak kamień. Chrapie tak, że sypią się sople.', 'Pasterz z Mroźnicy podobno ma coś, co budzi mamuty…']);
    await port.mow('Bierzesz RÓG PASTERSKI i dmiesz z całych sił…');
    const nuty = ['DO', 'RE', 'MI', 'FA', 'SOL'], dobra = ['SOL', 'MI', 'DO'];
    for (let i = 0; i < 3; i++) {
      const c = await port.wybierz(nuty, { tytul: 'Nuta ' + (i + 1) + ' z 3', kolumny: 5 });
      if (c < 0) return;
      await port.anim('nuta', { i: c });
      if (nuty[c] !== dobra[i]) return mowWszystko(port, ['♪ ' + nuty[c] + '… Mamut przewraca się na drugi bok i chrapie dalej.', 'To chyba nie ta melodia. (Pasterz mówił: SOL – MI – DO)']);
    }
    G.flagi.mamut_obudzony = 1; delete G.flagi.spi_mamutonis; port.odswiezMape();
    await port.anim('trzesienie', {});
    await mowWszystko(port, ['♪ SOL – MI – DO ♪ …echo niesie się po całej jaskini.', 'KRRRAK! Lód pęka na tysiąc kawałków! MAMUTONIS otwiera oczy… i KICHA.', 'Kichnięcie wywiewa KIEROWNICZKĘ ROZĘ i jej ludzi aż na przełęcz!',
      'KIEROWNICZKA ROZA (z daleka): Doktor czeka na ORLICH SZCZYTACH! Tam nas nie powstrzymacie!']);
    port.zapisz();
    await port.koniecEtapu(`<h1>KONIEC ROZDZIAŁU 7</h1><p>Brawo, ${esc(G.imie)}! MAMUTONIS obudzony, zamrażarka NOWOKULF wyłączona.</p>
      <p>Mamut czeka w jaskini – możesz spróbować go złapać.</p>
      <p>Ostatnia ISKRA LEGEND jest u orła z <b>Orlich Szczytów</b>. Tam czeka dr Klonowski…</p><p class="mrug">naciśnij A</p>`);
  },

  // --- rozdział 8: klatka ORROSA i finał z dr. Klonowskim ---
  async klatka(G, port) {
    return mowWszystko(port, ['W stalowej klatce siedzi OGROMNY orzeł. Pióra ma posklejane szarym pyłem.', 'Do klatki podłączone są kable… prowadzą do dziwnej maszyny: ULEPSZACZ NOWOKULF.', 'ORROS patrzy na ciebie smutno. Trzeba pokonać doktora!']);
  },
  async klonowski_final(G, port) {
    await mowWszystko(port, ['DR KLONOWSKI: Ach, moi mali prześladowcy. Smok, mamut… wszędzie byliście pierwsi.', 'Ale ISKRA ORŁA jest już w ULEPSZACZU. Jeszcze chwila i moje Kulfony będą silniejsze od każdej legendy!',
      'KIEROWNICZKA ROZA: Doktorze, ich jest… dużo. Może tym razem razem?', 'DR KLONOWSKI: Dobrze, Rozo. Walczymy RAZEM. Dwa na dwa!',
      'Nagle – BŁYSK! Z ULEPSZACZA wyskakuje iskra, a za nią… MŁODY JAREK z PUSZKIEM!', 'MŁODY JAREK: Maszyna czasu znowu mnie wciągnęła! Ale widzę, że w samą porę. Walczymy razem!']);
    if (!G.druzyna.some(m => m.pz > 0)) return port.mow('Twoje Kulfony są zmęczone. Wycofujesz się, żeby je wyleczyć!');
    const w = await port.walka({ trener: TRENER_KLONOWSKI, flagi: ['pokonany_klonowski', 'orros_wolny'], teksty: PO_KLONOWSKIM, sojusznik: SOJUSZNIK_JAREK });
    if (w !== 'wygrana') return;
    G.flagi.pokonany_klonowski = 1; G.flagi.orros_wolny = 1; delete G.flagi.spi_orros; port.odswiezMape();
    await port.anim('trzesienie', {});
    await mowWszystko(port, PO_KLONOWSKIM);
    port.zapisz();
    await port.koniecEtapu(`<h1>KONIEC ROZDZIAŁU 8</h1><p>Brawo, ${esc(G.imie)}! Dr Klonowski aresztowany, ORROS wolny, a ISKRY LEGEND bezpieczne.</p>
      <p>Masz wszystkie 8 odznak Zarzecza. ORROS czeka na Orlim Gnieździe – możesz spróbować go złapać.</p>
      <p>Przed tobą ostatnie wyzwanie: <b>LIGA ZARZECZA</b>…</p><p class="mrug">naciśnij A</p>`);
  },

  // --- rozdział 9: Liga Zarzecza ---
  async liga(G, port, n) {
    const L = LIGA[n.id];
    if (n.id === 'czempion' && G.flagi.liga_5) return finalLigi(G, port);   // naprawa zapisów brata-pomocnika sprzed 2.15.1
    if (G.flagi[L.flaga]) return port.mow(L.trener.przegrana[0] + ' Drzwi są otwarte – idź dalej!');
    await mowWszystko(port, n.id === 'czempion' && G.flagi.czempion ? L.rewanz : L.przed);
    if (!G.druzyna.some(m => m.pz > 0)) return port.mow('Twoje Kulfony są zmęczone. Wróć do holu i je wylecz!');
    const c = await port.wybierz(['WALCZ!', 'JESZCZE NIE'], { tytul: 'Walczysz z ' + L.trener.imie + '?' });
    if (c !== 0) return;
    const w = await port.walka({ trener: L.trener, flagi: [L.flaga], lider: true, kasuj: LIGA_FLAGI });
    if (w !== 'wygrana') { for (const f of LIGA_FLAGI) delete G.flagi[f]; port.zapisz(); return; }   // przegrana: od nowa
    G.flagi[L.flaga] = 1; port.zapisz();
    if (n.id !== 'czempion') return port.mow('Drzwi do następnej komnaty otwierają się ze zgrzytem…');
    await finalLigi(G, port);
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
    if (n.straznik) return SKRYPTY_MIEJSC.straznik(G, port, n);   // strażnik skarbu (fabula-miejsca.js)
    // ta sama zasada dla Kulfonów uwolnionych z kapsuł (n.uwolniony): jedna sztuka, po nieudanej walce wraca po leczeniu
    const [id, lvl] = n.legenda, g = GATUNKI[id], leg = !n.uwolniony;
    await mowWszystko(port, n.powitanie || (leg ? [g.nazwa + ' patrzy na ciebie wielkimi, mądrymi oczami.', 'To LEGENDARNY KULFON. Z tej walki nie da się uciec!']
      : [g.nazwa + ' wyskakuje z rozbitej kapsuły!', 'To klon z hodowli NOWOKULF. Jest dziki i chce się bawić… w walkę!']));
    if (!G.druzyna.some(m => m.pz > 0)) return port.mow('Twoje Kulfony są zmęczone. Najpierw je wylecz!');
    const c = await port.wybierz(['WALCZ!', 'JESZCZE NIE'], { tytul: 'Zmierzysz się z ' + g.nazwa + '?' });
    if (c !== 0) return;
    const w = await port.walka({ dziki: stworzKulfona(id, lvl), legenda: leg });
    if (w === 'zlapany') { G.flagi['zlapany_' + n.id] = 1; await port.mow(n.zlapany || (leg ? 'Legendarny ' + g.nazwa + ' dołącza do twojej drużyny! Niesamowite!' : g.nazwa + ' ma wreszcie prawdziwy dom!')); }
    else { G.flagi['spi_' + n.id] = 1; await port.mow(n.znika || g.nazwa + ' zanurza się w głębinie… Wróci, gdy twoje Kulfony odpoczną w KULFOCENTRUM.'); }
    port.zapisz();
  }
};
