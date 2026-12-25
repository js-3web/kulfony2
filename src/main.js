// =====================================================================
// KULFONY 2 – główny plik. Skleja logikę (src/logika), grafikę (src/grafika)
// i okna (src/ui). Tu jest pętla gry: co klatkę czytamy klawisze,
// przesuwamy gracza i każemy scenie narysować obraz.
// =====================================================================
import { MAPY, DOM, STROJE, WYGLAD } from './dane/mapy.js';
import { GATUNKI, PRZEDMIOTY, ZLAPALNE } from './dane/kulfony.js';
import { ETAP } from './logika/fabula-dane.js';
import { ODZNAKI, ileOdznak, poWalcePomocnika } from './logika/fabula-zarzecze.js';
import { walka, nauczRuchu } from './logika/walka.js';
import { walka2, menuWalki2, celeDla, automat, migawka, migawkaSlotow, graczKomputer } from './logika/walka2.js';
import { pojedynek, menuPojedynku, kopiaDruzyny } from './logika/pojedynek.js';
import { RUCHY, czyPopisowy } from './dane/kulfony.js';
import { nowyStan, zapisz, wczytaj, listaZapisow, doPliku, zPliku } from './logika/stan.js';
import { nawiedzona, ukryteNpc, KIER, kafel, moznaWejsc, przejscie, npcWidoczny, coPrzedGraczem, trenerWidzi, losujSpotkanie, drugiDziki, prowadzacy, slizgaSie, kulfonZaGraczem, towarzyszDostepny, najblizszeWolne, drugieLustro } from './logika/swiat.js';
import { rozmowa, walkaZTrenerem, otworzSkrzynie, tabliczka, wyleczDruzyne, SKRYPTY } from './logika/fabula.js';
import { kamilekWybiega } from './logika/fabula-upiorne.js';
import { tyranWychodzi } from './logika/fabula-tyranokulfos.js';
import { jolaSpaceruje } from './logika/fabula-jola.js';
import { umiejetnosc, uzyjUmiejetnosci, wiatrPorwie, nosiPeleryne } from './logika/fabula-miluch.js';
import { ustawLosowanie, wylecz, stworzKulfona } from './logika/kulfon.js';
import { Online, przyjmijPrezent } from './online.js';
import { nagrodaObowiazku, nagrodaTygodnia, prezentRodziny, stanObowiazku, dzienTygodnia, walkaTaty, poziomGracza, TRUDNOSCI, opisZapisu } from './logika/rodzina.js';
import { ustawWydarzenia, aktywne } from './logika/wydarzenia.js';
import { coDalej, skarbPoDrodze, biezacyKrok } from './logika/podpowiedzi.js';
import { odwiedz, danePlanszy } from './logika/mapa-swiata.js';
import { ZMIANY } from './dane/zmiany.js';
import { noweZmiany } from './logika/zmiany.js';
import { przeszukaj } from './logika/schowki.js';
import { kierunekMyszy, kierunekKliku } from './logika/myszka.js';
import { krokNaUkos } from './logika/galka.js';
import { uzyjLiny } from './logika/lina.js';
import { trzyma } from './logika/trzymane.js';
import { kontoSupabase, kontoLokalne } from './siec/konto.js';
import { napraw, naprawKulfona } from './logika/stan.js';
import { arenaDla, sprawdzArene } from './logika/areny.js';
import { stworzScene, JAKOSCI } from './grafika/scena.js';
import { Sterowanie } from './ui/sterowanie.js';
import { PelnyEkran } from './ui/pelny-ekran.js';
import * as Okna from './ui/okna.js';
import { Dzwiek } from './dzwiek.js';
import { miejsceMapy } from './logika/aranz.js';

