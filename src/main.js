// =====================================================================
// KULFONY 2 – główny plik. Skleja logikę (src/logika), grafikę (src/grafika)
// i okna (src/ui). Tu jest pętla gry: co klatkę czytamy klawisze,
// przesuwamy gracza i każemy scenie narysować obraz.
// =====================================================================
import { MAPY, DOM, STROJE, WYGLAD } from './dane/mapy.js';
import { GATUNKI, PRZEDMIOTY } from './dane/kulfony.js';
import { ETAP } from './logika/fabula-dane.js';
import { walka } from './logika/walka.js';
import { nowyStan, zapisz, wczytaj, listaZapisow, doPliku, zPliku } from './logika/stan.js';
import { ukryteNpc, KIER, kafel, moznaWejsc, przejscie, npcWidoczny, coPrzedGraczem, trenerWidzi, losujSpotkanie, prowadzacy } from './logika/swiat.js';
import { rozmowa, walkaZTrenerem, otworzSkrzynie, tabliczka, wyleczDruzyne } from './logika/fabula.js';
import { ustawLosowanie, wylecz } from './logika/kulfon.js';
import { Online, przyjmijPrezent } from './online.js';
import { kontoSupabase, kontoLokalne } from './siec/konto.js';
import { napraw } from './logika/stan.js';
import { stworzScene, JAKOSCI } from './grafika/scena.js';
import { Sterowanie } from './ui/sterowanie.js';
import * as Okna from './ui/okna.js';
import { Dzwiek } from './dzwiek.js';

export const WERSJA = '2.1.0';   // KULFONY 2, etap 2: gra online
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
try { const j = mag.getItem('kulfony2_jakosc'); if (JAKOSCI[j]) scena.ustawJakosc(j, true); } catch (e) {}
let fpsWidoczny = mag.getItem('kulfony2_fps') !== '0';

function dymekSystemowy(t) { const d = $('komunikat'); d.textContent = t; d.hidden = false; clearTimeout(d._t); d._t = setTimeout(() => d.hidden = true, 6000); }
function pokazFps() { const i = scena.info(); $('fps').hidden = !fpsWidoczny; $('fps').textContent = i.fps + ' FPS · ' + JAKOSCI[i.jakosc].opis; }

// ---------------------------------------------------------------- mapa
function wczytajMape() {
  const m = MAPY[G.mapa];
  for (const n of m.npc) delete n.kierTeraz;
  scena.ustawMape(G.mapa, m.npc);
  R.fx = G.x; R.fy = G.y; R.idzie = false;
  const k = prowadzacy(G);
  R.kulfon = k ? { x: G.x, y: G.y, fx: G.x, fy: G.y, kier: G.kier, idzie: false } : null;
  scena.ustawKulfona(k ? k.id : null); scena.skokKamery(G.x, G.y);
  $('nazwa-mapy').textContent = m.nazwa; $('nazwa-mapy').classList.remove('pokaz'); void $('nazwa-mapy').offsetWidth; $('nazwa-mapy').classList.add('pokaz');
  Dzwiek.graj(m.muzyka);
  Online.nowaMapa();
}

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
    try { await konto.zapisz(G); if (bladChmury) dymekSystemowy('Zapis w chmurze znowu działa.'); bladChmury = false; }
    catch (e) { zglosBlad(e); if (!bladChmury) dymekSystemowy('Nie udało się zapisać w chmurze – zapis jest na tym komputerze, spróbuję znowu.'); bladChmury = true; }
  }, 1500);
  if (!cicho) dymekSystemowy('Gra zapisana.');
}
addEventListener('visibilitychange', () => { if (document.hidden && tryb === 'gra') zapiszGre(true); });
addEventListener('pagehide', () => { if (tryb === 'gra') zapiszGre(true); });

