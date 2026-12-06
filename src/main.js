// =====================================================================
// KULFONY 2 – główny plik. Skleja logikę (src/logika), grafikę (src/grafika)
// i okna (src/ui). Tu jest pętla gry: co klatkę czytamy klawisze,
// przesuwamy gracza i każemy scenie narysować obraz.
// =====================================================================
import { MAPY, DOM } from './dane/mapy.js';
import { GATUNKI, PRZEDMIOTY } from './dane/kulfony.js';
import { ETAP } from './logika/fabula-dane.js';
import { walka } from './logika/walka.js';
import { nowyStan, zapisz, wczytaj, listaZapisow, doPliku, zPliku } from './logika/stan.js';
import { KIER, kafel, moznaWejsc, przejscie, npcWidoczny, coPrzedGraczem, trenerWidzi, losujSpotkanie, prowadzacy } from './logika/swiat.js';
import { rozmowa, walkaZTrenerem, otworzSkrzynie, tabliczka, wyleczDruzyne } from './logika/fabula.js';
import { ustawLosowanie } from './logika/kulfon.js';
import { stworzScene, JAKOSCI } from './grafika/scena.js';
import { Sterowanie } from './ui/sterowanie.js';
import * as Okna from './ui/okna.js';
import { Dzwiek } from './dzwiek.js';

export const WERSJA = '2.0.1';   // KULFONY 2, etap 1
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
  try { zapisz(G, mag); if (!cicho) dymekSystemowy('Gra zapisana.'); }
  catch (e) { zglosBlad(e); dymekSystemowy('Nie udało się zapisać gry! Pobierz kopię: START → OPCJE.'); }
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
    if (p.wymaga && !G.flagi[p.wymaga]) { skrypt(async () => { for (const t of p.bez) await Okna.mow(t); }); return; }
    Dzwiek.efekt(p.drzwi ? 'drzwi' : 'klik');
    skrypt(() => przenies(p.do, p.tx, p.ty, kier));
    return;
  }
  const [dx, dy] = KIER[kier], nx = G.x + dx, ny = G.y + dy;
  if (!moznaWejsc(G.mapa, nx, ny, G)) { if (!R.bum) { Dzwiek.efekt('bum'); R.bum = 0.25; } return; }
  if (R.kulfon) { R.kulfon.kier = kierunekDo(R.kulfon.x, R.kulfon.y, G.x, G.y) || R.kulfon.kier; R.kulfon.x = G.x; R.kulfon.y = G.y; R.kulfon.idzie = true; }
  G.x = nx; G.y = ny; R.idzie = true;
}
const kierunekDo = (x, y, tx, ty) => tx > x ? 'right' : tx < x ? 'left' : ty > y ? 'down' : ty < y ? 'up' : null;

function przesun(o, x, y, dt) {
  const d = SZYBKOSC * dt, ex = x - o.fx, ey = y - o.fy, l = Math.hypot(ex, ey);
  if (l <= d) { o.fx = x; o.fy = y; return true; }
  o.fx += ex / l * d; o.fy += ey / l * d; return false;
}

function poKroku() {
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
  if (zajety || Okna.otwarte() || R.idzie) return;
  const kier = Sterowanie.kierunek();
  if (Sterowanie.wez('start')) return skrypt(menuStart);
  if (Sterowanie.wez('a')) { Sterowanie.wyczysc(); return interakcja(); }
  Sterowanie.wez('b');
  if (kier) sprobujIsc(kier);
}

function stanDoRysowania() {
  const s = { gracz: { fx: R.fx, fy: R.fy, kier: G.kier, idzie: R.idzie } };
  if (R.kulfon) s.kulfon = { fx: R.kulfon.fx, fy: R.kulfon.fy, kier: R.kulfon.kier, idzie: R.kulfon.idzie, widoczny: !(R.kulfon.x === G.x && R.kulfon.y === G.y && !R.idzie) };
  for (const n of MAPY[G.mapa].npc) s['npc:' + n.id] = { fx: n.x, fy: n.y, kier: n.kierTeraz || n.kier, widoczny: npcWidoczny(n, G) };
  return s;
}

// ---------------------------------------------------------------- menu START
async function menuStart() {
  for (;;) {
    const ma = G.druzyna.length > 0;
    const opcje = [...(ma ? ['KULFONY'] : []), 'PLECAK', ...(G.flagi.starter ? ['KULFODEKS'] : []), 'ZAPISZ', 'OPCJE', 'ZAMKNIJ'];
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
    if (co === 'ZAPISZ') { zapiszGre(true); await Okna.mow('Gra zapisana na tym komputerze (' + G.imie + ').'); return; }
    if (co === 'OPCJE') await opcje_();
  }
}