export const WERSJA = ZMIANY[0].wersja;   // numer wersji i opis zmian: src/dane/zmiany.js (pierwszy wpis)
const $ = id => document.getElementById(id);
// Pamięć przeglądarki. Gdy jest niedostępna (np. tryb prywatny, osadzona ramka), gra działa dalej
// z pamięcią tymczasową – zapis przetrwa wtedy tylko do zamknięcia karty.
const mag = (() => {
  try { const s = window.localStorage; s.setItem('kulfony2_test', '1'); s.removeItem('kulfony2_test'); return s; }
  catch (e) { const m = new Map(); return { tymczasowa: true, get length() { return m.size; }, key: i => [...m.keys()][i], getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; }
})();
let G = null;                 // stan gracza (to, co się zapisuje)
let tryb = 'tytul';           // 'tytul' | 'gra'
let zajety = 0;               // > 0: trwa skrypt (rozmowa, walka) – gracz nie chodzi
const R = { fx: 0, fy: 0, idzie: false, kulfon: null };   // pozycje „w ruchu” (tylko do rysowania)
let wyscig = null;              // trwające regaty (patrz pilnujWyscigu)
const SZYBKOSC = 4.6;         // pól na sekundę

// ---------------------------------------------------------------- błędy
// Każdy błąd: do konsoli i do lokalnej listy (ostatnie 20) – żeby było wiadomo, co się stało.
function zglosBlad(e) {
  console.error(e);
  try {
    const l = JSON.parse(mag.getItem('kulfony2_bledy') || '[]');
    l.push({ t: new Date().toISOString(), w: WERSJA, m: String(e && e.stack || e).slice(0, 600), mapa: G && G.mapa });
    mag.setItem('kulfony2_bledy', JSON.stringify(l.slice(-20)));
  } catch (x) {}
}
addEventListener('error', e => zglosBlad(e.error || e.message));
addEventListener('unhandledrejection', e => zglosBlad(e.reason));

// ---------------------------------------------------------------- scena
const scena = stworzScene($('ekran'), { onJakosc: (j, auto) => { pokazFps(); if (auto) dymekSystemowy('Gra działała wolno – jakość grafiki: ' + JAKOSCI[j].opis + '. Zmienisz w START → OPCJE.'); } });
let pogodaWlaczona = mag.getItem('kulfony2_pogoda') !== '0'; scena.pogoda.ustaw({ wlaczona: pogodaWlaczona, naGrzmot: () => { if (scena.tryb !== 'walka') setTimeout(() => Dzwiek.efekt('grzmot'), 700); } });   // grzmot słychać chwilę po błysku, jak w naturze
try { const j = mag.getItem('kulfony2_jakosc'); if (JAKOSCI[j]) scena.ustawJakosc(j, true); } catch (e) {}
let fpsWidoczny = mag.getItem('kulfony2_fps') !== '0';

function dymekSystemowy(t) { const d = $('komunikat'); d.textContent = t; d.hidden = false; clearTimeout(d._t); d._t = setTimeout(() => d.hidden = true, 6000); }
function pokazFps() { const i = scena.info(); $('fps').hidden = !fpsWidoczny; $('fps').textContent = i.fps + ' FPS · ' + JAKOSCI[i.jakosc].opis; }

// TOWARZYSZ (Tymek): CHRUMAS chodzi za nim zawsze, bez względu na to, kto prowadzi drużynę
async function wybierzTowarzysza() {
  const jest = G.flagi.towarzysz === 'chrumas';
  const c = await Okna.wybierz(['USTAW CHRUMASA JAKO TOWARZYSZA NA STAŁE', 'BEZ TOWARZYSZA (idzie pierwszy z drużyny)'], { tytul: jest ? 'Teraz za tobą chodzi CHRUMAS.' : 'Kto ma za tobą chodzić?', klasa: 'szerokie' });
  if (c === 0) { G.flagi.towarzysz = 'chrumas'; await Okna.mow('Chrum! CHRUMAS będzie teraz chodził za tobą wszędzie!'); }
  else if (c === 1) { delete G.flagi.towarzysz; await Okna.mow('Za tobą znowu idzie pierwszy Kulfon z drużyny.'); }
  else return;
  scena.ustawKulfona(kulfonZaGraczem(G)); zapiszGre(true);
}

// ---------------------------------------------------------------- mapa
function wczytajMape() {
  let m = MAPY[G.mapa];
  if (m.tymczasowa && !wyscig) { const t = m.tymczasowa; G.mapa = t.mapa; G.x = t.x; G.y = t.y; m = MAPY[G.mapa]; }   // np. zapis w trakcie regat
  for (const n of m.npc) delete n.kierTeraz;
  odwiedz(G, G.mapa);   // MAPA ŚWIATA – zapamiętaj nowe miejsce
  scena.ustawMape(G.mapa, m.npc, G.flagi);
  R.fx = G.x; R.fy = G.y; R.idzie = false; R.ukos = null;
  const k = prowadzacy(G);
  R.kulfon = k ? { x: G.x, y: G.y, fx: G.x, fy: G.y, kier: G.kier, idzie: false } : null;
  scena.ustawKulfona(kulfonZaGraczem(G)); scena.skokKamery(G.x, G.y);
  $('nazwa-mapy').textContent = m.nazwa; $('nazwa-mapy').classList.remove('pokaz'); void $('nazwa-mapy').offsetWidth; $('nazwa-mapy').classList.add('pokaz');
  for (const a of Object.values(R.aktorzy || {})) if (a.trasa.length) a.res();   // scenka przerwana zmianą mapy nie może zablokować gry
  R.aktorzy = {};
  grajMape();
  Online.nowaMapa();
}
const muzykaMapy = () => nawiedzona(G.mapa, G.flagi) ? MAPY[G.mapa].nawiedzenie.muzyka : MAPY[G.mapa].muzyka;
const grajMape = () => Dzwiek.graj(muzykaMapy(), miejsceMapy(MAPY[G.mapa]));   // melodia mapy na instrumentach pasujących do jej wyglądu

const zaslona = (wlacz, ms = 220) => new Promise(r => { $('zaslona').style.transitionDuration = ms + 'ms'; $('zaslona').classList.toggle('ciemno', wlacz); setTimeout(r, ms); });

async function przenies(mapa, x, y, kier) {
  await zaslona(true);
  G.mapa = mapa; G.x = x; G.y = y; if (kier) G.kier = kier;
  wczytajMape(); zapiszGre(true);
  await zaslona(false);
}

// ---------------------------------------------------------------- zapis
function zapiszGre(cicho) {
  if (!G) return;
  if (Online.aktywny || konto) return zapiszOnline(cicho);
  try { zapisz(G, mag); if (!cicho) dymekSystemowy('Gra zapisana.'); }
  catch (e) { zglosBlad(e); dymekSystemowy('Nie udało się zapisać gry! Pobierz kopię: START → OPCJE.'); }
}
// Gra online: zapis w chmurze (z opóźnieniem 1,5 s – wiele zmian naraz = jeden zapis)
// + kopia w tej przeglądarce, gdyby internet zawiódł.
let konto = null, zegarZapisu = null, bladChmury = false;
const kluczKopii = () => 'kulfony2_online_kopia:' + konto.uid;
function zapiszOnline(cicho) {
  if (Online.tryb === 'podglad') return;            // tata oglądający świat nigdy nie zapisuje
  G.zapisano = Date.now();
  try { mag.setItem(kluczKopii(), JSON.stringify(G)); } catch (e) {}
  clearTimeout(zegarZapisu);
  zegarZapisu = setTimeout(async () => {
    zegarZapisu = null;
    try { await konto.zapisz(G); if (bladChmury) dymekSystemowy('Zapis w chmurze znowu działa.'); bladChmury = false; }
    catch (e) { zglosBlad(e); if (!bladChmury) dymekSystemowy('Nie udało się zapisać w chmurze – zapis jest na tym komputerze, spróbuję znowu.'); bladChmury = true; }
  }, 1500);
  if (!cicho) dymekSystemowy('Gra zapisana.');
}
// Karta chowana albo zamykana: zapis w chmurze OD RAZU, bez czekania 1,5 s (2.15.2) – inaczej
// np. świeżo złapana legenda mogła nie dotrzeć na drugi komputer.
function zapiszNaPozegnanie() {
  if (tryb !== 'gra' || !G) return;
  zapiszGre(true);
  if (!zegarZapisu || !konto || Online.tryb === 'podglad') return;
  clearTimeout(zegarZapisu); zegarZapisu = null;
  try { konto.zapiszTeraz ? konto.zapiszTeraz(G) : konto.zapisz(G).catch(() => {}); } catch (e) {}
}
addEventListener('visibilitychange', () => { if (document.hidden) zapiszNaPozegnanie(); });
addEventListener('pagehide', zapiszNaPozegnanie);

// ---------------------------------------------------------------- port (most między logiką a ekranem)
const port = {
  mow: Okna.mow,
  wybierz: (opcje, o = {}) => Okna.wybierz(opcje, scena.tryb === 'walka' ? { ...o, klasa: (o.klasa || '') + ' w-walce' } : o),
  druzyna: (G, tryb) => Okna.druzyna(G, tryb),
  plecak: Okna.plecak,
  async anim(typ, d = {}) {
    if (typ === 'start') { if (!d.arena) d.arena = arenaDla(G); Okna.HUD.pokaz(d);   // tło walki zgodne z terenem (u brata: to samo co u gospodarza)
      for (const s of ['p', 'p2', 'e', 'e2']) Okna.HUD.ukryjStrone(s, !(s === 'e' && d.dziki)); }
    if (typ === 'wyslij') { Dzwiek.efekt('kula'); await scena.polecenie(typ, d); Okna.HUD.ukryjStrone(d.strona, false); Okna.HUD.odswiez(true); return; }
    if (typ === 'powrot') Okna.HUD.ukryjStrone(d.strona, true);
    if (typ === 'trafienie') Dzwiek.efekt('cios');
    if (typ === 'atak') Dzwiek.efekt(d.ruch === 'ryk_tyrana' ? 'ryk' : czyPopisowy(d.typ, d.moc) ? 'popis' : 'klik');
    if (typ === 'pz') return Okna.HUD.animujPZ(d.strona);
    if (typ === 'poziom') { Dzwiek.efekt('wyzej'); Okna.HUD.odswiez(true); return; }
    if (typ === 'wygrana') { Dzwiek.graj('wygrana'); return; }
    if (typ === 'znalezisko') { Dzwiek.efekt('wyzej'); return; }   // przedmiot ze schowka
    if (typ === 'kula') Dzwiek.efekt('kula');
    if (typ === 'mdleje') { await scena.polecenie(typ, d); Okna.HUD.ukryjStrone(d.strona, true); return; }
    if (typ === 'zabierz') { Okna.HUD.ukryjStrone(d.strona, true); return scena.polecenie(typ, d); }   // złapany w walce 2 na 2 znika z areny
    if (typ === 'ewolucja') { Okna.HUD.ukryj(); Dzwiek.graj('leczenie'); }
    if (typ === 'koniec') Okna.HUD.ukryj();
    if (typ === 'nowyKulfon') { const k = prowadzacy(G); if (k && !R.kulfon) { R.kulfon = { x: G.x, y: G.y, fx: G.x, fy: G.y, kier: G.kier, idzie: false }; } scena.ustawKulfona(kulfonZaGraczem(G)); return; }
    if (typ === 'nuta') { Dzwiek.efekt(d.i); return new Promise(r => setTimeout(r, 450)); }
    return scena.polecenie(typ, d);
  },
  odswiezMape() { const x = R.fx, y = R.fy; wczytajMape(); R.fx = x; R.fy = y; },
  muzyka(nazwa) { nazwa ? Dzwiek.graj(nazwa) : grajMape(); },
  // Postać, której nie ma na mapie na stałe, przebiega po punktach [[x, y], …]. Obietnica spełnia się, gdy dobiegnie.
  biegnij(id, wyglad, punkty, szybkosc = 1.6) {
    if (!R.aktorzy[id]) scena.dodajPostac('aktor:' + id, wyglad);
    return new Promise(res => { R.aktorzy[id] = { fx: punkty[0][0], fy: punkty[0][1], kier: 'down', idzie: true, trasa: punkty.slice(1), res, szybkosc }; });
  },
  // Scena z TYRANOKULFOSEM (2.22): olbrzymi Kulfon idzie ciężkim krokiem (ziemia drży, dopóki nie dojdzie)
  async olbrzym(id, gatunek, punkty) {
    const idzie = port.biegnij(id, { gatunek, rozmiar: 4 }, punkty, 0.8);
    let doszedl = false; idzie.then(() => { doszedl = true; });
    while (!doszedl) { Dzwiek.efekt('bum'); await Promise.race([idzie, scena.polecenie('trzesienie')]); }
  },
  // Lot po łuku: punkty = [[x, y, wysokość] × 3] (start, środek, lądowanie), czas w sekundach
  lec(id, wyglad, punkty, czas) {
    if (!R.aktorzy[id]) scena.dodajPostac('aktor:' + id, { wyglad, peleryna: true });
    Dzwiek.efekt('wyzej');
    return new Promise(res => { const [x, y, wys] = punkty[0]; R.aktorzy[id] = { fx: x, fy: y, wys, kier: punkty[2][0] < x ? 'left' : 'right', idzie: true, trasa: [punkty[2]], res, lec: { punkty, czas, t: 0 } }; });
  },
  obroc(id, kier) { if (R.aktorzy[id]) R.aktorzy[id].kier = kier; },
  // Jedna postać niesie drugą (babcia Jola i NERO): niesiona sama trzyma się niosącej, dopóki obie są na mapie
  naRece(id, kto) { if (R.aktorzy[id]) Object.assign(R.aktorzy[id], { niesie: kto, idzie: false }); },
  zabierz(id) { delete R.aktorzy[id]; scena.usunPostac('aktor:' + id); },
  ryk(id) { Dzwiek.efekt('ryk'); return scena.polecenie('ryk', { id: 'aktor:' + id }); },
  kamera: o => scena.skupKamere(o),
  // Walka, którą gracz tylko ogląda: te same przejścia co w port.walka, ale bez wyniku i bez zmian w drużynie
  async pokaz(fn) {
    Dzwiek.graj('trener'); await blysk(); await zaslona(true, 200);
    const p = fn(); await new Promise(r => setTimeout(r, 30)); await zaslona(false, 200);
    try { await p; } catch (e) { zglosBlad(e); await port.anim('koniec', {}); }   // błąd w pokazie nie może zostawić gracza na arenie
  },
  async odczaruj() {   // biały błysk i ta sama mapa już bez ducha
    Dzwiek.graj('wygrana'); await zaslona(true, 300); port.odswiezMape(); Dzwiek.graj('wygrana'); await zaslona(false, 900); await new Promise(r => setTimeout(r, 900)); grajMape();
  },
  innyGraczPrzy(x, y) {
    if (!Online.aktywny) return null;
    for (const [dx, dy] of Object.values(KIER)) { const o = Online.ktoNa(G.mapa, x + dx, y + dy); if (o) return o.imie; }
    return null;
  },
  wyscig(o) {   // regaty: przenosimy gracza na wodę, a wynik sprawdza aktualizujGre
    const powrot = { mapa: G.mapa, x: G.x, y: G.y, kier: G.kier };
    zadania.push(async () => {
      wyscig = { koniec: Infinity, powrot, sek: -1 };   // ustawione PRZED przenosinami (mapa regat jest „tymczasowa”)
      await przenies(o.mapa, o.x, o.y, 'right');
      wyscig.koniec = performance.now() + o.czas * 1000;
    });
  },
  async walka(opt) {
    // brat blisko? – walka 2 na 2: z trenerem albo (2.17) z dwoma dzikimi z trawy.
    // Wybredny dziki (CHRUMAS – zagadka z przysmakiem) zawsze walczy 1 na 1.
    const zTrawy = opt.trawa && opt.dziki && !opt.legenda && !GATUNKI[opt.dziki.id].przysmak;
    const druzyna = opt.trener || zTrawy ? await sprobujDruzyne(opt) : null;
    if (druzyna && zTrawy) opt = { ...opt, dzicy: [opt.dziki, drugiDziki(G, opt.dziki)], morze: !!MAPY[G.mapa].morze };
    Dzwiek.graj(opt.trener ? 'trener' : 'walka');
    await blysk();
    await zaslona(true, 200);
    // brat obok → walka 2 na 2 przez internet; sojusznik w fabule (finał) → 2 na 2 z komputerem; inaczej zwykła walka
    const wynikP = druzyna ? walkaDruzyny(opt, druzyna) : opt.sojusznik ? walkaZSojusznikiem(opt) : walka(G, opt, port);
    await new Promise(r => setTimeout(r, 30));
    await zaslona(false, 200);
    let wynik = await wynikP;
    await zaslona(true, 250);
    const doDomu = wynik === 'przegrana' && !(opt.trener && opt.trener.przyjazny);
    if (doDomu) { G.mapa = G.leczenie.mapa; G.x = G.leczenie.x; G.y = G.leczenie.y; G.kier = 'down'; wczytajMape(); }
    else { grajMape(); const k = prowadzacy(G); scena.ustawKulfona(kulfonZaGraczem(G)); if (k && !R.kulfon) R.kulfon = { x: G.x, y: G.y, fx: G.x, fy: G.y, kier: G.kier, idzie: false }; }
    zapiszGre(true);
    await zaslona(false, 250);
    if (doDomu) await Okna.mow('Twoje Kulfony odpoczęły i są w pełni sił.');
    if (wynik === 'wygrana' && opt.flagi) for (const f of opt.flagi) G.flagi[f] = 1;
    return wynik;
  },
  przenies: (mapa, x, y) => { Dzwiek.efekt('drzwi'); return przenies(mapa, x, y); },   // np. lustra w DOMU LUSTER
  wyglad() { Online.zmienionoWyglad(); },   // np. MILUCH na ramionach – inni gracze też go widzą
  async leczenie() { Dzwiek.graj('leczenie'); $('blysk').classList.add('leczenie'); await new Promise(r => setTimeout(r, 1500)); $('blysk').classList.remove('leczenie'); grajMape(); },
  przenies: (mapa, x, y, kier) => przenies(mapa, x, y, kier),
  sklep: Okna.sklep,
  skrzynka: Okna.skrzynka,
  zapisz: () => zapiszGre(true),
  async koniecEtapu(html) {
    Dzwiek.graj('wygrana');
    await Okna.plansza(html || `<h1>KONIEC ETAPU ${ETAP}</h1><p>Brawo, ${esc(G.imie)}! Wujek Jacek uznał, że jesteś gotowy na wyprawę.</p>
      <p>Nowy most przez WIELKĄ RZEKĘ powstaje. Kraina po drugiej stronie pojawi się w następnej wersji gry.</p>
      <p>Do tego czasu: łap Kulfony do KULFODEKSU i trenuj drużynę!</p><p class="mrug">naciśnij A</p>`);
    grajMape();
  }
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function blysk() { for (let i = 0; i < 3; i++) { $('blysk').classList.add('bialy'); await new Promise(r => setTimeout(r, 70)); $('blysk').classList.remove('bialy'); await new Promise(r => setTimeout(r, 70)); } }

// Skrypt = coś, co trwa (rozmowa, walka). Błąd w skrypcie nie może zatrzymać gry.
function skrypt(fn) {
  zajety++;
  Promise.resolve().then(fn).catch(e => { zglosBlad(e); return Okna.mow('Ups! Coś poszło nie tak. Gra działa dalej.'); }).finally(() => { zajety--; Sterowanie.wyczysc(); });
}

// ---------------------------------------------------------------- chodzenie
function sprobujIsc(kier) {
  G.kier = kier; R.ukos = null;
  const p = przejscie(G.mapa, G.x, G.y, kier);
  if (p) {
    if (p.wymaga && !G.flagi[p.wymaga] && !Online.bog) { skrypt(async () => { if (p.skrypt) await SKRYPTY[p.skrypt](G, port); else for (const t of p.bez) await Okna.mow(t); }); return; }
    Dzwiek.efekt(p.drzwi ? 'drzwi' : 'klik');
    skrypt(() => przenies(p.do, p.tx, p.ty, kier));
    return;
  }
  const [dx, dy] = KIER[kier], nx = G.x + dx, ny = G.y + dy;
  const m = MAPY[G.mapa], wMapie = nx >= 0 && ny >= 0 && nx < m.w && ny < m.h;
  if (!(Online.bog ? wMapie : moznaWejsc(G.mapa, nx, ny, G))) { if (!R.bum) { Dzwiek.efekt('bum'); R.bum = 0.25; } return; }
  zrobKrok(nx, ny);
}
function zrobKrok(nx, ny) {
  if (R.kulfon) { R.kulfon.kier = kierunekDo(R.kulfon.x, R.kulfon.y, G.x, G.y) || R.kulfon.kier; R.kulfon.x = G.x; R.kulfon.y = G.y; R.kulfon.idzie = true; }
  G.x = nx; G.y = ny; R.idzie = true;
  Online.krok(nx, ny);
}
// Gałka na telefonie wychylona na ukos: krok po przekątnej, a gdy się nie da – wzdłuż przeszkody.
function sprobujUkos(kier, ukos) {
  if (Online.bog) return sprobujIsc(kier);   // tata chodzi przez ściany – tam wystarczą cztery kierunki
  const k = krokNaUkos(G, kier, ukos);
  if (!k.ukos) return sprobujIsc(k.kier);
  G.kier = kier; R.ukos = ukos;
  zrobKrok(G.x + KIER[kier][0] + KIER[ukos][0], G.y + KIER[kier][1] + KIER[ukos][1]);
}
const kierunekDo = (x, y, tx, ty) => tx > x ? 'right' : tx < x ? 'left' : ty > y ? 'down' : ty < y ? 'up' : null;

function przesun(o, x, y, dt) {
  const d = SZYBKOSC * dt, ex = x - o.fx, ey = y - o.fy, l = Math.hypot(ex, ey);
  if (l <= d) { o.fx = x; o.fy = y; return true; }
  o.fx += ex / l * d; o.fy += ey / l * d; return false;
}

// postacie ze scenek (port.biegnij) – kilka pól na sekundę szybciej niż gracz, bo zwykle przed czymś uciekają
function przesunAktorow(dt) {
  for (const a of Object.values(R.aktorzy || {})) {
    if (!a.trasa.length) continue;
    if (a.lec) {   // lot: krzywa Béziera przez trzy punkty (środkowy „przyciąga” tor do siebie, dzięki temu jest łuk)
      const L = a.lec; L.t += dt; const k = Math.min(1, L.t / L.czas), q = k * k * (3 - 2 * k), b = i => (1 - q) * (1 - q) * L.punkty[0][i] + 2 * q * (1 - q) * L.punkty[1][i] + q * q * L.punkty[2][i];
      a.fx = b(0); a.fy = b(1); a.wys = b(2); a.lot = Math.min(1, a.wys / 1.5);
      if (k >= 1) { a.lec = null; a.trasa = []; a.idzie = false; a.res(); }
      continue;
    }
    const [x, y] = a.trasa[0]; a.kier = kierunekDo(a.fx, a.fy, x, y) || a.kier;
    if (!przesun(a, x, y, dt * (a.szybkosc || 1.6))) continue;
    a.trasa.shift(); if (!a.trasa.length) { a.idzie = false; a.res(); }
  }
  for (const a of Object.values(R.aktorzy || {})) {   // niesiony na rękach: zawsze tuż przed niosącym, w połowie jego wysokości
    const k = a.niesie && R.aktorzy[a.niesie]; if (!k) continue;
    const [dx, dy] = KIER[k.kier]; a.fx = k.fx + dx * 0.3; a.fy = k.fy + dy * 0.3 + 0.02; a.wys = 0.3; a.kier = k.kier;
  }
}

function poKroku() {
  if (Online.bog || zajety) return;   // tata w trybie boga: bez walk
  if (wiatrPorwie(G)) return skrypt(() => SKRYPTY.wiatrMilucha(G, port));   // 2.14: wiatr porywa MILUCHA Franka
  const lustro = drugieLustro(G.mapa, G.x, G.y);
  if (lustro) return skrypt(() => SKRYPTY.lustro(G, port, lustro));   // DOM LUSTER
  const t = trenerWidzi(G);
  if (t) {
    const n = t.npc;
    skrypt(async () => {
      Dzwiek.graj('trener'); await scena.polecenie('wykrzyknik', { id: 'npc:' + n.id });
      n.kierTeraz = n.kier; G.kier = ({ up: 'down', down: 'up', left: 'right', right: 'left' })[n.kier];
      await walkaZTrenerem(G, n, port);
    });
    return;
  }
  if (kamilekWybiega(G)) return skrypt(async () => { await scena.polecenie('wykrzyknik', { id: 'gracz' }); await SKRYPTY.kamilek(G, port); });   // 2.20
  if (tyranWychodzi(G)) return skrypt(async () => { await scena.polecenie('wykrzyknik', { id: 'gracz' }); try { await SKRYPTY.tyranoScena(G, port, wyleczDruzyne); } finally { port.kamera(null); port.zabierz('tyran'); port.zabierz('mama'); } });   // 2.22
  if (jolaSpaceruje(G)) return skrypt(async () => { await scena.polecenie('wykrzyknik', { id: 'gracz' }); try { await SKRYPTY.babciaJola(G, port); } finally { port.kamera(null); for (const id of ['jola', 'nero', 'labra']) port.zabierz(id); } });   // 2.23
  const dziki = losujSpotkanie(G);
  if (dziki) skrypt(() => port.walka({ dziki, trawa: true }));
}

function interakcja() {
  const [dx, dy] = KIER[G.kier], inny = Online.aktywny && Online.ktoNa(G.mapa, G.x + dx, G.y + dy);
  if (inny) return skrypt(() => menuGracza(inny));
  const co = coPrzedGraczem(G); if (!co) return;
  if (co.typ === 'npc') return skrypt(() => rozmowa(G, co.npc, port));
  if (co.typ === 'skrzynia') return skrypt(() => otworzSkrzynie(G, co.skrzynia, port));
  if (co.typ === 'tabliczka') return skrypt(() => tabliczka(G, co.tekst, port));
  if (co.typ === 'schowek') return skrypt(() => przeszukaj(G, co.schowek, co.kafel, port));
  if (co.kafel === 'v') return skrypt(() => SKRYPTY.dzwignia(G, port, co.x, co.y));
  if (co.kafel === 'x') return skrypt(() => SKRYPTY.kopiec(G, port, co.x, co.y));
  if (co.kafel === 'j') return skrypt(() => SKRYPTY.pochodnia(G, port, co.x, co.y));
  const opisy = { C: 'Pęknięta skała. Gdyby tak mieć KILOF…', Y: 'Zboże jest wyższe od ciebie! Bez ODZNAKI KŁOSA nie przejdziesz.', Z: G.mapa === 'lab1' ? 'Laserowa bariera! Brzęczy groźnie. Może te przyciski pod ścianami coś zmienią?' : 'Zawał! Gruz zasypał korytarz. Może te dźwignie coś pomogą?',
    i: 'Gładki jak szkło LÓD. Kto na niego wejdzie, ten jedzie, aż się w coś nie stuknie!',
    L: 'LAWA! Bulgocze i syczy. Lepiej nie podchodzić bliżej.',
    Q: 'Kryształ świeci od środka i cichutko dzwoni.', U: 'Schody prowadzą w górę.',
    o: 'Szklana kapsuła. W środku śpi sklonowany Kulfon… Brrr.', R: 'Lita skała.', b: 'Czerwona boja.', '~': 'Woda jest czyściutka. Coś w niej pluska...', r: 'Półka pełna książek o Kulfonach.', s: 'Szafa. Same ubrania.', l: 'Łóżko. Ale jeszcze nie pora spać!',
    q: G.mapa === 'dom_babci' ? 'Garnek pełen pierogów. Pachnie jagodami!' : 'Kuchenka. Ktoś tu gotował zupę.', w: 'Stół z narzędziami. Młotki, śrubki, gwoździe…', h: 'Maszyna lecząca. Tylko pielęgniarka umie ją obsługiwać.',
    B: 'Ściana domu. Drzwi są obok.', F: 'Płot.', K: 'Wielki kamień. Nic pod nim nie ma.', P: 'Kwiat w doniczce. Pod doniczką nic nie ma.', g: 'Grządki babci. Rośnie marchewka i koperek.' };
  if (opisy[co.kafel]) skrypt(() => Okna.mow(opisy[co.kafel]));
}

function aktualizujGre(dt) {
  G.czasGry += dt;
  if (R.bum) R.bum = Math.max(0, R.bum - dt);
  if (R.idzie) {
    const k = R.kulfon; if (k) k.idzie = !przesun(k, k.x, k.y, dt) && k.idzie;
    if (przesun(R, G.x, G.y, dt)) {
      R.idzie = false; R.ukos = null; if (k) { k.fx = k.x; k.fy = k.y; k.idzie = false; }
      if (!Online.bog && slizgaSie(G)) sprobujIsc(G.kier);   // lód: jedziemy dalej bez zatrzymania
      else poKroku();
    }
  }
  przesunAktorow(dt);
  if (wyscig) pilnujWyscigu();
  if (Online.tryb === 'podglad' && Online.sledzony) sledzKamera();
  if (zajety || Okna.otwarte() || R.idzie) return;
  if (zadania.length) return skrypt(async () => { while (zadania.length) await zadania.shift()(); });
  if (klikObok()) return interakcja();
  const kier = Sterowanie.kierunek() || zMyszki(), ukos = Sterowanie.ukos(kier);
  Sterowanie.wezKierunki();   // w świecie liczy się to, co trzymamy; stare wciśnięcia nie mogą potem przesunąć wyboru w menu
  if (Sterowanie.wez('start')) return skrypt(menuStart);
  if (Sterowanie.wez('leczenie') && umiejetnosc(G)) return skrypt(() => uzyjUmiejetnosci(G, port));   // L – MILUCH / CHRUMAS
  if (Sterowanie.wez('emo')) { if (Online.aktywny) Online.emotka('♥'); }
  if (Sterowanie.wez('obowiazki') && mamObowiazki()) return skrypt(ekranObowiazkow);
  if (Sterowanie.wez('czat') && rodzina) return skrypt(ekranCzatu);
  if (Online.jaTata() && Online.aktywny) {
    if (Sterowanie.wez('bog')) { Online.bog = !Online.bog || Online.tryb === 'podglad'; dymekSystemowy(Online.bog ? 'TRYB BOGA: przez ściany, bez walk.' : 'Tryb boga wyłączony.'); }
    if (Sterowanie.wez('ukryj') && Online.tryb === 'gra') { Online.ustawUkryty(!Online.ukryty); dymekSystemowy(Online.ukryty ? 'Jesteś NIEWIDZIALNY dla chłopców.' : 'Chłopcy znowu cię widzą.'); }
    if (Sterowanie.wez('panel')) return skrypt(panelTaty);
    for (let d = 0; d <= 9; d++) if (Sterowanie.wez('k' + d) && Online.tryb === 'podglad') {   // jak w części 1: 1–9 oczami gracza, 0 – swobodnie
      const synowie = Online.lista().filter(o => o.rola !== 'tata'), o = synowie[d - 1];
      Online.sledzony = d === 0 || !o ? null : o.id;
      dymekSystemowy(Online.sledzony ? 'Oczami: ' + o.imie : 'Kamera swobodna.');
    }
  }
  if (Sterowanie.wez('a')) { Sterowanie.wyczysc(); return interakcja(); }
  Sterowanie.wez('b');
  if (ukos) sprobujUkos(kier, ukos); else if (kier) sprobujIsc(kier);
}

// Trzymany przycisk myszy → kierunek kroku. Klawiatura i pad mają pierwszeństwo.
let kierMyszy = null;
function zMyszki() {
  const m = Sterowanie.mysz, p = m && scena.podKursorem(m.x, m.y);
  return kierMyszy = p ? kierunekMyszy(G, p.dx, p.dy, kierMyszy) : null;
}

// Kliknięcie osoby albo skrzyni tuż obok = odwróć się do niej i zrób to, co SPACJA.
function klikObok() {
  const m = Sterowanie.wezKlik(), p = m && scena.podKursorem(m.x, m.y);
  const kier = p && kierunekKliku(G, p.dx, p.dy, (x, y) => Online.aktywny && !!Online.ktoNa(G.mapa, x, y));
  if (!kier) return false;
  G.kier = kier; Sterowanie.mysz = null;   // po rozmowie postać nie rusza sama, nawet gdy przycisk jest dalej wciśnięty
  return true;
}

// regaty: zegar w dymku, meta = pole przy boi (albo na boi)
function pilnujWyscigu() {
  const zostalo = Math.ceil((wyscig.koniec - performance.now()) / 1000);
  const przyBoi = [[0, 0], ...Object.values(KIER)].some(([dx, dy]) => kafel(G.mapa, G.x + dx, G.y + dy) === 'b');
  if (przyBoi || zostalo <= 0) {
    const w = wyscig; wyscig = null; $('komunikat').hidden = true;
    zadania.push(async () => {
      if (przyBoi) { Dzwiek.graj('wygrana'); await Okna.mow('META! Zostało ' + Math.max(0, zostalo) + ' s.'); } else await Okna.mow('Koniec czasu! Bosman Ryś dopłynął pierwszy.');
      await przenies(w.powrot.mapa, w.powrot.x, w.powrot.y, w.powrot.kier);
      await SKRYPTY.poRegatach(G, port, przyBoi);
    });
    return;
  }
  if (zostalo !== wyscig.sek) { wyscig.sek = zostalo; dymekSystemowy('REGATY: zostało ' + zostalo + ' s'); }
}

function stanDoRysowania() {
  const podglad = Online.tryb === 'podglad';
  const s = { gracz: { fx: R.fx, fy: R.fy, kier: G.kier, ukos: R.ukos, idzie: R.idzie, widoczny: !podglad, paleta: paletaGracza(), peleryna: nosiPeleryne(G) } };
  if (R.kulfon && !podglad && !MAPY[G.mapa].morze) s.kulfon = { fx: R.kulfon.fx, fy: R.kulfon.fy, kier: R.kulfon.kier, idzie: R.kulfon.idzie, widoczny: !(R.kulfon.x === G.x && R.kulfon.y === G.y && !R.idzie) };
  for (const n of MAPY[G.mapa].npc) s['npc:' + n.id] = { fx: n.x, fy: n.y + (n.dy || 0), kier: n.kierTeraz || n.kier, ...(n.skrypt === 'sobowtor' ? { paleta: paletaGracza() } : {}), widoczny: npcWidoczny(n, G) };
  for (const [id, a] of Object.entries(R.aktorzy || {})) s['aktor:' + id] = a;
  return s;
}

// ---------------------------------------------------------------- menu START
// ---------------------------------------------------------------- SALA SŁAWY braci (2.15.2)
// Kto i kiedy został CZEMPIONEM. Daty braci gra poznaje, gdy obaj są w grze online (wysyłają je
// razem z informacją „jestem w grze”), i pamięta je na tym komputerze.
function sala() { try { return JSON.parse(mag.getItem('kulfony2_slawa') || '{}') || {}; } catch (e) { return {}; } }
function zapamietajSlawe(imie, data) {
  if (!/^[A-ZĄĆĘŁŃÓŚŹŻ0-9 ]{1,10}$/.test(imie)) return;
  const s = sala(); if (s[imie] === data) return;
  s[imie] = data; try { mag.setItem('kulfony2_slawa', JSON.stringify(s)); } catch (e) {}
}
async function salaSlawy() {
  const s = sala();
  if (G.flagi.czempion) s[G.imie] = String(G.flagi.czempion_data || '?');
  const lista = Object.entries(s).sort((a, b) => a[1].localeCompare(b[1]));
  await Okna.plansza(`<h1>SALA SŁAWY LIGI ZARZECZA</h1>${lista.length ? `<ul class="odznaki">${lista.map(([imie, d]) => `<li class="ma">★ ${esc(imie)} <small>CZEMPION od ${d === '?' ? 'dawna' : esc(d)}</small></li>`).join('')}</ul>`
    : '<p>Jeszcze nikt nie został CZEMPIONEM. Może ty będziesz pierwszy?</p>'}<p><small>Brata gra zapisze tu, gdy będziecie razem w grze online.</small></p><p class="mrug">naciśnij A</p>`);
}

// Ekran POMOC – wszystkie klawisze w jednym miejscu (2.15.2)
async function pomoc() {
  const u = umiejetnosc(G);
  await Okna.plansza(`<h1>POMOC – STEROWANIE</h1><ul class="pomoc">
    <li><b>STRZAŁKI</b> albo <b>W A S D</b> – chodzenie</li>
    <li><b>MYSZKA</b> – trzymaj lewy przycisk, a postać idzie za kursorem; kliknij osobę lub skrzynię obok, żeby zagadać lub otworzyć; kółko – przybliżenie</li>
    <li><b>SPACJA</b> albo <b>Z</b> – rozmowa, wybór (przycisk A); przed szafą, kamieniem albo dziwnym drzewem – szukanie</li>
    <li><b>X</b>, <b>ESC</b> albo <b>BACKSPACE</b> – wstecz (przycisk B)</li>
    <li><b>ENTER</b> – menu START</li>
    <li><b>Q</b> – pomachaj innym graczom</li>
    ${u ? `<li><b>L</b> – ${esc(u.menu)}</li>` : ''}
    <li><b>O</b> – obowiązki, <b>T</b> – czat z rodziną (w grze online)</li>
    <li><b>M</b> – dźwięk wł./wył., <b>F</b> – licznik płynności (FPS)</li>
    <li><b>PAD</b> do gry: krzyżak albo gałka – chodzenie, A – wybór, B – wstecz, START – menu${u ? ', Y – ' + esc(u.nazwa) : ''}</li>
  </ul><p class="mrug">naciśnij A</p>`);
}

async function menuStart() {
  for (;;) {
    const ma = G.druzyna.length > 0;
    const opcje = [...(ma ? ['KULFONY'] : []), 'PLECAK', ...(G.flagi.starter ? ['KULFODEKS'] : []), 'MAPA', ...(towarzyszDostepny(G) ? ['TOWARZYSZ'] : []), ...(umiejetnosc(G) ? [umiejetnosc(G).menu] : []), ...(G.flagi.tratwa ? ['ODZNAKI'] : []), ...(Online.aktywny ? ['GRACZE'] : []), ...(mamObowiazki() ? ['OBOWIĄZKI'] : []), ...(rodzina ? ['CZAT'] : []), ...(Online.jaTata() && Online.aktywny ? ['PANEL TATY'] : []), ...(Online.jaTata() ? [] : ['CO DALEJ?']), ...(G.flagi.czempion || Object.keys(sala()).length ? ['SALA SŁAWY'] : []), 'POMOC', 'ZAPISZ', 'OPCJE', 'ZAMKNIJ'];
    const c = await Okna.wybierz(opcje, { klasa: 'start', zapamietaj: 'start', startZamyka: true });
    const co = opcje[c];
    if (c < 0 || co === 'ZAMKNIJ') return;
    if (co === 'KULFONY') { await Okna.druzyna(G, 'pole'); const k = prowadzacy(G); scena.ustawKulfona(kulfonZaGraczem(G)); }
    if (co === 'PLECAK') {
      const r = await Okna.plecak(G, false);
      if (r && PRZEDMIOTY[r.id].ucieczka) { if (await uzyjLiny(G, port)) return; }
      else if (r && PRZEDMIOTY[r.id].trzymany) await Okna.dajITekst(G, G.druzyna[r.cel], r.id);
      else if (r && PRZEDMIOTY[r.id].ozywia) {
        const m = G.druzyna[r.cel];
        if (m.pz > 0) await Okna.mow('OŻYWIACZ działa tylko na zemdlonego Kulfona.');
        else { G.plecak[r.id]--; m.pz = Math.max(1, Math.floor(m.maxpz * PRZEDMIOTY[r.id].ozywia)); Dzwiek.efekt('wyzej'); await Okna.mow(m.nazwa + ' budzi się!'); }
      } else if (r && PRZEDMIOTY[r.id].leczy) {
        const m = G.druzyna[r.cel];
        if (m.pz <= 0) await Okna.mow('Ten Kulfon zemdlał. Zanieś go do pielęgniarki albo do babci.');
        else if (m.pz >= m.maxpz) await Okna.mow(m.nazwa + ' ma pełne PŻ.');
        else { G.plecak[r.id]--; const ile = Math.min(PRZEDMIOTY[r.id].leczy, m.maxpz - m.pz); m.pz += ile; Dzwiek.efekt('wyzej'); await Okna.mow(m.nazwa + ' odzyskuje ' + ile + ' PŻ!'); }
      }
    }
    if (co === 'KULFODEKS') await Okna.kulfodeks(G);
    if (co === 'MAPA') await Okna.mapaSwiata(danePlanszy(G, { wszystko: Online.jaTata(), inni: Online.aktywny ? Online.lista() : [] }));
    if (co === 'TOWARZYSZ') await wybierzTowarzysza();
    if (umiejetnosc(G) && co === umiejetnosc(G).menu) await uzyjUmiejetnosci(G, port);
    if (co === 'ODZNAKI') await Okna.plansza(`<h1>ODZNAKI ZARZECZA: ${ileOdznak(G)} / 8</h1><ul class="odznaki">${ODZNAKI.map(o => G.flagi[o.flaga]
      ? `<li class="ma">★ ${o.nazwa} <small>${o.lider}, ${o.miasto}</small></li>` : `<li>☆ ??? <small>${o.miasto}</small></li>`).join('')}</ul><p class="mrug">naciśnij A</p>`);
    if (co === 'GRACZE') await listaGraczy();
    if (co === 'OBOWIĄZKI') await ekranObowiazkow();
    if (co === 'CO DALEJ?') { await Okna.mow(coDalej(G)); const skarb = skarbPoDrodze(G); if (skarb) await Okna.mow(skarb); }
    if (co === 'SALA SŁAWY') await salaSlawy();
    if (co === 'POMOC') await pomoc();
    if (co === 'CZAT') await ekranCzatu();
    if (co === 'PANEL TATY') { await panelTaty(); return; }
    if (co === 'ZAPISZ') { zapiszGre(true); await Okna.mow(konto ? (Online.tryb === 'podglad' ? 'W trybie podglądu gra się nie zapisuje.' : 'Gra zapisana w chmurze (' + G.imie + ').') : 'Gra zapisana na tym komputerze (' + G.imie + ').'); return; }
    if (co === 'OPCJE') await opcje_();
  }
}

const POGODA_OPIS = () => 'POGODA I PORY DNIA: ' + (pogodaWlaczona ? 'WŁ.' : 'WYŁ.');
async function opcje_() {
  for (;;) {
    const kol = ['wysoka', 'srednia', 'niska'];
    const o = ['JAKOŚĆ GRAFIKI: ' + JAKOSCI[scena.jakosc].opis, 'DŹWIĘK: ' + (Dzwiek.wyciszony ? 'WYŁ.' : 'WŁ.'), 'LICZNIK FPS: ' + (fpsWidoczny ? 'WŁ.' : 'WYŁ.'), 'POBIERZ KOPIĘ ZAPISU', 'WYJDŹ DO EKRANU TYTUŁOWEGO', 'STRÓJ: ' + STROJE[G.stroj].nazwa, 'CO NOWEGO?', POGODA_OPIS(), ...(PelnyEkran.potrzebny() ? ['PEŁNY EKRAN'] : []), ...(konto ? ['WYLOGUJ'] : []), 'WRÓĆ'];
    const c = await Okna.wybierz(o, { tytul: 'OPCJE', klasa: 'szerokie', zapamietaj: 'opcje', info: i => o[i] === 'PEŁNY EKRAN' ? 'Gra na całym ekranie, bez pasków przeglądarki.' : o[i] === 'WYLOGUJ' ? 'Wyloguj z gry online na tym urządzeniu.' : ['Niższa jakość = płynniejsza gra na słabszym komputerze.', 'Skrót: klawisz M.', 'Skrót: klawisz F. Pokazuje klatki na sekundę (płynność).', 'Plik z zapisem – na wszelki wypadek.', 'Gra zapisze się przed wyjściem.', 'Kolor koszulki i czapki – żeby brat cię rozpoznał.', 'Lista zmian z ostatnich aktualizacji gry.', 'Deszcz, śnieg, zachód słońca i noc. Wyłączone = zawsze słoneczny dzień.'][i] || '' });
    if (c < 0 || o[c] === 'WRÓĆ') return;
    if (c === 5) { G.stroj = (G.stroj + 1) % STROJE.length; zapiszGre(true); Online.zmienionoWyglad(); continue; }
    if (o[c] === POGODA_OPIS()) { pogodaWlaczona = !pogodaWlaczona; mag.setItem('kulfony2_pogoda', pogodaWlaczona ? '1' : '0'); scena.pogoda.ustaw({ wlaczona: pogodaWlaczona }); continue; }
    if (o[c] === 'PEŁNY EKRAN') { await pelnyEkran(); continue; }
    if (o[c] === 'CO NOWEGO?') { await Okna.coNowego(ZMIANY.slice(0, 3)); continue; }
    if (o[c] === 'WYLOGUJ') { zapiszGre(true); await new Promise(r => setTimeout(r, 1700)); await konto.wyloguj(); location.reload(); return; }
    if (c === 0) { const j = kol[(kol.indexOf(scena.jakosc) + 1) % 3]; scena.ustawJakosc(j, true); mag.setItem('kulfony2_jakosc', j); pokazFps(); }
    if (c === 1) Dzwiek.przelacz();
    if (c === 2) { fpsWidoczny = !fpsWidoczny; mag.setItem('kulfony2_fps', fpsWidoczny ? '1' : '0'); pokazFps(); }
    if (c === 3) { pobierz(G.imie.toLowerCase() + '-kulfony2-zapis.json', doPliku(G)); await Okna.mow('Plik z zapisem jest w folderze Pobrane.'); }
    if (c === 4) { zapiszGre(true); await new Promise(r => setTimeout(r, konto ? 1700 : 0)); location.reload(); return; }
  }
}
// Android i iPad włączają pełny ekran od razu. Safari na iPhonie tego nie potrafi, więc pokazujemy, jak dodać grę do ekranu głównego.
async function pelnyEkran() {
  if (PelnyEkran.mozna() && await PelnyEkran.przelacz()) return;
  await Okna.plansza(`<h1>GRA NA CAŁYM EKRANIE</h1><p>iPhone ukrywa paski przeglądarki tylko w grach dodanych do ekranu głównego. Poproś tatę albo mamę, to minuta:</p>
    <ol class="kroki"><li>W Safari stuknij <b>Udostępnij</b> (kwadrat ze strzałką w górę). Nie widać go? Jest w menu strony <b>•••</b>.</li>
    <li>Przewiń w dół i stuknij <b>Do ekranu głównego</b>.</li><li>Włącz <b>Otwórz jako aplikację www</b> i stuknij <b>Dodaj</b>.</li><li>Uruchamiaj grę nową ikoną.</li></ol>
    <p>Za pierwszym razem trzeba się tam zalogować. Zapis GRY BEZ INTERNETU zostaje w Safari i nie przejdzie do ikony.</p><p class="mrug">naciśnij A</p>`);
}
function pobierz(nazwa, tekst) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([tekst], { type: 'application/json' })); a.download = nazwa; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }

// ---------------------------------------------------------------- ekran tytułowy
const PARAM = new URLSearchParams(location.search);
const SIEC_LOKALNA = PARAM.get('siec') === 'lokalna';   // testy: gra online między kartami jednej przeglądarki
const zCzasem = (p, ms) => Promise.race([p, new Promise((_, n) => setTimeout(() => n(new Error('Brak odpowiedzi z internetu.')), ms))]);

async function ekranTytulowy() {
  tryb = 'tytul'; $('tytul').hidden = false;
  if (mag.tymczasowa) dymekSystemowy('Ta przeglądarka nie pozwala zapisać gry na stałe – zapis zniknie po zamknięciu karty.');
  scena.ustawMape('kulfonowo', MAPY.kulfonowo.npc); scena.skokKamery(9, 9);
  for (;;) {
    const k = SIEC_LOKALNA ? kontoLokalne(PARAM.get('konto')) : kontoSupabase();
    let zalogowany = false;
    if (k) try { zalogowany = await zCzasem(k.wznow(), 8000); } catch (e) { zalogowany = false; }
    const opcje = zalogowany
      ? (k.rola === 'tata' ? ['TATA: GRAJ SWOJĄ POSTACIĄ', 'TATA: PODGLĄD ŚWIATA', 'WYLOGUJ (' + k.imie + ')'] : ['GRAJ ONLINE: ' + k.imie, 'WYLOGUJ (' + k.imie + ')'])
      : ['GRA ONLINE – ZALOGUJ SIĘ'];
    opcje.push('GRA BEZ INTERNETU');
    // tata przełączył tryb w panelu (GRAJ SWOJĄ POSTACIĄ / PODGLĄD ŚWIATA) – gra wraca od razu w nowym trybie
    const auto = zalogowany && k.rola === 'tata' ? sessionStorage.getItem('kulfony2_tata_tryb') : null;
    if (auto) sessionStorage.removeItem('kulfony2_tata_tryb');
    const c = auto ? opcje.indexOf(auto === 'podglad' ? 'TATA: PODGLĄD ŚWIATA' : 'TATA: GRAJ SWOJĄ POSTACIĄ') : await Okna.wybierz(opcje, { tytul: 'KULFONY 2', anuluj: false, klasa: 'tytulowe',
      info: i => /ONLINE|TATA/.test(opcje[i]) ? 'Gra przez internet: widzisz brata na żywo, zapis jest w chmurze.' : opcje[i] === 'GRA BEZ INTERNETU' ? 'Zapis tylko na tym komputerze.' : '' });
    const co = opcje[c];
    try {
      if (co === 'GRA BEZ INTERNETU') { if (await grajBezInternetu()) break; continue; }
      if (co.startsWith('WYLOGUJ')) { await k.wyloguj(); continue; }
      if (co === 'GRA ONLINE – ZALOGUJ SIĘ') {
        if (!k) { await Okna.mow('Nie udało się wczytać połączenia z internetem. Sprawdź internet i odśwież stronę (Ctrl+F5).'); continue; }
        await zaloguj(k); continue;
      }
      if (await grajOnline(k, co === 'TATA: PODGLĄD ŚWIATA' ? 'podglad' : 'gra')) break;
    } catch (e) { zglosBlad(e); await Okna.mow('Nie udało się: ' + e.message); }
  }
  $('tytul').hidden = true; tryb = 'gra';
  wczytajMape();
  if (G.flagi.nowa) { delete G.flagi.nowa; G.zmiany = WERSJA; zapiszGre(true); skrypt(intro); }   // nowy gracz: dla niego wszystko jest nowe – bez listy zmian
  else pokazNoweZmiany();
}