// ---------------------------------------------------------------- port (most między logiką a ekranem)
const port = {
  mow: Okna.mow,
  wybierz: (opcje, o = {}) => Okna.wybierz(opcje, scena.tryb === 'walka' ? { ...o, klasa: (o.klasa || '') + ' w-walce' } : o),
  druzyna: (G, tryb) => Okna.druzyna(G, tryb),
  plecak: Okna.plecak,
  async anim(typ, d = {}) {
    if (typ === 'start') { Okna.HUD.pokaz(d); Okna.HUD.ukryjStrone('p', true); Okna.HUD.ukryjStrone('e', !d.dziki); }
    if (typ === 'wyslij') { Dzwiek.efekt('kula'); await scena.polecenie(typ, d); Okna.HUD.ukryjStrone(d.strona, false); Okna.HUD.odswiez(true); return; }
    if (typ === 'powrot') Okna.HUD.ukryjStrone(d.strona, true);
    if (typ === 'trafienie') Dzwiek.efekt('cios');
    if (typ === 'atak') Dzwiek.efekt('klik');
    if (typ === 'pz') return Okna.HUD.animujPZ(d.strona);
    if (typ === 'poziom') { Dzwiek.efekt('wyzej'); Okna.HUD.odswiez(true); return; }
    if (typ === 'wygrana') { Dzwiek.graj('wygrana'); return; }
    if (typ === 'kula') Dzwiek.efekt('kula');
    if (typ === 'mdleje') { await scena.polecenie(typ, d); Okna.HUD.ukryjStrone(d.strona, true); return; }
    if (typ === 'ewolucja') { Okna.HUD.ukryj(); Dzwiek.graj('leczenie'); }
    if (typ === 'koniec') Okna.HUD.ukryj();
    if (typ === 'nowyKulfon') { const k = prowadzacy(G); if (k && !R.kulfon) { R.kulfon = { x: G.x, y: G.y, fx: G.x, fy: G.y, kier: G.kier, idzie: false }; } scena.ustawKulfona(k ? k.id : null); return; }
    return scena.polecenie(typ, d);
  },
  async walka(opt) {
    Dzwiek.graj(opt.trener ? 'trener' : 'walka');
    await blysk();
    await zaslona(true, 200);
    const wynikP = walka(G, opt, port);
    await new Promise(r => setTimeout(r, 30));
    await zaslona(false, 200);
    let wynik = await wynikP;
    await zaslona(true, 250);
    const doDomu = wynik === 'przegrana' && !(opt.trener && opt.trener.przyjazny);
    if (doDomu) { G.mapa = G.leczenie.mapa; G.x = G.leczenie.x; G.y = G.leczenie.y; G.kier = 'down'; wczytajMape(); }
    else { Dzwiek.graj(MAPY[G.mapa].muzyka); const k = prowadzacy(G); scena.ustawKulfona(k ? k.id : null); if (k && !R.kulfon) R.kulfon = { x: G.x, y: G.y, fx: G.x, fy: G.y, kier: G.kier, idzie: false }; }
    zapiszGre(true);
    await zaslona(false, 250);
    if (doDomu) await Okna.mow('Twoje Kulfony odpoczęły i są w pełni sił.');
    return wynik;
  },
  async leczenie() { Dzwiek.graj('leczenie'); $('blysk').classList.add('leczenie'); await new Promise(r => setTimeout(r, 1500)); $('blysk').classList.remove('leczenie'); Dzwiek.graj(MAPY[G.mapa].muzyka); },
  sklep: Okna.sklep,
  skrzynka: Okna.skrzynka,
  zapisz: () => zapiszGre(true),
  async koniecEtapu() {
    Dzwiek.graj('wygrana');
    await Okna.plansza(`<h1>KONIEC ETAPU ${ETAP}</h1><p>Brawo, ${esc(G.imie)}! Wujek Jacek uznał, że jesteś gotowy na wyprawę.</p>
      <p>Nowy most przez WIELKĄ RZEKĘ powstaje. Kraina po drugiej stronie pojawi się w następnej wersji gry.</p>
      <p>Do tego czasu: łap Kulfony do KULFODEKSU i trenuj drużynę!</p><p class="mrug">naciśnij A</p>`);
    Dzwiek.graj(MAPY[G.mapa].muzyka);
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
  G.kier = kier;
  const p = przejscie(G.mapa, G.x, G.y, kier);
  if (p) {
    if (p.wymaga && !G.flagi[p.wymaga] && !Online.bog) { skrypt(async () => { for (const t of p.bez) await Okna.mow(t); }); return; }
    Dzwiek.efekt(p.drzwi ? 'drzwi' : 'klik');
    skrypt(() => przenies(p.do, p.tx, p.ty, kier));
    return;
  }
  const [dx, dy] = KIER[kier], nx = G.x + dx, ny = G.y + dy;
  const m = MAPY[G.mapa], wMapie = nx >= 0 && ny >= 0 && nx < m.w && ny < m.h;
  if (!(Online.bog ? wMapie : moznaWejsc(G.mapa, nx, ny, G))) { if (!R.bum) { Dzwiek.efekt('bum'); R.bum = 0.25; } return; }
  if (R.kulfon) { R.kulfon.kier = kierunekDo(R.kulfon.x, R.kulfon.y, G.x, G.y) || R.kulfon.kier; R.kulfon.x = G.x; R.kulfon.y = G.y; R.kulfon.idzie = true; }
  G.x = nx; G.y = ny; R.idzie = true;
  Online.krok(nx, ny);
}
const kierunekDo = (x, y, tx, ty) => tx > x ? 'right' : tx < x ? 'left' : ty > y ? 'down' : ty < y ? 'up' : null;

function przesun(o, x, y, dt) {
  const d = SZYBKOSC * dt, ex = x - o.fx, ey = y - o.fy, l = Math.hypot(ex, ey);
  if (l <= d) { o.fx = x; o.fy = y; return true; }
  o.fx += ex / l * d; o.fy += ey / l * d; return false;
}

function poKroku() {
  if (Online.bog) return;   // tata w trybie boga: bez walk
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
  const dziki = losujSpotkanie(G);
  if (dziki) skrypt(() => port.walka({ dziki }));
}

function interakcja() {
  const [dx, dy] = KIER[G.kier], inny = Online.aktywny && Online.ktoNa(G.mapa, G.x + dx, G.y + dy);
  if (inny) return skrypt(() => menuGracza(inny));
  const co = coPrzedGraczem(G); if (!co) return;
  if (co.typ === 'npc') return skrypt(() => rozmowa(G, co.npc, port));
  if (co.typ === 'skrzynia') return skrypt(() => otworzSkrzynie(G, co.skrzynia, port));
  if (co.typ === 'tabliczka') return skrypt(() => tabliczka(G, co.tekst, port));
  const opisy = { '~': 'Woda jest czyściutka. Coś w niej pluska...', r: 'Półka pełna książek o Kulfonach.', s: 'Szafa. Same ubrania.', l: 'Łóżko. Ale jeszcze nie pora spać!',
    q: G.mapa === 'dom_babci' ? 'Garnek pełen pierogów. Pachnie jagodami!' : 'Kuchenka. Ktoś tu gotował zupę.', w: 'Stół z narzędziami. Młotki, śrubki, gwoździe…', h: 'Maszyna lecząca. Tylko pielęgniarka umie ją obsługiwać.',
    B: 'Ściana domu. Drzwi są obok.', F: 'Płot.', K: 'Wielki kamień.', g: 'Grządki babci. Rośnie marchewka i koperek.' };
  if (opisy[co.kafel]) skrypt(() => Okna.mow(opisy[co.kafel]));
}

function aktualizujGre(dt) {
  G.czasGry += dt;
  if (R.bum) R.bum = Math.max(0, R.bum - dt);
  if (R.idzie) {
    const k = R.kulfon; if (k) k.idzie = !przesun(k, k.x, k.y, dt) && k.idzie;
    if (przesun(R, G.x, G.y, dt)) { R.idzie = false; if (k) { k.fx = k.x; k.fy = k.y; k.idzie = false; } poKroku(); }
  }
  if (Online.tryb === 'podglad' && Online.sledzony) sledzKamera();
  if (zajety || Okna.otwarte() || R.idzie) return;
  if (prezenty.length) return skrypt(odbierzPrezenty);
  const kier = Sterowanie.kierunek();
  if (Sterowanie.wez('start')) return skrypt(menuStart);
  if (Sterowanie.wez('emo')) { if (Online.aktywny) Online.emotka('♥'); }
  if (Online.jaTata() && Online.aktywny) {
    if (Sterowanie.wez('bog')) { Online.bog = !Online.bog || Online.tryb === 'podglad'; dymekSystemowy(Online.bog ? 'TRYB BOGA: przez ściany, bez walk.' : 'Tryb boga wyłączony.'); }
    if (Sterowanie.wez('ukryj') && Online.tryb === 'gra') { Online.ustawUkryty(!Online.ukryty); dymekSystemowy(Online.ukryty ? 'Jesteś NIEWIDZIALNY dla chłopców.' : 'Chłopcy znowu cię widzą.'); }
    if (Sterowanie.wez('panel')) return skrypt(panelTaty);
  }
  if (Sterowanie.wez('a')) { Sterowanie.wyczysc(); return interakcja(); }
  Sterowanie.wez('b');
  if (kier) sprobujIsc(kier);
}

function stanDoRysowania() {
  const podglad = Online.tryb === 'podglad';
  const s = { gracz: { fx: R.fx, fy: R.fy, kier: G.kier, idzie: R.idzie, widoczny: !podglad, paleta: paletaGracza() } };
  if (R.kulfon && !podglad) s.kulfon = { fx: R.kulfon.fx, fy: R.kulfon.fy, kier: R.kulfon.kier, idzie: R.kulfon.idzie, widoczny: !(R.kulfon.x === G.x && R.kulfon.y === G.y && !R.idzie) };
  for (const n of MAPY[G.mapa].npc) s['npc:' + n.id] = { fx: n.x, fy: n.y, kier: n.kierTeraz || n.kier, widoczny: npcWidoczny(n, G) };
  return s;
}

// ---------------------------------------------------------------- menu START
async function menuStart() {
  for (;;) {
    const ma = G.druzyna.length > 0;
    const opcje = [...(ma ? ['KULFONY'] : []), 'PLECAK', ...(G.flagi.starter ? ['KULFODEKS'] : []), ...(Online.aktywny ? ['GRACZE'] : []), ...(Online.jaTata() && Online.aktywny ? ['PANEL TATY'] : []), 'ZAPISZ', 'OPCJE', 'ZAMKNIJ'];
    const c = await Okna.wybierz(opcje, { klasa: 'start', zapamietaj: 'start', startZamyka: true });
    const co = opcje[c];
    if (c < 0 || co === 'ZAMKNIJ') return;
    if (co === 'KULFONY') { await Okna.druzyna(G, 'pole'); const k = prowadzacy(G); scena.ustawKulfona(k ? k.id : null); }
    if (co === 'PLECAK') {
      const r = await Okna.plecak(G, false);
      if (r && PRZEDMIOTY[r.id].leczy) {
        const m = G.druzyna[r.cel];
        if (m.pz <= 0) await Okna.mow('Ten Kulfon zemdlał. Zanieś go do pielęgniarki albo do babci.');
        else if (m.pz >= m.maxpz) await Okna.mow(m.nazwa + ' ma pełne PŻ.');
        else { G.plecak[r.id]--; const ile = Math.min(PRZEDMIOTY[r.id].leczy, m.maxpz - m.pz); m.pz += ile; Dzwiek.efekt('wyzej'); await Okna.mow(m.nazwa + ' odzyskuje ' + ile + ' PŻ!'); }
      }
    }
    if (co === 'KULFODEKS') await Okna.kulfodeks(G);
    if (co === 'GRACZE') await listaGraczy();
    if (co === 'PANEL TATY') { await panelTaty(); return; }
    if (co === 'ZAPISZ') { zapiszGre(true); await Okna.mow(konto ? (Online.tryb === 'podglad' ? 'W trybie podglądu gra się nie zapisuje.' : 'Gra zapisana w chmurze (' + G.imie + ').') : 'Gra zapisana na tym komputerze (' + G.imie + ').'); return; }
    if (co === 'OPCJE') await opcje_();
  }
}

async function opcje_() {
  for (;;) {
    const kol = ['wysoka', 'srednia', 'niska'];
    const o = ['JAKOŚĆ GRAFIKI: ' + JAKOSCI[scena.jakosc].opis, 'DŹWIĘK: ' + (Dzwiek.wyciszony ? 'WYŁ.' : 'WŁ.'), 'LICZNIK FPS: ' + (fpsWidoczny ? 'WŁ.' : 'WYŁ.'), 'POBIERZ KOPIĘ ZAPISU', 'WYJDŹ DO EKRANU TYTUŁOWEGO', 'STRÓJ: ' + STROJE[G.stroj].nazwa, ...(konto ? ['WYLOGUJ'] : []), 'WRÓĆ'];
    const c = await Okna.wybierz(o, { tytul: 'OPCJE', klasa: 'szerokie', zapamietaj: 'opcje', info: i => ['Niższa jakość = płynniejsza gra na słabszym komputerze.', 'Skrót: klawisz M.', 'Skrót: klawisz F. Pokazuje klatki na sekundę (płynność).', 'Plik z zapisem – na wszelki wypadek.', 'Gra zapisze się przed wyjściem.', 'Kolor koszulki i czapki – żeby brat cię rozpoznał.', 'Wyloguj z gry online na tym komputerze.', ''][i] || '' });
    if (c < 0 || o[c] === 'WRÓĆ') return;
    if (c === 5) { G.stroj = (G.stroj + 1) % STROJE.length; zapiszGre(true); Online.zmienionoWyglad(); continue; }
    if (o[c] === 'WYLOGUJ') { zapiszGre(true); await new Promise(r => setTimeout(r, 1700)); await konto.wyloguj(); location.reload(); return; }
    if (c === 0) { const j = kol[(kol.indexOf(scena.jakosc) + 1) % 3]; scena.ustawJakosc(j, true); mag.setItem('kulfony2_jakosc', j); pokazFps(); }
    if (c === 1) Dzwiek.przelacz();
    if (c === 2) { fpsWidoczny = !fpsWidoczny; mag.setItem('kulfony2_fps', fpsWidoczny ? '1' : '0'); pokazFps(); }
    if (c === 3) { pobierz(G.imie.toLowerCase() + '-kulfony2-zapis.json', doPliku(G)); await Okna.mow('Plik z zapisem jest w folderze Pobrane.'); }
    if (c === 4) { zapiszGre(true); await new Promise(r => setTimeout(r, konto ? 1700 : 0)); location.reload(); return; }
  }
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
    const c = await Okna.wybierz(opcje, { tytul: 'KULFONY 2', anuluj: false, klasa: 'tytulowe',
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
  if (G.flagi.nowa) { delete G.flagi.nowa; zapiszGre(true); skrypt(intro); }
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
  const ok = await Online.start(k, trybOnline, {
    G: () => G, scena, dymek: dymekSystemowy, dzwiek: n => Dzwiek.efekt(n),
    kulfon: () => { const p = prowadzacy(G); return p ? p.id : null; },
    sledz: () => {}, prezent: (p, od) => prezenty.push({ p, od })
  });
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
      if (opcje[c] === 'NOWA GRA') { const imie = await podajImie(); if (!imie) continue; G = nowyStan(imie); G.flagi.nowa = 1; return true; }
      const t = await wczytajPlik(); if (!t) continue;
      const r = zPliku(t); G = r.G; for (const u of r.uwagi) await Okna.mow(u);
      zapisz(G, mag); await Okna.mow('Wczytano zapis gracza ' + G.imie + '.'); return true;
    } catch (e) { zglosBlad(e); await Okna.mow('Nie udało się: ' + e.message); }
  }
}

// ---------------------------------------------------------------- online: gracze, tata
const prezenty = [];   // prezenty czekają, aż gracz skończy rozmowę albo walkę
function paletaGracza() { return konto && konto.rola === 'tata' ? WYGLAD.tata : (STROJE[G.stroj] || STROJE[0]).paleta; }

async function menuGracza(o) {
  const opcje = ['POMACHAJ', 'PRZYBIJ PIĄTKĘ', ...(Online.jaTata() ? ['PREZENT…'] : []), 'WRÓĆ'];
  const c = await Okna.wybierz(opcje, { tytul: o.imie + (o.rola === 'tata' ? ' (TATA)' : ''), zapamietaj: 'gracz' });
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
    const opcje = ['GRACZE…', ...(gra ? ['TRYB BOGA: ' + (Online.bog ? 'WŁ.' : 'WYŁ.'), 'NIEWIDZIALNY: ' + (Online.ukryty ? 'TAK' : 'NIE'), 'DODAJ MI KULFONA', 'ULECZ MOJĄ DRUŻYNĘ'] : []), 'ZAMKNIJ'];
    const c = await Okna.wybierz(opcje, { tytul: 'PANEL TATY' + (gra ? '' : ' – PODGLĄD ŚWIATA'), klasa: 'szerokie', zapamietaj: 'panel',
      info: i => ({ 'GRACZE…': 'Idź do gracza, podglądaj go albo daj mu prezent.', 'DODAJ MI KULFONA': 'Dowolny Kulfon na dowolnym poziomie – dla twojej postaci.' })[opcje[i]] || 'Skróty: G – bóg, U – niewidzialny, P – ten panel.' });
    const co = opcje[c];
    if (c < 0 || co === 'ZAMKNIJ') return;
    if (co === 'GRACZE…') { const l = Online.lista(); if (!l.length) { await Okna.mow('Teraz nikt inny nie gra.'); continue; } const i = await Okna.wybierz(l.map(o => o.imie + '  ·  ' + (MAPY[o.mapa] ? MAPY[o.mapa].nazwa : '…')), { tytul: 'Który gracz?' }); if (i >= 0) { if (await panelGracza(l[i])) return; } }
    if (co.startsWith('TRYB BOGA')) Online.bog = !Online.bog;
    if (co.startsWith('NIEWIDZIALNY')) await Online.ustawUkryty(!Online.ukryty);
    if (co === 'DODAJ MI KULFONA') { const w = await wybierzKulfona(); if (w) { const opis = przyjmijPrezent(G, { co: 'kulfon', ...w }); const k = prowadzacy(G); scena.ustawKulfona(k ? k.id : null); if (k && !R.kulfon) R.kulfon = { x: G.x, y: G.y, fx: G.x, fy: G.y, kier: G.kier, idzie: false }; zapiszGre(true); await Okna.mow('Dodano: ' + opis + '.'); } }
    if (co === 'ULECZ MOJĄ DRUŻYNĘ') { for (const m of G.druzyna) wylecz(m); await Okna.mow('Drużyna wyleczona.'); }
  }
}