async function opcje_() {
  for (;;) {
    const kol = ['wysoka', 'srednia', 'niska'];
    const o = ['JAKOŚĆ GRAFIKI: ' + JAKOSCI[scena.jakosc].opis, 'DŹWIĘK: ' + (Dzwiek.wyciszony ? 'WYŁ.' : 'WŁ.'), 'LICZNIK FPS: ' + (fpsWidoczny ? 'WŁ.' : 'WYŁ.'), 'POBIERZ KOPIĘ ZAPISU', 'WYJDŹ DO EKRANU TYTUŁOWEGO', 'WRÓĆ'];
    const c = await Okna.wybierz(o, { tytul: 'OPCJE', klasa: 'szerokie', zapamietaj: 'opcje', info: i => ['Niższa jakość = płynniejsza gra na słabszym komputerze.', 'Skrót: klawisz M.', 'Skrót: klawisz F. Pokazuje klatki na sekundę (płynność).', 'Plik z zapisem – na wszelki wypadek.', 'Gra zapisze się przed wyjściem.', ''][i] });
    if (c < 0 || c === 5) return;
    if (c === 0) { const j = kol[(kol.indexOf(scena.jakosc) + 1) % 3]; scena.ustawJakosc(j, true); mag.setItem('kulfony2_jakosc', j); pokazFps(); }
    if (c === 1) Dzwiek.przelacz();
    if (c === 2) { fpsWidoczny = !fpsWidoczny; mag.setItem('kulfony2_fps', fpsWidoczny ? '1' : '0'); pokazFps(); }
    if (c === 3) { pobierz(G.imie.toLowerCase() + '-kulfony2-zapis.json', doPliku(G)); await Okna.mow('Plik z zapisem jest w folderze Pobrane.'); }
    if (c === 4) { zapiszGre(true); location.reload(); return; }
  }
}
function pobierz(nazwa, tekst) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([tekst], { type: 'application/json' })); a.download = nazwa; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }

// ---------------------------------------------------------------- ekran tytułowy
async function ekranTytulowy() {
  tryb = 'tytul'; $('tytul').hidden = false;
  if (mag.tymczasowa) dymekSystemowy('Ta przeglądarka nie pozwala zapisać gry na stałe – zapis zniknie po zamknięciu karty.');
  scena.ustawMape('kulfonowo', MAPY.kulfonowo.npc); scena.skokKamery(9, 9);
  for (;;) {
    const zapisy = listaZapisow(mag);
    const opcje = [...zapisy.map(z => z.uszkodzony ? z.imie + ' (uszkodzony)' : z.imie + '  ·  Kulfony: ' + z.kulfony + '  ·  ' + Math.floor(z.czas / 60) + ' min'), 'NOWA GRA', 'WCZYTAJ ZAPIS Z PLIKU'];
    const c = await Okna.wybierz(opcje, { tytul: zapisy.length ? 'Kto gra?' : 'Witaj w KULFONACH 2!', anuluj: false, klasa: 'tytulowe' });
    try {
      if (c < zapisy.length) { const r = wczytaj(zapisy[c].imie, mag); G = r.G; for (const u of r.uwagi) await Okna.mow(u); break; }
      if (opcje[c] === 'NOWA GRA') { const imie = await podajImie(); if (!imie) continue; G = nowyStan(imie); G.flagi.nowa = 1; break; }
      const t = await wczytajPlik(); if (!t) continue;
      const r = zPliku(t); G = r.G; for (const u of r.uwagi) await Okna.mow(u);
      zapisz(G, mag); await Okna.mow('Wczytano zapis gracza ' + G.imie + '.'); break;
    } catch (e) { zglosBlad(e); await Okna.mow('Nie udało się: ' + e.message); }
  }
  $('tytul').hidden = true; tryb = 'gra';
  wczytajMape();
  if (G.flagi.nowa) { delete G.flagi.nowa; zapiszGre(true); skrypt(intro); }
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
    if (tryb === 'gra' && G) { aktualizujGre(dt); scena.ustawPostacie(stanDoRysowania()); }
    else scena.ustawPostacie({ gracz: { fx: 9, fy: 9, kier: 'down', widoczny: false } });
    scena.klatka(dt);
    if ((licznikFps += dt) > 1) { licznikFps = 0; pokazFps(); }
  } catch (e) { zglosBlad(e); }
  requestAnimationFrame(petla);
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
  wylecz() { wyleczDruzyne(G); }, dom: DOM
};