// CO NOWEGO? (2.18.0) – lista zmian raz po każdej aktualizacji, każdemu graczowi osobno. Pamięta ją zapis gry
// (online: chmura), więc na drugim komputerze nie wyskoczy znowu. Podgląd taty niczego nie zapisuje – pamięta go przeglądarka.
function pokazNoweZmiany() {
  const podglad = Online.tryb === 'podglad';
  const lista = noweZmiany(podglad ? mag.getItem('kulfony2_zmiany_podglad') : G.zmiany);
  if (!lista.length) return;
  skrypt(async () => {
    await Okna.coNowego(lista);
    if (podglad) mag.setItem('kulfony2_zmiany_podglad', WERSJA);   // dopiero po zamknięciu okna: kto odświeży stronę w trakcie, zobaczy listę jeszcze raz
    else { G.zmiany = WERSJA; zapiszGre(true); }
  });
}

function zaloguj(k) {
  return new Promise(res => {
    const f = $('logowanie'), l = $('login'), h = $('haslo'), blad = $('logowanie-blad');
    f.hidden = false; l.value = ''; h.value = ''; blad.textContent = ''; l.focus();
    const koniec = v => { f.hidden = true; f.onsubmit = null; $('logowanie-anuluj').onclick = null; res(v); };
    f.onsubmit = async e => {
      e.preventDefault(); blad.textContent = 'Loguję…';
      try { await zCzasem(k.zaloguj(l.value, h.value), 15000); koniec(true); }
      catch (x) { blad.textContent = x.message; }
    };
    $('logowanie-anuluj').onclick = () => koniec(false);
    document.querySelectorAll('[data-login]').forEach(b => b.onclick = () => { l.value = b.dataset.login; h.focus(); });
  });
}

// Wczytanie gry z chmury i podłączenie do świata na żywo
async function grajOnline(k, trybOnline) {
  if (trybOnline === 'podglad') {
    G = nowyStan('TATA'); G.flagi.starter = 1; G.mapa = 'kulfonowo'; G.x = 9; G.y = 9;
  } else {
    await Okna.mow('Wczytuję grę z chmury…');
    let dane = await zCzasem(k.wczytajZapis(), 15000);
    // kopia z tej przeglądarki jest nowsza (np. internet padł przed zapisem)? – bierzemy ją
    try { const kop = JSON.parse(mag.getItem('kulfony2_online_kopia:' + k.uid) || 'null'); if (kop && (!dane || (kop.zapisano || 0) > (dane.zapisano || 0))) dane = kop; } catch (e) {}
    if (!dane && k.rola !== 'tata') {
      const lok = listaZapisow(mag).find(z => z.imie === k.imie && !z.uszkodzony);
      if (lok && await Okna.wybierz(['TAK, PRZENIEŚ', 'NIE, ZACZNIJ OD NOWA'], { tytul: 'Na tym komputerze jest gra ' + lok.imie + ' (bez internetu). Przenieść ją do gry online?', anuluj: false }) === 0)
        dane = wczytaj(lok.imie, mag).G;
    }
    if (dane) { const r = napraw(dane); G = r.G; for (const u of r.uwagi) await Okna.mow(u); }
    else { G = nowyStan(k.imie); G.stroj = k.imie === 'TYMEK' ? 1 : 0; if (k.rola !== 'tata') G.flagi.nowa = 1; }
    if (k.rola === 'tata') { G.imie = 'TATA'; G.flagi.starter = 1; G.mapa = 'kulfonowo'; G.x = 2; G.y = 7; G.kier = 'right'; }
  }
  konto = k;
  if (k.rola === 'tata') udostepnijNarzedzia();   // tata może szukać błędów w konsoli (F12)
  const ok = await Online.start(k, trybOnline, {
    G: () => G, scena, dymek: dymekSystemowy, dzwiek: n => Dzwiek.efekt(n),
    kulfon: () => kulfonZaGraczem(G),
    sledz: () => {}, prezent: (p, od) => zadania.push(() => odbierzPrezent(p, od)), slawa: zapamietajSlawe
  });
  podlaczDruzyne();
  rodzina = k.rodzina ? k.rodzina() : null; podlaczRodzine();
  if (!ok) dymekSystemowy('Nie udało się połączyć z innymi graczami – grasz sam. Zapis w chmurze działa.');
  zapiszGre(true);
  return true;
}