// zwraca true, gdy panel ma się zamknąć (np. po przeniesieniu do gracza)
async function panelGracza(o) {
  const podglad = Online.tryb === 'podglad';
  const opcje = ['IDŹ DO NIEGO', ...(podglad ? [Online.sledzony === o.id ? 'PRZESTAŃ PODĄŻAĆ' : 'PODĄŻAJ ZA NIM'] : []), 'PREZENT…', 'WRÓĆ'];
  const c = await Okna.wybierz(opcje, { tytul: o.imie });
  const co = opcje[c];
  if (co === 'IDŹ DO NIEGO') { Online.sledzony = null; await idzDo(o); return true; }
  if (co === 'PODĄŻAJ ZA NIM') { Online.sledzony = o.id; return true; }
  if (co === 'PRZESTAŃ PODĄŻAĆ') { Online.sledzony = null; return true; }
  if (co === 'PREZENT…') await menuPrezentu(o);
  return false;
}

async function menuPrezentu(o) {
  const opcje = ['5 KULFOKUL', '5 MIKSTUR', '500 KD', 'ULECZ JEGO DRUŻYNĘ', 'KULFON…', 'WRÓĆ'];
  const c = await Okna.wybierz(opcje, { tytul: 'Prezent dla: ' + o.imie });
  const co = [{ co: 'kule' }, { co: 'mikstury' }, { co: 'kd' }, { co: 'lecz' }, 'kulfon'][c];
  if (!co) return;
  if (co === 'kulfon') { const w = await wybierzKulfona(); if (!w) return; Online.dajPrezent(o.id, { co: 'kulfon', ...w }); }
  else Online.dajPrezent(o.id, co);
  await Okna.mow('Prezent wysłany do: ' + o.imie + '.');
}