async function grajBezInternetu() {
  for (;;) {
    const zapisy = listaZapisow(mag);
    const opcje = [...zapisy.map(z => z.uszkodzony ? z.imie + ' (uszkodzony)' : z.imie + '  ·  Kulfony: ' + z.kulfony + '  ·  ' + Math.floor(z.czas / 60) + ' min'), 'NOWA GRA', 'WCZYTAJ ZAPIS Z PLIKU', 'WRÓĆ'];
    const c = await Okna.wybierz(opcje, { tytul: zapisy.length ? 'Kto gra? (bez internetu)' : 'Gra bez internetu', klasa: 'tytulowe' });
    if (c < 0 || opcje[c] === 'WRÓĆ') return false;
    try {
      if (c < zapisy.length) { const r = wczytaj(zapisy[c].imie, mag); G = r.G; for (const u of r.uwagi) await Okna.mow(u); return true; }
      if (opcje[c] === 'NOWA GRA') {
        const imie = await podajImie(); if (!imie) continue;
        // 2.15.1: to samo imię = nadpisanie starej gry – najpierw pytamy (NIE jest pierwsze, żeby dwa A niczego nie skasowały)
        const stara = zapisy.find(z => String(z.imie).toUpperCase() === imie);
        if (stara && await Okna.wybierz(['NIE, WRÓĆ', 'TAK, ZACZNIJ OD NOWA'], { tytul: 'Gra ' + imie + ' już jest' + (stara.uszkodzony ? '' : ' (Kulfony: ' + stara.kulfony + ', ' + Math.floor(stara.czas / 60) + ' min)') + '. Skasować ją i zacząć od nowa?', anuluj: false }) !== 1) continue;
        if (stara) try { pobierz(imie.toLowerCase() + '-kulfony2-stary-zapis.json', doPliku(wczytaj(imie, mag).G)); } catch (e) {}   // kopia starej gry w Pobranych – na wszelki wypadek
        G = nowyStan(imie); G.flagi.nowa = 1; return true;
      }
      const t = await wczytajPlik(); if (!t) continue;
      const r = zPliku(t); G = r.G; for (const u of r.uwagi) await Okna.mow(u);
      zapisz(G, mag); await Okna.mow('Wczytano zapis gracza ' + G.imie + '.'); return true;
    } catch (e) { zglosBlad(e); await Okna.mow('Nie udało się: ' + e.message); }
  }
}

// ---------------------------------------------------------------- online: gracze, tata
const zadania = [];   // prezenty i zaproszenia czekają, aż gracz skończy rozmowę albo walkę
function paletaGracza() { return konto && konto.rola === 'tata' ? WYGLAD.tata : (STROJE[G.stroj] || STROJE[0]).paleta; }

async function menuGracza(o) {
  const wDruzynie = Online.partner === o.id;
  const opcje = ['POMACHAJ', 'PRZYBIJ PIĄTKĘ', wDruzynie ? 'OPUŚĆ DRUŻYNĘ' : 'ZAPROŚ DO DRUŻYNY', 'WYMIANA KULFONÓW', 'POJEDYNEK', ...(Online.jaTata() ? ['PREZENT…'] : []), 'WRÓĆ'];
  const c = await Okna.wybierz(opcje, { tytul: o.imie + (o.rola === 'tata' ? ' (TATA)' : '') + (wDruzynie ? ' · DRUŻYNA' : ''), zapamietaj: 'gracz',
    info: i => ({ 'ZAPROŚ DO DRUŻYNY': 'Razem walczycie 2 na 2 – z trenerami i z dwoma dzikimi Kulfonami w trawie, gdy drugi jest blisko.',
      'POJEDYNEK': 'Wyzwij na walkę 1 na 1. To sparing: Kulfony są w pełni sił, a po walce nikt nic nie traci.' })[opcje[i]] || '' });
  if (opcje[c] === 'POJEDYNEK') await wyzwijNaPojedynek(o);
  if (opcje[c] === 'ZAPROŚ DO DRUŻYNY') await zaprosDoDruzyny(o);
  if (opcje[c] === 'WYMIANA KULFONÓW') await wymiana(o);
  if (opcje[c] === 'OPUŚĆ DRUŻYNĘ') { Online.wyslijDo(o.id, 'druzynaKoniec', {}); Online.partner = null; await Okna.mow('Drużyna z ' + o.imie + ' rozwiązana.'); }
  if (opcje[c] === 'POMACHAJ') Online.emotka('👋');
  if (opcje[c] === 'PRZYBIJ PIĄTKĘ') Online.emotka('✋');
  if (opcje[c] === 'PREZENT…') await menuPrezentu(o);
}

async function listaGraczy() {
  const l = Online.lista();
  if (!l.length) return Okna.mow('Teraz nikt inny nie gra online.');
  const c = await Okna.wybierz(l.map(o => o.imie + '  ·  ' + (o.mapa && MAPY[o.mapa] ? MAPY[o.mapa].nazwa : '…')), { tytul: 'Kto jest w grze?', klasa: 'szerokie' });
  if (c >= 0 && Online.jaTata()) await panelGracza(l[c]);
}

async function panelTaty() {
  for (;;) {
    const gra = Online.tryb === 'gra';
    const opcje = ['GRACZE…', ...(rodzina ? ['OBOWIĄZKI DO POTWIERDZENIA', 'STAN CHŁOPCÓW', 'WYDARZENIA…', 'CZAT'] : []),
      ...(gra ? ['TRYB BOGA: ' + (Online.bog ? 'WŁ.' : 'WYŁ.'), 'NIEWIDZIALNY: ' + (Online.ukryty ? 'TAK' : 'NIE'), 'DODAJ MI KULFONA', 'ULECZ MOJĄ DRUŻYNĘ'] : []),
      gra ? 'WRÓĆ DO PODGLĄDU ŚWIATA' : 'GRAJ SWOJĄ POSTACIĄ', 'ZAMKNIJ'];
    const c = await Okna.wybierz(opcje, { tytul: 'PANEL TATY' + (gra ? '' : ' – PODGLĄD ŚWIATA'), klasa: 'szerokie', zapamietaj: 'panel',
      info: i => ({ 'GRACZE…': 'Idź do syna, przywołaj go, ześlij walkę z tatą, dzikiego Kulfona, prezent albo wiadomość.', 'OBOWIĄZKI DO POTWIERDZENIA': 'Zalicz albo odrzuć obowiązki zgłoszone przez chłopców (jak w panelu części 1).',
        'STAN CHŁOPCÓW': 'Gdzie są, ile mają odznak, czasu gry i jaką drużynę – także gdy nie grają.', 'WYDARZENIA…': '2× PD albo deszcz rzadkich Kulfonów przez 30 minut – dla wszystkich w części 2.',
        'DODAJ MI KULFONA': 'Dowolny Kulfon na dowolnym poziomie – dla twojej postaci.', 'GRAJ SWOJĄ POSTACIĄ': 'Przełącza na twoją postać (gra uruchomi się ponownie).',
        'WRÓĆ DO PODGLĄDU ŚWIATA': 'Zapisuje twoją grę i przełącza na niewidzialny podgląd.' })[opcje[i]] || 'Skróty: G – bóg, U – niewidzialny, P – ten panel, 1–9 – oczami syna (w podglądzie).' });
    const co = opcje[c];
    if (c < 0 || co === 'ZAMKNIJ') return;
    try {
      if (co === 'GRACZE…') { if (await wybierzSyna()) return; }
      if (co === 'OBOWIĄZKI DO POTWIERDZENIA') await potwierdzanieObowiazkow();
      if (co === 'STAN CHŁOPCÓW') await stanChlopcow();
      if (co === 'WYDARZENIA…') await menuWydarzen();
      if (co === 'CZAT') await ekranCzatu();
      if (co.startsWith('TRYB BOGA')) Online.bog = !Online.bog;
      if (co.startsWith('NIEWIDZIALNY')) await Online.ustawUkryty(!Online.ukryty);
      if (co === 'DODAJ MI KULFONA') { const w = await wybierzKulfona(); if (w) { const opis = przyjmijPrezent(G, { co: 'kulfon', ...w }); const k = prowadzacy(G); scena.ustawKulfona(kulfonZaGraczem(G)); if (k && !R.kulfon) R.kulfon = { x: G.x, y: G.y, fx: G.x, fy: G.y, kier: G.kier, idzie: false }; zapiszGre(true); await Okna.mow('Dodano: ' + opis + '.'); } }
      if (co === 'ULECZ MOJĄ DRUŻYNĘ') { for (const m of G.druzyna) wylecz(m); await Okna.mow('Drużyna wyleczona.'); }
      if (co === 'GRAJ SWOJĄ POSTACIĄ' || co === 'WRÓĆ DO PODGLĄDU ŚWIATA') {
        zapiszGre(true); sessionStorage.setItem('kulfony2_tata_tryb', gra ? 'podglad' : 'gra');
        await Okna.mow(gra ? 'Zapisuję twoją grę i przełączam na podgląd…' : 'Przełączam na twoją postać…');
        await new Promise(r => setTimeout(r, gra && konto.rodzaj !== 'lokalny' ? 1700 : 200)); location.reload(); return;
      }
    } catch (e) { zglosBlad(e); await Okna.mow('Nie udało się: ' + e.message); }
  }
}

// Synowie: ci w grze (na żywo) i ci poza grą (prezent czeka w bazie do ich wejścia)
async function wybierzSyna() {
  const online = Online.lista().filter(o => o.rola !== 'tata');
  let wszyscy = online.map(o => ({ id: o.id, imie: o.imie, o }));
  if (rodzina) try { for (const g of await rodzina.gracze()) if (!wszyscy.some(w => w.id === g.id)) wszyscy.push({ id: g.id, imie: g.imie, o: null }); } catch (e) {}
  if (!wszyscy.length) { await Okna.mow('Teraz nikt inny nie gra.'); return false; }
  const i = await Okna.wybierz(wszyscy.map(w => w.imie + '  ·  ' + (w.o ? (MAPY[w.o.mapa] ? MAPY[w.o.mapa].nazwa : '…') : 'poza grą')), { tytul: 'Który syn?' });
  return i >= 0 ? panelGracza(wszyscy[i].o || { id: wszyscy[i].id, imie: wszyscy[i].imie, poza: true }) : false;
}

// zwraca true, gdy panel ma się zamknąć (np. po przeniesieniu do gracza)
async function panelGracza(o) {
  const podglad = Online.tryb === 'podglad', jest = !o.poza;
  const opcje = [...(jest ? ['IDŹ DO NIEGO'] : []), ...(jest && podglad ? [Online.sledzony === o.id ? 'PRZESTAŃ PODĄŻAĆ' : 'PODĄŻAJ ZA NIM'] : []), ...(jest ? ['PRZYWOŁAJ DO MNIE'] : []),
    'PREZENT…', ...(rodzina || jest ? ['WALKA Z TATĄ…', 'DZIKI KULFON…', 'WIADOMOŚĆ…'] : []), ...(rodzina ? ['NAPRAW POSTĘP…'] : []), 'WRÓĆ'];
  const c = await Okna.wybierz(opcje, { tytul: o.imie + (jest ? '' : ' (poza grą – dostanie to przy wejściu)'),
    info: i => opcje[i] === 'PRZYWOŁAJ DO MNIE' ? 'Uwaga: przeniesie go też tam, dokąd fabuła jeszcze go nie wpuszcza (np. do Ligi bez odznak).' : opcje[i] === 'NAPRAW POSTĘP…' ? 'Gdy syn utknie przez błąd gry: zalicz mu krok fabuły, na którym stoi.' : '' });
  const co = opcje[c];
  if (co === 'IDŹ DO NIEGO') { Online.sledzony = null; await idzDo(o); return true; }
  if (co === 'PODĄŻAJ ZA NIM') { Online.sledzony = o.id; return true; }
  if (co === 'PRZESTAŃ PODĄŻAĆ') { Online.sledzony = null; return true; }
  if (co === 'PRZYWOŁAJ DO MNIE') {
    // 2.15.1: najbliższe wolne pole obok taty (w podglądzie tata może stać w ścianie albo w wodzie)
    const [nx, ny] = najblizszeWolne(G.mapa, G.x, G.y, G, [[G.x, G.y]]) || [G.x, G.y];
    await wyslijRodzinie(o, 'teleport', { map: G.mapa, x: nx, y: ny, dir: ny > G.y ? 'up' : 'down' }); await Okna.mow(o.imie + ' zaraz tu będzie!');
  }
  if (co === 'PREZENT…') await menuPrezentu(o);
  if (co === 'WALKA Z TATĄ…') {
    const t = await Okna.wybierz([...TRUDNOSCI, 'WRÓĆ'], { tytul: 'Walka z TATĄ dla: ' + o.imie, info: i => ['2 Kulfony, poziom syna −2', '3 Kulfony, poziom syna +3', '6 Kulfonów, poziom syna +12 (nagroda 2000 KD)', ''][i] });
    if (t < 0 || t > 2) return false;
    let poziom = 10;
    if (rodzina) try { const z = (await rodzina.zapisyGraczy()).find(r => r.id === o.id); if (z && z.G) poziom = poziomGracza(z.G); } catch (e) {}
    const w = walkaTaty(poziom, t);
    await wyslijRodzinie(o, 'walka', w); await Okna.mow('Walka zesłana (poziom ' + w.team[0][1] + '). Zacznie się, gdy ' + o.imie + ' będzie chodził po mapie.');
  }
  if (co === 'DZIKI KULFON…') { const w = await wybierzKulfona(); if (w) { await wyslijRodzinie(o, 'dziki', w); await Okna.mow('Zesłano dzikiego ' + GATUNKI[w.id].nazwa + ' (poz. ' + w.lvl + '). ' + o.imie + ' może go złapać!'); } }
  if (co === 'NAPRAW POSTĘP…') await naprawPostepSyna(o);
  if (co === 'WIADOMOŚĆ…') { const t = await Okna.wpisz('Wiadomość dla: ' + o.imie, 200); if (t) { await wyslijRodzinie(o, 'wiadomosc', { text: t }); await Okna.mow('Wiadomość wysłana.'); } }
  return false;
}

// 2.15.2: tata zalicza synowi bieżący krok fabuły (gdy ten utknie przez błąd gry). Najpierw czytamy jego zapis.
async function naprawPostepSyna(o) {
  let z = null;
  try { z = (await zCzasem(rodzina.zapisyGraczy(), 10000)).find(r => r.id === o.id); } catch (e) { return Okna.mow('Nie udało się odczytać zapisu: ' + e.message); }
  if (!z || !z.G) return Okna.mow(o.imie + ' jeszcze nie grał w KULFONY 2.');
  const b = biezacyKrok(napraw(z.G).G);
  if (!b) return Okna.mow(o.imie + ' jest już CZEMPIONEM – fabuła skończona, nie ma czego naprawiać.');
  if (!b.daj) return Okna.mow(o.imie + ' stoi na: „' + b.tekst + '” Tego kroku nie da się zaliczyć – wyślij mu Kulfona (PREZENT → KULFON).');
  const c = await Okna.wybierz(['TAK, ZALICZ TEN KROK', 'NIE'], { tytul: o.imie + ' teraz: „' + b.tekst + '” Zaliczyć mu ten krok?', klasa: 'szerokie', anuluj: false,
    info: i => i === 0 ? 'Używaj tylko, gdy gra naprawdę go zablokowała. Ostatni zapis ' + o.imie + ' może być sprzed kilku sekund.' : '' });
  if (c !== 0) return;
  await wyslijRodzinie(o, 'postep', { krok: b.nr });
  await Okna.mow('Wysłane. ' + o.imie + ' dostanie to ' + (o.poza ? 'przy wejściu do gry.' : 'za chwilę.'));
}