async function wybierzKulfona() {
  const ids = Object.keys(GATUNKI);
  const i = await Okna.wybierz(ids.map(id => GATUNKI[id].nazwa), { tytul: 'Który Kulfon?', kolumny: 2, podglad: j => ids[j] });
  if (i < 0) return null;
  const poz = [5, 10, 15, 20, 30, 40, 50];
  const j = await Okna.wybierz(poz.map(p => 'POZIOM ' + p), { tytul: GATUNKI[ids[i]].nazwa + ' – który poziom?' });
  return j < 0 ? null : { id: ids[i], lvl: poz[j] };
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

async function odbierzPrezenty() {
  while (prezenty.length) {
    const { p, od } = prezenty.shift();
    const opis = przyjmijPrezent(G, p); if (!opis) continue;
    Dzwiek.efekt('wyzej'); zapiszGre(true);
    const k = prowadzacy(G); scena.ustawKulfona(k ? k.id : null); if (k && !R.kulfon) R.kulfon = { x: G.x, y: G.y, fx: G.x, fy: G.y, kier: G.kier, idzie: false };
    await Okna.mow(od + ' przysyła ci prezent: ' + opis + '!');
  }
}

async function intro() {
  await Okna.mow('Wielka burza przeszła nad krainą. Rano wszystko lśniło od deszczu…');
  await Okna.mow('…a w KULFONOWIE zaczynała się nowa przygoda.');
  await Okna.mow('Sterowanie: STRZAŁKI – chodzenie, SPACJA – rozmowa, ENTER – menu.');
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
    scena.klatka(dt);
    if ((licznikFps += dt) > 1) { licznikFps = 0; pokazFps(); pasekOnline(); }
  } catch (e) { zglosBlad(e); }
  requestAnimationFrame(petla);
}