async function menuPrezentu(o) {
  const opcje = ['5 KULFOKUL', '5 MIKSTUR', '3 SUPERKULE', '500 KD', 'ULECZ JEGO DRUŻYNĘ', 'KULFON…', 'WRÓĆ'];
  const c = await Okna.wybierz(opcje, { tytul: 'Prezent dla: ' + o.imie });
  const g = [['przedmiot', { id: 'kula', n: 5 }], ['przedmiot', { id: 'mikstura', n: 5 }], ['przedmiot', { id: 'superkula', n: 3 }], ['przedmiot', { id: 'kd', n: 500 }], ['leczenie', {}], 'kulfon'][c];
  if (!g) return;
  if (g === 'kulfon') { const w = await wybierzKulfona(); if (!w) return; await wyslijRodzinie(o, 'kulfon', w); }
  else await wyslijRodzinie(o, g[0], g[1]);
  await Okna.mow('Prezent wysłany do: ' + o.imie + '.');
}
// Syn w grze – prezent leci od razu kanałem na żywo; poza grą – czeka w bazie (tabela k2_prezenty, osobna od części 1)
async function wyslijRodzinie(o, kind, payload) {
  if (!o.poza && Online.aktywny && Online.inni.has(o.id)) Online.dajPrezent(o.id, { g: { kind, payload } });
  else if (rodzina) await rodzina.wyslijPrezent(o.id, kind, payload);
  else throw new Error('brak połączenia z bazą');
}

async function wybierzKulfona() {
  const ids = ZLAPALNE;
  // karta = podgląd statystyk i formy ewolucji (np. „Forma 2 z 3”) wybranego Kulfona
  const i = await Okna.wybierz(ids.map(id => GATUNKI[id].nazwa), { tytul: 'Który Kulfon?', kolumny: 2, karta: j => ids[j], klasa: 'kulfon-wybor' });
  if (i < 0) return null;
  const poz = [5, 10, 15, 20, 30, 40, 50, 60, 80, 100];
  const j = await Okna.wybierz(poz.map(p => 'POZIOM ' + p), { tytul: GATUNKI[ids[i]].nazwa + ' – który poziom?', karta: k => stworzKulfona(ids[i], poz[k]), klasa: 'kulfon-wybor' });
  return j < 0 ? null : { id: ids[i], lvl: poz[j] };
}

// ---------------------------------------------------------------- rodzina: obowiązki, prezenty, wydarzenia, czat
let rodzina = null;
const mamObowiazki = () => !!rodzina && !!konto && konto.rola === 'gracz' && Online.tryb === 'gra';
function podlaczRodzine() {
  if (!rodzina) return;
  const wydarzenia = () => rodzina.wydarzenia().then(l => {
    const bylo = { xp2: aktywne('xp2'), rzadkie: aktywne('rzadkie') };
    ustawWydarzenia(l);
    if (aktywne('xp2') && !bylo.xp2) dymekSystemowy('TATA włączył PODWÓJNE PD! (30 minut)');
    if (aktywne('rzadkie') && !bylo.rzadkie) dymekSystemowy('TATA włączył DESZCZ RZADKICH KULFONÓW! (30 minut)');
  }).catch(() => {});
  wydarzenia(); rodzina.nasluchWydarzen(wydarzenia);
  rodzina.nasluchCzatu(m => { dymekSystemowy('💬 ' + m.kto + ': ' + m.tekst); Dzwiek.efekt('klik'); });
  if (!mamObowiazki()) return;
  odbierzRodzine(); rodzina.nasluchuj(() => odbierzRodzine());
  // przypomnienie co 20 minut, jak w części 1 (tylko gdy coś na dziś czeka na zgłoszenie)
  setInterval(async () => {
    if (tryb !== 'gra') return;
    try { const d = await rodzina.obowiazki(), dz = dzienTygodnia(); if (d.lista.some(o => o.days.includes(dz) && !d.dzis.some(l => l.chore_id === o.id))) dymekSystemowy('Pamiętasz o obowiązkach? Klawisz O albo START → OBOWIĄZKI.'); } catch (e) {}
  }, 20 * 60000);
}
let odbieram = false, odbierzZnowu = false;
async function odbierzRodzine() {
  if (!mamObowiazki()) return;
  if (odbieram) { odbierzZnowu = true; return; }
  odbieram = true;
  try {
    const r = await rodzina.odbierz();
    for (const b of r.bonusy) { const linie = nagrodaObowiazku(G, b.bonus, b.nazwa); zadania.push(() => pokazPrezentRodziny({ linie })); }
    if (r.tydzien) { const linie = nagrodaTygodnia(G, r.tydzien.percent); zadania.push(() => pokazPrezentRodziny({ linie })); }
    for (const g of r.prezenty) { const w = prezentRodziny(G, g); if (w) zadania.push(() => pokazPrezentRodziny(w)); }
    if (r.bonusy.length || r.tydzien || r.prezenty.length) zapiszGre(true);
  } catch (e) { zglosBlad(e); }
  finally { odbieram = false; if (odbierzZnowu) { odbierzZnowu = false; odbierzRodzine(); } }
}
async function pokazPrezentRodziny(w) {
  Dzwiek.efekt('wyzej');
  for (const t of w.linie) await Okna.mow(t);
  const k = prowadzacy(G); scena.ustawKulfona(kulfonZaGraczem(G)); if (k && !R.kulfon) R.kulfon = { x: G.x, y: G.y, fx: G.x, fy: G.y, kier: G.kier, idzie: false };
  if (w.teleport && MAPY[w.teleport.mapa]) {   // pole sprawdzamy u syna – ściana, woda albo postać? idzie na najbliższe wolne
    const [tx, ty] = najblizszeWolne(w.teleport.mapa, w.teleport.x, w.teleport.y, G) || [w.teleport.x, w.teleport.y];
    await przenies(w.teleport.mapa, tx, ty, w.teleport.kier);
  }
  if (w.odswiez) port.odswiezMape();   // np. tata zaliczył krok fabuły – otwarte drzwi, obudzona legenda
  if (w.dziki && G.druzyna.some(m => m.pz > 0)) await port.walka({ dziki: w.dziki });
  if (w.walka && G.druzyna.some(m => m.pz > 0)) await port.walka({ trener: w.walka });
  zapiszGre(true);
}

async function ekranObowiazkow() {
  for (;;) {
    let d;
    try { d = await zCzasem(rodzina.obowiazki(), 10000); } catch (e) { return Okna.mow('Brak połączenia z serwerem. Spróbuj za chwilę.'); }
    const dz = dzienTygodnia(), log = id => d.dzis.find(l => l.chore_id === id);
    const opcje = [...d.lista.map(o => o.name + '  ·  ' + stanObowiazku(o, log(o.id), dz) + '  · +' + o.points), 'WRÓĆ'];
    const c = await Okna.wybierz(opcje, { tytul: 'OBOWIĄZKI · tydzień: ' + ((d.tydzien && d.tydzien.percent) || 0) + '% (cel: 80%)', klasa: 'szerokie',
      info: i => i < d.lista.length ? 'Zrobione? Wybierz i potwierdź. TATA zaliczy, a bonus wpadnie do gry.' : 'Za 80% w tygodniu: DUŻA NAGRODA i 5 minut telefonu!' });
    if (c < 0 || c >= d.lista.length) { odbierzRodzine(); return; }
    const o = d.lista[c], l = log(o.id);
    if (!o.days.includes(dz)) await Okna.mow('Dziś ten obowiązek ma wolne!');
    else if (l) await Okna.mow(l.status === 'zgloszone' ? 'Już zgłoszone. Czekamy, aż TATA potwierdzi.' : l.status === 'potwierdzone' ? 'Zaliczone! Bonus już na ciebie czeka.' : 'Tata tego nie zaliczył. Porozmawiaj z nim.');
    else if (await Okna.wybierz(['NIE', 'TAK'], { tytul: 'Na pewno zrobione: „' + o.name + '”?' }) === 1) {   // NIE jest pierwsze – dwa A nie zgłoszą niczego przez przypadek
      try { await rodzina.zglos(o.id); Dzwiek.efekt('wyzej'); await Okna.mow('Zgłoszone! TATA JAREK zobaczy to w panelu.'); } catch (e) { await Okna.mow('Nie udało się zgłosić: ' + e.message); }
    }
  }
}

async function ekranCzatu() {
  const esc = t => String(t).replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));
  let l = [];
  try { l = await zCzasem(rodzina.czat(8), 10000); } catch (e) { return Okna.mow('Brak połączenia z serwerem.'); }
  await Okna.plansza(`<h1>CZAT RODZINY</h1><ul class="czat">${l.length ? l.map(m => `<li${m.ja ? ' class="ja"' : ''}><b>${esc(m.kto)}:</b> ${esc(m.tekst)}</li>`).join('') : '<li>Na czacie jeszcze cisza.</li>'}</ul><p class="mrug">naciśnij A</p>`);
  if (await Okna.wybierz(['NAPISZ WIADOMOŚĆ', 'WRÓĆ'], { tytul: 'CZAT (widzą wszyscy: obie części gry)' }) !== 0) return;
  const t = await Okna.wpisz('Twoja wiadomość:', 200);
  if (t) try { await rodzina.napisz(t); await Okna.mow('Wysłane!'); } catch (e) { await Okna.mow('Nie udało się: ' + e.message); }
}

// ---- tylko tata
async function potwierdzanieObowiazkow() {
  for (;;) {
    const l = await zCzasem(rodzina.doPotwierdzenia(), 10000);
    if (!l.length) return Okna.mow('Nic nie czeka na potwierdzenie.');
    const opcje = [...l.map(x => x.kto + ' · ' + x.co + ' · ' + x.dzien.slice(8, 10) + '.' + x.dzien.slice(5, 7)), ...(l.length > 1 ? ['✔ ZALICZ WSZYSTKIE (' + l.length + ')'] : []), 'WRÓĆ'];
    const c = await Okna.wybierz(opcje, { tytul: 'Do potwierdzenia: ' + l.length, klasa: 'szerokie' });
    if (c < 0 || opcje[c] === 'WRÓĆ') return;
    if (c >= l.length) { for (const x of l) await rodzina.zdecyduj(x.id, 'potwierdzone'); await Okna.mow('Wszystkie zaliczone – bonusy polecą do gry.'); continue; }
    const d = await Okna.wybierz(['✔ ZALICZONE', '✖ NIE', 'WRÓĆ'], { tytul: l[c].kto + ': ' + l[c].co });
    if (d === 0) { await rodzina.zdecyduj(l[c].id, 'potwierdzone'); await Okna.mow('Zaliczone – bonus poleci do gry.'); }
    if (d === 1) { await rodzina.zdecyduj(l[c].id, 'odrzucone'); await Okna.mow('Niezaliczone.'); }
  }
}
async function stanChlopcow() {
  const esc = t => String(t).replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));
  const [gracze, zapisy, tydzien] = await zCzasem(Promise.all([rodzina.gracze(), rodzina.zapisyGraczy(), rodzina.tydzienWszystkich().catch(() => [])]), 10000);
  const wiersze = gracze.map(g => { const z = zapisy.find(r => r.id === g.id), t = tydzien.find(r => r.imie === g.imie);
    return `<li>${esc(opisZapisu(g.imie, z && z.G))}${t ? ' · obowiązki: ' + t.procent + '%' : ''}${Online.inni.has(g.id) ? ' · <b>GRA TERAZ</b>' : ''}</li>`; });
  await Okna.plansza(`<h1>STAN CHŁOPCÓW</h1><ul class="czat">${wiersze.join('')}</ul><p class="mrug">naciśnij A</p>`);
}
async function menuWydarzen() {
  const c = await Okna.wybierz(['2× PD (30 MIN)', 'RZADKIE KULFONY (30 MIN)', 'WYŁĄCZ WSZYSTKO', 'WRÓĆ'], { tytul: 'Wydarzenie dla wszystkich graczy' + (aktywne('xp2') ? ' · teraz: 2× PD' : '') + (aktywne('rzadkie') ? ' · teraz: RZADKIE' : '') });
  if (c === 0) await rodzina.ustawWydarzenie('xp2', 30);
  else if (c === 1) await rodzina.ustawWydarzenie('rzadkie', 30);
  else if (c === 2) { await rodzina.ustawWydarzenie('xp2', 0); await rodzina.ustawWydarzenie('rzadkie', 0); }
  else return;
  ustawWydarzenia(await rodzina.wydarzenia());
  await Okna.mow(c === 0 ? 'PODWÓJNE DOŚWIADCZENIE przez 30 minut!' : c === 1 ? 'DESZCZ RZADKICH KULFONÓW przez 30 minut!' : 'Wydarzenia wyłączone.');
}

async function idzDo(o) {
  for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1], [0, 0]]) {
    const x = o.x + dx, y = o.y + dy;
    if ((dx === 0 && dy === 0) || moznaWejsc(o.mapa, x, y, G)) { await przenies(o.mapa, x, y, 'down'); return; }
  }
}

// Tata w podglądzie: kamera jedzie za wybranym graczem, także na inne mapy
function sledzKamera() {
  const o = Online.inni.get(Online.sledzony); if (!o || !o.mapa) return;
  if (o.mapa !== G.mapa) { G.mapa = o.mapa; G.x = o.x; G.y = o.y; wczytajMape(); }
  R.fx = o.fx; R.fy = o.fy; G.x = o.x; G.y = o.y;
}

async function odbierzPrezent(p, od) {
  {
    if (p.g) { const w = prezentRodziny(G, p.g); if (w) await pokazPrezentRodziny(w); return; }   // prezent w formacie z części 1 (walka, przywołanie…)
    const opis = przyjmijPrezent(G, p); if (!opis) return;
    Dzwiek.efekt('wyzej'); zapiszGre(true);
    const k = prowadzacy(G); scena.ustawKulfona(kulfonZaGraczem(G)); if (k && !R.kulfon) R.kulfon = { x: G.x, y: G.y, fx: G.x, fy: G.y, kier: G.kier, idzie: false };
    await Okna.mow(od + ' przysyła ci prezent: ' + opis + '!');
  }
}

async function intro() {
  await Okna.mow('Wielka burza przeszła nad krainą. Rano wszystko lśniło od deszczu…');
  await Okna.mow('…a w KULFONOWIE zaczynała się nowa przygoda.');
  if (matchMedia('(pointer: coarse)').matches) await Okna.mow('Sterowanie: KÓŁKO – chodzenie we wszystkie strony, A – rozmowa, B – wstecz, START – menu.');
  else await Okna.mow('Sterowanie: STRZAŁKI albo trzymana MYSZKA – chodzenie, SPACJA – rozmowa, ENTER – menu. Wszystkie klawisze: ENTER → POMOC.');
}

function podajImie() {
  return new Promise(res => {
    const f = $('imie-forma'), i = $('imie'); f.hidden = false; i.value = ''; i.focus();
    const koniec = v => { f.hidden = true; f.onsubmit = null; $('imie-anuluj').onclick = null; res(v); };
    f.onsubmit = e => { e.preventDefault(); const v = i.value.trim().toUpperCase().replace(/[^A-ZĄĆĘŁŃÓŚŹŻ0-9 ]/g, '').slice(0, 10); if (v) koniec(v); };
    $('imie-anuluj').onclick = () => koniec(null);
    document.querySelectorAll('[data-imie]').forEach(b => b.onclick = () => { i.value = b.dataset.imie; });
  });
}
function wczytajPlik() {
  return new Promise(res => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => { const f = inp.files[0]; if (!f) return res(null); f.text().then(res, () => res(null)); };
    inp.click(); setTimeout(() => res(null), 120000);
  });
}

// ---------------------------------------------------------------- pętla gry
let ostatnio = performance.now(), licznikFps = 0;
function petla(teraz) {
  const dt = Math.min(0.05, (teraz - ostatnio) / 1000); ostatnio = teraz;
  try {
    if (Sterowanie.wez('cisza')) Dzwiek.przelacz();
    if (Sterowanie.wez('fps')) { fpsWidoczny = !fpsWidoczny; mag.setItem('kulfony2_fps', fpsWidoczny ? '1' : '0'); }
    Okna.obsluzKlawisze();
    if (tryb === 'gra' && G) {
      aktualizujGre(dt); Online.aktualizuj(dt);
      scena.ustawPostacie(stanDoRysowania()); if (Online.aktywny) scena.ustawInnych(Online.doRysowania(G));
    }
    else scena.ustawPostacie({ gracz: { fx: 9, fy: 9, kier: 'down', widoczny: false } });
    scena.klatka(dt, true); Dzwiek.deszcz(tryb === 'gra' && scena.tryb !== 'walka' ? scena.pogoda.stan().deszcz : 0);
    if ((licznikFps += dt) > 1) { licznikFps = 0; pokazFps(); pasekOnline(); }
  } catch (e) { zglosBlad(e); }
  requestAnimationFrame(petla);
}

// ---------------------------------------------------------------- drużyna i walka 2 na 2
async function zaprosDoDruzyny(o) {
  if (Online.partner) return Okna.mow('Masz już drużynę. Najpierw ją opuść.');
  dymekSystemowy('Czekam, aż ' + o.imie + ' odpowie…');
  let tak = false;
  try { tak = await Online.zapytaj(o.id, 'druzyna', { imie: G.imie }, 45000); } catch (e) { tak = false; }
  if (tak === true) { Online.partner = o.id; Online.emotka('🤝'); Dzwiek.efekt('wyzej'); await Okna.mow('Drużyna z ' + o.imie + '! Gdy ' + o.imie + ' jest blisko, walczycie razem 2 na 2 – z trenerami i z dzikimi Kulfonami w trawie.'); }
  else await Okna.mow(o.imie + ' nie dołączył do drużyny.');
}

// Wymiana Kulfonów: ja proponuję swojego, brat wybiera, którego da w zamian.
const opisK = m => m.nazwa + ' Lv ' + m.lvl + (trzyma(m) ? ' (trzyma: ' + trzyma(m).nazwa + ')' : '');   // przedmiot idzie na wymianę razem z Kulfonem
const tenSam = (a, b) => a && b && a.id === b.id && a.lvl === b.lvl && a.pd === b.pd && (a.przedmiot || '') === (b.przedmiot || '');   // przedmiot też – inaczej dałoby się go podwoić, zabierając go w trakcie wymiany
async function wymiana(o) {
  if (G.druzyna.length < 2) return Okna.mow('Musisz mieć co najmniej 2 Kulfony, żeby jednego wymienić.');
  const i = await Okna.druzyna(G, 'cel', 'Którego Kulfona dajesz?');
  if (i < 0) return;
  const moj = G.druzyna[i];
  dymekSystemowy('Czekam, co odpowie ' + o.imie + '…');
  let odp = null;
  try { odp = await Online.zapytaj(o.id, 'wymiana', { imie: G.imie, kulfon: moj }, 60000); } catch (e) { odp = null; }
  const jego = odp && naprawKulfona(odp.kulfon);
  if (!jego) return Okna.mow(o.imie + ' nie chce się wymienić.');
  const j = G.druzyna.findIndex(m => tenSam(m, moj));
  if (j < 0) return Okna.mow('Coś się zmieniło w drużynie – wymiana przerwana.');
  // Potwierdzenie w obie strony (2.15.2): oddajemy Kulfona dopiero, gdy brat potwierdzi, że też wymienił.
  // Wcześniej przy bardzo wolnym internecie jeden dostawał Kulfona, a drugi go zatrzymywał (kopia).
  let ok = false;
  try { ok = await Online.zapytaj(o.id, 'wymianaOk', { id: odp.id }, 20000); } catch (e) { ok = false; }
  if (ok !== true) return Okna.mow('Wymiana nie doszła do skutku (słabe połączenie z ' + o.imie + '). Nikt nic nie stracił.');
  const j2 = G.druzyna.findIndex(m => tenSam(m, moj)); if (j2 >= 0) G.druzyna[j2] = jego; else G.druzyna[j] = jego;
  G.widziane[jego.id] = 1; G.zlapane[jego.id] = 1;
  scena.ustawKulfona(kulfonZaGraczem(G)); zapiszGre(true); Dzwiek.graj('leczenie');
  await Okna.mow('Wymiana! ' + opisK(moj) + ' idzie do ' + o.imie + ', a ty dostajesz ' + opisK(jego) + '!');
}
const wymianyCzekaja = new Map();

// Pytania od innych graczy i zdarzenia walki 2 na 2 (podłączane po wejściu do gry online)
const lustro = { kolejka: [], budzik: null };
function doLustra(ev) { lustro.kolejka.push(ev); const b = lustro.budzik; lustro.budzik = null; if (b) b(); }
function podlaczDruzyne() {
  Online.obslugi.druzyna = (d, od) => new Promise(res => {
    if (Online.partner && Online.partner !== od) return res(false);
    zadania.push(async () => {
      const c = await Okna.wybierz(['TAK', 'NIE'], { tytul: d.imie + ' zaprasza cię do drużyny! Będziecie razem walczyć 2 na 2 – z trenerami i z dzikimi Kulfonami.', anuluj: false });
      if (c === 0) { Online.partner = od; Online.emotka('🤝'); }
      res(c === 0);
    });
  });
  Online.obslugi.wymiana = (d, od) => new Promise(res => {
    const jego = naprawKulfona(d.kulfon); if (!jego) return res(null);
    zadania.push(async () => {
      if (G.druzyna.length < 2) { await Okna.mow(d.imie + ' chce się wymienić Kulfonami, ale masz tylko jednego.'); return res(null); }
      const c = await Okna.wybierz(['WYBIERZ, KOGO DASZ', 'NIE, DZIĘKI'], { tytul: d.imie + ' proponuje wymianę: ' + opisK(jego) + '. Dajesz kogoś w zamian?', anuluj: false });
      if (c !== 0) return res(null);
      const i = await Okna.druzyna(G, 'cel', 'Kogo dajesz za ' + opisK(jego) + '?');
      if (i < 0) return res(null);
      const id = 'w' + Date.now(), moj = G.druzyna[i];
      wymianyCzekaja.set(id, { moj, jego, od: d.imie });
      setTimeout(() => wymianyCzekaja.delete(id), 120000);   // dłużej niż czeka brat (60 s + 20 s) – i tak decyduje potwierdzenie
      res({ id, kulfon: moj });
      dymekSystemowy('Czekam na potwierdzenie wymiany…');
    });
  });
  // Brat potwierdza wymianę: wymieniamy od razu (bez czekania w kolejce okien) i odpowiadamy true.
  // Tylko po naszym true brat odda swojego Kulfona – nikt nie zostanie z kopią.
  Online.obslugi.wymianaOk = async d => {
    const w = wymianyCzekaja.get(d && d.id); if (!w) return false;
    if (zajety) return false;
    const j = G.druzyna.findIndex(m => tenSam(m, w.moj)); if (j < 0) return false;
    wymianyCzekaja.delete(d.id);
    G.druzyna[j] = w.jego; G.widziane[w.jego.id] = 1; G.zlapane[w.jego.id] = 1;
    scena.ustawKulfona(kulfonZaGraczem(G)); zapiszGre(true);
    zadania.push(async () => { Dzwiek.graj('leczenie'); await Okna.mow('Wymiana! ' + opisK(w.moj) + ' idzie do ' + w.od + ', a ty dostajesz ' + opisK(w.jego) + '!'); });
    return true;
  };
  Online.na.druzynaKoniec = (d, od) => { if (Online.partner === od) { Online.partner = null; dymekSystemowy('Drużyna rozwiązana.'); } };
  Online.obslugi.w2start = async (d, od) => {
    if (tryb !== 'gra' || zajety || Okna.otwarte() || Online.partner !== od || Online.tryb === 'podglad' || !G.druzyna.some(m => m.pz > 0)) return { nie: 1 };
    lustro.kolejka = []; skrypt(() => lustroWalki(od, d.dziki ? 'dziki' : 'trener'));
    return { imie: G.imie, druzyna: G.druzyna, plecak: G.plecak, kd: G.kd };
  };
  // POJEDYNEK (2.17): brat wyzywa – pytamy, a po TAK od razu wchodzimy w „lustro” walki
  Online.obslugi.pojedynek = (d, od) => new Promise(res => {
    if (tryb !== 'gra' || Online.tryb === 'podglad' || !G.druzyna.length) return res({ zajety: 1 });
    zadania.push(async () => {
      const c = await Okna.wybierz(['TAK, WALCZĘ!', 'NIE'], { tytul: d.imie + ' wyzywa cię na POJEDYNEK 1 na 1! To sparing – nikt nic nie traci.', anuluj: false });
      if (c !== 0) return res(null);
      lustro.kolejka = []; skrypt(() => lustroWalki(od, 'pojedynek'));
      res({ druzyna: G.druzyna });
    });
  });
  Online.obslugi.w2akcja = d => new Promise(res => doLustra({ typ: 'akcja', dane: d, res }));
  Online.obslugi.w2zmiana = d => new Promise(res => doLustra({ typ: 'zmiana', dane: d, res }));
  Online.obslugi.w2nauka = d => new Promise(res => doLustra({ typ: 'nauka', dane: d, res }));
  Online.na.w2z = d => doLustra(d);
  Online.na.w2koniec = d => doLustra({ ...d, typ: 'koniec' });
  Online.poOdejsciu = k => { if (lustro.od && lustro.od === k) doLustra({ typ: 'zerwane' }); };
}

// Gospodarz: czy brat jest w drużynie, na tej samej mapie, blisko i wolny?
async function sprobujDruzyne(opt) {
  const uid = Online.partner, o = uid && Online.inni.get(uid);
  if (!o || o.mapa !== G.mapa || Math.abs(o.x - G.x) + Math.abs(o.y - G.y) > 10) return null;
  try {
    const d = await Online.zapytaj(uid, 'w2start', opt.trener ? { trener: opt.trener.imie } : { dziki: 1 }, 4000);
    if (!d || d.nie) return null;
    const druzyna = (d.druzyna || []).map(naprawKulfona).filter(Boolean);
    if (!druzyna.some(m => m.pz > 0)) return null;
    const plecak = {}; for (const k of Object.keys(PRZEDMIOTY)) plecak[k] = Math.max(0, Math.min(999, Math.floor(+(d.plecak || {})[k]) || 0));   // pełna lista – nie tylko to, co ma gospodarz (2.15.2)
    return { uid, G: { imie: o.imie, druzyna, plecak, kd: Math.max(0, d.kd | 0), widziane: {}, zlapane: {} } };
  } catch (e) { return null; }
}

// Gospodarz liczy walkę 2 na 2; każdy tekst i animację wysyła też partnerowi
async function walkaDruzyny(opt, P) {
  let Wref = null;
  const wyslij = (typ, x) => Online.wyslijDo(P.uid, 'w2z', { typ, ...x, sl: Wref ? migawkaSlotow(Wref) : null });
  const portL = {
    ...port,
    mow: t => { wyslij('mow', { t }); return port.mow(t); },
    anim: (a, d = {}) => {
      if (a === 'start') { Wref = d; d.arena = arenaDla(G); }
      const x = a === 'start' ? { dwa: true, arena: d.arena } : { strona: d.strona, cel: d.cel, ruch: d.ruch, chybil: d.chybil, typ: d.typ, moc: d.moc, e: d.e, kryt: d.kryt, w_gore: d.w_gore, doId: d.doId, m: migawka(d.m), potrzasniecia: d.potrzasniecia, zlapany: d.zlapany };
      wyslij('anim', { a, d: x });
      return port.anim(a, d);
    }
  };
  const ruchOk = (a, m) => a && ((a.t === 'ruch' && Number.isInteger(a.i) && a.i >= -1 && a.i < m.ruchy.length) || a.t === 'zmiana' || a.t === 'leczenie' || a.t === 'ozyw'
    || (opt.dzicy && (a.t === 'ucieczka' || (a.t === 'kula' && PRZEDMIOTY[a.id] && PRZEDMIOTY[a.id].lapie)))) ? a : null;
  const A = { G, imie: G.imie,
    akcja: async (W, s) => { const a = await menuWalki2(G, W.sloty[s], celeDla(W, s), port, G.imie, W.dzicy); if (W.sloty.p2) dymekSystemowy('Czekam na wybór: ' + P.G.imie + '…'); return a; },
    zmiana: async () => port.druzyna(G, 'musisz') };
  const B = { G: P.G, imie: P.G.imie,
    akcja: async (W, s) => { try { return ruchOk(await Online.zapytaj(P.uid, 'w2akcja', { ja: W.idx[s], druzyna: P.G.druzyna, cele: celeDla(W, s), dzicy: !!W.dzicy }, 120000), W.sloty[s]) || automat(W, s); } catch (e) { return automat(W, s); } },
    zmiana: async () => { try { return await Online.zapytaj(P.uid, 'w2zmiana', { druzyna: P.G.druzyna }, 120000); } catch (e) { return -1; } },
    nauka: async (m, id) => {
      if (m.ruchy.length < 4) { m.ruchy.push({ id, pp: RUCHY[id].pp }); return portL.mow(m.nazwa + ' uczy się ruchu ' + RUCHY[id].nazwa + '!'); }
      try {
        const r = await Online.zapytaj(P.uid, 'w2nauka', { nazwa: m.nazwa, ruchy: m.ruchy, id }, 120000);
        if (Array.isArray(r) && r.length && r.length <= 4 && r.every(x => x && RUCHY[x.id])) m.ruchy = r.map(x => ({ id: x.id, pp: Math.min(RUCHY[x.id].pp, Math.max(0, x.pp | 0)) }));
      } catch (e) {}
    } };
  let wynik = 'przegrana';
  try { wynik = await walka2({ gracze: [A, B], trener: opt.trener, dzicy: opt.dzicy, morze: opt.morze }, portL); }
  finally {
    const g = P.G;
    // skrzynka: tylko Kulfony złapane przez brata w tej walce (gdy miał pełną drużynę)
    Online.wyslijDo(P.uid, 'w2koniec', { wynik, druzyna: g.druzyna, skrzynka: g.skrzynka || [], plecak: g.plecak, kd: g.kd, widziane: g.widziane, flagi: wynik === 'wygrana' ? (opt.flagi || []) : [], przyjazny: !!(opt.trener && opt.trener.przyjazny),
      teksty: wynik === 'wygrana' ? (opt.teksty || []) : [], kasuj: wynik === 'wygrana' ? [] : (opt.kasuj || []) });
  }
  return wynik;
}