function pasekOnline() {
  const p = $('online-pasek');
  p.hidden = !(tryb === 'gra' && konto);
  if (p.hidden) return;
  const n = Online.inni.size;
  p.classList.toggle('tata', Online.jaTata());
  p.textContent = (Online.aktywny ? '● ONLINE' : '○ BEZ POŁĄCZENIA') + (n ? ' · w grze: ' + Online.lista().map(o => o.imie).join(', ') : ' · sam')
    + (Online.jaTata() ? (Online.tryb === 'podglad' ? ' · PODGLĄD' : '') + (Online.bog ? ' · BÓG' : '') + (Online.ukryty ? ' · NIEWIDZIALNY' : '') + ' · P panel' : '');
}

// ---------------------------------------------------------------- start
Sterowanie.podlacz();
$('ekran').addEventListener('wheel', e => { e.preventDefault(); scena.przybliz(e.deltaY); }, { passive: false });
$('wersja').textContent = 'wersja ' + WERSJA;
requestAnimationFrame(petla);
$('ladowanie').hidden = true;
ekranTytulowy();

// Dla testów automatycznych (Playwright) i dla taty przy szukaniu błędów (konsola przeglądarki).
window.KULFONY2 = {
  get G() { return G; }, get zajety() { return zajety; }, get idzie() { return R.idzie; }, get tryb() { return tryb; }, get scena() { return scena.tryb; }, get okna() { return Okna.otwarte(); }, info: () => scena.info(), wersja: WERSJA,
  ustawLosowanie, MAPY, GATUNKI,
  teleport(mapa, x, y) { G.mapa = mapa; G.x = x; G.y = y; wczytajMape(); },
  wylecz() { wyleczDruzyne(G); }, dom: DOM, Online, ukryteNpc
};