// POJEDYNEK (2.17): ja (gospodarz, strona p) kontra brat (strona e). Walczą kopie drużyn – po walce nic się nie zmienia.
async function wyzwijNaPojedynek(o) {
  if (!G.druzyna.length) return Okna.mow('Nie masz Kulfonów do pojedynku.');
  dymekSystemowy('Czekam, czy ' + o.imie + ' przyjmie wyzwanie…');
  let odp = null;
  try { odp = await Online.zapytaj(o.id, 'pojedynek', { imie: G.imie }, 60000); } catch (e) { odp = null; }
  const jego = odp && Array.isArray(odp.druzyna) ? odp.druzyna.map(naprawKulfona).filter(Boolean).slice(0, 6) : [];
  if (!jego.length) return Okna.mow(o.imie + (odp && odp.zajety ? ' jest teraz zajęty. Spróbuj za chwilę.' : ' nie przyjął wyzwania.'));
  const Gm = { imie: G.imie, druzyna: kopiaDruzyny(G.druzyna), widziane: G.widziane };
  const Gb = { imie: o.imie, druzyna: kopiaDruzyny(jego), widziane: {} };
  let Wref = null;
  const wyslijB = (typ, x) => Online.wyslijDo(o.id, 'w2z', { typ, ...x, sl: Wref ? { p: migawka(Wref.sloty.p), e: migawka(Wref.sloty.e) } : null });
  const portL = { ...port,
    mow: t => { wyslijB('mow', { t }); return port.mow(t); },
    anim: (a, d = {}) => {
      if (a === 'start') { Wref = d; d.arena = arenaDla(G); }
      wyslijB('anim', { a, d: a === 'start' ? { arena: d.arena } : { strona: d.strona, cel: d.cel, ruch: d.ruch, chybil: d.chybil, typ: d.typ, e: d.e, w_gore: d.w_gore, moc: d.moc, kryt: d.kryt, m: migawka(d.m) } });
      return port.anim(a, d);
    } };
  const akcjaOk = (a, m) => a && ((a.t === 'ruch' && Number.isInteger(a.i) && a.i >= -1 && a.i < m.ruchy.length) || (a.t === 'zmiana' && Number.isInteger(a.i)) || a.t === 'poddaj') ? a : null;
  const A = { G: Gm, imie: G.imie,
    akcja: async W => { const a = await menuPojedynku(Gm, W.sloty.p, W.sloty.e, port, G.imie); if (a.t !== 'poddaj') dymekSystemowy('Czekam na wybór: ' + o.imie + '…'); return a; },
    zmiana: async () => port.druzyna(Gm, 'musisz') };
  const B = { G: Gb, imie: o.imie,
    akcja: async (W, s) => { try { return akcjaOk(await Online.zapytaj(o.id, 'w2akcja', { pojedynek: true, ja: W.idx.e, druzyna: Gb.druzyna, wrog: { id: W.sloty.p.id } }, 120000), W.sloty.e) || automat(W, s); } catch (e) { return automat(W, s); } },
    zmiana: async () => { try { return await Online.zapytaj(o.id, 'w2zmiana', { druzyna: Gb.druzyna }, 120000); } catch (e) { return -1; } } };
  Dzwiek.graj('trener'); await blysk(); await zaslona(true, 200);
  const wynikP = pojedynek({ gracze: [A, B] }, portL).finally(() => Online.wyslijDo(o.id, 'w2koniec', { pojedynek: true }));
  await new Promise(r => setTimeout(r, 30));
  await zaslona(false, 200);
  try { await wynikP; } catch (e) { zglosBlad(e); }
  await zaslona(true, 250);
  grajMape(); scena.ustawKulfona(kulfonZaGraczem(G));
  await zaslona(false, 250);
}

// Finał bez brata: gracz + sojusznik sterowany przez komputer (MŁODY JAREK z PUSZKIEM)
function walkaZSojusznikiem(opt) {
  const A = { G, imie: G.imie, akcja: (W, s) => menuWalki2(G, W.sloty[s], celeDla(W, s), port, G.imie), zmiana: async () => port.druzyna(G, 'musisz') };
  return walka2({ gracze: [A, graczKomputer(opt.sojusznik)], trener: opt.trener }, port);
}

// Partner: ogląda walkę 2 na 2 „w lustrze” i wybiera ruchy swojego Kulfona
const ZAMIANA2 = { p: 'p2', p2: 'p', e: 'e', e2: 'e2' };   // walka 2 na 2: u partnera jego Kulfon stoi z przodu
const ZAMIANA1 = { p: 'e', e: 'p' };                      // pojedynek (2.17): u brata jego Kulfon stoi po naszej stronie
// tryb: 'trener' | 'dziki' (walka 2 na 2 drużyny) | 'pojedynek' (1 na 1 między braćmi)
async function lustroWalki(od, tryb = 'trener') {
  const poj = tryb === 'pojedynek', ZAMIANA = poj ? ZAMIANA1 : ZAMIANA2;
  const zamienSloty = sl => { const o = {}; for (const k in sl) if (ZAMIANA[k]) o[ZAMIANA[k]] = sl[k]; return o; };
  lustro.od = od;   // gdy gospodarz wyjdzie z gry, Online.odszedl() budzi nas od razu (2.15.2), a nie po 3 minutach
  Dzwiek.graj(tryb === 'dziki' ? 'walka' : 'trener'); await blysk(); await zaslona(true, 200);
  const W = { dwa: !poj, sloty: {}, kto: s => W.sloty[s] };
  let koniec = null, ciemno = true;
  const odslon = async () => { if (ciemno) { ciemno = false; await zaslona(false, 200); } };
  try {
    for (;;) {
      const ev = lustro.kolejka.length ? lustro.kolejka.shift()
        : await Promise.race([new Promise(r => { lustro.budzik = () => r(lustro.kolejka.shift()); }), new Promise(r => setTimeout(() => r(null), 180000))]);
      if (!ev || ev.typ === 'zerwane') break;   // gospodarz zniknął
      if (ev.sl) W.sloty = zamienSloty(ev.sl);
      if (ev.typ === 'mow') await Okna.mow(ev.t, { auto: 1100 });
      else if (ev.typ === 'anim') {
        const d = { ...ev.d }; if (d.strona) d.strona = ZAMIANA[d.strona]; if (d.cel) d.cel = ZAMIANA[d.cel];
        if (ev.a === 'start') { W.arena = sprawdzArene(d.arena); await port.anim('start', W); await odslon(); continue; }
        if (ev.a === 'koniec') continue;
        await port.anim(ev.a, d);
      }
      else if (ev.typ === 'akcja' && ev.dane.pojedynek) { await odslon(); ev.res(await menuPojedynku({ druzyna: ev.dane.druzyna }, ev.dane.druzyna[ev.dane.ja], ev.dane.wrog, port, G.imie)); }
      else if (ev.typ === 'akcja') { await odslon(); ev.res(await menuWalki2({ druzyna: ev.dane.druzyna, plecak: G.plecak, kd: G.kd }, ev.dane.druzyna[ev.dane.ja], ev.dane.cele, port, G.imie, !!ev.dane.dzicy)); }
      else if (ev.typ === 'zmiana') ev.res(await Okna.druzyna({ druzyna: ev.dane.druzyna }, 'musisz'));
      else if (ev.typ === 'nauka') { const m = { nazwa: ev.dane.nazwa, ruchy: ev.dane.ruchy }; await nauczRuchu(m, ev.dane.id, port); ev.res(m.ruchy); }
      else if (ev.typ === 'koniec') { koniec = ev; break; }
    }
  } finally {
    lustro.od = null;
    await port.anim('koniec', W);
    if (!ciemno) await zaslona(true, 250);
  }
  if (koniec && !koniec.pojedynek) {   // pojedynek to sparing – stan gry się nie zmienia
    const dr = (koniec.druzyna || []).map(naprawKulfona).filter(Boolean);
    if (dr.length) G.druzyna = dr;
    for (const m of (Array.isArray(koniec.skrzynka) ? koniec.skrzynka.slice(0, 2) : []).map(naprawKulfona).filter(Boolean)) { G.skrzynka.push(m); G.zlapane[m.id] = 1; }   // złapany przy pełnej drużynie (2.17)
    for (const k of Object.keys(PRZEDMIOTY)) if (k in G.plecak || (koniec.plecak || {})[k]) G.plecak[k] = Math.max(0, Math.min(999, Math.floor(+(koniec.plecak || {})[k]) || 0));
    G.kd = Math.max(0, Math.min(999999, koniec.kd | 0));
    for (const id of Object.keys(koniec.widziane || {})) if (GATUNKI[id]) G.widziane[id] = 1;
    for (const id of G.druzyna.map(m => m.id)) { G.widziane[id] = 1; G.zlapane[id] = 1; }
    for (const f of koniec.flagi || []) if (typeof f === 'string' && f.length < 40) G.flagi[f] = 1;
    if (koniec.wynik === 'przegrana' && !koniec.przyjazny) { G.mapa = G.leczenie.mapa; G.x = G.leczenie.x; G.y = G.leczenie.y; G.kier = 'down'; wczytajMape(); }
  }
  grajMape();
  const k = prowadzacy(G); scena.ustawKulfona(kulfonZaGraczem(G)); if (k && !R.kulfon) R.kulfon = { x: G.x, y: G.y, fx: G.x, fy: G.y, kier: G.kier, idzie: false };
  zapiszGre(true);
  await zaslona(false, 250);
  if (!koniec) await Okna.mow('Połączenie z bratem się urwało – walka przerwana.');
  else if (koniec.pojedynek) return;
  else if (koniec.wynik === 'wygrana') await Okna.mow('Wygraliście razem!');
  if (koniec) { if (koniec.wynik === 'wygrana') port.odswiezMape(); await poWalcePomocnika(G, port, koniec); zapiszGre(true); }   // fabuła i finał Ligi także u pomocnika
}

function pasekOnline() {
  const p = $('online-pasek');
  p.hidden = !(tryb === 'gra' && konto) || scena.tryb === 'walka';
  if (p.hidden) return;
  const n = Online.inni.size;
  p.classList.toggle('tata', Online.jaTata());
  const partner = Online.partner && Online.inni.get(Online.partner);
  p.textContent = (Online.aktywny ? '● ONLINE' : '○ BEZ POŁĄCZENIA') + (n ? ' · w grze: ' + Online.lista().map(o => o.imie).join(', ') : ' · sam') + (partner ? ' · DRUŻYNA z ' + partner.imie : '')
    + (Online.jaTata() ? (Online.tryb === 'podglad' ? ' · PODGLĄD' : '') + (Online.bog ? ' · BÓG' : '') + (Online.ukryty ? ' · NIEWIDZIALNY' : '') + ' · P panel' : '');
}

// ---------------------------------------------------------------- start
let planszaEkranu = false;   // instrukcja dla iPhone'a jest już na ekranie
Sterowanie.podlacz(); Sterowanie.podlaczMysz($('ekran')); Sterowanie.podlaczGalke($('galka'));
PelnyEkran.podlacz($('pelny-ekran'), () => { if (!planszaEkranu) { planszaEkranu = true; pelnyEkran().finally(() => { planszaEkranu = false; }); } });
$('ekran').addEventListener('wheel', e => { e.preventDefault(); scena.przybliz(e.deltaY); }, { passive: false });
$('wersja').textContent = 'wersja ' + WERSJA;
requestAnimationFrame(petla);
$('ladowanie').hidden = true;
ekranTytulowy();

// Dla testów automatycznych (Playwright) i dla taty przy szukaniu błędów (konsola przeglądarki).
// 2.15.2: pełne narzędzia (podgląd i zmiana stanu gry, teleport, dodawanie Kulfonów) tylko na komputerze
// testowym (localhost), w trybie ?siec=lokalna albo po zalogowaniu TATY. Na zwykłej stronie u chłopców
// w konsoli (F12) jest tylko numer wersji. To utrudnienie dla ciekawskich, a nie zabezpieczenie bankowe:
// zapis bez internetu i tak leży w pamięci przeglądarki.
const NARZEDZIA = {
  get G() { return G; }, get zajety() { return zajety; }, get idzie() { return R.idzie; }, get tryb() { return tryb; }, get scena() { return scena.tryb; }, get okna() { return Okna.otwarte(); }, info: () => scena.info(), wersja: WERSJA,
  ustawLosowanie, MAPY, GATUNKI, scena3d: scena,   // scena3d – tylko do testów animacji
  teleport(mapa, x, y) { G.mapa = mapa; G.x = x; G.y = y; wczytajMape(); },
  wylecz() { wyleczDruzyne(G); }, dom: DOM, Online, ukryteNpc,
  dodajKulfona(id, lvl) { przyjmijPrezent(G, { co: 'kulfon', id, lvl }); G.flagi.starter = 1; const k = prowadzacy(G); scena.ustawKulfona(kulfonZaGraczem(G)); }
};
const testowy = SIEC_LOKALNA || ['localhost', '127.0.0.1', ''].includes(location.hostname);
function udostepnijNarzedzia() { window.KULFONY2 = NARZEDZIA; }
window.KULFONY2 = testowy ? NARZEDZIA : { wersja: WERSJA };
